<script setup lang="ts">
import { ref, reactive } from 'vue'
import LayoutAcesso from '@/components/LayoutAcesso.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiCampo from '@/components/ui/UiCampo.vue'
import UiSenha from '@/components/ui/UiSenha.vue'
import ModalEmailValidation from './ModalEmailValidation.vue'
import { PresenterUsuario } from './Presenters/PresenterUsuario'
import { useForm, obrigatorio, email, minimo } from '@/composables/useForm'
import { toast } from '@/composables/useToast'

const presenter = new PresenterUsuario()
const form = reactive({ name: '', email: '', password: '' })
const { erros, campo, validar } = useForm(form, {
  name: [obrigatorio('Nome obrigatório')],
  email: [obrigatorio('E-mail obrigatório'), email('Digite um e-mail válido')],
  password: [obrigatorio('Senha obrigatória'), minimo(6, 'A senha deve ter pelo menos 6 caracteres')],
})
const enviando = ref(false)
const mostrarModal = ref(false)

async function criar() {
  if (!(await validar())) return
  enviando.value = true
  try {
    const r = await presenter.createUser(form.name.trim(), form.email.trim(), form.password)
    if (r && r.success) mostrarModal.value = true
    else toast.erro('Não foi possível criar a conta. Confira os dados: o e-mail pode já estar em uso.')
  } finally { enviando.value = false }
}
</script>

<template>
  <LayoutAcesso titulo="Criar conta gratuita" texto="Junte-se à comunidade" :semente="6">
    <form class="form" novalidate @submit.prevent="criar">
      <UiCampo v-slot="{ aria }" rotulo="Nome completo" nome="name" :erro="erros.name">
        <input v-bind="aria" v-model="form.name" class="input" type="text" autocomplete="name" placeholder="Seu nome completo" @blur="campo('name')" />
      </UiCampo>
      <UiCampo v-slot="{ aria }" rotulo="E-mail" nome="email" :erro="erros.email">
        <input v-bind="aria" v-model="form.email" class="input" type="email" inputmode="email" autocomplete="email" placeholder="Digite seu e-mail" @blur="campo('email')" />
      </UiCampo>
      <UiCampo v-slot="{ aria }" rotulo="Senha" nome="password" :erro="erros.password" dica="Use pelo menos 6 caracteres.">
        <UiSenha v-model="form.password" :aria="aria" autocomplete="new-password" placeholder="Crie uma senha" @blur="campo('password')" />
      </UiCampo>
      <UiButton type="submit" tamanho="g" bloco :carregando="enviando">Criar conta</UiButton>
      <p class="ja">Já tem conta? <RouterLink to="/login">Entrar</RouterLink></p>
    </form>
    <ModalEmailValidation v-if="mostrarModal" :email="form.email.trim()" @close="mostrarModal = false" />
  </LayoutAcesso>
</template>

<style scoped>
.form { display: grid; gap: 18px; }
.ja { text-align: center; color: var(--tinta-2); }
.ja a { font-weight: 700; color: var(--mata); text-decoration-color: var(--ipe); text-decoration-thickness: 2px; }
</style>
