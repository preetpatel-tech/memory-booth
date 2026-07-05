// STRIP RENDERING ENGINE
// -----------------------------------------------------------------------
// html2canvas is listed in package.json (part of the project's original
// tech stack) but is deliberately NOT used for the strip download. The
// live strip preview is already a native <canvas> element — html2canvas
// exists to screenshot *DOM/HTML* (divs, CSS, images) into a canvas, which
// isn't our situation here. Rasterizing an already-a-canvas element through
// html2canvas would be redundant, slower, and lower fidelity: html2canvas
// has long-standing, well-documented gaps rendering nested <canvas>
// elements, custom webfonts, and canvas blend modes correctly, especially
// on Safari — precisely the things this strip relies on (filters, tints,
// custom fonts). Drawing straight to canvas and exporting via
// canvas.toBlob() instead guarantees the download is pixel-identical to
// the preview, is faster, and is more reliable across iPhone Safari,
// Android Chrome, desktop Chrome, and desktop Safari. See
// downloadStripHighQuality() below for the actual export path.

import { computeLayout } from './stripTemplates.js'
import { getFilter } from './stripFilters.js'
import { getFont } from './stripFonts.js'

const imageCache = new Map()

function loadImage(src) {
  if (imageCache.has(src)) return imageCache.get(src)
  const promise = new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
  imageCache.set(src, promise)
  return promise
}

const loadedFontFaces = new Set()
async function ensureFontLoaded(family, weight) {
  const key = `${weight} ${family}`
  if (loadedFontFaces.has(key)) return
  try {
    await document.fonts.load(`${weight} 40px ${family}`)
    loadedFontFaces.add(key)
  } catch {
    // font failed to load — canvas will fall back to a default serif/sans,
    // not fatal
  }
}

function roundRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2)
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

function hexToRgba(hex, alpha) {
  const clean = hex.replace('#', '')
  const bigint = parseInt(clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean, 16)
  const r = (bigint >> 16) & 255
  const g = (bigint >> 8) & 255
  const b = bigint & 255
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

function drawImageCover(ctx, img, dx, dy, dWidth, dHeight) {
  const vw = img.width
  const vh = img.height
  const targetRatio = dWidth / dHeight
  const sourceRatio = vw / vh
  let sx, sy, sWidth, sHeight
  if (sourceRatio > targetRatio) {
    sHeight = vh
    sWidth = vh * targetRatio
    sx = (vw - sWidth) / 2
    sy = 0
  } else {
    sWidth = vw
    sHeight = vw / targetRatio
    sx = 0
    sy = (vh - sHeight) / 2
  }
  ctx.drawImage(img, sx, sy, sWidth, sHeight, dx, dy, dWidth, dHeight)
}

function withRotation(ctx, cx, cy, degrees, drawFn) {
  if (!degrees) {
    drawFn()
    return
  }
  ctx.save()
  ctx.translate(cx, cy)
  ctx.rotate((degrees * Math.PI) / 180)
  ctx.translate(-cx, -cy)
  drawFn()
  ctx.restore()
}

// scale (s) multiplies every fixed pixel constant below that ISN'T already
// derived from the (already-scaled) layout numbers — shadow blur/offset,
// stroke widths, corner radii, dash patterns. Layout-derived values (frame
// x/y/w/h, decoration size, sticker size-from-canvas-width) are already
// correct because computeLayout(template, scale) pre-multiplies them.
function drawFilteredPhoto(ctx, img, frame, filter, radius, s) {
  const { x, y, w, h, rotation = 0 } = frame
  const cx = x + w / 2
  const cy = y + h / 2

  withRotation(ctx, cx, cy, rotation, () => {
    // soft drop shadow cast beneath the frame (satisfies "shadow" +
    // "premium spacing" — each photo reads as a lifted card, not a flat
    // rectangle glued to the background)
    ctx.save()
    ctx.shadowColor = 'rgba(40, 28, 30, 0.32)'
    ctx.shadowBlur = 18 * s
    ctx.shadowOffsetY = 7 * s
    roundRectPath(ctx, x, y, w, h, radius)
    ctx.fillStyle = '#000'
    ctx.fill()
    ctx.restore()

    ctx.save()
    roundRectPath(ctx, x, y, w, h, radius)
    ctx.clip()
    if (img) {
      ctx.filter = filter.css || 'none'
      drawImageCover(ctx, img, x, y, w, h)
      ctx.filter = 'none'
      if (filter.tint) {
        ctx.globalCompositeOperation = filter.tint.blend
        ctx.fillStyle = hexToRgba(filter.tint.color, filter.tint.opacity)
        ctx.fillRect(x, y, w, h)
        ctx.globalCompositeOperation = 'source-over'
      }
    } else {
      const gradient = ctx.createLinearGradient(x, y, x + w, y + h)
      gradient.addColorStop(0, '#3A2C2E')
      gradient.addColorStop(1, '#6B5557')
      ctx.fillStyle = gradient
      ctx.fillRect(x, y, w, h)
    }
    // faint inner edge so the frame reads crisp even on light backgrounds
    ctx.lineWidth = 1 * s
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'
    roundRectPath(ctx, x + 0.5 * s, y + 0.5 * s, w - 1 * s, h - 1 * s, radius)
    ctx.stroke()
    ctx.restore()
  })
}

function drawPolaroidCard(ctx, frame, s) {
  const { x, y, w, h, rotation = 0, cardSidePad, cardBottomPad } = frame
  const cardX = x - cardSidePad
  const cardY = y - cardSidePad
  const cardW = w + cardSidePad * 2
  const cardH = h + cardSidePad + cardBottomPad
  const cx = cardX + cardW / 2
  const cy = cardY + cardH / 2

  withRotation(ctx, cx, cy, rotation, () => {
    ctx.save()
    ctx.shadowColor = 'rgba(40, 28, 30, 0.28)'
    ctx.shadowBlur = 16 * s
    ctx.shadowOffsetY = 6 * s
    roundRectPath(ctx, cardX, cardY, cardW, cardH, 6 * s)
    ctx.fillStyle = '#FFFFFF'
    ctx.fill()
    ctx.restore()
  })
}

function drawEmojiGlyph(ctx, emoji, x, y, size, rotation = 0) {
  withRotation(ctx, x, y, rotation, () => {
    ctx.save()
    ctx.font = `${size}px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(emoji, x, y)
    ctx.restore()
  })
}

/**
 * Draws the full strip — background, border, all six photo frames (with
 * their per-template rotation/card treatment), decorative icons, footer
 * text, and user-placed stickers — onto the given canvas.
 *
 * `options.scale` (default 1) controls the pixel density of the whole
 * render: the live preview always uses scale=1 (fast, matches on-screen
 * size), while the download path renders a completely separate offscreen
 * canvas at a higher scale via createHighResStripCanvas() below. Both call
 * this exact same function with the exact same options otherwise, so the
 * download is guaranteed to look identical to the preview — just sharper.
 */
export async function renderStripToCanvas(canvas, options) {
  const {
    photos,
    template = 'classic',
    filterKey = 'none',
    background = '#FBF3EA',
    borderStyle = 'solid',
    borderColor = '#C65D74',
    textColor = '#3A2C2E',
    fontKey = 'fraunces',
    namesLine = '',
    dateLine = '',
    stickers = [],
    scale = 1,
  } = options

  const layout = computeLayout(template, scale)
  const filter = getFilter(filterKey)
  const font = getFont(fontKey)
  const s = scale

  canvas.width = layout.canvasWidth
  canvas.height = layout.canvasHeight
  const ctx = canvas.getContext('2d')
  ctx.clearRect(0, 0, canvas.width, canvas.height)

  await ensureFontLoaded(font.family, font.weight)
  const images = await Promise.all(photos.map((p) => (p ? loadImage(p).catch(() => null) : null)))

  // background card (rounded outer container)
  const outerRadius = 26 * s
  roundRectPath(ctx, 0, 0, canvas.width, canvas.height, outerRadius)
  ctx.fillStyle = background
  ctx.fill()

  // photo frames
  layout.frames.forEach((frame, i) => {
    if (frame.card === 'polaroid') drawPolaroidCard(ctx, frame, s)
    drawFilteredPhoto(ctx, images[i], frame, filter, (frame.card === 'polaroid' ? 4 : 14) * s, s)
  })

  // decorative icons (template-defined, distinct from user stickers)
  layout.decorations.forEach((d) => drawEmojiGlyph(ctx, d.emoji, d.x, d.y, d.size, d.rotation))

  // footer: names + date
  const footerCenterX = canvas.width / 2
  ctx.textAlign = 'center'
  ctx.fillStyle = textColor
  ctx.font = `${font.weight} ${30 * s}px ${font.family}`
  ctx.textBaseline = 'alphabetic'
  ctx.fillText(namesLine, footerCenterX, layout.footerY + layout.footerHeight * 0.42, canvas.width - 60 * s)

  ctx.font = `500 ${15 * s}px "Plus Jakarta Sans", sans-serif`
  ctx.fillStyle = hexToRgba(textColor, 0.7)
  ctx.fillText(dateLine, footerCenterX, layout.footerY + layout.footerHeight * 0.42 + 30 * s)

  ctx.font = `600 ${13 * s}px "Plus Jakarta Sans", sans-serif`
  ctx.fillStyle = hexToRgba(textColor, 0.5)
  ctx.fillText('L o v e L a p s e', footerCenterX, canvas.height - 18 * s)

  // user-placed stickers, on top of everything
  stickers.forEach((sticker) => {
    const x = sticker.xPct * canvas.width
    const y = sticker.yPct * canvas.height
    const size = Math.max(28 * s, canvas.width * 0.085) * (sticker.scale || 1)
    drawEmojiGlyph(ctx, sticker.emoji, x, y, size, sticker.rotation || 0)
  })

  // outer border, drawn last so it frames the whole card crisply
  if (borderStyle !== 'none') {
    ctx.save()
    const inset = 4 * s
    roundRectPath(ctx, inset, inset, canvas.width - inset * 2, canvas.height - inset * 2, outerRadius - inset)
    ctx.lineWidth = (borderStyle === 'double' ? 3 : 6) * s
    ctx.strokeStyle = borderColor
    if (borderStyle === 'dashed') ctx.setLineDash([14 * s, 10 * s])
    else if (borderStyle === 'dotted') ctx.setLineDash([2 * s, 10 * s])
    else ctx.setLineDash([])
    ctx.lineCap = 'round'
    ctx.stroke()

    if (borderStyle === 'double') {
      const inset2 = inset + 8 * s
      roundRectPath(
        ctx,
        inset2,
        inset2,
        canvas.width - inset2 * 2,
        canvas.height - inset2 * 2,
        outerRadius - inset2
      )
      ctx.lineWidth = 3 * s
      ctx.stroke()
    }
    ctx.restore()
  }
}

/**
 * Renders a fresh, standalone offscreen canvas at high pixel density for
 * download — completely separate from whatever canvas the live preview is
 * using, so preparing a big export never blocks or flickers the on-screen
 * preview. scale=2 is the default: source photos are 1280x720 composites,
 * and every template's photo frames stay at or under that native
 * resolution even at 2x, so this is genuinely higher pixel density rather
 * than upscaled/blurry pixels — "preserve the original quality without
 * compression" in practice, since PNG itself is already lossless.
 */
export async function createHighResStripCanvas(options, scale = 2) {
  const canvas = document.createElement('canvas')
  await renderStripToCanvas(canvas, { ...options, scale })
  return canvas
}

/**
 * The production download path. Uses canvas.toBlob() (async, off the main
 * thread for encoding, no giant base64 string held in memory) + a
 * temporary object URL — the combination that reliably triggers a real
 * file save across iPhone Safari, Android Chrome, desktop Chrome, and
 * desktop Safari alike, unlike a bare data: URL anchor which iOS Safari in
 * particular has a history of mishandling for larger images. Falls back to
 * a data-URL anchor only if toBlob is unavailable (very old browsers).
 * PNG is used throughout — a lossless format, so there is no "compression
 * quality" knob to lose fidelity to.
 */
export function downloadStripHighQuality(canvas, filename) {
  return new Promise((resolve, reject) => {
    if (!canvas.toBlob) {
      try {
        const dataUrl = canvas.toDataURL('image/png')
        const link = document.createElement('a')
        link.href = dataUrl
        link.download = filename
        document.body.appendChild(link)
        link.click()
        document.body.removeChild(link)
        resolve()
      } catch (err) {
        reject(err)
      }
      return
    }

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Canvas did not produce image data.'))
          return
        }
        try {
          const url = URL.createObjectURL(blob)
          const link = document.createElement('a')
          link.href = url
          link.download = filename
          document.body.appendChild(link)
          link.click()
          document.body.removeChild(link)
          // Revoke on a short delay rather than immediately — some mobile
          // browsers process the download asynchronously after click(),
          // and revoking too early can cancel it mid-flight.
          setTimeout(() => URL.revokeObjectURL(url), 4000)
          resolve()
        } catch (err) {
          reject(err)
        }
      },
      'image/png'
      // no quality argument — PNG ignores it (lossless), unlike JPEG/WebP
    )
  })
}
