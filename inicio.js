// =====================================================
// Página inicial do Help Floripa (marketplace)
// - Busca única: procura em todas as áreas de uma vez (busca-inicio.js).
// - Números de cada classe.
// - Destaques (mais bem avaliados, chegaram agora, imóveis): os cartões
//   se revezam sozinhos, com entrada e saída; quem tem nota melhor aparece
//   mais vezes e fica mais tempo, mas todos ganham sua vez.
// - Banner de anúncios: passa sozinho e aceita arrastar com o dedo.
// =====================================================
import { fotoSegura } from "./seguranca.js?v=8";
import { ligarBusca, abrirBusca, dadosDaBusca, POPULARES } from "./busca-inicio.js?v=7";
import { porCapa, categoriaDaCapa } from "./capa-tipo.js?v=1";
import { comSigla } from "./siglas.js?v=1";
import { arrumarNome } from "./nome-padrao.js?v=1";
import { estrelas, lerResumos, media } from "./avaliacoes.js?v=35";
import { docComValidade, docsComValidade, docsPorIds, buscarDeNovo } from "./leituras.js?v=9";
import { ligarTelaNativa } from "./tela-nativa.js?v=24";
import { ligarPuxar } from "./puxar-atualizar.js?v=31";
import { prepararAoTocar, escolherVitrine } from "./deslizar-flash.js?v=32";
import { ligarTopoQueSome } from "./barra-rede.js?v=40"; // topo e barra de baixo acompanham o dedo, como na rede
import { ligarQuadro } from "./quadro-rede.js?v=7"; // a barra leva direto para a rede (rede.html)
ligarTopoQueSome(); ligarQuadro();
// ---------- Início no app do Android (01/01/2027) ----------
// O app desenha esta mesma página com as peças dele (tela-nativa.js). Lá não há brilho nem entrada animada: o desenho sairia no meio do movimento.
let prontoApp = false;
const telaApp = ligarTelaNativa({
  nome: "inicio", some: true, segue: true, topo: () => document.querySelector("header.topo"), pronta: () => prontoApp, atualizar: () => atualizar(),
  blocos: () => [...[...document.querySelector("main.pagina").children].flatMap((x) => (x.matches(".linhas") ? [...x.children] : [x])), document.querySelector(".rodape")].filter((x) => x && !x.hidden)
});
if (telaApp) document.documentElement.classList.add("ini-app");
if (telaApp) document.getElementById("comoFunciona").addEventListener("toggle", (e) => e.target.classList.toggle("aberta", e.target.open)); // a classe avisa o desenho de que abriu ou fechou
const noAppPronto = () => { prontoApp = true; window.__hfTelaPronta = true; telaApp?.mudou(0); };
// Dedo parado numa classe ou num cartão: a vitrine começa a carregar por trás (quando o toque termina, ela já está pronta).
prepararAoTocar(escolherVitrine);
import { ordenarJusto, relevancia, dadosNegocio } from "./relevancia.js?v=5";
import { nivelPlano, seloPlano, semPausados, mostraSelo, classePlano, planosDosDonos } from "./planos-base.js?v=18";
import { minhaPosicao, comDistancia, textoDistancia, pedirLocalizacao, rotuloPosicao, esquecerPosicao, posicaoGuardada } from "./perto.js?v=3";
import { lerLocal, salvarLocal, rotuloLocal, noLocal, escolherLocal, atualizarPeloGps, aoMudarLocal } from "./local-escolhido.js?v=3";
import { CATEGORIAS, FINALIDADE, NOMES_TIPO, PAGINA_TIPO, moeda, nomeCategoria, nomeCat } from "./vitrine.js?v=180";
import { lerComunidade, cartaoComunidade, filtrosComunidade } from "./comunidade-cartao.js?v=4";
import { lerPorLocal, quandoVisivel } from "./por-local.js?v=2";
import { NOME_UF } from "./endereco.js?v=1";
import { lerCopia, guardarCopia, textoDaCopia } from "./copia-lista.js?v=1";
import { comReserva } from "./leitura-segura.js?v=1";

const $ = (id) => document.getElementById(id);
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const ms = (ts) => ts?.toMillis?.() ?? 0;
const iniciais = (n) => { const p = String(n || "?").trim().split(/\s+/); return ((p[0]?.[0] || "?") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase(); };

// ---------- saudação ----------
function saudacao(nome) {
  const h = new Date().getHours();
  const s = h < 5 ? "Boa noite" : h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
  $("saudacao").textContent = nome ? `${s}, ${String(nome).split(" ")[0]}` : s;
  $("iconeHora")?.querySelector("use")?.setAttribute("href", h >= 6 && h < 18 ? "#i-sol" : "#i-lua");
}
saudacao("");

// ---------- busca ----------
// Um campo só para tudo (busca-inicio.js); embaixo, algumas das mais procuradas de todas as áreas.
ligarBusca();
$("buscasPop").replaceChildren(...POPULARES.map((t) => { const b = el("button", null, t); b.type = "button"; b.addEventListener("click", () => abrirBusca(t)); return b; }));

// ---------- "Você está em ..." ----------
// A cidade escolhida vale para o início, as vitrines e o "Perto de você" (local-escolhido.js).
let perfilEu = {};
function pintarLocal() {
  const f = lerLocal();
  const t = $("localTexto"); if (t) t.textContent = rotuloLocal(f);
  $("localBtn")?.setAttribute("aria-label", `Você está em: ${rotuloLocal(f)}. Tocar para mudar`);
}
async function trocarLocal() {
  const f = await escolherLocal({ perfil: perfilEu, pedirLocalizacao, esquecerPosicao });
  if (f === null) return;
  mudouLocal();
}
$("localBtn")?.addEventListener("click", trocarLocal);
pintarLocal();
// Lê a localização do aparelho (sem escolha feita à mão) e, se a cidade mudou, refaz a página com o lugar novo.
// Mudou em outra aba (vitrine, outra página do início): refaz também, para tudo ficar no mesmo lugar.
atualizarPeloGps({ pedirLocalizacao, posicaoGuardada }).then((novo) => { if (novo) mudouLocal(); });
aoMudarLocal(() => mudouLocal());

// ---------- banner ----------
// Passa sozinho a cada 5 s. Arrastar com o dedo (ou usar as setas e os pontos)
// troca na hora e o relógio recomeça depois que a pessoa solta.
(function banner() {
  const trilho = $("bannerTrilho"), pontos = $("bannerPontos");
  if (!trilho) return;
  const slides = [...trilho.children];
  if (slides.length < 2) return;
  const suave = !telaApp && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  trilho._hfPagina = true; // no app: um anúncio por vez, com o dedo
  let i = 0, timer = null, mexendo = false, retomar = null;
  slides.forEach((_, k) => {
    const b = el("button"); b.type = "button"; b.setAttribute("aria-label", `Ver anúncio ${k + 1}`);
    b.addEventListener("click", () => { ir(k); reiniciar(); });
    pontos.appendChild(b);
  });
  const marcar = () => [...pontos.children].forEach((b, k) => b.setAttribute("aria-current", k === i ? "true" : "false"));
  function ir(k) {
    i = (k + slides.length) % slides.length;
    trilho.scrollTo({ left: trilho.clientWidth * i, behavior: suave ? "smooth" : "auto" });
    marcar();
  }
  function parar() { clearInterval(timer); timer = null; }
  function reiniciar() { parar(); if (!document.hidden && !telaApp) timer = setInterval(() => { if (!mexendo) ir(i + 1); }, 5000); }
  // Dedo na tela: pausa; ao soltar (ou quando o navegador cancela o toque por causa da rolagem), volta a contar.
  const soltar = () => { clearTimeout(retomar); retomar = setTimeout(() => { mexendo = false; reiniciar(); }, 700); };
  trilho.addEventListener("pointerdown", () => { mexendo = true; parar(); });
  trilho.addEventListener("touchstart", () => { mexendo = true; parar(); }, { passive: true });
  ["pointerup", "pointercancel", "touchend", "touchcancel"].forEach((ev) => trilho.addEventListener(ev, soltar, { passive: true }));
  let fimRolagem = null;
  trilho.addEventListener("scroll", () => {
    const k = Math.round(trilho.scrollLeft / Math.max(1, trilho.clientWidth));
    if (k !== i) { i = Math.max(0, Math.min(slides.length - 1, k)); marcar(); }
    clearTimeout(fimRolagem);
    fimRolagem = setTimeout(() => { if (mexendo) soltar(); }, 160);
  }, { passive: true });
  $("bannerAnt")?.addEventListener("click", () => { ir(i - 1); reiniciar(); });
  $("bannerProx")?.addEventListener("click", () => { ir(i + 1); reiniciar(); });
  // Com mouse, pausa enquanto o cursor está em cima (no celular o toque não conta como "passar por cima").
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    trilho.addEventListener("mouseenter", parar);
    trilho.addEventListener("mouseleave", reiniciar);
  }
  document.addEventListener("visibilitychange", () => (document.hidden ? parar() : reiniciar()));
  addEventListener("resize", () => trilho.scrollTo({ left: trilho.clientWidth * i }));
  marcar(); reiniciar();
})();

// ---------- carrosséis ----------
document.querySelectorAll(".carrossel").forEach((c) => {
  const t = c.querySelector(".trilho");
  // Poucos cartões cabem todos na tela: as setas não levavam a nada.
  const setas = c.querySelector(".setas"), ver = () => { if (setas) setas.style.visibility = t.scrollWidth > t.clientWidth + 8 ? "" : "hidden"; };
  new ResizeObserver(ver).observe(t); new MutationObserver(ver).observe(t, { childList: true });
  c.querySelector(".ant")?.addEventListener("click", () => t.scrollBy({ left: -t.clientWidth * 0.85, behavior: "smooth" }));
  c.querySelector(".prox")?.addEventListener("click", () => t.scrollBy({ left: t.clientWidth * 0.85, behavior: "smooth" }));
});
// Esqueleto no formato do cartão (capa, foto e duas linhas), como nos apps grandes: a página já mostra onde cada coisa vai.
function esqueleto() { const d = el("div", "mini esqueleto"); d.setAttribute("aria-hidden", "true"); d.append(el("i", "sk-capa"), el("i", "sk-av"), el("i", "sk-l1"), el("i", "sk-l2")); return d; }
function esqueletos(id, n = 4) { const t = $(id); t.replaceChildren(...Array.from({ length: n }, esqueleto)); }
// Só onde quase sempre há gente. As outras seções (notas, Saúde, Imóveis, Comunidade) nascem escondidas no HTML e só aparecem com conteúdo:
// retângulo cinza de coisa que não existe parecia demora (dono, 01/01/2027).
["trilhoPerto", "trilhoNovos"].forEach((id) => esqueletos(id));

// Conta do dono desativada: o conteúdo fica escondido até ocultoAte (conta.js).
const oculto = (x) => (x?.ocultoAte?.toMillis?.() ?? 0) > Date.now();

// Cor do plano de quem anuncia na borda dos cartões. D = o que está na tela (veja "dados").
let D = null;
const planoDe = (dono) => D?.pl?.[dono] ?? null, nivelDono = (dono) => nivelPlano(planoDe(dono));
// Uma linha em pedaços, do mais importante para o menos: o que não cabe sai inteiro (inicio.css, .pcs), como nas vitrines.
function pedacos(tag, partes, cls = "") {
  const x = el(tag, "pcs" + (cls ? " " + cls : ""));
  partes.filter(Boolean).forEach((t, i) => x.appendChild(el("span", null, (i ? "· " : "") + t)));
  return x;
}
// O 1º pedaço da linha vira sigla quando não cabe; o toque mostra inteiro (siglas.js).
function siglaDe(linha, tx, reserva = null) { const x = linha.firstChild; if (x) comSigla(x, x.textContent, tx, { reserva }); }
function cartaoNegocio(n, resumo) {
  const a = el("a", "mini");
  if (n.donoId) a.classList.add(classePlano(planoDe(n.donoId)));
  a.href = `${PAGINA_TIPO[n.tipo]}?negocio=${encodeURIComponent(n.id)}&de=inicio`;
  a.style.setProperty("--c", `var(--c-${n.tipo})`);
  const capa = el("div", "capa");
  porCapa(capa, fotoSegura((n.fotos || []).find(fotoSegura)) || fotoSegura(n.foto), n.tipo, categoriaDaCapa(n)); // sem foto: a cor da área e o ícone da profissão
  capa.appendChild(el("span", "tag", NOMES_TIPO[n.tipo] === "Lojinha" ? "Shopping" : NOMES_TIPO[n.tipo]));
  const av = el("span", "av");
  const f = fotoSegura(n.foto);
  if (f) { const img = document.createElement("img"); img.src = f; img.alt = ""; img.loading = "lazy"; av.appendChild(img); } else av.textContent = iniciais(n.nome);
  capa.appendChild(av);
  const tx = el("div", "tx");
  const nm = el("strong"); tx.appendChild(nm); comSigla(nm, arrumarNome(n.nome) || "Negócio", tx, { linhas: 2 });
  const cat = n.tipo === "servicos" ? (n.categorias || [n.categoria]).map((k) => CATEGORIAS.servicos[k] && nomeCat(n, k)).filter(Boolean)[0] : nomeCategoria(n);
  tx.appendChild(pedacos("small", [cat])); siglaDe(tx.lastChild, tx);
  const lugar = el("span", "lugar"); // o lugar e, à direita, a nota ou "Novo" (igual às vitrines)
  lugar.append(pedacos("small", [n.cidade]), estrelas(resumo, { compacto: true }));
  tx.appendChild(lugar); siglaDe(lugar.firstChild, tx, () => (lugar.querySelector(".novo") ? 46 : 0));
  a.append(capa, tx);
  return a;
}
function cartaoImovel(an) {
  const a = el("a", "mini imovel");
  a.href = `imoveis.html?anuncio=${encodeURIComponent(an.id)}`;
  a.style.setProperty("--c", "var(--c-imoveis)");
  const capa = el("div", "capa");
  porCapa(capa, fotoSegura((an.fotos || []).find(fotoSegura)), "imoveis", an.categoria);
  capa.appendChild(el("span", "tag", FINALIDADE[an.finalidade] || "Imóvel"));
  const preco = el("span", "preco", moeda(an.preco) || "Consultar");
  if (moeda(an.preco) && an.finalidade === "aluguel") preco.appendChild(el("small", null, "/mês"));
  if (moeda(an.preco) && an.finalidade === "temporada") preco.appendChild(el("small", null, "/dia"));
  capa.appendChild(preco);
  const tx = el("div", "tx");
  tx.appendChild(el("strong", null, an.titulo || `${(CATEGORIAS.imoveis[an.categoria] && nomeCat(an, an.categoria)) || "Imóvel"} para ${(FINALIDADE[an.finalidade] || "negociar").toLowerCase()}`));
  tx.appendChild(pedacos("small", an.bairro || an.cidade ? [an.bairro, an.cidade] : ["Local não informado"])); siglaDe(tx.lastChild, tx);
  const specs = [an.quartos ? `${an.quartos} ${Number(an.quartos) === 1 ? "quarto" : "quartos"}` : "", an.area ? `${Number(an.area) ? Number(an.area).toLocaleString("pt-BR") : an.area} m²` : "", an.vagas ? `${an.vagas} ${Number(an.vagas) === 1 ? "vaga" : "vagas"}` : ""].filter(Boolean);
  if (specs.length) tx.appendChild(pedacos("span", specs, "specs"));
  a.append(capa, tx);
  return a;
}
// Computador: todo cartão tem a MESMA largura (1/6 da tela) e a mesma foto 4:3. Faltou cartão para fechar a fileira (3 ou 6)? O lugar vira um convite
// do mesmo tamanho; antes os cartões esticavam e cada fileira ficava de um jeito (dono, 01/01/2027). No celular e no app não aparecem (.vaga).
const CONVITES = {
  trilhoSaude: [["Sua clínica aqui", "Anuncie na Saúde", "negocios.html?tipo=saude", "i-saude"], ["Ver todos", "Saúde", "saude.html", "i-seta"]],
  trilhoImoveis: [["Seu imóvel aqui", "Anuncie direto", "negocios.html?tipo=imoveis", "i-imoveis"], ["Ver todos", "Imóveis", "imoveis.html", "i-seta"]],
  trilhoComunidade: [["Publicar", "Doação, pet, aviso", "comunidade.html", "i-mais"], ["Ver tudo", "Comunidade", "comunidade.html", "i-seta"]],
  outros: [["Seu negócio aqui", "Anuncie sem comissão", "negocios.html", "i-mais"], ["Ver mais", "Freelances", "servicos.html", "i-seta"]]
};
const MEIA = 3, INTEIRA = 6, tamanho = (t) => t._total ?? t.querySelectorAll(":scope > :not(.vaga)").length;
function vagas(id, n) {
  const faltam = ((tamanhoDe(id, n) <= MEIA ? MEIA : INTEIRA) - n);
  return (CONVITES[id] || CONVITES.outros).slice(0, Math.max(0, faltam)).map(([titulo, sub, href, ic]) => {
    const a = el("a", "vaga"), b = el("span", "vg-ic"); a.href = href;
    b.innerHTML = `<svg class="i" aria-hidden="true"><use href="#${ic}"/></svg>`; a.append(b, el("strong", null, titulo), el("small", null, sub)); return a;
  });
}
const tamanhoDe = (id, n) => $(id)._total ?? n;
function preencher(id, cartoes) {
  const t = $(id);
  t.replaceChildren(...cartoes, ...(cartoes.length ? vagas(id, cartoes.length) : []));
  t.closest(".secao-home").hidden = !cartoes.length;
  emPares();
}
// Computador: duas seções com até 3 cartões dividem a mesma linha (sozinhas, sobrava meia tela vazia: print do dono, 01/01/2027).
function emPares() {
  const curta = (s) => s?.matches(".carrossel") && tamanho(s.querySelector(".trilho")) <= MEIA, l = [...document.querySelectorAll("main.pagina > *")].filter((x) => !x.hidden);
  const curtas = l.filter(curta); if (curtas.length % 2) curtas.push($("secAnuncie")); // a que sobra fica ao lado de "Anuncie aqui"
  document.querySelectorAll("main.pagina > .secao-home").forEach((s) => s.classList.toggle("meia", curtas.includes(s)));
}

// ---------- destaques que se revezam ----------
// Cada trilho mostra alguns "lugares". De tempos em tempos um cartão visível sai
// (desaparece) e outro entra no lugar. A escolha é sorteada com peso: nota melhor
// = mais chances e mais tempo na tela. Quem ainda não apareceu ganha prioridade,
// então todos têm sua vez. Pausa quando a pessoa mexe no trilho, quando a seção
// sai da tela ou quando a aba fica em segundo plano.
// Ordem justa (relevancia.js), igual às vitrines: `ordem` = a lista já na ordem justa (1 espaço pago a cada 5) e
// `nivel(x)` = nível do plano; no revezamento, os lugares 1, 6, 11... só trocam entre pagantes (o 1º, entre os do maior
// plano que houver: Premium, depois Pro, depois Plus) e os outros entre todos, pelo peso da relevância.
const SEM_MOVIMENTO = matchMedia("(prefers-reduced-motion: reduce)").matches;
const revezamentos = [];
function revezar(id, itens, { criar, peso, tempo, chave = (x) => x.id, lugares = 8, ordem = null, nivel = null }) {
  const trilho = $(id);
  // Trocar o filtro monta o trilho de novo: o revezamento antigo para sozinho.
  const geracao = (trilho._geracao = (trilho._geracao || 0) + 1);
  const total = Math.min(itens.length, lugares);
  // Começa pelos de maior peso (os melhores aparecem primeiro).
  const inicio = ordem || [...itens].sort((a, b) => peso(b) - peso(a));
  const slots = inicio.slice(0, total).map((item) => {
    const s = el("div", "slot");
    s.appendChild(criar(item));
    return { el: s, item, desde: Date.now() };
  });
  preencher(id, slots.map((s) => s.el));
  if (itens.length <= 1 || SEM_MOVIMENTO) return;
  const vezes = new Map(itens.map((x) => [chave(x), 0]));
  slots.forEach((s) => vezes.set(chave(s.item), 1));
  let pausaAte = 0, naTela = false;
  const pausar = () => { pausaAte = Date.now() + 6000; };
  ["pointerdown", "touchstart", "wheel", "focusin"].forEach((ev) => trilho.addEventListener(ev, pausar, { passive: true }));
  trilho.addEventListener("scroll", pausar, { passive: true });
  new IntersectionObserver(([e]) => { naTela = e.isIntersecting; }, { threshold: 0.35 }).observe(trilho);

  const visiveis = () => {
    const r = trilho.getBoundingClientRect();
    return slots.filter((s) => { const b = s.el.getBoundingClientRect(); return b.right > r.left + 24 && b.left < r.right - 24; });
  };
  function sortear(excluir, slot) {
    let cand = itens.filter((x) => !excluir.has(chave(x)));
    const k = slots.indexOf(slot);
    if (nivel && k % 5 === 0 && itens.some((x) => nivel(x) > 0)) {
      // Espaço pago: só entre pagantes; o 1º lugar, só entre os do maior plano (sem outro deles, fica como está).
      const maior = Math.max(...itens.map(nivel));
      cand = cand.filter((x) => (k === 0 ? nivel(x) === maior : nivel(x) > 0));
    } else if (nivel && k % 5 !== 0) {
      // Nos 4 lugares depois de cada espaço pago, no máximo 1 pagante.
      const ini = k - (k % 5) + 1;
      const outroPago = slots.slice(ini, ini + 4).some((s) => s !== slot && nivel(s.item) > 0);
      if (outroPago) { const semPlano = cand.filter((x) => !(nivel(x) > 0)); if (semPlano.length) cand = semPlano; }
    }
    if (!cand.length) return null;
    // Peso da nota dividido por quantas vezes já apareceu: os melhores voltam mais, mas ninguém fica de fora.
    const p = cand.map((x) => peso(x) / (1 + (vezes.get(chave(x)) || 0)));
    let r = Math.random() * p.reduce((a, b) => a + b, 0);
    for (let k = 0; k < cand.length; k++) { r -= p[k]; if (r <= 0) return cand[k]; }
    return cand[cand.length - 1];
  }
  function trocar(slot, novo) {
    const fora = slots.find((s) => s !== slot && chave(s.item) === chave(novo));
    slot.el.classList.add("sai");
    setTimeout(() => {
      if (fora) { fora.item = slot.item; fora.el.replaceChildren(criar(fora.item)); } // o que estava fora da tela troca de lugar
      slot.item = novo; slot.desde = Date.now();
      vezes.set(chave(novo), (vezes.get(chave(novo)) || 0) + 1);
      slot.el.replaceChildren(criar(novo));
      slot.el.classList.remove("sai");
      slot.el.classList.add("entra");
      setTimeout(() => slot.el.classList.remove("entra"), 650);
    }, 420);
  }
  revezamentos.push(() => {
    if (trilho._geracao !== geracao || !naTela || document.hidden || Date.now() < pausaAte) return;
    const vis = visiveis();
    // Troca o cartão visível que já cumpriu seu tempo (o mais antigo primeiro).
    const vencido = vis.filter((s) => Date.now() - s.desde >= tempo(s.item)).sort((a, b) => a.desde - b.desde)[0];
    if (!vencido) return;
    const novo = sortear(new Set(vis.map((s) => chave(s.item))), vencido);
    if (novo) trocar(vencido, novo);
  });
}
// Filtro por tipo em cima de um carrossel (Tudo · Freelances · Delivery · Lojas · Imóveis): só os
// tipos que têm alguém aparecem; com um tipo só, o filtro nem aparece.
const ROT_FILTRO = { servicos: "Freelances", delivery: "Delivery", lojinha: "Lojas", imoveis: "Imóveis", saude: "Saúde", automotivo: "Automotivo" };
function filtroTipos(secId, lista, montar) {
  const sec = $(secId); if (!sec) return;
  sec.querySelector(".hm-filtro")?.remove();
  const tipos = Object.keys(ROT_FILTRO).filter((t) => lista.some((n) => n.tipo === t));
  sec.querySelector(".trilho")._total = Math.min(lista.length, 8); // filtrar não muda a seção de lugar
  montar(lista);
  if (tipos.length < 2) return;
  const box = el("div", "hm-filtro"); box.setAttribute("role", "tablist"); box.setAttribute("aria-label", "Filtrar por tipo");
  const pintar = (atual) => box.querySelectorAll("button").forEach((b) => { const on = b.dataset.t === atual; b.classList.toggle("on", on); b.setAttribute("aria-selected", String(on)); });
  [["", "Tudo"], ...tipos.map((t) => [t, ROT_FILTRO[t]])].forEach(([t, rot]) => {
    const b = el("button", t ? "t-" + t : "", rot); b.type = "button"; b.dataset.t = t; b.setAttribute("role", "tab");
    b.addEventListener("click", () => { pintar(t); montar(t ? lista.filter((n) => n.tipo === t) : lista); });
    box.appendChild(b);
  });
  pintar("");
  sec.querySelector(".secao-cab").insertAdjacentElement("afterend", box);
}
// Um relógio só para todos os trilhos; cada um troca no máximo um cartão por vez.
setInterval(() => revezamentos.forEach((fn) => fn()), 1600);

// ---------- dados ----------
// ---------- Perto de você ----------
// Negócios e imóveis mais perto: GPS do aparelho (se a pessoa deixou) ou o centro da cidade do perfil.
function seloDistancia(card, x) {
  if (!Number.isFinite(x._km)) return card;
  const cid = card.querySelector(".lugar > .pcs"), dist = textoDistancia(x._km, x._aprox);
  if (cid) cid.replaceChildren(el("span", null, dist)); else card.querySelector(".tx")?.appendChild(el("span", "dist", dist)); // no texto: na foto ficava por cima do selo do plano
  if (mostraSelo(x._plano)) card.querySelector(".capa")?.appendChild(seloPlano(x._plano, "selo-pro hm-pro"));
  return card;
}
// Onde procurar Saúde e Comunidade: a cidade escolhida; sem escolha, a cidade do perfil (as duas seções são "perto de você").
let localSecoesP = null;
function localSecoes(fs, db, u) {
  return (localSecoesP ||= (async () => {
    const loc = lerLocal();
    if (loc.uf) return { loc, rotulo: rotuloLocal(loc) };
    const p = await docComValidade({ ...fs, db }, ["perfis_publicos", u.uid], 10 * 60000).then((x) => (x.exists() ? x.data() : {})).catch(() => ({}));
    const l = p.uf ? { uf: p.uf, cidadeIbge: Number(p.cidadeIbge) || null, cidade: String(p.cidade || "").replace(/\s*[\/,-]\s*[A-Za-z]{2}\s*$/, "") } : {};
    return { loc: l, rotulo: l.uf ? rotuloLocal(l) : "" };
  })());
}
const tituloNivel = (nivel, rotulo, uf) => (nivel === "cidade" && rotulo ? `em ${rotulo}` : nivel === "estado" && uf ? `em ${NOME_UF[uf] || uf}` : "no Brasil");
// Saúde e Comunidade em nível nacional (por-local.js): a cidade escolhida em "Você está em" (ou a do perfil), depois o estado e só então o Brasil. Lê
// quando a seção chega perto da tela; até lá aparece a última lista guardada.
async function lerSaude(fbx, u) {
  const { loc, rotulo } = await localSecoes(fbx, fbx.db, u);
  const { lista, nivel, erro } = await lerPorLocal(fbx, docsComValidade, { colecao: "negocios", filtros: [["tipo", "saude"]], chave: "saude", loc, limite: 24, minimo: 8, noAr: (n) => n.nome && n.oculto !== true && !oculto(n) });
  if (erro) throw new Error("saúde");
  const final = (await semPausados(fbx, lista)).slice(0, 24);
  const [res, pl] = await Promise.all([lerResumos(fbx, final.map((n) => "neg_" + n.id)), planosDosDonos(fbx, final.map((n) => n.donoId), docsPorIds)]);
  Object.assign(D.res, res); Object.assign(D.pl, Object.fromEntries(pl));
  D.saude = { lista: final, titulo: `Saúde ${tituloNivel(nivel, rotulo, loc.uf)}` };
}
function pintarSaude() {
  const s = D?.saude; if (!s) return;
  $("t-secSaude").textContent = s.titulo;
  // Ordem justa (mesma regra das vitrines): 1 espaço pago a cada 5, o 1º de um Premium quando houver.
  const ordem = ordenarJusto(s.lista, (n) => dadosNegocio(n, { nota: D.res["neg_" + n.id], nivel: nivelDono(n.donoId) }), { dono: (n) => n.donoId, semente: D.uid, marcar: 6 });
  preencher("trilhoSaude", ordem.slice(0, 20).map((n) => cartaoNegocio(n, D.res["neg_" + n.id])));
}
async function lerCom(fbx, u) {
  const { loc, rotulo } = await localSecoes(fbx, fbx.db, u);
  const { lista, nivel, erro } = await lerComunidade(fbx, docsComValidade, loc);
  if (erro) throw new Error("comunidade");
  marcos.com = maisNovo(lista);
  // Distância pela posição da pessoa (GPS guardado ou a cidade): só aparece quando sabemos onde ela está.
  const pos = await minhaPosicao({}).catch(() => null);
  if (pos) { await comDistancia(lista, pos); lista.forEach((a) => { if (Number.isFinite(a._km)) a._dist = textoDistancia(a._km, a._aprox); }); }
  D.com = { lista, titulo: loc.uf ? `Na Comunidade ${tituloNivel(nivel, rotulo, loc.uf)}` : "Na Comunidade" };
}
function pintarCom() {
  const c = D?.com; if (!c) return;
  $("t-secComunidade").textContent = c.titulo;
  const pintar = (l) => preencher("trilhoComunidade", l.slice(0, 20).map((a) => cartaoComunidade(a, "inicio")));
  $("filtrosComunidade").replaceChildren(filtrosComunidade(c.lista, pintar));
  pintar(c.lista);
}
async function montarPerto() {
  const negocios = D.neg, imoveis = D.im, perfil = perfilEu, nota = (n) => D.res["neg_" + n.id];
  const sec = $("secPerto"), sub = $("pertoSub"), bt = $("pertoLoc");
  let pos = await minhaPosicao(perfil).catch(() => null);
  const desenhar = async () => {
    bt.hidden = pos?.origem === "gps";
    if (!pos) { sub.textContent = "Ative a localização para ver quem atende perto de você."; preencher("trilhoPerto", []); bt.hidden = false; return; }
    const nome = await rotuloPosicao(pos);
    // Sem GPS a conta é pela cidade: o título diz qual (em cima podia estar "Todo o Brasil" e aqui "Perto de você").
    $("t-secPerto").textContent = pos.origem !== "gps" && nome ? `Perto de ${nome.split("/")[0]}` : "Perto de você";
    sub.textContent = pos.origem === "gps" ? `Do mais perto ao mais longe de onde você está${nome ? ` · ${nome}` : ""}` : (pos.escolhida ? "A cidade que você escolheu" : "A cidade do seu perfil");
    const itens = await comDistancia([...negocios.filter((n) => n.tipo !== "imoveis"), ...imoveis.map((a) => ({ ...a, tipo: "imoveis", _anuncio: true }))], pos);
    // Planos: o "mais perto no Perto de você" que o Pro e o Premium prometem (e um pouco para o Plus), com o selo.
    const comKm = itens.filter((x) => Number.isFinite(x._km));
    comKm.forEach((x) => { const pl = planoDe(x.donoId), nv = nivelPlano(pl); x._nivel = nv; x._plano = nv ? pl : null; });
    // Plus conta 10% mais perto (o mesmo bônus das vitrines), Pro 40% e Premium 50% (o maior destaque no Perto de você).
    const peso = (x) => (x._nivel >= 3 ? 0.5 : x._nivel === 2 ? 0.6 : x._nivel === 1 ? 0.9 : 1);
    const perto = comKm.sort((a, b) => (a._km + 0.5) * peso(a) - (b._km + 0.5) * peso(b)); // +0,5 km: na mesma cidade (0 km) o plano também conta
    // "Perto" é até 60 km (100 km quando há poucos): mais longe que isso não é perto de ninguém.
    const raio = perto.filter((x) => x._km <= 60);
    const lista = (raio.length >= 4 ? raio : perto.filter((x) => x._km <= 100)).slice(0, 24);
    if (!lista.length) sub.textContent = `Ainda não tem ninguém a menos de 100 km${nome ? ` de ${nome}` : " de você"}.`;
    filtroTipos("secPerto", lista, (l) => preencher("trilhoPerto", l.slice(0, 16).map((x) => seloDistancia(x._anuncio ? cartaoImovel(x) : cartaoNegocio(x, nota(x)), x))));
  };
  // Puxar para atualizar chama esta função de novo: o botão é ligado uma vez só (com a posição/desenho mais recentes).
  bt._desenhar = desenhar; bt._pos = (p) => { pos = p; };
  if (!bt._ligado) bt.addEventListener("click", async () => {
    bt.disabled = true; bt.querySelector("span").textContent = "Localizando...";
    try { bt._pos(await pedirLocalizacao()); await bt._desenhar(); }
    catch (e) { sub.textContent = e?.message || "Não deu para pegar a sua localização."; }
    finally { bt.disabled = false; bt.querySelector("span").textContent = "Usar localização"; }
  });
  bt._ligado = true;
  await desenhar();
  sec.hidden = false; emPares();
  // Veio do menu ("Perto de você"): a seção só aparece depois de carregar, então rola até ela agora.
  if (location.hash === "#secPerto") scrollTo({ top: sec.getBoundingClientRect().top + scrollY - 76 });
}

// Mais recente já mostrado de cada lista (puxar para atualizar só recarrega se o servidor tiver algo depois disso).
const marcos = { neg: null, im: null, com: null };
const valorTs = (t) => (t && typeof t.seconds === "number" ? t.seconds * 1e9 + (t.nanoseconds || 0) : 0);
const maisNovo = (lista) => lista.reduce((m, x) => (valorTs(x.atualizadoEm) > valorTs(m) ? x.atualizadoEm : m), null);

// Os totais por categoria ficam guardados: aparecem na hora e são contados de novo no máximo a cada 30 min.
const TIPOS_CONTA = ["servicos", "delivery", "lojinha", "imoveis", "saude", "automotivo", "comunidade"];
const ROT_CONTA = { servicos: ["profissional", "profissionais"], delivery: ["cardápio", "cardápios"], lojinha: ["loja", "lojas"], imoveis: ["imóvel", "imóveis"], saude: ["profissional", "profissionais"], automotivo: ["perfil", "perfis"], comunidade: ["anúncio", "anúncios"] };
const lerTotais = () => { try { return JSON.parse(localStorage.getItem("hf-totais-inicio") || "null") || {}; } catch { return {}; } };
function pintarTotais(t) { TIPOS_CONTA.forEach((k) => { const alvo = $("conta-" + k), n = t[k]; if (alvo && typeof n === "number") alvo.textContent = n ? `${n} ${ROT_CONTA[k][n === 1 ? 0 : 1]}` : "Seja o primeiro"; }); }
async function contarTotais(fs, db) {
  const antes = lerTotais(); if (Date.now() - (antes.em || 0) < 1800000 && TIPOS_CONTA.every((k) => typeof antes[k] === "number")) return;
  const neg = fs.collection(db, "negocios"), qs = { imoveis: fs.query(fs.collection(db, "anuncios"), fs.where("tipo", "==", "imovel")), comunidade: fs.query(fs.collection(db, "comunidade"), fs.where("status", "==", "disponivel")) };
  const novo = { ...antes }; let certos = 0;
  await Promise.all(TIPOS_CONTA.map(async (k) => { try { novo[k] = (await fs.getCountFromServer(qs[k] || fs.query(neg, fs.where("tipo", "==", k)))).data().count; certos++; } catch {} }));
  if (certos === TIPOS_CONTA.length) novo.em = Date.now();
  try { localStorage.setItem("hf-totais-inicio", JSON.stringify(novo)); } catch {}
  pintarTotais(novo);
}

// ---------- dados ----------
// Como no Diário e no Explorar (28/12/2026, pedido do dono): a página abre com a última lista guardada no aparelho (copia-lista.js) e a do servidor entra
// por trás; igual = nada é redesenhado. D = { uid, neg, im, res, pl, saude, com, mNeg, mIm, perfil }.
const COPIA = "inicio"; let textoTela = "", localTela = "", lidoEm = 0;
const dataCopia = (seconds, nanoseconds) => ({ seconds, nanoseconds, toMillis: () => seconds * 1000 + Math.floor(nanoseconds / 1e6), toDate() { return new Date(this.toMillis()); } });
const prazo = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("demorou")), ms))]);

// Nível nacional: os 60 mais recentes do Brasil não bastam para quem mora numa cidade pequena. Lê também os da cidade da pessoa (a escolhida ou a do
// perfil) e, se forem poucos, os do estado. Usa os índices das vitrines (tipo + lugar + atualizadoEm). Falhou ou demorou: fica a lista do Brasil.
async function lerDoLugar(fbx, u) {
  const { loc } = await localSecoes(fbx, fbx.db, u);
  if (!loc.uf) return { neg: [], im: [] };
  const ibge = Number(loc.cidadeIbge) || 0;
  const ler = async (colecao, tipo, chave, limite) => {
    const pedir = (campo, valor) => docsComValidade(fbx, `inicio-${chave}-${valor}`, fbx.query(fbx.collection(fbx.db, colecao), tipo, fbx.where(campo, "==", valor), fbx.orderBy("atualizadoEm", "desc"), fbx.limit(limite)), 10 * 60000)
      .then((s) => s.docs.map((d) => ({ id: d.id, ...d.data() }))).catch((e) => { console.warn("Início: lugar:", chave, e?.code || e); return []; });
    const cidade = ibge ? await pedir("cidadeIbge", ibge) : [];
    return cidade.length >= 10 ? cidade : [...cidade, ...(await pedir("uf", loc.uf))];
  };
  const [neg, im] = await Promise.all([ler("negocios", fbx.where("tipo", "in", Object.keys(ROT_FILTRO)), "neg", 30), ler("anuncios", fbx.where("tipo", "==", "imovel"), "im", 20)]);
  return { neg, im };
}
// Os mais bem avaliados do Brasil inteiro: `topo` é a média ajustada que o servidor guarda em notas/neg_* (functions/avaliacoes.js). Ainda sem ele, fica o
// que as outras listas trouxeram. Negócio escondido não tem atualizadoEm: não entra.
async function lerMelhores(fbx) {
  const s = await docsComValidade(fbx, "inicio-topo", fbx.query(fbx.collection(fbx.db, "notas"), fbx.orderBy("topo", "desc"), fbx.limit(40)), 10 * 60000);
  const ids = s.docs.map((d) => d.id).filter((x) => x.startsWith("neg_")).map((x) => x.slice(4)); if (!ids.length) return [];
  const m = await docsPorIds(fbx, "negocios", ids, 10 * 60000);
  return ids.filter((x) => m.get(x)?.atualizadoEm).map((id) => ({ id, ...m.get(id) }));
}
const semRepetir = (l) => [...new Map(l.map((x) => [x.id, x])).values()];

async function lerServidor(fbx, u) {
  const neg = fbx.collection(fbx.db, "negocios"), an = fbx.collection(fbx.db, "anuncios");
  // Os 60 atualizados mais recentemente bastam para os carrosséis; o resto está nas vitrines. Vale 10 min no aparelho. Tudo que não depende um do
  // outro vai junto (antes era uma leitura depois da outra).
  const [sNeg, sIm, perfil, lugar, melhores] = await Promise.all([
    docsComValidade(fbx, "inicio-negocios", fbx.query(neg, fbx.orderBy("atualizadoEm", "desc"), fbx.limit(60)), 10 * 60000).catch(() => fbx.getDocs(fbx.query(neg, fbx.limit(60)))),
    docsComValidade(fbx, "inicio-imoveis", fbx.query(an, fbx.where("tipo", "==", "imovel"), fbx.orderBy("atualizadoEm", "desc"), fbx.limit(24)), 10 * 60000).catch(() => fbx.getDocs(fbx.query(an, fbx.where("tipo", "==", "imovel"), fbx.limit(24)))),
    docComValidade(fbx, ["perfis_publicos", u.uid], 10 * 60000).then((s) => (s.exists() ? s.data() : {})).catch(() => null),
    prazo(lerDoLugar(fbx, u), 6000).catch(() => ({ neg: [], im: [] })),
    prazo(lerMelhores(fbx), 6000).catch((e) => { console.warn("Início: melhores:", e?.code || e?.message || e); return []; })
  ]);
  // Sem internet e sem cópia o Firebase responde "vazio": isso não quer dizer que não há ninguém.
  if (sNeg.empty && sNeg.metadata?.fromCache) throw new Error("sem resposta");
  const cru = (s) => s.docs.map((d) => ({ id: d.id, ...d.data() })), todosNeg = semRepetir([...cru(sNeg), ...lugar.neg, ...melhores]), todosIm = semRepetir([...cru(sIm), ...lugar.im]);
  const im = todosIm.filter((a) => a.ativo !== false && !oculto(a)).sort((a, b) => ms(b.atualizadoEm || b.criadoEm) - ms(a.atualizadoEm || a.criadoEm));
  const pl = await planosDosDonos(fbx, [...todosNeg, ...im].map((x) => x.donoId), docsPorIds); // enche também o que o semPausados lê
  // Sem plano, só o perfil principal de cada dono aparece (os outros estão pausados).
  const lista = await semPausados(fbx, todosNeg.filter((n) => n.nome && n.oculto !== true && !oculto(n) && NOMES_TIPO[n.tipo]));
  const res = await lerResumos(fbx, lista.map((n) => "neg_" + n.id));
  return { uid: u.uid, neg: lista, im, res: { ...res }, pl: Object.fromEntries(pl), mNeg: maisNovo(todosNeg), mIm: maisNovo(todosIm), nome: perfil?.nome || u.displayName || "", perfil: perfil ? { uf: perfil.uf || "", cidade: perfil.cidade || "", cidadeIbge: perfil.cidadeIbge || null } : D?.perfil || {} };
}
function assumir(d) {
  D = d; perfilEu = d.perfil || {}; marcos.neg = d.mNeg; marcos.im = d.mIm; saudacao(d.nome); dadosDaBusca({ negocios: d.neg, imoveis: d.im });
}
const texto = (d) => { const { saude, com, ...x } = d; return textoDaCopia(x); };
let guardando = 0;
const guardar = () => { clearTimeout(guardando); guardando = setTimeout(() => { if (D) guardarCopia(COPIA, textoDaCopia(D)); }, 600); };
function pintarTudo() {
  textoTela = texto(D); localTela = JSON.stringify(lerLocal());
  for (const [nome, fn, trilhos] of [["negócios", pintarNegocios, ["trilhoTop", "trilhoNovos"]], ["imóveis", pintarImoveis, ["trilhoImoveis"]]]) try { fn(); } catch (e) { console.warn("Início:", nome, e); trilhos.forEach((x) => preencher(x, [])); }
  montarPerto().catch((e) => { console.warn("Perto de você indisponível:", e); preencher("trilhoPerto", []); }).finally(noAppPronto);
}

// Cidade escolhida primeiro, depois o resto do estado e só então o Brasil.
function porLugar(l, loc) {
  if (!loc.uf) return [l];
  const aqui = l.filter((x) => noLocal(x, loc)), uf = l.filter((x) => !aqui.includes(x) && noLocal(x, { uf: loc.uf }));
  return [aqui, uf, l.filter((x) => !aqui.includes(x) && !uf.includes(x))];
}
function pintarNegocios() {
  const lista = D.neg, nota = (n) => D.res["neg_" + n.id], nivelN = (n) => nivelDono(n.donoId);
  // Peso pela nota: média alta e mais avaliações pesam mais; sem nota ainda entra, com peso pequeno.
  const tempoNota = (n) => 4500 + 900 * (nota(n)?.total ? media(nota(n)) : 0); // 4,5 s a ~9 s na tela
  const ajustada = (n) => (nota(n).soma + 3 * 3.8) / (nota(n).total + 3); // a mesma conta do servidor: uma nota 5 só não passa quem tem vinte
  const comNota = lista.filter((n) => nota(n)?.total).sort((a, b) => ajustada(b) - ajustada(a));
  // Cidade/estado escolhido em "Você está em": os de lá vêm primeiro (os outros continuam, depois).
  const loc = lerLocal(), aqui = (n) => noLocal(n, loc);
  const partes = (l) => porLugar(l, loc), localPrimeiro = (l) => partes(l).flat();
  // Ordem justa (relevancia.js) dentro de cada parte: primeiro os da cidade escolhida, depois os outros.
  const dadosN = (n, fator) => dadosNegocio(n, { nota: nota(n), nivel: nivelN(n), mesmaCidade: loc.uf ? aqui(n) : false, fator });
  const semente = D.uid;
  const justoLocal = (l, fator) => { const j = (x) => ordenarJusto(x, (n) => dadosN(n, fator?.(n)), { dono: (n) => n.donoId, semente, marcar: 6 }); return partes(l).map(j).flat(); };
  const pesoRel = (fator) => (n) => relevancia(dadosN(n, fator?.(n)), { semente });
  const nomeLocal = loc.uf ? rotuloLocal(loc) : "", temTop = comNota.some(aqui);
  $("t-secTop").textContent = !nomeLocal ? "Mais bem avaliados" : temTop ? `Mais bem avaliados em ${nomeLocal}` : "Mais bem avaliados no Brasil";
  $("secTop").querySelector(".secao-cab p").textContent = nomeLocal && !temTop && comNota.length ? `Ainda sem notas em ${nomeLocal}. Veja os mais bem avaliados de todo o Brasil.` : "Pelas notas dos clientes";
  $("t-secNovos").textContent = !nomeLocal ? "Chegaram agora" : lista.some(aqui) ? `Chegaram agora em ${nomeLocal}` : "Chegaram agora no Brasil";
  cidadesEmDestaque(lista);
  // "Mais bem avaliados" só com nota de verdade: sem nenhuma, a seção não aparece (repetia os "Chegaram agora").
  $("secTop").hidden = !comNota.length;
  if (comNota.length) filtroTipos("secTop", localPrimeiro(comNota).slice(0, 40), (l) => revezar("trilhoTop", l, { criar: (n) => cartaoNegocio(n, nota(n)), peso: pesoRel(), tempo: tempoNota, ordem: justoLocal(l), nivel: nivelN }));
  const agora = Date.now(), DIA = 86400000;
  const novos = localPrimeiro([...lista].filter((n) => n.tipo !== "imoveis").sort((a, b) => ms(b.atualizadoEm) - ms(a.atualizadoEm))).slice(0, 30);
  // Mais novos pesam mais (fator da relevância); a nota e o plano também contam, como nas vitrines.
  const fatorNovo = (n) => { const dias = (agora - ms(n.atualizadoEm || n.criadoEm)) / DIA; return dias < 3 ? 1.6 : dias < 14 ? 1.25 : 1; };
  filtroTipos("secNovos", novos, (l) => revezar("trilhoNovos", l, { criar: (n) => cartaoNegocio(n, nota(n)), peso: pesoRel(fatorNovo), tempo: tempoNota, ordem: justoLocal(l, fatorNovo), nivel: nivelN }));
}
function pintarImoveis() {
  const loc = lerLocal(), aqui = (a) => noLocal(a, loc), ims = porLugar(D.im, loc).flat().slice(0, 30);
  $("t-secImoveis").textContent = loc.uf && ims.some(aqui) ? `Imóveis em ${rotuloLocal(loc)}` : "Imóveis em destaque";
  const agora = Date.now(), nivelIm = (a) => nivelDono(a.donoId);
  // Ordem justa (mesma regra): plano do anunciante, novidade e fotos; os da cidade escolhida primeiro.
  const fatorIm = (a) => ((agora - ms(a.atualizadoEm || a.criadoEm)) / 86400000 < 7 ? 1.4 : 1) * ((a.fotos || []).length ? 1.15 : 0.9);
  const dadosIm = (a) => dadosNegocio(a, { nivel: nivelIm(a), mesmaCidade: loc.uf ? aqui(a) : false, fator: fatorIm(a) });
  const jIm = (l) => ordenarJusto(l, dadosIm, { dono: (a) => a.donoId, semente: D.uid, marcar: 6 });
  revezar("trilhoImoveis", ims, { criar: cartaoImovel, peso: (a) => relevancia(dadosIm(a), { semente: D.uid }), tempo: () => 6000, ordem: porLugar(ims, loc).map(jIm).flat(), nivel: nivelIm });
}

let conta = null, vezCarga = 0; // conta = { fbx, u } depois de entrar
async function carregar() {
  const { fbx, u } = conta, vez = ++vezCarga; let d = null;
  contarTotais(fbx, fbx.db);
  // Leitura que não volta (as abas dividem a cópia do Firebase, e às vezes a principal nunca responde): religa a conexão e pede de novo. Antes os
  // retângulos cinzas ficavam na tela para sempre.
  for (let i = 0; i < 3 && !d; i++) {
    try { d = await prazo(lerServidor(fbx, u), i ? 15000 : 9000); }
    catch (e) { console.warn("Início:", e?.message || e); if (i < 2) { if (e?.message === "demorou") try { window.__hfReconectar?.("Início sem resposta"); } catch {} await new Promise((ok) => setTimeout(ok, i ? 5000 : 800)); } }
  }
  if (vez !== vezCarga) return; // mudou de cidade no meio: vale a leitura mais nova
  if (!d) { if (!D) semResposta(); return; }
  document.getElementById("inicioSemResposta")?.remove();
  lidoEm = Date.now(); const antes = D?.uid === d.uid ? D : null;
  assumir({ ...d, saude: antes?.saude, com: antes?.com, res: { ...antes?.res, ...d.res }, pl: { ...antes?.pl, ...d.pl } });
  if (!antes || texto(D) !== textoTela || localTela !== JSON.stringify(lerLocal())) pintarTudo();
  guardar(); lerSecoes();
}
let vezSecoes = 0;
function lerSecoes() {
  const { fbx, u } = conta, vez = ++vezSecoes;
  // A seção vazia fica escondida, e escondida nunca "chega perto da tela": quem avisa é a vizinha, que está sempre lá.
  const secao = (vizinha, chave, ler, pintar, trilho) => quandoVisivel(vizinha, async () => {
    if (vez !== vezSecoes) return; const antes = D[chave] ? textoDaCopia(D[chave]) : "";
    for (let i = 0; i < 2; i++) {
      try { await prazo(ler(fbx, u), 12000); if (vez === vezSecoes && textoDaCopia(D[chave]) !== antes) pintar(); guardar(); return; }
      catch (e) { console.warn("Início:", chave, e?.message || e); if (vez !== vezSecoes) return; if (!D[chave]) preencher(trilho, []); }
    }
  }, "900px");
  secao(document.querySelector(".banner"), "saude", lerSaude, pintarSaude, "trilhoSaude"); secao($("secAnuncie"), "com", lerCom, pintarCom, "trilhoComunidade");
}
// Nada chegou e não há cópia: diz e oferece tentar de novo (em vez de retângulos cinzas sem fim).
function semResposta() {
  ["trilhoPerto", "trilhoTop", "trilhoNovos", "trilhoImoveis", "trilhoSaude", "trilhoComunidade"].forEach((x) => preencher(x, []));
  if ($("inicioSemResposta")) return;
  const s = el("section", "secao-home"); s.id = "inicioSemResposta"; const p = el("p", null, "Não deu para carregar. Confira a internet."), b = el("button", "hm-tentar", "Tentar de novo"); b.type = "button";
  b.addEventListener("click", () => { s.remove(); ["trilhoNovos"].forEach((x) => { esqueletos(x); $(x).closest(".secao-home").hidden = false; }); carregar(); });
  s.append(p, b); $("secPerto").before(s); noAppPronto();
}
// Lugar novo (escolhido aqui, no GPS ou em outra página): refaz as listas no lugar, sem recarregar a página.
function mudouLocal() {
  pintarLocal(); localSecoesP = null; if (!D) return;
  D.saude = D.com = undefined; pintarTudo(); if (conta) carregar(); // o que já está na tela se reorganiza na hora; os da cidade nova chegam em seguida
}
async function atualizar() {
  if (!conta || !(await temNovidade(conta.fbx, conta.fbx.db))) { lidoEm = Date.now(); return; }
  buscarDeNovo(); try { const t = lerTotais(); delete t.em; localStorage.setItem("hf-totais-inicio", JSON.stringify(t)); } catch {}
  localSecoesP = null; await carregar();
}

// A cópia primeiro: não espera o Firebase nem a conta.
pintarTotais(lerTotais());
const copiaP = lerCopia(COPIA, dataCopia).then((c) => {
  if (!c?.uid || !Array.isArray(c.neg) || !c.res || !c.pl || D) return;
  const vale = (n) => !oculto(n); assumir({ ...c, neg: c.neg.filter(vale), im: (c.im || []).filter(vale) }); pintarTudo(); pintarSaude(); pintarCom();
}).catch((e) => console.warn("Início: cópia:", e));

(async function iniciar() {
  for (let i = 0; i < 100 && (!window.firebaseAuth || !window.firebaseDb); i++) await new Promise((r) => setTimeout(r, 50));
  if (!window.firebaseDb) return;
  const [auth, fs] = await Promise.all([
    import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js"),
    import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js")
  ]);
  const db = window.firebaseDb, fbx = { ...comReserva({ ...fs }), db };
  dadosDaBusca({ fb: fbx });
  auth.onAuthStateChanged(window.firebaseAuth, async (u) => {
    if (!u || conta) return;
    conta = { fbx, u }; dadosDaBusca({ uid: u.uid });
    await copiaP; if (D && D.uid !== u.uid) D = null; // cópia de outra conta: não vale
    if (!D) saudacao(u.displayName || "");
    carregar();
    comunicados(fs, db);
    // Puxar para atualizar (como no Instagram): primeiro pergunta ao servidor se chegou algo depois do mais recente que já
    // está na tela (1 leitura por lista); só então lê tudo de novo. Sem novidade, a página fica como está.
    ligarPuxar({ aoAtualizar: atualizar });
    // Voltou para a aba (ou para o app) depois de 10 min: confere por trás.
    const voltou = () => { if (window.__hfGavetaAberta === false || document.hidden || !lidoEm) return; saudacao(D?.nome || ""); if (Date.now() - lidoEm > 10 * 60000) { lidoEm = Date.now(); atualizar().catch(() => {}); } };
    addEventListener("hf:gaveta", voltou); document.addEventListener("visibilitychange", voltou);
  });
})();

async function temNovidade(fs, db) {
  if (!marcos.neg || !marcos.im) return true; // a 1ª leitura falhou: lê tudo
  const ts = (t) => new fs.Timestamp(t.seconds, t.nanoseconds || 0);
  const ha = (q) => fs.getDocs(fs.query(q, fs.limit(1))).then((s) => !s.empty);
  const neg = fs.collection(db, "negocios"), an = fs.collection(db, "anuncios");
  try {
    const r = await Promise.all([
      ha(fs.query(neg, fs.where("atualizadoEm", ">", ts(marcos.neg)), fs.orderBy("atualizadoEm", "desc"))),
      ha(fs.query(an, fs.where("tipo", "==", "imovel"), fs.where("atualizadoEm", ">", ts(marcos.im)), fs.orderBy("atualizadoEm", "desc"))),
      marcos.com ? ha(fs.query(fs.collection(db, "comunidade"), fs.where("atualizadoEm", ">", ts(marcos.com)), fs.orderBy("atualizadoEm", "desc"))) : false
    ]);
    return r.some(Boolean);
  } catch (e) { console.warn("Início: conferir novidades:", e); return true; }
}

// ---------- cidades em destaque ----------
// Cidades com mais negócios entre os carregados (como a lista de estados/cidades dos classificados).
// Tocar escolhe a cidade em "Você está em" e refaz a página.
function cidadesEmDestaque(lista) {
  const sec = $("secCidades"), box = $("cidadesChips");
  if (!sec || !box) return;
  const cont = new Map();
  lista.forEach((n) => {
    if (!n.uf || !n.cidade) return;
    const k = n.cidadeIbge ? String(n.cidadeIbge) : `${n.cidade}|${n.uf}`;
    const c = cont.get(k) || { uf: n.uf, cidade: String(n.cidade).replace(/\s*[\/,-]\s*[A-Za-z]{2}\s*$/, ""), cidadeIbge: Number(n.cidadeIbge) || null, n: 0 };
    c.n++; cont.set(k, c);
  });
  const top = [...cont.values()].sort((a, b) => b.n - a.n).slice(0, 10);
  if (top.length < 2) return;
  const atual = lerLocal();
  box.replaceChildren(...top.map((c) => {
    const b = el("button", "cid" + (atual.cidadeIbge && Number(atual.cidadeIbge) === c.cidadeIbge ? " on" : "")); b.type = "button";
    b.append(el("strong", null, `${c.cidade}/${c.uf}`), el("small", null, NOME_UF[c.uf] || c.uf));
    b.addEventListener("click", () => { esquecerPosicao(); salvarLocal(c.cidadeIbge ? { uf: c.uf, cidade: c.cidade, cidadeIbge: c.cidadeIbge } : { uf: c.uf }); mudouLocal(); scrollTo({ top: 0 }); });
    return b;
  }), (() => { const b = el("button", "cid outra"); b.type = "button"; b.append(el("strong", null, "Outra cidade"), el("small", null, "Escolher")); b.addEventListener("click", trocarLocal); return b; })());
  sec.hidden = false;
}

// ---------- comunicados da equipe (painel do administrador) ----------
// Faixa no topo da página inicial. Quem fecha não vê de novo aquele comunicado.
async function comunicados(fs, db) {
  let fechados = [];
  try { fechados = JSON.parse(localStorage.getItem("hf-comunicados-fechados") || "[]"); } catch {}
  try {
    const s = await fs.getDocs(fs.query(fs.collection(db, "comunicados"), fs.where("ativo", "==", true), fs.limit(5)));
    const lista = s.docs.map((d) => ({ id: d.id, ...d.data() }))
      .filter((c) => !fechados.includes(c.id) && (!c.ate || (c.ate.toMillis?.() ?? 0) > Date.now()))
      .sort((a, b) => (b.em?.toMillis?.() ?? 0) - (a.em?.toMillis?.() ?? 0));
    const main = document.querySelector("main.pagina");
    if (!lista.length) return;
    const { cartaoComunicado } = await import("./comunicados.js?v=3");
    lista.slice(0, 2).reverse().forEach((c) => {
      main?.prepend(cartaoComunicado(c, { aoFechar: () => { fechados.push(c.id); try { localStorage.setItem("hf-comunicados-fechados", JSON.stringify(fechados.slice(-50))); } catch {} } }));
    });
  } catch (e) { console.warn("Comunicados:", e); }
}
