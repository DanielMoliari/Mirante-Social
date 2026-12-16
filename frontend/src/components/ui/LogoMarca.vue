<script setup lang="ts">
// O mirante visto de cima: torre sobre curvas de nível. Desenhado para funcionar de 16 px a 512 px.
defineProps<{ tamanho?: number }>()
</script>

<template>
  <svg :width="tamanho ?? 40" :height="tamanho ?? 40" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
    <rect width="64" height="64" rx="16" fill="#0E2A25" />
    <g fill="none" stroke="#F1F4EE" stroke-linecap="round" stroke-width="1.6" opacity=".5">
      <path d="M6 50c8-3 14-12 26-12s19 8 26 11" />
      <path d="M6 57c10-3 17-11 26-11s17 6 26 9" />
    </g>
    <path d="M10 44c7-2 13-11 22-11s16 8 22 10v-3c-7-3-12-10-22-10S18 39 10 41z" fill="#1F544A" opacity=".0" />
    <!-- torre -->
    <path d="M23 16 32 10l9 6z" fill="#F2BE1A" />
    <rect x="25" y="16" width="14" height="9" rx="1.5" fill="#F1F4EE" />
    <rect x="28" y="18.5" width="8" height="4" rx="1" fill="#0E2A25" />
    <path d="M27 25h10l3.5 17h-17z" fill="#F1F4EE" />
    <path d="M12 46c6-2 11-5 20-5s14 3 20 5v3H12z" fill="#F2BE1A" />
  </svg>
</template>
