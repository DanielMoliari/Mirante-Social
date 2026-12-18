<script setup lang="ts">
/**
 * Imagem do projeto dentro de uma capa (cartão, detalhe, "Meus projetos").
 * Foto enviada pelo projeto: cobre a capa. Logo (foto de perfil pública do projeto,
 * pequena e quadrada): fica num círculo, sobre uma cópia dela desfocada, para não
 * esticar 150 px até a largura do cartão.
 */
import { computed } from 'vue'
import { imagemUrl, ehLogo } from '@/utils/texto'

const props = withDefaults(defineProps<{ caminho: string; nome: string; tamLogo?: number; carregar?: 'lazy' | 'eager' }>(), {
  tamLogo: 116,
  carregar: 'lazy',
})
defineEmits<{ falhou: [] }>()
const src = computed(() => imagemUrl(props.caminho))
const logo = computed(() => ehLogo(props.caminho))
</script>

<template>
  <template v-if="logo">
    <img class="fp-fundo" :src="src" alt="" aria-hidden="true" :loading="carregar" decoding="async" />
    <img class="fp-logo" :src="src" :alt="`Logo do projeto ${nome}`" :width="tamLogo" :height="tamLogo" :style="{ '--tam': `${tamLogo}px` }" :loading="carregar" decoding="async" @error="$emit('falhou')" />
  </template>
  <img v-else class="fp-foto" :src="src" :alt="`Foto do projeto ${nome}`" width="640" height="400" :loading="carregar" decoding="async" @error="$emit('falhou')" />
</template>

<style scoped>
.fp-foto { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transition: transform var(--t-3) var(--ease); }
.fp-fundo { position: absolute; inset: -18%; width: 136%; height: 136%; object-fit: cover; filter: blur(26px) saturate(1.35); opacity: .6; transform: scale(1.05); }
.fp-logo {
  position: relative; width: var(--tam); height: var(--tam); border-radius: 50%; object-fit: cover;
  background: var(--papel); border: 4px solid var(--papel);
  box-shadow: 0 10px 28px -10px rgba(8, 30, 40, .45), 0 0 0 1px rgba(8, 30, 40, .06);
  transition: transform var(--t-3) var(--ease);
}
@media (prefers-reduced-motion: reduce) { .fp-foto, .fp-logo { transition: none; } }
</style>
