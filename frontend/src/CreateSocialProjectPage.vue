<script setup lang="ts">
import { ref, reactive, computed, onUnmounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { PhCheck, PhMapPin, PhArrowLeft, PhArrowRight, PhX, PhImages, PhPlus, PhMagnifyingGlass } from '@phosphor-icons/vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiCampo from '@/components/ui/UiCampo.vue'
import CampoImagem from '@/components/CampoImagem.vue'
import PreviaModelo from '@/components/PreviaModelo.vue'
import { PresenterSocialProject } from './Presenters/PresenterSocialProject'
import { AREAS, PUBLICOS, CENTRO } from '@/data/areas'
import { useForm, obrigatorio, tamanho } from '@/composables/useForm'
import { carregarLeaflet, TILES, ATRIBUICAO } from '@/utils/leaflet'
import { criarPin } from '@/utils/pin'
import { prepararImagem } from '@/utils/imagem'
import { toast } from '@/composables/useToast'

const router = useRouter()

interface FormProjeto {
  name: string; description: string; address: string; district: string
  city: string; state: string; zipCode: string; phone: string
  websiteUrl: string; visualColor: string; activityArea: string
  targetAudiences: string[]; image: File | null
  instagramUrl: string; facebookUrl: string; operatingHours: string; mission: string
}
const form = reactive<FormProjeto>({
  name: '', description: '', address: '', district: '',
  city: '', state: '', zipCode: '', phone: '',
  websiteUrl: '', visualColor: '#0B6670', activityArea: '',
  targetAudiences: [], image: null,
  instagramUrl: '', facebookUrl: '', operatingHours: '', mission: '',
})
const { erros, campo, validar } = useForm<FormProjeto>(form, {
  name: [obrigatorio('Escreva o nome do projeto')],
  description: [obrigatorio('Conte o que vocês fazem')],
  image: [obrigatorio('Escolha uma foto')],
  zipCode: [obrigatorio('Digite o CEP')],
  address: [obrigatorio('Digite o endereço')],
  city: [obrigatorio('Digite a cidade')],
  state: [obrigatorio('Digite a UF'), tamanho(2, 'São duas letras, como RJ')],
  phone: [obrigatorio('Digite um telefone para contato')],
  activityArea: [obrigatorio('Escolha o assunto principal')],
  targetAudiences: [obrigatorio('Escolha pelo menos um público')],
  visualColor: [obrigatorio('Escolha uma cor')],
})

// ---- etapas ----
const etapas = [
  { nome: 'O projeto', sub: 'Nome, o que fazem e foto', campos: ['name', 'description', 'image'] },
  { nome: 'Onde fica', sub: 'CEP, endereço e mapa', campos: ['zipCode', 'address', 'city', 'state'] },
  { nome: 'Contato', sub: 'Telefone, assunto e público', campos: ['phone', 'activityArea', 'targetAudiences'] },
  { nome: 'Página', sub: 'Só se você quiser', campos: ['visualColor'] },
] as const
const etapa = ref(0)
const ultima = computed(() => etapa.value === etapas.length - 1)
const progresso = computed(() => etapa.value / (etapas.length - 1))
const enviando = ref(false)

async function avancar() {
  if (!(await validar([...etapas[etapa.value].campos] as (keyof FormProjeto)[]))) return
  etapa.value++
  window.scrollTo({ top: 0, behavior: 'smooth' })
  if (etapa.value === 1) { await nextTick(); iniciarMapa() }
}
function voltar() { if (etapa.value > 0) { etapa.value--; window.scrollTo({ top: 0, behavior: 'smooth' }) } }

// ---- mapa da localização ----
const pinLat = ref<number | null>(null)
const pinLng = ref<number | null>(null)
/* eslint-disable @typescript-eslint/no-explicit-any */
let mapa: any = null, marcador: any = null, Lx: any = null
/* eslint-enable @typescript-eslint/no-explicit-any */
const buscandoCep = ref(false)

function pinIcone() { return Lx.divIcon({ className: 'pin-wrap', html: criarPin(form.activityArea || null, true), iconSize: [40, 52], iconAnchor: [20, 52] }) }
function colocarPin(lat: number, lng: number) {
  pinLat.value = lat; pinLng.value = lng
  if (marcador) { marcador.setLatLng([lat, lng]); return }
  marcador = Lx.marker([lat, lng], { draggable: true, icon: pinIcone(), keyboard: true, title: 'Arraste para ajustar o local' }).addTo(mapa)
  marcador.on('dragend', () => { const p = marcador.getLatLng(); pinLat.value = p.lat; pinLng.value = p.lng })
}
async function iniciarMapa() {
  if (mapa) { mapa.invalidateSize(); return }
  Lx = await carregarLeaflet()
  mapa = Lx.map('mini-mapa').setView(CENTRO, 13)
  Lx.tileLayer(TILES, { attribution: ATRIBUICAO, maxZoom: 19 }).addTo(mapa)
  mapa.on('click', (e: import('leaflet').LeafletMouseEvent) => colocarPin(e.latlng.lat, e.latlng.lng))
  setTimeout(() => mapa?.invalidateSize(), 150)
}
onUnmounted(() => { mapa?.remove(); mapa = null })

async function centralizar(bairro: string, cidade: string, uf: string) {
  const q = [bairro, cidade, uf, 'Brasil'].filter(Boolean).join(', ')
  try {
    const r = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=1&lang=default`)
    const f = (await r.json()).features?.[0]
    if (f && mapa) { const [lng, lat] = f.geometry.coordinates; colocarPin(lat, lng); mapa.setView([lat, lng], 16, { animate: true }) }
  } catch { /* o mapa continua no centro da cidade */ }
}
function mascaraCep(v: string) { const d = v.replace(/\D/g, '').slice(0, 8); return d.length > 5 ? `${d.slice(0, 5)}-${d.slice(5)}` : d }
async function aoDigitarCep() {
  form.zipCode = mascaraCep(form.zipCode)
  const cep = form.zipCode.replace(/\D/g, '')
  if (cep.length !== 8) return
  buscandoCep.value = true
  try {
    const dados = await (await fetch(`https://viacep.com.br/ws/${cep}/json/`)).json()
    if (dados.erro) return
    form.address = dados.logradouro || form.address
    form.district = dados.bairro || form.district
    form.city = dados.localidade || form.city
    form.state = dados.uf || form.state
    await centralizar(dados.bairro, dados.localidade, dados.uf)
  } catch { /* sem internet para o CEP: a pessoa preenche à mão */ }
  finally { buscandoCep.value = false }
}

// ---- página própria ----
const querPagina = ref(false)
const modelo = ref<'template1' | 'template2'>('template1')
const galeria = ref<File[]>([])
const galeriaPrevias = ref<string[]>([])
const entradaGaleria = ref<HTMLInputElement | null>(null)
async function addGaleria(e: Event) {
  const alvo = e.target as HTMLInputElement
  const novos = Array.from(alvo.files ?? []).slice(0, 6 - galeria.value.length)
  alvo.value = ''
  for (const f of novos) {
    const pronto = await prepararImagem(f)
    if (pronto.size > 4 * 1024 * 1024) { toast.erro(`“${f.name}” passa de 4 MB e ficou de fora.`); continue }
    galeria.value.push(pronto); galeriaPrevias.value.push(URL.createObjectURL(pronto))
  }
}
function tirarGaleria(i: number) { URL.revokeObjectURL(galeriaPrevias.value[i]); galeria.value.splice(i, 1); galeriaPrevias.value.splice(i, 1) }

function alternar(lista: string[], v: string) { const i = lista.indexOf(v); if (i > -1) lista.splice(i, 1); else lista.push(v); campo('targetAudiences') }

async function salvar() {
  if (!(await validar())) { toast.erro('Falta preencher alguns campos.'); return }
  enviando.value = true
  try {
    const r = await new PresenterSocialProject().CreateSocialProject(
      form.name, form.description, form.address, form.district,
      form.city, form.state, form.zipCode, form.phone, form.websiteUrl,
      form.visualColor, form.activityArea, form.targetAudiences,
      form.image, querPagina.value, querPagina.value ? modelo.value : '',
      pinLat.value, pinLng.value,
      form.instagramUrl, form.facebookUrl, form.operatingHours, form.mission,
      galeria.value.length && querPagina.value ? galeria.value : undefined,
    )
    if (r && r.success) { toast.ok('Pronto, o projeto está no mapa.'); router.push('/mySocialProjects') }
    else toast.erro('Não deu para salvar o projeto. Tente de novo.')
  } catch { toast.erro('Algo deu errado por aqui. Tente de novo.') }
  finally { enviando.value = false }
}
</script>

<template>
  <div class="cad sem-barra-inferior">
    <div class="cont cad-grade">
      <!-- trilha lateral: o "altímetro" sobe a cada etapa -->
      <aside class="trilha" aria-label="Etapas do cadastro">
        <div class="trilha-cab">
          <h1>Cadastrar projeto</h1>
          <p class="trilha-sub">Escreva do seu jeito. Dá para mudar tudo depois.</p>
        </div>
        <ol class="passos" role="list" :style="{ '--p': progresso }">
          <li v-for="(e, i) in etapas" :key="e.nome" class="passo" :class="{ feito: i < etapa, ativo: i === etapa }" :aria-current="i === etapa ? 'step' : undefined">
            <span class="passo-ponto"><PhCheck v-if="i < etapa" :size="14" weight="bold" aria-hidden="true" /><span v-else class="num">{{ i + 1 }}</span></span>
            <span class="passo-txt"><b>{{ e.nome }}</b><small>{{ e.sub }}</small></span>
          </li>
        </ol>
        <p class="trilha-nota">O que você escrever aqui, inclusive o telefone, fica público assim que salvar.</p>
      </aside>

      <form class="cad-form folha" novalidate @submit.prevent="ultima ? salvar() : avancar()">
        <div class="mini-progresso" aria-hidden="true"><span :style="{ transform: `scaleX(${(etapa + 1) / etapas.length})` }"></span></div>
        <p class="mini-etapa num" aria-live="polite">Etapa {{ etapa + 1 }} de {{ etapas.length }} · {{ etapas[etapa].nome }}</p>

        <!-- 1. Identidade -->
        <fieldset v-show="etapa === 0" class="et" :disabled="etapa !== 0">
          <legend>O que é o projeto</legend>
          <UiCampo v-slot="{ aria }" rotulo="Nome do projeto" nome="name" :erro="erros.name">
            <input v-bind="aria" v-model="form.name" class="input" placeholder="Como as pessoas chamam o projeto?" autocomplete="off" @blur="campo('name')" />
          </UiCampo>
          <UiCampo v-slot="{ aria }" rotulo="O que vocês fazem" nome="description" :erro="erros.description">
            <textarea v-bind="aria" v-model="form.description" class="textarea" rows="4" placeholder="Conte como se explicasse para um vizinho" @blur="campo('description')"></textarea>
          </UiCampo>
          <UiCampo v-slot="{ aria }" rotulo="Em uma frase" opcional>
            <input v-bind="aria" v-model="form.mission" class="input" maxlength="300" placeholder="Por que o projeto existe?" />
            <span class="contador num">{{ form.mission.length }}/300</span>
          </UiCampo>
          <UiCampo v-slot="{ aria }" rotulo="Foto do projeto" nome="image" :erro="erros.image">
            <CampoImagem v-model="form.image" :aria="aria" @update:model-value="campo('image')" />
          </UiCampo>
        </fieldset>

        <!-- 2. Localização -->
        <fieldset v-show="etapa === 1" class="et" :disabled="etapa !== 1">
          <legend>Onde fica</legend>
          <UiCampo v-slot="{ aria }" rotulo="CEP" nome="zipCode" :erro="erros.zipCode" :dica="buscandoCep ? 'Buscando o endereço…' : 'Com o CEP, a gente preenche o endereço e leva o mapa até lá.'">
            <input v-bind="aria" v-model="form.zipCode" class="input num" inputmode="numeric" autocomplete="postal-code" placeholder="00000-000" @input="aoDigitarCep" @blur="campo('zipCode')" />
          </UiCampo>
          <div class="duas">
            <UiCampo v-slot="{ aria }" rotulo="Endereço" nome="address" :erro="erros.address">
              <input v-bind="aria" v-model="form.address" class="input" autocomplete="street-address" placeholder="Rua e número" @blur="campo('address')" />
            </UiCampo>
            <UiCampo v-slot="{ aria }" rotulo="Bairro" opcional>
              <input v-bind="aria" v-model="form.district" class="input" placeholder="Bairro" />
            </UiCampo>
          </div>
          <div class="duas cidade-uf">
            <UiCampo v-slot="{ aria }" rotulo="Cidade" nome="city" :erro="erros.city">
              <input v-bind="aria" v-model="form.city" class="input" autocomplete="address-level2" placeholder="Cidade" @blur="campo('city')" />
            </UiCampo>
            <UiCampo v-slot="{ aria }" rotulo="UF" nome="state" :erro="erros.state">
              <input v-bind="aria" v-model="form.state" class="input" maxlength="2" autocapitalize="characters" autocomplete="address-level1" placeholder="RJ" @input="form.state = form.state.toUpperCase()" @blur="campo('state')" />
            </UiCampo>
          </div>
          <div class="dica-mapa" :class="{ ok: pinLat }" role="status">
            <component :is="pinLat ? PhCheck : PhMapPin" :size="20" weight="bold" aria-hidden="true" />
            <span v-if="!pinLat">Toque no mapa, no lugar certo, para marcar.</span>
            <span v-else><b>Lugar marcado.</b> Arraste o marcador se precisar ajustar.</span>
          </div>
          <div id="mini-mapa" class="mini-mapa mapa-marca" role="application" aria-label="Mapa para marcar o local do projeto"></div>
        </fieldset>

        <!-- 3. Contato -->
        <fieldset v-show="etapa === 2" class="et" :disabled="etapa !== 2">
          <legend>Contato e público</legend>
          <div class="duas">
            <UiCampo v-slot="{ aria }" rotulo="Telefone" nome="phone" :erro="erros.phone">
              <input v-bind="aria" v-model="form.phone" class="input num" inputmode="tel" autocomplete="tel" placeholder="(22) 99999-0000" @blur="campo('phone')" />
            </UiCampo>
            <UiCampo v-slot="{ aria }" rotulo="Site" opcional>
              <input v-bind="aria" v-model="form.websiteUrl" class="input" inputmode="url" placeholder="https://site.com" />
            </UiCampo>
          </div>
          <div class="duas">
            <UiCampo v-slot="{ aria }" rotulo="Instagram" opcional><input v-bind="aria" v-model="form.instagramUrl" class="input" inputmode="url" placeholder="https://instagram.com/seuprojeto" /></UiCampo>
            <UiCampo v-slot="{ aria }" rotulo="Facebook" opcional><input v-bind="aria" v-model="form.facebookUrl" class="input" inputmode="url" placeholder="https://facebook.com/seuprojeto" /></UiCampo>
          </div>
          <UiCampo v-slot="{ aria }" rotulo="Dias e horários" opcional>
            <textarea v-bind="aria" v-model="form.operatingHours" class="textarea" rows="2" placeholder="Ex: Segunda, quarta e sexta das 14h às 17h"></textarea>
          </UiCampo>
          <div class="campo" role="group" aria-labelledby="l-area">
            <span id="l-area" class="rotulo">Assunto principal</span>
            <div class="chips">
              <button v-for="a in AREAS" :key="a.nome" type="button" class="chip" :aria-pressed="form.activityArea === a.nome" @click="form.activityArea = form.activityArea === a.nome ? '' : a.nome; campo('activityArea')"><component :is="a.icone" :size="20" weight="duotone" class="ic" aria-hidden="true" />{{ a.nome }}</button>
            </div>
            <p v-if="erros.activityArea" class="erro" role="alert" data-campo="activityArea" tabindex="-1">{{ erros.activityArea }}</p>
          </div>
          <div class="campo" role="group" aria-labelledby="l-pub">
            <span id="l-pub" class="rotulo">Quem vocês atendem</span>
            <div class="chips">
              <button v-for="q in PUBLICOS" :key="q.nome" type="button" class="chip" :aria-pressed="form.targetAudiences.includes(q.nome)" @click="alternar(form.targetAudiences, q.nome)"><component :is="q.icone" :size="20" weight="duotone" class="ic" aria-hidden="true" />{{ q.nome }}</button>
            </div>
            <p v-if="erros.targetAudiences" class="erro" role="alert" data-campo="targetAudiences" tabindex="-1">{{ erros.targetAudiences }}</p>
          </div>
        </fieldset>

        <!-- 4. Publicação -->
        <fieldset v-show="etapa === 3" class="et" :disabled="etapa !== 3">
          <legend>Página do projeto</legend>
          <label class="interruptor" :class="{ on: querPagina }">
            <input v-model="querPagina" type="checkbox" class="sr-only" role="switch" />
            <span class="interruptor-txt"><b>Quer uma página só do projeto?</b><small>Um endereço próprio, com fotos e contato, para mandar para as pessoas</small></span>
            <span class="chave" aria-hidden="true"><span></span></span>
          </label>

          <div v-if="querPagina" class="pagina-opcoes">
            <UiCampo v-slot="{ aria }" rotulo="Cor do projeto" nome="visualColor" :erro="erros.visualColor" dica="É a cor dos botões e títulos da página.">
              <div class="cor">
                <input v-bind="aria" v-model="form.visualColor" class="cor-input" type="color" title="Escolha a cor do projeto" />
                <span class="cor-valor num">{{ form.visualColor }}</span>
              </div>
            </UiCampo>

            <div class="campo" role="radiogroup" aria-labelledby="l-modelo">
              <span id="l-modelo" class="rotulo">Como a página vai ser</span>
              <div class="modelos">
                <label class="modelo" :class="{ on: modelo === 'template1' }">
                  <input v-model="modelo" type="radio" value="template1" class="sr-only" />
                  <PreviaModelo :modelo="1" :cor="form.visualColor" />
                  <span class="modelo-info"><b>Foto grande</b><small>A foto abre a página, com o contato ao lado e a galeria</small></span>
                  <span class="modelo-ok" aria-hidden="true"><PhCheck :size="16" weight="bold" /></span>
                </label>
                <label class="modelo" :class="{ on: modelo === 'template2' }">
                  <input v-model="modelo" type="radio" value="template2" class="sr-only" />
                  <PreviaModelo :modelo="2" :cor="form.visualColor" />
                  <span class="modelo-info"><b>Ficha completa</b><small>Topo colorido, contato e mapa bem à vista</small></span>
                  <span class="modelo-ok" aria-hidden="true"><PhCheck :size="16" weight="bold" /></span>
                </label>
              </div>
            </div>

            <div class="campo">
              <span class="rotulo">Fotos do projeto <span class="opc">Opcional</span></span>
              <p class="dica">Até 6 fotos, na galeria da página.</p>
              <input ref="entradaGaleria" class="sr-only" type="file" accept="image/*" multiple tabindex="-1" @change="addGaleria" />
              <div class="galeria">
                <div v-for="(p, i) in galeriaPrevias" :key="p" class="gal-i"><img :src="p" :alt="`Foto ${i + 1} da galeria`" /><button type="button" class="gal-x" :aria-label="`Remover a foto ${i + 1}`" @click="tirarGaleria(i)"><PhX :size="16" weight="bold" aria-hidden="true" /></button></div>
                <button v-if="galeriaPrevias.length < 6" type="button" class="gal-add" @click="entradaGaleria?.click()"><PhImages :size="26" weight="duotone" aria-hidden="true" /><span>Adicionar foto</span><small class="num">{{ galeriaPrevias.length }}/6</small></button>
              </div>
            </div>
          </div>
          <p v-else class="sem-pagina"><PhMagnifyingGlass :size="22" weight="duotone" aria-hidden="true" />Sem página própria, o projeto aparece na lista e no mapa do mesmo jeito.</p>
        </fieldset>

        <div class="acoes">
          <UiButton v-if="etapa > 0" variante="claro" @click="voltar"><PhArrowLeft :size="20" weight="bold" aria-hidden="true" />Voltar</UiButton>
          <span v-else></span>
          <UiButton v-if="!ultima" type="submit">Próxima etapa<PhArrowRight :size="20" weight="bold" aria-hidden="true" /></UiButton>
          <UiButton v-else type="submit" variante="ipe" :carregando="enviando"><PhPlus :size="20" weight="bold" aria-hidden="true" />Salvar projeto</UiButton>
        </div>
      </form>
    </div>
  </div>
</template>

<style scoped>
.cad { padding-block: clamp(16px, 3vw, 48px) clamp(40px, 6vw, 96px); }
.cad-grade { display: grid; grid-template-columns: 340px minmax(0, 1fr); gap: clamp(24px, 4vw, 72px); max-width: 1240px; align-items: start; }
.trilha { position: sticky; top: calc(var(--cab) + 24px); display: grid; gap: 28px; }
.trilha-cab h1 { font-size: clamp(1.8rem, 1.2rem + 1.4vw, 2.4rem); margin: 8px 0; }
.trilha-sub { color: var(--tinta-2); }
.passos { position: relative; display: grid; gap: 4px; padding: 0 0 0 4px; }
.passos::before, .passos::after { content: ''; position: absolute; left: 22px; top: 24px; width: 3px; border-radius: 3px; }
.passos::before { bottom: 24px; background: var(--linha-forte); }
.passos::after { height: calc((100% - 48px) * var(--p)); background: var(--ipe); transition: height var(--t-3) var(--ease); }
.passo { position: relative; display: flex; gap: 14px; align-items: center; padding: 10px 0; z-index: 1; }
.passo-ponto { width: 38px; height: 38px; border-radius: 50%; display: grid; place-items: center; flex: none; font-weight: 800; background: var(--bruma); border: 2px solid var(--linha-forte); color: var(--tinta-2); transition: background-color var(--t-2), border-color var(--t-2), color var(--t-2), transform var(--t-2); }
.passo.ativo .passo-ponto { background: var(--serra); border-color: var(--serra); color: var(--ipe); transform: scale(1.1); }
.passo.feito .passo-ponto { background: var(--ipe); border-color: var(--ipe); color: var(--serra); }
.passo-txt { display: grid; } .passo-txt b { font-weight: 800; } .passo-txt small { color: var(--tinta-2); font-size: .9rem; }
.passo:not(.ativo):not(.feito) .passo-txt { opacity: .7; }
.trilha-nota { font-size: .92rem; color: var(--tinta-2); padding: 14px 16px; border-radius: var(--r-m); background: var(--bruma-2); }
.cad-form { padding: clamp(20px, 3.4vw, 44px); display: grid; gap: 28px; }
.mini-progresso, .mini-etapa { display: none; }
.et { border: 0; padding: 0; min-width: 0; display: grid; gap: 22px; animation: entra var(--t-3) var(--ease); }
@keyframes entra { from { opacity: 0; transform: translateX(14px); } }
.et legend { font-family: var(--f-titulo); font-weight: 700; font-size: clamp(1.5rem, 1.2rem + 1vw, 2rem); letter-spacing: -.02em; margin-bottom: 22px; padding: 0; float: left; width: 100%; }
.et legend + * { clear: both; }
.duas { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 18px; }
.cidade-uf { grid-template-columns: minmax(0, 1fr) 110px; }
.chips { display: flex; flex-wrap: wrap; gap: 10px; }
.dica-mapa { display: flex; gap: 10px; align-items: center; padding: 12px 16px; border-radius: var(--r-m); background: var(--bruma-2); color: var(--tinta-2); font-weight: 600; }
.dica-mapa.ok { background: var(--ok-fundo); color: var(--mata-3); }
.mini-mapa { height: clamp(280px, 40vh, 420px); border-radius: var(--r-m); overflow: hidden; border: 1px solid var(--linha); isolation: isolate; }
.interruptor { display: flex; gap: 16px; align-items: center; justify-content: space-between; padding: 18px 20px; border-radius: var(--r-m); border: 2px solid var(--linha-forte); cursor: pointer; transition: border-color var(--t-1), background var(--t-1); }
.interruptor:hover { border-color: var(--serra); }
.interruptor.on { border-color: var(--mata); background: var(--ok-fundo); }
.interruptor:has(:focus-visible) { outline: 3px solid var(--ipe); outline-offset: 3px; }
.interruptor-txt { display: grid; gap: 2px; } .interruptor-txt small { color: var(--tinta-2); }
.chave { width: 56px; height: 32px; border-radius: 32px; background: var(--linha-forte); padding: 4px; flex: none; transition: background var(--t-2); }
.chave span { display: block; width: 24px; height: 24px; border-radius: 50%; background: #fff; box-shadow: 0 1px 3px rgba(0,0,0,.3); transition: transform var(--t-2) var(--ease); }
.interruptor.on .chave { background: var(--mata); } .interruptor.on .chave span { transform: translateX(24px); }
.pagina-opcoes { display: grid; gap: 26px; animation: entra var(--t-3) var(--ease); }
.cor { display: flex; align-items: center; gap: 14px; }
.cor-input { width: 64px; height: 64px; padding: 0; border: 3px solid var(--papel); box-shadow: 0 0 0 2px var(--linha-forte); border-radius: 50%; overflow: hidden; cursor: pointer; background: none; }
.cor-input::-webkit-color-swatch-wrapper { padding: 0; } .cor-input::-webkit-color-swatch { border: 0; border-radius: 50%; }
.cor-valor { font-weight: 700; font-size: 1.05rem; }
.modelos { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.modelo { position: relative; display: grid; gap: 12px; padding: 12px; border-radius: var(--r-m); border: 2px solid var(--linha-forte); cursor: pointer; transition: border-color var(--t-1), box-shadow var(--t-2), transform var(--t-2) var(--ease); }
.modelo:hover { border-color: var(--serra); transform: translateY(-2px); }
.modelo.on { border-color: var(--mata); box-shadow: 0 0 0 3px var(--ipe); }
.modelo:has(:focus-visible) { outline: 3px solid var(--ipe); outline-offset: 3px; }
.modelo-info { display: grid; gap: 2px; padding: 0 4px 4px; } .modelo-info small { color: var(--tinta-2); font-size: .88rem; }
.modelo-ok { position: absolute; top: 20px; right: 20px; width: 28px; height: 28px; border-radius: 50%; background: var(--mata); color: #fff; display: grid; place-items: center; transform: scale(0); transition: transform var(--t-2) var(--ease); }
.modelo.on .modelo-ok { transform: scale(1); }
.galeria { display: grid; grid-template-columns: repeat(auto-fill, minmax(112px, 1fr)); gap: 10px; }
.gal-i { position: relative; aspect-ratio: 1; border-radius: var(--r-s); overflow: hidden; } .gal-i img { width: 100%; height: 100%; object-fit: cover; }
.gal-x { position: absolute; top: 6px; right: 6px; width: 36px; height: 36px; border-radius: 50%; background: rgba(15, 47, 61, .85); color: #fff; display: grid; place-items: center; }
.gal-add { aspect-ratio: 1; border-radius: var(--r-s); border: 2px dashed var(--linha-forte); display: grid; place-content: center; justify-items: center; gap: 4px; color: var(--tinta-2); font-weight: 650; font-size: .9rem; background: var(--bruma); }
.gal-add:hover { border-color: var(--mata); color: var(--serra); }
.sem-pagina { display: flex; gap: 12px; align-items: center; color: var(--tinta-2); padding: 14px 16px; background: var(--bruma); border-radius: var(--r-m); }
.acoes { display: flex; justify-content: space-between; gap: 12px; padding-top: 22px; border-top: 1px solid var(--linha); }

@media (max-width: 959px) {
  .cad-grade { grid-template-columns: minmax(0, 1fr); gap: 16px; }
  .trilha { display: none; }
  .cad-form { padding: 20px 16px; border-radius: var(--r-l); }
  .mini-progresso { display: block; height: 6px; border-radius: 6px; background: var(--bruma-2); overflow: hidden; }
  .mini-progresso span { display: block; height: 100%; background: var(--ipe); transform-origin: left; transition: transform var(--t-3) var(--ease); }
  .mini-etapa { display: block; font-weight: 800; margin-top: -14px; color: var(--tinta-2); }
  .acoes { position: sticky; bottom: 0; margin: 0 -16px -20px; padding: 12px 16px calc(12px + env(safe-area-inset-bottom, 0px)); background: rgba(252, 254, 255, .96); backdrop-filter: blur(10px); z-index: 10; border-radius: 0 0 var(--r-l) var(--r-l); }
  .acoes .btn { flex: 1; }
}
@media (max-width: 599px) { .duas { grid-template-columns: minmax(0, 1fr); } .cidade-uf { grid-template-columns: minmax(0, 1fr) 96px; } .modelos { grid-template-columns: minmax(0, 1fr); } }
</style>
