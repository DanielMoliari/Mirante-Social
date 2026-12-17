import { reactive } from 'vue'

export type TipoAviso = 'ok' | 'erro' | 'info'
export interface Aviso { id: number; tipo: TipoAviso; texto: string }

const avisos = reactive<Aviso[]>([])
let seq = 0

function mostrar(tipo: TipoAviso, texto: string, ms = 5200) {
  const id = ++seq
  avisos.push({ id, tipo, texto })
  window.setTimeout(() => fechar(id), tipo === 'erro' ? ms + 2000 : ms)
}
function fechar(id: number) {
  const i = avisos.findIndex(a => a.id === id)
  if (i > -1) avisos.splice(i, 1)
}

export const toast = {
  ok: (t: string) => mostrar('ok', t),
  erro: (t: string) => mostrar('erro', t),
  info: (t: string) => mostrar('info', t),
}
export function useAvisos() { return { avisos, fechar } }
