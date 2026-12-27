// Um pedaço da página virando uma lista de desenho para o app (saiu do conversa-nativa.js em 25/12/2026, para o Perfil usar também).
// O app repete nas mesmas medidas (1 px do site = 1 dp; MsgCartao.java) e o toque num botão de lá aperta o botão daqui: um modelo só.
//   retratar(el)                → cartões da conversa
//   retratar(el, { rico: true }) → telas inteiras (tela-nativa.js): ícones do próprio HTML, degradês com paradas, redondos e em leque, anéis
//                                  (box-shadow sem borrão), ::before/::after posicionados, letra da marca, fileiras que rolam para o lado
//                                  ["h" …] … ["j"] (el._hfPagina: uma foto por vez), capa de vídeo, botões que também se seguram
//                                  (el._hfSegurar), inclinação ["q" …] … ["z"], recorte em polígono ["k" …] … ["z"], ordem do z-index,
//                                  escurecido (brightness), a carta que voa ["a"] ou o baralho inteiro ["m"] (el._hfMonte), ["d"] dois toques (el._hfDuplo) e ["v"] vídeo que toca no app (el._hfToca).

export const rgb = (t) => {
  if (!t || t === "transparent") return 0;
  let m = /^rgba?\(([^)]+)\)/.exec(t), r, g, b, a = 1;
  if (m) { const p = m[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat); [r, g, b] = p; if (p.length > 3) a = p[3]; }
  else if ((m = /^color\(srgb ([^)]+)\)/.exec(t))) { const p = m[1].split(/[\s/]+/).filter(Boolean).map(parseFloat); [r, g, b] = p.slice(0, 3).map((x) => x * 255); if (p.length > 3) a = p[3]; }
  else return 0;
  const c = (x) => Math.max(0, Math.min(255, Math.round(x)));
  return ((c(a * 255) << 24) | (c(r) << 16) | (c(g) << 8) | c(b)) | 0;
};
export const n1 = (x) => Math.round(x * 10) / 10;
const partir = (t) => { const r = []; let n = 0, a = ""; for (const ch of t) { if (ch === "(") n++; if (ch === ")") n--; if (ch === "," && !n) { r.push(a.trim()); a = ""; } else a += ch; } if (a.trim()) r.push(a.trim()); return r; };
export const degrade = (t) => {
  const i = t.indexOf("linear-gradient("); if (i < 0) return null;
  let n = 0, f = i + 15; for (; f < t.length; f++) { if (t[f] === "(") n++; if (t[f] === ")" && !--n) break; }
  const p = partir(t.slice(i + 16, f)); let ang = 180;
  if (/deg$/.test(p[0])) ang = parseFloat(p.shift()); else if (/^to /.test(p[0])) { const d = p.shift(); ang = { "to right": 90, "to left": 270, "to top": 0 }[d] ?? (d.includes("right") ? 135 : d.includes("left") ? 225 : 180); }
  const cores = p.map((x) => rgb(/^(rgba?|color)\([^)]*\)/.exec(x)?.[0])); return cores.length > 1 ? [ang, ...cores] : null;
};

// Degradês do modo rico: { t: "l" | "r" | "c", a: ângulo, g: [x, y, rx, ry] em px, c: [cores], s: [paradas 0–1] }.
const COR = /(?:rgba?|color|hsla?)\([^)]*\)|\btransparent\b/;
function paradas(p, volta) {
  const c = [], s = [];
  for (const x of p) {
    const m = COR.exec(x); if (!m) continue;
    const onde = x.replace(m[0], " ").trim().split(/\s+/).filter(Boolean).map((v) => (/deg$/.test(v) ? parseFloat(v) / 360 : /%$/.test(v) ? parseFloat(v) / 100 : /px$/.test(v) && volta ? parseFloat(v) / volta : null)).filter((v) => v !== null);
    const cor = rgb(m[0]);
    if (!onde.length) { c.push(cor); s.push(null); } else for (const v of onde) { c.push(cor); s.push(v); }
  }
  if (c.length < 2) return null;
  if (s[0] === null) s[0] = 0; if (s.at(-1) === null) s[s.length - 1] = 1;
  for (let i = 1; i < s.length; i++) if (s[i] === null) { let j = i; while (s[j] === null) j++; const de = s[i - 1], passo = (s[j] - de) / (j - i + 1); for (let k = i; k < j; k++) s[k] = de + passo * (k - i + 1); }
  for (let i = 1; i < s.length; i++) s[i] = Math.max(s[i], s[i - 1]);
  // "transparent" é preto transparente: no meio do caminho escureceria. Vale a cor do vizinho, transparente.
  for (let i = 0; i < c.length; i++) if (!(c[i] >>> 24)) { const v = c[i + 1] >>> 24 ? c[i + 1] : c[i - 1] ?? 0; c[i] = v & 0xffffff; }
  return { c, s: s.map((x) => Math.round(Math.max(0, Math.min(1, x)) * 1000) / 1000) };
}
export function degradeRico(t, w, h) {
  const m = /^(?:repeating-)?(linear|radial|conic)-gradient\((.*)\)$/s.exec(t.trim()); if (!m) return null;
  const p = partir(m[2]);
  if (m[1] === "linear") {
    let a = 180;
    if (/^-?[\d.]+deg$/.test(p[0])) a = parseFloat(p.shift()); else if (/^to /.test(p[0])) { const d = p.shift(); a = { "to right": 90, "to left": 270, "to top": 0, "to bottom": 180 }[d] ?? (/top/.test(d) ? (/right/.test(d) ? 45 : 315) : /right/.test(d) ? 135 : 225); }
    const r = Math.abs(w * Math.sin(a * Math.PI / 180)) + Math.abs(h * Math.cos(a * Math.PI / 180)), q = paradas(p, r); return q && { t: "l", a, ...q };
  }
  const cab = COR.test(p[0]) ? "" : p.shift(), pos = /at (\S+)(?: (\S+))?/.exec(cab);
  const uni = (v, d) => { if (v === undefined) return d / 2; return { left: 0, top: 0, center: d / 2, right: d, bottom: d }[v] ?? (/%$/.test(v) ? d * parseFloat(v) / 100 : parseFloat(v) || 0); };
  const x = uni(pos?.[1], w), y = uni(pos?.[2], h);
  if (m[1] === "conic") { const q = paradas(p, 0), fim = q?.s.at(-1);
    if (q && t.trim().startsWith("repeating") && fim > .01 && fim < .99) { const c0 = q.c, s0 = q.s; q.c = []; q.s = []; for (let k = 0; k * fim < .999; k++) s0.forEach((v, i) => { q.c.push(c0[i]); q.s.push(Math.min(1, Math.round((v + k * fim) * 1000) / 1000)); }); }
    return q && { t: "c", a: parseFloat(/from (-?[\d.]+)deg/.exec(cab)?.[1]) || 0, g: [n1(x), n1(y)], ...q }; }
  const tam = cab.split(" at ")[0].replace(/ellipse|circle/, "").trim().split(/\s+/).filter((v) => /^[\d.]+(%|px)$/.test(v));
  let rx, ry;
  if (tam.length) { rx = uni(tam[0], w); ry = tam[1] ? uni(tam[1], h) : rx; }
  else { const dx = Math.max(x, w - x), dy = Math.max(y, h - y); if (/circle/.test(cab)) rx = ry = Math.hypot(dx, dy); else { rx = dx * Math.SQRT2; ry = dy * Math.SQRT2; } }
  const q = paradas(p, rx); return q && rx > 0 && ry > 0 ? { t: "r", g: [n1(x), n1(y), n1(rx), n1(ry)], ...q } : null;
}
// O leitor de desenhos do Android não entende as marcas do arco coladas ("a2 2 0 012-2") nem forma que não seja caminho.
export function separar(d) {
  return String(d || "").replace(/([a-zA-Z])([^a-zA-Z]*)/g, (_, c, resto) => {
    const n = []; let r = resto;
    for (;;) { r = r.replace(/^[\s,]+/, ""); if (!r) break; const m = (/a/i.test(c) && [3, 4].includes(n.length % 7) ? /^[01]/ : /^[-+]?(?:\d+\.?\d*|\.\d+)(?:e[-+]?\d+)?/i).exec(r); if (!m) break; n.push(m[0]); r = r.slice(m[0].length); }
    return c + n.join(" ");
  });
}
function caminho(p) {
  const n = (k) => parseFloat(p.getAttribute(k)) || 0, oval = (x, y, a, b) => `M${x - a} ${y}a${a} ${b} 0 1 0 ${2 * a} 0a${a} ${b} 0 1 0 ${-2 * a} 0z`;
  switch (p.localName) {
    case "path": return separar(p.getAttribute("d"));
    case "circle": return oval(n("cx"), n("cy"), n("r"), n("r"));
    case "ellipse": return oval(n("cx"), n("cy"), n("rx"), n("ry"));
    case "line": return `M${n("x1")} ${n("y1")}L${n("x2")} ${n("y2")}`;
    case "polyline": case "polygon": { const q = (p.getAttribute("points") || "").trim().split(/[\s,]+/); let d = ""; for (let i = 0; i + 1 < q.length; i += 2) d += (i ? "L" : "M") + q[i] + " " + q[i + 1]; return d + (p.localName === "polygon" ? "z" : ""); }
    case "rect": { const x = n("x"), y = n("y"), w = n("width"), h = n("height"), r = Math.min(n("rx") || n("ry"), w / 2, h / 2); return r ? `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z` : `M${x} ${y}h${w}v${h}h${-w}z`; }
  }
  return "";
}
const FORMAS = "path, circle, ellipse, line, polyline, polygon, rect";
// Degradê de um desenho (fill/stroke="url(#id)", em medidas do desenho): [x1, y1, x2, y2, [cores], [paradas]]. App antigo usa só a 1ª cor.
function degradeSvg(svg, v) {
  const id = /^url\("?#([^")]+)"?\)/.exec(v || "")?.[1], g = id && (svg.querySelector("#" + CSS.escape(id)) || svg.ownerDocument.getElementById(id)); if (!g || g.localName !== "linearGradient") return null;
  const n = (k) => parseFloat(g.getAttribute(k)) || 0, st = [...g.querySelectorAll("stop")]; if (st.length < 2 || g.getAttribute("gradientUnits") !== "userSpaceOnUse") return st.length ? [0, 0, 1, 0, [corDe(getComputedStyle(st[0]).stopColor)], [0]] : null;
  return [n("x1"), n("y1"), n("x2"), n("y2"), st.map((s) => corDe(getComputedStyle(s).stopColor)), st.map((s) => { const o = s.getAttribute("offset") || "0"; return /%/.test(o) ? parseFloat(o) / 100 : parseFloat(o) || 0; })];
}
// Símbolo do HTML (<use href="#i-x">): os desenhos dele com as cores que o <svg> lhe dá.
function simbolo(svg, cs) {
  const id = svg.querySelector("use")?.getAttribute("href")?.slice(1), sim = id && svg.ownerDocument.getElementById(id); if (!sim) return null;
  const herda = (p, k, css) => { for (let e = p; e && e !== sim.parentElement; e = e.parentElement) { const v = e.style?.[css] || e.getAttribute(k); if (v) return v; } return null; };
  const cor = rgb(cs.color), tinta = (v, padrao) => { if (v === null) v = padrao; if (!v || v === "none") return 0; if (/currentcolor/i.test(v)) return cor; if (/^var\(/.test(v)) { v = cs.getPropertyValue(/--[\w-]+/.exec(v)[0]).trim() || "none"; } if (v === "none") return 0; const d = corDe(v); return d; };
  const vb = (sim.getAttribute("viewBox") || svg.getAttribute("viewBox") || "0 0 24 24").split(/[\s,]+/).map(Number);
  const ps = [...sim.querySelectorAll(FORMAS)].map((p) => [caminho(p), tinta(herda(p, "fill", "fill"), cs.fill), tinta(herda(p, "stroke", "stroke"), cs.stroke), parseFloat(herda(p, "stroke-width", "strokeWidth") ?? cs.strokeWidth) || 1.8]).filter((x) => x[0] && (x[1] || x[2]));
  return ps.length ? { vb, ps } : null;
}
const largura = (t, cs) => { tela2d ||= document.createElement("canvas").getContext("2d"); tela2d.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; return tela2d.measureText(cs.textTransform === "uppercase" ? t.toUpperCase() : t).width; };
const cores = new Map(); let tela2d = null;
function corDe(v) {
  if (/^(rgba?|color)\(/.test(v)) return rgb(v);
  if (!cores.has(v)) { tela2d ||= document.createElement("canvas").getContext("2d"); tela2d.fillStyle = "#000"; tela2d.fillStyle = v; const h = tela2d.fillStyle; cores.set(v, h[0] === "#" ? (0xff000000 | parseInt(h.slice(1), 16)) | 0 : rgb(h)); }
  return cores.get(v);
}

/** O cartão como lista de desenho (px do site = dp do app). ["r" fundo] ["i" imagem] ["s" ícone] ["t" texto] ["c"/"f" recorte] ["b" botão]. */
/** O próprio elemento ou o de fora que responde a segurar; os selos por cima dele (rosinha, lápis, marcador de salvo) não. */
export function quemSegura(el) { if (el.closest(".pf-rosa, .pf-editar-foto, .pf-duo-bolha, .sv-marca")) return null; for (let x = el; x && x !== document.body; x = x.parentElement) if (typeof x._hfSegurar === "function") return x; return null; }

export function retratar(raiz, { rico = false, monte = false } = {}) {
  const R = raiz.getBoundingClientRect(); if (!R.width) return null;
  const l = [], clic = [], dup = [], tril = [], mon = [];
  let sx = 0; // quanto a fileira que rola para o lado já andou (modo rico): lá dentro as medidas são do conteúdo
  const X = (r) => [n1(r.left - R.left + sx), n1(r.top - R.top), n1(r.width), n1(r.height)];
  const raio = (cs, r) => { const k = (v) => { const x = parseFloat(v) || 0; return n1(Math.min(/%/.test(v) ? r.width * x / 100 : x, r.width / 2, r.height / 2)); }; const q = [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius].map(k); return q.every((x) => x === q[0]) ? q[0] : q; };
  const texto = (no, cs, op) => {
    const bruto = no.data; if (!bruto.trim()) return;
    const linhas = [], rg = document.createRange(), re = /\S+\s*/g; let m;
    const muda = (t) => (cs.textTransform === "uppercase" ? t.toUpperCase() : cs.textTransform === "capitalize" ? t.replace(/(^|\s)\S/g, (x) => x.toUpperCase()) : t);
    while ((m = re.exec(bruto))) {
      const p = m[0], ini = m.index; rg.setStart(no, ini); rg.setEnd(no, ini + p.trimEnd().length);
      const rs = [...rg.getClientRects()].filter((r) => r.width > 0); if (!rs.length) continue;
      if (rs.length > 1 && rs.every((r) => Math.abs(r.top - rs[0].top) < 3)) { const e = Math.min(...rs.map((r) => r.left)), d = Math.max(...rs.map((r) => r.right)); rs.splice(0, rs.length, { left: e, right: d, top: rs[0].top, height: rs[0].height }); } // a mesma linha em pedaços (texto com "…")
      if (rs.length > 1) { // palavra comprida quebrada: letra a letra
        for (let k = 0; k < p.trimEnd().length; k++) { rg.setStart(no, ini + k); rg.setEnd(no, ini + k + 1); const r = rg.getBoundingClientRect(); if (!r.width) continue; const u = linhas.at(-1); if (u && Math.abs(u.top - r.top) < 3) { u.t += p[k]; u.right = r.right; } else linhas.push({ top: r.top, left: r.left, right: r.right, h: r.height, t: p[k] }); }
        continue;
      }
      const r = rs[0], u = linhas.at(-1);
      if (u && Math.abs(u.top - r.top) < 3) { u.t += " " + p.trimEnd(); u.right = r.right; } else linhas.push({ top: r.top, left: r.left, right: r.right, h: r.height, t: p.trimEnd() });
    }
    // Primeira letra maiúscula pelo CSS (::first-letter), só no começo do bloco.
    if (rico && linhas.length && !/^inline$|contents/.test(cs.display) && getComputedStyle(no.parentElement, "::first-letter").textTransform === "uppercase" && !no.previousSibling) linhas[0].t = linhas[0].t.charAt(0).toUpperCase() + linhas[0].t.slice(1);
    const cor = rgb(cs.color), peso = Number(cs.fontWeight) || 400, tam = n1(parseFloat(cs.fontSize));
    const cx = no.parentElement, corta = cs.textOverflow === "ellipsis" && cs.overflowX !== "visible" ? cx.getBoundingClientRect() : null;
    const marca = rico && /HF Marca|Sora/.test(cs.fontFamily.split(",")[0]), esp = rico ? parseFloat(cs.letterSpacing) || 0 : 0, extra = rico ? [marca ? 1 : 0, n1(esp * 10) / 10, peso >= 500 ? peso : 0] : null;
    const est = (cs.fontStyle === "italic" ? 1 : 0) | (/line-through/.test(cs.textDecorationLine) ? 2 : 0) | (/underline/.test(cs.textDecorationLine) ? 4 : 0);
    // Texto cortado em N linhas (line-clamp): a última que aparece ganha "…".
    const cl = Number(cs.webkitLineClamp) || 0; const lin = cl && linhas.length > cl ? linhas.slice(0, cl) : linhas; if (cl && linhas.length > cl) lin[cl - 1].t += "…";
    for (const x of lin) { const w = (corta ? Math.min(x.right, corta.right) : x.right) - x.left; if (w > 0) { const it = ["t", n1(x.left - R.left + sx), n1(x.top - R.top), n1(w), n1(x.h), muda(x.t), tam, peso >= 600 ? 1 : 0, cor, est, n1(op)]; if (extra) it.push(...extra, corta && x.right > corta.right + .5 ? 0 : 1); l.push(it); } }
  };
  // Fundo, camadas de imagem e degradê, borda e anéis de uma caixa (elemento ou ::before/::after).
  const caixa = (cs, r, op) => {
    const rd = raio(cs, r), mais = (k) => (Array.isArray(rd) ? rd.map((x) => (x ? x + k : 0)) : rd ? n1(rd + k) : 0);
    const aneis = cs.boxShadow === "none" ? [] : partir(cs.boxShadow).map((s) => { const c = COR.exec(s), v = s.replace(c?.[0] || "", "").match(/-?[\d.]+px/g)?.map(parseFloat) || []; return { cor: rgb(c?.[0]), v, dentro: /inset/.test(s) }; }).filter((s) => s.cor && !s.v[0] && !s.v[2] && (s.v[3] > 0 ? !s.v[1] : s.dentro && s.v[1] > 0 && s.v[1] <= 2 && !s.v[3]));
    for (const s of aneis.filter((x) => !x.dentro).reverse()) l.push(["r", n1(r.left - R.left + sx - s.v[3]), n1(r.top - R.top - s.v[3]), n1(r.width + 2 * s.v[3]), n1(r.height + 2 * s.v[3]), mais(s.v[3]), s.cor, 0, 0, 0, 0, n1(op)]);
    const cor = rgb(cs.backgroundColor);
    if (cor) l.push(["r", ...X(r), rd, cor, 0, 0, 0, 0, n1(op)]);
    if (cs.backgroundImage !== "none") for (const c of partir(cs.backgroundImage).reverse()) {
      const u = /^url\("([^"]+)"\)/.exec(c)?.[1];
      if (u) { const e = endereco(u, 260000); if (e) l.push(["i", ...X(r), rd, e, 1, n1(op)]); continue; }
      const g = degradeRico(c, r.width, r.height); if (g) l.push(["r", ...X(r), rd, 0, g, 0, 0, 0, n1(op)]);
    }
    for (const s of aneis.filter((x) => x.dentro)) if (s.v[1]) l.push(["r", n1(r.left - R.left + sx), n1(r.top - R.top), n1(r.width), s.v[1], 0, s.cor, 0, 0, 0, 0, n1(op)]); /* linha fina entre itens de uma lista */ else l.push(["r", ...X(r), rd, 0, 0, s.v[3], s.cor, 0, n1(op)]);
    const lados = ["Top", "Right", "Bottom", "Left"].map((k) => [cs["border" + k + "Style"] === "none" ? 0 : parseFloat(cs["border" + k + "Width"]) || 0, rgb(cs["border" + k + "Color"])]);
    if (lados.every((x) => x[0] === lados[0][0] && x[1] === lados[0][1])) { if (lados[0][0] && lados[0][1]) l.push(["r", ...X(r), rd, 0, 0, lados[0][0], lados[0][1], /dash|dot/.test(cs.borderTopStyle) ? 1 : 0, n1(op)]); }
    else lados.forEach(([w, c], i) => { if (!w || !c) return; const b = i === 0 ? [r.left, r.top, r.width, w] : i === 2 ? [r.left, r.bottom - w, r.width, w] : i === 1 ? [r.right - w, r.top, w, r.height] : [r.left, r.top, w, r.height]; l.push(["r", ...X({ left: b[0], top: b[1], width: b[2], height: b[3] }), 0, c, 0, 0, 0, 0, n1(op)]); });
  };
  // ::before / ::after só quando são posicionados (sublinhado da aba, sombra da capa): os outros não dizem onde ficam.
  const postico = (el, qual, r, op) => {
    const cs = getComputedStyle(el, qual); if (cs.content === "none" || cs.content === "normal" || cs.display === "none" || cs.position !== "absolute" || cs.visibility === "hidden") return;
    const o = op * Number(cs.opacity), pai = getComputedStyle(el); if (o < .03 || pai.position === "static") return;
    let w = parseFloat(cs.width) || 0, h = parseFloat(cs.height) || 0; const x = parseFloat(cs.left) + (parseFloat(cs.marginLeft) || 0), y = parseFloat(cs.top) + (parseFloat(cs.marginTop) || 0); // sem a margem, o tracinho da aba saía para a direita do nome (print do dono, 27/12/2026)
    if (cs.boxSizing !== "border-box") { w += ["paddingLeft", "paddingRight", "borderLeftWidth", "borderRightWidth"].reduce((s, k) => s + (parseFloat(cs[k]) || 0), 0); h += ["paddingTop", "paddingBottom", "borderTopWidth", "borderBottomWidth"].reduce((s, k) => s + (parseFloat(cs[k]) || 0), 0); }
    if (!Number.isFinite(x) || !Number.isFinite(y)) return;
    let k = 1, kx = 1, dx = 0, dy = 0; const m = /^matrix\(([^)]+)\)/.exec(cs.transform); if (m) { const q = m[1].split(",").map(Number); if (Math.abs(q[1]) > .01) return; kx = q[0]; k = q[3]; dx = q[4]; dy = q[5]; }
    if (kx <= .01 || k <= .01) return;
    const cx = r.left + parseFloat(pai.borderLeftWidth) + x + w / 2 + dx, cy = r.top + parseFloat(pai.borderTopWidth) + y + h / 2 + dy; w *= kx; h *= k;
    if (w > .5 && h > .5) caixa(cs, { left: cx - w / 2, top: cy - h / 2, right: cx + w / 2, bottom: cy + h / 2, width: w, height: h }, o);
    // Texto do próprio ::before/::after (as aspas do cartão de texto).
    const tx = /^"(.{1,12})"$/.exec(cs.content)?.[1]; if (tx && tx.trim() && w > .5) { const peso = Number(cs.fontWeight) || 400, meio = cs.textAlign === "center" || (/grid|flex/.test(cs.display) && /center/.test(cs.justifyContent + cs.justifyItems + cs.placeItems)), lt = meio ? Math.min(w, largura(tx, cs)) : w; l.push(["t", n1(cx - lt / 2 - R.left + sx), n1(cy - h / 2 - R.top), n1(lt), n1(h), tx, n1(parseFloat(cs.fontSize)), peso >= 600 ? 1 : 0, rgb(cs.color), 0, n1(o), 0, 0, peso >= 600 ? peso : 0, 1]); }
  };
  let reto = null; // elemento que está sendo desenhado sem a inclinação dele
  const andar = (el, op) => {
    const cs = getComputedStyle(el);
    if (cs.display === "none") return;
    // Inclinado (carta do baralho, polaroid): mede reto e o app gira. Medido inclinado, viraria um retângulo maior e torto no lugar errado.
    const mt = rico && el !== raiz && el !== reto && /^matrix\(/.test(cs.transform) ? cs.transform.slice(7, -1).split(",").map(Number) : null;
    if (mt && Math.abs(mt[1]) > .004 && typeof el.animate === "function") {
      const k = Math.hypot(mt[0], mt[1]), eixo = cs.transformOrigin.split(" ").map(parseFloat), t = `matrix(${k}, 0, 0, ${k}, ${mt[4]}, ${mt[5]})`;
      const an = el.animate([{ transform: t }, { transform: t }], { duration: 1e6 }); an.pause(); an.currentTime = 1; const antes = reto; reto = el;
      try { const q = el.getBoundingClientRect(); l.push(["q", n1(q.left + k * eixo[0] - R.left + sx), n1(q.top + k * eixo[1] - R.top), n1(Math.atan2(mt[1], mt[0]) * 180 / Math.PI)]); andar(el, op); l.push(["z"]); } finally { reto = antes; an.cancel(); }
      return;
    }
    if (!rico || el !== raiz) op *= Number(cs.opacity); if (op < .03) return; // a tela do app por cima deixa a página transparente
    const r = el.getBoundingClientRect(), vis = cs.visibility !== "hidden", tag = el.localName;
    // Texto só para o leitor de tela (caixa de 1 px): não se desenha.
    if (rico && r.width <= 1.5 && r.height <= 1.5 && cs.position === "absolute" && /hidden|clip/.test(cs.overflowX + cs.overflowY)) return;
    const cont = cs.display === "contents";
    // Recortado numa forma (fatia da pizza).
    const forma = rico && !cont && /^polygon\(/.test(cs.clipPath) ? cs.clipPath.slice(8, -1).split(",").flatMap((p) => p.trim().split(/\s+/).slice(-2).map((v, i) => n1(/%$/.test(v) ? parseFloat(v) / 100 * (i ? r.height : r.width) : parseFloat(v) || 0))) : null;
    if (forma) l.push(["k", ...X(r), forma]);
    if (rico && vis && !cont && r.width > .5 && r.height > .5) {
      if (tag === "svg") {
        const s = el.querySelector("use") ? simbolo(el, cs) : { vb: (el.getAttribute("viewBox") || "0 0 24 24").split(/[\s,]+/).map(Number), ps: [...el.querySelectorAll(FORMAS)].filter((p) => !p.closest("defs")).map((p) => { const c = getComputedStyle(p), gf = degradeSvg(el, c.fill), gs = degradeSvg(el, c.stroke), r = [caminho(p), c.fill === "none" ? 0 : gf ? gf[4][0] : rgb(c.fill), c.stroke === "none" ? 0 : gs ? gs[4][0] : rgb(c.stroke), parseFloat(c.strokeWidth) || 1.8]; if (gf || gs) r.push(gf || gs); return r; }) };
        if (s?.ps.length) l.push(["p", ...X(r), s.vb[2], s.vb[3], s.ps, n1(op)]);
        return;
      }
      caixa(cs, r, op);
      if (tag === "img") { const e = endereco(el.currentSrc || el.src, 260000); if (e) l.push(["i", ...X(r), raio(cs, r), e, cs.objectFit === "contain" ? 0 : 1, n1(op)]); }
      if ((tag === "textarea" || (tag === "input" && /^(text|search|email|tel|url|number)$/.test(el.type))) && (el.value || el.placeholder)) { // o que está escrito no campo, ou a dica dele
        const pc = el.value ? cs : getComputedStyle(el, "::placeholder"), e = parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth), d = parseFloat(cs.paddingRight) + parseFloat(cs.borderRightWidth), alt = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.3, topo = tag === "textarea" ? parseFloat(cs.paddingTop) + parseFloat(cs.borderTopWidth) : (r.height - alt) / 2, tx = (el.value || el.placeholder).split("\n")[0], w = r.width - e - d, lt = largura(tx, cs), peso = Number(cs.fontWeight) || 400;
        if (w > 8) l.push(["t", n1(r.left + e - R.left + sx), n1(r.top + topo - R.top), n1(Math.min(w, lt)), n1(alt), tx, n1(parseFloat(cs.fontSize)), peso >= 600 ? 1 : 0, rgb(pc.color), 0, n1(op * (Number(pc.opacity) || 1)), 0, 0, peso >= 500 ? peso : 0, lt > w + 1 ? 0 : 1]);
      }
      if (tag === "video") { l.push(["r", ...X(r), raio(cs, r), 0xff10161a | 0, 0, 0, 0, 0, 1]); const e = endereco(el.poster || "", 260000); if (e) l.push(["i", ...X(r), raio(cs, r), e, 1, n1(op)]); 
        // Vídeo que toca na própria tela do app (Diário): o endereço e se está sem som. App antigo ignora e mostra só a capa.
        if (el._hfToca) { const u = endereco((el.currentSrc || el.src || "").split("#")[0]); if (u && !sx) l.push(["v", ...X(r), raio(cs, r), u, el.muted ? 1 : 0, cs.objectFit === "contain" ? 0 : 1]); } }
    } else if (vis && !cont && r.width > .5 && r.height > .5) {
      const cor = rgb(cs.backgroundColor), g = cs.backgroundImage !== "none" ? degrade(cs.backgroundImage) : null;
      const lados = ["Top", "Right", "Bottom", "Left"].map((k) => [cs["border" + k + "Style"] === "none" ? 0 : parseFloat(cs["border" + k + "Width"]) || 0, rgb(cs["border" + k + "Color"])]);
      const igual = lados.every((x) => x[0] === lados[0][0] && x[1] === lados[0][1]);
      const bw = igual && lados[0][1] ? lados[0][0] : 0;
      if (cor || g || bw) l.push(["r", ...X(r), raio(cs, r), cor, g || 0, bw, bw ? lados[0][1] : 0, /dash|dot/.test(cs.borderTopStyle) ? 1 : 0, n1(op)]);
      if (!igual) lados.forEach(([w, c], i) => { if (!w || !c) return; const b = i === 0 ? [r.left, r.top, r.width, w] : i === 2 ? [r.left, r.bottom - w, r.width, w] : i === 1 ? [r.right - w, r.top, w, r.height] : [r.left, r.top, w, r.height]; l.push(["r", ...X({ left: b[0], top: b[1], width: b[2], height: b[3] }), 0, c, 0, 0, 0, 0, n1(op)]); });
      const u = /url\("([^"]+)"\)/.exec(cs.backgroundImage)?.[1];
      if (u) l.push(["i", ...X(r), raio(cs, r), endereco(u), 1, n1(op)]);
      if (tag === "img" && el.currentSrc + el.src) l.push(["i", ...X(r), raio(cs, r), endereco(el.currentSrc || el.src), cs.objectFit === "contain" ? 0 : 1, n1(op)]);
      if (tag === "video") l.push(["r", ...X(r), raio(cs, r), 0xff000000 | 0, 0, 0, 0, 0, 1]);
      if (tag === "svg") {
        const cor2 = rgb(cs.color), nome = el.querySelector("use")?.getAttribute("href")?.replace(/^#i-/, "");
        if (nome) l.push(["s", ...X(r), nome, cor2, n1(op)]);
        else { const vb = el.viewBox?.baseVal, ps = [...el.querySelectorAll(FORMAS)].map((p) => { const c = getComputedStyle(p); return [caminho(p), c.fill === "none" ? 0 : rgb(c.fill), c.stroke === "none" ? 0 : rgb(c.stroke), parseFloat(c.strokeWidth) || 1.8]; }); if (ps.length && vb?.width) l.push(["p", ...X(r), vb.width, vb.height, ps, n1(op)]); }
        return;
      }
    }
    if (vis && !cont && r.width > .5 && r.height > .5) {
      let segura = rico && typeof el._hfSegurar === "function";
      const aperta = segura || el.matches("button, a[href], summary, [role=button], input[type=checkbox]") || (cs.cursor === "pointer" && el !== raiz && getComputedStyle(el.parentElement).cursor !== "pointer");
      // Botão dentro de algo que se segura (a foto de perfil com flash): no app o de dentro ganha o dedo, então ele também segura (27/12/2026: a foto não abria).
      if (aperta && rico && !segura) segura = !!quemSegura(el);
      if (aperta && !el.disabled) { l.push(["b", ...X(r), raio(cs, r), clic.length, (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 80)]); if (rico && (segura || el.getAttribute("aria-selected") || el.getAttribute("aria-pressed"))) l.at(-1).push(segura ? 1 : 0, el.getAttribute("aria-selected") === "true" || el.getAttribute("aria-pressed") === "true" ? 1 : 0); clic.push(el); }
    }
    // Dois toques rápidos ali (curtir): el._hfDuplo().
    if (rico && vis && !cont && typeof el._hfDuplo === "function" && r.width > .5) { l.push(["d", ...X(r), raio(cs, r), dup.length]); dup.push(el); }
    if (rico && !cont) postico(el, "::before", r, op);
    // Fileira que rola para o lado: vai inteira, o app rola.
    const rola = rico && !cont && /auto|scroll/.test(cs.overflowX) && el.scrollWidth > el.clientWidth + 2 && !sx;
    if (rola) {
      l.push(["h", ...X(r), n1(el.scrollWidth), n1(el.scrollLeft), el._hfPagina ? 1 : 0, tril.length]); tril.push(el); const antes = sx; sx = el.scrollLeft || 1e-9;
      for (const f of el.children) andar(f, op);
      sx = antes; l.push(["j"]); return;
    }
    const recorta = !cont && (rico || el !== raiz) && /hidden|clip/.test(cs.overflowX + cs.overflowY) && el.children.length > 0;
    if (recorta && rico) { // o recorte é por dentro da borda (foto redonda com aro)
      const [t, d, b, e] = ["Top", "Right", "Bottom", "Left"].map((k) => parseFloat(cs["border" + k + "Width"]) || 0), rd = raio(cs, r), m = Math.max(t, d, b, e), tira = (x) => n1(Math.max(0, x - m));
      l.push(["c", ...X({ left: r.left + e, top: r.top + t, width: r.width - e - d, height: r.height - t - b }), Array.isArray(rd) ? rd.map(tira) : tira(rd)]);
    } else if (recorta) l.push(["c", ...X(r), raio(cs, r)]);
    // A ordem de cima para baixo é a do z-index (baralho), não a da página.
    let filhos = el.childNodes;
    if (rico && el.children.length > 1) { const z = [...filhos].map((f) => { if (f.nodeType !== 1) return 0; const c = getComputedStyle(f); return c.position === "static" ? 0 : parseInt(c.zIndex) || 0; }); if (z.some((x) => x)) filhos = [...filhos].map((f, i) => [f, z[i], i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map((x) => x[0]); }
    // Baralho: o app novo recebe as fotos e cuida das cartas (dedo e animação); o antigo recebe o desenho parado, carta por carta.
    const cartas = rico && monte && el._hfMonte; if (cartas) { const c = el.querySelector(cartas.cima), w = c.offsetWidth, h = c.offsetHeight; l.push(["m", ...X(r), n1((r.width - w) / 2), n1((r.height - h) / 2), w, h, cartas.canto, parseFloat(getComputedStyle(c).borderTopWidth) || 0, cartas.id, cartas.topo(), mon.length, cartas.fotos.map((u) => endereco(u, 260000))]); mon.push(el); }
    for (const f of filhos) { if (cartas && f.nodeType === 1 && f.matches(".md-carta, .md-cont")) continue; if (f.nodeType === 3) { if (vis) texto(f, cs, op); } else if (f.nodeType === 1 && !/^(script|style|canvas|audio|template)$/.test(f.localName)) andar(f, op); }
    if (rico && !cont) postico(el, "::after", r, op);
    if (recorta) l.push(["f"]);
    const esc = rico && !cont ? /brightness\(([\d.]+)\)/.exec(cs.filter)?.[1] : null; if (esc && esc < 1) l.push(["r", ...X(r), raio(cs, r), Math.round((1 - esc) * 255) << 24, 0, 0, 0, 0, n1(op)]);
    if (forma) l.push(["z"]);
    if (rico && el._hfMonte && !monte) { const c = el.querySelector(el._hfMonte.cima)?.getBoundingClientRect(); if (c) l.push(["a", ...X(c), el._hfMonte.canto, el._hfMonte.id, el._hfMonte.passos]); }
  };
  andar(raiz, 1);
  return { w: n1(R.width), h: n1(R.height), l, clic, dup, tril, mon };
}
export const endereco = (u, max = 60000) => { try { return !u ? "" : u.startsWith("data:") ? (u.length < max ? u : "") : new URL(u, location.href).href; } catch { return ""; } };

