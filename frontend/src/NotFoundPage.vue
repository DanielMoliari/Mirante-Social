<script setup lang="ts">
import { PhArrowLeft, PhMapTrifold } from '@phosphor-icons/vue'
import SerraHorizonte from '@/components/ui/SerraHorizonte.vue'
import UiButton from '@/components/ui/UiButton.vue'
</script>

<template>
  <section class="nf">
    <SerraHorizonte vivo />
    <div class="cont nf-txt">
      <p class="nf-cod num" aria-hidden="true">404</p>
      <h1 class="t-secao">Não achamos esta página.</h1>
      <p class="lide">O endereço pode estar errado, ou quem cadastrou o projeto tirou ele do ar.</p>
      <div class="nf-acoes">
        <UiButton to="/"><PhArrowLeft :size="20" weight="bold" aria-hidden="true" />Voltar ao início</UiButton>
        <UiButton to="/map" variante="claro"><PhMapTrifold :size="20" aria-hidden="true" />Abrir o mapa</UiButton>
      </div>
    </div>
  </section>
</template>

<style scoped>
.nf { position: relative; min-height: calc(100dvh - var(--cab) - var(--nav-baixo)); display: grid; align-items: center; overflow: hidden; isolation: isolate; }
.nf { background: linear-gradient(180deg, var(--bruma) 0, #DCEAF1 45%, #FBE7B4 100%); } .nf :deep(.serra-h) { z-index: -1; top: auto; height: min(52%, 40vw); }
.nf-txt { align-self: start; position: relative; display: grid; gap: 16px; justify-items: start; padding-block: 48px; pointer-events: none; }
.nf-txt > * { pointer-events: auto; }
.nf-cod { font-family: var(--f-titulo); font-weight: 800; font-size: clamp(5rem, 3rem + 14vw, 14rem); line-height: .8; letter-spacing: -.05em; color: var(--ipe); -webkit-text-stroke: 3px var(--serra); paint-order: stroke fill; }
.nf-acoes { display: flex; gap: 12px; flex-wrap: wrap; }
</style>
