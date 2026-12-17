<script setup lang="ts">
import { ref, reactive } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import LayoutAcesso from '@/components/LayoutAcesso.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiCampo from '@/components/ui/UiCampo.vue'
import UiSenha from '@/components/ui/UiSenha.vue'
import ForgotPasswordModal from './ForgotPasswordModal.vue'
import { PresenterUsuario } from './Presenters/PresenterUsuario'
import { useForm, obrigatorio, email, minimo } from '@/composables/useForm'
import { useAuth } from '@/stores/auth'
import { toast } from '@/composables/useToast'

const router = useRouter()
const route = useRoute()
const auth = useAuth()
const presenter = new PresenterUsuario()
const form = reactive({ email: '', password: '' })
const { erros, campo, validar } = useForm(form, {
  email: [obrigatorio('Digite seu e-mail'), email('Digite um e-mail válido')],
  password: [obrigatorio('Digite sua senha'), minimo(6, 'A senha tem pelo menos 6 caracteres')],
})
const enviando = ref(false)
const esqueci = ref(false)

// só volta para caminhos internos
const destino = () => {
  const n = route.query.next
  return typeof n === 'string' && n.startsWith('/') && !n.startsWith('//') ? n : '/'
}

async function entrar() {
  if (!(await validar())) { toast.erro('Confira o e-mail e a senha.'); return }
  enviando.value = true
  try {
    const r = await presenter.login(form.email.trim(), form.password)
    if (r && r.success) {
      auth.entrou(r.data?.name ?? null)
      toast.ok('Pronto, você entrou.')
      router.push(destino())
    } else {
      toast.erro('E-mail ou senha não conferem. Tente de novo.')
    }
  } finally { enviando.value = false }
}
</script>

<template>
  <LayoutAcesso titulo="Entrar" texto="Para cadastrar um projeto ou mudar algo nos seus.">
    <form class="form" novalidate @submit.prevent="entrar">
      <UiCampo v-slot="{ aria }" rotulo="E-mail" nome="email" :erro="erros.email">
        <input v-bind="aria" v-model="form.email" class="input" type="email" inputmode="email" autocomplete="email" placeholder="Digite seu e-mail" @blur="campo('email')" />
      </UiCampo>
      <UiCampo v-slot="{ aria }" rotulo="Senha" nome="password" :erro="erros.password">
        <UiSenha v-model="form.password" :aria="aria" autocomplete="current-password" placeholder="Digite sua senha" @blur="campo('password')" />
      </UiCampo>
      <div class="links">
        <button type="button" class="lk" @click="esqueci = true">Esqueci minha senha</button>
        <RouterLink class="lk" to="/createUser">Criar uma conta</RouterLink>
      </div>
      <UiButton type="submit" tamanho="g" bloco :carregando="enviando">Entrar</UiButton>
    </form>
    <ForgotPasswordModal v-model="esqueci" />
  </LayoutAcesso>
</template>

<style scoped>
.form { display: grid; gap: 18px; }
.links { display: flex; justify-content: space-between; gap: 12px; flex-wrap: wrap; }
.lk { min-height: 44px; display: inline-flex; align-items: center; font-weight: 700; color: var(--mata); text-decoration: underline; text-decoration-color: var(--ipe); text-decoration-thickness: 2px; text-underline-offset: 4px; }
.lk:hover { color: var(--serra); }
</style>
