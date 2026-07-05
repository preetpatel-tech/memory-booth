import { customAlphabet } from 'nanoid'

// Short, URL-friendly, no ambiguous characters (no 0/O/1/l/I).
const nanoid = customAlphabet('23456789abcdefghjkmnpqrstuvwxyz', 8)

/**
 * Rooms live only in memory for now — there's no database in this project
 * by design. A room disappears if the server restarts, which is fine for
 * a short-lived "two people, one session" experience.
 *
 * Shape of a room record:
 * {
 *   id: string,
 *   host: Member,
 *   partner: Member | null,
 *   createdAt: number,
 *   session: PhotoSession | null,
 * }
 *
 * PhotoSession (orchestrates the synchronized countdown/capture flow —
 * see index.js for the actual scheduling logic; this is just the state
 * shape + its pending timers so they can be cleared on retake/cancel):
 * {
 *   totalPhotos: number,
 *   poses: Array<{ emoji, label }>,
 *   currentIndex: number,
 *   status: 'countdown' | 'reviewing' | 'complete',
 *   captureTimer: NodeJS.Timeout | null,
 *   reviewStartTimer: NodeJS.Timeout | null,
 *   advanceTimer: NodeJS.Timeout | null,
 * }
 *
 * Member:
 * {
 *   socketId: string,
 *   clientId: string,       // persisted client-side (sessionStorage) so a
 *                            // page refresh / network drop can reclaim the
 *                            // same seat instead of being treated as a
 *                            // brand-new, room-rejecting third visitor.
 *   name: string,
 *   connected: boolean,
 *   disconnectedAt: number | null,
 *   removalTimer: NodeJS.Timeout | null,  // pending "permanently gone" sweep
 * }
 */
const rooms = new Map()

// A generous safety cap against unbounded memory growth — whether from a
// malicious client scripting rapid room creation or a genuine traffic
// spike. This app targets small-scale, two-person sessions, so this is
// deliberately high enough to never be hit by real usage while still
// bounding worst-case memory.
const MAX_ROOMS = 5000

export function isAtCapacity() {
  return rooms.size >= MAX_ROOMS
}

// How long we hold a disconnected member's seat open before giving it up
// for good and telling the other side they've left permanently. Covers
// brief network blips, phone screen locks, and tab backgrounding.
export const RECONNECT_GRACE_MS = 90 * 1000

function makeMember({ socketId, clientId, name }) {
  return {
    socketId,
    clientId,
    name,
    connected: true,
    disconnectedAt: null,
    removalTimer: null,
  }
}

export function createRoom({ hostSocketId, hostName, hostClientId }) {
  let id = nanoid()
  while (rooms.has(id)) id = nanoid() // astronomically unlikely, but be safe

  const room = {
    id,
    host: makeMember({ socketId: hostSocketId, clientId: hostClientId, name: hostName }),
    partner: null,
    createdAt: Date.now(),
    session: null,
  }
  rooms.set(id, room)
  return room
}

/** Clears any pending photoshoot timers so a retake/cancel/completion can't
 *  race with a previously scheduled phase transition. */
export function clearSessionTimers(room) {
  if (!room.session) return
  const { captureTimer, reviewStartTimer, advanceTimer } = room.session
  if (captureTimer) clearTimeout(captureTimer)
  if (reviewStartTimer) clearTimeout(reviewStartTimer)
  if (advanceTimer) clearTimeout(advanceTimer)
}

export function getRoom(id) {
  return rooms.get(id) || null
}

export function deleteRoom(id) {
  const room = rooms.get(id)
  if (room) {
    if (room.host.removalTimer) clearTimeout(room.host.removalTimer)
    if (room.partner?.removalTimer) clearTimeout(room.partner.removalTimer)
    // Defensive: clear any pending photoshoot timers too, regardless of
    // whether the caller already did (via cancelPhotoSession). Without
    // this, a room deleted while a session's setTimeout chain is still
    // pending (e.g. the 6-hour stale-room sweep) would leave those
    // callbacks holding a reference to this now-removed room and firing
    // later anyway — a "ghost" photo-cycle event with nobody left to
    // receive it meaningfully, still spending a server timer slot for no
    // reason.
    clearSessionTimers(room)
  }
  rooms.delete(id)
}

/** Which slot ('host' | 'partner') a given clientId currently occupies, if any. */
export function findRoleByClientId(room, clientId) {
  if (room.host?.clientId === clientId) return 'host'
  if (room.partner?.clientId === clientId) return 'partner'
  return null
}

/**
 * Attempt to seat a brand-new joiner (no existing clientId match) into the
 * partner slot. Fails if the room is already full with a *connected or
 * still-in-grace-period* partner.
 */
export function joinRoom({ room, socketId, clientId, name }) {
  if (room.partner && room.partner.clientId !== clientId) {
    // Someone is already occupying the partner seat (connected, or
    // disconnected-but-still-in-grace-period) — room is full.
    return { ok: false, reason: 'full' }
  }
  room.partner = makeMember({ socketId, clientId, name })
  return { ok: true, member: room.partner }
}

/**
 * Reclaim an existing seat after a reconnect (new socket id, same clientId).
 */
export function reconnectMember({ room, role, socketId }) {
  const member = room[role]
  if (!member) return null
  if (member.removalTimer) {
    clearTimeout(member.removalTimer)
    member.removalTimer = null
  }
  member.socketId = socketId
  member.connected = true
  member.disconnectedAt = null
  return member
}

export function markDisconnected(room, role) {
  const member = room[role]
  if (!member) return
  member.connected = false
  member.disconnectedAt = Date.now()
}

export function otherRole(role) {
  return role === 'host' ? 'partner' : 'host'
}

export function findRoomAndRoleBySocketId(socketId) {
  for (const room of rooms.values()) {
    if (room.host?.socketId === socketId) return { room, role: 'host' }
    if (room.partner?.socketId === socketId) return { room, role: 'partner' }
  }
  return null
}

// Periodically clear out rooms nobody ever joined / fully abandoned rooms,
// so memory doesn't grow unbounded over a long-running server process.
const ROOM_TTL_MS = 1000 * 60 * 60 * 6 // 6 hours
export function pruneStaleRooms() {
  const now = Date.now()
  for (const [id, room] of rooms.entries()) {
    if (now - room.createdAt > ROOM_TTL_MS) deleteRoom(id)
  }
}

export function roomCount() {
  return rooms.size
}
