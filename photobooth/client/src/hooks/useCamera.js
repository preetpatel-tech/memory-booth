import { useState, useRef, useCallback, useEffect, useMemo } from 'react'

/**
 * Handles requesting and tearing down the local camera stream, including
 * switching between front (user) and rear (environment) cameras.
 * Must be triggered from a user gesture (tap) to satisfy Safari/iOS
 * autoplay & permission rules — call requestCamera() inside a click handler.
 */
export function useCamera() {
  const [stream, setStream] = useState(null)
  const [status, setStatus] = useState('idle') // idle | requesting | granted | denied | unsupported
  const [error, setError] = useState(null)
  const [facingMode, setFacingMode] = useState('user') // 'user' | 'environment'
  const [switching, setSwitching] = useState(false)
  const [hasMultipleCameras, setHasMultipleCameras] = useState(true) // optimistic until proven otherwise
  const streamRef = useRef(null)

  const getStream = useCallback(async (mode) => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setStatus('unsupported')
      setError('This browser does not support camera access. Try Safari or Chrome.')
      return null
    }
    return navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: { ideal: mode },
        width: { ideal: 1280 },
        height: { ideal: 1280 },
      },
      audio: false,
    })
  }, [])

  const requestCamera = useCallback(async () => {
    setStatus('requesting')
    setError(null)
    try {
      const mediaStream = await getStream(facingMode)
      if (!mediaStream) return null

      // Release any previous stream first — calling requestCamera() again
      // (e.g. re-entering a room after visiting the strip page) would
      // otherwise leak the old tracks and leave a phantom camera-in-use
      // indicator running alongside the new one.
      if (streamRef.current && streamRef.current !== mediaStream) {
        streamRef.current.getTracks().forEach((track) => track.stop())
      }

      streamRef.current = mediaStream
      setStream(mediaStream)
      setStatus('granted')

      // Once we have permission, we can check for a second physical camera
      // (device labels are only populated after a permission grant).
      try {
        const devices = await navigator.mediaDevices.enumerateDevices()
        const cams = devices.filter((d) => d.kind === 'videoinput')
        setHasMultipleCameras(cams.length > 1)
      } catch {
        // non-fatal — leave the optimistic default
      }

      return mediaStream
    } catch (err) {
      setStatus('denied')
      if (err && err.name === 'NotAllowedError') {
        setError('Camera access was denied. Enable it in your browser settings to continue.')
      } else if (err && err.name === 'NotFoundError') {
        setError('No camera was found on this device.')
      } else if (err && err.name === 'NotReadableError') {
        setError('Your camera is already in use by another app.')
      } else {
        setError('Something went wrong accessing your camera. Please try again.')
      }
      return null
    }
  }, [facingMode, getStream])

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
      setStream(null)
      setStatus('idle')
    }
  }, [])

  /**
   * Swaps facingMode and re-acquires the camera. Returns the fresh
   * MediaStream (or null on failure) so callers — namely the WebRTC layer —
   * can replaceTrack() on the live peer connection without a full
   * renegotiation.
   */
  const switchCamera = useCallback(async () => {
    if (switching) return null
    const nextMode = facingMode === 'user' ? 'environment' : 'user'
    setSwitching(true)
    try {
      const newStream = await getStream(nextMode)
      if (!newStream) return null

      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop())
      }
      streamRef.current = newStream
      setStream(newStream)
      setFacingMode(nextMode)
      return newStream
    } catch {
      // Device only has one camera, or the requested facing mode isn't
      // available — keep the existing stream untouched.
      setHasMultipleCameras(false)
      return null
    } finally {
      setSwitching(false)
    }
  }, [facingMode, switching, getStream])

  // Always release the camera if the component unmounts (route change, etc.)
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop())
      }
    }
  }, [])

  return useMemo(
    () => ({
      stream,
      status,
      error,
      facingMode,
      switching,
      hasMultipleCameras,
      requestCamera,
      stopCamera,
      switchCamera,
    }),
    [stream, status, error, facingMode, switching, hasMultipleCameras, requestCamera, stopCamera, switchCamera]
  )
}
