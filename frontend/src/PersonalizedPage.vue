<script setup lang="ts">
import type { DadosProjeto, DadosPagina } from '@/utils/paginaProjeto'
import { ref, onMounted, computed } from 'vue'
import { useRoute } from 'vue-router'
import { PhWarningCircle, PhArrowLeft } from '@phosphor-icons/vue'
import { PresenterPersonalizedPage } from './Presenters/PresenterPersonalizedPage'
import TemplateModel1 from './TemplateModel1.vue'
import TemplateModel2 from './TemplateModel2.vue'
import CurvasDeNivel from '@/components/ui/CurvasDeNivel.vue'
import UiButton from '@/components/ui/UiButton.vue'

const route = useRoute()
const presenter = new PresenterPersonalizedPage()
const project = ref<DadosProjeto | null>(null)
const pagina = ref<DadosPagina | null>(null)
const carregando = ref(true)
const erro = ref<string | null>(null)

onMounted(async () => {
  try {
    const r = await presenter.getPageData(route.params.slug as string)
    if (r?.data?.project) {
      project.value = r.data.project
      pagina.value = r.data.page
      document.title = `${r.data.project.name} · Mirante Social`
    }
  } catch (e) {
    console.error(e)
    erro.value = 'Não foi possível carregar a página personalizada.'
  } finally { carregando.value = false }
})

const modelo = computed(() => (pagina.value?.template === 1 ? TemplateModel1 : TemplateModel2))
</script>

<template>
  <div v-if="carregando" class="pp-estado" role="status" aria-busy="true"><span class="pp-spin" aria-hidden="true"></span><p>Carregando página...</p></div>

  <div v-else-if="project && pagina" class="pp-raiz"><component :is="modelo" :project="project" :personalized-page-data="pagina" /></div>

  <section v-else class="pp-estado vazia" role="alert">
    <CurvasDeNivel :animado="false" :semente="12" />
    <div class="pp-txt">
      <PhWarningCircle :size="48" weight="duotone" aria-hidden="true" />
      <h1>{{ erro ?? 'Página personalizada não encontrada.' }}</h1>
      <p>{{ erro ? 'Tente novamente em instantes.' : 'O endereço pode estar errado ou o projeto foi removido.' }}</p>
      <UiButton to="/"><PhArrowLeft :size="20" weight="bold" aria-hidden="true" />Voltar ao início</UiButton>
    </div>
  </section>
</template>

<style scoped>
.pp-estado { min-height: 100dvh; display: grid; place-items: center; position: relative; overflow: hidden; isolation: isolate; background: var(--bruma); }
.pp-txt { position: relative; display: grid; gap: 12px; justify-items: center; text-align: center; padding: 24px; max-width: 460px; color: var(--mata); } .pp-txt h1 { font-size: 1.8rem; color: var(--serra); } .pp-txt p { color: var(--tinta-2); }
.pp-spin { width: 44px; height: 44px; border-radius: 50%; border: 4px solid var(--linha-forte); border-top-color: var(--mata); animation: gira .8s linear infinite; }
.pp-estado:not(.vazia) { gap: 12px; align-content: center; justify-items: center; } @keyframes gira { to { transform: rotate(360deg); } }
</style>
