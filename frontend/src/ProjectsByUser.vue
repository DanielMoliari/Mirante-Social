<script setup lang="ts">
import type { ProjetoApi } from '@/types/projeto'
import { ref, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import { PhPlus, PhPencilSimple, PhTrash, PhArrowUpRight, PhFolderOpen, PhLinkSimple } from '@phosphor-icons/vue'
import { PresenterSocialProject } from '@/Presenters/PresenterSocialProject'
import EditSocialProject from '@/EditSocialProject.vue'
import AreaSelo from '@/components/AreaSelo.vue'
import UiButton from '@/components/ui/UiButton.vue'
import CurvasDeNivel from '@/components/ui/CurvasDeNivel.vue'
import { areaDe } from '@/data/areas'
import { imagemUrl } from '@/utils/texto'
import { confirmar } from '@/composables/useConfirm'
import { toast } from '@/composables/useToast'

const presenter = new PresenterSocialProject()
const carregando = ref(true)
const falhou = ref(false)
const projetos = ref<ProjetoApi[]>([])
const editando = ref(false)
const editId = ref<number | null>(null)
const editTemPagina = ref(false)
const apagando = ref<number | null>(null)

function editar(p: ProjetoApi) { editId.value = p.id; editTemPagina.value = !!p.has_personalized_page; editando.value = true }

async function recarregar() {
  const r = await presenter.GetProjectsByLoggedUser()
  if (r?.success) projetos.value = r.data
}
onMounted(async () => {
  try {
    const r = await presenter.GetProjectsByLoggedUser()
    if (r?.success) projetos.value = r.data
    else falhou.value = true
  } catch { falhou.value = true }
  carregando.value = false
})

async function apagar(p: ProjetoApi) {
  const ok = await confirmar({ titulo: 'Apagar este projeto?', texto: `“${p.name}” sai da lista e do mapa. Essa ação não pode ser desfeita.`, confirmar: 'Apagar', perigo: true })
  if (!ok) return
  apagando.value = p.id
  try {
    const r = await presenter.DeleteProject(p.id)
    if (r?.success) { projetos.value = projetos.value.filter(x => x.id !== p.id); toast.ok('Projeto removido com sucesso.') }
    else toast.erro('Não foi possível remover o projeto. Tente novamente.')
  } finally { apagando.value = null }
}
</script>

<template>
  <div class="meus cont">
    <EditSocialProject v-model="editando" :project-id="editId" :has-personalized-page="editTemPagina" @updated="recarregar" />

    <header class="meus-cab">
      <div>
        <p class="sobretitulo">Sua conta</p>
        <h1 class="t-secao">Meus Projetos</h1>
        <p class="lide">Gerencie e acompanhe os projetos sociais cadastrados</p>
      </div>
      <UiButton v-if="carregando || falhou || projetos.length" to="/createSocialProject" tamanho="g"><PhPlus :size="20" weight="bold" aria-hidden="true" />Criar Novo Projeto</UiButton>
    </header>

    <div v-if="carregando" class="grade" aria-busy="true" aria-label="Carregando seus projetos">
      <div v-for="i in 3" :key="i" class="esq-c"><div class="esq" style="aspect-ratio:16/9;border-radius:0"></div><div class="esq" style="height:22px;margin:16px 20px 0;width:40%"></div><div class="esq" style="height:28px;margin:0 20px"></div></div>
    </div>

    <div v-else-if="falhou" class="folha estado" role="alert">
      <h2>Não foi possível carregar seus projetos.</h2>
      <p>Confira sua internet e tente de novo.</p>
      <UiButton variante="claro" @click="$router.go(0)">Tentar de novo</UiButton>
    </div>

    <div v-else-if="!projetos.length" class="folha estado vazio">
      <CurvasDeNivel :animado="false" :semente="5" />
      <PhFolderOpen :size="56" weight="duotone" class="vazio-ic" aria-hidden="true" />
      <h2>Nenhum projeto cadastrado ainda</h2>
      <p>Clique em “Criar Novo Projeto” para começar!</p>
      <UiButton to="/createSocialProject" variante="ipe"><PhPlus :size="20" weight="bold" aria-hidden="true" />Criar Novo Projeto</UiButton>
    </div>

    <ul v-else class="grade" role="list">
      <li v-for="(p, i) in projetos" :key="p.id" v-reveal="(i % 3) + 1" class="meu folha">
        <div class="meu-foto" :style="{ '--fundo': areaDe(p.activity_area).fundo, '--cor': areaDe(p.activity_area).cor }">
          <img v-if="p.image_path" :src="imagemUrl(p.image_path)" :alt="`Foto do projeto ${p.name}`" loading="lazy" decoding="async" width="640" height="360" />
          <component :is="areaDe(p.activity_area).icone" v-else :size="48" weight="duotone" aria-hidden="true" />
        </div>
        <div class="meu-corpo">
          <div class="meu-selos">
            <AreaSelo v-if="p.activity_area" :area="p.activity_area" />
            <span v-else class="selo">Área não informada</span>
            <span v-if="p.has_personalized_page" class="selo pagina"><PhLinkSimple :size="14" weight="bold" aria-hidden="true" />Página ativa</span>
          </div>
          <h2 class="meu-nome">{{ p.name }}</h2>
          <div class="meu-acoes">
            <UiButton variante="claro" tamanho="p" @click="editar(p)"><PhPencilSimple :size="18" weight="bold" aria-hidden="true" />Editar<span class="sr-only">: {{ p.name }}</span></UiButton>
            <RouterLink v-if="p.personalized_slug" :to="`/personalizedPages/${p.personalized_slug}`" class="btn fantasma p">Ver página<PhArrowUpRight :size="16" weight="bold" aria-hidden="true" /></RouterLink>
            <UiButton variante="perigo-claro" tamanho="p" :carregando="apagando === p.id" @click="apagar(p)"><PhTrash :size="18" weight="bold" aria-hidden="true" />Apagar<span class="sr-only">: {{ p.name }}</span></UiButton>
          </div>
        </div>
      </li>
    </ul>
  </div>
</template>

<style scoped>
.meus { padding-block: clamp(24px, 4vw, 56px) 0; display: grid; gap: clamp(20px, 3vw, 40px); }
.meus-cab { display: flex; justify-content: space-between; align-items: end; gap: 20px; flex-wrap: wrap; }
.meus-cab h1 { margin: 6px 0 8px; }
.grade { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 340px), 1fr)); gap: clamp(16px, 2vw, 28px); padding: 0; }
.meu { overflow: hidden; display: flex; flex-direction: column; transition: box-shadow var(--t-2) var(--ease), transform var(--t-2) var(--ease); }
@media (hover: hover) { .meu:hover { box-shadow: var(--sombra-2); transform: translateY(-3px); } }
.meu-foto { aspect-ratio: 16 / 9; display: grid; place-items: center; color: var(--cor); background: repeating-radial-gradient(circle at 25% 40%, transparent 0 16px, color-mix(in srgb, var(--cor) 16%, transparent) 16px 17px), var(--fundo); overflow: hidden; }
.meu-foto img { width: 100%; height: 100%; object-fit: cover; }
.meu-corpo { padding: 18px 20px 20px; display: grid; gap: 12px; flex: 1; align-content: start; }
.meu-selos { display: flex; gap: 8px; flex-wrap: wrap; }
.selo.pagina { --bg: var(--ipe-3); --fg: #6B4400; }
.meu-nome { font-size: 1.35rem; overflow-wrap: anywhere; }
.meu-acoes { display: flex; gap: 8px; flex-wrap: wrap; margin-top: auto; padding-top: 6px; }
.esq-c { background: var(--papel); border-radius: var(--r-l); overflow: hidden; border: 1px solid var(--linha); padding-bottom: 20px; display: grid; gap: 12px; }
.estado { padding: clamp(36px, 6vw, 72px) 20px; display: grid; gap: 12px; justify-items: center; text-align: center; position: relative; overflow: hidden; isolation: isolate; }
.estado.vazio > :first-child { position: absolute; inset: 0; z-index: -1; opacity: .8; -webkit-mask-image: radial-gradient(closest-side, #000 30%, transparent); mask-image: radial-gradient(closest-side, #000 30%, transparent); }
.vazio-ic { color: var(--mata); }
.estado p { color: var(--tinta-2); }
</style>
