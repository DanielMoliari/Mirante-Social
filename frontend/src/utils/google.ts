/** Botão "Continuar com o Google". O script é do próprio Google: ele não permite hospedar uma cópia no site. */
interface Gsi {
  initialize(o: { client_id: string; callback: (r: { credential?: string }) => void; ux_mode: 'popup'; auto_select: boolean; itp_support: boolean }): void
  renderButton(el: HTMLElement, o: Record<string, string | number>): void
}
declare global { interface Window { google?: { accounts: { id: Gsi } } } }

let carga: Promise<Gsi> | null = null
function carregar(): Promise<Gsi> {
  carga ??= new Promise<Gsi>((ok, ruim) => {
    const s = document.createElement('script')
    s.src = 'https://accounts.google.com/gsi/client'; s.async = true
    const falhou = () => { carga = null; s.remove(); ruim(new Error('O botão do Google não carregou')) }
    const limite = setTimeout(falhou, 15000)
    s.onload = () => { clearTimeout(limite); if (window.google) ok(window.google.accounts.id); else falhou() }
    s.onerror = () => { clearTimeout(limite); falhou() }
    document.head.append(s)
  })
  return carga
}

export async function botaoGoogle(el: HTMLElement, aoEntrar: (credencial: string) => void): Promise<void> {
  const g = await carregar()
  g.initialize({ client_id: import.meta.env.VITE_GOOGLE_CLIENT_ID, callback: r => { if (r.credential) aoEntrar(r.credential) }, ux_mode: 'popup', auto_select: false, itp_support: true })
  g.renderButton(el, { type: 'standard', theme: 'outline', size: 'large', text: 'continue_with', shape: 'pill', logo_alignment: 'left', locale: 'pt-BR', width: Math.min(400, Math.floor(el.clientWidth)) })
}

/** O Google recusa login dentro do navegador embutido de alguns aplicativos. */
export const dentroDeApp = () => /Instagram|FBAN|FBAV|FB_IAB|; wv\)/i.test(navigator.userAgent)
