// Pure layout math for each strip template. Kept separate from the actual
// canvas drawing (stripRenderer.js) so the geometry is easy to reason about
// and adjust independently of paint logic. All values are in canvas pixels
// at final export resolution — the live preview canvas uses these same
// numbers and is simply displayed scaled down via CSS, so preview and
// download are always pixel-identical.

export const TEMPLATES = [
  { key: 'classic', label: 'Classic', description: 'One tall strip, six frames' },
  { key: 'grid', label: 'Grid', description: 'Two columns, gallery style' },
  { key: 'duo', label: 'Duo Strip', description: 'Two mini strips side by side' },
  { key: 'polaroid', label: 'Polaroid', description: 'Playful tilted polaroid cards' },
]

const PHOTO_ASPECT = 16 / 9 // matches captureCompositeFrame's 1280x720 output

function frameSize(w) {
  return { w, h: Math.round(w / PHOTO_ASPECT) }
}

function classicLayout() {
  const PADDING = 40
  const GAP = 22
  const FOOTER_H = 150
  const { w: PW, h: PH } = frameSize(560)

  const canvasWidth = PW + PADDING * 2
  const frames = Array.from({ length: 6 }, (_, i) => ({
    x: PADDING,
    y: PADDING + i * (PH + GAP),
    w: PW,
    h: PH,
    rotation: 0,
    card: 'plain',
  }))
  const canvasHeight = PADDING + 6 * PH + 5 * GAP + PADDING + FOOTER_H

  return {
    canvasWidth,
    canvasHeight,
    footerY: canvasHeight - FOOTER_H,
    footerHeight: FOOTER_H,
    frames,
    decorations: [
      { emoji: '❤️', x: PADDING - 6, y: PADDING - 8, size: 26, rotation: -12 },
      { emoji: '✨', x: canvasWidth - PADDING + 6, y: PADDING - 8, size: 24, rotation: 14 },
    ],
  }
}

function gridLayout() {
  const PADDING = 36
  const GAP = 20
  const FOOTER_H = 130
  const { w: PW, h: PH } = frameSize(380)

  const canvasWidth = PADDING * 2 + PW * 2 + GAP
  const frames = Array.from({ length: 6 }, (_, i) => {
    const col = i % 2
    const row = Math.floor(i / 2)
    return {
      x: PADDING + col * (PW + GAP),
      y: PADDING + row * (PH + GAP),
      w: PW,
      h: PH,
      rotation: 0,
      card: 'plain',
    }
  })
  const canvasHeight = PADDING + 3 * PH + 2 * GAP + PADDING + FOOTER_H

  return {
    canvasWidth,
    canvasHeight,
    footerY: canvasHeight - FOOTER_H,
    footerHeight: FOOTER_H,
    frames,
    decorations: [
      { emoji: '✨', x: PADDING - 4, y: PADDING - 10, size: 22, rotation: -10 },
      { emoji: '🌸', x: canvasWidth - PADDING + 4, y: PADDING - 10, size: 22, rotation: 10 },
    ],
  }
}

function duoLayout() {
  const PADDING = 34
  const GAP = 16
  const COLGAP = 28
  const FOOTER_H = 120
  const { w: PW, h: PH } = frameSize(280)

  const canvasWidth = PADDING * 2 + PW * 2 + COLGAP
  const frames = Array.from({ length: 6 }, (_, i) => {
    const col = i < 3 ? 0 : 1
    const rowInCol = i % 3
    return {
      x: PADDING + col * (PW + COLGAP),
      y: PADDING + rowInCol * (PH + GAP),
      w: PW,
      h: PH,
      rotation: 0,
      card: 'plain',
    }
  })
  const canvasHeight = PADDING + 3 * PH + 2 * GAP + PADDING + FOOTER_H

  return {
    canvasWidth,
    canvasHeight,
    footerY: canvasHeight - FOOTER_H,
    footerHeight: FOOTER_H,
    frames,
    decorations: [
      {
        emoji: '❤️',
        x: PADDING + PW + COLGAP / 2,
        y: PADDING + 1.5 * PH + GAP,
        size: 26,
        rotation: 0,
      },
    ],
  }
}

function polaroidLayout() {
  const PADDING = 44
  const GAP = 34
  const CARD_SIDE_PAD = 14
  const CARD_BOTTOM_PAD = 46
  const FOOTER_H = 130
  const { w: PW, h: PH } = frameSize(280)
  const cardW = PW + CARD_SIDE_PAD * 2
  const cardH = PH + CARD_SIDE_PAD + CARD_BOTTOM_PAD
  const rotations = [-3, 2.5, -2, 3, -2.5, 2]

  const canvasWidth = PADDING * 2 + cardW * 2 + GAP
  const frames = Array.from({ length: 6 }, (_, i) => {
    const col = i % 2
    const row = Math.floor(i / 2)
    return {
      // x/y here are the PHOTO's position; the polaroid card is drawn
      // CARD_SIDE_PAD/CARD_SIDE_PAD before it and CARD_BOTTOM_PAD after —
      // see stripRenderer.js's drawPolaroidCard.
      x: PADDING + col * (cardW + GAP) + CARD_SIDE_PAD,
      y: PADDING + row * (cardH + GAP) + CARD_SIDE_PAD,
      w: PW,
      h: PH,
      rotation: rotations[i],
      card: 'polaroid',
      cardSidePad: CARD_SIDE_PAD,
      cardBottomPad: CARD_BOTTOM_PAD,
    }
  })
  const canvasHeight = PADDING + 3 * cardH + 2 * GAP + PADDING + FOOTER_H

  return {
    canvasWidth,
    canvasHeight,
    footerY: canvasHeight - FOOTER_H,
    footerHeight: FOOTER_H,
    frames,
    decorations: [
      { emoji: '🌸', x: PADDING - 10, y: canvasHeight - FOOTER_H - 6, size: 24, rotation: -8 },
      { emoji: '😊', x: canvasWidth - PADDING + 10, y: canvasHeight - FOOTER_H - 6, size: 24, rotation: 8 },
    ],
  }
}

const LAYOUTS = {
  classic: classicLayout,
  grid: gridLayout,
  duo: duoLayout,
  polaroid: polaroidLayout,
}

/**
 * Multiplies every pixel-space number in a computed layout by `scale`,
 * leaving rotation (degrees) untouched. This is what powers true
 * high-resolution export: the download path calls computeLayout(template,
 * 2) to get a layout at double the linear pixel density, rather than
 * upscaling a smaller rendered image after the fact (which would blur it).
 * Source photos are 1280x720 composites, so scale=2 keeps every template's
 * photo frames at or below native photo resolution — genuinely sharper
 * pixels, not just a bigger blurry canvas.
 */
function scaleLayout(layout, scale) {
  if (scale === 1) return layout
  return {
    canvasWidth: layout.canvasWidth * scale,
    canvasHeight: layout.canvasHeight * scale,
    footerY: layout.footerY * scale,
    footerHeight: layout.footerHeight * scale,
    frames: layout.frames.map((f) => ({
      ...f,
      x: f.x * scale,
      y: f.y * scale,
      w: f.w * scale,
      h: f.h * scale,
      cardSidePad: f.cardSidePad != null ? f.cardSidePad * scale : undefined,
      cardBottomPad: f.cardBottomPad != null ? f.cardBottomPad * scale : undefined,
    })),
    decorations: layout.decorations.map((d) => ({ ...d, x: d.x * scale, y: d.y * scale, size: d.size * scale })),
  }
}

export function computeLayout(templateKey, scale = 1) {
  const fn = LAYOUTS[templateKey] || LAYOUTS.classic
  return scaleLayout(fn(), scale)
}
