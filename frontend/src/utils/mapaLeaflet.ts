import * as Leaflet from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { criarCamadaCalor } from './calor'
import type { MapaSite, OpcoesMapa, OpcoesMarcador, Marcador, Ponto } from './mapa'

const L = (Leaflet as unknown as { default?: typeof Leaflet }).default ?? Leaflet
const TILES = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
const ATRIBUICAO = '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'
const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** Mapa de reserva, com as imagens prontas do OpenStreetMap. */
export function criar(el: HTMLElement, o: Required<OpcoesMapa>): MapaSite {
  const mapa = L.map(el, { zoomControl: false, scrollWheelZoom: o.rolar, dragging: o.arrastar }).setView(o.centro, o.zoom)
  L.tileLayer(TILES, { attribution: ATRIBUICAO, maxZoom: 19 }).addTo(mapa)
  L.control.zoom({ position: o.controles === 'top-left' ? 'topleft' : 'bottomright', zoomInTitle: 'Aproximar', zoomOutTitle: 'Afastar' }).addTo(mapa)
  let camada: ReturnType<ReturnType<typeof criarCamadaCalor>> | null = null
  const espera = setTimeout(() => mapa.invalidateSize(), 200)
  return {
    motor: 'leaflet',
    ver: (p, z, animar = true) => { mapa.setView(p, z, { animate: animar && !calmo() }) },
    zoom: () => mapa.getZoom(),
    enquadrar: (ps, zm) => { mapa.fitBounds(L.latLngBounds(ps), { padding: [60, 60], maxZoom: zm }) },
    marcador(m: OpcoesMarcador): Marcador {
      const icone = (e: HTMLElement) => L.divIcon({ className: 'pin-wrap', html: e, iconSize: [40, 52], iconAnchor: [20, 52], popupAnchor: [0, -50] })
      const k = L.marker(m.em, { icon: icone(m.el), title: m.titulo, alt: m.titulo, keyboard: !m.fixo, interactive: !m.fixo, draggable: !!m.arrastavel }).addTo(mapa)
      if (m.balao) k.bindPopup(m.balao(), { maxWidth: 300, minWidth: 280, autoPanPadding: [24, 80] })
      if (m.aoClicar) k.on('click', m.aoClicar)
      if (m.aoArrastar) k.on('dragend', () => { const p = k.getLatLng(); m.aoArrastar!([p.lat, p.lng]) })
      return { mover: p => { k.setLatLng(p) }, mostrar: v => { if (v) k.addTo(mapa); else k.remove() }, trocar: e => { k.setIcon(icone(e)) }, abrir: () => { k.openPopup() } }
    },
    aoClicar: fn => { mapa.on('click', e => fn([e.latlng.lat, e.latlng.lng])) },
    calor(ps: Ponto[] | null) {
      if (!ps) { if (camada) mapa.removeLayer(camada); camada = null; return }
      if (camada) camada.setLatLngs(ps)
      else { camada = new (criarCamadaCalor(L))(ps); camada.addTo(mapa) }
    },
    circulo: (p, r) => { L.circle(p, { radius: r, color: '#FFC21A', weight: 3, dashArray: '2 10', lineCap: 'round', fill: true, fillColor: '#FFC21A', fillOpacity: .12, interactive: false }).addTo(mapa) },
    medir: () => { mapa.invalidateSize() },
    // sem isto, a animação de zoom em andamento dispara depois que o mapa já não existe
    destruir: () => { clearTimeout(espera); (mapa as unknown as { _animatingZoom: boolean })._animatingZoom = false; mapa.remove() },
  }
}
