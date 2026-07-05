// Single source of truth for pose suggestions. The server picks these (not
// the client) so both people in a room are guaranteed to see the exact same
// pose for a given photo — if each client picked randomly on its own, their
// screens could disagree.
const POSE_POOL = [
  { emoji: '❤️', label: 'Heart Hands ❤️' },
  { emoji: '😂', label: 'Funny Face 😂' },
  { emoji: '✌️', label: 'Peace ✌️' },
  { emoji: '🫰', label: 'Finger Heart 🫰' },
  { emoji: '😄', label: 'Laugh Together 😄' },
  { emoji: '👈', label: 'Look Left 👈' },
  { emoji: '👉', label: 'Look Right 👉' },
  { emoji: '😁', label: 'Big Smile 😁' },
  { emoji: '🤪', label: 'Silly Face 🤪' },
  { emoji: '😘', label: 'Blow a Kiss 😘' },
  { emoji: '😉', label: 'Wink 😉' },
]

function shuffle(arr) {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Pick `count` unique poses for a fresh session. */
export function pickPoses(count) {
  return shuffle(POSE_POOL).slice(0, count)
}

/** Pick a single replacement pose that differs from the one being retaken. */
export function pickReplacementPose(excludeLabel) {
  const candidates = POSE_POOL.filter((p) => p.label !== excludeLabel)
  return candidates[Math.floor(Math.random() * candidates.length)]
}
