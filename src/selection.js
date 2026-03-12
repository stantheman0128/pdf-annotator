import { state, nextId } from './state.js'
import { getPageFromNode } from './renderer.js'

const toolbar  = () => document.getElementById('selection-toolbar')
const popup    = () => document.getElementById('annotation-input')

// ─── Handle text selection → show toolbar ────────────────────────
export function handleSelection() {
  const sel = window.getSelection()
  if (!sel || sel.isCollapsed || !sel.toString().trim()) {
    toolbar().style.display = 'none'; return
  }
  const viewer = document.getElementById('viewer')
  if (!viewer.contains(sel.anchorNode)) { toolbar().style.display = 'none'; return }

  const range = sel.getRangeAt(0)
  const rect  = range.getBoundingClientRect()
  if (!rect.width && !rect.height) return

  const cx = rect.left + rect.width / 2
  const ty = rect.top - 46
  toolbar().style.left    = Math.max(70, Math.min(window.innerWidth - 70, cx)) + 'px'
  toolbar().style.top     = (ty < 8 ? rect.bottom + 12 : ty) + 'px'
  toolbar().style.display = 'block'
}

// ─── Annotate button click → open annotation popup ───────────────
export function handleAnnotateBtnClick() {
  const sel = window.getSelection()
  if (!sel || sel.isCollapsed) return
  const selectedText = sel.toString().trim()
  if (!selectedText) return

  const range   = sel.getRangeAt(0)
  const pageDiv = getPageFromNode(sel.anchorNode)
  if (!pageDiv) return

  const pageNum  = parseInt(pageDiv.dataset.pageNum)
  const pageRect = pageDiv.getBoundingClientRect()

  const rects = Array.from(range.getClientRects())
    .filter(r => r.width > 0 && r.height > 0)
    .map(r => ({
      x: (r.left - pageRect.left) / pageRect.width,
      y: (r.top  - pageRect.top)  / pageRect.height,
      w: r.width  / pageRect.width,
      h: r.height / pageRect.height,
    }))

  state.pendingAnnot = { id: nextId(), pageNum, selectedText, rects }

  const popupQuote = document.getElementById('popup-quote')
  popupQuote.textContent =
    '\u201c' + selectedText.slice(0, 100) + (selectedText.length > 100 ? '\u2026' : '') + '\u201d'
  document.getElementById('note-text').value = ''

  const sr = range.getBoundingClientRect()
  const pw = 300, margin = 16
  let px
  if (window.innerWidth - sr.right >= pw + margin)  px = sr.right + margin
  else if (sr.left >= pw + margin)                   px = sr.left - pw - margin
  else px = Math.max(8, Math.min(window.innerWidth - pw - 8, sr.left + (sr.width - pw) / 2))

  popup().style.left    = px + 'px'
  popup().style.top     = Math.max(8, Math.min(window.innerHeight - 220, sr.top)) + 'px'
  popup().style.display = 'block'
  document.getElementById('note-text').focus()
  toolbar().style.display = 'none'
}
