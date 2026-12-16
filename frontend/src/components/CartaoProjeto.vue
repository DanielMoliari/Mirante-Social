<script setup lang="ts">
import type { ProjetoApi } from '@/types/projeto'
import { ref, computed } from 'vue'
import { PhMapPin, PhArrowRight } from '@phosphor-icons/vue'
import AreaSelo from './AreaSelo.vue'
import { areaDe } from '@/data/areas'
import { imagemUrl } from '@/utils/texto'

const props = defineProps<{ projeto: ProjetoApi }>()
defineEmits<{ abrir: [ProjetoApi] }>()
const falhou = ref(false)
const src = computed(() => (props.projeto.image_path && !falhou.value ? imagemUrl(props.projeto.image_path) : ''))
const area = computed(() => areaDe(props.projeto.activity_area))
const lugar = computed(() => [props.projeto.district, props.projeto.city || 'Nova Friburgo'].filter(Boolean).join(' · '))
</script>

<template>
  <article class="cart">
    <div class="cart-foto" :style="{ '--fundo': area.fundo, '--cor': area.cor }">
      <img v-if="src" :src="src" :alt="`Foto do projeto ${projeto.name}`" loading="lazy" decoding="async" width="640" height="480" @error="falhou = true" />
      <component v-else :is="area.icone" :size="56" weight="duotone" class="cart-ic" aria-hidden="true" />
    </div>
    <div class="cart-corpo">
      <AreaSelo :area="projeto.activity_area" />
      <h3 class="cart-nome">{{ projeto.name }}</h3>
      <p class="cart-desc">{{ projeto.description }}</p>
      <div class="cart-pe">
        <span class="cart-lugar"><PhMapPin :size="16" weight="fill" aria-hidden="true" />{{ lugar }}</span>
        <button type="button" class="cart-ver" @click="$emit('abrir', projeto)">
          Ver detalhes<span class="sr-only">: {{ projeto.name }}</span><PhArrowRight :size="16" weight="bold" aria-hidden="true" />
        </button>
      </div>
    </div>
  </article>
</template>

<style scoped>
.cart { position: relative; display: flex; flex-direction: column; background: var(--papel); border: 1px solid var(--linha); border-radius: var(--r-l); overflow: hidden; box-shadow: var(--sombra-1); transition: transform var(--t-2) var(--ease), box-shadow var(--t-2) var(--ease), border-color var(--t-2); }
@media (hover: hover) { .cart:hover { transform: translateY(-4px); box-shadow: var(--sombra-2); border-color: var(--linha-forte); } .cart:hover .cart-foto img { transform: scale(1.05); } .cart:hover .cart-ver { background: var(--serra); color: #fff; } }
.cart:active { transform: scale(.99); }
.cart-foto { aspect-ratio: 16 / 10; position: relative; overflow: hidden; display: grid; place-items: center; background:
  repeating-radial-gradient(circle at 28% 38%, transparent 0 16px, color-mix(in srgb, var(--cor) 16%, transparent) 16px 17px),
  repeating-radial-gradient(circle at 78% 70%, transparent 0 22px, color-mix(in srgb, var(--cor) 12%, transparent) 22px 23px), var(--fundo); }
.cart-foto img { width: 100%; height: 100%; object-fit: cover; transition: transform var(--t-3) var(--ease); }
.cart-ic { color: var(--cor); opacity: .9; }
.cart-corpo { display: flex; flex-direction: column; gap: 10px; padding: 18px 20px 18px; flex: 1; align-items: flex-start; }
.cart-nome { font-size: 1.3rem; line-height: 1.12; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }
.cart-desc { color: var(--tinta-2); font-size: .98rem; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; overflow-wrap: anywhere; }
.cart-pe { margin-top: auto; padding-top: 12px; width: 100%; display: flex; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
.cart-lugar { display: inline-flex; gap: 6px; align-items: center; font-size: .9rem; font-weight: 650; color: var(--tinta-2); min-width: 0; }
.cart-lugar svg { color: var(--mata); flex: none; }
.cart-ver { display: inline-flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 16px; border-radius: 999px; border: 1.5px solid var(--serra); font-weight: 700; font-size: .95rem; transition: background var(--t-1), color var(--t-1), transform var(--t-1) var(--ease); }
/* o botão cobre o cartão inteiro: o cartão todo é clicável e continua com um único alvo para o teclado */
.cart-ver::after { content: ""; position: absolute; inset: 0; border-radius: var(--r-l); }
.cart-ver:focus-visible { outline: none; box-shadow: none; }
.cart:has(.cart-ver:focus-visible) { outline: 3px solid var(--ipe); outline-offset: 3px; box-shadow: 0 0 0 6px var(--serra); }
.cart-ver:active { transform: scale(.97); }
@media (max-width: 599px) { .cart-foto { aspect-ratio: 16 / 9; } }
</style>
