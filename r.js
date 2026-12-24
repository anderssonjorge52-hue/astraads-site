/*! Astra Ads Pixel v3.0 — rastreamento first-party para Meta Ads, sem dependências
 *  <script src="https://SEU-DOMINIO/r.js" data-ws="SUA_CHAVE" async></script>
 *  Opções no próprio <script>:
 *    data-pixel-id="123..."   pixel desta oferta (o painel entrega o código pronto em "Pixels e CAPI").
 *                             Sem ele, usa o pixel principal do painel. Se o site já tiver o código do Pixel, não carrega outro.
 *    data-pixel="off"         não carrega pixel nenhum
 *    data-checkout="a.com,b"  domínios de checkout extras (opcional: o script já reconhece checkout em qualquer domínio)
 *    data-links="checkout"    só passa os parâmetros para checkouts (padrão: todo link externo, menos redes sociais)
 *    data-domains="loja.com"  seus outros domínios: o código do visitante atravessa entre eles
 *    data-wa="on"             adiciona o código do visitante na mensagem dos links de WhatsApp
 *  API: astraads.track('Lead', {value: 0}) · astraads.decorate(url) · astraads.vid
 */
(function (w, d, nav) {
  'use strict';
  if (w.astraads && w.astraads.v) return; // instalado duas vezes: ignora a segunda
  if (/[?&]astraads_preview=1/.test(location.search)) { // página aberta no mapa de calor do painel: não conta visita
    // só conta ao painel onde estão os botões e links (para mostrar quantas pessoas clicaram em cada um)
    var layout = function () {
      try {
        var out = [], els = d.querySelectorAll('a,button,[role=button],input[type=submit],input[type=button]');
        for (var i = 0; i < els.length && out.length < 300; i++) {
          var el = els[i], r = el.getBoundingClientRect();
          if (r.width < 4 || r.height < 4) continue;
          var t = (el.innerText || el.value || el.getAttribute('aria-label') || el.getAttribute('alt') || el.tagName || '').replace(/\s+/g, ' ').trim().slice(0, 40);
          out.push([t, Math.round(r.left + (w.scrollX || 0)), Math.round(r.top + (w.scrollY || 0)), Math.round(r.width), Math.round(r.height)]);
        }
        var b = d.body, e = d.documentElement;
        if (w.parent !== w) w.parent.postMessage({ astraads: 'layout', h: Math.max(b ? b.scrollHeight : 0, e ? e.scrollHeight : 0), w: w.innerWidth, els: out }, '*');
      } catch (x) {}
    };
    w.addEventListener('load', function () { layout(); setTimeout(layout, 1500); setTimeout(layout, 4000); });
    setTimeout(layout, 800);
    return;
  }

  var cfg = (d.currentScript && d.currentScript.dataset) || {};
  var WS = cfg.ws || '__WS__';
  var API = cfg.api || 'https://afrugikkqnvmrnvfjldw.supabase.co/functions/v1/astraads-collect';
  var DAYS = +(cfg.days || 90), WINDOW = DAYS * 864e5, YEAR = 400 * 864e5;
  var CLICK = ['fbclid', 'gclid', 'gbraid', 'wbraid', 'ttclid', 'msclkid'];
  var UTM = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'utm_id'];
  var CHECKOUT = ['pay.kiwify.com.br', 'pay.hotmart.com', 'sun.eduzz.com', 'app.monetizze.com.br',
    'ev.braip.com', 'checkout.perfectpay.com.br', 'pay.cakto.com.br', 'wiapy.com', 'wiven.com.br'].concat(list(cfg.checkout));
  var DOMAINS = list(cfg.domains);
  // Nunca recebem parâmetros: redes sociais, mensageiros, mapas, vídeo
  var SOCIAL = ['facebook.com', 'fb.com', 'fb.me', 'instagram.com', 'wa.me', 'whatsapp.com', 'youtube.com', 'youtu.be', 'tiktok.com',
    'twitter.com', 'x.com', 't.me', 'telegram.me', 'linkedin.com', 'pinterest.com', 'threads.net', 'google.com', 'goo.gl', 'g.page',
    'apple.com', 'spotify.com', 'maps.app.goo.gl', 'waze.com', 'messenger.com', 'm.me'];
  // Checkout em qualquer domínio (inclusive domínio próprio): pelo nome do endereço
  var CK_RE = /(^|[.\/-])(checkout|pay|pagamento|pagar|payment|compra|comprar|carrinho|cart|order|pedido|assinar|assinatura|kiwify|hotmart|cakto|wiapy|wiven|eduzz|monetizze|braip|perfectpay|ticto|lastlink|greenn|yampi|pepper|kirvano|appmax)/i;
  var ALL = cfg.links !== 'checkout';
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
  // Se o Safari apagou o cookie mas o armazenamento local ainda tem, recupera
  var fbc = getC('_fbc') || st.fbc || '', fbp = getC('_fbp') || st.fbp || '';
  if (touch.fbclid && fbc.split('.').pop() !== touch.fbclid) fbc = 'fb.1.' + now + '.' + touch.fbclid;
  if (!fbp) fbp = 'fb.1.' + now + '.' + Math.floor(1e9 + Math.random() * 9e9);
  // Safari/iPhone apaga cookies criados por script em 7 dias (24 h quando a pessoa chega por anúncio).
  // Regrava tudo a cada visita: o prazo recomeça a contar e o clique do anúncio não se perde.
  var fbcAge = now - (+String(fbc).split('.')[2] || 0);
  if (fbc && fbcAge < WINDOW) setC('_fbc', fbc, WINDOW - fbcAge); else fbc = '';
  setC('_fbp', fbp, YEAR);
  st.vid = vid; st.fbc = fbc; st.fbp = fbp;
  setC('_rs_vid', vid, YEAR);
  if (st.last) setC('_rs_a', JSON.stringify(st.last), WINDOW);
  setL('_rs', st);

  // ---------- Pixel da Meta (gerenciado) ----------
  // Usa o pixel principal salvo no painel. Se o site já tem o código do Pixel, não carrega outro (nada em dobro).
  var managed = false, done = [], PX = ''; // PX: pixel em uso nesta página (vai junto em cada evento) // eventos desta página, para repetir no Pixel quando ele chegar
  function pixelOn(id) {
    if (managed || !id || !/^\d{12,20}$/.test(String(id)) || BOT) return;
    if (w.fbq) return; // pixel do próprio site
    var f = w.fbq = function () { f.callMethod ? f.callMethod.apply(f, arguments) : f.queue.push(arguments); };
    if (!w._fbq) w._fbq = f;
    f.push = f; f.loaded = true; f.version = '2.0'; f.queue = [];
    var px = d.createElement('script'); px.async = true; px.src = 'https://connect.facebook.net/en_US/fbevents.js';
    (d.head || d.documentElement).appendChild(px);
    f('init', String(id), { external_id: String(vid).toLowerCase() }); managed = true; PX = String(id); // a Meta faz o SHA-256; o servidor manda o mesmo hash
    done.forEach(function (e) { try { f('track', e[0], e[1], { eventID: e[2] }); } catch (x) {} });
  }
  if (cfg.pixelId) pixelOn(cfg.pixelId);
  else if (cfg.pixel !== 'off' && !BOT) {
    var pxc = getL('_rs_px');
    if (pxc && pxc.ws === WS && Date.now() - pxc.t < 864e5) setTimeout(function () { pixelOn(pxc.id); }, 0);
    else if (w.fetch) fetch(API + '?ws=' + encodeURIComponent(WS)).then(function (r) { return r.json(); }).then(function (j) {
      setL('_rs_px', { ws: WS, id: j.pixel || '', t: Date.now() }); pixelOn(j.pixel);
    }).catch(function () {});
  }

  // ---------- IP da pessoa (IPv6 quando existir), para o servidor mandar à Meta o mesmo IP que o Pixel manda ----------
  var ipc = getL('_rs_ip'), IP = ipc && Date.now() - ipc.t < 36e5 ? ipc.ip : '', ipWait = !IP && !BOT && !!w.fetch, ipT0 = Date.now();
  if (ipWait) {
    var ipDone = function (v) { if (v && /^[0-9a-fA-F:.]{7,45}$/.test(v)) { IP = v; setL('_rs_ip', { ip: v, t: Date.now() }); } ipWait = false; if (queue.length) flush(); };
    var ipTo = setTimeout(function () { ipDone(''); }, 1500); // não segura os eventos por mais de 1,5 s
    fetch('https://api64.ipify.org?format=json', { cache: 'no-store' }).then(function (r) { return r.json(); })
      .then(function (j) { clearTimeout(ipTo); if (ipWait) ipDone(j && j.ip); else if (j && j.ip) setL('_rs_ip', { ip: j.ip, t: Date.now() }); })
      .catch(function () { clearTimeout(ipTo); if (ipWait) ipDone(''); });
  }

  // ---------- eventos: navegador + servidor com o mesmo event_id ----------
  var queue = getL('_rs_q') || [];
  function eventId(name) { return name.slice(0, 3).toLowerCase() + '.' + vid.slice(-6) + '.' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  var IC_GAP = 30 * 60e3; // a mesma pessoa indo para o mesmo checkout em até 30 min conta 1 InitiateCheckout só
  function track(name, data) {
    if (BOT || w.astraadsConsent === false) return null;
    if (name === 'InitiateCheckout') { // clique duplo, voltar e clicar de novo, botão que abre por código e por link
      var ic = getL('_rs_ic') || {}, to = (data && data.url) || '';
      if (ic.u === to && Date.now() - ic.t < IC_GAP) return ic.id;
    }
    var id = eventId(name);
    if (name === 'InitiateCheckout') setL('_rs_ic', { u: (data && data.url) || '', t: Date.now(), id: id });
    if (w.fbq && (managed || name !== 'PageView')) { // o PageView do Pixel do site já existe; não duplica
      try { w.fbq('track', name, data || {}, { eventID: id }); } catch (e) {}
    } else if (!w.fbq) done.push([name, data || {}, id]);
    queue.push({ ws: WS, event: name, event_id: id, vid: vid, url: location.href, ref: d.referrer, title: d.title,
      px: PX || cfg.pixelId || '', ip6: IP || undefined, fbc: st.fbc, fbp: st.fbp, first: st.first || null, last: st.last || null, data: data || {}, t: Date.now(), lang: nav.language });
    flush();
    return id;
  }
  function flush(ev) {
    if (!queue.length) return;
    var leaving = ev && ev.type === 'pagehide';
    if (ipWait && !leaving && Date.now() - ipT0 < 1500) return; // espera o IP (no máximo 1,5 s); saindo da página, manda já
    if (IP) queue.forEach(function (e) { if (!e.ip6) e.ip6 = IP; });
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
    if (!/^https?:$/.test(u.protocol)) return '';
    var h = u.hostname.toLowerCase();
    if (h === location.hostname) return '';
    if (cfg.wa === 'on' && (h === 'wa.me' || h === 'api.whatsapp.com')) return 'wa';
    if (hostIn(h, CHECKOUT)) return 'checkout';
    if (DOMAINS.length && hostIn(h, DOMAINS)) return 'cross';
    if (hostIn(h, SOCIAL)) return '';
    if (CK_RE.test(h + u.pathname)) return 'checkout';
    return ALL ? 'ext' : ''; // outro site externo: recebe os parâmetros, mas não conta como início de checkout
  }
  function decorate(href, force) {
    try {
      var u = new URL(href, location.href), k = force ? 'checkout' : kind(u);
      if (k === 'checkout' || k === 'ext') { var p = params(); for (var key in p) if (p[key] && !u.searchParams.has(key)) u.searchParams.set(key, p[key]); }
      if (k === 'cross' && !u.searchParams.has('rs_vid')) u.searchParams.set('rs_vid', vid);
      if (k === 'wa') { var t = u.searchParams.get('text') || ''; if (t.indexOf('#' + vid.slice(-6)) < 0) u.searchParams.set('text', (t + ' #' + vid.slice(-6)).trim()); }
      return u.toString();
    } catch (e) { return href; }
  }
  function fixLink(a) {
    var forced = a.hasAttribute('data-astraads');
    if (a.hasAttribute('data-astraads-off')) return;
    try { if (forced || kind(new URL(a.href))) { var n = decorate(a.href, forced); if (n !== a.href) a.href = n; } } catch (e) {}
  }
  function fixForm(fm) {
    var forced = fm.hasAttribute('data-astraads'), act;
    try { act = new URL(fm.action || location.href, location.href); } catch (e) { return; }
    if (!forced && ['checkout', 'ext'].indexOf(kind(act)) < 0) return;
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

  // ---------- Páginas de venda: rolagem, tempo em cada dobra e cliques (mapa de calor) ----------
  // Dobra = uma altura de tela. Guarda até onde a pessoa rolou, quanto tempo ficou em cada dobra e onde clicou.
  var pv = null;
  function docH() { var b = d.body, e = d.documentElement; return Math.max(b ? b.scrollHeight : 0, e ? e.scrollHeight : 0); }
  function scrollY() { return w.scrollY || w.pageYOffset || (d.documentElement && d.documentElement.scrollTop) || 0; }
  // O app do Facebook/Instagram e o Chrome pré-carregam páginas sem a pessoa abrir. Só conta quando ela aparece na tela.
  function hiddenNow() { return d.visibilityState === 'hidden' || d.prerendering === true; }
  function whenSeen(fn) {
    if (!hiddenNow()) return fn();
    var ran = false;
    function go() { if (ran || hiddenNow()) return; ran = true; d.removeEventListener('visibilitychange', go); d.removeEventListener('prerenderingchange', go); fn(); }
    d.addEventListener('visibilitychange', go); d.addEventListener('prerenderingchange', go);
  }
  // Tamanho da tela em pixels CSS. Alguns navegadores de app (Facebook/Instagram no Android) informam em pixels físicos (3x maior).
  function vp() {
    var de = d.documentElement, iw = w.innerWidth || 0, ih = w.innerHeight || 0, sw = (w.screen && w.screen.width) || 0, r = w.devicePixelRatio || 1;
    if (de && de.clientWidth && iw > de.clientWidth * 1.4) { var k = iw / de.clientWidth; iw = de.clientWidth; ih = Math.round(ih / k); }
    if (sw && r > 1.3 && iw > sw * 1.4) { iw = Math.round(iw / r); ih = Math.round(ih / r); }
    return [iw || 390, ih || 700];
  }
  function pvStart() { var v = vp(); pv = { id: uid(), path: location.pathname, vh: v[1], vw: v[0], t0: Date.now(), last: Date.now(), maxB: (w.innerHeight || 700), ms: [], clicks: [] }; }
  function pvTick() {
    if (!pv) return;
    var t = Date.now(), dt = Math.min(t - pv.last, 2000); pv.last = t;
    if (d.hidden) return;
    // Logo que abre, alguns apps ainda não sabem o tamanho da tela: ajusta nos primeiros segundos
    var v = vp(), iw = v[0], ih = v[1];
    if (t - pv.t0 < 4000 && ih > 200 && (Math.abs(ih - pv.vh) > 80 || Math.abs(iw - pv.vw) > 40)) { pv.vh = ih; pv.vw = iw; if (pv.maxB < ih) pv.maxB = ih; }
    var y = scrollY(), f = Math.min(40, Math.floor((y + pv.vh / 2) / pv.vh));
    pv.ms[f] = (pv.ms[f] || 0) + dt;
    if (y + pv.vh > pv.maxB) pv.maxB = y + pv.vh;
  }
  function adId() { var c = st.last && st.last.utm_content; var m = c && String(c).match(/(\d{6,})\s*$/); return m ? m[1] : null; }
  function pvSend() {
    if (!pv || BOT || w.astraadsConsent === false) return;
    pvTick();
    var ms = [], seen = 0; for (var i = 0; i < pv.ms.length; i++) { ms.push(Math.round(pv.ms[i] || 0)); seen += pv.ms[i] || 0; }
    if (seen < 1000 && !pv.clicks.length) return; // ficou menos de 1 s na tela: não é visita de verdade
    var body = JSON.stringify([{ ws: WS, event: 'PageStats', vid: vid, url: location.href, data: { pv: pv.id, host: location.hostname, path: pv.path, vw: pv.vw, vh: pv.vh,
      dh: docH(), maxB: Math.round(pv.maxB), ms: ms, clicks: pv.clicks, dur: Date.now() - pv.t0, ad: adId(), title: (d.title || '').slice(0, 80) } }]);
    try { if (!(nav.sendBeacon && nav.sendBeacon(API, new Blob([body], { type: 'text/plain' }))) && w.fetch) fetch(API, { method: 'POST', body: body, keepalive: true, mode: 'no-cors' }); } catch (e) {}
  }
  if (!BOT) {
    whenSeen(pvStart);
    setInterval(pvTick, 500);
    w.addEventListener('scroll', function () { if (pv) { var b = scrollY() + pv.vh; if (b > pv.maxB) pv.maxB = b; } }, { passive: true });
    d.addEventListener('click', function (e) {
      if (!pv || pv.clicks.length >= 40 || !e.target || !e.target.closest) return;
      var el = e.target.closest('a,button,[role=button],input[type=submit],input[type=button]') || e.target;
      var label = (el.innerText || el.value || el.getAttribute('aria-label') || el.getAttribute('alt') || el.tagName || '').replace(/\s+/g, ' ').trim().slice(0, 40);
      var ck = 0; try { ck = el.href && kind(new URL(el.href)) === 'checkout' ? 1 : 0; } catch (x) {}
      if (!e.clientX && !e.clientY) return; // clique feito por código, não pelo dedo
      pv.clicks.push([Math.round(Math.min(1, e.clientX / pv.vw) * 1000) / 1000, Math.round(scrollY() + e.clientY), label, ck, el.tagName === 'A' || el.tagName === 'BUTTON' || el.getAttribute('role') === 'button' ? 1 : 0, Date.now() - pv.t0]); // último: hora do clique (para achar cliques de raiva)
    }, true);
    d.addEventListener('visibilitychange', function () { if (d.hidden) pvSend(); });
    w.addEventListener('pagehide', pvSend);
  }

  // ---------- Ao vivo: avisa o painel que a pessoa está com a página aberta ----------
  // Um sinal a cada 20 s só com a aba visível; parado há mais de 15 min deixa de contar. Ao esconder ou sair avisa na hora.
  var liveAct = Date.now(), liveOn = false, IDLE = 15 * 60e3;
  function liveSend(off) {
    if (BOT || w.astraadsConsent === false) return;
    var l = st.last || {};
    var body = JSON.stringify([{ ws: WS, event: off ? 'LiveOff' : 'Live', vid: vid, url: location.href, data: { host: location.hostname, path: location.pathname,
      title: (d.title || '').slice(0, 80), camp: l.utm_campaign || '', src: l.utm_source || '', vw: vp()[0] } }]);
    try { if (!(nav.sendBeacon && nav.sendBeacon(API, new Blob([body], { type: 'text/plain' }))) && w.fetch) fetch(API, { method: 'POST', body: body, keepalive: true, mode: 'no-cors' }); } catch (e) {}
  }
  function liveWake() { var idle = Date.now() - liveAct > IDLE; liveAct = Date.now(); if (idle && liveOn && !hiddenNow()) liveSend(); }
  if (!BOT) {
    whenSeen(function () {
      liveOn = true; liveSend();
      setInterval(function () { if (!hiddenNow() && Date.now() - liveAct < IDLE) liveSend(); }, 20000);
      ['scroll', 'click', 'touchstart', 'keydown', 'mousemove'].forEach(function (ev) { w.addEventListener(ev, liveWake, { passive: true }); });
      d.addEventListener('visibilitychange', function () { if (d.hidden) liveSend(true); else { liveAct = Date.now(); liveSend(); } });
      w.addEventListener('pagehide', function () { liveSend(true); });
      w.addEventListener('pageshow', function (e) { if (e.persisted) { liveAct = Date.now(); liveSend(); } }); // voltou pelo botão Voltar
    });
  }

  // Sites de página única (React, Vue, construtores): PageView a cada troca de rota
  var lastPath = location.pathname + location.search;
  function routeChanged() { var p = location.pathname + location.search; if (p !== lastPath) { lastPath = p; if (pv && pv.path !== location.pathname) { pvSend(); pvStart(); } track('PageView'); if (liveOn) liveSend(); } }
  ['pushState', 'replaceState'].forEach(function (m) {
    var orig = history[m];
    if (orig) history[m] = function () { var r = orig.apply(this, arguments); setTimeout(routeChanged, 0); return r; };
  });
  w.addEventListener('popstate', routeChanged);

  // Botões que abrem o checkout por código (Lovable, React, Webflow, Elementor…): window.open e location.href
  function viaCode(url) {
    try {
      var u = new URL(String(url), location.href), k = kind(u);
      if (!k) return null;
      var n = decorate(u.href);
      if (k === 'checkout') track('InitiateCheckout', { url: u.href.split('?')[0] });
      return n;
    } catch (e) { return null; }
  }
  var openOrig = w.open;
  if (openOrig) w.open = function (url) {
    var a = Array.prototype.slice.call(arguments);
    if (url) { var n = viaCode(url); if (n) a[0] = n; }
    return openOrig.apply(w, a);
  };
  // location.href = '...' não pode ser interceptado direto; a Navigation API (Chrome, Edge, Safari 26+, Firefox) pode
  if (w.navigation && w.navigation.addEventListener) w.navigation.addEventListener('navigate', function (e) {
    try {
      if (!e.cancelable || e.hashChange || e.downloadRequest || e.formData || e.navigationType === 'traverse' || e.navigationType === 'reload') return;
      var u = new URL(e.destination.url);
      if (u.origin === location.origin || !kind(u) || decorate(u.href) === u.href) return; // já decorado (ex.: link clicado)
      var n = viaCode(u.href);
      if (!n) return;
      e.preventDefault();
      flush();
      location.assign(n);
    } catch (err) {}
  });
  w.addEventListener('pagehide', flush);

  function start() {
    scan(d);
    if (w.MutationObserver) new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) for (var j = 0; j < ms[i].addedNodes.length; j++) { var n = ms[i].addedNodes[j]; if (n.nodeType === 1) scan(n); }
    }).observe(d.documentElement, { childList: true, subtree: true });
    if (!checkoutSeen && hasCheckout()) { checkoutSeen = true; track('ViewContent'); } // página de vendas = tem link de checkout
  }

  whenSeen(function () {
    track('PageView');
    if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', start); else start();
  });

  w.astraads = { v: '3.0', vid: vid, track: track, decorate: decorate, params: params, flush: flush };
})(window, document, navigator);
