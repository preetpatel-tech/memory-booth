import { useCallback, useMemo, useRef, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { RotateCcw, Heart } from 'lucide-react'
import AnimatedBackground from '../components/landing/AnimatedBackground.jsx'
import FloatingHearts from '../components/landing/FloatingHearts.jsx'
import GlassCard from '../components/common/GlassCard.jsx'
import Button from '../components/common/Button.jsx'
import Logo from '../components/common/Logo.jsx'
import StripPreview from '../components/strip/StripPreview.jsx'
import FilterStrip from '../components/strip/FilterStrip.jsx'
import CustomizationPanel from '../components/strip/CustomizationPanel.jsx'
import DownloadButton from '../components/strip/DownloadButton.jsx'
import { useCaptureContext } from '../context/CaptureContext.jsx'
import { useRoomContext } from '../context/RoomContext.jsx'
import { createHighResStripCanvas, downloadStripHighQuality } from '../utils/stripRenderer.js'
import { STRIP_BACKGROUNDS } from '../utils/stripBackgrounds.js'

const EXPORT_SCALE = 2 // stays within native 1280x720 photo resolution for every template — see stripRenderer.js

/**
 * The premium strip editor and final download page. Landing spot after
 * 'photoshoot-complete'. Everything here — template, filter, background,
 * border, text, stickers — renders through the same canvas pipeline
 * (stripRenderer.js) used for the final download, so the preview is always
 * exactly what gets saved, just at a higher pixel density for the export.
 *
 * The only two actions available once a strip exists are downloading it or
 * retaking the photos — no sharing, no QR codes, no cloud upload, by design.
 */
export default function Strip() {
  const { roomId } = useParams()
  const navigate = useNavigate()
  const { photos, clearPhotos } = useCaptureContext()
  const { isHost, userName, partner } = useRoomContext()
  const canvasRef = useRef(null)

  // /room/:roomId/strip always has a roomId (Couple mode); /solo/strip
  // never does. Every roomId-dependent bit below falls back to the Solo
  // route/filename instead — Couple mode's behavior is byte-for-byte
  // identical to before, since roomId is always truthy there.
  const backTarget = roomId ? `/room/${roomId}` : '/solo'

  const [template, setTemplate] = useState('classic')
  const [filterKey, setFilterKey] = useState('none')
  const [background, setBackground] = useState(STRIP_BACKGROUNDS[0].value)
  const [borderStyle, setBorderStyle] = useState('solid')
  const [borderColor, setBorderColor] = useState('#C65D74')
  const [textColor, setTextColor] = useState('#3A2C2E')
  const [fontKey, setFontKey] = useState('fraunces')
  const [stickers, setStickers] = useState([])
  const [activeStickerEmoji, setActiveStickerEmoji] = useState(null)

  const hasAnyPhotos = photos.some(Boolean)
  const thumbnailSrc = photos.find(Boolean) || null

  const namesLine = useMemo(() => {
    const hostName = isHost ? userName : partner.name
    const partnerName = isHost ? partner.name : userName
    if (hostName && partnerName) return `${hostName} \u2764 ${partnerName}`
    return hostName || partnerName || 'Us'
  }, [isHost, userName, partner.name])

  const dateLine = useMemo(
    () => new Date().toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }),
    []
  )

  const handleDownload = useCallback(async () => {
    // A fresh, standalone offscreen canvas at 2x pixel density — entirely
    // separate from the on-screen preview canvas, so a big export never
    // blocks or flickers what's currently displayed. Same exact options as
    // the live preview, so the file matches what was just seen, only sharper.
    const hiResCanvas = await createHighResStripCanvas(
      {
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
      },
      EXPORT_SCALE
    )
    const safeNames = namesLine.replace(/[^\w]+/g, '-').replace(/^-+|-+$/g, '') || 'strip'
    await downloadStripHighQuality(hiResCanvas, `lovelapse-${safeNames}-${roomId || 'solo'}.png`)
  }, [photos, template, filterKey, background, borderStyle, borderColor, textColor, fontKey, namesLine, dateLine, stickers, roomId])

  function handleClearStickers() {
    setStickers([])
  }

  function handleRetake() {
    // "Restarts the entire photo session" — clear every captured frame now
    // rather than waiting for the next photoshoot to silently overwrite
    // them, so nothing stale lingers if the room is left before six new
    // photos are taken.
    clearPhotos()
    navigate(backTarget)
  }

  if (!hasAnyPhotos) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.4 }}
        className="relative min-h-[100dvh] flex items-center justify-center px-5"
      >
        <AnimatedBackground />
        <GlassCard deep className="max-w-sm w-full p-7 text-center">
          <h2 className="font-display text-2xl mb-2">No photos yet</h2>
          <p className="text-ink-soft text-sm mb-6">
            {roomId
              ? 'Head back to your room to start a photoshoot with your partner.'
              : 'Head back to the booth to start a solo photoshoot.'}
          </p>
          <Button full onClick={() => navigate(backTarget)}>Back to the booth</Button>
        </GlassCard>
      </motion.div>
    )
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.45, ease: 'easeOut' }}
      className="relative min-h-[100dvh] flex flex-col items-center px-4 sm:px-6 pt-6 pb-14 safe-top safe-bottom"
    >
      <AnimatedBackground />
      <FloatingHearts count={8} />

      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.05 }}
        className="w-full max-w-5xl flex items-center justify-between mb-6"
      >
        <Logo />
        <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide uppercase text-rose-deep bg-rose/10 px-3 py-1.5 rounded-full">
          <Heart size={13} className="fill-rose-deep" /> Six moments, together
        </span>
      </motion.div>

      <motion.h1
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, delay: 0.1 }}
        className="font-display text-3xl sm:text-4xl text-center mb-6"
      >
        Make it yours
      </motion.h1>

      <div className="w-full max-w-5xl grid lg:grid-cols-[1fr_1.1fr] gap-6 items-start">
        {/* preview + actions column */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.15 }}
          className="flex flex-col items-center gap-5 lg:sticky lg:top-6"
        >
          <StripPreview
            canvasRef={canvasRef}
            photos={photos}
            template={template}
            filterKey={filterKey}
            background={background}
            borderStyle={borderStyle}
            borderColor={borderColor}
            textColor={textColor}
            fontKey={fontKey}
            namesLine={namesLine}
            dateLine={dateLine}
            stickers={stickers}
            onStickersChange={setStickers}
            activeStickerEmoji={activeStickerEmoji}
          />

          <div className="flex flex-col gap-3 w-full max-w-sm">
            <DownloadButton onDownload={handleDownload} label="Download Photobooth Strip" />
            <motion.button
              onClick={handleRetake}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              className="no-tap-highlight w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full font-semibold text-sm text-ink bg-white/70 border border-ink/10 hover:bg-white transition-colors"
            >
              <RotateCcw size={18} /> Retake Photos
            </motion.button>
          </div>

          <p className="text-xs text-ink-soft text-center max-w-xs">
            Your photos live only on this device — nothing was uploaded anywhere.
          </p>
        </motion.div>

        {/* customization column */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.22 }}
        >
          <GlassCard deep className="p-5 sm:p-6 w-full">
            <FilterStrip thumbnailSrc={thumbnailSrc} activeFilter={filterKey} onSelect={setFilterKey} />
            <div className="h-px bg-ink/10 my-5" />
            <CustomizationPanel
              template={template}
              setTemplate={setTemplate}
              background={background}
              setBackground={setBackground}
              borderStyle={borderStyle}
              setBorderStyle={setBorderStyle}
              borderColor={borderColor}
              setBorderColor={setBorderColor}
              textColor={textColor}
              setTextColor={setTextColor}
              fontKey={fontKey}
              setFontKey={setFontKey}
              activeStickerEmoji={activeStickerEmoji}
              setActiveStickerEmoji={setActiveStickerEmoji}
              stickerCount={stickers.length}
              onClearStickers={handleClearStickers}
            />
          </GlassCard>
        </motion.div>
      </div>
    </motion.div>
  )
}
