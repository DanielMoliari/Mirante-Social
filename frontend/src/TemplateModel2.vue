<script setup lang="ts">
// Modelo 2, "Institucional": cabeçalho com a foto ao fundo, cartões de informação e ficha de contato ao lado.
import { RouterLink } from 'vue-router'
import { PhWhatsappLogo, PhNavigationArrow, PhPhone, PhEnvelopeSimple, PhGlobe, PhInstagramLogo, PhFacebookLogo, PhClock, PhMapPin, PhArrowUpRight } from '@phosphor-icons/vue'
import LogoMarca from '@/components/ui/LogoMarca.vue'
import GaleriaProjeto from '@/components/GaleriaProjeto.vue'
import MapaLocal from '@/components/MapaLocal.vue'
import { areaDe } from '@/data/areas'
import { usarProjeto, type DadosProjeto, type DadosPagina } from '@/utils/paginaProjeto'
import { hostDe } from '@/utils/texto'

const props = defineProps<{ project: DadosProjeto; personalizedPageData?: DadosPagina }>()
const p = usarProjeto(() => props.project, () => props.personalizedPageData)
</script>

<template>
  <div class="t2" :style="p.estilo.value">
    <header class="t2-cab">
      <img v-if="p.capa.value" class="t2-cab-img" :src="p.capa.value" alt="" fetchpriority="high" />
      <div class="t2-cab-fundo" aria-hidden="true"></div>
      <nav class="t2-nav t2-wrap" aria-label="Página do projeto">
        <RouterLink to="/" class="t2-marca" aria-label="Mirante Social, voltar ao site"><LogoMarca :tamanho="34" /><span>Mirante Social</span></RouterLink>
        <a href="#contato" class="t2-btn t2-btn-vidro">Contato</a>
      </nav>
      <div class="t2-cab-in t2-wrap">
        <div class="t2-cab-txt">
          <span v-if="project.area" class="t2-selo">{{ project.area }}</span>
          <h1>{{ project.name }}</h1>
          <p>{{ project.mission || (project.description.length > 180 ? project.description.slice(0, 180) + '…' : project.description) }}</p>
          <ul class="t2-chips" role="list">
            <li v-if="project.city"><PhMapPin :size="16" weight="fill" aria-hidden="true" />{{ project.district ? project.district + ', ' : '' }}{{ project.city }}</li>
            <li v-if="project.hours"><PhClock :size="16" weight="fill" aria-hidden="true" />{{ project.hours }}</li>
            <li v-for="t in p.publicos.value.slice(0, 2)" :key="t">{{ t }}</li>
          </ul>
        </div>
        <div class="t2-cab-acoes">
          <a v-if="p.zap.value" :href="p.zap.value" target="_blank" rel="noopener noreferrer" class="t2-btn t2-btn-ac g"><PhWhatsappLogo :size="22" weight="fill" aria-hidden="true" />Falar pelo WhatsApp</a>
          <a v-if="p.rota.value" :href="p.rota.value" target="_blank" rel="noopener noreferrer" class="t2-btn t2-btn-vidro g"><PhNavigationArrow :size="22" weight="fill" aria-hidden="true" />Como chegar</a>
        </div>
      </div>
    </header>

    <main class="t2-wrap t2-corpo">
      <div class="t2-col">
        <section class="t2-card"><h2><span class="barra"></span>Sobre o Projeto</h2><p class="desc">{{ project.description }}</p>
          <div v-if="p.publicos.value.length" class="t2-quem"><b>Atende:</b><ul role="list"><li v-for="t in p.publicos.value" :key="t">{{ t }}</li></ul></div>
        </section>
        <section v-if="project.mission" class="t2-card t2-missao"><blockquote>{{ project.mission }}</blockquote></section>
        <section v-if="project.needs" class="t2-card"><h2><span class="barra"></span>Como Ajudar</h2><p class="desc">{{ project.needs }}</p><a v-if="p.zap.value" :href="p.zap.value" target="_blank" rel="noopener noreferrer" class="t2-btn t2-btn-ac">Entrar em contato</a></section>
        <section v-if="p.galeria.value.length" class="t2-card"><h2><span class="barra"></span>Galeria de Fotos</h2><GaleriaProjeto :fotos="p.galeria.value" :nome="project.name" /></section>
      </div>

      <aside class="t2-col t2-lado">
        <section id="contato" class="t2-card t2-contato">
          <h2 class="t2-card-topo">Contato</h2>
          <ul role="list">
            <li v-if="p.tel.value"><a :href="`tel:${p.tel.value}`"><span class="ic"><PhPhone :size="22" weight="duotone" aria-hidden="true" /></span><span><small>Telefone</small><b class="num">{{ project.phone }}</b></span></a></li>
            <li v-if="project.email"><a :href="`mailto:${project.email}`"><span class="ic"><PhEnvelopeSimple :size="22" weight="duotone" aria-hidden="true" /></span><span><small>E-mail</small><b>{{ project.email }}</b></span></a></li>
            <li v-if="p.site.value"><a :href="p.site.value" target="_blank" rel="noopener noreferrer"><span class="ic"><PhGlobe :size="22" weight="duotone" aria-hidden="true" /></span><span><small>Site</small><b>{{ hostDe(p.site.value) }}</b></span></a></li>
            <li v-if="p.instagram.value"><a :href="p.instagram.value" target="_blank" rel="noopener noreferrer"><span class="ic"><PhInstagramLogo :size="22" weight="duotone" aria-hidden="true" /></span><span><small>Instagram</small><b>Ver perfil</b></span></a></li>
            <li v-if="p.facebook.value"><a :href="p.facebook.value" target="_blank" rel="noopener noreferrer"><span class="ic"><PhFacebookLogo :size="22" weight="duotone" aria-hidden="true" /></span><span><small>Facebook</small><b>Ver página</b></span></a></li>
          </ul>
          <a v-if="p.zap.value" :href="p.zap.value" target="_blank" rel="noopener noreferrer" class="t2-btn t2-btn-ac bloco"><PhWhatsappLogo :size="22" weight="fill" aria-hidden="true" />Falar pelo WhatsApp</a>
        </section>

        <section class="t2-card t2-mapa-card">
          <h2><span class="barra"></span>Localização</h2>
          <div v-if="p.temCoord.value" class="t2-mapa"><MapaLocal :lat="project.lat!" :lng="project.lng!" :area="project.area" :rotulo="`Mapa com a localização de ${project.name}`" /></div>
          <address>
            <p v-if="project.address"><PhMapPin :size="18" weight="fill" aria-hidden="true" />{{ project.address }}</p>
            <p v-if="project.district"><PhMapPin :size="18" weight="fill" aria-hidden="true" />{{ project.district }}</p>
            <p v-if="p.cidade.value"><PhMapPin :size="18" weight="fill" aria-hidden="true" />{{ p.cidade.value }}</p>
            <p v-if="project.zip"><PhMapPin :size="18" weight="fill" aria-hidden="true" />CEP <span class="num">{{ project.zip }}</span></p>
          </address>
          <a v-if="p.rota.value" :href="p.rota.value" target="_blank" rel="noopener noreferrer" class="t2-btn t2-btn-escuro bloco">Ver no Google Maps<PhArrowUpRight :size="18" weight="bold" aria-hidden="true" /></a>
        </section>

        <section v-if="project.hours" class="t2-card"><h2><span class="barra"></span>Horários de Atendimento</h2><p class="horas"><PhClock :size="24" weight="duotone" aria-hidden="true" /><span class="pre">{{ project.hours }}</span></p></section>

        <section v-if="project.area" class="t2-card t2-area">
          <component :is="areaDe(project.area).icone" :size="36" weight="duotone" aria-hidden="true" />
          <div><small>Área de atuação</small><b>{{ project.area }}</b></div>
        </section>
      </aside>
    </main>

    <section v-if="p.zap.value || p.rota.value" class="t2-barra">
      <div class="t2-wrap t2-barra-in">
        <div><h2>Quer fazer parte desta iniciativa?</h2><p>Entre em contato e saiba como contribuir com {{ project.name }}.</p></div>
        <div class="t2-barra-acoes">
          <a v-if="p.zap.value" :href="p.zap.value" target="_blank" rel="noopener noreferrer" class="t2-btn t2-btn-claro">WhatsApp</a>
          <a v-if="p.rota.value" :href="p.rota.value" target="_blank" rel="noopener noreferrer" class="t2-btn t2-btn-vidro">Localização</a>
        </div>
      </div>
    </section>

    <footer class="t2-rod"><div class="t2-wrap t2-rod-in"><p><b>{{ project.name }}</b><template v-if="project.area"> · {{ project.area }}</template></p><p>Esta página faz parte do <RouterLink to="/">Mirante Social</RouterLink></p></div></footer>
  </div>
</template>

<style scoped>
.t2 { background: var(--bruma); min-height: 100dvh; color: var(--tinta); }
.t2-wrap { width: min(1240px, 100% - 2 * clamp(20px, 4vw, 56px)); margin-inline: auto; }
.t2-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 48px; padding: 0 22px; border-radius: 999px; font-weight: 700; text-decoration: none; border: 1.5px solid transparent; transition: transform var(--t-1) var(--ease), box-shadow var(--t-2); }
.t2-btn.g { min-height: 56px; padding: 0 28px; } .t2-btn.bloco { width: 100%; } .t2-btn:hover { box-shadow: 0 10px 24px -12px rgba(0, 0, 0, .6); } .t2-btn:active { transform: scale(.97); }
.t2-btn-ac { background: var(--ac); color: var(--ac-sobre); } .t2-btn-claro { background: #fff; color: var(--serra); }
.t2-btn-vidro { background: rgba(255, 255, 255, .16); border-color: rgba(255, 255, 255, .6); color: #fff; backdrop-filter: blur(6px); }
.t2-btn-escuro { background: var(--serra); color: #fff; }
.t2-cab { position: relative; color: #fff; isolation: isolate; background: linear-gradient(160deg, var(--ac), var(--ac-escuro)); overflow: hidden; }
.t2-cab-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; z-index: -2; }
.t2-cab-fundo { position: absolute; inset: 0; z-index: -1; background: linear-gradient(180deg, rgba(8, 20, 18, .4), rgba(8, 20, 18, .85)); }
.t2-nav { display: flex; justify-content: space-between; align-items: center; padding-block: 16px; }
.t2-marca { display: inline-flex; gap: 10px; align-items: center; text-decoration: none; font-family: var(--f-titulo); font-weight: 700; }
.t2-cab-in { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 32px; align-items: end; padding-block: clamp(48px, 9vw, 120px) clamp(36px, 5vw, 64px); }
.t2-cab-txt { display: grid; gap: 18px; justify-items: start; max-width: 62ch; }
.t2-selo { padding: 6px 14px; border-radius: 999px; background: var(--ac); color: var(--ac-sobre); font-weight: 800; font-size: .85rem; }
.t2-cab h1 { font-size: clamp(2.2rem, 1.2rem + 4.6vw, 4.8rem); line-height: 1; letter-spacing: -.035em; overflow-wrap: anywhere; text-shadow: 0 2px 24px rgba(0, 0, 0, .35); }
.t2-cab-txt > p { font-size: clamp(1.05rem, 1rem + .4vw, 1.3rem); color: #F1F4EE; overflow-wrap: anywhere; }
.t2-chips { display: flex; gap: 8px; flex-wrap: wrap; padding: 0; } .t2-chips li { display: inline-flex; align-items: center; gap: 6px; padding: 6px 14px; border-radius: 999px; background: rgba(255, 255, 255, .16); border: 1px solid rgba(255, 255, 255, .28); font-weight: 650; font-size: .92rem; }
.t2-cab-acoes { display: grid; gap: 10px; }
.t2-corpo { display: grid; grid-template-columns: minmax(0, 1.55fr) minmax(0, 1fr); gap: clamp(16px, 2.4vw, 32px); padding-block: clamp(24px, 4vw, 56px); align-items: start; }
.t2-col { display: grid; gap: clamp(16px, 2vw, 24px); }
.t2-card { background: var(--papel); border: 1px solid var(--linha); border-radius: var(--r-l); padding: clamp(20px, 3vw, 32px); display: grid; gap: 16px; box-shadow: var(--sombra-1); align-content: start; justify-items: start; }
.t2-card h2 { font-size: 1.45rem; display: flex; align-items: center; gap: 12px; color: var(--ac-tinta); } .barra { width: 6px; height: 1.3em; border-radius: 6px; background: var(--ac); }
.desc { white-space: pre-line; font-size: 1.08rem; overflow-wrap: anywhere; } .pre { white-space: pre-line; }
.t2-quem { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; } .t2-quem ul { display: flex; gap: 8px; flex-wrap: wrap; padding: 0; } .t2-quem li { padding: 4px 14px; border-radius: 999px; background: var(--ac-palido); border: 1px solid var(--ac-claro); color: var(--ac-tinta); font-weight: 700; }
.t2-missao { background: var(--ac-palido); border-color: var(--ac-claro); } .t2-missao blockquote { font-family: var(--f-titulo); font-size: clamp(1.3rem, 1.1rem + .8vw, 1.8rem); font-weight: 600; line-height: 1.25; overflow-wrap: anywhere; }
.t2-lado { position: sticky; top: 16px; }
.t2-contato { padding: 0 0 20px; overflow: hidden; width: 100%; justify-items: stretch; scroll-margin-top: 16px; }
.t2-card-topo { background: var(--ac); color: var(--ac-sobre) !important; padding: 16px 24px; }
.t2-contato ul { display: grid; padding: 0 12px; } .t2-contato li a { display: flex; gap: 14px; align-items: center; padding: 10px 12px; min-height: 56px; border-radius: var(--r-s); text-decoration: none; overflow-wrap: anywhere; } .t2-contato li a:hover { background: var(--ac-palido); }
.t2-contato .ic { width: 44px; height: 44px; border-radius: 12px; background: var(--ac-palido); color: var(--ac-tinta); display: grid; place-items: center; flex: none; }
.t2-contato small { display: block; font-size: .78rem; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: var(--tinta-2); } .t2-contato b { font-weight: 700; }
.t2-contato .t2-btn { margin: 4px 20px 0; width: calc(100% - 40px); }
.t2-mapa-card { width: 100%; justify-items: stretch; } .t2-mapa { height: 240px; border-radius: var(--r-m); overflow: hidden; border: 1px solid var(--linha); }
address { font-style: normal; display: grid; gap: 6px; } address p { display: flex; gap: 8px; align-items: flex-start; overflow-wrap: anywhere; } address svg { color: var(--ac-tinta); margin-top: 3px; flex: none; }
.horas { display: flex; gap: 12px; align-items: flex-start; padding: 14px 16px; border-radius: var(--r-m); background: var(--ac-palido); font-weight: 600; overflow-wrap: anywhere; } .horas svg { color: var(--ac-tinta); flex: none; }
.t2-area { background: var(--ac); color: var(--ac-sobre); border-color: transparent; grid-auto-flow: column; justify-content: start; align-items: center; gap: 16px; } .t2-area small { display: block; font-size: .78rem; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; opacity: .85; } .t2-area b { font-family: var(--f-titulo); font-size: 1.4rem; }
.t2-barra { background: var(--ac-escuro); color: #fff; padding-block: clamp(28px, 5vw, 56px); } .t2-barra-in { display: flex; justify-content: space-between; align-items: center; gap: 24px; flex-wrap: wrap; } .t2-barra h2 { font-size: clamp(1.4rem, 1.1rem + 1.2vw, 2rem); margin-bottom: 6px; } .t2-barra p { color: rgba(255, 255, 255, .85); } .t2-barra-acoes { display: flex; gap: 12px; flex-wrap: wrap; }
.t2-rod { background: var(--ac-escuro); color: rgba(255, 255, 255, .85); border-top: 1px solid rgba(255, 255, 255, .15); padding-block: 22px; font-size: .95rem; } .t2-rod-in { display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; } .t2-rod a { color: #fff; font-weight: 700; }
@media (max-width: 899px) { .t2-corpo { grid-template-columns: minmax(0, 1fr); } .t2-lado { position: static; } .t2-cab-in { grid-template-columns: minmax(0, 1fr); } .t2-cab-acoes .t2-btn { width: 100%; } }
</style>
