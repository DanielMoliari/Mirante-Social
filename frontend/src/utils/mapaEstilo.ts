import type { StyleSpecification, ExpressionSpecification, LayerSpecification } from 'maplibre-gl'
import { BAIRROS, lngLat } from '@/utils/cidade'

/** O desenho do mapa com ruas, nas mesmas cores do mapa da Início. Tudo hospedado no próprio site. */
// Apelidos da Figtree do site (ver mapaGl.ts): o MapLibre descobre o peso pelo nome da fonte.
const TEXTO = ['Mirante Semibold'], FORTE = ['Mirante Bold']
const z = (...p: number[]) => ['interpolate', ['exponential', 1.5], ['zoom'], ...p] as unknown as ExpressionSpecification
const tipo = (...k: string[]) => ['in', ['get', 'kind'], ['literal', k]] as unknown as ExpressionSpecification
const nome = ['coalesce', ['get', 'name:pt'], ['get', 'name']] as unknown as ExpressionSpecification
const linha = ['==', ['geometry-type'], 'LineString'] as unknown as ExpressionSpecification
const area = ['==', ['geometry-type'], 'Polygon'] as unknown as ExpressionSpecification
const e = (...f: ExpressionSpecification[]) => ['all', ...f] as unknown as ExpressionSpecification

const NOMES = BAIRROS.map(b => b.nome)
const bairros = { type: 'FeatureCollection' as const, features: BAIRROS.map((b, i) => ({ type: 'Feature' as const, properties: { nome: b.nome, nivel: b.nivel, ordem: i }, geometry: { type: 'Point' as const, coordinates: lngLat(b.x, b.y) } })) }

const ALTITUDE = ['interpolate', ['linear'], ['elevation'], 0, '#F2F7EE', 850, '#E6F0E0', 1000, '#D3E6D2', 1200, '#B7D6C6', 1550, '#93C0B8', 2000, '#79AEB4'] as unknown as ExpressionSpecification
const SOMBRA = { 'hillshade-method': 'standard' as const, 'hillshade-illumination-direction': 315, 'hillshade-exaggeration': ['interpolate', ['linear'], ['zoom'], 9, .46, 12, .38, 14, .2, 16, .12] as unknown as ExpressionSpecification, 'hillshade-shadow-color': '#2F6275', 'hillshade-highlight-color': '#FFFFFF', 'hillshade-accent-color': '#5E93A0' }

const via = (id: string, f: ExpressionSpecification, cor: string, w: ExpressionSpecification, mais: Record<string, unknown> = {}, minzoom = 0): LayerSpecification =>
  ({ id, type: 'line', source: 'ruas', 'source-layer': 'roads', minzoom, filter: e(linha, f), layout: { 'line-cap': 'round', 'line-join': 'round' }, paint: { 'line-color': cor, 'line-width': w, ...mais } }) as LayerSpecification

export function estilo(base: string): StyleSpecification {
  return {
    version: 8,
    sources: {
      ruas: { type: 'vector', url: `pmtiles://${base}/mapa/friburgo.pmtiles`, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> · relevo <a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noopener">SRTM</a>' },
      relevo: { type: 'raster-dem', tiles: [`${base}/mapa/relevo/{z}/{x}/{y}.webp`], encoding: 'terrarium', tileSize: 256, minzoom: 8, maxzoom: 12, bounds: [-42.97, -22.49, -42.11, -22.11] },
      arredores: { type: 'raster-dem', tiles: [`${base}/mapa/relevo/{z}/{x}/{y}.webp`], encoding: 'terrarium', tileSize: 256, minzoom: 8, maxzoom: 10, bounds: [-43.9, -23.3, -41.2, -21.2] },
      // a mesma fonte, separada: o MapLibre pede fontes distintas para o sombreado e para o 3D
      terreno: { type: 'raster-dem', tiles: [`${base}/mapa/relevo/{z}/{x}/{y}.webp`], encoding: 'terrarium', tileSize: 256, minzoom: 8, maxzoom: 12, bounds: [-42.97, -22.49, -42.11, -22.11] },
      limite: { type: 'geojson', data: `${base}/mapa/limite.json` },
      bairros: { type: 'geojson', data: bairros },
      calor: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } },
      // só aparece quando alguém marca um lugar fora da região (ver mapaGl.ts)
      fora: { type: 'raster', tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], tileSize: 256, maxzoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>' },
    },
    sky: { 'sky-color': '#CFE3EC', 'horizon-color': '#FBE7B4', 'fog-color': '#DEE9EF', 'fog-ground-blend': .7, 'horizon-fog-blend': .6, 'sky-horizon-blend': .8 },
    layers: [
      { id: 'fundo', type: 'background', paint: { 'background-color': '#DFEBE0' } },
      { id: 'altitude-longe', type: 'color-relief', source: 'arredores', maxzoom: 12.5, paint: { 'color-relief-color': ALTITUDE } },
      { id: 'sombra-longe', type: 'hillshade', source: 'arredores', maxzoom: 12.5, paint: SOMBRA },
      { id: 'altitude', type: 'color-relief', source: 'relevo', paint: { 'color-relief-opacity': ['interpolate', ['linear'], ['zoom'], 12, 1, 15, .6], 'color-relief-color': ALTITUDE } },
      { id: 'verde', type: 'fill', source: 'ruas', 'source-layer': 'landuse', filter: e(area, tipo('forest', 'wood', 'nature_reserve', 'national_park', 'protected_area', 'park', 'grass', 'garden')), paint: { 'fill-color': '#8FC3A4', 'fill-opacity': z(10, .12, 15, .3) } },
      { id: 'sombra', type: 'hillshade', source: 'relevo', paint: SOMBRA },
      { id: 'uso', type: 'fill', source: 'ruas', 'source-layer': 'landuse', minzoom: 13, filter: e(area, tipo('school', 'university', 'college', 'hospital', 'pitch', 'playground', 'cemetery')), paint: { 'fill-color': ['match', ['get', 'kind'], 'hospital', '#F6DDE5', ['pitch', 'playground'], '#B9DDB9', 'cemetery', '#CFE0CF', '#DCE9F2'], 'fill-opacity': .8 } },
      { id: 'agua', type: 'fill', source: 'ruas', 'source-layer': 'water', filter: area, paint: { 'fill-color': '#8CC3DB' } },
      { id: 'rio', type: 'line', source: 'ruas', 'source-layer': 'water', filter: e(linha, tipo('river', 'canal')), layout: { 'line-cap': 'round' }, paint: { 'line-color': '#62AACA', 'line-width': z(9, 1, 13, 2.6, 17, 9) } },
      { id: 'corrego', type: 'line', source: 'ruas', 'source-layer': 'water', minzoom: 12.5, filter: e(linha, tipo('stream')), paint: { 'line-color': '#7FBBD4', 'line-width': z(12, .6, 17, 3) } },
      { id: 'casas', type: 'fill', source: 'ruas', 'source-layer': 'buildings', minzoom: 14.5, filter: area, paint: { 'fill-color': '#C9D6D6', 'fill-opacity': z(14.5, 0, 15.5, .8), 'fill-outline-color': '#AFC1C3' } },

      via('trilha', tipo('path'), '#8AA9A4', z(13, .7, 17, 2), { 'line-dasharray': [2, 2] }, 13.5),
      via('rua-b', tipo('minor_road', 'other'), '#9DB8BC', z(11, .4, 13, 1.8, 15, 5.6, 18, 21), { 'line-opacity': z(11, .25, 13.5, .9) }, 11),
      via('av-b', e(tipo('major_road'), ['!=', ['get', 'kind_detail'], 'primary']), '#86A7AD', z(9, 1.2, 13, 4.6, 16, 13, 18, 28)),
      via('rod-b', ['any', tipo('highway'), ['==', ['get', 'kind_detail'], 'primary']] as unknown as ExpressionSpecification, '#B98F3E', z(8, 1.6, 13, 6.2, 16, 16, 18, 32)),
      via('rua', tipo('minor_road', 'other'), '#FFFFFF', z(11, .3, 13, 1.1, 15, 4.2, 18, 18), { 'line-opacity': z(11, .5, 13, 1) }, 11),
      via('av', e(tipo('major_road'), ['!=', ['get', 'kind_detail'], 'primary']), '#FFFFFF', z(9, .7, 13, 3.2, 16, 10.6, 18, 25)),
      via('rod', ['any', tipo('highway'), ['==', ['get', 'kind_detail'], 'primary']] as unknown as ExpressionSpecification, '#FFE09A', z(8, .9, 13, 4.4, 16, 13.4, 18, 29)),

      { id: 'casas-3d', type: 'fill-extrusion', source: 'ruas', 'source-layer': 'buildings', minzoom: 14.5, filter: area, layout: { visibility: 'none' }, paint: { 'fill-extrusion-color': '#E9EFEF', 'fill-extrusion-height': ['coalesce', ['get', 'height'], 5], 'fill-extrusion-opacity': .92 } },
      { id: 'nevoa', type: 'fill', source: 'limite', filter: ['==', ['get', 't'], 'fora'], paint: { 'fill-color': '#DEE9EF', 'fill-opacity': .62 } },
      { id: 'divisa', type: 'line', source: 'limite', filter: ['==', ['get', 't'], 'linha'], paint: { 'line-color': '#0F2F3D', 'line-width': 1.6, 'line-dasharray': [1, 3], 'line-opacity': .6 } },
      { id: 'fora', type: 'raster', source: 'fora', layout: { visibility: 'none' } },
      { id: 'calor', type: 'heatmap', source: 'calor', layout: { visibility: 'none' }, paint: { 'heatmap-radius': z(9, 30, 12, 62, 16, 130), 'heatmap-intensity': 1, 'heatmap-weight': .9, 'heatmap-opacity': .9, 'heatmap-color': ['interpolate', ['linear'], ['heatmap-density'], 0, 'rgba(42,106,140,0)', .1, 'rgba(42,106,140,.35)', .26, 'rgba(11,102,112,.75)', .48, '#FFC21A', .95, '#D9480F'] } },

      { id: 'n-rio', type: 'symbol', source: 'ruas', 'source-layer': 'water', minzoom: 12, filter: e(linha, tipo('river')), layout: { 'symbol-placement': 'line', 'text-field': nome, 'text-font': TEXTO, 'text-size': 13, 'text-letter-spacing': .04, 'symbol-spacing': 420 }, paint: { 'text-color': '#1F6F93', 'text-halo-color': '#FFFFFF', 'text-halo-width': 1.6 } },
      { id: 'n-rua', type: 'symbol', source: 'ruas', 'source-layer': 'roads', minzoom: 14.6, filter: e(linha, tipo('minor_road')), layout: { 'symbol-placement': 'line', 'text-field': nome, 'text-font': TEXTO, 'text-size': z(14.6, 11.5, 18, 16) }, paint: { 'text-color': '#35515E', 'text-halo-color': '#FFFFFF', 'text-halo-width': 1.8 } },
      { id: 'n-av', type: 'symbol', source: 'ruas', 'source-layer': 'roads', minzoom: 13, filter: e(linha, tipo('major_road', 'highway')), layout: { 'symbol-placement': 'line', 'text-field': nome, 'text-font': TEXTO, 'text-size': z(13, 12, 18, 17) }, paint: { 'text-color': '#22404D', 'text-halo-color': '#FFFFFF', 'text-halo-width': 1.9 } },
      { id: 'n-lugar', type: 'symbol', source: 'ruas', 'source-layer': 'pois', minzoom: 15, filter: tipo('school', 'hospital', 'clinic', 'university', 'college', 'library', 'townhall', 'park', 'bus_station', 'place_of_worship', 'stadium', 'theatre', 'museum'), layout: { 'text-field': nome, 'text-font': TEXTO, 'text-size': 12.5, 'text-max-width': 9, 'text-padding': 8 }, paint: { 'text-color': '#0B6670', 'text-halo-color': '#FFFFFF', 'text-halo-width': 1.8 } },
      { id: 'n-pico', type: 'symbol', source: 'ruas', 'source-layer': 'pois', minzoom: 11.5, filter: tipo('peak'), layout: { 'text-field': ['concat', '▲\n', nome] as unknown as ExpressionSpecification, 'text-font': TEXTO, 'text-size': 11.5, 'text-max-width': 8, 'text-padding': 14 }, paint: { 'text-color': '#3C6472', 'text-halo-color': 'rgba(255,255,255,.85)', 'text-halo-width': 1.4 } },
      { id: 'n-vizinha', type: 'symbol', source: 'ruas', 'source-layer': 'places', filter: e(tipo('locality'), ['!', ['in', nome, ['literal', [...NOMES, 'Nova Friburgo']]]] as unknown as ExpressionSpecification, ['in', ['get', 'kind_detail'], ['literal', ['city', 'town']]] as unknown as ExpressionSpecification), layout: { 'text-field': nome, 'text-font': TEXTO, 'text-size': 13 }, paint: { 'text-color': '#4A6875', 'text-halo-color': '#FFFFFF', 'text-halo-width': 1.6 } },
      { id: 'n-bairro3', type: 'symbol', source: 'bairros', minzoom: 12, maxzoom: 16.5, filter: ['==', ['get', 'nivel'], 2], layout: { 'text-field': ['get', 'nome'], 'text-font': TEXTO, 'text-size': z(12, 13, 16, 18), 'text-max-width': 8, 'symbol-sort-key': ['get', 'ordem'], 'text-anchor': 'top', 'text-offset': [0, .3] }, paint: { 'text-color': '#234E5E', 'text-halo-color': '#FFFFFF', 'text-halo-width': 2 } },
      { id: 'n-bairro2', type: 'symbol', source: 'bairros', minzoom: 10.6, maxzoom: 16.5, filter: ['==', ['get', 'nivel'], 1], layout: { 'text-field': ['get', 'nome'], 'text-font': FORTE, 'text-size': z(10.6, 12.5, 13, 16, 16, 21), 'text-max-width': 8, 'symbol-sort-key': ['get', 'ordem'], 'text-anchor': 'top', 'text-offset': [0, .3] }, paint: { 'text-color': '#0F2F3D', 'text-halo-color': '#FFFFFF', 'text-halo-width': 2.2 } },
      { id: 'n-bairro1', type: 'symbol', source: 'bairros', maxzoom: 16.5, filter: ['==', ['get', 'nivel'], 0], layout: { 'text-field': ['get', 'nome'], 'text-font': FORTE, 'text-size': z(9, 13, 13, 19, 16, 25), 'text-max-width': 9, 'symbol-sort-key': ['get', 'ordem'], 'text-anchor': 'top', 'text-offset': [0, .3] }, paint: { 'text-color': '#0F2F3D', 'text-halo-color': '#FFFFFF', 'text-halo-width': 2.4 } },
    ],
  }
}
