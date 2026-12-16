<script setup lang="ts">
import { computed } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import CabecalhoSite from '@/CabecalhoSite.vue'
import RodapeSite from '@/RodapeSite.vue'
import BarraInferior from '@/components/BarraInferior.vue'
import AvisosHost from '@/components/ui/AvisosHost.vue'
import ConfirmaHost from '@/components/ui/ConfirmaHost.vue'

const route = useRoute()
// A página pública de cada projeto tem identidade própria, sem o cabeçalho do site.
const soConteudo = computed(() => route.path.startsWith('/personalizedPages'))
const semBarra = computed(() => soConteudo.value || !!route.meta.foco)
</script>

<template>
  <a href="#conteudo" class="pular">Pular para o conteúdo</a>
  <CabecalhoSite v-if="!soConteudo" />
  <main id="conteudo" tabindex="-1">
    <RouterView v-slot="{ Component, route: r }">
      <Transition name="pag" mode="out-in">
        <!-- A animação só aceita um elemento. Este invólucro garante isso mesmo quando a página tem mais de um na raiz. -->
        <div :key="r.path" class="pag"><component :is="Component" /></div>
      </Transition>
    </RouterView>
  </main>
  <RodapeSite v-if="!soConteudo && !route.meta.semRodape" />
  <BarraInferior v-if="!semBarra" />
  <AvisosHost />
  <ConfirmaHost />
</template>

<style>
#conteudo { outline: none; }
body:has(.sem-barra-inferior) { --nav-baixo: 0px; }
</style>
