// Uma página da rede desenhada pelo app do Android (TelaRetrato.java, 25/12/2026; o Perfil e as Configurações). A página continua sendo quem lê, grava e
// monta tudo; daqui sai o desenho dela em blocos (retrato.js) e o app rola, toca, segura e puxa com as peças dele, por cima da página.
// Um modelo só: o que muda na página muda no app sem versão nova.
//   página → app: casca().telaApp.manda({ tela, w, fundo, topo, ordem, b }) só com o que mudou; menu, pergunta, aviso, rolar, topo, fim.
//   app → página: window.__hfTelaDoApp({ acao: "toque" | "segurar" | "puxar" | "menu" | "resposta" | "aviso", ... }) (telas-nativas.js, na casca).
// Janela, folha ou visor aberto na página: a tela do app sai da frente e volta quando fecha.
import { retratar, rgb, n1, quemSegura } from "./retrato.js?v=9";
import { camadaAberta, camadaSolta, ladosDeCima, irParaOLado } from "./deslizar-flash.js?v=32";
import { casca } from "./quadro-rede.js?v=7";

/** op: { nome (ou () => nome: duas telas na mesma página, cada uma com o desenho dela), topo() → elemento fixo de cima (ou lista deles, um embaixo do outro), blocos() → elementos na ordem da página, pronta(), atualizar(),
 *  flut() → elementos soltos por cima (o "+", pílulas), avisaTroca: true = quem chama ir() ao trocar de aba é a página, guardado(el) = saiu da página mas pode voltar (aba guardada): o desenho fica,
 *  some: true = o de cima some ao descer e volta ao subir, segue: true = a página acompanha a rolagem } */
export function ligarTelaNativa(op) {
  const canal = () => { try { const c = casca(); return (c?.telaAppDe ? c.telaAppDe(window) : c?.telaApp) || null; } catch { return null; } };
  if (!canal()) return null;
  // O app só aceita nomes de a a z: "reclOutra" e "como-ordenamos" eram jogados fora e a tela pedida não existia (02/01/2027).
  const nome = () => String(typeof op.nome === "function" ? op.nome() : op.nome).toLowerCase().replace(/[^a-z]/g, "").slice(0, 20);
  const cobre = () => { try { return !!canal()?.cobre(nome()); } catch { return false; } };
  const manda = (o) => { try { canal()?.manda({ tela: nome(), ...o }); } catch (e) { console.warn("[Tela do app]", e); } };

  // ---------- desenho ----------
  let ids = new WeakMap(), vez = 0, feitos = new Map(), sujos = new Set(), ordem = "", topo = "", cliqueTopo = [], fundo = "", larg = 0, marcado = 0, soltos = "", cliqueFlut = {}, lados = "", noApp = new Set(), faltaEntrar = false;
  const id = (el) => { let i = ids.get(el); if (!i) ids.set(el, i = "b" + ++vez); return i; };
  const zerar = () => { feitos = new Map(); sujos = new Set(); noApp = new Set(); ordem = topo = fundo = soltos = lados = ""; };
  // Duas telas na mesma página (Diário e Explorar): o que cada uma já tem no app fica guardado enquanto a outra aparece.
  let naTela = nome(); const outras = new Map();
  function trocarTela() {
    const n = nome(); if (n === naTela) return;
    outras.set(naTela, { feitos, sujos, ordem, topo, cliqueTopo, fundo, soltos, cliqueFlut, lados, noApp }); zerar(); cliqueTopo = []; cliqueFlut = {}; naTela = n;
    const g = outras.get(n); outras.delete(n); if (g) ({ feitos, sujos, ordem, topo, cliqueTopo, fundo, soltos, cliqueFlut, lados, noApp } = g);
  }
  const novo = () => (canal()?.v?.() || 1) >= 4, desenhar = (el) => retratar(el, { rico: true, monte: novo() });
  const mudou = (t = 50) => { if (marcado || !canal()?.ligada()) return; marcado = setTimeout(() => { marcado = 0; try { montar(); } catch (e) { console.warn("[Tela do app]", e); } }, t); };
  function montar(ir = null) {
    if (!canal()?.ligada() || !op.pronta() || !innerWidth) return;
    // Página ainda escondida (o login está sendo conferido): o desenho saía vazio e ficava no app só o título, com o resto preto (print do dono, 02/01/2027).
    if (getComputedStyle(document.documentElement).visibility === "hidden") { mudou(60); return; }
    if (canal().andando()) { mudou(200); return; } // no deslize a casca esconde o topo da página (usa uma cópia): o desenho sairia sem ele
    if (larg !== innerWidth) { larg = innerWidth; zerar(); outras.clear(); }
    trocarTela();
    // O que está longe da vista fica para a próxima vez se este desenho já demorou: a tela muda na hora e o resto entra em seguida.
    const m = {}, b = {}, vivos = new Set(), linhas = [], y0 = scrollY, t0 = performance.now(), longeDe = (ir ?? y0) + innerHeight * 1.4, voltaram = [], fica = new Set(); let resto = false;
    const cor = fundoDaPagina(); if (cor !== fundo) { fundo = cor; m.fundo = cor; m.escuro = document.documentElement.dataset.theme === "dark"; }
    const h = op.topo?.();
    if (h) { const r = Array.isArray(h) ? emPilha(h) : desenhar(h), t = JSON.stringify([r?.w, r?.h, r?.l]); cliqueTopo = r?.clic || []; if (r && t !== topo) { topo = t; m.topo = { w: r.w, h: r.h, l: r.l }; } }
    for (const el of op.blocos()) {
      const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue;
      const i = id(el);
      let f = feitos.get(i); const depois = r.top + y0 > longeDe && performance.now() - t0 > 24;
      if (!f && depois) { resto = true; break; }
      vivos.add(i);
      if (f && !noApp.has(i)) { b[i] = { w: f.w, h: f.h, l: f.l }; voltaram.push(i); } // aba que voltou: o desenho já estava pronto
      if (f && depois && sujos.has(i)) { fica.add(i); resto = true; }
      else if (!f || sujos.has(i) || Math.abs(f.w - r.width) > .5 || Math.abs(f.h - r.height) > .5) {
        const n = desenhar(el); if (!n) continue;
        const t = JSON.stringify(n.l); if (!f || f.t !== t || f.w !== n.w || f.h !== n.h) b[i] = { w: n.w, h: n.h, l: n.l };
        feitos.set(i, f = { w: n.w, h: n.h, t, l: n.l, clic: n.clic, dup: n.dup, tril: n.tril, mon: n.mon, el });
      }
      const y = n1(r.top + y0), x = n1(r.left), u = linhas.at(-1);
      if (u && y < u[0] + u[1] - 2) { u[2].push([x, n1(y - u[0]), i]); u[1] = Math.max(u[1], n1(y - u[0] + r.height)); } else linhas.push([y, n1(r.height), [[x, 0, i]]]);
    }
    if (!resto) for (const [i, f] of feitos) if (!vivos.has(i) && !op.guardado?.(f.el)) feitos.delete(i);
    sujos = fica;
    const o = JSON.stringify(linhas); if (o !== ordem) { ordem = o; m.ordem = linhas; noApp = vivos; }
    if (resto) mudou(16);
    // Pode ter mudado enquanto estava guardada (nome, foto): confere depois, sem segurar a troca.
    if (voltaram.length) setTimeout(() => { voltaram.forEach((i) => sujos.add(i)); mudou(); }, 600);
    if (novo()) {
      const q = ladosDeCima(), topoCorpo = q?.corpo ? q.corpo.getBoundingClientRect().top + y0 - 1 : 0, l = q ? { e: q.esq, d: q.dir, n: Math.max(0, linhas.findIndex((x) => x[0] >= topoCorpo)) } : { e: "", d: "", n: 0 }, t = JSON.stringify(l);
      if (t !== lados) { lados = t; m.lados = l; }
    }
    if (ir !== null) { m.ir = n1(ir); if (faltaEntrar) { m.entrou = 1; faltaEntrar = false; } }
    if (Object.keys(b).length) m.b = b;
    if (op.flut) {
      const f = [], c = {}; for (const el of op.flut()) { const r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1 || r.bottom <= 0 || r.top >= innerHeight) continue; const n = desenhar(el), k = id(el); if (n) { f.push({ id: k, x: n1(r.left), y: n1(r.top), w: n.w, h: n.h, l: n.l }); c[k] = n.clic; } }
      const t = JSON.stringify(f); cliqueFlut = c; if (t !== soltos) { soltos = t; m.flut = f; }
    }
    if (Object.keys(m).length) { if (op.some) m.some = 1; if (op.segue) m.segue = 1; m.w = innerWidth; m.fim = Math.ceil(document.documentElement.scrollHeight); manda(m); }
    canal()?.conferir();
  }
  // Vários de cima (o topo e as abas): um desenho só, um embaixo do outro.
  function emPilha(els) {
    const l = [], clic = []; let w = 0, h = 0;
    for (const el of els) { const r = el && el.offsetHeight ? desenhar(el) : null; if (!r) continue; for (const x of r.l) { if (typeof x[2] === "number") x[2] = n1(x[2] + h); if (x[0] === "b") x[6] += clic.length; l.push(x); } clic.push(...r.clic); w = Math.max(w, r.w); h = n1(h + r.h); }
    return { w, h, l, clic };
  }
  const fundoDaPagina = () => { if (document.documentElement.classList.contains("app-vidro") && fundo) return fundo; // janela por cima da tela do app: o fundo está transparente
    for (const e of [document.body, document.documentElement]) { const c = rgb(getComputedStyle(e).backgroundColor); if (c >>> 24) return c; } return 0xff000000 | 0; };

  const sujar = (alvo) => { const e = alvo?.nodeType === 1 ? alvo : alvo?.parentElement; if (!e) return; for (let x = e; x && x !== document.body; x = x.parentElement) { const i = ids.get(x); if (i) { sujos.add(i); for (const g of outras.values()) g.sujos.add(i); break; } } };
  // Janela que entra aparecendo aos poucos ainda é invisível quando a página muda: sem conferir de novo no fim da animação, ela ficava atrás da tela do app
  // até outra coisa mudar (a prévia ao segurar uma publicação levou 4 s: vídeo do dono, 27/12/2026).
  for (const t of ["animationstart", "animationend", "transitionend"]) document.addEventListener(t, (e) => { if (e.target instanceof Element && e.target.closest("[aria-modal='true'], .folha")) canal()?.conferir(); }, true);
  new MutationObserver((ms) => { for (const m of ms) sujar(m.target); canal()?.conferir(); mudou(); }).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ["class", "hidden", "style", "src", "poster", "aria-selected", "aria-pressed", "open", "disabled"] });
  addEventListener("load", (e) => { if (e.target?.localName === "img") { sujar(e.target); mudou(); } }, true); // a foto que chegou pode mudar o tamanho
  // Chave que mudou (sem atributo novo) e animação que terminou: o desenho certo é o do fim.
  for (const t of ["change", "transitionend"]) addEventListener(t, (e) => { sujar(e.target); mudou(t === "change" ? 260 : 60); }, true);
  addEventListener("resize", () => mudou());
  document.fonts?.ready.then(() => { zerar(); outras.clear(); mudou(); });
  new MutationObserver(() => { zerar(); outras.clear(); mudou(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  addEventListener("hf:aba-de-novo", () => { if (cobre()) manda({ topoJa: 1 }); });

  // A página rolou sozinha (ex.: tocar em "publicações"): o app acompanha. Rolagem pedida pelo app não volta para ele.
  let doApp = 0, rolou = 0;
  addEventListener("scroll", () => { if (!cobre() || Date.now() < doApp) return; clearTimeout(rolou); rolou = setTimeout(() => { if (cobre()) manda({ rolar: n1(scrollY) }); }, 90); }, { passive: true });
  const juntoDoApp = (y) => { if (!Number.isFinite(y)) return; doApp = Date.now() + 250; scrollTo({ top: Math.max(0, y), behavior: "instant" }); };

  // A cada toque o app dá também um toque de verdade, sem efeito, no meio desta página (TelasPlugin.gesto: libera a galeria e o som). Ele não pode apertar
  // nada: em 25/12/2026, no Meu diário, "Conexões" abria o perfil de quem estava no meio da lista. Vale também para a janela que o toque acabou de abrir.
  let pediu = -9999;
  // Folga de 40 px: o Android puxa o toque para o botão mais perto (chegava a 11 px do meio e abria um negócio por trás do Meu diário: o voltar "não funcionava").
  const noMeio = (e) => Math.abs(e.clientX - innerWidth / 2) < 40 && Math.abs(e.clientY - innerHeight / 2) < 40;
  addEventListener("click", (e) => {
    if (!e.isTrusted || e.target?.closest?.("#barraRede")) return;
    const raiz = document.documentElement.classList; if ((raiz.contains("app-cobre") && !raiz.contains("app-vidro")) || (performance.now() - pediu < 700 && e.detail && noMeio(e))) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);

  // ---------- menus, perguntas e avisos do app ----------
  let menuAgora = null, vezMenu = 0, perg = null, avisoFn = null;
  // Abrir a galeria pede um toque de verdade na página: o app dá um toque sem efeito antes (TelasPlugin.gesto) e aqui se espera ele chegar.
  const comGesto = async () => { for (let i = 0; i < 12; i++) { if (navigator.userActivation?.isActive !== false) return true; await new Promise((r) => setTimeout(r, 25)); } return false; };
  window.__hfTelaApp = {
    cobre,
    menu(titulo, ops, nota = "") {
      const l = ops.filter(Boolean); menuAgora = { id: ++vezMenu, l, titulo, nota };
      manda({ menu: vezMenu, t: titulo, nota, s: [{ t: "", l: l.map((o, n) => ({ n, r: o.rotulo, s: o.sub || "", p: o.perigo ? 1 : 0, ...("marcado" in o ? { m: o.marcado ? 1 : 0 } : { i: o.icone || "" }) })) }], ic: icones(l) });
    },
    perguntar: (o) => new Promise((ok) => { perg?.ok(false); perg = { id: ++vezMenu, ok }; manda({ perg: vezMenu, t: o.titulo, x: o.texto || "", b: o.ok || "OK", n: o.soOk ? "" : o.cancelar || "Cancelar", p: o.cor === "normal" ? 0 : 1 }); }),
    aviso(t, fn, rotulo = "Abrir") { avisoFn = fn || null; manda({ aviso: String(t ?? ""), b: fn ? rotulo : "" }); }
  };
  // Os ícones do menu vêm do próprio HTML (o app não precisa ter o desenho).
  function icones(l) { const r = {}; for (const o of l) { const k = o.icone; if (!k || r[k] || !document.getElementById("i-" + k)) continue; const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.setAttribute("class", "i"); s.innerHTML = `<use href="#i-${k}"/>`; s.style.cssText = "position:fixed;left:0;top:0;width:24px;height:24px;visibility:visible"; const cx = document.createElement("div"); cx.style.cssText = "position:fixed;left:-99px;top:0;width:24px;height:24px"; cx.appendChild(s); document.documentElement.appendChild(cx); const d = retratar(cx, { rico: true }); cx.remove(); const p = d?.l.find((x) => x[0] === "p"); if (p) r[k] = [p[5], p[6], p[7].map((q) => [q[0], q[1] ? 1 : 0, q[2] ? 1 : 0, q[3]])]; } return r; }

  // ---------- o que a pessoa faz na tela do app ----------
  const externo = (a) => { try { const u = new URL(a.href, location.href); return u.origin !== location.origin && /^(https?|tel|mailto):$/.test(u.protocol) ? u.href : ""; } catch { return ""; } };
  function apertar(el, fx, fy) {
    const a = el.closest("a[href]"), fora = a && externo(a);
    const fim = (e) => { if (!e.defaultPrevented && fora) { e.preventDefault(); manda({ abrir: fora }); } }; // site de fora, telefone, e-mail: o celular abre
    window.addEventListener("click", fim, { once: true });
    if (!el.closest(".pf-avatar-wrap")) document.body.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true })); // fecha o que fecha "tocando fora"
    // No mesmo ponto em que o dedo tocou lá (fatia da pizza, foto da grade).
    const r = el.getBoundingClientRect(), noPonto = Number.isFinite(fx) && Number.isFinite(fy), x = r.left + r.width * (noPonto ? fx : .5), y = r.top + r.height * (noPonto ? fy : .5);
    let alvo = el; if (noPonto && el.matches(".md-grade, .md-mosaico")) alvo = [...el.querySelectorAll(".md-cel")].find((c) => { const q = c.getBoundingClientRect(); return x >= q.left && x < q.right && y >= q.top && y < q.bottom; }) || el;
    // Pedaço do botão que faz outra coisa (o "+" do "Seu flash"): o app só diz qual botão foi, quem decide é o ponto do dedo. data-ponto = folga em px.
    if (noPonto) alvo = [...el.querySelectorAll("[data-ponto]")].find((c) => { const q = c.getBoundingClientRect(), g = Number(c.dataset.ponto) || 0; return Math.hypot(x - q.left - q.width / 2, y - q.top - q.height / 2) <= q.width / 2 + g; }) || alvo; // em círculo, como a folga dele no CSS
    alvo.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, view: window, clientX: x, clientY: y }));
    window.removeEventListener("click", fim);
  }
  const achar = (o) => { const l = o.b === "topo" ? cliqueTopo : feitos.get(o.b)?.clic || cliqueFlut[o.b], el = l?.[o.n]; return el?.isConnected ? el : null; };
  window.__hfTelaDoApp = async (o) => {
    if (!o || typeof o !== "object") return;
    pediu = performance.now();
    switch (o.acao) {
      case "toque": case "segurar": {
        for (let i = 0; camadaAberta() && i < 9; i++) { mudou(); await new Promise((r) => setTimeout(r, 50)); } // uma janela ainda está sumindo: o toque espera por ela em vez de se perder
        // Toque dado na cópia, antes de a página chegar: os números dos botões podem ser outros. Vale o mesmo nome, se só houver um com ele.
        let el = achar(o); const nomeDe = (x) => (x.getAttribute("aria-label") || x.textContent || "").trim().slice(0, 80);
        const peloNome = (igual) => { const l = [...cliqueTopo, ...[...feitos.values()].flatMap((f) => f.clic), ...Object.values(cliqueFlut).flat()].filter((x) => x?.isConnected && igual(nomeDe(x))); return l.length === 1 ? l[0] : null; };
        if (o.nome && (!el || nomeDe(el) !== o.nome)) {
          el = peloNome((x) => x === o.nome);
          // A lista foi refeita agora mesmo (chegou um número novo) e o desenho dela ainda não saiu: desenha já e procura pelo começo do nome ("Loja, No ar").
          if (!el) { if (marcado) { clearTimeout(marcado); marcado = 0; } montar(); const curto = (x) => x.split(", ")[0]; el = peloNome((x) => x === o.nome) || peloNome((x) => curto(x) === curto(o.nome)); }
        }
        if (!el || camadaAberta()) return mudou();
        juntoDoApp(o.y);
        if (el._hfGesto && !(await comGesto())) { canal()?.folga(8000); return; } // não chegou o toque: a página aparece para a pessoa tocar nela
        if (o.acao === "segurar") quemSegura(el)?._hfSegurar(); else apertar(el, o.fx, o.fy);
        return mudou();
      }
      // A página anda junto por baixo: contam a vista, o que carrega ao aparecer e a rolagem guardada.
      case "rolou": if (!camadaAberta()) juntoDoApp(o.y); return;
      case "duplo": { const el = feitos.get(o.b)?.dup?.[o.n]; if (el?.isConnected && !camadaAberta()) { await el._hfDuplo(); mudou(); } return; }
      case "trilho": { const el = feitos.get(o.b)?.tril?.[o.n]; if (el?.isConnected && Number.isFinite(o.x)) { el.scrollTo({ left: o.x, behavior: "instant" }); mudou(120); } return; }
      // Baralho: o app já passou a carta; aqui só acerta qual está em cima (e o desenho guardado, sem mandar de volta).
      case "monte": { const f = feitos.get(o.b), el = f?.mon?.[o.n]; if (!el?.isConnected) return; el._hfMonte.ir(o.topo); const n = desenhar(f.el); if (!n) return;
        const semTopo = (l) => JSON.stringify(l.map((x) => (x[0] === "m" ? [...x.slice(0, 12), 0, ...x.slice(13)] : x))); if (semTopo(n.l) !== semTopo(f.l)) return mudou(); // mudou mais alguma coisa (a dica saiu): vai o desenho novo
        Object.assign(f, { t: JSON.stringify(n.l), l: n.l, clic: n.clic, dup: n.dup, tril: n.tril, mon: n.mon }); return; }
      // O dedo no app levou a lista embora: troca a aba e avisa quando o conteúdo novo já foi.
      case "aba": {
        if (camadaAberta()) return manda({ entrou: 1 });
        juntoDoApp(o.y); faltaEntrar = true; if (!irParaOLado(o.lado)) { faltaEntrar = false; return manda({ entrou: 1 }); }
        const entrar = () => { if (faltaEntrar) { faltaEntrar = false; manda({ entrou: 1 }); } };
        if (op.avisaTroca) setTimeout(entrar, 900); else { if (marcado) { clearTimeout(marcado); marcado = 0; } montar(); entrar(); }
        return mudou();
      }
      case "puxar": try { await op.atualizar?.(); } catch {} manda({ puxou: 1 }); return mudou();
      case "menu": {
        const m = menuAgora; if (!m || m.id !== o.id) return; menuAgora = null; const x = m.l[o.n]; if (!x) return;
        if (x.gesto && !(await comGesto())) { canal()?.folga(8000); op.menuDaPagina?.(m.titulo, m.l, m.nota); return; }
        await x.fn(); return mudou();
      }
      case "resposta": if (perg && perg.id === o.id) { const p = perg; perg = null; p.ok(o.v === true); } return;
      case "aviso": { const f = avisoFn; avisoFn = null; f?.(); return; }
    }
  };
  // A casca pergunta: dá para mostrar a tela do app agora?
  window.__hfTelaModo = () => (op.pronta() && !camadaAberta() ? nome() : "");
  // Com uma janela aberta por cima: a tela do app pode continuar parada por baixo dela? (sem trocar uma pela outra)
  window.__hfTelaCamada = () => (op.pronta() && camadaAberta() && camadaSolta() ? nome() : "");
  window.__hfTelaTudo = () => { zerar(); outras.clear(); mudou(0); };
  window.__hfTelaJa = () => { if (marcado) { clearTimeout(marcado); marcado = 0; } montar(); };
  mudou(0);
  return { mudou, cobre,
    /** outra pessoa na mesma tela: esquece o desenho dela, desenha já e começa do alto */
    recomecar(n) { outras.delete(n); if (naTela === n) { zerar(); cliqueTopo = []; cliqueFlut = {}; } canal()?.esquecer?.(n); this.ir(0); }, /** outra parte da página (menu → assunto): desenha já e vai para o ponto y sem rolar */ ir(y = 0) { doApp = Date.now() + 400; if (marcado) { clearTimeout(marcado); marcado = 0; } try { montar(y); } catch (e) { console.warn("[Tela do app]", e); } } };
}
