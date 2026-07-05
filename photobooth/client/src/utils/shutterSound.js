// Self-contained shutter click, synthesized with the Web Audio API rather
// than shipping an mp3 — keeps the app free of binary assets and works the
// instant the module loads, no network fetch involved.
let sharedContext = null

function getContext() {
  if (typeof window === 'undefined') return null
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (!Ctx) return null
  if (!sharedContext) sharedContext = new Ctx()
  return sharedContext
}

function noiseBurst(ctx, startTime, duration, gainPeak, filterFreq) {
  const bufferSize = Math.floor(ctx.sampleRate * duration)
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < bufferSize; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize)
  }

  const source = ctx.createBufferSource()
  source.buffer = buffer

  const filter = ctx.createBiquadFilter()
  filter.type = 'highpass'
  filter.frequency.value = filterFreq

  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0, startTime)
  gain.gain.linearRampToValueAtTime(gainPeak, startTime + 0.003)
  gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration)

  source.connect(filter)
  filter.connect(gain)
  gain.connect(ctx.destination)
  source.start(startTime)
  source.stop(startTime + duration)
}

/** Two quick clicks mimicking a mechanical shutter (mirror open / close). */
export function playShutterSound() {
  const ctx = getContext()
  if (!ctx) return
  if (ctx.state === 'suspended') ctx.resume()
  const now = ctx.currentTime
  noiseBurst(ctx, now, 0.045, 0.5, 1800)
  noiseBurst(ctx, now + 0.09, 0.035, 0.35, 2400)
}

/**
 * iOS Safari requires the AudioContext to be created/resumed from within a
 * user gesture. Call this once from a tap handler (e.g. "Start Photoshoot")
 * to unlock audio ahead of the first synchronized shutter sound.
 */
export function primeShutterAudio() {
  const ctx = getContext()
  if (ctx && ctx.state === 'suspended') ctx.resume()
}
