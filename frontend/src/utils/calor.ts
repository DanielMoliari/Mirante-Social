/* eslint-disable @typescript-eslint/no-explicit-any -- as classes do Leaflet (L.Layer.extend) são dinâmicas */
/** Mapa de calor próprio (canvas): concentração de projetos, sem depender de plugin externo. */
export function criarCamadaCalor(L: any) {
  const paleta = (() => {
    const c = document.createElement('canvas'); c.width = 1; c.height = 256
    const x = c.getContext('2d')!
    const g = x.createLinearGradient(0, 0, 0, 256)
    g.addColorStop(0.35, '#2A6A8C'); g.addColorStop(0.6, '#1B6B50'); g.addColorStop(0.82, '#F2BE1A'); g.addColorStop(1, '#D9480F')
    x.fillStyle = g; x.fillRect(0, 0, 1, 256)
    return x.getImageData(0, 0, 1, 256).data
  })()

  return L.Layer.extend({
    initialize(this: any, pontos: Array<[number, number]>, raio = 48) { this._pontos = pontos; this._raio = raio },
    onAdd(this: any, mapa: any) {
      this._mapa = mapa
      this._cv = L.DomUtil.create('canvas', 'camada-calor')
      this._cv.style.pointerEvents = 'none'
      this._cv.style.maxWidth = 'none' // o painel do Leaflet tem largura zero: o max-width geral do site sumia com a camada
      mapa.getPanes().overlayPane.appendChild(this._cv)
      mapa.on('moveend zoomend resize', this._desenhar, this)
      this._desenhar()
    },
    onRemove(this: any, mapa: any) {
      mapa.getPanes().overlayPane.removeChild(this._cv)
      mapa.off('moveend zoomend resize', this._desenhar, this)
      this._mapa = null
    },
    setLatLngs(this: any, pontos: Array<[number, number]>) { this._pontos = pontos; if (this._mapa) this._desenhar() },
    _desenhar(this: any) {
      const m = this._mapa, tam = m.getSize(), cv = this._cv as HTMLCanvasElement
      cv.width = tam.x; cv.height = tam.y
      cv.style.width = tam.x + 'px'; cv.style.height = tam.y + 'px'
      L.DomUtil.setPosition(cv, m.containerPointToLayerPoint([0, 0]))
      const cx = cv.getContext('2d')!
      const r = this._raio
      for (const [lat, lng] of this._pontos) {
        const p = m.latLngToContainerPoint([lat, lng])
        const g = cx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r)
        g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)')
        cx.fillStyle = g; cx.fillRect(p.x - r, p.y - r, r * 2, r * 2)
      }
      const img = cx.getImageData(0, 0, tam.x, tam.y), d = img.data
      for (let i = 3; i < d.length; i += 4) {
        const a = d[i]
        if (!a) continue
        const k = Math.min(255, a * 2) * 4
        d[i - 3] = paleta[k]; d[i - 2] = paleta[k + 1]; d[i - 1] = paleta[k + 2]; d[i] = Math.min(235, a * 2.2)
      }
      cx.putImageData(img, 0, 0)
    },
  })
}
