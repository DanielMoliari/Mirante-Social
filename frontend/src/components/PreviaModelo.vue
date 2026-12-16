<script setup lang="ts">
// Desenho esquemático de cada modelo de página, na cor escolhida. Só blocos: serve para comparar o formato.
import { computed } from 'vue'
import { corValida, tintaSobre } from '@/utils/texto'
const props = defineProps<{ modelo: 1 | 2; cor: string }>()
const c = computed(() => corValida(props.cor))
const t = computed(() => tintaSobre(c.value))
</script>

<template>
  <div class="pv" :style="{ '--c': c, '--t': t }" aria-hidden="true">
    <template v-if="modelo === 1">
      <div class="p1-topo"><i></i><b></b></div>
      <div class="p1-hero"><u class="sel"></u><u class="tit"></u><u class="sub"></u><span><em></em><em class="v"></em></span></div>
      <div class="p1-corpo"><div><u class="l"></u><u class="l m"></u><u class="l c"></u></div><div class="cartao"><i></i><u class="l"></u><u class="l c"></u></div></div>
      <div class="p1-faixa"><u class="l m"></u><em></em></div>
      <div class="p1-gal"><i class="g"></i><i></i><i></i></div>
    </template>
    <template v-else>
      <div class="p2-cab"><u class="sel"></u><u class="tit"></u><u class="sub"></u></div>
      <div class="p2-grade">
        <div><div class="cx"><u class="l m"></u><u class="l"></u><u class="l c"></u></div><div class="cx"><u class="l m"></u><u class="l c"></u></div><div class="cx gal"><i></i><i></i><i></i></div></div>
        <div><div class="cx cont"><i></i><u class="l"></u><u class="l c"></u><em></em></div><div class="cx mapa"></div></div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.pv { aspect-ratio: 4 / 3.1; background: #fff; border-radius: 12px; overflow: hidden; display: grid; align-content: start; gap: 6px; padding: 0 0 6px; border: 1px solid var(--linha); font-size: 0; }
.pv i, .pv u, .pv em, .pv b { display: block; border-radius: 3px; }
.pv u { height: 4px; background: #D9E0DC; } .pv u.l { width: 100%; } .pv u.m { width: 70%; } .pv u.c { width: 45%; }
.p1-topo { display: flex; justify-content: space-between; align-items: center; padding: 6px 8px; } .p1-topo i { width: 10px; height: 10px; border-radius: 50%; background: var(--c); } .p1-topo b { width: 34px; height: 9px; border-radius: 9px; background: var(--c); }
.p1-hero { background: linear-gradient(160deg, var(--c), color-mix(in srgb, var(--c) 55%, #000)); padding: 12px 10px; display: grid; gap: 5px; }
.p1-hero u.sel { width: 26%; height: 5px; background: color-mix(in srgb, var(--t) 55%, transparent); } .p1-hero u.tit { width: 64%; height: 9px; background: var(--t); } .p1-hero u.sub { width: 48%; background: color-mix(in srgb, var(--t) 60%, transparent); }
.p1-hero span { display: flex; gap: 5px; margin-top: 3px; } .p1-hero em { width: 34px; height: 9px; border-radius: 9px; background: var(--t); } .p1-hero em.v { background: transparent; border: 1px solid var(--t); }
.p1-corpo { display: grid; grid-template-columns: 1.5fr 1fr; gap: 8px; padding: 2px 8px; } .p1-corpo > div:first-child { display: grid; gap: 4px; align-content: start; }
.cartao { border: 1px solid color-mix(in srgb, var(--c) 40%, transparent); border-radius: 5px; padding: 4px; display: grid; gap: 3px; } .cartao i { height: 6px; background: var(--c); }
.p1-faixa { background: var(--c); padding: 7px 8px; display: flex; justify-content: space-between; align-items: center; } .p1-faixa u { background: color-mix(in srgb, var(--t) 80%, transparent); width: 50%; } .p1-faixa em { width: 30px; height: 8px; border-radius: 8px; background: var(--t); }
.p1-gal { display: grid; grid-template-columns: 1.6fr 1fr 1fr; gap: 4px; padding: 0 8px; } .p1-gal i { height: 22px; background: color-mix(in srgb, var(--c) 22%, #fff); } .p1-gal i.g { height: 22px; }
.p2-cab { background: linear-gradient(160deg, var(--c), color-mix(in srgb, var(--c) 55%, #000)); padding: 12px 10px; display: grid; gap: 5px; } .p2-cab u.sel { width: 26%; height: 5px; background: color-mix(in srgb, var(--t) 55%, transparent); } .p2-cab u.tit { width: 54%; height: 9px; background: var(--t); } .p2-cab u.sub { width: 70%; background: color-mix(in srgb, var(--t) 60%, transparent); }
.p2-grade { display: grid; grid-template-columns: 1.4fr 1fr; gap: 6px; padding: 0 8px; } .p2-grade > div { display: grid; gap: 5px; align-content: start; }
.cx { border: 1px solid var(--linha); border-radius: 5px; padding: 5px; display: grid; gap: 3px; border-left: 3px solid var(--c); }
.cx.gal { grid-template-columns: repeat(3, 1fr); } .cx.gal i { height: 14px; background: color-mix(in srgb, var(--c) 22%, #fff); }
.cx.cont { border-left: 0; padding: 0 5px 5px; } .cx.cont i { height: 8px; background: var(--c); margin: 0 -5px 3px; border-radius: 4px 4px 0 0; } .cx.cont em { height: 8px; background: var(--c); border-radius: 8px; margin-top: 2px; }
.cx.mapa { height: 28px; background: repeating-linear-gradient(45deg, #E6ECE4 0 4px, #EEF2EA 4px 8px); }
</style>
