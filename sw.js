/* Service worker do App de Inspeção de Defensas (Copabo Infra).
   Guarda o app e as imagens no aparelho para funcionar offline.
   - index.html: busca na internet primeiro (pega atualizações); sem internet, usa a cópia guardada.
   - assets/ (logos, diagramas, modelo da planilha): usa a cópia guardada; se não houver, baixa e guarda.
   Ao publicar uma versão nova, aumente VERSION (e o ?v= do registro no index.html). */
const VERSION = 'v41';
const CACHE = 'copabo-defensas-' + VERSION;
const REQUIRED = [
  './',
  './index.html',
  './assets/logo-copabo-infra.png',
  './assets/logo-porto-de-santos.png',
  './assets/modelo-resumo-geral.xlsx',
  './assets/diagrama-alamoa-01-02.jpg',
  './assets/diagrama-alamoa-03-04.png',
  './assets/diagrama-alamoa-dolfin.png',
  './assets/diagrama-pier-barcacas.png',
  './assets/diagrama-armazem-12.png',
  './assets/diagrama-armazens-34-35.png',
  './assets/diagrama-ilha-barnabe-oeste.png',
  './assets/diagrama-outerinho.png',
  './assets/diagrama-padrao.png'
];
// Arquivos que podem existir no repositório (ícones, manifesto). Se faltarem, a instalação segue normalmente.
const OPTIONAL = [
  './manifest.webmanifest',
  './manifest.json',
  './icons/favicon-32.png',
  './icons/apple-touch-icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-1024.png',
  './icons/icon-maskable-192.png',
  './icons/icon-maskable-512.png',
  './icons/icon-maskable-1024.png'
];

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(REQUIRED.map(u => new Request(u, { cache: 'reload' })));
    await Promise.all(OPTIONAL.map(u => cache.add(new Request(u, { cache: 'reload' })).catch(() => {})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // Apaga só versões antigas DESTE app (outros apps no mesmo endereço github.io não são afetados).
    for (const name of await caches.keys()) {
      if (name.startsWith('copabo-defensas-') && name !== CACHE) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const scope = new URL(self.registration.scope);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return; // GPS, endereço e pdf.js seguem direto

  const isPage = req.mode === 'navigate' || url.pathname === scope.pathname || url.pathname.endsWith('/index.html');
  if (isPage) {
    event.respondWith((async () => {
      const cache = await caches.open(CACHE);
      try {
        const fresh = await fetch(req, { cache: 'no-store' });
        if (fresh.ok) cache.put('./index.html', fresh.clone());
        return fresh;
      } catch (_) {
        return (await cache.match('./index.html')) || (await cache.match('./')) || Response.error();
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    const fresh = await fetch(req);
    if (fresh.ok) cache.put(req, fresh.clone());
    return fresh;
  })());
});
