import { useCallback, useEffect, useRef, useState } from 'react'
import { socket, emitWithAck } from '../lib/socket'
import { useClockSync } from './useClockSync.js'

const initialState = {
  sessionActive: false,
  subphase: 'idle', // idle | pose | counting | smile | reviewing | complete
  photoIndex: 0,
  totalPhotos: 6,
  pose: null,
  countdownNumber: null,
  reviewUntilLocal: null,
  captureTick: 0, // increments every time a real capture moment fires — a
  //                 stable dependency for effects that must run exactly
  //                 once per capture, including on retakes of the same index
}

/**
 * Drives the entire synchronized countdown/capture UI state from server
 * broadcast events. The server owns all timing decisions (see
 * server/photoSession.js) — this hook's only job is converting each
 * server timestamp into a moment on this device's local clock (via
 * useClockSync) and scheduling the corresponding UI transition to land
 * exactly there, so "3, 2, 1, Smile" appears at the same wall-clock instant
 * for both people regardless of small network latency differences.
 */
export function usePhotoSession({ roomId, onCaptureMoment, onComplete, onCancelled }) {
  const { toLocalTime } = useClockSync()
  const [state, setState] = useState(initialState)
  const [startError, setStartError] = useState(null)
  const [starting, setStarting] = useState(false)

  const timersRef = useRef([])
  const onCaptureMomentRef = useRef(onCaptureMoment)
  onCaptureMomentRef.current = onCaptureMoment

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((t) => clearTimeout(t))
    timersRef.current = []
  }, [])

  const schedule = useCallback((delayMs, fn) => {
    const id = setTimeout(fn, Math.max(0, delayMs))
    timersRef.current.push(id)
    return id
  }, [])

  useEffect(() => {
    function onPhotoshootStarted({ totalPhotos }) {
      clearTimers()
      setState(() => ({ ...initialState, sessionActive: true, totalPhotos, subphase: 'pose' }))
    }

    function onPhotoCycle({ photoIndex, totalPhotos, pose, countdownStartAt, captureAt }) {
      clearTimers()
      setState((s) => ({
        ...s,
        sessionActive: true,
        subphase: 'pose',
        photoIndex,
        totalPhotos,
        pose,
        countdownNumber: null,
        reviewUntilLocal: null,
      }))

      const countdownStartLocal = toLocalTime(countdownStartAt)
      const captureLocal = toLocalTime(captureAt)
      const now = Date.now()

      schedule(countdownStartLocal - now, () =>
        setState((s) => ({ ...s, subphase: 'counting', countdownNumber: 3 }))
      )
      schedule(countdownStartLocal - now + 1000, () =>
        setState((s) => ({ ...s, countdownNumber: 2 }))
      )
      schedule(countdownStartLocal - now + 2000, () =>
        setState((s) => ({ ...s, countdownNumber: 1 }))
      )
      schedule(captureLocal - now, () => {
        setState((s) => ({ ...s, subphase: 'smile', countdownNumber: null, captureTick: s.captureTick + 1 }))
        if (onCaptureMomentRef.current) onCaptureMomentRef.current(photoIndex)
      })
    }

    function onPhotoReview({ photoIndex, reviewUntil }) {
      const reviewUntilLocal = toLocalTime(reviewUntil)
      setState((s) => ({ ...s, subphase: 'reviewing', photoIndex, reviewUntilLocal }))
    }

    function onPhotoRetake() {
      // The server immediately follows this with a fresh 'photo-cycle' for
      // the same index — nothing to do here beyond letting that handler run.
    }

    function onPhotoshootComplete() {
      clearTimers()
      setState((s) => ({ ...s, sessionActive: false, subphase: 'complete' }))
      if (onComplete) onComplete()
    }

    function onPhotoshootCancelled({ reason }) {
      clearTimers()
      setState(initialState)
      if (onCancelled) onCancelled(reason)
    }

    socket.on('photoshoot-started', onPhotoshootStarted)
    socket.on('photo-cycle', onPhotoCycle)
    socket.on('photo-review', onPhotoReview)
    socket.on('photo-retake', onPhotoRetake)
    socket.on('photoshoot-complete', onPhotoshootComplete)
    socket.on('photoshoot-cancelled', onPhotoshootCancelled)

    return () => {
      socket.off('photoshoot-started', onPhotoshootStarted)
      socket.off('photo-cycle', onPhotoCycle)
      socket.off('photo-review', onPhotoReview)
      socket.off('photo-retake', onPhotoRetake)
      socket.off('photoshoot-complete', onPhotoshootComplete)
      socket.off('photoshoot-cancelled', onPhotoshootCancelled)
      clearTimers()
    }
  }, [toLocalTime, schedule, clearTimers, onComplete, onCancelled])

  const startPhotoshoot = useCallback(async () => {
    setStartError(null)
    setStarting(true)
    const res = await emitWithAck('start-photoshoot', { roomId })
    setStarting(false)
    if (!res?.ok) {
      const messages = {
        'partner-not-connected': 'Your partner needs to be connected to start.',
        'already-active': 'A photoshoot is already in progress.',
        'not-found': 'This room could not be found.',
      }
      setStartError((res && messages[res.reason]) || 'Could not start the photoshoot. Try again.')
    }
  }, [roomId])

  const retake = useCallback(() => {
    socket.emit('request-retake', { roomId, photoIndex: state.photoIndex })
  }, [roomId, state.photoIndex])

  return { ...state, startPhotoshoot, starting, startError, retake }
}
