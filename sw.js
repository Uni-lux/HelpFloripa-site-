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
const VERSAO = "hf-app-9";
const ARQ = "hf-arq-1";
const PAG = "hf-pag-1";
const FOTOS = "hf-fotos-1";
// offline.html tem a ponte, as ondas e a letra DENTRO do arquivo (gerar-offline.py): abre e anima sem internet nenhuma.
const GUARDAR = ["offline.html", "icone-192.png?v=3", "icone-512.png?v=3"];
const MAX_ARQ = 1500, MAX_PAG = 80, MAX_FOTOS = 1200;
// Índice de versões (19/12/2026): app-versoes.json lista cada página, código sem ?v= e imagem com um resumo (SHA-256) do
// conteúdo. O aparelho guarda o índice que já conferiu (META) e, de 10 em 10 minutos no máximo, pergunta ao servidor se
// mudou: sem mudança o servidor responde 304 e NADA desce; com mudança, desce só o que mudou de resumo (e, das páginas
// que mudaram, só os arquivos que mudaram de ?v=). Página conferida abre do aparelho sem ir à rede.
const META = "hf-meta-1";
// Escolhas deste aparelho que o service worker precisa saber com o site fechado (não saem no "Apagar as cópias").
const PREF = "hf-pref-1", CHAVE_TEXTO = new URL("/__hf/texto-notif", self.location.origin).href;
async function mostrarTexto() { try { const r = await (await caches.open(PREF)).match(CHAVE_TEXTO); return !r || (await r.text()) !== "0"; } catch { return true; } }
const CONFERIR_MS = 10 * 60 * 1000;
const ESPERA_PAGINA = 2500;
// Cópia de página com mais de 7 dias: espera a rede (até 2,5 s) antes de mostrar a cópia. Mais nova: abre NA HORA.
const VELHA_PAGINA = 7 * 24 * 3600 * 1000;

self.addEventListener("install", (e) => { e.waitUntil(caches.open(VERSAO).then((c) => c.addAll(GUARDAR)).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    const ks = await caches.keys();
    await Promise.all(ks.filter((k) => ![VERSAO, ARQ, PAG, FOTOS, META, PREF].includes(k)).map((k) => caches.delete(k)));
    // Sem "navigation preload": a página conferida vem do aparelho e a rede nem é chamada (o preload pediria sempre).
    try { await self.registration.navigationPreload?.disable(); } catch {}
    await self.clients.claim();
    // Depois de assumir: a casca do site e o firebase.js já ficam guardados (a 1ª vez sem internet já abre).
    const pc = await caches.open(PAG);
    await Promise.all(["index.html", "rede.html"].map(async (p) => {
      try { const u = new URL(p, self.location.href); if (await pc.match(chavePagina(u))) return; const res = await fetch(u.href, { cache: "no-cache" }); await guardarPagina(u, res); } catch {}
    }));
    try { const res = await fetch("firebase.js", { cache: "no-cache" }); if (res.ok) await (await caches.open(ARQ)).put(new URL("firebase.js", self.location.href).href, res); } catch {}
    sincronizar(true).catch(() => {});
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
// As páginas públicas aparecem sem ".html" (/ajuda = ajuda.html): a mesma cópia e o mesmo nome no índice.
const PUBLICAS = /^\/(ajuda|seguranca|sobre|termos|privacidade|contato|diretrizes|como-ordenamos|clientes|profissionais|socios-parcerias)$/;
const caminho = (u) => (PUBLICAS.test(u.pathname) ? u.pathname + ".html" : u.pathname);
const chavePagina = (u) => u.origin + (u.pathname.endsWith("/") ? u.pathname + "index.html" : caminho(u));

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
    // (19/12/2026) "mesmo arquivo" = mesmo caminho e mesmos parâmetros fora o v: o vitrine.js?tipo=saude&v=93 não é versão
    // antiga do vitrine.js?tipo=delivery&v=93 (antes um apagava o outro e as vitrines desciam de novo a cada atualização).
    const semV = (x) => x.pathname + "?" + [...x.searchParams].filter(([k]) => k !== "v").map((p) => p.join("=")).join("&");
    const velhos = (await c.keys()).filter((k) => { const x = new URL(k.url); return x.origin === u.origin && semV(x) === semV(u) && x.search !== u.search; });
    await Promise.all(velhos.slice(0, -1).map((k) => c.delete(k)));
  }
  await c.put(req, res);
  await aparar(c, MAX_ARQ);
}
async function guardarPagina(u, res) {
  if (!res || !res.ok || res.redirected || res.type !== "basic") return;
  const c = await caches.open(PAG);
  const k = chavePagina(u);
  const buf = await res.arrayBuffer();
  const hash = await resumo(buf);
  const texto = new TextDecoder().decode(buf);
  const h = cabecalhos(res.headers, { "x-hf-em": String(Date.now()), "x-hf-hash": hash });
  const antes = await c.match(k);
  const mudou = !antes || (await antes.clone().text()) !== texto;
  await c.delete(k); // apagar antes de pôr de novo deixa a mais usada por último (as mais velhas saem primeiro)
  await c.put(k, new Response(texto, { status: res.status, statusText: res.statusText, headers: h }));
  await aparar(c, MAX_PAG);
  return { mudou, novo: !antes, texto, hash };
}
// Cabeçalhos da cópia guardada: o corpo já está descomprimido, então tamanho e compressão do servidor saem.
function cabecalhos(orig, extra) {
  const h = new Headers(orig);
  h.delete("content-encoding"); h.delete("content-length");
  for (const [k, v] of Object.entries(extra)) h.set(k, v);
  return h;
}
// Resumo do conteúdo, igual ao do scripts/gerar-versoes-app.py (SHA-256, 12 primeiras letras).
async function resumo(buf) {
  const d = new Uint8Array(await crypto.subtle.digest("SHA-256", buf));
  return [...d.slice(0, 6)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
// Sem internet e sem a cópia desta página: (1) a mesma página guardada com outro endereço ("/" = index.html, ou guardada
// por outro caminho); (2) abrindo o app ou o site (endereço de entrada), vai direto para a casca/início guardados — antes
// caía em "Você está sem internet" e só o "voltar" mostrava a versão guardada; (3) página nunca aberta: offline.html com
// atalhos para as páginas já baixadas.
// (19/12/2026, pedido dele) (4) Tocou num link DENTRO do site sem a cópia da tela: a pessoa fica onde está (resposta 204
// = o navegador não troca de página, como os apps grandes) e a tela mostra o ícone "Precisa de internet". A tela
// "Você está sem internet" só aparece quando não há outra saída (abrir pela 1ª vez, link de fora).
const ENTRADAS = /^\/(?:index\.html|rede\.html)?$/;
async function semCopia(u, r) {
  const pc = await caches.open(PAG);
  const alt = await pc.match(u.href, { ignoreSearch: true });
  if (alt) return alt;
  let ref = null; try { ref = r?.referrer ? new URL(r.referrer) : null; } catch {}
  if (ref && ref.origin === self.location.origin && ref.pathname !== u.pathname && !ENTRADAS.test(u.pathname)) {
    self.clients.matchAll({ type: "window" }).then((cs) => cs.forEach((c) => c.postMessage({ tipo: "hf-sem-copia" }))).catch(() => {});
    return new Response(null, { status: 204 });
  }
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
    ultimaNavegacao = Date.now();
    e.respondWith((async () => {
      const copia = await caches.match(chavePagina(u), { cacheName: PAG });
      // Conferida pelo índice há menos de 10 min (o resumo da cópia é o do índice): abre do aparelho e a rede nem é
      // chamada. Índice mais velho: abre igual e confere o índice por trás (o que mudou desce para a próxima abertura).
      if (copia) {
        const m = await lerMeta();
        const nome = caminho(u).replace(/^.*\//, "") || "index.html";
        const hash = copia.headers.get("x-hf-hash");
        if (hash && m.paginas?.[nome] === hash) {
          if (Date.now() - (m.em || 0) > CONFERIR_MS) e.waitUntil(sincronizarDepois().catch(() => {}));
          return copia;
        }
      }
      const rede = fetch(r);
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
      catch { return semCopia(u, r); }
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
  // Áudios das mensagens guardados pela sincronia (WhatsApp): tocam do aparelho, também sem internet. Os que não estão
  // guardados vão à rede como o navegador pediu (com o pedaço do arquivo que ele quer).
  if (r.destination === "audio" && linkDoStorage(u) && /\/o\//.test(u.pathname)) {
    e.respondWith((async () => (await (await caches.open(FOTOS)).match(r.url)) || fetch(r))());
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
      // Imagem do índice já conferida (mesmo resumo): vem do aparelho e não desce de novo.
      if (achou && achou.headers.get("x-hf-hash")) {
        const m = await lerMeta(); const nome = u.pathname.slice(1) + u.search;
        if (m.imagens?.[nome] === achou.headers.get("x-hf-hash")) return achou;
      }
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
      // Conferido pelo índice (mesmo resumo): vem do aparelho NA HORA, sem esperar a resposta do servidor.
      const guardado = await caches.match(k, { cacheName: ARQ });
      if (guardado && guardado.headers.get("x-hf-hash")) {
        const m = await lerMeta();
        if (m.arquivos?.[u.pathname.slice(1)] === guardado.headers.get("x-hf-hash") && Date.now() - (m.em || 0) < 24 * 3600 * 1000) {
          if (Date.now() - (m.em || 0) > CONFERIR_MS) e.waitUntil(sincronizarDepois().catch(() => {}));
          return guardado;
        }
      }
      try {
        const res = await fetch(r, { cache: "no-cache" });
        if (bom(res)) {
          const copia = res.clone();
          e.waitUntil((async () => { const buf = await copia.arrayBuffer(); const h = cabecalhos(copia.headers, { "x-hf-hash": await resumo(buf) });
            await (await caches.open(ARQ)).put(k, new Response(buf, { status: 200, headers: h })); })().catch(() => {}));
        }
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
const MAX_BAIXAR = 900;
async function baixarArquivos(texto, base, vistos, conta, somar) {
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
        if (somar) somar(Number(r.headers.get("content-length") || 0));
      } catch { continue; }
    }
    if (/\.m?js$/.test(u.pathname)) { try { await baixarArquivos(await res.clone().text(), u, vistos, conta, somar); } catch {} }
  }
}
async function avisarNovaVersao(id) {
  const todas = await self.clients.matchAll({ type: "window" });
  for (const w of todas) { if (!id || w.id === id || w.frameType === "top-level") w.postMessage({ tipo: "hf-nova-versao" }); }
}
self.addEventListener("message", (e) => {
  const d = e.data || {};
  if (d.tipo === "hf-sincronizar") { e.waitUntil((d.agora ? sincronizar(true, d.economia) : sincronizarDepois(d.economia)).catch(() => {})); return; }
  if (d.tipo === "hf-texto-notif") { e.waitUntil(caches.open(PREF).then((c) => c.put(CHAVE_TEXTO, new Response(d.mostrar === false ? "0" : "1"))).catch(() => {})); return; }
  if (d.tipo === "hf-guardar-fotos" && Array.isArray(d.urls)) { e.waitUntil(guardarFotos(d.urls).catch(() => {})); return; }
  if (d.tipo === "hf-estado-guardado") { e.waitUntil(estadoGuardado().then((x) => e.ports?.[0]?.postMessage(x)).catch(() => e.ports?.[0]?.postMessage(null))); return; }
  if (d.tipo === "hf-apagar-copias") { e.waitUntil(apagarCopias().then(() => e.ports?.[0]?.postMessage(true)).catch(() => e.ports?.[0]?.postMessage(false))); return; }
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

// ---------- índice de versões: o app inteiro no aparelho, baixando só o que mudou (19/12/2026) ----------
// META guarda o índice que este aparelho JÁ CONFERIU: {v, paginas, arquivos, imagens, em (última conferência), completo,
// baixados (bytes da última vez), total}. Cada item só entra nele depois que o arquivo guardado tem o mesmo resumo do
// índice do servidor (se o servidor ainda estiver trocando os arquivos, o item fica para a próxima conferência).
// Economia de dados ligada ou rede 2G: só as páginas principais (o resto quando a rede deixar).
const PRINCIPAIS = ["index.html", "rede.html", "feed.html", "mensagens.html", "usuarios.html", "mural.html", "notificacoes.html",
  "configuracoes.html", "notas.html", "negocios.html", "alertas.html", "suporte.html", "login.html"];
const CHAVE_META = new URL("/__hf/indice", self.location.origin).href;
let metaMem = null;
async function lerMeta() {
  if (metaMem) return metaMem;
  try { const r = await (await caches.open(META)).match(CHAVE_META); metaMem = r ? await r.json() : {}; } catch { metaMem = {}; }
  return metaMem;
}
async function gravarMeta(m) {
  metaMem = m;
  await (await caches.open(META)).put(CHAVE_META, new Response(JSON.stringify(m), { headers: { "content-type": "application/json" } }));
}
async function avisarTelas(msg) {
  for (const w of await self.clients.matchAll({ type: "window", includeUncontrolled: true })) { try { w.postMessage(msg); } catch {} }
}
let sincronizando = null;
// A conferência por trás NÃO disputa a internet com a página que está abrindo (20/12/2026: depois dos PRs #306–#309 as
// páginas ficaram lentas no 4G porque, assim que uma abria, o aparelho começava a baixar as cópias das outras junto).
// Espera a pessoa ficar QUIETA_MS sem trocar de página (no máximo 3 min) e só então confere o índice.
let ultimaNavegacao = 0;
const QUIETA_MS = self.location.hostname === "127.0.0.1" ? 1500 : 20000;
async function sincronizarDepois(economia = false) {
  const ate = Date.now() + 180000;
  while (Date.now() - ultimaNavegacao < QUIETA_MS && Date.now() < ate) await esperar(Math.max(500, QUIETA_MS - (Date.now() - ultimaNavegacao)));
  return sincronizar(false, economia);
}
function sincronizar(agora = false, economia = false) {
  if (!sincronizando) sincronizando = conferirIndice(agora, economia).finally(() => { sincronizando = null; });
  return sincronizando;
}
async function conferirIndice(agora, economia) {
  const meta = await lerMeta();
  if (!agora && Date.now() - (meta.em || 0) < CONFERIR_MS) return { mudou: false };
  // Pedido de alguém (agora = true): a tela que pediu sempre recebe a resposta, também "nada mudou" e "não deu".
  const falhou = async (motivo) => { if (agora) await avisarTelas({ tipo: "hf-guardado", completo: !!meta.completo, bytes: 0, erro: motivo }); return { mudou: false, erro: motivo }; };
  let res;
  try { res = await fetch(new URL("app-versoes.json", self.location.href).href, { cache: "no-cache" }); } catch { return falhou("sem-rede"); }
  if (!res.ok) return falhou("servidor");
  let novo; try { novo = await res.json(); } catch { return falhou("indice"); }
  if (!novo || typeof novo.paginas !== "object") return falhou("indice");
  const c = self.navigator?.connection;
  const pouco = economia || !!(c && (c.saveData || /2g/.test(c.effectiveType || "")));
  // Nada mudou desde a última conferência completa: só anota a hora (o servidor respondeu 304, nada desceu).
  if (novo.v && novo.v === meta.v && meta.completo && !pouco) {
    await gravarMeta({ ...meta, em: Date.now() });
    if (agora) await avisarTelas({ tipo: "hf-guardado", completo: true, bytes: 0 });
    return { mudou: false };
  }
  const conf = { paginas: {}, arquivos: {}, imagens: {} };
  let bytes = 0, mudaram = [], faltou = 0;
  const base = self.location.href;
  // 1) páginas: guardada com o mesmo resumo fica; a que mudou (ou falta) desce, e com ela só os arquivos de ?v= novos.
  const pc = await caches.open(PAG);
  const vistos = new Set(), conta = { n: 0 };
  const paginas = Object.keys(novo.paginas).filter((p) => !pouco || PRINCIPAIS.includes(p));
  for (const p of paginas) {
    const u = new URL(p, base);
    try {
      const copia = await pc.match(chavePagina(u));
      let texto;
      if (copia && copia.headers.get("x-hf-hash") === novo.paginas[p]) { conf.paginas[p] = novo.paginas[p]; texto = await copia.text(); }
      else {
        const r = await fetch(u.href, { cache: "no-cache", credentials: "same-origin" });
        const g = await guardarPagina(u, r);
        if (!g) { faltou++; continue; }
        bytes += g.texto.length;
        if (g.hash === novo.paginas[p]) conf.paginas[p] = g.hash; else faltou++;
        if (copia && g.mudou) mudaram.push(p);
        texto = g.texto;
      }
      const antes = conta.n;
      await baixarArquivos(texto, u, vistos, conta, (b) => { bytes += b; });
      if (conta.n >= MAX_BAIXAR && antes === conta.n) faltou++;
    } catch { faltou++; }
  }
  // 2) código sem ?v= (firebase.js, auth-guard.js) e 3) imagens: só o que mudou de resumo.
  const ac = await caches.open(ARQ);
  for (const [grupo, chaveDe] of [["arquivos", (a) => new URL(a, base).origin + "/" + a], ["imagens", (a) => new URL(a, base).href]]) {
    if (pouco && grupo === "imagens") continue;
    for (const [a, h] of Object.entries(novo[grupo] || {})) {
      try {
        const k = chaveDe(a);
        const ja = await ac.match(k);
        if (ja && ja.headers.get("x-hf-hash") === h) { conf[grupo][a] = h; continue; }
        const r = await fetch(new URL(a, base).href, { cache: "no-cache", credentials: "same-origin" });
        if (!bom(r)) { faltou++; continue; }
        const buf = await r.arrayBuffer();
        bytes += buf.byteLength;
        const hash = await resumo(buf);
        const hd = cabecalhos(r.headers, { "x-hf-hash": hash });
        await ac.put(k, new Response(buf, { status: 200, headers: hd }));
        if (hash === h) conf[grupo][a] = h; else faltou++;
      } catch { faltou++; }
    }
  }
  await aparar(ac, MAX_ARQ);
  const completo = !pouco && !faltou;
  await gravarMeta({ v: completo ? novo.v : "", ...conf, em: Date.now(), completo, baixados: bytes, total: Object.keys(novo.paginas).length, conferidoV: novo.v });
  // Páginas abertas que mudaram: a tela oferece "Nova versão · Atualizar" (a próxima abertura já vem nova).
  if (mudaram.length) {
    for (const w of await self.clients.matchAll({ type: "window" })) {
      const nome = caminho(new URL(w.url)).replace(/^.*\//, "") || "index.html";
      if (mudaram.includes(nome) && w.frameType === "top-level") w.postMessage({ tipo: "hf-nova-versao" });
    }
  }
  await avisarTelas({ tipo: "hf-guardado", completo, bytes });
  return { mudou: mudaram.length > 0, bytes };
}

// Fotos e áudios das mensagens (WhatsApp): a página manda os links do Storage das conversas baixadas e eles ficam no
// aparelho (o mesmo lugar das outras fotos do Storage). Só o que ainda não está guardado desce.
const linkDoStorage = (u) => u.hostname === "firebasestorage.googleapis.com" || (self.location.hostname === "127.0.0.1" && u.host === "127.0.0.1:9199");
async function guardarFotos(urls) {
  const c = await caches.open(FOTOS);
  let n = 0;
  for (const s of urls.slice(0, 40)) {
    let u; try { u = new URL(s); } catch { continue; }
    if (!linkDoStorage(u) || !/\/o\//.test(u.pathname)) continue;
    if (await c.match(u.href)) continue;
    try {
      const r = await fetch(new Request(u.href, { mode: "cors", credentials: "omit" }));
      const tam = Number(r.headers.get("content-length") || 0);
      if (r.ok && (!tam || tam <= 8 * 1024 * 1024)) { await c.put(u.href, r); n++; }
    } catch {}
  }
  if (n) await aparar(c, MAX_FOTOS);
  return n;
}
async function contar(nome) { try { return (await (await caches.open(nome)).keys()).length; } catch { return 0; } }
async function estadoGuardado() {
  const m = await lerMeta();
  return { paginas: await contar(PAG), arquivos: await contar(ARQ), fotos: await contar(FOTOS), total: m.total || 0,
    conferidas: Object.keys(m.paginas || {}).length, em: m.em || 0, completo: !!m.completo, baixados: m.baixados || 0, versao: m.conferidoV || "" };
}
async function apagarCopias() {
  await Promise.all([PAG, ARQ, FOTOS, META].map((k) => caches.delete(k)));
  metaMem = null;
}

// ---------- notificações com o app fechado (Etapa B, Firebase Cloud Messaging) ----------
// As Cloud Functions mandam só "data" {titulo, texto, url, tag, categoria, urgente}; aqui vira a notificação.
// Tocar abre (ou traz para a frente) a página do aviso. Com o site aberto e à vista na MESMA página, não toca de novo
// (a própria página já mostra), mas a notificação ainda é criada em silêncio para o navegador não reclamar.
const ENDERECO_OK = /^[a-z0-9-]+\.html(\?[\w=&%.\-]*)?$/i;
function lerPush(e) {
  let j = {};
  try { j = e.data ? e.data.json() : {}; } catch { try { j = { data: { texto: e.data.text() } }; } catch {} }
  const d = j.data || j.notification || j || {};
  const id = (v) => (/^[A-Za-z0-9_-]{1,128}$/.test(String(v || "")) ? String(v) : "");
  const acaoUrl = String(d.acaoUrl || "");
  return {
    titulo: String(d.titulo || d.title || "Help Floripa").slice(0, 80),
    texto: String(d.texto || d.body || "").slice(0, 200),
    url: ENDERECO_OK.test(String(d.url || "")) ? d.url : "notificacoes.html",
    tag: String(d.tag || "").slice(0, 80),
    urgente: d.urgente === "1",
    badge: Math.max(0, Math.min(999, parseInt(d.badge, 10) || 0)),
    // Notificação com foto e ações (20/12/2026): quem mandou, ids e a assinatura das ações (functions/notif-acao.js).
    tipo: String(d.tipo || ""), foto: /^https:\/\/firebasestorage\.googleapis\.com\//.test(String(d.foto || "")) ? String(d.foto) : "",
    conversa: id(d.conversa), msg: id(d.msg), chamada: id(d.chamada), u: id(d.u), modo: d.modo === "video" ? "video" : "audio",
    tk: String(d.tk || "").slice(0, 64),
    acaoUrl: /^https:\/\/southamerica-east1-[a-z0-9-]+\.cloudfunctions\.net\/notifAcao$/.test(acaoUrl) || (self.location.hostname === "127.0.0.1" && /^http:\/\/127\.0\.0\.1:5001\//.test(acaoUrl)) ? acaoUrl : ""
  };
}
// Manda uma ação da notificação para o servidor (entregue, lida, curtir, responder, recusar).
async function acaoNotif(a, acao, texto) {
  if (!a?.acaoUrl || !a.tk || !a.u) return false;
  const c = acao === "recusar" ? a.chamada : a.conversa;
  if (!c) return false;
  try {
    const r = await fetch(a.acaoUrl, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ acao, u: a.u, c, m: acao === "recusar" ? "" : a.msg, tk: a.tk, ...(texto ? { texto } : {}) }) });
    return r.ok;
  } catch { return false; }
}
self.addEventListener("push", (e) => {
  const a = lerPush(e);
  e.waitUntil((async () => {
    const abertas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const aqui = abertas.some((c) => c.visibilityState === "visible" && c.focused && new URL(c.url).pathname.endsWith("/" + a.url.split("?")[0]));
    const msg = a.tipo === "mensagem" && a.tk, lig = a.tipo === "chamada";
    // Chegou ao aparelho: ✓✓ entregue para quem mandou, mesmo com o site fechado (como no WhatsApp).
    if (msg) e.waitUntil(acaoNotif(a, "entregue"));
    const acoes = msg ? [{ action: "responder", title: "Responder", type: "text", placeholder: "Escreva uma resposta…" }, { action: "curtir", title: "Curtir ❤️" }, { action: "lida", title: "Marcar como lida" }]
      : lig ? [{ action: "atender", title: a.modo === "video" ? "Atender com vídeo" : "Atender" }, { action: "recusar", title: "Recusar" }] : [];
    // Configurações do Mensagens → "Mostrar o texto na notificação" desligado.
    const corpo = a.tipo === "reacao" ? ((await mostrarTexto()) ? a.texto : "Reagiu à sua mensagem")
      : a.tipo === "mensagem" || a.tag.startsWith("conv-") ? ((await mostrarTexto()) ? a.texto : "Nova mensagem") : a.texto;
    await self.registration.showNotification(a.titulo, {
      body: corpo,
      // Foto de quem mandou (como nos outros apps); sem foto, o ícone do Help Floripa.
      icon: a.foto || "icone-192.png?v=3",
      badge: "favicon-96x96.png?v=3",
      tag: a.tag || undefined,
      renotify: !!a.tag && !aqui,
      silent: aqui,
      requireInteraction: a.urgente || lig,
      vibrate: lig ? [800, 400, 800, 400, 800, 400, 800, 400, 800] : a.urgente ? [300, 150, 300, 150, 300] : [120],
      timestamp: Date.now(),
      actions: acoes.slice(0, Math.max(0, Notification.maxActions || 2)),
      data: { url: a.url, a }
    });
    // Número no ícone do app instalado (onde o aparelho deixa), como no WhatsApp e no Instagram.
    if (a.badge && !aqui) { try { await self.navigator.setAppBadge?.(a.badge); } catch {} }
  })());
});
self.addEventListener("notificationclick", (e) => {
  const n = e.notification, a = n.data?.a || {};
  // Ações sem abrir o site: curtir, marcar como lida, recusar a ligação e responder (no computador, a resposta vem
  // escrita na própria notificação; no celular, Responder abre a conversa).
  if (e.action === "curtir" || e.action === "lida" || e.action === "recusar" || (e.action === "responder" && e.reply)) {
    n.close();
    e.waitUntil(acaoNotif(a, e.action, e.action === "responder" ? String(e.reply).slice(0, 2000) : ""));
    return;
  }
  n.close();
  let destino = n.data?.url || "notificacoes.html";
  if (e.action === "atender" && a.chamada) destino += (destino.includes("?") ? "&" : "?") + "atender=" + encodeURIComponent(a.chamada);
  const url = new URL(destino, self.location.href).href;
  e.waitUntil((async () => {
    const abertas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    // Só as janelas de verdade: na rede (rede.html) as abas são quadros, e o quadro do Diário virava a página de Mensagens.
    const janelas = abertas.filter((c) => c.frameType !== "nested" && new URL(c.url).origin === self.location.origin);
    const mesma = janelas.find((c) => c.url === url) || janelas[0];
    if (mesma) {
      await mesma.focus().catch(() => {}); // o navegador pode recusar: antes nada mais acontecia
      // Quem toca a ligação pode ser um quadro da rede: avisa todas; as páginas combinam qual atende (chamadas.js).
      if (e.action === "atender" && a.chamada) for (const c of abertas) c.postMessage({ tipo: "hf-atender", id: a.chamada, aqui: c.id === mesma.id });
      else if (mesma.url !== url && "navigate" in mesma) await mesma.navigate(url).catch(() => {});
      return;
    }
    await self.clients.openWindow(url);
  })());
});
