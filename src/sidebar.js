import { state } from './state.js'
import { scrollToPage } from './navigation.js'
import { renderThumb } from './renderer.js'

// ─── Left sidebar: page list with thumbnails ──────────────────────
export async function buildPageList() {
  const pageListEl = document.getElementById('page-list')
  pageListEl.innerHTML = ''
  for (let i = 1; i <= state.pdfDoc.numPages; i++) {
    const item = document.createElement('div')
    item.className = 'page-list-item'
    item.dataset.pageNum = i
    if (i === state.currentPage) item.classList.add('current')

    const numEl = document.createElement('span')
    numEl.className = 'page-list-num'
    numEl.textContent = i

    const thumbCanvas = document.createElement('canvas')
    thumbCanvas.className = 'page-thumb-canvas'

    item.append(numEl, thumbCanvas)
    item.addEventListener('click', () => scrollToPage(i))
    pageListEl.appendChild(item)

    renderThumb(i, thumbCanvas)
  }
}

export function updatePageListHighlight(n) {
  const pageListEl = document.getElementById('page-list')
  pageListEl.querySelectorAll('.page-list-item').forEach(item => {
    const isActive = parseInt(item.dataset.pageNum) === n
    item.classList.toggle('current', isActive)
    if (isActive) item.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  })
}

// ─── Right sidebar: notes list ────────────────────────────────────
export function rebuildNotesSidebar() {
  const notesListEl = document.getElementById('notes-list')
  notesListEl.innerHTML = ''
  if (state.annotations.length === 0) { renderNotesEmpty(); return }
  state.annotations
    .slice()
    .sort((a, b) => a.pageNum - b.pageNum || (a.rects[0]?.y || 0) - (b.rects[0]?.y || 0))
    .forEach(addNoteToSidebar)
}

export function addNoteToSidebar(annot) {
  const notesListEl = document.getElementById('notes-list')
  // Remove existing entry
  notesListEl.querySelector(`[data-annot-id="${annot.id}"]`)?.remove()
  // Remove empty state if present
  notesListEl.querySelector('.notes-empty')?.remove()

  const item = document.createElement('div')
  item.className = 'sidebar-note-item'
  item.dataset.annotId = annot.id

  const quote   = annot.selectedText.slice(0, 55) + (annot.selectedText.length > 55 ? '…' : '')
  const comment = annot.comment.slice(0, 60)       + (annot.comment.length > 60  ? '…' : '')

  item.innerHTML = `
    <div class="sni-page">Page ${annot.pageNum}</div>
    <div class="sni-quote">"${escSidebar(quote)}"</div>
    <div class="sni-comment">${escSidebar(comment)}</div>`

  item.addEventListener('click', () => {
    scrollToPage(annot.pageNum)
    setTimeout(() => {
      import('./annotations.js').then(m => m.activateAnnotation(annot.id))
    }, 120)
  })
  notesListEl.appendChild(item)
  // Scroll to new entry
  item.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
}

export function updateNotesSidebarActive(id) {
  document.getElementById('notes-list').querySelectorAll('.sidebar-note-item').forEach(el => {
    el.classList.toggle('active', el.dataset.annotId == id)
  })
}

export function renderNotesEmpty() {
  const notesListEl = document.getElementById('notes-list')
  if (!notesListEl.querySelector('.sidebar-note-item')) {
    notesListEl.innerHTML = '<div class="notes-empty">No notes yet.<br>Select text and click<br>"Add note" to begin.</div>'
  }
}

function escSidebar(str) {
  return String(str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')
}
