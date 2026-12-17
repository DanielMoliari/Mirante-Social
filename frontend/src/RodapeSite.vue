<script setup lang="ts">
import { RouterLink } from 'vue-router'
import LogoMarca from '@/components/ui/LogoMarca.vue'
import SerraHorizonte from '@/components/ui/SerraHorizonte.vue'
const ano = new Date().getFullYear()
</script>

<template>
  <footer class="rod escuro">
    <SerraHorizonte tom="noite" />
    <div class="cont rod-in">
      <div class="rod-marca">
        <RouterLink to="/" class="rod-logo" aria-label="Mirante Social, página inicial"><LogoMarca :tamanho="44" /><span>Mirante Social</span></RouterLink>
        <p>O mapa dos projetos sociais de Nova Friburgo. A vista é de todo mundo.</p>
      </div>
      <nav class="rod-nav" aria-label="Rodapé">
        <h2>Páginas</h2>
        <RouterLink to="/">Início</RouterLink>
        <RouterLink to="/map">Mapa</RouterLink>
        <RouterLink to="/about">Sobre</RouterLink>
        <RouterLink to="/createSocialProject">Cadastrar projeto</RouterLink>
      </nav>
      <div class="rod-sobre">
        <h2>É de graça</h2>
        <p>Procurar e cadastrar não custa nada, e ninguém paga para aparecer antes dos outros.</p>
      </div>
    </div>
    <p class="cont rod-fim">© {{ ano }} Mirante Social · Nova Friburgo, RJ</p>
  </footer>
</template>

<style scoped>
.rod { position: relative; background: var(--serra); color: var(--sobre-escuro); margin-top: clamp(56px, 8vw, 120px); overflow: hidden; isolation: isolate; }
.rod :deep(.serra-h) { z-index: -1; top: auto; height: min(78%, 26vw); min-height: 180px; opacity: .55; }
.rod-in { display: grid; grid-template-columns: 1.3fr 1fr 1.3fr; gap: clamp(28px, 5vw, 80px); padding-block: clamp(48px, 6vw, 88px) 40px; position: relative; }
.rod-logo { display: inline-flex; align-items: center; gap: 14px; text-decoration: none; font-family: var(--f-titulo); font-size: 1.5rem; font-weight: 700; margin-bottom: 16px; }
.rod-marca p, .rod-sobre p { color: var(--sobre-escuro-2); max-width: 36ch; }
.rod h2 { font-family: var(--f-texto); font-size: .8125rem; letter-spacing: .12em; text-transform: uppercase; color: var(--ipe); margin-bottom: 14px; font-weight: 800; }
.rod-nav { display: grid; gap: 2px; align-content: start; }
.rod-nav a { display: block; width: fit-content; min-width: 44px; padding: 12px 0; text-decoration: none; font-weight: 600; color: var(--sobre-escuro); background: linear-gradient(var(--ipe), var(--ipe)) 0 100% / 0 2px no-repeat; transition: background-size var(--t-2) var(--ease); }
.rod-nav a:hover { background-size: 100% 2px; }
.rod-fim { padding-block: 20px calc(28px + var(--nav-baixo) * .3); border-top: 1px solid rgba(238, 244, 247, .14); color: var(--sobre-escuro-2); font-size: .9rem; position: relative; }
@media (max-width: 859px) { .rod-in { grid-template-columns: 1fr; gap: 32px; } }
</style>
