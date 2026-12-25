// =====================================================
// Proteção de conteúdo (pedido do dono, 14/12/2026): quem ativa em Configurações → Privacidade → "Proteger minhas
// fotos e publicações" (`perfis_publicos.protegido`, gravado pela função `perfil`) ganha, para QUEM VÊ:
//   1) imprimir / "Salvar como PDF" sai sem o conteúdo protegido (CSS de impressão) e Ctrl+P / Ctrl+S avisam;
//   2) marca d'água com o @ de quem está vendo por cima das fotos, vídeos e flashes dessa pessoa.
// Vale no site e no app instalado (é o mesmo código). Não existe jeito de impedir print da tela no navegador: a marca
// d'água mostra de quem veio a cópia. No APP DO ANDROID (Play Store, feito com Capacitor) o print e a gravação da
// tela ficam BLOQUEADOS enquanto um conteúdo protegido está à vista (FLAG_SECURE pelo plugin `TelaSegura` do app, a ponte
// `HFNativo.telaSegura` ou o plugin PrivacyScreen; ver _regras/APP-ANDROID-LEIA-ME.md). No site e no iPhone continua só a marca.
// Sem dependências. Quem vê o PRÓPRIO conteúdo não recebe proteção (as páginas só chamam `proteger` para os outros).
// =====================================================
let leitor = "";
let instalado = false;

// ---------- Bloqueio de print no app do Android ----------
// Cada página (e cada quadro da rede.html) olha se tem conteúdo protegido À VISTA e avisa a janela de cima, que
// junta os pedidos e liga/desliga o bloqueio. Desligar espera um pouco (rolar entre duas fotos protegidas não pisca).
const visiveis = new Set();
let observador = null;
let tDesliga = null;
let tConfere = null;
const ID_JANELA = Math.random().toString(36).slice(2);

function topo() { try { return window.top && window.top.document ? window.top : window; } catch { return window; } }

// Fala com o Android. Devolve true se existe um jeito de bloquear (app nativo).
function nativo(sim) {
  const w = topo();
  // Plugin do app (registrado antes de o site abrir: vale desde a 1ª página).
  try { const ts = w.Capacitor?.Plugins?.TelaSegura; if (ts) { ts.ligar({ ligar: !!sim })?.catch?.(() => {}); return true; } } catch {}
  try { if (w.HFNativo && typeof w.HFNativo.telaSegura === "function") { w.HFNativo.telaSegura(!!sim); return true; } } catch {}
  try { if (window.HFNativo && typeof window.HFNativo.telaSegura === "function") { window.HFNativo.telaSegura(!!sim); return true; } } catch {}
  try {
    const ps = w.Capacitor?.Plugins?.PrivacyScreen;
    if (ps) { (sim ? ps.enable() : ps.disable())?.catch?.(() => {}); return true; }
  } catch {}
  return false;
}

export function ehAppNativo() {
  const w = topo();
  try { return !!(w.Capacitor?.Plugins?.TelaSegura || w.HFNativo?.telaSegura || window.HFNativo?.telaSegura || w.Capacitor?.Plugins?.PrivacyScreen); } catch { return false; }
}

// Na janela de cima: junta o pedido de cada janela/quadro. O estado fica num objeto simples na janela de cima e quem
// fala com o Android é sempre o código da janela que está pedindo agora (um quadro da rede.html que trocou de página
// deixa o código antigo sem acesso ao app: se o "juntador" morasse nele, o bloqueio nunca mais ligaria/desligaria).
function pedirNoTopo(id, sim) {
  const w = topo();
  try {
    let st = w.__hfTela;
    if (!st || typeof st !== "object") st = w.__hfTela = { pedidos: {}, ligado: false };
    if (sim) st.pedidos[id] = 1; else delete st.pedidos[id];
    const deve = Object.keys(st.pedidos).length > 0;
    if (deve === st.ligado) return;
    st.ligado = deve;
    w.__hfTelaSeguraLigada = deve;
    nativo(deve);
  } catch { nativo(sim); }
}

// Esta página está à mostra? Quadro da rede.html escondido (outra aba à vista: __hfGavetaAberta = false, gaveta do chat
// fechada) ou qualquer iframe escondido no caminho até a janela de cima = não está. Lido NA HORA (um quadro que carrega
// escondido por trás pode desenhar fotos protegidas antes de receber o aviso hf:gaveta).
function estaAMostra() {
  if (document.visibilityState === "hidden" || window.__hfGavetaAberta === false) return false;
  try {
    for (let w = window; w !== w.parent && w.frameElement; w = w.parent) {
      const fe = w.frameElement, st = w.parent.getComputedStyle(fe);
      if (st.display === "none" || st.visibility === "hidden" || fe.hidden) return false;
    }
  } catch {}
  return true;
}

function conferirTela() {
  const aVista = estaAMostra() &&
    [...visiveis].some((el) => el.isConnected && el.classList.contains("hf-prot"));
  clearTimeout(tDesliga);
  if (aVista) pedirNoTopo(ID_JANELA, true);
  else tDesliga = setTimeout(() => pedirNoTopo(ID_JANELA, false), 350);
  // Com o bloqueio pedido, confere de novo de tempos em tempos (um iframe pode ser escondido sem avisar esta página).
  clearTimeout(tConfere);
  if (aVista) tConfere = setTimeout(conferirTela, 1500);
}

function observar(el, ativo) {
  if (!("IntersectionObserver" in window)) return;
  if (!observador) {
    observador = new IntersectionObserver((itens) => {
      for (const it of itens) {
        // Um pedacinho na tela já conta (o print pegaria esse pedaço).
        if (it.isIntersecting && it.intersectionRatio > 0) visiveis.add(it.target); else visiveis.delete(it.target);
      }
      conferirTela();
    }, { threshold: [0, 0.01] });
    document.addEventListener("visibilitychange", conferirTela);
    // Quadro escondido da rede.html (outra aba à vista) não conta.
    window.addEventListener("hf:gaveta", conferirTela);
    window.addEventListener("pagehide", () => { visiveis.clear(); clearTimeout(tDesliga); clearTimeout(tConfere); pedirNoTopo(ID_JANELA, false); });
    // Elementos tirados da página (folha fechada, cartão apagado) somem da conta.
    new MutationObserver(() => {
      let mudou = false;
      for (const el of visiveis) if (!el.isConnected) { visiveis.delete(el); mudou = true; }
      if (mudou) conferirTela();
    }).observe(document.documentElement, { childList: true, subtree: true });
  }
  if (ativo) observador.observe(el);
  else { observador.unobserve(el); visiveis.delete(el); conferirTela(); }
}

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Desenho da marca d'água (SVG repetido em diagonal): "@nick · 14/12" em branco suave com contorno escuro,
// para aparecer tanto em foto clara quanto escura.
export function desenhoMarca(texto) {
  const t = esc(String(texto || "Help Floripa").slice(0, 40));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="150" viewBox="0 0 240 150">` +
    `<g transform="rotate(-24 120 75)" font-family="Arial, sans-serif" font-size="14" font-weight="700" text-anchor="middle">` +
    `<text x="120" y="62" fill="rgba(255,255,255,.30)" stroke="rgba(0,0,0,.22)" stroke-width=".6">${t}</text>` +
    `<text x="120" y="82" font-size="9" font-weight="400" fill="rgba(255,255,255,.26)" stroke="rgba(0,0,0,.18)" stroke-width=".4">Help Floripa · protegido</text>` +
    `</g></svg>`;
  return `url("data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}")`;
}

function dataCurta() {
  const d = new Date();
  return String(d.getDate()).padStart(2, "0") + "/" + String(d.getMonth() + 1).padStart(2, "0");
}

function instalar() {
  if (instalado) return;
  instalado = true;
  const css = document.createElement("style");
  css.id = "hfProtecaoCss";
  css.textContent = `.hf-prot-midia { position: relative; }
    .hf-marca { position: absolute; inset: 0; z-index: 4; pointer-events: none; background-image: var(--hf-marca); background-repeat: repeat;
      background-size: 240px 150px; border-radius: inherit; }
    .hf-prot img, .hf-prot video { -webkit-user-drag: none; user-drag: none; -webkit-touch-callout: none; }
    .hf-prot-aviso { position: fixed; left: 50%; bottom: 96px; transform: translateX(-50%); z-index: 99999; max-width: min(440px, calc(100vw - 32px));
      width: max-content; background: #111; color: #fff; border: 1px solid rgba(0,173,238,.55); border-radius: 14px; padding: 11px 16px;
      font: 600 14px/1.35 system-ui, sans-serif; box-shadow: 0 10px 30px rgba(0,0,0,.45); text-align: center; text-wrap: balance; }
    @media print {
      .hf-prot { visibility: hidden !important; }
      .hf-prot-aviso { display: none !important; }
      html.hf-tem-prot body::before { content: "Parte desta página é protegida pelo autor e não pode ser impressa · Help Floripa";
        display: block; padding: 12px; font: 600 13px sans-serif; color: #000; border: 1px solid #999; margin: 8px; }
    }`;
  (document.head || document.documentElement).appendChild(css);
  // Ctrl/Cmd + P (imprimir) e Ctrl/Cmd + S (salvar a página) com conteúdo protegido na tela.
  document.addEventListener("keydown", (e) => {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    const k = String(e.key || "").toLowerCase();
    if (k !== "p" && k !== "s") return;
    if (!temProtegido()) return;
    e.preventDefault(); e.stopPropagation();
    avisar(k === "p" ? "Esta página tem conteúdo protegido pelo autor: não dá para imprimir." : "Esta página tem conteúdo protegido pelo autor: não dá para salvar.");
  }, true);
  window.addEventListener("beforeprint", () => { if (temProtegido()) avisar("Conteúdo protegido pelo autor fica de fora da impressão."); });
}

function pintarMarca() {
  const valor = desenhoMarca(leitor ? `${leitor} · ${dataCurta()}` : `Help Floripa · ${dataCurta()}`);
  document.documentElement.style.setProperty("--hf-marca", valor);
}

let tAviso = null;
export function avisar(texto) {
  let a = document.querySelector(".hf-prot-aviso");
  if (!a) { a = document.createElement("div"); a.className = "hf-prot-aviso"; a.setAttribute("role", "status"); document.body.appendChild(a); }
  a.textContent = texto;
  clearTimeout(tAviso);
  tAviso = setTimeout(() => a.remove(), 3200);
}

export function temProtegido() {
  const tem = !!document.querySelector(".hf-prot");
  document.documentElement.classList.toggle("hf-tem-prot", tem);
  return tem;
}

// Quem está vendo (o @ dele, ou o nome). Pode ser chamado de novo quando o perfil carregar.
export function definirLeitor({ nick, nome } = {}) {
  const n = String(nick || "").replace(/^@/, "").trim();
  leitor = n ? "@" + n : String(nome || "").trim().split(/\s+/)[0] || "";
  instalar();
  pintarMarca();
}

export const ehProtegido = (perfil) => perfil?.protegido === true;

// Protege um bloco: some na impressão. `midias` = onde vai a marca d'água (um elemento ou lista; padrão: o próprio
// bloco quando ele é uma foto/vídeo). `ativo = false` tira a proteção.
export function proteger(bloco, { midias, ativo = true } = {}) {
  if (!bloco) return;
  instalar();
  if (!document.documentElement.style.getPropertyValue("--hf-marca")) pintarMarca();
  bloco.classList.toggle("hf-prot", ativo);
  observar(bloco, ativo);
  const lista = midias === undefined ? [] : (Array.isArray(midias) ? midias : [midias]);
  for (const m of lista) marcar(m, ativo);
  temProtegido();
}

// A marca d'água fica "inset: 0" dentro do elemento: ele precisa ser posicionado. Fora da página o navegador não
// calcula o estilo (o cartão ainda vai ser posto na lista): espera entrar (até ~15 s).
function ajustarPosicao(m, n = 0) {
  if (!m.isConnected) { if (n < 60) setTimeout(() => ajustarPosicao(m, n + 1), n < 20 ? 50 : 500); return; }
  if (!m.querySelector(":scope > .hf-marca")) return;
  if (getComputedStyle(m).position === "static") m.classList.add("hf-prot-midia");
}

// Só a marca d'água num elemento de foto/vídeo (o elemento precisa conter a foto).
export function marcar(m, ativo = true) {
  if (!m) return;
  instalar();
  // No app o print já sai preto: a marca com o @ é só para o navegador, que não deixa bloquear o print (24/12/2026, pedido do dono).
  if (ehAppNativo()) ativo = false;
  if (!document.documentElement.style.getPropertyValue("--hf-marca")) pintarMarca();
  const tem = m.querySelector(":scope > .hf-marca");
  if (!ativo) { tem?.remove(); m.classList.remove("hf-prot-midia"); return; }
  if (tem) return;
  const s = document.createElement("span");
  s.className = "hf-marca"; s.setAttribute("aria-hidden", "true");
  m.appendChild(s);
  ajustarPosicao(m);
}
