// =====================================================
// Comunidade (comunidade.html): doações, trocas, pedidos de ajuda, vagas em quarto compartilhado e achados e
// perdidos. Referências: Freecycle (oferta/pedido), Olio e grupos "Doa-se" (doação de graça, retirada combinada),
// OLX/Marketplace na categoria Doação e sites de "dividir apê" (vaga, divisão das contas, regras da casa).
// É PROIBIDO vender ou cobrar. As regras do Firestore recusam "R$" e "vendo/venda" no texto; quem insiste é
// banido do programa (programa_banidos/{uid}_comunidade) e pode ter a conta suspensa.
// Anúncio: comunidade/{id}. Link direto: comunidade.html?item=ID · ?novo=1 · ?meus=1
// =====================================================
import { gravarNaRede } from "./gravar-rede.js?v=1";
import { comRitmoNovo } from "./ritmo.js?v=9"; // até 10 anúncios novos por dia
import { valorBR } from "./valor-br.js?v=1"; // vírgula ou ponto nos centavos
import { confirmarHF } from "./confirmar.js?v=33";
import { temStorage, subirFoto } from "./armazenamento.js?v=2";
import { termosBusca, buscarNoServidor, combina } from "./busca.js?v=1";
import { fotoSegura, conferirEmail, emailPendente, mostrarAvisoEmail, MSG_EMAIL } from "./seguranca.js?v=8";
import { docComValidade, docsComValidade } from "./leituras.js?v=10";
import { camposEndereco, textoCidade, semAcento } from "./endereco.js?v=1";
import { minhaPosicao, comDistancia, textoDistancia, pedirLocalizacao, esquecerPosicao, posicaoGuardada } from "./perto.js?v=3";
import { lerLocal, rotuloLocal, escolherLocal, aoMudarLocal, atualizarPeloGps } from "./local-escolhido.js?v=3";
import { lerPorLocal } from "./por-local.js?v=2";
import { completarGuardados, lerComGuardado, motivoTexto } from "./guardar.js?v=1";
import { montarBarra, pintarAvatarBarra } from "./barra-rede.js?v=40";
import { prepararConversa } from "./vitrine.js?v=189";

export const CATEGORIAS_COM = {
  doacao: { nome: "Doação", plural: "Doações", cor: "#e5487f", ic: "presente", acao: "Quero receber", dica: "Dê de graça o que você não usa mais" },
  troca: { nome: "Troca", plural: "Trocas", cor: "#8b5cf6", ic: "troca", acao: "Quero trocar", dica: "Troque uma coisa por outra, sem dinheiro" },
  pedido: { nome: "Preciso de", plural: "Pedidos de ajuda", cor: "#f59e0b", ic: "maos", acao: "Posso ajudar", dica: "Peça o que você está precisando" },
  quarto: { nome: "Quarto compartilhado", plural: "Quartos compartilhados", cor: "#0ea5e9", ic: "cama", acao: "Tenho interesse", dica: "Divida a moradia e as contas" },
  achados: { nome: "Achados e perdidos", plural: "Achados e perdidos", cor: "#10b981", ic: "lupa", acao: "Falar com quem postou", dica: "Perdeu ou encontrou alguma coisa?" }
};
export const TIPOS_ITEM = { moveis: "Móveis", eletro: "Eletrodomésticos", roupas: "Roupas e calçados", bebe: "Bebê e criança", livros: "Livros e escola", brinquedos: "Brinquedos", casa: "Casa e cozinha", eletronicos: "Eletrônicos", alimentos: "Alimentos (lacrados)", pets: "Pets e adoção", acessibilidade: "Saúde e acessibilidade", outros: "Outros" };
const ESTADOS = { novo: "Novo", seminovo: "Seminovo", usado: "Usado", reparo: "Precisa de reparo" };
const ENTREGA = { combinar: "A combinar", retirar: "Retirar no local", entrego: "Posso levar" };
const VAGAS = { individual: "Quarto individual", compartilhado: "Quarto compartilhado", republica: "Vaga em república" };
const PARA = { todos: "Qualquer pessoa", mulheres: "Só mulheres", homens: "Só homens", lgbt: "Pessoas LGBTQIA+" };
const STATUS = { disponivel: "Disponível", reservado: "Reservado", concluido: "Concluído" };
const VALIDADE_DIAS = 60; // depois disso o anúncio sai da lista até o dono renovar
// Palavras que indicam venda (as regras recusam as mesmas; aqui o aviso é antes, com explicação).
const VENDA = /\b(vendo|venda|vende|vender|vendem|vendas|vendido|vendida|neg[oó]cio por|aceito proposta)\b/i;
const DINHEIRO = /r\s*\$|\b\d+ ?(reais|real|conto|contos|pila|pilas)\b/i;
export const REGRAS = [
  "É proibido vender ou cobrar qualquer valor, mesmo \"simbólico\" ou \"só o frete\".",
  "Quarto compartilhado: só a divisão das despesas entre moradores. Aluguel com lucro vai em Imóveis.",
  "Não é permitido: remédios, armas, animais silvestres, bebida alcoólica, cigarro, produtos ilegais e alimentos abertos ou vencidos.",
  "Adoção de animais é responsável e sem cobrança. Animal não é mercadoria.",
  "Até 10 anúncios novos por dia. Cada anúncio volta ao topo da lista no máximo uma vez a cada 24 horas.",
  "Quem descumpre tem o anúncio removido e pode ser banido da Comunidade e ter a conta suspensa ou banida."
];
const DICAS_SEGURANCA = ["Combine a entrega em lugar público e movimentado.", "Desconfie de quem pede \"taxa\", Pix ou frete adiantado: é golpe.", "Não passe documentos nem dados do cartão.", "Na dúvida, toque em Denunciar."];

let fb = null, eu = null, posEu = null, todos = [], banimento = null, meuPerfil = {};
// Veio do mural (mural.html, item Comunidade da barra): depois de publicar, volta para lá.
const voltarMural = new URLSearchParams(location.search).get("volta") === "mural";
const $ = (id) => document.getElementById(id);
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const ms = (t) => t?.toMillis?.() ?? (t?.seconds ? t.seconds * 1000 : 0);
const moeda = (v) => Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: Number(v) % 1 ? 2 : 0 });
const ICONES = {
  seta: '<path d="M9 6l6 6-6 6"/>',
  baixo: '<path d="M6 9l6 6 6-6"/>',
  presente: '<rect x="4" y="9" width="16" height="11" rx="1.5"/><path d="M3 9h18v-1.5A1.5 1.5 0 0019.5 6h-15A1.5 1.5 0 003 7.5zM12 6v14M12 6c-1.5-3-5-3-5-.8C7 6 9.5 6 12 6zm0 0c1.5-3 5-3 5-.8C17 6 14.5 6 12 6z"/>',
  troca: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
  maos: '<path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z"/>',
  cama: '<path d="M3 18v-7h18v7M3 14h18M6 11V8h5v3"/>',
  lupa: '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
  pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0113 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
  chat: '<path d="M20.5 11.6c0 4.3-3.8 7.6-8.5 7.6-1.2 0-2.3-.2-3.3-.6L4 20l1.2-3.6c-1.1-1.3-1.7-3-1.7-4.8C3.5 7.4 7.3 4 12 4s8.5 3.4 8.5 7.6z"/>',
  fechar: '<path d="M6 6l12 12M18 6L6 18"/>',
  mais: '<path d="M12 5v14M5 12h14"/>',
  pontos: '<circle cx="5.5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="18.5" cy="12" r="1.3"/>',
  foto: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.8"/><path d="M20.5 16l-5-5-8.5 8.5"/>',
  alerta: '<path d="M12 4l9 16H3z"/><path d="M12 10v4.5M12 17.5h.01"/>',
  escudo: '<path d="M12 3l7.5 3v5.5c0 4.5-3.2 8-7.5 9.5-4.3-1.5-7.5-5-7.5-9.5V6z"/>',
  lapis: '<path d="M4 20h4L19 9a2.8 2.8 0 00-4-4L4 16v4z"/>',
  lixo: '<path d="M4 7h16M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  relogio: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4.5l3 1.8"/>',
  verificado: '<path d="M12 2.8l2.3 1.7 2.9.1.9 2.8 2.3 1.8-.9 2.8.9 2.8-2.3 1.8-.9 2.8-2.9.1L12 21.2l-2.3-1.7-2.9-.1-.9-2.8-2.3-1.8.9-2.8-.9-2.8 2.3-1.8.9-2.8 2.9-.1z"/><path d="M8.6 12.2l2.3 2.3 4.6-4.8"/>',
  compartilhar: '<path d="M12 15V4M8 8l4-4 4 4M5 12v6.5A1.5 1.5 0 006.5 20h11a1.5 1.5 0 001.5-1.5V12"/>'
};
function icone(nome, cls = "ci") {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("class", cls); s.setAttribute("aria-hidden", "true");
  s.innerHTML = ICONES[nome] || "";
  return s;
}
let fora = {}; // dentro da rede (mural.js): { aoMudar, opcoes, avisar } — o menu e o aviso são os da página (e, no app, os do app)
function toast(t) {
  if (fora.avisar) { fora.avisar(String(t ?? "")); return; }
  document.querySelectorAll(".cm-toast").forEach((x) => x.remove());
  const d = el("div", "cm-toast", String(t ?? "").replace(/(R\$|\d)\s+(?=\S)/g, "$1\u00a0")); d.setAttribute("role", "status");
  document.body.appendChild(d); setTimeout(() => d.remove(), 4200);
}
function avatar(foto, nome) {
  const a = el("span", "cm-av");
  const f = fotoSegura(foto);
  if (f) { const i = document.createElement("img"); i.src = f; i.alt = ""; i.loading = "lazy"; a.appendChild(i); }
  else a.textContent = String(nome || "?").trim().split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase() || "?";
  return a;
}
function ha(t) {
  const d = Math.max(0, Date.now() - ms(t));
  if (d < 3600e3) return `há ${Math.max(1, Math.round(d / 60000))} min`;
  if (d < 864e5) return `há ${Math.round(d / 3600e3)} h`;
  const dias = Math.round(d / 864e5);
  return dias === 1 ? "ontem" : `há ${dias} dias`;
}
const dataBR = (iso) => (/^\d{4}-\d{2}-\d{2}$/.test(iso || "") ? iso.split("-").reverse().join("/") : "");
const vencido = (a) => Date.now() - ms(a.atualizadoEm || a.criadoEm) > VALIDADE_DIAS * 864e5;
const oculto = (a) => ms(a.ocultoAte) > Date.now();
const donos = new Map();

// ---------- lista ----------
let filtroCat = "todos", filtroItem = "", ordem = "recentes";
function passa(a) {
  if (a.status === "concluido" || oculto(a) || vencido(a)) return false;
  if (filtroCat !== "todos" && a.categoria !== filtroCat) return false;
  if (filtroItem && a.tipoItem !== filtroItem) return false;
  const t = ($("cmBusca")?.value || "").trim();
  if (t && !combina(t, [a.titulo, a.descricao, a.bairro, a.cidade, TIPOS_ITEM[a.tipoItem], CATEGORIAS_COM[a.categoria]?.nome].join(" "))) return false;
  return true;
}
function cartao(a) {
  const C = CATEGORIAS_COM[a.categoria] || CATEGORIAS_COM.doacao;
  const c = el("article", "cm-card"); c.style.setProperty("--cc", C.cor);
  c.tabIndex = 0; c.setAttribute("role", "button"); c.setAttribute("aria-label", `Ver ${a.titulo}`);
  const ft = el("div", "cm-ft");
  const foto = fotoSegura((a.fotos || [])[0]);
  if (foto) ft.style.backgroundImage = `url("${foto}")`;
  else { ft.classList.add("sem"); ft.appendChild(icone(C.ic, "ci g")); }
  const tag = el("span", "cm-tag"); tag.append(icone(C.ic), document.createTextNode(a.categoria === "achados" ? (a.achado?.tipo === "perdido" ? "Perdido" : "Encontrado") : C.nome));
  ft.appendChild(tag);
  if (a.status === "reservado") ft.appendChild(el("span", "cm-res", "Reservado"));
  if ((a.fotos || []).length > 1) ft.appendChild(el("span", "cm-nfotos", `1/${a.fotos.length}`));
  const tx = el("div", "cm-tx");
  tx.appendChild(el("strong", null, a.titulo));
  const sub = [];
  if (a.categoria === "quarto") sub.push(VAGAS[a.quarto?.vaga] || "Vaga", Number(a.quarto?.rateio) > 0 ? `divisão ${moeda(a.quarto.rateio)}/mês` : "");
  else if (a.tipoItem && TIPOS_ITEM[a.tipoItem]) sub.push(TIPOS_ITEM[a.tipoItem]);
  tx.appendChild(el("small", null, sub.filter(Boolean).join(" · ") || C.dica));
  const pe = el("small", "cm-onde");
  pe.append(icone("pin"), document.createTextNode([Number.isFinite(a._km) && posEu ? textoDistancia(a._km, a._aprox) : "", a.bairro || textoCidade(a)].filter(Boolean).join(" · ") || "Local a combinar"));
  tx.append(pe, el("small", "cm-quando", ha(a.atualizadoEm || a.criadoEm)));
  c.append(ft, tx);
  const abrir = () => abrirItem(a);
  c.addEventListener("click", abrir);
  c.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); abrir(); } });
  return c;
}
// O lugar escolhido (o mesmo do início e das vitrines) vem primeiro; depois o resto, do mais novo ao mais antigo.
const doLugar = (a) => { const l = lerLocal(); return !l.uf ? 0 : l.cidadeIbge ? (Number(a.cidadeIbge) === Number(l.cidadeIbge) ? 2 : a.uf === l.uf ? 1 : 0) : a.uf === l.uf ? 1 : 0; };
const recentes = (a, b) => doLugar(b) - doLugar(a) || ms(b.atualizadoEm || b.criadoEm) - ms(a.atualizadoEm || a.criadoEm);
const plural = (n) => `${n} ${n === 1 ? "anúncio" : "anúncios"}`;
// Fileira no estilo das vitrines: título, frase, "›" e os cartões deslizando para o lado.
function fileira(titulo, sub, itens, mais, cor = "") {
  const sec = el("section", "cm-fila");
  if (cor) sec.style.setProperty("--cc", cor);
  const topo = el("div", "cm-fila-topo");
  const tx = el("div", "cm-fila-tx"); tx.append(el("h3", null, titulo), el("p", null, sub));
  topo.appendChild(tx);
  if (mais) { const b = el("button", "cm-fila-mais"); b.type = "button"; b.setAttribute("aria-label", `Ver tudo: ${titulo}`); b.appendChild(icone("seta")); b.addEventListener("click", mais); topo.appendChild(b); }
  const trilho = el("div", "cm-trilho");
  trilho.append(...itens.map(cartao));
  sec.append(topo, trilho);
  return sec;
}
function escolherCat(cat) {
  const b = document.querySelector(`#cmChips [data-cat="${cat}"]`);
  if (b) b.click();
  $("cmLista")?.scrollIntoView({ behavior: "smooth", block: "start" });
}
function pintar() {
  const grade = $("cmGrade"), info = $("cmInfo");
  if (!grade) { fora.aoMudar?.(); return; }
  let lista = todos.filter(passa);
  if (ordem === "perto") lista = [...lista].sort((a, b) => (a._km ?? Infinity) - (b._km ?? Infinity));
  else lista = [...lista].sort(recentes);
  const l = lerLocal();
  info.textContent = lista.length ? `${plural(lista.length)} · ${l.uf ? "começando por " + rotuloLocal(l) : "em todo o Brasil"}` : "";
  pintarBotaoLocal();
  const busca = ($("cmBusca")?.value || "").trim();
  // Sem filtro: fileiras (Perto de você, Chegaram agora e uma por tipo), como nas vitrines. Com filtro ou busca: grade.
  if (filtroCat === "todos" && !filtroItem && !busca && ordem !== "perto" && lista.length) {
    grade.className = "cm-fileiras";
    const filas = [];
    if (posEu) {
      const perto = lista.filter((a) => Number.isFinite(a._km)).sort((a, b) => a._km - b._km).slice(0, 12);
      if (perto.length >= 2) filas.push(fileira("Perto de você", "Os anúncios mais perto de onde você está.", perto, () => { ordem = "perto"; const o = $("cmOrdem"); if (o) o.value = "perto"; pintar(); $("cmLista")?.scrollIntoView({ behavior: "smooth", block: "start" }); }));
    }
    const semana = Date.now() - 7 * 864e5;
    const novos = lista.filter((a) => ms(a.criadoEm || a.atualizadoEm) > semana).slice(0, 12);
    if (novos.length >= 2) filas.push(fileira("Chegaram agora", "Publicados nos últimos 7 dias.", novos));
    ["doacao", "pedido", "troca", "quarto", "achados"].forEach((k) => {
      const C = CATEGORIAS_COM[k], itens = lista.filter((a) => a.categoria === k);
      if (itens.length) filas.push(fileira(C.plural, `${plural(itens.length)} · ${C.dica}`, itens.slice(0, 20), () => escolherCat(k), C.cor));
    });
    grade.replaceChildren(...filas);
  } else {
    grade.className = "cm-grade";
    grade.replaceChildren(...(lista.length ? lista.map(cartao) : [vazio()]));
  }
  $("cmVerMais").hidden = !maisNoServidor;
}
function vazio() {
  const v = el("div", "cm-vazio");
  v.append(icone(CATEGORIAS_COM[filtroCat]?.ic || "presente", "ci g"), el("strong", null, todos.length ? "Nada por aqui com esse filtro" : "Ainda não tem anúncios na Comunidade"),
    el("p", null, filtroCat === "pedido" ? "Precisa de alguma coisa? Faça um pedido: alguém perto pode ter sobrando." : "Seja a primeira pessoa a doar, trocar ou oferecer uma vaga."));
  const b = el("button", "cm-btn pri", "Anunciar na Comunidade"); b.type = "button";
  b.addEventListener("click", () => abrirForm(null, filtroCat !== "todos" ? filtroCat : "doacao"));
  v.appendChild(b);
  return v;
}

// ---------- detalhe ----------
// antes = pergunta antes de fechar (formulário começado); devolve false para ficar aberta.
function janela(titulo, antes = null) {
  const fundo = el("div", "cm-modal"); fundo.setAttribute("role", "dialog"); fundo.setAttribute("aria-modal", "true"); fundo.setAttribute("aria-label", titulo);
  // Por cima da folha aberta (Meus anúncios); o menu ⋯ abre por cima daqui.
  const zDe = (x) => Number(x.style.zIndex) || 0, folhas = () => [...document.querySelectorAll(".folha.aberta")].map(zDe);
  const z = Math.max(3960, ...folhas(), ...[...document.querySelectorAll(".cm-modal")].map(zDe)) + 1; fundo.style.zIndex = String(z);
  const cx = el("div", "cm-caixa");
  const x = el("button", "cm-x"); x.type = "button"; x.setAttribute("aria-label", "Fechar"); x.dataset.fechar = ""; x.appendChild(icone("fechar"));
  cx.appendChild(x); fundo.appendChild(cx); document.body.appendChild(fundo);
  const sair = () => { fundo.remove(); document.removeEventListener("keydown", tecla, true); };
  let perguntando = false;
  const tentar = async () => { if (perguntando) return; if (antes) { perguntando = true; const ok = await antes(); perguntando = false; if (ok === false) return; } sair(); };
  // Esc fecha só o que está na frente (menu, pergunta, lista de opções ou outra janela daqui).
  const tecla = (e) => { if (e.key === "Escape" && !document.querySelector(".hf-confirma-fundo, div.hfc, .esc-lista, .hf-den-fundo") && folhas().every((f) => f < z) && [...document.querySelectorAll(".cm-modal")].pop() === fundo) { e.preventDefault(); e.stopImmediatePropagation(); tentar(); } };
  document.addEventListener("keydown", tecla, true);
  fundo.addEventListener("click", (e) => { if (e.target === fundo) tentar(); });
  x.addEventListener("click", tentar);
  requestAnimationFrame(() => x.focus({ preventScroll: true }));
  return { cx, sair };
}
// Menu ⋯: o da rede (abrirOpcoes) ou, na página antiga, uma janela simples com os mesmos botões.
function menu(titulo, ops) {
  const l = ops.filter(Boolean); if (fora.opcoes) { fora.opcoes(titulo, l); return; }
  const { cx, sair } = janela(titulo), ct = el("div", "cm-conteudo"); ct.appendChild(el("h2", null, titulo));
  l.forEach((o) => { const b = el("button", "cm-btn", o.rotulo); b.type = "button"; b.addEventListener("click", () => { sair(); o.fn(); }); ct.appendChild(b); });
  cx.appendChild(ct);
}
export async function denunciarAnuncio(a) {
  if (!eu) { location.href = "login.html"; return; }
  const { abrirDenuncia } = await import("./denuncias.js?v=35");
  abrirDenuncia({ fb, eu, tipo: "comunidade", alvoId: a.donoId, itemId: a.id, trecho: [a.titulo, a.descricao].filter(Boolean).join(" · "), nomeAlvo: a.titulo, podeBloquear: false });
}
async function compartilharAnuncio(a) {
  const url = new URL(`comunidade.html?item=${encodeURIComponent(a.id)}`, location.href).href;
  try { if (navigator.share) await navigator.share({ title: a.titulo, text: `${a.titulo} · Comunidade do Help Floripa`, url }); else { await navigator.clipboard.writeText(url); toast("Link copiado"); } }
  catch (e) { if (e?.name !== "AbortError") toast("Não foi possível compartilhar agora."); }
}
const FEITO = { doacao: "Já doei", troca: "Já troquei", pedido: "Já recebi", quarto: "Vaga preenchida", achados: "Resolvido" };
async function abrirItem(a) {
  const C = CATEGORIAS_COM[a.categoria] || CATEGORIAS_COM.doacao;
  const { cx, sair } = janela(a.titulo); cx.classList.add("item");
  const proprio = !!eu && a.donoId === eu.uid, rolo = el("div", "cm-rolo"); cx.appendChild(rolo);
  const fotos = (a.fotos || []).map(fotoSegura).filter(Boolean);
  if (fotos.length) {
    const cg = el("div", "cm-galeria-cx"), g = el("div", "cm-galeria");
    fotos.forEach((f, i) => { const im = document.createElement("img"); im.src = f; im.alt = `Foto ${i + 1} de ${fotos.length}`; if (i) im.loading = "lazy"; g.appendChild(im); });
    cg.appendChild(g);
    if (fotos.length > 1) { const n = el("span", "cm-conta", `1/${fotos.length}`); g.addEventListener("scroll", () => { n.textContent = `${Math.round(g.scrollLeft / g.clientWidth) + 1}/${fotos.length}`; }, { passive: true }); cg.appendChild(n); }
    rolo.appendChild(cg);
  } else rolo.classList.add("sem-foto");
  const ct = el("div", "cm-conteudo");
  const tipo = a.categoria === "achados" ? (a.achado?.tipo === "encontrado" ? "Encontrado" : "Perdido") : { doacao: "Doação · de graça", troca: "Troca · sem dinheiro", pedido: "Pedido de ajuda" }[a.categoria] || C.nome;
  ct.append(el("small", "cm-tipo", tipo), el("h2", null, a.titulo),
    el("p", "cm-meta", [[a.bairro, textoCidade(a)].filter(Boolean).join(", "), ha(a.atualizadoEm || a.criadoEm), a.status === "reservado" ? "Reservado" : ""].filter(Boolean).join(" · ")));
  if (a.descricao) ct.appendChild(el("p", "cm-desc", a.descricao));
  const dados = [], por = (rot, val) => { if (val) dados.push([rot, val]); };
  if (a.categoria === "quarto") {
    const q = a.quarto || {};
    por("Vaga", (VAGAS[q.vaga] || "") + (Number(q.vagas) > 1 ? ` · ${q.vagas} vagas` : "")); por("Sua parte", Number(q.rateio) > 0 ? `${moeda(q.rateio)}/mês${q.contasInclusas ? ", com contas" : ""}` : "A combinar");
    por("Mobiliado", q.mobiliado ? "Sim" : "Não"); por("Para", PARA[q.para]); por("Disponível em", dataBR(q.disponivelEm)); por("Regras da casa", q.regras);
  } else if (a.categoria === "achados") { const x = a.achado || {}; por("Onde", x.local); por("Quando", dataBR(x.data)); }
  else { por("O que é", TIPOS_ITEM[a.tipoItem]); if (a.categoria !== "pedido") { por("Estado", ESTADOS[a.estado]); por("Entrega", ENTREGA[a.entrega]); } }
  if (dados.length) { const dl = el("dl", "cm-dados"); dados.forEach(([r, v]) => { const d = el("div"); d.append(el("dt", null, r), el("dd", null, v)); dl.appendChild(d); }); ct.appendChild(dl); }
  // Quem anunciou: aparece já com o que se sabe; o resto chega sem segurar a janela.
  if (!proprio) {
    const quem = el("a", "cm-quem"); quem.href = `usuarios.html?perfil=${encodeURIComponent(a.donoId)}`;
    const pintarQuem = (dono) => {
      const qt = el("span", "tx"), nm = el("strong", null, dono.nome || "Pessoa da comunidade");
      if (dono.verificado) nm.appendChild(icone("verificado", "ci ok"));
      qt.append(nm, el("small", null, "Ver perfil")); quem.replaceChildren(avatar(dono.fotoPerfil || dono.foto, dono.nome), qt, icone("seta", "ci seta"));
    };
    pintarQuem(donos.get(a.donoId) || {});
    if (!donos.has(a.donoId)) docComValidade(fb, ["perfis_publicos", a.donoId], 30 * 60000).then((s) => { if (s.exists()) { donos.set(a.donoId, s.data()); pintarQuem(s.data()); } }).catch(() => {});
    ct.appendChild(quem);
    const seg = el("button", "cm-linha"); seg.type = "button"; seg.append(icone("escudo"), el("span", null, "Combine com segurança"), icone("seta", "ci seta")); seg.addEventListener("click", mostrarRegras);
    ct.appendChild(seg);
  }
  rolo.appendChild(ct);
  // Ações presas embaixo: uma principal; o resto no ⋯.
  const acoes = el("div", "cm-acoes"), ic = (nome, rot, fn) => { const b = el("button", "cm-btn so-ic"); b.type = "button"; b.setAttribute("aria-label", rot); b.title = rot; b.appendChild(icone(nome)); b.addEventListener("click", fn); return b; };
  if (proprio) {
    const fim = el("button", "cm-btn pri", a.status === "concluido" ? "Publicar de novo" : FEITO[a.categoria] || "Concluído"); fim.type = "button";
    fim.addEventListener("click", () => mudarStatus(a, a.status === "concluido" ? "disponivel" : "concluido", sair));
    const ed = el("button", "cm-btn", "Editar"); ed.type = "button"; ed.addEventListener("click", () => { sair(); abrirForm(a); });
    if (a.guardado || a._guardado || oculto(a)) { fim.hidden = ed.hidden = true; ct.prepend(el("p", "cm-nota", `${motivoTexto(a)}.`)); }
    acoes.append(ed, fim, ic("pontos", "Mais opções", () => menu(a.titulo, [
      !vencido(a) && a.status !== "concluido" && !oculto(a) && { rotulo: a.status === "reservado" ? "Disponível de novo" : "Marcar como reservado", icone: "relogio", fn: () => mudarStatus(a, a.status === "reservado" ? "disponivel" : "reservado", sair) },
      vencido(a) && a.status !== "concluido" && !oculto(a) && { rotulo: "Renovar por mais 60 dias", icone: "relogio", fn: () => mudarStatus(a, a.status, sair) },
      { rotulo: "Compartilhar", icone: "compartilhar", fn: () => compartilharAnuncio(a) },
      { rotulo: "Excluir", icone: "lixo", perigo: true, fn: async () => {
        if (!(await confirmarHF({ titulo: "Excluir este anúncio?", texto: "Ele sai da Comunidade e não dá para desfazer.", ok: "Excluir", icone: "lixo" }))) return;
        try { await gravarNaRede(() => fb.deleteDoc(fb.doc(fb.db, "comunidade", a.id)), toast); todos = todos.filter((x) => x.id !== a.id); sair(); pintar(); pintarMeus(); toast("Anúncio excluído"); }
        catch (e) { toast(e?.semRede ? e.message : "Não foi possível excluir agora."); }
      } }
    ])));
  } else {
    const ok = el("button", "cm-btn pri", a.status === "reservado" ? "Reservado para outra pessoa" : C.acao); ok.type = "button"; ok.disabled = a.status === "reservado";
    ok.addEventListener("click", () => {
      if (!eu) { location.href = "login.html"; return; }
      if (emailPendente(eu)) { mostrarAvisoEmail(eu); toast(MSG_EMAIL); return; }
      const foto = (a.fotos || []).map(fotoSegura).find((f) => f && f.length < 220000) || "";
      sair();
      prepararConversa(fb, eu, a.donoId, { tipo: "comunidade", titulo: a.titulo, sub: [C.nome, a.bairro || textoCidade(a)].filter(Boolean).join(" · "), preco: a.categoria === "quarto" && Number(a.quarto?.rateio) > 0 ? `divisão ${moeda(a.quarto.rateio)}/mês` : a.categoria === "doacao" ? "De graça" : "", foto, link: `comunidade.html?item=${encodeURIComponent(a.id)}` });
    });
    acoes.append(ok, ic("compartilhar", "Compartilhar", () => compartilharAnuncio(a)), ic("pontos", "Mais opções", () => menu(a.titulo, [{ rotulo: "Denunciar", icone: "alerta", perigo: true, fn: () => denunciarAnuncio(a) }])));
  }
  cx.appendChild(acoes);
}
// Grava a mudança do anúncio. Volta ao topo (data nova) no máximo uma vez a cada 24 h; antes disso, muda sem mexer na data.
// Recusou = tenta do outro jeito (relógio do aparelho errado ou as regras de antes, que pediam a data em toda mudança).
async function salvarAnuncio(a, campos, sobe = true) {
  const data = () => ({ atualizadoEm: fb.serverTimestamp() }), ref = fb.doc(fb.db, "comunidade", a.id);
  let subiu = sobe && Date.now() - ms(a.atualizadoEm) > 24 * 3600e3;
  try { await fb.updateDoc(ref, { ...campos, ...(subiu ? data() : {}) }); }
  catch (e) {
    if (e?.code !== "permission-denied") throw e;
    subiu = !subiu;
    await fb.updateDoc(ref, { ...campos, ...(subiu ? data() : {}) });
  }
  if (subiu) a.atualizadoEm = { toMillis: () => Date.now() };
  return subiu;
}
async function mudarStatus(a, status, sair) {
  try {
    await gravarNaRede(() => salvarAnuncio(a, { status }, status === "disponivel" || vencido(a)), toast);
    a.status = status;
    sair(); pintar(); pintarMeus();
    toast(status === "concluido" ? "Que bom! O anúncio saiu da lista." : status === "reservado" ? "Marcado como reservado" : "Anúncio atualizado");
  } catch (e) { toast(e?.semRede ? e.message : "Não foi possível atualizar agora."); }
}

// ---------- meus anúncios ----------
function pintarMeus() {
  const box = $("cmMeus");
  if (!box || !eu) return;
  const meus = todos.filter((a) => a.donoId === eu.uid).sort((a, b) => ms(b.atualizadoEm || b.criadoEm) - ms(a.atualizadoEm || a.criadoEm));
  $("cmMeusN").textContent = meus.length ? String(meus.length) : "";
  box.replaceChildren();
  if (!meus.length) { box.appendChild(el("p", "cm-sub", "Você ainda não anunciou na Comunidade.")); return; }
  meus.forEach((a) => {
    const C = CATEGORIAS_COM[a.categoria] || CATEGORIAS_COM.doacao;
    const l = el("button", "cm-meu"); l.type = "button"; l.style.setProperty("--cc", C.cor);
    const ft = el("span", "ft"); const f = fotoSegura((a.fotos || [])[0]); if (f) ft.style.backgroundImage = `url("${f}")`; else ft.appendChild(icone(C.ic));
    const tx = el("span", "tx"); tx.append(el("strong", null, a.titulo), el("small", null, `${C.nome} · ${oculto(a) ? "Escondido pela equipe" : vencido(a) && a.status !== "concluido" ? "Vencido: renove" : STATUS[a.status] || ""} · ${ha(a.atualizadoEm || a.criadoEm)}`));
    l.append(ft, tx);
    l.addEventListener("click", () => abrirItem(a));
    box.appendChild(l);
  });
}

// ---------- formulário ----------
async function reduzirFoto(arquivo) {
  const img = await new Promise((ok, erro) => { const i = new Image(); i.onload = () => ok(i); i.onerror = erro; i.src = URL.createObjectURL(arquivo); });
  let lado = 1080, q = 0.72, dados = "";
  for (let i = 0; i < 6; i++) {
    const k = Math.min(1, lado / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas"); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
    dados = c.toDataURL("image/jpeg", q);
    if (dados.length <= 190000) break;
    lado = Math.round(lado * 0.82); q = Math.max(0.5, q - 0.06);
  }
  URL.revokeObjectURL(img.src);
  return dados;
}
function abrirForm(a = null, catInicial = "doacao") {
  if (a?.guardado) { toast(`${motivoTexto(a)}: enquanto isso não dá para editar.`); return; }
  if (!eu) { location.href = "login.html"; return; }
  if (banimento) { avisoBanido(); return; }
  if (emailPendente(eu)) { mostrarAvisoEmail(eu); toast(MSG_EMAIL); return; }
  const d = a ? JSON.parse(JSON.stringify({ ...a, criadoEm: null, atualizadoEm: null })) : { categoria: catInicial, tipoItem: "", estado: "usado", entrega: "combinar", fotos: [], quarto: { vaga: "compartilhado", para: "todos", contasInclusas: false, mobiliado: true, vagas: 1 }, achado: { tipo: "perdido" } };
  if (!d.quarto) d.quarto = { vaga: "compartilhado", para: "todos", contasInclusas: false, mobiliado: true, vagas: 1 };
  if (!d.achado) d.achado = { tipo: "perdido" };
  let mexeu = false;
  const { cx, sair } = janela(a ? "Editar anúncio" : "Publicar", async () => !mexeu || confirmarHF({ titulo: a ? "Sair sem salvar?" : "Descartar o anúncio?", texto: "O que você escreveu não fica guardado.", ok: a ? "Sair" : "Descartar", icone: "lixo" }));
  cx.classList.add("form");
  const f = el("form", "cm-form"); f.noValidate = true;
  for (const ev of ["input", "change"]) f.addEventListener(ev, () => { mexeu = true; });
  cx.appendChild(f);
  f.appendChild(el("h2", "cm-form-tit", a ? "Editar anúncio" : "Publicar"));
  // Tipo do anúncio
  const cats = el("div", "cm-cats"); cats.setAttribute("role", "radiogroup"); cats.setAttribute("aria-label", "Tipo do anúncio");
  Object.entries(CATEGORIAS_COM).forEach(([k, C]) => {
    const b = el("button", "cm-cat"); b.type = "button"; b.dataset.cat = k; b.setAttribute("role", "radio");
    b.disabled = !!a && a.categoria !== k;
    b.textContent = { doacao: "Doar", troca: "Trocar", pedido: "Pedir", quarto: "Quarto", achados: "Achados" }[k];
    b.addEventListener("click", () => { d.categoria = k; pintarCampos(); });
    if (!b.disabled) cats.appendChild(b);
  });
  if (!a) f.appendChild(cats); // o tipo não muda depois de publicado
  const campos = el("div", "cm-campos");
  f.appendChild(campos);
  const campo = (rot, input, ajuda) => { const c = el("label", "cm-campo"); c.append(el("span", null, rot), input); if (ajuda) c.appendChild(el("small", null, ajuda)); return c; };
  const sel = (ops, valor, mudar) => { const s = document.createElement("select"); Object.entries(ops).forEach(([v, t]) => { const o = document.createElement("option"); o.value = v; o.textContent = t; s.appendChild(o); }); s.value = valor; s.addEventListener("change", () => mudar(s.value)); return s; };
  const inp = (valor, mudar, { max = 80, ph = "", tipo = "text", modo } = {}) => { const i = document.createElement("input"); i.type = tipo; i.maxLength = max; i.placeholder = ph; i.value = valor ?? ""; if (modo) i.inputMode = modo; i.addEventListener("input", () => mudar(i.value)); return i; };
  // Fotos (até 4)
  const fotosBox = el("div", "cm-fotos");
  const arq = document.createElement("input"); arq.type = "file"; arq.accept = "image/*"; arq.multiple = true; arq.hidden = true; arq.id = "cmArquivo";
  const pintarFotos = () => {
    fotosBox.replaceChildren();
    d.fotos.forEach((src, i) => {
      const p = el("div", "cm-foto"); p.style.backgroundImage = `url("${src}")`;
      const x = el("button", "x"); x.type = "button"; x.setAttribute("aria-label", "Tirar a foto"); x.appendChild(icone("fechar"));
      x.addEventListener("click", () => { d.fotos.splice(i, 1); mexeu = true; pintarFotos(); });
      p.appendChild(x); fotosBox.appendChild(p);
    });
    if (d.fotos.length < 4) { const add = el("button", "cm-foto add"); add.type = "button"; add.setAttribute("aria-label", "Adicionar foto"); add.append(icone("foto"), el("small", null, d.fotos.length ? `${d.fotos.length} de 4` : "Fotos")); add.addEventListener("click", () => { arq.dataset.max = 4 - d.fotos.length; arq.click(); }); fotosBox.appendChild(add); }
  };
  arq.addEventListener("change", async () => {
    const lista = [...(arq.files || [])].slice(0, 4 - d.fotos.length); arq.value = "";
    for (const x of lista) { try { d.fotos.push(await reduzirFoto(x)); } catch { toast("Não foi possível usar uma das fotos."); } }
    pintarFotos();
  });
  let local = null;
  function pintarCampos() {
    cats.querySelectorAll(".cm-cat").forEach((b) => { const on = b.dataset.cat === d.categoria; b.classList.toggle("on", on); b.setAttribute("aria-checked", String(on)); });
    campos.replaceChildren();
    const k = d.categoria;
    if (k !== "pedido") { campos.appendChild(fotosBox); pintarFotos(); }
    const ph = { doacao: "Ex.: Sofá de 3 lugares", troca: "Ex.: Troco bicicleta aro 26 por patinete", pedido: "Ex.: Preciso de um berço", quarto: "Ex.: Vaga em quarto no Pantanal, perto da UFSC", achados: "Ex.: Carteira marrom perdida no TICEN" }[k];
    campos.appendChild(campo("Título", inp(d.titulo, (v) => { d.titulo = v; }, { max: 80, ph })));
    if (k === "doacao" || k === "troca" || k === "pedido") {
      campos.appendChild(campo("O que é", sel({ "": "Escolha", ...TIPOS_ITEM }, d.tipoItem || "", (v) => { d.tipoItem = v; })));
      if (k !== "pedido") {
        const g = el("div", "cm-duas");
        g.append(campo("Estado", sel(ESTADOS, d.estado || "usado", (v) => { d.estado = v; })), campo("Entrega", sel(ENTREGA, d.entrega || "combinar", (v) => { d.entrega = v; })));
        campos.appendChild(g);
      }
    }
    if (k === "quarto") {
      const q = d.quarto;
      const g = el("div", "cm-duas");
      g.append(campo("Tipo de vaga", sel(VAGAS, q.vaga || "compartilhado", (v) => { q.vaga = v; })), campo("Para", sel(PARA, q.para || "todos", (v) => { q.para = v; })));
      campos.appendChild(g);
      const g2 = el("div", "cm-duas");
      g2.append(campo("Divisão das despesas (R$/mês)", inp(q.rateio ? String(q.rateio).replace(".", ",") : "", (v) => { const n = valorBR(v); q.rateio = n > 0 ? Math.min(n, 5000) : null; }, { max: 8, ph: "Ex.: 600", modo: "decimal" }), "Só a sua parte do aluguel e das contas, sem lucro."),
        campo("Quantas vagas", inp(q.vagas || 1, (v) => { const n = parseInt(v, 10); q.vagas = n >= 1 ? Math.min(n, 10) : 1; }, { max: 2, tipo: "number", modo: "numeric" })));
      campos.appendChild(g2);
      const g3 = el("div", "cm-duas");
      const disp = inp(q.disponivelEm || "", (v) => { q.disponivelEm = v; }, { tipo: "date" }); disp.dataset.titulo = "Disponível a partir de";
      g3.append(campo("Disponível a partir de", disp));
      const marcas = el("div", "cm-marcas");
      [["contasInclusas", "Contas inclusas"], ["mobiliado", "Mobiliado"]].forEach(([c, t]) => { const l = el("label", "cm-marca"); const x = document.createElement("input"); x.type = "checkbox"; x.checked = !!q[c]; x.addEventListener("change", () => { q[c] = x.checked; }); l.append(x, document.createTextNode(t)); marcas.appendChild(l); });
      g3.appendChild(marcas);
      campos.appendChild(g3);
      const reg = document.createElement("textarea"); reg.maxLength = 300; reg.placeholder = "Ex.: não fumantes, sem festas, divisão da limpeza..."; reg.value = q.regras || ""; reg.addEventListener("input", () => { q.regras = reg.value; });
      campos.appendChild(campo("Regras da casa (opcional)", reg));
      campos.appendChild(el("p", "cm-nota", "Aluguel de imóvel inteiro, por imobiliária ou com lucro não entra aqui: anuncie em Imóveis."));
    }
    if (k === "achados") {
      const x = d.achado;
      const g = el("div", "cm-duas");
      const data = inp(x.data || "", (v) => { x.data = v; }, { tipo: "date" }); data.dataset.titulo = "Quando?";
      g.append(campo("Você", sel({ perdido: "Perdi", encontrado: "Encontrei" }, x.tipo || "perdido", (v) => { x.tipo = v; })), campo("Quando", data));
      campos.appendChild(g);
      campos.appendChild(campo("Onde", inp(x.local, (v) => { x.local = v; }, { max: 80, ph: "Ex.: ônibus 133, Terminal Centro (TICEN)" })));
      campos.appendChild(el("p", "cm-nota", "Encontrou documento ou cartão? Não poste a foto do documento: descreva por cima e combine a devolução pelo chat."));
    }
    const desc = document.createElement("textarea"); desc.maxLength = 1000; desc.value = d.descricao || "";
    desc.placeholder = { doacao: "Conte como está, medidas, por que está doando e como combinar a retirada.", troca: "O que você oferece e o que aceita em troca.", pedido: "Conte o que precisa e para quem. Quem puder ajudar te chama no chat.", quarto: "Como é a casa, quem mora, o bairro e o que tem perto.", achados: "Descreva o objeto (cor, marca, detalhes) sem mostrar documentos." }[k];
    desc.addEventListener("input", () => { d.descricao = desc.value; });
    campos.appendChild(campo("Descrição", desc));
    const loc = el("div", "cm-lugar"); campos.appendChild(el("span", "cm-rot", "Onde"));
    campos.appendChild(loc);
    local = camposEndereco(loc, { campos: ["uf", "cidade", "bairro"], obrigatorios: ["uf", "cidade"], valor: { uf: d.uf || meuPerfil.uf, cidade: d.cidade || meuPerfil.cidade, cidadeIbge: d.cidadeIbge || meuPerfil.cidadeIbge, bairro: d.bairro || "" } });
  }
  pintarCampos();
  f.appendChild(arq);
  const aceite = el("label", "cm-aceite");
  const ac = document.createElement("input"); ac.type = "checkbox"; ac.id = "cmAceite"; ac.checked = !!a;
  aceite.append(ac, el("span", null, "Não vou vender nem cobrar. Quem descumpre pode ser banido."));
  const ver = el("button", "cm-link"); ver.type = "button"; ver.textContent = "Regras";
  ver.addEventListener("click", mostrarRegras);
  const pe = el("div", "cm-aceite-lin"); pe.append(aceite, ver); if (!a) f.appendChild(pe);
  const env = el("button", "cm-btn pri grande"); env.type = "submit"; env.textContent = a ? "Salvar" : "Publicar";
  const base = el("div", "cm-acoes"); base.appendChild(env); f.appendChild(base);
  f.addEventListener("submit", async (e) => {
    e.preventDefault();
    const k = d.categoria;
    const titulo = String(d.titulo || "").replace(/\s+/g, " ").trim();
    const descricao = String(d.descricao || "").trim();
    if (titulo.length < 3) { toast("Dê um título ao anúncio."); return; }
    if ((k === "doacao" || k === "troca" || k === "pedido") && !d.tipoItem) { toast("Escolha o que é."); return; }
    const texto = `${titulo} ${descricao} ${d.tipoItem || ""} ${d.quarto?.regras || ""} ${d.achado?.local || ""}`;
    if (VENDA.test(texto) || (k !== "quarto" && DINHEIRO.test(texto))) { toast("Aqui não pode vender nem falar de preço. Tire \"venda\", \"vendo\", \"R$\" ou valores como \"50 reais\" do texto (para vender, use o Shopping)."); return; }
    if (k === "achados" && !String(d.achado.local || "").trim()) { toast("Diga onde perdeu ou encontrou."); return; }
    if (k === "quarto" && d.quarto.disponivelEm && !/^\d{4}-\d{2}-\d{2}$/.test(d.quarto.disponivelEm)) { toast("Confira a data."); return; }
    const erroLocal = local?.validar(); if (erroLocal) { toast(erroLocal); return; }
    if (!ac.checked) { toast("Confirme que leu as regras da Comunidade."); ac.focus(); return; }
    env.disabled = true; env.textContent = a ? "Salvando..." : "Publicando...";
    try {
      const lo = local.ler();
      let subiu = true;
      const dados = {
        donoId: eu.uid, categoria: k, titulo: titulo.slice(0, 80), descricao: descricao.slice(0, 1000),
        fotos: k === "pedido" ? [] : d.fotos.slice(0, 4), status: a?.status || "disponivel",
        uf: lo.uf, cidade: lo.cidade, cidadeIbge: lo.cidadeIbge, bairro: String(lo.bairro || "").slice(0, 60),
        aceiteRegras: true
      };
      if (k === "doacao" || k === "troca" || k === "pedido") Object.assign(dados, { tipoItem: d.tipoItem, ...(k !== "pedido" ? { estado: d.estado || "usado", entrega: d.entrega || "combinar" } : {}) });
      if (k === "quarto") {
        const q = d.quarto;
        dados.quarto = { vaga: q.vaga || "compartilhado", rateio: Number(q.rateio) > 0 ? Math.round(Number(q.rateio) * 100) / 100 : null, contasInclusas: !!q.contasInclusas, mobiliado: !!q.mobiliado, vagas: Number.isInteger(q.vagas) ? q.vagas : 1, para: PARA[q.para] ? q.para : "todos", disponivelEm: /^\d{4}-\d{2}-\d{2}$/.test(q.disponivelEm || "") ? q.disponivelEm : "", regras: String(q.regras || "").replace(/[\n\r]+/g, " ").trim().slice(0, 300) };
      }
      if (k === "achados") dados.achado = { tipo: d.achado.tipo === "encontrado" ? "encontrado" : "perdido", data: /^\d{4}-\d{2}-\d{2}$/.test(d.achado.data || "") ? d.achado.data : "", local: String(d.achado.local || "").replace(/[\n\r]+/g, " ").trim().slice(0, 80) };
      // Com o Storage ligado, as fotos novas vão para lá e o anúncio guarda só os links.
      dados.busca = termosBusca([dados.titulo, TIPOS_ITEM[dados.tipoItem], CATEGORIAS_COM[k]?.nome, dados.bairro, dados.cidade, dados.descricao]);
      if (temStorage()) dados.fotos = await Promise.all(dados.fotos.map((f, i) => subirFoto(f, `comunidade/${eu.uid}/${i}`)));
      if (JSON.stringify(dados).length > 950000) throw new Error("Fotos grandes demais. Tire uma e tente de novo.");
      // Distância: pelo centro da cidade (o anúncio não guarda endereço, só bairro e cidade).
      if (a) {
        // Campos que deixaram de valer (trocou de categoria não pode; mas limpa o que sobrou).
        // Só atualiza: mandar o criadoEm de volta quebrava ao editar logo depois de publicar (a data da tela não é a do banco).
        const sobras = Object.fromEntries(["tipoItem", "estado", "entrega", "quarto", "achado"].filter((c) => !(c in dados)).map((c) => [c, fb.deleteField()]));
        subiu = await gravarNaRede(() => salvarAnuncio(a, { ...dados, ...sobras }), toast);
        Object.assign(a, dados);
      } else {
        const ref = fb.doc(fb.collection(fb.db, "comunidade"));
        await gravarNaRede(() => comRitmoNovo(fb, eu.uid, "anu", (lote) => { lote.set(ref, { ...dados, criadoEm: fb.serverTimestamp(), atualizadoEm: fb.serverTimestamp() }); }), toast);
        const novo = { id: ref.id, ...dados, criadoEm: { toMillis: () => Date.now() }, atualizadoEm: { toMillis: () => Date.now() } };
        if (posEu) await comDistancia([novo], posEu);
        todos.unshift(novo);
      }
      if (!a && voltarMural) { location.href = "mural.html?publicado=1"; return; }
      sair(); pintar(); pintarMeus();
      toast(a ? (subiu ? "Anúncio atualizado" : "Anúncio atualizado. Ele volta ao topo no máximo uma vez a cada 24 horas.") : "Publicado! Quem tiver interesse chama você no chat.");
    } catch (err) {
      env.disabled = false; env.textContent = a ? "Salvar" : "Publicar";
      toast(err?.code === "permission-denied" ? (banimento ? "Você está banido(a) da Comunidade." : "Não foi possível publicar. Confira se não tem venda ou preço no texto e tente de novo.") : err?.message || "Não foi possível publicar agora.");
    }
  });
}
function mostrarRegras() {
  const { cx } = janela("Regras da Comunidade");
  const ct = el("div", "cm-conteudo");
  ct.append(el("h2", null, "Regras da Comunidade"), el("p", "cm-sub", "A Comunidade é para ajudar: doar, trocar, pedir e dividir moradia, sem dinheiro no meio."));
  const ol = el("ol", "cm-regras"); REGRAS.forEach((r) => ol.appendChild(el("li", null, r))); ct.appendChild(ol);
  ct.append(el("h4", null, "Dicas de segurança"));
  const ul = el("ul", "cm-regras"); DICAS_SEGURANCA.forEach((r) => ul.appendChild(el("li", null, r))); ct.appendChild(ul);
  cx.appendChild(ct);
}
function avisoBanido() {
  const { cx } = janela("Banido da Comunidade");
  const ct = el("div", "cm-conteudo");
  const ate = ms(banimento.ate);
  ct.append(el("h2", null, "Você não pode anunciar na Comunidade"), el("p", "cm-sub", ate ? `Até ${new Date(ate).toLocaleDateString("pt-BR")}.` : "Banimento sem data de fim."),
    el("p", "cm-desc", `Motivo: ${banimento.motivo || "descumprimento das regras (venda ou cobrança)"}.`));
  const a = el("a", "cm-btn pri", "Falar com o suporte"); a.href = "suporte.html";
  ct.appendChild(a);
  cx.appendChild(ct);
}

// ---------- início ----------
function ligarTela() {
  // Busca vinda da página inicial: comunidade.html?q=termo
  const q = new URLSearchParams(location.search).get("q");
  if (q && $("cmBusca")) $("cmBusca").value = q.slice(0, 80);
  $("cmChips")?.addEventListener("click", (e) => {
    const b = e.target.closest("[data-cat]"); if (!b) return;
    filtroCat = b.dataset.cat;
    document.querySelectorAll("#cmChips [data-cat]").forEach((x) => { const on = x === b; x.classList.toggle("active", on); x.setAttribute("aria-pressed", String(on)); });
    pintar();
  });
  const item = $("cmItem");
  if (item) { item.append(...Object.entries({ "": "Tudo", ...TIPOS_ITEM }).map(([v, t]) => { const o = document.createElement("option"); o.value = v; o.textContent = t; return o; })); item.addEventListener("change", () => { filtroItem = item.value; pintar(); }); }
  $("cmOrdem")?.addEventListener("change", (e) => { ordem = e.target.value; pintar(); });
  // Busca nacional: além dos anúncios já carregados, pergunta ao Firebase pela palavra digitada (busca.js).
  let espera = null;
  const buscarMais = async () => {
    const t = ($("cmBusca")?.value || "").trim();
    if (t.length < 3 || !fb) return;
    const achados = await buscarNoServidor(fb, "comunidade", t);
    const ja = new Set(todos.map((x) => x.id)), novos = achados.filter((x) => !ja.has(x.id));
    if (!novos.length) return;
    if (posEu) await comDistancia(novos, posEu).catch(() => {});
    todos.push(...novos); pintar();
  };
  $("cmBusca")?.addEventListener("input", () => { pintar(); clearTimeout(espera); espera = setTimeout(buscarMais, 400); });
  $("cmBuscaForm")?.addEventListener("submit", (e) => { e.preventDefault(); pintar(); buscarMais(); $("cmLista")?.scrollIntoView({ behavior: "smooth", block: "start" }); });
  document.querySelectorAll("[data-anunciar]").forEach((b) => b.addEventListener("click", () => abrirForm(null, b.dataset.anunciar || "doacao")));
  $("cmVerRegras")?.addEventListener("click", mostrarRegras);
  $("cmLocalBtn")?.addEventListener("click", async () => {
    const f = await escolherLocal({ perfil: meuPerfil, pedirLocalizacao, esquecerPosicao, cores: { accent: "#e5487f", ink: "#ffffff" } });
    if (f !== null) trocarLugar();
  });
  $("cmVerMais")?.addEventListener("click", verMais);
  const bl = $("cmLocalBtn"); if (bl) { bl.prepend(icone("pin")); bl.appendChild(icone("baixo", "ci seta")); }
  pintarBotaoLocal();
  $("cmVerMeus")?.addEventListener("click", () => { $("cmMeusBox").hidden = !$("cmMeusBox").hidden; if (!$("cmMeusBox").hidden) $("cmMeusBox").scrollIntoView({ behavior: "smooth", block: "start" }); });
}
// ---------- lugar e carregamento (nacional) ----------
// Lê pelo lugar escolhido: a cidade, depois o estado e só então o Brasil (por-local.js, guardado 10 min no aparelho).
// "Ver mais anúncios" busca os próximos 60 do Brasil, dos mais novos para os mais antigos.
const noAr = (a) => a.status !== "concluido" && !oculto(a) && !vencido(a);
let maisNoServidor = false, maisAntigo = null;
function pintarBotaoLocal() {
  const b = $("cmLocalBtn"); if (!b) return;
  b.querySelector("span").textContent = rotuloLocal(lerLocal());
}
async function carregar() {
  const loc = lerLocal();
  const { lista } = await lerPorLocal(fb, docsComValidade, { colecao: "comunidade", loc, limite: 60, minimo: 30, noAr, chave: "cm" }).catch(() => ({ lista: [] }));
  const meus = todos.filter((a) => a.donoId === eu?.uid);
  const ja = new Set(lista.map((x) => x.id));
  todos = [...lista, ...meus.filter((x) => !ja.has(x.id))];
  maisAntigo = todos.reduce((m, a) => { const t = ms(a.atualizadoEm); return t && (!m || t < m) ? t : m; }, 0) || null;
  maisNoServidor = lista.length >= 30;
  if (posEu) await comDistancia(todos, posEu).catch(() => {});
}
async function verMais() {
  const b = $("cmVerMais"); if (!b || !fb) return;
  b.disabled = true; b.textContent = "Carregando...";
  try {
    const q = fb.query(fb.collection(fb.db, "comunidade"), fb.orderBy("atualizadoEm", "desc"), ...(maisAntigo ? [fb.startAfter(fb.Timestamp.fromMillis(maisAntigo))] : []), fb.limit(60));
    const s = await fb.getDocs(q);
    const ja = new Set(todos.map((x) => x.id));
    const novos = s.docs.map((d) => ({ id: d.id, ...d.data() })).filter((a) => !ja.has(a.id));
    if (posEu) await comDistancia(novos, posEu).catch(() => {});
    todos.push(...novos);
    maisAntigo = s.docs.length ? ms(s.docs[s.docs.length - 1].data().atualizadoEm) || maisAntigo : maisAntigo;
    maisNoServidor = s.docs.length === 60;
  } catch (e) { console.warn("Comunidade:", e.code || e.message); toast("Não deu para carregar mais agora."); }
  b.disabled = false; b.textContent = "Ver mais anúncios";
  pintar();
}
async function trocarLugar() {
  if (!fb) return;
  posEu = await minhaPosicao(meuPerfil).catch(() => null);
  await carregar(); pintar();
}

async function iniciar() {
  ligarTela();
  for (let i = 0; i < 100 && (!window.firebaseAuth || !window.firebaseDb); i++) await new Promise((r) => setTimeout(r, 50));
  if (!window.firebaseDb) return;
  const [auth, firestore] = await Promise.all([import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js"), import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js")]);
  fb = { ...firestore, db: window.firebaseDb };
  auth.onAuthStateChanged(window.firebaseAuth, async (u) => {
    if (!u || eu) return;
    eu = u;
    conferirEmail(u);
    meuPerfil = await docComValidade(fb, ["perfis_publicos", u.uid], 30 * 60000).then((s) => (s.exists() ? s.data() : {})).catch(() => ({}));
    // A barra de baixo da rede (a mesma do Diário), com a Comunidade marcada.
    montarBarra("comunidade"); pintarAvatarBarra(meuPerfil.fotoPerfil, meuPerfil.nome || u.displayName);
    const [pos, ban] = await Promise.all([
      minhaPosicao(meuPerfil).catch(() => null),
      fb.getDoc(fb.doc(fb.db, "programa_banidos", `${u.uid}_comunidade`)).then((s) => (s.exists() ? s.data() : null)).catch(() => null)
    ]);
    posEu = pos;
    banimento = ban && (!ms(ban.ate) || ms(ban.ate) > Date.now()) ? ban : null;
    $("cmBanido").hidden = !banimento;
    if (banimento) $("cmBanido").querySelector("span").textContent = `Você está banido(a) da Comunidade${ms(banimento.ate) ? " até " + new Date(ms(banimento.ate)).toLocaleDateString("pt-BR") : ""}. Motivo: ${banimento.motivo || "venda ou cobrança"}.`;
    await carregar();
    // Meus anúncios mais antigos (fora dos carregados) também aparecem em "Meus anúncios".
    try {
      const meus = await fb.getDocs(fb.query(fb.collection(fb.db, "comunidade"), fb.where("donoId", "==", u.uid), fb.limit(50)));
      const ja = new Set(todos.map((x) => x.id));
      // Os seus escondidos (esqueletos) vêm com o conteúdo guardado (guardar.js).
      (await completarGuardados(fb, "comunidade", meus.docs.map((d) => ({ id: d.id, ...d.data() })))).forEach((x) => { if (!ja.has(x.id)) todos.push(x); });
    } catch {}
    if (posEu) await comDistancia(todos, posEu);
    if (posEu) { const o = $("cmOrdem"); if (o) o.querySelector('[value="perto"]').disabled = false; }
    pintar(); pintarMeus();
    // O mesmo lugar do início e das vitrines: muda em outra página = muda aqui; sem escolha à mão, lê o GPS.
    aoMudarLocal(() => trocarLugar());
    atualizarPeloGps({ pedirLocalizacao, posicaoGuardada }).then((novo) => { if (novo) trocarLugar(); });
    // Chegou com uma busca (?q=): pergunta também ao Firebase, além dos 150 mais recentes.
    if (($("cmBusca")?.value || "").trim().length >= 3) $("cmBusca").dispatchEvent(new Event("input"));
    const p = new URLSearchParams(location.search);
    if (p.get("novo")) abrirForm(null, CATEGORIAS_COM[p.get("novo")] ? p.get("novo") : "doacao");
    else if (p.get("meus")) { $("cmMeusBox").hidden = false; $("cmMeusBox").scrollIntoView({ block: "start" }); }
    const idItem = p.get("item");
    if (idItem) {
      let a = todos.find((x) => x.id === idItem);
      if (!a) { try { const s = await fb.getDoc(fb.doc(fb.db, "comunidade", idItem)); if (s.exists()) a = { id: s.id, ...s.data() }; } catch {} }
      if (a && (a.donoId === eu.uid || (!oculto(a) && a.status !== "concluido"))) abrirItem(a); else toast("Este anúncio não está mais disponível.");
    }
    if (p.get("novo") || p.get("meus") || idItem) history.replaceState(history.state, "", "comunidade.html");
  });
}
if (document.getElementById("cmGrade")) iniciar();

// ---------- dentro do Mural (a Comunidade na rede, numa página só) ----------
// Pedido dele (10/11/2026): a Comunidade faz parte da rede social e não abre outra página. O Mural (mural.js) usa estas
// funções: o anúncio inteiro e o formulário de publicar abrem como janela por cima do Mural; ao publicar/mudar, avisa
// o Mural (aoMudar) para recarregar a lista.
export async function prepararEmbutido({ fb: f, eu: u, perfil, ...pagina }) {
  fora = pagina;
  if (eu) return;
  fb = f; eu = u; meuPerfil = perfil || {};
  const [pos, ban] = await Promise.all([
    minhaPosicao(meuPerfil).catch(() => null),
    fb.getDoc(fb.doc(fb.db, "programa_banidos", `${u.uid}_comunidade`)).then((s) => (s.exists() ? s.data() : null)).catch(() => null)
  ]);
  posEu = pos;
  banimento = ban && (!ms(ban.ate) || ms(ban.ate) > Date.now()) ? ban : null;
}
export async function abrirItemPorId(id, conhecido) {
  let a = conhecido ? { ...conhecido } : todos.find((x) => x.id === id);
  if (!a) { try { a = await lerComGuardado(fb, "comunidade", id); if (a) a = { ...a, id }; } catch {} }
  if (!a || !(a.donoId === eu?.uid || (!oculto(a) && a.status !== "concluido"))) { toast("Este anúncio não está mais disponível."); return; }
  const ja = todos.find((x) => x.id === a.id); if (!ja) todos.push(a); else if (conhecido) Object.assign(ja, a);
  abrirItem(todos.find((x) => x.id === a.id));
}
export function novoAnuncio(cat) { abrirForm(null, CATEGORIAS_COM[cat] ? cat : "doacao"); }
// Os seus anúncios, com os reservados, vencidos, encerrados e escondidos (com o conteúdo, guardar.js).
export async function meusAnuncios() {
  const s = await fb.getDocs(fb.query(fb.collection(fb.db, "comunidade"), fb.where("donoId", "==", eu.uid), fb.limit(50)));
  if (s.empty && s.metadata?.fromCache) throw new Error("sem resposta"); // sem internet vem vazio, sem erro
  const l = await completarGuardados(fb, "comunidade", s.docs.map((d) => ({ id: d.id, ...d.data() })));
  todos = [...todos.filter((x) => x.donoId !== eu.uid), ...l];
  return l.sort((a, b) => (a.status === "concluido") - (b.status === "concluido") || ms(b.atualizadoEm || b.criadoEm) - ms(a.atualizadoEm || a.criadoEm));
}
export const situacaoDe = (a) => (a.guardado || a._guardado || oculto(a) ? "Fora do ar" : a.status === "concluido" ? "Encerrado" : vencido(a) ? "Vencido, renove" : STATUS[a.status] || "Disponível");
