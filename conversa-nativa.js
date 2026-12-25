// Conversa desenhada pelo app do Android (MsgConversa.java, 23/12/2026). A página continua sendo quem lê, envia, confere os limites e
// monta os cartões; o app só desenha (rolagem, balões, teclado, fotos, áudio, gestos). Um modelo só: o que muda aqui muda lá.
//   página → app: casca().msgApp.conversa({ id, topo, rodape, ordem, itens... }) só com o que mudou; menu/pergunta/aviso/gravacao.
//   app → página: window.__hfConversaApp({ acao, ... }) (msgs-nativa.js).
// Cartões (pedido, Pix, mapa, presente, Help...) vão como uma lista de desenho tirada do cartão de verdade (retratar): o app repete na
// mesma medida e o toque num botão de lá aperta o botão daqui. Cartão novo do site aparece no app sem mudar o app.

const rgb = (t) => {
  if (!t || t === "transparent") return 0;
  let m = /^rgba?\(([^)]+)\)/.exec(t), r, g, b, a = 1;
  if (m) { const p = m[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat); [r, g, b] = p; if (p.length > 3) a = p[3]; }
  else if ((m = /^color\(srgb ([^)]+)\)/.exec(t))) { const p = m[1].split(/[\s/]+/).filter(Boolean).map(parseFloat); [r, g, b] = p.slice(0, 3).map((x) => x * 255); if (p.length > 3) a = p[3]; }
  else return 0;
  const c = (x) => Math.max(0, Math.min(255, Math.round(x)));
  return ((c(a * 255) << 24) | (c(r) << 16) | (c(g) << 8) | c(b)) | 0;
};
const n1 = (x) => Math.round(x * 10) / 10;
const partir = (t) => { const r = []; let n = 0, a = ""; for (const ch of t) { if (ch === "(") n++; if (ch === ")") n--; if (ch === "," && !n) { r.push(a.trim()); a = ""; } else a += ch; } if (a.trim()) r.push(a.trim()); return r; };
const degrade = (t) => {
  const i = t.indexOf("linear-gradient("); if (i < 0) return null;
  let n = 0, f = i + 15; for (; f < t.length; f++) { if (t[f] === "(") n++; if (t[f] === ")" && !--n) break; }
  const p = partir(t.slice(i + 16, f)); let ang = 180;
  if (/deg$/.test(p[0])) ang = parseFloat(p.shift()); else if (/^to /.test(p[0])) { const d = p.shift(); ang = { "to right": 90, "to left": 270, "to top": 0 }[d] ?? (d.includes("right") ? 135 : d.includes("left") ? 225 : 180); }
  const cores = p.map((x) => rgb(/^(rgba?|color)\([^)]*\)/.exec(x)?.[0])); return cores.length > 1 ? [ang, ...cores] : null;
};

/** O cartão como lista de desenho (px do site = dp do app). ["r" fundo] ["i" imagem] ["s" ícone] ["t" texto] ["c"/"f" recorte] ["b" botão]. */
export function retratar(raiz) {
  const R = raiz.getBoundingClientRect(); if (!R.width) return null;
  const l = [], clic = [];
  const X = (r) => [n1(r.left - R.left), n1(r.top - R.top), n1(r.width), n1(r.height)];
  const raio = (cs, r) => { const k = (v) => { const x = parseFloat(v) || 0; return n1(Math.min(/%/.test(v) ? r.width * x / 100 : x, r.width / 2, r.height / 2)); }; const q = [cs.borderTopLeftRadius, cs.borderTopRightRadius, cs.borderBottomRightRadius, cs.borderBottomLeftRadius].map(k); return q.every((x) => x === q[0]) ? q[0] : q; };
  const texto = (no, cs, op) => {
    const bruto = no.data; if (!bruto.trim()) return;
    const linhas = [], rg = document.createRange(), re = /\S+\s*/g; let m;
    const muda = (t) => (cs.textTransform === "uppercase" ? t.toUpperCase() : cs.textTransform === "capitalize" ? t.replace(/(^|\s)\S/g, (x) => x.toUpperCase()) : t);
    while ((m = re.exec(bruto))) {
      const p = m[0], ini = m.index; rg.setStart(no, ini); rg.setEnd(no, ini + p.trimEnd().length);
      const rs = [...rg.getClientRects()].filter((r) => r.width > 0); if (!rs.length) continue;
      if (rs.length > 1) { // palavra comprida quebrada: letra a letra
        for (let k = 0; k < p.trimEnd().length; k++) { rg.setStart(no, ini + k); rg.setEnd(no, ini + k + 1); const r = rg.getBoundingClientRect(); if (!r.width) continue; const u = linhas.at(-1); if (u && Math.abs(u.top - r.top) < 3) { u.t += p[k]; u.right = r.right; } else linhas.push({ top: r.top, left: r.left, right: r.right, h: r.height, t: p[k] }); }
        continue;
      }
      const r = rs[0], u = linhas.at(-1);
      if (u && Math.abs(u.top - r.top) < 3) { u.t += " " + p.trimEnd(); u.right = r.right; } else linhas.push({ top: r.top, left: r.left, right: r.right, h: r.height, t: p.trimEnd() });
    }
    const cor = rgb(cs.color), peso = Number(cs.fontWeight) || 400, tam = n1(parseFloat(cs.fontSize));
    const cx = no.parentElement, corta = cs.textOverflow === "ellipsis" && cs.overflowX !== "visible" ? cx.getBoundingClientRect() : null;
    const est = (cs.fontStyle === "italic" ? 1 : 0) | (/line-through/.test(cs.textDecorationLine) ? 2 : 0) | (/underline/.test(cs.textDecorationLine) ? 4 : 0);
    // Texto cortado em N linhas (line-clamp): a última que aparece ganha "…".
    const cl = Number(cs.webkitLineClamp) || 0; const lin = cl && linhas.length > cl ? linhas.slice(0, cl) : linhas; if (cl && linhas.length > cl) lin[cl - 1].t += "…";
    for (const x of lin) { const w = (corta ? Math.min(x.right, corta.right) : x.right) - x.left; if (w > 0) l.push(["t", n1(x.left - R.left), n1(x.top - R.top), n1(w), n1(x.h), muda(x.t), tam, peso >= 600 ? 1 : 0, cor, est, n1(op)]); }
  };
  const andar = (el, op) => {
    const cs = getComputedStyle(el);
    if (cs.display === "none") return;
    op *= Number(cs.opacity); if (op < .03) return;
    const r = el.getBoundingClientRect(), vis = cs.visibility !== "hidden", tag = el.localName;
    const cont = cs.display === "contents";
    if (vis && !cont && r.width > .5 && r.height > .5) {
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
        else { const vb = el.viewBox?.baseVal, ps = [...el.querySelectorAll("path")].map((p) => { const c = getComputedStyle(p); return [p.getAttribute("d"), c.fill === "none" ? 0 : rgb(c.fill), c.stroke === "none" ? 0 : rgb(c.stroke), parseFloat(c.strokeWidth) || 1.8]; }); if (ps.length && vb?.width) l.push(["p", ...X(r), vb.width, vb.height, ps, n1(op)]); }
        return;
      }
      const aperta = el.matches("button, a[href], summary, [role=button], input[type=checkbox]") || (cs.cursor === "pointer" && el !== raiz && getComputedStyle(el.parentElement).cursor !== "pointer");
      if (aperta && !el.disabled) { l.push(["b", ...X(r), raio(cs, r), clic.length, (el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 80)]); clic.push(el); }
    }
    const recorta = !cont && el !== raiz && /hidden|clip/.test(cs.overflowX + cs.overflowY) && el.children.length > 0;
    if (recorta) l.push(["c", ...X(r), raio(cs, r)]);
    for (const f of el.childNodes) { if (f.nodeType === 3) { if (vis) texto(f, cs, op); } else if (f.nodeType === 1 && !/^(script|style|canvas|audio|template)$/.test(f.localName)) andar(f, op); }
    if (recorta) l.push(["f"]);
  };
  andar(raiz, 1);
  return { w: n1(R.width), h: n1(R.height), l, clic };
}
const endereco = (u) => { try { return u.startsWith("data:") ? (u.length < 60000 ? u : "") : new URL(u, location.href).href; } catch { return ""; } };

/** c: o que a conversa sabe (mensagens-app.js). Devolve { noApp, menu, perguntar, escrever, aviso, rolar, mudou, abriu }. */
export function ligarConversaNativa(c) {
  const { $ } = c;
  const canal = () => { try { return c.casca()?.msgApp || null; } catch { return null; } };
  const cobre = () => !!canal()?.cobre();
  const noApp = () => { const k = canal(); return !!k && !!c.ativa() && k.conversaAMostra(c.ativa().id); };
  const ligada = () => !!canal()?.conversaLigada();
  const manda = (o) => { try { canal()?.conversa(o); } catch (e) { console.warn("[Conversa do app]", e); } };

  let papel = "", conv = "", enviados = new Map(), cartoes = new Map(), sujas = new Set(), topo = "", ordem = "", marcado = 0, doApp = "", larg = 0;
  const zerar = () => { enviados = new Map(); cartoes = new Map(); sujas = new Set(); topo = ordem = ""; };
  function mudou(t = 45) { if (marcado || !ligada()) return; marcado = setTimeout(() => { marcado = 0; try { montar(); } catch (e) { console.warn("[Conversa do app]", e); } }, t); }

  const olho = new MutationObserver((ms) => {
    let vale = false;
    for (const m of ms) {
      const e = m.target.nodeType === 1 ? m.target : m.target.parentElement;
      if (!e || e.closest("#gravacao, #diaFlutuante, #irFim, #painelEmoji, #gravTrava")) continue;
      vale = true;
      const l = e.closest(".linha-msg"); if (l) sujas.add(l.dataset.id);
    }
    if (vale) mudou();
  });
  olho.observe($("chatPane"), { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["class", "hidden", "style", "src", "disabled", "href"] });
  addEventListener("load", (e) => { const l = e.target?.closest?.(".linha-msg"); if (l) { sujas.add(l.dataset.id); mudou(); } }, true); // foto que chegou muda o tamanho do cartão
  new MutationObserver(() => { zerar(); mudou(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme", "data-fonte", "data-fundo", "style"] });

  const vis = (id) => !$(id).hidden, tx = (id) => $(id).textContent.trim();
  function links(bolha) {
    const r = []; let n = 0;
    for (const x of bolha.querySelector(".texto")?.childNodes || []) { if (x.classList?.contains("meta")) break; const t = x.textContent; if (x.localName === "a") r.push([n, t.length, x.href]); n += t.length; }
    return r;
  }
  const TIPO_MIDIA = { imagem: "foto", video: "video" };
  // Foto ou vídeo que está subindo (ou acabou de subir) só existe na página: o app recebe uma cópia pequena até ter o endereço.
  function meu(m) {
    const x = c.local(m.id); if (!x) return {};
    if (x.mini === undefined && (m.tipoArquivo === "imagem" || m.tipoArquivo === "video")) { x.mini = ""; copiaPequena(x.url, m.tipoArquivo === "video").then((r) => { x.mini = r.d; x.ar = r.ar; mudou(0); }).catch(() => {}); }
    return { mini: x.mini || "", ar: x.ar || 0 };
  }
  async function copiaPequena(u, video) {
    const e = document.createElement(video ? "video" : "img");
    await new Promise((ok, nao) => { e[video ? "onseeked" : "onload"] = ok; e.onerror = nao; if (video) { e.muted = true; e.preload = "auto"; e.onloadeddata = () => { e.currentTime = Math.min(.1, (e.duration || 1) / 2); }; } e.src = u; setTimeout(nao, 9000); });
    const w = e.videoWidth || e.naturalWidth, h = e.videoHeight || e.naturalHeight, k = Math.min(1, 520 / Math.max(w, h)), cv = document.createElement("canvas"); cv.width = Math.max(1, Math.round(w * k)); cv.height = Math.max(1, Math.round(h * k));
    cv.getContext("2d").drawImage(e, 0, 0, cv.width, cv.height); if (video) e.removeAttribute("src");
    return { d: cv.toDataURL("image/jpeg", .72), ar: Math.round(w / h * 1000) / 1000 };
  }
  /** Uma foto ou vídeo do álbum. */
  const peca = (m, minha) => { const l = meu(m), u = c.urlSegura(m.arquivoUrl), x = { id: m.id, k: TIPO_MIDIA[m.tipoArquivo], u: u ? (u.startsWith("data:") ? "#" : u) : "", h: c.hora(m) }; if (l.mini) x.mi = l.mini; if (m._envio) { x.ev = m._envio.erro ? 2 : 1; } if (!minha && c.protege()) x.pr = c.marca(); return x; };
  function item(m, el, dia, novoDia) {
    const bolha = el.querySelector(".bolha"), minha = m.remetenteId === c.eu().uid, gr = c.grupo(m.id);
    const o = { id: m.id, eu: minha ? 1 : 0, p: el.classList.contains("primeira") ? 1 : 0, dia, h: c.hora(gr ? gr.at(-1) : m) };
    if (novoDia) o.nd = 1;
    const vi = marcas.get(m.id); if (vi) o.vi = [vi.t, { visto: 1, erro: 2 }[vi.tom] || 0, vi.id || ""];
    if (m.pendente) o.pe = 1;
    if (m._envio) o.ev = m._envio.erro ? 2 : 1;
    const re = (gr || [m]).flatMap((x) => c.reacoesDe(x)); if (re.length) o.re = { e: [...new Set(re.map((x) => x[1]))].slice(0, 3), n: re.length, eu: re.some((x) => x[0] === c.eu().uid) ? 1 : 0 };
    const local = c.local(m.id);
    if (gr && gr[0].tipoArquivo !== "arquivo") { o.k = "album"; o.g = gr.map((x) => peca(x, minha)); texto(o, m, bolha); return o; }
    const tipo = m.apagada ? "" : m.tipoArquivo || "", fig = !m.apagada && c.ehFigurinha(m), url = bolha.classList.contains("cartao-msg") ? "" : c.urlSegura(m.arquivoUrl) || (local ? "#" : "");
    const midia = fig ? "fig" : { imagem: "foto", video: "video", audio: "audio" }[tipo];
    if (m.apagada || bolha.classList.contains("cartao-msg") || bolha.classList.contains("status-msg") || (!midia && tipo) || (midia && !url)) {
      let q = cartoes.get(m.id);
      if (!q || sujas.has(m.id)) { const r = retratar(bolha); if (r) { q = r; cartoes.set(m.id, q); } }
      if (q) {
        o.k = "cartao"; o.c = { w: q.w, h: q.h, l: q.l };
        if (gr) { const R = bolha.getBoundingClientRect(); o.mi = [...bolha.querySelectorAll("[data-mid]")].map((x) => { const r = x.getBoundingClientRect(); return [Math.round(r.top - R.top), Math.round(r.bottom - R.top), x.dataset.mid]; }); } // segurar: qual arquivo
        return o;
      }
    }
    o.k = midia && url ? midia : "texto";
    if (o.k !== "texto") o.u = url.startsWith("data:") || local && o.k === "audio" ? "#" : url;
    if (local && (o.k === "foto" || o.k === "video")) { const l = meu(m); if (l.mini) o.mi = l.mini; if (l.ar) o.ar = l.ar; if (o.u === "#") o.u = ""; }
    if (o.k === "foto") { const i = bolha.querySelector("img.foto"); if (i?.naturalWidth && !o.ar) o.ar = Math.round(i.naturalWidth / i.naturalHeight * 1000) / 1000; }
    if ((o.k === "foto" || o.k === "video") && !minha && c.protege()) o.pr = c.marca();
    if (o.k === "audio") {
      o.on = [...bolha.querySelectorAll(".hf-audio-onda i")].map((i) => String.fromCharCode(48 + Math.max(0, Math.min(40, Math.round(((parseFloat(i.style.height) || 40) - 18) / 82 * 40))))).join("");
      o.du = bolha.querySelector(".hf-audio-tempo")?.textContent || ""; if (bolha.classList.contains("audio-ouvido")) o.ou = 1; if (bolha.classList.contains("audio-novo")) o.no = 1;
    }
    texto(o, m, bolha); return o;
  }
  function texto(o, m, bolha) {
    const t = c.limparTexto(m.texto || "");
    if (t) { o.t = t; const n = o.k === "texto" && !m.resposta ? c.soEmojis(t) : 0; if (n) o.em = n; const l = links(bolha); if (l.length) o.lk = l; }
    if (m.editadaEm) o.ed = 1;
    const cit = bolha.querySelector(":scope > .citacao"); if (cit) o.r = { id: m.resposta?.id || "", q: cit.querySelector("strong").textContent, t: cit.querySelector("span").textContent.slice(0, 200) };
  }
  let marcas = new Map(), progFoi = {};
  function rodape() {
    const r = {};
    if (vis("barraBloqueio")) r.bloq = { t: tx("barraBloqueioTxt"), b: vis("barraBloqueioBtn") ? 1 : 0 };
    else if (vis("barraPedido")) r.ped = { t: tx("barraPedidoTit"), s: tx("barraPedidoSub"), r: vis("pedidoRecusar") ? 1 : 0 };
    else if (vis("rodapeConversa")) {
      r.campo = 1;
      if (vis("avisoPedido")) r.aviso = tx("avisoPedidoTx");
      if (vis("barraResposta")) r.resp = { q: tx("respostaQuem"), t: tx("respostaTexto").slice(0, 200) };
      const mini = (id) => { const e = $(id), i = e.querySelector("img"), u = i ? i.src : /url\("([^"]+)"\)/.exec(getComputedStyle(e).backgroundImage)?.[1] || ""; return u.startsWith("blob:") ? miniatura(u) : endereco(u); };
      if (vis("barraCartao")) r.cartao = { q: tx("cartaoTipo"), t: tx("cartaoTitulo"), f: mini("cartaoThumb") };
      if (vis("barraAnexo")) r.anexo = { q: tx("anexoTipo"), t: tx("anexoNome"), f: mini("anexoThumb") };
      if (vis("chipCorretor")) r.cor = Number(tx("chipCorretorN")) || 1;
    }
    return r;
  }
  // A prévia do anexo é um blob: (só existe na página): vai uma cópia pequena.
  const minis = new Map();
  function miniatura(u) {
    if (minis.has(u)) return minis.get(u);
    minis.clear(); minis.set(u, "");
    const i = new Image(); i.onload = () => { try { const k = document.createElement("canvas"), s = 96 / Math.min(i.naturalWidth, i.naturalHeight); k.width = k.height = 96; k.getContext("2d").drawImage(i, (96 - i.naturalWidth * s) / 2, (96 - i.naturalHeight * s) / 2, i.naturalWidth * s, i.naturalHeight * s); minis.set(u, k.toDataURL("image/jpeg", .7)); mudou(); } catch {} };
    i.src = u; return "";
  }
  function montar() {
    const a = c.ativa(); if (!a || !ligada()) return;
    if (conv !== a.id) { conv = a.id; zerar(); doApp = ""; }
    // As mensagens ainda não chegaram: o app está com a cópia dele. Mandar a conversa vazia trocava a tela e trocava de novo (25/12/2026).
    if (c.carregando()) { mudou(300); return; }
    const L = $("msgs").clientWidth; if (L !== larg) { larg = L; cartoes.clear(); enviados.clear(); }
    const linhas = new Map([...$("msgs").querySelectorAll(":scope > .linha-msg")].map((e) => [e.dataset.id, e]));
    const o = { id: conv }, itens = [], ids = []; let dAnt = ""; marcas = c.marcas();
    for (const m of c.mensagens()) {
      if (c.noGrupo(m.id)) continue; // está no álbum da primeira
      const el = linhas.get(m.id); if (!el) continue;
      const dia = c.dia(m); let x;
      try { x = item(m, el, dia, dia !== dAnt); } catch (e) { console.warn("[Conversa do app]", m.id, e); x = { id: m.id, eu: 0, p: 1, dia, h: "", k: "texto", t: "Não foi possível mostrar esta mensagem." }; }
      dAnt = dia; ids.push(m.id);
      const s = JSON.stringify(x); if (enviados.get(m.id) !== s) { enviados.set(m.id, s); itens.push(x); }
    }
    sujas.clear();
    const od = ids.join(); if (od !== ordem) { ordem = od; o.ordem = ids; }
    if (itens.length) o.itens = itens;
    const as = $("topSub").querySelector(".assunto-topo"), p = c.meuPerfil(), fa = $("faixaAtend"), cs = getComputedStyle(document.querySelector(".chat"));
    const status = $("msgs").querySelector(".msgs-status");
    const t = {
      nome: tx("topNome"), foto: a.foto || "", selo: $("topSelo").hasAttribute("hidden") ? 0 : 1, st: tx("topStatus"), sc: $("topStatus").className, tp: as && !as.hidden ? as.textContent.trim() : "", tc: as ? rgb(getComputedStyle(as).color) : 0,
      liga: vis("btnLigar") ? 1 : 0, minha: p.fotoPerfil || "", meu: p.nome || "", prot: c.protege() ? 1 : 0,
      at: vis("faixaAtend") ? { t: fa.textContent.replace(/\s+/g, " ").trim(), c: rgb(getComputedStyle(fa.querySelector(".ponto") || fa).backgroundColor) } : 0,
      fix: vis("faixaFixada") ? tx("fixadaTexto") : "", mais: c.temMais() ? 1 : 0, aviso: ids.length ? "" : status?.textContent || "",
      cripto: $("msgs").querySelector(".aviso-cripto")?.textContent || "", fonte: parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--msg-size")) || 15,
      fundo: document.documentElement.dataset.fundo, fc: rgb(cs.backgroundColor), fg: degrade(cs.backgroundImage) || 0, enter: c.enterEnvia() ? 1 : 0, rod: rodape()
    };
    const campo = $("texto").value;
    if (campo !== doApp) { doApp = campo; t.texto = campo; }
    const ts = JSON.stringify(t); if (ts !== topo) { topo = ts; o.topo = t; if (t.texto !== undefined) topo = JSON.stringify({ ...t, texto: undefined }); }
    if (o.topo || o.ordem || o.itens) manda(o);
    if (t.fundo === "foto") { const f = localStorage.getItem("hf-chat-fundo-foto") || "", v = getComputedStyle(document.documentElement).getPropertyValue("--veu") || ".55"; if (papel !== f + v) { papel = f + v; manda({ papel: f, veu: parseFloat(v) || 0 }); } }
  }

  // ---------- menus, perguntas e avisos desenhados pelo app ----------
  let menuAgora = null, vezMenu = 0;
  /** m: { titulo, nota, reacoes: [{e, eu}], atalhos: [op], secoes: [[titulo, [op]]] } · op: { rotulo, curto, sub, icone, cor, perigo, marcado, acao } */
  function menu(m, id = ++vezMenu) {
    const fns = [], op = (o) => { fns.push(o.acao); return { r: o.rotulo, k: o.curto || "", s: o.sub || "", i: o.icone || "", c: o.cor ? rgb(corDe(o.cor)) : 0, p: o.perigo ? 1 : 0, ...(o.marcado === undefined ? {} : { m: o.marcado ? 1 : 0 }), n: fns.length - 1 }; };
    const j = { menu: id, t: m.titulo || "", g: m.grade || 0, nota: m.nota || "", re: m.reacoes || [], at: (m.atalhos || []).map(op), s: (m.secoes || []).filter(([, l]) => l.length).map(([t, l]) => ({ t: t || "", l: l.map(op) })) };
    menuAgora = { id, fns, reagir: m.reagir }; manda(j);
    return { acrescentar: () => { if (menuAgora?.id === id) menu(m, id); } };
  }
  const corDe = (x) => { const s = document.createElement("i"); s.style.color = x; document.body.appendChild(s); const r = getComputedStyle(s).color; s.remove(); return r; };
  let perg = null, vezPerg = 0;
  const pedir = (o) => new Promise((ok) => { perg?.ok(null); perg = { id: ++vezPerg, ok }; manda({ perg: perg.id, ...o }); });
  const perguntar = (o) => pedir({ t: o.titulo, x: o.texto || "", b: o.ok || "OK", n: o.soOk ? "" : o.cancelar || "Cancelar", p: o.cor === "normal" ? 0 : 1 }).then((r) => r === true);
  const escrever = (o) => pedir({ t: o.titulo, x: "", b: "Salvar", n: "Cancelar", p: 0, campo: o.texto || "", max: o.max || 4000, vazio: o.permiteVazio ? 1 : 0 });
  let avisoFn = null;
  const aviso = (t, fn) => { avisoFn = fn || null; manda({ aviso: String(t ?? ""), b: fn ? "Abrir" : "" }); };
  /** Escolhe fotos, câmera ou arquivo nas telas do app. → [File] ou null */
  const midia = async (o) => { const r = await canal().midia(o); return r?.id ? r.id : null; };

  // ---------- gravação (o app mostra; a página grava, como sempre) ----------
  let tGrav = 0, gravAnt = "";
  function gravacao() {
    const g = c.grav();
    if (g.modo && !tGrav) tGrav = setInterval(gravacao, 90);
    const o = g.modo ? { m: g.modo, t: g.tempo, n: (g.niveis || []).slice(-60).map((v) => String.fromCharCode(48 + Math.round(Math.min(1, v) * 40))).join(""), o: g.ouvindo ? 1 : 0 } : { m: "" };
    const s = JSON.stringify(o); if (s !== gravAnt) { gravAnt = s; manda({ grav: o }); }
    if (!g.modo && tGrav) { clearInterval(tGrav); tGrav = 0; }
  }

  // ---------- figurinhas (as suas ficam neste aparelho, na página) ----------
  let figs = [], emojiFoi = false;
  async function figurinhas() {
    try {
      const f = await c.figurinhas(), secs = []; figs = [];
      const por = (t, l) => { if (l.length) secs.push({ t, l: l.map((it) => { figs.push(it); return { u: it.url.startsWith("data:") ? "" : endereco(it.url), x: it.texto || "" }; }) }); };
      por("Recentes", f.recentes); por("Favoritas", f.favoritas); por("Suas figurinhas", f.minhas); por(f.pacote.nome || "Help Floripa", f.pacote.itens);
      const agora = figs; manda({ figs: secs });
      agora.forEach((it, i) => { if (it.url.startsWith("data:")) manda({ figU: i, d: it.url }); });
    } catch (e) { console.warn(e); aviso("Não deu para abrir as figurinhas agora."); }
  }
  // Copiar (Pix, endereço...) por um botão tocado no app: o navegador recusa sem o toque nele; quem copia é o app.
  try { const cb = navigator.clipboard, w = cb?.writeText?.bind(cb); if (w) cb.writeText = (t) => (noApp() ? Promise.resolve(manda({ copiar: String(t) })) : w(t)); } catch {}

  // ---------- do app ----------
  // Aperta o botão de verdade. Link para fora do site: quem abre é o app (aqui não houve toque, e o navegador poderia recusar a janela).
  function apertar(el) {
    if (!el?.isConnected) { mudou(0); return; }
    const fora = (e) => { const a = e.target.closest?.("a[href]"); if (!a || e.defaultPrevented) return; try { const u = new URL(a.href); if (u.origin !== location.origin) { e.preventDefault(); manda({ abrir: u.href }); } } catch {} };
    addEventListener("click", fora); try { el.click(); } finally { removeEventListener("click", fora); }
  }
  const da = (id) => c.mensagens().find((m) => m.id === String(id));
  window.__hfConversaApp = async (o) => {
    const a = c.ativa(); if (!o || typeof o !== "object") return;
    if (o.acao === "menu") { const m = menuAgora; menuAgora = null; if (m?.id === o.id) { if (o.re) m.reagir?.(String(o.re)); else m.fns[o.n]?.(); } return; }
    if (o.acao === "resposta") { if (perg?.id === o.id) { const p = perg; perg = null; p.ok(o.v ?? null); } return; }
    if (o.acao === "avisoToque") { avisoFn?.(); avisoFn = null; return; }
    if (!a || a.id !== o.conv) return;
    const m = o.m != null ? da(o.m) : null, clica = (id) => $(id).click();
    switch (o.acao) {
      case "tudo": zerar(); papel = ""; montar(); break; // a tela do app foi refeita
      case "texto": doApp = String(o.t || "").slice(0, 4000); if ($("texto").value !== doApp) { $("texto").value = doApp; $("texto").dispatchEvent(new Event("input")); } break;
      case "enviar": doApp = ""; $("texto").value = String(o.t || "").slice(0, 4000); c.enviar(); mudou(0); break;
      case "responder": if (m) c.responder(m); break;
      case "semResposta": clica("cancelarResposta"); break;
      case "semCartao": clica("cancelarCartao"); break;
      case "semAnexo": clica("cancelarAnexo"); break;
      case "reagir": if (m) c.reagir(m, "❤️"); break;
      case "reacoes": if (m) c.verReacoes(m); break;
      case "segurar": if (m) c.menuMensagem(m); break;
      case "cartao": apertar(cartoes.get(m?.id)?.clic[o.n]); break;
      case "editada": if (m) c.verEdicoes(m); break;
      case "figurinha": if (m) c.figurinha(m); break;
      case "medir": if (m) document.querySelector(`#msgs .linha-msg[data-id="${CSS.escape(m.id)}"] .hf-audio`)?.dispatchEvent(new Event("hf:medir")); break;
      case "ouviu": if (m) c.ouviu(m); break;
      case "arquivo": if (m) { const x = c.local(m.id); if (x) { const f = new FileReader(); f.onload = () => manda({ arq: m.id, d: String(f.result || "") }); f.readAsDataURL(x.blob); } else manda({ arq: m.id, d: String(m.arquivoUrl || "") }); } break;
      case "envio": if (m?._envio) { if (m._envio.erro && m._envio.tentar) m._envio.tentar(); else m._envio.cancelar(); } break;
      case "visto": if (m) { if (m._envio?.erro) (m._envio.tentar || m._envio.cancelar)(); else c.dados(m); } break;
      case "emojis": manda({ emo: c.emojis(), ...(emojiFoi ? {} : { cats: c.catsEmoji() }) }); emojiFoi = true; break;
      case "buscarEmoji": manda({ emoB: c.buscarEmoji(String(o.t || "").slice(0, 40)), t: String(o.t || "") }); break;
      case "tonsEmoji": manda({ emoT: c.tons(String(o.e || "").slice(0, 32)), e: String(o.e || "") }); break;
      case "tomEmoji": c.guardarTom(String(o.e || "").slice(0, 32), Number(o.n) || 0); emojiFoi = false; break;
      case "viu": if (a?.id === o.conv) c.viu(Number(o.em) || 0); break;
      case "usouEmoji": c.usouEmoji(String(o.e || "").slice(0, 32)); break;
      case "irPara": if (o.alvo) c.irPara(String(o.alvo)); break;
      case "anteriores": if (c.temMais()) c.anteriores(); break;
      case "link": c.link(String(o.u || "")); break;
      case "perfil": c.perfil(); break;
      case "previa": c.previa(); break;
      case "opcoes": c.opcoes(); break;
      case "anexar": c.anexar(); break;
      case "figurinhas": figurinhas(); break;
      case "mandarFig": if (figs[o.n]) c.mandarFig(figs[o.n]); break;
      case "menuFig": if (figs[o.n]) c.menuFig(figs[o.n]); break;
      case "criarFig": c.criarFig(); break;
      case "ligar": c.ligar(o.modo === "video" ? "video" : "audio"); break;
      case "atendimento": c.atendimento(); break;
      case "desafixar": c.desafixar(); break;
      case "fixada": c.fixada(); break;
      case "corrigir": clica("chipCorretor"); break;
      case "semCorrigir": clica("chipCorretorX"); break;
      case "desbloquear": clica("barraBloqueioBtn"); break;
      case "pedido": clica({ aceitar: "pedidoAceitar", recusar: "pedidoRecusar", bloquear: "pedidoBloquear" }[o.v] || "pedidoAceitar"); break;
      case "gravar": c.gravar(String(o.v)); gravacao(); break;
      case "voltar": c.voltar(); break;
    }
  };
  return { progresso: (id, p) => { const x = Math.round(p * 100); if (noApp() && x !== progFoi[id]) { progFoi = { [id]: x }; manda({ prog: id, p: x }); } }, noApp, cobre, ligada, buscar: () => manda({ buscar: 1 }), menu, perguntar, escrever, aviso, midia, gravacao, mudou, rolar: (id) => manda({ rolar: id }), abriu: () => { conv = ""; mudou(0); }, focar: () => manda({ focar: 1 }), foto: (id) => manda({ foto: id }) };
}
