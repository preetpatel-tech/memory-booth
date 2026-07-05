import { pickPoses, pickReplacementPose } from './poses.js'
import { clearSessionTimers } from './rooms.js'

// All timing lives here, server-side, as the single source of truth. Both
// clients convert these server timestamps to their own local clock (via a
// lightweight clock-sync offset) rather than starting a local timer on
// message *receipt* — that's what keeps "3, 2, 1, Smile" landing on the
// same wall-clock instant for both people regardless of small differences
// in network latency between them.
export const TOTAL_PHOTOS = 6
const PRE_DELAY_MS = 1200 // pose is revealed, countdown hasn't started yet
const TICK_MS = 1000 // duration of each of "3", "2", "1"
const SMILE_HOLD_MS = 700 // "Smile 😊" + flash + shutter, before review begins
const REVIEW_MS = 2600 // window to see the shot and optionally retake

export function buildPhotoCyclePayload(room) {
  const { session } = room
  const index = session.currentIndex
  const pose = session.poses[index]
  const now = Date.now()
  const countdownStartAt = now + PRE_DELAY_MS
  const captureAt = countdownStartAt + TICK_MS * 3
  return { photoIndex: index, totalPhotos: TOTAL_PHOTOS, pose, poseAt: now, countdownStartAt, captureAt }
}

function scheduleCycle(io, room) {
  const payload = buildPhotoCyclePayload(room)
  room.session.status = 'countdown'
  io.to(room.id).emit('photo-cycle', payload)

  const delay = Math.max(0, payload.captureAt - Date.now())
  room.session.captureTimer = setTimeout(() => onCaptureMoment(io, room), delay)
}

function onCaptureMoment(io, room) {
  if (!room.session) return
  room.session.reviewStartTimer = setTimeout(() => beginReview(io, room), SMILE_HOLD_MS)
}

function beginReview(io, room) {
  if (!room.session) return
  const reviewUntil = Date.now() + REVIEW_MS
  room.session.status = 'reviewing'
  io.to(room.id).emit('photo-review', {
    photoIndex: room.session.currentIndex,
    reviewUntil,
  })
  room.session.advanceTimer = setTimeout(() => advanceOrComplete(io, room), REVIEW_MS)
}

function advanceOrComplete(io, room) {
  if (!room.session) return
  const nextIndex = room.session.currentIndex + 1
  if (nextIndex >= TOTAL_PHOTOS) {
    completeSession(io, room)
    return
  }
  room.session.currentIndex = nextIndex
  scheduleCycle(io, room)
}

export function startPhotoSession(io, room) {
  clearSessionTimers(room)
  room.session = {
    totalPhotos: TOTAL_PHOTOS,
    poses: pickPoses(TOTAL_PHOTOS),
    currentIndex: 0,
    status: 'countdown',
    captureTimer: null,
    reviewStartTimer: null,
    advanceTimer: null,
  }
  io.to(room.id).emit('photoshoot-started', { totalPhotos: TOTAL_PHOTOS })
  scheduleCycle(io, room)
}

export function requestRetake(io, room, photoIndex) {
  if (!room.session) return false
  if (room.session.status !== 'reviewing') return false
  if (room.session.currentIndex !== photoIndex) return false

  clearSessionTimers(room)
  const currentPose = room.session.poses[photoIndex]
  room.session.poses[photoIndex] = pickReplacementPose(currentPose?.label)
  io.to(room.id).emit('photo-retake', { photoIndex })
  scheduleCycle(io, room)
  return true
}

function completeSession(io, room) {
  clearSessionTimers(room)
  room.session = null
  io.to(room.id).emit('photoshoot-complete')
}

export function cancelPhotoSession(io, room, reason = 'partner-disconnected') {
  if (!room.session) return
  clearSessionTimers(room)
  room.session = null
  io.to(room.id).emit('photoshoot-cancelled', { reason })
}
