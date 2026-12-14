// =====================================================
// Proteção de conteúdo (pedido do dono, 14/12/2026): quem ativa em Configurações → Privacidade → "Proteger minhas
// fotos e publicações" (`perfis_publicos.protegido`, gravado pela função `perfil`) ganha, para QUEM VÊ:
//   1) imprimir / "Salvar como PDF" sai sem o conteúdo protegido (CSS de impressão) e Ctrl+P / Ctrl+S avisam;
//   2) marca d'água com o @ de quem está vendo por cima das fotos, vídeos e flashes dessa pessoa.
// Vale no site e no app instalado (é o mesmo código). Não existe jeito de impedir print da tela no navegador: a marca
// d'água mostra de quem veio a cópia. No app nativo (se um dia existir) dá para bloquear o print no Android.
// Sem dependências. Quem vê o PRÓPRIO conteúdo não recebe proteção (as páginas só chamam `proteger` para os outros).
// =====================================================
let leitor = "";
let instalado = false;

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
  const lista = midias === undefined ? [] : (Array.isArray(midias) ? midias : [midias]);
  for (const m of lista) marcar(m, ativo);
  temProtegido();
}

// Só a marca d'água num elemento de foto/vídeo (o elemento precisa conter a foto).
export function marcar(m, ativo = true) {
  if (!m) return;
  instalar();
  if (!document.documentElement.style.getPropertyValue("--hf-marca")) pintarMarca();
  const tem = m.querySelector(":scope > .hf-marca");
  if (!ativo) { tem?.remove(); m.classList.remove("hf-prot-midia"); return; }
  if (tem) return;
  if (getComputedStyle(m).position === "static") m.classList.add("hf-prot-midia");
  const s = document.createElement("span");
  s.className = "hf-marca"; s.setAttribute("aria-hidden", "true");
  m.appendChild(s);
}
