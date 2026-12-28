// =====================================================
// Gráficos do painel (SVG, sem bibliotecas)
// - linha/área: crescimento ao longo do tempo (cruz + dica ao passar)
// - barras: comparar quantidades (horizontal para nomes longos), com o
//   valor escrito na barra e dica ao passar
// - cada cartão tem "Tabela" (os números por trás) e "Excel" (baixar)
// Cores: variáveis --viz-* do admin.css (paleta validada para daltonismo,
// claro e escuro). Uma escala só por gráfico; nada de dois eixos.
// =====================================================
import { baixarPlanilha } from "./planilha.js?v=7";
const NS = "http://www.w3.org/2000/svg";
const s = (tag, attrs = {}) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); return e; };
const h = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
export const num = (v) => Number(v || 0).toLocaleString("pt-BR");
const pct = (v) => `${(v * 100).toFixed(v < 0.1 ? 1 : 0).replace(".", ",")}%`;

// Escala "bonita" para o eixo: 0 até um teto redondo, 4 divisões.
function escala(max) {
  if (max <= 0) return { teto: 4, passo: 1 };
  // Contagens pequenas: só números inteiros no eixo (antes "0,5 usuário").
  if (Number.isInteger(max) && max <= 20) { const passo = Math.ceil(max / 4); return { teto: passo * Math.ceil(max / passo), passo }; }
  const bruto = max / 4, mag = 10 ** Math.floor(Math.log10(bruto));
  const passo = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((p) => p >= bruto) || 10 * mag;
  return { teto: passo * 4, passo };
}

let dica = null;
function mostrarDica(html, x, y) {
  if (!dica) { dica = h("div", "viz-dica"); dica.setAttribute("role", "status"); document.body.appendChild(dica); }
  dica.replaceChildren(...html);
  dica.hidden = false;
  const r = dica.getBoundingClientRect();
  dica.style.left = Math.min(window.innerWidth - r.width - 8, Math.max(8, x + 12)) + "px";
  dica.style.top = Math.max(8, y - r.height - 12) + "px";
}
const esconderDica = () => { if (dica) dica.hidden = true; };
const linhaDica = (rotulo, valor, cor) => { const l = h("div", "l"); if (cor) { const b = h("i"); b.style.background = cor; l.appendChild(b); } l.append(h("span", null, rotulo), h("b", null, valor)); return l; };

// pontos: [{ rotulo, valor }] em ordem de tempo
export function linha(el, { pontos, formato = num, cor = "var(--viz-1)", altura = 220, area = true }) {
  el.replaceChildren();
  const W = Math.max(300, el.clientWidth || 600), H = altura, m = { t: 12, r: 12, b: 26, l: 44 };
  const iw = W - m.l - m.r, ih = H - m.t - m.b;
  const max = Math.max(...pontos.map((p) => p.valor), 0);
  const { teto, passo } = escala(max);
  const X = (i) => m.l + (pontos.length <= 1 ? iw / 2 : (i / (pontos.length - 1)) * iw);
  const Y = (v) => m.t + ih - (v / teto) * ih;
  const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, width: "100%", height: H, role: "img" });
  for (let v = 0; v <= teto + 1e-9; v += passo) {
    svg.appendChild(s("line", { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v), class: v === 0 ? "viz-base" : "viz-grade" }));
    const t = s("text", { x: m.l - 6, y: Y(v) + 4, class: "viz-eixo", "text-anchor": "end" }); t.textContent = formato(v); svg.appendChild(t);
  }
  // Datas no eixo: no máximo ~1 a cada 70 px; a última sempre aparece, sem encostar na anterior.
  const maxRot = Math.max(2, Math.floor(iw / 70));
  const passoX = Math.max(1, Math.ceil(pontos.length / maxRot));
  const u = pontos.length - 1;
  const marcas = pontos.map((_, i) => i).filter((i) => i % passoX === 0 && (u - i) * (iw / Math.max(1, u)) >= 56);
  if (u >= 0) marcas.push(u);
  marcas.forEach((i) => { const t = s("text", { x: X(i), y: H - 8, class: "viz-eixo", "text-anchor": i === 0 ? "start" : i === u ? "end" : "middle" }); t.textContent = pontos[i].rotulo; svg.appendChild(t); });
  if (pontos.length) {
    const d = pontos.map((p, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Y(p.valor).toFixed(1)}`).join("");
    if (area) svg.appendChild(s("path", { d: `${d}L${X(pontos.length - 1)},${Y(0)}L${X(0)},${Y(0)}Z`, fill: cor, opacity: ".12" }));
    svg.appendChild(s("path", { d, fill: "none", stroke: cor, "stroke-width": 2, "stroke-linejoin": "round", "stroke-linecap": "round" }));
    const u = pontos.length - 1;
    svg.appendChild(s("circle", { cx: X(u), cy: Y(pontos[u].valor), r: 4, fill: cor, stroke: "var(--viz-superficie)", "stroke-width": 2 }));
  }
  const cruz = s("line", { y1: m.t, y2: m.t + ih, class: "viz-cruz", visibility: "hidden" });
  const ponto = s("circle", { r: 5, fill: cor, stroke: "var(--viz-superficie)", "stroke-width": 2, visibility: "hidden" });
  svg.append(cruz, ponto);
  const alvo = s("rect", { x: m.l, y: m.t, width: iw, height: ih, fill: "transparent" });
  const mover = (cx, cy) => {
    const r = svg.getBoundingClientRect();
    const x = ((cx - r.left) / r.width) * W;
    const i = Math.max(0, Math.min(pontos.length - 1, Math.round(((x - m.l) / iw) * (pontos.length - 1))));
    const p = pontos[i]; if (!p) return;
    cruz.setAttribute("x1", X(i)); cruz.setAttribute("x2", X(i)); cruz.setAttribute("visibility", "visible");
    ponto.setAttribute("cx", X(i)); ponto.setAttribute("cy", Y(p.valor)); ponto.setAttribute("visibility", "visible");
    mostrarDica([h("strong", null, p.rotulo), linhaDica(p.serie || "Total", formato(p.valor), cor)], cx, cy);
  };
  alvo.addEventListener("pointermove", (e) => mover(e.clientX, e.clientY));
  alvo.addEventListener("pointerleave", () => { cruz.setAttribute("visibility", "hidden"); ponto.setAttribute("visibility", "hidden"); esconderDica(); });
  svg.appendChild(alvo);
  el.appendChild(svg);
}

// Duas (ou mais) linhas no mesmo gráfico, para comparar períodos.
// rotulos: eixo X · series: [{ nome, cor, valores: [n, n, ...] }] (mesmo tamanho de rotulos)
export function linhaComparada(el, { rotulos, series, formato = num, altura = 230 }) {
  el.replaceChildren();
  const W = Math.max(300, el.clientWidth || 600), H = altura, m = { t: 30, r: 12, b: 26, l: 44 };
  const iw = W - m.l - m.r, ih = H - m.t - m.b;
  const n = rotulos.length;
  const max = Math.max(0, ...series.flatMap((s2) => s2.valores));
  const { teto, passo } = escala(max);
  const X = (i) => m.l + (n <= 1 ? iw / 2 : (i / (n - 1)) * iw);
  const Y = (v) => m.t + ih - (v / teto) * ih;
  const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, width: "100%", height: H, role: "img" });
  for (let v = 0; v <= teto + 1e-9; v += passo) {
    svg.appendChild(s("line", { x1: m.l, x2: W - m.r, y1: Y(v), y2: Y(v), class: v === 0 ? "viz-base" : "viz-grade" }));
    const t = s("text", { x: m.l - 6, y: Y(v) + 4, class: "viz-eixo", "text-anchor": "end" }); t.textContent = formato(v); svg.appendChild(t);
  }
  const maxRot = Math.max(2, Math.floor(iw / 70)), passoX = Math.max(1, Math.ceil(n / maxRot)), u = n - 1;
  rotulos.forEach((r, i) => { if (i % passoX && i !== u) return; const t = s("text", { x: X(i), y: H - 8, class: "viz-eixo", "text-anchor": i === 0 ? "start" : i === u ? "end" : "middle" }); t.textContent = r; svg.appendChild(t); });
  // legenda no topo
  const leg = s("g"); let lx = m.l;
  series.forEach((sr) => { leg.appendChild(s("line", { x1: lx, x2: lx + 18, y1: 14, y2: 14, stroke: sr.cor, "stroke-width": 3, "stroke-linecap": "round" })); const t = s("text", { x: lx + 23, y: 18, class: "viz-eixo" }); t.textContent = sr.nome; leg.appendChild(t); lx += 30 + sr.nome.length * 7.2; });
  svg.appendChild(leg);
  series.forEach((sr) => {
    if (!sr.valores.length) return;
    const d = sr.valores.map((v, i) => `${i ? "L" : "M"}${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join("");
    svg.appendChild(s("path", { d, fill: "none", stroke: sr.cor, "stroke-width": 2, "stroke-linejoin": "round", "stroke-linecap": "round", opacity: sr.tracejada ? ".75" : "1", ...(sr.tracejada ? { "stroke-dasharray": "5 4" } : {}) }));
  });
  const cruz = s("line", { y1: m.t, y2: m.t + ih, class: "viz-cruz", visibility: "hidden" });
  svg.appendChild(cruz);
  const alvo = s("rect", { x: m.l, y: m.t, width: iw, height: ih, fill: "transparent" });
  alvo.addEventListener("pointermove", (e) => {
    const r = svg.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * W;
    const i = Math.max(0, Math.min(n - 1, Math.round(((x - m.l) / iw) * (n - 1))));
    cruz.setAttribute("x1", X(i)); cruz.setAttribute("x2", X(i)); cruz.setAttribute("visibility", "visible");
    mostrarDica([h("strong", null, rotulos[i]), ...series.map((sr) => linhaDica(sr.nome, formato(sr.valores[i] ?? 0), sr.cor))], e.clientX, e.clientY);
  });
  alvo.addEventListener("pointerleave", () => { cruz.setAttribute("visibility", "hidden"); esconderDica(); });
  svg.appendChild(alvo);
  el.appendChild(svg);
}

// itens: [{ rotulo, valor, cor? }] · horizontal para nomes (cidades); vertical para faixas (idades)
// Nome embaixo da coluna: uma linha, ou duas (quebrando entre palavras) se não couber na largura.
// Devolve null quando nem em duas linhas cabe (aí o gráfico vira barras deitadas).
const LARG_LETRA = 6.4; // largura média de uma letra no texto do eixo (11px)
function linhasDoRotulo(texto, max) {
  const t = String(texto ?? "");
  if (t.length * LARG_LETRA <= max) return [t];
  const p = t.split(/\s+/);
  let melhor = null;
  for (let i = 1; i < p.length; i++) {
    const a = p.slice(0, i).join(" "), b = p.slice(i).join(" ");
    const maior = Math.max(a.length, b.length);
    if (maior * LARG_LETRA <= max && (!melhor || maior < melhor.maior)) melhor = { maior, l: [a, b] };
  }
  return melhor ? melhor.l : null;
}
export function barras(el, { itens, formato = num, horizontal = false, cor = "var(--viz-1)", total = null }) {
  el.replaceChildren();
  if (!horizontal) {
    // Nomes que não cabem embaixo das colunas (ex.: celular): quebra em duas linhas ou deita as barras.
    const larg = Math.max(300, el.clientWidth || 600) - 16;
    const espaco = larg / Math.max(1, itens.length) - 6;
    const rot = itens.map((it) => linhasDoRotulo(it.rotulo, espaco));
    if (rot.some((r) => !r)) return barras(el, { itens, formato, horizontal: true, cor, total });
    if (rot.some((r) => r.length > 1)) itens = itens.map((it, i) => ({ ...it, _linhas: rot[i] }));
  }
  const soma = total ?? itens.reduce((a, b) => a + b.valor, 0);
  const max = Math.max(...itens.map((i) => i.valor), 0) || 1;
  if (horizontal) {
    const lista = h("div", "viz-hbar");
    itens.forEach((it) => {
      const l = h("div", "linha");
      const nome = h("span", "nome", it.rotulo); nome.title = it.rotulo;
      const trilho = h("span", "trilho");
      const b = h("i"); b.style.width = `${Math.max(it.valor ? 2 : 0, (it.valor / max) * 100)}%`; b.style.background = it.cor || cor;
      trilho.appendChild(b);
      const v = h("span", "valor", formato(it.valor));
      l.append(nome, trilho, v);
      l.addEventListener("pointermove", (e) => mostrarDica([h("strong", null, it.rotulo), linhaDica("Quantidade", formato(it.valor), it.cor || cor), soma ? linhaDica("Do total", pct(it.valor / soma)) : ""].filter(Boolean), e.clientX, e.clientY));
      l.addEventListener("pointerleave", esconderDica);
      lista.appendChild(l);
    });
    el.appendChild(lista);
    return;
  }
  const duas = itens.some((it) => it._linhas);
  const W = Math.max(300, el.clientWidth || 600), H = duas ? 234 : 220, m = { t: 18, r: 8, b: duas ? 44 : 30, l: 8 };
  const iw = W - m.l - m.r, ih = H - m.t - m.b;
  const bw = iw / Math.max(1, itens.length), gap = Math.min(10, bw * 0.25);
  const svg = s("svg", { viewBox: `0 0 ${W} ${H}`, width: "100%", height: H, role: "img" });
  svg.appendChild(s("line", { x1: m.l, x2: W - m.r, y1: m.t + ih, y2: m.t + ih, class: "viz-base" }));
  itens.forEach((it, i) => {
    const hgt = (it.valor / max) * ih, x = m.l + i * bw + gap / 2, w = Math.max(2, bw - gap), y = m.t + ih - hgt;
    const r = Math.min(4, w / 2, hgt);
    const d = hgt <= 0 ? "" : `M${x},${m.t + ih}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${m.t + ih}Z`;
    if (d) svg.appendChild(s("path", { d, fill: it.cor || cor }));
    const v = s("text", { x: x + w / 2, y: y - 5, class: "viz-valor", "text-anchor": "middle" }); v.textContent = formato(it.valor); svg.appendChild(v);
    const t = s("text", { x: x + w / 2, y: duas ? H - 24 : H - 10, class: "viz-eixo", "text-anchor": "middle" });
    if (it._linhas) it._linhas.forEach((ln, k) => { const sp = s("tspan", { x: x + w / 2, dy: k ? 13 : 0 }); sp.textContent = ln; t.appendChild(sp); });
    else t.textContent = it.rotulo;
    svg.appendChild(t);
    const alvo = s("rect", { x: m.l + i * bw, y: m.t, width: bw, height: ih, fill: "transparent" });
    alvo.addEventListener("pointermove", (e) => mostrarDica([h("strong", null, it.rotulo), linhaDica("Quantidade", formato(it.valor), it.cor || cor), soma ? linhaDica("Do total", pct(it.valor / soma)) : ""].filter(Boolean), e.clientX, e.clientY));
    alvo.addEventListener("pointerleave", esconderDica);
    svg.appendChild(alvo);
  });
  el.appendChild(svg);
}

// Cartão com título, gráfico, "Tabela" e "Excel".
// desenhar(el) desenha o gráfico · linhas: [[col1, col2...], ...] com cabecalho
export function cartao({ titulo, sub = "", cabecalho = [], linhas = [], desenhar, largo = false, nomeArquivo = "dados", grafico = "coluna" }) {
  const linhasOriginais = linhas;
  const c = h("section", "viz-cartao" + (largo ? " largo" : ""));
  const topo = h("div", "viz-topo");
  const tt = h("div"); tt.append(h("h3", null, titulo)); if (sub) tt.append(h("p", null, sub));
  const bts = h("div", "viz-bts");
  const bT = h("button", "viz-bt", "Tabela"); bT.type = "button"; bT.setAttribute("aria-pressed", "false");
  const bC = h("button", "viz-bt", "Excel"); bC.type = "button";
  bts.append(bT, bC);
  topo.append(tt, bts);
  const area = h("div", "viz-area");
  const tab = h("div", "viz-tabela"); tab.hidden = true;
  const table = h("table"); const th = h("tr"); cabecalho.forEach((x) => th.appendChild(h("th", null, x)));
  const thead = h("thead"); thead.appendChild(th); const tb = h("tbody");
  linhas.forEach((ln) => { const tr = h("tr"); ln.forEach((x) => tr.appendChild(h("td", null, String(x)))); tb.appendChild(tr); });
  table.append(thead, tb); tab.appendChild(table);
  bT.addEventListener("click", () => { const on = tab.hidden; tab.hidden = !on; area.hidden = on; bT.setAttribute("aria-pressed", String(on)); });
  bC.addEventListener("click", async () => { bC.disabled = true; try { await baixarCSV(nomeArquivo, cabecalho, linhasOriginais, { tipo: grafico, titulo }); } catch {} finally { bC.disabled = false; } });
  c.append(topo, area, tab);
  // Tudo zerado: mostra o aviso em vez de barras vazias.
  if (linhas.length && linhas.every((l) => l.slice(1).every((v) => !Number(v)))) linhas = [];
  if (!linhas.length) { area.appendChild(h("p", "viz-vazio", "Ainda não há dados para este gráfico.")); bT.disabled = bC.disabled = true; }
  else requestAnimationFrame(() => desenhar(area));
  c.redesenhar = () => { if (linhas.length) desenhar(area); };
  return c;
}

// Número em destaque (sem gráfico): valor + variação contra o período anterior.
export function destaque({ rotulo, valor, formato = num, antes = null, dica: textoDica = "", alerta = false }) {
  const c = h("div", "viz-kpi" + (alerta ? " alerta" : ""));
  c.append(h("span", "rot", rotulo), h("strong", null, formato(valor)));
  if (antes != null) {
    const dif = valor - antes;
    const t = h("small", "var " + (dif > 0 ? "sobe" : dif < 0 ? "desce" : ""), `${dif > 0 ? "▲" : dif < 0 ? "▼" : "■"} ${dif > 0 ? "+" : ""}${formato(dif)} vs. período anterior`);
    c.appendChild(t);
  } else if (textoDica) c.appendChild(h("small", null, textoDica));
  return c;
}

// Planilhas saem em Excel (.xlsx): abrem como tabela no celular e no computador.
// O painel da equipe troca quem baixa (admin-documentos.js: marca, código e registro); as estatísticas dos negócios baixam direto.
let baixador = null;
export const definirBaixador = (fn) => { baixador = fn; };
export const baixarCSV = (nome, cabecalho, linhas, grafico, capa) => (baixador ? baixador(nome, cabecalho, linhas, grafico, capa) : baixarPlanilha(nome, cabecalho, linhas, nome, grafico));
