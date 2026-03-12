import { state } from './state.js'

const storageKey = filename =>
  'anote:' + btoa(encodeURIComponent(filename)).replace(/=/g, '').slice(0, 48)

export function loadAnnotations(filename) {
  try {
    const raw = localStorage.getItem(storageKey(filename))
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

export function persistAnnotations() {
  if (!state.currentFilename) return
  try {
    localStorage.setItem(
      storageKey(state.currentFilename),
      JSON.stringify(state.annotations)
    )
  } catch (e) {
    console.warn('Anote: could not persist annotations', e)
  }
}
