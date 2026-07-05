// Mirrors server/photoSession.js's REVIEW_MS exactly. The server is the
// true timing authority (it broadcasts explicit target timestamps for
// every phase transition — see useClockSync.js/usePhotoSession.js) — this
// constant is used client-side purely for cosmetic purposes, sizing the
// retake-window progress bar animation to the correct duration. If you
// change REVIEW_MS on the server, update it here too so the UI stays
// visually consistent with the real schedule.
export const REVIEW_MS = 2600
