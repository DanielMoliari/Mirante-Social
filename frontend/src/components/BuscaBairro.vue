<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { PhMapPin, PhX } from '@phosphor-icons/vue'
import { acharBairros, type Bairro } from '@/utils/cidade'

const props = defineProps<{ foco: Bairro | null }>()
const emit = defineEmits<{ foco: [Bairro | null]; semBairro: [string] }>()
const texto = ref('')
const aberta = ref(false)
const marcado = ref(0)
const semAchar = ref('')
const campo = ref<HTMLInputElement | null>(null)
const opcoes = computed(() => (aberta.value ? acharBairros(texto.value) : []))

watch(() => props.foco, b => { if (b) texto.value = b.nome; else if (!aberta.value) texto.value = '' ; semAchar.value = '' })
function digitar() { aberta.value = true; marcado.value = 0; semAchar.value = ''; if (props.foco) emit('foco', null) }
function escolher(b: Bairro) { texto.value = b.nome; aberta.value = false; semAchar.value = ''; emit('foco', b) }
function procurar() {
  const t = texto.value.trim()
  if (!t) { campo.value?.focus(); return }
  const b = opcoes.value[marcado.value] ?? acharBairros(t, 1)[0]
  if (b) escolher(b)
  else { aberta.value = false; semAchar.value = t }
}
function tecla(e: KeyboardEvent) {
  const n = opcoes.value.length
  if (e.key === 'ArrowDown' && n) { e.preventDefault(); marcado.value = (marcado.value + 1) % n }
  else if (e.key === 'ArrowUp' && n) { e.preventDefault(); marcado.value = (marcado.value - 1 + n) % n }
  else if (e.key === 'Escape') aberta.value = false
}
function limpar() { texto.value = ''; aberta.value = false; semAchar.value = ''; emit('foco', null); campo.value?.focus() }
</script>

<template>
  <form class="bb" role="search" @submit.prevent="procurar">
    <label class="bb-rot" for="bairro">Seu bairro</label>
    <div class="bb-linha">
      <PhMapPin :size="24" weight="fill" class="bb-ic" aria-hidden="true" />
      <input id="bairro" ref="campo" v-model="texto" class="bb-in" type="text" role="combobox" aria-autocomplete="list" aria-controls="bairros-lista" :aria-expanded="opcoes.length > 0" :aria-activedescendant="opcoes.length ? `bairro-${marcado}` : undefined" placeholder="Ex.: Olaria" autocomplete="off" enterkeyhint="search" @input="digitar" @focus="aberta = !foco" @blur="aberta = false" @keydown="tecla" />
      <button v-if="texto" type="button" class="bb-x" aria-label="Limpar o bairro" @click="limpar"><PhX :size="18" weight="bold" aria-hidden="true" /></button>
      <button type="submit" class="btn bb-ir">Procurar</button>
      <ul v-show="opcoes.length" id="bairros-lista" class="bb-lista" role="listbox" aria-label="Bairros">
        <li v-for="(b, i) in opcoes" :id="`bairro-${i}`" :key="b.nome" role="option" :aria-selected="i === marcado" :class="{ on: i === marcado }" @pointerdown.prevent="escolher(b)" @pointermove="marcado = i"><PhMapPin :size="18" aria-hidden="true" />{{ b.nome }}</li>
      </ul>
    </div>
    <p v-if="semAchar" class="bb-sem" role="status">Não achamos “{{ semAchar }}” no mapa. <button type="button" @click="emit('semBairro', semAchar)">Procurar na lista de projetos</button></p>
  </form>
</template>

<style scoped>
.bb { display: grid; gap: 8px; width: 100%; }
.bb-rot { font-weight: 750; }
.bb-linha { position: relative; display: flex; align-items: center; gap: 4px; background: #fff; border-radius: 20px; padding: 7px; border: 2px solid var(--serra); box-shadow: var(--sombra-2); transition: box-shadow var(--t-2); }
.bb-linha:focus-within { box-shadow: 0 0 0 4px var(--ipe), var(--sombra-2); }
.bb-ic { color: var(--mata); margin-left: 10px; }
.bb-in { flex: 1; min-width: 0; width: 0; height: 52px; border: 0; background: none; font: 600 1.18rem var(--f-texto); color: var(--tinta); padding: 0 6px; }
.bb-in:focus-visible { outline: none; box-shadow: none; }
.bb-in::placeholder { color: var(--tinta-3); font-weight: 500; }
.bb-x { width: 44px; height: 44px; display: grid; place-items: center; border-radius: 50%; color: var(--tinta-2); }
.bb-ir { min-height: 52px; border-radius: 14px; }
.bb-lista { position: absolute; z-index: 20; left: -2px; right: -2px; top: calc(100% + 8px); background: #fff; border-radius: 18px; box-shadow: var(--sombra-3); border: 1px solid var(--linha); padding: 6px; list-style: none; margin: 0; animation: cai .16s var(--ease); }
@keyframes cai { from { opacity: 0; transform: translateY(-6px); } }
.bb-lista li { display: flex; align-items: center; gap: 10px; min-height: 46px; padding: 0 12px; border-radius: 12px; font-weight: 650; cursor: pointer; } .bb-lista svg { color: var(--mata); }
.bb-lista li.on { background: var(--bruma-2); }
.bb-sem { color: var(--tinta-2); } .bb-sem button { font-weight: 750; color: var(--mata); text-decoration: underline; text-underline-offset: 3px; min-height: 44px; }
@media (max-width: 399px) { .bb-ic { display: none; } .bb-in { padding-left: 12px; } }
@media (prefers-reduced-motion: reduce) { .bb-lista { animation: none; } }
</style>
