// =====================================================
// Gaveta de mensagens: nas páginas do site (início, vitrines, ajuda...), o link
// "Mensagens" abre as conversas por cima da página atual, sem sair dela.
// Só no computador (à direita). No celular e na rede abre o Mensagens de verdade. O "voltar" fecha.
// Ctrl/Cmd + clique continua abrindo a página de mensagens normalmente.
// =====================================================
const CSS = `
.hfc-fundo { position: fixed; inset: 0; z-index: 9400; background: rgba(2, 8, 14, .55); opacity: 0; transition: opacity .25s; pointer-events: none; }
.hfc-fundo.on { opacity: 1; pointer-events: auto; } /* fechada: não cobre a página */
.hfc { position: fixed; z-index: 9401; top: 0; right: 0; bottom: 0; width: min(440px, 100vw); display: flex; flex-direction: column;
  background: var(--panel, #10181d); box-shadow: -24px 0 60px rgba(0, 0, 0, .45); transform: translateX(102%); transition: transform .3s cubic-bezier(.2, .8, .2, 1); }
.hfc.on { transform: none; }
.hfc:not(.on) { visibility: hidden; transition: transform .3s cubic-bezier(.2, .8, .2, 1), visibility 0s .3s; }
.hfc-topo { display: flex; align-items: center; gap: 4px; padding: 6px 6px 6px 14px; padding-top: max(6px, env(safe-area-inset-top)); border-bottom: 1px solid var(--line, #22313a);
  color: var(--text, #e9eef1); font: 700 14px/1 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; }
.hfc-topo span { flex: 1; letter-spacing: .3px; color: var(--muted, #8b9ba6); font-size: 12px; text-transform: uppercase; }
.hfc-topo a, .hfc-topo button { width: 38px; height: 38px; border: 0; border-radius: 50%; background: none; color: inherit; display: grid; place-items: center; cursor: pointer; }
.hfc-topo a:hover, .hfc-topo button:hover { background: rgba(127, 127, 127, .15); }
.hfc-topo svg { width: 20px; height: 20px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.hfc iframe { flex: 1; width: 100%; border: 0; background: var(--bg, #0b1014); }
html.hfc-aberto { overflow: hidden; }
@media (max-width: 640px) { .hfc { width: 100vw; } }
`;
let gaveta = null, fundo = null, quadro = null, aberta = false;

function montar() {
  const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
  fundo = document.createElement("div"); fundo.className = "hfc-fundo";
  gaveta = document.createElement("aside"); gaveta.className = "hfc";
  gaveta.setAttribute("role", "dialog"); gaveta.setAttribute("aria-label", "Mensagens"); gaveta.tabIndex = -1;
  const topo = document.createElement("div"); topo.className = "hfc-topo";
  const rot = document.createElement("span"); rot.textContent = "Mensagens";
  const cheia = document.createElement("a"); cheia.href = "mensagens.html"; cheia.title = "Abrir em tela cheia"; cheia.setAttribute("aria-label", "Abrir em tela cheia");
  cheia.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7"/></svg>';
  cheia.addEventListener("click", (e) => { e.preventDefault(); location.href = quadro.contentWindow?.location?.href || "mensagens.html"; });
  const x = document.createElement("button"); x.type = "button"; x.title = "Fechar"; x.setAttribute("aria-label", "Fechar mensagens");
  x.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>';
  x.addEventListener("click", () => fechar());
  topo.append(rot, cheia, x);
  quadro = document.createElement("iframe"); quadro.title = "Mensagens";
  quadro.addEventListener("load", avisarQuadro);
  gaveta.append(topo, quadro);
  fundo.addEventListener("click", () => fechar());
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && aberta && document.activeElement !== quadro) fechar(); });
  window.addEventListener("popstate", () => { if (aberta && !history.state?.hfChat) fechar(false); });
  document.body.append(fundo, gaveta);
}

// A gaveta fechada continua carregada (escondida): o Mensagens de dentro precisa saber, senão a conversa que
// estava aberta marca como lidas as mensagens que chegam e não avisa (mensagens.html → escondida()).
function avisarQuadro() {
  try { const w = quadro?.contentWindow; if (!w) return; w.__hfGavetaAberta = aberta; w.dispatchEvent(new Event("hf:gaveta")); } catch {}
}
// Na rede e no celular não há gaveta (25/12/2026, print do dono: aparecia "Mensagens" duas vezes): abre a conversa na aba ou na
// página do Mensagens, e o voltar traz de volta. A gaveta fica só no computador.
const rede = () => { try { return window.parent !== window && window.parent === window.top ? window.top.__hfShell || null : null; } catch { return null; } };
export const semGaveta = () => !!rede()?.abrirConversa || matchMedia("(max-width: 820px)").matches;
export function abrirChat(url = "mensagens.html") {
  if (semGaveta()) {
    const q = new URLSearchParams(url.split("?")[1] || ""), c = q.get("conversa"), S = rede();
    if (S?.abrirConversa && c && S.abrirConversa(c)) return;
    if (S?.abrirConversa && !q.toString()) { S.ir("mensagens"); return; }
    if (c) { q.set("volta", "1"); url = "mensagens.html?" + q; }
    window.__hfNavegando = true; location.href = url; return;
  }
  if (!gaveta) montar();
  // Mesmo link de novo, mas lá dentro a pessoa já saiu daquela conversa: abre a conversa pedida (antes mostrava a lista).
  const conv = new URLSearchParams(url.split("?")[1] || "").get("conversa");
  let agora = null; try { agora = new URLSearchParams(quadro.contentWindow.location.search).get("conversa"); } catch {}
  if (quadro.dataset.url !== url || (conv && conv !== agora)) { quadro.src = url; quadro.dataset.url = url; }
  if (!aberta) {
    aberta = true;
    history.pushState({ ...(history.state || {}), hfChat: true }, "", location.href); // o "voltar" fecha a gaveta
    document.documentElement.classList.add("hfc-aberto");
    requestAnimationFrame(() => { fundo.classList.add("on"); gaveta.classList.add("on"); gaveta.focus({ preventScroll: true }); });
    avisarQuadro();
  }
}
function fechar(voltarHistorico = true) {
  if (!aberta) return;
  aberta = false;
  fundo.classList.remove("on"); gaveta.classList.remove("on");
  document.documentElement.classList.remove("hfc-aberto");
  // O foco sai da conversa escondida (senão o Esc e as teclas continuavam indo para ela).
  if (document.activeElement === quadro || gaveta.contains(document.activeElement)) { try { quadro.blur(); document.activeElement?.blur?.(); window.focus(); } catch {} }
  avisarQuadro();
  // Desfaz a entrada criada ao abrir (as conversas abertas dentro da gaveta também ficam no histórico).
  if (voltarHistorico && history.state?.hfChat) history.back();
}

// Liga os links "Mensagens" da página (menu, atalhos, rodapé). O item da barra de baixo abre a página inteira.
document.addEventListener("click", (e) => {
  const a = e.target.closest?.('a[href^="mensagens.html"]');
  if (!a || a.closest("#barraRede, [data-chat-pagina]") || e.defaultPrevented || e.ctrlKey || e.metaKey || e.shiftKey || e.button > 0 || a.target === "_blank") return;
  e.preventDefault();
  abrirChat(a.getAttribute("href"));
});
window.hfAbrirChat = abrirChat;
