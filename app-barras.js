// =====================================================
// Barras do celular no app do Android (14/12/2026, prints do dono: no tema claro os ícones da barra de status ficavam
// brancos em cima do branco, invisíveis). Só roda dentro do app (Capacitor) e só na janela de cima (na rede.html as abas
// são quadros: quem manda é a casca).
//
// A cor sai do <meta name="theme-color"> que cada página já mantém no tema escolhido (#000 escuro / #fff claro) e,
// embaixo, do fundo da página quando ela não tem a barra de baixo da rede. Com isso os ícones ficam escuros no claro e
// claros no escuro, também quando o tema do site é diferente do tema do celular.
//
// App novo: plugin "Barras" (BarrasPlugin.java) pinta o fundo das barras e os ícones (o app não deixa mais a página
// passar por baixo delas). App antigo: só troca a cor dos ícones pelo SystemBars do Capacitor.
// Ligado pelo sem-menu-imagem.js (que está em quase todas as páginas).
// =====================================================
const cap = (() => { try { return window.top === window ? window.Capacitor : null; } catch { return null; } })();
const noApp = !!cap?.isNativePlatform?.() && !window.__hfAppBarras;

// "#rgb", "#rrggbb", "rgb(...)" ou "rgba(...)" → [r, g, b, a] (null se não entender).
export function lerCor(txt) {
  const s = String(txt || "").trim().toLowerCase();
  let m = s.match(/^#([0-9a-f]{3})$/);
  if (m) return [...m[1]].map((c) => parseInt(c + c, 16)).concat(1);
  m = s.match(/^#([0-9a-f]{6})$/);
  if (m) return [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)).concat(1);
  m = s.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:[,\s/]+([\d.]+%?))?\s*\)$/);
  if (m) {
    let a = m[4] == null ? 1 : m[4].endsWith("%") ? parseFloat(m[4]) / 100 : parseFloat(m[4]);
    return [+m[1], +m[2], +m[3], a];
  }
  return null;
}
const hex = (c) => "#" + c.slice(0, 3).map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
// Cor clara (fundo claro → ícones escuros)?
export function ehClara(c) {
  const [r, g, b] = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4;
}

function corDeCima() {
  const metas = [...document.querySelectorAll('meta[name="theme-color"]')];
  const m = metas.find((x) => !x.media || matchMedia(x.media).matches) || metas[0];
  const c = lerCor(m?.content);
  if (c) return c;
  return document.documentElement.dataset.theme === "dark" ? [0, 0, 0, 1] : [255, 255, 255, 1];
}
function corDeBaixo(cima) {
  // Rede (casca) e páginas com a barra de baixo: a barra tem a cor do tema (a mesma de cima).
  if (window.__hfShell || document.querySelector(".barra-rede, #barraRede")) return cima;
  try {
    const c = lerCor(getComputedStyle(document.body).backgroundColor);
    if (c && c[3] >= 0.99) return c;
  } catch {}
  return cima;
}

let ultimo = "";
export function pintarBarras() {
  if (!noApp) return;
  const cima = corDeCima(), baixo = corDeBaixo(cima);
  const dados = { cima: hex(cima), baixo: hex(baixo), claroCima: ehClara(cima), claroBaixo: ehClara(baixo) };
  const chave = JSON.stringify(dados);
  if (chave === ultimo) return;
  ultimo = chave;
  const P = cap.Plugins || {};
  if (P.Barras?.cor) { P.Barras.cor(dados).catch(() => {}); return; }
  // App antigo: só os ícones (StatusBar = em cima, NavigationBar = embaixo; LIGHT = fundo claro, ícones escuros).
  const sb = P.SystemBars;
  if (!sb?.setStyle) return;
  sb.setStyle({ bar: "StatusBar", style: dados.claroCima ? "LIGHT" : "DARK" }).catch(() => {});
  sb.setStyle({ bar: "NavigationBar", style: dados.claroBaixo ? "LIGHT" : "DARK" }).catch(() => {});
}

if (noApp) {
  window.__hfAppBarras = true;
  document.documentElement.classList.add("hf-app");
  let pendente = 0;
  const agendar = () => { clearTimeout(pendente); pendente = setTimeout(pintarBarras, 60); };
  const ligar = () => {
    pintarBarras();
    new MutationObserver(agendar).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "class", "style"] });
    new MutationObserver(agendar).observe(document.head || document.documentElement, { subtree: true, childList: true, attributes: true, attributeFilter: ["content"] });
    if (document.body) new MutationObserver(agendar).observe(document.body, { attributes: true, attributeFilter: ["class", "style", "data-theme"] });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", ligar, { once: true });
  else ligar();
  matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", agendar);
  // Voltando de outro app (o Android pode ter refeito as barras) e voltando pelo histórico.
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { ultimo = ""; agendar(); } });
  addEventListener("pageshow", () => { ultimo = ""; agendar(); });
}
