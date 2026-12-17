<script setup lang="ts">
import { ref, watch, onBeforeUnmount } from 'vue'
import { PhImage, PhArrowsClockwise } from '@phosphor-icons/vue'
import { prepararImagem } from '@/utils/imagem'
import { toast } from '@/composables/useToast'

const props = defineProps<{ aria: Record<string, unknown>; atual?: string | null; rotulo?: string }>()
const arquivo = defineModel<File | null>({ default: null })
const entrada = ref<HTMLInputElement | null>(null)
const previa = ref<string | null>(null)
const preparando = ref(false)

watch(() => props.atual, a => { if (!arquivo.value) previa.value = a ?? null }, { immediate: true })
onBeforeUnmount(() => { if (previa.value?.startsWith('blob:')) URL.revokeObjectURL(previa.value) })

async function escolher(e: Event) {
  const f = (e.target as HTMLInputElement).files?.[0]
  if (!f) return
  if (!f.type.startsWith('image/')) { toast.erro('Escolha um arquivo de imagem (JPG, PNG ou WEBP).'); return }
  preparando.value = true
  const pronto = await prepararImagem(f)
  preparando.value = false
  if (pronto.size > 4 * 1024 * 1024) { toast.erro('A imagem passa de 4 MB. Escolha uma menor.'); return }
  if (previa.value?.startsWith('blob:')) URL.revokeObjectURL(previa.value)
  arquivo.value = pronto
  previa.value = URL.createObjectURL(pronto)
}
</script>

<template>
  <div class="img" :class="{ tem: previa }">
    <input ref="entrada" v-bind="aria" class="sr-only" type="file" accept="image/*" @change="escolher" />
    <button type="button" class="img-alvo" :aria-label="previa ? 'Trocar a imagem' : 'Adicionar uma imagem'" @click="entrada?.click()">
      <img v-if="previa" :src="previa" alt="Prévia da imagem escolhida" />
      <span v-else class="img-vazio"><PhImage :size="40" weight="duotone" aria-hidden="true" /><b>Clique para adicionar uma imagem</b><small>JPG, PNG ou WEBP · máx. 4 MB</small></span>
      <span v-if="previa" class="img-troca"><PhArrowsClockwise :size="18" weight="bold" aria-hidden="true" />Trocar imagem</span>
      <span v-if="preparando" class="img-prep" role="status">Preparando a imagem…</span>
    </button>
  </div>
</template>

<style scoped>
.img-alvo { position: relative; width: 100%; aspect-ratio: 16 / 9; max-height: 300px; border-radius: var(--r-m); border: 2px dashed var(--linha-forte); background: var(--bruma); display: grid; place-items: center; overflow: hidden; transition: border-color var(--t-1), background var(--t-1); }
.img-alvo:hover { border-color: var(--mata); background: var(--ok-fundo); }
.img.tem .img-alvo { border-style: solid; border-color: var(--linha); }
.img-alvo img { width: 100%; height: 100%; object-fit: cover; }
.img-vazio { display: grid; gap: 6px; justify-items: center; color: var(--tinta-2); padding: 20px; text-align: center; }
.img-vazio svg { color: var(--mata); }
.img-vazio b { color: var(--serra); }
.img-troca { position: absolute; right: 12px; bottom: 12px; display: inline-flex; gap: 8px; align-items: center; padding: 10px 14px; border-radius: 999px; background: rgba(15, 47, 61, .85); color: #fff; font-weight: 700; font-size: .9rem; }
.img-prep { position: absolute; inset: 0; display: grid; place-items: center; background: rgba(252, 254, 255, .85); font-weight: 700; }
.img:has(:focus-visible) .img-alvo { outline: 3px solid var(--ipe); outline-offset: 2px; }
</style>
