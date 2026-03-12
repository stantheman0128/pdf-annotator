import { state, pageRatios } from './state.js'
import { loadPDF } from './pdf-loader.js'
import { cancelAnnotation } from './annotations.js'

export function initUpload() {
  const uploadCard = document.getElementById('upload-card')
  const fileInput  = document.getElementById('file-input')

  uploadCard.addEventListener('dragover', e => {
    e.preventDefault(); uploadCard.classList.add('drag-over')
  })
  uploadCard.addEventListener('dragleave', () => uploadCard.classList.remove('drag-over'))
  uploadCard.addEventListener('drop', e => {
    e.preventDefault(); uploadCard.classList.remove('drag-over')
    const f = e.dataTransfer.files[0]
    if (f && f.type === 'application/pdf') loadPDF(f)
  })
  fileInput.addEventListener('change', e => {
    if (e.target.files[0]) loadPDF(e.target.files[0])
  })

  document.getElementById('back-btn').addEventListener('click', () => {
    if (state.pageObserver) { state.pageObserver.disconnect(); state.pageObserver = null }
    state.pdfDoc = null; state.annotations = []; state.pendingAnnot = null
    state.currentPage = 1; state.scale = 1.0; state.currentFilename = ''
    pageRatios.clear()
    document.getElementById('viewer').innerHTML = ''
    fileInput.value = ''
    document.getElementById('page-list').innerHTML = ''
    document.getElementById('notes-list').innerHTML = ''
    cancelAnnotation()
    document.getElementById('progress-bar').style.width = '0%'
    document.getElementById('left-sidebar').classList.remove('open')
    document.getElementById('right-sidebar').classList.remove('open')
    document.getElementById('sidebar-left-btn').classList.remove('active')
    document.getElementById('sidebar-right-btn').classList.remove('active')
    document.getElementById('app').style.display        = 'none'
    document.getElementById('upload-screen').style.display = 'flex'
  })
}
