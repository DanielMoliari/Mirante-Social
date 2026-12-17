// Gera favicon, ícones do app e a imagem de compartilhamento a partir da marca. Uso: node ferramentas/icones.mjs
import { createRequire } from 'node:module'
import { homedir } from 'node:os'
import { writeFileSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
const { chromium } = createRequire(homedir() + '/Apex/package.json')('playwright')
const F = join(dirname(fileURLToPath(import.meta.url)), '../frontend'), P = join(F, 'public')
const M = '<path d="M10.5 50.5 21 27.5 32 44 43 27.5 53.5 50.5" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="32" cy="18.5" r="6.4" fill="#FFC21A"/>'
const svg = (r, e = 1) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="${r}" fill="#0F2F3D"/><g transform="translate(${32 * (1 - e)} ${33 * (1 - e)}) scale(${e})">${M}</g></svg>`
writeFileSync(join(P, 'favicon.svg'), svg(17))
const b = await chromium.launch({ channel: 'chrome' })
const tira = async (html, w, h, arq, fundo = false) => { const p = await b.newPage({ viewport: { width: w, height: h } }); await p.setContent(`<style>*{margin:0}svg{display:block}</style>${html}`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(200); await p.screenshot({ path: join(P, arq), omitBackground: !fundo }); await p.close() }
const ic = (n, s, r, e) => tira(svg(r, e).replace('<svg ', `<svg width="${s}" height="${s}" `), s, s, n)
await ic('icon-32.png', 32, 14); await ic('icon-192.png', 192, 17); await ic('icon-512.png', 512, 17)
await ic('apple-touch-icon.png', 180, 0, .88); await ic('icon-maskable-512.png', 512, 0, .74)
const s = JSON.parse(readFileSync(join(F, 'src/data/serra.json'))), cores = ['#235A6B', '#4B8594', '#7BAAB8', '#A5C6D2', '#C9DDE6']
const fonte = readFileSync(join(F, 'node_modules/@fontsource-variable/bricolage-grotesque/files/bricolage-grotesque-latin-wght-normal.woff2')).toString('base64')
await tira(`<style>@font-face{font-family:B;src:url(data:font/woff2;base64,${fonte});font-weight:200 800}body{width:1200px;height:630px;background:linear-gradient(#EEF4F7,#DCEAF1 34%,#FBE7B4 74%,#FFDB80);position:relative;overflow:hidden;font-family:B;color:#0F2F3D}
.s{position:absolute;left:0;bottom:0}.m{position:absolute;left:64px;top:56px;display:flex;align-items:center;gap:18px;font-size:34px;font-weight:700;letter-spacing:-.02em}h1{position:absolute;left:64px;top:150px;font-size:104px;line-height:.98;letter-spacing:-.04em;font-weight:750}</style>
<svg class="s" width="1200" height="375" viewBox="0 -110 2400 750"><circle cx="1580" cy="80" r="84" fill="#FFC21A"/>${[...s.camadas].reverse().map((d, i) => `<path d="${d}" fill="${cores[4 - i]}"/>`).join('')}</svg>
<div class="m">${svg(17).replace('<svg ', '<svg width="64" height="64" ')}Mirante Social</div><h1>Quem ajuda<br>no seu bairro?</h1>`, 1200, 630, 'og.png', true)
await b.close()
