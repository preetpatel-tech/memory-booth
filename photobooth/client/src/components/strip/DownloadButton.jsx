import { useState, useCallback, useRef } from 'react'
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion'
import { Download, Loader2, Check, AlertTriangle, Heart } from 'lucide-react'

const BURST_HEARTS = Array.from({ length: 6 }, (_, i) => ({
  id: i,
  angle: (360 / 6) * i + Math.random() * 20 - 10,
  distance: 46 + Math.random() * 18,
  delay: Math.random() * 0.08,
}))

/**
 * States:
 *   idle       — default, gentle looping glow to invite the tap
 *   preparing  — high-res canvas is being generated + encoded (async, can
 *                take a beat for a large PNG) — spinner, button disabled
 *   success    — download was successfully handed off to the browser —
 *                checkmark + a brief heart-burst flourish
 *   error      — generation or the browser download call itself failed —
 *                clear message, button becomes a retry affordance
 */
export default function DownloadButton({ onDownload, label = 'Download Photobooth Strip' }) {
  const [state, setState] = useState('idle')
  const timerRef = useRef(null)
  const reduceMotion = useReducedMotion()

  const handleClick = useCallback(async () => {
    if (state === 'preparing') return
    clearTimeout(timerRef.current)
    setState('preparing')
    try {
      await onDownload()
      setState('success')
      timerRef.current = setTimeout(() => setState('idle'), 2600)
    } catch {
      setState('error')
      timerRef.current = setTimeout(() => setState('idle'), 3400)
    }
  }, [state, onDownload])

  const content = {
    idle: { icon: Download, text: label },
    preparing: { icon: Loader2, text: 'Preparing your download…' },
    success: { icon: Check, text: 'Downloaded!' },
    error: { icon: AlertTriangle, text: "Couldn't download — tap to retry" },
  }[state]

  const Icon = content.icon

  return (
    <div className="relative inline-flex w-full">
      {/* ambient glow pulse, idle only */}
      {state === 'idle' && (
        <motion.span
          aria-hidden="true"
          className="absolute inset-0 rounded-full bg-rose-deep/40 blur-xl"
          animate={reduceMotion ? { opacity: 0.5 } : { opacity: [0.35, 0.65, 0.35], scale: [0.97, 1.03, 0.97] }}
          transition={reduceMotion ? { duration: 0 } : { duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}

      {/* success heart burst */}
      <AnimatePresence>
        {state === 'success' &&
          BURST_HEARTS.map((h) => (
            <motion.span
              key={h.id}
              className="absolute left-1/2 top-1/2 text-rose-deep pointer-events-none"
              initial={{ x: '-50%', y: '-50%', opacity: 1, scale: 0.4 }}
              animate={{
                x: `calc(-50% + ${Math.cos((h.angle * Math.PI) / 180) * h.distance}px)`,
                y: `calc(-50% + ${Math.sin((h.angle * Math.PI) / 180) * h.distance}px)`,
                opacity: 0,
                scale: 1,
              }}
              transition={{ duration: 0.8, delay: h.delay, ease: 'easeOut' }}
            >
              <Heart size={14} className="fill-rose-deep" />
            </motion.span>
          ))}
      </AnimatePresence>

      <motion.button
        onClick={handleClick}
        disabled={state === 'preparing'}
        whileHover={state === 'idle' ? { scale: 1.03, y: -1 } : {}}
        whileTap={state !== 'preparing' ? { scale: 0.96 } : {}}
        className={`no-tap-highlight relative w-full inline-flex items-center justify-center gap-2.5 px-7 py-4 rounded-full font-semibold text-base shadow-glow transition-colors duration-300 ${
          state === 'error'
            ? 'bg-ink text-white'
            : state === 'success'
              ? 'bg-gradient-to-r from-emerald-500 to-emerald-600 text-white'
              : 'bg-gradient-to-r from-rose to-rose-deep text-white'
        } disabled:cursor-wait`}
      >
        <AnimatePresence mode="wait">
          <motion.span
            key={state}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="inline-flex items-center gap-2.5"
          >
            <Icon size={20} className={state === 'preparing' ? 'animate-spin' : ''} />
            <span>{content.text}</span>
          </motion.span>
        </AnimatePresence>
      </motion.button>
    </div>
  )
}
