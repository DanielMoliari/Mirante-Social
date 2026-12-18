"""Junta a coleta dos agentes, tira repetidos e põe cada projeto no mapa.

Entrada: coleta/*.jsonl (um projeto por linha, formato do BRIEF.md).
Saída: backend/database/data/projetos-reais.json, lido pelo ProjetosReaisSeeder.

Posição no mapa, nesta ordem:
1. endereço com rua: Nominatim (1 pedido por segundo, cache em .geo-cache.json),
   aceito só se cair dentro do limite do município;
2. bairro ou distrito conhecido: centro do bairro (data/bairros.json) com um
   pequeno afastamento fixo por projeto, para os pinos não se sobreporem;
3. nada disso: sem pino (o projeto aparece só na lista).
"""
import hashlib
import json
import math
import re
import sys
import time
import unicodedata
import urllib.parse
import urllib.request
from pathlib import Path

AQUI = Path(__file__).resolve().parent
RAIZ = AQUI.parents[1]
SAIDA = RAIZ / 'backend/database/data/projetos-reais.json'
CACHE = AQUI / '.geo-cache.json'
AREAS = {'Educação', 'Saúde', 'Cultura', 'Esporte', 'Meio Ambiente', 'Assistência Social'}
PUBLICOS = ['Crianças', 'Adolescentes', 'Adultos', 'Idosos']

# Mesma projeção de frontend/src/utils/cidade.ts
LO0, LO1, LA1, W = -42.97, -42.11, -22.125, 28000
ESC = W / ((LO1 - LO0) * math.pi / 180)
def merc(lat): return math.asinh(math.tan(lat * math.pi / 180))
def lnglat(x, y):
    lng = LO0 + x / ESC * 180 / math.pi
    lat = math.atan(math.sinh(merc(LA1) - y / ESC)) * 180 / math.pi
    return lng, lat


def norm(s):
    s = unicodedata.normalize('NFD', (s or '').lower())
    s = ''.join(c for c in s if unicodedata.category(c) != 'Mn')
    return re.sub(r'[^a-z0-9]+', ' ', s).strip()


def chave_nome(s):
    tira = {'associacao', 'instituto', 'projeto', 'ong', 'de', 'da', 'do', 'das', 'dos', 'e', 'nova', 'friburgo', 'nf', 'a', 'o'}
    return ' '.join(p for p in norm(s).split() if p not in tira)


# Repetidos que o nome sozinho não pega, e quem fica de fora por decisão.
MESMO = {
    'sesc+ educação nova friburgo (sesc+ infância e pré-vestibular)': 'sesc nova friburgo - pré-vestibular gratuito futuro em curso',
    'sesc+ educação nova friburgo': 'sesc nova friburgo - pré-vestibular gratuito futuro em curso',
    'rede educativa uff - pré-universitário social nova friburgo': 'rede educativa brasil',
    'projeto de olho no futuro (rotary club de nova friburgo)': 'rotary club nova friburgo - projeto de olho no futuro',
    'projeto gelateca (rotary club de nova friburgo suspiro)': 'rotary club nova friburgo suspiro',
}
EXCLUIR = {'maara', 'anonimos', 'tatuagem', 'paradox'}  # Sistema S; negócio de ecoturismo; AA não se divulga como projeto; serviço de pessoa física


# Começo do nome (sem acento, minúsculo) de quem sai: programa interno de escola, turma que já passou, laboratório de pesquisa.
EXCLUIR_INICIO = ('defensor mirim', 'releia nf', 'cursos gratuitos de qualificacao da faetec', 'laboratorio de fluxo digital')


def chave_base(s):
    s = MESMO.get((s or '').strip().lower(), s or '')
    return chave_nome(re.split(r' - | \(', s)[0])


def perfil(url):
    m = re.search(r'(instagram|facebook)\.com/([^/?#]+)', url or '', re.I)
    return f'{m.group(1).lower()}:{m.group(2).lower()}' if m else None


# Limite do município (para aceitar o geocódigo)
def carregar_limite():
    g = json.loads((RAIZ / 'frontend/public/mapa/limite.json').read_text())
    geo = g['features'][0]['geometry'] if 'features' in g else g.get('geometry', g)
    polis = geo['coordinates'] if geo['type'] == 'MultiPolygon' else [geo['coordinates']]
    return [p[0] for p in polis]


def dentro(lng, lat, aneis):
    for anel in aneis:
        d = False
        j = len(anel) - 1
        for i in range(len(anel)):
            xi, yi = anel[i][:2]
            xj, yj = anel[j][:2]
            if (yi > lat) != (yj > lat) and lng < (xj - xi) * (lat - yi) / (yj - yi) + xi:
                d = not d
            j = i
        if d:
            return True
    return False


def geocodificar(q, cache):
    if q in cache:
        return cache[q]
    url = 'https://nominatim.openstreetmap.org/search?' + urllib.parse.urlencode({
        'q': q, 'format': 'json', 'limit': 1, 'countrycodes': 'br',
        'viewbox': '-42.80,-22.10,-42.25,-22.50', 'bounded': 1,
    })
    req = urllib.request.Request(url, headers={'User-Agent': 'MiranteSocial-importador/1.0'})
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            res = json.load(r)
    except Exception as e:  # sem rede: tenta de novo na próxima rodada
        print('  geocódigo falhou:', q, e, file=sys.stderr)
        return None
    finally:
        time.sleep(1.1)
    cache[q] = [float(res[0]['lon']), float(res[0]['lat'])] if res else None
    return cache[q]


def main():
    linhas, ruins = [], 0
    for arq in sorted((AQUI / 'coleta').glob('*.jsonl')):
        for n, l in enumerate(arq.read_text().splitlines(), 1):
            if not l.strip():
                continue
            try:
                p = json.loads(l)
                p['_arq'] = arq.name
                linhas.append(p)
            except json.JSONDecodeError:
                ruins += 1
                print(f'  linha inválida {arq.name}:{n}', file=sys.stderr)

    # repetidos: mesmo nome (sem palavras genéricas) ou mesmo perfil de Instagram/Facebook
    grupos, por_chave = [], {}
    for p in linhas:
        # ordem fixa: o nome manda; o perfil só junta quando o nome não achou grupo
        # (perfil geral de instituição, como o da Estácio, aparece em vários projetos)
        chaves = [('n', chave_nome(p.get('nome'))), ('b', chave_base(p.get('nome')))] + [('p', x) for x in (perfil(p.get('instagram')), perfil(p.get('facebook'))) if x]
        alvo = next((por_chave[c] for c in chaves if c in por_chave), None)
        if alvo is None:
            alvo = len(grupos)
            grupos.append([])
        grupos[alvo].append(p)
        for c in chaves:
            por_chave.setdefault(c, alvo)

    ordem = {'alta': 0, 'media': 1, 'baixa': 2}
    projetos = []
    for g in grupos:
        g.sort(key=lambda p: ordem.get(p.get('confianca'), 3))
        p = dict(g[0])
        for outro in g[1:]:  # completa campos vazios com os repetidos
            for k, v in outro.items():
                if not p.get(k) and v:
                    p[k] = v
            p['fontes'] = list(dict.fromkeys((p.get('fontes') or []) + (outro.get('fontes') or [])))
        projetos.append(p)

    # filtro de qualidade
    fora, ficam = [], []
    for p in projetos:
        contato = any(p.get(k) for k in ('instagram', 'facebook', 'site', 'telefone', 'email'))
        motivo = None
        if not p.get('nome') or not p.get('descricao'):
            motivo = 'sem nome ou descrição'
        elif not p.get('fontes'):
            motivo = 'sem fonte'
        elif p.get('area') not in AREAS:
            motivo = f'área desconhecida: {p.get("area")}'
        elif any(w in EXCLUIR for w in norm(p['nome']).split()) or norm(p['nome']).startswith(EXCLUIR_INICIO):
            motivo = 'fora do recorte'
        elif p.get('confianca') == 'baixa' and (p.get('ultimo_sinal') or '0') < '2022':
            motivo = 'sem sinal de vida recente'
        elif p.get('confianca') == 'baixa' and not contato:
            motivo = 'confiança baixa e nenhum contato'
        (fora if motivo else ficam).append((p, motivo))
    projetos = [p for p, _ in ficam]

    # posição
    aneis = carregar_limite()
    bairros = {norm(n): (x, y) for n, x, y, _ in json.loads((RAIZ / 'frontend/src/data/bairros.json').read_text())}
    cache = json.loads(CACHE.read_text()) if CACHE.exists() else {}
    conta = {'endereco': 0, 'bairro': 0, 'sem': 0}
    for p in projetos:
        pos = None
        end = re.sub(r'\s*\(.*?\)', '', p.get('endereco') or '').strip()
        if end and re.search(r'\d', end):
            for q in (f"{end}, {p.get('bairro') or ''}, Nova Friburgo, RJ".replace(', ,', ','), f'{end}, Nova Friburgo, RJ'):
                r = geocodificar(q, cache)
                if r and dentro(r[0], r[1], aneis):
                    pos, p['_pos'] = r, 'endereco'
                    break
        if not pos:
            for nome in (p.get('bairro'), p.get('distrito')):
                b = bairros.get(norm(nome))
                if b:
                    h = int(hashlib.md5(p['nome'].encode()).hexdigest(), 16)
                    ang, raio = (h % 360) * math.pi / 180, 25 + (h >> 9) % 35  # 25 a 60 unidades (~120 a 300 m)
                    pos, p['_pos'] = list(lnglat(b[0] + raio * math.cos(ang), b[1] + raio * math.sin(ang))), 'bairro'
                    break
        if not pos and p.get('bairro') and 'sede' not in norm(p['bairro']).split():
            r = geocodificar(f"{p['bairro']}, Nova Friburgo, RJ", cache)
            if r and dentro(r[0], r[1], aneis):
                h = int(hashlib.md5(p['nome'].encode()).hexdigest(), 16)
                ang, d = (h % 360) * math.pi / 180, 0.0012 + (h >> 9) % 15 / 10000
                pos, p['_pos'] = [r[0] + d * math.cos(ang), r[1] + d * math.sin(ang)], 'bairro'
        if pos:
            p['lng'], p['lat'] = round(pos[0], 6), round(pos[1], 6)
        conta[p.get('_pos') or 'sem'] += 1
    CACHE.write_text(json.dumps(cache, ensure_ascii=False, indent=0))

    def primeiro_tel(t):
        m = re.search(r'\(?\d{2}\)?\s*\d{4,5}-?\d{4}', t or '')
        return m.group(0) if m else None

    def primeiro_cep(c):
        m = re.search(r'\d{5}-?\d{3}', c or '')
        return m.group(0) if m else None

    def corta(t, n):
        t = (t or '').strip() or None
        if t and len(t) > n:
            t = t.split(';')[0].strip()
            t = t if len(t) <= n else t[:n - 1].rsplit(' ', 1)[0] + '…'
        return t

    # imagens baixadas por imagens.py: foto de perfil (logo, em círculo) ou capa larga do site
    arq_mapa = Path(__file__).parent / 'imagens' / 'mapa.json'
    imagens = json.loads(arq_mapa.read_text()) if arq_mapa.exists() else {}

    def imagem(nome):
        i = imagens.get(nome)
        if not i or i.get('rejeitada'):  # rejeitada na revisão: placa com dado pessoal, imagem ilegível
            return None
        larga = i['tamanho'][0] / i['tamanho'][1] > 1.25
        return f"projectsImages/{'fotos' if larga else 'logos'}/{i['arquivo']}"

    def limpo(p):
        pub = [x for x in PUBLICOS if x in (p.get('publicos') or [])]
        nome = p['nome'].strip().replace(' | ', ' - ')
        return {
            'name': nome,
            'image_path': imagem(nome),
            'description': p['descricao'].strip(),
            'mission': corta(p.get('missao'), 300),
            'activity_area': p['area'],
            'target_audiences': pub,
            'needs': p.get('necessidades'),
            'address': corta(p.get('endereco'), 255),
            'district': corta(p.get('bairro') or p.get('distrito'), 255),
            'zip_code': primeiro_cep(p.get('cep')),
            'phone': primeiro_tel(p.get('telefone')),
            'contact_email': (re.findall(r'[\w.+-]+@[\w-]+\.[\w.]+', p.get('email') or '') or [None])[0],
            'website_url': p.get('site'),
            'instagram_url': p.get('instagram'),
            'facebook_url': p.get('facebook'),
            'operating_hours': p.get('horario'),
            'lat': p.get('lat'),
            'lng': p.get('lng'),
            'fontes': p.get('fontes'),
            'confianca': p.get('confianca'),
            'ultimo_sinal': p.get('ultimo_sinal'),
        }

    SAIDA.parent.mkdir(parents=True, exist_ok=True)
    SAIDA.write_text(json.dumps(sorted((limpo(p) for p in projetos), key=lambda x: norm(x['name'])), ensure_ascii=False, indent=1))
    print(f'linhas: {len(linhas)} (inválidas {ruins}) · únicos: {len(grupos)} · ficam: {len(projetos)} · saem: {len(fora)}')
    print('posição:', conta)
    for p, m in fora:
        print(f'  fora: {p.get("nome")} ({m})')
    por_area = {}
    for p in projetos:
        por_area[p['area']] = por_area.get(p['area'], 0) + 1
    print('por área:', por_area)


if __name__ == '__main__':
    main()
