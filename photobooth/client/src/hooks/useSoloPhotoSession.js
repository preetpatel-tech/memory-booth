import { useCallback, useEffect, useRef, useState } from 'react'

// Mirrors server/photoSession.js's timing exactly, so Solo mode's countdown
// feels identical to Couple mode's — the only difference is there's no
// server or clock-sync involved, since it's all one device.
const TOTAL_PHOTOS = 6
const PRE_DELAY_MS = 1200
const TICK_MS = 1000
const SMILE_HOLD_MS = 700
const REVIEW_MS = 2600

const initialState = {
  sessionActive: false,
  subphase: 'idle', // idle | pose | counting | smile | reviewing | complete
  photoIndex: 0,
  totalPhotos: TOTAL_PHOTOS,
  pose: null,
  countdownNumber: null,
  reviewUntilLocal: null,
  captureTick: 0,
}

/**
 * Same shape and phase names as usePhotoSession.js (Couple mode) — that's
 * deliberate, so CaptureOverlay.jsx can render either one without any
 * changes. The difference is entirely in how phases advance: Couple mode
 * reacts to server broadcasts; Solo mode just schedules its own
 * setTimeouts directly off Date.now(), since there's only one device to
 * keep in sync with (itself).
 */
export function useSoloPhotoSession({ onCaptureMoment, onComplete, pickPoses, pickReplacementPose }) {
  const [state, setState] = useState(initialState)
  const timersRef = useRef([])
  const posesRef = useRef([])
  const onCaptureMomentRef = useRef(onCaptureMoment)
  onCaptureMomentRef.current = onCaptureMoment
  const runCycleRef = useRef(null)

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((t) => clearTimeout(t))
    timersRef.current = []
  }, [])

  const schedule = useCallback((delayMs, fn) => {
    const id = setTimeout(fn, Math.max(0, delayMs))
    timersRef.current.push(id)
    return id
  }, [])

  useEffect(() => () => clearTimers(), [clearTimers])

  const runCycle = useCallback(
    (photoIndex) => {
      const pose = posesRef.current[photoIndex]
      const now = Date.now()
      const countdownStart = now + PRE_DELAY_MS
      const captureAt = countdownStart + TICK_MS * 3

      setState((s) => ({
        ...s,
        sessionActive: true,
        subphase: 'pose',
        photoIndex,
        pose,
        countdownNumber: null,
        reviewUntilLocal: null,
      }))

      schedule(countdownStart - now, () => setState((s) => ({ ...s, subphase: 'counting', countdownNumber: 3 })))
      schedule(countdownStart - now + 1000, () => setState((s) => ({ ...s, countdownNumber: 2 })))
      schedule(countdownStart - now + 2000, () => setState((s) => ({ ...s, countdownNumber: 1 })))
      schedule(captureAt - now, () => {
        setState((s) => ({ ...s, subphase: 'smile', countdownNumber: null, captureTick: s.captureTick + 1 }))
        if (onCaptureMomentRef.current) onCaptureMomentRef.current(photoIndex)

        schedule(SMILE_HOLD_MS, () => {
          const reviewUntilLocal = Date.now() + REVIEW_MS
          setState((s) => ({ ...s, subphase: 'reviewing', reviewUntilLocal }))

          schedule(REVIEW_MS, () => {
            const nextIndex = photoIndex + 1
            if (nextIndex >= TOTAL_PHOTOS) {
              setState((s) => ({ ...s, sessionActive: false, subphase: 'complete' }))
              if (onComplete) onComplete()
            } else {
              runCycleRef.current(nextIndex)
            }
          })
        })
      })
    },
    [schedule, onComplete]
  )
  runCycleRef.current = runCycle

  const startPhotoshoot = useCallback(() => {
    clearTimers()
    posesRef.current = pickPoses(TOTAL_PHOTOS)
    setState({ ...initialState, sessionActive: true })
    runCycleRef.current(0)
  }, [clearTimers, pickPoses])

  const retake = useCallback(
    (currentIndex) => {
      clearTimers()
      const currentPose = posesRef.current[currentIndex]
      posesRef.current[currentIndex] = pickReplacementPose(currentPose?.label)
      runCycleRef.current(currentIndex)
    },
    [clearTimers, pickReplacementPose]
  )

  return {
    ...state,
    startPhotoshoot,
    starting: false,
    startError: null,
    retake: () => retake(state.photoIndex),
  }
}
