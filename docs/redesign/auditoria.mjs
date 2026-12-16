// Auditoria automática: axe (contraste, rótulos, ARIA), alvos de toque, foco visível no teclado,
// fps do relevo em 1440 e 3440, movimento reduzido. Uso: node docs/redesign/auditoria.mjs --base http://127.0.0.1:47812
import { createRequire } from 'node:module'
import fs from 'node:fs'
import { homedir } from 'node:os'
const require = createRequire(homedir() + '/Apex/package.json')
const { chromium } = require('playwright')
const axeSrc = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')
const arg = (n, d) => { const i = process.argv.indexOf('--' + n); return i > -1 ? process.argv[i + 1] : d }
const BASE = arg('base', 'http://127.0.0.1:47812')
const dir = homedir() + '/Library/Caches/ms-playwright'
const sub = fs.readdirSync(dir).filter(d => d.startsWith('chromium_headless_shell-1255'))[0]
const exe = fs.readdirSync(`${dir}/${sub}`).map(d => `${dir}/${sub}/${d}/chrome-headless-shell`).find(p => fs.existsSync(p))
const b = await chromium.launch({ executablePath: exe })
const rotas = ['/', '/map', '/about', '/login', '/createUser', '/personalizedPages/exemplo-1', '/personalizedPages/exemplo-4']

for (const [w, h, mobile] of [[1440, 900, false], [390, 844, true]]) {
  console.log(`\n=== ${w}px ===`)
  for (const r of rotas) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile, locale: 'pt-BR' })
    const p = await ctx.newPage()
    const erros = []
    p.on('console', m => { if (m.type() === 'error') erros.push(m.text().slice(0, 100)) })
    await p.goto(BASE + r, { waitUntil: 'networkidle' }); await p.waitForTimeout(1500)
    await p.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 500) { window.scrollTo({ top: y, behavior: 'instant' }); await new Promise(r => setTimeout(r, 80)) } window.scrollTo({ top: 0, behavior: 'instant' }) })
    await p.waitForTimeout(800)
    await p.addScriptTag({ content: axeSrc })
    const axe = await p.evaluate(async () => {
      const res = await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa', 'best-practice'] })
      return res.violations.map(v => ({ id: v.id, impacto: v.impact, n: v.nodes.length, ex: v.nodes[0]?.target?.join(' ').slice(0, 80) }))
    })
    const alvos = mobile ? await p.evaluate(() => {
      const sel = 'a[href], button, input, select, textarea, [role=button], [role=tab], [role=menuitem]'
      return [...document.querySelectorAll(sel)].filter(e => { const b = e.getBoundingClientRect(); const cs = getComputedStyle(e); return b.width > 0 && b.height > 0 && cs.visibility !== 'hidden' && !e.closest('.sr-only') && !e.matches('.sr-only,.pular') && (b.width < 44 || b.height < 44) })
        .map(e => `${e.tagName.toLowerCase()}.${(e.className + '').split(' ')[0]} ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)} "${(e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 24)}"`).slice(0, 6)
    }) : []
    console.log(r.padEnd(32), 'axe:', axe.length ? JSON.stringify(axe) : 'ok', '| alvos<44:', alvos.length ? alvos.join('; ') : 'ok', '| console:', erros.length ? erros.join(';') : 'ok')
    await ctx.close()
  }
}

// foco visível ao tabular (home 1440)
{
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } })
  const p = await ctx.newPage()
  await p.goto(BASE + '/', { waitUntil: 'networkidle' }); await p.waitForTimeout(1200)
  const sem = []
  for (let i = 0; i < 25; i++) {
    await p.keyboard.press('Tab')
    const info = await p.evaluate(() => {
      const e = document.activeElement; if (!e || e === document.body) return null
      const cs = getComputedStyle(e)
      const visivel = (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== 'none'
      return { t: e.tagName.toLowerCase() + '.' + (e.className + '').split(' ')[0], visivel, txt: (e.innerText || e.getAttribute('aria-label') || '').trim().slice(0, 20) }
    })
    if (info && !info.visivel) sem.push(info.t + ' "' + info.txt + '"')
  }
  console.log('\nfoco visível nos 25 primeiros Tab da home:', sem.length ? 'SEM foco em: ' + sem.join('; ') : 'ok')
  await ctx.close()
}

// fps do relevo e movimento reduzido
for (const [w, h] of [[1440, 900], [3440, 1440]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h } })
  const p = await ctx.newPage()
  await p.goto(BASE + '/', { waitUntil: 'networkidle' }); await p.waitForTimeout(1500)
  const fps = await p.evaluate(() => new Promise(res => { let n = 0, pior = 0, t0 = performance.now(), ult = t0; function f(t) { n++; pior = Math.max(pior, t - ult); ult = t; if (t - t0 < 4000) requestAnimationFrame(f); else res({ fps: Math.round(n / ((t - t0) / 1000)), piorQuadroMs: Math.round(pior) }) } requestAnimationFrame(f) }))
  console.log(`relevo ${w}px: ${JSON.stringify(fps)}`)
  await ctx.close()
}
{
  const ctx = await b.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  const p = await ctx.newPage()
  const erros = []; p.on('console', m => { if (m.type() === 'error') erros.push(m.text()) })
  await p.goto(BASE + '/', { waitUntil: 'networkidle' }); await p.waitForTimeout(1500)
  const anim = await p.evaluate(() => document.getAnimations().filter(a => a.playState === 'running' && a.effect?.getTiming().iterations === Infinity).length)
  const visiveis = await p.evaluate(() => document.querySelectorAll('.rev:not(.in)').length)
  console.log(`movimento reduzido: animações infinitas rodando=${anim}, blocos ainda escondidos=${visiveis}, erros console=${erros.length}`)
  await p.screenshot({ path: new URL('./depois/movimento-reduzido-1440.png', import.meta.url).pathname })
  await ctx.close()
}
await b.close()
