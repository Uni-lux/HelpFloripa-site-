// O editor do Flash desenhado pelo app do Android (FlashPlugin.java / EditorFlash.java, 26/12/2026, pedido do dono: "deixe o flash nativo também").
// O app mostra a foto, as figurinhas, o texto, o pincel e os filtros e cuida dos dedos e do teclado; o criador da página (stories.js) continua sendo o
// único que sabe as regras (limites, menções, público, rascunho) e quem desenha a imagem que vai ser publicada. Um modelo só.
//   página → app: receber({ m }) com o que mudou: e (estado), foto, itens, im (figurinhas desenhadas aqui), ca (enquete, perguntas...: retrato.js), tr (pincel)
//   app → página: top.__hfFlashDoApp({ acao, ... })
// Os painéis (figurinhas, menções, quem vê...) abrem na página, transparente, com o editor do app parado atrás ("vidro", como nas telas-nativas.js).
import { esperaPronta } from "./criar-nativo.js?v=2";
import { retratar } from "./retrato.js?v=7";
import { camadasAbertas } from "./deslizar-flash.js?v=22";

const plugin = () => {
  try {
    const c = window.top.Capacitor || window.Capacitor;
    if (!c?.isNativePlatform?.() || (c.isPluginAvailable && !c.isPluginAvailable("EditorFlash"))) return null;
    return c.Plugins?.EditorFlash || null;
  } catch { return null; }
};
let desistiu = false; // o app não conseguiu abrir o editor dele: fica o da página
export const flashPronto = () => !desistiu && !!plugin();

const ESTILO = `html.flash-app,html.flash-app body{background:transparent!important}html.flash-app{color-scheme:normal!important}
html.flash-app body>:not(.flash-criar):not([data-fl-cima]):not(:has(iframe)):not(iframe){opacity:0!important;pointer-events:none!important;transition:none!important}`;
const n3 = (x) => Math.round(x * 10000) / 10000;

export function ligarFlashNativo(c) {
  const P = plugin(), { fundo, palco, b } = c, docs = [document]; if (!P) return null;
  try { if (window.top !== window) docs.push(window.top.document); } catch {}
  let vivo = true, aberto = false, vidro = false, marcado = 0, W = 0;
  fundo.classList.add("no-app"); document.activeElement?.blur?.();
  const antes = new Set(camadasAbertas().filter((x) => !fundo.contains(x)));

  // ---------- o que o app desenha ----------
  let vez = 0, estado = "", fotoFoi = null, itensFoi = "", tracosFoi = "", tiraFoi = "", ids = new WeakMap(), feitos = new Map(), imgs = new WeakMap(), minis = new Map();
  const idDe = (t) => { let i = ids.get(t); if (!i) ids.set(t, i = "f" + ++vez); return i; };
  const porId = (i) => c.textos.find((t) => ids.get(t) === i) || null;
  const marcaImg = (im) => { let i = imgs.get(im); if (!i) imgs.set(im, i = ++vez); return i; };
  const reduzida = (im, max, q) => { const w = im.naturalWidth || im.width, h = im.naturalHeight || im.height, k = Math.min(1, max / Math.max(w, h)), x = document.createElement("canvas"); x.width = Math.max(1, Math.round(w * k)); x.height = Math.max(1, Math.round(h * k)); x.getContext("2d").drawImage(im, 0, 0, x.width, x.height); return x.toDataURL("image/jpeg", q); };
  // Miniatura das fotos da fileira (endereço blob: só existe na página).
  function mini(src) {
    if (!src || src.startsWith("data:")) return src || ""; const m = minis.get(src); if (m !== undefined) return m;
    minis.set(src, ""); const im = new Image(); im.onload = () => { minis.set(src, reduzida(im, 160, 0.7)); mudou(); }; im.src = src; return "";
  }
  function tira() {
    if (c.tira.hidden) return null; const f = [...c.tira.querySelectorAll(".fl-mini")];
    return { m: f.map((x) => { const u = /url\("(.+)"\)/.exec(x.style.backgroundImage)?.[1] || ""; return x.classList.contains("fl-mais") ? { mais: 1 } : { u: mini(u), on: x.classList.contains("on") ? 1 : 0, x: x.querySelector(".fl-x") ? 1 : 0, t: x.querySelector(".fl-t")?.textContent || "" }; }),
      c: [...c.tira.querySelectorAll(".fl-chip")].map((x) => ({ t: x.textContent, on: x.classList.contains("on") ? 1 : 0 })) };
  }
  function item(t, fixo) {
    const i = idDe(t), card = c.interativa(t) || t.lk, { el, x, y, rot, k, _area, _arrobas, img, lugar, ...resto } = t;
    const chave = JSON.stringify([resto, W, img ? marcaImg(img) : 0, t.ct ? Math.floor(Date.now() / 1000) : 0]);
    let f = feitos.get(i); const o = {};
    if (!f || f.chave !== chave) {
      if (card) {
        const antesT = el.style.transform; el.style.transform = "none"; const r = retratar(el, { rico: true }); el.style.transform = antesT; if (!r) return null;
        f = { chave, card: 1, v: ++vez, w: r.w / W, h: r.h / W }; o.ca = { w: r.w, h: r.h, l: r.l };
      } else { const r = c.recorteDaFig(t, Math.min(1080, Math.round(W * Math.max(1, devicePixelRatio || 1)))); f = { chave, card: 0, v: ++vez, w: r.w, h: r.h, tw: r.tw, th: r.th }; o.im = r.url; }
      feitos.set(i, f);
    }
    const esc = c.escalavel(t), [mn, mx] = esc ? c.LIMITE_K : c.LIMITE_TAM(t), agora = esc ? k || 1 : t.tam, tipo = fixo ? "or" : card ? (t.lk ? "lk" : "in") : t.fig ? "fig" : t.ft ? "ft" : t.emoji ? "em" : "tx";
    return { ...o, d: { i, tp: tipo, v: f.v, c: f.card, x: n3(x), y: n3(y), r: rot || 0, k: esc ? k || 1 : 1, w: n3(f.w), h: n3(f.h), ...(f.tw ? { tw: n3(f.tw), th: n3(f.th) } : {}), mn: n3(mn / agora), mx: n3(mx / agora), g: c.giraEsse(t) ? 1 : 0, ...(t.fig && (t.oculta || t.soLista) ? { a: 0.45 } : {}),
      ...(tipo === "tx" ? { tx: { t: t.texto, l: t.letra, c: t.cor, f: t.destaque ? 1 : t.vidro ? 2 : 0, a: t.alinha || "center", s: t.tam } } : {}) } };
  }
  function montar() {
    if (!vivo || !aberto || !W || (c.enviando && c.lote.length > 1 && estado)) { if (vivo && aberto && c.enviando) manda({ e2: { pub: [b.publicar.textContent, 0, 1] } }); return; }
    const m = {}, comFoto = c.modo === "foto" && !!c.img && !!c.foto, video = c.modo === "foto" && !!c.video, txt = c.modo === "texto", rasc = b.rasc();
    fundo.classList.toggle("video-app", video);
    if (comFoto && fotoFoi !== c.img) { fotoFoi = c.img; m.foto = { u: reduzida(c.img, 1440, 0.86), w: c.img.naturalWidth, h: c.img.naturalHeight }; }
    const e = JSON.stringify({ modo: c.modo, com: comFoto ? "foto" : video ? "video" : "", fixa: c.fixa ? 1 : 0, pos: [n3(c.z), ...c.pos.map(n3)], filtro: c.filtro, fundo: c.FUNDOS[c.fundoI], corT: c.corTexto(c.fundoI), letra: c.letraI, txt: c.area.value, leg: c.legenda.value,
      pub: [b.publicar.textContent, b.publicar.disabled ? 0 : 1, c.enviando ? 1 : 0], quem: [b.quem.textContent.trim(), b.quem.classList.contains("amigos") ? 1 : 0, b.quem.getAttribute("aria-label")], hist: c.hist, arr: Number(b.arroba.textContent.replace(/\D/g, "")) || 0, selo: palco.querySelector(".flash-repost-selo")?.textContent || "",
      rasc: rasc && !rasc.hidden ? rasc.textContent : "", salvar: c.temConteudo ? 1 : 0, tira: tira() });
    if (e !== estado) { estado = e; m.e = JSON.parse(e); }
    const l = [], im = {}, ca = {};
    if (comFoto || txt) for (const [lista, fixo] of [[c.doOriginal, true], [c.textos, false]]) for (const t of lista) { if (!t.el?.isConnected) continue; const r = item(t, fixo); if (!r) continue; l.push(r.d); if (r.im) im[r.d.i] = r.im; if (r.ca) ca[r.d.i] = r.ca; }
    for (const i of feitos.keys()) if (!l.some((x) => x.i === i)) feitos.delete(i);
    const li = JSON.stringify(l); if (li !== itensFoi) { itensFoi = li; m.itens = l; }
    if (Object.keys(im).length) m.im = im; if (Object.keys(ca).length) m.ca = ca;
    const tr = JSON.stringify(c.tracos.map((t) => [t.modo, t.cor, n3(t.larg), t.pts.length, t.pts[0], t.pts.at(-1)]));
    if (tr !== tracosFoi) { tracosFoi = tr; m.tr = c.tracos.map((t) => ({ m: t.modo, c: t.cor, l: t.larg, p: t.pts.flatMap(([x, y]) => [n3(x), n3(y)]) })); }
    if (Object.keys(m).length) manda(m);
  }
  const manda = (m) => { P.receber({ m }).catch(() => {}); };
  const mudou = (t = 24) => { if (marcado || !vivo) return; marcado = setTimeout(() => { marcado = 0; try { montar(); } catch (e) { console.warn("[Flash do app]", e); } obs.takeRecords(); }, t); };

  // ---------- painel da página por cima do editor ----------
  const deCima = () => { const l = camadasAbertas(); for (const x of antes) if (!l.includes(x)) antes.delete(x); return l.filter((x) => x !== fundo && !antes.has(x) && !fundo.contains(x)); };
  const painel = () => !!palco.querySelector(":scope > .flash-figs, :scope > .flash-edtxt, :scope > .flash-pincel") || deCima().length > 0;
  function conferir() {
    if (!vivo) return;
    const cima = new Set(deCima().map((x) => { while (x.parentElement && x.parentElement !== document.body) x = x.parentElement; return x; }));
    for (const x of document.body.children) if (cima.has(x) !== x.hasAttribute("data-fl-cima")) x.toggleAttribute("data-fl-cima", cima.has(x));
    if (!aberto) return; const sim = painel(); if (sim === vidro) return; vidro = sim;
    if (sim) fundo.classList.add("transp");
    P.vidro({ sim }).then(() => { if (!sim) setTimeout(() => { if (!vidro) fundo.classList.remove("transp"); }, 60); }, () => {});
  }
  const obs = new MutationObserver(() => { conferir(); mudou(); });
  obs.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["class", "hidden", "style", "disabled", "aria-label", "open"] });

  // ---------- o que a pessoa faz no app ----------
  let pediu = -9999;
  const engolir = (e) => { if (e.isTrusted && performance.now() - pediu < 700 && Math.abs(e.clientX - innerWidth / 2) < 8 && Math.abs(e.clientY - innerHeight / 2) < 8) { e.preventDefault(); e.stopImmediatePropagation(); } };
  addEventListener("click", engolir, true); // o toque sem efeito que o app dá antes de abrir a galeria (só ele)
  const comGesto = async () => { for (let i = 0; i < 12 && navigator.userActivation?.isActive === false; i++) await new Promise((r) => setTimeout(r, 25)); };
  const escrever = (campo, t) => { campo.value = String(t ?? "").slice(0, campo.maxLength > 0 ? campo.maxLength : 400); campo.dispatchEvent(new Event("input", { bubbles: true })); };
  let pessoas = [], vezSug = 0;
  const num = (x, d = 0) => (Number.isFinite(x) ? x : d), un = (x) => Math.min(1, Math.max(0, num(x, 0.5)));
  const doApp = async (o) => {
    if (!vivo || !o || typeof o !== "object" || (c.enviando && o.acao !== "medidas")) return;
    const t = o.i ? porId(o.i) : null;
    switch (o.acao) {
      case "medidas": {
        if (!(o.w > 50) || !(o.h > 50)) return; W = o.w;
        palco.style.cssText += `;left:${o.x}px;top:${o.y}px;width:${o.w}px;height:${o.h}px;`; c.redimensionou(); feitos.clear(); itensFoi = ""; return mudou(0);
      }
      case "foto": if (c.img && !c.fixa) c.foto_(num(o.z, 1), num(o.x), num(o.y)); break;
      case "mexeu": if (t) c.mexeu(t, { x: un(o.x), y: un(o.y), ...(o.f > 0 ? { f: o.f } : {}), ...(Number.isFinite(o.r) ? { r: o.r } : {}) }); break;
      case "tocar": if (t) c.tocar(t); break;
      case "apagar": if (t) c.apagar(t); break;
      case "texto": {
        if (o.i && !t) break; const cor = c.CORES.includes(o.c) ? o.c : "#ffffff", s = Math.min(0.3, Math.max(0.03, num(o.s, 0.075)));
        c.concluirTexto(t, { x: 0.5, y: 0.42, ...(t || {}), tam: s, letra: c.LETRAS[o.l] ? o.l : 0, cor, destaque: o.f === 1, vidro: o.f === 2, alinha: ["left", "right"].includes(o.a) ? o.a : "center" }, String(o.t || "").slice(0, 120)); break;
      }
      case "escreveu": escrever(c.area, o.t); break;
      case "legenda": escrever(c.legenda, o.t); break;
      case "traco": if (Array.isArray(o.p) && o.p.length >= 2 && ["caneta", "marcador", "neon", "borracha"].includes(o.m)) { const pts = []; for (let i = 0; i + 1 < o.p.length && pts.length < 900; i += 2) pts.push([num(o.p[i]), num(o.p[i + 1])]); c.traco({ modo: o.m, cor: c.CORES.includes(o.c) ? o.c : "#ffffff", larg: Math.min(0.06, Math.max(0.006, num(o.l, 0.016))), pts }); } break;
      case "tirarTraco": c.tirarTraco(); break;
      case "filtro": if (c.FILTROS[o.n]) c.escolherFiltro(c.FILTROS[o.n]); break;
      case "semFiltro": { const espera = async () => { for (let i = 0; i < 60 && !c.filtrada(); i++) await new Promise((r) => setTimeout(r, 80)); return c.filtrada(); }; const x = await espera(); if (x && c.filtro === o.n) manda({ fp: { n: o.n, u: reduzida(x, 1100, 0.85) } }); return; }
      case "desfazer": c.desfazer(); break;
      case "refazer": c.refazer(); break;
      case "mini": { const x = c.tira.querySelectorAll(".fl-mini")[o.n]; if (!x) break; if (x.classList.contains("fl-mais")) await comGesto(); (o.x ? x.querySelector(".fl-x") : x)?.click(); break; }
      case "chip": c.tira.querySelectorAll(".fl-chip")[o.n]?.click(); break;
      case "arroba": {
        const n = ++vezSug, q = String(o.q || "").toLowerCase().slice(0, 20), l = await c.sugerirPessoas(q).catch(() => []); if (n !== vezSug || !vivo) return; pessoas = l;
        manda({ sug: { q, l: l.map((p) => ({ n: String(p.nickname), m: String(p.nome || ""), f: /^(https:|data:image)/.test(p.fotoPerfil || "") ? p.fotoPerfil : "" })) } }); return;
      }
      case "mencionar": { const p = pessoas.find((x) => x.nickname === o.n); manda({ usar: { n: o.n, ok: p && (await c.mencionar(p)) ? 1 : 0 } }); break; }
      case "botao": {
        pediu = performance.now(); const x = o.b === "rasc" ? b.rasc() : Object.hasOwn(b, o.b) ? b[o.b] : null; if (!x?.click) break;
        if (["trocar", "galeria", "camera"].includes(o.b)) await comGesto();
        x.click(); break;
      }
    }
    conferir(); mudou(0);
  };

  const soltar = () => {
    vivo = false; clearTimeout(marcado); obs.disconnect(); removeEventListener("click", engolir, true); try { if (window.top.__hfFlashDoApp === doApp) delete window.top.__hfFlashDoApp; } catch {}
    delete window.__hfFlashAviso; for (const d of docs) d.documentElement.classList.remove("flash-app"); for (const x of document.querySelectorAll("[data-fl-cima]")) x.removeAttribute("data-fl-cima");
  };
  const falhou = (e) => { if (!vivo) return; console.warn("[Flash do app]", e); desistiu = true; esperaPronta(); soltar(); P.fechar().catch(() => {}); fundo.classList.remove("no-app", "transp", "video-app"); palco.style.left = palco.style.top = palco.style.width = palco.style.height = ""; c.redimensionou(); if (c.modo === "texto") c.area.focus(); };
  (async () => {
    try {
      window.top.__hfFlashDoApp = doApp; window.__hfFlashAviso = (t) => { if (!vivo || !aberto || vidro) return false; manda({ aviso: String(t) }); return true; };
      const r = await Promise.race([P.abrir({ filtros: c.FILTROS.map((f) => f.nome), letras: c.LETRAS.map((x) => x.nome), cores: c.CORES }), new Promise((_, no) => setTimeout(() => no(new Error("demorou")), 4000))]);
      if (!vivo) { P.fechar().catch(() => {}); return; } if (!r?.ok) throw new Error("recusou");
      for (const d of docs) { if (!d.getElementById("hfFlashApp")) { const e = d.createElement("style"); e.id = "hfFlashApp"; e.textContent = ESTILO; d.head.appendChild(e); } d.documentElement.classList.add("flash-app"); }
      aberto = true; conferir(); mudou(0);
    } catch (e) { falhou(e); }
  })();
  return { mudou, fechar() { if (!vivo) return; soltar(); P.fechar().catch(() => {}); } };
}
