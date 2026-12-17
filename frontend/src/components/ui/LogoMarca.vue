<script setup lang="ts">
// Um M de duas montanhas. No vale, alguém de braços abertos: a cabeça é o ponto amarelo, os braços são as encostas.
// Com "chapada" o símbolo vem no quadrado azul da serra; sem ela, usa a cor do texto em volta.
withDefaults(defineProps<{ tamanho?: number; chapada?: boolean }>(), { tamanho: 40, chapada: true })
</script>

<template>
  <svg class="marca-svg" :width="tamanho" :height="tamanho" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <rect v-if="chapada" width="64" height="64" rx="17" fill="#0F2F3D" />
    <path class="marca-m" d="M10.5 50.5 21 27.5 32 44 43 27.5 53.5 50.5" fill="none" :stroke="chapada ? '#FFFFFF' : 'currentColor'" stroke-width="8" stroke-linecap="round" stroke-linejoin="round" />
    <circle class="marca-p" cx="32" cy="18.5" r="6.4" fill="#FFC21A" />
  </svg>
</template>

<style>
.marca-p { transform-box: fill-box; transform-origin: center; transition: transform .5s cubic-bezier(.34, 1.56, .64, 1); }
@media (hover: hover) and (prefers-reduced-motion: no-preference) { a:hover > .marca-svg .marca-p { transform: translateY(-4px); } }
</style>
