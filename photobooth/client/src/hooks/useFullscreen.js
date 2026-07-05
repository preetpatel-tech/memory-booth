import { useCallback, useEffect, useRef, useState } from 'react'

function getFullscreenElement() {
  return (
    document.fullscreenElement ||
    document.webkitFullscreenElement ||
    document.mozFullScreenElement ||
    document.msFullscreenElement ||
    null
  )
}

function isFullscreenApiSupported() {
  const el = document.documentElement
  return !!(
    el.requestFullscreen ||
    el.webkitRequestFullscreen ||
    el.mozRequestFullScreen ||
    el.msRequestFullscreen
  )
}

/**
 * True device Fullscreen API on a container <div> is unsupported on iPhone
 * Safari (it only exists for <video> elements via webkitEnterFullscreen,
 * which takes over native playback controls and hides our overlay UI — not
 * what we want for a photobooth view). For that case we fall back to a
 * CSS-driven "pseudo fullscreen" the caller applies via the returned flag.
 */
export function useFullscreen(containerRef) {
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [isPseudo, setIsPseudo] = useState(false)
  const supported = useRef(isFullscreenApiSupported()).current

  useEffect(() => {
    function onChange() {
      setIsFullscreen(!!getFullscreenElement())
    }
    document.addEventListener('fullscreenchange', onChange)
    document.addEventListener('webkitfullscreenchange', onChange)
    return () => {
      document.removeEventListener('fullscreenchange', onChange)
      document.removeEventListener('webkitfullscreenchange', onChange)
    }
  }, [])

  const enter = useCallback(async () => {
    const el = containerRef.current
    if (!el) return
    if (supported) {
      try {
        if (el.requestFullscreen) await el.requestFullscreen()
        else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen()
        return
      } catch {
        // fall through to pseudo mode
      }
    }
    setIsPseudo(true)
  }, [containerRef, supported])

  const exit = useCallback(async () => {
    if (isPseudo) {
      setIsPseudo(false)
      return
    }
    try {
      if (document.exitFullscreen) await document.exitFullscreen()
      else if (document.webkitExitFullscreen) document.webkitExitFullscreen()
    } catch {
      // ignore
    }
  }, [isPseudo])

  const toggle = useCallback(() => {
    if (isFullscreen || isPseudo) exit()
    else enter()
  }, [isFullscreen, isPseudo, enter, exit])

  return { isFullscreen: isFullscreen || isPseudo, toggle, supported }
}
