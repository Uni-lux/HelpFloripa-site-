// =====================================================
// Casca (rede.html): as 6 abas da barra de baixo abertas ao mesmo tempo, como nos apps grandes.
// - Cada aba é a página de sempre num quadro (iframe) que carrega UMA vez: Início = index.html (desde 28/12/2026: antes recarregava a cada toque), Diário e Explorar = feed.html (o feed troca
//   entre os dois por dentro), Comunidade = mural.html, Mensagens = mensagens.html, Perfil = usuarios.html.
// - Trocar de aba só mostra outro quadro: nada recarrega, a rolagem e o que estava aberto ficam como estavam.
// - Deslizar o dedo (deslizar-flash.js, dentro do quadro) mostra a aba vizinha de verdade ao lado e a arrasta junto.
// - Os quadros que ainda não foram abertos carregam sozinhos depois, um de cada vez, quando a tela está parada.
// - Link para uma página que não é aba (vitrine, perfil de outra pessoa, configurações...) abre no próprio quadro;
//   link para outra aba troca de aba. Login e saída mexem na página inteira.
// API para os quadros: window.__hfShell (quadro-rede.js e deslizar-flash.js usam).
// =====================================================
import { aplicarCorte, aoEntrarPagina } from "./corte-quadro.js?v=1";
import { guardarSaida } from "./confirmar.js?v=33";
import { criarMini } from "./chamada-mini.js?v=4";
import { ligarSemInternet } from "./sem-internet.js?v=9";
import { ligarMsgsNativa } from "./msgs-nativa.js?v=22";
import { ligarTelasNativas } from "./telas-nativas.js?v=30";
import "./app-barras.js?v=1"; // app do Android: barras do celular no tema do site (14/12/2026)
// App do Android (Play Store): tocar numa notificação abre a página dela. A casca é a janela de cima, então ouve aqui.
ligarSemInternet(); // a rede (casca de cima) mostra "Sem internet" e "Nova versão" (16/12/2026)
try { if (window.Capacitor?.isNativePlatform?.()) import("./push.js?v=20").then((m) => m.ligarToqueApp()).catch(() => {}); } catch {}
// Bloqueio de print que ficou da página anterior do app: desliga (os quadros pedem de novo se tiver conteúdo protegido).
try { if (window.Capacitor?.isNativePlatform?.() && !window.__hfTela) { window.__hfTela = { pedidos: {}, ligado: false }; window.Capacitor.Plugins?.TelaSegura?.ligar({ ligar: false })?.catch?.(() => {}); } } catch {}

const ABAS = ["inicio", "diario", "explorar", "comunidade", "mensagens", "perfil"];
const NOMES = { inicio: "Início", diario: "Diário", explorar: "Explorar", comunidade: "Comunidade", mensagens: "Mensagens", perfil: "Perfil" };
const QUADRO_DE = { inicio: "inicio", diario: "feed", explorar: "feed", comunidade: "mural", mensagens: "mensagens", perfil: "perfil" };
const PAGINA = { inicio: "index.html", feed: "feed.html", mural: "mural.html", mensagens: "mensagens.html", perfil: "usuarios.html" };
const S = window.__hfShell;
let conteudoOk; const conteudo = new Promise((ok) => { conteudoOk = ok; });
S.conteudoPronto = () => conteudoOk();
const quadros = {};
let atual = null;
const inicial = new URLSearchParams(location.search).get("aba");
const primeira = ABAS.includes(inicial) ? inicial : "diario";
const W = () => innerWidth;
const INFO = /^(ajuda|seguranca|sobre|termos|privacidade|contato|diretrizes|como-ordenamos|clientes|profissionais|socios-parcerias)\.html$/; // texto puro: fora do app aparecem na hora, sem esperar nada
const nomeArq = (u) => { const n = u.pathname.split("/").pop() || "index.html"; return n !== "404" && /^[a-z-]+$/.test(n) && INFO.test(n + ".html") ? n + ".html" : n; }; // as públicas também abrem sem ".html"

// Endereço → aba (ou null quando não é aba: abre no próprio quadro).
function abaDaUrl(u) {
  const p = nomeArq(u);
  if (p === "index.html") return !u.hash && [...u.searchParams.keys()].every((k) => k === "origem") ? "inicio" : null;
  if (p === "rede.html") return [...u.searchParams.keys()].some((k) => k !== "aba") ? null : ABAS.includes(u.searchParams.get("aba")) ? u.searchParams.get("aba") : "diario";
  if (p === "feed.html") {
    if ([...u.searchParams.keys()].some((k) => k !== "aba")) return null;
    return u.searchParams.get("aba") === "explorar" ? "explorar" : "diario";
  }
  if (u.search || u.hash) return null; // ex.: usuarios.html?perfil=... é o perfil de outra pessoa
  return { "mural.html": "comunidade", "comunidade.html": "comunidade", "mensagens.html": "mensagens", "usuarios.html": "perfil" }[p] || null;
}
// O quadro está na página dele (e não numa vitrine, perfil de outra pessoa...)?
function emCasa(id) {
  try { const l = quadros[id]?.contentWindow?.location; return !!l && nomeArq(l) === PAGINA[id] && (id === "feed" || !l.search); } catch { return false; }
}
// Saiu para outra aba com as Configurações (ou outra página) abertas no quadro: elas fecham já, por trás, e a volta encontra a página da aba pronta.
// Antes só recarregava na volta: as Configurações apareciam e depois viravam o Perfil (relato do dono, 26/12/2026).
function voltarParaCasa(id) {
  if (id === "mensagens" || !quadros[id]?.dataset.carregou || emCasa(id)) return;
  setTimeout(() => {
    try { const w = quadros[id].contentWindow; if (QUADRO_DE[atual] === id || cimas.has(id) || w.__hfEmChamada || emCasa(id)) return; w.location.replace(PAGINA[id]); } catch {}
  }, 420);
}
const noMensagens = () => { try { return nomeArq(quadros.mensagens?.contentWindow?.location) === "mensagens.html"; } catch { return false; } };
function visivel(id, sim) {
  try { const w = quadros[id]?.contentWindow; if (!w) return; w.__hfGavetaAberta = sim; w.dispatchEvent(new Event("hf:gaveta")); } catch {}
}

// rede.html?aba=comunidade&item=ID / &novo=TIPO (links da Comunidade): só na 1ª carga do Mural, que abre a janela.
let paramsCom = (() => { const q = new URLSearchParams(location.search), r = new URLSearchParams(); ["item", "novo", "meus"].forEach((k) => { if (q.get(k)) r.set(k, q.get(k)); }); return r.toString(); })();
const paramsComunidade = () => { const x = paramsCom; paramsCom = ""; return x ? "?" + x : ""; };
function quadro(id, aba) {
  if (quadros[id]) return quadros[id];
  const f = document.createElement("iframe");
  f.className = "hf-quadro";
  f.dataset.id = id;
  f.title = id === "feed" ? "Diário" : NOMES[Object.keys(QUADRO_DE).find((k) => QUADRO_DE[k] === id)];
  f.setAttribute("allow", "camera; microphone; geolocation; clipboard-read; clipboard-write; fullscreen; autoplay; web-share");
  f.setAttribute("allowfullscreen", "");
  f.src = PAGINA[id] + (aba === "explorar" ? "?aba=explorar" : "") + (id === "mural" ? paramsComunidade() : "");
  f.addEventListener("load", () => carregou(id));
  quadros[id] = f;
  document.body.appendChild(f); preparar(f);
  return f;
}

// Faixas do sistema (barra de gestos do Android, entalhe do iPhone). Com viewport-fit=cover a rede desenha até o fim da
// tela, por baixo dessas faixas, mas dentro de um iframe o env(safe-area-inset-*) vale 0: a casca mede e passa como
// --sab/--sat para cada quadro (as barras usam var(--sab, env(...))).
const sonda = document.createElement("div");
sonda.style.cssText = "position:fixed;left:0;top:0;width:0;visibility:hidden;pointer-events:none;padding-top:env(safe-area-inset-top,0px);padding-bottom:env(safe-area-inset-bottom,0px)";
document.body.appendChild(sonda);
function medidas() { const c = getComputedStyle(sonda); return { t: parseFloat(c.paddingTop) || 0, b: parseFloat(c.paddingBottom) || 0 }; }
function pintarInsets(w) {
  try {
    const m = medidas(), r = w.document.documentElement.style;
    r.setProperty("--sat", m.t + "px"); r.setProperty("--sab", m.b + "px");
  } catch {}
}
window.__hfShell.insets = pintarInsets;
// Cada página que entra num quadro já começa com a largura e as faixas certas, antes do 1º desenho (corte-quadro.js).
const toque = matchMedia("(pointer: coarse)");
function preparar(f) { aoEntrarPagina(f, (w) => { pintarInsets(w); if (toque.matches && f.dataset.id !== "mensagens") aplicarCorte(w.document); }); }
const repintarInsets = () => Object.values(quadros).forEach((f) => { try { pintarInsets(f.contentWindow); } catch {} });
addEventListener("resize", repintarInsets);
addEventListener("orientationchange", () => setTimeout(repintarInsets, 300));

// Barra de baixo parada enquanto o quadro troca de página (Perfil → Configurações, Meu diário...; 25/12/2026, prints do dono): ela mora em cada página, e
// entre uma e outra sumia e voltava. Ao sair fica uma cópia dela aqui, até a da página nova aparecer. Página sem barra: a cópia sai logo.
const COM_BARRA = /^(feed|mural|mensagens|usuarios|configuracoes|social|alertas|negocios|notificacoes|presentes|index|servicos|delivery|shopping|imoveis|saude|automotivo)\.html$/;
let barraFixa = null;
function soltarBarra() { if (!barraFixa) return; clearInterval(barraFixa.t); barraFixa.c.remove(); barraFixa = null; }
function segurarBarra(id) {
  if (QUADRO_DE[atual] !== id || cimas.size) return;
  const b = barraDe(quadros[id]); if (!b) return; // sem barra: se já há uma cópia (a página passou direto), ela continua
  const r = b.getBoundingClientRect(), velho = b.ownerDocument;
  if (!r.height || r.top > innerHeight - 8 || velho.defaultView.getComputedStyle(b).visibility !== "visible" || velho.querySelector(".folha.aberta:not(.eh-pagina)")) return;
  const c = copiaDaBarra(b); if (!c) return;
  soltarBarra();
  c.classList.add("barra-fixa"); c.style.pointerEvents = "auto"; c.style.zIndex = "4";
  c.addEventListener("click", (e) => { e.preventDefault(); const k = e.target.closest("[data-barra]")?.dataset.barra; if (k) S.ir(k); });
  const t0 = Date.now(); let viu = 0;
  barraFixa = { id, c, t: setInterval(() => {
    let d = null; try { d = quadros[id].contentDocument; } catch {}
    if (!d || QUADRO_DE[atual] !== id || cimas.size || Date.now() - t0 > 12000) return soltarBarra();
    if (d === velho || !d.body) return;
    if (!COM_BARRA.test(nomeArq(d.location)) || d.querySelector(".folha.aberta:not(.eh-pagina)") || d.documentElement.classList.contains("embutido")) return soltarBarra();
    const n = d.getElementById("barraRede"); if (!n || !n.getBoundingClientRect().height || d.defaultView.getComputedStyle(n).visibility !== "visible") return;
    viu ||= Date.now(); const av = d.getElementById("barraAvatar"), im = av?.querySelector("img"); // espera a fotinho dela, senão piscava
    if (Date.now() - viu > 1200 || !av || (im ? im.complete : av.textContent.trim())) soltarBarra();
  }, 50) };
}

// Barra da própria casca (rede.html): à vista enquanto a aba de agora ainda não tem a dela.
const casa = document.getElementById("barraCasca"); let olhando = 0, viuBarra = 0;
casa?.addEventListener("click", (e) => { e.preventDefault(); const k = e.target.closest("[data-aba]")?.dataset.aba; if (k) S.ir(k); });
function faltaBarra() {
  const f = quadros[QUADRO_DE[atual]]; if (!f || cimas.size || barraFixa) return false;
  let d = null; try { d = f.contentDocument; } catch {}
  if (!d?.body || f.contentWindow.location.href === "about:blank") return true;
  const n = d.getElementById("barraRede");
  if (n) {
    if (d.querySelector(".folha.aberta:not(.eh-pagina), .story-visor, .flash-criar, .reels")) return false;
    const cs = f.contentWindow.getComputedStyle(n), r = n.getBoundingClientRect(); if (!r.height || cs.position !== "fixed") return d.readyState !== "complete"; // o estilo da página ainda não chegou
    const av = d.getElementById("barraAvatar"), im = av?.querySelector("img"); viuBarra ||= Date.now();
    return Date.now() - viuBarra < 1500 && !!av && !(im ? im.complete : av.textContent.trim()); // espera a fotinho dela, senão piscava
  }
  return COM_BARRA.test(nomeArq(d.location)) && !d.documentElement.classList.contains("embutido");
}
function conferirBarra() {
  if (!casa) return;
  casa.querySelectorAll("[data-aba]").forEach((a) => a.classList.toggle("ativa", a.dataset.aba === atual));
  if (olhando) return; viuBarra = 0; const t0 = Date.now();
  const olhar = () => { const falta = faltaBarra() && Date.now() - t0 < 15000; casa.hidden = !falta; if (!falta) { clearInterval(olhando); olhando = 0; } return falta; };
  if (olhar()) olhando = setInterval(olhar, 50);
}

// Página que abre por cima: até ela ter a barra dela, a faixa de baixo mostrava o que está atrás (o rodapé do menu lateral, o campo da conversa), porque a
// tela do app e a espera param antes dela (print do dono, 01/01/2027). A barra da casca fica no lugar.
let faixa = 0;
function soltarFaixa() { if (!faixa) return; clearInterval(faixa); faixa = 0; casa.classList.remove("segura"); }
function segurarFaixa(eu) {
  if (!casa || faixa) return; conferirBarra(); casa.classList.add("segura"); const t0 = Date.now(); let viu = 0;
  faixa = setInterval(() => {
    if (pagina !== eu || Date.now() - t0 > 12000) return soltarFaixa();
    if (!eu.mostrou) return;
    const n = barraDe(eu.f), av = n?.querySelector("#barraAvatar"), im = av?.querySelector("img"); viu ||= Date.now();
    if (Date.now() - viu > 1500 || (n?.getBoundingClientRect().height && (!av || (im ? im.complete : av.textContent.trim())))) soltarFaixa(); // espera a fotinho dela, senão piscava
  }, 40);
}

// "Carregando..." sai assim que a 1ª aba se desenha, sem esperar as fotos dela (a abertura do app espera por isto).
function tirarCarregando() { document.getElementById("carregandoRede")?.remove(); }
{ const t0 = Date.now(), olho = setInterval(() => { const f = quadros[QUADRO_DE[atual]]; if (f && desenhada(f)) tirarCarregando(); if (!document.getElementById("carregandoRede") || Date.now() - t0 > 20000) clearInterval(olho); }, 60); }
// Cada carga de página dentro de um quadro.
function carregou(id) {
  const f = quadros[id];
  let w, l;
  try { w = f.contentWindow; l = w.location; } catch { return; }
  tirarCarregando();
  const p = nomeArq(l);
  // Login, conta e saída: a página inteira.
  if (/^(login|cadastre-se|conta|verificar-email)\.html$/.test(p)) { location.href = l.href; return; }
  f.dataset.carregou = "1";
  pintarInsets(w);
  if (QUADRO_DE[atual] === id) document.title = w.document.title || "Help Floripa";
  // Toques dentro do quadro contam como "mexeu na página" para a proteção de saída (confirmar.js).
  try {
    w.addEventListener("pointerdown", () => dispatchEvent(new Event("pointerdown")), { capture: true });
    w.addEventListener("keydown", () => dispatchEvent(new Event("keydown")), { capture: true });
    w.addEventListener("pagehide", () => { try { segurarBarra(id); } catch {} });
  } catch {}
  if (!emCasa(id)) guiar(w);
  visivel(id, QUADRO_DE[atual] === id && !pagina);
  if (id === "perfil" && perfilCima && emCasa("perfil")) descerPerfil(); // voltou de uma página aberta de dentro do perfil por cima
  if (id === "perfil") telas?.conferir();
  if (id === "feed") diario?.conferir(); if (id === "mural") comunidade?.conferir(); casaApp?.conferir();
  if (id === "mensagens") { msgs?.preparar(); msgs?.conferir(); setTimeout(() => msgs?.preparar(), 2500); }
  // As outras abas só começam a carregar depois que a 1ª mostrou conteúdo (o Diário avisa por conteudoPronto) ou 10 s:
  // antes elas baixavam junto e a internet do celular era dividida entre as 4.
  if (!S.pronto) { S.pronto = true; Promise.race([conteudo, new Promise((ok) => setTimeout(ok, id === "feed" ? 10000 : 1500))]).then(() => setTimeout(carregarOutros, 1200)); }
}

// Os outros quadros carregam aos poucos, com a tela parada, para a troca e o deslize já mostrarem a aba pronta.
function carregarOutros() {
  const falta = ["feed", "mensagens", "mural", "perfil", "inicio"].filter((id) => !quadros[id]);
  if (!falta.length) return;
  const vai = () => { if (document.hidden) { setTimeout(carregarOutros, 3000); return; } quadro(falta[0], "diario"); setTimeout(carregarOutros, 2500); };
  (window.requestIdleCallback || ((fn) => setTimeout(fn, 300)))(vai, { timeout: 4000 });
}

function marcarHistorico(k) {
  const url = `rede.html?aba=${k}`;
  const st = { ...(history.state || {}), hfAba: k };
  delete st.hfCamadas; delete st.hfPagina;
  // Saindo da aba em que a rede abriu entra UM passo (o "voltar" traz de volta para ela, como no Instagram);
  // entre as outras abas, só troca o endereço.
  if (k !== primeira && !history.state?.hfPasso) { delete st.hfBase; delete st.hfGuarda; history.pushState({ ...st, hfPasso: true }, "", url); }
  else history.replaceState(st, "", url);
}

// Mostra a aba k.
// manter: fica na conversa que já está aberta no quadro do Mensagens (tocar na aba volta para a lista).
function ir(k, { historico = true, manter = false } = {}) {
  if (!ABAS.includes(k)) return;
  const id = QUADRO_DE[k];
  const novo = !quadros[id];
  const f = quadro(id, k);
  if (!novo && f.dataset.carregou && !emCasa(id) && !(manter && noMensagens())) {
    // O quadro estava numa vitrine/perfil de outra pessoa: volta para a página da aba.
    f.src = PAGINA[id] + (k === "explorar" ? "?aba=explorar" : "");
  } else if (id === "feed" && f.dataset.carregou) {
    try { f.contentWindow.__hfTrocarAba?.(k); } catch {}
  }
  for (const [qid, q] of Object.entries(quadros)) {
    q.classList.toggle("ativo", qid === id);
    q.classList.remove("movendo", "anima");
    q.style.transform = "";
    if (qid !== id) visivel(qid, false);
  }
  visivel(id, true);
  if (atual && QUADRO_DE[atual] !== id) voltarParaCasa(QUADRO_DE[atual]);
  atual = k;
  if (barraFixa && barraFixa.id !== id) soltarBarra();
  conferirBarra();
  msgs?.conferir(); telas?.conferir(); diario?.conferir(); comunidade?.conferir(); casaApp?.conferir(); cima?.conferir(); // antes do resto: a tela do app entra junto com a troca
  try { if (f.dataset.carregou) document.title = f.contentWindow.document.title || "Help Floripa"; } catch {}
  if (historico) marcarHistorico(k);
}

// ---------- quadro por cima das abas ----------
// Um quadro escondido mostra algo em tela cheia por cima da aba atual, sem trocar de aba: a tela de uma ligação que
// chegou (chamadas.js ouve num quadro só) e o flash aberto de dentro do Mensagens (abrirFlash). Conta por quadro:
// o flash e uma ligação podem estar por cima ao mesmo tempo.
const cimas = new Map(); // id do quadro → quantas coisas por cima
function porCima(w, sim) {
  const id = Object.keys(quadros).find((k) => { try { return quadros[k].contentWindow === w; } catch { return false; } });
  if (!id) return;
  const n = Math.max(0, (cimas.get(id) || 0) + (sim ? 1 : -1));
  if (n) cimas.set(id, n); else cimas.delete(id);
  quadros[id].classList.toggle("por-cima", n > 0);
  quadros[id].style.zIndex = !sim ? "" : pagina?.f.style.zIndex ? "30" : pagina && cimas.size > 2 ? "22" : ""; // o perfil de alguém aberto de uma publicação que já está por cima: na frente dela
  // ligação que chega com uma página aberta de dentro do perfil: fica na frente dela
  visivel(id, n > 0 || QUADRO_DE[atual] === id);
  msgs?.conferir(); telas?.conferir(); diario?.conferir(); comunidade?.conferir(); casaApp?.conferir(); cima?.conferir();
}

// ---------- flash aberto de dentro do Mensagens (como o Instagram) ----------
// Antes, tocar num flash (resposta, reação, menção, enviado) trocava o quadro do Mensagens pela página do Diário
// inteira (feed.html?flash=ID): baixava tudo de novo, demorava, e para voltar ao chat recarregava o Mensagens.
// Agora o visor abre no quadro do Diário, que já está carregado, por cima da aba do Mensagens; fechar volta para a
// conversa como estava. `texto` = o flash que o chat já leu (o visor não precisa baixar de novo).
// Devolve false quando não deu (o Diário saiu para outra página e não respondeu): o Mensagens abre o link como antes.
function janelaDoFeed(espera) {
  const f = quadro("feed", "diario");
  const pronta = () => { try { const w = f.contentWindow; return emCasa("feed") && w.__hfAbrirFlashId ? w : null; } catch { return null; } };
  return new Promise((ok) => {
    const t0 = Date.now();
    const passo = () => { const w = pronta(); if (w || Date.now() - t0 > espera) ok(w); else setTimeout(passo, 80); };
    passo();
  });
}
// ---------- perfil de outra pessoa por cima (26/12/2026, pedido do dono: voltar cai nos comentários) ----------
// Tocar em alguém (comentário, curtidas, Diário, Comunidade, conversa) trocava a página do quadro: ao voltar ela recarregava do começo e os comentários
// tinham fechado. Agora quem abre é o quadro do Perfil, que já está carregado, por cima; fechar mostra a página de antes como estava.
let perfilCima = null; // { w, fechou }
const janelaDoPerfil = () => { try { const w = quadros.perfil?.contentWindow; return w && emCasa("perfil") && w.__hfPerfilCima?.pronta ? w : null; } catch { return null; } };
function descerPerfil() {
  const c = perfilCima; if (!c) return; perfilCima = null;
  porCima(c.w, false); visivel(QUADRO_DE[atual], !pagina); if (QUADRO_DE[atual] !== "perfil") visivel("perfil", false);
  try { c.aoFechar?.(); } catch {}
}
async function abrirPerfil(uid, w, { aoFechar = null } = {}) {
  if (!/^[\w-]{1,128}$/.test(String(uid || "")) || QUADRO_DE[atual] === "perfil" || perfilCima || w === quadros.perfil?.contentWindow) return false;
  if (!quadros.perfil) quadro("perfil", "perfil");
  // O quadro do Perfil ficou em outra página (uma vitrine aberta de lá...): volta para a dele, em vez de não abrir.
  const fora = quadros.perfil.dataset.carregou && !emCasa("perfil"); if (fora) try { quadros.perfil.contentWindow.location.replace(PAGINA.perfil); } catch {}
  const ate = Date.now() + (quadros.perfil.dataset.carregou && !fora ? 1200 : 6000); let j = janelaDoPerfil();
  if (!j) mostrarEspera(true, "Abrindo o perfil");
  while (!j && Date.now() < ate) { await new Promise((ok) => setTimeout(ok, 60)); j = janelaDoPerfil(); }
  mostrarEspera(false);
  if (!j || perfilCima || QUADRO_DE[atual] === "perfil") return false;
  const eu = perfilCima = { w: j, aoFechar };
  try { await j.__hfPerfilCima.abrir(uid, () => { if (perfilCima === eu) descerPerfil(); }); }
  catch (e) { console.warn("[Rede] perfil", e); if (perfilCima === eu) perfilCima = null; return false; }
  if (perfilCima !== eu) return true;
  visivel(QUADRO_DE[atual], false); porCima(j, true);
  return true;
}
// Ir para outra aba ou conversa com o perfil por cima: ele fecha antes (o passo dele no histórico sai primeiro).
function semPerfil(fn) {
  const c = perfilCima; if (!c) return fn();
  const noLugar = janelaDoPerfil() === c.w || (() => { try { return !!c.w.__hfPerfilCima; } catch { return false; } })();
  if (!noLugar) { descerPerfil(); fn(); voltarParaCasa("perfil"); return true; } // de lá abriu outra página (vitrine, diário...)
  let feito = false; const segue = () => { if (feito) return; feito = true; try { c.w.removeEventListener("popstate", segue); } catch {} setTimeout(fn, 0); };
  try { c.w.addEventListener("popstate", segue); c.w.__hfPerfilCima.fechar(); } catch {}
  if (perfilCima === c) descerPerfil(); setTimeout(segue, 400); return true;
}

// ---------- qualquer outra página, por cima da aba (27/12/2026, pedido do dono) ----------
// Loja, presente, corrida, Help, notificações, o diário de alguém...: a página abria NO LUGAR da aba, e o "voltar" recarregava a aba inteira (da conversa,
// passava pela lista do Mensagens antes). Agora ela abre num quadro só dela, por cima; a de baixo fica como estava e o voltar só tira a de cima.
// O passo no histórico é da casca (hfPagina); o que a pessoa abrir lá dentro volta lá dentro primeiro.
// Cada abertura tem um número que nunca se repete: contando de 1 em 1, a aba recarregada pelo navegador recomeçava do 1, o número batia com o de um passo
// antigo do histórico e a seta de voltar não fechava a página (print do dono, 02/01/2027).
let pagina = null, vezPagina = Date.now(); // { n, f, aoFechar, mostrou }
const NAO_SOBE = /^(login|cadastre-se|conta|verificar-email|recuperar-senha|conta-acao|rede|mural|comunidade|offline|404)\.html$/;
const DO_APP = /^(configuracoes|social|notas|suporte|notificacoes|negocios|presentes|alertas|reclamacoes|servicos|delivery|shopping|imoveis|saude|automotivo)\.html$/;
const CONTA = /^(login|cadastre-se|conta|verificar-email)\.html$/;
// Um anúncio (ou publicar, ou os meus) visto de qualquer página: na aba Comunidade. Antes o quadro de onde a pessoa vinha (o Diário, o Explorar) virava a
// Comunidade e ela perdia o lugar (27/12/2026).
function abrirComunidade(q) {
  if (!["item", "novo", "meus"].some((k) => q.get(k))) return false;
  cortina("Abrindo o anúncio");
  trocar(null, () => {
    if (!quadros.mural) paramsCom = [...q].filter(([k]) => /^(item|novo|meus)$/.test(k)).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&"); // o quadro nasce agora, já com o pedido
    else { const t0 = Date.now(), dar = () => { let f = null; try { f = emCasa("mural") && quadros.mural.contentWindow.__hfComunidade; } catch {} if (f) f(q); else if (Date.now() - t0 < 15000) setTimeout(dar, 120); }; dar(); }
    ir("comunidade");
    // A Comunidade só aparece já com o anúncio aberto.
    const t1 = Date.now(), olhar = () => { let ok = false; try { ok = !!quadros.mural.contentDocument.querySelector(".cm-modal, .folha.aberta"); } catch {} if (ok || atual !== "comunidade" || Date.now() - t1 > 5000) mostrarEspera(false); else setTimeout(olhar, 40); }; olhar();
  });
  return true;
}
// Páginas que já nascem com algo aberto (o perfil do negócio dentro da vitrine, a hashtag no Explorar, o presente para Fulano...): só aparecem com isso
// na tela. Antes passavam pela página de trás e só depois iam para o destino (28/12/2026, pedido do dono).
const NASCE = { "servicos.html": /[?&]negocio=/, "delivery.html": /[?&]negocio=/, "shopping.html": /[?&]negocio=/, "saude.html": /[?&]negocio=/, "automotivo.html": /[?&]negocio=/, "imoveis.html": /[?&](negocio|anuncio)=/,
  "feed.html": /[?&](post|tag|local|flash|destaque|reels)=/, "presentes.html": /[?&](para|id|negocio|gorjeta)=/, "alertas.html": /[?&]pet=/, "negocios.html": /[?&](tipo|novo|insights|planos)=/, "suporte.html": /[?&](chamado|aviso)=/, "usuarios.html": /[?&]acao=/ };
const nasceAberta = (u) => !!NASCE[nomeArq(u)]?.test(u.search);
const jaAbriu = (w) => { try { return !!(w.history.state?.hfCamadas || w.document.querySelector(".vt-modal, .visor-exp, .topico, .reels, .story-visor, .folha.aberta, .ent-folha, .pl-fundo, .dc-fundo")); } catch { return false; } };
function abrirPagina(href, w, { aoFechar = null, semAtalho = false } = {}) {
  let u; try { u = new URL(href, w.location.href); } catch { return false; }
  const p = nomeArq(u), q = u.searchParams; if (u.origin !== location.origin || !/^[\w-]+\.html$/.test(p)) return false;
  const c = p === "mensagens.html" && !q.get("volta") ? q.get("conversa") : ""; if (c && w !== quadros.mensagens?.contentWindow && /^[\w-]+$/.test(c)) return S.abrirConversa(c) !== false;
  // Publicação e flash: no quadro do Diário, que já está carregado, direto na publicação (antes baixava o Diário inteiro de novo e passava por ele).
  if (!semAtalho && p === "feed.html" && w !== quadros.feed?.contentWindow && [...q.keys()].length === 1 && (q.get("post") || q.get("flash"))) {
    (q.get("post") ? abrirPublicacao(q.get("post")) : abrirFlash(q.get("flash"), "")).then((ok) => { if (!ok && !abrirPagina(u.href, w, { semAtalho: true })) w.location.href = u.href; });
    return true;
  }
  if (/^(comunidade|mural)\.html$/.test(p) && w !== quadros.mural?.contentWindow && abrirComunidade(q)) return true;
  if (!Object.values(quadros).some((f) => f.contentWindow === w)) return false; // já está na de cima: segue nela
  if (pagina) return true;
  if (NAO_SOBE.test(p) || abaDaUrl(u) || (p === "usuarios.html" && !q.get("perfil")) || (p === "mensagens.html" && !q.get("conversa"))) return false;
  if (p === nomeArq(w.location) && u.search === w.location.search) return false; // só mudou o #
  const f = document.createElement("iframe"), n = ++vezPagina, eu = pagina = { n, f, aoFechar, mostrou: false };
  f.className = "hf-quadro pagina-cima"; f.dataset.id = "pagina"; f.title = "Página"; if (perfilCima) f.style.zIndex = "25";
  f.setAttribute("allow", "camera; microphone; geolocation; clipboard-read; clipboard-write; fullscreen; autoplay; web-share"); f.setAttribute("allowfullscreen", "");
  history.pushState({ ...(history.state || {}), hfPagina: n, hfBase: false, hfGuarda: false }, "", location.href);
  f.src = u.href; f.addEventListener("load", () => carregouPagina(eu)); document.body.appendChild(f); preparar(f);
  // O app ainda tem o último desenho dela: aparece já, e a tela de baixo sabe que saiu da frente (senão, voltando logo, ela não reaparecia).
  const nasce = nasceAberta(u);
  if (!nasce && cima?.lembra(u)) { cimas.set("pagina", 1); if (COM_BARRA.test(p)) segurarFaixa(eu); cima.conferir(); telas?.conferir(); diario?.conferir(); comunidade?.conferir(); casaApp?.conferir(); msgs?.conferir(); }
  else mostrarEspera(true, "Abrindo", COM_BARRA.test(p) ? 1200 : 500, COM_BARRA.test(p)); // sem sinal nenhum a pessoa tocava de novo
  // Aparece quando já tem o que mostrar (a proteção de login deixa a página invisível até conferir).
  const t0 = Date.now(), olhar = () => {
    if (pagina !== eu || eu.mostrou) return; let ok = Date.now() - t0 > 5000;
    ok ||= desenhada(f);
    if (ok && nasce && Date.now() - t0 < 4500) ok = jaAbriu(f.contentWindow);
    // As que são "do app" aparecem prontas (com o conteúdo e a barra), não a página vazia montando.
    if (ok && !nasce && Date.now() - t0 < 5000 && (DO_APP.test(p) || (INFO.test(p) && cima?.app?.ligada()))) try { const j = f.contentWindow, d = j.document; ok = cima?.app?.ligada() ? j.__hfTelaPronta === true || !(DO_APP.test(nomeArq(j.location)) || INFO.test(nomeArq(j.location))) : j.__hfTelaPronta === true || !!d.getElementById("barraRede"); } catch {}
    if (!ok) { setTimeout(olhar, 40); return; }
    eu.mostrou = true; document.body.classList.add("com-pagina"); mostrarEspera(false); pintarInsets(f.contentWindow); f.classList.add("por-cima"); cimas.set("pagina", 1);
    visivel(QUADRO_DE[atual], false); if (perfilCima) visivel("perfil", false); soltarBarra(); msgs?.conferir(); telas?.conferir(); diario?.conferir(); comunidade?.conferir(); casaApp?.conferir(); cima?.conferir();
  };
  olhar(); return true;
}
const desenhada = (f) => { try { const w = f.contentWindow, d = w.document, cs = w.getComputedStyle(d.documentElement); return w.location.href !== "about:blank" && d.readyState !== "loading" && !!d.body?.firstElementChild && cs.visibility !== "hidden" && cs.display !== "none"; } catch { return false; } }; // ainda sem documento: não (dizia que sim e aparecia a tela preta)
// De uma vitrine para outra (Freelances → Delivery...): a nova carrega por trás e só então toma o lugar. Trocando dentro do mesmo quadro aparecia o Explorar
// no meio e depois a tela preta (vídeo do dono, 27/12/2026). O voltar sai da vitrine de vez, sem repassar uma por uma.
const VITRINE = /^(servicos|delivery|shopping|imoveis|saude|automotivo)\.html$/;
let vindo = null; // o quadro que está carregando por trás
function trocarPagina(u) {
  const eu = pagina; if (!eu?.mostrou) return false;
  vindo?.remove(); const f = vindo = eu.f.cloneNode(false); f.classList.remove("por-cima"); f.src = u.href; document.body.appendChild(f); preparar(f);
  const t0 = Date.now(), olhar = () => {
    if (vindo !== f) return; if (pagina !== eu) { vindo = null; f.remove(); return; }
    if (!desenhada(f) && Date.now() - t0 < 6000) { setTimeout(olhar, 40); return; }
    // Dois quadros desenhada por trás antes de aparecer.
    const velha = eu.f; vindo = null; eu.f = f; f.style.zIndex = velha.style.zIndex; f.addEventListener("load", () => carregouPagina(eu)); carregouPagina(eu); velha.style.zIndex = String((Number(velha.style.zIndex) || 15) + 1); f.classList.add("por-cima");
    requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(() => velha.remove(), 30)));
  };
  olhar(); return true;
}
function carregouPagina(eu) {
  if (pagina !== eu) return; let w, l; try { w = eu.f.contentWindow; l = w.location; } catch { return; }
  const p = nomeArq(l); if (CONTA.test(p)) { location.href = l.href; return; }
  const k = abaDaUrl(l); if (k) { S.ir(k); return; } // foi parar numa aba
  cima?.conferir(); // Suporte → Central de ajuda e de volta: a tela do app sai e entra com a página
  pintarInsets(w); guiar(w); document.title = w.document.title || "Help Floripa";
  try { w.addEventListener("pointerdown", () => dispatchEvent(new Event("pointerdown")), { capture: true }); w.addEventListener("keydown", () => dispatchEvent(new Event("keydown")), { capture: true }); } catch {}
  // Página que já nasce com uma tela aberta (presente para Fulano, corrida...): fechou sem mexer em nada, volta de vez, sem parar na página de trás dela.
  if (eu.viu) return; eu.viu = true; let janela = false, mexeu = false; const tem = () => { try { return !!w.history.state?.hfCamadas; } catch { return false; } };
  w.addEventListener("click", (e) => { if (!e.target.closest?.("[data-fechar]")) mexeu = true; }, true); w.addEventListener("input", () => { mexeu = true; }, true);
  let vezes = 0; const olho = setInterval(() => { if (pagina !== eu || mexeu || janela || ++vezes > 40) return clearInterval(olho); janela = tem(); }, 100);
  w.addEventListener("popstate", () => { if (janela && !mexeu && !tem()) setTimeout(() => { if (pagina === eu && !mexeu && !tem()) { janela = false; history.back(); } }, 0); });
}
// Página que não conhece a rede (vitrine, Início...): link para uma aba troca de aba em vez de abrir a rede dentro dela mesma.
function guiar(w) {
  try {
    if (w.__hfGuiada === w.document) return; w.__hfGuiada = w.document;
    w.document.addEventListener("click", (e) => {
      if (e.defaultPrevented || e.button > 0 || e.metaKey || e.ctrlKey) return; const a = e.target.closest?.("a[href]"); if (!a || a.target === "_blank" || a.hasAttribute("download")) return;
      let u; try { u = new URL(a.href); } catch { return; } if (u.origin !== location.origin) return;
      if (pagina?.f.contentWindow === w && VITRINE.test(nomeArq(u)) && VITRINE.test(nomeArq(w.location)) && !u.search && nomeArq(u) !== nomeArq(w.location) && trocarPagina(u)) {
        e.preventDefault(); if (a.matches(".classe-link")) for (const x of w.document.querySelectorAll(".classe-link")) x.toggleAttribute("aria-current", false) || (x === a && x.setAttribute("aria-current", "page")); return; // a aba tocada acende já
      }
      const k = abaDaUrl(u); if (!ABAS.includes(k)) return;
      e.preventDefault(); S.ir(k);
    });
  } catch {}
}
function descerPagina() {
  const p = pagina; if (!p) return; pagina = null; soltarFaixa(); vindo?.remove(); vindo = null; document.body.classList.remove("com-pagina"); cima?.fechou(); if (!trocando) mostrarEspera(false); cimas.delete("pagina"); p.f.classList.remove("por-cima"); try { if (/^(configuracoes|social)\.html$/.test(nomeArq(p.f.contentWindow.location))) quadros.perfil?.contentWindow.__hfRelerPerfil?.(); } catch {} // o que mudou lá aparece no Perfil, que não recarrega mais
  visivel(perfilCima ? "perfil" : QUADRO_DE[atual], true); msgs?.conferir(); telas?.conferir(); diario?.conferir(); comunidade?.conferir(); casaApp?.conferir(); cima?.conferir(); conferirBarra();
  try { document.title = quadros[QUADRO_DE[atual]].contentDocument.title || "Help Floripa"; } catch {}
  setTimeout(() => p.f.remove(), 1500); try { p.aoFechar?.(); } catch {}
}
// Ir para outra aba com uma página (ou o perfil de alguém) por cima: a aba nova entra por baixo ANTES de o que está na frente sair. Antes a de baixo
// aparecia no meio: do cartão do duo, "Mensagem" passava pelo Perfil e pela lista de conversas (28/12/2026, pedido do dono).
let trocando = false;
function trocar(k, fn, op) {
  if (!pagina && !perfilCima && !menuAberto()) return fn();
  trocando = true; if (k && !(perfilCima && k === "perfil")) ir(k, { ...op, historico: false });
  const t = setTimeout(() => { trocando = false; }, 3000);
  semPagina(() => semPerfil(() => semMenu(() => { clearTimeout(t); trocando = false; fn(); })));
}
// O menu lateral do Início fica aberto por trás da página aberta por ele (o voltar cai nele); trocar de aba fecha.
const menuAberto = () => { try { const w = quadros.inicio?.contentWindow; return w?.document.body.classList.contains("gaveta-aberta") ? w : null; } catch { return null; } };
function semMenu(fn) {
  const w = menuAberto();
  if (!w) return fn();
  let feito = false; const segue = () => { if (feito) return; feito = true; try { w.removeEventListener("popstate", segue); } catch {} setTimeout(fn, 0); };
  const passo = !!w.history.state?.hfCamadas; if (passo) w.addEventListener("popstate", segue); try { w.__hfFecharMenu?.(true); } catch {} setTimeout(segue, passo ? 350 : 0);
}
// Tampa lisa, sem mostrar as telas do caminho; a rodinha só entra se demorar.
function cortina(texto) { mostrarEspera(true, texto, 0); espera?.el?.classList.add("lisa"); }
// Trocar de aba com ela aberta: sai da frente já, e os passos dela saem do histórico antes.
function semPagina(fn) {
  const p = pagina; if (!p) return fn(); descerPagina(); let i = 0;
  const passo = () => { if (history.state?.hfPagina !== p.n || ++i > 12) { fn(); return; } history.back(); setTimeout(passo, 70); }; passo(); return true;
}

let espera = null;
function mostrarEspera(sim, texto = "Abrindo o flash", depois = 140, comBarra = false) {
  if (!sim) { clearTimeout(espera?.t); espera?.el?.remove(); espera = null; return; }
  if (espera?.el) return; clearTimeout(espera?.t);
  const por = () => {
    const e = document.createElement("div"); e.className = "hf-flash-espera"; e.setAttribute("role", "status"); e.setAttribute("aria-label", texto);
    e.innerHTML = "<span></span>"; if (comBarra) { e.classList.add("com-barra"); try { e.style.bottom = (barraDe(quadros[QUADRO_DE[atual]])?.offsetHeight || 0) + "px"; } catch {} if (pagina && !pagina.mostrou) segurarFaixa(pagina); } document.body.appendChild(e); espera ||= {}; espera.el = e;
  };
  if (depois) espera = { t: setTimeout(por, depois) }; else por();
}
async function abrirFlash(id, texto, { repostar = false } = {}) {
  if (!/^[A-Za-z0-9]{1,64}$/.test(String(id || ""))) return false;
  mostrarEspera(true);
  const w = await janelaDoFeed(quadros.feed?.dataset.carregou ? 1500 : 12000);
  if (!w) { mostrarEspera(false); return false; }
  let subiu = false;
  const descer = () => { if (subiu) { subiu = false; porCima(w, false); } };
  try {
    const ok = repostar
      ? await w.__hfRepostarFlash?.(id, { aoAbrir: () => { subiu = true; porCima(w, true); mostrarEspera(false); }, aoFechar: descer })
      : await w.__hfAbrirFlashId(id, {
        texto,
        aoAbrir: () => { subiu = true; porCima(w, true); mostrarEspera(false); },
        aoFechar: descer,
        aviso: (m) => avisar(m)
      });
    mostrarEspera(false);
    if (!ok) descer(); // não abriu (saiu do ar...): o aviso já apareceu, o chat continua como estava
    return true;
  } catch (e) { console.warn("[Rede] flash", e); mostrarEspera(false); descer(); return false; }
}
// Publicação tocada nas Notificações (27/12/2026): mesmo jeito do flash. Abre no quadro do Diário, que já está carregado, por cima de tudo; o voltar cai nas
// Notificações como estavam. false = não deu: quem chamou abre o link.
async function abrirPublicacao(id) {
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(String(id || "")) || cimas.has("feed")) return false;
  mostrarEspera(true, "Abrindo a publicação");
  const w = await janelaDoFeed(quadros.feed?.dataset.carregou ? 1500 : 9000); let subiu = false, deu = false;
  const descer = () => { if (subiu) { subiu = false; porCima(w, false); } };
  try { if (w?.__hfAbrirPub) { deu = true; await w.__hfAbrirPub(id, { aoAbrir: () => { subiu = true; porCima(w, true); mostrarEspera(false); }, aoFechar: descer, aviso: avisar }); } }
  catch (e) { console.warn("[Rede] publicação", e); descer(); deu = false; }
  mostrarEspera(false); return deu;
}
// Aviso curto da casca (quando o flash não abre: saiu do ar, sem permissão...).
function avisar(m) {
  const t = document.createElement("div"); t.className = "hf-aviso-rede"; t.setAttribute("role", "status"); t.textContent = m;
  document.body.appendChild(t); setTimeout(() => t.classList.add("sai"), 2600); setTimeout(() => t.remove(), 3000);
}

// ---------- conversa pedida por outra aba (25/12/2026, print do dono) ----------
// "Mensagem" no Meu diário, no cartão do duo, no Help...: abre a conversa na aba Mensagens (no app, a tela dele). Antes era uma
// gaveta por cima, com dois títulos "Mensagens".
function abrirConversa(id) {
  if (!/^[A-Za-z0-9_-]{1,160}$/.test(String(id || ""))) return false;
  cortina("Abrindo a conversa"); // antes a lista de conversas aparecia no meio
  ir("mensagens", { manter: true });
  if (msgs.ligada() && msgs.chegando()) { mostrarEspera(false); window.__hfMsgNativa({ acao: "conversa", conversa: id }); return true; } // a página ainda carrega: o app já mostra a conversa
  const t0 = Date.now();
  const passo = () => {
    let w = null; try { const j = noMensagens() && quadros.mensagens.contentWindow; if (j && j.__hfMsgPronta?.()) w = j; } catch {}
    if (w) { const fim = () => { mostrarEspera(false); msgs.conferir(); }; Promise.resolve(w.__hfDaNativa({ acao: "conversa", conversa: id })).then(fim, fim); msgs.conferir(); return; }
    if (atual === "mensagens" && Date.now() - t0 < 25000) setTimeout(passo, 80); else mostrarEspera(false); // trocou de aba enquanto esperava: desiste
  };
  passo(); return true;
}

// ---------- cópia da barra de baixo (segura o lugar enquanto a página do quadro troca) ----------
const barraDe = (q) => { try { return q.contentDocument?.getElementById("barraRede") || null; } catch { return null; } };
// Cópia da barra com o estilo já calculado (a de dentro do quadro seria cortada na beirada dele).
const CORES = new Set(["color", "stroke", "fill", "-webkit-text-fill-color", "caret-color", "text-decoration-color", "text-emphasis-color", "outline-color", "column-rule-color", "-webkit-text-stroke-color"]);
function copiarEstilo(orig, copia, raiz) {
  const w = orig.ownerDocument.defaultView, cs = w.getComputedStyle(orig);
  const cor = cs.getPropertyValue("color");
  const corPai = !raiz && orig.parentElement ? w.getComputedStyle(orig.parentElement).getPropertyValue("color") : null;
  let t = "";
  for (let i = 0; i < cs.length; i++) {
    const p = cs[i];
    if (p.startsWith("--") || p.startsWith("transition") || p.startsWith("animation")) continue;
    const v = cs.getPropertyValue(p);
    // Cor igual à do item: fica "currentColor"/herdada (assim acender o item muda tudo dentro dele).
    if (corPai !== null && CORES.has(p) && v === cor) { if (p === "color" && v === corPai) continue; t += `${p}:${p === "color" ? v : "currentcolor"};`; continue; }
    t += `${p}:${v};`;
  }
  copia.style.cssText = t;
  const fo = [...orig.children], fc = [...copia.children];
  fo.forEach((x, i) => fc[i] && copiarEstilo(x, fc[i], false));
}
// Os ícones <use href="#..."> apontam para o desenho que está DENTRO do quadro: a cópia leva o desenho junto
// (sem isso a barra copiada do Mensagens, que usa <use>, ficava sem os ícones durante o deslize).
function trazerDesenhos(c, doc) {
  c.querySelectorAll("use").forEach((u) => {
    const id = (u.getAttribute("href") || u.getAttribute("xlink:href") || "").replace(/^#/, "");
    const sym = id && doc.getElementById(id), svg = u.ownerSVGElement;
    if (!sym || !svg) return;
    if (sym.getAttribute("viewBox") && !svg.getAttribute("viewBox")) svg.setAttribute("viewBox", sym.getAttribute("viewBox"));
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    for (const at of ["fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin"]) if (sym.getAttribute(at)) g.setAttribute(at, sym.getAttribute(at));
    g.innerHTML = sym.innerHTML;
    u.replaceWith(g);
  });
}
function copiaDaBarra(b) {
  try {
    const r = b.getBoundingClientRect();
    if (!r.width) return null;
    const c = b.cloneNode(true);
    c.removeAttribute("id"); c.querySelectorAll("[id]").forEach((x) => x.removeAttribute("id"));
    c.setAttribute("aria-hidden", "true");
    copiarEstilo(b, c, true);
    Object.assign(c.style, { position: "fixed", left: r.left + "px", top: r.top + "px", width: r.width + "px", height: r.height + "px", right: "auto", bottom: "auto", margin: "0", transform: "none", translate: "none", zIndex: "20", pointerEvents: "none", boxSizing: "border-box" });
    const w = b.ownerDocument.defaultView;
    const cor = (sel) => { const a = b.querySelector(sel); return a ? w.getComputedStyle(a).color : ""; };
    c._corAtiva = cor("[aria-current='page']") || "#00adee";
    c._corNormal = cor("[data-barra]:not([aria-current])") || "#8fa0ab";
    const at = b.querySelector("[aria-current='page']");
    c._fundoAtivo = at ? w.getComputedStyle(at).backgroundColor : "transparent";
    trazerDesenhos(c, b.ownerDocument);
    c.querySelectorAll("[data-barra]").forEach((a) => encher(a, a.getAttribute("aria-current") === "page"));
    document.body.appendChild(c);
    return c;
  } catch { return null; }
}
// O topo (header.topo) fica PARADO durante o deslize, como no X: uma cópia do topo da aba que sai fica por cima e a
// da aba que entra aparece por cima dela aos poucos (os topos do Diário, Comunidade e Perfil são iguais, então a troca
// não se vê). Os ícones <use href="#..."> apontam para o desenho que está DENTRO do quadro: a cópia leva o desenho junto.
// O Mensagens não tem header.topo: o topo dele é a .side-top (mesma altura), que também fica parada no deslize.
// O ícone da aba aberta é cheio (as mesmas variáveis do CSS da barra).
function encher(a, on) { for (const [k, v] of [["--cheio", "currentColor"], ["--miolo", escuroAgora() ? "#000" : "#fff"], ["--grosso", "2.9"]]) if (on) a.style.setProperty(k, v); else a.style.removeProperty(k); }
// Mensagens no app do Android: a lista desenhada pelo app fica por cima do quadro do Mensagens (msgs-nativa.js). Um modelo só em
// todo caminho; em 22/12/2026 houve uma lista nativa em outra tela, e o toque mostrava uma e o gesto a outra: não voltar a isso.
const msgs = ligarMsgsNativa({
  quadro: () => quadros.mensagens,
  naAba: () => atual === "mensagens",
  livre: () => !cimas.size && !document.querySelector(".hfm, .hf-flash-espera"),
  escuro: () => escuroAgora(),
  comecar: () => false, mover: () => {}, terminar: () => {}, // o gesto troca Pessoal | Negócios | Chamadas e quem faz é a própria lista do app (MsgLista)
  ir: (k) => ir(k, { manter: true }),
});
// Perfil no app: mesmo jeito, com o desenho vindo da própria página (telas-nativas.js).
const nasAbasDeCima = (id, aba) => ({ // o dedo para o lado troca as abas de cima, dentro da própria página (deslizar-flash.js)
  comecar: (lado) => { try { return atual === aba && quadros[id].contentWindow.__hfGestoApp?.comecar(lado) === true; } catch { return false; } },
  mover: (dx) => { try { quadros[id].contentWindow.__hfGestoApp?.mover(dx); } catch {} },
  terminar: (vai, v) => { try { quadros[id].contentWindow.__hfGestoApp?.terminar(vai, v); } catch {} },
});
// Alguém tocado numa página de cima (Notificações, Meu diário): o perfil está na frente dela, e é a tela dele que o app mostra. (z 25 = o contrário: a página
// foi aberta de dentro do perfil.) Antes o app continuava mostrando a página, com o perfil escondido atrás. 27/12/2026.
const perfilSobrePagina = () => !!perfilCima && !!pagina?.mostrou && pagina.f.style.zIndex !== "25";
const telas = ligarTelasNativas({
  id: "perfil", quadro: () => quadros.perfil,
  naAba: () => atual === "perfil" || (!!perfilCima && cimas.has("perfil")), // o perfil de alguém por cima de outra aba também
  livre: () => (!cimas.size || (!!perfilCima && atual !== "perfil" && cimas.get("perfil") === 1 && (cimas.size === 1 || (cimas.size === 2 && perfilSobrePagina())))) && !document.querySelector(".hfm, .hf-flash-espera"),
  escuro: () => escuroAgora(), ...nasAbasDeCima("perfil", "perfil"),
});
// Diário e Explorar no app (26 e 27/12/2026): duas telas dele, no mesmo quadro (a página diz qual).
const diario = ligarTelasNativas({
  id: "feed", quadro: () => quadros.feed,
  naAba: () => atual === "diario" || atual === "explorar",
  livre: () => !cimas.size && !document.querySelector(".hfm, .hf-flash-espera"),
  escuro: () => escuroAgora(), ...nasAbasDeCima("feed", "diario"),
});
// Comunidade no app (27/12/2026): só depende do desenho da página, vale para o app que já tem o Diário.
const comunidade = ligarTelasNativas({
  id: "mural", quadro: () => quadros.mural,
  naAba: () => atual === "comunidade",
  livre: () => !cimas.size && !document.querySelector(".hfm, .hf-flash-espera"),
  escuro: () => escuroAgora(), ...nasAbasDeCima("mural", "comunidade"),
});
// Início no app (01/01/2027, pedido do dono): a 1ª aba. Só depende do desenho da página, como a Comunidade.
const casaApp = ligarTelasNativas({
  id: "inicio", quadro: () => quadros.inicio,
  naAba: () => atual === "inicio",
  livre: () => !cimas.size && !document.querySelector(".hfm, .hf-flash-espera"),
  escuro: () => escuroAgora(), comecar: () => false, mover() {}, terminar() {},
});
// Suporte e Notas no app (27/12/2026, pedido do dono): abrem por cima da aba, no quadro só delas.
const cima = ligarTelasNativas({
  id: "pagina", quadro: () => pagina?.f || null,
  naAba: () => !!pagina,
  livre: () => [...cimas].every(([k, n]) => k === "pagina" || (k === "perfil" && n === 1 && !!perfilCima && !perfilSobrePagina())) /* aberta de dentro do perfil de alguém */ && !document.querySelector(".hfm, .hf-flash-espera"),
  escuro: () => escuroAgora(), comecar: () => false, mover() {}, terminar() {},
});
S.telaApp = telas.app;
S.telaAppDe = (w) => { try { return w === pagina?.f.contentWindow ? (/\/(suporte|notas|configuracoes|social|notificacoes|negocios|presentes|alertas|reclamacoes|servicos|delivery|shopping|imoveis|saude|automotivo|ajuda|seguranca|sobre|termos|privacidade|contato|diretrizes|como-ordenamos|clientes|profissionais|socios-parcerias)\.html$/.test(w.location.pathname) ? cima.app : null) : w === quadros.feed?.contentWindow ? diario.app : w === quadros.mural?.contentWindow ? comunidade.app : w === quadros.inicio?.contentWindow ? casaApp.app : telas.app; } catch { return telas.app; } };
window.__hfTelasApp = (o) => (cima.dono() ? cima : diario.dono() ? diario : comunidade.dono() ? comunidade : casaApp.dono() ? casaApp : telas).doApp(o);
S.msgApp = msgs.app;
S.msgMudou = () => msgs.mudou();
S.msgFiltrar = (f) => msgs.filtrar(f);
S.msgTopo = () => msgs.topo();
S.msgConferir = () => { msgs.preparar(); msgs.conferir(); };

conteudo.then(() => setTimeout(() => { msgs.preparar(); telas.preparar(); diario.preparar(); comunidade.preparar(); casaApp.preparar(); }, 900)); // a tela do Mensagens fica pronta antes do 1º toque na aba

// No app: deixa o Firebase do celular pronto um pouco depois de a rede abrir (as ligações nativas usam).
if (window.Capacitor?.isNativePlatform?.()) conteudo.then(() => setTimeout(() => {
  for (const q of Object.values(quadros)) {
    try { const w = q.contentWindow; if (w?.__hfNativaPronta && w.firebaseAuth?.currentUser?.uid) { w.__hfNativaPronta().catch?.(() => {}); return; } } catch {}
  }
}, 3000));

Object.assign(S, {
  ABAS, NOMES,
  ir: (k) => { trocar(k, () => ir(k)); },
  // O feed trocou entre Diário e Explorar por dentro (barra-rede.js marcarBarra).
  marcou(k, w) { if (!ABAS.includes(k) || quadros[QUADRO_DE[k]]?.contentWindow !== w || QUADRO_DE[atual] !== QUADRO_DE[k]) return; if (k !== atual) { atual = k; marcarHistorico(k); } },
  // Link clicado dentro de um quadro: "aqui" (deixa o quadro seguir), uma aba (troca) ou null (o quadro abre a página).
  destinoDe(href, w) {
    let u; try { u = new URL(href, location.href); } catch { return null; }
    if (u.origin !== location.origin) return null;
    const k = abaDaUrl(u);
    if (!k) return null;
    const id = QUADRO_DE[k];
    if (quadros[id]?.contentWindow === w && emCasa(id)) return "aqui";
    return k;
  },
  nomeDe: (k) => NOMES[k] || "",
  porCima, abrirFlash, abrirPublicacao, abrirPerfil, perfilFechou: descerPerfil, abrirPagina, abrirConversa: (id) => (perfilCima || pagina ? (cortina("Abrindo a conversa"), trocar("mensagens", () => abrirConversa(id), { manter: true }), true) : abrirConversa(id)),
  // Ligação minimizada: a pílula fica AQUI, na página de cima, por cima de todas as abas (chamadas.js minimizar).
  chamadaMini: (dados) => criarMini(document, dados),
});
Object.defineProperty(S, "atual", { get: () => atual }); // (Object.assign copiaria só o valor de agora)

// Sino compartilhado: só UMA aba (a primeira que abriu) ouve as fontes do sino no Firebase e repassa os avisos para as
// outras (antes as 4 abas liam tudo, 4 vezes). Se a aba dona sair (trocou de página), outra assume.
S.sino = (() => {
  let dono = null, estado = null, vistos = 0;
  const assin = new Map(); // janela → { receber, assumir, aoVistos }
  const viva = (w) => { try { return !!w && !w.closed && !!w.document; } catch { return false; } };
  const copia = (x) => { try { return structuredClone(x); } catch { return JSON.parse(JSON.stringify(x)); } };
  return {
    temDono: () => viva(dono),
    virarDono(w) { dono = w; },
    assinar(w, opc) { assin.set(w, opc); if (estado) try { opc.receber(copia(estado), vistos); } catch {} },
    publicar(w, est, v) {
      if (w !== dono) return;
      estado = copia(est); vistos = Math.max(vistos, v || 0);
      for (const [x, a] of assin) { if (!viva(x)) { assin.delete(x); continue; } try { a.receber(copia(estado), vistos); } catch {} }
    },
    marcarVistos(t) {
      vistos = Math.max(vistos, t);
      for (const [x, a] of assin) { if (viva(x)) try { a.aoVistos?.(t); } catch {} }
      try { dono?.dispatchEvent(new CustomEvent("hf:sino-vistos", { detail: t })); } catch {}
    },
    largar(w) {
      assin.delete(w);
      if (w !== dono) return;
      dono = null; estado = null;
      for (const [x, a] of assin) { if (!viva(x)) { assin.delete(x); continue; } assin.delete(x); try { a.assumir(); } catch {} break; }
    },
  };
})();

// "Voltar" entre as abas (o passo de sair do Diário).
// Um painel das Mensagens que está fechando (segurarAba) ou aberto não troca a aba: o passo dele divide o histórico com a casca e
// às vezes o "voltar" cai no passo daqui (aparecia o Perfil/Início com o painel ainda aberto por trás). 23/12/2026.
let segura = 0;
S.segurarAba = () => { segura = Date.now() + 700; };
addEventListener("popstate", () => {
  if (pagina && history.state?.hfPagina !== pagina.n) descerPagina();
  const k = history.state?.hfAba;
  if (trocando) return;
  if (perfilCima && k && k !== atual) descerPerfil();
  if (!k || k === atual) return; // passo sem aba (proteção de saída): fica onde está
  let ficou = Date.now() < segura;
  if (!ficou && QUADRO_DE[atual] === "mensagens") { try { ficou = !!quadros.mensagens?.contentWindow.__hfFecharPainelRede?.(); } catch {} }
  if (ficou) { segura = 0; history.replaceState({ ...history.state, hfAba: atual }, "", `rede.html?aba=${atual}`); return; }
  ir(k, { historico: false });
});

// Tema da casca: as barras do celular (status e navegação) e o fundo atrás das abas seguem o tema escolhido. A troca é
// gravada por uma das abas (Configurações, Mensagens, menu) e chega aqui pelo evento storage.
const escuroAgora = () => { let t = "sistema"; try { t = JSON.parse(localStorage.getItem("hf-chat-config") || "{}").tema || "sistema"; } catch {} return t === "escuro" || (t === "sistema" && matchMedia("(prefers-color-scheme: dark)").matches); };
function pintarTemaCasca() {
  const e = escuroAgora(), h = document.documentElement;
  h.dataset.theme = e ? "dark" : "light"; h.style.colorScheme = e ? "dark" : "light";
  let m = document.querySelector('meta[name="theme-color"]');
  if (!m) { m = document.createElement("meta"); m.name = "theme-color"; document.head.appendChild(m); }
  m.content = e ? "#000000" : "#ffffff";
}
pintarTemaCasca();
addEventListener("storage", (e) => { if (e.key === "hf-chat-config") pintarTemaCasca(); });
matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", pintarTemaCasca);
history.replaceState({ ...(history.state || {}), hfPagina: undefined /* recarregou com uma página aberta: ela não está mais aqui */, hfAba: primeira }, "", `rede.html?aba=${primeira}`);
ir(primeira, { historico: false });
guardarSaida();
