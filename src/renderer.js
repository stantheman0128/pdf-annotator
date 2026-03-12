import { state, BASE_NOTE_MARGIN, BASE_NOTE_CARD_W } from './state.js'

// ─── CSS variable update ──────────────────────────────────────────
export function updateNoteMarginCSS() {
  const m = Math.round(BASE_NOTE_MARGIN * state.scale)
  const c = Math.round(BASE_NOTE_CARD_W * state.scale)
  document.documentElement.style.setProperty('--note-margin', m + 'px')
  document.documentElement.style.setProperty('--note-card-width', c + 'px')
}

// ─── Highlight overlays on annotLayer ────────────────────────────
export function renderHighlights(annot, pageDiv) {
  const layer = pageDiv.querySelector('.annotLayer')
  if (!layer) return
  // Remove existing highlights for this annotation (prevent duplicates)
  layer.querySelectorAll(`[data-annot-id="${annot.id}"]`).forEach(el => el.remove())
  annot.rects.forEach(r => {
    const el = document.createElement('div')
    el.className       = 'text-highlight'
    el.dataset.annotId = annot.id
    el.title           = annot.comment
    el.style.left   = (r.x * 100) + '%'
    el.style.top    = (r.y * 100) + '%'
    el.style.width  = (r.w * 100) + '%'
    el.style.height = (r.h * 100) + '%'
    el.addEventListener('click', () => {
      import('./annotations.js').then(m => m.activateAnnotation(annot.id))
    })
    layer.appendChild(el)
  })
}

// ─── Floating margin note card ────────────────────────────────────
export function renderNoteCard(annot) {
  const margin = document.querySelector(`.note-margin[data-page-num="${annot.pageNum}"]`)
  if (!margin) return

  // Remove old card if re-rendering (e.g. after zoom)
  margin.querySelector(`.note-wrap[data-annot-id="${annot.id}"]`)?.remove()

  const pageDiv  = document.querySelector(`.page[data-page-num="${annot.pageNum}"]`)
  const pageH    = pageDiv?.offsetHeight || 800
  const fr       = annot.rects[0]
  const naturalY = fr ? (fr.y + fr.h / 2) * pageH - 12 : 0

  const wrap = document.createElement('div')
  wrap.className        = 'note-wrap'
  wrap.dataset.annotId  = annot.id
  wrap.dataset.naturalY = naturalY
  wrap.style.top        = naturalY + 'px'

  const connector = document.createElement('div')
  connector.className = 'note-connector'

  const card = document.createElement('div')
  card.className       = 'note-card'
  card.dataset.annotId = annot.id

  const preview = escapeHTML(annot.comment.slice(0, 40)) + (annot.comment.length > 40 ? '…' : '')
  const quoteT  = escapeHTML(annot.selectedText.slice(0, 80)) + (annot.selectedText.length > 80 ? '…' : '')

  card.innerHTML = `
    <div class="note-collapsed">
      <svg class="note-icon" width="11" height="11" viewBox="0 0 24 24" fill="none"
           stroke="#f59e0b" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
      </svg>
      <span class="note-preview">${preview}</span>
    </div>
    <div class="note-expanded">
      <div class="nq">\u201c${quoteT}\u201d</div>
      <div class="nc">${escapeHTML(annot.comment)}</div>
      <div class="note-footer">
        <button class="note-delete" data-id="${annot.id}">\u2715 Delete</button>
      </div>
    </div>`

  card.addEventListener('click', e => {
    if (e.target.closest('.note-delete')) return
    import('./annotations.js').then(m => m.activateAnnotation(annot.id))
  })
  card.querySelector('.note-delete').addEventListener('click', e => {
    e.stopPropagation()
    import('./annotations.js').then(m => m.deleteAnnotation(annot.id))
  })

  wrap.append(connector, card)
  margin.appendChild(wrap)
  requestAnimationFrame(() => resolveOverlaps(annot.pageNum))
}

// ─── Overlap resolution ───────────────────────────────────────────
export function resolveOverlaps(pageNum) {
  const margin = document.querySelector(`.note-margin[data-page-num="${pageNum}"]`)
  if (!margin) return
  const wraps = Array.from(margin.querySelectorAll('.note-wrap'))
  if (wraps.length < 2) return

  const infos = wraps
    .map(w => ({ el: w, ny: parseFloat(w.dataset.naturalY) || 0, h: w.offsetHeight || 24 }))
    .sort((a, b) => a.ny - b.ny)

  let nextY = 0
  infos.forEach(({ el, ny, h }) => {
    const y = Math.max(ny, nextY)
    el.style.top = y + 'px'
    nextY = y + h + 6
  })
}

// ─── Page thumbnail ───────────────────────────────────────────────
export async function renderThumb(num, canvas) {
  try {
    const page = await state.pdfDoc.getPage(num)
    const vp   = page.getViewport({ scale: 0.12 })
    canvas.width  = vp.width
    canvas.height = vp.height
    canvas.style.width  = vp.width  + 'px'
    canvas.style.height = vp.height + 'px'
    await page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise
  } catch (_) {}
}

// ─── Helpers ─────────────────────────────────────────────────────
export function escapeHTML(str) {
  return String(str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}

export function getPageFromNode(node) {
  let el = node instanceof Element ? node : node?.parentElement
  while (el) { if (el.classList?.contains('page')) return el; el = el.parentElement }
  return null
}
