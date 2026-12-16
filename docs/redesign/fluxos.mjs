// Fluxos reais ponta a ponta contra a prévia local: cadastro, código por e-mail (lido do log), login,
// cadastrar projeto com página e galeria, editar sem perder a foto, mapa, página pública, apagar.
// Uso: node docs/redesign/fluxos.mjs --base http://127.0.0.1:47812
import { createRequire } from 'node:module'
import fs from 'node:fs'
import { homedir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
const require = createRequire(homedir() + '/Apex/package.json')
const { chromium } = require('playwright')
const aqui = dirname(fileURLToPath(import.meta.url))
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > -1 ? process.argv[i + 1] : d }
const BASE = arg('base', 'http://127.0.0.1:47812')
const LOG = join(aqui, '../../backend/storage/logs/laravel.log')
const FOTO = join(aqui, '../../frontend/public/og.png')
const dir = homedir() + '/Library/Caches/ms-playwright'
const sub = fs.readdirSync(dir).filter(d => d.startsWith('chromium_headless_shell-1255'))[0]
const exe = fs.readdirSync(`${dir}/${sub}`).map(d => `${dir}/${sub}/${d}/chrome-headless-shell`).find(p => fs.existsSync(p))

const email = `fluxo.${Date.now()}@example.org`
const senha = 'Senha-de-fluxo-1'
const nomeProjeto = `Projeto de fluxo ${Date.now() % 10000}`
const resultados = []
const ok = (nome, cond, extra = '') => { resultados.push({ nome, ok: !!cond, extra }); console.log((cond ? 'OK     ' : 'FALHOU ') + nome + (extra ? ' | ' + extra : '')) }

const b = await chromium.launch({ executablePath: exe })
const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'pt-BR' })
const page = await ctx.newPage()
const erros = []
page.on('console', m => { if (m.type() === 'error') erros.push(m.text().slice(0, 160)) })
page.on('pageerror', e => erros.push('pageerror: ' + e.message.slice(0, 160)))
page.setDefaultTimeout(10000)
page.on('requestfailed', r => console.log('   [req falhou]', r.method(), r.url().replace(/^https?:\/\/[^/]+/, ''), r.failure()?.errorText))
page.on('response', r => { if (r.status() >= 400) console.log('   [http ' + r.status() + ']', r.request().method(), r.url().replace(/^https?:\/\/[^/]+/, '')) })

try {
  // 1. cadastro
  await page.goto(BASE + '/createUser')
  await page.getByPlaceholder(/nome/i).first().fill('Pessoa de Fluxo')
  await page.getByPlaceholder(/e-mail/i).first().fill(email)
  await page.getByPlaceholder(/senha/i).first().fill(senha)
  await page.getByRole('button', { name: /Criar conta/i }).last().click()
  await page.getByText(/Verifique seu e-mail/i).waitFor()
  ok('cadastro abre a verificação de e-mail', true)
  // 2. código lido do log de e-mail (driver log)
  await page.waitForTimeout(800)
  const log = fs.readFileSync(LOG, 'utf8')
  const trecho = log.slice(log.lastIndexOf('To: Pessoa de Fluxo <' + email))
  const codigo = (trecho.match(/validação é (\d{6})/) || [])[1]
  ok('código de 6 dígitos achado no log', !!codigo)
  await page.getByLabel(/Código/i).fill(codigo)
  await page.getByRole('button', { name: /Confirmar/i }).click()
  await page.waitForURL('**/login**')
  ok('código aceito, vai para o login', true)
  // 3. login
  await page.getByRole('heading', { name: /Bem-vindo de volta/ }).waitFor()
  await page.waitForTimeout(600)
  await page.getByPlaceholder(/e-mail/i).first().fill(email)
  await page.getByPlaceholder(/senha/i).first().fill(senha)
  await page.getByRole('button', { name: /^Entrar$/ }).last().click()
  await page.waitForURL(u => !u.pathname.startsWith('/login'))
  await page.getByText(/Olá, Pessoa/).waitFor()
  ok('login mostra o nome no cabeçalho', true)
  // 4. cadastrar projeto com página e galeria
  await page.goto(BASE + '/createSocialProject')
  await page.getByPlaceholder(/Como o projeto/i).fill(nomeProjeto)
  await page.getByPlaceholder(/Conte sobre o projeto/i).fill('Descrição criada pelo teste de fluxo para conferir tudo de ponta a ponta.')
  await page.locator('input[type=file]').first().setInputFiles(FOTO)
  await page.getByRole('button', { name: /Próxima etapa/ }).first().click()
  await page.getByPlaceholder('00000-000').fill('28600-000')
  await page.getByPlaceholder(/Rua e número/i).fill('Rua do Fluxo, 10')
  await page.getByPlaceholder(/^Cidade/).fill('Nova Friburgo')
  await page.getByPlaceholder('RJ').fill('RJ')
  await page.getByRole('button', { name: /Próxima etapa/ }).first().click()
  await page.getByPlaceholder(/99999-0000/).fill('(22) 99999-0000')
  await page.getByRole('button', { name: /^Educação$/ }).first().click()
  await page.getByRole('button', { name: /^Crianças$/ }).first().click()
  await page.getByRole('button', { name: /Próxima etapa/ }).first().click()
  await page.getByText(/Deseja uma página pública/i).first().click()
  await page.locator('input[type=file]').last().setInputFiles([FOTO, FOTO])
  await page.waitForTimeout(600)
  await page.getByRole('button', { name: /Salvar Projeto/ }).click()
  await page.waitForURL('**/mySocialProjects')
  await page.getByText(nomeProjeto).first().waitFor()
  ok('projeto criado aparece em Meus Projetos', true)
  const temPagina = await page.getByText('Página ativa').first().isVisible().catch(() => false)
  ok('projeto criado com página ativa', temPagina)
  // 5. editar sem trocar a foto
  await page.getByRole('button', { name: /Editar/ }).first().click()
  const campoNome = page.getByRole('dialog').getByLabel(/^Nome/).first()
  await campoNome.fill(nomeProjeto + ' (editado)')
  await page.getByRole('button', { name: /Salvar Alterações/ }).click()
  await page.getByText(/Projeto atualizado com sucesso/).first().waitFor()
  await page.getByRole('dialog').waitFor({ state: 'detached' })
  await page.getByRole('heading', { name: nomeProjeto + ' (editado)' }).first().waitFor()
  const img = await page.locator('article, li, .cart').filter({ hasText: nomeProjeto }).locator('img').first().getAttribute('src').catch(() => null)
  ok('edição salva o nome e mantém a foto', !!img && img.includes('/storage/'), img || '')
  // 6. mapa
  await page.goto(BASE + '/map')
  await page.locator('#map-container').waitFor()
  await page.waitForTimeout(2500)
  const pins = await page.locator('.leaflet-marker-icon').count()
  ok('mapa mostra pins', pins > 0, pins + ' pins')
  // 7. página pública pelo link
  await page.goto(BASE + '/mySocialProjects')
  const href = await page.getByRole('link', { name: /Ver página/ }).first().getAttribute('href')
  await page.goto(BASE + href)
  await page.getByRole('heading', { level: 1 }).first().waitFor()
  const h1 = await page.getByRole('heading', { level: 1 }).first().innerText()
  ok('página personalizada abre com o nome do projeto', h1.includes('Projeto de fluxo'), h1)
  // 8. apagar
  await page.goto(BASE + '/mySocialProjects')
  await page.getByRole('button', { name: /Apagar/ }).first().click()
  await page.getByRole('dialog').getByRole('button', { name: /Apagar/ }).click()
  await page.waitForTimeout(1200)
  const sobrou = await page.getByText(nomeProjeto).count()
  ok('apagar remove o projeto', sobrou === 0)
  // 9. sair
  await page.getByRole('button', { name: /Olá, Pessoa/ }).click()
  await page.getByRole('menuitem', { name: /Sair/ }).click().catch(async () => { await page.getByText(/^Sair$/).click() })
  await page.waitForURL('**/login**')
  ok('sair leva ao login', true)
  await page.goto(BASE + '/mySocialProjects')
  await page.waitForTimeout(1200)
  ok('sem login, Meus Projetos manda para o login', page.url().includes('/login'), page.url())
} catch (e) {
  ok('fluxo interrompido', false, e.message.split('\n')[0] + ' em ' + page.url())
  await page.screenshot({ path: join(aqui, '.falha-fluxo.png') }).catch(() => {})
}
ok('zero erros de console', erros.length === 0, erros.slice(0, 3).join(' || '))
await b.close()
fs.writeFileSync(join(aqui, 'fluxos-resultado.json'), JSON.stringify(resultados, null, 2))
process.exit(resultados.every(r => r.ok) ? 0 : 1)
