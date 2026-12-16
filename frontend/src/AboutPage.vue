<script setup lang="ts">
import { PhMagnifyingGlass, PhMapTrifold, PhClipboardText, PhArrowRight, PhUserPlus, PhEnvelopeSimpleOpen, PhFilePlus, PhMapPinArea } from '@phosphor-icons/vue'
import CurvasDeNivel from '@/components/ui/CurvasDeNivel.vue'
import UiButton from '@/components/ui/UiButton.vue'

const recursos = [
  { icone: PhMagnifyingGlass, titulo: 'Descubra projetos', texto: 'Explore iniciativas sociais por área de atuação, bairro ou palavra-chave. Tudo em um só lugar, fácil de encontrar.' },
  { icone: PhMapTrifold, titulo: 'Veja no mapa', texto: 'Encontre projetos próximos de você de forma visual e intuitiva. Basta olhar o mapa e tocar num ponto.' },
  { icone: PhClipboardText, titulo: 'Cadastre o seu', texto: 'Crie uma conta gratuitamente e registre sua iniciativa social para que mais pessoas possam conhecer e apoiar.' },
]
const etapas = [
  { icone: PhUserPlus, titulo: 'Crie sua conta', texto: 'Nome, e-mail e senha. Leva um minuto.' },
  { icone: PhEnvelopeSimpleOpen, titulo: 'Confirme o e-mail', texto: 'Enviamos um código de 6 números para a sua caixa de entrada.' },
  { icone: PhFilePlus, titulo: 'Conte sobre o projeto', texto: 'Nome, descrição, foto, endereço, contato e a quem ele atende. Uma página própria é opcional.' },
  { icone: PhMapPinArea, titulo: 'Apareça no mapa', texto: 'Ao salvar, o projeto entra na lista e no mapa da cidade.' },
]
</script>

<template>
  <div class="sobre">
    <section class="s-hero">
      <CurvasDeNivel :animado="false" :semente="3" />
      <div class="cont s-hero-in">
        <p class="sobretitulo" v-reveal>Sobre</p>
        <h1 class="t-grande" v-reveal="1">O que é o <span class="verde">Mirante Social?</span></h1>
        <p class="lide" v-reveal="2">Uma plataforma criada para conectar pessoas às iniciativas sociais de Nova Friburgo: simples, acessível e aberta a toda a comunidade.</p>
      </div>
    </section>

    <section class="cont s-status" aria-labelledby="t-status">
      <div class="status escuro" v-reveal>
        <CurvasDeNivel tom="escuro" :animado="false" :semente="8" />
        <span class="status-pilula"><span class="status-ponto" aria-hidden="true"></span>Plataforma nova</span>
        <h2 id="t-status" class="t-secao">O mapa está sendo desenhado agora.</h2>
        <p>O Mirante Social é novo em Nova Friburgo. Cada projeto que se cadastra entra na lista e no mapa, e ajuda mais gente a encontrar quem está fazendo a diferença.</p>
      </div>
    </section>

    <section class="cont s-recursos" aria-labelledby="t-recursos">
      <h2 id="t-recursos" class="t-secao" v-reveal>O que você pode fazer</h2>
      <p class="lide" v-reveal="1">Três coisas simples, em um só lugar.</p>
      <ul class="rec-grade" role="list">
        <li v-for="(r, i) in recursos" :key="r.titulo" v-reveal="i + 1" class="rec folha">
          <span class="rec-ic"><component :is="r.icone" :size="32" weight="duotone" aria-hidden="true" /></span>
          <h3>{{ r.titulo }}</h3>
          <p>{{ r.texto }}</p>
        </li>
      </ul>
    </section>

    <section class="cont s-etapas" aria-labelledby="t-etapas">
      <h2 id="t-etapas" class="t-secao" v-reveal>Como cadastrar um projeto</h2>
      <ol class="et-lista" role="list">
        <li v-for="(e, i) in etapas" :key="e.titulo" v-reveal="i + 1" class="et">
          <span class="et-num num" aria-hidden="true">{{ i + 1 }}</span>
          <component :is="e.icone" :size="30" weight="duotone" class="et-ic" aria-hidden="true" />
          <h3>{{ e.titulo }}</h3>
          <p>{{ e.texto }}</p>
        </li>
      </ol>
    </section>

    <section class="cont s-cta escuro" aria-labelledby="t-cta">
      <CurvasDeNivel tom="escuro" :animado="false" :semente="11" />
      <div class="s-cta-in">
        <h2 id="t-cta" class="t-secao" v-reveal>Quer cadastrar seu projeto?</h2>
        <p class="lide" v-reveal="1">Seja o primeiro a aparecer no Mirante Social. Criar a conta é gratuito.</p>
        <div v-reveal="2"><UiButton to="/createUser" variante="ipe" tamanho="g">Criar conta grátis<PhArrowRight :size="20" weight="bold" aria-hidden="true" /></UiButton></div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.s-hero { position: relative; overflow: hidden; isolation: isolate; padding-block: clamp(48px, 9vw, 140px) clamp(40px, 6vw, 80px); }
.s-hero > :first-child { position: absolute; inset: 0; z-index: -1; -webkit-mask-image: linear-gradient(180deg, #000 50%, transparent); mask-image: linear-gradient(180deg, #000 50%, transparent); }
.s-hero-in { display: grid; gap: 22px; justify-items: start; }
.verde { color: var(--mata); }
.status { position: relative; background: var(--serra); border-radius: var(--r-xl); padding: clamp(28px, 5vw, 72px); display: grid; gap: 16px; justify-items: start; color: var(--sobre-escuro); overflow: hidden; isolation: isolate; }
.status > p { color: var(--sobre-escuro-2); max-width: 56ch; font-size: 1.15rem; }
.status-pilula { display: inline-flex; align-items: center; gap: 10px; padding: 6px 14px; border-radius: 999px; background: var(--ipe); color: var(--serra); font-weight: 800; font-size: .9rem; }
.status-ponto { width: 10px; height: 10px; border-radius: 50%; background: var(--serra); animation: bate 1.8s var(--ease-io) infinite; }
@keyframes bate { 50% { transform: scale(1.5); opacity: .6; } }
.s-recursos, .s-etapas { padding-top: clamp(56px, 8vw, 112px); display: grid; gap: 14px; }
.rec-grade { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); gap: clamp(14px, 2vw, 24px); margin-top: 14px; padding: 0; }
.rec { padding: clamp(24px, 3vw, 36px); display: grid; gap: 12px; align-content: start; transition: transform var(--t-2) var(--ease), box-shadow var(--t-2) var(--ease); }
@media (hover: hover) { .rec:hover { transform: translateY(-4px); box-shadow: var(--sombra-2); } }
.rec-ic { width: 64px; height: 64px; border-radius: 20px; display: grid; place-items: center; background: var(--ipe-3); color: var(--serra); }
.rec h3 { font-size: 1.45rem; } .rec p { color: var(--tinta-2); }
.et-lista { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr)); gap: 0; margin-top: 20px; padding: 0; counter-reset: e; border-top: 2px solid var(--serra); }
.et { position: relative; padding: 28px 24px 8px 0; display: grid; gap: 8px; align-content: start; }
.et + .et { padding-left: 24px; border-left: 1px solid var(--linha); }
.et-num { font-family: var(--f-titulo); font-size: 4.2rem; font-weight: 800; line-height: .9; color: var(--ipe); -webkit-text-stroke: 2px var(--serra); paint-order: stroke fill; }
.et-ic { color: var(--mata); }
.et h3 { font-size: 1.3rem; } .et p { color: var(--tinta-2); }
.s-cta { position: relative; margin-top: clamp(56px, 8vw, 112px); background: var(--serra); border-radius: var(--r-xl); padding: clamp(36px, 7vw, 100px); overflow: hidden; isolation: isolate; color: var(--sobre-escuro); text-align: left; }
.s-cta-in { display: grid; gap: 18px; justify-items: start; position: relative; }
.s-cta .lide { color: var(--sobre-escuro-2); }
@media (max-width: 759px) { .et + .et { padding-left: 0; border-left: 0; border-top: 1px solid var(--linha); margin-top: 20px; } .et { padding-right: 0; } }
@media (prefers-reduced-motion: reduce) { .status-ponto { animation: none; } }
</style>
