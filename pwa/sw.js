// Soberania: funciona sem internet depois da primeira visita (v108).
// O jogo é um arquivo só (index.html); a versão abaixo é trocada na publicação (.github/workflows), e cada versão nova
// cria um cache novo e apaga os antigos. Página: rede primeiro (para receber atualizações), cache se estiver sem internet.
const V = 'soberania-__V__';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'icone.svg', 'icone-192.png', 'icone-512.png', 'icone-mask-512.png', 'icone-180.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const r = e.request; if (r.method !== 'GET' || new URL(r.url).origin !== location.origin) return;
  if (r.mode === 'navigate') {
    e.respondWith(fetch(r).then(res => { const c = res.clone(); caches.open(V).then(k => k.put('index.html', c)); return res; }).catch(() => caches.match('index.html')));
    return;
  }
  e.respondWith(caches.match(r).then(h => h || fetch(r)));
});
