// ─── Shared mutable state ───────────────────────────────────────────
export const state = {
  pdfDoc:      null,
  scale:       1.0,
  annotations: [],
  pendingAnnot: null,
  currentPage: 1,
  pageObserver: null,
  currentFilename: '',
}

// Persistent intersection ratio map (pageNum → ratio)
export const pageRatios = new Map()

// Monotonic ID counter (avoids Date.now() collisions)
let _nextId = 0
export const nextId = () => ++_nextId

// Event bus for decoupling navigation ↔ pdf-loader
export const bus = new EventTarget()

// Constants
export const ZOOM_LEVELS         = [0.5, 0.75, 1.0, 1.25, 1.5, 2.0]
export const BASE_NOTE_MARGIN    = 240
export const BASE_NOTE_CARD_W    = 218
export const THUMB_SCALE         = 0.12
