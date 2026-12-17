<script setup lang="ts">
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { PhEnvelopeSimpleOpen } from '@phosphor-icons/vue'
import UiDialogo from '@/components/ui/UiDialogo.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiCampo from '@/components/ui/UiCampo.vue'
import { PresenterUsuario } from './Presenters/PresenterUsuario'
import { toast } from '@/composables/useToast'

const props = defineProps<{ email: string }>()
const emit = defineEmits<{ close: [] }>()
const router = useRouter()
const aberto = ref(true)
const codigo = ref('')
const enviando = ref(false)
const erro = ref('')

function fechar(v: boolean) { aberto.value = v; if (!v) emit('close') }

async function confirmar() {
  erro.value = ''
  if (!/^\d{6}$/.test(codigo.value.trim())) { erro.value = 'Digite os 6 números do código.'; return }
  enviando.value = true
  try {
    const r = await new PresenterUsuario().verifyEmailCode(props.email, codigo.value.trim())
    if (r && r.success) {
      toast.ok('E-mail confirmado. Agora é só entrar.')
      emit('close')
      router.push('/login')
    } else {
      erro.value = 'O código não confere ou já venceu.'
      toast.erro('Não deu para confirmar o e-mail. Confira o código.')
    }
  } finally { enviando.value = false }
}
</script>

<template>
  <UiDialogo :model-value="aberto" titulo="Verifique seu e-mail" tamanho="p" @update:model-value="fechar">
    <form class="vz" novalidate @submit.prevent="confirmar">
      <span class="vz-ic"><PhEnvelopeSimpleOpen :size="30" weight="duotone" aria-hidden="true" /></span>
      <p>Enviamos um código para <b class="em">{{ email }}</b>. Digite-o abaixo para confirmar seu cadastro.</p>
      <UiCampo v-slot="{ aria }" rotulo="Código de 6 números" nome="codigo" :erro="erro">
        <input v-bind="aria" v-model="codigo" data-foco-inicial class="input cod num" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="000000" />
      </UiCampo>
      <UiButton type="submit" bloco :carregando="enviando">Confirmar</UiButton>
      <button type="button" class="lk" @click="fechar(false)">Fechar</button>
    </form>
  </UiDialogo>
</template>

<style scoped>
.vz { padding: 20px 28px 28px; display: grid; gap: 16px; }
.vz-ic { width: 60px; height: 60px; border-radius: 18px; display: grid; place-items: center; background: var(--ipe-3); color: #7A4F00; }
.em { overflow-wrap: anywhere; }
.cod { font-family: var(--f-titulo); font-size: 1.9rem; letter-spacing: .5em; text-align: center; min-height: 64px; padding-left: .5em; }
.lk { min-height: 44px; font-weight: 700; color: var(--tinta-2); }
.lk:hover { color: var(--serra); }
</style>
