// Service worker do Help Floripa (app instalado / PWA e site). Refeito em 14/12/2026 para funcionar SEM INTERNET,
// como o Instagram: o que já foi aberto e baixado fica guardado no aparelho e aparece sem conexão.
// - páginas (.html), desde 16/12/2026: a CÓPIA guardada da última vez abre NA HORA (cópia com mais de 7 dias espera a rede
//   até 2,5 s); a rede termina por trás e atualiza a cópia. Se a página mudou (site atualizado), baixa só os arquivos que
//   mudaram de ?v= e avisa a tela ("Nova versão · Atualizar"); sem tocar, a próxima abertura já vem nova. Página nunca
//   aberta e sem internet: offline.html (a mesma tela do app, com a marca animada dentro do arquivo);
// - "guardar as páginas principais" (sem-internet.js): guarda o HTML e TODO o código de cada uma (seguindo os imports),
//   para o app inteiro abrir do aparelho;
// - arquivos com versão no endereço (".js?v=12", ".css?v=5", "corretor/lexico2.txt?v=1", "vitrine.js?tipo=x&v=54") e o SDK
//   do Firebase (www.gstatic.com/firebasejs/10.12.2/...): NUNCA mudam (mudou o arquivo, muda o ?v=), então vêm do aparelho
//   na hora. Guardar versão nova de um arquivo apaga as versões antigas dele;
// - código SEM versão (firebase.js): sempre confere com o servidor; sem internet usa a cópia guardada;
// - imagens, ícones e listas (.json) do site: aparecem do aparelho e são atualizadas por trás;
// - fotos do Firebase Storage (perfis, publicações, flashes, negócios): o nome de cada arquivo nunca muda, então ficam
//   guardadas (até 600, as mais antigas saem primeiro) e aparecem na hora, também sem internet;
// - o resto (Firestore, vídeos, mapas, fotos de outros sites) não passa por aqui. Os DADOS (publicações, conversas,
//   perfis) ficam no cache do próprio Firebase no aparelho (IndexedDB).
const VERSAO = "hf-app-6";
const ARQ = "hf-arq-1";
const PAG = "hf-pag-1";
const FOTOS = "hf-fotos-1";
// offline.html tem a ponte, as ondas e a letra DENTRO do arquivo (gerar-offline.py): abre e anima sem internet nenhuma.
const GUARDAR = ["offline.html", "icone-192.png?v=3", "icone-512.png?v=3"];
const MAX_ARQ = 900, MAX_PAG = 80, MAX_FOTOS = 600;
const ESPERA_PAGINA = 2500;
// Cópia de página com mais de 7 dias: espera a rede (até 2,5 s) antes de mostrar a cópia. Mais nova: abre NA HORA.
const VELHA_PAGINA = 7 * 24 * 3600 * 1000;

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
  const texto = await res.text();
  const h = new Headers(res.headers); h.set("x-hf-em", String(Date.now()));
  const antes = await c.match(k);
  const mudou = !antes || (await antes.clone().text()) !== texto;
  await c.delete(k); // apagar antes de pôr de novo deixa a mais usada por último (as mais velhas saem primeiro)
  await c.put(k, new Response(texto, { status: res.status, statusText: res.statusText, headers: h }));
  await aparar(c, MAX_PAG);
  return { mudou, novo: !antes, texto };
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
      const copia = await caches.match(chavePagina(u), { cacheName: PAG });
      const rede = (async () => (await e.preloadResponse) || fetch(r))();
      // A rede termina por trás e atualiza a cópia. Mudou (o site foi atualizado): baixa já os arquivos novos dessa
      // página (só os que mudaram de ?v=) e avisa a tela, que oferece "Atualizar".
      const atualiza = rede.then(async (res) => {
        const g = await guardarPagina(u, res.clone());
        if (g && g.mudou && !g.novo) {
          await baixarArquivos(g.texto, u, new Set(), { n: 0 });
          if (copia) avisarNovaVersao(e.resultingClientId || e.clientId);
        }
      }).catch(() => {});
      e.waitUntil(atualiza);
      if (copia) {
        // Igual ao Instagram: o que já foi baixado aparece NA HORA. Só uma cópia antiga (mais de 7 dias) espera a rede.
        const em = Number(copia.headers.get("x-hf-em") || 0);
        if ((self.navigator && self.navigator.onLine === false) || (em && Date.now() - em < VELHA_PAGINA)) return copia;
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
  if (u.origin === self.location.origin && GUARDAR.some((g) => (u.pathname + u.search).endsWith("/" + g))) {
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

// ---------- o app inteiro guardado no aparelho (16/12/2026) ----------
// Depois que a página carrega com internet, ela pede para guardar as páginas principais. Para cada uma, guarda o HTML e
// TODO o código que ela usa (scripts, estilos e os módulos que eles importam, seguindo os "import ... ?v=N"), para a
// próxima abertura vir inteira do aparelho, também sem internet. Arquivo com a mesma versão já guardado não é baixado de
// novo: depois de uma atualização do site só descem os arquivos que mudaram de ?v= (o resto continua do aparelho).
const REF = /["'(]\.?\/?([A-Za-z0-9_\-/]+\.(?:m?js|css|json))\?((?:[\w-]+=[\w.\-]*&)*v=\d+)["')]/g;
const MAX_BAIXAR = 450;
async function baixarArquivos(texto, base, vistos, conta) {
  const achados = [];
  for (const m of texto.matchAll(REF)) {
    const caminho = m[1];
    if (/^(corretor|_|scripts)\//.test(caminho)) continue;   // dicionários e arquivos de trabalho: só quando usados
    let u; try { u = new URL(caminho + "?" + m[2], base); } catch { continue; }
    if (u.origin !== self.location.origin || vistos.has(u.href)) continue;
    vistos.add(u.href); achados.push(u);
  }
  const c = await caches.open(ARQ);
  for (const u of achados) {
    if (conta.n >= MAX_BAIXAR) return;
    let res = await c.match(u.href);
    if (!res) {
      try {
        const r = await fetch(u.href, { credentials: "same-origin" });
        if (!bom(r)) continue;
        await guardar(new Request(u.href), r.clone());
        res = r; conta.n++;
      } catch { continue; }
    }
    if (/\.m?js$/.test(u.pathname)) { try { await baixarArquivos(await res.clone().text(), u, vistos, conta); } catch {} }
  }
}
async function avisarNovaVersao(id) {
  const todas = await self.clients.matchAll({ type: "window" });
  for (const w of todas) { if (!id || w.id === id || w.frameType === "top-level") w.postMessage({ tipo: "hf-nova-versao" }); }
}
self.addEventListener("message", (e) => {
  const d = e.data || {};
  if (d.tipo !== "hf-guardar-paginas" || !Array.isArray(d.paginas)) return;
  e.waitUntil((async () => {
    const c = await caches.open(PAG);
    const vistos = new Set(), conta = { n: 0 };
    for (const p of d.paginas.slice(0, 24)) {
      try {
        const u = new URL(p, self.location.href);
        if (u.origin !== self.location.origin || !/\.html$/.test(u.pathname)) continue;
        let texto = null;
        const ja = await c.match(chavePagina(u));
        if (ja) texto = await ja.text();
        else { const g = await guardarPagina(u, await fetch(u.href, { credentials: "same-origin" })); texto = g && g.texto; }
        if (texto) await baixarArquivos(texto, u, vistos, conta);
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
    urgente: d.urgente === "1",
    badge: Math.max(0, Math.min(999, parseInt(d.badge, 10) || 0))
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
    // Número no ícone do app instalado (onde o aparelho deixa), como no WhatsApp e no Instagram.
    if (a.badge && !aqui) { try { await self.navigator.setAppBadge?.(a.badge); } catch {} }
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
