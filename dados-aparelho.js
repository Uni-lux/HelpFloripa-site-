// =====================================================
// Armazenamento e dados (19/12/2026, Configurações). Sem dependências além do cache-msgs.js.
// Mostra o que o Help Floripa guardou NESTE aparelho para funcionar sem internet (páginas, mensagens, fotos e áudios),
// quando conferiu as atualizações pela última vez e o espaço usado, e oferece "Conferir atualizações agora" e "Apagar
// as cópias deste aparelho". Os números vêm do service worker (sw.js, mensagem hf-estado-guardado) e do cache-msgs.js.
// =====================================================
import { resumoGuardado, apagarTudo } from "./cache-msgs.js?v=4";

const SVG = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IC = {
  app: SVG('<rect x="5" y="2" width="14" height="20" rx="3"/><path d="M11 18h2"/>'),
  paginas: SVG('<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/>'),
  msgs: SVG('<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>'),
  fotos: SVG('<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="m21 16-5-5-9 9"/>'),
  disco: SVG('<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v6c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/>'),
  escudo: SVG('<path d="M12 3 5 6v5c0 4.5 3 8.3 7 10 4-1.7 7-5.5 7-10V6z"/><path d="m9 12 2 2 4-4"/>'),
  girar: SVG('<path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/>'),
  lixo: SVG('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>')
};
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
export function tamanho(b) {
  if (!Number.isFinite(b) || b <= 0) return "0 KB";
  if (b < 1024 * 1024) return Math.max(1, Math.round(b / 1024)) + " KB";
  if (b < 1024 ** 3) return (b / 1024 / 1024).toFixed(b < 10 * 1024 * 1024 ? 1 : 0).replace(".", ",") + " MB";
  return (b / 1024 ** 3).toFixed(1).replace(".", ",") + " GB";
}
export function haQuanto(ms) {
  if (!ms) return "nunca";
  const m = Math.round((Date.now() - ms) / 60000);
  if (m < 1) return "agora";
  if (m < 60) return `há ${m} min`;
  const h = Math.round(m / 60);
  if (h < 24) return `há ${h} h`;
  const d = Math.round(h / 24);
  return d === 1 ? "ontem" : `há ${d} dias`;
}
// Pergunta ao service worker (com prazo: sem ele, o resto da tela aparece igual).
function falarComSw(msg, prazo = 3000) {
  return new Promise((ok) => {
    const sw = navigator.serviceWorker?.controller;
    if (!sw) return ok(null);
    const c = new MessageChannel(); const t = setTimeout(() => ok(null), prazo);
    c.port1.onmessage = (e) => { clearTimeout(t); ok(e.data); };
    try { sw.postMessage(msg, [c.port2]); } catch { clearTimeout(t); ok(null); }
  });
}
export async function estadoAparelho(uid) {
  const [sw, msgs, est, fixo] = await Promise.all([
    falarComSw({ tipo: "hf-estado-guardado" }),
    uid ? resumoGuardado(uid).catch(() => null) : null,
    navigator.storage?.estimate?.().catch(() => null) ?? null,
    navigator.storage?.persisted?.().catch(() => null) ?? null
  ]);
  return { sw, msgs, usado: est?.usage || 0, livre: est?.quota || 0, fixo };
}
// Uma frase só para a linha das Configurações.
export async function resumoLinha(uid) {
  const e = await estadoAparelho(uid);
  if (!e.sw) return "Guarda o app no aparelho para usar sem internet";
  const conv = e.msgs?.conversas || 0;
  return `${e.sw.conferidas || e.sw.paginas} páginas · ${conv} ${conv === 1 ? "conversa" : "conversas"} · ${tamanho(e.usado)}`;
}

export function montarArmazenamento(corpo, uid, { confirmar, aviso }) {
  let ouvinte = null;
  const pintar = async () => {
    const e = await estadoAparelho(uid);
    const sw = e.sw, online = navigator.onLine !== false;
    const pronto = sw && sw.completo && sw.conferidas >= sw.total;
    let titulo, sub, cls;
    if (!sw) { titulo = "Cópia no aparelho desligada"; sub = "Abra o Help Floripa pelo navegador ou pelo app com internet para guardar as páginas."; cls = "alerta"; }
    else if (pronto) { titulo = "Tudo guardado neste aparelho"; sub = `O app abre e funciona sem internet. Atualizações conferidas ${haQuanto(sw.em)}.`; cls = "ok"; }
    else if (!sw.total) { titulo = "Vamos guardar o app no aparelho"; sub = "Começa sozinho quando você usa o Help Floripa com internet, ou toque em \u201cConferir atualizações agora\u201d."; cls = "andando"; }
    else { titulo = "Guardando o app no aparelho"; sub = `${sw.conferidas || 0} de ${sw.total} páginas prontas. Continua sozinho quando você usa o Help Floripa com internet.`; cls = "andando"; }
    const pct = sw && sw.total ? Math.min(100, Math.round((sw.conferidas / sw.total) * 100)) : 0;
    const usoPct = e.livre ? Math.max(1, Math.round((e.usado / e.livre) * 100)) : 0;
    const linha = (ic, t, v, s) => `<div class="ad-linha"><span class="ad-ic">${ic}</span><span class="ad-tx"><b>${esc(t)}</b>${s ? `<small>${esc(s)}</small>` : ""}</span><span class="ad-v">${esc(v)}</span></div>`;
    corpo.innerHTML = `
<div class="ad-topo ${cls}"><span class="ad-topo-ic">${IC.app}</span><div><strong>${esc(titulo)}</strong><span>${esc(sub)}</span></div></div>
${sw && !pronto && sw.total ? `<div class="ad-barra" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${pct}"><i style="width:${pct}%"></i></div>` : ""}
<div class="ad-grupo">
  ${linha(IC.paginas, "Páginas do app", sw && sw.total ? `${sw.conferidas || 0} de ${sw.total}` : "—", "Abrem na hora, também sem internet")}
  ${linha(IC.msgs, "Mensagens", e.msgs ? `${e.msgs.mensagens.toLocaleString("pt-BR")}` : "—", e.msgs ? `${e.msgs.conversas} ${e.msgs.conversas === 1 ? "conversa baixada" : "conversas baixadas"}, como no WhatsApp` : "")}
  ${linha(IC.fotos, "Fotos e áudios", sw ? String(sw.fotos) : "—", "Das conversas, perfis e publicações que você viu")}
  ${linha(IC.disco, "Espaço usado", tamanho(e.usado), e.livre ? `${usoPct}% do espaço que o navegador libera (${tamanho(e.livre)})` : "")}
  ${linha(IC.escudo, "Proteção contra limpeza", e.fixo ? "Ligada" : "Automática", e.fixo ? "O celular não apaga as cópias quando fica sem espaço" : "O navegador decide; no app instalado ela liga sozinha")}
</div>
<p class="ad-nota">Só desce o que mudou: sem novidade no site, nada é baixado. A conferência acontece no máximo a cada 10 minutos.${sw?.baixados ? ` Na última, desceram ${tamanho(sw.baixados)}.` : ""}</p>
<div class="ad-bts">
  <button type="button" class="btn pri ad-conferir" ${online && navigator.serviceWorker?.controller ? "" : "disabled"}>${IC.girar}<span>${online ? "Conferir atualizações agora" : "Sem internet agora"}</span></button>
  <button type="button" class="btn sec ad-apagar">${IC.lixo}<span>Apagar as cópias deste aparelho</span></button>
</div>`;
    const bC = corpo.querySelector(".ad-conferir"), bA = corpo.querySelector(".ad-apagar");
    bC.onclick = () => {
      bC.disabled = true; bC.classList.add("girando"); bC.querySelector("span").textContent = "Conferindo…";
      const sw2 = navigator.serviceWorker;
      const fim = (ev) => {
        if (ev && ev.data?.tipo !== "hf-guardado") return;
        sw2.removeEventListener("message", fim); clearTimeout(tm);
        aviso(!ev || ev.data.erro ? (ev?.data.erro === "sem-rede" ? "Sem conexão: confira de novo quando a internet voltar." : "Não foi possível conferir agora. Tente de novo em instantes.")
          : ev.data.bytes ? `Atualizado: desceram ${tamanho(ev.data.bytes)}.` : "Tudo em dia: nada para baixar.");
        pintar();
      };
      const tm = setTimeout(() => fim(null), 90000);
      sw2.addEventListener("message", fim);
      sw2.controller.postMessage({ tipo: "hf-sincronizar", agora: true });
    };
    bA.onclick = async () => {
      if (!(await confirmar({ titulo: "Apagar as cópias deste aparelho?", texto: "Saem as páginas, as mensagens, as fotos e os áudios guardados neste aparelho. Nada some da sua conta: tudo volta a ser baixado quando você usar o Help Floripa com internet.", ok: "Apagar", icone: "lixo" }))) return;
      await falarComSw({ tipo: "hf-apagar-copias" }, 8000);
      if (uid) await apagarTudo(uid);
      aviso("Cópias apagadas deste aparelho.");
      pintar();
    };
  };
  if (!ouvinte) {
    ouvinte = (e) => { if (e.data?.tipo === "hf-guardado" && corpo.isConnected) pintar(); };
    navigator.serviceWorker?.addEventListener("message", ouvinte);
  }
  return pintar();
}

export const CSS_ARMAZENAMENTO = `
.ad-topo { display: flex; gap: 14px; align-items: center; padding: 4px 2px 14px; }
.ad-topo-ic { width: 52px; height: 52px; flex: none; border-radius: 16px; display: grid; place-items: center; color: #fff; background: linear-gradient(135deg, #00adee, #0077b6); box-shadow: 0 10px 24px rgba(0,173,238,.28); }
.ad-topo.ok .ad-topo-ic { background: linear-gradient(135deg, #22c55e, #15803d); box-shadow: 0 10px 24px rgba(34,197,94,.25); }
.ad-topo.alerta .ad-topo-ic { background: linear-gradient(135deg, #f59e0b, #b45309); box-shadow: 0 10px 24px rgba(245,158,11,.25); }
.ad-topo-ic svg { width: 26px; height: 26px; display: block; position: static; margin: 0; color: #fff; stroke: #fff; }
.ad-topo strong { display: block; font-size: 16px; font-weight: 800; color: var(--text); }
.ad-topo span { display: block; margin-top: 3px; font-size: 13px; line-height: 1.45; color: var(--muted); }
.ad-barra { height: 6px; border-radius: 99px; background: var(--line); overflow: hidden; margin: 0 2px 14px; }
.ad-barra i { display: block; height: 100%; border-radius: inherit; background: #00adee; transition: width .4s; }
.ad-grupo { border: 1px solid var(--line); border-radius: 16px; overflow: hidden; }
.ad-linha { display: flex; align-items: center; gap: 12px; padding: 12px 14px; }
.ad-linha + .ad-linha { border-top: 1px solid var(--line); }
.ad-ic { width: 34px; height: 34px; flex: none; border-radius: 10px; display: grid; place-items: center; color: var(--text); background: var(--panel-2, rgba(127,127,127,.12)); }
.ad-ic svg { width: 18px; height: 18px; display: block; position: static; margin: 0; }
.ad-tx { flex: 1; min-width: 0; }
.ad-tx b { display: block; font-size: 14px; font-weight: 700; color: var(--text); }
.ad-tx small { display: block; margin-top: 2px; font-size: 12px; line-height: 1.35; color: var(--muted); }
.ad-v { flex: none; font-size: 14px; font-weight: 700; color: var(--text); font-variant-numeric: tabular-nums; text-align: right; }
.ad-nota { margin: 12px 2px 0; font-size: 12px; line-height: 1.5; color: var(--muted); }
.ad-bts { display: grid; gap: 10px; margin-top: 16px; }
.ad-bts .btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 46px; width: 100%; }
.ad-bts .btn svg { width: 18px; height: 18px; display: block; position: static; margin: 0; flex: none; }
.ad-bts .ad-apagar { color: #ef4444; }
.ad-conferir.girando svg { animation: adGiro .8s linear infinite; }
@keyframes adGiro { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .ad-conferir.girando svg { animation-duration: 2s; } }`;
