import { ref, computed } from 'vue'
import { defineStore } from 'pinia'
import { PresenterUsuario } from '@/Presenters/PresenterUsuario'

export const useAuth = defineStore('auth', () => {
  const nome = ref<string | null>(null)
  const logado = ref(false)
  const verificado = ref(false)
  const presenter = new PresenterUsuario()
  let pendente: Promise<void> | null = null

  const inicial = computed(() => (nome.value ? nome.value.trim().charAt(0).toUpperCase() : '?'))
  const primeiroNome = computed(() => (nome.value ?? '').trim().split(/\s+/)[0] ?? '')

  /** Confere a sessão uma vez; chamadas simultâneas compartilham a mesma requisição. */
  function verificar(forcar = false): Promise<void> {
    if (verificado.value && !forcar) return Promise.resolve()
    if (pendente) return pendente
    pendente = (async () => {
      try {
        const r = await presenter.verifyIfIsLogged()
        logado.value = !!(r && r.authenticated)
        nome.value = logado.value ? (r?.data?.name ?? null) : null
      } catch {
        logado.value = false; nome.value = null
      } finally {
        verificado.value = true
        pendente = null
      }
    })()
    return pendente
  }

  function entrou(n: string | null) { logado.value = true; nome.value = n; verificado.value = true }

  async function sair(): Promise<boolean> {
    const r = await presenter.logout()
    if (r?.success) { logado.value = false; nome.value = null; return true }
    return false
  }

  return { nome, logado, verificado, inicial, primeiroNome, verificar, entrou, sair }
})
