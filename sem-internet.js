// =====================================================
// Sem internet (14/12/2026). Sem dependências. Ligado pelo firebase.js em todas as páginas.
// - Pílula discreta embaixo, acima da barra (no alto ela cobria o topo das páginas): "Sem internet · mostrando o que já foi baixado" (como o Instagram). Quando a conexão
//   volta: "Conectado de novo" por 2 s e o evento "hf:online" (as páginas podem atualizar o que estiver na tela).
// - Erros do Firebase em inglês por falta de conexão ("Failed to get document because the client is offline") viram
//   texto em português onde a página mostra a mensagem do erro (`textoOffline`).
// - Depois que a página carrega com internet, pede ao service worker para guardar as páginas principais, para elas
//   abrirem também sem internet mesmo que ainda não tenham sido abertas (só no Wi-Fi ou 4G sem "economia de dados").
// =====================================================
const ID = "hfSemInternet";
// (16/12/2026) O service worker guarda o HTML e TODO o código de cada uma (só o que ainda não tem ou mudou de versão).
const PRINCIPAIS = ["index.html", "rede.html", "feed.html", "mensagens.html", "usuarios.html", "mural.html", "notificacoes.html",
  "configuracoes.html", "negocios.html", "alertas.html", "servicos.html", "delivery.html", "shopping.html", "imoveis.html",
  "saude.html", "automotivo.html", "presentes.html", "social.html", "suporte.html", "ajuda.html"];

export const ehErroOffline = (e) => {
  const m = String(e?.message || e || "");
  return e?.code === "unavailable" || /client is offline|offline|network|Failed to fetch|NetworkError/i.test(m) || navigator.onLine === false;
};
export const textoOffline = (e, normal) => (ehErroOffline(e)
  ? "Sem internet. Isto ainda não foi guardado no aparelho: aparece assim que a conexão voltar."
  : normal ?? String(e?.message || e || ""));

function estilo() {
  if (document.getElementById(ID + "Css")) return;
  const s = document.createElement("style"); s.id = ID + "Css";
  s.textContent = `
/* Sem internet (19/12/2026): cartão no mesmo estilo do aviso de versão nova, na cor do tema (escuro e claro). */
#${ID} { --vb: #15191d; --vt: #f2f5f7; --vm: #9aa7b1; --vl: rgba(255,255,255,.10); --cor: #ff9f0a;
  position: fixed; left: 50%; bottom: calc(76px + var(--sab, env(safe-area-inset-bottom, 0px))); z-index: 99990;
  width: min(400px, calc(100vw - 24px)); box-sizing: border-box; display: flex; align-items: center; gap: 12px;
  padding: 12px 14px; border-radius: 18px; background: var(--vb); color: var(--vt); border: 1px solid var(--vl);
  box-shadow: 0 18px 48px -14px rgba(0,0,0,.7), 0 2px 8px rgba(0,0,0,.25); pointer-events: none;
  font: 14px/1.35 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  transform: translate(-50%, 24px); opacity: 0; transition: transform .32s cubic-bezier(.2,.8,.2,1), opacity .22s; }
:root[data-theme="light"] #${ID} { --vb: #ffffff; --vt: #0f1720; --vm: #5b6873; --vl: rgba(15,23,32,.10); --cor: #e08600;
  box-shadow: 0 18px 44px -16px rgba(15,23,32,.35), 0 2px 8px rgba(15,23,32,.08); }
#${ID}.on { transform: translate(-50%, 0); opacity: 1; }
#${ID}.volta { --cor: #22c55e; }
:root[data-theme="light"] #${ID}.volta { --cor: #16a34a; }
#${ID} .si-ic { width: 38px; height: 38px; flex: none; border-radius: 12px; display: grid; place-items: center;
  color: var(--cor); background: color-mix(in srgb, var(--cor) 15%, transparent); transition: color .2s, background .2s; }
#${ID} .si-ic svg { width: 20px; height: 20px; }
#${ID} .si-tx { min-width: 0; flex: 1; }
#${ID} .si-tx b { display: block; font-size: 15px; font-weight: 700; letter-spacing: -.01em; }
#${ID} .si-tx small { display: block; margin-top: 2px; font-size: 13px; color: var(--vm); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
@media (min-width: 821px) { #${ID} { left: auto; right: 24px; bottom: 24px; transform: translate(0, 24px); } #${ID}.on { transform: none; } }
@media (prefers-reduced-motion: reduce) { #${ID} { transition: opacity .2s; } }
html.hf-sem-net .hfman { display: none !important; }
/* Aviso de versão nova (19/12/2026): cartão no estilo das grandes plataformas, na cor do tema (escuro e claro). */
#${ID}V { --vb: #15191d; --vt: #f2f5f7; --vm: #9aa7b1; --vl: rgba(255,255,255,.10); --vg: rgba(255,255,255,.06);
  position: fixed; left: 50%; bottom: calc(76px + var(--sab, env(safe-area-inset-bottom, 0px))); z-index: 99991;
  width: min(400px, calc(100vw - 24px)); box-sizing: border-box; padding: 14px 14px 12px; border-radius: 18px;
  background: var(--vb); color: var(--vt); border: 1px solid var(--vl);
  box-shadow: 0 18px 48px -14px rgba(0,0,0,.7), 0 2px 8px rgba(0,0,0,.25);
  font: 14px/1.35 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  transform: translate(-50%, 24px); opacity: 0; transition: transform .32s cubic-bezier(.2,.8,.2,1), opacity .22s; }
:root[data-theme="light"] #${ID}V { --vb: #ffffff; --vt: #0f1720; --vm: #5b6873; --vl: rgba(15,23,32,.10); --vg: rgba(15,23,32,.05);
  box-shadow: 0 18px 44px -16px rgba(15,23,32,.35), 0 2px 8px rgba(15,23,32,.08); }
#${ID}V.on { transform: translate(-50%, 0); opacity: 1; }
#${ID}V .nv-topo { display: flex; align-items: center; gap: 12px; }
#${ID}V .nv-ic { position: relative; width: 42px; height: 42px; flex: none; border-radius: 12px; overflow: hidden;
  background: #000 url("icone-192.png?v=3") center / cover no-repeat; box-shadow: 0 0 0 1px var(--vl); }
#${ID}V .nv-ic::after { content: ""; position: absolute; right: 3px; bottom: 3px; width: 9px; height: 9px; border-radius: 50%;
  background: #00adee; box-shadow: 0 0 0 2px var(--vb); }
#${ID}V .nv-tx { min-width: 0; flex: 1; }
#${ID}V .nv-tx b { display: block; font-size: 15px; font-weight: 700; letter-spacing: -.01em; }
#${ID}V .nv-tx small { display: block; margin-top: 2px; font-size: 13px; color: var(--vm); }
#${ID}V .nv-bts { display: flex; justify-content: flex-end; gap: 8px; margin-top: 12px; }
#${ID}V button { -webkit-tap-highlight-color: transparent; border: 0; border-radius: 999px; font: inherit; font-weight: 650;
  min-height: 38px; padding: 0 16px; cursor: pointer; transition: background .15s, transform .1s; }
#${ID}V button:active { transform: scale(.97); }
#${ID}V .nv-nao { background: transparent; color: var(--vm); }
#${ID}V .nv-nao:hover { background: var(--vg); color: var(--vt); }
#${ID}V .nv-sim { display: inline-flex; align-items: center; gap: 8px; background: #00adee; color: #fff; padding: 0 18px; }
#${ID}V .nv-sim:hover { background: #0087c2; }
#${ID}V .nv-sim svg { width: 16px; height: 16px; }
#${ID}V .nv-sim.girando svg { animation: hfNvGiro .8s linear infinite; }
@keyframes hfNvGiro { to { transform: rotate(360deg); } }
@media (min-width: 821px) { #${ID}V { left: auto; right: 24px; bottom: 24px; transform: translate(0, 24px); } #${ID}V.on { transform: none; } }
@media (prefers-reduced-motion: reduce) { #${ID}V { transition: opacity .2s; } }`;
  document.head.appendChild(s);
}
let pilula = null, tVolta = 0;
const IC_SEM = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 8.8a15 15 0 0 1 4.2-2.6"/><path d="M10.7 5.1A15 15 0 0 1 22 8.8"/><path d="M5 12.6a10 10 0 0 1 4.7-2.4"/><path d="M15.6 10.9A10 10 0 0 1 19 12.6"/><path d="M8.5 16.4a5 5 0 0 1 7 0"/><path d="M12 20h.01"/><path d="M3 3l18 18"/></svg>';
const IC_VOLTA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 8.8a15 15 0 0 1 20 0"/><path d="M5 12.6a10 10 0 0 1 14 0"/><path d="M8.5 16.4a5 5 0 0 1 7 0"/><path d="M12 20h.01"/></svg>';
function mostrar(titulo, sub, volta) {
  estilo();
  if (!pilula) {
    pilula = document.createElement("div"); pilula.id = ID; pilula.setAttribute("role", "status"); pilula.setAttribute("aria-live", "polite");
    pilula.innerHTML = '<span class="si-ic"></span><div class="si-tx"><b></b><small></small></div>';
    document.body.appendChild(pilula);
  }
  pilula.querySelector(".si-ic").innerHTML = volta ? IC_VOLTA : IC_SEM;
  pilula.querySelector("b").textContent = titulo;
  pilula.querySelector("small").textContent = sub;
  pilula.classList.toggle("volta", !!volta);
  requestAnimationFrame(() => pilula.classList.add("on"));
}
const esconder = () => pilula?.classList.remove("on");

// Versão nova do site (o service worker já baixou por trás os arquivos que mudaram): oferece "Atualizar".
// Sem tocar, a próxima abertura já vem com a versão nova (como os apps grandes atualizam).
export function novaVersao() {
  if (document.getElementById(ID + "V")) return;
  try { if (sessionStorage.getItem("hf-versao-avisada")) return; sessionStorage.setItem("hf-versao-avisada", "1"); } catch {}
  estilo();
  const el = document.createElement("div"); el.id = ID + "V"; el.setAttribute("role", "dialog"); el.setAttribute("aria-live", "polite");
  el.setAttribute("aria-label", "Nova versão disponível");
  el.innerHTML = `<div class="nv-topo"><span class="nv-ic" aria-hidden="true"></span>
<div class="nv-tx"><b>Nova versão disponível</b><small>O Help Floripa foi atualizado com melhorias.</small></div></div>
<div class="nv-bts"><button type="button" class="nv-nao">Agora não</button>
<button type="button" class="nv-sim"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg><span>Atualizar</span></button></div>`;
  const b = el.querySelector(".nv-sim"), x = el.querySelector(".nv-nao");
  b.onclick = () => { b.classList.add("girando"); b.lastChild.textContent = "Atualizando…"; b.disabled = x.disabled = true; setTimeout(() => location.reload(), 150); };
  x.onclick = () => { el.classList.remove("on"); setTimeout(() => el.remove(), 320); };
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add("on"));
}

function guardarPrincipais() {
  try {
    const c = navigator.connection;
    if (c && (c.saveData || /2g/.test(c.effectiveType || ""))) return;
    if (sessionStorage.getItem("hf-guardou-paginas")) return;
    sessionStorage.setItem("hf-guardou-paginas", "1");
  } catch {}
  navigator.serviceWorker?.ready.then((r) => r.active?.postMessage({ tipo: "hf-guardar-paginas", paginas: PRINCIPAIS })).catch(() => {});
}

export function ligarSemInternet() {
  // Só a janela de cima mostra a pílula (os quadros da rede e a gaveta do chat não repetem).
  let deCima = true; try { deCima = window.top === window.self; } catch {}
  const agir = () => {
    if (!deCima) return;
    document.documentElement.classList.toggle("hf-sem-net", navigator.onLine === false);
    if (navigator.onLine === false) { clearTimeout(tVolta); mostrar("Sem internet", "Mostrando o que já foi baixado."); }
  };
  if (deCima) navigator.serviceWorker?.addEventListener("message", (e) => { if (e.data?.tipo === "hf-nova-versao") novaVersao(); });
  addEventListener("offline", agir);
  addEventListener("online", () => {
    document.documentElement.classList.remove("hf-sem-net");
    if (deCima && pilula?.classList.contains("on")) { mostrar("Conectado de novo", "Tudo voltou ao normal.", true); clearTimeout(tVolta); tVolta = setTimeout(esconder, 2200); }
    try { window.dispatchEvent(new Event("hf:online")); } catch {}
  });
  if (document.body) agir(); else addEventListener("DOMContentLoaded", agir, { once: true });
  if (navigator.onLine !== false) {
    const depois = () => setTimeout(guardarPrincipais, 4000);
    if (document.readyState === "complete") depois(); else addEventListener("load", depois, { once: true });
  }
}
