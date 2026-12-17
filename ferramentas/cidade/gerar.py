#!/usr/bin/env python3
"""Gera o mapa ilustrado de Nova Friburgo e a vista do Morro da Cruz a partir de dados abertos.

Entrada (pasta passada como argumento): osm.json e osm2.json (Overpass, © colaboradores do OpenStreetMap, ODbL)
e t/12_X_Y.png (Terrain Tiles da AWS, formato terrarium).
Saída: frontend/src/data/cidade.json, frontend/src/data/serra.json e frontend/public/relevo.webp
Uso: python3 ferramentas/cidade/gerar.py PASTA
"""
import json, math, sys, unicodedata
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, map_coordinates

ENT = Path(sys.argv[1]); RAIZ = Path(__file__).resolve().parents[2] / 'frontend'
Z = 12; X0, X1, Y0, Y1 = 1559, 1568, 2304, 2312
LO0, LO1, LA0, LA1 = -42.97, -42.11, -22.475, -22.125   # moldura do mapa
LARG = 28000                                              # largura do mundo em unidades inteiras (~3 m cada)

# ---------- relevo ----------
alt = np.zeros(((Y1 - Y0 + 1) * 256, (X1 - X0 + 1) * 256))
for x in range(X0, X1 + 1):
    for y in range(Y0, Y1 + 1):
        a = np.asarray(Image.open(ENT / f't/{Z}_{x}_{y}.png').convert('RGB')).astype(float)
        alt[(y - Y0) * 256:(y - Y0 + 1) * 256, (x - X0) * 256:(x - X0 + 1) * 256] = a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768

def merc(lat, lon):
    n = 2 ** Z * 256
    return (lon + 180) / 360 * n - X0 * 256, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n - Y0 * 256
def cota(lat, lon):
    x, y = merc(lat, lon); return float(map_coordinates(alt, [[y], [x]], order=1)[0])

px0, py0 = merc(LA1, LO0); px1, py1 = merc(LA0, LO1)
ESC = LARG / (px1 - px0); ALT = round((py1 - py0) * ESC)
def un(lat, lon):
    x, y = merc(lat, lon); return (x - px0) * ESC, (y - py0) * ESC

els = json.load(open(ENT / 'osm.json'))['elements']; els2 = json.load(open(ENT / 'osm2.json'))['elements']

# ---------- limite do município ----------
rel = next(e for e in els if e['type'] == 'relation' and e['tags'].get('admin_level') == '8')
trechos = [[un(p['lat'], p['lon']) for p in m['geometry']] for m in rel['members'] if m['type'] == 'way' and m.get('role') in ('outer', '')]
anel = trechos.pop(0)
while trechos:
    f = anel[-1]
    i, inv = min(((i, inv) for i in range(len(trechos)) for inv in (0, 1)), key=lambda k: math.dist(f, trechos[k[0]][-1 if k[1] else 0]))
    t = trechos.pop(i); anel += (t[::-1] if inv else t)[1:]

def simplifica(p, tol):
    if len(p) < 3: return p
    a, b = np.array(p[0]), np.array(p[-1]); d = b - a; n = np.hypot(*d); q = np.array(p[1:-1]) - a
    dist = np.abs(d[0] * q[:, 1] - d[1] * q[:, 0]) / n if n > 1e-9 else np.hypot(q[:, 0], q[:, 1])
    k = int(dist.argmax())
    if dist[k] <= tol: return [p[0], p[-1]]
    return simplifica(p[:k + 2], tol)[:-1] + simplifica(p[k + 1:], tol)
def caminho(linhas, tol, fecha=False):
    s = ''
    for l in linhas:
        if fecha: m = len(l) // 2; l = simplifica(l[:m + 1], tol)[:-1] + simplifica(l[m:], tol)
        else: l = simplifica(l, tol)
        l = [(round(x), round(y)) for x, y in l]; s += f'M{l[0][0]} {l[0][1]}l'
        s += ' '.join(f'{b[0]-a[0]} {b[1]-a[1]}' for a, b in zip(l, l[1:])) + ('z' if fecha else '')
    return s

def vias(cond, tol):
    return caminho([[un(p['lat'], p['lon']) for p in e['geometry']] for e in els if e['type'] == 'way' and cond(e['tags'])], tol)
camadas = {
    'limite': caminho([anel], 14, True),
    'rios': vias(lambda t: t.get('waterway') == 'river', 7),
    'vias1': vias(lambda t: t.get('highway') in ('trunk', 'primary'), 5),
    'vias2': vias(lambda t: t.get('highway') == 'secondary', 5),
    'vias3': vias(lambda t: t.get('highway') == 'tertiary', 7),
}

# ---------- máscara do mapa com ruas: tudo fora do município fica sob névoa ----------
def geo_de(p):  # desfaz un()
    x, y = p[0] / ESC + px0 + X0 * 256, p[1] / ESC + py0 + Y0 * 256; n = 2 ** Z * 256
    return [round(x / n * 360 - 180, 5), round(math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y / n)))), 5)]
_m = len(anel) // 2
borda = [geo_de(p) for p in simplifica(anel[:_m + 1], 4)[:-1] + simplifica(anel[_m:], 4)]; borda[-1] = borda[0]
(RAIZ / 'public/mapa').mkdir(exist_ok=True)
(RAIZ / 'public/mapa/limite.json').write_text(json.dumps({'type': 'FeatureCollection', 'features': [
    {'type': 'Feature', 'properties': {'t': 'fora'}, 'geometry': {'type': 'Polygon', 'coordinates': [[[-75, -35], [-30, -35], [-30, 6], [-75, 6], [-75, -35]], borda]}},
    {'type': 'Feature', 'properties': {'t': 'linha'}, 'geometry': {'type': 'LineString', 'coordinates': borda}}]}, separators=(',', ':')))

# ---------- bairros e distritos (nomes revisados) ----------
CORR = {'Parque Suiço': 'Parque Suíço', 'Sitio Azul': 'Sítio Azul', 'Muri': None, 'Vargem Alta': 'Vargem Alta', 'Nova Friburgo': None, 'Chácara do Paraiso': 'Chácara do Paraíso', 'Colonial 61': 'Colonial 61'}
DISTRITOS = {'Conselheiro Paulino', 'Riograndina', 'Campo do Coelho', 'Amparo', 'Mury', 'Lumiar', 'São Pedro da Serra'}
PRINCIPAIS = ['Olaria', 'Cônego', 'Duas Pedras', 'Ponte da Saudade', 'Braunes', 'Alto do Catete', 'Vargem Grande', 'Cascatinha', 'Chácara do Paraíso', 'Cardinot', 'Granja Spinelli', 'Parque São Clemente', 'Catarcione', 'Boa Ventura', 'São Jorge', 'Cordoeira', 'Vila Guarani', 'Debossan', 'Três Picos', 'Salinas', 'Stucky']
brutos = [(e['tags']['name'], e['lat'], e['lon']) for e in els if e['type'] == 'node' and e['tags'].get('place') and e['tags'].get('name')]
brutos += [(e['tags']['name'], e['center']['lat'], e['center']['lon']) for e in els2 if 'center' in e and e['tags'].get('place') in ('suburb', 'neighbourhood') and e['tags'].get('name')]
brutos += [('Chácara do Paraíso', -22.2625, -42.5230), ('Centro', -22.2810, -42.5325), ('Duas Pedras', -22.2609, -42.5315), ('Vila Guarani', -22.2943, -42.5228), ('Braunes', -22.2849, -42.5228)]  # de endereços com addr:suburb
vistos, bairros = {}, []
for nome, la, lo in brutos:
    nome = CORR.get(nome, nome)
    if not nome: continue
    nome = nome.replace('Bairro ', '')
    if nome in vistos: continue
    vistos[nome] = 1
    nivel = 0 if nome == 'Centro' or nome in DISTRITOS else 1 if nome in PRINCIPAIS else 2
    x, y = un(la, lo); bairros.append([nome, round(x), round(y), nivel])
bairros.sort(key=lambda b: (b[3], PRINCIPAIS.index(b[0]) if b[0] in PRINCIPAIS else 99, b[0]))

geo = {'w': LARG, 'h': ALT, 'lo0': LO0, 'lo1': LO1, 'la0': LA0, 'la1': LA1, 'camadas': camadas}
(RAIZ / 'src/data/cidade.json').write_text(json.dumps(geo, ensure_ascii=False, separators=(',', ':')))

(RAIZ / 'src/data/bairros.json').write_text(json.dumps(bairros, ensure_ascii=False, separators=(',', ':')))

# ---------- relevo sombreado ----------
W = 3200; H = round(W * ALT / LARG)
gx, gy = np.meshgrid(np.linspace(px0, px1, W), np.linspace(py0, py1, H))
h = gaussian_filter(map_coordinates(alt, [gy, gx], order=3), 1.1)
m_px = 40075016 * math.cos(math.radians(22.3)) / (2 ** Z * 256) * (px1 - px0) / W
dy, dx = np.gradient(h, m_px)
def luz(az, al, ex):
    nx, ny, nz = -dx * ex, -dy * ex, np.ones_like(h); n = np.sqrt(nx**2 + ny**2 + nz**2)
    a, e = math.radians(az), math.radians(al)
    return (nx * math.sin(a) * math.cos(e) - ny * math.cos(a) * math.cos(e) + nz * math.sin(e)) / n
s = .72 * luz(315, 42, 1.5) + .28 * luz(20, 55, 1.5); s = np.clip((s - .12) / .86, 0, 1)
cores = [(150, (236, 243, 229)), (700, (226, 238, 218)), (900, (205, 226, 203)), (1150, (168, 205, 186)), (1500, (126, 178, 170)), (1900, (98, 152, 158)), (2300, (190, 208, 214))]
ks = [c[0] for c in cores]; base = np.stack([np.interp(h, ks, [c[1][i] for c in cores]) for i in range(3)], -1)
sombra = np.array([38, 84, 104.]); f = (s[..., None]) ** .9
img = base * (.42 + .62 * f) + sombra * (1 - f) * .42
img = np.clip(img + np.clip(s - .82, 0, 1)[..., None] * 60, 0, 255)
masc = Image.new('L', (W, H), 0); ImageDraw.Draw(masc).polygon([(x * W / LARG, y * W / LARG) for x, y in anel], fill=255)
m = np.asarray(masc.resize((W, H))).astype(float)[..., None] / 255
nevoa = np.array([222, 233, 239.]); fora = img * .22 + nevoa * .78
img = img * m + fora * (1 - m)
Image.fromarray(img.astype('uint8')).save(RAIZ / 'public/relevo.webp', quality=66, method=6)

# ---------- a vista do Morro da Cruz ----------
OLA, OLO = -22.2736, -42.5456; h0 = cota(OLA, OLO) + 12; R = 6371000 * 1.15
az = np.arange(0, 360, .1); D = np.geomspace(250, 32000, 900)
lat = OLA + np.degrees(np.outer(np.cos(np.radians(az)), D) / 6371000)
lon = OLO + np.degrees(np.outer(np.sin(np.radians(az)), D) / (6371000 * math.cos(math.radians(OLA))))
n = 2 ** Z * 256
mx = (lon + 180) / 360 * n - X0 * 256; my = (1 - np.arcsinh(np.tan(np.radians(lat))) / math.pi) / 2 * n - Y0 * 256
hh = map_coordinates(alt, [my, mx], order=1, mode='nearest')
ang = np.degrees(np.arctan2(hh - h0 - D**2 / (2 * R), D))
faixas = [(250, 1800), (1800, 4200), (4200, 8000), (8000, 14000), (14000, 32000)]
perfis = [ang[:, (D >= a) & (D < b)].max(1) for a, b in faixas]
picos = []
for e in els:
    if e['type'] == 'node' and e['tags'].get('natural') == 'peak':
        dN = math.radians(e['lat'] - OLA) * 6371000; dE = math.radians(e['lon'] - OLO) * 6371000 * math.cos(math.radians(OLA))
        d = math.hypot(dN, dE); a = math.degrees(math.atan2(dE, dN)) % 360; c = cota(e['lat'], e['lon'])
        v = math.degrees(math.atan2(c - h0 - d * d / (2 * R), d)); i = int(a / .1) % 3600
        frente = ang[i, D < d * .93].max() if d > 300 else -90
        if v > frente - .15: picos.append((e['tags']['name'], round(a, 1), round(d), round(c), round(v, 2)))
A0, A1, VW, VH, BASE, PG = 118, 232, 2400, 640, 300, 46  # janela do horizonte (sudeste a sudoeste) e escala
fx = lambda a: (a - A0) / (A1 - A0) * VW
serra = []
for pf in perfis:
    sel = (az >= A0) & (az <= A1 + .05)
    pts = simplifica([(float(fx(a)), float(min(VH, BASE - v * PG))) for a, v in zip(az[sel], pf[sel])], 1.1)
    serra.append('M0 %d' % VH + ''.join(f'L{x:.0f} {y:.0f}' for x, y in pts) + f'V{VH}Z')
QUAIS = {'Caledônia': 'Pico da Caledônia', 'Pedra do Imperador': 'Pedra do Imperador', 'Garrafão': 'Garrafão', 'Pedra do Catarina Pai': 'Catarina Pai'}
nomes = [[QUAIS[n], round(fx(a)), round(BASE - v * PG)] for n, a, d, c, v in picos if n in QUAIS]
(RAIZ / 'src/data/serra.json').write_text(json.dumps({'w': VW, 'h': VH, 'camadas': serra, 'picos': nomes}, ensure_ascii=False, separators=(',', ':')))
np.savez(ENT / 'vista.npz', az=az, perfis=np.array(perfis)); json.dump(picos, open(ENT / 'picos.json', 'w'), ensure_ascii=False)
print('observador', round(h0), 'm | bairros', len(bairros), '| altura', ALT)
for p in sorted(picos, key=lambda p: p[1]): print(p)
