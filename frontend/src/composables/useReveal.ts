import type { Directive } from 'vue'

let io: IntersectionObserver | null = null
function observador() {
  if (io) return io
  io = new IntersectionObserver(entradas => {
    for (const e of entradas) {
      if (e.isIntersecting) { (e.target as HTMLElement).classList.add('in'); io?.unobserve(e.target) }
    }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 })
  return io
}

/** v-reveal: o elemento entra suavemente na primeira vez que aparece. v-reveal="2" define a ordem do atraso. */
export const vReveal: Directive<HTMLElement, number | undefined> = {
  mounted(el, { value }) {
    el.classList.add('rev')
    if (value) el.style.setProperty('--i', String(value))
    if (typeof IntersectionObserver === 'undefined') { el.classList.add('in'); return }
    observador().observe(el)
  },
  unmounted(el) { io?.unobserve(el) },
}
