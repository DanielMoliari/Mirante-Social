<script setup lang="ts">
import { computed, useId } from 'vue'
import { PhWarningCircle } from '@phosphor-icons/vue'

const props = defineProps<{ rotulo: string; erro?: string; dica?: string; opcional?: boolean; nome?: string }>()
const id = useId()
const idErro = computed(() => `${id}-e`)
const idDica = computed(() => `${id}-d`)
const aria = computed(() => ({
  id,
  'aria-invalid': props.erro ? (true as const) : undefined,
  'aria-describedby': [props.erro ? idErro.value : '', props.dica ? idDica.value : ''].filter(Boolean).join(' ') || undefined,
  'data-campo': props.nome,
}))
</script>

<template>
  <div class="campo">
    <label :for="id">{{ rotulo }}<span v-if="opcional" class="opc">Opcional</span></label>
    <slot :aria="aria" :id="id" />
    <p v-if="dica && !erro" :id="idDica" class="dica">{{ dica }}</p>
    <p v-if="erro" :id="idErro" class="erro" role="alert"><PhWarningCircle :size="18" weight="fill" aria-hidden="true" style="flex:none;margin-top:1px" />{{ erro }}</p>
  </div>
</template>
