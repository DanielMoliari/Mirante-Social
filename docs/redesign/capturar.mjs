#!/usr/bin/env node
// Captura de todas as telas do Mirante Social em 3 larguras (celular 390, desktop 1440 e monitor 3440).
// Não leva segredo: a senha do usuário de exemplo vem de ~/.config/mirante-social-redesign/env (fora do git).
//
// uso: node docs/redesign/capturar.mjs --base http://127.0.0.1:47812 --tag depois [--only nome1,nome2] [--w 1440,390]
import { createRequire } from 'module'
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'fs'
import { homedir } from 'os'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const req = createRequire(`${homedir()}/Apex/package.json`)
const { chromium } = req('playwright')
const aqui = dirname(fileURLToPath(import.meta.url))
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > -1 ? process.argv[i + 1] : d }
const BASE = arg('base', 'http://127.0.0.1:47812')
const TAG = arg('tag', 'depois')
const ONLY = arg('only', '')?.split(',').filter(Boolean)
const LARGURAS = (arg('w', '390,1440,3440')).split(',').map(Number)
const OUT = join(aqui, TAG)
mkdirSync(OUT, { recursive: true })

const env = Object.fromEntries(readFileSync(`${homedir()}/.config/mirante-social-redesign/env`, 'utf8').split('\n').filter(l => l.includes('=')).map(l => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)]))
const EMAIL = env.MIRANTE_PREVIEW_DEMO_EMAIL, SENHA = env.MIRANTE_PREVIEW_DEMO_SENHA

const exe = (await import('fs')).readdirSync(`${homedir()}/Library/Caches/ms-playwright/chromium_headless_shell-1255`).filter(d => d.startsWith('chrome-headless-shell'))
const exePath = join(`${homedir()}/Library/Caches/ms-playwright/chromium_headless_shell-1255`, exe[0], 'chrome-headless-shell')
const exePath2 = existsSync(exePath) ? exePath : (() => { const d = join(`${homedir()}/Library/Caches/ms-playwright/chromium_headless_shell-1255`, exe[0]); return join(d, 'chrome-headless-shell') })()

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')
const imgPath = join(aqui, '.img-teste.png')
writeFileSync(imgPath, png)

const relatorio = []
const vazio = { success: true, message: 'ok', data: [] }

async function novoContexto(browser, w, storageState) {
  const mobile = w < 600
  const h = w >= 3000 ? 1440 : mobile ? 844 : 900
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: mobile ? 2 : 1, isMobile: mobile, hasTouch: mobile, locale: 'pt-BR', ...(storageState ? { storageState } : {}) })
  const page = await ctx.newPage()
  const erros = []
  page.on('console', m => { if (m.type() === 'error') erros.push(m.text().slice(0, 200)) })
  page.on('pageerror', e => erros.push('pageerror: ' + e.message.slice(0, 200)))
  return { ctx, page, erros, w, h }
}

// Rola a página inteira para disparar as animações de entrada (v-reveal) antes de fotografar.
async function rolar(page) {
  await page.evaluate(async () => {
    const h = document.documentElement.scrollHeight
    for (let y = 0; y < h; y += Math.max(300, innerHeight * 0.6)) { window.scrollTo({ top: y, behavior: 'instant' }); await new Promise(r => setTimeout(r, 120)) }
    window.scrollTo({ top: 0, behavior: 'instant' })
  }).catch(() => {})
  await page.waitForTimeout(700)
}
async function assentar(page, ms = 700) {
  await page.waitForLoadState('networkidle').catch(() => {})
  await page.waitForTimeout(ms)
}

// A sessão do usuário de exemplo é criada uma vez por largura (limite de 5 logins por minuto) e reaproveitada.
async function entrar() {}
async function entrarDeVerdade(page) {
  await page.goto(BASE + '/login')
  await assentar(page, 300)
  await page.getByPlaceholder(/e-mail/i).first().fill(EMAIL)
  await page.getByPlaceholder(/senha/i).first().fill(SENHA)
  await page.getByRole('button', { name: /^Entrar$/ }).last().click()
  await page.waitForURL(u => !u.pathname.startsWith('/login'), { timeout: 8000 }).catch(() => { throw new Error('login de teste não funcionou em ' + page.url()) })
  await page.waitForTimeout(800)
}

const estados = {
  'home-cheia': async ({ page }) => { await page.goto(BASE + '/'); await assentar(page, 1200) },
  'home-vazia': async ({ page }) => { await page.route('**/api/socialProjects', r => r.fulfill({ json: vazio })); await page.goto(BASE + '/'); await assentar(page, 1200) },
  'sobre': async ({ page }) => { await page.goto(BASE + '/about'); await assentar(page) },
  'mapa-cheio': async ({ page }) => { await page.goto(BASE + '/map'); await assentar(page, 2500) },
  'mapa-vazio': async ({ page }) => { await page.route('**/api/socialProjects', r => r.fulfill({ json: vazio })); await page.goto(BASE + '/map'); await assentar(page, 2500) },
  'login': async ({ page }) => { await page.goto(BASE + '/login'); await assentar(page) },
  'login-erro': async ({ page }) => {
    await page.goto(BASE + '/login'); await assentar(page, 300)
    await page.getByPlaceholder(/e-mail/i).first().fill('pessoa@example.org')
    await page.getByPlaceholder(/senha/i).first().fill('senhaerrada1')
    await page.getByRole('button', { name: /^Entrar$/ }).last().click()
    await page.waitForTimeout(1200)
  },
  'esqueci-senha': async ({ page }) => {
    await page.goto(BASE + '/login'); await assentar(page, 300)
    await page.getByText(/Esqueci minha senha/i).first().click(); await page.waitForTimeout(800)
  },
  'criar-usuario': async ({ page }) => { await page.goto(BASE + '/createUser'); await assentar(page) },
  'validar-email': async ({ page }) => {
    await page.goto(BASE + '/createUser'); await assentar(page, 300)
    const email = `teste.${Date.now()}@example.org`
    await page.getByPlaceholder(/nome/i).first().fill('Pessoa de Teste')
    await page.getByPlaceholder(/e-mail/i).first().fill(email)
    await page.getByPlaceholder(/senha/i).first().fill('senha-de-teste-1')
    await page.getByRole('button', { name: /Criar conta/i }).last().click()
    await page.waitForTimeout(1500)
  },
  'detalhes-sobre': async ({ page }) => { await page.goto(BASE + '/'); await assentar(page, 600); await page.getByText('Ver detalhes').first().click(); await page.waitForTimeout(900) },
  'detalhes-local': async ({ page }) => { await page.goto(BASE + '/'); await assentar(page, 600); await page.getByText('Ver detalhes').first().click(); await page.waitForTimeout(600); await page.getByRole('tab', { name: /Localização/ }).first().click(); await assentar(page, 2200) },
  'detalhes-contato': async ({ page }) => { await page.goto(BASE + '/'); await assentar(page, 600); await page.getByText('Ver detalhes').first().click(); await page.waitForTimeout(600); await page.getByRole('tab', { name: /Contato/ }).first().click(); await page.waitForTimeout(700) },
  'pagina-modelo1': async ({ page }) => { await page.goto(BASE + '/personalizedPages/exemplo-1'); await assentar(page, 1200) },
  'pagina-modelo2': async ({ page }) => { await page.goto(BASE + '/personalizedPages/exemplo-4'); await assentar(page, 1500) },
  'pagina-inexistente': async ({ page }) => { await page.goto(BASE + '/personalizedPages/nao-existe'); await assentar(page) },
  'rota-inexistente': async ({ page }) => { await page.goto(BASE + '/nao-existe'); await assentar(page) },
  'cadastrar-sem-login': async ({ page }) => { await page.goto(BASE + '/createSocialProject'); await assentar(page, 900) },
  // ---- exigem login ----
  'meus-projetos': async ({ page }) => { await entrar(page); await page.goto(BASE + '/mySocialProjects'); await assentar(page, 900) },
  'meus-projetos-vazio': async ({ page }) => { await entrar(page); await page.route('**/api/socialProjectsByLoggedUser', r => r.fulfill({ json: vazio })); await page.goto(BASE + '/mySocialProjects'); await assentar(page, 900) },
  'editar-dados': async ({ page }) => { await entrar(page); await page.goto(BASE + '/mySocialProjects'); await assentar(page, 600); await page.getByRole('button', { name: /Editar/ }).first().click(); await assentar(page, 900) },
  'editar-pagina': async ({ page }) => { await entrar(page); await page.goto(BASE + '/mySocialProjects'); await assentar(page, 600); await page.getByRole('button', { name: /Editar/ }).first().click(); await assentar(page, 700); await page.getByRole('tab', { name: /Página/ }).first().click(); await assentar(page, 900) },
  'apagar-confirma': async ({ page }) => { await entrar(page); await page.goto(BASE + '/mySocialProjects'); await assentar(page, 600); await page.getByRole('button', { name: /Apagar/ }).first().click(); await page.waitForTimeout(700) },
  'cadastrar-1': async ({ page }) => { await entrar(page); await page.goto(BASE + '/createSocialProject'); await assentar(page, 900) },
}

estados['cadastrar-3'] = async ({ page }) => {
  await entrar(page); await page.goto(BASE + '/createSocialProject'); await assentar(page, 700)
  const prox = () => page.getByRole('button', { name: /Próxima etapa/ }).first().click()
  await page.getByPlaceholder(/Como o projeto/i).fill('Projeto de teste de tela')
  await page.getByPlaceholder(/Conte sobre o projeto/i).fill('Descrição de teste para conferir a tela.')
  await page.locator('input[type=file]').first().setInputFiles(imgPath)
  await prox(); await page.waitForTimeout(700)
  await page.getByPlaceholder('00000-000').fill('28600-000')
  await page.getByPlaceholder(/Rua e número/i).fill('Rua de Exemplo, 100')
  await page.getByPlaceholder(/^Cidade/).fill('Nova Friburgo')
  await page.getByPlaceholder('RJ').fill('RJ')
  await prox(); await page.waitForTimeout(1000)
}
estados['cadastrar-4'] = async ({ page }) => {
  await estados['cadastrar-3']({ page })
  await page.getByPlaceholder(/99999-0000/).fill('(22) 99999-0000')
  await page.getByRole('button', { name: /^Educação$/ }).first().click()
  await page.getByRole('button', { name: /^Crianças$/ }).first().click()
  await page.getByRole('button', { name: /Próxima etapa/ }).first().click(); await page.waitForTimeout(900)
}
estados['cadastrar-4-pagina'] = async ({ page }) => {
  await estados['cadastrar-4']({ page })
  await page.getByText(/Deseja uma página pública/i).first().click(); await page.waitForTimeout(900)
}
estados['cadastrar-2'] = async ({ page }) => {
  await entrar(page); await page.goto(BASE + '/createSocialProject'); await assentar(page, 700)
  await page.getByPlaceholder(/Como o projeto/i).fill('Projeto de teste de tela')
  await page.getByPlaceholder(/Conte sobre o projeto/i).fill('Descrição de teste para conferir a tela.')
  await page.locator('input[type=file]').first().setInputFiles(imgPath)
  await page.getByRole('button', { name: /Próxima etapa/ }).first().click(); await page.waitForTimeout(2500)
}

const browser = await chromium.launch({ executablePath: exePath2, headless: true })
const PRECISA_LOGIN = new Set(['meus-projetos', 'meus-projetos-vazio', 'editar-dados', 'editar-pagina', 'apagar-confirma', 'cadastrar-1', 'cadastrar-2', 'cadastrar-3', 'cadastrar-4', 'cadastrar-4-pagina'])
for (const w of LARGURAS) {
  const estadoArq = join(aqui, `.sessao-${w}.json`)
  {
    const c = await novoContexto(browser, w)
    await entrarDeVerdade(c.page)
    await c.ctx.storageState({ path: estadoArq })
    await c.ctx.close()
  }
  for (const [nome, fn] of Object.entries(estados)) {
    if (ONLY?.length && !ONLY.includes(nome)) continue
    const c = await novoContexto(browser, w, PRECISA_LOGIN.has(nome) ? estadoArq : undefined)
    const arquivo = join(OUT, `${nome}-${w}.png`)
    let nota = 'ok'
    try {
      await fn(c)
      const full = !nome.startsWith('mapa') && !nome.startsWith('detalhes') && !nome.startsWith('editar') && !nome.startsWith('esqueci') && !nome.startsWith('validar') && !nome.startsWith('apagar')
      if (full) await rolar(c.page)
      await c.page.screenshot({ path: arquivo, fullPage: full && w < 3000 ? true : full })
      const over = await c.page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      if (over > 1) nota = `overflow horizontal ${over}px`
    } catch (e) { nota = 'FALHOU: ' + e.message.split('\n')[0] }
    relatorio.push({ nome, w, nota, erros: [...new Set(c.erros)].slice(0, 4) })
    console.log(`${nome} ${w}: ${nota}${c.erros.length ? '  erros: ' + c.erros.length : ''}`)
    await c.ctx.close()
  }
}
// Junta com o relatório anterior (rodar só alguns estados ou larguras não apaga o resto).
let anterior = []
try { anterior = JSON.parse(readFileSync(join(OUT, 'relatorio.json'), 'utf8')) } catch {}
const chave = r => r.nome + '@' + r.w
const novos = new Set(relatorio.map(chave))
writeFileSync(join(OUT, 'relatorio.json'), JSON.stringify([...anterior.filter(r => !novos.has(chave(r))), ...relatorio], null, 2))
await browser.close()
