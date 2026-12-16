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
#${ID} { position: fixed; left: 50%; bottom: calc(76px + var(--sab, env(safe-area-inset-bottom, 0px))); z-index: 99990; transform: translate(-50%, 180%); opacity: 0;
  display: inline-flex; align-items: center; gap: 8px; max-width: calc(100vw - 24px); padding: 8px 14px; border-radius: 999px;
  background: rgba(20, 24, 28, .94); color: #fff; font: 600 13px/1.25 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  box-shadow: 0 8px 28px -10px rgba(0,0,0,.6); border: 1px solid rgba(255,255,255,.12); pointer-events: none;
  transition: transform .28s ease, opacity .2s, background .2s; }
#${ID}.on { transform: translate(-50%, 0); opacity: 1; }
#${ID}.volta { background: rgba(18, 140, 82, .95); }
#${ID} i { width: 8px; height: 8px; border-radius: 50%; background: #ff9f0a; flex: none; }
#${ID}.volta i { background: #fff; }
#${ID} span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
html.hf-sem-net .hfman { display: none !important; }
#${ID}V { position: fixed; left: 50%; bottom: calc(76px + var(--sab, env(safe-area-inset-bottom, 0px))); z-index: 99991; transform: translate(-50%, 180%); opacity: 0;
  display: inline-flex; align-items: center; gap: 10px; max-width: calc(100vw - 24px); padding: 6px 6px 6px 14px; border-radius: 999px;
  background: rgba(20, 24, 28, .96); color: #fff; font: 600 13px/1.25 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  box-shadow: 0 8px 28px -10px rgba(0,0,0,.6); border: 1px solid rgba(255,255,255,.12); transition: transform .28s ease, opacity .2s; }
#${ID}V.on { transform: translate(-50%, 0); opacity: 1; }
#${ID}V i { width: 8px; height: 8px; border-radius: 50%; background: #00adee; flex: none; }
#${ID}V button { border: 0; border-radius: 999px; background: #00adee; color: #001a24; font: inherit; font-weight: 800; padding: 8px 14px; cursor: pointer; }
#${ID}V .x { background: none; color: #9fb1bd; padding: 8px 10px; }`;
  document.head.appendChild(s);
}
let pilula = null, tVolta = 0;
function mostrar(texto, volta) {
  estilo();
  if (!pilula) {
    pilula = document.createElement("div"); pilula.id = ID; pilula.setAttribute("role", "status"); pilula.setAttribute("aria-live", "polite");
    pilula.append(document.createElement("i"), document.createElement("span"));
    document.body.appendChild(pilula);
  }
  pilula.lastChild.textContent = texto;
  pilula.classList.toggle("volta", !!volta);
  requestAnimationFrame(() => pilula.classList.add("on"));
}
const esconder = () => pilula?.classList.remove("on");

// Versão nova do site (o service worker já baixou por trás os arquivos que mudaram): oferece "Atualizar".
// Sem tocar, a próxima abertura já vem com a versão nova (como os apps grandes atualizam).
function novaVersao() {
  if (document.getElementById(ID + "V")) return;
  try { if (sessionStorage.getItem("hf-versao-avisada")) return; sessionStorage.setItem("hf-versao-avisada", "1"); } catch {}
  estilo();
  const el = document.createElement("div"); el.id = ID + "V"; el.setAttribute("role", "status");
  const i = document.createElement("i"), t = document.createElement("span"), b = document.createElement("button"), x = document.createElement("button");
  t.textContent = "Nova versão do Help Floripa"; b.type = x.type = "button"; b.textContent = "Atualizar"; x.className = "x"; x.textContent = "Agora não";
  b.onclick = () => location.reload();
  x.onclick = () => { el.classList.remove("on"); setTimeout(() => el.remove(), 300); };
  el.append(i, t, b, x); document.body.appendChild(el);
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
    if (navigator.onLine === false) { clearTimeout(tVolta); mostrar("Sem internet · mostrando o que já foi baixado"); }
  };
  if (deCima) navigator.serviceWorker?.addEventListener("message", (e) => { if (e.data?.tipo === "hf-nova-versao") novaVersao(); });
  addEventListener("offline", agir);
  addEventListener("online", () => {
    document.documentElement.classList.remove("hf-sem-net");
    if (deCima && pilula?.classList.contains("on")) { mostrar("Conectado de novo", true); clearTimeout(tVolta); tVolta = setTimeout(esconder, 2000); }
    try { window.dispatchEvent(new Event("hf:online")); } catch {}
  });
  if (document.body) agir(); else addEventListener("DOMContentLoaded", agir, { once: true });
  if (navigator.onLine !== false) {
    const depois = () => setTimeout(guardarPrincipais, 4000);
    if (document.readyState === "complete") depois(); else addEventListener("load", depois, { once: true });
  }
}
