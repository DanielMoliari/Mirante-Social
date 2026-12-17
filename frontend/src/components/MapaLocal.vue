<script setup lang="ts">
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { criarMapa, type MapaSite, type Ponto } from '@/utils/mapa'
import { criarPin } from '@/utils/pin'

const props = defineProps<{ lat: number | string; lng: number | string; area?: string | null; rotulo: string }>()
const alvo = ref<HTMLElement | null>(null)
let mapa: MapaSite | null = null, io: IntersectionObserver | null = null, saiu = false

async function iniciar() {
  if (!alvo.value || mapa) return
  const c: Ponto = [Number(props.lat), Number(props.lng)]
  const m = await criarMapa(alvo.value, { centro: c, zoom: 15, rolar: false, arrastar: !matchMedia('(pointer: coarse)').matches, controles: 'top-left' })
  if (saiu) { m.destruir(); return } // a janela pode ter fechado enquanto o mapa carregava
  mapa = m
  m.marcador({ em: c, el: criarPin(props.area, true), titulo: props.rotulo, fixo: true })
}
onMounted(() => {
  io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { iniciar(); io?.disconnect() } }, { rootMargin: '200px' })
  io.observe(alvo.value!)
})
onBeforeUnmount(() => { saiu = true; io?.disconnect(); mapa?.destruir(); mapa = null })
</script>

<template><div ref="alvo" class="mapa-local mapa-marca" role="region" :aria-label="rotulo"></div></template>

<style scoped>.mapa-local { width: 100%; height: 100%; min-height: 220px; isolation: isolate; }</style>
