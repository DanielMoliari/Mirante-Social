<script setup lang="ts">
// Estado vazio: a serra inteira e o primeiro lugar esperando alguém.
import UiButton from '@/components/ui/UiButton.vue'
import SerraHorizonte from '@/components/ui/SerraHorizonte.vue'
defineProps<{ compacto?: boolean }>()
</script>

<template>
  <div class="mz" :class="{ compacto }">
    <div class="mz-arte" aria-hidden="true"><SerraHorizonte sol /></div>
    <h3>Ninguém se cadastrou ainda.</h3>
    <p>O site é novo. Se você conhece um projeto social em Nova Friburgo, ele pode ser o primeiro da lista e do mapa.</p>
    <UiButton v-if="!compacto" to="/createSocialProject" variante="ipe">Colocar o primeiro projeto</UiButton>
  </div>
</template>

<style scoped>
.mz { display: grid; justify-items: center; text-align: center; gap: 14px; padding: 0 20px clamp(32px, 5vw, 60px); }
.mz p { color: var(--tinta-2); max-width: 46ch; } .mz h3 { font-size: 1.7rem; }
.mz-arte { position: relative; width: calc(100% + 40px); margin: 0 -20px 18px; height: clamp(180px, 22vw, 320px); border-radius: var(--r-m) var(--r-m) 0 0; overflow: hidden; background: linear-gradient(180deg, #DCEAF1, #FBE7B4); }
.compacto .mz-arte { height: 140px; } .compacto h3 { font-size: 1.2rem; }
</style>
