// Navegação de verdade: abre a Início uma vez e depois só clica, como uma pessoa. Nunca usa goto para trocar de tela.
// Uso: node docs/redesign/navegacao.mjs [--base URL] [--motor chrome|webkit] [--celular] [--sem-webgl]
// Login: um Google de mentira, que só a API deste Mac aceita (google-falso.php). E-mail em MIRANTE_PREVIEW_DEMO_EMAIL.
import { createRequire } from 'node:module'
import { execFileSync } from 'node:child_process'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
const { chromium, webkit } = createRequire(homedir() + '/Apex/package.json')('playwright')
const aqui = dirname(fileURLToPath(import.meta.url))
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > -1 ? process.argv[i + 1] : d }
const BASE = arg('base', 'http://localhost:47812'), motor = arg('motor', 'chrome'), celular = process.argv.includes('--celular'), fotos = arg('fotos', ''), semGl = process.argv.includes('--sem-webgl')
const PINO = '#map-container .pin', BALAO = '.maplibregl-popup, .leaflet-popup'
const FOTO = join(aqui, '../../frontend/public/og.png')
let falhas = 0
const ok = (nome, cond, extra = '') => { if (!cond) falhas++; console.log((cond ? 'OK     ' : 'FALHOU ') + nome + (extra ? ' | ' + extra : '')) }

const b = motor === 'webkit' ? await webkit.launch() : await chromium.launch({ channel: 'chrome', args: semGl ? ['--disable-3d-apis'] : ['--ignore-gpu-blocklist'] })
const ctx = await b.newContext({ viewport: celular ? { width: 390, height: 844 } : { width: 1440, height: 900 }, hasTouch: celular, locale: 'pt-BR' })
const credencial = execFileSync('php', [join(aqui, 'google-falso.php'), process.env.MIRANTE_PREVIEW_DEMO_EMAIL]).toString()
await ctx.route('https://accounts.google.com/gsi/client', r => r.fulfill({ contentType: 'text/javascript', body: `window.google = { accounts: { id: {
  initialize(o) { this.o = o }, renderButton(el) { const b = document.createElement('button'); b.id = 'google-falso'; b.type = 'button'; b.textContent = 'Continuar com o Google'; b.onclick = () => this.o.callback({ credential: ${JSON.stringify(credencial)} }); el.replaceChildren(b) } } } }` }))
const p = await ctx.newPage()
p.setDefaultTimeout(8000)
const erros = []
p.on('console', m => { if (m.type() === 'error') erros.push(m.text().slice(0, 200)) })
p.on('pageerror', e => erros.push('pageerror: ' + e.message.slice(0, 200)))
const ruas = new Set(), externos = new Set()
p.on('response', r => { if (r.url().includes('.pmtiles') && r.status() === 206) ruas.add(r.request().headers().range); if (/tile\.openstreetmap/.test(r.url())) externos.add(new URL(r.url()).host) })
const foto = async n => { if (fotos) await p.screenshot({ path: join(fotos, `${motor}${celular ? '-cel' : ''}-${n}.png`) }) }

const TITULOS = { '/': /Quem ajuda/, '/map': /Projetos no mapa/, '/about': /A vista é de todo mundo/, '/login': /^Entrar/, '/mySocialProjects': /Meus Projetos/, '/createSocialProject': /Cadastr/i }
async function chegou(caminho, nome) {
  try {
    await p.waitForFunction(([c, re]) => {
      const t = document.querySelector('#conteudo h1')
      const pag = document.querySelector('#conteudo > .pag')
      return location.pathname === c && t && new RegExp(re, 'i').test(t.textContent.replace(/\s+/g, ' ')) && pag.offsetHeight > 200 && getComputedStyle(pag).opacity === '1'
    }, [caminho, TITULOS[caminho].source], { timeout: 12000 })
    ok(nome, true)
  } catch { ok(nome, false, 'ficou em ' + p.url() + ', título: ' + await p.evaluate(() => document.querySelector('#conteudo h1')?.textContent ?? 'TELA EM BRANCO')) }
}
// No celular, a barra de baixo; o Entrar só existe no cabeçalho.
const menu = h => p.locator(celular ? `nav.baixo a[href="${h}"]:visible, header a[href="${h}"]:visible` : `header a[href="${h}"]:visible`).first()

try {
  await p.goto(BASE + '/'); await chegou('/', 'abre a Início')
  // 1. Todo par de telas, sem login
  const telas = ['/', '/map', '/about', '/login']
  for (const de of telas) for (const para of telas) {
    if (de === para) continue
    if (new URL(p.url()).pathname !== de) { await menu(de).click(); await p.waitForURL(BASE + de); await p.waitForTimeout(350) }
    await menu(para).click(); await chegou(para, `${de} → ${para}`)
  }
  // 2. Botões grandes da Início, voltar e avançar do navegador
  await menu('/').click(); await chegou('/', 'volta à Início')
  await p.getByRole('link', { name: 'Ver o mapa' }).click(); await chegou('/map', 'link "Ver o mapa"')
  await p.goBack(); await chegou('/', 'voltar do navegador')
  await p.goForward(); await chegou('/map', 'avançar do navegador')
  // A pergunta da Início: bairro com projeto, bairro sem projeto e nome que não existe
  await menu('/').click(); await chegou('/', 'volta para perguntar o bairro'); await p.waitForTimeout(1500)
  await p.locator('#bairro').fill('olar'); await p.keyboard.press('Enter')
  await p.getByText(/projetos? em Olaria e por perto/).waitFor(); ok('bairro com projetos responde', true)
  await p.locator('.resp-l button').first().click(); await p.getByRole('dialog').waitFor(); await p.keyboard.press('Escape'); await p.getByRole('dialog').waitFor({ state: 'detached' }); ok('resposta abre o projeto', true)
  await p.locator('#bairro').fill('Galdin'); await p.getByRole('option').first().click()
  await p.getByText(/Ainda não tem projeto cadastrado em Galdinópolis/).waitFor(); ok('bairro sem projeto convida a cadastrar', true)
  await p.getByRole('button', { name: 'Ver a cidade toda' }).click(); await p.waitForTimeout(1300)
  await p.locator('#bairro').fill('zzz'); await p.keyboard.press('Enter'); await p.getByText(/Não achamos “zzz”/).waitFor(); ok('bairro que não existe avisa', true)
  await p.getByRole('button', { name: 'Limpar o bairro' }).click()
  await p.locator('.pino:not(.fora)').first().click(); await p.getByRole('dialog').waitFor(); await p.keyboard.press('Escape'); await p.getByRole('dialog').waitFor({ state: 'detached' }); ok('tocar num projeto do mapa abre os detalhes', true)
  // 3. Cliques em sequência, sem esperar
  for (const h of ['/', '/map', '/about', '/map', '/', '/map', '/about']) { await menu(h).click(); await p.waitForTimeout(40) }
  await chegou('/about', 'cliques rápidos em sequência')
  // 4. Mapa
  await menu('/map').click(); await chegou('/map', 'abre o mapa')
  await p.locator(PINO).first().waitFor()
  await p.waitForTimeout(1200)
  const novo = await p.locator('#map-container .maplibregl-canvas').count() === 1
  ok(semGl ? 'sem WebGL, entra o mapa de reserva' : 'mapa novo em uso', novo !== semGl)
  ok('mapa com pinos e ruas carregadas', novo ? ruas.size > 0 : await p.locator('.leaflet-tile-loaded').count() > 3, await p.locator(PINO).count() + ' pinos')
  if (novo) ok('nada vem do servidor do OpenStreetMap dentro da cidade', !externos.size, [...externos].join(' '))
  await foto('mapa')
  ok('a página do mapa não rola', await p.evaluate(() => document.documentElement.scrollHeight <= innerHeight))
  const livre = await p.evaluate(sel => { // um pino que não esteja coberto por outro
    for (const e of document.querySelectorAll(sel)) { const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + 20; if (e.contains(document.elementFromPoint(x, y))) return { x, y } }
  }, PINO)
  await p.mouse.click(livre.x, livre.y); await p.waitForTimeout(900)
  ok('clicar direto no pino abre o balão', await p.locator(BALAO).locator('.pop').isVisible())
  await p.locator('.maplibregl-popup-close-button, .leaflet-popup-close-button').click()
  const abrirLista = async () => { if (celular) { await p.locator('.alca').click(); await p.waitForTimeout(500) } }
  await abrirLista()
  const total = await p.locator('.lista .item').count()
  await p.locator('#busca-mapa').fill((await p.locator('.lista .item b').first().innerText()).slice(0, 12)); await p.waitForTimeout(200)
  const menos = await p.locator('.lista .item').count()
  ok('busca do mapa filtra', menos > 0 && menos < total, `${total} → ${menos}`)
  await p.locator('#busca-mapa').fill('')
  await p.locator('.chips .chip').nth(1).click(); await p.waitForTimeout(200)
  ok('filtro por área mexe na lista e nos pinos', await p.locator('.lista .item').count() === await p.locator(PINO).count())
  await p.locator('.chips .chip').first().click()
  await p.locator('.lista .item').first().click()
  await p.locator(BALAO).locator('.pop').waitFor(); await p.waitForTimeout(700)
  ok('clicar na lista abre o balão do projeto', true); await foto('balao')
  await p.locator(BALAO).locator('button', { hasText: 'Ver detalhes' }).click()
  await p.getByRole('dialog').waitFor(); ok('"Ver detalhes" abre a janela', true)
  for (const aba of [/Localização/, /Contato/]) await p.getByRole('tab', { name: aba }).click()
  await p.keyboard.press('Escape'); await p.getByRole('dialog').waitFor({ state: 'detached' }); ok('janela fecha', true)
  for (let i = 0; i < 3; i++) { await p.locator('#map-container').getByRole('button', { name: 'Afastar' }).click(); await p.waitForTimeout(600) } // a cidade inteira, com as manchas no meio
  await p.getByRole('button', { name: 'Calor' }).click(); await p.waitForTimeout(400)
  // O mesmo pedaço do mapa com e sem projetos na busca: a diferença são as manchas.
  const pedaco = () => p.screenshot({ clip: celular ? { x: 20, y: 150, width: 300, height: 400 } : { x: 450, y: 160, width: 850, height: 560 } })
  await p.waitForTimeout(1500)
  const com = await pedaco(), outra = await pedaco()
  await abrirLista(); await p.locator('#busca-mapa').fill('zzzz'); await abrirLista(); await p.waitForTimeout(900)
  ok('manchas de calor visíveis', com.equals(outra) && !com.equals(await pedaco()))
  await abrirLista(); await p.locator('#busca-mapa').fill(''); await abrirLista()
  ok('modo calor', await p.getByText('Onde há mais projetos').isVisible() && await p.locator(PINO).count() === 0)
  await p.getByRole('button', { name: 'Pins' }).click()
  if (novo) {
    const serra = p.getByRole('button', { name: 'Ver as montanhas' })
    await serra.click(); await p.waitForTimeout(3500); await foto('montanhas')
    ok('montanhas ligam com os pinos no lugar', await serra.getAttribute('aria-pressed') === 'true' && await p.locator(PINO).count() > 0)
    await serra.click(); await p.waitForTimeout(1200)
    await p.locator('#map-container .pin-wrap').nth(1).focus(); await p.keyboard.press('Enter'); await p.locator(BALAO).locator('.pop').waitFor()
    await p.keyboard.press('Escape'); await p.locator(BALAO).waitFor({ state: 'detached' }); ok('pino abre com Enter e fecha com Esc', true)
  }
  // 5. Cadastrar sem login → login → volta ao formulário
  await menu('/').click(); await chegou('/', 'do mapa para a Início')
  await p.getByRole('link', { name: 'Cadastrar meu projeto' }).first().click(); await chegou('/login', 'Cadastrar sem login pede para entrar')
  await p.locator('#google-falso').waitFor(); await foto('login'); await p.locator('#google-falso').click()
  await chegou('/createSocialProject', 'depois de entrar, cai no cadastro'); await foto('cadastro-1')
  // 6. Cadastro inteiro
  const nome = 'Teste de navegação ' + Date.now() % 100000
  const prox = () => p.getByRole('button', { name: /Próxima etapa/ }).first().click()
  await p.getByPlaceholder(/Como as pessoas chamam/i).fill(nome)
  await p.getByPlaceholder(/Conte como se explicasse/i).fill('Criado pelo teste de navegação, apagado no fim.')
  await p.locator('input[type=file]').first().setInputFiles(FOTO); await prox()
  await p.getByPlaceholder('00000-000').fill('28600-000')
  await p.getByPlaceholder(/Rua e número/i).fill('Rua do Teste, 10')
  await p.getByPlaceholder(/^Cidade/).fill('Nova Friburgo'); await p.getByPlaceholder('RJ').fill('RJ'); await p.waitForTimeout(3500)
  await p.locator('#mini-mapa').scrollIntoViewIfNeeded(); await p.locator('#mini-mapa').click({ position: { x: 180, y: 130 } }); await p.getByText('Lugar marcado.').waitFor()
  ok('tocar no mapa marca o lugar', await p.locator('#mini-mapa .pin').count() === 1); await foto('cadastro-2'); await prox()
  await p.getByPlaceholder(/99999-0000/).fill('(22) 99999-0000')
  await p.getByRole('button', { name: /^Educação$/ }).first().click(); await p.getByRole('button', { name: /^Crianças$/ }).first().click(); await foto('cadastro-3'); await prox()
  await p.getByText(/Quer uma página só do projeto/i).first().click(); await p.waitForTimeout(500); await foto('cadastro-4')
  await p.getByRole('button', { name: /Salvar projeto/ }).click()
  await chegou('/mySocialProjects', 'salvar leva a Meus Projetos')
  await p.getByText(nome).first().waitFor(); ok('projeto novo aparece na lista', true); await foto('meus')
  // 7. Logado, pelo menu
  for (const h of ['/map', '/createSocialProject', '/', '/mySocialProjects', '/about', '/mySocialProjects']) {
    if (await menu(h).count()) { await menu(h).click(); await chegou(h, 'logado → ' + h) }
    else { await p.goBack(); await p.waitForTimeout(500); await menu(h).click(); await chegou(h, 'logado (voltando) → ' + h) }
  }
  // 8. Página pública e volta
  const cartao = p.locator('article, li').filter({ hasText: nome }).last()
  const link = cartao.getByRole('link', { name: /Ver página/ })
  const [nova] = await Promise.all([ctx.waitForEvent('page', { timeout: 3000 }).catch(() => null), link.click()])
  const q = nova ?? p
  await q.getByRole('heading', { level: 1, name: new RegExp(nome) }).waitFor(); ok('página pública do projeto abre', true)
  if (nova) await nova.close(); else { await p.goBack(); await chegou('/mySocialProjects', 'voltar da página pública') }
  // 9. Editar e apagar só o projeto deste teste
  await cartao.getByRole('button', { name: /Editar/ }).click(); await p.getByRole('dialog').getByLabel(/^Nome/).first().waitFor(); ok('editar abre', true)
  await p.keyboard.press('Escape'); await p.getByRole('dialog').waitFor({ state: 'detached' })
  await cartao.getByRole('button', { name: /Apagar/ }).click()
  await p.getByRole('dialog').getByRole('button', { name: /Apagar/ }).click()
  await p.getByRole('heading', { name: nome }).waitFor({ state: 'detached' }); ok('apagar remove o projeto do teste', true)
  // 10. Sair
  await p.locator('header .usuario').click(); await p.getByRole('menuitem', { name: /Sair/ }).click()
  await chegou('/login', 'sair leva ao login'); await menu('/').click(); await chegou('/', 'termina na Início')
} catch (e) { ok('interrompido', false, e.message.split('\n').slice(0, 5).join(' ') + ' em ' + p.url()); await foto('falha') }
ok('zero erros de console', !erros.length, erros.slice(0, 4).join(' || '))
console.log(falhas ? `\n${falhas} falha(s)` : '\ntudo certo')
await b.close(); process.exit(falhas ? 1 : 0)
