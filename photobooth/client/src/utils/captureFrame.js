// Composites the two live video feeds into a single side-by-side frame,
// entirely in the browser — no image data ever leaves the device (the
// remote feed is already playing locally via WebRTC, so this is just a
// canvas snapshot of two <video> elements, same as a screenshot would be).
const FRAME_WIDTH = 1280
const FRAME_HEIGHT = 720
const HALF_WIDTH = FRAME_WIDTH / 2

function drawVideoCover(ctx, video, dx, dy, dWidth, dHeight, mirror) {
  if (!video || !video.videoWidth) {
    // No frame available (camera off / partner mid-reconnect) — draw a
    // soft placeholder instead of leaving a hard black hole in the photo.
    const gradient = ctx.createLinearGradient(dx, dy, dx + dWidth, dy + dHeight)
    gradient.addColorStop(0, '#3A2C2E')
    gradient.addColorStop(1, '#6B5557')
    ctx.fillStyle = gradient
    ctx.fillRect(dx, dy, dWidth, dHeight)
    return
  }

  const vw = video.videoWidth
  const vh = video.videoHeight
  const targetRatio = dWidth / dHeight
  const sourceRatio = vw / vh

  let sx, sy, sWidth, sHeight
  if (sourceRatio > targetRatio) {
    // source wider than target — crop the sides
    sHeight = vh
    sWidth = vh * targetRatio
    sx = (vw - sWidth) / 2
    sy = 0
  } else {
    // source taller than target — crop top/bottom
    sWidth = vw
    sHeight = vw / targetRatio
    sx = 0
    sy = (vh - sHeight) / 2
  }

  ctx.save()
  if (mirror) {
    ctx.translate(dx + dWidth, dy)
    ctx.scale(-1, 1)
    ctx.drawImage(video, sx, sy, sWidth, sHeight, 0, 0, dWidth, dHeight)
  } else {
    ctx.drawImage(video, sx, sy, sWidth, sHeight, dx, dy, dWidth, dHeight)
  }
  ctx.restore()
}

/**
 * Draws a single video feed as a full-frame photo (no split/diptych) —
 * used by Solo Photobooth mode, where there's only one camera and no
 * partner feed to composite alongside it. Same 16:9 export resolution and
 * cover-fit crop behavior as the couple mode's composite frame, so photos
 * from either mode drop into the same strip templates/renderer unchanged.
 */
export function captureSingleFrame({ video, mirror = true }) {
  const canvas = document.createElement('canvas')
  canvas.width = FRAME_WIDTH
  canvas.height = FRAME_HEIGHT
  const ctx = canvas.getContext('2d')

  drawVideoCover(ctx, video, 0, 0, FRAME_WIDTH, FRAME_HEIGHT, mirror)

  return canvas.toDataURL('image/jpeg', 0.92)
}

/**
 * Draws localVideo and remoteVideo side by side onto an offscreen canvas
 * and returns a JPEG data URL. `mirrorLocal` should match whatever the live
 * preview is doing (front camera mirrored, rear camera not).
 */
export function captureCompositeFrame({ localVideo, remoteVideo, mirrorLocal = true }) {
  const canvas = document.createElement('canvas')
  canvas.width = FRAME_WIDTH
  canvas.height = FRAME_HEIGHT
  const ctx = canvas.getContext('2d')

  drawVideoCover(ctx, localVideo, 0, 0, HALF_WIDTH, FRAME_HEIGHT, mirrorLocal)
  drawVideoCover(ctx, remoteVideo, HALF_WIDTH, 0, HALF_WIDTH, FRAME_HEIGHT, false)

  // thin divider so the two frames read as a deliberate diptych, not a
  // misaligned accident
  ctx.fillStyle = 'rgba(255,255,255,0.85)'
  ctx.fillRect(HALF_WIDTH - 1.5, 0, 3, FRAME_HEIGHT)

  return canvas.toDataURL('image/jpeg', 0.92)
}
