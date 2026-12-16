<script setup lang="ts">
import { ref, reactive, watch, computed } from 'vue'
import { PhFileText, PhImages, PhLinkSimple, PhPlus, PhX, PhSpinnerGap, PhFloppyDisk } from '@phosphor-icons/vue'
import UiDialogo from '@/components/ui/UiDialogo.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiCampo from '@/components/ui/UiCampo.vue'
import CampoImagem from '@/components/CampoImagem.vue'
import { PresenterSocialProject } from '@/Presenters/PresenterSocialProject'
import { ServicePersonalizedPage } from '@/Services/ServicePersonalizedPage'
import { AREAS, PUBLICOS } from '@/data/areas'
import { listaDePublicos, imagemUrl, corValida } from '@/utils/texto'
import { prepararImagem } from '@/utils/imagem'
import { useForm, obrigatorio } from '@/composables/useForm'
import { toast } from '@/composables/useToast'

const props = defineProps<{ modelValue: boolean; projectId: number | null; hasPersonalizedPage?: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [boolean]; updated: [] }>()

const presenter = new PresenterSocialProject()
const ppService = new ServicePersonalizedPage()
const aberto = computed({ get: () => props.modelValue, set: v => emit('update:modelValue', v) })
const aba = ref<'dados' | 'pagina'>('dados')
const carregando = ref(false)
const salvando = ref(false)

const form = reactive({
  name: '', description: '', address: '', district: '', city: '', state: '', zipCode: '', phone: '',
  websiteUrl: '', visualColor: '#1B6B50', activityArea: '', targetAudiences: [] as string[],
  image: null as File | null, imagemAtual: null as string | null,
  instagramUrl: '', facebookUrl: '', operatingHours: '', mission: '',
})
const { erros, campo, validar, limpar } = useForm(form, {
  name: [obrigatorio('Nome obrigatório')],
  description: [obrigatorio('Descrição obrigatória')],
})

// página própria
const pageId = ref<number | null>(null)
const pageSlug = ref<string | null>(null)
const galeriaNovos = ref<File[]>([])
const galeriaPrevias = ref<string[]>([])
const galeriaExistente = ref<string[]>([])
const subindo = ref(false)
const carregandoPagina = ref(false)
const total = computed(() => galeriaExistente.value.length + galeriaNovos.value.length)
const paginaUrl = computed(() => (pageSlug.value ? `${window.location.origin}/personalizedPages/${pageSlug.value}` : null))
const areasExtras = computed(() => (form.activityArea && !AREAS.some(a => a.nome === form.activityArea) ? [form.activityArea] : []))

watch(() => [props.projectId, props.modelValue] as const, async ([id, aberto_]) => {
  if (!id || !aberto_) return
  aba.value = 'dados'; limpar()
  galeriaNovos.value = []; galeriaPrevias.value = []; galeriaExistente.value = []; pageId.value = null; pageSlug.value = null
  carregando.value = true
  const r = await presenter.GetProjectById(id)
  carregando.value = false
  if (!r?.success) { toast.erro('Não foi possível carregar os dados do projeto.'); aberto.value = false; return }
  const p = r.data
  Object.assign(form, {
    name: p.name ?? '', description: p.description ?? '', address: p.address ?? '', district: p.district ?? '',
    city: p.city ?? '', state: p.state ?? '', zipCode: p.zip_code ?? '', phone: p.phone ?? '', websiteUrl: p.website_url ?? '',
    visualColor: corValida(p.visual_color), activityArea: p.activity_area ?? '', targetAudiences: listaDePublicos(p.target_audiences),
    image: null, imagemAtual: p.image_path ? imagemUrl(p.image_path) : null,
    instagramUrl: p.instagram_url ?? '', facebookUrl: p.facebook_url ?? '', operatingHours: p.operating_hours ?? '', mission: p.mission ?? '',
  })
  if (props.hasPersonalizedPage) {
    carregandoPagina.value = true
    const slug = await ppService.getSlugByProjectId(id)
    if (slug) {
      pageSlug.value = slug
      const dados = await ppService.getPageData(slug)
      if (dados?.data?.page) {
        pageId.value = dados.data.page.id
        try {
          const bruto = dados.data.page.gallery_images
          const lista = typeof bruto === 'string' ? JSON.parse(bruto) : bruto
          if (Array.isArray(lista)) galeriaExistente.value = lista
        } catch { /* galeria vazia */ }
      }
    }
    carregandoPagina.value = false
  }
}, { immediate: true })

function alternar(v: string) { const i = form.targetAudiences.indexOf(v); if (i > -1) form.targetAudiences.splice(i, 1); else form.targetAudiences.push(v) }

async function salvar() {
  if (!props.projectId) return
  if (!(await validar())) return
  salvando.value = true
  try {
    const r = await presenter.UpdateSocialProject(
      props.projectId, form.name, form.description, form.address, form.district, form.city, form.state, form.zipCode, form.phone,
      form.websiteUrl, form.visualColor, form.activityArea, form.targetAudiences, form.image,
      form.instagramUrl, form.facebookUrl, form.operatingHours, form.mission,
    )
    if (r) { toast.ok('Projeto atualizado com sucesso!'); emit('updated'); aberto.value = false }
    else toast.erro('Não foi possível salvar as alterações. Tente novamente.')
  } finally { salvando.value = false }
}

async function addFotos(e: Event) {
  const alvo = e.target as HTMLInputElement
  const novos = Array.from(alvo.files ?? []).slice(0, 6 - total.value)
  alvo.value = ''
  for (const f of novos) {
    const pronto = await prepararImagem(f)
    if (pronto.size > 4 * 1024 * 1024) { toast.erro(`“${f.name}” passa de 4 MB e ficou de fora.`); continue }
    galeriaNovos.value.push(pronto); galeriaPrevias.value.push(URL.createObjectURL(pronto))
  }
}
function tirarNova(i: number) { URL.revokeObjectURL(galeriaPrevias.value[i]); galeriaNovos.value.splice(i, 1); galeriaPrevias.value.splice(i, 1) }
function tirarExistente(i: number) { galeriaExistente.value.splice(i, 1) }

async function salvarGaleria() {
  if (!pageId.value) return
  subindo.value = true
  const r = await ppService.updateGallery(pageId.value, galeriaNovos.value)
  subindo.value = false
  if (r?.success) {
    toast.ok('Galeria salva com sucesso!')
    galeriaExistente.value = r.data?.gallery_images ?? []
    galeriaPrevias.value.forEach(u => URL.revokeObjectURL(u))
    galeriaNovos.value = []; galeriaPrevias.value = []
    emit('updated')
  } else toast.erro('Erro ao salvar galeria.')
}
</script>

<template>
  <UiDialogo v-model="aberto" titulo="Editar Projeto" tamanho="g">
    <template #cabecalho>
      <div class="ed-cab"><h2 class="dlg-titulo">Editar Projeto</h2><p class="ed-sub">{{ form.name || 'Carregando...' }}</p></div>
    </template>

    <div class="ed-abas" role="tablist" aria-label="O que editar">
      <button id="ed-t-dados" type="button" role="tab" class="ed-aba" :class="{ on: aba === 'dados' }" :aria-selected="aba === 'dados'" aria-controls="ed-p-dados" @click="aba = 'dados'"><PhFileText :size="20" weight="duotone" aria-hidden="true" />Dados do Projeto</button>
      <button v-if="hasPersonalizedPage" id="ed-t-pagina" type="button" role="tab" class="ed-aba" :class="{ on: aba === 'pagina' }" :aria-selected="aba === 'pagina'" aria-controls="ed-p-pagina" @click="aba = 'pagina'"><PhImages :size="20" weight="duotone" aria-hidden="true" />Página Personalizada</button>
    </div>

    <div v-if="carregando" class="ed-carrega" role="status"><PhSpinnerGap :size="28" class="gira" aria-hidden="true" />Carregando os dados…</div>

    <form v-show="aba === 'dados' && !carregando" id="ed-p-dados" role="tabpanel" aria-labelledby="ed-t-dados" class="ed-form" novalidate @submit.prevent="salvar">
      <UiCampo v-slot="{ aria }" rotulo="Nome" nome="name" :erro="erros.name"><input v-bind="aria" v-model="form.name" class="input" data-foco-inicial @blur="campo('name')" /></UiCampo>
      <UiCampo v-slot="{ aria }" rotulo="Descrição" nome="description" :erro="erros.description"><textarea v-bind="aria" v-model="form.description" class="textarea" rows="4" @blur="campo('description')"></textarea></UiCampo>
      <UiCampo v-slot="{ aria }" rotulo="Frase de Missão" opcional><input v-bind="aria" v-model="form.mission" class="input" maxlength="300" placeholder="Em uma frase, qual é o propósito do projeto?" /></UiCampo>
      <UiCampo v-slot="{ aria }" rotulo="Imagem de Capa"><CampoImagem v-model="form.image" :aria="aria" :atual="form.imagemAtual" /></UiCampo>
      <div class="duas">
        <UiCampo v-slot="{ aria }" rotulo="Endereço"><input v-bind="aria" v-model="form.address" class="input" /></UiCampo>
        <UiCampo v-slot="{ aria }" rotulo="Bairro"><input v-bind="aria" v-model="form.district" class="input" /></UiCampo>
      </div>
      <div class="tres">
        <UiCampo v-slot="{ aria }" rotulo="Cidade"><input v-bind="aria" v-model="form.city" class="input" /></UiCampo>
        <UiCampo v-slot="{ aria }" rotulo="Estado (UF)"><input v-bind="aria" v-model="form.state" class="input" maxlength="2" autocapitalize="characters" /></UiCampo>
        <UiCampo v-slot="{ aria }" rotulo="CEP"><input v-bind="aria" v-model="form.zipCode" class="input num" inputmode="numeric" /></UiCampo>
      </div>
      <div class="duas">
        <UiCampo v-slot="{ aria }" rotulo="Telefone"><input v-bind="aria" v-model="form.phone" class="input num" inputmode="tel" /></UiCampo>
        <UiCampo v-slot="{ aria }" rotulo="Website"><input v-bind="aria" v-model="form.websiteUrl" class="input" inputmode="url" /></UiCampo>
      </div>
      <div class="duas">
        <UiCampo v-slot="{ aria }" rotulo="Instagram"><input v-bind="aria" v-model="form.instagramUrl" class="input" inputmode="url" placeholder="https://instagram.com/..." /></UiCampo>
        <UiCampo v-slot="{ aria }" rotulo="Facebook"><input v-bind="aria" v-model="form.facebookUrl" class="input" inputmode="url" placeholder="https://facebook.com/..." /></UiCampo>
      </div>
      <UiCampo v-slot="{ aria }" rotulo="Horários de Funcionamento"><textarea v-bind="aria" v-model="form.operatingHours" class="textarea" rows="2" placeholder="Ex: Seg, Qua e Sex das 14h às 17h"></textarea></UiCampo>
      <div class="campo" role="group" aria-labelledby="ed-area">
        <span id="ed-area" class="rotulo">Área de Atuação</span>
        <div class="chips">
          <button v-for="a in AREAS" :key="a.nome" type="button" class="chip" :aria-pressed="form.activityArea === a.nome" @click="form.activityArea = a.nome"><component :is="a.icone" :size="20" weight="duotone" class="ic" aria-hidden="true" />{{ a.nome }}</button>
          <button v-for="x in areasExtras" :key="x" type="button" class="chip" aria-pressed="true">{{ x }}</button>
        </div>
      </div>
      <div class="campo" role="group" aria-labelledby="ed-pub">
        <span id="ed-pub" class="rotulo">Públicos-Alvo</span>
        <div class="chips">
          <button v-for="q in PUBLICOS" :key="q.nome" type="button" class="chip" :aria-pressed="form.targetAudiences.includes(q.nome)" @click="alternar(q.nome)"><component :is="q.icone" :size="20" weight="duotone" class="ic" aria-hidden="true" />{{ q.nome }}</button>
        </div>
      </div>
      <UiCampo v-slot="{ aria }" rotulo="Cor Visual">
        <div class="cor"><input v-bind="aria" v-model="form.visualColor" type="color" class="cor-input" /><span class="num cor-v">{{ form.visualColor }}</span></div>
      </UiCampo>
    </form>

    <div v-if="aba === 'pagina'" id="ed-p-pagina" role="tabpanel" aria-labelledby="ed-t-pagina" class="ed-form">
      <div v-if="carregandoPagina" class="ed-carrega" role="status"><PhSpinnerGap :size="28" class="gira" aria-hidden="true" />Carregando dados da página…</div>
      <template v-else>
        <a v-if="paginaUrl" :href="paginaUrl" target="_blank" rel="noopener" class="ed-link"><PhLinkSimple :size="20" weight="bold" aria-hidden="true" /><span>{{ paginaUrl }}</span></a>
        <div class="campo">
          <h3 class="ed-h3">Galeria de Fotos</h3>
          <p class="dica">Até 6 fotos exibidas na página personalizada do projeto.</p>
          <div class="galeria">
            <div v-for="(img, i) in galeriaExistente" :key="'e' + i" class="gal-i"><img :src="imagemUrl(img)" :alt="`Foto ${i + 1} da galeria`" /><button type="button" class="gal-x" :aria-label="`Remover a foto ${i + 1}`" @click="tirarExistente(i)"><PhX :size="16" weight="bold" aria-hidden="true" /></button></div>
            <div v-for="(p, i) in galeriaPrevias" :key="'n' + i" class="gal-i nova"><img :src="p" :alt="`Nova foto ${i + 1}`" /><button type="button" class="gal-x" :aria-label="`Remover a nova foto ${i + 1}`" @click="tirarNova(i)"><PhX :size="16" weight="bold" aria-hidden="true" /></button></div>
            <label v-if="total < 6" class="gal-add"><input type="file" accept="image/*" multiple class="sr-only" @change="addFotos" /><PhPlus :size="26" weight="bold" aria-hidden="true" /><span>Adicionar</span></label>
          </div>
          <div class="gal-pe"><span class="num">{{ total }}/6 fotos</span><UiButton :disabled="galeriaNovos.length === 0" :carregando="subindo" @click="salvarGaleria"><PhFloppyDisk :size="18" weight="bold" aria-hidden="true" />{{ subindo ? 'Salvando...' : 'Salvar galeria' }}</UiButton></div>
          <p class="dica">Ao salvar, as fotos novas substituem as que estão na página hoje.</p>
        </div>
      </template>
    </div>

    <template #rodape>
      <UiButton variante="claro" @click="aberto = false">Fechar</UiButton>
      <UiButton v-if="aba === 'dados'" :carregando="salvando" @click="salvar">Salvar Alterações</UiButton>
    </template>
  </UiDialogo>
</template>

<style scoped>
.ed-cab { display: grid; gap: 2px; flex: 1; min-width: 0; }
.ed-sub { color: var(--tinta-2); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ed-abas { display: flex; gap: 4px; padding: 8px 16px 0 20px; border-bottom: 1px solid var(--linha); overflow-x: auto; scrollbar-width: none; }
.ed-aba { display: inline-flex; gap: 8px; align-items: center; min-height: 48px; padding: 0 16px; font-weight: 700; color: var(--tinta-2); white-space: nowrap; position: relative; border-radius: 12px 12px 0 0; }
.ed-aba:hover { color: var(--serra); background: var(--bruma); }
.ed-aba.on { color: var(--serra); } .ed-aba.on::after { content: ''; position: absolute; left: 10px; right: 10px; bottom: -1px; height: 4px; border-radius: 4px 4px 0 0; background: var(--ipe); }
.ed-form { padding: 24px clamp(20px, 3vw, 32px) 28px; display: grid; gap: 20px; }
.ed-carrega { display: flex; gap: 12px; align-items: center; justify-content: center; padding: 56px 20px; color: var(--tinta-2); font-weight: 600; }
.duas { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
.tres { display: grid; grid-template-columns: 2fr 1fr 1.2fr; gap: 16px; }
.chips { display: flex; flex-wrap: wrap; gap: 10px; }
.cor { display: flex; gap: 14px; align-items: center; } .cor-v { font-weight: 700; }
.cor-input { width: 56px; height: 56px; padding: 0; border: 3px solid var(--papel); box-shadow: 0 0 0 2px var(--linha-forte); border-radius: 50%; overflow: hidden; cursor: pointer; background: none; }
.cor-input::-webkit-color-swatch-wrapper { padding: 0; } .cor-input::-webkit-color-swatch { border: 0; border-radius: 50%; }
.ed-link { display: flex; gap: 10px; align-items: center; padding: 12px 16px; border-radius: var(--r-m); background: var(--bruma); font-weight: 650; overflow-wrap: anywhere; text-decoration: none; }
.ed-link:hover { background: var(--bruma-2); }
.ed-h3 { font-size: 1.3rem; }
.galeria { display: grid; grid-template-columns: repeat(auto-fill, minmax(112px, 1fr)); gap: 10px; margin: 6px 0; }
.gal-i { position: relative; aspect-ratio: 1; border-radius: var(--r-s); overflow: hidden; } .gal-i img { width: 100%; height: 100%; object-fit: cover; }
.gal-i.nova { outline: 3px solid var(--ipe); }
.gal-x { position: absolute; top: 6px; right: 6px; width: 36px; height: 36px; border-radius: 50%; background: rgba(14, 42, 37, .85); color: #fff; display: grid; place-items: center; }
.gal-add { aspect-ratio: 1; border-radius: var(--r-s); border: 2px dashed var(--linha-forte); display: grid; place-content: center; justify-items: center; gap: 4px; color: var(--tinta-2); font-weight: 650; cursor: pointer; background: var(--bruma); }
.gal-add:hover { border-color: var(--mata); color: var(--serra); }
.gal-add:has(:focus-visible) { outline: 3px solid var(--ipe); outline-offset: 2px; }
.gal-pe { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; }
@media (max-width: 599px) { .duas, .tres { grid-template-columns: minmax(0, 1fr); } }
</style>
