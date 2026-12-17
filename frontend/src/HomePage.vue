<script setup lang="ts">
import type { ProjetoApi } from '@/types/projeto'
import { ref, onMounted, computed } from 'vue'
import { RouterLink } from 'vue-router'
import { PhMagnifyingGlass, PhArrowRight, PhWarningCircle, PhX } from '@phosphor-icons/vue'
import { PresenterSocialProject } from '@/Presenters/PresenterSocialProject'
import ProjectDetailsModal from '@/ProjectDetailsModal.vue'
import SerraHorizonte from '@/components/ui/SerraHorizonte.vue'
import BuscaBairro from '@/components/BuscaBairro.vue'
import MapaCidade from '@/components/MapaCidade.vue'
import AreaSelo from '@/components/AreaSelo.vue'
import CartaoProjeto from '@/components/CartaoProjeto.vue'
import MarcoZero from '@/components/MarcoZero.vue'
import UiButton from '@/components/ui/UiButton.vue'
import { AREAS, TODAS, PUBLICOS } from '@/data/areas'
import { normalizar, listaDePublicos } from '@/utils/texto'
import { projetosPerto, type Bairro } from '@/utils/cidade'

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

// ---- o mapa responde à pergunta: quem ajuda neste bairro? ----
const bairro = ref<Bairro | null>(null)
const perto = computed(() => (bairro.value ? projetosPerto(bairro.value, projetos.value) : []))
const vitrine = ref<HTMLElement | null>(null)
function procurarNaLista(termo: string) { limpar(); busca.value = termo; vitrine.value?.scrollIntoView() }

const detalhesAbertos = ref(false)
const selecionado = ref<ProjetoApi | null>(null)
function abrir(p: ProjetoApi) { selecionado.value = p; detalhesAbertos.value = true }
</script>

<template>
  <div class="inicio">
    <!-- ───────── A pergunta e o mapa que responde ───────── -->
    <section class="hero" aria-labelledby="titulo-hero">
      <div class="hero-mapa"><MapaCidade :projetos="projetos" :foco="bairro" :carregando="carregando" @abrir="abrir" @foco="bairro = $event" /></div>
      <div class="cont hero-grade">
        <div class="hero-txt">
          <h1 id="titulo-hero" class="t-grande"><span class="lin"><span>Quem ajuda</span></span> <span class="lin"><span>no seu bairro?</span></span></h1>
          <p class="lide entra" style="--e: 2">Aula, esporte, comida, saúde, cultura. Digite o bairro e veja os projetos sociais que funcionam perto de você.</p>
          <div class="entra hero-busca" style="--e: 3"><BuscaBairro :foco="bairro" @foco="bairro = $event" @sem-bairro="procurarNaLista" /></div>

          <div class="resposta" aria-live="polite">
            <div v-if="bairro && !carregando" :key="bairro.nome" class="resp">
              <template v-if="perto.length">
                <p class="resp-t"><b class="num">{{ perto.length }}</b> {{ perto.length === 1 ? 'projeto' : 'projetos' }} em {{ bairro.nome }} e por perto</p>
                <ul role="list" class="resp-l">
                  <li v-for="p in perto.slice(0, 3)" :key="p.id"><button type="button" @click="abrir(p)"><span>{{ p.name }}</span><AreaSelo :area="p.activity_area" :tamanho="14" /></button></li>
                </ul>
                <p v-if="perto.length > 3" class="resp-m">Os outros {{ perto.length - 3 }} estão no mapa.</p>
              </template>
              <template v-else>
                <p class="resp-t">Ainda não tem projeto cadastrado em {{ bairro.nome }}.</p>
                <p class="resp-m">Conhece algum? <RouterLink to="/createSocialProject">Coloque no mapa</RouterLink>. É de graça.</p>
              </template>
            </div>
            <p v-else-if="falhou" class="resp-m">Não conseguimos carregar os projetos agora. O mapa da cidade continua funcionando.</p>
            <p v-else-if="!carregando && !projetos.length" class="resp"><b class="resp-t">O mapa ainda está vazio.</b> <span class="resp-m">O site é novo e ninguém se cadastrou. Conhece um projeto? <RouterLink to="/createSocialProject">Coloque o primeiro</RouterLink>.</span></p>
            <div v-else class="hero-acoes entra" style="--e: 4">
              <RouterLink to="/map" class="hero-lk">Ver o mapa<PhArrowRight :size="18" weight="bold" aria-hidden="true" /></RouterLink>
              <RouterLink to="/createSocialProject" class="hero-lk">Cadastrar meu projeto<PhArrowRight :size="18" weight="bold" aria-hidden="true" /></RouterLink>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ───────── Vitrine ───────── -->
    <section id="projetos" ref="vitrine" class="vitrine cont" aria-labelledby="titulo-vitrine">
      <header class="vit-cab">
        <div>
          <h2 id="titulo-vitrine" class="t-secao" v-reveal>Todos os projetos</h2>
          <p class="vit-sub" v-reveal="1">Aqui ninguém paga para aparecer, nem para aparecer primeiro.</p>
        </div>
        <p v-if="!carregando && projetos.length" class="vit-conta num" role="status" aria-live="polite">
          <b>{{ filtrados.length }}</b> {{ filtrados.length === 1 ? 'projeto' : 'projetos' }}<template v-if="filtrando"> encontrados</template>
        </p>
      </header>

      <div v-if="projetos.length || carregando" class="filtros" role="search">
        <div class="busca">
          <PhMagnifyingGlass :size="22" aria-hidden="true" />
          <label class="sr-only" for="busca">Buscar projetos</label>
          <input id="busca" v-model="busca" class="input" type="search" placeholder="Nome, bairro ou assunto" autocomplete="off" enterkeyhint="search" />
        </div>
        <div class="grupo" role="group" aria-label="Área de atuação">
          <button type="button" class="chip" :aria-pressed="area === 'Todos'" @click="area = 'Todos'"><component :is="TODAS.icone" :size="18" weight="duotone" class="ic" aria-hidden="true" />Todos</button>
          <button v-for="a in AREAS" :key="a.nome" type="button" class="chip" :aria-pressed="area === a.nome" @click="area = area === a.nome ? 'Todos' : a.nome"><component :is="a.icone" :size="18" weight="duotone" class="ic" aria-hidden="true" />{{ a.nome }}</button>
        </div>
        <div class="grupo" role="group" aria-label="Para quem é">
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
        <p>Tente outra palavra ou tire algum filtro.</p>
        <UiButton variante="claro" @click="limpar">Limpar filtros</UiButton>
      </div>

      <div v-else class="grade">
        <CartaoProjeto v-for="(p, i) in filtrados" :key="p.id" v-reveal="(i % 4) + 1" :projeto="p" @abrir="abrir" />
      </div>
    </section>

    <!-- ───────── A vista ───────── -->
    <section class="vista" aria-labelledby="titulo-vista">
      <SerraHorizonte vivo nomes sol />
      <div class="cont vista-txt">
        <h2 id="titulo-vista" class="t-grande" v-reveal>A vista é de todo mundo.</h2>
        <p class="lide" v-reveal="1">Mirante é lugar público: quem sobe, seja quem for, vê a mesma cidade. Aqui é igual. Projeto grande e projeto pequeno entram no mapa do mesmo tamanho.</p>
      </div>
      <p class="vista-leg cont">Esta é a serra de verdade, desenhada a partir do relevo visto do Morro da Cruz.</p>
    </section>

    <!-- ───────── Chamada ───────── -->
    <section class="chamada" aria-labelledby="titulo-chamada">
      <div class="cont chamada-in">
        <div class="chamada-txt">
          <h2 id="titulo-chamada" class="t-secao" v-reveal>Você faz alguma coisa pelo seu bairro?</h2>
          <p class="lide" v-reveal="1">Não precisa ser ONG nem ter site. Conte o que vocês fazem, onde e como falar com vocês. São quatro etapas e é de graça.</p>
        </div>
        <div class="chamada-acoes" v-reveal="2">
          <UiButton to="/createSocialProject" tamanho="g">Cadastrar meu projeto<PhArrowRight :size="20" weight="bold" aria-hidden="true" /></UiButton>
          <RouterLink to="/about" class="chamada-link">Como funciona</RouterLink>
        </div>
      </div>
    </section>
  </div>

  <ProjectDetailsModal v-model="detalhesAbertos" :project="selecionado" />
</template>

<style scoped>
/* ----- a pergunta e o mapa ----- */
.hero { position: relative; isolation: isolate; min-height: clamp(620px, 100dvh - var(--cab), 900px); display: grid; align-items: center; }
.hero-mapa { position: absolute; inset: 0; z-index: -1; }
.hero-mapa::after { content: ''; position: absolute; inset: 0; pointer-events: none; background: linear-gradient(90deg, var(--bruma) 0, var(--bruma) calc((100% - var(--largura)) / 2 + min(480px, 33vw)), rgba(238, 244, 247, .72) calc((100% - var(--largura)) / 2 + min(570px, 40vw)), rgba(238, 244, 247, 0) calc((100% - var(--largura)) / 2 + min(720px, 52vw))); }
.hero-mapa :deep(.mc-cena) { z-index: 1; }
.hero-grade { pointer-events: none; padding-block: 36px; }
.hero-txt { display: grid; gap: 22px; justify-items: start; width: min(600px, 40vw); }
.hero-txt > * { pointer-events: auto; }
.lin { display: block; overflow: hidden; padding-bottom: .24em; margin-bottom: -.24em; width: max-content; max-width: 100%; }
.lin > span { display: inline-block; animation: sobe .9s var(--ease) both; } .lin + .lin > span { animation-delay: .09s; }
@keyframes sobe { from { transform: translateY(110%); } }
.entra { animation: entra .7s var(--ease) both; animation-delay: calc(var(--e) * 90ms + 60ms); }
@keyframes entra { from { opacity: 0; transform: translateY(14px); } }
.hero-busca { width: 100%; position: relative; z-index: 5; }
.resposta { width: 100%; min-height: 112px; }
.hero-acoes { display: flex; gap: 4px 26px; flex-wrap: wrap; }
.hero-lk { display: inline-flex; align-items: center; gap: 8px; min-height: 48px; font-weight: 750; text-decoration: none; background: linear-gradient(var(--ipe), var(--ipe)) 0 calc(100% - 9px) / 100% 3px no-repeat; }
.hero-lk svg { transition: transform var(--t-2) var(--ease); } .hero-lk:hover svg { transform: translateX(4px); }
.resp { animation: entra .4s var(--ease) both; display: grid; gap: 8px; }
.resp-t { font-weight: 750; font-size: 1.12rem; } .resp-m { color: var(--tinta-2); } .resp-m a { font-weight: 750; color: var(--mata); }
.resp-l { display: grid; gap: 6px; }
.resp-l button { width: 100%; min-height: 50px; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 6px 14px; border-radius: 14px; background: #fff; border: 1px solid var(--linha); text-align: left; font-weight: 700; transition: border-color var(--t-1), transform var(--t-1) var(--ease); }
.resp-l button:hover { border-color: var(--serra); } .resp-l button:active { transform: scale(.99); }
.resp-l button > span:first-child { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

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

.vit-sub { color: var(--tinta-2); margin-top: 8px; font-size: 1.12rem; }

/* ----- a vista ----- */
.vista { position: relative; overflow: hidden; isolation: isolate; margin-top: clamp(64px, 9vw, 140px); min-height: clamp(560px, 50vw, 980px); color: var(--serra); background: linear-gradient(180deg, var(--bruma) 0, #DCEAF1 34%, #FBE7B4 72%, #FFDB80 100%); }
.vista :deep(.serra-h) { z-index: -1; top: auto; height: min(86%, 46vw); min-height: 330px; }
.vista-txt { display: grid; gap: 20px; padding-top: clamp(24px, 4vw, 64px); }
.vista-txt .lide { max-width: 46ch; }
.vista-leg { position: absolute; left: 0; right: 0; bottom: 18px; color: var(--serra); font-weight: 600; font-size: .92rem; }

/* ----- chamada ----- */
.chamada { background: var(--ipe); color: var(--serra); margin-bottom: calc(-1 * clamp(56px, 8vw, 120px)); }
.chamada-in { display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 32px; align-items: end; padding-block: clamp(48px, 7vw, 104px); }
.chamada-txt { display: grid; gap: 16px; max-width: 44rem; } .chamada .lide { color: var(--serra); }
.chamada-acoes { display: flex; flex-wrap: wrap; gap: 10px 22px; align-items: center; }
.chamada-acoes :deep(.btn) { background: var(--serra); color: #fff; }
.chamada-link { font-weight: 750; display: inline-flex; min-height: 44px; align-items: center; text-decoration-thickness: 2px; }

@media (max-width: 959px) {
  .hero { display: flex; flex-direction: column; align-items: stretch; min-height: 0; }
  .hero-grade { order: 1; padding-block: 26px 22px; position: relative; z-index: 2; } .hero-txt { width: 100%; gap: 18px; }
  .hero-mapa { order: 2; position: relative; inset: auto; height: clamp(400px, 62dvh, 620px); z-index: 0; border-block: 1px solid var(--linha); }
  .hero-mapa::after { display: none; }
  .resposta { min-height: 0; }
  .resp-l button { flex-wrap: wrap; gap: 2px 12px; padding-block: 10px; } .resp-l button > span:first-child { width: 100%; }
  .chamada-in { grid-template-columns: minmax(0, 1fr); align-items: start; }
}
@media (min-width: 960px) { .lin { max-width: none; white-space: nowrap; } }
@media (max-width: 559px) {
  .chamada-acoes .btn { width: 100%; }
  .grupo { flex-wrap: nowrap; overflow-x: auto; margin-inline: calc(-1 * clamp(20px, 4vw, 72px)); padding-inline: clamp(20px, 4vw, 72px); scrollbar-width: none; padding-bottom: 4px; }
  .grupo::-webkit-scrollbar { display: none; }
}
@media (prefers-reduced-motion: reduce) { .lin > span, .entra, .resp { animation: none; } }
</style>
