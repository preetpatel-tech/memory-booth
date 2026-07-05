import { useRef } from 'react'
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion'
import { Heart } from 'lucide-react'

const FRAMES = [
  { gradient: 'from-rose-light to-blush', label: 'take one', tilt: -3 },
  { gradient: 'from-gold-light to-cream-deep', label: 'take two', tilt: 2 },
  { gradient: 'from-blush to-rose-light', label: 'take three', tilt: -2 },
]

/**
 * The page's signature visual: a real photobooth strip, pinned by a
 * heart-shaped clip, swaying gently and tilting toward the cursor —
 * standing in for the literal product (a synchronized photo strip)
 * rather than an abstract gradient blob.
 */
export default function PhotoStripHero() {
  const ref = useRef(null)
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const rotate = useSpring(useTransform(mx, [-200, 200], [-10, 10]), { stiffness: 80, damping: 14 })
  const translate = useSpring(useTransform(my, [-200, 200], [-6, 6]), { stiffness: 80, damping: 14 })

  function handleMouseMove(e) {
    const rect = ref.current?.getBoundingClientRect()
    if (!rect) return
    mx.set(e.clientX - (rect.left + rect.width / 2))
    my.set(e.clientY - (rect.top + rect.height / 3))
  }

  function handleMouseLeave() {
    mx.set(0)
    my.set(0)
  }

  return (
    <div
      ref={ref}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative w-[230px] sm:w-[260px] mx-auto select-none"
      style={{ perspective: 800 }}
    >
      {/* string the strip hangs from */}
      <div className="absolute left-1/2 -translate-x-1/2 -top-10 w-px h-10 bg-ink/15" />

      {/* heart clip */}
      <div className="absolute left-1/2 -translate-x-1/2 -top-3 z-20">
        <Heart size={26} className="text-rose-deep fill-rose-deep drop-shadow-sm" />
      </div>

      <motion.div
        className="animate-sway origin-top"
        style={{ rotate, x: translate }}
      >
        <div className="bg-cream-soft rounded-2xl shadow-soft p-3 pb-5 border border-white/80">
          <div className="flex flex-col gap-3">
            {FRAMES.map((f, i) => (
              <div
                key={i}
                className={`relative aspect-[4/3] rounded-lg bg-gradient-to-br ${f.gradient} overflow-hidden`}
                style={{ transform: `rotate(${f.tilt * 0.3}deg)` }}
              >
                <div className="absolute inset-0 flex items-center justify-center">
                  <Heart size={28} className="text-white/70 fill-white/40" />
                </div>
                <span className="absolute bottom-1.5 left-2 text-[10px] font-body tracking-wide text-white/85">
                  {f.label}
                </span>
              </div>
            ))}
          </div>
          <p className="text-center font-script text-rose-deep text-lg mt-3 -mb-1">
            us, today
          </p>
        </div>
      </motion.div>
    </div>
  )
}
