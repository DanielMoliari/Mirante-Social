<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { carregarLeaflet, encerrarMapa, TILES, ATRIBUICAO } from '@/utils/leaflet'
import { criarPin } from '@/utils/pin'

const props = defineProps<{ lat: number | string; lng: number | string; area?: string | null; rotulo: string }>()
const alvo = ref<HTMLElement | null>(null)
let mapa: import('leaflet').Map | null = null, io: IntersectionObserver | null = null

async function iniciar() {
  if (!alvo.value || mapa) return
  const L = await carregarLeaflet()
  if (!alvo.value || mapa) return // a janela pode ter fechado enquanto o mapa carregava
  const c: [number, number] = [Number(props.lat), Number(props.lng)]
  mapa = L.map(alvo.value, { scrollWheelZoom: false, dragging: !L.Browser.mobile }).setView(c, 15)
  L.tileLayer(TILES, { attribution: ATRIBUICAO, maxZoom: 19 }).addTo(mapa)
  L.marker(c, { icon: L.divIcon({ className: 'pin-wrap', html: criarPin(props.area, true), iconSize: [40, 52], iconAnchor: [20, 52] }), keyboard: false }).addTo(mapa)
}
onMounted(() => {
  io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { iniciar(); io?.disconnect() } }, { rootMargin: '200px' })
  io.observe(alvo.value!)
})
onBeforeUnmount(() => { io?.disconnect(); encerrarMapa(mapa); mapa = null })
</script>

<template><div ref="alvo" class="mapa-local mapa-marca" role="region" :aria-label="rotulo"></div></template>

<style scoped>.mapa-local { width: 100%; height: 100%; min-height: 220px; isolation: isolate; }</style>
