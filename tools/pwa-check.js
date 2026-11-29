// tools/pwa-check.js (v108): monta o site como o workflow de publicação, serve em http://localhost:8765 e confere
// o service worker, o manifesto e o jogo abrindo sem internet. Uso: npm run build && node tools/pwa-check.js
const fs = require('fs'), path = require('path'), http = require('http'), { chromium } = require('playwright');
const R = path.join(__dirname, '..'), D = path.join(require('os').tmpdir(), 'soberania-site');
fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D);
// mesmo passo do .github/workflows/pages.yml
const yml = fs.readFileSync(R + '/.github/workflows/pages.yml', 'utf8'), head = yml.match(/printf '([^']*)'/)[1].replace(/\\n/g, '\n');
fs.writeFileSync(D + '/index.html', head + fs.readFileSync(R + '/index.html', 'utf8'));
for (const f of fs.readdirSync(R + '/pwa')) fs.copyFileSync(R + '/pwa/' + f, D + '/' + f);
const v = require(R + '/package.json').version; fs.writeFileSync(D + '/sw.js', fs.readFileSync(D + '/sw.js', 'utf8').replace('__V__', v));
const T = { '.html': 'text/html', '.js': 'text/javascript', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { let u = decodeURIComponent(q.url.split('?')[0]); if (u.endsWith('/')) u += 'index.html'; const f = path.join(D, u); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': T[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); }).listen(8765);
(async () => {
  const b = await chromium.launch(), c = await b.newContext(), p = await c.newPage(), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  await p.goto('http://localhost:8765/');
  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.waitForTimeout(1500);
  const man = await p.evaluate(async () => { const r = await fetch(document.querySelector('link[rel=manifest]').href); const m = await r.json(); return m.name + ' ' + m.icons.length + ' ícones'; });
  const caches1 = await p.evaluate(async () => { const ks = await caches.keys(); const c = await caches.open(ks[0]); return ks.join(',') + ' · ' + (await c.keys()).length + ' arquivos'; });
  console.log('manifesto:', man, '| cache:', caches1);
  await c.setOffline(true);
  await p.reload(); await p.waitForTimeout(800);
  console.log('sem internet:', await p.evaluate(() => document.querySelector('#setup h1') ? document.querySelector('#setup h1').textContent + ', ' + document.querySelectorAll('[data-a=sc]').length + ' cenários' : 'falhou'));
  await p.evaluate(() => window.__sob.startScenario('ww2', 'fr', 1)); await p.waitForTimeout(500);
  console.log('partida sem internet:', await p.evaluate(() => !!window.__sob.G && window.__sob.G.player));
  console.log(errs.length ? errs.slice(0, 5).join('\n') : 'sem erros na página');
  await b.close(); srv.close();
})();
