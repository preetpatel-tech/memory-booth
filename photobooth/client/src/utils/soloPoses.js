// Mirrors server/poses.js exactly. Couple mode has the server pick poses
// (so both people see the identical suggestion); Solo mode has no server
// session at all, so the same pool lives here for the local-only capture
// flow to pick from directly.
const POSE_POOL = [
  { emoji: '❤️', label: 'Heart Hands ❤️' },
  { emoji: '😂', label: 'Funny Face 😂' },
  { emoji: '✌️', label: 'Peace ✌️' },
  { emoji: '🫰', label: 'Finger Heart 🫰' },
  { emoji: '😄', label: 'Big Laugh 😄' },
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

export function pickPoses(count) {
  return shuffle(POSE_POOL).slice(0, count)
}

export function pickReplacementPose(excludeLabel) {
  const candidates = POSE_POOL.filter((p) => p.label !== excludeLabel)
  return candidates[Math.floor(Math.random() * candidates.length)]
}
