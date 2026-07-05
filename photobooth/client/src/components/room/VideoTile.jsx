import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { CameraOff, Loader2 } from 'lucide-react'

/**
 * Forwards the underlying <video> DOM element (not a wrapper) so a parent
 * (LiveRoom) can read frames straight out of it for the composite capture —
 * both the local and remote feeds are already playing in the DOM via
 * WebRTC, so capture is just a canvas draw from these elements, no extra
 * network round trip.
 *
 * The <video> element itself is ALWAYS mounted, even with no stream — the
 * "no stream yet" / "camera denied" state is an overlay drawn on top,
 * never a replacement. This matters beyond visuals: if the video element
 * were conditionally unmounted whenever `stream` is falsy, the forwarded
 * ref would briefly go null every time that happened (e.g. a partner's
 * feed blips during a reconnect) — and if the synchronized photo capture
 * fires in that exact instant, it would read a null ref instead of a real
 * (if empty) video element. Keeping the element permanently mounted avoids
 * that race entirely.
 */
const VideoTile = forwardRef(function VideoTile(
  { stream, name, isLocal = false, mirror = false, cameraDenied = false, waitingLabel = null, className = '' },
  forwardedRef
) {
  const videoRef = useRef(null)
  useImperativeHandle(forwardedRef, () => videoRef.current, [])

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.srcObject = stream || null
    }
  }, [stream])

  return (
    <div className={`relative w-full h-full bg-ink/90 overflow-hidden ${className}`}>
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={isLocal}
        aria-label={name ? `${name}'s camera` : 'Camera preview'}
        className={`w-full h-full object-cover ${mirror ? 'scale-x-[-1]' : ''}`}
      />

      <AnimatePresence>
        {!stream && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-gradient-to-br from-ink to-ink-soft/60 px-6 text-center"
          >
            {cameraDenied ? (
              <>
                <CameraOff size={28} className="text-white/70" aria-hidden="true" />
                <p className="text-white/80 text-sm">Camera unavailable</p>
              </>
            ) : (
              <>
                <Loader2 size={26} className="text-white/70 animate-spin" aria-hidden="true" />
                <p className="text-white/70 text-sm">{waitingLabel || 'Connecting…'}</p>
              </>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {name && (
        <motion.span
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          className="absolute bottom-3 left-3 text-xs sm:text-sm font-semibold text-white bg-ink/50 backdrop-blur-sm px-2.5 py-1 rounded-full"
        >
          {name}
        </motion.span>
      )}
    </div>
  )
})

export default VideoTile
