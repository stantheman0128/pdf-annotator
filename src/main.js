import './styles/base.css'
import './styles/upload.css'
import './styles/header.css'
import './styles/sidebar.css'
import './styles/viewer.css'
import './styles/note-card.css'
import './styles/popup.css'

import { state, ZOOM_LEVELS, bus } from './state.js'
import { reRenderAll } from './pdf-loader.js'
import { scrollToPage, updateNavButtons, updateProgress, setZoom, findZoomIndex } from './navigation.js'
import { saveAnnotation, cancelAnnotation, deactivateAll } from './annotations.js'
import { handleSelection, handleAnnotateBtnClick } from './selection.js'
import { initUpload } from './upload.js'

// ─── Sidebar toggles ──────────────────────────────────────────────
document.getElementById('sidebar-left-btn').addEventListener('click', () => {
  const open = document.getElementById('left-sidebar').classList.toggle('open')
  document.getElementById('sidebar-left-btn').classList.toggle('active', open)
})
document.getElementById('sidebar-right-btn').addEventListener('click', () => {
  const open = document.getElementById('right-sidebar').classList.toggle('open')
  document.getElementById('sidebar-right-btn').classList.toggle('active', open)
})

// ─── Page navigation ──────────────────────────────────────────────
document.getElementById('prev-btn').addEventListener('click', () => scrollToPage(state.currentPage - 1))
document.getElementById('next-btn').addEventListener('click', () => scrollToPage(state.currentPage + 1))

const pageInput = document.getElementById('page-input')
pageInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') { scrollToPage(parseInt(pageInput.value)); pageInput.blur() }
})
pageInput.addEventListener('blur', () => {
  if (state.pdfDoc)
    pageInput.value = Math.max(1, Math.min(state.pdfDoc.numPages, parseInt(pageInput.value) || 1))
})

// ─── Zoom controls ────────────────────────────────────────────────
document.getElementById('zoom-select').addEventListener('change', e => setZoom(parseFloat(e.target.value)))
document.getElementById('zoom-in-btn').addEventListener('click', () => {
  const i = findZoomIndex(state.scale)
  if (i < ZOOM_LEVELS.length - 1) setZoom(ZOOM_LEVELS[i + 1])
})
document.getElementById('zoom-out-btn').addEventListener('click', () => {
  const i = findZoomIndex(state.scale)
  if (i > 0) setZoom(ZOOM_LEVELS[i - 1])
})

// Bus: zoom event → reRenderAll
bus.addEventListener('zoom', () => reRenderAll())

// ─── Ctrl+wheel zoom ─────────────────────────────────────────────
const pdfContainer = document.getElementById('pdf-container')
pdfContainer.addEventListener('wheel', e => {
  if (e.ctrlKey || e.metaKey) {
    e.preventDefault(); e.stopPropagation()
    const delta = e.deltaY > 0 ? -1 : 1
    const i  = findZoomIndex(state.scale)
    const ni = Math.max(0, Math.min(ZOOM_LEVELS.length - 1, i + delta))
    if (ni !== i) setZoom(ZOOM_LEVELS[ni])
  }
}, { passive: false })

window.addEventListener('wheel', e => {
  if ((e.ctrlKey || e.metaKey) && e.target.closest && e.target.closest('#pdf-container'))
    e.preventDefault()
}, { passive: false })

// ─── Scroll handler ───────────────────────────────────────────────
pdfContainer.addEventListener('scroll', () => {
  updateProgress()
  document.getElementById('selection-toolbar').style.display = 'none'
  const popup = document.getElementById('annotation-input')
  if (popup.style.display === 'block') cancelAnnotation()
})

// ─── Text selection ───────────────────────────────────────────────
document.getElementById('viewer').addEventListener('mouseup', () => setTimeout(handleSelection, 15))

const annotateBtn = document.getElementById('annotate-btn')
annotateBtn.addEventListener('mousedown', e => e.preventDefault()) // preserve selection
annotateBtn.addEventListener('click', handleAnnotateBtnClick)

// ─── Annotation popup ─────────────────────────────────────────────
document.getElementById('save-note').addEventListener('click', saveAnnotation)
document.getElementById('cancel-note').addEventListener('click', cancelAnnotation)
document.getElementById('note-text').addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); saveAnnotation() }
  if (e.key === 'Escape') cancelAnnotation()
})

document.addEventListener('mousedown', e => {
  const popup = document.getElementById('annotation-input')
  const toolbar = document.getElementById('selection-toolbar')
  if (popup.style.display === 'block' && !popup.contains(e.target) && !toolbar.contains(e.target))
    cancelAnnotation()
})

// ─── Click to deactivate ──────────────────────────────────────────
document.getElementById('viewer').addEventListener('click', e => {
  if (!e.target.closest('.text-highlight') && !e.target.closest('.note-card'))
    deactivateAll()
})

// ─── Global keyboard shortcuts ────────────────────────────────────
document.addEventListener('keydown', e => {
  const tag     = document.activeElement?.tagName?.toLowerCase()
  const inInput = tag === 'input' || tag === 'textarea' || tag === 'select'

  // Ctrl/Cmd + zoom keys (work everywhere)
  if (e.ctrlKey || e.metaKey) {
    if (e.key === '=' || e.key === '+') {
      e.preventDefault()
      const i = findZoomIndex(state.scale)
      if (i < ZOOM_LEVELS.length - 1) setZoom(ZOOM_LEVELS[i + 1])
      return
    }
    if (e.key === '-') {
      e.preventDefault()
      const i = findZoomIndex(state.scale)
      if (i > 0) setZoom(ZOOM_LEVELS[i - 1])
      return
    }
    if (e.key === '0') { e.preventDefault(); setZoom(1.0); return }
  }

  if (!inInput) {
    if (e.key === 'ArrowLeft')  { e.preventDefault(); scrollToPage(state.currentPage - 1) }
    if (e.key === 'ArrowRight') { e.preventDefault(); scrollToPage(state.currentPage + 1) }
    if (!e.ctrlKey && !e.metaKey) {
      if (e.key === '+' || e.key === '=') {
        e.preventDefault()
        const i = findZoomIndex(state.scale)
        if (i < ZOOM_LEVELS.length - 1) setZoom(ZOOM_LEVELS[i + 1])
      }
      if (e.key === '-') {
        e.preventDefault()
        const i = findZoomIndex(state.scale)
        if (i > 0) setZoom(ZOOM_LEVELS[i - 1])
      }
    }
    if (e.key === 'p' || e.key === 'P') document.getElementById('sidebar-left-btn').click()
    if (e.key === 'n' || e.key === 'N') document.getElementById('sidebar-right-btn').click()
    if (e.key === 'Escape') cancelAnnotation()
  } else {
    if (e.key === 'Escape') cancelAnnotation()
  }
})

// ─── Initialize upload handlers ───────────────────────────────────
initUpload()
