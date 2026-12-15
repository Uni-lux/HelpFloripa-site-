// =====================================================
// Capa em todos os vídeos do site (16/12/2026). Cada <video> que entra na página (Diário, perfil, Explorar, Vídeos,
// Flash, Mensagens) ganha a capa: a que veio no link ("#capa=...", publicações novas) ou, nos vídeos antigos, um
// quadro tirado no aparelho quando ele chega perto da tela. Antes o celular mostrava a capa cinza com ▶ do navegador.
// Ligado pelo firebase.js (todas as páginas). Fica de fora: câmera, vídeo com [data-sem-capa] e quem já tem capa.
// =====================================================
import { pintarCapa, capaDe } from "./video-arquivo.js?v=4";

const VAZIO_GIF = "data:image/gif;base64,R0lGOD";
function ver(v) {
  if (!v || v.tagName !== "VIDEO" || v.srcObject || v.hasAttribute("data-sem-capa") || v.classList.contains("flash-cam")) return;
  const src = v.getAttribute("src") || "";
  if (!src || src === v.dataset.capaDe) return;
  if (v.poster && !v.poster.startsWith(VAZIO_GIF) && v.dataset.capaDe == null) return; // a página já pôs uma capa
  v.dataset.capaDe = src;
  // Vídeo que já começa tocando (visor do Flash, Vídeos): só a capa do link, sem tirar um quadro à parte (baixaria duas vezes).
  if (v.autoplay && !capaDe(src)) { v.poster = "data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"; return; }
  pintarCapa(v, src);
}
function varrer(n) {
  if (n.nodeType !== 1) return;
  if (n.tagName === "VIDEO") ver(n); else n.querySelectorAll?.("video").forEach(ver);
}
if (!window.__hfCapasVideos) {
  window.__hfCapasVideos = true;
  const ligar = () => {
    varrer(document.body);
    new MutationObserver((ms) => {
      for (const m of ms) {
        if (m.type === "attributes") ver(m.target);
        else m.addedNodes.forEach(varrer);
      }
    }).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["src"] });
  };
  if (document.body) ligar(); else addEventListener("DOMContentLoaded", ligar, { once: true });
}
