<script setup lang="ts">
import { ref, watch, onBeforeUnmount, nextTick } from 'vue'
import { PhX } from '@phosphor-icons/vue'

const props = withDefaults(defineProps<{
  modelValue: boolean
  titulo: string
  tamanho?: 'p' | 'm' | 'g'
  semCabecalho?: boolean
  fecharPorFora?: boolean
}>(), { tamanho: 'm', fecharPorFora: true })
const emit = defineEmits<{ 'update:modelValue': [boolean]; fechado: [] }>()

const painel = ref<HTMLElement | null>(null)
let anterior: HTMLElement | null = null

const FOCAVEIS = 'a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'

function fechar() { emit('update:modelValue', false) }

function aoTeclar(e: KeyboardEvent) {
  if (e.key === 'Escape') { e.stopPropagation(); fechar(); return }
  if (e.key !== 'Tab' || !painel.value) return
  const lista = [...painel.value.querySelectorAll<HTMLElement>(FOCAVEIS)].filter(el => el.offsetParent !== null)
  if (!lista.length) { e.preventDefault(); painel.value.focus(); return }
  const primeiro = lista[0], ultimo = lista[lista.length - 1]
  if (e.shiftKey && (document.activeElement === primeiro || document.activeElement === painel.value)) { e.preventDefault(); ultimo.focus() }
  else if (!e.shiftKey && document.activeElement === ultimo) { e.preventDefault(); primeiro.focus() }
}

let travas = 0
function travar(v: boolean) {
  const html = document.documentElement
  if (v) { if (travas++ === 0) html.style.overflow = 'hidden' }
  else if (--travas <= 0) { travas = 0; html.style.overflow = '' }
}

watch(() => props.modelValue, async aberto => {
  if (aberto) {
    anterior = document.activeElement as HTMLElement | null
    travar(true)
    document.addEventListener('keydown', aoTeclar, true)
    await nextTick()
    const alvo = painel.value?.querySelector<HTMLElement>('[data-foco-inicial]') ?? painel.value
    alvo?.focus({ preventScroll: true })
  } else {
    travar(false)
    document.removeEventListener('keydown', aoTeclar, true)
    anterior?.focus?.({ preventScroll: true })
  }
}, { immediate: true })

onBeforeUnmount(() => { if (props.modelValue) { travar(false); document.removeEventListener('keydown', aoTeclar, true) } })

let comecouFora: boolean = false
function aoApertar(e: PointerEvent) { comecouFora = e.target === e.currentTarget }
function aoClicarFora(e: MouseEvent) {
  if (props.fecharPorFora && comecouFora && e.target === e.currentTarget) fechar()
}
</script>

<template>
  <Teleport to="body">
    <Transition name="dlg" @after-leave="emit('fechado')">
      <div
        v-if="modelValue"
        class="dlg-fundo"
        @pointerdown="aoApertar($event)"
        @click="aoClicarFora($event)"
      >
        <div
          ref="painel"
          class="dlg"
          :class="`t-${tamanho}`"
          role="dialog"
          aria-modal="true"
          :aria-label="titulo"
          tabindex="-1"
        >
          <span class="dlg-alca" aria-hidden="true"></span>
          <header v-if="!semCabecalho" class="dlg-cab">
            <slot name="cabecalho"><h2 class="dlg-titulo">{{ titulo }}</h2></slot>
            <button type="button" class="dlg-x" aria-label="Fechar" @click="fechar"><PhX :size="22" weight="bold" aria-hidden="true" /></button>
          </header>
          <button v-else type="button" class="dlg-x flutua" aria-label="Fechar" @click="fechar"><PhX :size="22" weight="bold" aria-hidden="true" /></button>
          <div class="dlg-corpo"><slot /></div>
          <footer v-if="$slots.rodape" class="dlg-rod"><slot name="rodape" /></footer>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style>
.dlg-fundo {
  position: fixed; inset: 0; z-index: 2000; display: grid; place-items: center; padding: 20px;
  background: rgba(8, 28, 24, .58); backdrop-filter: blur(3px);
  overscroll-behavior: contain;
}
.dlg {
  width: 100%; max-height: min(92dvh, 900px); display: flex; flex-direction: column; position: relative;
  background: var(--papel); border-radius: var(--r-xl); box-shadow: var(--sombra-3); outline: none; overflow: hidden;
}
.dlg.t-p { max-width: 480px; }
.dlg.t-m { max-width: 640px; }
.dlg.t-g { max-width: 880px; }
.dlg-alca { display: none; width: 44px; height: 5px; border-radius: 3px; background: var(--linha-forte); margin: 10px auto 0; flex: none; }
.dlg-cab { display: flex; align-items: center; gap: 12px; padding: 20px 20px 14px 28px; border-bottom: 1px solid var(--linha); flex: none; }
.dlg-titulo { font-size: 1.4rem; flex: 1; }
.dlg-x { width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center; flex: none; color: var(--serra); transition: background var(--t-1), transform var(--t-1) var(--ease); }
.dlg-x:hover { background: var(--bruma-2); }
.dlg-x:active { transform: scale(.94); }
.dlg-x.flutua { position: absolute; right: 14px; top: 14px; z-index: 5; background: rgba(251, 252, 249, .92); box-shadow: var(--sombra-1); }
.dlg-corpo { overflow-y: auto; overscroll-behavior: contain; flex: 1 1 auto; min-height: 0; }
.dlg-rod { display: flex; justify-content: flex-end; gap: 10px; flex-wrap: wrap; padding: 14px 20px calc(14px + env(safe-area-inset-bottom, 0px)) 28px; border-top: 1px solid var(--linha); background: var(--papel); flex: none; }

.dlg-enter-active { transition: opacity var(--t-2) var(--ease); }
.dlg-enter-active .dlg { transition: transform var(--t-3) var(--ease), opacity var(--t-2) var(--ease); }
.dlg-leave-active { transition: opacity 140ms ease-out; }
.dlg-leave-active .dlg { transition: transform 140ms ease-out, opacity 140ms ease-out; }
.dlg-enter-from, .dlg-leave-to { opacity: 0; }
.dlg-enter-from .dlg { transform: translateY(18px) scale(.97); opacity: 0; }
.dlg-leave-to .dlg { transform: translateY(8px) scale(.98); opacity: 0; }

@media (max-width: 640px) {
  .dlg-fundo { place-items: end center; padding: 0; }
  .dlg { max-width: none !important; border-radius: var(--r-xl) var(--r-xl) 0 0; max-height: 94dvh; }
  .dlg-alca { display: block; }
  .dlg-cab { padding: 8px 12px 10px 20px; }
  .dlg-rod { padding-left: 20px; padding-right: 20px; }
  .dlg-enter-from .dlg, .dlg-leave-to .dlg { transform: translateY(40px); }
}
</style>
