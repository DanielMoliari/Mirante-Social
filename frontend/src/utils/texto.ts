/** Sem acento e em minúsculas, para busca. */
export function normalizar(s: string | null | undefined): string {
  return (s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}

/** A API devolve target_audiences como texto JSON (às vezes já como lista). */
export function listaDePublicos(raw: unknown): string[] {
  try {
    const v = typeof raw === 'string' ? JSON.parse(raw) : raw
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []
  } catch {
    return []
  }
}

/** Só aceita http(s). Endereço sem esquema (instagram.com/x) ganha https://. Bloqueia javascript: e afins. */
export function urlSegura(valor: string | null | undefined): string | null {
  const v = (valor ?? '').trim()
  if (!v) return null
  const comEsquema = /^[a-z][a-z0-9+.-]*:/i.test(v) ? v : `https://${v}`
  try {
    const u = new URL(comEsquema)
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.toString() : null
  } catch {
    return null
  }
}

export function hostDe(url: string | null): string {
  if (!url) return ''
  try { return new URL(url).host.replace(/^www\./, '') } catch { return url }
}

export function zapLink(telefone: string | null | undefined, mensagem: string): string | null {
  const digitos = (telefone ?? '').replace(/\D/g, '')
  if (digitos.length < 10) return null
  const numero = digitos.startsWith('55') && digitos.length >= 12 ? digitos : `55${digitos}`
  return `https://wa.me/${numero}?text=${encodeURIComponent(mensagem)}`
}

export function rotaLink(p: { address?: string | null; district?: string | null; city?: string | null; state?: string | null; lat?: number | string | null; lng?: number | string | null }): string | null {
  if (p.lat && p.lng) return `https://www.google.com/maps/search/?api=1&query=${Number(p.lat)},${Number(p.lng)}`
  const partes = [p.address, p.district, p.city, p.state].filter(Boolean).join(', ')
  return partes ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(partes)}` : null
}

export const apiUrl = (import.meta.env.VITE_API_URL as string) ?? ''
/** Logo vindo da foto de perfil pública do projeto (carga de projetos reais): mostrado em círculo. */
export const ehLogo = (caminho?: string | null) => !!caminho && caminho.includes('projectsImages/logos/')
export const imagemUrl = (caminho?: string | null) => (caminho ? (caminho.startsWith('http') ? caminho : `${apiUrl}/storage/${caminho}`) : '')

/** Cor #rrggbb válida, senão a cor padrão da marca. */
export function corValida(c: string | null | undefined, padrao = '#0B6670'): string {
  return /^#[0-9a-f]{6}$/i.test((c ?? '').trim()) ? (c as string).trim() : padrao
}

/** Preto ou branco, o que tiver mais contraste sobre a cor. */
export function tintaSobre(hex: string): string {
  const n = parseInt(hex.slice(1), 16)
  const lin = (v: number) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }
  const L = .2126 * lin((n >> 16) & 255) + .7152 * lin((n >> 8) & 255) + .0722 * lin(n & 255)
  return L > .35 ? '#0F2F3D' : '#FFFFFF'
}

export function misturar(hex: string, com: string, quanto: number): string {
  const a = parseInt(hex.slice(1), 16), b = parseInt(com.slice(1), 16)
  const mix = (s: number) => Math.round(((a >> s) & 255) * (1 - quanto) + ((b >> s) & 255) * quanto)
  return `rgb(${mix(16)}, ${mix(8)}, ${mix(0)})`
}

/** Escurece a cor até ter pelo menos 4,5:1 de contraste sobre branco: serve para texto colorido na página do projeto. */
export function tintaLegivel(hex: string): string {
  const lin = (v: number) => { v /= 255; return v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4 }
  const lum = (n: number) => .2126 * lin((n >> 16) & 255) + .7152 * lin((n >> 8) & 255) + .0722 * lin(n & 255)
  const n = parseInt(hex.slice(1), 16)
  for (let q = 0; q <= 1; q += .05) {
    const mix = (s: number) => Math.round(((n >> s) & 255) * (1 - q))
    const m = (mix(16) << 16) | (mix(8) << 8) | mix(0)
    if (1.05 / (lum(m) + .05) >= 4.5) return '#' + m.toString(16).padStart(6, '0')
  }
  return '#000000'
}
