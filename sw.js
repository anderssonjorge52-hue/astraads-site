/* Astra Ads · service worker: deixa o site virar app no celular e mostra as notificações de venda */
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

// Sempre busca da internet (dados de venda precisam estar atualizados); sem internet, mostra um aviso simples
self.addEventListener('fetch', (e) => {
  if (e.request.mode !== 'navigate') return;
  e.respondWith(fetch(e.request).catch(() => new Response(
    '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="background:#07050E;color:#ADA5CB;font:16px system-ui;display:grid;place-items:center;height:100vh;margin:0;text-align:center;padding:24px"><div><b style="color:#fff">Sem internet</b><br>Conecte-se para ver suas vendas.</div>',
    { headers: { 'content-type': 'text/html; charset=utf-8' } })));
});

self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch (err) { d = { title: 'Astra Ads', body: e.data ? e.data.text() : '' }; }
  const sale = d.kind !== 'pix';
  // Aba do Astra Ads aberta em segundo plano (PC): ela toca o som de venda na hora, mesmo sem estar na frente
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((all) => {
    for (const c of all) if (new URL(c.url).pathname.startsWith('/app')) c.postMessage({ type: 'astra-push', kind: d.kind || 'sale', tag: d.tag || '' });
  }).catch(() => {}));
  e.waitUntil(self.registration.showNotification(d.title || 'Astra Ads', {
    body: d.body || '',
    icon: d.icon || '/icon-192-xmas.png',
    badge: '/badge-96.png',
    tag: d.tag || undefined,
    renotify: true,
    silent: false,
    requireInteraction: false,
    vibrate: sale ? [120, 60, 120, 60, 240] : [80, 40, 80],
    timestamp: Date.now(),
    data: { url: d.url || '/app#vendas' },
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const url = new URL((e.notification.data && e.notification.data.url) || '/app#vendas', self.location.origin).href;
  e.waitUntil((async () => {
    const all = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const c of all) {
      if (new URL(c.url).pathname.startsWith('/app')) { await c.focus(); try { await c.navigate(url); } catch (err) {} return; }
    }
    await self.clients.openWindow(url);
  })());
});
