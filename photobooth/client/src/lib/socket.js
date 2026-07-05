import { io } from 'socket.io-client'

// The server URL is configurable via env so the client works the same in
// local dev (default localhost:4000) and once deployed behind a real domain.
const SERVER_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:4000'

// autoConnect is off — we connect deliberately once a user actually starts
// the "Open Photobooth" flow, rather than opening a socket for every visitor
// who just lands on the marketing page.
export const socket = io(SERVER_URL, {
  autoConnect: false,
  transports: ['websocket', 'polling'],
  reconnection: true,
  reconnectionAttempts: Infinity,
  reconnectionDelay: 800,
  reconnectionDelayMax: 5000,
})

export function connectSocket() {
  if (!socket.connected) socket.connect()
  return socket
}

/**
 * Wraps a Socket.IO ack-style emit with a hard timeout, using the client's
 * native `.timeout()` support. Without this, an emit whose server-side
 * handler never calls its callback (server down, request lost, deployment
 * mid-restart) leaves the caller waiting forever with no way to recover —
 * every emit in this app that expects an ack (create-room, join-room,
 * get-room, start-photoshoot) should go through this rather than a bare
 * socket.emit(event, payload, callback).
 *
 * Resolves to the server's response on success, or `null` if the ack never
 * arrived in time — callers treat `null` the same as an explicit failure.
 */
export function emitWithAck(event, payload, timeoutMs = 8000) {
  return new Promise((resolve) => {
    socket.timeout(timeoutMs).emit(event, payload, (err, response) => {
      if (err) {
        resolve(null)
        return
      }
      resolve(response)
    })
  })
}
