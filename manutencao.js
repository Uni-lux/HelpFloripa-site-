// =====================================================
// Aviso de manutenção (temporário), em todas as páginas que carregam o firebase.js.
// Para LIGAR ou DESLIGAR: mude ATIVO abaixo (true/false) e aumente o ?v= do manutencao.js
// no firebase.js (senão o celular pode seguir com a versão antiga em cache). Texto novo
// aparece de novo para quem já tinha fechado o anterior.
// Não bloqueia nada: é só um cartão embaixo da tela com X para fechar. Fechado, só volta
// numa nova visita (sessão do navegador).
// =====================================================
const ATIVO = true;
const TITULO = "Melhorias em andamento";
const TEXTO = "Algumas funções podem ficar lentas por alguns instantes.";
const PREVISAO = ""; // ex.: "Previsão: hoje, às 18h" (vazio = não mostra)

// Faixa discreta no padrão das grandes plataformas: uma linha, cor neutra, só a bolinha de status
// em âmbar. Tocar em "Detalhes" mostra a previsão (quando houver) e o link da Central de Ajuda.
const CSS = `
.hfman { position: fixed; z-index: 9700; left: 50%; bottom: calc(12px + env(safe-area-inset-bottom, 0px)); transform: translateX(-50%);
  width: min(460px, calc(100% - 24px)); box-sizing: border-box; padding: 10px 6px 10px 14px; border-radius: 14px;
  background: rgba(22, 26, 30, .94); color: #eef2f5; border: 1px solid rgba(255,255,255,.10);
  -webkit-backdrop-filter: blur(14px); backdrop-filter: blur(14px); box-shadow: 0 10px 30px rgba(0,0,0,.35);
  font: 13.5px/1.4 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif; animation: hfmanEntra .35s cubic-bezier(.2,.8,.2,1); }
:root[data-theme="light"] .hfman { background: rgba(255,255,255,.96); color: #14202a; border-color: rgba(15,27,34,.10); box-shadow: 0 10px 30px rgba(15,27,34,.14); }
.hfman.saindo { animation: hfmanSai .22s ease-in forwards; }
@keyframes hfmanEntra { from { opacity: 0; transform: translate(-50%, 12px); } }
@keyframes hfmanSai { to { opacity: 0; transform: translate(-50%, 12px); } }
.hfman-l { display: flex; align-items: center; gap: 10px; }
.hfman-dot { flex: none; position: relative; width: 8px; height: 8px; border-radius: 50%; background: #f5a524; }
.hfman-dot::after { content: ""; position: absolute; inset: -4px; border-radius: 50%; border: 2px solid #f5a524; opacity: 0; animation: hfmanOnda 2s ease-out infinite; }
@keyframes hfmanOnda { 0% { transform: scale(.4); opacity: .7; } 100% { transform: scale(1.3); opacity: 0; } }
.hfman-tx { flex: 1; min-width: 0; }
.hfman-tx strong { font-weight: 700; }
.hfman-tx span { color: color-mix(in srgb, currentColor 72%, transparent); }
.hfman-mais { flex: none; border: 0; background: none; color: #36bdf2; font: inherit; font-weight: 700; padding: 6px 6px; cursor: pointer; border-radius: 8px; }
:root[data-theme="light"] .hfman-mais { color: #0077b6; }
.hfman-x { flex: none; width: 32px; height: 32px; display: grid; place-items: center; border: 0; border-radius: 50%; background: none; color: inherit; opacity: .6; cursor: pointer; }
.hfman-x:hover { opacity: 1; background: rgba(127,127,127,.15); }
.hfman-x svg { width: 16px; height: 16px; fill: none; stroke: currentColor; stroke-width: 2.2; stroke-linecap: round; }
.hfman-det { display: none; margin: 8px 8px 2px 18px; padding-top: 8px; border-top: 1px solid rgba(127,127,127,.2); font-size: 12.5px;
  color: color-mix(in srgb, currentColor 75%, transparent); }
.hfman.aberto .hfman-det { display: block; }
.hfman-det a { color: inherit; font-weight: 700; }
@media (prefers-reduced-motion: reduce) { .hfman, .hfman.saindo { animation: none; } }`;

const X = '<path d="M6 6l12 12M18 6L6 18"/>';
const svg = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;

export function avisoManutencao() {
  // Dentro da gaveta de mensagens (iframe) a página de fora já mostra o aviso.
  if (!ATIVO || window.top !== window.self) return;
  // A chave muda junto com o texto: aviso novo aparece de novo para quem fechou o anterior.
  let n = 0; for (const c of TITULO + TEXTO + PREVISAO) n = (n * 31 + c.charCodeAt(0)) | 0;
  const chave = "hf-manutencao-" + (n >>> 0).toString(36);
  try { if (sessionStorage.getItem(chave) === "fechado") return; } catch {}
  const mostrar = () => {
    if (document.querySelector(".hfman")) return;
    const st = document.createElement("style"); st.textContent = CSS; document.head.append(st);
    const el = document.createElement("div");
    el.className = "hfman"; el.setAttribute("role", "status");
    el.innerHTML = `<div class="hfman-l"><i class="hfman-dot"></i>
      <div class="hfman-tx"><strong></strong> <span></span></div>
      <button type="button" class="hfman-mais" aria-expanded="false">Detalhes</button>
      <button type="button" class="hfman-x" aria-label="Fechar aviso">${svg(X)}</button></div>
      <div class="hfman-det"><span class="hfman-prev"></span>Seus dados estão seguros e nada é perdido. Se algo não funcionar,
      tente de novo em alguns minutos ou veja a <a href="ajuda.html">Central de Ajuda</a>.</div>`;
    el.querySelector("strong").textContent = TITULO + ".";
    el.querySelector(".hfman-tx span").textContent = TEXTO;
    if (PREVISAO) el.querySelector(".hfman-prev").textContent = PREVISAO + ". ";
    const mais = el.querySelector(".hfman-mais");
    mais.addEventListener("click", () => {
      const ab = el.classList.toggle("aberto");
      mais.setAttribute("aria-expanded", ab); mais.textContent = ab ? "Ocultar" : "Detalhes";
    });
    el.querySelector(".hfman-x").addEventListener("click", () => {
      try { sessionStorage.setItem(chave, "fechado"); } catch {}
      el.classList.add("saindo");
      setTimeout(() => el.remove(), 260);
    });
    document.body.append(el);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mostrar); else mostrar();
}
