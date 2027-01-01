// Deslizar entre as abas da barra de baixo (Diário, Explorar, Comunidade, Mensagens, Perfil), como no Instagram:
// - a página acompanha o dedo e a próxima aba aparece ao lado (ícone e nome);
// - dedo para a ESQUERDA = próxima aba, para a DIREITA = anterior; no Diário (a 1ª) para a direita abre o Flash;
// - solta depois de 1/3 da tela OU com um deslize rápido (velocidade), senão a página volta para o lugar;
// - sem aba para aquele lado, a página só "estica" um pouco e volta (como fim de lista);
// - enquanto o dedo arrasta, a página de destino já é preparada pelo navegador (prerender, Chrome), então ela
//   aparece na hora; tocar num item da barra também prepara a página no toque.
// Sem dependências. Ligado pela barra de baixo (barra-rede.js) e pelo Mensagens (barra no HTML).
// A aba atual é o link com aria-current="page" na #barraRede; trocar = clicar nele (o Diário troca para o
// Explorar sem recarregar). O Flash abre por window.__hfAbrirFlash (feed.js).
// Não atrapalha: começa a 24 px das bordas (o "voltar" do celular usa as bordas), ignora campos, vídeos e
// janelas abertas; carrossel só fica com o gesto se ainda pode rolar para aquele lado.

import { casca } from "./quadro-rede.js?v=7";

const CAMADAS = [
  ".folha.aberta:not(.eh-pagina)", ".story-visor", ".flash-criar", ".visor-exp", ".reels", "div.hfc", ".hf-confirma-fundo",
  ".pa-pagina", ".foto-grande", ".pp-previa", ".hfe-fundo", ".esc-lista", ".pv-fundo", ".pl-fundo", ".vt-local-fundo",
  ".vt-modal", ".cm-modal", ".hf-den", ".hf-aval", ".hfl", ".cr-fundo", ".nt-ed", ".nt-folha-fundo", "body.gaveta-aberta .gaveta", ".chat-gaveta.aberta", ".painel.aberto", "dialog[open]", ".dc-fundo", ".cm-fundo", ".hp-fundo", ".pc-fundo", ".vc-fundo", ".exp-busca:not([hidden])", ".nt-comp.digitando", ".topico",
].join(",");
// Janela aberta de verdade? As folhas do perfil (usuarios.html) ficam no HTML com aria-modal="true" mesmo FECHADAS:
// antes qualquer [aria-modal] contava como janela aberta e, por isso, o Perfil não deslizava (04/11/2026).
export function camadaAberta() {
  if (document.querySelector(CAMADAS)) return true;
  for (const x of document.querySelectorAll("[aria-modal='true']")) {
    if (x.closest(".folha") && !x.closest(".folha.aberta")) continue;
    if (x.hidden || !x.getClientRects().length) continue;
    const st = getComputedStyle(x);
    if (st.visibility === "hidden" || st.display === "none" || st.opacity === "0") continue;
    return true;
  }
  return false;
}
/** As janelas abertas agora (flash-nativo.js: o que está por cima do criador do Flash). */
export const camadasAbertas = () => [...document.querySelectorAll(CAMADAS)];
// Todas as janelas abertas estão fora do conteúdo da página? (telas-nativas.js: o conteúdo pode sumir por baixo delas)
export const camadaSolta = () => ![...document.querySelectorAll(CAMADAS)].some((x) => x.closest("main, .pagina, body > header"));
const BORDA = 24, TRAVA = 12;

const CSS = `
.df-painel { position: fixed; top: 0; bottom: 0; z-index: 70; width: 0; overflow: hidden; pointer-events: none;
  display: grid; place-items: center; background: var(--bg, #070b0e); color: var(--text, #fff); }
.df-painel.esq { left: 0; box-shadow: inset -1px 0 0 var(--line, rgba(255,255,255,.08)); }
.df-painel.dir { right: 0; box-shadow: inset 1px 0 0 var(--line, rgba(255,255,255,.08)); }
.df-painel .df-miolo { display: grid; justify-items: center; align-content: center; gap: 10px; width: 42vw; min-width: 140px; height: 100%; text-align: center;
  opacity: 0; transform: scale(.86); will-change: transform, opacity; }
.df-painel.esq .df-miolo { margin-left: auto; }
.df-painel .df-ic { width: 64px; height: 64px; border-radius: 50%; display: grid; place-items: center;
  background: var(--panel-2, #18212a); border: 1px solid var(--line, rgba(255,255,255,.12)); transition: background .15s, border-color .15s; }
.df-painel .df-ic svg { width: 28px; height: 28px; fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.df-painel .df-nome { font: 800 15px/1.2 system-ui, sans-serif; letter-spacing: .01em; }
.df-painel .df-dica { font: 600 12px/1.3 system-ui, sans-serif; opacity: .6; }
.df-painel .df-dica:empty { display: none; }
.df-painel.pronto .df-ic { background: #00adee; border-color: #00adee; color: #fff; }
/* Novo flash (16/12/2026): no estilo do site (preto e branco, como a barra e o topo), sem o degradê azul */
.df-painel.flash { background: #000; color: #fff; }
.df-painel.flash .df-ic { background: transparent; border: 1.5px solid rgba(255,255,255,.85); color: #fff; }
.df-painel.flash.pronto .df-ic { background: #fff; border-color: #fff; color: #000; }
.df-painel.flash .df-dica { opacity: .55; }
.df-movendo { will-change: transform; }
.df-anima { transition: transform .22s cubic-bezier(.2,.8,.2,1), opacity .22s ease !important; }
.df-painel.df-anima { transition: width .22s cubic-bezier(.2,.8,.2,1) !important; }
html.df-puxando, html.df-puxando body { overscroll-behavior-x: none; }
html.df-puxando body { overflow-x: hidden; }
[role="tab"].df-vai { color: var(--text, #fff) !important; }
/* resposta ao toque na barra de baixo */
#barraRede a { -webkit-tap-highlight-color: transparent; touch-action: manipulation; }
#barraRede a:active > :first-child { transform: scale(.86); transition: transform .08s; }
/* Sem a regra de "reduzir movimento": a animação segue o dedo e termina o gesto (pedido dele com as animações do celular desligadas). */
`;
const ICONES = {
  "Diário": '<rect x="3" y="3" width="18" height="8" rx="2"/><rect x="3" y="13" width="18" height="8" rx="2"/>',
  "Explorar": '<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  "Comunidade": '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  "Mensagens": '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
  "Perfil": '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  flash: '<path d="M4 8.5A2.5 2.5 0 0 1 6.5 6h1.6l1.4-2h5l1.4 2h1.6A2.5 2.5 0 0 1 20 8.5v8A2.5 2.5 0 0 1 17.5 19h-11A2.5 2.5 0 0 1 4 16.5z"/><circle cx="12" cy="12.5" r="3.4"/>',
};

let ligado = false;

// Prepara a página de destino (prerender do Chrome; nos outros navegadores não faz nada).
const preparadas = new Set();
const podePreparar = (() => { try { return !!HTMLScriptElement.supports?.("speculationrules"); } catch { return false; } })();
// modo "prerender" = a página inteira roda por trás (dados e tudo); "prefetch" = só baixa o HTML (não roda nada).
export function preparar(href, modo = "prerender") {
  if (!podePreparar || !href) return;
  let u; try { u = new URL(href, location.href); } catch { return; }
  if (u.origin !== location.origin || u.pathname === location.pathname || preparadas.has(u.href) || preparadas.size >= 6) return;
  preparadas.add(u.href);
  const s = document.createElement("script"); s.type = "speculationrules";
  s.textContent = JSON.stringify({ [modo]: [{ source: "list", urls: [u.href], eagerness: "immediate" }] });
  document.head.appendChild(s);
}

// Prepara a página do link quando o dedo PARA em cima dele (como os apps: quando o toque termina, a página já está
// carregando). Só depois de 70 ms parado: começar a rolar a lista em cima de um cartão não prepara nada (cada página
// preparada lê dados do Firebase). No computador, ao passar o mouse por 120 ms. escolher(url) → "prerender" | "prefetch" | null.
export function prepararAoTocar(escolher) {
  if (!podePreparar) return;
  let tempo = 0, x0 = 0, y0 = 0;
  const alvo = (e) => { const a = e.target?.closest?.("a[href]"); if (!a || a.target === "_blank") return null; let u; try { u = new URL(a.href, location.href); } catch { return null; } const m = escolher(u); return m ? { u, m } : null; };
  const cancelar = () => { clearTimeout(tempo); tempo = 0; };
  document.addEventListener("touchstart", (e) => {
    cancelar();
    const a = e.touches.length === 1 && alvo(e); if (!a) return;
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
    tempo = setTimeout(() => preparar(a.u.href, a.m), 70);
  }, { passive: true, capture: true });
  document.addEventListener("touchmove", (e) => { if (tempo && Math.hypot(e.touches[0].clientX - x0, e.touches[0].clientY - y0) > 8) cancelar(); }, { passive: true, capture: true });
  document.addEventListener("touchcancel", cancelar, { passive: true, capture: true });
  if (matchMedia("(hover: hover)").matches) {
    let sobre = 0;
    document.addEventListener("mouseover", (e) => { clearTimeout(sobre); const a = alvo(e); if (a) sobre = setTimeout(() => preparar(a.u.href, a.m), 120); }, { passive: true });
    document.addEventListener("mouseout", () => clearTimeout(sobre), { passive: true });
  }
}
// Vitrines: a página sozinha é preparada inteira; com ?negocio= / ?anuncio= / ?item= (abre um perfil e conta a visita
// nas estatísticas do negócio) só o HTML, para não contar visita de quem não abriu.
const VITRINES = /\/(servicos|delivery|shopping|imoveis|saude|automotivo|comunidade|mural)\.html$/;
export function escolherVitrine(u) {
  if (!VITRINES.test(u.pathname)) return null;
  return ["negocio", "anuncio", "item", "novo"].some((k) => u.searchParams.has(k)) ? "prefetch" : "prerender";
}

function examinar(n) {
  const rolam = [];
  for (let x = n; x && x !== document.body && x.nodeType === 1; x = x.parentElement) {
    if (x.matches?.("[data-sem-deslizar], #barraRede, .carrossel.varias .car-trilho")) return null; // várias fotos: o dedo é delas, também na primeira e na última
    if (/^(INPUT|TEXTAREA|SELECT|VIDEO|CANVAS|AUDIO|IFRAME)$/.test(x.tagName) || x.isContentEditable) return null;
    if (x.scrollWidth > x.clientWidth + 4) {
      const ox = getComputedStyle(x).overflowX;
      if (ox === "auto" || ox === "scroll") rolam.push(x);
    }
  }
  return rolam;
}
const podeRolar = (els, lado) => els.some((x) => (lado === "dir" ? x.scrollLeft > 8 : x.scrollLeft < x.scrollWidth - x.clientWidth - 8));

function abas() {
  const links = [...document.querySelectorAll("#barraRede a")];
  const i = links.findIndex((a) => a.getAttribute("aria-current") === "page");
  return { links, i };
}
// O dedo para o lado troca as abas DE CIMA da página (26/12/2026, pedido do dono: a barra de baixo já fica perto do dedo; o gesto fica para as de cima, que
// pedem esticar a mão). A barra de baixo troca só no toque. [fileira de abas, o que anda com o dedo]
const DE_CIMA = [["#abasDiario", ["#listaFeed"]], ["#abasExplorar", ["#exploraConteudo"]], ["#abasCom", ["#muLista"]], ["#abasMeuPerfil", ["#gradePosts", "#gradeSalvos"]], ["#abasOutro", ["#ppGrade"]], [".modos", ["#listaConversas"]], [".nt-visoes", ["#ntGrade"]], ["#supAbas", ["#supLista"]], ["#abasAvisos", ["#listaAvisos"]], ["#abasRec", ["#listaRec"]]];
const aVista = (x) => !!x && !x.hidden && x.getClientRects().length > 0;
function deCima() {
  for (const [f, corpos] of DE_CIMA) {
    const fila = document.querySelector(f); if (!aVista(fila)) continue;
    const abas = [...fila.querySelectorAll("[role=tab]")].filter(aVista), i = abas.findIndex((b) => b.getAttribute("aria-selected") === "true");
    if (i >= 0 && abas.length > 1) return { abas, i, corpo: () => corpos.map((c) => document.querySelector(c)).find(aVista) || null };
  }
  return null;
}
// → para onde o gesto leva, { nada: true } (última aba: estica e volta) ou null (página sem abas em cima: não há gesto).
function destino(lado) {
  const c = deCima(); if (!c) return null;
  const b = c.abas[c.i + (lado === "esq" ? 1 : -1)];
  if (b) return { cima: true, aba: b, nome: (b.getAttribute("aria-label") || b.textContent).trim(), ir: () => b.click() };
  // Na primeira aba do Diário, para a direita: a câmera do Flash.
  if (lado === "dir" && typeof window.__hfAbrirFlash === "function" && !aVista(document.querySelector("#abasExplorar"))) return { flash: true, nome: "Novo flash", dica: "Solte para abrir a câmera", ir: () => window.__hfAbrirFlash() };
  return { nada: true };
}
// Para a tela do app (tela-nativa.js): o que há de cada lado e onde começa o que muda. "aba" = o app anda com a lista; "abre" = abre por cima; "nada" = estica;
// "" = quem faz o gesto é a página (a câmera do Flash).
export function ladosDeCima() {
  const c = deCima(); if (!c) return null;
  const um = (l) => { const d = destino(l); return !d || d.flash ? "" : d.nada ? "nada" : "abre" in d.aba.dataset ? "abre" : "aba"; };
  return { esq: um("esq"), dir: um("dir"), corpo: c.corpo() };
}
export function irParaOLado(lado) { const d = destino(lado === "dir" ? "dir" : "esq"); if (!d?.cima) return false; d.ir(); return true; }
const conteudo = () => deCima()?.corpo() || document.querySelector("main.pagina") || document.querySelector(".app") || document.querySelector("main");

export function ligarDeslizarFlash() {
  if (ligado || (window.top !== window && !casca())) return;
  if (!matchMedia("(pointer: coarse)").matches) return; // só no toque
  ligado = true;
  const st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);

  // Tocar num item da barra já prepara a página dele.
  if (!casca()) document.addEventListener("touchstart", (e) => { const a = e.target.closest?.("#barraRede a"); if (a) preparar(a.href); }, { passive: true, capture: true });

  let ini = null, lado = "", alvo = null, mover = null, painel = null, pronto = false, pontos = [];
  const W = () => innerWidth;

  const zerar = () => { ini = null; lado = ""; alvo = null; pronto = false; pontos = []; };
  const limparEstilo = (m) => { if (!m) return; m.classList.remove("df-anima", "df-movendo"); m.style.transform = ""; m.style.opacity = ""; };
  const tirarPainel = () => { painel?.remove(); painel = null; };

  function montarPainel() {
    painel = document.createElement("div");
    painel.className = `df-painel ${lado === "dir" ? "esq" : "dir"}${alvo?.flash ? " flash" : ""}`;
    painel.setAttribute("aria-hidden", "true");
    const ic = ICONES[alvo?.flash ? "flash" : alvo?.nome] || ICONES.Perfil;
    painel.innerHTML = `<div class="df-miolo"><span class="df-ic"><svg viewBox="0 0 24 24">${ic}</svg></span><span class="df-nome"></span><span class="df-dica"></span></div>`;
    painel.querySelector(".df-nome").textContent = alvo?.nome || "";
    painel.querySelector(".df-dica").textContent = alvo?.dica || "";
    document.body.appendChild(painel);
  }

  // A aba de cima para onde vai acende quando já dá para soltar.
  const acender = (sim) => { document.querySelectorAll(".df-vai").forEach((x) => x.classList.remove("df-vai")); if (sim) alvo?.aba?.classList.add("df-vai"); };
  const avisar = (agora) => { if (agora === pronto) return; pronto = agora; acender(agora); painel?.classList.toggle("pronto", agora); if (agora && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(10); };
  function seguir(dx) {
    if (!mover) return;
    if (alvo?.nada) { mover.style.transform = `translate3d(${Math.sign(dx) * Math.min(44, Math.abs(dx) * 0.22)}px,0,0)`; return; } // última aba: estica um pouco
    const d = lado === "dir" ? Math.max(0, dx) : Math.min(0, dx);
    mover.style.transform = `translate3d(${d}px,0,0)`;
    const p = Math.min(1, Math.abs(d) / (W() * 0.33));
    if (painel) { painel.style.width = Math.abs(d) + "px"; const m = painel.firstChild; m.style.opacity = String(Math.min(1, p * 1.4)); m.style.transform = `scale(${0.86 + 0.14 * p})`; }
    else mover.style.opacity = String(1 - 0.45 * Math.min(1, Math.abs(d) / W()));
    avisar(p >= 1);
  }

  function voltarAoLugar() {
    const m = mover, pn = painel; painel = null; acender(false);
    if (!m) { pn?.remove(); return; }
    m.classList.add("df-anima"); m.style.transform = "translate3d(0,0,0)"; m.style.opacity = "1";
    if (pn) { pn.classList.add("df-anima"); pn.style.width = "0px"; }
    setTimeout(() => { limparEstilo(m); pn?.remove(); }, 240);
  }

  function concluir() {
    const m = mover, a = alvo, l = lado;
    if (a.flash) {
      // No app a câmera já entra da esquerda: a página fica onde o dedo soltou até ela cobrir (voltava ao Diário e só depois abria).
      const noApp = (() => { try { return !!(window.top.Capacitor || window.Capacitor)?.isNativePlatform?.(); } catch { return false; } })();
      if (!noApp) { voltarAoLugar(); setTimeout(() => a.ir(), 60); return; }
      const pn = painel; painel = null; acender(false); m.classList.add("df-anima"); m.style.transform = `translate3d(${W()}px,0,0)`; if (pn) { pn.classList.add("df-anima"); pn.style.width = "100%"; }
      a.ir(); setTimeout(() => { limparEstilo(m); pn?.remove(); }, 1100); return;
    }
    m.classList.add("df-anima"); m.style.transform = `translate3d(${l === "dir" ? W() : -W()}px,0,0)`; m.style.opacity = "0";
    setTimeout(() => {
      acender(false); limparEstilo(m); a.ir();
      // O conteúdo novo entra pelo outro lado (no Perfil a lista pode ser outra).
      const n = conteudo() || m;
      n.classList.add("df-movendo"); n.style.transform = `translate3d(${(l === "dir" ? -1 : 1) * W() * 0.35}px,0,0)`; n.style.opacity = "0.3";
      requestAnimationFrame(() => requestAnimationFrame(() => { n.classList.add("df-anima"); n.style.transform = "translate3d(0,0,0)"; n.style.opacity = "1"; setTimeout(() => limparEstilo(n), 240); }));
    }, 170);
  }

  // Voltou para esta página pela memória do navegador: tudo no lugar.
  addEventListener("pageshow", () => { document.documentElement.classList.remove("df-puxando"); limparEstilo(conteudo()); document.querySelectorAll(".df-painel").forEach((x) => x.remove()); painel = null; });

  // Segura a página e a que entra (a outra aba de verdade ou o painel com o nome).
  function agarrar() {
    mover = alvo?.flash ? document.querySelector("main.pagina") || conteudo() : conteudo();
    if (!mover) return false;
    document.documentElement.classList.add("df-puxando");
    mover.classList.remove("df-anima"); mover.classList.add("df-movendo");
    document.querySelectorAll(".df-painel").forEach((x) => x.remove()); painel = null;
    if (alvo?.flash) montarPainel();
    return true;
  }
  // O dedo está na tela do app (Diário desenhado pelo Android, telas-nativas.js): o gesto é o mesmo, com as medidas vindas de lá.
  window.__hfGestoApp = {
    comecar(l) {
      zerar(); if ((abas().i < 0 && !deCima()) || camadaAberta()) return false;
      lado = l === "dir" ? "dir" : "esq"; alvo = destino(lado); if (!alvo || !agarrar()) { zerar(); return false; }
      return true;
    },
    mover(dx) { if (lado) seguir(dx); },
    terminar(vai) { if (!lado) return; document.documentElement.classList.remove("df-puxando"); if (vai && alvo && !alvo.nada) concluir(); else voltarAoLugar(); zerar(); }
  };
  document.addEventListener("touchstart", (e) => {
    zerar();
    if (e.touches.length !== 1) return;
    const t = e.touches[0];
    if (t.clientX < BORDA || t.clientX > W() - BORDA) return;
    if (!window.firebaseAuth?.currentUser) return;
    if (abas().i < 0 && !deCima()) return;
    if (camadaAberta() || document.documentElement.classList.contains("hf-volta-flash")) return;
    if (document.body.classList.contains("chat-aberto")) return; // conversa aberta no Mensagens
    const rolam = examinar(e.target);
    if (!rolam) return;
    if ((getSelection?.() || "").toString()) return;
    ini = { x: t.clientX, y: t.clientY, rolam, esq0: rolam.map((x) => x.scrollLeft) };
    pontos = [[t.clientX, performance.now()]];
  }, { passive: true, capture: true });

  document.addEventListener("touchmove", (e) => {
    if (!ini || e.touches.length !== 1) return;
    const t = e.touches[0], dx = t.clientX - ini.x, dy = t.clientY - ini.y;
    if (!lado) {
      if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) { zerar(); return; } // está rolando a página
      if (Math.abs(dx) <= TRAVA || Math.abs(dx) <= Math.abs(dy) * 1.4) return;
      lado = dx > 0 ? "dir" : "esq";
      if (podeRolar(ini.rolam, lado) || ini.rolam.some((x, k) => Math.abs(x.scrollLeft - ini.esq0[k]) > 2)) { zerar(); return; }
      alvo = destino(lado);
      if (!alvo) { zerar(); return; }
      if (!agarrar()) { zerar(); return; }
      ini.x = t.clientX - Math.sign(dx) * 2; // começa a seguir daqui (sem pulo)
    }
    if (e.cancelable) e.preventDefault();
    pontos.push([t.clientX, performance.now()]); if (pontos.length > 6) pontos.shift();
    seguir(t.clientX - ini.x);
  }, { passive: false, capture: true });

  const fim = (cancelou) => {
    if (!ini) return;
    const tinha = !!lado, a = alvo;
    // velocidade dos últimos ~120 ms (px/ms)
    let v = 0;
    if (pontos.length > 1) { const [x1, t1] = pontos[pontos.length - 1]; const [x0, t0] = pontos.find(([, tt]) => t1 - tt < 120) || pontos[0]; v = t1 > t0 ? (x1 - x0) / (t1 - t0) : 0; }
    const dx = pontos.length ? pontos[pontos.length - 1][0] - ini.x : 0;
    const certoLado = (lado === "dir" && dx > 0) || (lado === "esq" && dx < 0);
    const rapido = Math.abs(v) > 0.45 && Math.sign(v) === Math.sign(dx) && Math.abs(dx) > 30;
    const vai = !cancelou && tinha && a && !a.nada && certoLado && (pronto || rapido);
    document.documentElement.classList.remove("df-puxando");
    if (tinha) { if (vai) concluir(); else voltarAoLugar(); }
    zerar();
  };
  document.addEventListener("touchend", () => fim(false), { capture: true });
  document.addEventListener("touchcancel", () => fim(true), { capture: true });
}
