// =====================================================
// Aviso de download (28/12/2026, pedido do dono: "baixei um relatório e fiquei sem saber se tinha baixado").
// Um cartão embaixo, em qualquer página: "Baixando…" enquanto prepara e salva, depois "Baixado", onde ficou e, no app, "Abrir".
// No app novo sai também na barra de notificações do Android (HFAppPlugin.java). Tela do app por cima: o aviso vai para ela.
//   const b = comecarDownload("relatório.pdf"); ... salvarArquivo(blob, "relatório.pdf", b);   (deu erro: b.sair())
// Sem dependências. Arquivo novo para baixar = salvarArquivo, nunca um <a download> solto.
// =====================================================
const doApp = () => window.__hfBaixaApp || null; // app-nativo.js
const coberto = () => { try { return [window.__hfTelaApp, window.__hfChatApp].find((t) => t?.cobre?.() && t.aviso) || null; } catch { return null; } };
let n = 0;

const CSS = `
.hf-bx-area{position:fixed;z-index:9999;left:50%;bottom:calc(84px + var(--sab, env(safe-area-inset-bottom, 0px)));transform:translateX(-50%);width:min(420px,calc(100vw - 24px));display:grid;gap:8px;pointer-events:none}
.hf-bx{pointer-events:auto;box-sizing:border-box;display:flex;align-items:center;gap:12px;min-height:60px;padding:9px 8px 9px 14px;border-radius:16px;background:#1b1f23;color:#fff;border:1px solid rgba(255,255,255,.14);box-shadow:0 10px 30px rgba(0,0,0,.45);font:500 13px/1.35 system-ui,sans-serif;text-align:left}
.hf-bx svg{flex:none;width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.hf-bx.ok>svg{color:#3ee89e}.hf-bx.erro>svg{color:#ff7a70}.hf-bx.indo>svg{color:#00adee}
.hf-bx div{flex:1;min-width:0}
.hf-bx b,.hf-bx small{display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.hf-bx b{font-size:14.5px;font-weight:700}.hf-bx small{font-size:12.5px;color:rgba(255,255,255,.68)}
.hf-bx button{flex:none;min-height:42px;border:0;background:none;color:#4fd2ff;font:700 14px system-ui,sans-serif;padding:0 12px;border-radius:12px;cursor:pointer}
.hf-bx button.x{width:42px;padding:0;display:grid;place-items:center;color:rgba(255,255,255,.7)}.hf-bx button.x svg{width:18px;height:18px}`;
const ICONES = {
  indo: '<circle cx="12" cy="12" r="9" opacity=".25"/><path d="M12 3a9 9 0 0 1 9 9"/>',
  ok: '<circle cx="12" cy="12" r="9"/><path d="M8 12.300l2.800 2.800 5.400-5.800"/>',
  erro: '<circle cx="12" cy="12" r="9"/><path d="M12 7.500v5.500M12 16.400v.1"/>'
};
const svg = (d) => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;

function cartao() {
  let area = document.querySelector(".hf-bx-area");
  if (!area) {
    const st = document.createElement("style"); st.textContent = CSS; document.head.append(st);
    area = document.createElement("div"); area.className = "hf-bx-area"; area.setAttribute("role", "status"); area.setAttribute("aria-live", "polite"); document.body.append(area);
  }
  const c = document.createElement("div"); area.append(c); while (area.children.length > 3) area.firstChild.remove();
  return c;
}

export function comecarDownload(nome, etapa = "Preparando…") {
  const id = `b${Date.now().toString(36)}${++n}`; let c = null, girar = null, relogio = 0, fim = false;
  const pintar = (tipo, titulo, sub, abrir) => {
    const t = coberto();
    if (t) { c?.remove(); c = null; t.aviso(tipo === "indo" ? titulo : `${titulo}${sub ? " · " + sub : ""}`, abrir, "Abrir"); return; }
    c ||= cartao(); if (!c.isConnected) document.querySelector(".hf-bx-area")?.append(c);
    girar?.cancel(); girar = null; c.className = "hf-bx " + tipo; c.innerHTML = svg(ICONES[tipo]);
    const tx = document.createElement("div"), b = document.createElement("b"), s = document.createElement("small"); b.textContent = titulo; s.textContent = sub; s.title = nome; tx.append(b, s); c.append(tx);
    // Pelo relógio do navegador: gira também com as animações do celular desligadas.
    if (tipo === "indo") girar = c.firstChild.animate?.([{ transform: "rotate(0deg)" }, { transform: "rotate(360deg)" }], { duration: 900, iterations: Infinity });
    if (abrir) { const a = document.createElement("button"); a.type = "button"; a.textContent = "Abrir"; a.addEventListener("click", abrir); c.append(a); }
    if (tipo !== "indo") { const x = document.createElement("button"); x.type = "button"; x.className = "x"; x.setAttribute("aria-label", "Fechar"); x.innerHTML = svg('<path d="M6 6l12 12M18 6L6 18"/>'); const este = c; x.addEventListener("click", () => este.remove()); c.append(x); }
  };
  const acabar = (ms) => { fim = true; const este = c; clearTimeout(relogio); relogio = setTimeout(() => este?.remove(), ms); };
  pintar("indo", etapa, nome); doApp()?.andamento(id, nome, etapa);
  return {
    id,
    baixando(novo) { if (fim) return; if (novo) nome = novo; pintar("indo", "Baixando…", nome); doApp()?.andamento(id, nome, "Baixando…"); },
    // onde: "Downloads", "Galeria"... vazio = o navegador cuida do lugar.
    pronto(onde = "", abrir = null) { if (fim) return; pintar("ok", onde ? `Baixado em ${onde}` : "Download concluído", nome, abrir); acabar(9000); },
    erro(texto = "Não deu para salvar o arquivo.") { if (fim) return; pintar("erro", "O download não terminou", texto); acabar(9000); doApp()?.andamento(id, nome, ""); },
    // Quem chamou já explica o erro (ou não há o que avisar).
    sair() { if (fim) return; fim = true; girar?.cancel(); c?.remove(); doApp()?.andamento(id, nome, ""); }
  };
}

// Entrega o arquivo: no app vai para Downloads ou Galeria (app-nativo.js, que termina o aviso); no navegador, pelo download dele.
export function salvarArquivo(blob, nome, aviso = null) {
  const b = aviso || comecarDownload(nome, "Baixando…"); b.baixando(nome);
  const a = document.createElement("a"), url = URL.createObjectURL(blob); a.href = url; a.download = nome; a._hfBaixa = b;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
  if (!window.__hfAppNativo) b.pronto();
}
