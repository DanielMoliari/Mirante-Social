"""Baixa a imagem pública de cada projeto: a foto de perfil do Instagram (o logo)
ou, sem Instagram, a imagem de compartilhamento (og:image) do site do próprio projeto.

Lê backend/database/data/projetos-reais.json, grava imagens/<slug>.webp (até 480 px)
e imagens/mapa.json {nome: arquivo}. Só páginas públicas, sem login, uma por vez,
com pausa entre pedidos. Rodar de novo só baixa o que falta.
"""
import html
import io
import json
import re
import ssl
import sys
import time
import unicodedata
import urllib.parse
import urllib.request
from pathlib import Path

from PIL import Image

AQUI = Path(__file__).parent
DADOS = AQUI.parent.parent / 'backend/database/data/projetos-reais.json'
SAIDA = AQUI / 'imagens'
MAPA = SAIDA / 'mapa.json'
UA = 'Mozilla/5.0 (compatible; MiranteSocial-importador/1.0)'
PAUSA = 4
CTX = ssl.create_default_context()


def slug(nome):
    s = unicodedata.normalize('NFKD', nome).encode('ascii', 'ignore').decode().lower()
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')[:70]


def pega(url, limite=3_000_000):
    req = urllib.request.Request(url, headers={'User-Agent': UA, 'Accept-Language': 'pt-BR,pt;q=0.9'})
    with urllib.request.urlopen(req, timeout=20, context=CTX) as r:
        return r.read(limite), r.geturl()


def og_image(url):
    corpo, final = pega(url)
    texto = corpo.decode('utf-8', 'ignore')
    for padrao in (r'<meta[^>]+property=["\']og:image(?::url)?["\'][^>]+content=["\']([^"\']+)',
                   r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+property=["\']og:image(?::url)?["\']'):
        m = re.search(padrao, texto, re.I)
        if m:
            return urllib.parse.urljoin(final, html.unescape(m.group(1)))
    return None


def salva(img_url, destino):
    dados, _ = pega(img_url, 8_000_000)
    im = Image.open(io.BytesIO(dados))
    im = im.convert('RGBA' if im.mode in ('RGBA', 'LA', 'P') else 'RGB')
    if min(im.size) < 96:
        raise ValueError(f'imagem pequena demais {im.size}')
    largo = im.size[0] / im.size[1] > 1.25  # banner ou foto de site vira capa; quadrado vira logo
    im.thumbnail((960, 960) if largo else (480, 480))
    im.save(destino, 'WEBP', quality=86)
    return im.size


def main():
    SAIDA.mkdir(exist_ok=True)
    mapa = json.loads(MAPA.read_text()) if MAPA.exists() else {}
    projetos = json.loads(DADOS.read_text())
    for p in projetos:
        nome = p['name']
        if nome in mapa and (SAIDA / mapa[nome]['arquivo']).exists():
            continue
        fontes = [('instagram', p.get('instagram_url')), ('site', p.get('website_url'))]
        for tipo, url in fontes:
            if not url:
                continue
            try:
                img = og_image(url)
                time.sleep(PAUSA)
                if not img:
                    print(f'  sem og:image  {tipo}  {nome}')
                    continue
                arq = f'{slug(nome)}.webp'
                tam = salva(img, SAIDA / arq)
                mapa[nome] = {'arquivo': arq, 'origem': tipo, 'pagina': url, 'tamanho': tam}
                print(f'ok  {tipo:9} {tam}  {nome}')
                MAPA.write_text(json.dumps(mapa, ensure_ascii=False, indent=1))
                time.sleep(PAUSA)
                break
            except Exception as e:  # noqa: BLE001
                print(f'  falhou {tipo}: {e.__class__.__name__} {str(e)[:80]}  {nome}')
                time.sleep(PAUSA)
    print(f'{len(mapa)} de {len(projetos)} com imagem', file=sys.stderr)


if __name__ == '__main__':
    main()
