import express from 'express'
import http from 'http'
import cors from 'cors'
import helmet from 'helmet'
import { Server } from 'socket.io'
import {
  createRoom,
  getRoom,
  deleteRoom,
  findRoleByClientId,
  joinRoom,
  reconnectMember,
  markDisconnected,
  otherRole,
  findRoomAndRoleBySocketId,
  pruneStaleRooms,
  roomCount,
  isAtCapacity,
  RECONNECT_GRACE_MS,
} from './rooms.js'
import { startPhotoSession, requestRetake, cancelPhotoSession } from './photoSession.js'

const PORT = process.env.PORT || 4000
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173'

const app = express()
// This server only ever serves JSON (a /health check) and Socket.IO
// traffic — it never renders HTML — so helmet's default CSP (designed for
// HTML-serving apps) is unnecessary here and disabled; the rest of
// helmet's defaults (X-Content-Type-Options, X-Frame-Options, etc.) still
// apply as sensible baseline hardening.
app.use(helmet({ contentSecurityPolicy: false }))
app.use(cors({ origin: CLIENT_ORIGIN }))
app.use(express.json({ limit: '100kb' }))

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', rooms: roomCount() })
})

const server = http.createServer(app)
const io = new Server(server, {
  cors: { origin: CLIENT_ORIGIN, methods: ['GET', 'POST'] },
})

function publicMember(member) {
  if (!member) return null
  return { name: member.name, connected: member.connected }
}

io.on('connection', (socket) => {
  // --- Room creation -------------------------------------------------
  socket.on('create-room', ({ hostName, clientId }, callback) => {
    if (isAtCapacity()) {
      if (typeof callback === 'function') callback({ error: 'server-busy' })
      return
    }

    // If this exact socket already hosts a room (e.g. a retried/duplicate
    // create-room call before the client had stored its identity), clean
    // that one up first — otherwise it would become an orphaned room that
    // only the disconnect-cleanup path could ever find, and only for the
    // FIRST room a socket happens to host, not any subsequent ones.
    const existing = findRoomAndRoleBySocketId(socket.id)
    if (existing && existing.role === 'host') {
      deleteRoom(existing.room.id)
    }

    const safeName = (hostName || 'Anonymous').toString().slice(0, 24)
    const safeClientId = (clientId || '').toString().slice(0, 128)
    const room = createRoom({ hostSocketId: socket.id, hostName: safeName, hostClientId: safeClientId })
    socket.join(room.id)
    if (typeof callback === 'function') callback({ roomId: room.id })
  })

  socket.on('get-room', ({ roomId }, callback) => {
    const room = getRoom(roomId)
    if (typeof callback === 'function') {
      callback(
        room
          ? { exists: true, hostName: room.host.name, hasPartner: !!room.partner && room.partner.connected }
          : { exists: false }
      )
    }
  })

  // --- Joining (brand new visitor opening the shared link) -----------
  socket.on('join-room', ({ roomId, name, clientId }, callback) => {
    const room = getRoom(roomId)
    if (!room) {
      if (typeof callback === 'function') callback({ ok: false, reason: 'not-found' })
      return
    }
    const safeClientId = (clientId || '').toString().slice(0, 128)

    // If this clientId already holds a seat (host refreshing their own
    // room, or a partner re-joining mid-grace-period), route to reconnect
    // instead of double-seating them.
    const existingRole = findRoleByClientId(room, safeClientId)
    if (existingRole) {
      const member = reconnectMember({ room, role: existingRole, socketId: socket.id })
      socket.join(room.id)
      const otherMember = room[otherRole(existingRole)]
      if (otherMember) {
        io.to(otherMember.socketId).emit('partner-reconnected', { name: member.name })
      }
      if (typeof callback === 'function') {
        callback({ ok: true, role: existingRole, partner: publicMember(otherMember) })
      }
      return
    }

    const safeName = (name || 'Anonymous').toString().slice(0, 24)
    const result = joinRoom({ room, socketId: socket.id, clientId: safeClientId, name: safeName })
    if (!result.ok) {
      if (typeof callback === 'function') callback({ ok: false, reason: result.reason })
      return
    }

    socket.join(room.id)
    io.to(room.host.socketId).emit('partner-joined', { name: safeName })
    if (typeof callback === 'function') {
      callback({ ok: true, role: 'partner', partner: publicMember(room.host) })
    }
  })

  // --- WebRTC signaling relay (room-scoped, host <-> partner only) ---
  function relayToOther(roomId, event, payload) {
    const room = getRoom(roomId)
    if (!room) return
    const { role } = findRoomAndRoleBySocketId(socket.id) || {}
    if (!role) return
    const target = room[otherRole(role)]
    if (target && target.connected) {
      io.to(target.socketId).emit(event, payload)
    }
  }

  socket.on('webrtc-offer', ({ roomId, sdp }) => relayToOther(roomId, 'webrtc-offer', { sdp }))
  socket.on('webrtc-answer', ({ roomId, sdp }) => relayToOther(roomId, 'webrtc-answer', { sdp }))
  socket.on('webrtc-ice-candidate', ({ roomId, candidate }) =>
    relayToOther(roomId, 'webrtc-ice-candidate', { candidate })
  )

  // --- Clock sync (Cristian's algorithm, client averages a few samples) --
  // Lets each client compute an offset between its local clock and the
  // server's, so the countdown/capture timestamps broadcast below land on
  // the same wall-clock instant for both people regardless of when each
  // one's packet happens to arrive.
  socket.on('clock-sync', (clientSentAt, callback) => {
    if (typeof callback === 'function') callback({ serverTime: Date.now(), clientSentAt })
  })

  // --- Synchronized photoshoot ------------------------------------------
  socket.on('start-photoshoot', ({ roomId }, callback) => {
    const room = getRoom(roomId)
    if (!room) {
      if (typeof callback === 'function') callback({ ok: false, reason: 'not-found' })
      return
    }
    if (!room.partner || !room.partner.connected || !room.host.connected) {
      if (typeof callback === 'function') callback({ ok: false, reason: 'partner-not-connected' })
      return
    }
    if (room.session) {
      if (typeof callback === 'function') callback({ ok: false, reason: 'already-active' })
      return
    }
    startPhotoSession(io, room)
    if (typeof callback === 'function') callback({ ok: true })
  })

  socket.on('request-retake', ({ roomId, photoIndex }) => {
    const room = getRoom(roomId)
    if (!room) return
    requestRetake(io, room, photoIndex)
  })

  // --- Leaving / disconnecting ----------------------------------------
  socket.on('leave-room', ({ roomId }) => {
    const room = getRoom(roomId)
    if (!room) return
    const role = room.host.socketId === socket.id ? 'host' : room.partner?.socketId === socket.id ? 'partner' : null
    if (!role) return
    cancelPhotoSession(io, room, 'partner-left')
    const other = room[otherRole(role)]
    if (other) io.to(other.socketId).emit('partner-left')
    if (role === 'host') {
      // Host leaving intentionally ends the room for everyone.
      deleteRoom(roomId)
    } else {
      room.partner = null
    }
  })

  socket.on('disconnect', () => {
    const found = findRoomAndRoleBySocketId(socket.id)
    if (!found) return
    const { room, role } = found
    markDisconnected(room, role)
    cancelPhotoSession(io, room, 'partner-disconnected')
    const other = room[otherRole(role)]
    if (other && other.connected) {
      io.to(other.socketId).emit('partner-disconnected')
    }

    const member = room[role]
    member.removalTimer = setTimeout(() => {
      const stillRoom = getRoom(room.id)
      if (!stillRoom) return
      const stillMember = stillRoom[role]
      if (!stillMember || stillMember.connected) return // they reconnected
      const stillOther = stillRoom[otherRole(role)]
      if (stillOther) io.to(stillOther.socketId).emit('partner-left')
      if (role === 'host') {
        deleteRoom(room.id)
      } else {
        stillRoom.partner = null
      }
    }, RECONNECT_GRACE_MS)
  })
})

setInterval(pruneStaleRooms, 1000 * 60 * 30)

// --- Process-level safety net -------------------------------------------
// A synchronous throw or a rejected promise anywhere that isn't explicitly
// caught would otherwise crash the entire Node process by default — taking
// down every active room and every connected couple's live session at
// once, not just the one request that triggered it. Logging and staying
// up is the right tradeoff for a small real-time server like this one: the
// specific room/socket involved might end up in a slightly inconsistent
// state, but everyone else stays connected.
process.on('uncaughtException', (err) => {
  console.error('Uncaught exception (server continuing):', err)
})
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled promise rejection (server continuing):', reason)
})

// Graceful shutdown on deployment restarts/SIGTERM (e.g. Render, Railway,
// Fly.io, Docker orchestrators) so in-flight connections close cleanly
// rather than being cut off mid-request.
function shutdown(signal) {
  console.log(`${signal} received, shutting down gracefully…`)
  io.close(() => {
    server.close(() => {
      process.exit(0)
    })
  })
  // Force-exit if something hangs the graceful path for too long.
  setTimeout(() => process.exit(1), 10000).unref()
}
process.on('SIGTERM', () => shutdown('SIGTERM'))
process.on('SIGINT', () => shutdown('SIGINT'))

server.listen(PORT, () => {
  console.log(`LoveLapse signaling server running on http://localhost:${PORT}`)
})
