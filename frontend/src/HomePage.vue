<script setup lang="ts">
import type { ProjetoApi } from '@/types/projeto'
import { ref, onMounted, computed } from 'vue'
import { RouterLink } from 'vue-router'
import { PhMagnifyingGlass, PhArrowRight, PhArrowDown, PhWarningCircle, PhX } from '@phosphor-icons/vue'
import { PresenterSocialProject } from '@/Presenters/PresenterSocialProject'
import ProjectDetailsModal from '@/ProjectDetailsModal.vue'
import CurvasDeNivel from '@/components/ui/CurvasDeNivel.vue'
import CartaoProjeto from '@/components/CartaoProjeto.vue'
import MarcoZero from '@/components/MarcoZero.vue'
import UiButton from '@/components/ui/UiButton.vue'
import { AREAS, TODAS, PUBLICOS } from '@/data/areas'
import { normalizar, listaDePublicos } from '@/utils/texto'

const presenter = new PresenterSocialProject()
const projetos = ref<ProjetoApi[]>([])
const carregando = ref(true)
const falhou = ref(false)
const busca = ref('')
const area = ref('Todos')
const publico = ref('')

async function carregar() {
  carregando.value = true; falhou.value = false
  try {
    const r = await presenter.GetAllProjects()
    if (r && Array.isArray(r.data)) projetos.value = r.data
    else falhou.value = true
  } catch { falhou.value = true }
  carregando.value = false
}
onMounted(carregar)

const filtrados = computed(() => {
  const termo = normalizar(busca.value.trim())
  return projetos.value.filter(p => {
    if (termo) {
      const campos = [p.name, p.description, p.activity_area, p.city, p.state, p.district].map(normalizar)
      const publicos = normalizar(listaDePublicos(p.target_audiences).join(' '))
      if (!campos.some(c => c.includes(termo)) && !publicos.includes(termo)) return false
    }
    if (area.value !== 'Todos' && normalizar(p.activity_area) !== normalizar(area.value)) return false
    if (publico.value && !listaDePublicos(p.target_audiences).map(normalizar).includes(normalizar(publico.value))) return false
    return true
  })
})
const filtrando = computed(() => !!busca.value.trim() || area.value !== 'Todos' || !!publico.value)
function limpar() { busca.value = ''; area.value = 'Todos'; publico.value = '' }

// ---- a carta do hero: cada projeto real vira um morro no relevo ----
const pontos = computed(() => {
  const com = projetos.value.filter(p => p.lat && p.lng)
  if (!com.length) return []
  const lats = com.map(p => Number(p.lat)), lngs = com.map(p => Number(p.lng))
  const [a, b] = [Math.min(...lats), Math.max(...lats)], [c, d] = [Math.min(...lngs), Math.max(...lngs)]
  const frac = (v: number, lo: number, hi: number) => (hi - lo < 1e-6 ? 0.5 : (v - lo) / (hi - lo))
  // A faixa de baixo da carta fica livre para a legenda: nenhum ponto cai sobre o texto.
  return com.map(p => ({ p, x: 0.14 + 0.72 * frac(Number(p.lng), c, d), y: 0.72 - 0.56 * frac(Number(p.lat), a, b) }))
})
const picos = computed<Array<[number, number, number]>>(() => pontos.value.map(q => [q.x, q.y, 0.85]))

const detalhesAbertos = ref(false)
const selecionado = ref<ProjetoApi | null>(null)
function abrir(p: ProjetoApi) { selecionado.value = p; detalhesAbertos.value = true }
</script>

<template>
  <div class="inicio">
    <!-- ───────── Hero ───────── -->
    <section class="hero" aria-labelledby="titulo-hero">
      <div class="hero-fundo" aria-hidden="true"><CurvasDeNivel :animado="false" :semente="2" /></div>
      <div class="cont hero-grade">
        <div class="hero-txt">
          <p class="sobretitulo" v-reveal="1">Nova Friburgo, RJ</p>
          <h1 id="titulo-hero" class="t-grande">
            <span class="lin"><span class="pal" style="--w:0">Os projetos</span> <span class="pal" style="--w:1">sociais</span></span>
            <span class="lin"><span class="pal" style="--w:2">de Nova</span> <span class="pal" style="--w:3">Friburgo,</span></span>
            <span class="lin"><span class="pal" style="--w:4">num</span> <span class="pal destaque" style="--w:5"><span>só mapa.</span></span></span>
          </h1>
          <p class="lide" v-reveal="3">Encontre quem está ajudando perto de você. Ou cadastre o seu projeto, de graça, para mais gente conhecer.</p>
          <div class="hero-acoes" v-reveal="4">
            <UiButton to="/map" tamanho="g">Ver o mapa<PhArrowRight :size="20" weight="bold" aria-hidden="true" /></UiButton>
            <UiButton to="/createSocialProject" variante="claro" tamanho="g">Cadastrar meu projeto</UiButton>
          </div>
          <a href="#projetos" class="hero-desce" v-reveal="5"><PhArrowDown :size="18" weight="bold" aria-hidden="true" />Ver a lista de projetos</a>
        </div>

        <!-- A carta: relevo vivo. Cada ponto é um projeto real; sem projetos, o anel tracejado marca onde o primeiro entra. -->
        <div class="carta escuro" v-reveal="2" role="group" aria-label="Carta de Nova Friburgo com os projetos cadastrados">
          <CurvasDeNivel tom="escuro" interativo :picos="picos" :semente="5" />
          <div class="carta-borda" aria-hidden="true"></div>
          <p class="carta-rot rot-a" aria-hidden="true">Nova Friburgo · RJ</p>
          <p class="carta-rot rot-b num" aria-hidden="true">22°16′S · 42°31′O</p>

          <template v-if="!carregando">
            <button v-for="q in pontos" :key="q.p.id" type="button" class="ponto" :style="{ left: q.x * 100 + '%', top: q.y * 100 + '%' }" :aria-label="`Abrir o projeto ${q.p.name}`" @click="abrir(q.p)">
              <span class="ponto-nome" aria-hidden="true">{{ q.p.name }}</span>
            </button>
            <div v-if="!projetos.length && !falhou" class="marco">
              <span class="marco-anel" aria-hidden="true"></span>
              <p class="marco-txt">Aqui entra o primeiro projeto</p>
            </div>
          </template>

          <p class="carta-leg">
            <template v-if="carregando">Lendo o mapa…</template>
            <template v-else-if="falhou">Não foi possível carregar os projetos agora.</template>
            <template v-else-if="!projetos.length">Ainda não há projetos cadastrados.</template>
            <template v-else><b class="num">{{ projetos.length }}</b> {{ projetos.length === 1 ? 'projeto' : 'projetos' }} no mapa. Toque num ponto.</template>
          </p>
        </div>
      </div>
    </section>

    <!-- ───────── Vitrine ───────── -->
    <section id="projetos" class="vitrine cont" aria-labelledby="titulo-vitrine">
      <header class="vit-cab">
        <div>
          <p class="sobretitulo" v-reveal>Vitrine</p>
          <h2 id="titulo-vitrine" class="t-secao" v-reveal="1">Projetos cadastrados</h2>
        </div>
        <p v-if="!carregando && projetos.length" class="vit-conta num" role="status" aria-live="polite">
          <b>{{ filtrados.length }}</b> {{ filtrados.length === 1 ? 'projeto' : 'projetos' }}<template v-if="filtrando"> encontrados</template>
        </p>
      </header>

      <div v-if="projetos.length || carregando" class="filtros" role="search">
        <div class="busca">
          <PhMagnifyingGlass :size="22" aria-hidden="true" />
          <label class="sr-only" for="busca">Buscar projetos</label>
          <input id="busca" v-model="busca" class="input" type="search" placeholder="Buscar projetos..." autocomplete="off" enterkeyhint="search" />
        </div>
        <div class="grupo" role="group" aria-label="Área de atuação">
          <button type="button" class="chip" :aria-pressed="area === 'Todos'" @click="area = 'Todos'"><component :is="TODAS.icone" :size="18" weight="duotone" class="ic" aria-hidden="true" />Todos</button>
          <button v-for="a in AREAS" :key="a.nome" type="button" class="chip" :aria-pressed="area === a.nome" @click="area = area === a.nome ? 'Todos' : a.nome"><component :is="a.icone" :size="18" weight="duotone" class="ic" aria-hidden="true" />{{ a.nome }}</button>
        </div>
        <div class="grupo" role="group" aria-label="Público-alvo">
          <span class="grupo-rot" aria-hidden="true">Para quem</span>
          <button v-for="q in PUBLICOS" :key="q.nome" type="button" class="chip" :aria-pressed="publico === q.nome" @click="publico = publico === q.nome ? '' : q.nome"><component :is="q.icone" :size="18" weight="duotone" class="ic" aria-hidden="true" />{{ q.nome }}</button>
          <button v-if="filtrando" type="button" class="chip limpa" @click="limpar"><PhX :size="16" weight="bold" aria-hidden="true" />Limpar filtros</button>
        </div>
      </div>

      <div v-if="carregando" class="grade" aria-busy="true" aria-label="Carregando projetos">
        <div v-for="i in 6" :key="i" class="esq-cart"><div class="esq esq-foto"></div><div class="esq" style="height:22px;width:40%"></div><div class="esq" style="height:28px"></div><div class="esq" style="height:48px"></div></div>
      </div>

      <div v-else-if="falhou" class="aviso-erro folha" role="alert">
        <PhWarningCircle :size="40" weight="duotone" aria-hidden="true" />
        <h3>Não foi possível carregar os projetos.</h3>
        <p>Confira sua internet e tente de novo.</p>
        <UiButton variante="claro" @click="carregar">Tentar de novo</UiButton>
      </div>

      <div v-else-if="!projetos.length" class="folha vazio"><MarcoZero /></div>

      <div v-else-if="!filtrados.length" class="folha vazio sem-achado">
        <h3>Nenhum projeto encontrado.</h3>
        <p>Tente outros filtros ou termos de busca.</p>
        <UiButton variante="claro" @click="limpar">Limpar filtros</UiButton>
      </div>

      <div v-else class="grade">
        <CartaoProjeto v-for="(p, i) in filtrados" :key="p.id" v-reveal="(i % 4) + 1" :projeto="p" @abrir="abrir" />
      </div>
    </section>

    <!-- ───────── Chamada ───────── -->
    <section class="chamada escuro cont" aria-labelledby="titulo-chamada">
      <div class="chamada-fundo" aria-hidden="true"><CurvasDeNivel tom="escuro" :animado="false" :semente="7" /></div>
      <div class="chamada-txt">
        <p class="sobretitulo ipe" v-reveal>Para quem faz</p>
        <h2 id="titulo-chamada" class="t-secao" v-reveal="1">Tem um projeto social em Nova Friburgo?</h2>
        <p class="lide" v-reveal="2">Coloque no mapa em quatro etapas. Cadastrar é gratuito.</p>
      </div>
      <div class="chamada-acoes" v-reveal="3">
        <UiButton to="/createSocialProject" variante="ipe" tamanho="g">Cadastrar meu projeto<PhArrowRight :size="20" weight="bold" aria-hidden="true" /></UiButton>
        <RouterLink to="/about" class="chamada-link">Como funciona</RouterLink>
      </div>
    </section>
  </div>

  <ProjectDetailsModal v-model="detalhesAbertos" :project="selecionado" />
</template>

<style scoped>
/* ----- hero ----- */
.hero { position: relative; overflow: hidden; isolation: isolate; padding-block: clamp(28px, 5vw, 72px) clamp(40px, 6vw, 88px); }
.hero-fundo { position: absolute; inset: 0; z-index: -1; -webkit-mask-image: linear-gradient(180deg, #000 55%, transparent); mask-image: linear-gradient(180deg, #000 55%, transparent); }
.hero-grade { display: grid; grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr); gap: clamp(28px, 5vw, 80px); align-items: center; }
.hero-txt { display: grid; gap: clamp(18px, 2.2vw, 28px); justify-items: start; }
.hero .t-grande { display: grid; gap: .04em; }
.lin { display: block; }
.pal { display: inline-block; opacity: 0; transform: translateY(.5em) rotate(1.5deg); animation: palavra .8s var(--ease) forwards; animation-delay: calc(120ms + var(--w) * 80ms); }
@keyframes palavra { to { opacity: 1; transform: none; } }
.destaque { position: relative; z-index: 0; }
.destaque span { background: linear-gradient(var(--ipe), var(--ipe)) 0 88% / 0% .34em no-repeat; animation: marca 1s var(--ease) .95s forwards; padding-inline: .06em; }
@keyframes marca { to { background-size: 100% .34em; } }
.hero-acoes { display: flex; gap: 12px; flex-wrap: wrap; }
.hero-desce { display: inline-flex; align-items: center; gap: 8px; font-weight: 700; text-decoration: none; color: var(--tinta-2); min-height: 44px; }
.hero-desce:hover { color: var(--serra); }
.hero-desce svg { animation: desce 1.8s var(--ease-io) infinite; }
@keyframes desce { 50% { transform: translateY(4px); } }

/* ----- carta ----- */
.carta { position: relative; height: clamp(340px, 56vh, 640px); border-radius: var(--r-xl); background: radial-gradient(120% 90% at 70% 10%, var(--serra-3), var(--serra) 62%); box-shadow: var(--sombra-3); overflow: hidden; isolation: isolate; touch-action: pan-y; }
.carta-borda { position: absolute; inset: 12px; border-radius: calc(var(--r-xl) - 10px); border: 1px solid rgba(241, 244, 238, .18); pointer-events: none; }
.carta-borda::before, .carta-borda::after { content: ''; position: absolute; width: 18px; height: 18px; border: 2px solid var(--ipe); }
.carta-borda::before { left: -1px; top: -1px; border-right: 0; border-bottom: 0; border-top-left-radius: 14px; }
.carta-borda::after { right: -1px; bottom: -1px; border-left: 0; border-top: 0; border-bottom-right-radius: 14px; }
.carta-rot { position: absolute; font-size: .78rem; letter-spacing: .14em; text-transform: uppercase; font-weight: 700; color: var(--sobre-escuro-2); }
.rot-a { left: 28px; top: 26px; } .rot-b { right: 28px; top: 26px; }
.carta-leg { position: absolute; left: 28px; right: 28px; bottom: 24px; color: var(--sobre-escuro); font-weight: 600; font-size: .98rem; display: inline-flex; gap: .4em; padding: 10px 14px; width: fit-content; max-width: calc(100% - 56px); background: rgba(14, 42, 37, .72); border-radius: 12px; backdrop-filter: blur(4px); }
.ponto { position: absolute; width: 44px; height: 44px; margin: -22px 0 0 -22px; border-radius: 50%; display: grid; place-items: center; z-index: 2; }
.ponto::before { content: ''; width: 16px; height: 16px; border-radius: 50%; background: var(--ipe); border: 3px solid var(--serra); box-shadow: 0 0 0 2px var(--ipe), 0 0 18px 4px rgba(242, 190, 26, .45); transition: transform var(--t-2) var(--ease); }
.ponto::after { content: ''; position: absolute; width: 16px; height: 16px; border-radius: 50%; border: 2px solid var(--ipe); animation: onda 2.8s ease-out infinite; }
.ponto:hover::before, .ponto:focus-visible::before { transform: scale(1.4); }
.ponto-nome { position: absolute; bottom: 100%; left: 50%; transform: translate(-50%, 6px); margin-bottom: 2px; padding: 6px 12px; background: var(--papel); color: var(--serra); font-weight: 700; font-size: .88rem; border-radius: 10px; white-space: nowrap; max-width: 240px; overflow: hidden; text-overflow: ellipsis; opacity: 0; pointer-events: none; transition: opacity var(--t-1), transform var(--t-2) var(--ease); box-shadow: var(--sombra-1); }
.ponto:hover .ponto-nome, .ponto:focus-visible .ponto-nome { opacity: 1; transform: translate(-50%, 0); }
@keyframes onda { from { transform: scale(1); opacity: .9; } to { transform: scale(3.4); opacity: 0; } }
.marco { position: absolute; left: 50%; top: 46%; transform: translate(-50%, -50%); display: grid; justify-items: center; gap: 14px; pointer-events: none; }
.marco-anel { width: 96px; height: 96px; border-radius: 50%; border: 3px dashed var(--ipe); animation: gira 24s linear infinite; position: relative; }
.marco-anel::after { content: ''; position: absolute; inset: 50%; width: 14px; height: 14px; margin: -7px; border-radius: 50%; background: var(--ipe); box-shadow: 0 0 24px 6px rgba(242, 190, 26, .5); animation: bate 2.2s var(--ease-io) infinite; }
@keyframes gira { to { transform: rotate(360deg); } }
@keyframes bate { 50% { transform: scale(1.5); } }
.marco-txt { font-family: var(--f-titulo); font-weight: 700; font-size: 1.35rem; color: var(--sobre-escuro); text-align: center; text-wrap: balance; max-width: 14ch; }

/* ----- vitrine ----- */
.vitrine { padding-top: clamp(24px, 4vw, 56px); scroll-margin-top: calc(var(--cab) + 8px); }
.vit-cab { display: flex; justify-content: space-between; align-items: end; gap: 16px; flex-wrap: wrap; margin-bottom: clamp(18px, 2.4vw, 32px); }
.vit-cab h2 { margin-top: 8px; }
.vit-conta { font-size: 1.05rem; color: var(--tinta-2); }
.vit-conta b { font-family: var(--f-titulo); font-size: 1.6rem; color: var(--serra); }
.filtros { display: grid; gap: 14px; margin-bottom: clamp(20px, 3vw, 36px); }
.busca { position: relative; max-width: 560px; }
.busca svg { position: absolute; left: 16px; top: 13px; color: var(--tinta-2); pointer-events: none; z-index: 1; }
.busca .input { padding-left: 50px; border-radius: 999px; min-height: 52px; }
.grupo { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
.grupo-rot { font-size: .8125rem; font-weight: 800; letter-spacing: .1em; text-transform: uppercase; color: var(--tinta-2); margin-right: 4px; }
.chip.limpa { border-style: dashed; }
.chip[aria-pressed=true] .ic { color: var(--ipe); }
.grade { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr)); gap: clamp(16px, 2vw, 28px); }
.esq-cart { display: grid; gap: 12px; padding-bottom: 20px; background: var(--papel); border-radius: var(--r-l); overflow: hidden; border: 1px solid var(--linha); }
.esq-cart > :not(.esq-foto) { margin-inline: 20px; }
.esq-foto { aspect-ratio: 4 / 3; border-radius: 0; }
.vazio { padding: 8px; }
.sem-achado { padding: 48px 20px; text-align: center; display: grid; gap: 12px; justify-items: center; }
.aviso-erro { padding: 48px 20px; display: grid; gap: 10px; justify-items: center; text-align: center; color: var(--erro); }
.aviso-erro h3 { color: var(--serra); } .aviso-erro p { color: var(--tinta-2); }

/* ----- chamada ----- */
.chamada { position: relative; margin-top: clamp(56px, 8vw, 120px); border-radius: var(--r-xl); background: var(--serra); color: var(--sobre-escuro); padding: clamp(32px, 6vw, 88px); display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 32px; align-items: end; overflow: hidden; isolation: isolate; }
.chamada-fundo { position: absolute; inset: 0; z-index: -1; opacity: .9; }
.chamada-txt { display: grid; gap: 16px; justify-items: start; max-width: 40rem; }
.chamada .lide { color: var(--sobre-escuro-2); }
.sobretitulo.ipe { color: var(--ipe); }
.chamada-acoes { display: grid; gap: 14px; justify-items: start; }
.chamada-link { color: var(--sobre-escuro); font-weight: 700; display: inline-flex; min-height: 44px; align-items: center; text-decoration-color: var(--ipe); text-decoration-thickness: 2px; }

@media (max-width: 959px) {
  .hero-grade { grid-template-columns: minmax(0, 1fr); }
  .carta { height: clamp(320px, 52vh, 460px); }
  .chamada { grid-template-columns: minmax(0, 1fr); align-items: start; }
}
@media (max-width: 559px) {
  .hero-acoes .btn { width: 100%; }
  .grupo { flex-wrap: nowrap; overflow-x: auto; margin-inline: calc(-1 * clamp(20px, 4vw, 72px)); padding-inline: clamp(20px, 4vw, 72px); scrollbar-width: none; padding-bottom: 4px; }
  .grupo::-webkit-scrollbar { display: none; }
  .rot-b { display: none; }
}
@media (prefers-reduced-motion: reduce) {
  .pal { opacity: 1; transform: none; animation: none; }
  .destaque span { background-size: 100% .34em; animation: none; }
  .ponto::after, .marco-anel, .marco-anel::after, .hero-desce svg { animation: none; }
}
</style>
