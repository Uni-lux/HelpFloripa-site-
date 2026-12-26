// =====================================================
// Capa do perfil com 2 a 4 fotos (modelos) e com vídeo curto (26/12/2026, pedido do dono). Sem dependências do rede.js.
//   montarCapa(arquivos, { proporcao, marcas }) → JPEG (data:) ou null: as fotos viram UMA imagem, no modelo escolhido (nada muda no servidor).
//   capaComVideo(linkDaCapa, linkDoVideo, inicio) / videoDaCapa(linkDaCapa) → { url, ini }: o vídeo vai no fim do link da capa
//     (#video=<pasta e nome>~<token>~<segundo>), sempre no mesmo endereço do Storage da capa. Quem não conhece vê só a foto.
//   pintarVideoDaCapa(alvo, link): põe o vídeo por cima da foto; toca sem som, 15 s, só com a capa à vista.
// =====================================================
export const CAPA_VIDEO_SEG = 15;
const VIDEO = /#video=(diario%2F[\w-]{10,60}%2F[\w.-]{5,60})~([\w-]{20,60})~(\d{1,4}(?:\.\d)?)$/;

export function capaComVideo(capa, video, ini = 0) {
  const m = /\/o\/(diario%2F[\w-]+%2F[\w.-]+)\?(?:[^#]*&)?token=([\w-]+)/.exec(String(video || ""));
  if (!m || !String(capa || "").startsWith("http")) return "";
  const r = `${String(capa).split("#")[0]}#video=${m[1]}~${m[2]}~${Math.max(0, Math.round((ini || 0) * 10) / 10)}`;
  return r.length <= 600 && VIDEO.test(r) ? r : "";
}
export function videoDaCapa(capa) {
  const u = String(capa || ""), m = VIDEO.exec(u), base = u.split("/o/")[0];
  return m && u.includes("/o/") ? { url: `${base}/o/${m[1]}?alt=media&token=${m[2]}`, ini: Number(m[3]) || 0 } : null;
}

let vigia = null;
const pausar = (v) => { if (!v.paused) v.pause(); };
export function pintarVideoDaCapa(alvo, capa) {
  const antes = alvo.querySelector("video"), dado = videoDaCapa(capa);
  if (antes && dado && antes.dataset.src === dado.url) return;
  if (antes) { vigia?.unobserve(antes); pausar(antes); antes.remove(); }
  if (!dado || navigator.connection?.saveData) return;
  const v = document.createElement("video");
  v.dataset.src = dado.url; v.muted = true; v.playsInline = true; v.loop = true; v.preload = "none"; v.disablePictureInPicture = true;
  v.poster = String(capa).split("#")[0]; v.setAttribute("aria-hidden", "true"); v.tabIndex = -1; v._hfToca = true; v.src = `${dado.url}#t=${dado.ini},${dado.ini + CAPA_VIDEO_SEG}`;
  v.addEventListener("timeupdate", () => { if (document.documentElement.classList.contains("app-cobre")) { v._ver = false; pausar(v); return; } if (v.currentTime > dado.ini + CAPA_VIDEO_SEG || v.currentTime < dado.ini - 0.6) { v.currentTime = dado.ini; } });
  v.addEventListener("pause", () => { if (v._ver && v.currentTime >= dado.ini + CAPA_VIDEO_SEG - 0.3) { v.currentTime = dado.ini; v.play().catch(() => {}); } });
  v.addEventListener("error", () => { vigia?.unobserve(v); v.remove(); }); // fica a foto
  const foto = alvo.querySelector("img"); if (foto) foto.after(v); else alvo.prepend(v);
  vigia ||= new IntersectionObserver((es) => es.forEach((e) => {
    // Com o perfil desenhado pelo app, quem toca é ele.
    const w = e.target; w._ver = e.isIntersecting && e.intersectionRatio >= 0.4 && !document.documentElement.classList.contains("app-cobre");
    if (w._ver) w.play().catch(() => {}); else pausar(w);
  }), { threshold: [0, 0.4] });
  vigia.observe(v);
}

// ---------- fotos juntas ----------
// Cada modelo: lista de [x, y, largura, altura] (0–1).
export const MODELOS_CAPA = {
  2: [["Lado a lado", [[0, 0, .5, 1], [.5, 0, .5, 1]]], ["Uma maior", [[0, 0, .66, 1], [.66, 0, .34, 1]]]],
  3: [["Colunas", [[0, 0, 1 / 3, 1], [1 / 3, 0, 1 / 3, 1], [2 / 3, 0, 1 / 3, 1]]], ["Uma maior", [[0, 0, .6, 1], [.6, 0, .4, .5], [.6, .5, .4, .5]]], ["Maior no meio", [[0, 0, .25, 1], [.25, 0, .5, 1], [.75, 0, .25, 1]]]],
  4: [["Colunas", [[0, 0, .25, 1], [.25, 0, .25, 1], [.5, 0, .25, 1], [.75, 0, .25, 1]]], ["Grade", [[0, 0, .5, .5], [.5, 0, .5, .5], [0, .5, .5, .5], [.5, .5, .5, .5]]], ["Uma maior", [[0, 0, .5, 1], [.5, 0, .5, .5], [.5, .5, .25, .5], [.75, .5, .25, .5]]], ["Mosaico", [[0, 0, .3, 1], [.3, 0, .4, .5], [.3, .5, .4, .5], [.7, 0, .3, 1]]]]
};
const CSS = `
.cm-fundo{position:fixed;inset:0;z-index:5600;background:#000;color:#fff;display:flex;flex-direction:column;font:500 14px/1.35 Inter,system-ui,sans-serif;
  padding:calc(env(safe-area-inset-top,0px) + 6px) 0 calc(env(safe-area-inset-bottom,0px) + 16px);touch-action:none;user-select:none;-webkit-user-select:none}
.cm-topo{display:flex;align-items:center;gap:8px;min-height:52px;padding:0 10px}
.cm-topo strong{flex:1;text-align:center;font-size:16.5px;font-weight:700}
.cm-topo button{min-height:44px;border:0;background:none;color:#fff;font:700 15px/1 inherit;font-family:inherit;padding:0 10px;cursor:pointer}
.cm-topo .cm-ok{color:#33bdf2}
.cm-meio{flex:1;min-height:0;display:grid;align-content:center;gap:12px}
.cm-palco{position:relative;width:min(100%,900px);margin:0 auto;background:#111;overflow:hidden}
.cm-palco canvas{display:block;width:100%;height:auto;cursor:grab}
.cm-marca{position:absolute;border:2px dashed rgba(255,255,255,.85);border-radius:50%;pointer-events:none}
.cm-dica{margin:0;text-align:center;font-size:12.5px;color:rgba(255,255,255,.65);padding:0 20px}
.cm-modelos{display:flex;justify-content:center;gap:10px;padding:10px 14px 0;overflow-x:auto}
.cm-mod{flex:none;width:76px;border:0;background:none;color:rgba(255,255,255,.7);font:600 11px/1.2 inherit;font-family:inherit;display:grid;gap:6px;justify-items:center;cursor:pointer;padding:4px 0}
.cm-mod i{position:relative;display:block;width:68px;height:34px;border-radius:8px;box-shadow:0 0 0 1.5px rgba(255,255,255,.25)}
.cm-mod b{position:absolute;background:rgba(255,255,255,.35);border-radius:2px}
.cm-mod[aria-checked=true]{color:#fff}.cm-mod[aria-checked=true] i{box-shadow:0 0 0 2px #fff}.cm-mod[aria-checked=true] b{background:#fff}
.cm-ord{justify-self:center;min-height:44px;border:1px solid rgba(255,255,255,.28);border-radius:999px;background:none;color:#fff;font:650 13.5px/1 inherit;font-family:inherit;padding:0 18px;cursor:pointer}
`;
const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; };
async function abrirFoto(arq) {
  const url = URL.createObjectURL(arq);
  try {
    const im = new Image(); im.src = url; await im.decode();
    const e = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(im.naturalWidth * e)); c.height = Math.max(1, Math.round(im.naturalHeight * e));
    const g = c.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
    return c;
  } finally { URL.revokeObjectURL(url); }
}
export async function montarCapa(arquivos, { proporcao = 2.4, marcas = [] } = {}) {
  let fotos = [];
  for (const a of [...arquivos].slice(0, 4)) { try { fotos.push({ im: await abrirFoto(a), x: .5, y: .5 }); } catch {} }
  if (fotos.length < 2) throw new Error("Não foi possível abrir as fotos. Escolha de 2 a 4 fotos JPG ou PNG.");
  if (!document.getElementById("cm-css")) { const st = document.createElement("style"); st.id = "cm-css"; st.textContent = CSS; document.head.appendChild(st); }
  return new Promise((ok) => {
    const fundo = el("div", "cm-fundo"); fundo.setAttribute("role", "dialog"); fundo.setAttribute("aria-modal", "true"); fundo.setAttribute("aria-label", "Capa com fotos"); fundo.dataset.semZoom = "";
    const topo = el("div", "cm-topo"), sair = el("button", null, "Cancelar"), usar = el("button", "cm-ok", "Concluir");
    sair.type = usar.type = "button"; sair.dataset.fechar = ""; topo.append(sair, el("strong", null, "Capa com fotos"), usar);
    const meio = el("div", "cm-meio"), palco = el("div", "cm-palco"), tela = document.createElement("canvas"), W = 1500, H = Math.round(W / proporcao);
    tela.width = W; tela.height = H; palco.appendChild(tela);
    marcas.filter((m) => m.forma === "circulo").forEach((m) => { const c = el("span", "cm-marca"); Object.assign(c.style, { left: m.x * 100 + "%", top: m.y * 100 + "%", width: m.w * 100 + "%", height: m.h * 100 + "%" }); palco.appendChild(c); });
    const modelos = MODELOS_CAPA[fotos.length], fila = el("div", "cm-modelos"); fila.setAttribute("role", "radiogroup"); fila.setAttribute("aria-label", "Modelo");
    let mod = 0;
    const ordem = el("button", "cm-ord", "Trocar a ordem das fotos"); ordem.type = "button";
    meio.append(palco, el("p", "cm-dica", "Arraste cada foto para ajustar. O círculo mostra onde fica a sua foto de perfil."), ordem);
    const VAO = 6;
    const caixa = ([x, y, w, h]) => { const a = Math.round(x * W), b = Math.round(y * H), c = Math.round((x + w) * W), d = Math.round((y + h) * H), v = VAO / 2; const l = a ? a + v : 0, t = b ? b + v : 0; return [l, t, (c < W ? c - v : W) - l, (d < H ? d - v : H) - t]; };
    const pintar = () => {
      const g = tela.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, W, H);
      modelos[mod][1].forEach((q, i) => {
        const [x, y, w, h] = caixa(q), f = fotos[i], e = Math.max(w / f.im.width, h / f.im.height), lw = w / e, lh = h / e;
        g.drawImage(f.im, (f.im.width - lw) * f.x, (f.im.height - lh) * f.y, lw, lh, x, y, w, h);
      });
    };
    modelos.forEach(([nome, qs], i) => {
      const b = el("button", "cm-mod"), d = el("i"); b.type = "button"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String(!i));
      qs.forEach(([x, y, w, h]) => { const r = el("b"); Object.assign(r.style, { left: `calc(${x * 100}% + 2px)`, top: `calc(${y * 100}% + 2px)`, width: `calc(${w * 100}% - 4px)`, height: `calc(${h * 100}% - 4px)` }); d.appendChild(r); });
      b.append(d, el("span", null, nome));
      b.addEventListener("click", () => { mod = i; [...fila.children].forEach((x, k) => x.setAttribute("aria-checked", String(k === i))); pintar(); });
      fila.appendChild(b);
    });
    ordem.addEventListener("click", () => { fotos = [...fotos.slice(1), fotos[0]]; pintar(); });
    // Arrastar: anda só a foto que está embaixo do dedo.
    let dedo = null;
    tela.addEventListener("pointerdown", (e) => {
      const r = tela.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      const i = modelos[mod][1].findIndex(([x, y, w, h]) => px >= x && px <= x + w && py >= y && py <= y + h); if (i < 0) return;
      const [, , w, h] = caixa(modelos[mod][1][i]), f = fotos[i], k = Math.max(w / f.im.width, h / f.im.height);
      dedo = { id: e.pointerId, f, x: e.clientX, y: e.clientY, fx: f.x, fy: f.y, sx: (f.im.width * k - w) * r.width / W, sy: (f.im.height * k - h) * r.width / W };
      try { tela.setPointerCapture(e.pointerId); } catch {}
    });
    tela.addEventListener("pointermove", (e) => {
      if (!dedo || e.pointerId !== dedo.id) return;
      const lim = (v) => Math.max(0, Math.min(1, v));
      if (dedo.sx > 1) dedo.f.x = lim(dedo.fx - (e.clientX - dedo.x) / dedo.sx);
      if (dedo.sy > 1) dedo.f.y = lim(dedo.fy - (e.clientY - dedo.y) / dedo.sy);
      pintar();
    });
    for (const t of ["pointerup", "pointercancel"]) tela.addEventListener(t, () => { dedo = null; });
    let fim = false;
    const acabar = (r) => { if (fim) return; fim = true; ob.disconnect(); document.removeEventListener("keydown", tecla, true); fundo.remove(); ok(r); };
    const tecla = (e) => { if (e.key === "Escape") { e.stopImmediatePropagation(); acabar(null); } };
    const ob = new MutationObserver(() => { if (!fundo.isConnected) acabar(null); });
    sair.addEventListener("click", () => acabar(null));
    usar.addEventListener("click", () => { let q = .82, d = tela.toDataURL("image/jpeg", q); while (d.length > 600000 && q > .45) d = tela.toDataURL("image/jpeg", q -= .1); acabar(d); });
    document.addEventListener("keydown", tecla, true);
    fundo.append(topo, meio, fila); document.body.appendChild(fundo); ob.observe(document.body, { childList: true }); pintar();
  });
}
