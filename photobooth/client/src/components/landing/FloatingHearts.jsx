import { useMemo } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { Heart } from 'lucide-react'

// Deterministic-ish randomness so hearts feel organic without re-rolling on
// every render — generated once per mount via useMemo.
function useHearts(count) {
  return useMemo(() => {
    return Array.from({ length: count }).map((_, i) => ({
      id: i,
      left: Math.random() * 100,
      top: Math.random() * 100,
      size: 10 + Math.random() * 18,
      duration: 10 + Math.random() * 14,
      delay: Math.random() * 10,
      drift: (Math.random() - 0.5) * 120,
      opacity: 0.15 + Math.random() * 0.3,
    }))
  }, [count])
}

export default function FloatingHearts({ count = 16 }) {
  const hearts = useHearts(count)
  // This is purely decorative and, unlike CSS animations, framer-motion's
  // JS-driven transforms don't automatically respect the OS-level
  // prefers-reduced-motion setting — useReducedMotion() reads it directly
  // so people who've asked for less motion actually get a static scene
  // here instead of an endless drifting loop.
  const reduceMotion = useReducedMotion()

  return (
    <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none" aria-hidden="true">
      {hearts.map((h) =>
        reduceMotion ? (
          <Heart
            key={h.id}
            size={h.size}
            className="absolute fill-current text-rose"
            style={{ left: `${h.left}%`, top: `${h.top}%`, opacity: h.opacity }}
          />
        ) : (
          <motion.div
            key={h.id}
            className="absolute bottom-0 text-rose"
            style={{ left: `${h.left}%`, opacity: h.opacity }}
            initial={{ y: '10vh', x: 0, rotate: -8 }}
            animate={{
              y: '-120vh',
              x: [0, h.drift, 0],
              rotate: [-8, 8, -8],
            }}
            transition={{
              duration: h.duration,
              delay: h.delay,
              repeat: Infinity,
              ease: 'linear',
              x: { duration: h.duration / 2, repeat: Infinity, ease: 'easeInOut' },
              rotate: { duration: h.duration / 3, repeat: Infinity, ease: 'easeInOut' },
            }}
          >
            <Heart size={h.size} className="fill-current" />
          </motion.div>
        )
      )}
    </div>
  )
}
