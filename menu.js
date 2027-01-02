// =====================================================
// Menu lateral do Help Floripa (todas as páginas)
// - Abre no botão #btnMenu. Traz o perfil, as áreas, a conta, a ajuda, o tema e o botão de sair.
// - O estilo vem junto (injetado uma vez), para servir em qualquer página.
// - definirPerfilMenu({ logado, nome, nick, foto }) atualiza o cabeçalho.
// =====================================================
import { fotoSegura } from "./seguranca.js?v=8";

const $ = (id) => document.getElementById(id);
const iniciais = (n) => { const p = String(n || "?").trim().split(/\s+/); return ((p[0]?.[0] || "?") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase(); };

if (!document.getElementById("hfMenuCss")) {
  const st = document.createElement("style");
  st.id = "hfMenuCss";
  st.textContent = `
/* ---------- menu lateral (28/12/2026: linhas simples, ícones sem cor e sem texto embaixo, como nas outras telas) ---------- */
.gaveta-fundo { position: fixed; inset: 0; z-index: 1400; background: rgba(0, 0, 0, .6); opacity: 0; pointer-events: none; transition: opacity .25s; }
.gaveta {
  position: fixed; top: 0; bottom: 0; left: 0; z-index: 1401; width: min(320px, 86vw); display: flex; flex-direction: column; box-sizing: border-box;
  padding: calc(8px + var(--sat, env(safe-area-inset-top, 0px))) 0 calc(18px + var(--sab, env(safe-area-inset-bottom, 0px))); overflow-y: auto; overscroll-behavior: contain; scrollbar-width: none;
  background: #fff; color: var(--text); border-right: 1px solid var(--line); transform: translateX(-104%); transition: transform .28s cubic-bezier(.2, .8, .2, 1); visibility: hidden;
}
:root[data-theme="dark"] .gaveta { background: #000; border-right-color: rgba(255, 255, 255, .14); }
.gaveta::-webkit-scrollbar { display: none; }
body.gaveta-aberta { overflow: hidden; }
.gaveta [hidden] { display: none !important; }
body.gaveta-aberta .gaveta-fundo { opacity: 1; pointer-events: auto; }
body.gaveta-aberta .gaveta { transform: none; visibility: visible; }
.gaveta a { color: inherit; text-decoration: none; }
.gaveta svg { flex-shrink: 0; }
.gaveta-topo { display: flex; align-items: center; padding-right: 8px; }
.gaveta-perfil { flex: 1; min-width: 0; display: flex; align-items: center; gap: 12px; padding: 10px 4px 10px 18px; }
.gaveta-perfil .tx { flex: 1; min-width: 0; display: grid; }
.gaveta-perfil strong { font-size: 16px; font-weight: 750; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.gaveta-perfil small { color: var(--muted); font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.gaveta-avatar { width: 46px; height: 46px; border-radius: 50%; overflow: hidden; flex-shrink: 0; display: grid; place-items: center; font-weight: 800; color: #fff; background: linear-gradient(135deg, #0a4a63, #00adee); } /* sem anel: anel é só para quem tem flash */
.gaveta-avatar img { width: 100%; height: 100%; object-fit: cover; }
.gaveta-anunciar { margin: 6px 18px 12px; min-height: 42px; display: flex; align-items: center; justify-content: center; gap: 8px; border-radius: 12px; background: var(--text); font-size: 14.5px; font-weight: 750; }
.gaveta a.gaveta-anunciar { color: #fff; }
:root[data-theme="dark"] .gaveta a.gaveta-anunciar { color: #000; }
.gaveta-secao { display: grid; padding: 6px 0; border-top: 1px solid var(--line); }
.gaveta-secao h3 { margin: 0; padding: 8px 18px 4px; font-size: 12.5px; font-weight: 650; color: var(--muted); }
.gaveta-item { display: flex; align-items: center; gap: 16px; min-height: 46px; padding: 0 18px; border: 0; background: none; color: inherit; font: inherit; font-weight: 600; font-size: 15.5px; text-align: left; cursor: pointer; }
.gaveta-item .ic { width: 24px; height: 24px; display: grid; place-items: center; flex-shrink: 0; }
.gaveta-item .ic svg { width: 23px; height: 23px; stroke-width: 1.8; }
.gaveta-item .rot { flex: 1; min-width: 0; }
.gaveta-item[aria-current="page"] { font-weight: 800; }
.gaveta-item[aria-current="page"] .ic svg { stroke-width: 2.4; }
@media (hover: hover) and (pointer: fine) { .gaveta-item:hover, .gaveta-perfil:hover { background: var(--hover); } }
.gaveta-item:focus-visible, .gaveta-perfil:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }
.gaveta-badge { min-width: 20px; height: 20px; padding: 0 6px; box-sizing: border-box; border-radius: 10px; background: #ff3b5c; color: #fff; font-size: 11px; font-weight: 800; display: grid; place-items: center; }
.gaveta-item .rot small { display: block; font-size: 12.5px; font-weight: 500; color: var(--muted); }
.gaveta-tema { display: flex; margin: 2px 18px 8px; border-radius: 10px; background: var(--panel-2); }
.gaveta-tema button { flex: 1; min-height: 38px; display: inline-flex; align-items: center; justify-content: center; gap: 6px; border: 0; border-radius: 10px; background: none; cursor: pointer; font: inherit; font-size: 13px; font-weight: 650; color: var(--muted); }
.gaveta-tema button[aria-pressed="true"] { background: var(--text); color: #fff; }
:root[data-theme="dark"] .gaveta-tema button[aria-pressed="true"] { color: #000; }
.gaveta-rodape { margin-top: auto; border-top: 1px solid var(--line); padding-top: 6px; color: var(--muted); font-size: 12px; }
.gaveta-rodape .links { display: flex; justify-content: space-between; padding: 0 18px; font-size: 13px; }
.gaveta-rodape .links a { display: inline-flex; align-items: center; min-height: 44px; }
.gaveta-fim { display: flex; align-items: center; gap: 14px; padding: 8px 18px 0; } .gaveta-fim small { font-size: 11.5px; line-height: 1.55; white-space: nowrap; }
.gaveta-unilux { flex: none; } .gaveta-unilux img { display: block; height: 24px; width: auto; }
.gaveta-unilux .ul-claro { display: none; } :root[data-theme="light"] .gaveta-unilux .ul-claro { display: block; } :root[data-theme="light"] .gaveta-unilux .ul-escuro { display: none; }
.gaveta.ja, .gaveta.ja + *, .gaveta-fundo.ja { transition: none; }
.gaveta-sair { width: 100%; color: var(--danger, #e5484d); }
`;
  document.head.appendChild(st);
}

const ICONES_MENU = {
  casa: '<path d="M4 10.5L12 4l8 6.5V19a1.5 1.5 0 01-1.5 1.5H15v-6h-6v6H5.5A1.5 1.5 0 014 19z"/>',
  servicos: '<rect x="3.5" y="7" width="17" height="12.5" rx="2"/><path d="M9 7V5.5A1.5 1.5 0 0110.5 4h3A1.5 1.5 0 0115 5.5V7M3.5 12.5h17"/>',
  delivery: '<path d="M3 10h18M4 10a8 8 0 0116 0M2 14h20M4 14l1 6h14l1-6"/>',
  lojinha: '<path d="M6 8h12l-1 12H7L6 8zM9 8V6a3 3 0 016 0v2"/>',
  imoveis: '<path d="M4 11.5L12 4l8 7.5M6 10v9.5h12V10M10 19.5v-5h4v5"/>',
  saude: '<path d="M9.5 3.5h5v6h6v5h-6v6h-5v-6h-6v-5h6z"/>',
  automotivo: '<path d="M5 13l1.6-4.4A2 2 0 018.5 7.3h7a2 2 0 011.9 1.3L19 13"/><rect x="3.5" y="13" width="17" height="4.5" rx="1.5"/><path d="M6.5 17.5v1.5M17.5 17.5v1.5M7 15.2h1.5M15.5 15.2H17"/>',
  comunidade: '<circle cx="9" cy="8" r="3.6" style="fill:var(--cheio,none)"/><path d="M2.8 19.6c.3-3.6 2.7-5.8 6.2-5.8s5.9 2.2 6.2 5.8z" style="fill:var(--cheio,none)"/><path d="M15.6 4.7a3.5 3.5 0 0 1 0 6.6M17.6 14.3c2.2.7 3.5 2.6 3.7 5.3"/>',
  perfil: '<circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c1.3-3.6 4.2-5.3 7.5-5.3s6.2 1.7 7.5 5.3"/>',
  mais: '<path d="M12 5v14M5 12h14"/>',
  suporte: '<path d="M4 13v-1a8 8 0 0116 0v1"/><rect x="3" y="13" width="4" height="6" rx="1.5"/><rect x="17" y="13" width="4" height="6" rx="1.5"/><path d="M19 19c0 1.5-2 2.5-5 2.5h-1"/>',
  ajuda: '<circle cx="12" cy="12" r="8.5"/><path d="M9.6 9.5a2.5 2.5 0 014.8.9c0 1.7-2.4 2-2.4 3.6M12 17h.01"/>',
  sobre: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.5h.01"/>',
  empresa: '<rect x="5" y="3" width="14" height="18" rx="1.5"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2M11 21v-3h2v3"/>',
  escudo: '<path d="M12 3l7.5 3v5.5c0 4.5-3.2 8-7.5 9.5-4.3-1.5-7.5-5-7.5-9.5V6z"/>',
  termos: '<path d="M7 3.5h7l4 4V20.5H7z"/><path d="M14 3.5v4h4M10 12h5M10 15.5h5"/>',
  sol: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>',
  lua: '<path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/>',
  auto: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17a8.5 8.5 0 000-17z" fill="currentColor"/>',
  sair: '<path d="M14 4.5h4.5a1.5 1.5 0 011.5 1.5v12a1.5 1.5 0 01-1.5 1.5H14M10 16l-4-4 4-4M6 12h9.5"/>',
  fechar: '<path d="M6 6l12 12M18 6L6 18"/>',
  entregas: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
  nota: '<path d="M6 3.5h9l4 4V19a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19V5a1.5 1.5 0 0 1 1-1.5z"/><path d="M14.5 3.5V8H19M8.5 12h7M8.5 15.5h5"/>',
  presente: '<rect x="3.5" y="9" width="17" height="11.5" rx="1.5"/><path d="M2.5 9h19v-1a1 1 0 00-1-1h-17a1 1 0 00-1 1zM12 7v13.5M12 7c-1.5-3-5-3.5-5-1.2C7 7 9.5 7 12 7zM12 7c1.5-3 5-3.5 5-1.2C17 7 14.5 7 12 7z"/>',
  alerta: '<path d="M12 4l9 16H3z"/><path d="M12 10v4.5M12 17.5h.01"/>',
  feed: '<rect x="3.5" y="3.5" width="17" height="17" rx="5" style="fill:var(--cheio,none)"/><g style="stroke:var(--miolo,currentColor)"><path d="M8 8.4h.01" stroke-width="2.6"/><path d="M11.4 8.4H16M8 12.3h8M8 16h5"/></g>',
  config: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>'
};
function iconeMenu(n, cls = "i s") {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("class", cls); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true");
  s.innerHTML = ICONES_MENU[n] || "";
  return s;
}
// Itens: [href, ícone, nome]. Só o que não está na barra de baixo nem dentro de outra página (28/12/2026, pedido do dono: "pode
// tirar as páginas desnecessárias"): Mensagens e Meu perfil ficam na barra e no topo do menu; pets, veículos, roubos e
// desaparecidos são abas do Help; planos, em Meus negócios; seja entregador, em Corridas e entregas; as páginas
// institucionais, em Sobre e no rodapé delas. NÃO voltar a encher.
const SECOES_MENU = [
  ["Áreas", [
    ["index.html", "casa", "Início"],
    ["servicos.html", "servicos", "Freelances"],
    ["delivery.html", "delivery", "Delivery"],
    ["shopping.html", "lojinha", "Shopping"],
    ["imoveis.html", "imoveis", "Imóveis"],
    ["saude.html", "saude", "Saúde"],
    ["automotivo.html", "automotivo", "Automotivo"],
    ["entregas.html", "entregas", "Corridas e entregas"]
  ]],
  ["Rede social", [
    ["feed.html", "feed", "Diário"],
    ["mural.html", "comunidade", "Comunidade"]
  ]],
  ["Você", [
    ["negocios.html", "empresa", "Meus negócios"],
    ["alertas.html", "alerta", "Help"],
    ["presentes.html", "presente", "Presentes"],
    ["notas.html", "nota", "Notas"],
    ["configuracoes.html", "config", "Configurações"]
  ]],
  ["Ajuda", [
    ["ajuda.html", "ajuda", "Central de Ajuda"],
    ["suporte.html", "suporte", "Suporte"],
    ["seguranca.html", "escudo", "Segurança"],
    ["reclamacoes.html", "termos", "Reclamações"],
    ["sobre.html", "sobre", "Sobre o Help Floripa"]
  ]]
];
const perfilMenu = { nome: "", nick: "", foto: "", logado: null };
// Nome, foto e equipe ficam no aparelho (saem junto com a conta: confirmar.js): o menu já abre completo, sem nada chegando atrasado (28/12/2026).
const lerJson = (k) => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch { return null; } };
{ const g = lerJson("hf-menu-perfil"); if (g?.uid) Object.assign(perfilMenu, { nome: g.nome || "", nick: g.nick || "", foto: g.foto || "", guardado: true }); }
// Sem conta, o menu mostra só as páginas que abrem sem login (o resto levaria ao login de qualquer jeito
// e não precisa ficar à mostra): ajuda, segurança, contato, institucionais, termos e privacidade.
const PUBLICAS_MENU = new Set(["ajuda.html", "seguranca.html", "sobre.html"]);
const ehVisitante = () => perfilMenu.logado !== true && !(perfilMenu.logado === null && perfilMenu.guardado) && !window.firebaseAuth?.currentUser;
let gaveta = null;
function temaAtual() { try { return JSON.parse(localStorage.getItem("hf-chat-config") || "{}").tema || "sistema"; } catch { return "sistema"; } }
function aplicarTema(tema) {
  try { const c = JSON.parse(localStorage.getItem("hf-chat-config") || "{}"); c.tema = tema; localStorage.setItem("hf-chat-config", JSON.stringify(c)); } catch {}
  const escuro = tema === "escuro" || (tema === "sistema" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = escuro ? "dark" : "light";
  const m = document.querySelector('meta[name="theme-color"]'); if (m) m.content = escuro ? "#000000" : "#ffffff";
  gaveta?.querySelectorAll("[data-tema]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.tema === tema ? "true" : "false"));
}
// Tema trocado em outra aba/página: esta acompanha (sem gravar de novo).
addEventListener("storage", (e) => {
  if (e.key !== "hf-chat-config") return;
  const tema = temaAtual(), escuro = tema === "escuro" || (tema === "sistema" && matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = escuro ? "dark" : "light";
  gaveta?.querySelectorAll("[data-tema]").forEach((b) => b.setAttribute("aria-pressed", b.dataset.tema === tema ? "true" : "false"));
});
function montarGaveta() {
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  const fundo = el("div", "gaveta-fundo");
  const g = el("aside", "gaveta");
  g.id = "gaveta"; g.setAttribute("aria-label", "Menu"); g.setAttribute("role", "dialog"); g.setAttribute("aria-modal", "true");
  // Cabeçalho com o perfil
  const cab = el("a", "gaveta-perfil"); cab.href = "usuarios.html"; cab.id = "gavetaPerfil";
  const av = el("span", "gaveta-avatar"); av.id = "gavetaAvatar";
  const tx = el("span", "tx");
  const nome = el("strong", null, perfilMenu.nome || "Meu perfil"); nome.id = "gavetaNome";
  const nick = el("small", null, perfilMenu.nick ? "@" + perfilMenu.nick : "Ver e editar meu perfil"); nick.id = "gavetaNick";
  tx.append(nome, nick);
  cab.append(av, tx);
  const fechar = el("button", "icone-btn gaveta-x"); fechar.type = "button"; fechar.setAttribute("aria-label", "Fechar menu"); fechar.appendChild(iconeMenu("fechar", "i"));
  const topo = el("div", "gaveta-topo"); topo.append(cab, fechar);
  g.appendChild(topo);
  // Botão de anunciar
  const anunciar = el("a", "gaveta-anunciar"); anunciar.href = "negocios.html"; anunciar.id = "gavetaAnunciar";
  anunciar.append(iconeMenu("mais"), el("span", null, "Anunciar no Help Floripa"));
  g.appendChild(anunciar);
  const arqDe = (u) => (u.pathname.split("/").pop() || "index.html").replace(/^[^.]+$/, "$&.html"), aqui = arqDe(location); // as públicas aparecem sem ".html"
  SECOES_MENU.forEach(([titulo, itens]) => {
    const sec = el("nav", "gaveta-secao"); sec.setAttribute("aria-label", titulo);
    sec.appendChild(el("h3", null, titulo));
    itens.forEach(([href, ic, rot]) => {
      const a = el("a", "gaveta-item"); a.href = href;
      if (!PUBLICAS_MENU.has(href)) a.dataset.soConta = "";
      if (href === aqui || (href.startsWith(aqui + "?") && location.search && href.endsWith(location.search))) a.setAttribute("aria-current", "page");
      const i = el("span", "ic"); i.appendChild(iconeMenu(ic));
      a.append(i, el("span", "rot", rot));
      sec.appendChild(a);
    });
    g.appendChild(sec);
  });
  // Tema
  const tsec = el("div", "gaveta-secao"); tsec.id = "gavetaAparencia"; tsec.appendChild(el("h3", null, "Aparência"));
  const seg = el("div", "gaveta-tema"); seg.setAttribute("role", "group"); seg.setAttribute("aria-label", "Tema");
  [["claro", "sol", "Claro"], ["escuro", "lua", "Escuro"], ["sistema", "auto", "Automático"]].forEach(([v, ic, r]) => {
    const b = el("button"); b.type = "button"; b.dataset.tema = v; b.append(iconeMenu(ic, "i xs"), document.createTextNode(r));
    b.addEventListener("click", () => aplicarTema(v));
    seg.appendChild(b);
  });
  tsec.appendChild(seg);
  g.appendChild(tsec);
  // O menu continua aberto por trás da página que ele abre: o voltar cai nele, no mesmo lugar (28/12/2026, pedido do dono). Só fecha se o link é daqui.
  g.addEventListener("click", (e) => {
    const a = e.target.closest?.("a[href]"); if (!a || a.target === "_blank") return; guardarRolagem();
    const u = new URL(a.href, location.href); if (arqDe(u) === aqui) { fecharGaveta(); return; }
    try { sessionStorage.setItem(CHAVE_VOLTA, location.pathname + location.search); } catch {}
  });
  // Rodapé
  const rod = el("div", "gaveta-rodape");
  const links = el("div", "links");
  [["termos.html", "Termos"], ["privacidade.html", "Privacidade"], ["contato.html", "Contato"], ["https://www.instagram.com/help_floripa", "Instagram"]].forEach(([h, r]) => {
    const a = el("a", null, r); a.href = h;
    if (h.startsWith("https:")) { a.target = "_blank"; a.rel = "noopener noreferrer"; }
    links.appendChild(a);
  });
  const sair = el("button", "gaveta-item gaveta-sair"); sair.type = "button"; sair.id = "gavetaSair"; { const i = el("span", "ic"); i.appendChild(iconeMenu("sair")); sair.append(i, el("span", "rot", "Sair da conta")); }
  // A mesma janela "Sair da conta?" das configurações e das mensagens.
  sair.addEventListener("click", () => import("./confirmar.js?v=33").then((m) => m.sairDaConta()));
  // Assinatura da dona da marca, igual ao rodapé das páginas.
  const ul = el("a", "gaveta-unilux"); ul.href = "sobre.html#unilux"; ul.setAttribute("aria-label", "Uni-lux, dona da marca");
  for (const t of ["claro", "escuro"]) { const im = el("img", "ul-" + t); im.src = `unilux-${t}.webp`; im.width = 76; im.height = 24; im.alt = ""; ul.appendChild(im); }
  const dir = el("small"); dir.append(`© 2025–${new Date().getFullYear()} Help Floripa`, document.createElement("br"), "CNPJ\u00a061.935.934/0001\u201100");
  const fim = el("div", "gaveta-fim"); fim.append(ul, dir);
  const sep = el("div", "gaveta-secao"); sep.append(sair);
  g.appendChild(sep); rod.append(links, fim);
  g.appendChild(rod);
  document.body.append(fundo, g);
  fundo.addEventListener("click", fecharGaveta);
  fechar.addEventListener("click", fecharGaveta);
  g.addEventListener("keydown", (e) => { if (e.key === "Escape") fecharGaveta(); });
  gaveta = g;
  pintarPerfilMenu();
  aplicarTema(temaAtual());
  atualizarBadgeMenu();
  desenharEquipe();
}
// Páginas que não informam o perfil (ex.: mensagens): o menu busca sozinho.
async function carregarPerfilSozinho() {
  if (perfilMenu.logado !== null || !window.firebaseAuth) return;
  // Espera o login carregar (antes disso currentUser é null mesmo com a conta entrada).
  try { await window.firebaseAuth.authStateReady?.(); } catch {}
  if (perfilMenu.logado !== null) return;
  const u = window.firebaseAuth.currentUser;
  if (!u) { definirPerfilMenu({ logado: false }); return; }
  try {
    const fs = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js");
    const s = await fs.getDoc(fs.doc(window.firebaseDb, "perfis_publicos", u.uid));
    const p = s.exists() ? s.data() : {};
    definirPerfilMenu({ logado: true, nome: p.nome || u.displayName || "", nick: p.nickname || "", foto: p.fotoPerfil || u.photoURL || "" });
  } catch { definirPerfilMenu({ logado: true, nome: u.displayName || "" }); }
}
// Equipe: atalho para o painel só para quem tem documento em admins/{uid}, com o número de
// pendências (denúncias novas e chamados de suporte abertos). Quem é da equipe fica guardado
// por 10 min nesta aba; as pendências são contadas de novo a cada abertura (no máximo 1x por minuto).
let secaoEquipe = null, equipeContadaEm = 0;
const uidMenu = () => window.firebaseAuth?.currentUser?.uid || (perfilMenu.logado === null ? lerJson("hf-menu-perfil")?.uid : "") || "";
const equipeGuardada = (uid) => (uid ? lerJson("hf-equipe-" + uid) : null);
// Desenha com o que está guardado, junto com o resto do menu. O painel em si é protegido pelas regras do servidor.
function desenharEquipe() {
  if (!gaveta) return;
  const g = equipeGuardada(uidMenu());
  if (!g?.eh) { secaoEquipe?.remove(); secaoEquipe = null; return; }
  if (!secaoEquipe) {
    const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
    secaoEquipe = el("nav", "gaveta-secao"); secaoEquipe.setAttribute("aria-label", "Equipe");
    secaoEquipe.appendChild(el("h3", null, "Equipe"));
    const a = el("a", "gaveta-item"); a.href = "admin.html"; a.id = "gavetaPainel";
    const i = el("span", "ic"); i.appendChild(iconeMenu("escudo"));
    const rot = el("span", "rot", "Painel da equipe");
    const b = el("b", "gaveta-badge"); b.id = "gavetaPainelBadge"; b.hidden = true;
    a.append(i, rot, b); secaoEquipe.appendChild(a); gaveta.insertBefore(secaoEquipe, $("gavetaAparencia"));
  }
  const [den, sup] = g.cont || [], total = (den || 0) + (sup || 0), partes = [];
  if (den) partes.push(`${den} ${den === 1 ? "denúncia" : "denúncias"}`);
  if (sup) partes.push(`${sup} ${sup === 1 ? "chamado" : "chamados"}`);
  const b = $("gavetaPainelBadge"); // só o número: o detalhe está no painel (28/12/2026, print do dono)
  b.hidden = !total; b.textContent = total > 99 ? "99+" : String(total);
  $("gavetaPainel").setAttribute("aria-label", `Painel da equipe${partes.length ? ": " + partes.join(", ") : ""}`);
}
// Só para a equipe: deixa os arquivos do painel no aparelho antes da 1ª visita (o service worker guarda o que tem ?v=). Uma vez por versão, com calma,
// três por vez; economia de dados ou 2G: não baixa. Para todo mundo seria peso à toa, por isso o painel fica fora do app-versoes.json.
let painelPedido = false;
function guardarPainel() {
  const rede = navigator.connection;
  if (painelPedido || !navigator.serviceWorker?.controller || rede?.saveData || /2g/.test(rede?.effectiveType || "")) return;
  painelPedido = true;
  setTimeout(async () => {
    try {
      const html = await (await fetch("admin.html")).text(), lista = [...html.matchAll(/(?:modulepreload|stylesheet)" href="([\w.-]+\?v=\d+)"/g)].map((m) => m[1]), chave = "hf-painel-arq", marca = lista.join();
      if (!lista.length || localStorage.getItem(chave) === marca) return;
      const fila = [...lista]; let falhou = false;
      await Promise.all([1, 2, 3].map(async () => { while (fila.length) { const r = await fetch(fila.shift(), { priority: "low" }).catch(() => null); if (!r?.ok) falhou = true; else await r.arrayBuffer(); } }));
      if (!falhou) localStorage.setItem(chave, marca);
    } catch {}
  }, 4000);
}
// Confere no servidor (é da equipe? quantas pendências?) logo que a página abre e a cada abertura do menu, no máximo 1x por minuto.
async function pintarEquipe() {
  const u = window.firebaseAuth?.currentUser;
  if (!u) { desenharEquipe(); return; }
  if (Date.now() - equipeContadaEm < 60000) return;
  equipeContadaEm = Date.now();
  try {
    const fs = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js"), db = window.firebaseDb, chave = "hf-equipe-" + u.uid, g = equipeGuardada(u.uid) || {};
    let eh = Date.now() - (g.ehEm || 0) < 600000 ? g.eh : null;
    if (eh === null) {
      try { eh = (await fs.getDoc(fs.doc(db, "admins", u.uid))).exists(); g.ehEm = Date.now(); }
      catch (e) { if (Date.now() - (g.ehEm || 0) < 7 * 864e5) eh = g.eh; else throw e; } // sem internet: vale a última conferência
    }
    if (!eh) { try { localStorage.removeItem(chave); } catch {} desenharEquipe(); return; }
    const guardar = (x) => { Object.assign(g, x); try { localStorage.setItem(chave, JSON.stringify(g)); } catch {} desenharEquipe(); };
    guardar({ eh: true });
    if (navigator.onLine === false) return;
    guardarPainel();
    const contar = (col, valor) => fs.getCountFromServer(fs.query(fs.collection(db, col), fs.where("status", "==", valor))).then((s) => s.data().count).catch(() => null);
    const [den, sup] = await Promise.all([contar("denuncias", "nova"), contar("suporte", "aberto")]);
    if (den !== null || sup !== null) guardar({ cont: [den, sup], em: Date.now() });
  } catch (e) { equipeContadaEm = 0; console.warn("[Menu] Equipe:", e?.code || e?.message); }
}
// Rolagem do menu: abre onde a pessoa estava (vale entre as páginas, na mesma aba).
const CHAVE_ROLAGEM = "hf-gaveta-rolagem", CHAVE_VOLTA = "hf-gaveta-volta";
function guardarRolagem() { try { if (gaveta) sessionStorage.setItem(CHAVE_ROLAGEM, String(Math.round(gaveta.scrollTop))); } catch {} }
function restaurarRolagem() {
  let y = null;
  try { const v = sessionStorage.getItem(CHAVE_ROLAGEM); if (v !== null) y = +v; } catch {}
  if (Number.isFinite(y)) gaveta.scrollTop = y;
  // A página atual tem que aparecer: se ficou fora da tela, rola só o necessário.
  const atual = gaveta.querySelector('.gaveta-item[aria-current="page"]');
  if (atual) {
    const g = gaveta.getBoundingClientRect(), r = atual.getBoundingClientRect();
    if (r.top < g.top + 60 || r.bottom > g.bottom - 20) gaveta.scrollTop += r.top - g.top - (g.height - r.height) / 2;
  }
}
function abrirGaveta(ja) {
  if (!gaveta) { montarGaveta(); gaveta.addEventListener("scroll", () => { clearTimeout(gaveta._t); gaveta._t = setTimeout(guardarRolagem, 150); }, { passive: true }); }
  carregarPerfilSozinho();
  pintarEquipe();
  const abrir = () => document.body.classList.add("gaveta-aberta"); if (ja === true) semAnimar(abrir); else abrir();
  if (ja === true) { try { gaveta.scrollTop = Number(sessionStorage.getItem(CHAVE_ROLAGEM)) || 0; } catch {} } else restaurarRolagem();
  $("btnMenu")?.setAttribute("aria-expanded", "true");
  // preventScroll: o foco no X não pode puxar o menu de volta para o topo.
  setTimeout(() => gaveta.querySelector(".gaveta-x")?.focus({ preventScroll: true }), 50);
}
function fecharGaveta() {
  document.body.classList.remove("gaveta-aberta");
  $("btnMenu")?.setAttribute("aria-expanded", "false");
  $("btnMenu")?.focus({ preventScroll: true });
}
const semAnimar = (fn) => { const l = [gaveta, document.querySelector(".gaveta-fundo")].filter(Boolean); l.forEach((x) => x.classList.add("ja")); fn(); setTimeout(() => l.forEach((x) => x.classList.remove("ja")), 60); };
// A casca (rede-app.js) fecha o menu do Início ao trocar de aba.
window.__hfFecharMenu = (ja) => { if (gaveta) (ja ? semAnimar : (f) => f())(fecharGaveta); };
// Voltou de uma página aberta pelo menu, e esta foi carregada de novo: ele abre onde estava.
try {
  addEventListener("pageshow", (e) => { if (e.persisted) try { sessionStorage.removeItem(CHAVE_VOLTA); } catch {} });
  const v = sessionStorage.getItem(CHAVE_VOLTA);
  if (v) { sessionStorage.removeItem(CHAVE_VOLTA); if (v === location.pathname + location.search && performance.getEntriesByType("navigation")[0]?.type === "back_forward" && $("btnMenu")) setTimeout(() => { abrirGaveta(true); }, 0); }
} catch {}
function pintarPerfilMenu() {
  const av = $("gavetaAvatar");
  if (!av) return;
  av.replaceChildren();
  const url = fotoSegura(perfilMenu.foto);
  const visitante = ehVisitante();
  if (url && !visitante) { const img = document.createElement("img"); img.src = url; img.alt = ""; av.appendChild(img); }
  else if (visitante) av.appendChild(iconeMenu("perfil", "i"));
  else av.textContent = iniciais(perfilMenu.nome);
  $("gavetaPerfil").href = visitante ? "login.html" : "usuarios.html";
  $("gavetaNome").textContent = visitante ? "Entrar ou criar conta" : perfilMenu.nome || "Meu perfil";
  $("gavetaNick").textContent = visitante ? "Para anunciar, conversar e avaliar" : perfilMenu.nick ? "@" + perfilMenu.nick : "Ver e editar meu perfil";
  $("gavetaSair").hidden = visitante;
  // Visitante: só as páginas públicas; seções que ficam vazias somem; o botão vira "Criar conta grátis".
  gaveta?.querySelectorAll("[data-so-conta]").forEach((a) => { a.hidden = visitante; });
  gaveta?.querySelectorAll(".gaveta-secao").forEach((sec) => { const itens = sec.querySelectorAll(".gaveta-item"); if (itens.length) sec.hidden = [...itens].every((a) => a.hidden); });
  const anunciar = $("gavetaAnunciar");
  if (anunciar) { anunciar.href = visitante ? "cadastre-se.html" : "negocios.html"; anunciar.querySelector("span").textContent = visitante ? "Criar conta grátis" : "Anunciar no Help Floripa"; }
}
// Contador de mensagens não lidas no item "Mensagens" do menu.
let naoLidas = 0;
function atualizarBadgeMenu() {
  // "Mensagens" na barra de baixo do Início e das vitrines
  [$("atalhoBadgeMensagens")].forEach((b) => {
    if (!b) return;
    b.hidden = !naoLidas;
    b.textContent = naoLidas > 99 ? "99+" : String(naoLidas);
  });
}
export function definirBadgeMensagens(n) { naoLidas = n; atualizarBadgeMenu(); }
$("btnMenu")?.addEventListener("click", () => abrirGaveta());
// Adianta a conferência da equipe: quando a pessoa abrir o menu, o botão do painel já está lá.
if ($("btnMenu")) setTimeout(async () => { for (let i = 0; i < 60 && !window.firebaseAuth; i++) await new Promise((r) => setTimeout(r, 100)); try { await window.firebaseAuth?.authStateReady?.(); } catch {} if (window.firebaseAuth?.currentUser) pintarEquipe(); }, 2500);
// Chamado pelo topo quando o perfil carrega.
export function definirPerfilMenu(p) {
  Object.assign(perfilMenu, p); pintarPerfilMenu(); if (gaveta) desenharEquipe();
  const uid = window.firebaseAuth?.currentUser?.uid;
  try { if (p.logado && uid) localStorage.setItem("hf-menu-perfil", JSON.stringify({ uid, nome: perfilMenu.nome, nick: perfilMenu.nick, foto: /^https:/.test(perfilMenu.foto || "") ? perfilMenu.foto : "" })); else if (p.logado === false) localStorage.removeItem("hf-menu-perfil"); } catch {}
}
