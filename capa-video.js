// =====================================================
// Escolher a capa do vídeo (16/12/2026): a pessoa desliza pelo vídeo e escolhe o quadro que vira a capa (a foto que
// aparece no perfil, no Explorar e enquanto o vídeo carrega), como no Instagram e no TikTok. Sem dependências.
// escolherCapa(arquivo, { t }) → { t, data } (data = JPEG em data:) ou null se fechou.
// =====================================================
const CSS = `
.vc-fundo{position:fixed;inset:0;z-index:5600;background:rgba(0,0,0,.92);display:flex;flex-direction:column;color:#fff;
  font:500 14px/1.35 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;padding:calc(env(safe-area-inset-top,0px) + 10px) 14px calc(env(safe-area-inset-bottom,0px) + 14px)}
.vc-topo{display:flex;align-items:center;gap:10px;min-height:44px}
.vc-topo strong{flex:1;font-size:17px;font-weight:650}
.vc-x{width:40px;height:40px;border-radius:50%;border:0;background:rgba(255,255,255,.12);color:#fff;font-size:22px;cursor:pointer}
.vc-ok{border:0;border-radius:999px;padding:10px 16px;background:#00adee;color:#fff;font:650 14px system-ui,sans-serif;cursor:pointer}
.vc-palco{flex:1;min-height:0;display:grid;place-items:center;padding:10px 0}
.vc-palco video{max-width:100%;max-height:100%;border-radius:14px;background:#000;box-shadow:0 0 0 2px rgba(255,255,255,.16)}
.vc-tira{position:relative;height:58px;border-radius:10px;overflow:hidden;display:flex;background:#111;touch-action:none}
.vc-tira img{flex:1;min-width:0;height:100%;object-fit:cover;opacity:.55}
.vc-sel{position:absolute;top:0;bottom:0;width:40px;margin-left:-20px;border:3px solid #fff;border-radius:9px;box-shadow:0 0 0 999px rgba(0,0,0,.25);pointer-events:none}
.vc-dica{text-align:center;opacity:.75;font-size:12.5px;margin-top:10px}
.vc-tempo{text-align:center;font-variant-numeric:tabular-nums;font-weight:650;margin:6px 0 8px}
`;
const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; };
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export function escolherCapa(arquivo, { t = 0.5, titulo = "Capa do vídeo" } = {}) {
  if (!document.getElementById("vc-css")) { const st = document.createElement("style"); st.id = "vc-css"; st.textContent = CSS; document.head.appendChild(st); }
  return new Promise((ok) => {
    const url = URL.createObjectURL(arquivo);
    const fundo = el("div", "vc-fundo"); fundo.setAttribute("role", "dialog"); fundo.setAttribute("aria-modal", "true"); fundo.setAttribute("aria-label", titulo);
    const topo = el("div", "vc-topo");
    const x = el("button", "vc-x", "×"); x.type = "button"; x.setAttribute("aria-label", "Fechar"); x.dataset.fechar = "";
    const usar = el("button", "vc-ok", "Usar esta capa"); usar.type = "button";
    topo.append(x, el("strong", null, titulo), usar);
    const palco = el("div", "vc-palco");
    const v = document.createElement("video"); v.src = url; v.muted = true; v.playsInline = true; v.preload = "auto";
    palco.appendChild(v);
    const tempo = el("div", "vc-tempo", "0:00");
    const tira = el("div", "vc-tira"); tira.setAttribute("role", "slider"); tira.setAttribute("aria-label", "Escolher o quadro da capa"); tira.tabIndex = 0;
    const sel = el("span", "vc-sel"); tira.appendChild(sel);
    fundo.append(topo, palco, tempo, tira, el("p", "vc-dica", "Arraste pela faixa para escolher o quadro"));
    document.body.appendChild(fundo);
    let dur = 0, atual = t, fechado = false;
    const fim = (r) => { if (fechado) return; fechado = true; URL.revokeObjectURL(url); fundo.remove(); document.removeEventListener("keydown", tecla); ok(r); };
    const tecla = (e) => {
      if (e.key === "Escape") fim(null);
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") { ir(atual + (e.key === "ArrowRight" ? 0.5 : -0.5)); e.preventDefault(); }
    };
    document.addEventListener("keydown", tecla);
    x.addEventListener("click", () => fim(null));
    // Se o fundo saiu da página (o "voltar" do celular fechou), resolve como fechado.
    new MutationObserver(() => { if (!fundo.isConnected) fim(null); }).observe(document.body, { childList: true });
    const ir = (s) => {
      if (!dur) return;
      atual = Math.max(0, Math.min(dur - 0.05, s));
      try { v.currentTime = atual; } catch {}
      sel.style.left = (atual / dur * 100) + "%"; tempo.textContent = mmss(atual);
      tira.setAttribute("aria-valuenow", String(Math.round(atual))); tira.setAttribute("aria-valuetext", mmss(atual));
    };
    v.onloadedmetadata = () => {
      dur = Number.isFinite(v.duration) ? v.duration : 0;
      tira.setAttribute("aria-valuemin", "0"); tira.setAttribute("aria-valuemax", String(Math.round(dur)));
      ir(Math.min(atual, Math.max(0, dur - 0.1)));
      fazerTira();
    };
    // Faixa com miniaturas do vídeo (8 quadros), como nos editores de vídeo.
    async function fazerTira() {
      const n = 8, aux = document.createElement("video"); aux.src = url; aux.muted = true; aux.playsInline = true; aux.preload = "auto";
      await new Promise((r) => { aux.onloadedmetadata = r; aux.onerror = r; setTimeout(r, 4000); });
      const imgs = [];
      for (let i = 0; i < n && !fechado; i++) {
        const im = document.createElement("img"); im.alt = ""; tira.insertBefore(im, sel); imgs.push(im);
      }
      for (let i = 0; i < imgs.length && !fechado; i++) {
        try {
          aux.currentTime = (dur * (i + 0.5)) / n;
          await new Promise((r) => { aux.onseeked = r; setTimeout(r, 1500); });
          const c = document.createElement("canvas"), k = 90 / Math.max(1, aux.videoHeight);
          c.width = Math.max(1, Math.round(aux.videoWidth * k)); c.height = 90;
          c.getContext("2d").drawImage(aux, 0, 0, c.width, c.height); imgs[i].src = c.toDataURL("image/jpeg", 0.6);
        } catch {}
      }
      aux.removeAttribute("src");
    }
    const peloDedo = (e) => { const r = tira.getBoundingClientRect(); ir(((e.clientX - r.left) / r.width) * dur); };
    tira.addEventListener("pointerdown", (e) => { tira.setPointerCapture?.(e.pointerId); peloDedo(e); });
    tira.addEventListener("pointermove", (e) => { if (e.buttons || e.pointerType === "touch") peloDedo(e); });
    usar.addEventListener("click", () => {
      try {
        const w = v.videoWidth, h = v.videoHeight; if (!w || !h) { fim(null); return; }
        const k = Math.min(1, 1080 / Math.max(w, h)), c = document.createElement("canvas");
        c.width = Math.round(w * k); c.height = Math.round(h * k);
        c.getContext("2d").drawImage(v, 0, 0, c.width, c.height);
        fim({ t: atual, data: c.toDataURL("image/jpeg", 0.85) });
      } catch { fim(null); }
    });
  });
}
