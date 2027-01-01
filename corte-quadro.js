// A rede abre cada página num quadro 6 px mais largo que a tela, para a barrinha de rolagem do Android ficar fora dela (rede.html); a página devolve os
// 6 px: margem à direita e as camadas de tela cheia terminando 6 px antes. O Mensagens rola dentro de uma caixa e fica de fora.
// Quem aplica é a casca (rede-app.js), ANTES do 1º desenho da página: quando só a página aplicava, ela entrava mais larga e encolhia na frente da
// pessoa (vídeos do dono, 01/01/2027). sem-menu-imagem.js repete, para a casca antiga guardada no aparelho.
const CSS = `html.hf-corte { --hf-corte: 6px; padding-right: var(--hf-corte); }
  html.hf-corte :is(.folha, .story-visor, .flash-criar, .visor-exp, .foto-grande, .pa-pagina, .reels, .md-visor, .topico, .cm-modal,
    .vt-modal, .vt-local-fundo, .hf-confirma-fundo, .hf-den-fundo, .hf-aval-fundo, .hfe-fundo, .esc-lista, .pl-fundo, .pv-fundo,
    .ad-modal-fundo, .hm-local-pop, .exp-busca, .gaveta-fundo, .hfl, .hf-volta-flash) { right: var(--hf-corte) !important; }
  html.hf-corte body.com-barra::after { right: var(--hf-corte); }
  html.hf-corte .barra-rede { right: var(--hf-corte) !important; margin-left: 0 !important; }
  html.hf-corte .fab-hf { margin-right: var(--hf-corte); }
  html.hf-corte :is(.toast, .hf-novas, .pa-ind) { translate: calc(var(--hf-corte) / -2) 0; }`;
export function aplicarCorte(d) {
  const r = d?.documentElement; if (!r || !d.head) return false;
  r.classList.add("hf-corte");
  if (!d.getElementById("hfCorteCss")) { const s = d.createElement("style"); s.id = "hfCorteCss"; s.textContent = CSS; d.head.appendChild(s); }
  return true;
}
// Casca: a cada página que entra no quadro, chama `faz(janela)` assim que ela tem documento (o requestAnimationFrame vem sempre antes do desenho).
export function aoEntrarPagina(f, faz) {
  let velho = null, vez = 0;
  const olhar = (n) => {
    if (n !== vez || !f.isConnected) return;
    try {
      const w = f.contentWindow, d = w.document;
      if (d !== velho && w.location.href !== "about:blank" && d.head) { velho = d; faz(w); w.addEventListener("pagehide", () => olhar(++vez)); return; }
    } catch { return; } // outra origem
    requestAnimationFrame(() => olhar(n));
  };
  olhar(++vez);
}
