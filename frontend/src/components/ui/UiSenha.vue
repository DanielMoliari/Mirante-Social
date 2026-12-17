<script setup lang="ts">
import { ref } from 'vue'
import { PhEye, PhEyeSlash } from '@phosphor-icons/vue'

defineProps<{ modelValue: string; placeholder?: string; autocomplete?: string; aria: Record<string, unknown> }>()
defineEmits<{ 'update:modelValue': [string]; blur: [] }>()
const ver = ref(false)
</script>

<template>
  <div class="campo-senha">
    <input
      v-bind="aria"
      class="input"
      :type="ver ? 'text' : 'password'"
      :value="modelValue"
      :placeholder="placeholder"
      :autocomplete="autocomplete"
      @input="$emit('update:modelValue', ($event.target as HTMLInputElement).value)"
      @blur="$emit('blur')"
    />
    <button type="button" class="olho" :aria-label="ver ? 'Esconder a senha' : 'Mostrar a senha'" :aria-pressed="ver" @click="ver = !ver">
      <PhEyeSlash v-if="ver" :size="22" aria-hidden="true" />
      <PhEye v-else :size="22" aria-hidden="true" />
    </button>
  </div>
</template>
