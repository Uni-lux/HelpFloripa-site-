// Zoom nas fotos com dois dedos (26/12/2026, pedido do dono), em todas as páginas (ligado pelo sem-menu-imagem.js). Sem dependências.
// - Foto no meio de uma página (Diário, comentários, vitrines): a foto sai do lugar, cresce acompanhando os dedos e volta quando solta.
// - Foto aberta em tela cheia (FICA): o zoom fica; um dedo anda pela foto e dois toques aproximam ou voltam.
// No app, o Diário é desenhado pelo Android: lá quem faz é o ZoomFoto.java.
const FORA = ".flash-criar, .story-visor, .fn-visor, .hfe-fundo, .fg-ed, .leaflet-container, .reels, [data-sem-zoom]";
const FICA = ".md-visor, .foto-grande, #visualizador, .mv";
const MIN = 120, MAX = 5;
const meio = (t) => [(t[0].clientX + t[1].clientX) / 2, (t[0].clientY + t[1].clientY) / 2], dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);

function fotoEm(x, y) {
  for (const e of document.elementsFromPoint(x, y)) {
    if (e.closest(FORA)) return null;
    if (e.localName !== "img") continue;
    const r = e.getBoundingClientRect(); if (r.width >= MIN && r.height >= MIN && e.naturalWidth) return e;
  }
  return null;
}
if (!window.__hfZoomFoto && "ontouchstart" in window) {
  window.__hfZoomFoto = true;
  let g = null, solta = null; // gesto de agora; foto solta do lugar
  const postas = new WeakMap(); // foto em tela cheia → {k, x, y}
  const pintar = (img, p) => { img.style.transform = p.k > 1.01 ? `translate(${p.x}px, ${p.y}px) scale(${p.k})` : ""; img.style.touchAction = p.k > 1.01 ? "none" : ""; };
  // A foto não sai da tela: no máximo a beirada dela encosta na beirada da caixa.
  const prender = (p) => { const mx = p.w * (p.k - 1) / 2, my = p.h * (p.k - 1) / 2; p.x = Math.max(-mx, Math.min(mx, p.x)); p.y = Math.max(-my, Math.min(my, p.y)); };
  const estado = (img) => { let p = postas.get(img); if (!p || !img.style.transform) { const r = img.getBoundingClientRect(); postas.set(img, p = { k: 1, x: 0, y: 0, w: r.width, h: r.height, cx: r.left + r.width / 2, cy: r.top + r.height / 2 }); img.style.transformOrigin = "center"; } return p; };
  const ate = (img, p, k, x, y) => { const a = { ...p }, t0 = performance.now(); const anda = (t) => { const f = Math.min(1, (t - t0) / 200), e = 1 - (1 - f) ** 3; p.k = a.k + (k - a.k) * e; p.x = a.x + (x - a.x) * e; p.y = a.y + (y - a.y) * e; pintar(img, p); if (f < 1 && !g) requestAnimationFrame(anda); }; requestAnimationFrame(anda); };

  function soltarDoLugar(img) {
    const r = img.getBoundingClientRect(), fundo = document.createElement("div"), c = img.cloneNode(); const cs = getComputedStyle(img);
    fundo.className = "hf-zoom"; fundo.style.cssText = "position:fixed;inset:0;z-index:9900;pointer-events:none;background:rgba(0,0,0,0)";
    c.removeAttribute("id"); c.className = ""; c.style.cssText = `position:absolute;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;max-width:none;max-height:none;margin:0;object-fit:${cs.objectFit};object-position:${cs.objectPosition};transform-origin:0 0;will-change:transform`;
    fundo.appendChild(c); document.body.appendChild(fundo); const antes = img.style.visibility; img.style.visibility = "hidden";
    return { img, c, fundo, r, k: 1, x: 0, y: 0, tirar() { fundo.remove(); img.style.visibility = antes; } };
  }
  const porSolta = (s) => { s.c.style.transform = `translate(${s.x}px, ${s.y}px) scale(${s.k})`; s.fundo.style.background = `rgba(0,0,0,${Math.min(.8, (s.k - 1) * .55)})`; };

  addEventListener("touchstart", (e) => {
    const t = e.touches;
    if (t.length === 2) {
      if (solta) return; const [x, y] = meio(t), img = fotoEm(x, y); if (!img) { g = null; return; }
      if (e.cancelable) e.preventDefault(); e.stopPropagation();
      const fica = !!img.closest(FICA);
      g = { img, fica, d0: Math.max(30, dist(t)), mx: x, my: y };
      if (fica) { const p = estado(img); Object.assign(g, { p, k0: p.k, x0: p.x, y0: p.y }); } else solta = soltarDoLugar(img);
      return;
    }
    // Um dedo numa foto já aproximada: anda por ela.
    if (t.length === 1) { const img = e.target?.localName === "img" ? e.target : null, p = img && img.closest(FICA) && postas.get(img); if (p && p.k > 1.01 && img.style.transform) { g = { img, fica: true, um: true, p, mx: t[0].clientX, my: t[0].clientY, x0: p.x, y0: p.y }; e.stopPropagation(); } else g = null; }
  }, { passive: false, capture: true });

  addEventListener("touchmove", (e) => {
    if (!g) return; const t = e.touches;
    if (g.um) { if (e.cancelable) e.preventDefault(); e.stopPropagation(); g.p.x = g.x0 + t[0].clientX - g.mx; g.p.y = g.y0 + t[0].clientY - g.my; prender(g.p); pintar(g.img, g.p); return; }
    if (t.length < 2) return; if (e.cancelable) e.preventDefault(); e.stopPropagation();
    const [x, y] = meio(t), f = dist(t) / g.d0;
    if (g.fica) { const p = g.p; p.k = Math.max(.8, Math.min(MAX, g.k0 * f)); const q = p.k / g.k0, ax = g.mx - p.cx, ay = g.my - p.cy; p.x = (g.x0 - ax) * q + ax + x - g.mx; p.y = (g.y0 - ay) * q + ay + y - g.my; pintar(g.img, p); if (p.k <= 1.01) g.img.style.transform = `scale(${p.k})`; }
    else { const s = solta; s.k = Math.max(1, Math.min(MAX, f)); const ax = g.mx - s.r.left, ay = g.my - s.r.top; s.x = ax - ax * s.k + x - g.mx; s.y = ay - ay * s.k + y - g.my; porSolta(s); }
  }, { passive: false, capture: true });

  let toque = 0, tx = 0, ty = 0;
  const fim = (e) => {
    if (g && !g.um && e.touches.length < 2) {
      const h = g; g = null; e.stopPropagation(); engolir();
      if (h.fica) { const p = h.p; if (p.k < 1.05) { ate(h.img, p, 1, 0, 0); } else { prender(p); pintar(h.img, p); } return; }
      const s = solta, a = { k: s.k, x: s.x, y: s.y }, t0 = performance.now();
      const anda = (t) => { const f = Math.min(1, (t - t0) / 220), q = (1 - f) ** 3; s.k = 1 + (a.k - 1) * q; s.x = a.x * q; s.y = a.y * q; porSolta(s); if (f < 1) requestAnimationFrame(anda); else { s.tirar(); if (solta === s) solta = null; } };
      requestAnimationFrame(anda); return;
    }
    if (g?.um) { const andou = Math.hypot(g.p.x - g.x0, g.p.y - g.y0) > 6; g = null; if (andou) { e.stopPropagation(); engolir(); return; } }
    // Dois toques na foto em tela cheia: aproxima ali ou volta.
    const c = e.changedTouches[0], img = e.target?.localName === "img" && e.target.closest(FICA) ? e.target : null; if (!img || !c || e.touches.length) return;
    if (e.timeStamp - toque < 300 && Math.hypot(c.clientX - tx, c.clientY - ty) < 40) {
      toque = 0; engolir(); const p = estado(img); if (p.k > 1.01) ate(img, p, 1, 0, 0); else { const q = { ...p, k: 2.5, x: (p.cx - c.clientX) * 1.5, y: (p.cy - c.clientY) * 1.5 }; prender(q); ate(img, p, q.k, q.x, q.y); }
    } else { toque = e.timeStamp; tx = c.clientX; ty = c.clientY; }
  };
  addEventListener("touchend", fim, { capture: true }); addEventListener("touchcancel", fim, { capture: true });
  // O toque que sobra do gesto não abre nem fecha nada.
  function engolir() { const n = (e) => { e.stopPropagation(); e.preventDefault(); }; addEventListener("click", n, true); setTimeout(() => removeEventListener("click", n, true), 350); }
}
