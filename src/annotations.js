import { state } from './state.js'
import { renderHighlights, renderNoteCard, resolveOverlaps } from './renderer.js'
import { addNoteToSidebar, updateNotesSidebarActive, renderNotesEmpty } from './sidebar.js'
import { persistAnnotations } from './storage.js'

const toolbar = () => document.getElementById('selection-toolbar')
const popup   = () => document.getElementById('annotation-input')

// ─── Save annotation ──────────────────────────────────────────────
export function saveAnnotation() {
  const comment = document.getElementById('note-text').value.trim()
  if (!comment || !state.pendingAnnot) return

  const annot = { ...state.pendingAnnot, comment }
  state.annotations.push(annot)

  const pageDiv = document.querySelector(`.page[data-page-num="${annot.pageNum}"]`)
  if (pageDiv) renderHighlights(annot, pageDiv)
  renderNoteCard(annot)
  addNoteToSidebar(annot)
  persistAnnotations()
  cancelAnnotation()
}

// ─── Cancel annotation ────────────────────────────────────────────
export function cancelAnnotation() {
  popup().style.display   = 'none'
  toolbar().style.display = 'none'
  state.pendingAnnot      = null
  window.getSelection()?.removeAllRanges()
}

// ─── Delete annotation ────────────────────────────────────────────
export function deleteAnnotation(id) {
  const annot = state.annotations.find(a => a.id == id)
  state.annotations = state.annotations.filter(a => a.id != id)
  document.querySelectorAll(`[data-annot-id="${id}"]`).forEach(el => el.remove())
  if (annot) resolveOverlaps(annot.pageNum)
  persistAnnotations()
  if (state.annotations.length === 0) renderNotesEmpty()
}

// ─── Activate annotation ──────────────────────────────────────────
export function activateAnnotation(id) {
  document.querySelectorAll('.text-highlight.active').forEach(el => el.classList.remove('active'))
  document.querySelectorAll('.note-card.active, .note-card.open').forEach(c => c.classList.remove('active', 'open'))

  document.querySelectorAll(`.text-highlight[data-annot-id="${id}"]`).forEach(el => el.classList.add('active'))

  const card = document.querySelector(`.note-card[data-annot-id="${id}"]`)
  if (card) {
    card.classList.add('active', 'open')
    const annot = state.annotations.find(a => a.id == id)
    if (annot) requestAnimationFrame(() => resolveOverlaps(annot.pageNum))
  }
  updateNotesSidebarActive(id)
}

// ─── Deactivate all ───────────────────────────────────────────────
export function deactivateAll() {
  document.querySelectorAll('.text-highlight.active').forEach(el => el.classList.remove('active'))
  const wasOpen = document.querySelectorAll('.note-card.open')
  const pageNums = new Set()
  wasOpen.forEach(c => {
    const a = state.annotations.find(x => x.id == c.dataset.annotId)
    if (a) pageNums.add(a.pageNum)
    c.classList.remove('active', 'open')
  })
  pageNums.forEach(resolveOverlaps)
  updateNotesSidebarActive(null)
}
