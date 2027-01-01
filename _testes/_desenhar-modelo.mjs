// Desenha, no computador, o que o app recebe de uma tela nativa (imitação do MsgCartao.java, só para conferir com os olhos; o aparelho é quem manda).
// Uso (servidor ligado): node _desenhar-modelo.mjs saida/inicio-modelo.json [claro]  → o mesmo nome em .png
import { navegador, BASE } from "./nav.mjs"; import { readFileSync } from "node:fs";
const arq = process.argv[2], M = JSON.parse(readFileSync(arq)), { browser, ctx } = await navegador({}), p = await ctx.newPage();
await p.goto(BASE + "sobre.html"); await p.setViewportSize({ width: 390, height: 800 });
const url = await p.evaluate(async ([M, claro]) => {
  const H = Math.max(...M.ordem.map((l) => l[0] + l[1])) + 20, k = 2, cv = document.createElement("canvas"); cv.width = 390 * k; cv.height = H * k;
  const c = cv.getContext("2d"); c.scale(k, k); c.fillStyle = claro ? "#fff" : "#000"; c.fillRect(0, 0, 390, H);
  const cor = (v, op = 1) => { v >>>= 0; return `rgba(${(v >> 16) & 255},${(v >> 8) & 255},${v & 255},${((v >>> 24) / 255) * op})`; };
  const red = (x, e = 0) => { const q = new Path2D(); q.roundRect(x[1] + e, x[2] + e, Math.max(0, x[3] - 2 * e), Math.max(0, x[4] - 2 * e), Array.isArray(x[5]) ? x[5].map((v) => +v || 0) : +x[5] || 0); return q; };
  const fotos = new Map(); for (const b of [M.topo, ...Object.values(M.b)]) for (const x of b?.l || []) if (x[0] === "i" && !fotos.has(x[6])) { const i = new Image(); i.crossOrigin = "x"; i.src = x[6]; fotos.set(x[6], i); await i.decode().catch(() => fotos.set(x[6], null)); }
  const grad = (x, g) => { const [, l, t, w, h] = x; let q;
    if (Array.isArray(g)) g = { t: "l", a: g[0], c: g.slice(1), s: g.slice(1).map((_, i, a) => i / (a.length - 1)) };
    if (g.t === "l") { const a = (g.a * Math.PI) / 180, s = Math.sin(a), o = -Math.cos(a), L = (Math.abs(w * s) + Math.abs(h * o)) / 2; q = c.createLinearGradient(l + w / 2 - s * L, t + h / 2 - o * L, l + w / 2 + s * L, t + h / 2 + o * L); }
    else if (g.t === "r") q = c.createRadialGradient(l + g.g[0], t + g.g[1], 0, l + g.g[0], t + g.g[1], Math.max(g.g[2], 1)); else q = c.createConicGradient(((g.a || 0) - 90) * Math.PI / 180, l + w / 2, t + h / 2);
    g.c.forEach((v, i) => q.addColorStop(g.s[i], cor(v))); return q; };
  const bloco = (b, X, Y) => { c.save(); c.translate(X, Y); let p = 0;
    for (const x of b.l) { c.globalAlpha = 1;
      if (x[0] === "r") { c.globalAlpha = x[11] ?? 1; if (x[6]) { c.fillStyle = cor(x[6]); c.fill(red(x)); } if (x[7]) { c.fillStyle = grad(x, x[7]); c.fill(red(x)); } if (x[8] > 0) { c.strokeStyle = cor(x[9]); c.lineWidth = x[8]; c.stroke(red(x, x[8] / 2)); } }
      else if (x[0] === "i") { const i = fotos.get(x[6]); if (i) { c.save(); c.clip(red(x)); c.globalAlpha = x[8] ?? 1; const z = (x[7] === 1 ? Math.max : Math.min)(x[3] / i.width, x[4] / i.height), w = i.width * z, h = i.height * z; c.drawImage(i, x[1] + (x[3] - w) / 2, x[2] + (x[4] - h) / 2, w, h); c.restore(); } }
      else if (x[0] === "p") { c.save(); c.globalAlpha = x[8] ?? 1; c.translate(x[1], x[2]); c.scale(x[3] / x[5], x[4] / x[6]); for (const q of x[7]) { const t = new Path2D(q[0]); if (q[1]) { c.fillStyle = cor(q[1]); c.fill(t); } if (q[2]) { c.strokeStyle = cor(q[2]); c.lineWidth = q[3]; c.lineCap = c.lineJoin = "round"; c.stroke(t); } } c.restore(); }
      else if (x[0] === "t") { c.globalAlpha = x[10] ?? 1; c.fillStyle = cor(x[8]); c.font = `${x[13] || (x[7] ? 700 : 400)} ${x[6]}px Inter, sans-serif`; c.letterSpacing = (x[12] || 0) + "px"; c.textBaseline = "middle"; c.fillText(x[5], x[1], x[2] + x[4] / 2, x[3] + 1); }
      else if (x[0] === "c") { c.save(); p++; c.clip(red(x)); } else if (x[0] === "h") { c.save(); p++; c.beginPath(); c.rect(x[1], x[2], x[3], x[4]); c.clip(); c.translate(-x[6], 0); }
      else if (x[0] === "q") { c.save(); p++; c.translate(x[1], x[2]); c.rotate((x[3] * Math.PI) / 180); c.translate(-x[1], -x[2]); } else if ("jzf".includes(x[0]) && p) { c.restore(); p--; } }
    while (p--) c.restore(); c.restore(); };
  for (const [y, , l] of M.ordem) for (const [X, dy, id] of l) if (M.b[id]) bloco(M.b[id], X, y + dy);
  if (M.topo) bloco(M.topo, 0, 0); return cv.toDataURL("image/png");
}, [M, process.argv.includes("claro")]);
(await import("node:fs")).writeFileSync(arq.replace(".json", ".png"), Buffer.from(url.split(",")[1], "base64")); await browser.close(); process.exit();
