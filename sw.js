/* Service worker do App de Inspeção de Defensas (Copabo Infra).
   Guarda o app e as imagens no aparelho para funcionar offline.
   - index.html: busca na internet primeiro (pega atualizações). Sem internet, com erro do servidor ou com a
     internet muito lenta (mais de NAV_TIMEOUT_MS), abre a cópia guardada e termina de baixar a nova em segundo plano.
   - ícones e demais arquivos: usa a cópia guardada; se não houver, baixa e guarda. Um endereço com ?v= novo
     (ex.: icons/icon-192.png?v=4) é buscado na internet, para ícone/manifesto atualizado não ficar preso na cópia
     antiga; sem internet, serve a cópia guardada do mesmo arquivo.
   - A instalação não falha inteira se um arquivo faltar: usa a cópia da versão anterior (se houver) e tenta de
     novo na próxima abertura com internet.
   Ao publicar uma versão nova, aumente só APP_VERSION no index.html: a versão chega aqui pelo ?v= do registro. */
const VERSION = 'v' + (new URL(self.location.href).searchParams.get('v') || '0');
const CACHE = 'copabo-defensas-' + VERSION;
const PREFIX = 'copabo-defensas-';
const NAV_TIMEOUT_MS = 4000;
const PAGE = './index.html';
const REQUIRED = [
  './',
  './index.html'
];
// Arquivos que podem existir no repositório (ícones, manifesto). Se faltarem, a instalação segue normalmente.
const OPTIONAL = [
  './manifest.webmanifest',
  './icons/favicon-32.png',
  './icons/apple-touch-icon-180.png',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-1024.png',
  './icons/icon-maskable-192.png',
  './icons/icon-maskable-512.png',
  './icons/icon-maskable-1024.png',
  './assets/pdfjs/pdf.min.js',
  './assets/pdfjs/pdf.worker.min.js'
];

// Resposta de erro (404...) não lida prende a conexão; com várias presas, os downloads seguintes ficam parados.
const discard = res => { try { if (res.body) res.body.cancel().catch(() => {}); } catch (_) {} };

// Cópia guardada por uma versão anterior deste app (ainda existe durante a instalação da nova).
async function previousCopy(url) {
  for (const name of await caches.keys()) {
    if (!name.startsWith(PREFIX) || name === CACHE) continue;
    const hit = await (await caches.open(name)).match(url);
    if (hit) return hit;
  }
  return null;
}

// Baixa um arquivo para o cache novo; se falhar, reaproveita a cópia da versão anterior. Devolve true se guardou.
async function store(cache, url) {
  try {
    const res = await fetch(new Request(url, { cache: 'reload' }));
    if (res.ok) { await cache.put(url, res); return true; }
    discard(res);
  } catch (_) {}
  const old = await previousCopy(url);
  if (old) { await cache.put(url, old); return true; }
  return false;
}

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const got = await Promise.all(REQUIRED.map(u => store(cache, u)));
    // Sem a página não há app offline: aí sim a instalação falha (e a versão anterior, se houver, continua valendo).
    if (!got[REQUIRED.indexOf(PAGE)] && !got[REQUIRED.indexOf('./')]) throw new Error('index.html indisponível');
    await Promise.all(OPTIONAL.map(u => store(cache, u)));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    // Apaga só versões antigas DESTE app (outros apps no mesmo endereço github.io não são afetados).
    for (const name of await caches.keys()) {
      if (name.startsWith(PREFIX) && name !== CACHE) await caches.delete(name);
    }
    await self.clients.claim();
  })());
});

// Completa o que faltou na instalação (arquivo ausente ou internet caída na hora). Uma vez por execução do SW.
let toppedUp = false;
async function topUp() {
  if (toppedUp) return;
  toppedUp = true;
  const cache = await caches.open(CACHE);
  for (const u of REQUIRED.concat(OPTIONAL)) {
    if (!(await cache.match(u))) {
      try { const res = await fetch(new Request(u, { cache: 'reload' })); if (res.ok) await cache.put(u, res); else discard(res); } catch (_) {}
    }
  }
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const scope = new URL(self.registration.scope);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return; // busca de endereço segue direto

  const isPage = url.pathname === scope.pathname || url.pathname.endsWith('/index.html');
  if (isPage) {
    const cacheP = caches.open(CACHE);
    // Só vale a página que chegou inteira: com sinal fraco ela começa a chegar logo, mas demora ou é cortada no meio.
    const net = fetch(req, { cache: 'no-store' }).then(async res => !res.ok ? res
      : new Response(await res.blob(), { headers: { 'Content-Type': res.headers.get('Content-Type') || 'text/html; charset=utf-8' } }));
    // Mesmo que a cópia antiga seja servida antes, a versão nova termina de baixar e fica para a próxima abertura.
    const stored = net.then(async fresh => {
      if (!fresh.ok) return false;
      const copy = fresh.clone();
      await (await cacheP).put(PAGE, copy);
      return true;
    });
    event.waitUntil(stored.then(ok => ok && topUp()).catch(() => {}));
    event.respondWith((async () => {
      const cache = await cacheP;
      const saved = (await cache.match(PAGE)) || (await cache.match('./'));
      if (!saved) return net.catch(() => Response.error()); // primeira visita: só a internet
      let timer;
      const slow = new Promise(r => { timer = setTimeout(() => r(null), NAV_TIMEOUT_MS); });
      try {
        const res = await Promise.race([net, slow]);
        if (res && (res.ok || res.type === 'opaqueredirect')) return res;
        return saved; // internet lenta demais ou erro do servidor (404/5xx durante publicação): usa a cópia
      } catch (_) {
        return saved; // sem internet
      } finally { clearTimeout(timer); }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const hit = await cache.match(req);
    if (hit) return hit;
    try {
      const fresh = await fetch(req);
      if (fresh.ok) { event.waitUntil(cache.put(req, fresh.clone())); return fresh; }
      return (await cache.match(req, { ignoreSearch: true })) || fresh;
    } catch (err) {
      // Offline: mesmo arquivo com outro ?v= (ex.: icons/icon-192.png?v=3 guardado como icons/icon-192.png).
      const loose = await cache.match(req, { ignoreSearch: true });
      if (loose) return loose;
      throw err;
    }
  })());
});
