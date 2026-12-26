// =====================================================
// Editor de fotos do Help Floripa (refeito em 26/12/2026, pedido do dono: "profissional e completo como no Instagram").
// Um só para tudo: publicação (várias fotos de uma vez), foto de perfil, capa, negócio, pet, chat.
//   Cortar  – formato, foto inteira, girar, espelhar, endireitar; arrastar e pinça na própria foto
//   Filtros – os mesmos do Flash (filtros-foto.js), com a força de cada um
//   Ajustar – automático, brilho, contraste, nitidez, calor, cor, realces, sombras, desbotar, vinheta
// Segurar a foto (em Filtros e Ajustar) mostra a original. A foto original nunca muda: guarda-se o que foi feito nela.
//
//   const dataUrl = await editarImagem(arquivo, { titulo, proporcao: 1, circulo: true, larguraSaida: 480 }); // null = cancelado
//   const lista = await editarFotos([arquivo | { arquivo, estado }], op);  // [{ dataUrl, arquivo, estado }] ou null
// =====================================================
import { FILTROS, filtroPorId, combinar, imagemFiltrada } from "./filtros-foto.js?v=4";

const ESTILO_ID = "hf-editor-imagem-estilo";
const CSS = `
.hfe-fundo { position: fixed; inset: 0; z-index: 9000; background: rgba(0,0,0,.78); display: grid; place-items: center; padding: 16px; animation: hfeEntra .2s ease-out; }
@keyframes hfeEntra { from { opacity: 0; } }
.hfe-caixa { width: min(560px, 100%); height: min(860px, calc(100dvh - 32px)); display: flex; flex-direction: column; background: #000; color: #f5f5f5; border: 1px solid rgba(255,255,255,.12); border-radius: 20px; overflow: hidden; font-family: var(--font, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif); -webkit-user-select: none; user-select: none; }
.hfe-caixa button { font: inherit; color: inherit; cursor: pointer; -webkit-tap-highlight-color: transparent; }
.hfe-caixa :is(button, input):focus-visible { outline: 2px solid #fff; outline-offset: 2px; }
.hfe-topo { flex: none; display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 8px; min-height: 52px; padding: calc(4px + env(safe-area-inset-top)) 12px 4px 6px; }
.hfe-topo h2 { margin: 0; font-size: 16px; font-weight: 700; text-align: center; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.hfe-icone { width: 44px; height: 44px; border: 0; border-radius: 50%; background: transparent; display: grid; place-items: center; justify-self: start; }
.hfe-icone:active { opacity: .6; }
.hfe-caixa svg { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; display: block; }
.hfe-btn.pri { justify-self: end; border: 0; border-radius: 999px; min-height: 36px; padding: 0 16px; background: #fff; color: #000 !important; font-weight: 700 !important; font-size: 14px !important; white-space: nowrap; }
.hfe-btn:disabled { opacity: .55; cursor: default; }
.hfe-palco { position: relative; flex: 1 1 0; min-height: 0; overflow: hidden; background: #000; touch-action: none; cursor: grab; outline-offset: -3px !important; }
.hfe-palco:active { cursor: grabbing; }
.hfe-palco canvas { display: block; width: 100%; height: 100%; }
.hfe-moldura { position: absolute; pointer-events: none; box-shadow: 0 0 0 9999px #000; transition: box-shadow .25s; }
.hfe-caixa[data-aba="cortar"] .hfe-moldura { box-shadow: 0 0 0 9999px rgba(0,0,0,.78); outline: 1px solid rgba(255,255,255,.45); }
.hfe-palco.movendo .hfe-moldura { box-shadow: 0 0 0 9999px rgba(0,0,0,.5); }
.hfe-moldura.circulo { border-radius: 50%; }
.hfe-moldura::before { content: ""; position: absolute; inset: 0; border-radius: inherit; opacity: 0; transition: opacity .2s; background:
  linear-gradient(to right, transparent calc(33.33% - .5px), rgba(255,255,255,.45) calc(33.33% - .5px), rgba(255,255,255,.45) calc(33.33% + .5px), transparent calc(33.33% + .5px), transparent calc(66.66% - .5px), rgba(255,255,255,.45) calc(66.66% - .5px), rgba(255,255,255,.45) calc(66.66% + .5px), transparent calc(66.66% + .5px)),
  linear-gradient(to bottom, transparent calc(33.33% - .5px), rgba(255,255,255,.45) calc(33.33% - .5px), rgba(255,255,255,.45) calc(33.33% + .5px), transparent calc(33.33% + .5px), transparent calc(66.66% - .5px), rgba(255,255,255,.45) calc(66.66% - .5px), rgba(255,255,255,.45) calc(66.66% + .5px), transparent calc(66.66% + .5px)); }
.hfe-palco.movendo .hfe-moldura::before { opacity: 1; }
.hfe-guia { position: absolute; background: #fff; opacity: 0; transition: opacity .12s; }
.hfe-guia.v { top: 0; bottom: 0; left: 50%; width: 1px; } .hfe-guia.h { left: 0; right: 0; top: 50%; height: 1px; } .hfe-guia.on { opacity: 1; }
.hfe-moldura.com-marcas { border-radius: 14px; }
.hfe-escuro { position: absolute; inset: 0; border-radius: inherit; background: linear-gradient(180deg, rgba(0,0,0,.18) 0%, transparent 28%, rgba(4,8,11,.5) 62%, rgba(4,8,11,.85) 100%); opacity: .9; transition: opacity .2s; }
.hfe-palco.movendo .hfe-escuro { opacity: .45; }
.hfe-marca { position: absolute; display: grid; place-items: center; opacity: .8; transition: opacity .2s; }
.hfe-palco.movendo .hfe-marca { opacity: 1; }
.hfe-marca.circulo { border-radius: 50%; border: 2px dashed rgba(255,255,255,.85); background: rgba(0,0,0,.28); }
.hfe-marca.texto { border-radius: 10px; border: 1.5px dashed rgba(255,255,255,.55); }
.hfe-marca span, .hfe-rotulo { padding: 3px 8px; border-radius: 999px; background: rgba(0,0,0,.6); color: #fff; font-size: 11px; font-weight: 700; white-space: nowrap; }
.hfe-rotulo { position: absolute; left: 50%; bottom: 8px; transform: translateX(-50%); }
.hfe-extra.avatar-capa { position: absolute; width: 22%; aspect-ratio: 1; left: 5%; bottom: -11%; border-radius: 50%; border: 2px dashed rgba(255,255,255,.7); background: rgba(0,0,0,.35); }
.hfe-original { position: absolute; left: 50%; top: 14px; transform: translateX(-50%); padding: 5px 12px; border-radius: 999px; background: rgba(0,0,0,.65); font-size: 12.5px; font-weight: 700; pointer-events: none; }
.hfe-voltar { position: absolute; right: 10px; bottom: 10px; display: flex; align-items: center; gap: 6px; min-height: 36px; padding: 0 12px; border: 1px solid rgba(255,255,255,.3); border-radius: 999px; background: rgba(0,0,0,.65); font-size: 12.5px !important; font-weight: 700 !important; }
.hfe-voltar svg { width: 16px; height: 16px; }
.hfe-caixa [hidden] { display: none !important; }
.hfe-tira { flex: none; display: flex; gap: 6px; padding: 8px 12px 2px; overflow-x: auto; scrollbar-width: none; }
.hfe-tira::-webkit-scrollbar, .hfe-rola::-webkit-scrollbar { display: none; }
.hfe-item { position: relative; flex: none; width: 46px; height: 56px; }
.hfe-item > button:first-child { width: 100%; height: 100%; padding: 0; border: 0; border-radius: 9px; background: #1c1c1e center / cover no-repeat; opacity: .55; touch-action: pan-x; }
.hfe-item.on > button:first-child { opacity: 1; box-shadow: 0 0 0 2px #000 inset, 0 0 0 2px #fff; }
.hfe-item.leva { z-index: 2; transform: translateX(var(--dx, 0)) scale(1.08); } .hfe-item.leva > button { opacity: 1; }
.hfe-item .x { position: absolute; top: -6px; right: -6px; width: 24px; height: 24px; padding: 0; border: 0; border-radius: 50%; background: #fff; color: #000 !important; display: grid; place-items: center; }
.hfe-item:not(.on) .x { display: none; }
.hfe-item .x svg { width: 12px; height: 12px; stroke-width: 3; }
.hfe-item.on > .x::after { content: ""; position: absolute; inset: -7px; }
.hfe-painel { flex: none; height: 134px; display: flex; flex-direction: column; justify-content: center; gap: 4px; padding: 4px 0; }
.hfe-rola { flex: none; display: flex; gap: 4px; overflow-x: auto; padding: 0 12px; scrollbar-width: none; }
.hfe-rola > :first-child { margin-left: auto; } .hfe-rola > :last-child { margin-right: auto; }
.hfe-op { flex: none; min-width: 62px; padding: 6px 4px; border: 0; background: transparent; display: grid; justify-items: center; gap: 5px; font-size: 11.5px !important; font-weight: 600 !important; color: rgba(255,255,255,.62) !important; }
.hfe-op.on { color: #fff !important; }
.hfe-op .f { display: grid; place-items: center; width: 30px; height: 30px; }
.hfe-op .f i { display: block; border: 1.8px solid currentColor; border-radius: 3px; }
.hfe-op.on .f i { background: #fff; }
.hfe-op.aj .f { width: 46px; height: 46px; border-radius: 50%; border: 1.5px solid rgba(255,255,255,.28); font-size: 14px; font-weight: 700; }
.hfe-op.aj.on .f { border-color: #fff; } .hfe-op.aj.mexeu .f { background: #fff; color: #000; border-color: #fff; }
.hfe-op.fi .f { width: 54px; height: 54px; border-radius: 12px; background: #1c1c1e center / cover no-repeat; } .hfe-op.fi { min-width: 66px; }
.hfe-op.fi.on .f { box-shadow: 0 0 0 2px #000 inset, 0 0 0 2px #fff; }
.hfe-regua { display: flex; align-items: center; gap: 12px; min-height: 36px; padding: 0 18px; }
.hfe-regua output { min-width: 40px; text-align: center; font-size: 13px; font-weight: 700; font-variant-numeric: tabular-nums; }
.hfe-regua input { flex: 1; min-width: 0; height: 36px; margin: 0; background: transparent; -webkit-appearance: none; appearance: none; touch-action: pan-y; }
.hfe-regua input::-webkit-slider-runnable-track { height: 2px; border-radius: 2px; background: rgba(255,255,255,.32); }
.hfe-regua input::-webkit-slider-thumb { -webkit-appearance: none; width: 22px; height: 22px; margin-top: -10px; border-radius: 50%; background: #fff; border: 0; }
.hfe-regua input::-moz-range-track { height: 2px; background: rgba(255,255,255,.32); } .hfe-regua input::-moz-range-thumb { width: 22px; height: 22px; border: 0; border-radius: 50%; background: #fff; }
.hfe-regua input.graus::-webkit-slider-runnable-track { height: 14px; border-radius: 0; background: repeating-linear-gradient(90deg, rgba(255,255,255,.4) 0 1px, transparent 1px 2.222%); }
.hfe-regua input.graus::-webkit-slider-thumb { width: 3px; height: 26px; margin-top: -6px; border-radius: 2px; }
.hfe-todas { border: 0; background: transparent; min-height: 36px; padding: 0 4px; font-size: 12.5px !important; font-weight: 700 !important; white-space: nowrap; }
.hfe-abas { flex: none; display: grid; grid-auto-flow: column; grid-auto-columns: 1fr; border-top: 1px solid rgba(255,255,255,.12); padding-bottom: env(safe-area-inset-bottom); }
.hfe-abas button { min-height: 48px; border: 0; background: transparent; font-size: 14px !important; font-weight: 600 !important; color: rgba(255,255,255,.55) !important; }
.hfe-abas button.on { color: #fff !important; box-shadow: 0 2px 0 #fff inset; }
@media (max-width: 640px) { .hfe-fundo { padding: 0; background: #000; } .hfe-caixa { width: 100%; height: 100dvh; border: 0; border-radius: 0; } }
@media (max-height: 620px) { .hfe-op.fi .f { width: 46px; height: 46px; } .hfe-op.aj .f { width: 38px; height: 38px; } .hfe-painel { height: 124px; } }
@media (hover: hover) and (pointer: fine) { .hfe-icone:hover { background: rgba(255,255,255,.12); } .hfe-op:hover { color: #fff !important; } }
@media (prefers-reduced-motion: reduce) { .hfe-fundo { animation: none; } }`;
function injetarEstilo() { if (document.getElementById(ESTILO_ID)) return; const s = document.createElement("style"); s.id = ESTILO_ID; s.textContent = CSS; document.head.appendChild(s); }

const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const IC = {
  x: svg('<path d="M6 6l12 12M18 6L6 18"/>'), girar: svg('<path d="M4 11a8 8 0 1 1 2.3 5.7M4 4v7h7"/>'), espelhar: svg('<path d="M12 3v18M8.5 7L3 17.5h5.500zM15.500 7L21 17.500h-5.500z"/>'),
  inteira: svg('<rect x="3" y="4" width="18" height="16" rx="2"/><rect x="7.500" y="7" width="9" height="10" rx="1"/>'), volta: svg('<path d="M9 5L4 10l5 5M4 10h10a6 6 0 0 1 0 12h-3"/>')
};
const AJUSTES = [["brilho", "Brilho"], ["contraste", "Contraste"], ["nitidez", "Nitidez", 0], ["calor", "Calor"], ["cor", "Cor"], ["realces", "Realces"], ["sombras", "Sombras"], ["desbotar", "Desbotar", 0], ["vinheta", "Vinheta", 0]];
const DES = {
  auto: '<path d="M5 19L15 9M14 4v3M20 10h-3M18.500 5.500l-2 2M9 4.500v2M8 5.500h2"/>', brilho: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600L7 7M17 17l1.400 1.400M18.400 5.600L17 7M7 17l-1.400 1.400"/>',
  contraste: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor"/>', nitidez: '<path d="M12 4l8 15H4z"/>', calor: '<path d="M10 14V5.500a2 2 0 0 1 4 0V14a4 4 0 1 1-4 0z"/>', cor: '<path d="M12 3.500s6 6.200 6 10.500a6 6 0 0 1-12 0c0-4.300 6-10.500 6-10.500z"/>',
  realces: '<circle cx="12" cy="12" r="8"/><path d="M12 4v8h8" /><path d="M12 12l5.600-5.600"/>', sombras: '<path d="M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z"/>', desbotar: '<path d="M7 18h10a3.500 3.500 0 0 0 .5-7A5.500 5.500 0 0 0 7 9.500 4.300 4.300 0 0 0 7 18z"/>', vinheta: '<rect x="3.500" y="5" width="17" height="14" rx="2"/><ellipse cx="12" cy="12" rx="5" ry="4"/>'
};
const LIM_Z = 4, PREVIA = 1100;
const novoEstado = () => ({ rot: 0, esp: false, ang: 0, z: 1, x: 0, y: 0, inteira: false, filtro: "original", forca: 100, aj: {}, auto: false });
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
const tela = (w, h) => { const c = document.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };

async function abrirArquivo(arquivo, max) {
  const url = URL.createObjectURL(arquivo);
  try {
    const im = new Image(); im.src = url;
    await new Promise((ok, erro) => { im.onload = ok; im.onerror = () => erro(new Error("Não foi possível abrir esta imagem. Tente JPG ou PNG.")); });
    const w = im.naturalWidth || 1080, h = im.naturalHeight || 1080, k = Math.min(1, max / Math.max(w, h)), c = tela(w * k, h * k), g = c.getContext("2d");
    g.imageSmoothingQuality = "high"; g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); /* PNG transparente */ g.drawImage(im, 0, 0, c.width, c.height);
    return c;
  } finally { URL.revokeObjectURL(url); }
}

// ---------- conta do enquadramento (igual na prévia e na foto final) ----------
/** Quanto a foto (w × h) mede na moldura (fw × fh): escala mínima e quanto dá para arrastar. */
export function contas(e, w, h, fw, fh) {
  const r = ((e.rot + e.ang) * Math.PI) / 180, c = Math.abs(Math.cos(r)), s = Math.abs(Math.sin(r));
  if (e.inteira) { const bw = w * c + h * s, bh = w * s + h * c, k = Math.min(fw / bw, fh / bh) * e.z; return { k, r, tela: true, mx: Math.max(0, (bw * k - fw) / 2), my: Math.max(0, (bh * k - fh) / 2) }; }
  // A moldura vista pela foto (girada): a foto precisa cobrir ela inteira.
  const nw = fw * c + fh * s, nh = fw * s + fh * c, k = Math.max(nw / w, nh / h) * e.z;
  return { k, r, tela: false, mx: Math.max(0, (w * k - nw) / 2), my: Math.max(0, (h * k - nh) / 2) };
}
/** Prende o arrasto (x, y em larguras da moldura) para nunca aparecer um canto vazio. */
export function prender(e, w, h, fw, fh) {
  const q = contas(e, w, h, fw, fh), c = Math.cos(q.r), s = Math.sin(q.r), X = e.x * fw, Y = e.y * fw, lim = (v, m) => Math.min(m, Math.max(-m, v));
  if (q.tela) { e.x = lim(X, q.mx) / fw; e.y = lim(Y, q.my) / fw; return q; }
  const u = lim(X * c + Y * s, q.mx), v = lim(-X * s + Y * c, q.my); e.x = (u * c - v * s) / fw; e.y = (u * s + v * c) / fw; return q;
}
function desenhar(g, foto, e, cx, cy, fw, fh, { recorte = false, vin = 0 } = {}) {
  const w = foto.width, h = foto.height, q = contas(e, w, h, fw, fh);
  if (e.inteira) { // o que sobra em volta: a própria foto desfocada e escura
    const p = tela(24, Math.max(4, Math.round(24 * fh / fw))), gp = p.getContext("2d"), k = Math.max(p.width / w, p.height / h) * 1.2; gp.drawImage(foto, (p.width - w * k) / 2, (p.height - h * k) / 2, w * k, h * k);
    const m = tela(96, 96 * fh / fw), gm = m.getContext("2d"); gm.imageSmoothingQuality = "high"; gm.drawImage(p, 0, 0, m.width, m.height);
    g.save(); g.beginPath(); g.rect(cx - fw / 2, cy - fh / 2, fw, fh); g.clip(); g.imageSmoothingQuality = "high"; g.drawImage(m, cx - fw / 2, cy - fh / 2, fw, fh); g.fillStyle = "rgba(0,0,0,.38)"; g.fillRect(cx - fw / 2, cy - fh / 2, fw, fh); g.restore();
  }
  g.save(); if (recorte || e.inteira) { g.beginPath(); g.rect(cx - fw / 2, cy - fh / 2, fw, fh); g.clip(); }
  g.imageSmoothingQuality = "high"; g.translate(cx + e.x * fw, cy + e.y * fw); g.rotate(q.r); g.scale(e.esp ? -q.k : q.k, q.k); g.drawImage(foto, -w / 2, -h / 2); g.restore();
  if (vin > 0) { // cantos mais escuros, sempre no recorte
    g.save(); g.beginPath(); g.rect(cx - fw / 2, cy - fh / 2, fw, fh); g.clip(); g.translate(cx, cy); g.scale(fw / 2, fh / 2);
    const d = g.createRadialGradient(0, 0, 0, 0, 0, Math.SQRT2); for (const t of [0, .25, .5, .75, 1]) d.addColorStop(t, `rgba(0,0,0,${(vin * t * t).toFixed(3)})`); g.fillStyle = d; g.fillRect(-1, -1, 2, 2); g.restore();
  }
}
/** Filtro + ajustes; a vinheta sai à parte (é do recorte, não da foto inteira). */
function efeito(e) { const f = combinar(filtroPorId(e.filtro), e.forca / 100, e.aj); if (!f) return { f: null, vin: 0 }; const { vinheta = 0, ...r } = f; return { f: r, vin: vinheta }; }

/** Ajuste automático pela luz da própria foto. */
export function automatico(foto) {
  const c = tela(64, 64), g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(foto, 0, 0, 64, 64); const p = g.getImageData(0, 0, 64, 64).data, l = [];
  for (let i = 0; i < p.length; i += 4) l.push(.299 * p[i] + .587 * p[i + 1] + .114 * p[i + 2]);
  l.sort((a, b) => a - b); const em = (q) => l[Math.floor(q * (l.length - 1))], meio = em(.5), faixa = Math.max(20, em(.98) - em(.02)), lim = (v, a, b) => Math.round(Math.min(b, Math.max(a, v)));
  return { brilho: lim((118 - meio) * .45, -25, 35), contraste: lim((215 - faixa) * .22, 0, 28), sombras: lim((70 - em(.2)) * .5, 0, 30), cor: 10, nitidez: 15 };
}

/** Uma foto: devolve o JPEG como data URL, ou null se a pessoa desistiu. */
export async function editarImagem(arquivo, op = {}) { const r = await editarFotos([arquivo], op); return r ? r[0].dataUrl : null; }

/**
 * op: titulo, botao, proporcao (largura/altura), formatos [{ rotulo, proporcao }] (proporcao 0 = a da foto), formato (o que já vem escolhido), circulo, rotulo, extra "avatar-capa",
 *     marcas [{ forma, x, y, w, h, rotulo }], escurecerBaixo, larguraSaida, qualidade, limiteBytes, comecar (qual foto abre), min (quantas não podem sair)
 */
export async function editarFotos(arquivos, op = {}) {
  injetarEstilo();
  const fotos = arquivos.map((a) => ({ arquivo: a.arquivo || a, e: { ...novoEstado(), ...(a.estado || {}), aj: { ...(a.estado?.aj || {}) } }, base: null, feita: null, chave: "" }));
  const varias = fotos.length > 1, retrato = () => JSON.stringify([prop, fotos.map((f) => f.e), fotos.map((f) => ids.indexOf(f))]);
  const ids = [...fotos];
  let n = Math.min(fotos.length - 1, Math.max(0, op.comecar || 0));
  fotos[n].base = await abrirArquivo(fotos[n].arquivo, PREVIA); // não abriu: o erro vai para quem chamou, antes da tela
  const formatos = op.formatos?.length ? op.formatos : null;
  const daFoto = (f) => { const b = f.base; if (!b) return 1; const p = f.e.rot % 180 ? b.height / b.width : b.width / b.height; return Math.min(1.91, Math.max(.8, p)); };
  let prop = formatos ? (op.formato ?? formatos[0].proporcao) : op.proporcao || 1;
  const proporcao = () => prop || daFoto(fotos[0].base ? fotos[0] : fotos[n]); // várias fotos: a primeira manda, como nas outras redes
  let aba = "cortar", ajuste = "brilho", original = false;

  const fundo = el("div", "hfe-fundo"); fundo.setAttribute("role", "dialog"); fundo.setAttribute("aria-modal", "true"); fundo.setAttribute("aria-label", op.titulo || "Editar foto");
  fundo.innerHTML = `<div class="hfe-caixa" data-aba="cortar">
    <div class="hfe-topo"><button type="button" class="hfe-icone" data-acao="cancelar" aria-label="Cancelar">${IC.x}</button><h2></h2><button type="button" class="hfe-btn pri" data-acao="ok"></button></div>
    <div class="hfe-palco" tabindex="0" role="application" aria-label="Foto: arraste ou use as setas; + e − aproximam"><canvas></canvas>
      <div class="hfe-moldura"><span class="hfe-guia v"></span><span class="hfe-guia h"></span><span class="hfe-rotulo"></span></div>
      <span class="hfe-original" hidden>Original</span><button type="button" class="hfe-voltar" data-acao="limpar" hidden>${IC.volta}Desfazer tudo</button></div>
    <div class="hfe-tira" role="list" aria-label="Fotos" hidden></div><div class="hfe-painel"></div>
    <div class="hfe-abas" role="tablist"><button type="button" role="tab" data-aba="cortar">Cortar</button><button type="button" role="tab" data-aba="filtros">Filtros</button><button type="button" role="tab" data-aba="ajustar">Ajustar</button></div></div>`;
  const S = (s) => fundo.querySelector(s), caixa = S(".hfe-caixa"), palco = S(".hfe-palco"), canvas = S("canvas"), moldura = S(".hfe-moldura"), painel = S(".hfe-painel"), tira = S(".hfe-tira"), btOk = S('[data-acao="ok"]'), btLimpar = S(".hfe-voltar");
  btOk.textContent = op.botao || "Concluir";
  if (op.circulo) moldura.classList.add("circulo");
  if (op.rotulo) S(".hfe-rotulo").textContent = op.rotulo; else S(".hfe-rotulo").remove();
  if (op.marcas?.length) {
    moldura.classList.add("com-marcas"); if (op.escurecerBaixo) moldura.appendChild(el("div", "hfe-escuro"));
    for (const m of op.marcas) { const x = el("div", "hfe-marca " + (m.forma === "circulo" ? "circulo" : "texto")); Object.assign(x.style, { left: m.x * 100 + "%", top: m.y * 100 + "%", width: m.w * 100 + "%", height: m.h * 100 + "%" }); if (m.rotulo) x.appendChild(el("span", null, m.rotulo)); moldura.appendChild(x); }
  } else if (op.extra === "avatar-capa") moldura.appendChild(el("div", "hfe-extra avatar-capa"));

  const f = () => fotos[n], e = () => fotos[n].e;
  // ---------- desenho ----------
  let W = 0, H = 0, fw = 1, fh = 1, pedido = 0; const dpr = Math.min(window.devicePixelRatio || 1, 2);
  /** A foto já com o filtro (só refaz quando o filtro ou um ajuste muda). */
  function comEfeito(x) { if (!x.base) return null; const q = efeito(x.e).f, k = q ? JSON.stringify(q) : ""; if (!k) return x.base; if (x.chave !== k || !x.feita) { x.feita = imagemFiltrada(x.base, q, { max: PREVIA }); x.chave = k; } return x.feita; }
  const mudou = (x) => { const a = x.e, z = novoEstado(); return Object.keys(z).some((k) => (k === "aj" ? Object.values(a.aj).some(Boolean) : k === "forca" ? false : a[k] !== z[k])); };
  function pintar() { if (!pedido) pedido = requestAnimationFrame(() => { pedido = 0; pintarJa(); }); }
  function pintarJa() {
    const g = canvas.getContext("2d"), x = f(); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    btLimpar.hidden = !mudou(x) || palco.classList.contains("movendo"); S(".hfe-original").hidden = !original;
    if (!x.base) return;
    prender(x.e, x.base.width, x.base.height, fw, fh);
    desenhar(g, original ? x.base : comEfeito(x), x.e, W / 2, H / 2, fw, fh, { vin: original ? 0 : efeito(x.e).vin });
  }
  function medir() {
    W = palco.clientWidth || 320; H = palco.clientHeight || 320; const p = proporcao(), folga = op.circulo || op.marcas ? 16 : 0;
    fw = Math.min(W - folga * 2, (H - folga * 2) * p); fh = fw / p; canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    Object.assign(moldura.style, { width: fw + "px", height: fh + "px", left: (W - fw) / 2 + "px", top: (H - fh) / 2 + "px" }); pintarJa();
  }
  // Só as fotos vizinhas ficam abertas (20 fotos abertas pesariam no celular); as miniaturas ficam.
  async function abrir(i) {
    const x = fotos[i]; if (!x) return; if (x.base) return x.base; x.abrindo ||= abrirArquivo(x.arquivo, PREVIA).then((b) => { x.base = b; x.abrindo = null; mini(x); return b; }, () => { x.abrindo = null; x.ruim = true; mini(x); });
    return x.abrindo;
  }
  function soltar() { fotos.forEach((x, i) => { if (Math.abs(i - n) > 2 && i) { x.base = x.feita = null; x.chave = ""; } }); }
  function mini(x) {
    if (!varias || !x.item) return; const b = x.item.firstChild; if (x.ruim) { b.textContent = "!"; b.setAttribute("aria-label", "Esta foto não abriu"); return; } if (!x.base) return;
    const c = tela(92, 112), q = efeito(x.e), p = tela(160, 160 * x.base.height / x.base.width); p.getContext("2d").drawImage(x.base, 0, 0, p.width, p.height);
    const g = c.getContext("2d"), pr = proporcao(), lw = Math.max(92, 112 * pr), lh = lw / pr; desenhar(g, q.f ? imagemFiltrada(p, q.f, { max: 160 }) : p, x.e, 46, 56, lw, lh, { vin: q.vin }); b.style.backgroundImage = `url(${c.toDataURL("image/jpeg", .7)})`;
  }
  async function ir(i) {
    n = Math.max(0, Math.min(fotos.length - 1, i)); original = false; titulo(); fotos.forEach((x, k) => { x.item?.classList.toggle("on", k === n); x.item?.firstChild.setAttribute("aria-pressed", String(k === n)); });
    f().item?.scrollIntoView({ block: "nearest", inline: "center" }); const eu = f(); pintarJa(); await abrir(n); if (f() !== eu) return; medir(); pintarPainel(); soltar(); abrir(n + 1); abrir(n - 1);
  }
  const titulo = () => { S("h2").textContent = fotos.length > 1 ? `${n + 1} de ${fotos.length}` : op.titulo || "Editar foto"; };

  // ---------- fotos (várias): tocar escolhe, segurar e arrastar muda a ordem ----------
  function montarTira() {
    if (!varias) return; tira.hidden = false; tira.replaceChildren(...fotos.map((x) => {
      if (x.item) return x.item; const it = x.item = el("div", "hfe-item"); it.setAttribute("role", "listitem"); const b = el("button"); b.type = "button"; const t = el("button", "x"); t.type = "button"; t.innerHTML = IC.x; it.append(b, t);
      b.addEventListener("click", () => { if (!it._levou) ir(fotos.indexOf(x)); }); t.addEventListener("click", () => { const i = fotos.indexOf(x); if (fotos.length < 2) return; fotos.splice(i, 1); montarTira(); ir(i < n || n >= fotos.length ? n - 1 : n); });
      ligarOrdem(it, tira, fotos, x, () => { montarTira(); ir(n); }, () => { const y = f(); return () => { n = fotos.indexOf(y); }; }); return it;
    })); fotos.forEach((x, i) => { x.item.firstChild.setAttribute("aria-label", `Foto ${i + 1}`); x.item.lastChild.setAttribute("aria-label", `Tirar a foto ${i + 1}`); x.item.lastChild.hidden = fotos.length < 2; });
  }

  // ---------- painéis ----------
  const marcar = () => fotos.forEach((x) => { if (x === f()) mini(x); });
  let tMini = 0; const miniLogo = () => { clearTimeout(tMini); tMini = setTimeout(marcar, 160); };
  function regua({ min, max, valor, nome, cls = "", txt = (v) => String(v), ao, zerar = 0 }) {
    const l = el("div", "hfe-regua"), i = el("input", cls), o = el("output"); Object.assign(i, { type: "range", min, max, step: 1, value: valor }); i.setAttribute("aria-label", nome); const por = (v) => { o.textContent = txt(v); i.setAttribute("aria-valuetext", txt(v)); }; por(valor);
    i.addEventListener("input", () => { let v = Number(i.value); if (Math.abs(v - zerar) <= (max - min) / 90 && min < zerar) { v = zerar; i.value = v; } por(v); ao(v); pintar(); miniLogo(); });
    i.addEventListener("dblclick", () => { i.value = zerar; por(zerar); ao(zerar); pintar(); miniLogo(); }); l.append(i, o); return l;
  }
  function botao(cls, dentro, nome, on, ao) { const b = el("button", "hfe-op " + cls + (on ? " on" : "")); b.type = "button"; const q = el("span", "f"); if (typeof dentro === "string") q.innerHTML = dentro; else if (dentro) q.append(dentro); b.append(q, el("span", null, nome)); b.addEventListener("click", ao); return b; }
  const PAINEL = {
    cortar() {
      const r = el("div", "hfe-rola");
      if (formatos) for (const x of formatos) { const p = x.proporcao || daFoto(f()), i = el("i"); i.style.cssText = `width:${Math.round(p >= 1 ? 22 : 22 * p)}px;height:${Math.round(p >= 1 ? 22 / p : 22)}px${x.proporcao ? "" : ";border-style:dashed"}`; const b = botao("fo", i, x.rotulo, prop === x.proporcao, () => { prop = x.proporcao; medir(); pintarPainel(); fotos.forEach(mini); }); b.setAttribute("aria-pressed", String(prop === x.proporcao)); r.append(b); }
      if (formatos) { const b = botao("", IC.inteira, "Inteira", e().inteira, () => { Object.assign(e(), { inteira: !e().inteira, z: 1, x: 0, y: 0 }); pintarJa(); marcar(); pintarPainel(); }); b.setAttribute("aria-pressed", String(e().inteira)); r.append(b); }
      r.append(botao("", IC.girar, "Girar", false, () => { const a = e(); a.rot = (a.rot + 270) % 360; [a.x, a.y] = [a.y, -a.x]; medir(); marcar(); }), botao("", IC.espelhar, "Espelhar", e().esp, () => { const a = e(); a.esp = !a.esp; a.x = -a.x; a.ang = -a.ang; pintarJa(); marcar(); pintarPainel(); }));
      return [r, regua({ min: -45, max: 45, valor: e().ang, nome: "Endireitar", cls: "graus", txt: (v) => v + "°", ao: (v) => { e().ang = v; mexendo(); } })];
    },
    filtros() {
      const r = el("div", "hfe-rola"), b = f().base, p = b && tela(116, 116); if (p) { const k = Math.max(116 / b.width, 116 / b.height); p.getContext("2d").drawImage(b, (116 - b.width * k) / 2, (116 - b.height * k) / 2, b.width * k, b.height * k); }
      for (const x of FILTROS) { const c = botao("fi", null, x.nome, e().filtro === x.id, () => { if (e().filtro !== x.id) { e().filtro = x.id; e().forca = 100; } pintarJa(); marcar(); pintarPainel(); }); c.setAttribute("aria-pressed", String(e().filtro === x.id)); if (p) c.firstChild.style.backgroundImage = `url(${imagemFiltrada(p, x, { max: 116 }).toDataURL("image/jpeg", .75)})`; r.append(c); }
      const o = [r]; if (e().filtro !== "original") { const l = regua({ min: 0, max: 100, valor: e().forca, nome: "Força do filtro", zerar: 100, ao: (v) => { e().forca = v; } }); paraTodas(l, (a) => { a.filtro = e().filtro; a.forca = e().forca; }); o.push(l); } return o;
    },
    ajustar() {
      const r = el("div", "hfe-rola"), a = e(); r.append(botao("aj" + (a.auto ? " mexeu" : ""), svg(DES.auto), "Auto", false, () => { if (!f().base) return; a.auto = !a.auto; a.aj = a.auto ? automatico(f().base) : {}; pintarJa(); marcar(); pintarPainel(); }));
      for (const [k, nome] of AJUSTES) { const v = a.aj[k] || 0, b = botao("aj" + (v ? " mexeu" : ""), v ? el("b", null, String(v)) : svg(DES[k]), nome, ajuste === k, () => { ajuste = k; pintarPainel(); }); b.dataset.aj = k; b.setAttribute("aria-pressed", String(ajuste === k)); r.append(b); }
      const [, nome, min = -100] = AJUSTES.find((x) => x[0] === ajuste), l = regua({ min, max: 100, valor: a.aj[ajuste] || 0, nome, ao: (v) => { a.aj[ajuste] = v; a.auto = false; const b = r.querySelector(`[data-aj="${ajuste}"]`); b.classList.toggle("mexeu", !!v); b.firstChild.replaceChildren(); if (v) b.firstChild.append(el("b", null, String(v))); else b.firstChild.innerHTML = svg(DES[ajuste]); r.firstChild.classList.remove("mexeu"); } });
      paraTodas(l, (x) => { x.aj = { ...a.aj }; x.auto = a.auto; }); return [r, l];
    }
  };
  function paraTodas(l, fn) { if (fotos.length < 2) return; const b = el("button", "hfe-todas", "Em todas"); b.type = "button"; b.addEventListener("click", () => { fotos.forEach((x) => { if (x !== f()) fn(x.e); }); fotos.forEach(mini); b.textContent = "Feito"; setTimeout(() => { b.textContent = "Em todas"; }, 1200); }); l.append(b); }
  function pintarPainel() {
    const antes = painel.querySelector(".hfe-rola")?.scrollLeft || 0, mesma = painel.dataset.aba === aba, foco = mesma && painel.contains(document.activeElement) ? [...painel.querySelectorAll("button, input")].indexOf(document.activeElement) : -1;
    painel.replaceChildren(...PAINEL[aba]()); painel.dataset.aba = caixa.dataset.aba = aba; const r = painel.querySelector(".hfe-rola"); if (mesma) r.scrollLeft = antes; if (foco >= 0) painel.querySelectorAll("button, input")[foco]?.focus({ preventScroll: true });
    const on = r.querySelector(".on"), a = on?.getBoundingClientRect(), b = r.getBoundingClientRect(); if (a && (a.left < b.left || a.right > b.right)) r.scrollLeft += a.left - b.left - b.width / 2 + a.width / 2;
    fundo.querySelectorAll(".hfe-abas button").forEach((x) => { const s = x.dataset.aba === aba; x.classList.toggle("on", s); x.setAttribute("aria-selected", String(s)); });
  }

  // ---------- dedos ----------
  const dedos = new Map(); let dist = 0, z0 = 1, tMexe = 0, tOrig = 0, ultimo = 0; const guia = { v: S(".hfe-guia.v"), h: S(".hfe-guia.h") };
  function mexendo() { palco.classList.add("movendo"); clearTimeout(tMexe); tMexe = setTimeout(() => { if (!dedos.size) { palco.classList.remove("movendo"); pintar(); } }, 500); }
  function zoom(z, cx = W / 2, cy = H / 2) { // o ponto embaixo dos dedos fica parado
    const a = e(), de = a.z; a.z = Math.min(LIM_Z, Math.max(1, z)); const k = a.z / de, px = (cx - W / 2) / fw, py = (cy - H / 2) / fw; a.x = px - (px - a.x) * k; a.y = py - (py - a.y) * k; pintar(); miniLogo();
  }
  palco.addEventListener("pointerdown", (ev) => {
    if (ev.target.closest("button")) return; try { palco.setPointerCapture(ev.pointerId); } catch {} dedos.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (dedos.size === 2) { const [a, b] = [...dedos.values()]; dist = Math.hypot(a.x - b.x, a.y - b.y); z0 = e().z; clearTimeout(tOrig); original = false; }
    if (aba === "cortar" || dedos.size === 2) { palco.classList.add("movendo"); pintar(); } else if (dedos.size === 1) tOrig = setTimeout(() => { original = true; pintarJa(); }, 160);
  });
  palco.addEventListener("pointermove", (ev) => {
    const antes = dedos.get(ev.pointerId); if (!antes) return; dedos.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (dedos.size === 1 && aba === "cortar" && palco.classList.contains("movendo")) {
      const a = e(), b = f().base; if (!b) return; a.x += (ev.clientX - antes.x) / fw; a.y += (ev.clientY - antes.y) / fw; const q = prender(a, b.width, b.height, fw, fh);
      for (const [k, g, m] of [["x", "v", q.mx], ["y", "h", q.my]]) { const no = Math.abs(a[k] * fw) < 5; if (no) a[k] = 0; guia[g].classList.toggle("on", no && m > 1); } pintar(); miniLogo();
    } else if (dedos.size === 2 && dist) { const [a, b] = [...dedos.values()], r = palco.getBoundingClientRect(); zoom(z0 * Math.hypot(a.x - b.x, a.y - b.y) / dist, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top); }
  });
  const solta = (ev) => { if (!dedos.delete(ev.pointerId)) return; clearTimeout(tOrig); if (dedos.size < 2) dist = 0; if (dedos.size) return; palco.classList.remove("movendo"); guia.v.classList.remove("on"); guia.h.classList.remove("on"); original = false; pintar(); };
  palco.addEventListener("pointerup", solta); palco.addEventListener("pointercancel", solta);
  palco.addEventListener("click", (ev) => { if (aba !== "cortar" || ev.target.closest("button")) return; const t = ev.timeStamp; if (t - ultimo < 320) { const a = e(); if (a.z > 1.02) { a.z = 1; a.x = a.y = 0; pintar(); } else { const r = palco.getBoundingClientRect(); zoom(2, ev.clientX - r.left, ev.clientY - r.top); } ultimo = 0; } else ultimo = t; });
  palco.addEventListener("wheel", (ev) => { ev.preventDefault(); const r = palco.getBoundingClientRect(); mexendo(); zoom(e().z * (ev.deltaY < 0 ? 1.08 : 1 / 1.08), ev.clientX - r.left, ev.clientY - r.top); }, { passive: false });
  palco.addEventListener("contextmenu", (ev) => ev.preventDefault());

  // ---------- foto final ----------
  async function gerar(x) {
    const max = Math.min(4096, Math.max(2400, (op.larguraSaida || 1080) * Math.min(2.6, x.e.z * 1.3))), b = await abrirArquivo(x.arquivo, max), q = efeito(x.e), p = proporcao(), L = op.larguraSaida || 1080, c = tela(L, L / p), g = c.getContext("2d");
    g.fillStyle = "#000"; g.fillRect(0, 0, c.width, c.height); prender(x.e, b.width, b.height, c.width, c.height); desenhar(g, q.f ? imagemFiltrada(b, q.f, { max }) : b, x.e, c.width / 2, c.height / 2, c.width, c.height, { recorte: true, vin: q.vin });
    let k = op.qualidade || .82, d = c.toDataURL("image/jpeg", k), v = c; const lim = op.limiteBytes || Infinity; while (d.length > lim && k > .4) { k -= .08; d = c.toDataURL("image/jpeg", k); }
    if (d.length > lim) { v = tela(c.width * .7, c.height * .7); v.getContext("2d").drawImage(c, 0, 0, v.width, v.height); d = v.toDataURL("image/jpeg", .7); }
    return d;
  }

  const travado = document.body.style.overflow; document.body.appendChild(fundo); document.body.style.overflow = "hidden";
  return new Promise((resolve) => {
    let fim = false, gerando = false, inicio = "";
    const fechar = (r) => { if (fim) return; fim = true; removeEventListener("resize", medir); document.removeEventListener("keydown", teclas); clearTimeout(tMini); clearTimeout(tMexe); cancelAnimationFrame(pedido); document.body.style.overflow = travado; fotos.forEach((x) => { x.base = x.feita = null; }); fundo.remove(); resolve(r); };
    async function cancelar() {
      if (gerando) return; if (retrato() !== inicio) { const { confirmarHF } = await import("./confirmar.js?v=28"); if (!await confirmarHF({ titulo: "Descartar as edições?", texto: "O que você mudou nesta edição se perde.", ok: "Descartar", cancelar: "Continuar editando", icone: "lixo" })) return; } fechar(null);
    }
    async function concluir() {
      if (gerando) return; gerando = true; btOk.disabled = true; caixa.inert = true; const antes = btOk.textContent, r = [], l = [...fotos]; let ruins = 0;
      for (let i = 0; i < l.length; i++) { btOk.textContent = l.length > 1 ? `${i + 1} de ${l.length}` : "Um instante"; await new Promise((ok) => setTimeout(ok, 0)); try { r.push({ dataUrl: await gerar(l[i]), arquivo: l[i].arquivo, estado: { ...l[i].e, aj: { ...l[i].e.aj }, prop } }); } catch (x) { console.warn("[Editor de fotos]", x); ruins++; } }
      caixa.inert = false; btOk.disabled = false; btOk.textContent = antes; gerando = false; if (!r.length) { btOk.textContent = "Tentar de novo"; return; } r.ruins = ruins; fechar(r);
    }
    function teclas(ev) {
      if (document.querySelector(".hf-confirma-fundo")) return; if (ev.key === "Escape") { cancelar(); return; } if (ev.key === "Enter" && !ev.target.closest?.("button")) { concluir(); return; }
      if (document.activeElement !== palco) return; const p = { ArrowLeft: [-.02, 0], ArrowRight: [.02, 0], ArrowUp: [0, -.02], ArrowDown: [0, .02] }[ev.key]; if (p) { ev.preventDefault(); e().x += p[0]; e().y += p[1]; mexendo(); pintar(); miniLogo(); } else if (ev.key === "+" || ev.key === "=") { mexendo(); zoom(e().z * 1.1); } else if (ev.key === "-") { mexendo(); zoom(e().z / 1.1); }
    }
    document.addEventListener("keydown", teclas); addEventListener("resize", medir);
    fundo.addEventListener("click", (ev) => {
      const b = ev.target.closest("[data-acao], [data-aba]"); if (!b || b === caixa || gerando) return;
      if (b.dataset.acao === "cancelar") cancelar(); else if (b.dataset.acao === "ok") concluir(); else if (b.dataset.acao === "limpar") { f().e = novoEstado(); medir(); marcar(); pintarPainel(); } else if (b.closest(".hfe-abas")) { aba = b.dataset.aba; pintarPainel(); pintarJa(); }
    });
    montarTira(); titulo(); pintarPainel(); if (varias) requestAnimationFrame(() => mini(f())); requestAnimationFrame(() => { if (fim) return; inicio = retrato(); ir(n); btOk.focus({ preventScroll: true }); if (varias) (async () => { for (let i = 0; i < fotos.length && !fim; i++) { const x = fotos[i]; await abrir(i); soltar(); if (!x?.item) return; } })(); });
  });
}

/** Segurar (180 ms) e arrastar um item da fila muda a ordem dele em `lista`. antes() roda antes da troca e devolve o que fazer depois dela. */
export function ligarOrdem(it, fila, lista, x, aoMudar, antes) {
  let t = 0, leva = false, x0 = 0, y0 = 0, id = null; const b = it.firstElementChild;
  const parar = () => { clearTimeout(t); if (leva) { it.classList.remove("leva"); it.style.removeProperty("--dx"); it.style.removeProperty("--dy"); it._levou = true; setTimeout(() => { it._levou = false; }, 60); aoMudar(); } leva = false; id = null; };
  b.addEventListener("pointerdown", (ev) => { if (!ev.isPrimary || ev.button) return; x0 = ev.clientX; y0 = ev.clientY; id = ev.pointerId; t = setTimeout(() => { leva = true; try { b.setPointerCapture(id); } catch {} it.classList.add("leva"); try { navigator.vibrate?.(12); } catch {} }, 180); });
  b.addEventListener("pointermove", (ev) => {
    if (ev.pointerId !== id) return; if (!leva) { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > 8) { clearTimeout(t); id = null; } return; }
    const outro = [...fila.children].find((o) => { if (o === it || !o._ordem) return false; const r = o.getBoundingClientRect(); return ev.clientX > r.left && ev.clientX < r.right && ev.clientY > r.top - 20 && ev.clientY < r.bottom + 20; });
    if (outro) { const de = lista.indexOf(x), para = lista.indexOf(outro._ordem), r1 = it.getBoundingClientRect(), dep = antes?.(); lista.splice(de, 1); lista.splice(para, 0, x); if (para > de) outro.after(it); else outro.before(it); dep?.(); const r2 = it.getBoundingClientRect(); x0 += r2.left - r1.left; y0 += r2.top - r1.top; }
    it.style.setProperty("--dx", ev.clientX - x0 + "px"); it.style.setProperty("--dy", ev.clientY - y0 + "px");
  });
  b.addEventListener("pointerup", parar); b.addEventListener("pointercancel", parar); b.addEventListener("touchmove", (ev) => { if (leva) ev.preventDefault(); }, { passive: false }); b.addEventListener("contextmenu", (ev) => ev.preventDefault());
  it._ordem = x;
}

/** Converte um data URL em Blob (para enviar ao Storage). */
export function dataUrlParaBlob(dataUrl) {
  const [cab, dados] = dataUrl.split(","), tipo = (cab.match(/data:([^;]+)/) || [])[1] || "image/jpeg", bin = atob(dados), bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: tipo });
}
