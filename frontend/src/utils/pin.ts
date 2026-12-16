import { h, render } from 'vue'
import { areaDe } from '@/data/areas'

/** Elemento DOM do pin de um projeto: gota na cor da área com o ícone da área dentro. */
export function criarPin(area?: string | null, selecionado = false): HTMLElement {
  const a = areaDe(area)
  const el = document.createElement('div')
  el.className = 'pin' + (selecionado ? ' sel' : '')
  el.style.setProperty('--cor', a.cor)
  el.innerHTML = `<svg viewBox="0 0 40 52" width="40" height="52" aria-hidden="true"><path d="M20 50.5S3 33 3 19.5a17 17 0 0 1 34 0C37 33 20 50.5 20 50.5z" style="fill:var(--cor)" stroke="#FBFCF9" stroke-width="2.5"/></svg><span class="pin-ic"></span>`
  render(h(a.icone, { size: 18, weight: 'bold', color: '#FBFCF9' }), el.querySelector('.pin-ic') as HTMLElement)
  return el
}
