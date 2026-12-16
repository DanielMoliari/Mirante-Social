import type * as Leaflet from 'leaflet'

let promessa: Promise<typeof Leaflet> | null = null

/** Carrega o Leaflet do pacote (nada de CDN em tempo de execução) só quando uma tela de mapa pede. */
export function carregarLeaflet(): Promise<typeof Leaflet> {
  promessa ??= (async () => {
    const [L] = await Promise.all([import('leaflet'), import('leaflet/dist/leaflet.css')])
    return ((L as unknown as { default?: typeof L }).default ?? L)
  })()
  return promessa
}

/** Remove o mapa sem deixar a animação de zoom em andamento disparar depois, quando ele já não existe. */
export function encerrarMapa(mapa: Leaflet.Map | null) {
  if (!mapa) return
  ;(mapa as unknown as { _animatingZoom: boolean })._animatingZoom = false
  mapa.remove()
}

export const TILES = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
export const ATRIBUICAO = '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'

/** Coordenada estável por projeto quando falta lat/lng: não pula de lugar a cada abertura do mapa. */
export function coordenadasDe(p: { id: number; lat?: number | string | null; lng?: number | string | null }, centro: [number, number]): [number, number] {
  if (p.lat && p.lng) return [Number(p.lat), Number(p.lng)]
  const a = Math.sin(p.id * 12.9898) * 43758.5453, b = Math.sin(p.id * 78.233) * 12345.6789
  return [centro[0] + ((a - Math.floor(a)) - .5) * 0.02, centro[1] + ((b - Math.floor(b)) - .5) * 0.02]
}
