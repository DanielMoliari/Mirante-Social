<script setup lang="ts">
import type { ProjetoApi } from '@/types/projeto'
import { computed, ref, watch, nextTick, onBeforeUnmount } from 'vue'
import { RouterLink } from 'vue-router'
import { PhMapPin, PhPhone, PhGlobe, PhInstagramLogo, PhFacebookLogo, PhClock, PhWhatsappLogo, PhArrowUpRight, PhSparkle, PhQuotes, PhNavigationArrow, PhBuildings } from '@phosphor-icons/vue'
import UiDialogo from '@/components/ui/UiDialogo.vue'
import UiButton from '@/components/ui/UiButton.vue'
import AreaSelo from '@/components/AreaSelo.vue'
import { areaDe } from '@/data/areas'
import { listaDePublicos, imagemUrl, urlSegura, hostDe, zapLink, rotaLink } from '@/utils/texto'
import { carregarLeaflet, TILES, ATRIBUICAO } from '@/utils/leaflet'
import { criarPin } from '@/utils/pin'
import { ServicePersonalizedPage } from '@/Services/ServicePersonalizedPage'

const props = defineProps<{ modelValue: boolean; project: ProjetoApi | null }>()
const emit = defineEmits<{ 'update:modelValue': [boolean] }>()

const aba = ref<'sobre' | 'local' | 'contato'>('sobre')
const abas = [['sobre', 'Sobre'], ['local', 'Localização'], ['contato', 'Contato']] as const
const mapaEl = ref<HTMLElement | null>(null)
let mapa: import('leaflet').Map | null = null

const p = computed(() => props.project)
const area = computed(() => areaDe(p.value?.activity_area))
const publicos = computed(() => listaDePublicos(p.value?.target_audiences))
const foto = computed(() => imagemUrl(p.value?.image_path))
const fotoFalhou = ref(false)
const site = computed(() => urlSegura(p.value?.website_url))
const instagram = computed(() => urlSegura(p.value?.instagram_url))
const facebook = computed(() => urlSegura(p.value?.facebook_url))
const zap = computed(() => zapLink(p.value?.phone, `Olá! Vi o projeto ${p.value?.name} no Mirante Social e tenho interesse.`))
const rota = computed(() => (p.value ? rotaLink(p.value) : null))
const tel = computed(() => (p.value?.phone ?? '').replace(/[^\d+]/g, ''))
const temCoordenada = computed(() => !!(p.value?.lat && p.value?.lng))

// A lista já traz o endereço da página própria (personalized_slug). Com a API antiga, consulta uma vez.
const slug = ref<string | null>(null)
watch(() => props.project, async novo => {
  slug.value = null
  aba.value = 'sobre'
  fotoFalhou.value = false
  destruirMapa()
  if (!novo) return
  if ('personalized_slug' in novo) { slug.value = novo.personalized_slug ?? null; return }
  try {
    const s = await new ServicePersonalizedPage().getSlugByProjectId(novo.id)
    if (props.project?.id === novo.id) slug.value = s || null
  } catch { /* sem página própria */ }
}, { immediate: true })
const paginaUrl = computed(() => (slug.value ? `/personalizedPages/${slug.value}` : null))

function destruirMapa() { mapa?.remove(); mapa = null }
async function iniciarMapa() {
  await nextTick()
  if (!mapaEl.value || !temCoordenada.value) return
  const L = await carregarLeaflet()
  destruirMapa()
  const proj = p.value
  if (!proj) return
  const c: [number, number] = [Number(proj.lat), Number(proj.lng)]
  mapa = L.map(mapaEl.value, { scrollWheelZoom: false, attributionControl: true }).setView(c, 15)
  L.tileLayer(TILES, { attribution: ATRIBUICAO, maxZoom: 19 }).addTo(mapa)
  L.marker(c, { icon: L.divIcon({ className: 'pin-wrap', html: criarPin(proj.activity_area, true), iconSize: [40, 52], iconAnchor: [20, 52] }) }).addTo(mapa)
  setTimeout(() => mapa?.invalidateSize(), 120)
}
async function escolher(a: typeof aba.value) {
  aba.value = a
  if (a === 'local') await iniciarMapa()
}
function aoFechar() { emit('update:modelValue', false) }
onBeforeUnmount(destruirMapa)
watch(() => props.modelValue, v => { if (!v) setTimeout(destruirMapa, 200) })

function teclarAbas(e: KeyboardEvent) {
  const i = abas.findIndex(a => a[0] === aba.value)
  const ir = e.key === 'ArrowRight' ? (i + 1) % abas.length : e.key === 'ArrowLeft' ? (i + abas.length - 1) % abas.length : -1
  if (ir < 0) return
  e.preventDefault()
  escolher(abas[ir][0]).then(() => document.getElementById('tab-' + abas[ir][0])?.focus())
}
</script>

<template>
  <UiDialogo :model-value="modelValue" :titulo="p?.name ?? 'Projeto'" tamanho="g" sem-cabecalho @update:model-value="aoFechar">
    <style v-html="''" />
    <div v-if="p" class="det">
      <div class="det-capa" :style="{ '--fundo': area.fundo, '--cor': area.cor }">
        <img v-if="foto && !fotoFalhou" :src="foto" :alt="`Foto do projeto ${p.name}`" width="880" height="420" @error="fotoFalhou = true" />
        <PhBuildings v-else :size="72" weight="duotone" class="det-capa-ic" aria-hidden="true" />
        <div class="det-capa-sombra" aria-hidden="true"></div>
        <div class="det-capa-txt">
          <AreaSelo :area="p.activity_area" />
          <h2 class="det-nome" data-foco-inicial tabindex="-1">{{ p.name }}</h2>
        </div>
      </div>

      <div class="det-abas" role="tablist" aria-label="Seções do projeto" @keydown="teclarAbas">
        <button v-for="[k, nome] in abas" :id="`tab-${k}`" :key="k" type="button" role="tab" class="det-aba" :class="{ on: aba === k }" :aria-selected="aba === k" :aria-controls="`pn-${k}`" :tabindex="aba === k ? 0 : -1" @click="escolher(k)">{{ nome }}</button>
      </div>

      <section v-show="aba === 'sobre'" id="pn-sobre" role="tabpanel" aria-labelledby="tab-sobre" class="det-pn">
        <p class="det-desc">{{ p.description }}</p>
        <blockquote v-if="p.mission" class="det-missao"><PhQuotes :size="26" weight="fill" aria-hidden="true" />{{ p.mission }}</blockquote>
        <dl class="det-fatos">
          <div><dt>Área de atuação</dt><dd>{{ p.activity_area || 'Não informado' }}</dd></div>
          <div><dt>Público-alvo</dt><dd><template v-if="publicos.length"><span v-for="x in publicos" :key="x" class="chip peq">{{ x }}</span></template><template v-else>Não informado</template></dd></div>
          <div v-if="p.operating_hours"><dt>Funcionamento</dt><dd class="pre"><PhClock :size="18" aria-hidden="true" />{{ p.operating_hours }}</dd></div>
        </dl>
        <RouterLink v-if="paginaUrl" :to="paginaUrl" class="det-pagina" @click="aoFechar">
          <span class="det-pagina-ic"><PhSparkle :size="22" weight="fill" aria-hidden="true" /></span>
          <span><b>Página própria do projeto</b><small>Veja a página completa, com fotos e contatos</small></span>
          <PhArrowUpRight :size="22" weight="bold" aria-hidden="true" />
        </RouterLink>
      </section>

      <section v-show="aba === 'local'" id="pn-local" role="tabpanel" aria-labelledby="tab-local" class="det-pn">
        <dl class="det-grade">
          <div><dt>Endereço</dt><dd>{{ p.address || 'Não informado' }}</dd></div>
          <div><dt>Bairro</dt><dd>{{ p.district || 'Não informado' }}</dd></div>
          <div><dt>Cidade / UF</dt><dd>{{ [p.city, p.state].filter(Boolean).join(' / ') || 'Não informado' }}</dd></div>
          <div><dt>CEP</dt><dd class="num">{{ p.zip_code || 'Não informado' }}</dd></div>
        </dl>
        <div v-if="temCoordenada" ref="mapaEl" class="det-mapa mapa-marca" role="region" :aria-label="`Mapa com a localização de ${p.name}`"></div>
        <p v-else class="det-sem-mapa"><PhMapPin :size="22" weight="duotone" aria-hidden="true" />A pessoa responsável ainda não marcou este local no mapa.</p>
        <UiButton v-if="rota" :href="rota" variante="claro"><PhNavigationArrow :size="20" weight="fill" aria-hidden="true" />Como chegar<span class="sr-only"> (abre o Google Maps)</span></UiButton>
      </section>

      <section v-show="aba === 'contato'" id="pn-contato" role="tabpanel" aria-labelledby="tab-contato" class="det-pn">
        <ul class="det-contatos" role="list">
          <li><span class="ic"><PhPhone :size="22" weight="duotone" aria-hidden="true" /></span><div><small>Telefone</small><a v-if="tel" :href="`tel:${tel}`" class="num">{{ p.phone }}</a><span v-else class="vazio">Não informado</span></div></li>
          <li><span class="ic"><PhGlobe :size="22" weight="duotone" aria-hidden="true" /></span><div><small>Site</small><a v-if="site" :href="site" target="_blank" rel="noopener noreferrer">{{ hostDe(site) }}</a><span v-else class="vazio">Não informado</span></div></li>
          <li v-if="instagram"><span class="ic"><PhInstagramLogo :size="22" weight="duotone" aria-hidden="true" /></span><div><small>Instagram</small><a :href="instagram" target="_blank" rel="noopener noreferrer">{{ hostDe(instagram) }}</a></div></li>
          <li v-if="facebook"><span class="ic"><PhFacebookLogo :size="22" weight="duotone" aria-hidden="true" /></span><div><small>Facebook</small><a :href="facebook" target="_blank" rel="noopener noreferrer">{{ hostDe(facebook) }}</a></div></li>
        </ul>
        <UiButton v-if="zap" :href="zap" variante="primario"><PhWhatsappLogo :size="22" weight="fill" aria-hidden="true" />Chamar no WhatsApp<span class="sr-only"> (abre em outra aba)</span></UiButton>
        <RouterLink v-if="paginaUrl" :to="paginaUrl" class="det-pagina" @click="aoFechar">
          <span class="det-pagina-ic"><PhSparkle :size="22" weight="fill" aria-hidden="true" /></span>
          <span><b>Página própria do projeto</b><small>Veja a página completa</small></span>
          <PhArrowUpRight :size="22" weight="bold" aria-hidden="true" />
        </RouterLink>
      </section>
    </div>
    <template #rodape><UiButton variante="claro" @click="aoFechar">Fechar</UiButton></template>
  </UiDialogo>
</template>

<style>
.det-mapa .pin-wrap, .pin-wrap { background: none; border: 0; }
</style>
<style scoped>
.det-capa { position: relative; aspect-ratio: 880 / 360; min-height: 220px; max-height: 380px; display: grid; place-items: center; background: repeating-radial-gradient(circle at 30% 40%, transparent 0 18px, color-mix(in srgb, var(--cor) 18%, transparent) 18px 19px), var(--fundo); overflow: hidden; }
.det-capa img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.det-capa-ic { color: var(--cor); }
.det-capa-sombra { position: absolute; inset: 0; background: linear-gradient(180deg, transparent 35%, rgba(8, 28, 24, .82)); }
.det-capa-txt { position: absolute; left: 0; right: 0; bottom: 0; padding: 20px clamp(20px, 4vw, 32px) 22px; display: grid; gap: 10px; justify-items: start; color: #fff; }
.det-capa:not(:has(img)) .det-capa-sombra { background: none; }
.det-capa:not(:has(img)) .det-capa-txt { color: var(--serra); }
.det-nome { font-size: clamp(1.6rem, 1.2rem + 1.6vw, 2.5rem); outline: none; overflow-wrap: anywhere; text-shadow: 0 1px 14px rgba(0,0,0,.25); }
.det-abas { display: flex; gap: 4px; padding: 10px clamp(12px, 3vw, 24px) 0; border-bottom: 1px solid var(--linha); position: sticky; top: 0; background: var(--papel); z-index: 2; overflow-x: auto; scrollbar-width: none; }
.det-aba { min-height: 48px; padding: 0 18px; font-weight: 700; color: var(--tinta-2); border-radius: 12px 12px 0 0; position: relative; white-space: nowrap; transition: color var(--t-1), background var(--t-1); }
.det-aba:hover { color: var(--serra); background: var(--bruma); }
.det-aba.on { color: var(--serra); }
.det-aba.on::after { content: ''; position: absolute; left: 12px; right: 12px; bottom: -1px; height: 4px; border-radius: 4px 4px 0 0; background: var(--ipe); }
.det-pn { padding: clamp(20px, 3vw, 30px) clamp(20px, 4vw, 32px) 28px; display: grid; gap: 22px; justify-items: start; animation: entra var(--t-2) var(--ease); }
@keyframes entra { from { opacity: 0; transform: translateY(8px); } }
.det-desc { white-space: pre-line; overflow-wrap: anywhere; max-width: 64ch; font-size: 1.0625rem; }
.det-missao { display: flex; gap: 12px; padding: 16px 18px; background: var(--ipe-3); border-radius: var(--r-m); border-left: 5px solid var(--ipe); font-family: var(--f-titulo); font-size: 1.2rem; line-height: 1.3; font-weight: 600; max-width: 64ch; }
.det-missao svg { flex: none; color: #7A4F00; }
.det-fatos, .det-grade { display: grid; gap: 16px 28px; width: 100%; margin: 0; }
.det-fatos { grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); }
.det-grade { grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); }
.det-fatos dt, .det-grade dt { font-size: .8125rem; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: var(--tinta-2); margin-bottom: 4px; }
.det-fatos dd, .det-grade dd { margin: 0; font-weight: 600; display: flex; gap: 8px; flex-wrap: wrap; align-items: center; overflow-wrap: anywhere; }
.pre { white-space: pre-line; }
.chip.peq { min-height: 36px; padding: 0 14px; font-size: .9rem; background: var(--bruma); }
.det-pagina { display: flex; align-items: center; gap: 14px; width: 100%; padding: 14px 18px; border-radius: var(--r-m); background: var(--serra); color: var(--sobre-escuro); text-decoration: none; transition: transform var(--t-2) var(--ease), box-shadow var(--t-2); }
.det-pagina:hover { transform: translateY(-2px); box-shadow: var(--sombra-2); }
.det-pagina:active { transform: scale(.99); }
.det-pagina > span:nth-child(2) { flex: 1; display: grid; gap: 2px; }
.det-pagina small { color: var(--sobre-escuro-2); font-size: .9rem; }
.det-pagina-ic { width: 44px; height: 44px; border-radius: 12px; display: grid; place-items: center; background: var(--ipe); color: var(--serra); flex: none; }
.det-mapa { width: 100%; height: clamp(240px, 38vh, 380px); border-radius: var(--r-m); overflow: hidden; border: 1px solid var(--linha); isolation: isolate; }
.det-sem-mapa { display: flex; gap: 10px; align-items: center; padding: 14px 16px; background: var(--bruma); border-radius: var(--r-m); color: var(--tinta-2); width: 100%; }
.det-contatos { display: grid; gap: 14px; width: 100%; padding: 0; }
.det-contatos li { display: flex; gap: 14px; align-items: center; }
.det-contatos .ic { width: 48px; height: 48px; border-radius: 14px; display: grid; place-items: center; background: var(--bruma-2); color: var(--mata); flex: none; }
.det-contatos small { display: block; font-size: .8125rem; font-weight: 800; letter-spacing: .08em; text-transform: uppercase; color: var(--tinta-2); }
.det-contatos a { font-weight: 700; font-size: 1.1rem; overflow-wrap: anywhere; text-decoration-color: var(--ipe); text-decoration-thickness: 2px; }
.vazio { color: var(--tinta-2); }
</style>
