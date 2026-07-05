// A lightweight, dependency-free id so the server can recognize "this is
// the same person reconnecting" after a refresh or network drop, without
// any real authentication. Scoped per room and stored in sessionStorage —
// intentionally NOT localStorage, so opening the same link in a second tab
// on the same device (e.g. testing solo) gets its own identity rather than
// silently colliding with the first tab.
function storageKey(roomId) {
  return `lovelapse:identity:${roomId}`
}

export function randomId() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) return crypto.randomUUID()
  return `id-${Math.random().toString(36).slice(2)}-${Date.now()}`
}

export function getStoredIdentity(roomId) {
  try {
    const raw = sessionStorage.getItem(storageKey(roomId))
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export function setStoredIdentity(roomId, { clientId, role, name }) {
  try {
    sessionStorage.setItem(storageKey(roomId), JSON.stringify({ clientId, role, name }))
  } catch {
    // sessionStorage unavailable (e.g. private mode edge cases) — the app
    // still works, it just won't survive a refresh.
  }
}

export function clearStoredIdentity(roomId) {
  try {
    sessionStorage.removeItem(storageKey(roomId))
  } catch {
    // ignore
  }
}

export function getOrCreateClientId(roomId) {
  const existing = getStoredIdentity(roomId)
  if (existing?.clientId) return existing.clientId
  return randomId()
}
