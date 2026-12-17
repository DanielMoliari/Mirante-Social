import { computed } from 'vue'
import { corValida, tintaSobre, tintaLegivel, misturar, urlSegura, zapLink, rotaLink, listaDePublicos, imagemUrl } from './texto'

export interface DadosProjeto {
  id?: number; name: string; description: string; color?: string; address?: string; district?: string; city?: string; state?: string
  zip?: string; phone?: string; email?: string; site?: string; area?: string; targets?: string | string[]; needs?: string
  mission?: string; instagram?: string; facebook?: string; hours?: string; image?: string; lat?: number | string | null; lng?: number | string | null
}
export interface DadosPagina { id?: number; url?: string; template?: number; caption?: string; gallery_images?: string | string[] }

/** Tudo que as duas páginas de projeto calculam a partir dos dados: cores, links seguros, galeria. */
export function usarProjeto(getProjeto: () => DadosProjeto, getPagina: () => DadosPagina | undefined) {
  const cor = computed(() => corValida(getProjeto().color))
  const estilo = computed(() => {
    const c = cor.value
    return {
      '--ac': c,
      '--ac-sobre': tintaSobre(c),
      '--ac-tinta': tintaLegivel(c),
      '--ac-escuro': misturar(c, '#000000', .62),
      '--ac-palido': misturar(c, '#FFFFFF', .9),
      '--ac-claro': misturar(c, '#FFFFFF', .72),
    } as Record<string, string>
  })
  const capa = computed(() => (getProjeto().image ? imagemUrl(getProjeto().image) : null))
  const galeria = computed<string[]>(() => {
    const bruto = getPagina()?.gallery_images
    try {
      const l = typeof bruto === 'string' ? JSON.parse(bruto) : bruto
      return Array.isArray(l) ? l.filter((x: unknown): x is string => typeof x === 'string').slice(0, 6).map(imagemUrl) : []
    } catch { return [] }
  })
  const publicos = computed(() => listaDePublicos(getProjeto().targets))
  const zap = computed(() => zapLink(getProjeto().phone, `Olá! Vi a página do projeto "${getProjeto().name}" no Mirante Social e gostaria de saber mais.`))
  const rota = computed(() => rotaLink({ address: getProjeto().address, district: getProjeto().district, city: getProjeto().city, state: getProjeto().state, lat: getProjeto().lat, lng: getProjeto().lng }))
  const site = computed(() => urlSegura(getProjeto().site))
  const instagram = computed(() => urlSegura(getProjeto().instagram))
  const facebook = computed(() => urlSegura(getProjeto().facebook))
  const tel = computed(() => (getProjeto().phone ?? '').replace(/[^\d+]/g, ''))
  const endereco = computed(() => [getProjeto().address, getProjeto().district].filter(Boolean).join(', '))
  const cidade = computed(() => [getProjeto().city, getProjeto().state].filter(Boolean).join(' / '))
  const temCoord = computed(() => !!(getProjeto().lat && getProjeto().lng))
  return { cor, estilo, capa, galeria, publicos, zap, rota, site, instagram, facebook, tel, endereco, cidade, temCoord }
}
