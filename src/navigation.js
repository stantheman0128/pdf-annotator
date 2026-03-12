import { state, pageRatios, ZOOM_LEVELS, bus } from './state.js'

// ─── Scroll to page ───────────────────────────────────────────────
export function scrollToPage(n) {
  if (!state.pdfDoc) return
  n = Math.max(1, Math.min(state.pdfDoc.numPages, n))
  const pdfContainer = document.getElementById('pdf-container')
  const el = document.querySelector(`.page[data-page-num="${n}"]`)
  if (!el) return
  const cRect = pdfContainer.getBoundingClientRect()
  const eRect = el.getBoundingClientRect()
  pdfContainer.scrollTop += eRect.top - cRect.top - 32
}

// ─── Nav button state ─────────────────────────────────────────────
export function updateNavButtons() {
  const prevBtn = document.getElementById('prev-btn')
  const nextBtn = document.getElementById('next-btn')
  if (!state.pdfDoc) { prevBtn.disabled = nextBtn.disabled = true; return }
  prevBtn.disabled = state.currentPage <= 1
  nextBtn.disabled = state.currentPage >= state.pdfDoc.numPages
}

// ─── IntersectionObserver for current page tracking ──────────────
export function setupPageObserver() {
  if (state.pageObserver) state.pageObserver.disconnect()
  const pdfContainer = document.getElementById('pdf-container')
  const thresholds = [0, 0.05, 0.1, 0.15, 0.2, 0.25, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0]

  state.pageObserver = new IntersectionObserver(entries => {
    entries.forEach(e => {
      const n = parseInt(e.target.dataset.pageNum)
      pageRatios.set(n, e.intersectionRatio)
    })
    let bestN = state.currentPage, bestR = -1
    pageRatios.forEach((r, n) => { if (r > bestR) { bestR = r; bestN = n } })
    if (bestN !== state.currentPage) {
      state.currentPage = bestN
      document.getElementById('page-input').value = bestN
      updateNavButtons()
      import('./sidebar.js').then(m => m.updatePageListHighlight(bestN))
    }
  }, { root: pdfContainer, threshold: thresholds })

  document.querySelectorAll('.page[data-page-num]').forEach(p => state.pageObserver.observe(p))
}

// ─── Progress bar ─────────────────────────────────────────────────
export function updateProgress() {
  const pdfContainer = document.getElementById('pdf-container')
  const max = pdfContainer.scrollHeight - pdfContainer.clientHeight
  document.getElementById('progress-bar').style.width =
    (max > 0 ? pdfContainer.scrollTop / max * 100 : 0) + '%'
}

// ─── Zoom ─────────────────────────────────────────────────────────
export function findZoomIndex(s) {
  let best = 0, bestD = Infinity
  ZOOM_LEVELS.forEach((z, i) => { const d = Math.abs(z - s); if (d < bestD) { bestD = d; best = i } })
  return best
}

export function setZoom(s) {
  state.scale = s
  const closest = ZOOM_LEVELS.reduce((a, b) => Math.abs(b - s) < Math.abs(a - s) ? b : a)
  document.getElementById('zoom-select').value = String(closest)
  bus.dispatchEvent(new CustomEvent('zoom', { detail: s }))
}
