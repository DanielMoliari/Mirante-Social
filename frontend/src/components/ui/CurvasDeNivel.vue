<script setup lang="ts">
/**
 * Relevo vivo em canvas: curvas de nível calculadas por marching squares a partir de um terreno
 * que respira devagar. O dedo ou o cursor levantam o terreno; um toque solta uma onda.
 * Os "picos" são pontos reais (um por projeto) que viram morros no relevo.
 * Com movimento reduzido, desenha um único quadro parado.
 */
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'

const props = withDefaults(defineProps<{
  picos?: Array<[number, number, number]>   // x e y de 0 a 1, força de 0 a 1
  interativo?: boolean
  animado?: boolean
  tom?: 'claro' | 'escuro'
  semente?: number
  intensidade?: number
}>(), { interativo: false, animado: true, tom: 'claro', semente: 1, intensidade: 1 })

const cv = ref<HTMLCanvasElement | null>(null)
let ctx: CanvasRenderingContext2D | null = null
let w = 0, h = 0, dpr = 1
let raf = 0, visivel = true, aba = true, t = 0, ultimo = 0, desenhado = 0
let escalaCelula = 1
let ro: ResizeObserver | null = null, io: IntersectionObserver | null = null
const ponteiro = { x: -999, y: -999, alvoX: -999, alvoY: -999, forca: 0, alvoForca: 0 }
const ondas: Array<{ x: number; y: number; t0: number }> = []
let reduzido = false

const U = 430 // 1 unidade do terreno = 430 px: o relevo tem a mesma escala em qualquer tela

function terreno(u: number, v: number, tt: number, s: number): number {
  return (
    0.55 * Math.sin(u * 1.3 + s + Math.sin(v * 1.1 + tt * 0.12) * 1.2 + tt * 0.05) +
    0.45 * Math.cos(v * 1.7 - u * 0.6 + tt * 0.07 + 1.3 * s) +
    0.30 * Math.sin((u + v) * 2.3 + Math.sin(u * 1.9) * 0.8 - tt * 0.06) +
    0.16 * Math.sin(u * 4.1 - v * 3.3 + tt * 0.1)
  )
}

function quadro(tt: number, agora: number) {
  if (!ctx || !w) return
  const cel = Math.max(8, w / 170) * escalaCelula
  const cols = Math.ceil(w / cel), lins = Math.ceil(h / cel)
  const nx = cols + 1
  const g = new Float32Array(nx * (lins + 1))
  const picos = props.picos ?? []
  const s = props.semente
  const k = props.intensidade
  // altura em cada ponto da grade
  for (let j = 0; j <= lins; j++) {
    const y = j * cel, v = y / U
    for (let i = 0; i <= cols; i++) {
      const x = i * cel
      let z = terreno(x / U, v, tt, s) * k
      for (const p of picos) {
        const dx = x - p[0] * w, dy = y - p[1] * h
        z += (1.9 * p[2]) * Math.exp(-(dx * dx + dy * dy) / (2 * 78 * 78))
      }
      if (ponteiro.forca > 0.01) {
        const dx = x - ponteiro.x, dy = y - ponteiro.y
        z += 1.25 * ponteiro.forca * Math.exp(-(dx * dx + dy * dy) / (2 * 150 * 150))
      }
      for (const o of ondas) {
        const idade = (agora - o.t0) / 1000
        const dx = x - o.x, dy = y - o.y
        const d = Math.sqrt(dx * dx + dy * dy)
        z += 0.7 * Math.exp(-idade * 1.4) * Math.exp(-((d - idade * 260) ** 2) / (2 * 60 * 60))
      }
      g[j * nx + i] = z
    }
  }
  while (ondas.length && (agora - ondas[0].t0) > 2600) ondas.shift()

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, w, h)
  const estilo = getComputedStyle(cv.value!)
  const corMenor = props.tom === 'escuro' ? 'rgba(185, 204, 196, .16)' : estilo.getPropertyValue('--curva').trim() || 'rgba(27,107,80,.22)'
  const corMestra = props.tom === 'escuro' ? 'rgba(242, 190, 26, .55)' : estilo.getPropertyValue('--curva-mestra').trim() || 'rgba(27,107,80,.42)'

  const passo = 0.15
  const base = -2.2
  const menores = new Path2D(), mestras = new Path2D()
  for (let j = 0; j < lins; j++) {
    for (let i = 0; i < cols; i++) {
      const a = g[j * nx + i], b = g[j * nx + i + 1], c = g[(j + 1) * nx + i + 1], d = g[(j + 1) * nx + i]
      const mn = Math.min(a, b, c, d), mx = Math.max(a, b, c, d)
      const n0 = Math.ceil((mn - base) / passo), n1 = Math.floor((mx - base) / passo)
      for (let n = n0; n <= n1; n++) {
        const L = base + n * passo
        const idx = (a > L ? 8 : 0) | (b > L ? 4 : 0) | (c > L ? 2 : 0) | (d > L ? 1 : 0)
        if (idx === 0 || idx === 15) continue
        const x0 = i * cel, y0 = j * cel
        // interpolação nas quatro arestas: topo, direita, base, esquerda
        const topo = [x0 + cel * ((L - a) / (b - a)), y0]
        const dir = [x0 + cel, y0 + cel * ((L - b) / (c - b))]
        const bas = [x0 + cel * ((L - d) / (c - d)), y0 + cel]
        const esq = [x0, y0 + cel * ((L - a) / (d - a))]
        const alvo = (n % 4 === 0) ? mestras : menores
        const seg = (p: number[], q: number[]) => { alvo.moveTo(p[0], p[1]); alvo.lineTo(q[0], q[1]) }
        switch (idx) {
          case 1: case 14: seg(esq, bas); break
          case 2: case 13: seg(bas, dir); break
          case 3: case 12: seg(esq, dir); break
          case 4: case 11: seg(topo, dir); break
          case 5: seg(topo, esq); seg(bas, dir); break
          case 6: case 9: seg(topo, bas); break
          case 7: case 8: seg(topo, esq); break
          case 10: seg(topo, dir); seg(esq, bas); break
        }
      }
    }
  }
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.strokeStyle = corMenor
  ctx.lineWidth = 1
  ctx.stroke(menores)
  ctx.strokeStyle = corMestra
  ctx.lineWidth = 1.6
  ctx.stroke(mestras)
}

function medir() {
  const el = cv.value
  if (!el) return
  const r = el.getBoundingClientRect()
  dpr = Math.min(window.devicePixelRatio || 1, 2)
  w = Math.max(1, Math.round(r.width)); h = Math.max(1, Math.round(r.height))
  el.width = Math.round(w * dpr); el.height = Math.round(h * dpr)
  ctx = el.getContext('2d')
  quadro(t, performance.now())
}

function loop(agora: number) {
  raf = 0
  if (!props.animado || reduzido || !visivel || !aba) return
  raf = requestAnimationFrame(loop)
  if (agora - ultimo < 33) return // 30 quadros por segundo bastam para um relevo lento
  const dt = Math.min(0.1, (agora - ultimo) / 1000)
  ultimo = agora
  t += dt * 0.9
  ponteiro.x += (ponteiro.alvoX - ponteiro.x) * 0.14
  ponteiro.y += (ponteiro.alvoY - ponteiro.y) * 0.14
  ponteiro.forca += (ponteiro.alvoForca - ponteiro.forca) * 0.08
  const ini = performance.now()
  quadro(t, agora)
  // se o aparelho sofrer, a grade fica mais grossa
  const custo = performance.now() - ini
  desenhado = desenhado * 0.9 + custo * 0.1
  if (desenhado > 14 && escalaCelula < 2.4) { escalaCelula *= 1.25; desenhado = 0 }
}
function ligar() { if (!raf && props.animado && !reduzido) { ultimo = performance.now(); raf = requestAnimationFrame(loop) } }

function mover(e: PointerEvent) {
  const r = cv.value!.getBoundingClientRect()
  ponteiro.alvoX = e.clientX - r.left; ponteiro.alvoY = e.clientY - r.top
  if (ponteiro.forca < 0.05) { ponteiro.x = ponteiro.alvoX; ponteiro.y = ponteiro.alvoY }
  ponteiro.alvoForca = 1
}
function sair() { ponteiro.alvoForca = 0 }
function tocar(e: PointerEvent) {
  const r = cv.value!.getBoundingClientRect()
  ondas.push({ x: e.clientX - r.left, y: e.clientY - r.top, t0: performance.now() })
  if (reduzido) quadro(t, performance.now())
}

onMounted(() => {
  reduzido = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  t = 3.2 + props.semente * 1.7
  medir()
  ro = new ResizeObserver(() => medir())
  ro.observe(cv.value!)
  io = new IntersectionObserver(([e]) => { visivel = e.isIntersecting; if (visivel) ligar() }, { threshold: 0 })
  io.observe(cv.value!)
  document.addEventListener('visibilitychange', aoMudarAba)
  if (props.interativo) {
    const pai = cv.value!.parentElement!
    pai.addEventListener('pointermove', mover, { passive: true })
    pai.addEventListener('pointerleave', sair)
    pai.addEventListener('pointerdown', tocar, { passive: true })
  }
  ligar()
})
function aoMudarAba() { aba = !document.hidden; if (aba) ligar() }
onBeforeUnmount(() => {
  cancelAnimationFrame(raf)
  ro?.disconnect(); io?.disconnect()
  document.removeEventListener('visibilitychange', aoMudarAba)
  if (props.interativo && cv.value?.parentElement) {
    const pai = cv.value.parentElement
    pai.removeEventListener('pointermove', mover)
    pai.removeEventListener('pointerleave', sair)
    pai.removeEventListener('pointerdown', tocar)
  }
})
watch(() => props.picos, () => { if (reduzido || !props.animado) quadro(t, performance.now()) }, { deep: true })
</script>

<template>
  <canvas ref="cv" class="curvas" aria-hidden="true"></canvas>
</template>

<style scoped>
.curvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; pointer-events: none; }
</style>
