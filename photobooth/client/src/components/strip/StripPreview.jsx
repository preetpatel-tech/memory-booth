import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Heart } from 'lucide-react'
import { renderStripToCanvas } from '../../utils/stripRenderer.js'

function canvasPointFromEvent(canvas, e) {
  const rect = canvas.getBoundingClientRect()
  const scaleX = canvas.width / rect.width
  const scaleY = canvas.height / rect.height
  return {
    x: (e.clientX - rect.left) * scaleX,
    y: (e.clientY - rect.top) * scaleY,
  }
}

export default function StripPreview({
  canvasRef,
  photos,
  template,
  filterKey,
  background,
  borderStyle,
  borderColor,
  textColor,
  fontKey,
  namesLine,
  dateLine,
  stickers,
  onStickersChange,
  activeStickerEmoji,
}) {
  const stickersRef = useRef(stickers)
  stickersRef.current = stickers
  const dragRef = useRef(null)
  const activeStickerRef = useRef(activeStickerEmoji)
  activeStickerRef.current = activeStickerEmoji

  // Only the very first render (loading source photos + the chosen webfont)
  // takes any noticeable time — everything after that is cache-warm and
  // near-instant, so we only show the "preparing" overlay once rather than
  // flashing it on every template/filter tweak, which would feel janky
  // rather than premium.
  const [isReady, setIsReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    const canvas = canvasRef.current
    if (!canvas) return
    renderStripToCanvas(canvas, {
      photos,
      template,
      filterKey,
      background,
      borderStyle,
      borderColor,
      textColor,
      fontKey,
      namesLine,
      dateLine,
      stickers,
    })
      .then(() => {
        if (!cancelled) setIsReady(true)
      })
      .catch(() => {
        // a transient image-load failure isn't fatal — the next dependency
        // change will re-render anyway; still reveal the canvas so the
        // person isn't stuck staring at a spinner forever
        if (!cancelled) setIsReady(true)
      })
    return () => {
      cancelled = true
    }
  }, [
    canvasRef,
    photos,
    template,
    filterKey,
    background,
    borderStyle,
    borderColor,
    textColor,
    fontKey,
    namesLine,
    dateLine,
    stickers,
  ])

  function hitTestSticker(point, canvas) {
    const hitRadius = Math.max(30, canvas.width * 0.07)
    const list = stickersRef.current
    for (let i = list.length - 1; i >= 0; i--) {
      const s = list[i]
      const sx = s.xPct * canvas.width
      const sy = s.yPct * canvas.height
      const dist = Math.hypot(point.x - sx, point.y - sy)
      if (dist <= hitRadius) return s
    }
    return null
  }

  function handlePointerDown(e) {
    const canvas = canvasRef.current
    if (!canvas) return
    const point = canvasPointFromEvent(canvas, e)
    const hit = hitTestSticker(point, canvas)
    if (hit) {
      canvas.setPointerCapture(e.pointerId)
      dragRef.current = { id: hit.id, moved: false }
    } else {
      dragRef.current = { id: null, moved: false }
    }
  }

  function handlePointerMove(e) {
    const drag = dragRef.current
    if (!drag) return
    const canvas = canvasRef.current
    if (!canvas) return
    const point = canvasPointFromEvent(canvas, e)

    if (drag.id) {
      drag.moved = true
      const xPct = Math.min(0.96, Math.max(0.04, point.x / canvas.width))
      const yPct = Math.min(0.96, Math.max(0.04, point.y / canvas.height))
      onStickersChange(stickersRef.current.map((s) => (s.id === drag.id ? { ...s, xPct, yPct } : s)))
    }
  }

  function handlePointerUp(e) {
    const drag = dragRef.current
    dragRef.current = null
    const canvas = canvasRef.current
    if (!drag || !canvas) return

    if (drag.id) {
      // tap (no movement) on an existing sticker removes it; a real drag
      // just commits the new position, already applied in handlePointerMove
      if (!drag.moved) {
        onStickersChange(stickersRef.current.filter((s) => s.id !== drag.id))
      }
      return
    }

    // tapped empty space — place the currently selected sticker, if any
    if (activeStickerRef.current) {
      const point = canvasPointFromEvent(canvas, e)
      const xPct = Math.min(0.94, Math.max(0.06, point.x / canvas.width))
      const yPct = Math.min(0.94, Math.max(0.06, point.y / canvas.height))
      const newSticker = {
        id: `sticker-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        emoji: activeStickerRef.current,
        xPct,
        yPct,
        rotation: Math.random() * 24 - 12,
        scale: 1,
      }
      onStickersChange([...stickersRef.current, newSticker])
    }
  }

  return (
    <div className="relative w-full flex justify-center">
      <AnimatePresence>
        {!isReady && (
          <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
            className="absolute inset-0 flex flex-col items-center justify-center gap-3 rounded-[26px] bg-white/60 backdrop-blur-sm z-10"
            style={{ minHeight: 320 }}
          >
            <motion.span
              animate={{ scale: [1, 1.15, 1] }}
              transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
              className="w-12 h-12 rounded-full bg-rose/20 flex items-center justify-center"
            >
              <Heart size={22} className="text-rose-deep fill-rose-deep" />
            </motion.span>
            <p className="text-sm font-medium text-ink-soft">Preparing your strip…</p>
          </motion.div>
        )}
      </AnimatePresence>

      <motion.canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={() => {
          dragRef.current = null
        }}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: isReady ? 1 : 0, y: isReady ? 0 : 12 }}
        transition={{ duration: 0.45, ease: 'easeOut' }}
        className="max-w-full h-auto rounded-[26px] shadow-soft touch-none"
        style={{ maxHeight: '70vh' }}
      />
    </div>
  )
}
