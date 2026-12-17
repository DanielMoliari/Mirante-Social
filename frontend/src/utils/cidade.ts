import lista from '@/data/bairros.json'
import { normalizar } from '@/utils/texto'
import type { ProjetoApi } from '@/types/projeto'

/** Moldura do mapa da Início. Os mesmos números de ferramentas/cidade/gerar.py. */
const LO0 = -42.97, LO1 = -42.11, LA1 = -22.125
export const MUNDO = { w: 28000, h: 12317 }
const merc = (lat: number) => Math.asinh(Math.tan((lat * Math.PI) / 180))
const ESC = MUNDO.w / (((LO1 - LO0) * Math.PI) / 180)

export function ponto(lat: number, lng: number): [number, number] {
  return [((lng - LO0) * Math.PI / 180) * ESC, (merc(LA1) - merc(lat)) * ESC]
}
/** Quantas unidades do mapa valem 1 km nesta latitude. */
export const KM = ESC / 6378.137 / Math.cos((22.3 * Math.PI) / 180)

export interface Bairro { nome: string; x: number; y: number; nivel: number }
export const BAIRROS: Bairro[] = (lista as [string, number, number, number][]).map(([nome, x, y, nivel]) => ({ nome, x, y, nivel }))

export function acharBairros(termo: string, max = 6): Bairro[] {
  const t = normalizar(termo.trim())
  if (!t) return []
  const peso = (b: Bairro) => { const n = normalizar(b.nome); return n === t ? 0 : n.startsWith(t) ? 1 : n.split(' ').some(p => p.startsWith(t)) ? 2 : n.includes(t) ? 3 : 9 }
  return BAIRROS.map(b => ({ b, p: peso(b) })).filter(o => o.p < 9).sort((a, c) => a.p - c.p || a.b.nivel - c.b.nivel).slice(0, max).map(o => o.b)
}

export const noMapa = (p: ProjetoApi) => !!p.lat && !!p.lng

/** Projetos do bairro: os que escreveram esse bairro no cadastro e os marcados a até 1,5 km dele. */
export function projetosPerto(b: Bairro, projetos: ProjetoApi[]): ProjetoApi[] {
  const alvo = normalizar(b.nome)
  const dist = (p: ProjetoApi) => { if (!noMapa(p)) return Infinity; const [x, y] = ponto(Number(p.lat), Number(p.lng)); return Math.hypot(x - b.x, y - b.y) / KM }
  return projetos.map(p => ({ p, d: normalizar(p.district) === alvo ? -1 + Math.min(dist(p), 99) / 100 : dist(p) }))
    .filter(o => o.d < 1.5).sort((a, c) => a.d - c.d).map(o => o.p)
}

/** Do mapa da Início para longitude e latitude (o contrário de ponto). */
export function lngLat(x: number, y: number): [number, number] {
  const g = 180 / Math.PI
  return [LO0 + (x / ESC) * g, Math.atan(Math.sinh(merc(LA1) - y / ESC)) * g]
}
