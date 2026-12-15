// Service worker do Help Floripa (app instalado / PWA e site). Refeito em 14/12/2026 para funcionar SEM INTERNET,
// como o Instagram: o que já foi aberto e baixado fica guardado no aparelho e aparece sem conexão.
// - páginas (.html): a rede tem até 2,5 s para responder (com "navigation preload"); passou disso, ou sem internet, abre
//   na hora a CÓPIA guardada da última vez e a rede termina por trás e atualiza a cópia para a próxima vez. Página nunca
//   aberta e sem internet: offline.html (com o logo guardado);
// - arquivos com versão no endereço (".js?v=12", ".css?v=5", "corretor/lexico2.txt?v=1", "vitrine.js?tipo=x&v=54") e o SDK
//   do Firebase (www.gstatic.com/firebasejs/10.12.2/...): NUNCA mudam (mudou o arquivo, muda o ?v=), então vêm do aparelho
//   na hora. Guardar versão nova de um arquivo apaga as versões antigas dele;
// - código SEM versão (firebase.js): sempre confere com o servidor; sem internet usa a cópia guardada;
// - imagens, ícones e listas (.json) do site: aparecem do aparelho e são atualizadas por trás;
// - fotos do Firebase Storage (perfis, publicações, flashes, negócios): o nome de cada arquivo nunca muda, então ficam
//   guardadas (até 600, as mais antigas saem primeiro) e aparecem na hora, também sem internet;
// - o resto (Firestore, vídeos, mapas, fotos de outros sites) não passa por aqui. Os DADOS (publicações, conversas,
//   perfis) ficam no cache do próprio Firebase no aparelho (IndexedDB).
const VERSAO = "hf-app-5";
const ARQ = "hf-arq-1";
const PAG = "hf-pag-1";
const FOTOS = "hf-fotos-1";
const GUARDAR = ["offline.html", "icone-192.png?v=3", "icone-512.png?v=3", "logo-horizontal.png?v=3"];
const MAX_ARQ = 500, MAX_PAG = 80, MAX_FOTOS = 600;
const ESPERA_PAGINA = 2500;

self.addEventListener("install", (e) => { e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(GUARDAR)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    const ks = await caches.keys();
    await Promise.all(ks.filter((k) => ![VERSAO, ARQ, PAG, FOTOS].includes(k)).map((k) => caches.delete(k)));
    try { await self.registration.navigationPreload?.enable(); } catch {}
    await self.clients.claim();
    // Depois de assumir: a casca do site e o firebase.js já ficam guardados (a 1ª vez sem internet já abre).
    const pc = await caches.open(PAG);
    await Promise.all(["index.html", "rede.html"].map(async (p) => {
      try { const u = new URL(p, self.location.href); if (await pc.match(chavePagina(u))) return; const res = await fetch(u.href, { cache: "no-cache" }); await guardarPagina(u, res); } catch {}
    }));
    try { const res = await fetch("firebase.js", { cache: "no-cache" }); if (res.ok) await (await caches.open(ARQ)).put(new URL("firebase.js", self.location.href).href, res); } catch {}
  })());
});

const versionado = (u) =>
  (u.origin === self.location.origin && /\.(m?js|css|txt|json|bin)$/.test(u.pathname) && /(^\?|&)v=\d+/.test(u.search))
  || (u.hostname === "www.gstatic.com" && /^\/firebasejs\/\d+\.\d+\.\d+\//.test(u.pathname));
const imagemDoSite = (u) => u.origin === self.location.origin && /\.(png|webp|jpe?g|svg|ico|woff2?|json)$/.test(u.pathname) && !/manifest/.test(u.pathname);
// (no teste local, o emulador do Storage em 127.0.0.1:9199 conta como o Storage)
const fotoDoStorage = (u, r) => (u.hostname === "firebasestorage.googleapis.com" || (self.location.hostname === "127.0.0.1" && u.host === "127.0.0.1:9199"))
  && /\/o\//.test(u.pathname) && (r.destination === "image" || r.destination === "");
const bom = (res) => res && res.ok && (res.type === "basic" || res.type === "cors");
// Páginas: a cópia é guardada pelo caminho (sem o ?...), uma por página.
const chavePagina = (u) => u.origin + (u.pathname.endsWith("/") ? u.pathname + "index.html" : u.pathname);

async function aparar(c, max) {
  const ks = await c.keys();
  if (ks.length > max) await Promise.all(ks.slice(0, ks.length - max).map((k) => c.delete(k)));
}
async function guardar(req, res) {
  const c = await caches.open(ARQ);
  const u = new URL(req.url);
  // tira as versões antigas do mesmo arquivo (mesmo caminho, outro ?v=), mas deixa a ANTERIOR: uma página guardada de
  // antes da atualização ainda pede a versão anterior e precisa dela para abrir sem internet.
  if (versionado(u)) {
    const velhos = (await c.keys()).filter((k) => { const x = new URL(k.url); return x.origin === u.origin && x.pathname === u.pathname && x.search !== u.search; });
    await Promise.all(velhos.slice(0, -1).map((k) => c.delete(k)));
  }
  await c.put(req, res);
  await aparar(c, MAX_ARQ);
}
async function guardarPagina(u, res) {
  if (!res || !res.ok || res.redirected || res.type !== "basic") return;
  const c = await caches.open(PAG);
  const k = chavePagina(u);
  await c.delete(k); // apagar antes de pôr de novo deixa a mais usada por último (as mais velhas saem primeiro)
  await c.put(k, res);
  await aparar(c, MAX_PAG);
}
// Sem internet e sem a cópia desta página: (1) a mesma página guardada com outro endereço ("/" = index.html, ou guardada
// por outro caminho); (2) abrindo o app ou o site (endereço de entrada), vai direto para a casca/início guardados — antes
// caía em "Você está sem internet" e só o "voltar" mostrava a versão guardada; (3) página nunca aberta: offline.html com
// atalhos para as páginas já baixadas.
const ENTRADAS = /^\/(?:index\.html|rede\.html)?$/;
async function semCopia(u) {
  const pc = await caches.open(PAG);
  const alt = await pc.match(u.href, { ignoreSearch: true });
  if (alt) return alt;
  if (ENTRADAS.test(u.pathname) || u.searchParams.get("origem") === "app") {
    for (const p of ["index.html", "rede.html"]) {
      const alvo = new URL(p, self.location.href);
      if (alvo.pathname !== u.pathname && await pc.match(chavePagina(alvo))) return Response.redirect(alvo.href + (p === "rede.html" ? "" : u.search), 302);
    }
  }
  return (await caches.match("offline.html", { cacheName: VERSAO })) || Response.error();
}
const esperar = (ms) => new Promise((ok) => setTimeout(() => ok(null), ms));

self.addEventListener("fetch", (e) => {
  const r = e.request;
  if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (r.mode === "navigate") {
    if (u.origin !== self.location.origin) return;
    e.respondWith((async () => {
      const rede = (async () => (await e.preloadResponse) || fetch(r))();
      const atualiza = rede.then((res) => guardarPagina(u, res.clone())).catch(() => {});
      e.waitUntil(atualiza);
      const copia = await caches.match(chavePagina(u), { cacheName: PAG });
      if (copia) {
        if (self.navigator && self.navigator.onLine === false) return copia;
        const res = await Promise.race([rede.catch(() => null), esperar(ESPERA_PAGINA)]);
        return res && (res.ok || res.status === 404) ? res : copia;
      }
      try { return await rede; }
      catch { return semCopia(u); }
    })());
    return;
  }
  if (versionado(u)) {
    e.respondWith((async () => {
      const c = await caches.open(ARQ);
      const achou = await c.match(r);
      if (achou) return achou;
      const res = await fetch(r);
      if (bom(res)) e.waitUntil(guardar(r, res.clone()));
      return res;
    })());
    return;
  }
  // Fotos do Storage: o mesmo link é sempre a mesma foto (nome único). Busca em modo CORS (o bucket libera o site) para
  // guardar a foto de verdade (a "opaca" ocupa muito mais espaço); se não der, busca como o navegador pediu.
  if (fotoDoStorage(u, r)) {
    e.respondWith((async () => {
      const c = await caches.open(FOTOS);
      const achou = await c.match(r.url);
      if (achou) return achou;
      let res = null;
      try { res = await fetch(new Request(r.url, { mode: "cors", credentials: "omit" })); } catch {}
      if (res && res.ok) {
        const copia = res.clone();
        e.waitUntil(c.put(r.url, copia).then(() => aparar(c, MAX_FOTOS)).catch(() => {}));
        return res;
      }
      return fetch(r);
    })());
    return;
  }
  // Os arquivos guardados na instalação (offline.html e o logo dela) vêm do aparelho.
  if (u.origin === self.location.origin && GUARDAR.some((g) => u.pathname.endsWith("/" + g))) {
    e.respondWith(caches.match(r, { cacheName: VERSAO }).then((c) => c || fetch(r)));
    return;
  }
  if (imagemDoSite(u)) {
    e.respondWith((async () => {
      const c = await caches.open(ARQ);
      const achou = await c.match(r);
      const rede = fetch(r).then((res) => { if (bom(res)) e.waitUntil(guardar(r, res.clone())); return res; });
      if (achou) { e.waitUntil(rede.catch(() => {})); return achou; }
      return rede;
    })());
    return;
  }
  // Código do site SEM versão no endereço (firebase.js): sempre confere com o servidor (304 rápido se não mudou) e guarda
  // a cópia; sem internet usa a cópia (antes o site inteiro parava sem internet porque o firebase.js não carregava).
  if (u.origin === self.location.origin && /\.(m?js|css)$/.test(u.pathname) && !/(^\?|&)v=\d+/.test(u.search)) {
    e.respondWith((async () => {
      const k = u.origin + u.pathname;
      try {
        const res = await fetch(r, { cache: "no-cache" });
        if (bom(res)) { const copia = res.clone(); e.waitUntil(caches.open(ARQ).then((c) => c.put(k, copia))); }
        return res;
      } catch {
        return (await caches.match(k, { cacheName: ARQ })) || Response.error();
      }
    })());
  }
});

// A página pede para guardar já as páginas principais (depois de carregar, com a internet livre).
self.addEventListener("message", (e) => {
  const d = e.data || {};
  if (d.tipo !== "hf-guardar-paginas" || !Array.isArray(d.paginas)) return;
  e.waitUntil((async () => {
    const c = await caches.open(PAG);
    for (const p of d.paginas.slice(0, 12)) {
      try {
        const u = new URL(p, self.location.href);
        if (u.origin !== self.location.origin || !/\.html$/.test(u.pathname)) continue;
        if (await c.match(chavePagina(u))) continue;
        const res = await fetch(u.href, { credentials: "same-origin" });
        await guardarPagina(u, res);
      } catch {}
    }
  })());
});

// ---------- notificações com o app fechado (Etapa B, Firebase Cloud Messaging) ----------
// As Cloud Functions mandam só "data" {titulo, texto, url, tag, categoria, urgente}; aqui vira a notificação.
// Tocar abre (ou traz para a frente) a página do aviso. Com o site aberto e à vista na MESMA página, não toca de novo
// (a própria página já mostra), mas a notificação ainda é criada em silêncio para o navegador não reclamar.
const ENDERECO_OK = /^[a-z0-9-]+\.html(\?[\w=&%.\-]*)?$/i;
function lerPush(e) {
  let j = {};
  try { j = e.data ? e.data.json() : {}; } catch { try { j = { data: { texto: e.data.text() } }; } catch {} }
  const d = j.data || j.notification || j || {};
  return {
    titulo: String(d.titulo || d.title || "Help Floripa").slice(0, 80),
    texto: String(d.texto || d.body || "").slice(0, 200),
    url: ENDERECO_OK.test(String(d.url || "")) ? d.url : "notificacoes.html",
    tag: String(d.tag || "").slice(0, 80),
    urgente: d.urgente === "1"
  };
}
self.addEventListener("push", (e) => {
  const a = lerPush(e);
  e.waitUntil((async () => {
    const abertas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const aqui = abertas.some((c) => c.visibilityState === "visible" && c.focused && new URL(c.url).pathname.endsWith("/" + a.url.split("?")[0]));
    await self.registration.showNotification(a.titulo, {
      body: a.texto,
      icon: "icone-192.png?v=3",
      badge: "favicon-96x96.png?v=3",
      tag: a.tag || undefined,
      renotify: !!a.tag && !aqui,
      silent: aqui,
      requireInteraction: a.urgente,
      vibrate: a.urgente ? [300, 150, 300, 150, 300] : [120],
      data: { url: a.url }
    });
  })());
});
self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = new URL(e.notification.data?.url || "notificacoes.html", self.location.href).href;
  e.waitUntil((async () => {
    const abertas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const mesma = abertas.find((c) => c.url === url) || abertas.find((c) => new URL(c.url).origin === self.location.origin);
    if (mesma) { await mesma.focus(); if (mesma.url !== url && "navigate" in mesma) await mesma.navigate(url).catch(() => {}); return; }
    await self.clients.openWindow(url);
  })());
});
