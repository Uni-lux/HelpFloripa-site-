// =====================================================
// Lista de notificações (painel do sino e notificacoes.html), refeita em 27/12/2026 no estilo da rede:
// - abas em texto: Tudo · Não lidas · Publicações · Seguidores · Social · Negócios · Enquetes · Suporte (só as que têm algo);
// - uma linha por aviso: foto, "Ana e Bruno curtiram a sua publicação 2 h", prévia curta e, à direita, a miniatura ou UM botão
//   (Seguir, Responder, Renovar). Tocar na linha abre; segurar (ou o ⋯, no computador) marca como lida, remove ou silencia;
// - "Pedidos" do social em cima, com Aceitar/Recusar; depois Novas / Hoje / Ontem... (avisos-agrupar.js);
// - "O que aparece aqui": uma chave por categoria, vale na hora (`usuarios.prefNotif`; sem regra nova).
// Lidas e removidas uma a uma ficam no aparelho (`hf-notif-<uid>`).
// Quem usa entrega os itens já montados e os ganchos. Sem dependência do rede.js.
// =====================================================
import { fotoSegura } from "./seguranca.js?v=8";
import { seloOficial, SUPORTE } from "./avisos-equipe.js?v=3";
import { agrupar, secoes, nomesDoGrupo, nomeCurto, textoDoGrupo } from "./avisos-agrupar.js?v=3";

const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const botao = (c, x) => { const b = el("button", c, x); b.type = "button"; return b; };
const iniciais = (n) => { const p = String(n || "?").trim().split(/\s+/); return ((p[0]?.[0] || "?") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase(); };

const ICONES = {
  checks: '<path d="M2.5 12.5l4 4L15 8M9.5 16.5l1 1L21.5 7"/>',
  config: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
  mais: '<circle cx="5.5" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="18.5" cy="12" r="1.4" fill="currentColor"/>',
  fechar: '<path d="M6 6l12 12M18 6L6 18"/>',
  pessoa: '<circle cx="10" cy="8.5" r="3.8"/><path d="M3.5 20c1-3.4 3.6-5.3 6.5-5.3s5.5 1.9 6.5 5.3M18.5 8v6M15.5 11h6"/>',
  republicar: '<path d="M17 3.5l3 3-3 3"/><path d="M4 11.5v-1a4 4 0 014-4h12"/><path d="M7 20.5l-3-3 3-3"/><path d="M20 12.5v1a4 4 0 01-4 4H4"/>',
  curtir: '<path d="M12 20.500S3.500 15.700 3.500 9.500A4.800 4.800 0 0 1 12 6.400a4.800 4.800 0 0 1 8.500 3.100c0 6.200-8.500 11-8.500 11z"/>',
  estrela: '<path d="M12 3.8l2.5 5.2 5.7.8-4.1 4 1 5.6L12 16.7l-5.1 2.7 1-5.6-4.1-4 5.7-.8z"/>',
  chat: '<path d="M20.5 11.6c0 4.3-3.8 7.6-8.5 7.6-1.2 0-2.3-.2-3.3-.6L4 20l1.2-3.6c-1.1-1.3-1.7-3-1.7-4.8C3.5 7.4 7.3 4 12 4s8.5 3.4 8.5 7.6z"/>',
  fio: '<path d="M3 15c3-6 6 4 9-2s6 4 9-2"/><circle cx="12" cy="13" r="1.6" fill="currentColor"/>',
  alerta: '<path d="M12 4l9 16H3z"/><path d="M12 10v4.5M12 17.5h.01"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  suporte: '<path d="M4.5 13v-1.5a7.5 7.5 0 0115 0V13"/><rect x="3.5" y="13" width="4" height="6" rx="1.5"/><rect x="16.5" y="13" width="4" height="6" rx="1.5"/><path d="M18.5 19c0 1.4-1.6 2-4 2h-1.5"/>',
  enquete: '<rect x="4" y="5" width="16" height="3.5" rx="1.75"/><rect x="4" y="10.25" width="11" height="3.5" rx="1.75"/><rect x="4" y="15.5" width="7" height="3.5" rx="1.75"/>',
  megafone: '<path d="M4 10v4h3l6 4V6L7 10H4z"/><path d="M16.5 9a4 4 0 010 6M19 6.5a7.5 7.5 0 010 11"/>',
  selo: '<path d="M12 3l2.4 1.8 3-.2.9 2.9 2.4 1.8-1 2.8 1 2.8-2.4 1.8-.9 2.9-3-.2L12 21l-2.4-1.8-3 .2-.9-2.9-2.4-1.8 1-2.8-1-2.8 2.4-1.8.9-2.9 3 .2z"/><path d="M9 12l2 2 4-4"/>',
  olhoOff: '<path d="M3 3l18 18M10.6 6.2A9.6 9.6 0 0112 6c5.5 0 9 6 9 6a15.4 15.4 0 01-2.7 3.4M6.5 7.6A15.4 15.4 0 003 12s3.5 6 9 6a8.6 8.6 0 004.3-1.2"/><path d="M9.9 9.9a3 3 0 004.2 4.2"/>',
  raio: '<path d="M13 2.5L4.5 13.5H11l-1 8 8.5-11H12z"/>',
  lixo: '<path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>',
  lida: '<circle cx="12" cy="12" r="8.5"/><path d="M8 12.5l2.7 2.7L16 10"/>',
  voltar: '<path d="M15 5l-7 7 7 7"/>',
  celular: '<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
};

export function svg(nome, cls = "") {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true");
  s.setAttribute("fill", "none"); s.setAttribute("stroke", "currentColor"); s.setAttribute("stroke-width", "2");
  s.setAttribute("stroke-linecap", "round"); s.setAttribute("stroke-linejoin", "round");
  if (cls) s.setAttribute("class", cls);
  s.innerHTML = ICONES[nome] || "";
  return s;
}

// Tipo de aviso → ícone (no canto da foto) e categoria (aba e preferência)
const TIPOS = {
  seguidor: ["pessoa", "seguidores"], social: ["fio", "social"],
  curtida: ["curtir", "publicacoes"], comentario: ["chat", "publicacoes"], resposta: ["chat", "publicacoes"], marcacao: ["pessoa", "publicacoes"], republicacao: ["republicar", "publicacoes"], flash: ["raio", "publicacoes"],
  enquete: ["enquete", "enquetes"],
  avaliacao: ["estrela", "negocios"], reclamacao: ["alerta", "negocios"], "reclamacao-resp": ["chat", "negocios"], "reclamacao-ok": ["check", "negocios"], plano: ["selo", "negocios"],
  suporte: ["suporte", "suporte"], aviso: ["megafone", "suporte"]
};
// Mensagens não entram no sino desde 02/11/2026: ficam com o número no ícone do Mensagens.
export const CATEGORIAS = [["publicacoes", "Publicações"], ["seguidores", "Seguidores"], ["social", "Social"], ["negocios", "Negócios"], ["enquetes", "Enquetes"], ["suporte", "Suporte"]];
const nomeCat = (c) => CATEGORIAS.find((x) => x[0] === c)?.[1] || "";
export const categoriaDe = (tipo) => TIPOS[tipo]?.[1] || "publicacoes";
// Preferência: tudo ligado, a não ser o que a pessoa desligou ({ categoria: false }). Suporte são avisos oficiais: não se desliga.
export const categoriaLigada = (prefs, cat) => cat === "suporte" || !prefs || prefs[cat] !== false;

function tempo(t) {
  if (!t) return "";
  const s = Math.max(0, (Date.now() - t) / 1000);
  if (s < 60) return "agora";
  if (s < 3600) return `${Math.floor(s / 60)} min`;
  if (s < 86400) return `${Math.floor(s / 3600)} h`;
  if (s < 604800) return `${Math.floor(s / 86400)} d`;
  return new Date(t).toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }).replace(".", "");
}

// ---------- visual ----------
const CSS = `
.nt2 { color: var(--text, #eaf0f3); }
.nt2-abas { display: flex; gap: 2px; padding: 0 8px; overflow-x: auto; scrollbar-width: none; border-bottom: 1px solid var(--line, #213038); }
.nt2-abas::-webkit-scrollbar { display: none; }
.nt2-abas button { flex: none; position: relative; min-height: 44px; padding: 0 9px; border: 0; background: none; color: var(--muted, #8c9ca7); font: inherit; font-size: 15px; font-weight: 650; letter-spacing: -.01em; white-space: nowrap; cursor: pointer; }
.nt2-abas button[aria-selected="true"] { color: var(--text, #eaf0f3); font-weight: 800; }
.nt2-abas button[aria-selected="true"]::after { content: ""; position: absolute; left: 50%; bottom: 4px; width: 24px; height: 2.5px; margin-left: -12px; border-radius: 2px; background: var(--text, #eaf0f3); }
.nt2-sec { margin: 0; padding: 16px 14px 6px; font-size: 13px; font-weight: 700; color: var(--muted, #8c9ca7); }
.nt2-lista > .nt2-sec:first-child { padding-top: 14px; }
.nt2-item { position: relative; display: grid; grid-template-columns: 46px minmax(0, 1fr) auto; gap: 12px; align-items: center; padding: 9px 14px 9px 18px; cursor: pointer; -webkit-touch-callout: none; }
.nt2-item:focus-visible { outline: 2px solid var(--accent, #00adee); outline-offset: -2px; border-radius: 12px; }
.nt2-ponto { position: absolute; left: 6px; top: 32px; width: 7px; height: 7px; margin-top: -3.5px; border-radius: 50%; background: var(--accent, #00adee); }
.nt2-av { position: relative; width: 46px; height: 46px; align-self: start; }
.nt2-av .f { width: 46px; height: 46px; border-radius: 50%; overflow: hidden; display: grid; place-items: center; font-weight: 800; font-size: 15px; color: #fff; background: linear-gradient(135deg, #0a3140, #00adee); }
.nt2-av .f img { width: 100%; height: 100%; object-fit: cover; }
.nt2-av .f.neutra { color: var(--text, #eaf0f3); background: var(--panel-2, #151f25); }
.nt2-av .f svg { width: 21px; height: 21px; }
.nt2-av.duplo .f { position: absolute; width: 33px; height: 33px; font-size: 11px; }
.nt2-av.duplo .f:first-child { top: 0; left: 0; }
.nt2-av.duplo .f:nth-child(2) { right: 0; bottom: 0; box-shadow: 0 0 0 2px var(--nt-f, var(--bg, #000)); }
.nt2-av .t { position: absolute; right: -4px; bottom: -3px; width: 20px; height: 20px; border-radius: 50%; display: grid; place-items: center; color: var(--text, #eaf0f3); background: var(--panel-2, #151f25); box-shadow: 0 0 0 2px var(--nt-f, var(--bg, #000)); }
.nt2-av .t svg { width: 11.5px; height: 11.5px; }
.nt2-av.duplo .t { right: auto; left: -3px; }
.nt2-tx { min-width: 0; }
.nt2-frase { font-size: 14.5px; line-height: 1.35; overflow-wrap: anywhere; }
.nt2-frase b { font-weight: 750; }
.nt2-frase .q { color: var(--muted, #8c9ca7); font-size: 13px; white-space: nowrap; }
.nt2-prev { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; margin-top: 2px; font-size: 13.5px; line-height: 1.35; color: var(--muted, #8c9ca7); overflow-wrap: anywhere; }
.nt2-duas { display: flex; gap: 8px; margin-top: 8px; }
.nt2-bt, .nt2 .nt2-bt.btn { flex: none; min-height: 34px; padding: 0 14px; border: 1px solid var(--line, #213038); border-radius: 10px; font: inherit; font-size: 13.5px; font-weight: 750; white-space: nowrap; cursor: pointer; background: transparent; color: var(--text, #eaf0f3); box-shadow: none; }
.nt2-bt.pri, .nt2 .nt2-bt.btn.pri { background: var(--text, #eaf0f3); border-color: var(--text, #eaf0f3); color: var(--bg, #000); }
.nt2-bt:disabled { opacity: .5; cursor: default; }
.nt2-lado { display: flex; align-items: center; gap: 4px; }
.nt2-mini { width: 46px; height: 46px; border-radius: 8px; object-fit: cover; background: var(--panel-2, #151f25); }
.nt2-mini.tx { display: block; padding: 5px; font-size: 8px; line-height: 1.2; color: var(--muted, #8c9ca7); overflow: hidden; border: 1px solid var(--line, #213038); box-sizing: border-box; }
.nt2-mais { width: 34px; height: 34px; border-radius: 50%; border: 0; background: transparent; color: var(--muted, #8c9ca7); place-items: center; cursor: pointer; display: none; }
.nt2-mais svg { width: 18px; height: 18px; }
@media (hover: hover) and (pointer: fine) {
  .nt2-abas button:hover { color: var(--text, #eaf0f3); }
  .nt2-item { border-radius: 12px; } .nt2-item:hover { background: var(--hover, #19252c); }
  .nt2-mais { display: grid; opacity: 0; } .nt2-item:hover .nt2-mais, .nt2-item:focus-within .nt2-mais { opacity: 1; } .nt2-mais:hover { color: var(--text, #eaf0f3); }
}
.nt2-todos { display: block; width: 100%; min-height: 44px; border: 0; background: none; color: var(--muted, #8c9ca7); font: inherit; font-size: 13.5px; font-weight: 650; cursor: pointer; }
.nt2-vazio { display: grid; justify-items: center; gap: 4px; text-align: center; padding: 72px 24px; font-size: 14px; color: var(--muted, #8c9ca7); }
.nt2-vazio strong { color: var(--text, #eaf0f3); font-size: 16px; }
.nt2-vazio button { margin-top: 12px; }
.nt2-esq { display: flex; gap: 12px; align-items: center; padding: 9px 14px 9px 18px; }
.nt2-esq i { display: block; height: 10px; border-radius: 6px; background: var(--panel-2, #151f25); }
.nt2-esq i:first-child { width: 46px; height: 46px; border-radius: 50%; flex: none; }
.nt2-esq div { flex: 1; display: grid; gap: 8px; }
/* folha (o que aparece, pessoas, opções) */
.nt2-fundo { position: fixed; inset: 0; z-index: 9700; display: grid; place-items: end center; background: rgba(0, 0, 0, .55); }
.nt2-folha { box-sizing: border-box; width: min(480px, 100%); max-height: 85vh; overflow-y: auto; padding: 8px 8px calc(14px + var(--sab, env(safe-area-inset-bottom, 0px))); border-radius: 20px 20px 0 0; background: var(--panel, #0f161b); color: var(--text, #eaf0f3); }
@media (min-width: 700px) { .nt2-fundo { place-items: center; } .nt2-folha { border-radius: 20px; } }
.nt2-folha-topo { display: flex; align-items: center; justify-content: space-between; min-height: 48px; padding-left: 10px; font-size: 17px; }
.nt2-x { width: 44px; height: 44px; border: 0; background: none; color: inherit; display: grid; place-items: center; cursor: pointer; }
.nt2-x svg { width: 20px; height: 20px; }
.nt2-op { box-sizing: border-box; display: flex; align-items: center; gap: 14px; width: 100%; min-height: 50px; padding: 4px 10px; border: 0; border-radius: 12px; background: none; color: inherit; font: inherit; font-size: 15px; text-align: left; cursor: pointer; }
.nt2-op > span { flex: 1; min-width: 0; }
.nt2-op > svg { width: 20px; height: 20px; flex: none; color: var(--muted, #8c9ca7); }
.nt2-op.perigo, .nt2-op.perigo > svg { color: #e5484d; }
.nt2-op .nt2-av, .nt2-op .nt2-av .f { width: 42px; height: 42px; align-self: center; flex: none; }
.nt2-nota { margin: 6px 10px 4px; font-size: 13px; color: var(--muted, #8c9ca7); }
.nt2-sw { position: relative; width: 46px; height: 28px; flex-shrink: 0; border: 0; border-radius: 999px; background: var(--line, #213038); cursor: pointer; transition: background .2s; }
.nt2-sw::after { content: ""; position: absolute; top: 3px; left: 3px; width: 22px; height: 22px; border-radius: 50%; background: #fff; transition: transform .2s; }
.nt2-sw[aria-checked="true"] { background: var(--accent, #00adee); }
.nt2-sw[aria-checked="true"]::after { transform: translateX(18px); }
.nt2-toast { position: fixed; left: 50%; bottom: calc(24px + var(--sab, env(safe-area-inset-bottom, 0px))); transform: translateX(-50%); z-index: 9900; width: max-content; max-width: 90vw; padding: 11px 16px; border-radius: 12px; font-weight: 700; font-size: 13.5px; background: var(--text, #eaf0f3); color: var(--bg, #000); }
`;
function css() { if (document.getElementById("nt2Css")) return; const s = document.createElement("style"); s.id = "nt2Css"; s.textContent = CSS; document.head.appendChild(s); }
export function toastNt(t, aoTocar) {
  css(); document.querySelectorAll(".nt2-toast").forEach((x) => x.remove());
  const d = el("div", "nt2-toast", t); d.setAttribute("role", "status"); if (aoTocar) d.addEventListener("click", () => { d.remove(); aoTocar(); });
  document.body.appendChild(d); setTimeout(() => d.remove(), 4000);
}
export function esqueletoNt(raiz, n = 8) {
  css(); raiz.replaceChildren(...Array.from({ length: n }, () => { const e = el("div", "nt2-esq"), b = el("div"), a = el("i"), c = el("i"); a.style.width = "82%"; c.style.width = "40%"; b.append(a, c); e.append(el("i"), b); return e; }));
}
// Folha de baixo (no computador, no meio). A classe vt-local-fundo liga o "voltar" do celular (voltar.js).
function folha(titulo) {
  css();
  const fundo = el("div", "nt2-fundo vt-local-fundo"), cx = el("div", "nt2-folha"), topo = el("div", "nt2-folha-topo"), x = botao("nt2-x"), antes = document.activeElement;
  cx.setAttribute("role", "dialog"); cx.setAttribute("aria-modal", "true"); cx.setAttribute("aria-label", titulo);
  x.setAttribute("aria-label", "Fechar"); x.dataset.fechar = ""; x.appendChild(svg("fechar"));
  topo.append(el("strong", null, titulo), x); cx.appendChild(topo); fundo.appendChild(cx);
  const tecla = (e) => { if (e.key === "Escape") { e.stopPropagation(); e.preventDefault(); fechar(); } };
  const fechar = () => { fundo.remove(); document.removeEventListener("keydown", tecla, true); antes?.focus?.({ preventScroll: true }); };
  document.addEventListener("keydown", tecla, true);
  fundo.addEventListener("click", (e) => { if (e.target === fundo) fechar(); }); x.addEventListener("click", fechar);
  document.body.appendChild(fundo); setTimeout(() => x.focus({ preventScroll: true }), 30);
  return { cx, fechar };
}
/** Menu de opções: [{ rotulo, ic, fn, perigo }]. A página usa o dela (abrirOpcoes, que no app é o menu dele). */
export function menuNt(titulo, ops) {
  const f = folha(titulo);
  ops.filter(Boolean).forEach((o) => { const b = botao("nt2-op" + (o.perigo ? " perigo" : "")); b.append(svg(o.ic), el("span", null, o.rotulo)); b.addEventListener("click", () => { f.fechar(); o.fn(); }); f.cx.appendChild(b); });
}

// Segurou e as opções abriram embaixo do dedo: o clique de soltar cairia nelas (fechava na hora).
function engolirClique() {
  const nada = (e) => { e.preventDefault(); e.stopImmediatePropagation(); }, fim = () => setTimeout(() => removeEventListener("click", nada, true), 350);
  addEventListener("click", nada, true); addEventListener("pointerup", fim, { once: true, capture: true }); addEventListener("pointercancel", fim, { once: true, capture: true });
}

// ---------- lidas e removidas (no aparelho) ----------
function estadoLocal(uid) {
  const chave = "hf-notif-" + uid;
  let e = { lidos: [], ocultos: [], naoLidos: [] };
  try { e = { ...e, ...JSON.parse(localStorage.getItem(chave) || "{}") }; } catch {}
  const conj = { lidos: new Set(e.lidos), ocultos: new Set(e.ocultos), naoLidos: new Set(e.naoLidos) };
  conj.gravar = () => { try { localStorage.setItem(chave, JSON.stringify({ lidos: [...conj.lidos].slice(-400), ocultos: [...conj.ocultos].slice(-400), naoLidos: [...conj.naoLidos].slice(-100) })); } catch {} };
  return conj;
}
// O mesmo chamado pode ter outra resposta e o plano avisa em 7, 3 e 1 dia: cada vez é um aviso novo, mesmo que o anterior tenha sido lido.
const chaveDe = (i) => (i.tipo === "suporte" || i.tipo === "plano" ? `${i.id}:${i.quando}` : i.id);

// ---------- a lista ----------
// ganchos: { abrir(i), botaoSeguir(uid)?, responderVinculo(i, aceitar)?, salvarPrefs(prefs)?, marcarTodasVistas()?, miniatura(i)?, perfis(ids)?, menu(titulo, ops)?, toast(t, fn)?, irAvisosCelular()? }
// abas: elemento da fila de abas (a página tem a dela, presa embaixo do topo; no painel ela é criada aqui)
export function criarLista({ raiz, abas = null, uid, ganchos = {} }) {
  css();
  const loc = estadoLocal(uid), perfisAtuais = new Map(), avisar = ganchos.toast || toastNt, menu = ganchos.menu || menuNt;
  // Troca nome/foto guardados no aviso pelos atuais do perfil; devolve true se mudou alguma coisa.
  const atuais = (lista) => {
    let mudou = false;
    lista.forEach((i) => {
      const p = i.uid && !i.oficial ? perfisAtuais.get(i.uid) : null;
      if (!p) return;
      if (p.nome && p.nome !== i.nome && !i.souAutor) { i.nome = p.nome; mudou = true; } // "Sua enquete terminou": o nome fica "Sua enquete"
      if (p.fotoPerfil && p.fotoPerfil !== i.foto) { i.foto = p.fotoPerfil; mudou = true; }
    });
    return mudou;
  };
  let itens = [], vistoAntes = 0, prefs = {}, cat = "tudo", limite = 60, todosPedidos = false;
  const wrap = el("div", "nt2"), lista = el("div", "nt2-lista");
  if (!abas) { abas = el("div", "nt2-abas"); wrap.appendChild(abas); }
  abas.setAttribute("role", "tablist"); abas.setAttribute("aria-label", "Notificações");
  wrap.appendChild(lista); raiz.replaceChildren(wrap);

  const ehNova = (i) => { const k = chaveDe(i); return !loc.lidos.has(k) && (loc.naoLidos.has(k) || i.quando > vistoAntes || !!i.pendente || !!i.naoLida); };
  const visivel = (i) => !loc.ocultos.has(chaveDe(i)) && categoriaLigada(prefs, categoriaDe(i.tipo));

  function pintarAbas(vis, naoLidas) {
    const tem = new Set(vis.map((i) => categoriaDe(i.tipo)));
    const l = [["tudo", "Tudo"], ...(naoLidas || cat === "novas" ? [["novas", "Não lidas"]] : []), ...CATEGORIAS.filter(([k]) => tem.has(k) || cat === k)];
    const jaTem = [...abas.children].map((b) => b.dataset.cat).join() === l.map((x) => x[0]).join();
    if (!jaTem) abas.replaceChildren(...l.map(([k, r]) => { const b = botao(null); b.dataset.cat = k; b.setAttribute("role", "tab"); b.appendChild(el("span", null, r)); b.addEventListener("click", () => trocar(k)); return b; }));
    for (const b of abas.children) b.setAttribute("aria-selected", String(b.dataset.cat === cat));
  }
  function trocar(k) {
    if (k === cat) return; cat = k; limite = 60; pintar(); ganchos.aoTrocar?.();
    const b = [...abas.children].find((x) => x.dataset.cat === k); if (b) abas.scrollTo({ left: b.offsetLeft - (abas.clientWidth - b.offsetWidth) / 2, behavior: "smooth" });
  }

  function foto(i) {
    const f = el("div", "f"), u = i.oficial ? SUPORTE.foto : fotoSegura(i.foto);
    if (u) { const img = document.createElement("img"); img.src = u; img.alt = ""; img.loading = "lazy"; img.onerror = () => { f.textContent = iniciais(i.nome); }; f.appendChild(img); } else f.textContent = iniciais(i.nome);
    return f;
  }
  function avatar(i, comTipo = true) {
    const w = el("div", "nt2-av" + (i.grupo ? " duplo" : "")), ic = TIPOS[i.tipo]?.[0] || "chat";
    if (i.grupo) w.append(foto(i.grupo[1]), foto(i.grupo[0]));
    else if (i.tipo === "plano" || i.souAutor) { const f = el("div", "f neutra"); f.appendChild(svg(ic)); w.appendChild(f); return w; }
    else w.appendChild(foto(i));
    if (comTipo && !i.oficial) { const t = el("span", "t"); t.appendChild(svg(ic)); w.appendChild(t); }
    return w;
  }
  const abrir = (i) => { marcar(i, true); if (i.grupo && i.tipo === "seguidor") pessoas(i); else ganchos.abrir(i); };
  // UM botão, só quando falta a pessoa fazer algo (o resto é tocar na linha).
  function acao(i) {
    if (i.tipo === "seguidor" && !i.grupo) { const b = ganchos.botaoSeguir?.(i.uid); if (b) { b.classList.add("nt2-bt"); b.addEventListener("click", (e) => e.stopPropagation()); } return b || null; }
    const rot = i.tipo === "reclamacao" && !i.respondida ? "Responder" : i.tipo === "plano" ? "Renovar" : "";
    if (!rot) return null;
    const b = botao("nt2-bt", rot); b.addEventListener("click", (e) => { e.stopPropagation(); abrir(i); }); return b;
  }
  function linha(i) {
    const nova = ehNova(i), d = el("div", "nt2-item" + (nova ? " nova" : "")), texto = i.grupo ? textoDoGrupo(i) : i.texto || "";
    d.tabIndex = 0; d.setAttribute("role", "button");
    if (nova) d.appendChild(el("span", "nt2-ponto"));
    const tx = el("div", "nt2-tx"), frase = el("div", "nt2-frase"), nome = el("b", null, nomesDoGrupo(i)), resp = i.tipo === "reclamacao" && i.respondida;
    if (i.oficial) nome.appendChild(seloOficial());
    frase.append(nome, ` ${texto} `, el("span", "q", i.tipo === "plano" ? "" : tempo(i.quando) + (resp ? " · respondida" : "")));
    tx.appendChild(frase);
    if (i.detalhe) { const pv = el("div", "nt2-prev", i.detalhe); pv.title = i.detalhe; tx.appendChild(pv); }
    if (i.tipo === "social" && i.pendente && ganchos.responderVinculo) {
      const duas = el("div", "nt2-duas"), sim = botao("nt2-bt pri", "Aceitar"), nao = botao("nt2-bt", "Recusar"), quem = nomeCurto(i.nome);
      sim.setAttribute("aria-label", `Aceitar ${quem}`); nao.setAttribute("aria-label", `Recusar ${quem}`);
      const responder = (v) => async (e) => { e.stopPropagation(); sim.disabled = nao.disabled = true; try { await ganchos.responderVinculo(i, v); } finally { sim.disabled = nao.disabled = false; } };
      sim.addEventListener("click", responder(true)); nao.addEventListener("click", responder(false)); duas.append(sim, nao); tx.appendChild(duas);
    }
    const lado = el("div", "nt2-lado"), mais = botao("nt2-mais"), opcoes = () => menuItem(i);
    mais.setAttribute("aria-label", "Opções desta notificação"); mais.appendChild(svg("mais")); mais.addEventListener("click", (e) => { e.stopPropagation(); opcoes(); });
    lado.appendChild(mais);
    const poeMini = (m) => {
      if (m?.foto) { const img = document.createElement("img"); img.className = "nt2-mini"; img.src = m.foto; img.alt = ""; img.loading = "lazy"; lado.appendChild(img); }
      else if (m?.texto) lado.appendChild(el("span", "nt2-mini tx", String(m.texto).slice(0, 60)));
    };
    if (i.mini) poeMini(i.mini);
    else if (i.postId && ganchos.miniatura) ganchos.miniatura(i).then((m) => { i.mini = m; poeMini(m); }).catch(() => {});
    const ac = acao(i); if (ac) lado.appendChild(ac);
    d.append(avatar(i), tx, lado);
    d.setAttribute("aria-label", `${nomesDoGrupo(i)} ${texto}, ${tempo(i.quando)}${nova ? ", não lida" : ""}`);
    // Tocar abre; segurar (ou o botão direito) mostra as opções.
    let segura = 0, segurou = false, x0 = 0, y0 = 0; const solta = () => { clearTimeout(segura); segura = 0; };
    d._hfSegurar = opcoes;
    d.addEventListener("pointerdown", (e) => { segurou = false; if (e.pointerType === "mouse" || e.target.closest("button")) return; x0 = e.clientX; y0 = e.clientY; solta(); segura = setTimeout(() => { segurou = true; engolirClique(); navigator.vibrate?.(12); opcoes(); }, 480); });
    d.addEventListener("pointermove", (e) => { if (segura && Math.hypot(e.clientX - x0, e.clientY - y0) > 10) solta(); });
    for (const t of ["pointerup", "pointercancel", "pointerleave"]) d.addEventListener(t, solta);
    d.addEventListener("contextmenu", (e) => { e.preventDefault(); if (!segurou && !segura) opcoes(); });
    d.addEventListener("click", (e) => { if (segurou) { segurou = false; return; } if (!e.target.closest("button")) { abrir(i); tirarPonto(d); } });
    d.addEventListener("keydown", (e) => { if (e.target === d && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); abrir(i); tirarPonto(d); } });
    return d;
  }
  const tirarPonto = (d) => { if (!d.isConnected || !d.classList.contains("nova")) return; d.classList.remove("nova"); d.querySelector(".nt2-ponto")?.remove(); };
  function marcar(i, sim) {
    (i.grupo || [i]).map(chaveDe).forEach((k) => { if (sim) { loc.lidos.add(k); loc.naoLidos.delete(k); } else { loc.lidos.delete(k); loc.naoLidos.add(k); } });
    loc.gravar(); ganchos.aoMarcar?.();
  }
  function menuItem(i) {
    const nova = ehNova(i), c = categoriaDe(i.tipo);
    menu(nomesDoGrupo(i), [
      { rotulo: nova ? "Marcar como lida" : "Marcar como não lida", ic: "lida", icone: "check", fn: () => { marcar(i, nova); pintar(); } },
      c !== "suporte" && ganchos.salvarPrefs && { rotulo: `Não mostrar ${nomeCat(c)}`, ic: "olhoOff", icone: "olho-off", fn: () => ligar(c, false) },
      { rotulo: "Remover", ic: "lixo", icone: "lixo", perigo: true, fn: () => {
        const ks = (i.grupo || [i]).map(chaveDe); ks.forEach((k) => loc.ocultos.add(k)); loc.gravar(); pintar(); ganchos.aoMarcar?.();
        avisar("Removida. Toque para desfazer.", () => { ks.forEach((k) => loc.ocultos.delete(k)); loc.gravar(); pintar(); ganchos.aoMarcar?.(); });
      } }
    ]);
  }
  // Liga/desliga uma categoria: vale na hora; se não gravar, volta.
  async function ligar(c, sim) {
    const antes = prefs, p = { ...prefs }; if (sim) delete p[c]; else p[c] = false;
    prefs = p; if (!sim && cat === c) cat = "tudo"; pintar();
    try { await ganchos.salvarPrefs?.(p); if (!sim) avisar(`${nomeCat(c)} não aparece mais aqui. Toque para desfazer.`, () => ligar(c, true)); return true; }
    catch { prefs = antes; pintar(); avisar("Não foi possível salvar. Confira a internet."); return false; }
  }
  function preferencias() {
    const f = folha("O que aparece aqui");
    CATEGORIAS.filter(([k]) => k !== "suporte").forEach(([k, r]) => {
      const o = el("label", "nt2-op"), sw = botao("nt2-sw"); sw.setAttribute("role", "switch"); sw.setAttribute("aria-label", r);
      const por = () => sw.setAttribute("aria-checked", String(categoriaLigada(prefs, k))); por();
      sw.addEventListener("click", async () => { const v = !categoriaLigada(prefs, k); sw.setAttribute("aria-checked", String(v)); sw.disabled = true; await ligar(k, v); sw.disabled = false; por(); });
      o.append(el("span", null, r), sw); f.cx.appendChild(o);
    });
    f.cx.appendChild(el("p", "nt2-nota", "Suporte e avisos da equipe aparecem sempre."));
    if (ganchos.irAvisosCelular) { const b = botao("nt2-op"); b.append(svg("celular"), el("span", null, "Avisos no celular")); b.addEventListener("click", () => { f.fechar(); ganchos.irAvisosCelular(); }); f.cx.appendChild(b); }
  }
  // "Ana, Bruno e mais 3 começaram a seguir você": a lista delas.
  function pessoas(i) {
    const f = folha("Novos seguidores");
    i.grupo.forEach((p) => {
      const o = el("div", "nt2-op"), b = ganchos.botaoSeguir?.(p.uid), ir = () => { f.fechar(); ganchos.abrir({ ...p, grupo: undefined }); }; o.tabIndex = 0; o.setAttribute("role", "button");
      o.append(avatar({ ...p, grupo: undefined }, false), el("span", null, nomeCurto(p.nome))); if (b) { b.classList.add("nt2-bt"); o.appendChild(b); }
      o.addEventListener("click", (e) => { if (!e.target.closest("button")) ir(); }); o.addEventListener("keydown", (e) => { if (e.target === o && e.key === "Enter") ir(); }); f.cx.appendChild(o);
    });
    f.cx.classList.add("nt2");
  }
  function lerTudo() {
    itens.forEach((i) => { loc.lidos.add(chaveDe(i)); loc.naoLidos.delete(chaveDe(i)); });
    loc.gravar(); vistoAntes = Date.now(); if (cat === "novas") cat = "tudo"; ganchos.marcarTodasVistas?.(); pintar(); avisar("Tudo marcado como lido");
  }
  function vazio(titulo, texto) { const v = el("div", "nt2-vazio"); v.append(el("strong", null, titulo), el("span", null, texto)); return v; }

  function pintar() {
    const vis = itens.filter(visivel), novas = vis.filter(ehNova);
    pintarAbas(vis, novas.length);
    const l = cat === "tudo" ? vis : cat === "novas" ? novas : vis.filter((i) => categoriaDe(i.tipo) === cat), fora = [];
    const pedidos = l.filter((i) => i.tipo === "social" && i.pendente);
    if (pedidos.length) {
      fora.push(el("h2", "nt2-sec", pedidos.length > 1 ? `Pedidos · ${pedidos.length}` : "Pedido"));
      const n = todosPedidos || pedidos.length < 4 ? pedidos.length : 2;
      pedidos.slice(0, n).forEach((i) => fora.push(linha(i)));
      if (n < pedidos.length) { const b = botao("nt2-todos", `Ver os ${pedidos.length} pedidos`); b.addEventListener("click", () => { todosPedidos = true; pintar(); }); fora.push(b); }
    }
    const linhas = agrupar(l.filter((i) => !pedidos.includes(i)), ehNova); let restam = limite;
    secoes(linhas, ehNova).forEach(([t, ls]) => {
      if (restam <= 0) return;
      if (cat !== "novas" || pedidos.length) fora.push(el("h2", "nt2-sec", t));
      ls.slice(0, restam).forEach((i) => fora.push(linha(i))); restam -= ls.length;
    });
    if (linhas.length > limite) { const b = botao("nt2-todos", "Mostrar mais"); b.addEventListener("click", () => { limite += 40; pintar(); }); fora.push(b); }
    if (!fora.length) fora.push(cat === "novas" ? vazio("Tudo lido", "O que chegar aparece aqui.") : cat === "tudo" ? vazio("Nenhuma notificação", "Curtidas, comentários e seguidores aparecem aqui.") : vazio("Nada por aqui", `Sem avisos em ${nomeCat(cat)}.`));
    lista.replaceChildren(...fora);
  }
  return {
    pintar(novos, opcoes = {}) {
      itens = novos || [];
      if ("vistoAntes" in opcoes) vistoAntes = Math.max(vistoAntes, opcoes.vistoAntes || 0);
      if ("prefs" in opcoes) prefs = opcoes.prefs || {};
      atuais(itens); pintar();
      // Nome e foto de AGORA de quem aparece (o aviso guarda os de quando aconteceu): busca em lote e redesenha.
      if (ganchos.perfis) {
        const falta = [...new Set(itens.filter((i) => i.uid && !i.oficial && !perfisAtuais.has(i.uid)).map((i) => i.uid))];
        if (falta.length) ganchos.perfis(falta).then((m) => { falta.forEach((u) => perfisAtuais.set(u, m?.get?.(u) || null)); if (atuais(itens)) pintar(); }).catch(() => {});
      }
    },
    contarNaoLidas: () => itens.filter(visivel).filter(ehNova).length,
    lerTudo, preferencias, redesenhar: pintar, blocos: () => [...lista.children]
  };
}
