// =====================================================
// Vídeo escolhido no celular (Flash, Diário e Mensagens), 14/12/2026. Sem dependências.
// Três coisas que faziam o vídeo não sair no celular (no computador funcionava):
//  1) A permissão de ler o arquivo da galeria acaba depois de um tempo (Android): quando a pessoa tocava em
//     Compartilhar, o arquivo já não abria. → `naMemoria` copia o vídeo para a memória na hora em que é escolhido.
//  2) Alguns celulares entregam o arquivo SEM o tipo (type ""): o Storage recusava (só aceita "video/...").
//     → `tipoVideo` descobre pelo nome do arquivo (mp4, mov, 3gp, webm...).
//  3) Vídeo grande no 4G passava do tempo do envio simples. → `subirVideo` envia em partes (retomável), com andamento.
// =====================================================
const TIPOS = { mp4: "video/mp4", m4v: "video/mp4", mov: "video/quicktime", qt: "video/quicktime", "3gp": "video/3gpp",
  "3g2": "video/3gpp2", webm: "video/webm", mkv: "video/x-matroska", avi: "video/x-msvideo", mpeg: "video/mpeg", mpg: "video/mpeg",
  ogv: "video/ogg" };

export const extensaoDe = (arq) => (String(arq?.name || "").split(".").pop() || "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5);

// É vídeo? (pelo tipo ou, sem tipo, pelo nome)
export const ehVideo = (arq) => String(arq?.type || "").startsWith("video/") || (!arq?.type && !!TIPOS[extensaoDe(arq)]);

export function tipoVideo(arq) {
  const t = String(arq?.type || "").toLowerCase();
  if (t.startsWith("video/")) return t;
  return TIPOS[extensaoDe(arq)] || "video/mp4";
}

// Cópia na memória (com o tipo certo). Falhou = lança erro com código (V1) para achar onde quebrou.
export async function naMemoria(arq) {
  try {
    const buf = await arq.arrayBuffer();
    return new File([buf], arq.name || "video." + (extensaoDe(arq) || "mp4"), { type: tipoVideo(arq), lastModified: arq.lastModified });
  } catch (e) {
    const err = new Error("Não deu para abrir este vídeo (V1). Se ele está na nuvem, baixe no celular e escolha de novo.");
    err.amigavel = true; err.causa = e; throw err;
  }
}

// Duração (s). Sem conseguir ler (codec que o navegador não abre) devolve 0 em até 6 s, sem travar.
export function duracaoVideo(arq) {
  return new Promise((ok) => {
    const v = document.createElement("video"); v.preload = "metadata"; v.muted = true;
    const url = URL.createObjectURL(arq);
    const fim = (d) => { clearTimeout(t); URL.revokeObjectURL(url); ok(Number.isFinite(d) ? d : 0); };
    const t = setTimeout(() => fim(0), 6000);
    v.onloadedmetadata = () => fim(v.duration); v.onerror = () => fim(0);
    v.src = url;
  });
}

// Envio em partes com andamento (0–1). Devolve o link (getDownloadURL).
export async function subirVideo(st, caminhoSemExt, arq, aoAndar) {
  const ext = extensaoDe(arq) || "mp4";
  const r = st.ref(window.firebaseStorage, `${caminhoSemExt}.${ext}`);
  const meta = { contentType: tipoVideo(arq), cacheControl: "public, max-age=31536000, immutable" };
  if (st.uploadBytesResumable) {
    await new Promise((ok, falha) => {
      const tarefa = st.uploadBytesResumable(r, arq, meta);
      tarefa.on("state_changed", (s) => { try { aoAndar?.(s.totalBytes ? s.bytesTransferred / s.totalBytes : 0); } catch {} }, falha, ok);
    });
  } else await st.uploadBytes(r, arq, meta);
  return st.getDownloadURL(r);
}

// Mensagem do erro do envio (com código), para a pessoa saber o que fazer.
export function erroVideo(e) {
  if (e?.amigavel) return e.message;
  const c = String(e?.code || "");
  if (c.includes("unauthorized")) return "O envio do vídeo foi recusado (V2). Confirme o seu e-mail e confira o tamanho do vídeo (até 200 MB).";
  if (c.includes("retry-limit") || c.includes("network") || c.includes("canceled")) return "A internet caiu durante o envio do vídeo (V3). Tente de novo com uma conexão melhor.";
  if (c.includes("quota")) return "O envio de vídeos está indisponível agora (V4). Tente mais tarde.";
  return "Não foi possível enviar o vídeo (V5" + (c ? ": " + c.replace("storage/", "") : "") + ").";
}

// =====================================================
// Vídeo longo em partes de até 1 minuto (como os stories do Instagram), 15/12/2026.
// Sem cortar o arquivo de verdade (no celular isso levaria o tempo do vídeo inteiro): o vídeo sobe UMA vez e cada
// flash aponta para o seu trecho com o fragmento padrão de mídia "#t=início,fim" (W3C Media Fragments), mais a
// marca "&parte=2-3". O fragmento não vai para o servidor, então as regras (link do Storage, duração até 60 s) ficam
// iguais. O visor também segue o trecho por conta própria (`ligarTrecho`), para não depender do navegador.
// =====================================================
export const PARTE_S = 60;
export const MAX_PARTES = 10;

// Trechos [início, fim] em segundos. Sobra pequena no fim (< 3 s) entra na parte anterior (até 63 s não divide).
// `parte` = tamanho de cada parte (15, 30 ou 60 s, ou o escolhido), `max` = quantas no máximo, `ini`/`fim` = recorte.
export function partesDoVideo(dur, parte = PARTE_S, max = MAX_PARTES, corte = null) {
  const tam = Math.min(PARTE_S, Math.max(3, Number(parte) || PARTE_S));
  const a = corte ? Math.max(0, Number(corte[0]) || 0) : 0;
  const d = corte ? Math.min(Number(dur) || 0, Number(corte[1]) || 0) : Number(dur) || 0;
  if (d - a <= tam + 3) return [[a, d]];
  const p = [];
  for (let ini = a; ini < d && p.length < max; ini += tam) p.push([ini, Math.min(d, ini + tam)]);
  const ult = p[p.length - 1];
  if (p.length > 1 && ult[1] - ult[0] < 3 && ult[1] >= d) { p.pop(); p[p.length - 1][1] = d; }
  // no limite de partes, a sobra pequena (até 3 s) entra na última (antes ficava de fora)
  else if (ult[1] < d && d - ult[1] <= 3) ult[1] = d;
  return p;
}

const num = (n) => String(Math.round(n * 100) / 100);
export const comTrecho = (url, ini, fim, i, n) => `${String(url).split("#")[0]}#t=${num(ini)},${num(fim)}&parte=${i + 1}-${n}`;

// { ini, fim, parte, total } do link com trecho (null = vídeo inteiro).
export function trechoDe(url) {
  const h = String(url || "").split("#")[1]; if (!h) return null;
  const t = /(?:^|&)t=([\d.]+),([\d.]+)/.exec(h); if (!t) return null;
  const ini = Number(t[1]), fim = Number(t[2]); if (!(fim > ini)) return null;
  const p = /(?:^|&)parte=(\d+)-(\d+)/.exec(h);
  return { ini, fim, parte: p ? Number(p[1]) : 0, total: p ? Number(p[2]) : 0 };
}

// Faz o <video> tocar só o trecho: começa no início, para no fim e chama `aoFim`. Devolve a fração andada (0–1).
export function ligarTrecho(v, url, aoFim) {
  const tr = trechoDe(url);
  if (!tr) {
    v.addEventListener("ended", () => aoFim?.());
    return { trecho: null, fracao: () => (v.duration ? v.currentTime / v.duration : 0), duracao: () => v.duration || 0 };
  }
  let acabou = false;
  const fimReal = () => Math.min(tr.fim, Number.isFinite(v.duration) && v.duration > 0 ? v.duration : tr.fim);
  const acertar = () => { if (v.currentTime < tr.ini - 0.25 || v.currentTime > fimReal()) { try { v.currentTime = tr.ini; } catch {} } };
  v.addEventListener("loadedmetadata", acertar);
  const conferir = () => { if (!acabou && v.currentTime >= fimReal() - 0.08) { acabou = true; try { v.pause(); } catch {} aoFim?.(); } };
  v.addEventListener("timeupdate", conferir);
  v.addEventListener("ended", () => { if (!acabou) { acabou = true; aoFim?.(); } });
  // o navegador pausa sozinho no fim do fragmento ("#t=a,b") sem disparar "ended"
  v.addEventListener("pause", () => { if (v.currentTime >= fimReal() - 0.3) conferir(); });
  return {
    trecho: tr,
    fracao: () => Math.min(1, Math.max(0, (v.currentTime - tr.ini) / Math.max(0.1, fimReal() - tr.ini))),
    duracao: () => Math.max(0.1, fimReal() - tr.ini)
  };
}


// =====================================================
// Capa dos vídeos (16/12/2026). O celular não desenha o primeiro quadro de um <video> com preload "metadata" e
// mostrava a capa cinza com ▶ do navegador. Agora, ao publicar, um quadro do vídeo vira uma foto (JPEG) que sobe junto
// e vai no fim do link, como as partes: "#capa=<link da foto>". O fragmento não vai para o servidor, então as regras
// (link do Storage) ficam iguais. Vídeos antigos (sem capa): o quadro é tirado na hora, no aparelho (`miniaturaVideo`).
// =====================================================
const CAPA_OK = /^https:\/\/firebasestorage\.googleapis\.com\/v0\/b\/helpfloripa-61e0d\.firebasestorage\.app\/o\/[^#\s"'<>]+$/;
const CAPA_TESTE = () => typeof window !== "undefined" && window.__hfCapaTeste instanceof RegExp ? window.__hfCapaTeste : null;
export function comCapa(url, capa) {
  if (!capa) return url;
  const [base, frag] = String(url).split("#");
  const resto = (frag || "").split("&").filter((x) => x && !x.startsWith("capa="));
  return `${base}#${[...resto, "capa=" + encodeURIComponent(capa)].join("&")}`;
}
export const capaValida = (c) => CAPA_OK.test(String(c || "")) || !!CAPA_TESTE()?.test(String(c || ""));
// Link da capa (só do Storage do site), ou "".
export function capaDe(url) {
  const h = String(url || "").split("#")[1]; if (!h) return "";
  const m = /(?:^|&)capa=([^&]+)/.exec(h); if (!m) return "";
  let c = ""; try { c = decodeURIComponent(m[1]); } catch { return ""; }
  return capaValida(c) ? c : "";
}

// Um quadro do vídeo (arquivo do aparelho ou link) como JPEG (data:). `seg` = em que segundo. "" se não deu.
export function quadroDoVideo(fonte, seg = 0.5, { max = 720, qualidade = 0.82, limite = 8000 } = {}) {
  return new Promise((ok) => {
    const v = document.createElement("video");
    v.muted = true; v.playsInline = true; v.preload = "auto";
    const blob = typeof fonte !== "string";
    const url = blob ? URL.createObjectURL(fonte) : String(fonte).split("#")[0];
    if (!blob) v.crossOrigin = "anonymous";
    let feito = false;
    const fim = (r) => { if (feito) return; feito = true; clearTimeout(t); if (blob) URL.revokeObjectURL(url); v.removeAttribute("src"); try { v.load(); } catch {} ok(r); };
    const t = setTimeout(() => fim(""), limite);
    v.onerror = () => fim("");
    v.onloadedmetadata = () => {
      const d = Number.isFinite(v.duration) ? v.duration : 0;
      try { v.currentTime = Math.max(0, Math.min(seg, d ? d - 0.05 : seg)); } catch { fim(""); }
    };
    v.onseeked = () => {
      try {
        const w = v.videoWidth, h = v.videoHeight; if (!w || !h) return fim("");
        const k = Math.min(1, max / Math.max(w, h)), c = document.createElement("canvas");
        c.width = Math.round(w * k); c.height = Math.round(h * k);
        c.getContext("2d").drawImage(v, 0, 0, c.width, c.height);
        fim(c.toDataURL("image/jpeg", qualidade));
      } catch { fim(""); } // vídeo de outro site sem permissão (CORS): sem capa
    };
    v.src = url;
  });
}

// Capa para mostrar: a do link ou, nos vídeos antigos, um quadro tirado no aparelho (guardado; 2 por vez).
const capasFeitas = new Map();
let fila = Promise.resolve(), naFila = 0;
// As capas tiradas aqui ficam no aparelho (IndexedDB, as 200 mais recentes): antes valiam só enquanto o app estava aberto, e a cada vez o vídeo era
// baixado de novo só para mostrar o quadradinho (25/12/2026, relato do dono). Saem ao sair da conta (confirmar.js).
const MAX_CAPAS = 200;
let bancoP = null;
const banco = () => (bancoP ||= new Promise((ok) => {
  try {
    const r = indexedDB.open("hf-capas", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("capas").createIndex("em", "em");
    r.onsuccess = () => ok(r.result); r.onerror = r.onblocked = () => ok(null);
  } catch { ok(null); }
}));
const noBanco = async (modo, fn) => { const b = await banco(); if (!b) return null; return new Promise((ok) => { try { const t = b.transaction("capas", modo), r = fn(t.objectStore("capas")); t.oncomplete = () => ok(r?.result ?? null); t.onerror = t.onabort = () => ok(null); } catch { ok(null); } }); };
const lerCapa = (k) => noBanco("readonly", (s) => s.get(k)).then((x) => (typeof x?.foto === "string" && x.foto.startsWith("data:image/jpeg") ? x.foto : ""));
function guardarCapa(k, foto) {
  return noBanco("readwrite", (s) => {
    s.put({ foto, em: Date.now() }, k);
    const n = s.count(); n.onsuccess = () => { let sobra = n.result - MAX_CAPAS; if (sobra > 0) s.index("em").openCursor().onsuccess = (e) => { const c = e.target.result; if (c && sobra-- > 0) { c.delete(); c.continue(); } }; };
  });
}
export function apagarCapas() { capasFeitas.clear(); return noBanco("readwrite", (s) => { s.clear(); }); }
export function miniaturaVideo(url) {
  const c = capaDe(url); if (c) return Promise.resolve(c);
  const chave = String(url || "").split("#")[0]; if (!chave) return Promise.resolve("");
  if (capasFeitas.has(chave)) return capasFeitas.get(chave);
  const tr = trechoDe(url), guardada = chave.slice(-200);
  const p = lerCapa(guardada).then((salvo) => salvo || new Promise((ok) => {
    const vez = () => quadroDoVideo(chave, tr ? tr.ini + 0.4 : 0.5, { max: 480, qualidade: 0.75, limite: 20000 }).then((r) => {
      naFila--;
      if (r) guardarCapa(guardada, r); else capasFeitas.delete(chave); // não deu agora (internet lenta): tenta de novo na próxima
      ok(r);
    });
    naFila++;
    if (naFila <= 2) vez(); else fila = fila.then(() => new Promise((f) => vez().then(f)));
  }));
  capasFeitas.set(chave, p);
  return p;
}

// Põe a capa num <video> (poster) ou num elemento (imagem de fundo). Sem capa ainda, um fundo escuro (nunca o ▶ cinza).
const VAZIO = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7";
export function pintarCapa(alvo, url) {
  if (!alvo) return;
  const ehVid = alvo.tagName === "VIDEO";
  const pronta = capaDe(url);
  const por = (c) => { if (!c) return; if (ehVid) alvo.poster = c; else { alvo.style.backgroundImage = `url("${c}")`; alvo.classList.add("com-capa"); } };
  if (ehVid && !pronta) alvo.poster = VAZIO;
  if (pronta) { por(pronta); return; }
  // Sem capa mesmo assim e com o vídeo sem carregar nada (preload "none", a grade do perfil): carrega o começo dele, como antes.
  const semCapa = () => { if (ehVid && alvo.preload === "none") { alvo.addEventListener("loadeddata", () => alvo.removeAttribute("poster"), { once: true }); alvo.preload = "metadata"; } };
  const ir = () => miniaturaVideo(url).then((c) => (c ? por(c) : semCapa())).catch(() => {});
  if (typeof IntersectionObserver === "undefined") { ir(); return; }
  const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); ir(); } }, { rootMargin: "300px" });
  io.observe(alvo);
}
