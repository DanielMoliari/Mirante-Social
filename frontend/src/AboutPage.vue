<script setup lang="ts">
import { PhMagnifyingGlass, PhMapTrifold, PhClipboardText, PhArrowRight, PhUserPlus, PhEnvelopeSimpleOpen, PhFilePlus, PhMapPinArea } from '@phosphor-icons/vue'
import SerraHorizonte from '@/components/ui/SerraHorizonte.vue'
import UiButton from '@/components/ui/UiButton.vue'

const combinados = [
  { titulo: 'É de graça', texto: 'Para procurar e para cadastrar. Ninguém paga para aparecer, nem para aparecer primeiro.' },
  { titulo: 'Todos do mesmo tamanho', texto: 'O time de várzea e a instituição com sede própria ocupam o mesmo espaço no mapa.' },
  { titulo: 'Conversa direta', texto: 'O telefone e o WhatsApp são do projeto. Você fala com quem faz, sem passar por nós.' },
]
const recursos = [
  { icone: PhMagnifyingGlass, titulo: 'Procurar', texto: 'Por bairro, por assunto ou por quem o projeto atende.' },
  { icone: PhMapTrifold, titulo: 'Ver no mapa', texto: 'Onde fica cada projeto, como chegar e em que horário funciona.' },
  { icone: PhClipboardText, titulo: 'Cadastrar', texto: 'O projeto de que você participa, com foto, contato e, se quiser, uma página só dele.' },
]
const etapas = [
  { icone: PhUserPlus, titulo: 'Crie sua conta', texto: 'Nome, e-mail e uma senha.' },
  { icone: PhEnvelopeSimpleOpen, titulo: 'Confirme o e-mail', texto: 'Mandamos um código de 6 números. É só digitar aqui.' },
  { icone: PhFilePlus, titulo: 'Conte sobre o projeto', texto: 'O que fazem, onde, para quem e como entrar em contato.' },
  { icone: PhMapPinArea, titulo: 'Pronto, está no mapa', texto: 'Assim que você salva, qualquer pessoa já encontra o projeto.' },
]
</script>

<template>
  <div class="sobre">
    <section class="s-hero">
      <SerraHorizonte vivo sol />
      <div class="cont s-hero-in">
        <h1 class="t-grande" v-reveal>A vista é de todo mundo.</h1>
        <p class="lide" v-reveal="1">Mirante é o lugar da cidade onde qualquer pessoa sobe e enxerga tudo. O Mirante Social faz isso com os projetos sociais de Nova Friburgo: coloca todos no mesmo mapa, para quem precisa achar e para quem quer ajudar.</p>
      </div>
    </section>

    <section class="cont s-comb" aria-labelledby="t-comb">
      <h2 id="t-comb" class="t-secao" v-reveal>O que a gente combina com você</h2>
      <ul class="comb" role="list">
        <li v-for="(c, i) in combinados" :key="c.titulo" v-reveal="i + 1"><h3>{{ c.titulo }}</h3><p>{{ c.texto }}</p></li>
      </ul>
    </section>

    <section class="cont s-recursos" aria-labelledby="t-recursos">
      <h2 id="t-recursos" class="t-secao" v-reveal>O que dá para fazer aqui</h2>
      <ul class="rec-lista" role="list">
        <li v-for="(r, i) in recursos" :key="r.titulo" v-reveal="i + 1" class="rec">
          <component :is="r.icone" :size="40" weight="duotone" aria-hidden="true" />
          <h3>{{ r.titulo }}</h3>
          <p>{{ r.texto }}</p>
        </li>
      </ul>
    </section>

    <section class="s-etapas" aria-labelledby="t-etapas">
      <div class="cont">
        <h2 id="t-etapas" class="t-secao" v-reveal>Como colocar um projeto no mapa</h2>
        <ol class="et-lista" role="list">
          <li v-for="(e, i) in etapas" :key="e.titulo" v-reveal="i + 1" class="et">
            <span class="et-topo"><span class="et-num num" aria-hidden="true">{{ i + 1 }}</span><component :is="e.icone" :size="30" weight="duotone" aria-hidden="true" /></span>
            <h3>{{ e.titulo }}</h3>
            <p>{{ e.texto }}</p>
          </li>
        </ol>
        <div class="s-cta" v-reveal="2"><UiButton to="/createUser" variante="ipe" tamanho="g">Criar conta grátis<PhArrowRight :size="20" weight="bold" aria-hidden="true" /></UiButton><p>O site é novo e o mapa ainda tem muito espaço.</p></div>
      </div>
    </section>

    <p class="cont s-dados">O mapa da Início usa dados abertos do <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> e o relevo dos <a href="https://registry.opendata.aws/terrain-tiles/" target="_blank" rel="noopener">Terrain Tiles</a>. A serra no alto desta página foi calculada a partir desse relevo, como se vê do Morro da Cruz.</p>
  </div>
</template>

<style scoped>
.s-hero { position: relative; overflow: hidden; isolation: isolate; min-height: clamp(560px, 52vw, 1000px); padding-top: clamp(40px, 6vw, 96px); background: linear-gradient(180deg, var(--bruma) 0, #DCEAF1 38%, #FBE7B4 76%, #FFDB80 100%); }
.s-hero :deep(.serra-h) { z-index: -1; top: auto; height: min(80%, 44vw); min-height: 300px; }
.s-hero::after { content: ''; position: absolute; inset: auto 0 0; height: 90px; background: linear-gradient(transparent, var(--bruma)); }
.s-hero-in { display: grid; gap: 22px; justify-items: start; }
.s-hero .lide { max-width: 54ch; }
.s-comb, .s-recursos { padding-top: clamp(56px, 8vw, 120px); }
.comb { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: clamp(24px, 4vw, 72px); margin-top: clamp(24px, 3vw, 44px); }
.comb li { border-top: 6px solid var(--ipe); padding-top: 20px; display: grid; gap: 10px; align-content: start; }
.comb h3 { font-size: clamp(1.5rem, 1.1rem + 1vw, 2.1rem); } .comb p, .rec p { color: var(--tinta-2); max-width: 38ch; }
.rec-lista { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); margin-top: clamp(20px, 3vw, 36px); background: var(--papel); border-radius: var(--r-xl); border: 1px solid var(--linha); overflow: hidden; }
.rec { padding: clamp(24px, 3vw, 44px); display: grid; gap: 10px; align-content: start; } .rec + .rec { border-left: 1px solid var(--linha); }
.rec svg { color: var(--mata); margin-bottom: 8px; } .rec h3 { font-size: 1.4rem; }
.s-etapas { margin-top: clamp(64px, 9vw, 130px); background: var(--serra); color: var(--sobre-escuro); padding-block: clamp(48px, 7vw, 104px); }
.et-lista { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: clamp(20px, 3vw, 48px); margin-top: clamp(28px, 4vw, 56px); }
.et { display: grid; gap: 10px; align-content: start; }
.et-topo { display: flex; align-items: center; gap: 14px; color: var(--ipe); margin-bottom: 8px; }
.et-topo::after { content: ''; flex: 1; height: 2px; background: rgba(238, 244, 247, .22); } .et:last-child .et-topo::after { display: none; }
.et-num { width: 48px; height: 48px; border-radius: 50%; background: var(--ipe); color: var(--serra); display: grid; place-items: center; font: 800 1.4rem var(--f-titulo); }
.et h3 { font-size: 1.3rem; } .et p { color: var(--sobre-escuro-2); }
.s-cta { display: flex; flex-wrap: wrap; align-items: center; gap: 14px 24px; margin-top: clamp(32px, 4vw, 60px); color: var(--sobre-escuro-2); }
.s-dados { padding-top: 36px; color: var(--tinta-2); font-size: .95rem; }
@media (max-width: 859px) {
  .comb, .rec-lista, .et-lista { grid-template-columns: minmax(0, 1fr); } .rec + .rec { border-left: 0; border-top: 1px solid var(--linha); }
  .et-topo::after { display: none; }
}
</style>
