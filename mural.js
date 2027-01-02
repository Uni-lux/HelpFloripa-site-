// =====================================================
// Comunidade (mural.html, item "Comunidade" da barra de baixo): doações, trocas, pedidos de ajuda, quartos para dividir e
// achados e perdidos, perto de você. Refeita em 27/12/2026 no estilo do Explorar: abas em texto por tipo, anúncios em linhas,
// busca numa tela por cima, seus anúncios numa folha; desenhada também pelo app do Android (tela-nativa.js).
// Os dados são os mesmos da Comunidade (coleção comunidade, comunidade.html): publicar, ver o anúncio inteiro e
// chamar no chat acontecem lá (comunidade.html?novo=TIPO&volta=mural · ?item=ID). Sem venda e sem cobrança.
// Leituras: cidade → estado → Brasil (por-local.js, mesmo cache da comunidade.html) e os perfis dos autores em lote.
// =====================================================
import { ligarPuxar } from "./puxar-atualizar.js?v=32";
import { maisNovo, marcoOu, haNovidade, pilulaNovidades, conferirDeTempos } from "./novidades.js?v=1";
import { $, el, toast, fb, eu, dados, escondido, iniciarRede, montarBarraRede, pintarBarraRede, ouvirAvisos, abrirFolha, fecharFolha, abrirOpcoes, nomeCurto, ganchos } from "./rede.js?v=290";
import { CAT_COM, comunidadeNoAr, iconeCom } from "./comunidade-cartao.js?v=4";
import { lerPorLocal } from "./por-local.js?v=2";
import { docsComValidade, docsPorIds, buscarDeNovo, leitorRapido } from "./leituras.js?v=10";
import { lerLocal, rotuloLocal, escolherLocal, aoMudarLocal, atualizarPeloGps, salvarLocal, marcarManual } from "./local-escolhido.js?v=3";
import { buscarNoServidor, semAcento } from "./busca.js?v=1";
import { minhaPosicao, comDistancia, textoDistancia, pedirLocalizacao, esquecerPosicao, posicaoGuardada } from "./perto.js?v=3";
import { segurarTile } from "./previa-pub.js?v=23";
import { ligarTelaNativa } from "./tela-nativa.js?v=25";

const POR_VEZ = 20;
// Nome da aba e da opção no "+".
const TIPOS = {
  doacao: { aba: "Doações", chamada: "Doar", icone: "presente" },
  troca: { aba: "Trocas", chamada: "Trocar", icone: "troca" },
  pedido: { aba: "Pedidos", chamada: "Pedir ajuda", icone: "mao" },
  quarto: { aba: "Quartos", chamada: "Dividir quarto", icone: "cama" },
  achados: { aba: "Achados", chamada: "Perdi ou encontrei", icone: "lupa" }
};
const ms = (t) => t?.toMillis?.() ?? (t?.seconds ? t.seconds * 1000 : 0);
const fotoOk = (u) => typeof u === "string" && (/^data:image\/(jpeg|png|webp);base64,/.test(u) || /^https:\/\/firebasestorage\.googleapis\.com\//.test(u));
const moeda = (v) => Number(v).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: Number(v) % 1 ? 2 : 0 });
function haQuanto(t) {
  const m = Math.max(0, Math.floor((Date.now() - ms(t)) / 60000));
  if (m < 1) return "agora"; if (m < 60) return `há ${m} min`;
  const h = Math.floor(m / 60); if (h < 24) return `há ${h} h`;
  const d = Math.floor(h / 24); return d === 1 ? "ontem" : d < 7 ? `há ${d} dias` : `há ${Math.floor(d / 7)} sem`;
}
// O que a linha diz primeiro: o que é, na palavra mais curta.
function oQue(a) {
  if (a.categoria === "quarto") return Number(a.quarto?.rateio) > 0 ? `Quarto · ${moeda(a.quarto.rateio)}/mês` : "Quarto";
  if (a.categoria === "achados") return a.achado?.tipo === "encontrado" ? "Encontrado" : "Perdido";
  return { doacao: "Doação", troca: "Troca", pedido: "Precisa" }[a.categoria] || "";
}

let todos = [], perfisAut = new Map(), filtro = "", mostrados = POR_VEZ, posEu = null, maisAntigo = null, maisNoServidor = false;
let termo = "", ordem = "recentes", tBusca = 0, telaApp = null, pronto = false, lendoMais = false, falhouMais = false, fimVisto = null;
const link = (k) => `comunidade.html?novo=${k}&volta=mural`;

// ---------- "+": o que publicar ----------
function abrirPublicar() {
  if (filtro) { abrirNaComunidade(link(filtro)); return; } // na aba de um tipo, já é ele
  abrirOpcoes("Publicar", Object.entries(TIPOS).map(([k, t]) => ({ rotulo: t.chamada, icone: t.icone, fn: () => abrirNaComunidade(link(k)) })));
}
function pintarLocal() {
  const l = lerLocal();
  // Só a cidade (sem "/SC") para caber ao lado da busca; o nome inteiro fica no título.
  $("muLocal").querySelector("span").textContent = l.uf ? (l.cidade || rotuloLocal(l)).replace(/\/[A-Z]{2}$/, "") : "Brasil";
  $("muLocal").title = "Você está em " + rotuloLocal(l); $("muLocal").setAttribute("aria-label", "Onde você está: " + rotuloLocal(l));
}

// ---------- abas por tipo (toque ou dedo para o lado) e a ordem ----------
const rolagemDe = {};
function pintarAbas() {
  const w = $("abasCom"), lista = [["", "Tudo"], ...Object.entries(TIPOS).map(([k, t]) => [k, t.aba])];
  if (w.children.length !== lista.length) w.replaceChildren(...lista.map(([k, nome]) => {
    const b = el("button"); b.type = "button"; b.setAttribute("role", "tab"); b.dataset.k = k; b.appendChild(el("span", null, nome));
    b.addEventListener("click", () => irAba(k)); return b;
  }));
  for (const b of w.children) b.setAttribute("aria-selected", String(b.dataset.k === filtro));
}
function irAba(k) {
  if (k === filtro) { scrollTo({ top: 0, behavior: "smooth" }); return; }
  rolagemDe[filtro] = [scrollY, mostrados]; filtro = k; const [y, n] = rolagemDe[k] || [0, POR_VEZ]; mostrados = n; falhouMais = false;
  pintarAbas(); pintarTopo(); pintarLista();
  scrollTo({ top: y, behavior: "instant" }); window.__hfMostrarTopo?.(); telaApp?.ir(y);
}
function escolherOrdem() {
  const por = (o) => { ordem = o; mostrados = POR_VEZ; pintarTopo(); pintarLista(); };
  abrirOpcoes("Ordenar", [
    { rotulo: "Recentes", marcado: ordem === "recentes", fn: () => por("recentes") },
    { rotulo: "Mais perto", marcado: ordem === "perto", fn: async () => {
      if (!posEu) { await pedirLocalizacao().catch(() => null); posEu = await minhaPosicao(dados).catch(() => null); if (posEu) await comDistancia(todos, posEu).catch(() => {}); }
      if (posEu) por("perto"); else toast("Sem a sua localização não dá para ordenar por distância.");
    } }
  ]);
}
function pintarTopo() {
  $("muAlertas").hidden = !!filtro; pintarCombina();
  $("muOrdem").querySelector("span").textContent = ordem === "perto" ? "Mais perto" : "Recentes";
}

// ---------- anúncios ----------
// O lugar escolhido primeiro (cidade, depois estado), e dentro de cada um, os mais novos.
function doLugar(a) { const l = lerLocal(); if (!l.uf) return 0; if (l.cidadeIbge && Number(a.cidadeIbge) === Number(l.cidadeIbge)) return 2; return a.uf === l.uf ? 1 : 0; }
const kmDe = (a) => (Number.isFinite(a._km) ? a._km : Infinity);
const textoDe = (a) => (a._txt ||= semAcento([a.titulo, a.descricao, a.bairro, a.cidade, CAT_COM[a.categoria]?.nome].filter(Boolean).join(" ")));
function visiveis(tipo = filtro, busca = "") {
  const t = semAcento(busca).split(/\s+/).filter(Boolean);
  return todos.filter((a) => comunidadeNoAr(a) && !escondido(a.donoId) && (!tipo || a.categoria === tipo) && t.every((x) => textoDe(a).includes(x)))
    .sort(ordem === "perto" && posEu ? (a, b) => kmDe(a) - kmDe(b) || ms(b.atualizadoEm) - ms(a.atualizadoEm)
      : (a, b) => doLugar(b) - doLugar(a) || ms(b.atualizadoEm || b.criadoEm) - ms(a.atualizadoEm || a.criadoEm));
}
// Onde: a distância quando é de verdade (com o ponto); senão o bairro, e a cidade só se não for a escolhida.
function onde(a) {
  if (Number.isFinite(a._km) && !a._aprox) return textoDistancia(a._km);
  const l = lerLocal(), aqui = l.cidadeIbge && Number(a.cidadeIbge) === Number(l.cidadeIbge);
  return [a.bairro, aqui && a.bairro ? "" : a.cidade].filter(Boolean).join(", ");
}
function fotoDe(a) {
  const f = el("span", "mu-foto"), fotos = (a.fotos || []).filter(fotoOk);
  if (fotos.length) { const i = new Image(); i.src = fotos[0]; i.alt = ""; i.loading = "lazy"; i.decoding = "async"; f.appendChild(i); if (fotos.length > 1) f.appendChild(el("i", "mu-foto-n", String(fotos.length))); }
  else f.appendChild(iconeCom(a.categoria));
  return f;
}
/** Uma linha: foto, título, o que é e onde, quem e quando. nota = texto no lugar de "quem". */
function linha(a, nota = "") {
  const c = CAT_COM[a.categoria] || CAT_COM.doacao, meu = a.donoId === eu?.uid, p = perfisAut.get(a.donoId) || {};
  const l = el("a", "mu-post"); l.href = `comunidade.html?item=${encodeURIComponent(a.id)}&de=mural`; l.dataset.id = a.id; l.dataset.cat = a.categoria;
  const tx = el("span", "mu-tx");
  tx.append(el("strong", null, a.titulo || c.nome), el("small", null, [oQue(a), onde(a)].filter(Boolean).join(" · ")),
    el("small", null, nota || [meu ? "Você" : nomeCurto(p.nome) || "Alguém da comunidade", haQuanto(a.atualizadoEm || a.criadoEm)].join(" · ")));
  l.append(fotoDe(a), tx); const f0 = (a.fotos || [])[0] || ""; l._ass = [a.id, tx.textContent, f0.length, f0.slice(-60), (a.fotos || []).length].join("|");
  segurarTile(l, () => opcoesDe(a));
  return l;
}
function opcoesDe(a) {
  const meu = a.donoId === eu?.uid, nome = nomeCurto(perfisAut.get(a.donoId)?.nome);
  abrirOpcoes(a.titulo || "Anúncio", [
    { rotulo: "Compartilhar", icone: "compartilhar", fn: () => compartilhar(a) },
    !meu && { rotulo: nome ? `Ver perfil de ${nome}` : "Ver perfil", icone: "pessoa", fn: () => ganchos.abrirPerfil(a.donoId) },
    !meu && { rotulo: "Denunciar", icone: "alerta", perigo: true, fn: async () => { const m = await carregarCom(); m.denunciarAnuncio(a); } }
  ]);
}
async function compartilhar(a) {
  const url = new URL(`comunidade.html?item=${encodeURIComponent(a.id)}`, location.href).href;
  const texto = `${a.titulo || "Comunidade"} · Comunidade do Help Floripa`;
  try {
    if (navigator.share) await navigator.share({ title: texto, url });
    else { await navigator.clipboard.writeText(url); toast("Link copiado"); }
  } catch {}
}
let leitura = { erro: false, foraDoAr: 0 };
const botao = (texto, fn) => { const b = el("button", "exp-mais", texto); b.type = "button"; b.addEventListener("click", () => fn(b)); return b; };
function vazio(titulo, texto, ...botoes) { const v = el("div", "exp-vazio mu-vazio"); v.append(el("strong", null, titulo), el("small", null, texto), ...botoes.filter(Boolean)); return v; }
function vazioDaLista() {
  const l = lerLocal(), t = filtro && TIPOS[filtro];
  if (leitura.erro && !todos.length) return vazio("Não deu para carregar", "Confira a internet e tente de novo.", botao("Tentar de novo", async (b) => { b.disabled = true; b.textContent = "Carregando..."; buscarDeNovo(); await carregar().catch(() => {}); pintarTudo(); }));
  // Não promete "nada" quando só não há anúncio NO AR: vencidos e reservados a pessoa ainda pode renovar.
  const texto = leitura.foraDoAr && !filtro ? "Os anúncios daqui já foram combinados ou passaram de 60 dias. Os seus você renova em Meus." : "Quem publicar primeiro aparece para todo mundo daqui.";
  return vazio(t ? `Nada em ${t.aba} por aqui` : "Nada por aqui ainda", texto, botao(t ? t.chamada : "Publicar", abrirPublicar),
    l.uf && botao("Ver em todo o Brasil", () => { salvarLocal({}); marcarManual(true); trocarLugar(); }));
}

// ---------- "Combina com você" (18/11/2026): cruza o que a pessoa publicou com o que tem perto ----------
// Pedido ↔ doação/troca, doação ↔ pedido, troca ↔ troca, perdido ↔ encontrado. Compara as palavras do título (valem
// mais) e da descrição, sem acento e sem palavras comuns. Tudo no aparelho, com o que já foi carregado (sem leitura extra
// além dos anúncios da própria pessoa).
const COMUNS = new Set("para com sem uma umas uns dos das nos nas que por mais muito pouco bem tudo esta este essa esse aqui algo coisa coisas preciso precisa precisando tenho temos doando doacao doar quero troca trocar alguem pessoa favor obrigado obrigada novo nova usado usada bom boa estado".split(" "));
const palavras = (t) => new Set(semAcento(String(t || "")).toLowerCase().split(/[^a-z0-9]+/).filter((w) => w.length >= 4 && !COMUNS.has(w)).map((w) => w.replace(/(oes|aes|ais|eis|s)$/, "")));
const PARES = { pedido: ["doacao", "troca"], doacao: ["pedido"], troca: ["troca", "doacao"], achados: ["achados"] };
let meus = [];
function pontuar(meu, outro) {
  if (!(PARES[meu.categoria] || []).includes(outro.categoria)) return 0;
  if (meu.categoria === "achados" && (meu.achado?.tipo || "perdido") === (outro.achado?.tipo || "perdido")) return 0;
  const ta = palavras(meu.titulo), tb = palavras(outro.titulo), da = palavras(`${meu.titulo} ${meu.descricao}`), db = palavras(`${outro.titulo} ${outro.descricao}`);
  let n = 0; ta.forEach((w) => { if (tb.has(w)) n += 3; else if (db.has(w)) n += 1.5; });
  da.forEach((w) => { if (!ta.has(w) && db.has(w)) n += 0.5; });
  if (n < 3) return 0;
  if (Number.isFinite(outro._km)) n *= outro._km < 5 ? 1.3 : outro._km < 30 ? 1.1 : outro._km > 300 ? 0.7 : 1;
  return n;
}
async function carregarMeus() {
  try { meus = (await fb.getDocs(fb.query(fb.collection(fb.db, "comunidade"), fb.where("donoId", "==", eu.uid), fb.limit(10)))).docs.map((d) => ({ id: d.id, ...d.data() })).filter(comunidadeNoAr); }
  catch { meus = []; }
}
let combinam = new Set(); // já aparecem em "Combina com você": não se repetem na lista
const MEU = { pedido: "Você pediu", doacao: "Você doa", troca: "Você troca", achados: "Você publicou" };
function pintarCombina() {
  const sec = $("muCombina"), pares = [];
  if (!filtro && meus.length) {
    const usados = new Set();
    for (const m of meus) {
      todos.filter((a) => a.donoId !== eu.uid && comunidadeNoAr(a) && !escondido(a.donoId)).map((a) => ({ a, n: pontuar(m, a) })).filter((x) => x.n > 0).sort((x, y) => y.n - x.n).slice(0, 3)
        .forEach((x) => { if (!usados.has(x.a.id)) { usados.add(x.a.id); pares.push({ meu: m, ...x }); } });
    }
  }
  pares.sort((x, y) => y.n - x.n);
  sec.hidden = !pares.length; combinam = new Set(pares.slice(0, 3).map((x) => x.a.id));
  $("muCombinaLista").replaceChildren(...pares.slice(0, 3).map(({ meu, a }) => linha(a, `${MEU[meu.categoria] || "Você publicou"}: ${meu.titulo || ""}`)));
}
// Só troca na tela o que mudou: a linha igual fica (não pisca e o app não recebe tudo de novo).
function porLinhas(w, novas) {
  const assina = (x) => (x._ass ||= x.outerHTML), antes = new Map([...w.children].map((x) => [assina(x), x]));
  const fim = novas.map((n) => antes.get(assina(n)) || n);
  if (fim.length !== w.children.length || fim.some((x, i) => w.children[i] !== x)) w.replaceChildren(...fim);
}
function pintarLista() {
  const todas = visiveis(), lista = todas.length > combinam.size ? todas.filter((a) => !combinam.has(a.id)) : todas;
  porLinhas($("muLista"), lista.length ? lista.slice(0, mostrados).map((a) => linha(a)) : [vazioDaLista()]);
  if (fimVisto) { fimVisto.unobserve($("muFim")); fimVisto.observe($("muFim")); } // continua perto do fim: confere de novo
  // O resto entra sozinho ao chegar perto do fim; o botão fica para quando a leitura falhou ou a aba tem poucos deste tipo.
  $("muMais").hidden = !(lista.length > mostrados || maisNoServidor) || !(falhouMais || (filtro && lista.length <= mostrados));
}
function pintarTudo() { pintarAbas(); pintarTopo(); pintarLista(); if (!$("muBuscaTela").hidden) pintarBusca(); }

// ---------- busca: tela por cima ----------
function abrirBusca() { $("muBuscaTela").hidden = false; document.body.classList.add("travado"); $("muBusca").value = termo = ""; pintarBusca(); $("muBusca").focus(); }
function fecharBusca() { if ($("muBuscaTela").hidden) return; $("muBusca").blur(); $("muBuscaTela").hidden = true; document.body.classList.remove("travado"); termo = ""; }
function pintarBusca(procurando = false) {
  $("muLimpar").hidden = !termo;
  if (!termo) { $("muAchados").replaceChildren(vazio("O que você procura?", "Um item, um bairro ou uma cidade.")); return; }
  const l = visiveis("", termo).slice(0, 60);
  if (l.length) { porLinhas($("muAchados"), l.map((a) => linha(a))); return; }
  $("muAchados").replaceChildren(procurando ? vazio("Procurando...", "Em todo o Brasil.") : vazio(`Nada com “${termo}”`, "Peça na Comunidade: quem tiver pode oferecer.", botao("Pedir ajuda", () => abrirNaComunidade(link("pedido")))));
}
function ligarBusca() {
  $("btnBuscaCom").addEventListener("click", abrirBusca); $("btnBuscaCom")._hfGesto = true; // no app: o teclado só abre depois de um toque de verdade
  $("muBuscaTela").querySelector("[data-fechar]").addEventListener("click", fecharBusca);
  $("muBuscaTela").addEventListener("keydown", (e) => { if (e.key === "Escape" && !document.querySelector(".cm-modal, .folha.aberta")) { e.preventDefault(); e.stopPropagation(); fecharBusca(); } });
  $("muLimpar").addEventListener("click", () => { $("muBusca").value = termo = ""; pintarBusca(); $("muBusca").focus(); });
  // Filtra o que já está aqui na hora e, com 3 letras ou mais, procura em todo o Brasil (busca.js).
  $("muBusca").addEventListener("input", () => {
    termo = $("muBusca").value.trim(); clearTimeout(tBusca);
    const longe = semAcento(termo).length >= 3; pintarBusca(longe);
    if (!longe) return;
    const pedido = termo;
    tBusca = setTimeout(async () => {
      const achados = await buscarNoServidor(fb, "comunidade", pedido).catch(() => []);
      if (pedido !== termo) return;
      const ja = new Set(todos.map((a) => a.id)), novos = achados.filter((a) => !ja.has(a.id));
      await Promise.all([carregarPerfis(novos), posEu ? comDistancia(novos, posEu).catch(() => {}) : null]);
      todos.push(...novos); if (pedido === termo) pintarBusca();
    }, 350);
  });
}

// ---------- seus anúncios ----------
async function abrirMeus() {
  const w = $("muMeus"); if (!w.children.length) w.replaceChildren(vazio("Carregando...", ""));
  abrirFolha("folhaMeus"); await pintarMeus();
}
async function pintarMeus() {
  const w = $("muMeus");
  try {
    const m = await carregarCom(), l = await m.meusAnuncios();
    porLinhas(w, l.length ? l.map((a) => { const x = linha(a, `${m.situacaoDe(a)} · ${haQuanto(a.atualizadoEm || a.criadoEm)}`); x.classList.toggle("fora", !comunidadeNoAr(a)); return x; }) : [vazio("Você ainda não publicou", "O que você publicar aparece aqui para editar, reservar ou encerrar.", botao("Publicar", () => { fecharFolha("folhaMeus"); setTimeout(abrirPublicar, 260); }))]);
  } catch { w.replaceChildren(vazio("Não deu para carregar", "Confira a internet e tente de novo.", botao("Tentar de novo", pintarMeus))); }
}

// ---------- leitura ----------
async function carregarPerfis(lista) {
  const ids = [...new Set(lista.map((a) => a.donoId))].filter((id) => id && !perfisAut.has(id));
  if (!ids.length) return;
  const r = await docsPorIds(fb, "perfis_publicos", ids, 30 * 60000, { velho: 3 * 864e5 }).catch(() => new Map());
  ids.forEach((id) => perfisAut.set(id, r.get(id) || {}));
}
async function carregar(ler = docsComValidade) {
  const { lista, erro, foraDoAr } = await lerPorLocal(fb, ler, { colecao: "comunidade", loc: lerLocal(), limite: 60, minimo: 30, noAr: comunidadeNoAr, chave: "cm" }).catch(() => ({ lista: [], erro: true, foraDoAr: 0 }));
  // Vazio de verdade × não deu para ler × só tem anúncio vencido/reservado: o vazio diz qual é (antes era sempre "ainda não tem").
  leitura = { erro: !!erro, foraDoAr: foraDoAr || 0 };
  todos = lista;
  maisAntigo = todos.reduce((m, a) => { const t = ms(a.atualizadoEm); return t && (!m || t < m) ? t : m; }, 0) || null;
  maisNoServidor = lista.length >= 30;
  await Promise.all([carregarPerfis(todos), posEu ? comDistancia(todos, posEu).catch(() => {}) : null]);
}
async function verMais() {
  if (lendoMais) return;
  if (visiveis().length > mostrados) { mostrados += POR_VEZ; pintarLista(); return; }
  if (!maisNoServidor) return;
  lendoMais = true; falhouMais = false; const bt = $("muMais"); bt.disabled = true; bt.textContent = "Carregando...";
  try {
    const q = fb.query(fb.collection(fb.db, "comunidade"), fb.orderBy("atualizadoEm", "desc"), ...(maisAntigo ? [fb.startAfter(fb.Timestamp.fromMillis(maisAntigo))] : []), fb.limit(60));
    const s = await fb.getDocs(q);
    // Sem internet o Firebase não dá erro: responde vazio com o que tem no aparelho. Não é o fim da lista.
    if (s.empty && s.metadata?.fromCache) throw new Error("sem resposta");
    const ja = new Set(todos.map((x) => x.id));
    const novos = s.docs.map((d) => ({ id: d.id, ...d.data() })).filter((a) => !ja.has(a.id));
    await Promise.all([carregarPerfis(novos), posEu ? comDistancia(novos, posEu).catch(() => {}) : null]);
    todos.push(...novos);
    maisAntigo = s.docs.length ? ms(s.docs[s.docs.length - 1].data().atualizadoEm) || maisAntigo : maisAntigo;
    maisNoServidor = s.docs.length === 60;
    mostrados += POR_VEZ;
  } catch (e) { console.warn("Comunidade:", e.code || e.message); falhouMais = true; toast("Não deu para carregar mais agora."); }
  lendoMais = false; bt.disabled = false; bt.textContent = falhouMais ? "Tentar de novo" : "Ver mais";
  pintarLista();
}
async function trocarLugar() {
  pintarLocal();
  posEu = await minhaPosicao(dados).catch(() => null);
  mostrados = POR_VEZ;
  await carregar(); pintarTudo();
}

// ---------- a Comunidade numa página só (10/11/2026, pedido dele) ----------
// O anúncio inteiro e o formulário de publicar abrem aqui mesmo, por cima do Mural (comunidade.js exporta as janelas),
// em vez de trocar para a página comunidade.html. Os links antigos (comunidade.html?item=ID / ?novo=TIPO) continuam nos
// cartões para "abrir em nova aba" e compartilhar, mas o toque é tratado aqui.
let com = null;
const carregarCom = () => (com ||= import("./comunidade.js?v=161").then(async (m) => {
  await m.prepararEmbutido({ fb, eu, perfil: dados, opcoes: abrirOpcoes, avisar: toast, aoMudar: () => {
    if ($("folhaMeus").classList.contains("aberta")) pintarMeus();
    buscarDeNovo(); Promise.all([carregar(), carregarMeus()]).then(pintarTudo).catch(() => {});
  } });
  return m;
}));
async function abrirNaComunidade(href) {
  let u; try { u = new URL(href, location.href); } catch { return false; }
  const item = u.searchParams.get("item"), novo = u.searchParams.get("novo");
  if (u.searchParams.get("meus")) { abrirMeus(); return true; }
  if (!item && !novo) return false;
  try {
    const m = await carregarCom();
    if (item) m.abrirItemPorId(item, todos.find((x) => x.id === item)); else m.novoAnuncio(novo);
    return true;
  } catch (e) { console.warn("Comunidade:", e); location.href = href; return true; }
}
function ligarComunidadeAqui() {
  document.addEventListener("click", (e) => {
    if (e.defaultPrevented || e.button > 0 || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const a = e.target.closest?.("a[href*='comunidade.html']"); if (!a) return;
    const u = new URL(a.href, location.href);
    if (!/\/comunidade\.html$/.test(u.pathname) || !["item", "novo", "meus"].some((k) => u.searchParams.has(k))) return;
    e.preventDefault(); abrirNaComunidade(u.href);
  }, true);
  // Chegou com ?item= / ?novo= / ?meus= (link compartilhado, comunidade.html antiga, rede.html?aba=comunidade&item=): abre aqui.
  // A casca da rede usa a mesma porta quando a aba já está carregada (rede-app.js abrirComunidade).
  window.__hfComunidade = (q) => { const k = ["item", "novo", "meus"].find((x) => q.get(x)); if (k) abrirNaComunidade(`comunidade.html?${k}=${encodeURIComponent(q.get(k))}`); };
  const q = new URLSearchParams(location.search);
  if (["item", "novo", "meus"].some((k) => q.get(k))) { window.__hfComunidade(q); history.replaceState(history.state, "", "mural.html"); }
  // Prepara as janelas por trás, com a tela parada, para o 1º toque abrir na hora.
  (window.requestIdleCallback || ((f) => setTimeout(f, 1500)))(() => carregarCom().catch(() => {}));
}

// ---------- Comunidade no app do Android ----------
function ligarNoApp() {
  if (location.search) return;
  telaApp = ligarTelaNativa({
    nome: "comunidade", some: true, segue: true,
    topo: () => [document.querySelector("header.topo"), $("abasCom")],
    blocos: () => [$("muAlertas"), $("muCombina"), document.querySelector(".mu-aviso"), ...$("muLista").children, $("muMais")].filter((x) => x && !x.hidden && x.getClientRects().length),
    flut: () => [$("btnPublicarMural"), document.querySelector(".hf-novas.on")].filter(Boolean),
    pronta: () => pronto, atualizar: () => atualizar(), menuDaPagina: (titulo, ops, nota) => abrirOpcoes(titulo, ops, nota)
  });
}
let atualizar = async () => {};

(async function iniciar() {
  pintarAbas();
  try { await iniciarRede(); }
  catch (e) { $("muLista").replaceChildren(vazio("Não foi possível carregar", e.message || "")); return; }
  montarBarraRede("comunidade"); pintarBarraRede(); ouvirAvisos();
  pintarLocal();
  $("btnPublicarMural")?.addEventListener("click", abrirPublicar);
  // Regras na própria página (antes o link abria as Diretrizes e saía da Comunidade).
  $("muRegras")?.addEventListener("click", () => abrirFolha("folhaRegras"));
  const fr = $("folhaRegras");
  fr?.addEventListener("click", (e) => { if (e.target === fr || e.target.closest("[data-fechar]")) fecharFolha("folhaRegras"); });
  const fm = $("folhaMeus");
  fm.addEventListener("click", (e) => { if (e.target === fm || e.target.closest("[data-fechar]")) fecharFolha("folhaMeus"); });
  $("btnMeus").addEventListener("click", abrirMeus);
  $("muOrdem").addEventListener("click", escolherOrdem);
  ligarBusca();
  ligarComunidadeAqui();
  $("muMais").addEventListener("click", verMais);
  fimVisto = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting) && pronto && !falhouMais && (visiveis().length > mostrados || !filtro)) verMais(); }, { rootMargin: "900px" }); fimVisto.observe($("muFim"));
  $("muLocal").addEventListener("click", async () => {
    const f = await escolherLocal({ perfil: dados, pedirLocalizacao, esquecerPosicao });
    if (f !== null) trocarLugar();
  });
  posEu = await minhaPosicao(dados).catch(() => null);
  // Abre com a cópia do aparelho (como os apps grandes) e a versão do servidor entra por trás; os seus anúncios
  // ("Combina com você") chegam depois, sem segurar a lista.
  const rapido = leitorRapido();
  await carregar(rapido.ler);
  rapido.terminar();
  pronto = true; pintarTudo(); window.__hfTelaPronta = true; ligarNoApp();
  carregarMeus().then(pintarTudo);
  rapido.pronto.then(async (usou) => { if (!usou) return; const y = scrollY; await carregar(); pintarTudo(); if (y > 40) scrollTo(0, y); });
  if (new URLSearchParams(location.search).get("publicado")) { toast("Publicado! Quem tiver interesse chama você no chat."); history.replaceState(history.state, "", "mural.html"); }
  aoMudarLocal(() => trocarLugar());
  // Puxar para atualizar (como no Instagram): lê de novo as publicações da Comunidade.
  // Puxar para atualizar esperto: pergunta se saiu algo depois do mais novo da tela (1 leitura); sem novidade (e com menos
  // de 10 min) a lista fica. "Novas publicações ↑" aparece quando chega algo enquanto a pessoa rola (conferido de 2 em 2 min).
  let carregadoEm = Date.now();
  const recarregar = async () => { posEu = await minhaPosicao(dados).catch(() => posEu); await carregar(); carregadoEm = Date.now(); pilula?.esconder(); pintarTudo(); };
  atualizar = async () => {
    if (Date.now() - carregadoEm < 10 * 60000 && !(await haNovidade(fb, fb.db, "comunidade", [], "atualizadoEm", marcoOu(maisNovo(todos, "atualizadoEm"), carregadoEm - 60000)))) return;
    await recarregar();
  };
  ligarPuxar({ aoAtualizar: () => atualizar() });
  let pilula = null;
  conferirDeTempos(async () => {
    if (pilula?.ligada) return;
    const novas = await haNovidade(fb, fb.db, "comunidade", [], "atualizadoEm", marcoOu(maisNovo(todos, "atualizadoEm"), carregadoEm - 60000), 3);
    const boas = (Array.isArray(novas) ? novas : []).filter((a) => a.donoId !== eu.uid && comunidadeNoAr(a));
    if (!boas.length) return;
    await carregarPerfis(boas).catch(() => {});
    pilula ||= pilulaNovidades({ aoTocar: () => { buscarDeNovo(); return recarregar(); } });
    pilula.mostrar({ texto: "Novas na Comunidade", fotos: boas.map((a) => ({ foto: perfisAut.get(a.donoId)?.fotoPerfil, nome: perfisAut.get(a.donoId)?.nome })) });
  }, 120000);
  atualizarPeloGps({ pedirLocalizacao, posicaoGuardada }).then((novo) => { if (novo) trocarLugar(); });
})();
