<script setup lang="ts">
import { RouterLink } from 'vue-router'
import SerraHorizonte from '@/components/ui/SerraHorizonte.vue'
import LogoMarca from '@/components/ui/LogoMarca.vue'
defineProps<{ titulo: string; texto: string }>()
</script>

<template>
  <div class="acesso">
    <aside class="acesso-arte" aria-hidden="false">
      <SerraHorizonte vivo sol />
      <div class="acesso-arte-txt">
        <RouterLink to="/" class="acesso-logo" aria-label="Mirante Social, página inicial"><LogoMarca :tamanho="48" /></RouterLink>
        <p class="acesso-frase">A vista é de todo mundo.</p>
        <p class="acesso-ajuda">Os projetos sociais de Nova Friburgo, no mesmo mapa e do mesmo tamanho.</p>
      </div>
    </aside>
    <section class="acesso-form">
      <div class="acesso-card folha">
        <header class="acesso-cab">
          <h1>{{ titulo }}</h1>
          <p>{{ texto }}</p>
        </header>
        <slot />
      </div>
    </section>
  </div>
</template>

<style scoped>
.acesso { display: grid; grid-template-columns: minmax(0, .9fr) minmax(0, 1.1fr); min-height: calc(100dvh - var(--cab)); }
.acesso-arte { position: relative; background: linear-gradient(180deg, #DCEAF1 0, #FBE7B4 62%, #FFDB80 100%); overflow: hidden; isolation: isolate; display: grid; align-content: start; touch-action: pan-y; }
.acesso-arte-txt { position: relative; padding: clamp(28px, 5vw, 72px); display: grid; gap: 14px; justify-items: start; pointer-events: none; }
.acesso-arte-txt a { pointer-events: auto; }
.acesso-arte :deep(.serra-h) { z-index: -1; top: auto; height: 62%; }
.acesso-logo { margin-bottom: 28px; }
.acesso-frase { color: var(--serra); max-width: 9ch; font-family: var(--f-titulo); font-weight: 700; font-size: clamp(2rem, 1.2rem + 2.4vw, 3.6rem); line-height: 1.02; letter-spacing: -.03em; }
.acesso-ajuda { color: var(--serra); font-weight: 600; max-width: 30ch; }
.acesso-form { display: grid; place-items: center; padding: clamp(20px, 4vw, 56px); }
.acesso-card { width: min(100%, 520px); padding: clamp(24px, 4vw, 44px); display: grid; gap: 24px; }
.acesso-cab h1 { font-size: clamp(1.9rem, 1.4rem + 1.2vw, 2.6rem); margin-bottom: 6px; }
.acesso-cab p { color: var(--tinta-2); }
@media (max-width: 859px) {
  .acesso { grid-template-columns: minmax(0, 1fr); min-height: 0; }
  .acesso-arte :deep(.sh-sol) { display: none; }
  .acesso-arte { min-height: 150px; align-content: center; }
  .acesso-arte-txt { padding: 20px; }
  .acesso-logo { display: none; }
  .acesso-frase { font-size: 1.5rem; max-width: 12ch; }
  .acesso-ajuda { display: none; }
  .acesso-form { padding: 18px 16px 8px; }
  .acesso-card { border: 0; box-shadow: none; background: transparent; padding: 8px 0; }
}
</style>
