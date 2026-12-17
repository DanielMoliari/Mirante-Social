<script setup lang="ts">
import { computed } from 'vue'
import { PhWarning } from '@phosphor-icons/vue'
import UiDialogo from './UiDialogo.vue'
import UiButton from './UiButton.vue'
import { pedido, responder } from '@/composables/useConfirm'

const aberto = computed({ get: () => pedido.aberto, set: v => { if (!v) responder(false) } })
</script>

<template>
  <UiDialogo v-model="aberto" :titulo="pedido.titulo" tamanho="p" sem-cabecalho>
    <div class="conf">
      <span class="conf-ic" :class="{ perigo: pedido.perigo }"><PhWarning :size="28" weight="duotone" aria-hidden="true" /></span>
      <h2>{{ pedido.titulo }}</h2>
      <p>{{ pedido.texto }}</p>
      <div class="conf-acoes">
        <UiButton variante="claro" data-foco-inicial @click="responder(false)">Cancelar</UiButton>
        <UiButton :variante="pedido.perigo ? 'perigo' : 'primario'" @click="responder(true)">{{ pedido.confirmar }}</UiButton>
      </div>
    </div>
  </UiDialogo>
</template>

<style scoped>
.conf { padding: 36px 28px 26px; display: grid; gap: 12px; justify-items: start; }
.conf-ic { width: 56px; height: 56px; border-radius: 16px; display: grid; place-items: center; background: var(--aviso-fundo); color: #7A4F00; }
.conf-ic.perigo { background: var(--erro-fundo); color: var(--erro); }
.conf h2 { font-size: 1.5rem; }
.conf p { color: var(--tinta-2); }
.conf-acoes { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 10px; }
</style>
