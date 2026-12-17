<script setup lang="ts">
import { computed } from 'vue'
import { areaDe } from '@/data/areas'

const props = defineProps<{ area?: string | null; tamanho?: number }>()
const a = computed(() => areaDe(props.area))
</script>

<template>
  <span class="selo" :style="{ '--bg': a.fundo, '--fg': a.cor }">
    <component :is="a.icone" :size="tamanho ?? 16" weight="duotone" aria-hidden="true" />{{ area || 'Geral' }}
  </span>
</template>
