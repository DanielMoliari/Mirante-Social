/* eslint-disable @typescript-eslint/no-explicit-any -- validadores genéricos servem a formulários de formatos diferentes */
import { reactive, nextTick } from 'vue'

export type Regra<T> = (valor: unknown, form: T) => string | null

export const obrigatorio = (msg: string): Regra<any> => v => {
  if (Array.isArray(v)) return v.length ? null : msg
  if (v instanceof File) return null
  return v === null || v === undefined || String(v).trim() === '' ? msg : null
}
export const email = (msg: string): Regra<any> => v => (!v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v).trim()) ? null : msg)
export const minimo = (n: number, msg: string): Regra<any> => v => (!v || String(v).length >= n ? null : msg)
export const tamanho = (n: number, msg: string): Regra<any> => v => (!v || String(v).trim().length === n ? null : msg)

/** Validação simples de formulário: mensagens por campo, foco no primeiro erro. */
export function useForm<T extends Record<string, any>>(form: T, regras: Partial<Record<keyof T, Regra<T>[]>>) {
  const erros = reactive<Record<string, string>>({})

  function campo(nome: keyof T): boolean {
    for (const r of regras[nome] ?? []) {
      const msg = r(form[nome], form)
      if (msg) { erros[nome as string] = msg; return false }
    }
    delete erros[nome as string]
    return true
  }

  async function validar(nomes?: (keyof T)[]): Promise<boolean> {
    const lista = nomes ?? (Object.keys(regras) as (keyof T)[])
    let primeiro: string | null = null
    let ok = true
    for (const n of lista) {
      if (!campo(n)) { ok = false; primeiro ??= n as string }
    }
    if (primeiro) {
      await nextTick()
      const el = document.querySelector<HTMLElement>(`[data-campo="${primeiro}"]`)
      el?.focus({ preventScroll: false })
      el?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    }
    return ok
  }

  function limpar() { for (const k of Object.keys(erros)) delete erros[k] }
  return { erros, campo, validar, limpar }
}
