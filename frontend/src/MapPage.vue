<script setup lang="ts">
import type { ProjetoApi } from '@/types/projeto'
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
import { PhMagnifyingGlass, PhMapPin, PhFlame, PhCaretRight, PhCaretUp, PhArrowRight } from '@phosphor-icons/vue'
import { PresenterSocialProject } from '@/Presenters/PresenterSocialProject'
import ProjectDetailsModal from '@/ProjectDetailsModal.vue'
import AreaSelo from '@/components/AreaSelo.vue'
import UiButton from '@/components/ui/UiButton.vue'
import { AREAS, TODAS, areaDe, CENTRO } from '@/data/areas'
import { normalizar, listaDePublicos, imagemUrl, zapLink, rotaLink } from '@/utils/texto'
import { carregarLeaflet, encerrarMapa, coordenadasDe, TILES, ATRIBUICAO } from '@/utils/leaflet'
import { criarPin } from '@/utils/pin'
import { criarCamadaCalor } from '@/utils/calor'

const projetos = ref<ProjetoApi[]>([])
const busca = ref('')
const area = ref('Todos')
const selecionadoId = ref<number | null>(null)
const modo = ref<'pins' | 'calor'>('pins')
const carregando = ref(true)
const falhou = ref(false)
const aberta = ref(false) // folha de projetos no celular

// Leaflet é carregado sob demanda e usado de forma imperativa: tipado como any de propósito.
/* eslint-disable @typescript-eslint/no-explicit-any */
let L: any = null, mapa: any = null, calor: any = null
/* eslint-enable @typescript-eslint/no-explicit-any */
const marcadores = new Map<number, import('leaflet').Marker>()

const filtrados = computed(() => {
  const termo = normalizar(busca.value.trim())
  return projetos.value.filter(p => {
    const okArea = area.value === 'Todos' || p.activity_area === area.value
    const okTermo = !termo || [p.name, p.district, p.city].some(c => normalizar(c).includes(termo))
    return okArea && okTermo
  })
})
const pontos = computed(() => filtrados.value.map(p => coordenadasDe(p, CENTRO)))

// ---- popup montado com DOM (texto nunca vira HTML) ----
function el<K extends keyof HTMLElementTagNameMap>(tag: K, classe = '', texto = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag)
  if (classe) e.className = classe
  if (texto) e.textContent = texto
  return e
}
function montarPopup(p: ProjetoApi): HTMLElement {
  const a = areaDe(p.activity_area)
  const raiz = el('div', 'pop')
  if (p.image_path) {
    const f = el('div', 'pop-foto'); const img = el('img'); img.src = imagemUrl(p.image_path); img.alt = ''; img.loading = 'lazy'; img.onerror = () => f.remove(); f.append(img); raiz.append(f)
  }
  const c = el('div', 'pop-corpo')
  const selo = el('span', 'selo', p.activity_area || 'Geral'); selo.style.setProperty('--bg', a.fundo); selo.style.setProperty('--fg', a.cor)
  c.append(selo, el('h3', 'pop-nome', p.name))
  if (p.description) c.append(el('p', 'pop-desc', p.description))
  const info = el('div', 'pop-info')
  const pub = listaDePublicos(p.target_audiences).slice(0, 2).join(', ')
  if (p.district) { const d = el('div'); d.append(el('small', '', 'Bairro'), el('b', '', p.district)); info.append(d) }
  if (pub) { const d = el('div'); d.append(el('small', '', 'Público'), el('b', '', pub)); info.append(d) }
  if (info.childElementCount) c.append(info)
  const acoes = el('div', 'pop-acoes')
  const ver = el('button', 'btn p bloco', 'Ver detalhes'); ver.type = 'button'
  ver.addEventListener('click', () => abrirDetalhes(p))
  acoes.append(ver)
  const zap = zapLink(p.phone, `Olá! Vi o projeto ${p.name} no Mirante Social e tenho interesse.`)
  const rota = rotaLink(p)
  const sec = el('div', 'pop-sec')
  if (zap) { const z = el('a', 'btn claro p', 'WhatsApp'); z.href = zap; z.target = '_blank'; z.rel = 'noopener noreferrer'; sec.append(z) }
  if (rota) { const r = el('a', 'btn claro p', 'Como chegar'); r.href = rota; r.target = '_blank'; r.rel = 'noopener noreferrer'; sec.append(r) }
  if (sec.childElementCount) acoes.append(sec)
  c.append(acoes); raiz.append(c)
  return raiz
}

function iconeDe(p: ProjetoApi, sel: boolean) {
  return L.divIcon({ className: 'pin-wrap', html: criarPin(p.activity_area, sel), iconSize: [40, 52], iconAnchor: [20, 52], popupAnchor: [0, -50] })
}

function aplicar() {
  if (!mapa) return
  const visiveis = new Set(filtrados.value.map(p => p.id))
  marcadores.forEach((m, id) => {
    const deve = modo.value === 'pins' && visiveis.has(id)
    if (deve && !mapa.hasLayer(m)) mapa.addLayer(m)
    if (!deve && mapa.hasLayer(m)) mapa.removeLayer(m)
  })
  if (calor) {
    calor.setLatLngs(pontos.value)
    if (modo.value === 'calor' && !mapa.hasLayer(calor)) calor.addTo(mapa)
    if (modo.value !== 'calor' && mapa.hasLayer(calor)) mapa.removeLayer(calor)
  }
}
watch([busca, area, modo], aplicar)

function marcarSelecionado(p: ProjetoApi) {
  const anterior = selecionadoId.value
  selecionadoId.value = p.id
  if (anterior != null && anterior !== p.id) marcadores.get(anterior)?.setIcon(iconeDe(projetos.value.find(x => x.id === anterior) ?? ({} as ProjetoApi), false))
  marcadores.get(p.id)?.setIcon(iconeDe(p, true))
}
function selecionar(p: ProjetoApi, abrirPopup = true) {
  marcarSelecionado(p)
  if (!mapa) return
  if (modo.value !== 'pins') modo.value = 'pins'
  const c = coordenadasDe(p, CENTRO)
  mapa.setView(c, Math.max(mapa.getZoom(), 15), { animate: !window.matchMedia('(prefers-reduced-motion: reduce)').matches })
  if (abrirPopup) setTimeout(() => marcadores.get(p.id)?.openPopup(), 350)
}
function aoClicarLista(p: ProjetoApi) { aberta.value = false; selecionar(p) }

const detalhes = ref(false)
const projetoAberto = ref<ProjetoApi | null>(null)
function abrirDetalhes(p: ProjetoApi) { projetoAberto.value = p; detalhes.value = true }

let saiu = false // a pessoa pode trocar de tela antes de o mapa terminar de carregar
onMounted(async () => {
  try {
    const r = await new PresenterSocialProject().GetAllProjects()
    if (r && Array.isArray(r.data)) projetos.value = r.data
    else falhou.value = true
  } catch { falhou.value = true }
  carregando.value = false
  await nextTick()

  L = await carregarLeaflet()
  if (saiu) return
  mapa = L.map('map-container', { zoomControl: false, attributionControl: true }).setView(CENTRO, 13)
  L.tileLayer(TILES, { attribution: ATRIBUICAO, maxZoom: 19 }).addTo(mapa)
  L.control.zoom({ position: 'bottomright', zoomInTitle: 'Aproximar', zoomOutTitle: 'Afastar' }).addTo(mapa)

  for (const p of projetos.value) {
    const m = L.marker(coordenadasDe(p, CENTRO), { icon: iconeDe(p, false), title: p.name, keyboard: true })
      .bindPopup(montarPopup(p), { maxWidth: 300, minWidth: 280, autoPanPadding: [24, 80] })
    m.on('click', () => marcarSelecionado(p))
    marcadores.set(p.id, m)
  }
  calor = new (criarCamadaCalor(L))(pontos.value)
  aplicar()
  if (projetos.value.length > 1) mapa.fitBounds(L.latLngBounds(pontos.value), { padding: [60, 60], maxZoom: 15 })
  else if (!projetos.value.length) {
    // mapa vazio: o anel tracejado do marco zero, no centro da cidade
    L.circle(CENTRO, { radius: 450, color: '#F2BE1A', weight: 3, dashArray: '2 10', lineCap: 'round', fill: true, fillColor: '#F2BE1A', fillOpacity: .12, interactive: false }).addTo(mapa)
  }
  setTimeout(() => mapa?.invalidateSize(), 200)
})

onUnmounted(() => { saiu = true; encerrarMapa(mapa); mapa = null; marcadores.clear() })
</script>

<template>
  <div class="mapa-pg sem-barra-lista">
    <aside class="painel" :class="{ aberta }" aria-label="Lista de projetos">
      <button type="button" class="alca" :aria-expanded="aberta" aria-controls="painel-corpo" @click="aberta = !aberta">
        <span class="alca-barra" aria-hidden="true"></span>
        <span class="alca-txt"><b class="num">{{ filtrados.length }}</b> {{ filtrados.length === 1 ? 'projeto' : 'projetos' }}<PhCaretUp :size="16" weight="bold" aria-hidden="true" class="alca-seta" /></span>
      </button>
      <div id="painel-corpo" class="painel-corpo">
        <header class="painel-cab">
          <h1>Projetos Sociais</h1>
          <p class="painel-conta num" role="status" aria-live="polite">{{ filtrados.length }} projeto{{ filtrados.length !== 1 ? 's' : '' }}</p>
        </header>

        <div class="busca">
          <PhMagnifyingGlass :size="20" aria-hidden="true" />
          <label class="sr-only" for="busca-mapa">Buscar projeto ou bairro</label>
          <input id="busca-mapa" v-model="busca" type="search" class="input" placeholder="Buscar projeto ou bairro..." autocomplete="off" />
        </div>

        <div class="chips" role="group" aria-label="Filtrar por área">
          <button type="button" class="chip" :aria-pressed="area === 'Todos'" @click="area = 'Todos'"><component :is="TODAS.icone" :size="18" weight="duotone" class="ic" aria-hidden="true" />Todos</button>
          <button v-for="a in AREAS" :key="a.nome" type="button" class="chip" :aria-pressed="area === a.nome" @click="area = area === a.nome ? 'Todos' : a.nome"><component :is="a.icone" :size="18" weight="duotone" class="ic" aria-hidden="true" />{{ a.nome }}</button>
        </div>

        <div v-if="carregando" class="lista-vaz" role="status" aria-busy="true"><span class="esq" style="height:84px"></span><span class="esq" style="height:84px"></span><span class="esq" style="height:84px"></span></div>
        <div v-else-if="falhou" class="lista-vaz txt" role="alert"><b>Não foi possível carregar os projetos.</b><span>Confira sua internet e tente de novo.</span><UiButton variante="claro" tamanho="p" @click="$router.go(0)">Tentar de novo</UiButton></div>
        <div v-else-if="!projetos.length" class="lista-vaz txt vazio">
          <PhMapPin :size="40" weight="duotone" aria-hidden="true" />
          <b>Ainda não há projetos no mapa.</b>
          <span>Cadastre o primeiro e ele aparece aqui, no centro de Nova Friburgo.</span>
          <UiButton to="/createSocialProject" variante="ipe" tamanho="p">Cadastrar o primeiro<PhArrowRight :size="16" weight="bold" aria-hidden="true" /></UiButton>
        </div>
        <div v-else-if="!filtrados.length" class="lista-vaz txt"><b>Nenhum projeto encontrado</b><span>Tente ajustar os filtros</span></div>
        <ul v-else class="lista" role="list">
          <li v-for="p in filtrados" :key="p.id">
            <button type="button" class="item" :class="{ sel: selecionadoId === p.id }" :aria-current="selecionadoId === p.id || undefined" :style="{ '--cor': areaDe(p.activity_area).cor, '--fundo': areaDe(p.activity_area).fundo }" @click="aoClicarLista(p)">
              <span class="item-ic"><component :is="areaDe(p.activity_area).icone" :size="24" weight="duotone" aria-hidden="true" /></span>
              <span class="item-txt"><b>{{ p.name }}</b><small><PhMapPin :size="14" weight="fill" aria-hidden="true" />{{ p.district || p.city }}</small><AreaSelo :area="p.activity_area" :tamanho="14" /></span>
              <PhCaretRight :size="18" weight="bold" aria-hidden="true" class="item-seta" />
            </button>
          </li>
        </ul>
      </div>
    </aside>

    <section class="mapa-area" aria-label="Mapa dos projetos">
      <div id="map-container" class="mapa-marca"></div>

      <div class="modos" role="group" aria-label="Modo do mapa">
        <button type="button" :class="{ on: modo === 'pins' }" :aria-pressed="modo === 'pins'" @click="modo = 'pins'"><PhMapPin :size="18" weight="fill" aria-hidden="true" />Pins</button>
        <button type="button" :class="{ on: modo === 'calor' }" :aria-pressed="modo === 'calor'" @click="modo = 'calor'"><PhFlame :size="18" weight="fill" aria-hidden="true" />Calor</button>
      </div>

      <div v-if="modo === 'calor'" class="legenda-calor" role="note">
        <b>Concentração de projetos</b>
        <span class="barra" aria-hidden="true"></span>
        <span class="legenda-fim"><span>Baixa</span><span>Alta</span></span>
      </div>

      <div v-if="!carregando && !projetos.length && !falhou" class="mapa-vazio folha" role="note"><b>Nenhum projeto no mapa ainda.</b><span>O anel tracejado marca o centro da cidade, onde o primeiro projeto pode entrar.</span></div>
    </section>

    <ProjectDetailsModal v-model="detalhes" :project="projetoAberto" />
  </div>
</template>

<style scoped>
.mapa-pg { display: grid; grid-template-columns: 410px minmax(0, 1fr); height: calc(100dvh - var(--cab)); min-height: 520px; }
.painel { display: flex; flex-direction: column; min-height: 0; background: var(--papel); border-right: 1px solid var(--linha); z-index: 2; }
.alca { display: none; }
.painel-corpo { display: flex; flex-direction: column; gap: 14px; padding: 22px 20px 0; min-height: 0; flex: 1; }
.painel-cab { display: flex; justify-content: space-between; align-items: baseline; gap: 12px; }
.painel-cab h1 { font-size: 1.6rem; }
.painel-conta { color: var(--tinta-2); font-weight: 650; }
.busca { position: relative; } .busca svg { position: absolute; left: 14px; top: 14px; color: var(--tinta-2); z-index: 1; pointer-events: none; } .busca .input { padding-left: 44px; border-radius: 999px; }
.chips { display: flex; flex-wrap: wrap; gap: 8px; }
.chips .chip { min-height: 44px; padding: 0 .85em; font-size: .88rem; }
.lista { list-style: none; padding: 0 0 20px; margin: 4px -8px 0; display: grid; gap: 4px; overflow-y: auto; min-height: 0; flex: 1; overscroll-behavior: contain; align-content: start; }
.lista-vaz { display: grid; gap: 10px; padding: 8px 0 20px; align-content: start; }
.lista-vaz.txt { justify-items: start; padding: 24px 4px; color: var(--tinta-2); } .lista-vaz.txt b { color: var(--serra); font-size: 1.1rem; }
.lista-vaz.vazio svg { color: var(--mata); }
.item { width: 100%; display: flex; gap: 12px; align-items: center; text-align: left; padding: 10px 12px 10px 10px; border-radius: var(--r-m); border-left: 4px solid var(--cor); background: transparent; transition: background var(--t-1), transform var(--t-1) var(--ease); }
.item:hover { background: var(--bruma); } .item:active { transform: scale(.99); }
.item.sel { background: var(--ipe-3); }
.item-ic { width: 48px; height: 48px; border-radius: 14px; background: var(--fundo); color: var(--cor); display: grid; place-items: center; flex: none; }
.item-txt { display: grid; gap: 3px; min-width: 0; flex: 1; justify-items: start; }
.item-txt b { overflow-wrap: anywhere; line-height: 1.2; }
.item-txt small { display: inline-flex; gap: 4px; align-items: center; color: var(--tinta-2); font-weight: 600; }
.item-seta { color: var(--tinta-2); flex: none; transition: transform var(--t-2) var(--ease); } .item:hover .item-seta { transform: translateX(3px); }
.mapa-area { position: relative; min-height: 0; isolation: isolate; }
#map-container { position: absolute; inset: 0; }
.modos { position: absolute; z-index: 500; top: 16px; left: 50%; transform: translateX(-50%); display: flex; padding: 4px; gap: 4px; background: var(--papel); border-radius: 999px; box-shadow: var(--sombra-2); border: 1px solid var(--linha); }
.modos button { min-height: 44px; padding: 0 18px; border-radius: 999px; display: inline-flex; align-items: center; gap: 8px; font-weight: 700; color: var(--tinta-2); transition: background var(--t-1), color var(--t-1); }
.modos button:hover { color: var(--serra); } .modos button.on { background: var(--serra); color: var(--sobre-escuro); } .modos button.on svg { color: var(--ipe); }
.legenda-calor { position: absolute; z-index: 500; left: 16px; bottom: 28px; padding: 12px 16px; background: var(--papel); border-radius: var(--r-m); box-shadow: var(--sombra-2); display: grid; gap: 6px; min-width: 210px; font-size: .9rem; }
.barra { height: 10px; border-radius: 10px; background: linear-gradient(90deg, #2A6A8C, #1B6B50, #F2BE1A, #D9480F); }
.legenda-fim { display: flex; justify-content: space-between; color: var(--tinta-2); font-weight: 600; }
.mapa-vazio { position: absolute; z-index: 500; left: 50%; bottom: 40px; transform: translateX(-50%); padding: 14px 18px; display: grid; gap: 2px; width: min(420px, calc(100% - 32px)); text-align: center; }
.mapa-vazio span { color: var(--tinta-2); font-size: .95rem; }

@media (max-width: 859px) {
  .mapa-pg { display: block; position: relative; height: calc(100dvh - var(--cab) - var(--nav-baixo)); }
  .mapa-area { position: absolute; inset: 0; }
  .modos { top: 12px; width: max-content; }
  #map-container :deep(.leaflet-bottom) { bottom: 62px; }
  .painel { position: absolute; z-index: 600; left: 0; right: 0; bottom: 0; border: 0; border-radius: var(--r-xl) var(--r-xl) 0 0; box-shadow: 0 -12px 40px -16px rgba(8, 28, 24, .5); max-height: 74%; transition: transform var(--t-3) var(--ease); transform: translateY(calc(100% - 62px)); }
  .painel.aberta { transform: none; height: 74%; }
  .alca { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 8px 0 0; min-height: 62px; width: 100%; flex: none; }
  .alca-barra { width: 44px; height: 5px; border-radius: 5px; background: var(--linha-forte); }
  .alca-txt { display: inline-flex; gap: 6px; align-items: center; font-weight: 700; min-height: 36px; }
  .alca-seta { transition: transform var(--t-2) var(--ease); } .painel.aberta .alca-seta { transform: rotate(180deg); }
  .painel-cab { display: none; }
  .painel-corpo { padding: 0 16px 0; }
  .legenda-calor { bottom: 80px; left: 12px; }
  .mapa-vazio { bottom: auto; top: 84px; }
  .chips { flex-wrap: nowrap; overflow-x: auto; margin-inline: -16px; padding-inline: 16px; scrollbar-width: none; padding-bottom: 2px; }
}
</style>

<style>
/* popup do mapa (o seletor longo vence o CSS do Leaflet) */
.leaflet-container .pop p.pop-desc { margin: 0; }
.leaflet-container .pop a.btn { color: var(--serra); }
.leaflet-container .leaflet-popup a.leaflet-popup-close-button { top: 8px; right: 8px; width: 36px; height: 36px; display: grid; place-items: center; border-radius: 50%; background: var(--papel); color: var(--serra); font-size: 22px; line-height: 1; box-shadow: var(--sombra-1); }
.pop { width: 290px; font-family: var(--f-texto); }
.pop-foto { height: 128px; overflow: hidden; } .pop-foto img { width: 100%; height: 100%; object-fit: cover; }
.pop-corpo { padding: 14px 16px 16px; display: grid; gap: 8px; justify-items: start; }
.pop-nome { font-size: 1.2rem; line-height: 1.15; margin: 0; overflow-wrap: anywhere; }
.pop-desc { margin: 0; font-size: .92rem; color: var(--tinta-2); display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; line-height: 1.4; }
.pop-info { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; width: 100%; }
.pop-info > div { background: var(--bruma); border-radius: 10px; padding: 7px 10px; display: grid; }
.pop-info small { font-size: .7rem; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: var(--tinta-2); } .pop-info b { font-size: .88rem; }
.pop-acoes { display: grid; gap: 8px; width: 100%; } .pop-sec { display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; gap: 8px; }
</style>
