import { h, render } from 'vue'
import { PhMountains } from '@phosphor-icons/vue'
import { Map as Mapa, Marker, Popup, NavigationControl, AttributionControl, LngLatBounds, addProtocol, setWorkerUrl, type GeoJSONSource, type IControl, type LngLatLike } from 'maplibre-gl'
import { Protocol } from 'pmtiles'
import worker from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import figtree from '@fontsource-variable/figtree/files/figtree-latin-wght-normal.woff2?url'
import 'maplibre-gl/dist/maplibre-gl.css'
import { estilo } from './mapaEstilo'
import type { MapaSite, Marcador, OpcoesMapa, OpcoesMarcador, Ponto } from './mapa'

setWorkerUrl(worker)
addProtocol('pmtiles', new Protocol().tile)
// O MapLibre desenha as letras com as fontes da página e lê o peso no nome: dois apelidos para o mesmo arquivo do site.
const fontes = ['Mirante Semibold', 'Mirante Bold'].map(n => { const f = new FontFace(n, `url(${figtree})`, { weight: '300 900' }); document.fonts.add(f); return f })

/** O recorte hospedado no site. Fora dele (outra cidade no cadastro), entram as imagens do OpenStreetMap. */
const REGIAO = { o: -42.98, s: -22.5, l: -42.1, n: -22.1 }
const naRegiao = (lat: number, lng: number) => lng > REGIAO.o && lng < REGIAO.l && lat > REGIAO.s && lat < REGIAO.n
const ll = (p: Ponto): LngLatLike => [p[1], p[0]]
const PORTUGUES = {
  'Map.Title': 'Mapa', 'Marker.Title': 'Marcador', 'Popup.Close': 'Fechar', 'NavigationControl.ZoomIn': 'Aproximar', 'NavigationControl.ZoomOut': 'Afastar',
  'AttributionControl.ToggleAttribution': 'Mostrar de onde vêm os dados do mapa', 'AttributionControl.MapFeedback': 'Comentar o mapa',
}

/** Botão que inclina o mapa e levanta as montanhas de verdade. */
class Montanhas implements IControl {
  private el = document.createElement('div')
  private ligado = false
  onAdd(m: Mapa) {
    this.el.className = 'maplibregl-ctrl maplibregl-ctrl-group'
    const b = document.createElement('button')
    b.type = 'button'; b.className = 'bt-serra'; b.title = 'Ver as montanhas'; b.setAttribute('aria-label', 'Ver as montanhas'); b.setAttribute('aria-pressed', 'false')
    render(h(PhMountains, { size: 24, weight: 'fill', 'aria-hidden': 'true' }), b)
    b.addEventListener('click', () => {
      this.ligado = !this.ligado
      b.setAttribute('aria-pressed', String(this.ligado))
      m.setLayoutProperty('casas-3d', 'visibility', this.ligado ? 'visible' : 'none')
      for (const g of [m.dragRotate, m.touchPitch]) if (this.ligado) g.enable(); else g.disable()
      if (this.ligado) { m.touchZoomRotate.enableRotation(); m.setTerrain({ source: 'terreno', exaggeration: 1.25 }) } else m.touchZoomRotate.disableRotation()
      m.easeTo(this.ligado ? { pitch: 64, bearing: -24, zoom: Math.min(m.getZoom(), 13.2), duration: 1400 } : { pitch: 0, bearing: 0, duration: 900 })
      if (!this.ligado) m.once('moveend', () => { if (!this.ligado) m.setTerrain(null) })
    })
    this.el.append(b)
    return this.el
  }
  onRemove() { this.el.remove() }
}

export async function criar(el: HTMLElement, o: Required<OpcoesMapa>): Promise<MapaSite> {
  await Promise.all(fontes.map(f => f.load().catch(() => null)))
  // O zoom do site segue a conta do Leaflet (imagens de 256); o do MapLibre é sempre um a menos.
  const m = new Mapa({
    container: el, style: estilo(location.origin), center: ll(o.centro), zoom: o.zoom - 1, minZoom: 4, maxZoom: 18, maxPitch: 75,
    attributionControl: false, locale: PORTUGUES, scrollZoom: o.rolar, dragPan: o.arrastar, dragRotate: false, pitchWithRotate: true, touchPitch: false,
  })
  m.touchZoomRotate.disableRotation(); m.keyboard.disableRotation()
  m.addControl(new AttributionControl({ compact: el.clientWidth < 500 }), 'bottom-right')
  m.addControl(new NavigationControl({ showCompass: false }), o.controles)
  if (o.montanhas) m.addControl(new Montanhas(), o.controles)

  let pronto = false
  await new Promise<void>((ok, ruim) => {
    m.once('style.load', () => { pronto = true; ok() })
    m.on('error', e => { if (!pronto) { m.remove(); ruim(e.error) } })
  })

  let semRuas = false
  const conferirRegiao = () => {
    const c = m.getCenter(), v = semRuas || m.getZoom() < 7.5 || !naRegiao(c.lat, c.lng) ? 'visible' : 'none'
    if (m.getLayoutProperty('fora', 'visibility') !== v) m.setLayoutProperty('fora', 'visibility', v)
  }
  m.on('moveend', conferirRegiao); conferirRegiao()
  // Se o arquivo das ruas não abrir, as imagens do OpenStreetMap cobrem o buraco.
  m.on('error', e => { if ((e as { sourceId?: string }).sourceId === 'ruas' && !semRuas) { semRuas = true; conferirRegiao() } })

  let balao: Popup | null = null, dono: HTMLElement | null = null
  const fechar = () => { balao?.remove(); balao = null; dono = null }
  // composedPath e não closest: ao ser selecionado, o pino troca de desenho no meio do clique e o alvo original sai da página
  const foraDoPin = (e: { originalEvent: Event }) => !e.originalEvent.composedPath().some(n => (n as Element).classList?.contains('pin-wrap'))
  m.on('click', e => { if (foraDoPin(e)) fechar() })
  el.addEventListener('keydown', e => { if (e.key === 'Escape' && balao) { e.stopPropagation(); const d = dono; fechar(); d?.focus() } })

  return {
    motor: 'gl',
    ver(p, z, animar = true) { if (animar) m.easeTo({ center: ll(p), zoom: z - 1, duration: 700 }); else m.jumpTo({ center: ll(p), zoom: z - 1 }) },
    zoom: () => m.getZoom() + 1,
    enquadrar(ps, zm) { const b = new LngLatBounds(), lado = el.clientWidth < 500 ? 34 : 60; ps.forEach(p => b.extend(ll(p))); m.fitBounds(b, { padding: { top: 120, bottom: 100, left: lado, right: lado }, maxZoom: zm - 1, animate: false }) },
    marcador(k: OpcoesMarcador): Marcador {
      const caixa = document.createElement('div')
      caixa.className = 'pin-wrap' + (k.fixo ? ' fixo' : '') + (k.arrastavel ? ' arrasta' : '')
      caixa.append(k.el)
      const mk = new Marker({ element: caixa, anchor: 'bottom', draggable: !!k.arrastavel }).setLngLat(ll(k.em)).addTo(m)
      const ordem = () => { caixa.style.zIndex = String(Math.round((90 - mk.getLngLat().lat) * 500)) } // quem está mais ao sul fica na frente
      ordem()
      if (k.fixo) { caixa.setAttribute('role', 'img') } else { caixa.tabIndex = 0; caixa.setAttribute('role', 'button'); caixa.title = k.titulo }
      caixa.setAttribute('aria-label', k.titulo)
      let visivel = true
      const abrir = () => {
        if (!k.balao || !visivel) return
        if (m.isMoving()) { m.once('moveend', abrir); return }
        fechar()
        balao = new Popup({ anchor: 'bottom', offset: 54, closeOnClick: false, maxWidth: 'none', focusAfterOpen: false }).setLngLat(mk.getLngLat()).setDOMContent(k.balao()).addTo(m)
        dono = caixa
        // traz o balão inteiro para dentro da tela
        const b = balao.getElement().getBoundingClientRect(), t = el.getBoundingClientRect()
        const dx = Math.min(0, b.left - t.left - 24) || Math.max(0, b.right - t.right + 24), dy = Math.min(0, b.top - t.top - 80)
        if (dx || dy) m.panBy([dx, dy], { duration: 350 })
      }
      const clicar = () => { if (dono === caixa) { fechar(); return } k.aoClicar?.(); abrir() }
      if (!k.fixo && !k.arrastavel) {
        caixa.addEventListener('click', clicar)
        caixa.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); clicar() } })
      }
      mk.on('dragend', () => { const p = mk.getLngLat(); ordem(); k.aoArrastar?.([p.lat, p.lng]) })
      return {
        mover: p => { mk.setLngLat(ll(p)); ordem() },
        mostrar(v) { if (v === visivel) return; visivel = v; if (v) mk.addTo(m); else { if (dono === caixa) fechar(); mk.remove() } },
        trocar: e => { caixa.replaceChildren(e) },
        abrir,
      }
    },
    aoClicar: fn => { m.on('click', e => { if (foraDoPin(e)) fn([e.lngLat.lat, e.lngLat.lng]) }) },
    calor(ps) {
      if (ps) (m.getSource('calor') as GeoJSONSource).setData({ type: 'MultiPoint', coordinates: ps.map(p => [p[1], p[0]]) })
      m.setLayoutProperty('calor', 'visibility', ps ? 'visible' : 'none')
    },
    circulo([lat, lng], metros) {
      const r = metros / 111320
      const coordinates = [Array.from({ length: 73 }, (_, i) => [lng + (Math.cos(i / 36 * Math.PI) * r) / Math.cos(lat * Math.PI / 180), lat + Math.sin(i / 36 * Math.PI) * r])]
      m.addSource('anel', { type: 'geojson', data: { type: 'Polygon', coordinates } })
      m.addLayer({ id: 'anel-f', type: 'fill', source: 'anel', paint: { 'fill-color': '#FFC21A', 'fill-opacity': .14 } }, 'n-rio')
      m.addLayer({ id: 'anel-l', type: 'line', source: 'anel', layout: { 'line-cap': 'round' }, paint: { 'line-color': '#FFC21A', 'line-width': 4, 'line-dasharray': [.1, 2.4] } }, 'n-rio')
    },
    medir: () => { m.resize() },
    destruir: () => { fechar(); m.remove() },
  }
}
