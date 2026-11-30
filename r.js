/*! Astra Ads Pixel v2.0 — rastreamento first-party para Meta Ads, sem dependências
 *  <script src="https://SEU-DOMINIO/r.js" data-ws="SUA_CHAVE" async></script>
 *  Opções no próprio <script>:
 *    data-pixel-id="123..."   carrega e gerencia o Pixel da Meta (eventID igual ao da API = deduplicação perfeita)
 *    data-checkout="a.com,b"  domínios de checkout extras para receber os parâmetros
 *    data-domains="loja.com"  seus outros domínios: o código do visitante atravessa entre eles
 *    data-wa="on"             adiciona o código do visitante na mensagem dos links de WhatsApp
 *  API: astraads.track('Lead', {value: 0}) · astraads.decorate(url) · astraads.vid
 */
(function (w, d, nav) {
  'use strict';
  if (w.astraads && w.astraads.v) return; // instalado duas vezes: ignora a segunda

  var cfg = (d.currentScript && d.currentScript.dataset) || {};
  var WS = cfg.ws || '__WS__';
  var API = cfg.api || 'https://afrugikkqnvmrnvfjldw.supabase.co/functions/v1/astraads-collect';
  var DAYS = +(cfg.days || 90), WINDOW = DAYS * 864e5, YEAR = 400 * 864e5;
  var CLICK = ['fbclid', 'gclid', 'gbraid', 'wbraid', 'ttclid', 'msclkid'];
  var UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'utm_id'];
  var CHECKOUT = ['pay.kiwify.com.br', 'pay.hotmart.com', 'sun.eduzz.com', 'app.monetizze.com.br',
    'ev.braip.com', 'checkout.perfectpay.com.br', 'pay.cakto.com.br', 'wiapy.com', 'wiven.com.br'].concat(list(cfg.checkout));
  var DOMAINS = list(cfg.domains);
  var BOT = nav.webdriver || /bot|crawl|spider|slurp|headless|lighthouse|facebookexternalhit|preview|pingdom/i.test(nav.userAgent);
  var now = Date.now();

  function list(s) { return (s || '').split(',').map(function (x) { return x.trim().toLowerCase(); }).filter(Boolean); }
  function uid() { return 'v' + now.toString(36) + Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 6); }
  function getL(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function setL(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function getC(n) {
    var m = d.cookie.match(new RegExp('(?:^|; )' + n + '=([^;]*)'));
    try { return m ? decodeURIComponent(m[1]) : ''; } catch (e) { return ''; }
  }

  // Domínio raiz (loja.com.br) para o cookie valer em www., pay., blog. — testa do mais curto ao mais longo
  var ROOT = (function () {
    var h = location.hostname, p = h.split('.');
    if (/^[\d.:]+$/.test(h) || p.length < 2) return '';
    for (var i = p.length - 2; i >= 0; i--) {
      var dom = p.slice(i).join('.');
      d.cookie = '_rs_t=1; domain=.' + dom + '; path=/; SameSite=Lax';
      if (getC('_rs_t') === '1') { d.cookie = '_rs_t=; domain=.' + dom + '; path=/; max-age=0'; return dom; }
    }
    return '';
  })();
  function setC(n, v, ms) {
    d.cookie = n + '=' + encodeURIComponent(v) + '; max-age=' + Math.floor(ms / 1000) + '; path=/; SameSite=Lax' +
      (ROOT ? '; domain=.' + ROOT : '') + (location.protocol === 'https:' ? '; Secure' : '');
  }

  // ---------- quem é o visitante e de onde veio ----------
  var q = new URLSearchParams(location.search);
  var st = getL('_rs') || {};
  var vid = q.get('rs_vid') || getC('_rs_vid') || st.vid || uid();
  try { var fromCookie = JSON.parse(getC('_rs_a') || 'null'); if (fromCookie && (!st.last || fromCookie.ts > st.last.ts)) st.last = fromCookie; } catch (e) {}

  var touch = {}, paid = false;
  UTM.concat(CLICK, ['src', 'sck']).forEach(function (k) { var v = q.get(k); if (v) touch[k] = v.slice(0, 300); });
  CLICK.forEach(function (k) { if (touch[k]) paid = true; });
  if (touch.utm_source) paid = true;
  if (paid) { // visita orgânica nunca apaga a origem paga salva
    touch.ts = now; touch.lp = location.origin + location.pathname; touch.ref = d.referrer.slice(0, 300);
    if (!st.first) st.first = touch;
    st.last = touch;
  }
  if (st.last && now - st.last.ts > WINDOW) st.last = null;

  // Cookies da Meta: respeita os do Pixel; renova o _fbc a cada novo fbclid
  var fbc = getC('_fbc'), fbp = getC('_fbp');
  if (touch.fbclid && fbc.split('.').pop() !== touch.fbclid) { fbc = 'fb.1.' + now + '.' + touch.fbclid; setC('_fbc', fbc, WINDOW); }
  if (!fbp) { fbp = 'fb.1.' + now + '.' + Math.floor(1e9 + Math.random() * 9e9); setC('_fbp', fbp, YEAR); }
  st.vid = vid; st.fbc = fbc || st.fbc || ''; st.fbp = fbp;
  setC('_rs_vid', vid, YEAR);
  if (st.last) setC('_rs_a', JSON.stringify(st.last), WINDOW);
  setL('_rs', st);

  // ---------- Pixel da Meta (opcional, gerenciado) ----------
  if (cfg.pixelId && !w.fbq && !BOT) {
    var f = w.fbq = function () { f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments); };
    if (!w._fbq) w._fbq = f;
    f.push = f; f.loaded = true; f.version = '2.0'; f.queue = [];
    var px = d.createElement('script'); px.async = true; px.src = 'https://connect.facebook.net/en_US/fbevents.js';
    (d.head || d.documentElement).appendChild(px);
    f('init', cfg.pixelId);
  }

  // ---------- eventos: navegador + servidor com o mesmo event_id ----------
  var queue = getL('_rs_q') || [];
  function eventId(name) { return name.slice(0, 3).toLowerCase() + '.' + vid.slice(-6) + '.' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function track(name, data) {
    if (BOT || w.astraadsConsent === false) return null;
    var id = eventId(name);
    if (w.fbq && (cfg.pixelId || name !== 'PageView')) { // o PageView do Pixel do site já existe; não duplica
      try { w.fbq('track', name, data || {}, { eventID: id }); } catch (e) {}
    }
    queue.push({ ws: WS, event: name, event_id: id, vid: vid, url: location.href, ref: d.referrer, title: d.title,
      fbc: st.fbc, fbp: st.fbp, first: st.first || null, last: st.last || null, data: data || {}, t: Date.now(), lang: nav.language });
    flush();
    return id;
  }
  function flush() {
    if (!queue.length) return;
    var batch = queue.splice(0, 20), body = JSON.stringify(batch), sent = false;
    try { sent = !!(nav.sendBeacon && nav.sendBeacon(API, new Blob([body], { type: 'text/plain' }))); } catch (e) {}
    if (!sent && w.fetch) {
      sent = true;
      fetch(API, { method: 'POST', body: body, keepalive: true, mode: 'no-cors' })
        .catch(function () { queue = batch.concat(queue); setL('_rs_q', queue.slice(-50)); });
    }
    if (!sent) queue = batch.concat(queue);
    setL('_rs_q', queue.slice(-50)); // se a aba fechar sem rede, reenvia na próxima visita
  }

  // ---------- parâmetros que seguem para o checkout ----------
  function params() {
    var o = {}, a = st.last || {};
    UTM.forEach(function (k) { if (a[k]) o[k] = a[k]; });
    o.sck = vid;  // devolvido no webhook da Kiwify e da Hotmart
    o.xcod = vid; // alternativa aceita pela Hotmart
    return o;
  }
  function hostIn(h, arr) { return arr.some(function (x) { return h === x || h.slice(-x.length - 1) === '.' + x; }); }
  function kind(u) {
    var h = u.hostname.toLowerCase();
    if (hostIn(h, CHECKOUT)) return 'checkout';
    if (cfg.wa === 'on' && (h === 'wa.me' || h === 'api.whatsapp.com')) return 'wa';
    if (DOMAINS.length && hostIn(h, DOMAINS) && h !== location.hostname) return 'cross';
    return '';
  }
  function decorate(href, force) {
    try {
      var u = new URL(href, location.href), k = force ? 'checkout' : kind(u);
      if (k === 'checkout') { var p = params(); for (var key in p) if (p[key] && !u.searchParams.has(key)) u.searchParams.set(key, p[key]); }
      if (k === 'cross' && !u.searchParams.has('rs_vid')) u.searchParams.set('rs_vid', vid);
      if (k === 'wa') { var t = u.searchParams.get('text') || ''; if (t.indexOf('#' + vid.slice(-6)) < 0) u.searchParams.set('text', (t + ' #' + vid.slice(-6)).trim()); }
      return u.toString();
    } catch (e) { return href; }
  }
  function fixLink(a) {
    var forced = a.hasAttribute('data-astraads');
    try { if (forced || kind(new URL(a.href))) { var n = decorate(a.href, forced); if (n !== a.href) a.href = n; } } catch (e) {}
  }
  function fixForm(fm) {
    var forced = fm.hasAttribute('data-astraads'), act;
    try { act = new URL(fm.action || location.href, location.href); } catch (e) { return; }
    if (!forced && kind(act) !== 'checkout') return;
    var p = params();
    for (var key in p) if (p[key] && !fm.querySelector('input[name="' + key + '"]')) {
      var i = d.createElement('input'); i.type = 'hidden'; i.name = key; i.value = p[key]; fm.appendChild(i);
    }
  }
  function scan(root) {
    if (!root || !root.querySelectorAll) return;
    if (root.matches && root.matches('a[href]')) fixLink(root);
    var a = root.querySelectorAll('a[href]'), fm = root.querySelectorAll('form');
    for (var i = 0; i < a.length; i++) fixLink(a[i]);
    for (var j = 0; j < fm.length; j++) fixForm(fm[j]);
  }
  var checkoutSeen = false;
  function hasCheckout() { var a = d.querySelectorAll('a[href]'); for (var i = 0; i < a.length; i++) { try { if (kind(new URL(a[i].href)) === 'checkout') return true; } catch (e) {} } return false; }

  // Clique no checkout: garante os parâmetros e dispara InitiateCheckout antes de sair da página
  d.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    fixLink(a);
    try { if (a.hasAttribute('data-astraads') || kind(new URL(a.href)) === 'checkout') track('InitiateCheckout', { url: a.href.split('?')[0] }); } catch (err) {}
  }, true);
  d.addEventListener('submit', function (e) { if (e.target && e.target.tagName === 'FORM') { fixForm(e.target); if (e.target.hasAttribute('data-astraads-lead')) track('Lead'); } }, true);

  // Sites de página única (React, Vue, construtores): PageView a cada troca de rota
  var lastPath = location.pathname + location.search;
  function routeChanged() { var p = location.pathname + location.search; if (p !== lastPath) { lastPath = p; track('PageView'); } }
  ['pushState', 'replaceState'].forEach(function (m) {
    var orig = history[m];
    if (orig) history[m] = function () { var r = orig.apply(this, arguments); setTimeout(routeChanged, 0); return r; };
  });
  w.addEventListener('popstate', routeChanged);
  w.addEventListener('pagehide', flush);

  function start() {
    scan(d);
    if (w.MutationObserver) new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) for (var j = 0; j < ms[i].addedNodes.length; j++) { var n = ms[i].addedNodes[j]; if (n.nodeType === 1) scan(n); }
    }).observe(d.documentElement, { childList: true, subtree: true });
    if (!checkoutSeen && hasCheckout()) { checkoutSeen = true; track('ViewContent'); } // página de vendas = tem link de checkout
  }

  track('PageView');
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', start); else start();

  w.astraads = { v: '2.0', vid: vid, track: track, decorate: decorate, params: params, flush: flush };
})(window, document, navigator);
