import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { RotateCcw, Camera } from 'lucide-react'
import { REVIEW_MS } from '../../utils/captureTiming.js'

function ProgressDots({ current, total }) {
  return (
    <div className="flex items-center gap-1.5">
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          className={`h-1.5 rounded-full transition-all duration-300 ${
            i < current ? 'w-4 bg-rose-deep' : i === current ? 'w-6 bg-white' : 'w-1.5 bg-white/30'
          }`}
        />
      ))}
    </div>
  )
}

/** Countdown-synced progress bar for the retake review window. */
function ReviewTimerBar({ reviewUntilLocal }) {
  const [pct, setPct] = useState(100)

  useEffect(() => {
    if (!reviewUntilLocal) return
    let raf
    const start = reviewUntilLocal - REVIEW_MS
    function tick() {
      const remaining = reviewUntilLocal - Date.now()
      const p = Math.max(0, Math.min(100, (remaining / (reviewUntilLocal - start)) * 100))
      setPct(p)
      if (remaining > 0) raf = requestAnimationFrame(tick)
    }
    tick()
    return () => cancelAnimationFrame(raf)
  }, [reviewUntilLocal])

  return (
    <div className="w-full h-1 bg-white/20 rounded-full overflow-hidden">
      <div className="h-full bg-rose-deep" style={{ width: `${pct}%`, transition: 'width 80ms linear' }} />
    </div>
  )
}

export default function CaptureOverlay({ session, flashActive, onRetake, photos }) {
  const { sessionActive, subphase, photoIndex, totalPhotos, pose, countdownNumber, reviewUntilLocal } = session
  const thumbnail = photos?.[photoIndex]

  if (!sessionActive) return null

  return (
    <div className="absolute inset-0 z-40 pointer-events-none">
      {/* flash */}
      <AnimatePresence>
        {flashActive && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="absolute inset-0 bg-white z-50"
          />
        )}
      </AnimatePresence>

      {/* top progress */}
      <div className="absolute top-16 sm:top-20 inset-x-0 flex flex-col items-center gap-2 px-4 safe-top">
        <span className="text-white/90 text-xs font-semibold bg-ink/50 backdrop-blur-sm px-3 py-1 rounded-full">
          Photo {photoIndex + 1} of {totalPhotos}
        </span>
        <ProgressDots current={photoIndex} total={totalPhotos} />
      </div>

      {/* center stage: pose label, countdown, smile */}
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-4">
        <AnimatePresence mode="wait">
          {(subphase === 'pose' || subphase === 'counting') && pose && (
            <motion.div
              key="pose"
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="bg-ink/55 backdrop-blur-md px-6 py-3 rounded-full"
            >
              <p className="font-display text-xl sm:text-2xl text-white text-center">{pose.label}</p>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence mode="wait">
          {subphase === 'counting' && countdownNumber && (
            <motion.div
              key={countdownNumber}
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 1.4, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 18 }}
              className="font-display font-semibold text-white text-[7rem] sm:text-[9rem] leading-none drop-shadow-[0_4px_24px_rgba(0,0,0,0.45)]"
            >
              {countdownNumber}
            </motion.div>
          )}
          {subphase === 'smile' && (
            <motion.div
              key="smile"
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 1.1, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 260, damping: 16 }}
              className="font-display font-semibold text-white text-5xl sm:text-6xl drop-shadow-[0_4px_24px_rgba(0,0,0,0.45)]"
            >
              Smile 😊
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* review / retake */}
      <AnimatePresence>
        {subphase === 'reviewing' && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
            className="absolute bottom-0 inset-x-0 pointer-events-auto px-5 pb-6 pt-14 bg-gradient-to-t from-ink/80 to-transparent safe-bottom"
          >
            <div className="max-w-sm mx-auto flex flex-col items-center gap-3">
              {thumbnail && (
                <img
                  src={thumbnail}
                  alt={`Photo ${photoIndex + 1} preview`}
                  className="w-40 sm:w-48 rounded-xl shadow-soft border-2 border-white/80"
                />
              )}
              <div className="flex items-center gap-2 text-white/90 text-sm">
                <Camera size={15} />
                Got it! Moving on shortly…
              </div>
              <ReviewTimerBar reviewUntilLocal={reviewUntilLocal} />
              <button
                onClick={onRetake}
                className="no-tap-highlight inline-flex items-center gap-2 bg-white/15 hover:bg-white/25 border border-white/25 text-white font-semibold text-sm px-5 py-2.5 rounded-full backdrop-blur-md active:scale-95 transition"
              >
                <RotateCcw size={16} /> Retake this photo
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
