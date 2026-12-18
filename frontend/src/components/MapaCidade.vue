<script setup lang="ts">
// O mapa da Início: Nova Friburgo desenhada com dados abertos (relevo, rios, estradas e bairros reais).
// Todo projeto entra com o mesmo tamanho. Sem chamadas externas: tudo vem do próprio site.
import type { ProjetoApi } from '@/types/projeto'
import { ref, computed, shallowRef, onMounted, onBeforeUnmount, watch } from 'vue'
import { PhArrowsOutSimple, PhArrowsInSimple } from '@phosphor-icons/vue'
import { areaDe } from '@/data/areas'
import { BAIRROS, MUNDO, KM, ponto, noMapa, type Bairro } from '@/utils/cidade'

const props = defineProps<{ projetos: ProjetoApi[]; foco: Bairro | null; carregando?: boolean }>()
const emit = defineEmits<{ abrir: [ProjetoApi]; foco: [Bairro | null] }>()

interface Camadas { limite: string; rios: string; vias1: string; vias2: string; vias3: string }
const camadas = shallowRef<Camadas | null>(null)
const raiz = ref<HTMLElement | null>(null)
const tam = ref({ w: 0, h: 0 })
const inteiro = ref(false)      // município todo
const pronto = ref(false)       // a entrada já aconteceu
const parado = ref(true)        // nada de nomes surgindo no meio do voo

const caixa = (la0: number, lo0: number, la1: number, lo1: number) => { const a = ponto(la1, lo0), b = ponto(la0, lo1); return [a[0], a[1], b[0], b[1]] as const }
const URBANA = caixa(-22.338, -42.592, -22.212, -42.478)
const TUDO = caixa(-22.458, -42.728, -22.155, -42.205)

/** Espaço livre para o mapa: no computador o texto ocupa a esquerda. */
const margem = computed(() => {
  const { w } = tam.value
  if (w < 960) return { e: 14, d: 14, t: 14, b: 14 }
  const lado = Math.max(0, (w - Math.min(1680, w * .92)) / 2)
  return { e: lado + Math.min(600, w * .42) + 24, d: Math.max(28, lado * .5), t: 28, b: 48 }
})
const visao = computed(() => {
  const { w, h } = tam.value
  if (!w) return { k: .1, x: 0, y: 0 }
  const m = margem.value, r = 2.1 * KM
  const [x0, y0, x1, y1] = props.foco ? [props.foco.x - r, props.foco.y - r, props.foco.x + r, props.foco.y + r] : (inteiro.value || !pronto.value) ? TUDO : URBANA
  const min = Math.max(w / MUNDO.w, h / MUNDO.h)
  const k = Math.max(min, Math.min((w - m.e - m.d) / (x1 - x0), (h - m.t - m.b) / (y1 - y0)))
  const cx = m.e + (w - m.e - m.d) / 2, cy = m.t + (h - m.t - m.b) / 2
  const prende = (v: number, lado: number, mundo: number) => Math.min(0, Math.max(lado - mundo * k, v))
  return { k, x: prende(cx - (x0 + x1) / 2 * k, w, MUNDO.w), y: prende(cy - (y0 + y1) / 2 * k, h, MUNDO.h) }
})

// ---- projetos e nomes, sem um cobrir o outro ----
interface Pino { p: ProjetoApi; x: number; y: number; nome: boolean; lado: 'd' | 'e'; fora: boolean }
interface Grupo { membros: ProjetoApi[]; x: number; y: number; bairro: Bairro; anel: string; fora: boolean }
/** Nome curto para a etiqueta: a sigla ou a parte antes do travessão ou do parêntese. */
const curto = (n: string) => n.split(/ - | \(| \/ /)[0].trim()
const CABE = 24 // nome maior que isso só aparece ao passar o mouse: nada de etiqueta cortada
/** Anel com as cores das áreas do grupo, na proporção de cada uma. */
function anel(ps: ProjetoApi[]) {
  const conta = new Map<string, number>(); ps.forEach(p => { const c = areaDe(p.activity_area).cor; conta.set(c, (conta.get(c) ?? 0) + 1) })
  let a = 0; const partes: string[] = []
  for (const [c, n] of conta) { const b = a + n / ps.length * 360; partes.push(`${c} ${a.toFixed(1)}deg ${b.toFixed(1)}deg`); a = b }
  return `conic-gradient(${partes.join(', ')})`
}
interface Rotulo { b: Bairro; x: number; y: number; ver: boolean }
const cena = computed(() => {
  const { k, x, y } = visao.value, { w, h } = tam.value, m = margem.value
  let pinos: Pino[] = props.projetos.filter(noMapa).map(p => { const [a, b] = ponto(Number(p.lat), Number(p.lng)); return { p, x: a * k + x, y: b * k + y, nome: false, lado: 'd', fora: false } })
  // vista da cidade: pinos amontoados viram um grupo com o número; tocar nele aproxima o bairro
  const grupos: Grupo[] = []
  if (!props.foco) {
    const R = 46, viz = pinos.map(a => pinos.map((b, j) => j).filter(j => pinos[j] !== a && Math.hypot(pinos[j].x - a.x, pinos[j].y - a.y) < R))
    const usado = new Set<number>()
    for (const i of pinos.map((_, i) => i).sort((a, b) => viz[b].length - viz[a].length)) {
      if (usado.has(i)) continue
      const m = [i, ...viz[i].filter(j => !usado.has(j))]
      if (m.length < 3) continue
      m.forEach(j => usado.add(j))
      const gx = m.reduce((s, j) => s + pinos[j].x, 0) / m.length, gy = m.reduce((s, j) => s + pinos[j].y, 0) / m.length
      const wx = (gx - x) / k, wy = (gy - y) / k
      const bairro = BAIRROS.reduce((melhor, b) => Math.hypot(b.x - wx, b.y - wy) < Math.hypot(melhor.x - wx, melhor.y - wy) ? b : melhor, BAIRROS[0])
      const membros = m.map(j => pinos[j].p)
      grupos.push({ membros, x: gx, y: gy, bairro, anel: anel(membros), fora: false })
    }
    pinos = pinos.filter((_, i) => !usado.has(i))
  }
  // pinos e grupos muito juntos se afastam até cada um poder ser tocado
  const corpos = [...pinos.map(q => ({ o: q as { x: number; y: number }, r: 18 })), ...grupos.map(g => ({ o: g as { x: number; y: number }, r: 26 }))]
  for (let n = 0; n < 12; n++) for (let i = 0; i < corpos.length; i++) for (let j = i + 1; j < corpos.length; j++) {
    const a = corpos[i].o, b = corpos[j].o, D = corpos[i].r + corpos[j].r + 2; let dx = b.x - a.x, dy = b.y - a.y; let d = Math.hypot(dx, dy)
    if (d >= D) continue
    if (d < .01) { dx = 1; dy = (i % 2) - .5; d = 1 }
    const f = (D - d) / 2 / d; a.x -= dx * f; a.y -= dy * f; b.x += dx * f; b.y += dy * f
  }
  const ocup: number[][] = [], desvio = new Map<string, number>()
  const livre = (c: number[]) => c[0] > m.e - 20 && c[2] < w - 8 && c[1] > 6 && c[3] < h - 8 && !ocup.some(o => c[0] < o[2] && c[2] > o[0] && c[1] < o[3] && c[3] > o[1])
  pinos.forEach(q => { q.fora = q.x < m.e + 6 || q.x > w - 4 || q.y < 4 || q.y > h - 4; ocup.push([q.x - 19, q.y - 19, q.x + 19, q.y + 19]) })
  grupos.forEach(g => { g.fora = g.x < m.e + 6 || g.x > w - 4 || g.y < 4 || g.y > h - 4; ocup.push([g.x - 28, g.y - 28, g.x + 28, g.y + 28]) })
  ocup.push([w - (w < 960 ? w : 360), h - 64, w, h]) // botão e crédito no pé do mapa
  if (props.foco) { const fx = props.foco.x * k + x, fy = props.foco.y * k + y - 44, l = props.foco.nome.length * 5 + 24; ocup.push([fx - l, fy - 32, fx + l, fy + 24]) }
  const largura = (b: Bairro) => b.nome.length * (b.nivel === 0 ? 5.2 : 4.3) + 7
  // Centro e distritos primeiro: são a referência de quem procura
  const base = new Map<string, boolean>()
  for (const b of BAIRROS) if (b.nivel === 0 && b !== props.foco) for (const dy of [0, 30, -30]) {
    const bx = b.x * k + x, by = b.y * k + y + dy, l = largura(b), c = [bx - l, by - 12, bx + l, by + 12]
    if (livre(c)) { ocup.push(c); base.set(b.nome, true); desvio.set(b.nome, dy); break }
  }
  if (props.foco) for (const q of pinos) {
    if (curto(q.p.name).length > CABE) continue
    const l = curto(q.p.name).length * 7.4 + 12
    const dir = [q.x + 20, q.y - 12, q.x + 20 + l, q.y + 12], esq = [q.x - 20 - l, q.y - 12, q.x - 20, q.y + 12]
    if (livre(dir)) { q.nome = true; ocup.push(dir) } else if (livre(esq)) { q.nome = true; q.lado = 'e'; ocup.push(esq) }
  }
  const rotulos: Rotulo[] = BAIRROS.map(b => {
    const r = { b, x: b.x * k + x, y: b.y * k + y, ver: false }
    if (props.foco?.nome === b.nome) return { ...r, ver: true }
    if (b.nivel === 0) return { ...r, y: r.y + (desvio.get(b.nome) ?? 0), ver: base.has(b.nome) }
    if (inteiro.value && !props.foco && b.nivel > 0) return r
    const l = largura(b), c = [r.x - l, r.y - 11, r.x + l, r.y + 11]
    if (livre(c)) { r.ver = true; ocup.push(c) }
    return r
  })
  return { pinos, grupos, rotulos }
})
const foraDaVista = computed(() => pronto.value && !inteiro.value && !props.foco ? cena.value.pinos.filter(q => q.fora).length + cena.value.grupos.filter(g => g.fora).reduce((s, g) => s + g.membros.length, 0) : 0)

const pos = (x: number, y: number) => ({ transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)` })

let ro: ResizeObserver | null = null, tempo = 0
watch(() => [props.foco, inteiro.value, pronto.value], () => { parado.value = false; clearTimeout(tempo); tempo = window.setTimeout(() => { parado.value = true }, 780) })
onMounted(async () => {
  ro = new ResizeObserver(([e]) => { tam.value = { w: e.contentRect.width, h: e.contentRect.height } })
  ro.observe(raiz.value!)
  camadas.value = (await import('@/data/cidade.json')).default.camadas
  // entrada: o município inteiro primeiro, depois o mapa se aproxima da cidade
  const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches
  setTimeout(() => { pronto.value = true }, calmo ? 0 : 650)
})
onBeforeUnmount(() => { ro?.disconnect(); clearTimeout(tempo) })
</script>

<template>
  <div ref="raiz" class="mc" :class="{ pronto: tam.w && camadas, voando: !parado }" role="group" aria-label="Mapa de Nova Friburgo com os projetos cadastrados">
    <svg class="mc-svg" :width="tam.w" :height="tam.h" aria-hidden="true">
      <g class="mc-mundo" :style="{ transform: `translate(${visao.x}px, ${visao.y}px) scale(${visao.k})` }">
        <image href="/relevo.webp" :width="MUNDO.w" :height="MUNDO.h" preserveAspectRatio="none" />
        <template v-if="camadas">
          <path :d="camadas.rios" class="rio" />
          <path :d="camadas.vias3" class="via b3" /><path :d="camadas.vias2" class="via b2" /><path :d="camadas.vias1" class="via b1" />
          <path :d="camadas.vias3" class="via v3" /><path :d="camadas.vias2" class="via v2" /><path :d="camadas.vias1" class="via v1" />
          <path :d="camadas.limite" class="limite" />
        </template>
      </g>
    </svg>

    <div v-if="tam.w" class="mc-cena">
      <button v-for="r in cena.rotulos" :key="r.b.nome" type="button" tabindex="-1" class="rot" :class="[`n${r.b.nivel}`, { ver: r.ver && (parado || foco?.nome === r.b.nome), alvo: foco?.nome === r.b.nome }]" :style="pos(r.x, r.y)" :aria-hidden="!r.ver" @click="emit('foco', r.b)"><span>{{ r.b.nome }}</span></button>

      <button v-for="(q, i) in cena.pinos" :key="q.p.id" type="button" class="pino" :class="[q.lado, { nome: q.nome && parado, fora: q.fora }]" :tabindex="q.fora ? -1 : 0" :style="{ ...pos(q.x, q.y), '--cor': areaDe(q.p.activity_area).cor, '--i': i }" :aria-label="`${q.p.name}, ${q.p.activity_area || 'projeto social'}. Ver detalhes`" @click="emit('abrir', q.p)">
        <span class="pino-c"><component :is="areaDe(q.p.activity_area).icone" :size="18" weight="fill" aria-hidden="true" /></span>
        <span class="pino-n" aria-hidden="true">{{ curto(q.p.name) }}</span>
      </button>

      <button v-for="(g, i) in cena.grupos" :key="`g-${g.bairro.nome}-${i}`" type="button" class="pino grupo" :class="{ fora: g.fora }" :tabindex="g.fora ? -1 : 0" :style="{ ...pos(g.x, g.y), '--anel': g.anel, '--i': i, '--tam': `${Math.min(58, 40 + g.membros.length * 1.1)}px` }" :aria-label="`${g.membros.length} projetos perto de ${g.bairro.nome}. Aproximar o mapa`" @click="emit('foco', g.bairro)">
        <span class="grupo-c"><b class="num">{{ g.membros.length }}</b></span>
        <span class="pino-n" aria-hidden="true">{{ g.bairro.nome }}</span>
      </button>
    </div>

    <div class="mc-pe">
      <button v-if="foco" type="button" class="mc-bt" @click="emit('foco', null)"><PhArrowsOutSimple :size="18" weight="bold" aria-hidden="true" />Ver a cidade toda</button>
      <button v-else type="button" class="mc-bt" :aria-pressed="inteiro" @click="inteiro = !inteiro">
        <component :is="inteiro ? PhArrowsInSimple : PhArrowsOutSimple" :size="18" weight="bold" aria-hidden="true" />{{ inteiro ? 'Voltar para a cidade' : 'Ver com os distritos' }}<b v-if="foraDaVista" class="num">+{{ foraDaVista }}</b>
      </button>
      <a class="mc-cred" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap</a>
    </div>
  </div>
</template>

<style scoped>
.mc { --voo: 1.1s; --curva-voo: cubic-bezier(.5, 0, .1, 1); position: absolute; inset: 0; overflow: hidden; background: #DEE9EF; }
.mc-svg { position: absolute; inset: 0; max-width: none; opacity: 0; transition: opacity .5s ease-out; }
.pronto .mc-svg { opacity: 1; }
.mc-mundo { transform-origin: 0 0; }
.pronto .mc-mundo, .pronto .pino, .pronto .rot { transition: transform var(--voo) var(--curva-voo), opacity var(--t-2) ease-out; }
.mc-mundo path { fill: none; vector-effect: non-scaling-stroke; stroke-linejoin: round; stroke-linecap: round; }
.rio { stroke: #5FA6C4; stroke-width: 2.4; }
.via { stroke: #fff; } .v1 { stroke: #FFE3A0; stroke-width: 3; } .v2 { stroke-width: 2.4; } .v3 { stroke-width: 1.5; opacity: .85; }
.b1 { stroke: #A98645; stroke-width: 5; } .b2 { stroke: #6D97A0; stroke-width: 4; opacity: .7; } .b3 { stroke: #6D97A0; stroke-width: 2.8; opacity: .4; }
.limite { stroke: #0F2F3D; stroke-width: 1.6; stroke-dasharray: 2 6; opacity: .55; }

.mc-cena { position: absolute; inset: 0; pointer-events: none; }
.rot { position: absolute; left: 0; top: 0; width: 0; height: 0; opacity: 0; visibility: hidden; display: grid; place-items: center; color: var(--serra); }
.rot span { white-space: nowrap; font-weight: 650; font-size: .84rem; padding: 3px 5px; text-shadow: 0 0 3px #fff, 0 0 3px #fff, 0 0 6px #fff, 0 1px 8px #fff; border-radius: 999px; transition: background var(--t-2), color var(--t-2); }
.rot.n0 span { font-size: .98rem; font-weight: 800; }
.rot.n2 span { font-weight: 600; color: #234E5E; font-size: .8rem; }
.rot.ver { opacity: 1; visibility: visible; pointer-events: auto; }
.rot.alvo { z-index: 3; } .rot.alvo::after { content: ''; position: absolute; left: -7px; top: -30px; width: 14px; height: 14px; rotate: 45deg; background: var(--ipe); border: solid #fff; border-width: 0 3px 3px 0; z-index: 1; }
.rot.alvo span { margin-top: -88px; position: relative; background: var(--ipe); text-shadow: none; padding: 7px 16px; font-size: 1.02rem; font-weight: 800; box-shadow: 0 0 0 3px #fff, var(--sombra-2); color: var(--serra); }
@media (hover: hover) { .rot:not(.alvo):hover span { background: #fff; } }

.pino { position: absolute; left: -22px; top: -22px; width: 44px; height: 44px; display: grid; place-items: center; pointer-events: auto; border-radius: 50%; z-index: 2; opacity: 0; }
.pronto .pino { opacity: 1; } .pronto .pino.fora { opacity: 0; pointer-events: none; }
.pino-c { width: 34px; height: 34px; border-radius: 50%; background: var(--cor); color: #fff; display: grid; place-items: center; border: 2.5px solid #fff; box-shadow: 0 1px 2px rgba(15, 47, 61, .4), 0 6px 14px -4px rgba(15, 47, 61, .55); transition: transform var(--t-2) var(--ease); animation: nasce .5s cubic-bezier(.34, 1.5, .64, 1) both; animation-delay: calc(.9s + var(--i) * 45ms); }
@keyframes nasce { from { transform: scale(0); } }
.pino-n { position: absolute; top: 50%; left: 42px; translate: 0 -50%; white-space: nowrap; max-width: 260px; overflow: hidden; text-overflow: ellipsis; font-size: .86rem; font-weight: 750; color: var(--serra); background: rgba(255, 255, 255, .94); padding: 3px 10px; border-radius: 999px; box-shadow: var(--sombra-1); opacity: 0; transition: opacity var(--t-2); pointer-events: none; }
.pino.e .pino-n { left: auto; right: 42px; }
.pino.nome .pino-n, .pino:focus-visible .pino-n { opacity: 1; }
.pino:hover, .pino:focus-visible { z-index: 5; }
@media (hover: hover) { .pino:hover .pino-c { transform: scale(1.14); } .pino:hover .pino-n { opacity: 1; } }
.pino:active .pino-c { transform: scale(.95); }
.grupo { left: -30px; top: -30px; width: 60px; height: 60px; z-index: 3; }
.grupo-c { width: var(--tam); height: var(--tam); border-radius: 50%; background: var(--anel); display: grid; place-items: center; padding: 5px; box-shadow: 0 0 0 2.5px #fff, 0 1px 2px rgba(15, 47, 61, .4), 0 8px 18px -6px rgba(15, 47, 61, .6); transition: transform var(--t-2) var(--ease); animation: nasce .5s cubic-bezier(.34, 1.5, .64, 1) both; animation-delay: calc(.9s + var(--i) * 70ms); }
.grupo-c b { width: 100%; height: 100%; border-radius: 50%; background: #fff; color: var(--serra); display: grid; place-items: center; font-size: 1rem; font-weight: 800; }
.grupo .pino-n { left: 50%; right: auto; top: auto; bottom: -4px; translate: -50% 100%; }
@media (hover: hover) { .grupo:hover .grupo-c { transform: scale(1.1); } }
.grupo:active .grupo-c { transform: scale(.95); }

.mc-pe { position: absolute; right: 16px; bottom: 14px; z-index: 6; display: flex; align-items: center; gap: 10px; }
.mc-bt { min-height: 44px; padding: 0 16px; border-radius: 999px; background: #fff; color: var(--serra); font-weight: 700; font-size: .94rem; display: inline-flex; align-items: center; gap: 8px; box-shadow: var(--sombra-2); transition: transform var(--t-1) var(--ease); }
.mc-bt:active { transform: scale(.97); } .mc-bt b { background: var(--ipe); border-radius: 999px; padding: 1px 8px; }
.mc-cred { font-size: .72rem; color: var(--tinta-2); background: rgba(255, 255, 255, .8); padding: 3px 8px; border-radius: 6px; text-decoration: none; }
@media (max-width: 959px) { .mc-pe { left: 12px; right: 12px; bottom: 12px; justify-content: space-between; } }
@media (prefers-reduced-motion: reduce) { .mc { --voo: 0s; } .pino-c, .grupo-c { animation: none; } }
</style>
