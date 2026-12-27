// Conversa em texto: guarda a última versão da página para o aplicativo abrir
// mesmo com a internet instável. Sempre tenta a rede primeiro, para que uma
// atualização chegue já na próxima vez que o aplicativo for aberto.
const PREFIX = 'conversa-em-texto-';
const CACHE = PREFIX + 'v1';

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  if (new URL(req.url).origin !== self.location.origin) return;   // fontes e o serviço de vozes seguem direto para a rede
  const page = req.mode === 'navigate';
  event.respondWith((async () => {
    const cache = await caches.open(CACHE);
    try {
      // A página em si é sempre conferida com o servidor.
      const res = await (page ? fetch(req.url, { cache: 'no-cache' }) : fetch(req));
      if (res && res.ok) cache.put(page ? './' : req, res.clone()).catch(() => {});
      return res;
    } catch (err) {
      const hit = await cache.match(page ? './' : req);
      if (hit) return hit;
      throw err;
    }
  })());
});
