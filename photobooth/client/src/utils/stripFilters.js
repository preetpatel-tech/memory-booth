// Every filter is defined once as a CSS filter string, then used in three
// places identically: the canvas 2D context's `filter` property (which
// accepts the same syntax as CSS), the live chip-thumbnail <img> preview,
// and — since both use the exact same string — the final downloaded strip
// always matches what was previewed, pixel-for-pixel filter math.
//
// Some looks also apply a soft color "tint" pass after the filtered draw
// (a translucent fill composited with a blend mode) — plain CSS filter
// functions can shift existing hues but can't add a true color wash, which
// is what gives Pink/Warm/Cool/Dream/Retro their photobooth-app character
// rather than looking like a plain Instagram-style adjustment.
export const FILTERS = [
  { key: 'none', label: 'Original', css: '', tint: null },
  { key: 'mono', label: 'Mono', css: 'grayscale(1) sepia(0.05) contrast(1.05)', tint: null },
  {
    key: 'bw',
    label: 'Black & White',
    css: 'grayscale(1) contrast(1.22) brightness(1.03)',
    tint: null,
  },
  {
    key: 'retro',
    label: 'Retro',
    css: 'saturate(1.3) contrast(1.1) brightness(0.97)',
    tint: { color: '#e8a33d', opacity: 0.14, blend: 'overlay' },
  },
  {
    key: 'film',
    label: 'Film',
    css: 'contrast(1.12) saturate(0.85) brightness(0.96)',
    tint: { color: '#3a2c1a', opacity: 0.1, blend: 'multiply' },
  },
  {
    key: 'vintage',
    label: 'Vintage',
    css: 'sepia(0.45) contrast(0.92) brightness(1.05) saturate(0.8)',
    tint: null,
  },
  {
    key: 'warm',
    label: 'Warm',
    css: 'saturate(1.25) brightness(1.04)',
    tint: { color: '#ff9d5c', opacity: 0.11, blend: 'overlay' },
  },
  {
    key: 'cool',
    label: 'Cool',
    css: 'saturate(1.05) brightness(1.02)',
    tint: { color: '#5cc8ff', opacity: 0.11, blend: 'overlay' },
  },
  {
    key: 'dream',
    label: 'Dream',
    css: 'brightness(1.1) contrast(0.88) saturate(1.15) blur(0.6px)',
    tint: { color: '#ffffff', opacity: 0.1, blend: 'soft-light' },
  },
  {
    key: 'pink',
    label: 'Pink',
    css: 'saturate(1.2) brightness(1.05)',
    tint: { color: '#ff6fa5', opacity: 0.17, blend: 'overlay' },
  },
  {
    key: 'soft',
    label: 'Soft',
    css: 'contrast(0.9) brightness(1.06) saturate(0.95) blur(0.3px)',
    tint: null,
  },
]

export function getFilter(key) {
  return FILTERS.find((f) => f.key === key) || FILTERS[0]
}
