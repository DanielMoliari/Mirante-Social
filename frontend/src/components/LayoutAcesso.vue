<script setup lang="ts">
import { RouterLink } from 'vue-router'
import CurvasDeNivel from '@/components/ui/CurvasDeNivel.vue'
import LogoMarca from '@/components/ui/LogoMarca.vue'
defineProps<{ titulo: string; texto: string; semente?: number }>()
</script>

<template>
  <div class="acesso">
    <aside class="acesso-arte escuro" aria-hidden="false">
      <CurvasDeNivel tom="escuro" interativo :semente="semente ?? 3" />
      <div class="acesso-arte-txt">
        <RouterLink to="/" class="acesso-logo" aria-label="Mirante Social, página inicial"><LogoMarca :tamanho="48" /></RouterLink>
        <p class="acesso-frase">Da torre se vê longe.<br />Do mapa, se vê perto.</p>
        <p class="acesso-ajuda">Projetos sociais de Nova Friburgo, em um só lugar.</p>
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
.acesso-arte { position: relative; background: radial-gradient(120% 90% at 20% 0%, var(--serra-3), var(--serra) 62%); overflow: hidden; isolation: isolate; display: grid; align-content: end; touch-action: pan-y; }
.acesso-arte-txt { position: relative; padding: clamp(28px, 5vw, 72px); display: grid; gap: 14px; justify-items: start; pointer-events: none; }
.acesso-arte-txt a { pointer-events: auto; }
.acesso-logo { margin-bottom: 28px; }
.acesso-frase { color: var(--sobre-escuro); font-family: var(--f-titulo); font-weight: 700; font-size: clamp(2rem, 1.2rem + 2.4vw, 3.6rem); line-height: 1.02; letter-spacing: -.03em; }
.acesso-ajuda { color: var(--sobre-escuro-2); max-width: 30ch; }
.acesso-form { display: grid; place-items: center; padding: clamp(20px, 4vw, 56px); }
.acesso-card { width: min(100%, 520px); padding: clamp(24px, 4vw, 44px); display: grid; gap: 24px; }
.acesso-cab h1 { font-size: clamp(1.9rem, 1.4rem + 1.2vw, 2.6rem); margin-bottom: 6px; }
.acesso-cab p { color: var(--tinta-2); }
@media (max-width: 859px) {
  .acesso { grid-template-columns: minmax(0, 1fr); min-height: 0; }
  .acesso-arte { min-height: 150px; align-content: center; }
  .acesso-arte-txt { padding: 20px; }
  .acesso-logo { margin-bottom: 0; }
  .acesso-frase { font-size: 1.5rem; }
  .acesso-ajuda { display: none; }
  .acesso-form { padding: 18px 16px 8px; }
  .acesso-card { border: 0; box-shadow: none; background: transparent; padding: 8px 0; }
}
</style>
