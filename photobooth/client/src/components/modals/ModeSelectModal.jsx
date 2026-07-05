import { useEffect } from 'react'
import { motion } from 'framer-motion'
import { Camera, Users, ArrowRight } from 'lucide-react'
import GlassCard from '../common/GlassCard.jsx'

/**
 * The very first step of "Open Photobooth" — choose Solo or Couple before
 * anything else happens. Couple mode continues into the exact same
 * onboarding/room flow that already existed; Solo mode skips rooms
 * entirely. Styled to match OnboardingModal/JoinModal exactly (same
 * overlay, same GlassCard, same motion patterns) so it feels like part of
 * the same flow rather than a bolted-on screen.
 */
export default function ModeSelectModal({ onClose, onSelectSolo, onSelectCouple }) {
  useEffect(() => {
    function handleKeyDown(e) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  return (
    <motion.div
      role="dialog"
      aria-modal="true"
      aria-label="Choose a photobooth mode"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-ink/40 backdrop-blur-sm p-0 sm:p-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <motion.div
        initial={{ y: 60, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 40, opacity: 0 }}
        transition={{ type: 'spring', damping: 26, stiffness: 260 }}
        className="w-full sm:max-w-md"
      >
        <GlassCard deep className="p-7 pb-9 sm:p-8 rounded-b-none sm:rounded-[28px] safe-bottom">
          <div className="text-center mb-6">
            <h3 className="font-display text-2xl mb-2">Choose your photobooth</h3>
            <p className="text-ink-soft text-sm leading-relaxed">
              You can always come back and pick the other one later.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <motion.button
              whileHover={{ scale: 1.02, y: -1 }}
              whileTap={{ scale: 0.98 }}
              onClick={onSelectSolo}
              className="no-tap-highlight w-full flex items-center gap-4 text-left p-4 rounded-2xl border-2 border-ink/10 bg-white/70 hover:bg-white hover:border-rose transition-colors"
            >
              <span className="shrink-0 w-12 h-12 rounded-full bg-rose/15 flex items-center justify-center">
                <Camera size={22} className="text-rose-deep" />
              </span>
              <span className="flex-1">
                <span className="block font-display text-lg leading-tight">Solo Photobooth</span>
                <span className="block text-ink-soft text-xs mt-0.5">Just you — no room, no waiting</span>
              </span>
              <ArrowRight size={18} className="text-ink-soft shrink-0" />
            </motion.button>

            <motion.button
              whileHover={{ scale: 1.02, y: -1 }}
              whileTap={{ scale: 0.98 }}
              onClick={onSelectCouple}
              className="no-tap-highlight w-full flex items-center gap-4 text-left p-4 rounded-2xl border-2 border-ink/10 bg-white/70 hover:bg-white hover:border-rose transition-colors"
            >
              <span className="shrink-0 w-12 h-12 rounded-full bg-rose/15 flex items-center justify-center">
                <Users size={22} className="text-rose-deep" />
              </span>
              <span className="flex-1">
                <span className="block font-display text-lg leading-tight">Couple Photobooth</span>
                <span className="block text-ink-soft text-xs mt-0.5">Share a room link and connect live</span>
              </span>
              <ArrowRight size={18} className="text-ink-soft shrink-0" />
            </motion.button>
          </div>

          <button
            onClick={onClose}
            className="mt-5 w-full text-center text-sm text-ink-soft hover:text-ink underline-offset-4 hover:underline"
          >
            Cancel
          </button>
        </GlassCard>
      </motion.div>
    </motion.div>
  )
}
