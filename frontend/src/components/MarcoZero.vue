<script setup lang="ts">
// Estado vazio desenhado: o terreno ainda sem nenhum ponto e o anel tracejado de onde o primeiro vai entrar.
import { PhMapPin } from '@phosphor-icons/vue'
import UiButton from '@/components/ui/UiButton.vue'
defineProps<{ compacto?: boolean }>()
</script>

<template>
  <div class="mz" :class="{ compacto }">
    <div class="mz-arte" aria-hidden="true">
      <svg viewBox="0 0 220 160" width="100%" height="100%">
        <g fill="none" stroke="currentColor" stroke-width="1.4" opacity=".5">
          <path d="M8 120c24-10 42-38 78-38s52 22 78 22 38-12 56-18" />
          <path d="M20 138c24-12 46-44 84-44s50 24 76 24 28-8 38-12" />
          <path d="M40 150c20-8 40-30 72-30 28 0 40 16 62 16" />
        </g>
        <g fill="none" stroke="currentColor" stroke-width="1.6">
          <ellipse cx="112" cy="70" rx="58" ry="30" opacity=".25" />
          <ellipse cx="112" cy="70" rx="40" ry="20" opacity=".4" />
          <ellipse cx="112" cy="70" rx="22" ry="11" opacity=".6" />
        </g>
        <circle class="mz-anel" cx="112" cy="70" r="30" fill="none" stroke="#F2BE1A" stroke-width="2.5" stroke-dasharray="4 7" stroke-linecap="round" />
      </svg>
      <span class="mz-pin"><PhMapPin :size="34" weight="fill" /></span>
    </div>
    <h3>Ainda não há projetos cadastrados.</h3>
    <p>O Mirante Social está começando. Cadastre o primeiro projeto da cidade e ele aparece aqui, na lista e no mapa.</p>
    <UiButton v-if="!compacto" to="/createSocialProject" variante="ipe">Cadastrar o primeiro projeto</UiButton>
  </div>
</template>

<style scoped>
.mz { display: grid; justify-items: center; text-align: center; gap: 14px; padding: clamp(32px, 6vw, 72px) 20px; max-width: 560px; margin-inline: auto; }
.mz-arte { position: relative; width: min(340px, 80%); aspect-ratio: 220 / 160; color: var(--mata); }
.mz-anel { transform-origin: 112px 70px; animation: gira-lento 40s linear infinite; }
@keyframes gira-lento { to { transform: rotate(360deg); } }
.mz-pin { position: absolute; left: 50.9%; top: 43%; transform: translate(-50%, -100%); color: var(--ipe); filter: drop-shadow(0 2px 0 var(--serra)); animation: pula 2.4s var(--ease) infinite; }
@keyframes pula { 0%, 100% { transform: translate(-50%, -100%); } 50% { transform: translate(-50%, calc(-100% - 7px)); } }
.mz h3 { font-size: 1.6rem; }
.mz p { color: var(--tinta-2); }
.compacto .mz-arte { width: 180px; }
.compacto h3 { font-size: 1.2rem; }
@media (prefers-reduced-motion: reduce) { .mz-anel, .mz-pin { animation: none; } }
</style>
