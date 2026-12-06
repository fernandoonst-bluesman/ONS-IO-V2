/* Service worker - ONS OdontoTécnica
   Para forçar a atualização do app em todos os celulares, mude o nome da VERSAO. */
const VERSAO = 'ons-v2-2026-12';
const NUCLEO = ['./', './index.html', './manifest.json', './icon-192x192.png', './icon-512x512.png'];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(VERSAO).then(c => Promise.all(NUCLEO.map(u => c.add(u).catch(() => null)))));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== VERSAO).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  if (u.hostname.endsWith('supabase.co')) return; /* dados online: sempre direto */

  /* Página principal: tenta a internet primeiro (pega a versão nova); sem internet usa a cópia */
  if (r.mode === 'navigate' || u.pathname.endsWith('/index.html')) {
    e.respondWith(
      fetch(r).then(res => {
        const cp = res.clone();
        caches.open(VERSAO).then(c => c.put(r, cp));
        return res;
      }).catch(() => caches.match(r).then(m => m || caches.match('./index.html')))
    );
    return;
  }

  /* Demais arquivos (ícones, fontes, bibliotecas): usa a cópia e completa pela internet */
  e.respondWith(
    caches.match(r).then(m => m || fetch(r).then(res => {
      if (res.ok || res.type === 'opaque') {
        const cp = res.clone();
        caches.open(VERSAO).then(c => c.put(r, cp));
      }
      return res;
    }).catch(() => Response.error()))
  );
});
