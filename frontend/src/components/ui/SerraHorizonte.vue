<script setup lang="ts">
// A serra de verdade: o horizonte visto do Morro da Cruz, calculado a partir do relevo (ferramentas/cidade/gerar.py).
import { ref, onMounted, onBeforeUnmount } from 'vue'
import serra from '@/data/serra.json'

const props = withDefaults(defineProps<{ tom?: 'manha' | 'noite'; nomes?: boolean; vivo?: boolean; sol?: boolean }>(), { tom: 'manha', nomes: false, vivo: false, sol: false })
const id = `s${Math.random().toString(36).slice(2, 8)}`
// do mais longe (névoa) ao mais perto
const TONS = {
  manha: ['#C9DDE6', '#A5C6D2', '#7BAAB8', '#4B8594', '#235A6B'],
  noite: ['#2C6072', '#245565', '#1C4858', '#153B4A', '#0B2631'],
}
const PASSO = [4, 9, 16, 26, 40]
const camadas = [...serra.camadas].reverse()
const raiz = ref<HTMLElement | null>(null)

// Profundidade: perto anda mais que longe, com o ponteiro e com a rolagem. Só calcula quando algo mexeu.
let quadro = 0, alvoX = 0, x = 0, visivel = false, io: IntersectionObserver | null = null
function pinta() {
  quadro = 0
  const el = raiz.value
  if (!el) return
  x += (alvoX - x) * .12
  const r = el.getBoundingClientRect()
  const y = Math.max(-1, Math.min(1, (r.top + r.height / 2 - innerHeight / 2) / innerHeight))
  el.style.setProperty('--x', x.toFixed(4)); el.style.setProperty('--y', y.toFixed(4))
  if (Math.abs(alvoX - x) > .002) pede()
}
function pede() { if (!quadro && visivel) quadro = requestAnimationFrame(pinta) }
function aoMover(e: PointerEvent) { if (e.pointerType === 'mouse') { alvoX = (e.clientX / innerWidth) * 2 - 1; pede() } }

onMounted(() => {
  if (!props.vivo || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  io = new IntersectionObserver(([e]) => { visivel = e.isIntersecting; pede() })
  io.observe(raiz.value!)
  addEventListener('scroll', pede, { passive: true }); addEventListener('pointermove', aoMover, { passive: true })
})
onBeforeUnmount(() => { io?.disconnect(); cancelAnimationFrame(quadro); removeEventListener('scroll', pede); removeEventListener('pointermove', aoMover) })
</script>

<template>
  <div ref="raiz" class="serra-h" :class="tom" aria-hidden="true">
    <svg :viewBox="`0 -110 ${serra.w} ${serra.h + 110}`" preserveAspectRatio="xMidYMax slice">
      <defs>
        <linearGradient v-for="(c, i) in TONS[tom]" :id="`${id}${i}`" :key="i" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" :stop-color="c" /><stop offset="1" :stop-color="c" :stop-opacity="i === 4 ? 1 : .45" />
        </linearGradient>
      </defs>
      <!-- o sol nasce atrás da serra conforme a página rola: é o mesmo ponto amarelo da marca -->
      <circle v-if="sol" class="sh-sol" cx="1262" cy="168" r="66" fill="#FFC21A" />
      <g v-for="(d, i) in camadas" :key="i" class="sh-c" :style="{ '--p': PASSO[i] }">
        <path :d="d" :fill="`url(#${id}${i})`" />
      </g>
      <g v-if="nomes" class="sh-nomes">
        <g v-for="([n, px, py], i) in (serra.picos as [string, number, number][])" :key="n" :style="{ '--i': i }" :class="{ menor: n === 'Catarina Pai' }">
          <line :x1="px" :x2="px" :y1="py - 10" :y2="py - (n.startsWith('Pico') ? 76 : 50)" /><text :x="n === 'Catarina Pai' ? px + 10 : px" :y="py - (n.startsWith('Pico') ? 88 : 62)" :text-anchor="n === 'Catarina Pai' ? 'end' : 'middle'">{{ n }}</text>
        </g>
      </g>
    </svg>
  </div>
</template>

<style scoped>
.serra-h { position: absolute; inset: 0; overflow: hidden; pointer-events: none; --x: 0; --y: 0; }
.serra-h svg { position: absolute; left: -3%; bottom: -14px; width: 106%; height: 100%; display: block; max-width: none; overflow: visible; }
.sh-c { transform: translate(calc(var(--x) * var(--p) * -1px), calc(var(--y) * var(--p) * 1px)); }
.sh-sol { transform: translate(calc(var(--x) * -2px), calc(var(--y) * 130px)); }
.sh-nomes line { stroke: currentColor; stroke-width: 2; opacity: .55; }
.sh-nomes text { font: 700 25px var(--f-texto); fill: currentColor; }
@media (max-width: 859px) { .sh-nomes text { font-size: 34px; } .sh-nomes .menor { display: none; } }
</style>
