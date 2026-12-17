<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { PhArrowSquareOut, PhLockKey } from '@phosphor-icons/vue'
import LayoutAcesso from '@/components/LayoutAcesso.vue'
import UiButton from '@/components/ui/UiButton.vue'
import { PresenterUsuario } from './Presenters/PresenterUsuario'
import { useAuth } from '@/stores/auth'
import { toast } from '@/composables/useToast'
import { botaoGoogle, dentroDeApp } from '@/utils/google'

const router = useRouter()
const route = useRoute()
const auth = useAuth()
const alvo = ref<HTMLElement | null>(null)
const estado = ref<'carregando' | 'pronto' | 'entrando' | 'falhou'>('carregando')
const embutido = dentroDeApp()

// só volta para caminhos internos
const destino = () => {
  const n = route.query.next
  return typeof n === 'string' && n.startsWith('/') && !n.startsWith('//') ? n : '/'
}

async function entrar(credencial: string) {
  estado.value = 'entrando'
  const r = await new PresenterUsuario().loginGoogle(credencial)
  if (r?.success) {
    auth.entrou(r.data?.name ?? null)
    toast.ok('Pronto, você entrou.')
    router.push(destino())
    return
  }
  estado.value = 'pronto'
  toast.erro('Não deu para entrar. Tente de novo.')
}
async function mostrarBotao() {
  estado.value = 'carregando'
  try { if (alvo.value) await botaoGoogle(alvo.value, entrar); estado.value = 'pronto' } catch { estado.value = 'falhou' }
}
onMounted(mostrarBotao)
</script>

<template>
  <LayoutAcesso titulo="Entrar" texto="Para cadastrar um projeto ou mudar algo nos seus. Na primeira vez, sua conta é criada na hora.">
    <div class="g" :aria-busy="estado === 'carregando' || estado === 'entrando'">
      <p v-if="embutido" class="g-app"><PhArrowSquareOut :size="22" weight="bold" aria-hidden="true" /><span>Se o Google não deixar entrar por aqui, abra esta página no navegador do celular (Chrome ou Safari).</span></p>
      <div v-show="estado !== 'falhou'" class="g-bt" :class="{ esq: estado === 'carregando', fraco: estado === 'entrando' }"><div ref="alvo"></div></div>
      <p v-if="estado === 'entrando'" role="status" class="g-msg">Entrando…</p>
      <div v-if="estado === 'falhou'" role="alert" class="g-falha">
        <p>O botão do Google não carregou. Confira sua internet ou se algum bloqueador está ligado.</p>
        <UiButton variante="claro" @click="mostrarBotao">Tentar de novo</UiButton>
      </div>
      <p class="g-nota"><PhLockKey :size="20" weight="duotone" aria-hidden="true" /><span>O Google nos passa só o seu nome, o seu e-mail e a sua foto. Guardamos o nome e o e-mail, e o e-mail não aparece no site.</span></p>
    </div>
  </LayoutAcesso>
</template>

<style scoped>
.g { display: grid; gap: 18px; }
.g-bt { min-height: 44px; border-radius: 999px; transition: opacity var(--t-2); }
.g-bt > div { display: grid; min-height: 44px; color-scheme: light; }
.g-bt.fraco { opacity: .5; pointer-events: none; }
.g-msg { font-weight: 700; }
.g-falha { display: grid; gap: 12px; justify-items: start; padding: 16px 18px; border-radius: var(--r-m); background: var(--ipe-3); }
.g-app { display: flex; gap: 10px; padding: 14px 16px; border-radius: var(--r-m); background: var(--ipe-3); font-weight: 600; } .g-app svg { flex: none; }
.g-nota { display: flex; gap: 10px; color: var(--tinta-2); font-size: .95rem; } .g-nota svg { flex: none; color: var(--mata); margin-top: 2px; }
</style>
