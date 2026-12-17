<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { PhSpinnerGap } from '@phosphor-icons/vue'

const props = withDefaults(defineProps<{
  variante?: 'primario' | 'ipe' | 'claro' | 'fantasma' | 'perigo' | 'perigo-claro' | 'escuro'
  tamanho?: 'p' | 'm' | 'g'
  carregando?: boolean
  bloco?: boolean
  to?: string
  href?: string
  type?: 'button' | 'submit'
  disabled?: boolean
}>(), { variante: 'primario', tamanho: 'm', type: 'button' })

const classe = computed(() => [
  'btn',
  { ipe: props.variante === 'ipe', claro: props.variante === 'claro', fantasma: props.variante === 'fantasma', perigo: props.variante === 'perigo', 'perigo-claro': props.variante === 'perigo-claro', 'na-escuridao': props.variante === 'escuro', p: props.tamanho === 'p', g: props.tamanho === 'g', bloco: props.bloco },
])
</script>

<template>
  <RouterLink v-if="to" :to="to" :class="classe"><slot /></RouterLink>
  <a v-else-if="href" :href="href" :class="classe" target="_blank" rel="noopener noreferrer"><slot /></a>
  <button v-else :type="type" :class="classe" :disabled="carregando || disabled" :aria-busy="carregando || undefined">
    <PhSpinnerGap v-if="carregando" :size="18" weight="bold" class="gira" aria-hidden="true" />
    <slot />
  </button>
</template>
