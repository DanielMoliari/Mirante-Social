<script setup lang="ts">
import { ref, reactive, computed } from 'vue'
import { PhLockKey } from '@phosphor-icons/vue'
import UiDialogo from '@/components/ui/UiDialogo.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiCampo from '@/components/ui/UiCampo.vue'
import UiSenha from '@/components/ui/UiSenha.vue'
import { PresenterUsuario } from '@/Presenters/PresenterUsuario'
import { useForm, obrigatorio, email, minimo } from '@/composables/useForm'
import { toast } from '@/composables/useToast'

const props = defineProps<{ modelValue: boolean }>()
const emit = defineEmits<{ 'update:modelValue': [boolean] }>()
const presenter = new PresenterUsuario()

const passo = ref<'email' | 'reset'>('email')
const aberto = computed({ get: () => props.modelValue, set: v => emit('update:modelValue', v) })
const enviando = ref(false)

const f1 = reactive({ email: '' })
const v1 = useForm(f1, { email: [obrigatorio('E-mail é obrigatório'), email('E-mail inválido')] })

const f2 = reactive({ email: '', code: '', password: '', confirmPassword: '' })
const v2 = useForm(f2, {
  code: [obrigatorio('Código obrigatório')],
  password: [obrigatorio('Nova senha obrigatória'), minimo(6, 'A senha deve ter pelo menos 6 caracteres')],
  confirmPassword: [obrigatorio('Confirme a nova senha'), (v, f) => (v !== f.password ? 'As senhas não conferem' : null)],
})

function zerar() {
  passo.value = 'email'
  Object.assign(f1, { email: '' }); Object.assign(f2, { email: '', code: '', password: '', confirmPassword: '' })
  v1.limpar(); v2.limpar()
}

async function pedirCodigo() {
  if (!(await v1.validar())) return
  enviando.value = true
  try {
    const r = await presenter.sendPasswordResetEmail(f1.email.trim())
    if (r?.success) { f2.email = f1.email.trim(); passo.value = 'reset'; toast.ok('Código enviado! Verifique sua caixa de entrada.') }
    else toast.erro('Não encontramos esse e-mail. Verifique e tente novamente.')
  } catch { toast.erro('Ocorreu um erro ao enviar o código. Tente novamente em instantes.') }
  finally { enviando.value = false }
}

async function trocarSenha() {
  if (!(await v2.validar())) return
  enviando.value = true
  try {
    const r = await presenter.resetPassword(f2.email, f2.code.trim(), f2.password)
    if (r?.success) { toast.ok('Senha alterada com sucesso! Já pode fazer login.'); aberto.value = false }
    else toast.erro('Código inválido ou expirado. Solicite um novo código.')
  } catch { toast.erro('Ocorreu um erro ao alterar a senha. Tente novamente em instantes.') }
  finally { enviando.value = false }
}
</script>

<template>
  <UiDialogo v-model="aberto" titulo="Recuperar senha" tamanho="p" @fechado="zerar">
    <div class="rs">
      <span class="rs-ic"><PhLockKey :size="30" weight="duotone" aria-hidden="true" /></span>
      <form v-if="passo === 'email'" class="rs-f" novalidate @submit.prevent="pedirCodigo">
        <p>Digite o e-mail da sua conta e enviaremos um código de recuperação.</p>
        <UiCampo v-slot="{ aria }" rotulo="E-mail" nome="email" :erro="v1.erros.email">
          <input v-bind="aria" v-model="f1.email" data-foco-inicial class="input" type="email" inputmode="email" autocomplete="email" placeholder="Digite o e-mail da sua conta" />
        </UiCampo>
        <UiButton type="submit" bloco :carregando="enviando">Enviar código</UiButton>
      </form>
      <form v-else class="rs-f" novalidate @submit.prevent="trocarSenha">
        <p>Insira o código recebido no seu e-mail e defina uma nova senha.</p>
        <UiCampo v-slot="{ aria }" rotulo="E-mail"><input v-bind="aria" :value="f2.email" class="input" disabled /></UiCampo>
        <UiCampo v-slot="{ aria }" rotulo="Código recebido por e-mail" nome="code" :erro="v2.erros.code">
          <input v-bind="aria" v-model="f2.code" data-foco-inicial class="input num" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="Digite o código de 6 dígitos" />
        </UiCampo>
        <UiCampo v-slot="{ aria }" rotulo="Nova senha" nome="password" :erro="v2.erros.password">
          <UiSenha v-model="f2.password" :aria="aria" autocomplete="new-password" placeholder="Digite a nova senha" />
        </UiCampo>
        <UiCampo v-slot="{ aria }" rotulo="Repita a nova senha" nome="confirmPassword" :erro="v2.erros.confirmPassword">
          <UiSenha v-model="f2.confirmPassword" :aria="aria" autocomplete="new-password" placeholder="Repita a nova senha" />
        </UiCampo>
        <UiButton type="submit" bloco :carregando="enviando">Alterar senha</UiButton>
      </form>
    </div>
  </UiDialogo>
</template>

<style scoped>
.rs { padding: 8px 28px 28px; display: grid; gap: 16px; }
.rs-ic { width: 60px; height: 60px; border-radius: 18px; display: grid; place-items: center; background: var(--ipe-3); color: #7A4F00; }
.rs-f { display: grid; gap: 16px; }
.rs-f > p { color: var(--tinta-2); }
</style>
