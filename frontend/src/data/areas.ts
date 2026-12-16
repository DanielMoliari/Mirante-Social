import type { Component } from 'vue'
import {
  PhGraduationCap, PhHeartbeat, PhMaskHappy, PhPersonSimpleRun, PhPlant, PhHandHeart,
  PhSquaresFour, PhBaby, PhUsersThree, PhUser, PhPersonSimpleWalk, PhMapPin,
} from '@phosphor-icons/vue'

export interface Area {
  nome: string
  icone: Component
  cor: string      // tinta, pin e borda
  fundo: string    // fundo claro do selo
}

// Mesmos nomes que a API já grava em activity_area.
export const AREAS: Area[] = [
  { nome: 'Educação', icone: PhGraduationCap, cor: 'var(--a-educacao)', fundo: 'var(--a-educacao-bg)' },
  { nome: 'Saúde', icone: PhHeartbeat, cor: 'var(--a-saude)', fundo: 'var(--a-saude-bg)' },
  { nome: 'Cultura', icone: PhMaskHappy, cor: 'var(--a-cultura)', fundo: 'var(--a-cultura-bg)' },
  { nome: 'Esporte', icone: PhPersonSimpleRun, cor: 'var(--a-esporte)', fundo: 'var(--a-esporte-bg)' },
  { nome: 'Meio Ambiente', icone: PhPlant, cor: 'var(--a-ambiente)', fundo: 'var(--a-ambiente-bg)' },
  { nome: 'Assistência Social', icone: PhHandHeart, cor: 'var(--a-assistencia)', fundo: 'var(--a-assistencia-bg)' },
]

export const TODAS: Area = { nome: 'Todos', icone: PhSquaresFour, cor: 'var(--serra)', fundo: 'var(--bruma-2)' }
const PADRAO: Area = { nome: 'Geral', icone: PhMapPin, cor: 'var(--serra-3)', fundo: 'var(--bruma-2)' }

export function areaDe(nome?: string | null): Area {
  if (!nome) return PADRAO
  return AREAS.find(a => a.nome === nome) ?? { ...PADRAO, nome }
}

export const PUBLICOS = [
  { nome: 'Crianças', icone: PhBaby },
  { nome: 'Adolescentes', icone: PhUsersThree },
  { nome: 'Adultos', icone: PhUser },
  { nome: 'Idosos', icone: PhPersonSimpleWalk },
]

// Centro de Nova Friburgo: ponto de partida de todos os mapas.
export const CENTRO: [number, number] = [-22.2817, -42.5311]
