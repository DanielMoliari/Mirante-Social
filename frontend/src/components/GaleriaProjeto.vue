<script setup lang="ts">
import { ref } from 'vue'
import { PhMagnifyingGlassPlus, PhCaretLeft, PhCaretRight } from '@phosphor-icons/vue'
import UiDialogo from '@/components/ui/UiDialogo.vue'

const props = defineProps<{ fotos: string[]; nome: string }>()
const aberta = ref(false)
const i = ref(0)
function abrir(n: number) { i.value = n; aberta.value = true }
function passo(d: number) { i.value = (i.value + d + props.fotos.length) % props.fotos.length }
function teclar(e: KeyboardEvent) { if (e.key === 'ArrowRight') passo(1); else if (e.key === 'ArrowLeft') passo(-1) }
</script>

<template>
  <div class="gal" :class="`n${Math.min(fotos.length, 6)}`">
    <button v-for="(f, k) in fotos" :key="f" type="button" class="gal-f" :class="{ destaque: k === 0 && (fotos.length === 3 || fotos.length === 6) }" :aria-label="`Ampliar a foto ${k + 1} de ${fotos.length}`" @click="abrir(k)">
      <img :src="f" :alt="`Foto ${k + 1} do projeto ${nome}`" loading="lazy" decoding="async" />
      <span class="gal-lupa" aria-hidden="true"><PhMagnifyingGlassPlus :size="22" weight="bold" /></span>
    </button>
  </div>

  <UiDialogo v-model="aberta" :titulo="`Foto ${i + 1} de ${fotos.length} do projeto ${nome}`" tamanho="g" sem-cabecalho>
    <div class="lb" tabindex="0" data-foco-inicial @keydown="teclar">
      <img :src="fotos[i]" :alt="`Foto ${i + 1} do projeto ${nome}`" />
      <template v-if="fotos.length > 1">
        <button type="button" class="lb-n ant" aria-label="Foto anterior" @click="passo(-1)"><PhCaretLeft :size="26" weight="bold" aria-hidden="true" /></button>
        <button type="button" class="lb-n prox" aria-label="Próxima foto" @click="passo(1)"><PhCaretRight :size="26" weight="bold" aria-hidden="true" /></button>
        <p class="lb-conta num" aria-live="polite">{{ i + 1 }} / {{ fotos.length }}</p>
      </template>
    </div>
  </UiDialogo>
</template>

<style scoped>
.gal { display: grid; gap: 10px; grid-template-columns: repeat(3, minmax(0, 1fr)); }
.gal.n1 { grid-template-columns: minmax(0, 1fr); } .gal.n2, .gal.n4 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
/* 5 fotos: duas em cima, três embaixo, sem sobra */
.gal.n5 { grid-template-columns: repeat(6, minmax(0, 1fr)); } .gal.n5 .gal-f { grid-column: span 2; } .gal.n5 .gal-f:nth-child(-n+2) { grid-column: span 3; }
.gal-f { position: relative; aspect-ratio: 4 / 3; border-radius: var(--r-m); overflow: hidden; background: var(--bruma-2); }
.gal-f.destaque { grid-column: span 2; grid-row: span 2; aspect-ratio: auto; }
.gal-f img { width: 100%; height: 100%; object-fit: cover; transition: transform var(--t-3) var(--ease); }
.gal-f:hover img { transform: scale(1.05); }
.gal-lupa { position: absolute; right: 10px; bottom: 10px; width: 40px; height: 40px; border-radius: 50%; background: rgba(252, 254, 255, .94); color: var(--serra); display: grid; place-items: center; opacity: 0; transform: scale(.8); transition: opacity var(--t-1), transform var(--t-2) var(--ease); }
.gal-f:hover .gal-lupa, .gal-f:focus-visible .gal-lupa { opacity: 1; transform: none; }
@media (hover: none) { .gal-lupa { opacity: 1; transform: none; } }
.lb { position: relative; background: #0A1B18; display: grid; place-items: center; min-height: 40vh; outline: none; }
.lb img { max-width: 100%; max-height: 80dvh; object-fit: contain; }
.lb-n { position: absolute; top: 50%; transform: translateY(-50%); width: 52px; height: 52px; border-radius: 50%; background: rgba(252, 254, 255, .92); display: grid; place-items: center; color: var(--serra); }
.lb-n.ant { left: 12px; } .lb-n.prox { right: 12px; }
.lb-conta { position: absolute; bottom: 12px; left: 50%; transform: translateX(-50%); padding: 4px 14px; border-radius: 999px; background: rgba(15, 47, 61, .85); color: #fff; font-weight: 700; font-size: .9rem; }
@media (max-width: 599px) { .gal { grid-template-columns: repeat(2, minmax(0, 1fr)); } .gal.n1 { grid-template-columns: minmax(0, 1fr); } .gal.n5 { grid-template-columns: repeat(2, minmax(0, 1fr)); } .gal.n5 .gal-f, .gal.n5 .gal-f:nth-child(-n+2) { grid-column: auto; } .gal.n5 .gal-f:first-child { grid-column: span 2; } .gal-f.destaque { grid-column: span 2; grid-row: auto; aspect-ratio: 4 / 3; } }
</style>
