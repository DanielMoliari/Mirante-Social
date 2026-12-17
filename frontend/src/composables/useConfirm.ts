import { reactive } from 'vue'

export interface PedidoConfirma {
  aberto: boolean
  titulo: string
  texto: string
  confirmar: string
  perigo: boolean
  resolver: ((v: boolean) => void) | null
}
export const pedido = reactive<PedidoConfirma>({ aberto: false, titulo: '', texto: '', confirmar: 'Confirmar', perigo: false, resolver: null })

export function confirmar(o: { titulo: string; texto: string; confirmar?: string; perigo?: boolean }): Promise<boolean> {
  return new Promise(resolve => {
    Object.assign(pedido, { aberto: true, titulo: o.titulo, texto: o.texto, confirmar: o.confirmar ?? 'Confirmar', perigo: !!o.perigo, resolver: resolve })
  })
}
export function responder(v: boolean) {
  pedido.aberto = false
  pedido.resolver?.(v)
  pedido.resolver = null
}
