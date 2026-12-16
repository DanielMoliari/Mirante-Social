#!/usr/bin/env python3
"""Relevo para o mapa com ruas: recorta os Terrain Tiles (terrarium) da região e grava em WebP sem perda.
Uso: python3 ferramentas/cidade/relevo.py PASTA   (PASTA/t recebe os PNG baixados)
"""
import math, subprocess, sys
from pathlib import Path
from PIL import Image
T = Path(sys.argv[1]) / 't'; T.mkdir(exist_ok=True)
SAI = Path(__file__).resolve().parents[2] / 'frontend/public/mapa/relevo'
# A cidade em detalhe (z até 12) e os arredores mais grosseiros (z até 10), para o relevo não acabar numa linha reta.
CIDADE, ARREDORES = (-42.98, -22.50, -42.10, -22.10), (-43.9, -23.3, -41.2, -21.2)
def q(lat, lon, z):
    n = 2 ** z; return int((lon + 180) / 360 * n), int((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n)
lista = []
for z in range(8, 13):
    O, S, L, N = ARREDORES if z <= 10 else CIDADE
    (x0, y0), (x1, y1) = q(N, O, z), q(S, L, z)
    lista += [(z, x, y) for x in range(x0, x1 + 1) for y in range(y0, y1 + 1)]
falta = [a for z, x, y in lista if not (T / f'{z}_{x}_{y}.png').exists() for a in ('-o', str(T / f'{z}_{x}_{y}.png'), f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png')]
if falta: subprocess.run(['curl', '-sf', '-Z', '-m', '180'] + falta, check=True)
tot = 0
for z, x, y in lista:
    im = Image.open(T / f'{z}_{x}_{y}.png').convert('RGB')
    # o canal azul são frações de metro: sem ele o arquivo cai à metade e o relevo não muda. Arredonda em 1/4 m.
    r, g, b = im.split(); im = Image.merge('RGB', (r, g, b.point(lambda v: v & 0xC0)))
    f = SAI / str(z) / str(x) / f'{y}.webp'; f.parent.mkdir(parents=True, exist_ok=True); im.save(f, lossless=True, quality=100, method=6); tot += f.stat().st_size
print(len(lista), 'quadros,', round(tot / 1e6, 2), 'MB')
