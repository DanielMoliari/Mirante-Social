<script setup lang="ts">
// Modelo 1, "Imersivo": a foto do projeto ocupa a abertura; contato ao lado do texto; galeria em destaque.
import { RouterLink } from 'vue-router'
import { PhWhatsappLogo, PhNavigationArrow, PhPhone, PhEnvelopeSimple, PhGlobe, PhInstagramLogo, PhFacebookLogo, PhClock, PhMapPin, PhArrowDown, PhHandHeart, PhArrowUpRight } from '@phosphor-icons/vue'
import LogoMarca from '@/components/ui/LogoMarca.vue'
import GaleriaProjeto from '@/components/GaleriaProjeto.vue'
import MapaLocal from '@/components/MapaLocal.vue'
import { usarProjeto, type DadosProjeto, type DadosPagina } from '@/utils/paginaProjeto'
import { hostDe } from '@/utils/texto'

const props = defineProps<{ project: DadosProjeto; personalizedPageData: DadosPagina }>()
const p = usarProjeto(() => props.project, () => props.personalizedPageData)
</script>

<template>
  <div class="t1" :style="p.estilo.value">
    <nav class="t1-nav" aria-label="Página do projeto">
      <RouterLink to="/" class="t1-marca" aria-label="Mirante Social, voltar ao site"><LogoMarca :tamanho="34" /><span>Mirante Social</span></RouterLink>
      <span class="t1-area">{{ project.area || 'Projeto Social' }}</span>
      <a v-if="p.zap.value" :href="p.zap.value" target="_blank" rel="noopener noreferrer" class="t1-btn t1-btn-ac"><PhWhatsappLogo :size="20" weight="fill" aria-hidden="true" />WhatsApp<span class="sr-only"> (abre em outra aba)</span></a>
    </nav>

    <header class="t1-hero">
      <img v-if="p.capa.value" class="t1-hero-img" :src="p.capa.value" alt="" fetchpriority="high" />
      <div class="t1-hero-fundo" aria-hidden="true"></div>
      <div class="t1-hero-in">
        <span v-if="project.area" class="t1-selo">{{ project.area }}</span>
        <h1>{{ project.name }}</h1>
        <p class="t1-hero-txt">{{ project.mission || project.description }}</p>
        <div class="t1-hero-acoes">
          <a v-if="p.zap.value" :href="p.zap.value" target="_blank" rel="noopener noreferrer" class="t1-btn t1-btn-ac g"><PhWhatsappLogo :size="22" weight="fill" aria-hidden="true" />Falar pelo WhatsApp</a>
          <a v-if="p.rota.value" :href="p.rota.value" target="_blank" rel="noopener noreferrer" class="t1-btn t1-btn-vidro g"><PhNavigationArrow :size="22" weight="fill" aria-hidden="true" />Como chegar</a>
        </div>
        <ul class="t1-chips" role="list">
          <li v-if="p.cidade.value"><PhMapPin :size="16" weight="fill" aria-hidden="true" />{{ p.cidade.value }}</li>
          <li v-if="project.hours"><PhClock :size="16" weight="fill" aria-hidden="true" />{{ project.hours }}</li>
          <li v-for="t in p.publicos.value.slice(0, 3)" :key="t">{{ t }}</li>
        </ul>
      </div>
      <a href="#sobre" class="t1-desce" aria-label="Ir para a seção sobre o projeto"><PhArrowDown :size="22" weight="bold" aria-hidden="true" /></a>
    </header>

    <main>
      <section id="sobre" class="t1-sec t1-sobre">
        <div class="t1-wrap t1-grade">
          <div class="t1-txt">
            <p class="t1-eyebrow">Sobre o projeto</p>
            <h2>Conheça nossa missão</h2>
            <blockquote v-if="project.mission" class="t1-missao">{{ project.mission }}</blockquote>
            <p class="t1-desc">{{ project.description }}</p>
            <div v-if="p.publicos.value.length" class="t1-quem"><b>Quem atendemos</b><ul role="list"><li v-for="t in p.publicos.value" :key="t">{{ t }}</li></ul></div>
          </div>
          <aside class="t1-lado">
            <div class="t1-cartao">
              <h3>Contato rápido</h3>
              <ul role="list">
                <li v-if="p.tel.value"><a :href="`tel:${p.tel.value}`"><PhPhone :size="22" weight="duotone" aria-hidden="true" /><span class="num">{{ project.phone }}</span></a></li>
                <li v-if="project.email"><a :href="`mailto:${project.email}`"><PhEnvelopeSimple :size="22" weight="duotone" aria-hidden="true" /><span>{{ project.email }}</span></a></li>
                <li v-if="p.site.value"><a :href="p.site.value" target="_blank" rel="noopener noreferrer"><PhGlobe :size="22" weight="duotone" aria-hidden="true" /><span>{{ hostDe(p.site.value) }}</span></a></li>
                <li v-if="p.instagram.value"><a :href="p.instagram.value" target="_blank" rel="noopener noreferrer"><PhInstagramLogo :size="22" weight="duotone" aria-hidden="true" /><span>Instagram</span></a></li>
                <li v-if="p.facebook.value"><a :href="p.facebook.value" target="_blank" rel="noopener noreferrer"><PhFacebookLogo :size="22" weight="duotone" aria-hidden="true" /><span>Facebook</span></a></li>
                <li v-if="project.hours" class="est"><PhClock :size="22" weight="duotone" aria-hidden="true" /><span class="pre">{{ project.hours }}</span></li>
              </ul>
              <a v-if="p.zap.value" :href="p.zap.value" target="_blank" rel="noopener noreferrer" class="t1-btn t1-btn-ac bloco"><PhWhatsappLogo :size="22" weight="fill" aria-hidden="true" />Falar pelo WhatsApp</a>
            </div>
            <div v-if="p.endereco.value || p.cidade.value" class="t1-local">
              <div v-if="p.temCoord.value" class="t1-mapa"><MapaLocal :lat="project.lat!" :lng="project.lng!" :area="project.area" :rotulo="`Mapa com a localização de ${project.name}`" /></div>
              <div class="t1-local-txt">
                <p class="t1-eyebrow">Localização</p>
                <p v-if="p.endereco.value">{{ p.endereco.value }}</p>
                <p v-if="p.cidade.value">{{ p.cidade.value }}<template v-if="project.zip"> · CEP <span class="num">{{ project.zip }}</span></template></p>
                <a v-if="p.rota.value" :href="p.rota.value" target="_blank" rel="noopener noreferrer" class="t1-lk">Ver no mapa<PhArrowUpRight :size="16" weight="bold" aria-hidden="true" /></a>
              </div>
            </div>
          </aside>
        </div>
      </section>

      <section v-if="p.galeria.value.length" class="t1-sec t1-galeria">
        <div class="t1-wrap">
          <p class="t1-eyebrow">Galeria de fotos</p>
          <h2>Momentos do projeto</h2>
          <GaleriaProjeto :fotos="p.galeria.value" :nome="project.name" />
        </div>
      </section>

      <section v-if="project.needs" class="t1-sec t1-ajuda">
        <div class="t1-wrap t1-ajuda-in">
          <span class="t1-ajuda-ic"><PhHandHeart :size="48" weight="duotone" aria-hidden="true" /></span>
          <div><p class="t1-eyebrow">Como ajudar</p><h2>Precisamos de você</h2><p class="t1-desc">{{ project.needs }}</p></div>
          <a v-if="p.zap.value" :href="p.zap.value" target="_blank" rel="noopener noreferrer" class="t1-btn t1-btn-ac g">Entrar em contato</a>
        </div>
      </section>

      <section class="t1-faixa">
        <div class="t1-wrap t1-faixa-in">
          <div><h2>Quer saber mais ou ajudar?</h2><p>Fale direto com quem toca o projeto.</p></div>
          <div class="t1-faixa-acoes">
            <a v-if="p.zap.value" :href="p.zap.value" target="_blank" rel="noopener noreferrer" class="t1-btn t1-btn-claro g">Chamar no WhatsApp</a>
            <a v-if="p.site.value" :href="p.site.value" target="_blank" rel="noopener noreferrer" class="t1-btn t1-btn-vidro g">Visitar site</a>
          </div>
        </div>
      </section>
    </main>

    <footer class="t1-rod">
      <div class="t1-wrap t1-rod-in">
        <p><b>{{ project.name }}</b><template v-if="project.area"> · {{ project.area }}</template></p>
        <p>Esta página faz parte do <RouterLink to="/">Mirante Social</RouterLink></p>
      </div>
    </footer>
  </div>
</template>

<style scoped>
.t1 { background: var(--papel); color: var(--tinta); min-height: 100dvh; }
.t1-wrap { width: min(1280px, 100% - 2 * clamp(20px, 4vw, 56px)); margin-inline: auto; }
.t1-nav { position: sticky; top: 0; z-index: 50; display: flex; align-items: center; gap: 16px; padding: 10px clamp(16px, 3vw, 40px); background: rgba(251, 252, 249, .92); backdrop-filter: blur(12px); border-bottom: 1px solid var(--linha); }
.t1-marca { display: inline-flex; align-items: center; gap: 10px; text-decoration: none; font-family: var(--f-titulo); font-weight: 700; margin-right: auto; }
.t1-area { font-weight: 800; font-size: .8125rem; letter-spacing: .1em; text-transform: uppercase; color: var(--ac-tinta); }
.t1-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 44px; padding: 0 20px; border-radius: 999px; font-weight: 700; text-decoration: none; border: 1.5px solid transparent; transition: transform var(--t-1) var(--ease), box-shadow var(--t-2), background var(--t-1); }
.t1-btn.g { min-height: 56px; padding: 0 28px; font-size: 1.05rem; } .t1-btn.bloco { width: 100%; }
.t1-btn:hover { box-shadow: 0 10px 24px -12px rgba(0, 0, 0, .6); } .t1-btn:active { transform: scale(.97); }
.t1-btn-ac { background: var(--ac); color: var(--ac-sobre); }
.t1-btn-claro { background: #fff; color: var(--serra); }
.t1-btn-vidro { background: rgba(255, 255, 255, .16); border-color: rgba(255, 255, 255, .6); color: #fff; backdrop-filter: blur(6px); }
.t1-hero { position: relative; min-height: min(86dvh, 820px); display: grid; align-items: end; overflow: hidden; color: #fff; isolation: isolate; background: linear-gradient(150deg, var(--ac), var(--ac-escuro)); }
.t1-hero-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2; }
.t1-hero-fundo { position: absolute; inset: 0; z-index: -1; background: linear-gradient(180deg, rgba(8, 20, 18, .25) 0%, rgba(8, 20, 18, .55) 45%, rgba(8, 20, 18, .9) 100%); }
.t1-hero-in { width: min(1280px, 100% - 2 * clamp(20px, 4vw, 56px)); margin-inline: auto; padding: clamp(60px, 12vw, 160px) 0 clamp(40px, 6vw, 80px); display: grid; gap: 22px; justify-items: start; }
.t1-selo { padding: 6px 14px; border-radius: 999px; background: var(--ac); color: var(--ac-sobre); font-weight: 800; font-size: .85rem; }
.t1-hero h1 { font-size: clamp(2.4rem, 1.2rem + 6vw, 6rem); line-height: .98; letter-spacing: -.035em; max-width: 16ch; overflow-wrap: anywhere; text-shadow: 0 2px 30px rgba(0, 0, 0, .35); }
.t1-hero-txt { font-size: clamp(1.1rem, 1rem + .6vw, 1.5rem); max-width: 52ch; color: #F1F4EE; overflow-wrap: anywhere; }
.t1-hero-acoes { display: flex; gap: 12px; flex-wrap: wrap; }
.t1-chips { display: flex; gap: 8px; flex-wrap: wrap; padding: 0; }
.t1-chips li { display: inline-flex; align-items: center; gap: 6px; padding: 6px 14px; border-radius: 999px; background: rgba(255, 255, 255, .16); backdrop-filter: blur(6px); font-weight: 650; font-size: .92rem; border: 1px solid rgba(255, 255, 255, .28); }
.t1-desce { position: absolute; right: clamp(16px, 3vw, 40px); bottom: 28px; width: 52px; height: 52px; border-radius: 50%; border: 1.5px solid rgba(255, 255, 255, .6); display: grid; place-items: center; color: #fff; animation: desce 2s var(--ease-io) infinite; }
@keyframes desce { 50% { transform: translateY(6px); } }
.t1-sec { padding-block: clamp(48px, 8vw, 112px) 0; scroll-margin-top: 70px; }
.t1-eyebrow { font-size: .8125rem; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; color: var(--ac-tinta); margin-bottom: 8px; }
.t1 h2 { font-size: clamp(1.9rem, 1.3rem + 2.2vw, 3.2rem); margin-bottom: 20px; }
.t1-grade { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap: clamp(28px, 5vw, 80px); align-items: start; }
.t1-desc { white-space: pre-line; font-size: 1.125rem; max-width: 62ch; overflow-wrap: anywhere; }
.t1-missao { font-family: var(--f-titulo); font-size: clamp(1.3rem, 1.1rem + .8vw, 1.8rem); font-weight: 600; line-height: 1.25; padding: 20px 24px; border-left: 6px solid var(--ac); background: var(--ac-palido); border-radius: 0 var(--r-m) var(--r-m) 0; margin-bottom: 22px; overflow-wrap: anywhere; }
.t1-quem { margin-top: 26px; display: grid; gap: 10px; } .t1-quem ul { display: flex; gap: 8px; flex-wrap: wrap; padding: 0; } .t1-quem li { padding: 6px 16px; border-radius: 999px; background: var(--ac-palido); color: var(--ac-tinta); font-weight: 700; border: 1px solid var(--ac-claro); }
.t1-lado { display: grid; gap: 20px; position: sticky; top: 90px; }
.t1-cartao { border: 1px solid var(--linha); border-radius: var(--r-l); padding: 24px; display: grid; gap: 16px; box-shadow: var(--sombra-1); border-top: 6px solid var(--ac); }
.t1-cartao h3 { font-size: 1.3rem; } .t1-cartao ul { display: grid; gap: 4px; padding: 0; }
.t1-cartao li a, .t1-cartao li.est { display: flex; gap: 12px; align-items: center; min-height: 48px; padding: 6px 10px; border-radius: var(--r-s); text-decoration: none; font-weight: 600; overflow-wrap: anywhere; }
.t1-cartao li a:hover { background: var(--ac-palido); } .t1-cartao li svg { color: var(--ac-tinta); flex: none; }
.pre { white-space: pre-line; }
.t1-local { border: 1px solid var(--linha); border-radius: var(--r-l); overflow: hidden; }
.t1-mapa { height: 220px; } .t1-local-txt { padding: 18px 20px; display: grid; gap: 4px; }
.t1-lk { display: inline-flex; gap: 6px; align-items: center; font-weight: 700; color: var(--ac-tinta); text-decoration: none; min-height: 44px; } .t1-lk:hover { text-decoration: underline; }
.t1-ajuda-in { display: grid; grid-template-columns: auto 1fr auto; gap: clamp(20px, 4vw, 48px); align-items: center; padding: clamp(24px, 4vw, 56px); background: var(--ac-palido); border-radius: var(--r-xl); border: 1px solid var(--ac-claro); }
.t1-ajuda-ic { width: 96px; height: 96px; border-radius: 28px; background: var(--ac); color: var(--ac-sobre); display: grid; place-items: center; }
.t1-faixa { margin-top: clamp(48px, 8vw, 112px); background: var(--ac-escuro); color: #fff; padding-block: clamp(36px, 6vw, 72px); }
.t1-faixa-in { display: flex; justify-content: space-between; align-items: center; gap: 24px; flex-wrap: wrap; } .t1-faixa h2 { margin: 0 0 6px; color: #fff; } .t1-faixa p { color: rgba(255, 255, 255, .85); }
.t1-faixa-acoes { display: flex; gap: 12px; flex-wrap: wrap; }
.t1-rod { background: var(--ac-escuro); color: rgba(255, 255, 255, .85); border-top: 1px solid rgba(255, 255, 255, .15); padding-block: 22px; font-size: .95rem; }
.t1-rod-in { display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; } .t1-rod a { color: #fff; font-weight: 700; }
@media (max-width: 859px) { .t1-grade { grid-template-columns: minmax(0, 1fr); } .t1-lado { position: static; } .t1-ajuda-in { grid-template-columns: minmax(0, 1fr); } .t1-area { display: none; } .t1-hero-acoes .t1-btn { width: 100%; } }
@media (prefers-reduced-motion: reduce) { .t1-desce { animation: none; } }
</style>
