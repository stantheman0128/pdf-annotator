import * as pdfjsLib from 'pdfjs-dist'
import { TextLayer, setLayerDimensions } from 'pdfjs-dist'
import { state, pageRatios, bus, nextId } from './state.js'
import { renderHighlights, renderNoteCard, resolveOverlaps, updateNoteMarginCSS } from './renderer.js'
import { updateNavButtons, setupPageObserver, updateProgress } from './navigation.js'
import { loadAnnotations } from './storage.js'
import 'pdfjs-dist/web/pdf_viewer.css'

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url
).toString()

// ─── Load PDF ────────────────────────────────────────────────────
export async function loadPDF(file) {
  state.pdfDoc         = null
  state.annotations    = []
  state.pendingAnnot   = null
  state.currentPage    = 1
  state.scale          = 1.0
  state.currentFilename = file.name
  pageRatios.clear()

  const viewer = document.getElementById('viewer')
  viewer.innerHTML = ''
  document.getElementById('page-list').innerHTML = ''
  document.getElementById('notes-list').innerHTML = ''
  document.getElementById('filename').textContent = file.name
  document.getElementById('zoom-select').value = '1'
  updateNoteMarginCSS()

  document.getElementById('upload-screen').style.display = 'none'
  document.getElementById('app').style.display = 'flex'

  const buf = await file.arrayBuffer()
  state.pdfDoc = await pdfjsLib.getDocument({ data: buf }).promise
  document.getElementById('page-total').textContent = '/ ' + state.pdfDoc.numPages
  const pageInput = document.getElementById('page-input')
  pageInput.max   = state.pdfDoc.numPages
  pageInput.value = 1

  for (let i = 1; i <= state.pdfDoc.numPages; i++) await renderPage(i)

  // Restore persisted annotations
  const saved = loadAnnotations(file.name)
  if (saved.length) {
    state.annotations = saved
    const pagesWithAnnots = new Set()
    saved.forEach(a => {
      const pageDiv = document.querySelector(`.page[data-page-num="${a.pageNum}"]`)
      if (pageDiv) renderHighlights(a, pageDiv)
      renderNoteCard(a)
      pagesWithAnnots.add(a.pageNum)
    })
    // Final overlap resolution pass after all cards are rendered
    pagesWithAnnots.forEach(n => resolveOverlaps(n))
  }

  import('./sidebar.js').then(m => {
    m.rebuildNotesSidebar()
    m.buildPageList()
  })

  document.getElementById('pdf-container').scrollTop = 0
  updateProgress()
  updateNavButtons()
  setupPageObserver()
}

// ─── Render a single page ─────────────────────────────────────────
export async function renderPage(num) {
  const page     = await state.pdfDoc.getPage(num)
  const viewport = page.getViewport({ scale: state.scale })

  const row = document.createElement('div')
  row.className = 'page-row'
  row.dataset.pageNum = num

  const spacer = document.createElement('div')
  spacer.className = 'note-spacer'

  const wrap = document.createElement('div')
  wrap.className = 'page-wrap'

  const pageDiv = document.createElement('div')
  pageDiv.className = 'page'
  pageDiv.dataset.pageNum = num
  pageDiv.style.width  = viewport.width  + 'px'
  pageDiv.style.height = viewport.height + 'px'

  const canvas = document.createElement('canvas')
  canvas.width = viewport.width; canvas.height = viewport.height

  const textLayerDiv = document.createElement('div')
  textLayerDiv.className = 'textLayer'

  const annotLayerDiv = document.createElement('div')
  annotLayerDiv.className = 'annotLayer'

  pageDiv.append(canvas, textLayerDiv, annotLayerDiv)

  const label = document.createElement('div')
  label.className = 'page-label'
  label.textContent = num

  wrap.append(pageDiv, label)

  const noteMargin = document.createElement('div')
  noteMargin.className = 'note-margin'
  noteMargin.dataset.pageNum = num
  noteMargin.style.minHeight = viewport.height + 'px'

  row.append(spacer, wrap, noteMargin)
  document.getElementById('viewer').appendChild(row)

  // Render canvas
  await page.render({ canvasContext: canvas.getContext('2d'), viewport }).promise

  // Render text layer (v5 API)
  setLayerDimensions(textLayerDiv, viewport)
  const textLayer = new TextLayer({
    textContentSource: page.streamTextContent(),
    container: textLayerDiv,
    viewport,
  })
  try { await textLayer.render() } catch (_) {}

  // Re-draw highlights for this page (when re-rendering after zoom)
  state.annotations.filter(a => a.pageNum === num).forEach(a => renderHighlights(a, pageDiv))
}

// ─── Re-render all pages (on zoom change) ────────────────────────
export async function reRenderAll() {
  if (!state.pdfDoc) return
  const pdfContainer = document.getElementById('pdf-container')
  const ratio = pdfContainer.scrollTop /
    Math.max(1, pdfContainer.scrollHeight - pdfContainer.clientHeight)

  if (state.pageObserver) { state.pageObserver.disconnect(); state.pageObserver = null }
  pageRatios.clear()

  document.getElementById('viewer').innerHTML = ''
  updateNoteMarginCSS()

  for (let i = 1; i <= state.pdfDoc.numPages; i++) await renderPage(i)

  // Re-add note cards
  state.annotations.forEach(a => renderNoteCard(a))

  // Final overlap resolution pass after all cards are placed
  const pages = new Set(state.annotations.map(a => a.pageNum))
  pages.forEach(n => resolveOverlaps(n))

  pdfContainer.scrollTop = ratio * (pdfContainer.scrollHeight - pdfContainer.clientHeight)
  updateProgress()
  updateNavButtons()
  setupPageObserver()
}
