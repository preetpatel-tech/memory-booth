// Lightweight, dependency-free room code generator used as an optimistic
// client-side fallback while we wait on the server's authoritative id.
// Format: three short syllable-like blocks, easy to read aloud — e.g. "fox-warm-12"
const WORDS = [
  'rose', 'glow', 'warm', 'soft', 'fox', 'moon', 'dawn', 'tide',
  'leaf', 'fern', 'gold', 'pearl', 'mist', 'ember', 'bloom', 'sage',
]

export function generateRoomId() {
  const a = WORDS[Math.floor(Math.random() * WORDS.length)]
  const b = WORDS[Math.floor(Math.random() * WORDS.length)]
  const n = Math.floor(10 + Math.random() * 89)
  return `${a}-${b}-${n}`
}
