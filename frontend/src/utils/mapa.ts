import { CENTRO } from '@/data/areas'

/** Um mapa só para o site inteiro. Duas implementações com a mesma interface:
 *  mapaGl.ts (MapLibre, desenho próprio, arquivos hospedados aqui) e mapaLeaflet.ts (reserva para aparelhos sem WebGL). */
export type Ponto = [number, number] // lat, lng

export interface OpcoesMarcador {
  em: Ponto
  el: HTMLElement
  titulo: string
  balao?: () => HTMLElement
  arrastavel?: boolean
  fixo?: boolean // só enfeite: sem foco nem clique
  aoClicar?: () => void
  aoArrastar?: (p: Ponto) => void
}
export interface Marcador { mover(p: Ponto): void; mostrar(v: boolean): void; trocar(el: HTMLElement): void; abrir(): void }

export interface MapaSite {
  motor: 'gl' | 'leaflet'
  ver(p: Ponto, zoom: number, animar?: boolean): void
  zoom(): number
  enquadrar(pontos: Ponto[], zoomMax: number): void
  marcador(o: OpcoesMarcador): Marcador
  aoClicar(fn: (p: Ponto) => void): void
  calor(pontos: Ponto[] | null): void
  circulo(p: Ponto, metros: number): void
  medir(): void
  destruir(): void
}
export interface OpcoesMapa { centro?: Ponto; zoom?: number; rolar?: boolean; arrastar?: boolean; controles?: 'bottom-right' | 'top-left'; montanhas?: boolean /* botão que inclina o mapa e levanta a serra (só no motor novo) */ }

function temWebgl2(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
    return !!gl
  } catch { return false }
}

export async function criarMapa(el: HTMLElement, o: OpcoesMapa = {}): Promise<MapaSite> {
  const op = { centro: CENTRO, zoom: 13, rolar: true, arrastar: true, controles: 'bottom-right' as const, montanhas: false, ...o }
  if (temWebgl2() && !new URLSearchParams(location.search).has('mapa-simples')) {
    try { return await (await import('./mapaGl')).criar(el, op) } catch (e) { console.warn('Mapa novo indisponível, usando o simples.', e); el.replaceChildren() }
  }
  return (await import('./mapaLeaflet')).criar(el, op)
}

/** Coordenada estável por projeto quando falta lat/lng: não pula de lugar a cada abertura do mapa. */
export function coordenadasDe(p: { id: number; lat?: number | string | null; lng?: number | string | null }, centro: Ponto): Ponto {
  if (p.lat && p.lng) return [Number(p.lat), Number(p.lng)]
  const a = Math.sin(p.id * 12.9898) * 43758.5453, b = Math.sin(p.id * 78.233) * 12345.6789
  return [centro[0] + ((a - Math.floor(a)) - .5) * 0.02, centro[1] + ((b - Math.floor(b)) - .5) * 0.02]
}
