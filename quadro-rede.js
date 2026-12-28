// Lado de dentro da rede social numa página só (rede.html, rede-app.js). Sem dependências.
// As páginas das abas (feed, mural, mensagens, usuarios) chamam `ligarQuadro()`:
// - dentro da casca: link para outra aba troca de aba na casca (sem recarregar); o resto abre no próprio quadro;
// - fora da casca (página aberta sozinha): os itens da barra de baixo levam para a rede (rede.html?aba=...).
// `casca()` devolve a API da casca (window.top.__hfShell) ou null.

const ORDEM = ["inicio", "diario", "explorar", "comunidade", "mensagens", "perfil"];

export function casca() {
  try {
    if (window.top === window || window.parent !== window.top) return null;
    return window.top.__hfShell || null;
  } catch { return null; }
}
const semRede = () => { try { return localStorage.getItem("hf-sem-rede") === "1"; } catch { return false; } };

// Tocar de novo na aba em que a pessoa já está (19/12/2026, pedido dele: "toda vez que clica, atualiza; no WhatsApp não é
// assim"): não recarrega nada, só sobe para o começo (como os apps grandes). Antes o link seguia e a página inteira era
// baixada de novo.
export function subirAoTopo() {
  try { window.dispatchEvent(new CustomEvent("hf:aba-de-novo")); } catch {}
  const suave = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
  if (scrollY > 0) scrollTo({ top: 0, behavior: suave });
  document.querySelectorAll("#listaConversas").forEach((el) => { if (el.scrollTop > 0) el.scrollTo({ top: 0, behavior: suave }); });
}
const ehAAtual = (a) => a.getAttribute("aria-current") === "page" || a.classList.contains("ativo");

/** Abre outra página do site por cima da aba (o voltar traz esta de volta como estava). false = não deu: siga com location.href. */
export function abrirPorCima(url, opc) { try { return !!casca()?.abrirPagina?.(url, window, opc); } catch { return false; } }
/** Vai para uma página: por cima da aba, na rede; no lugar desta, fora dela. */
export function irPagina(url, opc) { if (abrirPorCima(url, opc)) return true; window.__hfNavegando = true; location.href = url; return false; }
window.__hfIrPagina = irPagina; // páginas com o código dentro do HTML (social.html)
let ligado = false;
export function ligarQuadro() {
  if (ligado) return;
  ligado = true;
  const S = casca();
  if (S) S.insets?.(window); // faixa do sistema (Android/iPhone): dentro do quadro o env(safe-area-inset-*) é 0
  if (!S) {
    // Aba em que a pessoa já está: só sobe para o começo (vale também com a rede desligada).
    document.addEventListener("click", (e) => {
      if (e.defaultPrevented) return;
      const a = e.target.closest?.("#barraRede a");
      if (a && ehAAtual(a)) { e.preventDefault(); subirAoTopo(); }
    });
    // Página aberta sozinha: a barra leva para a rede (lá a troca de aba é instantânea).
    if (semRede() || window.top !== window) return;
    // Diário e Explorar continuam trocando aqui mesmo no feed (feed.js cuida); os outros vão para a rede.
    document.addEventListener("click", (e) => {
      if (e.defaultPrevented) return;
      const a = e.target.closest?.("#barraRede a");
      if (!a) return;
      const i = [...document.querySelectorAll("#barraRede a")].indexOf(a);
      const k = a.dataset.barra || ORDEM[i];
      if (!ORDEM.includes(k)) return;
      e.preventDefault();
      location.href = `rede.html?aba=${k}`;
    });
    return;
  }
  document.documentElement.classList.add("na-rede");
  // Sem barra de rolagem nas abas da rede (o "tracinho" cinza aparecia na beirada durante o deslize entre abas).
  { const st = document.createElement("style"); st.textContent = "html.na-rede{scrollbar-width:none}html.na-rede::-webkit-scrollbar{display:none}"; document.head.appendChild(st); }
  document.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button > 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const a = e.target.closest?.("a[href]");
    if (!a || a.hasAttribute("download")) return;
    if (a.target && !["_self", "_top", "_parent"].includes(a.target)) return; // nova aba/janela: segue normal
    const d = S.destinoDe(a.href, window);
    // Item da barra da aba em que a pessoa já está: não segue o link (recarregaria a página), só sobe para o começo.
    if (d === "aqui" && a.closest("#barraRede") && ehAAtual(a)) { e.preventDefault(); subirAoTopo(); return; }
    if (d === "aqui") { if (a.target === "_top" || a.target === "_parent") { e.preventDefault(); location.href = a.href; } return; }
    if (d) { e.preventDefault(); S.ir(d); return; }
    // Perfil de outra pessoa: por cima desta página, que fica como está (rede-app.js abrirPerfil).
    try { const u = new URL(a.href, location.href), p = u.searchParams.get("perfil"); if (u.origin === location.origin && u.pathname.endsWith("/usuarios.html") && p && S.abrirPerfil) { e.preventDefault(); S.abrirPerfil(p, window).then((ok) => { if (!ok) location.href = a.href; }); return; } } catch {}
    // Outra página do site: por cima desta, que fica como está (rede-app.js abrirPagina).
    if (abrirPorCima(a.href)) { e.preventDefault(); return; }
    // Página que não é aba: abre neste quadro (o "_top" das gavetas tiraria a pessoa da rede).
    if (a.target === "_top" || a.target === "_parent") {
      let u; try { u = new URL(a.href, location.href); } catch { return; }
      if (u.origin === location.origin) { e.preventDefault(); location.href = u.href; }
    }
  });
}
