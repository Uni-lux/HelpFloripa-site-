// Nome que não cabe no cartão vira sigla (pedido do dono, 01/01/2027): as últimas palavras viram iniciais até caber ("São José V. R. P."); se nem assim couber,
// só as iniciais ("SJVRP"). Fica com o pontilhado embaixo, e o toque mostra o nome inteiro. Palavra única não tem sigla: continua com "…" e também abre no toque.
const PEQUENAS = new Set(["de", "da", "do", "das", "dos", "e", "a", "o", "em", "na", "no", "para", "com"]);
const EMPRESA = /[\s,]+(ltda|me|mei|epp|eireli|s\/?a)\.?$/i;
const letra = (p) => (Array.from(p.normalize("NFC")).find((c) => /[\p{L}\p{N}]/u.test(c)) || "").toUpperCase();
/** Do nome inteiro ao mais curto: a tela fica com o primeiro que couber. */
export function formasCurtas(nome) {
  const limpo = String(nome ?? "").replace(/\s+/g, " ").trim(), sem = limpo.replace(EMPRESA, ""), saida = [limpo];
  if (sem && sem !== limpo) saida.push(sem);
  const ps = sem.split(" "), pesa = (p) => !PEQUENAS.has(p.toLowerCase()) && letra(p);
  for (let k = ps.length - 1; k >= 1; k--) {
    if (!pesa(ps[k - 1]) || !ps.slice(k).some(pesa)) continue; // não termina em "São José do"
    const t = ps.slice(0, k).join(" ") + " " + ps.slice(k).filter(pesa).map((p) => letra(p) + ".").join(" ");
    if (t !== saida.at(-1) && t.length < saida.at(-1).length) saida.push(t);
  }
  const s = ps.filter(pesa).map(letra).join(""); if (s.length >= 3) saida.push(s);
  return saida;
}

const tela = document.createElement("canvas").getContext("2d");
const largura = (t, fonte, esp) => { tela.font = fonte; return tela.measureText(t).width * 1.015 + esp * t.length; };
// Cabe em N linhas? As palavras descem inteiras, como na tela.
function cabe(t, larg, linhas, fonte, esp) {
  if (linhas === 1) return largura(t, fonte, esp) <= larg;
  let n = 1, atual = "";
  for (const p of t.split(" ")) {
    const junto = atual ? atual + " " + p : p;
    if (largura(junto, fonte, esp) <= larg) { atual = junto; continue; }
    if (largura(p, fonte, esp) > larg || ++n > linhas) return false;
    atual = p;
  }
  return true;
}

// Dados no próprio cartão (_hfSiglas): saiu da tela, some junto.
function ajustar(caixas) {
  const contas = [];
  for (const cx of caixas) { // primeiro só lê, depois só escreve: uma passada, sem travar a lista
    const w = cx.clientWidth; if (!w || cx._hfLarg === w) continue;
    cx._hfLarg = w;
    const s = getComputedStyle(cx), dentro = w - parseFloat(s.paddingLeft) - parseFloat(s.paddingRight);
    for (const x of cx._hfSiglas) if (x.el.isConnected) { const e = getComputedStyle(x.el); contas.push([x, dentro - (x.livre?.() || 0), x.reserva?.() || 0, `${e.fontWeight} ${e.fontSize} ${e.fontFamily}`, parseFloat(e.letterSpacing) || 0]); }
  }
  for (const [x, larg, reserva, fonte, esp] of contas) {
    const [nome, ...curtas] = formasCurtas(x.nome);
    if (cabe(nome, larg, x.linhas, fonte, esp)) pintar(x, nome, false);
    else pintar(x, curtas.find((y) => cabe(y, larg - reserva, x.linhas, fonte, esp)) || curtas.at(-1) || nome, true);
  }
}
function pintar({ el, nome }, t, curto) {
  if (el.textContent !== t) el.textContent = t;
  el.classList.toggle("hf-sigla", curto);
  if (curto) { el.setAttribute("role", "button"); el.setAttribute("aria-label", `Ver nome completo: ${nome}`); el.title = nome; }
  else if (el.hasAttribute("role")) { el.removeAttribute("role"); el.removeAttribute("aria-label"); el.removeAttribute("title"); }
}
const olho = typeof ResizeObserver === "undefined" ? null : new ResizeObserver((l) => ajustar(l.map((x) => x.target)));
document.fonts?.ready?.then(() => { const l = [...document.querySelectorAll(".hf-cx")]; l.forEach((cx) => { cx._hfLarg = 0; }); ajustar(l); }); // a letra certa chegou: mede de novo

/** caixa = quem dá a largura (o texto do cartão). livre() = quanto da linha já tem dono; reserva() = quanto vale guardar para o vizinho quando for encurtar. */
export function comSigla(el, nome, caixa, { linhas = 1, livre = null, reserva = null } = {}) {
  css(); el.textContent = nome;
  if (!caixa._hfSiglas) { caixa._hfSiglas = []; caixa.classList.add("hf-cx"); olho?.observe(caixa); }
  caixa._hfSiglas.push({ el, nome: String(nome ?? "").replace(/\s+/g, " ").trim(), linhas, livre, reserva });
  el.addEventListener("click", (e) => { if (!el.classList.contains("hf-sigla")) return; e.preventDefault(); e.stopPropagation(); mostrarNome(el, nome); });
  return el;
}

// O nome inteiro num balão, em cima do que foi tocado. Some no próximo toque, ao rolar ou em 4 s. No app vai pelo aviso do próprio Android.
let some = null;
function mostrarNome(el, nome) {
  some?.();
  if (window.__hfTelaApp?.cobre()) { window.__hfTelaApp.aviso(nome); return; }
  const b = document.createElement("div"); b.className = "hf-nome-inteiro"; b.setAttribute("role", "status"); b.textContent = nome; document.body.appendChild(b);
  const a = el.getBoundingClientRect(), r = b.getBoundingClientRect(), m = 12;
  b.style.left = Math.max(m, Math.min(innerWidth - r.width - m, a.left + Math.min(a.width, 120) / 2 - r.width / 2)) + "px";
  b.style.top = (a.top - r.height - 8 > 64 ? a.top - r.height - 8 : a.bottom + 8) + "px";
  const fim = () => { b.remove(); clearTimeout(t); removeEventListener("scroll", fim, true); removeEventListener("pointerdown", fim, true); if (some === fim) some = null; }, t = setTimeout(fim, 4000);
  some = fim; addEventListener("scroll", fim, { capture: true, passive: true }); addEventListener("pointerdown", fim, true);
}
let posto = false;
function css() {
  if (posto) return; posto = true;
  const s = document.createElement("style"); s.textContent = `.hf-sigla { cursor: help; text-decoration: underline dotted; text-decoration-thickness: 1px; text-underline-offset: 2px; text-decoration-color: color-mix(in srgb, currentColor 55%, transparent); }
.hf-nome-inteiro { position: fixed; z-index: 2147483000; left: 0; top: 0; box-sizing: border-box; max-width: min(320px, calc(100vw - 24px)); padding: 9px 13px; border-radius: 12px; background: #16202a; color: #fff; border: 1px solid rgba(255, 255, 255, .16); box-shadow: 0 8px 26px rgba(0, 0, 0, .35); font-size: 13.5px; font-weight: 650; line-height: 1.35; overflow-wrap: anywhere; pointer-events: none; }`;
  document.head.appendChild(s);
}
