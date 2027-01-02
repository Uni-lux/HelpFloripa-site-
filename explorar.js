// =====================================================
// Explorar (aba do feed.html)
// - Abas em cima (27/12/2026, no estilo do Diário): Para você (grade de publicações sem fim) | Em alta (hashtags, lugares e
//   pessoas) | Negócios | Enquetes | Comunidade. Cada aba só lê os dados dela quando é aberta.
// - Busca numa tela por cima (#expBusca): Tudo | Pessoas | Negócios | Hashtags..., com as buscas recentes do aparelho (hf-buscas).
// - Página de uma #hashtag ou lugar (abrirTopico) e tela da publicação com as parecidas (abrirVisor).
// Sem campo nem regra nova: lê o que o Diário e as vitrines já leem. No app do Android esta página é desenhada por ele (feed.js).
// =====================================================
import { UFS } from "./endereco.js?v=1";
import {
  $, el, icone, ms, toast, pintarAvatar, urlSegura, nomeCidade, fb, eu, dados, meusSeguindo, escondido, silenciado, ganchos,
  obterPerfil, linhaPessoa, botaoSeguir, fotosDoPost, lerResumosEstrelas, minhaRede, jaVisto, definirOrigem, origemAtual, pilha,
  abrirCompositor, protegerSe, criarFolha, abrirFolha, abrirOpcoes, adiantarNumeros
} from "./rede.js?v=290";
import { flashesCarregados, mapaDoLugar, abrirFlashPorId } from "./stories.js?v=261";
import { comoChegar } from "./como-chegar.js?v=20";
import { afinidade } from "./gosto.js?v=2";
import { buscarNoServidor } from "./busca.js?v=1";
import { postsDoEstado, pesoRegiao, RECENTES_PAIS } from "./regiao.js?v=11";
import { buscarPessoas, pessoasRecentes, semAcento } from "./pessoas.js?v=12";
import { docsComValidade, docsPorIds, leitorRapido } from "./leituras.js?v=10";
import { capaDaArea, categoriaDaCapa } from "./capa-tipo.js?v=3";
import { ordenarJusto, dadosNegocio } from "./relevancia.js?v=5";
import { lerResumos, media } from "./avaliacoes.js?v=36";
import { CATEGORIAS, CORES_TIPO, NOMES_TIPO, PAGINA_TIPO, nomeCategoria, nomeCat, categoriasDe } from "./vitrine.js?v=189";
import { fimDaEnquete } from "./enquetes.js?v=7";
import { minhaPosicao, comDistancia, textoDistancia, distanciaKm } from "./perto.js?v=3";
import { semPausados, corDoPlano, lerPlano, classePlano, planosDosDonos, nivelPlano } from "./planos-base.js?v=18";
import { lerComunidade, cartaoComunidade, filtrosComunidade, comunidadeNoAr } from "./comunidade-cartao.js?v=4";
import { combinaPublico, leitorDe } from "./publico-alvo.js?v=1";
import { lerLocal as lugarEscolhido } from "./local-escolhido.js?v=3";
import { maisNovo, haNovidade } from "./novidades.js?v=1";
import { segurarTile, abrirPreviaPub } from "./previa-pub.js?v=23";

const DIARIO_VALIDADE = 3 * 60000, DIA = 864e5, HORA = 3600e3;
// Público da publicação: quem não está no público não vê no Explorar (publico-alvo.js). A posição entra quando chega.
let leitorExp = null;
const leitor = () => (leitorExp ||= leitorDe({ uid: eu.uid, dados, local: lugarEscolhido(), pos: posEu, segue: (u) => meusSeguindo.has(u) }));
// Região de quem lê: o lugar escolhido ("Você está em", o mesmo do Diário, do Início e das vitrines) ou a cidade do perfil.
const regiaoEu = () => { const l = lugarEscolhido(); return l.uf ? { uf: l.uf, cidadeIbge: Number(l.cidadeIbge) || 0 } : { uf: dados.uf || "", cidadeIbge: Number(dados.cidadeIbge) || 0 }; };
const postOculto = (p) => (p?.ocultoAte?.toMillis?.() ?? 0) > Date.now() || (p?.agendadoPara?.toMillis?.() ?? 0) > Date.now() || silenciado(p?.autorId) || !combinaPublico(p, leitor());
const lerLocal = (k, padrao) => { try { const v = JSON.parse(localStorage.getItem(k) || "null"); return v ?? padrao; } catch { return padrao; } };
const gravarLocal = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const NOME_TIPO = (t) => (t === "lojinha" ? "Shopping" : NOMES_TIPO[t] || "Negócio");
const linkNegocio = (n) => `${PAGINA_TIPO[n.tipo]}?negocio=${encodeURIComponent(n.id)}&de=explorar`;
// Link de uma publicação: abre a própria publicação (tela cheia, com as parecidas embaixo), como no Instagram.
const linkPost = (p) => `feed.html?post=${encodeURIComponent(p.id)}`;

// ---------- dados (lidos uma vez e guardados) ----------
// As mesmas publicações recentes dos Principais (mesma consulta e mesma chave no aparelho).
let postsP = null, postsEm = 0, ultimoDoc = null, acabouAntigas = false;
function postsRecentes(ler = docsComValidade) {
  if (postsP && Date.now() - postsEm < DIARIO_VALIDADE) return postsP;
  postsEm = Date.now();
  const q = fb.query(fb.collection(fb.db, "diario"), fb.orderBy("criadoEm", "desc"), fb.limit(RECENTES_PAIS));
  // Junto com as recentes do país, as recentes do seu estado (regiao.js), sem repetir.
  return (postsP = Promise.all([ler(fb, "diario-principais", q, DIARIO_VALIDADE), postsDoEstado(fb, regiaoEu().uf, undefined, ler)])
    .then(([s, doEstado]) => { const ja = new Set(s.docs.map((d) => d.id)); return { docs: s.docs, mais: doEstado.filter((p) => !ja.has(p.id)), size: s.size }; })
    .then((s) => (ultimoDoc = s.docs.at(-1) || null, s.size < RECENTES_PAIS && (acabouAntigas = true), [...s.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) })), ...s.mais]).filter((p) => !escondido(p.autorId) && !postOculto(p)))
    .catch((e) => { postsP = null; console.warn("Explorar:", e); return []; }));
}
// Negócios atualizados por último: a MESMA consulta e a mesma chave da página inicial (inicio.js), guardada
// por 10 min — quem vem do início não lê de novo. Eram 200 só aqui; a busca vai ao servidor (busca.js).
let negociosP = null;
function negociosRecentes() {
  return (negociosP ||= (async () => {
    const col = fb.collection(fb.db, "negocios");
    const s = await docsComValidade(fb, "inicio-negocios", fb.query(col, fb.orderBy("atualizadoEm", "desc"), fb.limit(60)), 10 * 60000)
      .catch(() => fb.getDocs(fb.query(col, fb.limit(60))));
    return semPausados(fb, prepararNegocios(s.docs.map((d) => ({ id: d.id, ...d.data() }))));
  })().catch((e) => { negociosP = null; console.warn("Explorar (negócios):", e); return []; }));
}
const prepararNegocios = (lista) => lista
  .filter((n) => n.nome && NOMES_TIPO[n.tipo] && (n.ocultoAte?.toMillis?.() ?? 0) <= Date.now() && !escondido(n.donoId))
  .map((n) => ({ ...n, _txt: semAcento([n.nome, nomeCategoria(n), ...categoriasDe(n).map((c) => nomeCat(n, c)), n.bairro, nomeCidade(n.cidade), n.descricao].filter(Boolean).join(" ")) }));
// Busca nacional (busca.js): negócios do Brasil inteiro com a palavra digitada + publicações com a #palavra.
async function negociosDoServidor(termo) { return semPausados(fb, prepararNegocios(await buscarNoServidor(fb, "negocios", termo))); }
async function postsComTag(palavra) {
  if (!/^[\p{L}\p{N}_]{2,30}$/u.test(palavra)) return [];
  const s = await fb.getDocs(fb.query(fb.collection(fb.db, "diario"), fb.where("tags", "array-contains", palavra.toLowerCase()), fb.limit(40))).catch(() => null);
  return s ? s.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) })).filter((p) => !escondido(p.autorId) && !postOculto(p)) : [];
}
const juntar = (...listas) => { const m = new Map(); listas.flat().forEach((x) => { if (!m.has(x.id)) m.set(x.id, x); }); return [...m.values()]; };
const notasNegocios = new Map();
async function notasDe(lista) {
  const falta = lista.filter((n) => !notasNegocios.has(n.id));
  if (falta.length) {
    const r = await lerResumos(fb, falta.map((n) => "neg_" + n.id)).catch(() => ({}));
    falta.forEach((n) => notasNegocios.set(n.id, r["neg_" + n.id] || null));
  }
  return (n) => notasNegocios.get(n.id);
}
// Quem segue você (mesma leitura guardada da "Sua rede").
let seguidoresP = null;
const meusSeguidores = () => (seguidoresP ||= docsComValidade(fb, "seguidores-" + eu.uid, fb.query(fb.collection(fb.db, "relacoes"), fb.where("tipo", "==", "seguir"), fb.where("alvoId", "==", eu.uid), fb.limit(500)), 15 * 60000)
  .then((s) => new Set(s.docs.map((d) => d.data().seguidorId))).catch(() => new Set()));
// "Florianópolis/SC", "florianopolis" e "Florianópolis" são a mesma cidade.
const nomeCid = (v) => String(nomeCidade(v) || "").split(/\s*[\/,]\s*|\s+-\s+/)[0].trim();
const chaveCidade = (v) => semAcento(nomeCid(v));
const minhaCidade = () => chaveCidade(dados.cidade || dados.cidadeNome);

// ---------- buscas recentes ----------
const CHAVE_BUSCAS = "hf-buscas";
const buscasRecentes = () => lerLocal(CHAVE_BUSCAS, []).filter((x) => typeof x === "string").slice(0, 10);
function guardarBusca(t) {
  t = String(t || "").trim().slice(0, 40);
  if (t.length < 2) return;
  gravarLocal(CHAVE_BUSCAS, [t, ...buscasRecentes().filter((x) => semAcento(x) !== semAcento(t))].slice(0, 10));
}
const linhaTx = (forte, sub) => { const t = el("span", "el-tx"); t.append(el("strong", null, forte), el("small", null, sub)); return t; };
const tituloSec = (t, botao, fn) => { const c = el("div", "eb-tit"); c.appendChild(el("h2", null, t)); if (botao) { const b = el("button", null, botao); b.type = "button"; b.addEventListener("click", fn); c.appendChild(b); } return c; };
// Busca vazia: as recentes e, embaixo, o que está em alta agora.
function pintarRecentes() {
  const box = $("buscaRecentes"), vazia = !$("buscaPessoas").value.trim();
  box.hidden = !vazia; $("btnLimparBusca").hidden = vazia;
  if (!vazia) { box.replaceChildren(); return; }
  const lista = buscasRecentes(), partes = [];
  if (lista.length) {
    partes.push(tituloSec("Recentes", "Limpar", () => { gravarLocal(CHAVE_BUSCAS, []); pintarRecentes(); }));
    partes.push(...lista.map((t) => {
      const l = el("div", "br-item");
      const b = el("button", "br-usar"); b.type = "button";
      b.append(icone(t.startsWith("#") ? "hashtag" : "relogio", "i s"), el("span", null, t));
      b.addEventListener("click", () => { $("buscaPessoas").value = t; guardarBusca(t); buscar(); });
      const x = el("button", "br-tirar"); x.type = "button"; x.setAttribute("aria-label", `Tirar "${t}" das buscas recentes`); x.appendChild(icone("fechar", "i xs"));
      x.addEventListener("click", () => { gravarLocal(CHAVE_BUSCAS, buscasRecentes().filter((y) => y !== t)); pintarRecentes(); });
      l.append(b, x);
      return l;
    }));
  }
  if (assuntos.length) partes.push(tituloSec("Em alta"), ...assuntos.slice(0, 5).map(linhaAssunto));
  if (!partes.length) partes.push(vazioExp("Busque no Help Floripa", "Pessoas, negócios, #hashtags, lugares e publicações."));
  box.replaceChildren(...partes);
}
// A tela da busca abre por cima do Explorar. "Voltar" do celular e Esc fecham (voltar.js).
function abrirBusca(termo = "") {
  const t = $("expBusca"); t.hidden = false; document.body.classList.add("travado");
  $("buscaPessoas").value = termo; buscar(); $("buscaPessoas").focus();
}
function fecharBusca() {
  const t = $("expBusca"); if (t.hidden) return;
  $("buscaPessoas").blur(); t.hidden = true; $("buscaPessoas").value = ""; ultimoTermo = ""; $("listaPessoas").replaceChildren();
  if (!pilha.length && !topico && !visor) document.body.classList.remove("travado");
}

// ---------- busca ----------
const ABAS_BUSCA = [["tudo", "Tudo"], ["pessoas", "Pessoas"], ["negocios", "Negócios"], ["comunidade", "Comunidade"], ["tags", "Hashtags"], ["lugares", "Lugares"], ["posts", "Publicações"]];
let abaBusca = "tudo", tempoBusca = null, ultimoTermo = "";
let achados = { pessoas: [], negocios: [], comunidade: [], tags: [], lugares: [], posts: [] };

async function buscar() {
  const termo = $("buscaPessoas").value.trim();
  pintarRecentes();
  $("abasBusca").hidden = $("listaPessoas").hidden = !termo;
  if (!termo) { ultimoTermo = ""; return; }
  if (termo !== ultimoTermo) abaBusca = termo.startsWith("#") ? "tags" : "tudo";
  ultimoTermo = termo;
  const corpo = $("listaPessoas");
  if (!corpo.querySelector(".res-sec, .linha")) corpo.replaceChildren(el("div", "lista-vazia", "Buscando..."));
  const limpo = termo.replace(/^[#@]/, "");
  const t = semAcento(limpo);
  const semNeg = termo.startsWith("#") || termo.startsWith("@");
  const [pessoas, negRecentes, negServidor, recentes, comTag, comRecentes, comServidor] = await Promise.all([
    termo.startsWith("#") ? [] : buscarPessoas(fb, termo, { limite: 30 }),
    semNeg ? [] : negociosRecentes(),
    semNeg || t.length < 3 ? [] : negociosDoServidor(limpo),
    postsRecentes(),
    termo.startsWith("@") || /\s/.test(limpo) ? [] : postsComTag(limpo),
    semNeg ? [] : comunidadeRecentes(),
    semNeg || t.length < 3 ? [] : comunidadeDoServidor(limpo)
  ]);
  const negocios = juntar(negRecentes, negServidor), posts = juntar(recentes, comTag);
  if ($("buscaPessoas").value.trim() !== termo) return;
  // Hashtags: as das publicações recentes que começam com o que foi digitado (e a exata, contada no servidor).
  const tags = new Map();
  if (!termo.startsWith("@")) posts.forEach((p) => (p.tags || []).forEach((tg) => { if (semAcento(tg).startsWith(t)) tags.set(tg, (tags.get(tg) || 0) + 1); }));
  const exata = /^[\p{L}\p{N}_]{1,30}$/u.test(limpo) && !termo.startsWith("@") ? limpo.toLowerCase() : "";
  if (exata && !tags.has(exata) && termo.startsWith("#")) tags.set(exata, 0);
  // Negócios achados: a mesma ordem justa das vitrines (1 espaço pago a cada 5), com o quanto o nome bate com o que
  // foi digitado pesando junto (nome que começa com a palavra vem antes).
  const negAchados = t.length < 2 ? [] : negocios.filter((n) => t.split(/\s+/).every((x) => n._txt.includes(x)));
  const planosAch = await planosDosDonos(fb, negAchados.map((n) => n.donoId), docsPorIds);
  if ($("buscaPessoas").value.trim() !== termo) return;
  achados = {
    pessoas: pessoas.filter((p) => p.uid !== eu.uid && !escondido(p.uid)),
    negocios: ordenarJusto(negAchados, (n) => dadosNegocio(n, { nivel: nivelPlano(planosAch.get(n.donoId)), fator: 0.6 + 0.2 * peso(n) }), { dono: (n) => n.donoId, semente: eu.uid }).slice(0, 40),
    comunidade: t.length < 2 ? [] : juntar(comRecentes, comServidor).filter((a) => { const x = semAcento(`${a.titulo || ""} ${a.descricao || ""} ${a.bairro || ""} ${a.cidade || ""}`); return t.split(/\s+/).every((p) => x.includes(p)); }).slice(0, 40),
    tags: [...tags].map(([tag, n]) => ({ tag, n })).sort((a, b) => b.n - a.n || (b.tag === exata) - (a.tag === exata)).slice(0, 20),
    // Lugares marcados nas publicações e nos flashes (os do Em alta) com o nome que foi digitado.
    lugares: t.length < 2 || termo.startsWith("@") || termo.startsWith("#") ? [] : (assuntos.length ? assuntos : contarAssuntos(posts)).filter((x) => x.tipo === "lugar" && semAcento(x.nome).includes(t)).slice(0, 20),
    posts: t.length < 2 || termo.startsWith("@") ? [] : posts.filter((p) => semAcento(`${p.texto || ""} ${(p.tags || []).join(" ")} ${p.enquete?.pergunta || ""}`).includes(t)).slice(0, 30)
  };
  function peso(n) { const nm = semAcento(n.nome); return (nm.startsWith(t) ? 3 : nm.includes(t) ? 2 : 0) + (minhaCidade() && chaveCidade(n.cidade) === minhaCidade() ? 1 : 0); }
  pintarAbasBusca();
  pintarResultados();
  // A contagem exata da hashtag vem do servidor (todas as publicações, não só as recentes).
  if (exata && achados.tags.some((x) => x.tag === exata)) {
    const n = await fb.getCountFromServer(fb.query(fb.collection(fb.db, "diario"), fb.where("tags", "array-contains", exata))).then((x) => x.data().count).catch(() => null);
    const item = achados.tags.find((x) => x.tag === exata);
    if (n == null || !item || $("buscaPessoas").value.trim() !== termo) return;
    // Hashtag que ninguém usou: sai da lista. Usada: mostra o total e sobe para o topo.
    if (!n) achados.tags = achados.tags.filter((x) => x !== item);
    else { item.n = Math.max(item.n, n); item.contada = true; achados.tags = [item, ...achados.tags.filter((x) => x !== item)]; }
    pintarAbasBusca(); pintarResultados();
  }
}
function pintarAbasBusca() {
  $("abasBusca").replaceChildren(...ABAS_BUSCA.filter(([id]) => id === "tudo" || id === abaBusca || achados[id].length).map(([id, nome]) => {
    const b = el("button"); b.type = "button"; b.setAttribute("role", "tab"); b.dataset.aba = id;
    b.setAttribute("aria-selected", String(abaBusca === id));
    b.appendChild(el("span", null, nome));
    b.addEventListener("click", () => { abaBusca = id; pintarAbasBusca(); pintarResultados(); });
    return b;
  }));
}
function pintarResultados() {
  const corpo = $("listaPessoas");
  const total = achados.pessoas.length + achados.negocios.length + achados.comunidade.length + achados.tags.length + achados.lugares.length + achados.posts.length;
  if (!total) { corpo.replaceChildren(vazioExp("Nada encontrado", "Tente o @usuário, uma #hashtag ou outra palavra.")); return; }
  const secoes = [];
  const tudo = abaBusca === "tudo";
  const secao = (id, titulo, itens, limite) => {
    if (!itens.length || (!tudo && abaBusca !== id)) return;
    const s = el("div", "res-sec");
    if (tudo) s.appendChild(tituloSec(titulo, itens.length > limite ? "Ver tudo" : "", () => { abaBusca = id; pintarAbasBusca(); pintarResultados(); }));
    s.append(...desenhar(id, itens.slice(0, tudo ? limite : 60)));
    secoes.push(s);
  };
  secao("pessoas", "Pessoas", achados.pessoas, 4);
  secao("negocios", "Negócios", achados.negocios, 3);
  secao("comunidade", "Comunidade", achados.comunidade, 4);
  secao("tags", "Hashtags", achados.tags, 3);
  secao("lugares", "Lugares", achados.lugares, 3);
  secao("posts", "Publicações", achados.posts, 6);
  corpo.replaceChildren(...(secoes.length ? secoes : [vazioExp("Nada nesta aba", "Veja em Tudo.")]));
  if (achados.negocios.length && (tudo || abaBusca === "negocios")) notasDe(achados.negocios.slice(0, 60)).then((nota) => corpo.querySelectorAll("[data-neg]").forEach((x) => pintarNota(x, nota({ id: x.dataset.neg })))).catch(() => {});
}
function desenhar(id, itens) {
  if (id === "pessoas") return itens.map((p) => linhaPessoa({
    uid: p.uid, nome: p.nome, foto: p.fotoPerfil,
    sub: [p.nickname ? "@" + p.nickname : "", nomeCidade(p.cidade || p.cidadeNome)].filter(Boolean).join(" · ")
  }));
  if (id === "negocios") return itens.map(linhaNegocio);
  if (id === "comunidade") { const g = el("div", "exp-duas"); g.append(...itens.map((a) => cartaoComunidade(a, "explorar"))); return [g]; }
  if (id === "tags") return itens.map((x) => {
    const b = el("a", "linha-tag"); b.href = `feed.html?tag=${encodeURIComponent(x.tag)}`;
    const ic = el("span", "ic-tag"); ic.appendChild(icone("hashtag", "i s"));
    b.append(ic, linhaTx("#" + x.tag, x.n ? `${plural(x.n, "publicação", "publicações")}${x.contada ? "" : " recentes"}` : "Ver publicações"));
    return b;
  });
  if (id === "lugares") return itens.map((x) => {
    const b = el("a", "linha-tag lugar"); b.href = linkTopico({ local: x });
    const ic = el("span", "ic-tag"); ic.appendChild(icone("local", "i s"));
    b.append(ic, linhaTx(String(x.nome).split(",")[0], metaAssunto(x)));
    return b;
  });
  const g = el("div", "exp-grade res-grade");
  g.append(...itens.map((p) => tilePost(p, null, false)));
  return [g];
}
function linhaNegocio(n) {
  const a = el("a", "linha linha-neg"); a.href = linkNegocio(n); a.dataset.neg = n.id;
  a.style.setProperty("--c", CORES_TIPO[n.tipo] || "var(--accent)");
  const av = el("div", "avatar neg");
  const f = urlSegura(n.foto) || urlSegura((n.fotos || [])[0]);
  pintarAvatar(av, f, n.nome);
  // Anel da foto pela cor do plano de quem anuncia (como nas vitrines).
  if (n.donoId) lerPlano(fb, n.donoId).then((pl) => { av.dataset.plano = classePlano(pl).slice(6); });
  const t = el("div", "txt");
  t.append(el("strong", null, n.nome), el("small", null, [NOME_TIPO(n.tipo), nomeCategoria(n) !== NOMES_TIPO[n.tipo] ? nomeCategoria(n) : "", [n.bairro, nomeCid(n.cidade)].filter(Boolean).join(", ")].filter(Boolean).join(" · ")));
  a.append(av, t, el("span", "neg-nota"));
  return a;
}
function pintarNota(alvo, r) {
  const box = alvo.querySelector(".neg-nota");
  if (!box) return;
  box.replaceChildren();
  if (r?.total) box.append(icone("estrela", "i xs"), document.createTextNode(media(r).toFixed(1).replace(".", ",")));
}

// ---------- início do Explorar ----------
let feitoEm = 0;
// Puxar para atualizar no Explorar: monta tudo de novo com o que há de novo no servidor.
// Puxar para atualizar esperto: pergunta se saiu publicação ou negócio depois do mais novo que está na tela (2 leituras);
// sem novidade e com menos de 10 min, nada é relido. Com novidade, lê de novo (os recentes e os negócios).
export async function recarregarExplorar() {
  const [posts, negs] = await Promise.all([postsP || [], negociosP || []]);
  const velho = !feitoEm || Date.now() - feitoEm > 10 * 60000 || !posts.length;
  if (!velho) {
    const [a, b] = await Promise.all([
      haNovidade(fb, fb.db, "diario", [], "criadoEm", maisNovo(posts)),
      haNovidade(fb, fb.db, "negocios", [], "atualizadoEm", maisNovo(negs, "atualizadoEm")),
    ]);
    if (!a && !b) return;
    if (b) negociosP = null;
    if (!a) { feitoEm = 0; postsEm = Date.now(); await abrirExplorar(); return; }
  }
  postsP = null; negociosP = null; comunidadeP = null; feitoEm = 0;
  await abrirExplorar();
}
const ABAS_EXP = [["voce", "Para você"], ["alta", "Em alta"], ["negocios", "Negócios"], ["enquetes", "Enquetes"], ["comunidade", "Comunidade"]];
let abaExp = "voce", pronto = false, aoTrocar = () => {};
const rolagemDe = {}, feitas = new Set();
/** Para a tela do app (feed.js): já há o que desenhar, os blocos na ordem e quem avisar quando a aba troca. */
export const explorarPronto = () => pronto;
export function ligarExplorarNoApp(fn) { aoTrocar = fn; }
export function blocosDoExplorar() {
  const l = [], por = (x) => { if (x && !x.hidden && x.getClientRects().length) l.push(x); };
  por($("expClasses"));
  for (const sec of document.querySelectorAll("#exploraConteudo > section")) if (!sec.hidden) for (const x of sec.children) { if (x.matches(".exp-grade, .exp-duas, .alta-lista")) for (const y of x.children) por(y); else por(x); }
  return l;
}
function pintarAbasExp() {
  const w = $("abasExplorar");
  if (!w.children.length) w.append(...ABAS_EXP.map(([k, nome]) => {
    const b = el("button"); b.type = "button"; b.dataset.exp = k; b.setAttribute("role", "tab"); b.appendChild(el("span", null, nome));
    b.addEventListener("click", () => irAbaExp(k));
    return b;
  }));
  let ativa = null;
  for (const b of w.children) { const on = b.dataset.exp === abaExp; b.setAttribute("aria-selected", String(on)); if (on) ativa = b; }
  if (ativa && w.scrollWidth > w.clientWidth) w.scrollTo({ left: ativa.offsetLeft - (w.clientWidth - ativa.offsetWidth) / 2, behavior: "smooth" });
  for (const x of document.querySelectorAll("#exploraConteudo > [data-exp]")) x.hidden = !x.dataset.exp.split(" ").includes(abaExp);
}
function irAbaExp(k) {
  if (k === abaExp) { scrollTo({ top: 0, behavior: "smooth" }); return; }
  rolagemDe[abaExp] = scrollY; abaExp = k; pintarAbasExp(); encherAba();
  const y = rolagemDe[k] || 0; scrollTo({ top: y, behavior: "instant" }); window.__hfMostrarTopo?.(); aoTrocar(y);
}
const vazioExp = (titulo, texto) => { const v = el("div", "exp-vazio"); v.append(el("strong", null, titulo), el("small", null, texto)); return v; };
const semDados = (sec) => sec.replaceChildren(vazioExp("Não deu para carregar", "Confira a internet e puxe para atualizar."));
// Enquanto lê: o formato do que vem (a rodinha saía quadrada na tela do app; vídeo do dono, 27/12/2026).
function esqueletoDe(k) {
  const w = el("div", "exp-esq " + (k === "negocios" || k === "comunidade" ? "cartoes" : "linhas")); w.setAttribute("role", "status"); w.setAttribute("aria-label", "Carregando");
  for (let i = 0; i < (k === "negocios" || k === "comunidade" ? 4 : 5); i++) { const c = el("div"); c.append(el("i"), el("b"), el("b")); w.appendChild(c); }
  return w;
}
// Cada aba lê o que é dela na primeira vez que aparece.
async function encherAba() {
  const k = abaExp; if (feitas.has(k)) return; feitas.add(k);
  const sec = { negocios: "secNegocios", enquetes: "secEnquetes", comunidade: "secComunidade", alta: "secAlta" }[k];
  if (sec && !$(sec).children.length) $(sec).replaceChildren(esqueletoDe(k));
  try {
    if (k === "negocios") await pintarNegocios(); else if (k === "comunidade") await pintarComunidade();
    else { const lista = await postsRecentes(); if (k === "enquetes") pintarEnquetes(lista); else pintarAlta(lista); }
  } catch (e) { feitas.delete(k); console.warn("Explorar:", e); if (sec) semDados($(sec)); }
}
export async function abrirExplorar() {
  pintarAbasExp();
  if (Date.now() - feitoEm < 3 * 60000) return;
  const vez = feitoEm = Date.now();
  // Abre com a cópia do aparelho; a lista do servidor entra por trás, só se a pessoa ainda não mexeu na página.
  const rapido = leitorRapido();
  const lista = await postsRecentes(rapido.ler);
  rapido.terminar();
  rapido.pronto.then(async (usou) => {
    if (!usou || feitoEm !== vez) return;
    postsP = null; acabouAntigas = false; const nova = await postsRecentes(), cara = (l) => l.map((p) => p.id).join();
    if (!nova.length || feitoEm !== vez || cara(nova) === cara(lista) || scrollY > 60 || abaExp !== "voce" || !$("exploraGrade").getClientRects().length) return;
    await lerResumosEstrelas(nova.map((p) => p.id)).then((r) => { resumosPosts = r; }).catch(() => {});
    if (feitoEm !== vez || scrollY > 60 || abaExp !== "voce") return;
    assuntos = contarAssuntos(nova); postsDestaque = nova; pintarDestaques(); feitas.clear(); feitas.add("voce");
  }).catch(() => {});
  assuntos = contarAssuntos(lista);
  // As curtidas entram na ordem da grade e do Em alta; se demorarem, a grade aparece sem elas.
  const curtidas = lerResumosEstrelas(lista.map((p) => p.id)).then((r) => { resumosPosts = r; }).catch(() => {});
  await Promise.race([curtidas, new Promise((ok) => setTimeout(ok, 1200))]);
  postsDestaque = lista; pintarDestaques(); pronto = true; aoTrocar(null);
  feitas.clear(); feitas.add("voce"); encherAba();
  curtidas.then(() => {
    if (abaExp === "alta") return pintarAlta(lista);
    // Em alta e Enquetes saem do que já foi lido: ficam prontas antes do toque.
    const antes = feitoEm; (window.requestIdleCallback || setTimeout)(() => { if (feitoEm !== antes) return; for (const [k, fn] of [["alta", pintarAlta], ["enquetes", pintarEnquetes]]) if (!feitas.has(k)) { feitas.add(k); try { fn(lista); } catch (e) { feitas.delete(k); console.warn("Explorar:", e); } } });
  });
}

// ---------- Em alta: Top 20 de assuntos do Help Floripa (10/11/2026, revisto no mesmo dia) ----------
// Só as hashtags e os lugares das PUBLICAÇÕES (as mesmas que o Explorar já leu). As # e os lugares dos flashes aparecem no
// Flash e na página do assunto ("Nos flashes agora"), mas não entram na contagem.
// Nota de cada assunto: cada publicação vale pela recência (meia-vida ~2 dias), pela sua região e pelas curtidas que recebeu;
// de cada pessoa só as 2 melhores publicações contam cheio (as outras ¼: repetir a mesma # não põe ninguém no topo);
// mais pessoas usando = nota maior, assunto de uma pessoa só vale menos. "Subindo" = mais uso nas últimas 24 h do que no dia
// anterior; "Novo" = apareceu nas últimas 24 h e já tem 2 pessoas. Hashtags iguais sem acento e lugares a menos de 800 m
// viram um assunto só. Nada inventado: só dados do próprio site.
const ALTA_MAX = 100;
let assuntos = [], filtroAlta = "tudo", altaVer = 10;
// Onde contar (Em alta e Hall da fama): Brasil, o estado ou a cidade (lugar escolhido ou a cidade do perfil), pela região
// gravada na publicação (diario.autorUf / autorIbge). Guardado no aparelho.
let escopoAlta = (() => { try { return localStorage.getItem("hf-alta-escopo") || "brasil"; } catch { return "brasil"; } })();
const regiaoNome = () => {
  const l = lugarEscolhido(), r = regiaoEu();
  const cid = String((l.uf ? l.cidade : dados.cidade) || "").split("/")[0].trim();
  return { uf: r.uf, ibge: r.cidadeIbge, cidade: cid };
};
const doEscopo = (p, esc, r) => (esc === "estado" ? !!r.uf && p.autorUf === r.uf : esc === "cidade" ? !!r.ibge && Number(p.autorIbge) === r.ibge : true);
const ONDE = () => {
  const r = regiaoNome();
  const ops = [["brasil", "Brasil", "no Brasil"], ...(r.uf ? [["estado", UFS.find(([u]) => u === r.uf)?.[1] || r.uf, "em " + r.uf]] : []), ...(r.ibge ? [["cidade", r.cidade || "Sua cidade", "em " + (r.cidade || "sua cidade")]] : [])];
  if (!ops.some(([k]) => k === escopoAlta)) escopoAlta = "brasil";
  return ops;
};
const botaoEscolha = (texto, rotulo, fn) => { const b = el("button", "exp-escolha"); b.type = "button"; b.setAttribute("aria-label", rotulo); b.append(el("span", null, texto), icone("avancar", "i xs")); b.addEventListener("click", fn); return b; };
function barraAlta(lista) {
  const ops = ONDE(), pessoas = filtroAlta === "pessoas";
  const pil = el("div", "exp-pils"); pil.setAttribute("role", "tablist"); pil.setAttribute("aria-label", "O que está em alta");
  [["tudo", "Tudo"], ["tag", "Hashtags"], ["lugar", "Lugares"], ["pessoas", "Pessoas"]].forEach(([k, nome]) => {
    const b = el("button", null, nome); b.type = "button"; b.setAttribute("role", "tab"); b.dataset.tipo = k; b.setAttribute("aria-selected", String(filtroAlta === k));
    b.addEventListener("click", () => { filtroAlta = k; altaVer = 10; pintarAlta(lista); });
    pil.appendChild(b);
  });
  // 27/12/2026 (print do dono): o lugar na mesma linha dos tipos e o menu só com as opções, com o nome do estado por extenso.
  pil.prepend(botaoEscolha(escopoAlta === "estado" ? regiaoNome().uf : ops.find(([k]) => k === escopoAlta)[1], "Onde contar", () => abrirOpcoes("Em alta em", ops.map(([k, nome]) => ({ rotulo: nome, marcado: k === escopoAlta, fn: () => {
    escopoAlta = k; try { localStorage.setItem("hf-alta-escopo", k); } catch {}
    altaVer = 10; pintarAlta(listaAlta);
  } })))));
  if (pessoas) pil.append(botaoEscolha(abaHall === "hoje" ? "Hoje" : "Esta semana", "Período", () => abrirOpcoes("Período", ABAS_HALL.map(([k, nome]) => ({ rotulo: nome, marcado: k === abaHall, fn: () => { abaHall = k; pintarAlta(listaAlta); } })))));
  return [pil];
}
const chaveLugar = (nome) => semAcento(String(nome || "").split(",")[0]).trim();
// Figurinhas tocáveis do flash: "h|tag|x|y|w|h" e "l|nome|lat|lng|x|y|w|h" (só para "Nos flashes agora" da página do assunto).
function toquesDoFlash(f) {
  const tags = [], lugares = [];
  (Array.isArray(f?.toques) ? f.toques : []).forEach((t) => {
    const p = String(t).split("|");
    if (p[0] === "h" && /^[\p{L}\p{N}_]{1,30}$/u.test(p[1] || "")) tags.push(p[1].toLowerCase());
    if (p[0] === "l" && p[1] && Number.isFinite(Number(p[2])) && Number.isFinite(Number(p[3]))) lugares.push({ nome: p[1], lat: Number(p[2]), lng: Number(p[3]) });
  });
  return { tags, lugares };
}
const flashesDaPagina = () => { try { return flashesCarregados().filter((f) => !escondido(f.autorId) && !silenciado(f.autorId)); } catch { return []; } };
function contarAssuntos(lista, agora = Date.now()) {
  const m = new Map(), reg = regiaoEu(), lugares = [];
  const somar = (k, base, p, nomeVisto) => {
    let x = m.get(k);
    if (!x) { x = { ...base, k, n: 0, hoje: 0, ontem: 0, notas: 0, primeiro: agora, porAutor: new Map(), formas: new Map(), capa: "", capaW: -1 }; m.set(k, x); }
    const idade = Math.max(0, agora - (ms(p.criadoEm) || agora));
    const r = resumosPosts.get(p.id) || { total: 0 };
    const eng = 1 + 0.45 * Math.log1p(2 * r.total);
    const w = pesoRegiao(p, reg) * eng / (1 + idade / (2 * DIA));
    (x.porAutor.get(p.autorId) || x.porAutor.set(p.autorId, []).get(p.autorId)).push(w);
    x.n++; x.notas += r.total;
    if (idade < DIA) x.hoje++; else if (idade < 2 * DIA) x.ontem++;
    x.primeiro = Math.min(x.primeiro, agora - idade);
    x.formas.set(nomeVisto, (x.formas.get(nomeVisto) || 0) + 1);
    const foto = fotosDoPost(p)[0];
    if (foto && w > x.capaW) { x.capa = foto; x.capaW = w; }
  };
  lista.forEach((p) => {
    if (p.autorId && escondido(p.autorId)) return;
    new Set((p.tags || []).map((t) => String(t).toLowerCase())).forEach((t) => somar("t:" + semAcento(t), { tipo: "tag", nome: t }, p, t));
    const l = p.local;
    if (l?.nome && Number.isFinite(l.lat) && Number.isFinite(l.lng)) {
      // Lugar: o mesmo nome ou outro a menos de 800 m é o mesmo assunto.
      let k = "l:" + chaveLugar(l.nome);
      if (!m.has(k)) { const perto = lugares.find((y) => distanciaKm(y, l) <= 0.8); if (perto) k = perto.k; else lugares.push({ k, lat: l.lat, lng: l.lng }); }
      somar(k, { tipo: "lugar", nome: l.nome, lat: l.lat, lng: l.lng }, p, l.nome);
    }
  });
  return [...m.values()].map((x) => {
    let p = 0;
    x.porAutor.forEach((ws) => ws.sort((a, b) => b - a).forEach((w, i) => { p += i < 2 ? w : w * 0.25; }));
    const pessoas = x.porAutor.size;
    p *= (1 + Math.log1p(pessoas - 1) * 0.7) * (pessoas === 1 ? 0.6 : 1);
    const nome = [...x.formas.entries()].sort((a, b) => b[1] - a[1])[0][0]; // a forma mais usada (com ou sem acento)
    return { ...x, nome: x.tipo === "tag" ? nome : x.nome, p, pessoas, novo: agora - x.primeiro < DIA && pessoas >= 2, subindo: x.hoje >= 2 && x.hoje > x.ontem * 1.5 };
  })
    // Em alta só com 2+ publicações: com uma publicação só, todas as hashtags dela viravam o "Top" (achado de 12/11/2026).
    .filter((x) => x.n >= 2)
    .sort((a, b) => b.p - a.p || b.pessoas - a.pessoas || b.n - a.n);
}
const nomeAssunto = (x) => (x.tipo === "tag" ? "#" + x.nome : String(x.nome).split(",")[0]);
const metaAssunto = (x) => plural(x.n, "publicação", "publicações");
const posicaoEmAlta = (k, local) => {
  const i = assuntos.findIndex((x) => x.k === k || (x.tipo === "tag" && x.k === "t:" + semAcento(String(k).slice(2))) || (local && x.tipo === "lugar" && distanciaKm(x, local) <= 0.8));
  return i >= 0 && i < ALTA_MAX ? i + 1 : 0;
};
let listaAlta = [];
const abrirAssunto = (x) => abrirTopico(x.tipo === "tag" ? { tag: x.nome } : { local: { nome: x.nome, lat: x.lat, lng: x.lng } });
// Uma linha do Em alta: posição (com o quanto subiu ou caiu), nome, contagem e a melhor foto do assunto.
function linhaAssunto(x, i, delta) {
  const b = el("button", "alta-item"); b.type = "button";
  const col = el("span", "alta-col"); col.appendChild(el("b", null, String(i + 1)));
  if (typeof delta === "number" && delta) col.appendChild(el("span", "alta-mov " + (delta > 0 ? "sobe" : "cai"), (delta > 0 ? "▲" : "▼") + Math.abs(delta)));
  const curt = x.notas ? ` · ${numeroCurto(x.notas)} ${x.notas === 1 ? "curtida" : "curtidas"}` : "";
  b.append(col, linhaTx(nomeAssunto(x), (delta === null && x.novo ? "Novo · " : "") + metaAssunto(x) + curt));
  if (x.capa) { const f = el("span", "alta-foto"); const im = document.createElement("img"); im.src = x.capa; im.alt = ""; im.decoding = "async"; f.appendChild(im); b.appendChild(f); }
  else { const f = el("span", "alta-foto"); f.appendChild(icone(x.tipo === "tag" ? "hashtag" : "local", "i s")); b.appendChild(f); }
  b.setAttribute("aria-label", `${i + 1}º em alta: ${nomeAssunto(x)}, ${metaAssunto(x)}${delta > 0 ? `, subiu ${delta}` : delta < 0 ? `, caiu ${-delta}` : ""}`);
  b.addEventListener("click", () => abrirAssunto(x));
  return b;
}
// A posição de ontem é a mesma conta feita só com as publicações de até 24 h atrás.
function pintarAlta(lista) {
  listaAlta = lista;
  assuntos = contarAssuntos(lista);
  if (filtroAlta === "pessoas") return pintarHall(lista);
  const [pil] = barraAlta(lista), r = regiaoNome(), agora = Date.now();
  const base = escopoAlta === "brasil" ? lista : lista.filter((p) => doEscopo(p, escopoAlta, r));
  const atuais = escopoAlta === "brasil" ? assuntos : contarAssuntos(base, agora);
  const posOntem = new Map(contarAssuntos(base.filter((p) => (ms(p.criadoEm) || agora) <= agora - DIA), agora - DIA).slice(0, ALTA_MAX).map((x, i) => [x.k, i + 1]));
  const filtrados = atuais.filter((x) => filtroAlta === "tudo" || x.tipo === filtroAlta).slice(0, ALTA_MAX), n = filtrados.length;
  const ol = el("div", "alta-lista");
  ol.append(...filtrados.slice(0, altaVer).map((x, i) => linhaAssunto(x, i, posOntem.has(x.k) ? posOntem.get(x.k) - (atuais.indexOf(x) + 1) : null)));
  const corpo = [pil];
  if (!n) corpo.push(vazioExp("Nada em alta por enquanto", `Quando mais gente usar a mesma ${filtroAlta === "lugar" ? "marcação de lugar" : "#hashtag"} ${ONDE().find(([k]) => k === escopoAlta)[2]}, aparece aqui.`)); else corpo.push(ol);
  if (n > altaVer) { const m = el("button", "exp-mais", "Ver mais"); m.type = "button"; m.addEventListener("click", () => { altaVer = Math.min(altaVer + 20, ALTA_MAX); pintarAlta(lista); }); corpo.push(m); }
  $("secAlta").replaceChildren(...corpo);
}

// ---------- Pessoas em alta (o antigo Hall da fama) ----------
// Quem recebeu mais curtidas na semana ou hoje. De cada pessoa contam só as 5 publicações mais curtidas (publicar sem parar não
// compra lugar). 1º com uma coroa pequena; até o 10º; e "Você está em Nº · faltam N curtidas para o Nº".
const ABAS_HALL = [["semana", "Esta semana"], ["hoje", "Hoje"]];
let abaHall = "semana";
const perfisHall = new Map();
const perfilHall = (u) => (perfisHall.has(u) ? perfisHall.get(u) : (perfisHall.set(u, obterPerfil(u).catch(() => ({}))), perfisHall.get(u)));
function rankingHall(lista, aba) {
  const agora = Date.now(), desde = agora - (aba === "hoje" ? DIA : 7 * DIA), por = new Map();
  lista.forEach((p) => {
    if (ms(p.criadoEm) < desde || escondido(p.autorId)) return;
    const x = por.get(p.autorId) || { uid: p.autorId, nome: p.nome, foto: p.fotoPerfil, itens: [] };
    x.itens.push(resumosPosts.get(p.id)?.total || 0);
    por.set(p.autorId, x);
  });
  return [...por.values()].map((x) => ({ ...x, posts: x.itens.length, total: x.itens.sort((a, b) => b - a).slice(0, 5).reduce((s, n) => s + n, 0) }))
    .filter((x) => x.total > 0).sort((a, b) => b.total - a.total || a.posts - b.posts);
}
async function pintarHall(lista) {
  const r = regiaoNome(), barra = barraAlta(lista);
  const ranking = rankingHall(escopoAlta === "brasil" ? lista : lista.filter((p) => doEscopo(p, escopoAlta, r)), abaHall), top = ranking.slice(0, 10);
  const perfis = new Map(await Promise.all(top.map((x) => perfilHall(x.uid).then((pp) => [x.uid, pp || {}]))));
  if (filtroAlta !== "pessoas") return;
  const corpo = [...barra], ol = el("div", "alta-lista");
  ol.append(...top.map((x, i) => {
    const pp = perfis.get(x.uid), nome = pp.nome || x.nome || "Usuário", b = el("button", "alta-item pessoa" + (x.uid === eu.uid ? " eu" : "")); b.type = "button";
    const col = el("span", "alta-col"); col.appendChild(el("b", null, String(i + 1)));
    const av = el("div", "avatar"); pintarAvatar(av, pp.fotoPerfil || x.foto, nome);
    const n = el("span", "alta-curt"); n.append(icone("curtir-c", "i xs"), document.createTextNode(numeroCurto(x.total)));
    b.append(col, av, linhaTx(nome, pp.nickname ? "@" + pp.nickname : plural(x.posts, "publicação", "publicações")), n);
    b.setAttribute("aria-label", `${i + 1}º lugar: ${nome}, ${numeroCurto(x.total)} curtidas`);
    b.addEventListener("click", () => ganchos.abrirPerfil(x.uid));
    return b;
  }));
  if (!top.length) corpo.push(vazioExp("Ninguém por aqui ainda", `Quem receber curtidas ${ONDE().find(([k]) => k === escopoAlta)[2]} ${abaHall === "hoje" ? "hoje" : "nesta semana"} aparece aqui.`)); else corpo.push(ol);
  const minha = ranking.findIndex((x) => x.uid === eu.uid);
  if (minha > 0) corpo.push(el("p", "exp-voce", `Você está em ${minha + 1}º · faltam ${plural(ranking[minha - 1].total - ranking[minha].total + 1, "curtida", "curtidas")} para o ${minha}º`));
  $("secAlta").replaceChildren(...corpo);
}
const numeroCurto = (n) => (n >= 1e4 ? (n / 1e3).toFixed(1).replace(".", ",").replace(",0", "") + " mil" : n.toLocaleString("pt-BR"));

// ---------- página de uma #hashtag ou de um lugar (como no Instagram, dentro do Explorar) ----------
// Abre por cima do Explorar (voltar fecha): cabeçalho com o assunto (mapa no lugar), quantas publicações, posição no Em alta,
// Publicar com a hashtag / Publicar aqui, Como chegar, Compartilhar, os flashes de agora com o assunto, assuntos
// relacionados e a grade Principais | Recentes. Tocar numa publicação abre a tela da publicação com as parecidas.
let topico = null;
function fecharTopico({ doHistorico = false } = {}) {
  if (!topico) return;
  const t = topico; topico = null;
  t.el.classList.add("saindo"); setTimeout(() => t.el.remove(), 180);
  if (!pilha.length && !visor && !document.querySelector(".story-visor, .exp-busca:not([hidden])")) document.body.classList.remove("travado");
  if (!doHistorico && history.state?.hfTopico) history.back();
  else if (/[?&](tag|local)=/.test(location.search)) history.replaceState({ ...(history.state || {}), hfTopico: false }, "", "feed.html?aba=explorar");
}
addEventListener("popstate", () => { if (topico && !history.state?.hfTopico && !history.state?.hfVisorExp) fecharTopico({ doHistorico: true }); });
const linkTopico = ({ tag, local }) => tag ? `feed.html?tag=${encodeURIComponent(tag)}` : `feed.html?local=${local.lat},${local.lng}&n=${encodeURIComponent(local.nome)}`;
async function postsDoTopico({ tag, local }) {
  if (tag) {
    const q = fb.query(fb.collection(fb.db, "diario"), fb.where("tags", "array-contains", tag), fb.limit(60));
    const [s, c] = await Promise.all([fb.getDocs(q), fb.getCountFromServer(fb.query(fb.collection(fb.db, "diario"), fb.where("tags", "array-contains", tag))).then((x) => x.data().count).catch(() => null)]);
    return { lista: s.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) })), total: c };
  }
  const [rec, s] = await Promise.all([postsRecentes(), fb.getDocs(fb.query(fb.collection(fb.db, "diario"), fb.orderBy("criadoEm", "desc"), fb.limit(120))).catch(() => null)]);
  const todas = juntar(rec, s ? s.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) })) : []);
  const k = chaveLugar(local.nome);
  return { lista: todas.filter((p) => p.local && Number.isFinite(p.local.lat) && (chaveLugar(p.local.nome) === k || distanciaKm(local, p.local) <= 3)), total: null };
}
export async function abrirTopico({ tag = "", local = null } = {}, { daUrl = false } = {}) {
  tag = String(tag || "").toLowerCase().replace(/^#/, "").slice(0, 30);
  if (!tag && !(local && Number.isFinite(Number(local.lat)))) return;
  if (local) local = { nome: String(local.nome || "Este lugar").slice(0, 80), lat: Number(local.lat), lng: Number(local.lng) };
  if (topico) fecharTopico({ doHistorico: true });
  const ehLugar = !tag;
  const nome = ehLugar ? String(local.nome).split(",")[0] : "#" + tag;
  const k = ehLugar ? "l:" + chaveLugar(local.nome) : "t:" + tag;
  const caixa = el("div", "topico" + (ehLugar ? " lugar" : " tag")); caixa.setAttribute("role", "dialog"); caixa.setAttribute("aria-modal", "true"); caixa.setAttribute("aria-label", nome);
  const topo = el("div", "tp-topo");
  const voltar = el("button", "icone-btn"); voltar.type = "button"; voltar.setAttribute("aria-label", "Voltar ao Explorar"); voltar.appendChild(icone("voltar", "i"));
  const tit = el("div", "tp-tit"), nPosts = el("small", "tp-n", "Carregando…"); tit.append(el("h1", null, nome), nPosts);
  const comp = el("button", "icone-btn"); comp.type = "button"; comp.setAttribute("aria-label", "Compartilhar"); comp.appendChild(icone("compartilhar", "i s"));
  topo.append(voltar, tit, comp);
  const rolagem = el("div", "tp-rolagem");
  const hero = el("section", "tp-hero");
  if (ehLugar) { const mp = mapaDoLugar(local.lat, local.lng); mp.classList.add("tp-mapa"); hero.appendChild(mp); }
  const pos = posicaoEmAlta(k, ehLugar ? local : null);
  const acoes = el("div", "tp-acoes");
  const pub = el("button", "tp-bt pri"); pub.type = "button"; pub.append(icone("criar", "i s"), document.createTextNode(ehLugar ? "Publicar aqui" : "Publicar"));
  pub.addEventListener("click", () => abrirCompositor({ aoPublicar: ganchos.aoPublicar, ...(ehLugar ? { local } : { texto: `\n\n#${tag}` }) }));
  acoes.appendChild(pub);
  if (ehLugar) { const ir = el("a", "tp-bt"); ir.href = `https://www.google.com/maps/dir/?api=1&destination=${local.lat},${local.lng}`; ir.target = "_blank"; ir.rel = "noopener"; ir.append(icone("bussola", "i s"), document.createTextNode("Como chegar")); comoChegar(ir, { lat: local.lat, lng: local.lng, nome, sub: String(local.nome).split(",").slice(1).join(",").trim(), toast }); acoes.appendChild(ir); }
  hero.appendChild(acoes);
  rolagem.appendChild(hero);
  // flashes de agora com o assunto (os que já estão na página)
  const vivos = flashesDaPagina().filter((f) => { const { tags, lugares } = toquesDoFlash(f); return ehLugar ? lugares.some((l) => chaveLugar(l.nome) === chaveLugar(local.nome) || distanciaKm(local, l) <= 3) : tags.includes(tag); });
  if (vivos.length) {
    const fl = el("section", "tp-sec");
    fl.appendChild(el("h2", "tp-sec-tit", "Nos flashes agora"));
    const trilho = el("div", "tp-flashes");
    const porAutor = new Map(); vivos.forEach((f) => { if (!porAutor.has(f.autorId)) porAutor.set(f.autorId, f); });
    porAutor.forEach((f, uid) => {
      const b = el("button", "tp-flash"); b.type = "button";
      const av = el("div", "avatar"); b.append(av, el("small", null, "…"));
      obterPerfil(uid).then((pp) => { pintarAvatar(av, pp.fotoPerfil, pp.nome); b.lastChild.textContent = String(pp.nome || "").split(" ")[0] || "Flash"; }).catch(() => {});
      b.addEventListener("click", () => abrirFlashPorId(f.id));
      trilho.appendChild(b);
    });
    fl.appendChild(trilho);
    rolagem.appendChild(fl);
  }
  const rel = el("section", "tp-sec"); rel.hidden = true;
  rolagem.appendChild(rel);
  // grade
  const grade = el("section", "tp-sec tp-gradesec");
  const abas = el("div", "abas-dia tp-abas"); abas.setAttribute("role", "tablist");
  const g = el("div", "exp-grade tp-grade"); g.appendChild(el("div", "lista-vazia", "Carregando publicações…"));
  grade.append(abas, g);
  rolagem.appendChild(grade);
  caixa.append(topo, rolagem);
  document.body.appendChild(caixa);
  document.body.classList.add("travado");
  const url = linkTopico({ tag, local });
  // Aberta por um link (feed.html?tag=…): o Explorar fica embaixo, e voltar cai nele.
  if (daUrl) history.replaceState({ ...(history.state || {}), hfTopico: false, hfAbaFeed: "explorar" }, "", "feed.html?aba=explorar");
  history.pushState({ ...(history.state || {}), hfTopico: true, hfBase: false, hfGuarda: false }, "", url);
  const t = topico = { el: caixa };
  voltar.addEventListener("click", () => fecharTopico());
  caixa.addEventListener("keydown", (e) => { if (e.key === "Escape" && !visor) { e.stopPropagation(); fecharTopico(); } });
  comp.addEventListener("click", async () => {
    const link = new URL(url, location.href).href;
    try { if (navigator.share) await navigator.share({ title: nome + " · Help Floripa", url: link }); else { await navigator.clipboard.writeText(link); toast("Link copiado"); } } catch {}
  });
  let lista = [], total = null;
  try { ({ lista, total } = await postsDoTopico({ tag, local })); } catch (e) { console.warn("Assunto:", e); }
  if (topico !== t) return;
  lista = lista.filter((p) => !escondido(p.autorId) && !postOculto(p));
  const n = total ?? lista.length;
  nPosts.textContent = [n ? plural(n, "publicação", "publicações") : "Nenhuma publicação ainda", pos ? `${pos}º em alta` : ""].filter(Boolean).join(" · ");
  const r = await lerResumosEstrelas(lista.map((p) => p.id)).catch(() => new Map());
  r.forEach((v, kk) => resumosPosts.set(kk, v));
  if (topico !== t) return;
  // relacionados: hashtags que aparecem junto / lugares que aparecem nas mesmas publicações e por perto
  const rels = new Map();
  lista.forEach((p) => {
    (p.tags || []).forEach((x) => { if (x !== tag) rels.set("t:" + x, { tag: x, n: (rels.get("t:" + x)?.n || 0) + 1 }); });
    if (!ehLugar && p.local?.nome && Number.isFinite(p.local.lat)) { const kk = "l:" + chaveLugar(p.local.nome); rels.set(kk, { local: p.local, n: (rels.get(kk)?.n || 0) + 1 }); }
  });
  const top = [...rels.values()].sort((a, b) => b.n - a.n).slice(0, 10);
  if (top.length) {
    rel.hidden = false;
    rel.appendChild(el("h2", "tp-sec-tit", "Relacionados"));
    const chips = el("div", "tp-rel");
    top.forEach((x) => { const b = el("button", "tp-chip"); b.type = "button"; b.append(icone(x.tag ? "hashtag" : "local", "i xs"), document.createTextNode(x.tag || String(x.local.nome).split(",")[0])); b.addEventListener("click", () => abrirTopico(x.tag ? { tag: x.tag } : { local: x.local })); chips.appendChild(b); });
    rel.appendChild(chips);
  }
  const agora = Date.now();
  const notaP = (p) => { const rr = resumosPosts.get(p.id) || { total: 0 }; return (1 + 5 * rr.total) / Math.pow(1 + Math.max(0, agora - ms(p.criadoEm)) / DIA, 0.6); };
  let aba = "principais", mostrar = 18;
  const pintar = () => {
    abas.replaceChildren(...[["principais", "Principais"], ["recentes", "Recentes"]].map(([kk, nm]) => { const b = el("button"); b.type = "button"; b.appendChild(el("span", null, nm)); b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(aba === kk)); b.addEventListener("click", () => { aba = kk; mostrar = 18; pintar(); }); return b; }));
    const ord = lista.slice().sort(aba === "recentes" ? (a, b) => ms(b.criadoEm) - ms(a.criadoEm) : (a, b) => notaP(b) - notaP(a));
    if (!ord.length) {
      g.replaceChildren(vazioExp(ehLugar ? "Ninguém publicou deste lugar ainda" : `Ninguém usou ${nome} ainda`, "Seja a primeira pessoa: toque em Publicar.")); return;
    }
    g.replaceChildren(...ord.slice(0, mostrar).map((p, i) => tilePost(p, resumosPosts.get(p.id), aba === "principais" && i === 0)));
    if (ord.length > mostrar) { const m = el("button", "exp-mais", "Ver mais"); m.type = "button"; m.addEventListener("click", () => { mostrar += 18; pintar(); }); g.appendChild(m); }
  };
  pintar();
}
ganchos.abrirTopico = (x) => abrirTopico(x);

// Enquetes abertas: as que ainda dá para votar (as que terminam antes vêm primeiro).
function pintarEnquetes(lista) {
  const agora = Date.now();
  const abertas = lista.filter((p) => p.enquete?.pergunta && p.autorId !== eu.uid && (fimDaEnquete(p.enquete) ? fimDaEnquete(p.enquete) > agora : agora - ms(p.criadoEm) < 7 * DIA))
    .sort((a, b) => (fimDaEnquete(a.enquete) || 9e15) - (fimDaEnquete(b.enquete) || 9e15)).slice(0, 20);
  if (!abertas.length || !cartaoPost) { $("secEnquetes").replaceChildren(vazioExp("Nenhuma enquete aberta", "As que ainda dá para votar aparecem aqui.")); return; }
  // O mesmo cartão do Diário: vota ali mesmo.
  adiantarNumeros(abertas);
  $("secEnquetes").replaceChildren(...abertas.map((p) => cartaoPost(p)));
}

// "Perto de você": posição da pessoa (GPS guardado no aparelho ou a cidade do perfil).
let posEu = null, posPronta = null;
const posicao = () => (posPronta ||= minhaPosicao(dados).then((p) => { posEu = p; leitorExp = null; return p; }).catch(() => null));
// Negócios: os mais perto primeiro (pela distância e pela nota); sem localização, os da sua cidade.
// Comunidade (doações, trocas, pedidos, quartos, achados e perdidos): os da cidade da pessoa primeiro, com filtro por tipo.
// Nacional (por-local.js): a cidade do perfil, depois o estado e só então o Brasil; com a distância quando há posição.
let comunidadeP = null;
const comunidadeLocal = () => (comunidadeP ||= lerComunidade(fb, docsComValidade, { uf: dados.uf, cidadeIbge: Number(dados.cidadeIbge) || null }).catch(() => ({ lista: [], nivel: "brasil" })));
const comunidadeRecentes = () => comunidadeLocal().then((r) => r.lista);
async function pintarComunidade() {
  const sec = $("secComunidade"), { lista } = await comunidadeLocal();
  const abrir = el("a", "exp-mais", "Abrir a Comunidade"); abrir.href = "mural.html";
  if (!lista.length) { sec.replaceChildren(vazioExp("Nada por aqui ainda", "Doações, trocas, pedidos e achados e perdidos aparecem aqui."), abrir); return; }
  const pos = await posicao();
  if (pos) { await comDistancia(lista, pos); lista.forEach((a) => { if (Number.isFinite(a._km)) a._dist = textoDistancia(a._km, a._aprox); }); }
  const g = el("div", "exp-duas"), pintar = (l) => g.replaceChildren(...l.slice(0, 20).map((a) => cartaoComunidade(a, "explorar")));
  const fil = filtrosComunidade(lista, pintar); fil.classList.add("exp-pils");
  pintar(lista); sec.replaceChildren(fil, g, abrir);
}
async function comunidadeDoServidor(termo) {
  return (await buscarNoServidor(fb, "comunidade", termo).catch(() => [])).filter(comunidadeNoAr);
}

async function pintarNegocios() {
  const todos = (await negociosRecentes()).filter((n) => n.donoId !== eu.uid);
  const pos = await posicao();
  if (pos) await comDistancia(todos, pos);
  const cid = minhaCidade();
  const daCidade = cid ? todos.filter((n) => chaveCidade(n.cidade) === cid) : [];
  const base = (daCidade.length >= 3 ? daCidade : todos).slice(0, 60);
  const nota = await notasDe(base);
  const agora = Date.now();
  const novo = (n) => agora - ms(n.criadoEm || n.atualizadoEm) < 14 * DIA;
  // A mesma ordem justa das vitrines (relevancia.js): 1 espaço pago a cada 5, o 1º de um Premium quando houver.
  const planos = await planosDosDonos(fb, base.map((n) => n.donoId), docsPorIds);
  const top = ordenarJusto(base, (n) => dadosNegocio(n, { nota: nota(n), nivel: nivelPlano(planos.get(n.donoId)), fator: novo(n) ? 1.2 : 1 }), { dono: (n) => n.donoId, semente: eu.uid, marcar: 6 }).slice(0, 24);
  const sec = $("secNegocios");
  if (!top.length) { sec.replaceChildren(vazioExp("Nenhum negócio por aqui ainda", "Escolha uma das categorias acima para procurar.")); return; }
  const g = el("div", "exp-duas");
  g.append(...top.map((n) => {
    const a = el("a", "exp-neg"); a.href = linkNegocio(n);
    if (n.donoId) corDoPlano(fb, a, n.donoId);
    a.style.setProperty("--c", CORES_TIPO[n.tipo] || "var(--accent)");
    const capa = el("div", "capa");
    const f = urlSegura((n.fotos || []).find((x) => urlSegura(x))) || urlSegura(n.foto);
    if (f) { const img = document.createElement("img"); img.src = f; img.alt = ""; img.loading = "lazy"; img.decoding = "async"; capa.appendChild(img); }
    else capa.appendChild(capaDaArea(n.tipo, categoriaDaCapa(n)));
    if (novo(n)) capa.appendChild(el("span", "novo", "Novo"));
    if (pos && Number.isFinite(n._km)) { const d = el("span", "dist"); d.append(icone("local", "i xs"), document.createTextNode(textoDistancia(n._km, n._aprox))); capa.appendChild(d); }
    const tx = el("div", "tx");
    tx.append(el("strong", null, n.nome), el("small", null, [NOME_TIPO(n.tipo), n.bairro || nomeCid(n.cidade)].filter(Boolean).join(" · ")));
    const r = nota(n);
    const nt = el("span", "nota");
    if (r?.total) nt.append(icone("estrela", "i xs"), document.createTextNode(`${media(r).toFixed(1).replace(".", ",")} (${r.total})`));
    else nt.textContent = "Sem avaliações";
    tx.appendChild(nt);
    a.append(capa, tx);
    return a;
  }));
  sec.replaceChildren(tituloSec(daCidade.length >= 3 ? `Em ${nomeCid(dados.cidade || dados.cidadeNome)}` : "Em destaque"), g);
}

// ---------- Sugestões para você (Explorar e no meio do Diário, como no Instagram) ----------
// Quem é da sua rede (seguido por quem você segue), quem segue você, quem está online agora, gente da sua cidade e quem
// esteve ativo. A lista é montada uma vez (5 min) e serve às duas telas; dispensar (X) vale para sempre no aparelho.
// Com 3 ou mais: cartões que deslizam (capa, foto, nome, motivo com a foto de quem liga vocês e Seguir).
// Com 1 ou 2: linhas largas (um cartão sozinho no canto ficava feio).
const CHAVE_DISPENSADOS = "hf-sug-dispensados";
const ONLINE_MS = 4 * 60000; // o mesmo do presenca.js
const estaOn = (p) => !!p?.ultimoAcesso && Date.now() - ms(p.ultimoAcesso) < ONLINE_MS;
let sugP = null, sugEm = 0;
function listaSugestoes() {
  if (sugP && Date.now() - sugEm < 5 * 60000) return sugP;
  sugEm = Date.now();
  return (sugP = (async () => {
    const pode = (u) => u && u !== eu.uid && !meusSeguindo.has(u) && !escondido(u);
    const [recentes, rede, seguidores] = await Promise.all([pessoasRecentes(fb, { limite: 40 }), minhaRede().catch(() => new Map()), meusSeguidores()]);
    const cand = new Map();
    recentes.forEach((p) => { if (pode(p.uid) && p.nome) cand.set(p.uid, p); });
    // Da rede e quem segue você, mesmo sem ter entrado agora (até 14 perfis a mais).
    const extras = [...new Set([...seguidores, ...rede.keys()])].filter((u) => pode(u) && !cand.has(u)).slice(0, 14);
    (await Promise.all(extras.map((u) => obterPerfil(u).then((p) => ({ uid: u, ...p })).catch(() => null)))).forEach((p) => { if (p?.nome) cand.set(p.uid, p); });
    const cid = minhaCidade();
    const pontes = new Map();
    await Promise.all([...cand.keys()].filter((u) => rede.has(u)).map((u) => obterPerfil(rede.get(u)).then((p) => pontes.set(u, { nome: String(p.nome || "").split(" ")[0], foto: p.fotoPerfil, nomeTodo: p.nome })).catch(() => {})));
    const motivo = (p) => {
      const mesmaCid = cid && chaveCidade(p.cidade || p.cidadeNome) === cid;
      if (seguidores.has(p.uid)) return { txt: "Segue você", peso: 5, tipo: "segue" };
      if (pontes.get(p.uid)) return { txt: `Seguido por ${pontes.get(p.uid).nome}`, peso: 4 + (mesmaCid ? 0.5 : 0), tipo: "rede", ponte: pontes.get(p.uid) };
      if (estaOn(p) && mesmaCid) return { txt: `Online · ${nomeCid(p.cidade || p.cidadeNome)}`, peso: 2.4, tipo: "online" };
      if (mesmaCid) return { txt: `Em ${nomeCid(p.cidade || p.cidadeNome)}`, peso: 2, tipo: "cidade" };
      if (estaOn(p)) return { txt: "Online agora", peso: 1.6, tipo: "online" };
      return { txt: "Novo por aqui", peso: 1, tipo: "ativo" };
    };
    return [...cand.values()].map((p) => ({ p, m: motivo(p), segueVoce: seguidores.has(p.uid) }))
      .sort((a, b) => b.m.peso - a.m.peso || (b.p.fotoPerfil ? 1 : 0) - (a.p.fotoPerfil ? 1 : 0) || ms(b.p.ultimoAcesso) - ms(a.p.ultimoAcesso))
      .slice(0, 40);
  })().catch((e) => { sugP = null; throw e; }));
}
function cartaoSugestao(s, linha, aoTirar) {
  const { p, m } = s;
  const c = el("div", linha ? "sug-linha" : "sug-cartao");
  c.dataset.uid = p.uid;
  const abrir = () => ganchos.abrirPerfil(p.uid);
  const x = el("button", "sug-tirar"); x.type = "button"; x.setAttribute("aria-label", `Não sugerir ${p.nome || "esta pessoa"}`); x.appendChild(icone("fechar", "i xs"));
  x.addEventListener("click", (e) => { e.stopPropagation(); aoTirar(c, p.uid); });
  const av = el("div", "avatar"); pintarAvatar(av, p.fotoPerfil, p.nome);
  const foto = el("button", "sug-foto"); foto.type = "button"; foto.setAttribute("aria-label", `Ver o perfil de ${p.nome || "Usuário"}`);
  foto.appendChild(av);
  if (estaOn(p)) foto.appendChild(el("i", "sug-on"));
  foto.addEventListener("click", abrir);
  const nome = el("strong", "sug-nome"); nome.title = p.nome || ""; nome.append(document.createTextNode(String(p.nome || "Usuário").trim().split(/\s+/).filter((x, i, a) => i === 0 || i === a.length - 1).join(" ")));
  if (p.verificado) { const v = icone("selo", "i xs sug-selo"); v.setAttribute("aria-label", "Verificado"); nome.appendChild(v); }
  nome.addEventListener("click", abrir);
  const nick = el("small", "sug-nick", p.nickname ? "@" + p.nickname : nomeCid(p.cidade || p.cidadeNome) || "Help Floripa");
  const mot = el("span", "sug-motivo " + m.tipo);
  if (m.ponte) { const mini = el("span", "avatar sug-mini"); pintarAvatar(mini, m.ponte.foto, m.ponte.nomeTodo); mot.appendChild(mini); }
  else if (m.tipo === "online") mot.appendChild(el("i", "sug-pt"));
  else mot.appendChild(icone(m.tipo === "segue" ? "pessoa" : m.tipo === "cidade" ? "local" : "estrela", "i xs"));
  mot.appendChild(el("span", null, m.txt));
  const seg = botaoSeguir(p.uid, { meSegue: s.segueVoce });
  if (linha) {
    const tx = el("div", "sug-tx"); tx.append(nome, nick, mot);
    c.append(foto, tx, seg, x);
  } else {
    const capa = el("div", "sug-capa");
    const capaUrl = urlSegura(p.fotoCapa);
    if (capaUrl) capa.style.backgroundImage = `url("${capaUrl}")`; else { capa.classList.add("vazia"); capa.dataset.tom = String([...String(p.uid || "")].reduce((h, x) => (h * 31 + x.charCodeAt(0)) >>> 0, 7) % 5); }
    c.append(capa, x, foto, nome, nick, mot, seg);
  }
  return c;
}
// Monta as sugestões dentro de `alvo`. Devolve quantas apareceram (0 = nada para sugerir).
export async function montarSugestoes(alvo, { max = 12, aoEsvaziar = null } = {}) {
  const fora = new Set(lerLocal(CHAVE_DISPENSADOS, []));
  const sug = (await listaSugestoes()).filter((s) => !fora.has(s.p.uid) && !meusSeguindo.has(s.p.uid) && !escondido(s.p.uid)).slice(0, max);
  if (!sug.length) { alvo.replaceChildren(); return 0; }
  const linha = sug.length < 2; // sozinho, um cartão no canto ficava estranho
  alvo.classList.toggle("sug-poucas", linha);
  alvo.classList.toggle("sug-trilho", !linha); alvo.classList.toggle("so-duas", sug.length === 2);
  const tirar = (c, uid) => {
    dispensar(uid);
    c.classList.add("saindo");
    setTimeout(() => { c.remove(); if (!alvo.children.length) aoEsvaziar?.(); }, 200);
  };
  alvo.replaceChildren(...sug.map((s) => cartaoSugestao(s, linha, tirar)));
  return sug.length;
}
// "Ver todos": a lista inteira numa folha (como no Instagram).
export function abrirSugestoes() {
  const f = criarFolha("folhaSugestoes", { titulo: "Sugestões para você", corpoClasse: "folha-corpo" }), corpo = f.querySelector(".folha-corpo");
  const nada = () => corpo.replaceChildren(el("div", "lista-vazia", "Nenhuma sugestão nova agora."));
  corpo.classList.add("sug-lista"); corpo.replaceChildren(el("div", "lista-vazia", "Carregando…")); abrirFolha("folhaSugestoes");
  listaSugestoes().then((todas) => {
    const fora = new Set(lerLocal(CHAVE_DISPENSADOS, [])), sug = todas.filter((s) => !fora.has(s.p.uid) && !meusSeguindo.has(s.p.uid) && !escondido(s.p.uid));
    if (!sug.length) return nada();
    const tirar = (c, uid) => { dispensar(uid); c.remove(); if (!corpo.children.length) nada(); };
    corpo.replaceChildren(...sug.map((s) => cartaoSugestao(s, true, tirar)));
  }).catch(() => corpo.replaceChildren(el("div", "lista-vazia", "Não deu para carregar agora. Tente de novo.")));
}
const dispensar = (uid) => gravarLocal(CHAVE_DISPENSADOS, [uid, ...lerLocal(CHAVE_DISPENSADOS, []).filter((u) => u !== uid)].slice(0, 200));
// Para você: grade de ponta a ponta pelo engajamento e pelo seu gosto. De 9 em 9 uma foto maior, um lado de cada vez. Chegando ao fim entram as
// mais antigas, 30 por vez, sem mexer no que já está na tela. (Os filtros por tipo saíram: Vídeos e Textos são abas do Diário.)
const tipoPost = (p) => (p.mediaTipo === "video" && urlSegura(p.mediaUrl) ? "videos" : p.estilo === "casada" ? "textos" : fotosDoPost(p).length ? "fotos" : "textos");
let resumosPosts = new Map(), postsDestaque = [], fila = [], naGrade = 0, buscandoMais = false, geracaoGrade = 0;
const notaGrade = (p) => {
  const agora = Date.now(), r = resumosPosts.get(p.id) || { total: 0 }, horas = Math.max(0, (agora - (ms(p.criadoEm) || agora)) / HORA);
  return (1 + 1.8 * r.total) * (1 + afinidade(p)) * pesoRegiao(p, regiaoEu()) / Math.pow(horas + 6, 0.8);
};
const naGradeVale = (p) => p.autorId !== eu.uid && (tipoPost(p) !== "textos" || String(p.texto || p.enquete?.pergunta || p.caixa?.pergunta || "").trim().length >= 8);
const emOrdem = (l) => { const n = new Map(l.map((p) => [p.id, notaGrade(p)])); return l.filter(naGradeVale).sort((a, b) => n.get(b.id) - n.get(a.id)); };
function pintarDestaques() {
  geracaoGrade++; fila = emOrdem(postsDestaque); naGrade = 0; $("exploraGrade").replaceChildren();
  maisNaGrade(18);
  if (!naGrade) $("exploraGrade").replaceChildren(vazioExp("Nada para mostrar ainda", "As publicações de outras pessoas aparecem aqui."));
}
function maisNaGrade(quantas) {
  const novos = [];
  for (let k = 0; k < quantas && fila.length; k++, naGrade++) {
    const lugar = naGrade % 9; let grande = lugar === 0 && fila.length >= 3;
    if (grande) { const f = fila.slice(0, 8).findIndex((p) => tipoPost(p) !== "textos"); if (f > 0) fila.unshift(...fila.splice(f, 1)); else if (f < 0) grande = false; }
    const p = fila.shift(), t = tilePost(p, resumosPosts.get(p.id), grande);
    if (grande && naGrade % 18 === 9) t.classList.add("dir");
    novos.push(t);
  }
  $("exploraGrade").append(...novos);
}
async function gradeSemFim() {
  if (buscandoMais || !pronto || abaExp !== "voce" || $("painelExplorar").hidden) return;
  if (fila.length >= 9 || (acabouAntigas && fila.length)) { maisNaGrade(18); return; }
  if (acabouAntigas) return;
  buscandoMais = true; const g = geracaoGrade; $("fimGrade").classList.add("lendo");
  try {
    const ja = new Set(postsDestaque.map((p) => p.id)), novas = (await maisAntigas()).filter((p) => !ja.has(p.id));
    if (g === geracaoGrade) { postsDestaque.push(...novas); fila.push(...emOrdem(novas)); maisNaGrade(18); }
  } finally { buscandoMais = false; $("fimGrade").classList.remove("lendo"); }
  if (g === geracaoGrade && !acabouAntigas) { vigiaFim.unobserve($("fimGrade")); vigiaFim.observe($("fimGrade")); } // ainda perto do fim: continua
}
const vigiaFim = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) gradeSemFim(); }, { rootMargin: "0px 0px 900px 0px" });
function tilePost(p, r, grande) {
  const tipo = tipoPost(p);
  const a = el("a", "exp-tile" + (grande ? " grande" : "") + (tipo === "textos" ? " texto" : "")); a.href = linkPost(p);
  // Toque: abre a publicação na tela do Explorar, com as parecidas embaixo; vídeo abre na tela cheia dos Vídeos. Segurar: a prévia grande.
  const abrir = () => { if (tipo === "videos") import("./reels.js?v=208").then((m) => m.abrirReels({ lista: postsDestaque, oculto: postOculto, comecarEm: p.id })).catch(() => abrirVisor(p)); else abrirVisor(p); };
  a.addEventListener("click", (e) => { if (!cartaoPost || e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); abrir(); });
  segurarTile(a, () => abrirPreviaPub(p, { autor: null, abrir }));
  a.setAttribute("aria-label", `Publicação de ${p.nome || "alguém"}`);
  const foto = (src) => { const im = document.createElement("img"); im.src = src; im.alt = ""; im.loading = "lazy"; im.decoding = "async"; return im; };
  if (tipo === "fotos") {
    a.appendChild(foto(fotosDoPost(p)[0]));
    if (fotosDoPost(p).length > 1) a.appendChild(icone("fotos", "i xs marca"));
  } else if (tipo === "videos") {
    const v = document.createElement("video"); v.src = urlSegura(p.mediaUrl); v.muted = true; v.playsInline = true; v.preload = "none"; v.setAttribute("aria-hidden", "true"); // só a capa (capas-videos.js)
    a.append(v, icone("play", "i xs marca"));
  } else {
    if (p.estilo === "casada" && urlSegura(p.mediaUrl)) { a.classList.add("casada-tile"); a.appendChild(foto(urlSegura(p.mediaUrl))); }
    if (p.enquete?.pergunta) a.appendChild(icone("enquete", "i xs marca"));
    a.append(el("p", null, String(p.enquete?.pergunta || p.caixa?.pergunta || p.texto || "").slice(0, 160)), el("span", "exp-autor", p.nome || ""));
  }
  // Quem protege o conteúdo (protecao.js): marca d'água com o @ de quem vê e fora da impressão.
  if (tipo !== "textos" || a.classList.contains("casada-tile")) protegerSe(p.autorId, a, [a]);
  if (r?.total && tipo !== "textos") { const nt = el("span", "exp-nota"); nt.append(icone("curtir-c", "i"), document.createTextNode(numeroCurto(r.total))); a.appendChild(nt); }
  return a;
}

// ---------- ligações ----------
$("btnBuscaExp").addEventListener("click", () => abrirBusca());
$("btnBuscaExp")._hfGesto = true; // no app: o teclado só abre depois de um toque de verdade na página
$("buscaPessoas").addEventListener("input", () => { clearTimeout(tempoBusca); pintarRecentes(); tempoBusca = setTimeout(buscar, 300); });
$("btnLimparBusca").addEventListener("click", () => { $("buscaPessoas").value = ""; buscar(); $("buscaPessoas").focus(); });
$("expBusca").querySelector("[data-fechar]").addEventListener("click", fecharBusca);
$("expBusca").addEventListener("keydown", (e) => { if (e.key === "Escape" && !visor && !topico) { e.preventDefault(); e.stopPropagation(); fecharBusca(); } });
vigiaFim.observe($("fimGrade"));
$("buscaPessoas").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); guardarBusca($("buscaPessoas").value); clearTimeout(tempoBusca); buscar(); $("buscaPessoas").blur(); } });
// Abrir um resultado guarda a busca.
$("listaPessoas").addEventListener("click", (e) => { if ($("buscaPessoas").value.trim() && e.target.closest("a, .linha")) guardarBusca($("buscaPessoas").value); }, true);

// ---------- tela da publicação (como o Explorar do Instagram) ----------
// A publicação tocada em cima e, rolando, as parecidas: mesmas hashtags, mesmo tipo (foto, vídeo, texto,
// enquete), mesmo autor, o seu gosto e o engajamento. Acabaram as 120 recentes: busca as mais antigas, 30 por vez.
// O cartão é o mesmo do Diário (feed.js passa com definirCartao).
let cartaoPost = null;
export function definirCartao(fn) { cartaoPost = fn; }
const POR_VEZ_VISOR = 6;
let visor = null;

async function maisAntigas() {
  if (acabouAntigas || !ultimoDoc) return [];
  const s = await fb.getDocs(fb.query(fb.collection(fb.db, "diario"), fb.orderBy("criadoEm", "desc"), fb.startAfter(ultimoDoc), fb.limit(30))).catch(() => null);
  if (!s) return [];
  if (s.size < 30) acabouAntigas = true;
  ultimoDoc = s.docs.at(-1) || ultimoDoc;
  const novas = s.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) })).filter((p) => !escondido(p.autorId) && !postOculto(p));
  const r = await lerResumosEstrelas(novas.map((p) => p.id)).catch(() => new Map());
  r.forEach((v, k) => resumosPosts.set(k, v));
  return novas;
}
function parecida(origem) {
  const tags = new Set((origem.tags || []).map((t) => String(t).toLowerCase()));
  const tipo = tipoPost(origem), agora = Date.now();
  return (p) => {
    let s = 0;
    (p.tags || []).forEach((t) => { if (tags.has(String(t).toLowerCase())) s += 3; });
    if (tipoPost(p) === tipo) s += 1.2;
    if (!!p.enquete === !!origem.enquete && p.enquete) s += 1;
    if (p.autorId === origem.autorId) s += 1.5;
    s += afinidade(p) * 1.5;
    const r = resumosPosts.get(p.id);
    if (r?.total) s += Math.log1p(r.total) * 0.8 + 0.8;
    s += 2 / (1 + Math.max(0, agora - ms(p.criadoEm)) / DIA);
    if (jaVisto(p.id)) s *= 0.5;
    return s * (0.9 + Math.random() * 0.2);
  };
}
function fecharVisor({ doHistorico = false } = {}) {
  if (!visor) return;
  const v = visor; visor = null;
  // Aberta por um link vindo de outra página do site (Mensagens, notificações, Flash de outra página): voltar leva de
  // volta para lá, num toque só (como no Instagram), em vez de parar no Diário.
  const voltarOrigem = v.daOrigem;
  v.io?.disconnect();
  v.el.querySelectorAll("video").forEach((x) => x.pause());
  v.el.classList.add("saindo");
  setTimeout(() => v.el.remove(), 180);
  if (!pilha.length && !document.querySelector(".story-visor, .topico:not(.saindo), .exp-busca:not([hidden])")) document.body.classList.remove("travado");
  definirOrigem(v.origemAntes);
  // Aberta por cima do Flash: o flash continua de onde parou.
  setTimeout(() => v.aoFechar?.(), 0);
  if (!doHistorico && history.state?.hfVisorExp) { if (voltarOrigem) history.go(-2); else history.back(); return; }
  if (doHistorico && voltarOrigem) history.back();
}
addEventListener("popstate", () => { if (visor && !history.state?.hfVisorExp) fecharVisor({ doHistorico: true }); });

// opc.link: aberta por um link (Flash, Mensagens, notificações): o topo diz "Publicação" e as outras vêm em "Mais para você".
async function abrirVisor(origem, opc = {}) {
  if (visor) fecharVisor({ doHistorico: true });
  const caixa = el("div", "visor-exp" + (opc.sobreFlash ? " sobre-flash" : ""));
  caixa.setAttribute("role", "dialog"); caixa.setAttribute("aria-label", opc.link ? "Publicação" : "Publicações do Explorar");
  const topo = el("div", "ve-topo");
  const voltar = el("button", "icone-btn"); voltar.type = "button"; voltar.setAttribute("aria-label", opc.link ? "Voltar" : "Voltar ao Explorar"); voltar.appendChild(icone("voltar", "i"));
  const tit = el("div", "ve-tit");
  if (opc.link) {
    const sub = el("small", null, origem.nome || "");
    tit.append(el("strong", null, "Publicação"), sub);
    obterPerfil(origem.autorId).then((pp) => { if (pp.nome) sub.textContent = pp.nome + (pp.nickname ? " · @" + pp.nickname : ""); }).catch(() => {});
  } else tit.append(el("strong", null, "Explorar"));
  topo.append(voltar, tit);
  const lista = el("div", "ve-lista");
  const fim = el("div", "ve-fim");
  const mais = el("button", "btn sec", "Ver mais"); mais.type = "button";
  fim.appendChild(mais);
  const rolagem = el("div", "ve-rolagem");
  rolagem.append(lista, fim);
  caixa.append(topo, rolagem);
  document.body.appendChild(caixa);
  document.body.classList.add("travado");
  history.pushState({ ...(history.state || {}), hfVisorExp: true, hfBase: false, hfGuarda: false }, "", location.href);
  const v = visor = { el: caixa, daOrigem: !!opc.daOrigem, aoFechar: opc.aoFechar, usados: new Set([origem.id]), ultimoAutor: origem.autorId, carregando: false, acabou: false, origemAntes: origemAtual, nota: parecida(origem) };
  // Vistas dali: "link" quando veio de um link (as regras aceitam), senão "principais".
  definirOrigem(opc.link ? "link" : "principais");
  voltar.addEventListener("click", () => fecharVisor());
  lista.appendChild(cartaoPost(origem)); opc.aoAbrir?.();
  if (opc.link) lista.appendChild(el("h2", "ve-mais-tit", "Mais para você"));

  const pool = (await postsRecentes()).slice();
  async function adicionar() {
    if (v.carregando || v.acabou || visor !== v) return;
    v.carregando = true; mais.disabled = true; mais.textContent = "Carregando...";
    try {
      let candidatas = pool.filter((p) => !v.usados.has(p.id) && p.autorId !== eu.uid);
      if (candidatas.length < POR_VEZ_VISOR && !acabouAntigas) {
        const velhas = await maisAntigas();
        const ids = new Set(pool.map((p) => p.id));
        velhas.forEach((p) => { if (!ids.has(p.id)) pool.push(p); });
        candidatas = pool.filter((p) => !v.usados.has(p.id) && p.autorId !== eu.uid);
      }
      if (visor !== v) return;
      const notas = new Map(candidatas.map((p) => [p.id, v.nota(p)]));
      candidatas.sort((a, b) => notas.get(b.id) - notas.get(a.id));
      for (let n = 0; n < POR_VEZ_VISOR && candidatas.length; n++) {
        // Nunca duas seguidas do mesmo autor (se houver outra entre as 4 melhores).
        let k = candidatas.findIndex((p, i) => i < 4 && p.autorId !== v.ultimoAutor);
        if (k < 0) k = 0;
        const p = candidatas.splice(k, 1)[0];
        v.usados.add(p.id); v.ultimoAutor = p.autorId;
        lista.appendChild(cartaoPost(p));
      }
      if (!candidatas.length && acabouAntigas) {
        v.acabou = true;
        const b = el("button", "btn sec", opc.link ? "Voltar" : "Voltar ao Explorar"); b.type = "button"; b.addEventListener("click", () => fecharVisor());
        fim.replaceChildren(el("p", "ve-acabou", "Você viu tudo por aqui. Volte mais tarde para ver novidades."), b);
      }
    } finally { v.carregando = false; mais.disabled = false; mais.textContent = "Ver mais"; }
  }
  mais.addEventListener("click", adicionar);
  await adicionar();
  // Chegando perto do fim, carrega mais sozinho.
  if ("IntersectionObserver" in window) {
    v.io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) adicionar(); }, { root: rolagem, rootMargin: "0px 0px 900px 0px" });
    v.io.observe(fim);
  }
}

// Abrir uma publicação pelo id (feed.html?post=ID, "Ver publicação" do Flash, cartão do Mensagens, notificações).
// sobreFlash/aoFechar: aberta pelo "Ver publicação" do Flash, por cima do visor (voltar retorna ao flash).
export async function abrirPublicacao(id, { daOrigem = false, sobreFlash = false, aoFechar = null, aoAbrir = null, aviso = toast } = {}) {
  if (!cartaoPost || !/^[A-Za-z0-9_-]{1,64}$/.test(String(id || ""))) return false;
  try {
    const s = await fb.getDoc(fb.doc(fb.db, "diario", id));
    if (!s.exists()) { aviso("Essa publicação foi apagada."); aoFechar?.(); return false; }
    const post = { id: s.id, ...s.data({ serverTimestamps: "estimate" }) };
    const oculta = (post.ocultoAte?.toMillis?.() ?? 0) > Date.now() || (post.agendadoPara?.toMillis?.() ?? 0) > Date.now();
    if (escondido(post.autorId) || (oculta && post.autorId !== eu.uid)) { aviso("Essa publicação não está disponível."); aoFechar?.(); return false; }
    await abrirVisor(post, { link: true, daOrigem, sobreFlash, aoFechar, aoAbrir });
    return true;
  } catch (e) {
    // Escondida pela equipe ou agendada: as regras não deixam abrir.
    if (e?.code === "permission-denied") { aviso("Essa publicação não está disponível."); aoFechar?.(); return false; }
    console.warn(e); aviso("Não foi possível abrir a publicação."); return false;
  }
}
