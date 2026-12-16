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
  name: [obrigatorio('Digite seu nome')],
  email: [obrigatorio('Digite seu e-mail'), email('Digite um e-mail válido')],
  password: [obrigatorio('Crie uma senha'), minimo(6, 'Use pelo menos 6 caracteres')],
})
const enviando = ref(false)
const mostrarModal = ref(false)

async function criar() {
  if (!(await validar())) return
  enviando.value = true
  try {
    const r = await presenter.createUser(form.name.trim(), form.email.trim(), form.password)
    if (r && r.success) mostrarModal.value = true
    else toast.erro('Não deu para criar a conta. Talvez esse e-mail já tenha uma.')
  } finally { enviando.value = false }
}
</script>

<template>
  <LayoutAcesso titulo="Criar conta" texto="É de graça. Depois você confirma o e-mail e já pode cadastrar o projeto.">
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
