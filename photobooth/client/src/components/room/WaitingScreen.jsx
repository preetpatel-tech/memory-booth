import { useEffect, useRef } from 'react'
import { motion } from 'framer-motion'
import { Heart, ArrowLeft } from 'lucide-react'
import ShareModal from '../modals/ShareModal.jsx'
import GlassCard from '../common/GlassCard.jsx'

export default function WaitingScreen({ userName, shareUrl, stream, onLeave }) {
  const videoRef = useRef(null)

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream
    }
  }, [stream])

  return (
    <div className="min-h-[100dvh] w-full flex flex-col items-center px-5 pt-8 pb-12 safe-top safe-bottom">
      <button
        onClick={onLeave}
        className="self-start inline-flex items-center gap-1.5 text-ink-soft hover:text-ink text-sm font-medium mb-6"
      >
        <ArrowLeft size={16} /> Back home
      </button>

      <div className="relative mb-3">
        <div className="w-40 h-40 sm:w-48 sm:h-48 rounded-[28px] overflow-hidden border-4 border-white shadow-soft bg-ink/5">
          {stream ? (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover scale-x-[-1]"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-ink-soft text-sm">
              Camera off
            </div>
          )}
        </div>
        <motion.span
          className="absolute -bottom-2 -right-2 w-9 h-9 rounded-full bg-rose flex items-center justify-center shadow-soft"
          animate={{ scale: [1, 1.12, 1] }}
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
        >
          <Heart size={16} className="text-white fill-white" />
        </motion.span>
      </div>
      <p className="text-sm text-ink-soft mb-1">That's you, {userName} 👋</p>

      <div className="flex items-center gap-1.5 mt-5 mb-7">
        {[0, 1, 2].map((i) => (
          <motion.span
            key={i}
            className="w-2 h-2 rounded-full bg-rose-deep"
            animate={{ opacity: [0.25, 1, 0.25] }}
            transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.2, ease: 'easeInOut' }}
          />
        ))}
      </div>

      <h2 className="font-display text-2xl sm:text-3xl text-center mb-2">
        Waiting for your partner…
      </h2>
      <p className="text-ink-soft text-center max-w-sm mb-8 text-sm sm:text-base">
        Send them the link or QR code below. The moment they join, your booth will open for both of you.
      </p>

      <ShareModal shareUrl={shareUrl} />

      <GlassCard className="mt-8 max-w-md w-full p-5 text-center">
        <p className="text-sm text-ink-soft">
          Tip: keep this tab open — we'll connect you automatically the instant they tap your link.
        </p>
      </GlassCard>
    </div>
  )
}
