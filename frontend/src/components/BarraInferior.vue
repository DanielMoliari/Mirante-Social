<script setup lang="ts">
import { RouterLink } from 'vue-router'
import { PhHouseLine, PhMapTrifold, PhPlus, PhFolders, PhInfo } from '@phosphor-icons/vue'
</script>

<template>
  <nav class="baixo" aria-label="Atalhos">
    <RouterLink to="/" class="b-i" exact-active-class="on"><PhHouseLine :size="26" aria-hidden="true" /><span>Início</span></RouterLink>
    <RouterLink to="/map" class="b-i" active-class="on"><PhMapTrifold :size="26" aria-hidden="true" /><span>Mapa</span></RouterLink>
    <RouterLink to="/createSocialProject" class="b-mais" aria-label="Cadastrar projeto"><span class="mais"><PhPlus :size="28" weight="bold" aria-hidden="true" /></span><span class="b-mais-t">Cadastrar</span></RouterLink>
    <RouterLink to="/mySocialProjects" class="b-i" active-class="on"><PhFolders :size="26" aria-hidden="true" /><span>Meus</span></RouterLink>
    <RouterLink to="/about" class="b-i" active-class="on"><PhInfo :size="26" aria-hidden="true" /><span>Sobre</span></RouterLink>
  </nav>
</template>

<style scoped>
.baixo { display: none; }
@media (max-width: 859px) {
  .baixo { position: fixed; z-index: 1100; left: 0; right: 0; bottom: 0; height: var(--nav-baixo); padding: 6px 8px env(safe-area-inset-bottom, 0px); display: grid; grid-template-columns: repeat(5, 1fr); align-items: center; background: rgba(251, 252, 249, .94); backdrop-filter: blur(14px); -webkit-backdrop-filter: blur(14px); border-top: 1px solid var(--linha); }
  .b-i, .b-mais { display: grid; justify-items: center; gap: 2px; text-decoration: none; font-size: .72rem; font-weight: 700; color: var(--tinta-2); min-height: 52px; min-width: 48px; width: 100%; align-content: center; border-radius: 14px; position: relative; transition: color var(--t-1), transform var(--t-1) var(--ease); }
  .b-i:active, .b-mais:active { transform: scale(.94); }
  .b-i.on { color: var(--serra); }
  .b-i.on::before { content: ''; position: absolute; top: -7px; width: 28px; height: 4px; border-radius: 0 0 4px 4px; background: var(--ipe); }
  .b-mais { color: var(--serra); }
  .mais { width: 52px; height: 52px; border-radius: 50%; background: var(--ipe); display: grid; place-items: center; margin-top: -22px; box-shadow: 0 8px 20px -6px rgba(14, 42, 37, .55), 0 0 0 5px var(--bruma); }
  .b-mais-t { margin-top: -2px; }
}
</style>
