// =====================================================
// Busca única do Início (28/12/2026, pedido do dono): a pessoa só digita, sem escolher a área antes. O resultado vem de
// todas as áreas numa tela por cima, separado por tipo, com "Ver todos" para a vitrine daquela área.
// - Na hora: o que o Início já tem carregado. Com 3 letras ou mais: o Brasil inteiro, uma consulta pequena por área
//   (busca.js), com 350 ms de espera ao digitar e o mesmo termo guardado na memória.
// - Mesma ordem justa das vitrines (relevancia.js), com o lugar escolhido primeiro.
// - A resposta que falhou nunca vira "não encontrado": diz que não deu para procurar.
// - Fechar = X, Esc ou o voltar do celular (voltar.js, .exp-busca). Voltando de um perfil, abre onde estava.
// =====================================================
import { fotoSegura } from "./seguranca.js?v=8";
import { nomeImovel } from "./nome-imovel.js?v=1";
import { semAcento, palavraChave, palavrasDe, combina as bate } from "./busca.js?v=1";
import { ordenarJusto, dadosNegocio } from "./relevancia.js?v=5";
import { nivelPlano, semPausados, planosDosDonos } from "./planos-base.js?v=18";
import { docsPorIds } from "./leituras.js?v=10";
import { estrelas, lerResumos } from "./avaliacoes.js?v=36";
import { noLocal, lerLocal } from "./local-escolhido.js?v=3";
import { CATEGORIAS, FINALIDADE, NOMES_TIPO, PAGINA_TIPO, PALAVRAS_SERV, PALAVRAS_AUTO, moeda, nomeCategoria, nomeCat } from "./vitrine.js?v=190";
import { comunidadeNoAr, CAT_COM, iconeCom } from "./comunidade-cartao.js?v=4";
import { capaDaArea, categoriaDaCapa } from "./capa-tipo.js?v=3";

const $ = (id) => document.getElementById(id);
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const svg = (d) => `<svg class="i s" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const NOME = { ...NOMES_TIPO, lojinha: "Shopping" };
const AREAS = ["servicos", "delivery", "lojinha", "imoveis", "saude", "automotivo"];
export const POPULARES = ["Diarista", "Pizza", "Eletricista", "Apartamento", "Psicólogo", "Manicure", "Guincho", "Roupas", "Encanador", "Hambúrguer"];
const POR_AREA = 12, NA_TELA = 4, CHAVE_REC = "hf-buscas-inicio", CHAVE_VOLTA = "hf-busca-inicio";
const combina = (termo, texto) => palavrasDe(termo).length > 0 && bate(termo, texto); // só "de", "para"... não é busca
const oculto = (x) => (x?.ocultoAte?.toMillis?.() ?? 0) > Date.now();
const noAr = (n) => !!n.nome && n.oculto !== true && !n.guardado && !oculto(n) && !!NOMES_TIPO[n.tipo];
const imovelNoAr = (a) => a.ativo !== false && !a.guardado && !oculto(a) && !!(a.titulo || a.categoria);

let fb = null, uid = "", locais = { negocios: [], imoveis: [] }, vez = 0, espera = 0;
const memoria = new Map(); // termo → resultado do servidor (só resposta completa)

const recentes = () => { try { const l = JSON.parse(localStorage.getItem(CHAVE_REC) || "[]"); return Array.isArray(l) ? l.filter((x) => typeof x === "string").slice(0, 8) : []; } catch { return []; } };
const gravarRecentes = (l) => { try { localStorage.setItem(CHAVE_REC, JSON.stringify(l.slice(0, 8))); } catch {} };
function lembrar(termo) { const t = termo.trim().slice(0, 60); if (t.length >= 2) gravarRecentes([t, ...recentes().filter((x) => semAcento(x) !== semAcento(t))]); }

// Tudo em que a palavra pode bater num negócio que já está no aparelho.
function textoNegocio(n) {
  const ks = [...(Array.isArray(n.categorias) ? n.categorias : []), n.categoria].filter(Boolean);
  const pal = n.tipo === "servicos" ? PALAVRAS_SERV : n.tipo === "automotivo" ? PALAVRAS_AUTO : {};
  return [n.nome, n.categoriaPersonalizada, n.descricao, n.cidade, n.bairro, NOME[n.tipo], ...ks.map((k) => `${CATEGORIAS[n.tipo]?.[k] || ""} ${pal[k] || ""}`), ...(n.saude?.especialidades || []), ...(n.itens || []).map((i) => i?.nome)].filter(Boolean).join(" ");
}
const textoImovel = (a) => [nomeImovel(a), a.categoriaPersonalizada, CATEGORIAS.imoveis[a.categoria], FINALIDADE[a.finalidade], "imóvel", a.bairro, a.cidade, a.descricao].filter(Boolean).join(" ");

// "eletricistas" → "eletricista": a 2ª tentativa quando nada bateu.
const noSingular = (t) => t.split(/\s+/).map((p) => (p.length > 4 && /[aeiou]s$/i.test(p) ? p.slice(0, -1) : p)).join(" ");

async function noServidor(termo) {
  const chave = palavraChave(termo);
  if (!chave || !fb) return null;
  const guardado = memoria.get(termo); if (guardado) return guardado;
  let falhas = 0;
  const ler = async (col, onde = []) => {
    try {
      const s = await fb.getDocs(fb.query(fb.collection(fb.db, col), fb.where("busca", "array-contains", chave), ...onde, fb.limit(POR_AREA)));
      if (s.empty && s.metadata?.fromCache) falhas++; // sem internet a consulta vem vazia da cópia: não é "não tem"
      return s.docs.map((d) => ({ id: d.id, ...d.data() }));
    } catch (e) { console.warn("Busca:", col, e?.code || e?.message); falhas++; return []; }
  };
  const [ims, com, ...negs] = await Promise.all([
    ler("anuncios", [fb.where("tipo", "==", "imovel")]), ler("comunidade"),
    ...AREAS.map((t) => ler("negocios", [fb.where("tipo", "==", t)]))
  ]);
  const r = { negocios: negs.flat(), imoveis: ims, comunidade: com, falhou: falhas > 0 };
  if (!falhas) { memoria.set(termo, r); if (memoria.size > 30) memoria.delete(memoria.keys().next().value); }
  return r;
}

// Junta o que já estava aqui com o que veio do servidor e põe na ordem.
async function montar(termo, servidor) {
  const unir = (a, b) => [...new Map([...a, ...b].map((x) => [x.id, x])).values()];
  const negs = unir(locais.negocios.filter((n) => combina(termo, textoNegocio(n))), (servidor?.negocios || []).filter((n) => combina(termo, `${textoNegocio(n)} ${(n.busca || []).join(" ")}`))).filter(noAr);
  const ims = unir(locais.imoveis.filter((a) => combina(termo, textoImovel(a))), (servidor?.imoveis || []).filter((a) => combina(termo, `${textoImovel(a)} ${(a.busca || []).join(" ")}`))).filter(imovelNoAr);
  const com = (servidor?.comunidade || []).filter((a) => comunidadeNoAr(a) && combina(termo, [a.titulo, a.descricao, a.cidade, a.bairro, ...(a.busca || [])].join(" ")));
  const vivos = await semPausados(fb, negs).catch(() => negs);
  const donos = [...vivos, ...ims].map((x) => x.donoId).filter(Boolean);
  const [planos, notas] = await Promise.all([planosDosDonos(fb, donos, docsPorIds).catch(() => new Map()), lerResumos(fb, vivos.map((n) => "neg_" + n.id)).catch(() => ({}))]);
  const loc = lerLocal(), alvo = semAcento(termo);
  const fator = (nome) => { const x = semAcento(nome); return x === alvo ? 1.8 : x.startsWith(alvo) ? 1.5 : x.includes(alvo) ? 1.25 : 1; };
  const emOrdem = (l) => {
    const j = (x) => ordenarJusto(x, (n) => dadosNegocio(n, { nota: notas["neg_" + n.id], nivel: nivelPlano(planos.get(n.donoId)), mesmaCidade: loc.uf ? noLocal(n, loc) : false, fator: fator(n.nome || n.titulo) }), { dono: (n) => n.donoId, semente: uid });
    return loc.uf ? [...j(l.filter((n) => noLocal(n, loc))), ...j(l.filter((n) => !noLocal(n, loc)))] : j(l);
  };
  const grupos = AREAS.map((t) => ({ tipo: t, itens: emOrdem(t === "imoveis" ? ims : vivos.filter((n) => n.tipo === t)) }));
  grupos.push({ tipo: "comunidade", itens: com });
  // A área com o nome mais parecido (e com mais gente) vem primeiro.
  const peso = (g) => Math.max(0, ...g.itens.map((n) => fator(n.nome || n.titulo))) + Math.min(g.itens.length, POR_AREA) / POR_AREA + (g.tipo === "comunidade" ? -2 : 0);
  return { grupos: grupos.filter((g) => g.itens.length).sort((a, b) => peso(b) - peso(a)), notas };
}

function linha(tipo, x, notas) {
  const a = el("a", "ib-linha"), th = el("span", "ib-th"), tx = el("span", "ib-tx");
  const ehIm = tipo === "imoveis", ehCom = tipo === "comunidade";
  a.href = ehCom ? `comunidade.html?item=${encodeURIComponent(x.id)}` : ehIm ? `imoveis.html?anuncio=${encodeURIComponent(x.id)}` : `${PAGINA_TIPO[tipo]}?negocio=${encodeURIComponent(x.id)}&de=inicio`;
  const f = fotoSegura(ehIm || ehCom ? (x.fotos || []).find(fotoSegura) : x.foto) || (ehIm || ehCom ? "" : fotoSegura((x.fotos || []).find(fotoSegura)));
  if (f) { const i = document.createElement("img"); i.src = f; i.alt = ""; i.loading = "lazy"; th.appendChild(i); }
  else if (ehCom) { th.appendChild(iconeCom(x.categoria)); }
  else th.appendChild(capaDaArea(tipo, categoriaDaCapa(x)));
  const onde = [x.bairro, String(x.cidade || "").replace(/\s*[/,-]\s*[A-Za-z]{2}\s*$/, "")].filter(Boolean).join(", ");
  if (ehIm) tx.append(el("strong", null, nomeImovel(x)), el("small", null, [FINALIDADE[x.finalidade], moeda(x.preco), onde].filter(Boolean).join(" · ")));
  else if (ehCom) tx.append(el("strong", null, x.titulo || "Anúncio"), el("small", null, [CAT_COM[x.categoria]?.nome, onde].filter(Boolean).join(" · ")));
  else {
    const cat = tipo === "servicos" ? (x.categorias || [x.categoria]).map((k) => CATEGORIAS.servicos[k] && nomeCat(x, k)).filter(Boolean).slice(0, 2).join(", ") : nomeCategoria(x);
    tx.append(el("strong", null, x.nome), el("small", null, [cat, x.cidade].filter(Boolean).join(" · ")));
    const nt = notas["neg_" + x.id]; if (nt?.total) { const s = estrelas(nt, { compacto: true }); s.classList.add("ib-nota"); a.append(th, tx, s); return a; }
  }
  a.append(th, tx);
  return a;
}
function pintarResultado(termo, r, { procurando = false, falhou = false } = {}) {
  const corpo = $("ibCorpo"), partes = [];
  r.grupos.forEach((g) => {
    const s = el("section", "ib-sec"); s.dataset.tipo = g.tipo;
    const cab = el("div", "ib-cab"); cab.appendChild(el("h2", null, NOME[g.tipo]));
    if (g.tipo !== "comunidade") { const todos = el("a", null, "Ver todos"); todos.href = `${PAGINA_TIPO[g.tipo]}?q=${encodeURIComponent(termo)}`; todos.setAttribute("aria-label", `Ver todos em ${NOME[g.tipo]}`); cab.appendChild(todos); }
    s.append(cab, ...g.itens.slice(0, NA_TELA).map((x) => linha(g.tipo, x, r.notas)));
    partes.push(s);
  });
  if (procurando) partes.push(el("p", "ib-fim", r.grupos.length ? "Procurando em todo o Brasil…" : "Procurando…"));
  else if (falhou) {
    const v = el("div", "ib-vazio"); v.append(el("strong", null, r.grupos.length ? "Pode haver mais" : "Não deu para procurar"), el("p", null, "Confira a internet e tente de novo."));
    const b = el("button", null, "Tentar de novo"); b.type = "button"; b.addEventListener("click", () => procurar(true)); v.appendChild(b); partes.push(v);
  } else if (!r.grupos.length) {
    const v = el("div", "ib-vazio"); v.append(el("strong", null, `Nada para “${termo}”`), el("p", null, termo.trim().length < 3 ? "Escreva mais uma letra." : "Tente outra palavra, como a profissão, o prato ou o bairro."));
    partes.push(v);
  }
  corpo.replaceChildren(...partes);
}
// Campo vazio: as buscas recentes deste aparelho e algumas ideias.
function pintarComeco() {
  const corpo = $("ibCorpo"), rec = recentes(), partes = [];
  const bt = (t, ic) => { const b = el("button", "ib-usar"); b.type = "button"; b.innerHTML = svg(ic); b.appendChild(el("span", null, t)); b.addEventListener("click", () => usar(t)); return b; };
  if (rec.length) {
    const s = el("section", "ib-sec"), cab = el("div", "ib-cab"); cab.appendChild(el("h2", null, "Recentes"));
    const l = el("button", null, "Limpar"); l.type = "button"; l.addEventListener("click", () => { gravarRecentes([]); pintarComeco(); }); cab.appendChild(l);
    s.append(cab, ...rec.map((t) => bt(t, '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>'))); partes.push(s);
  }
  const s = el("section", "ib-sec"), cab = el("div", "ib-cab"); cab.appendChild(el("h2", null, "Mais procurados"));
  s.append(cab, ...POPULARES.slice(0, 8).map((t) => bt(t, '<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>'))); partes.push(s);
  corpo.replaceChildren(...partes); corpo.scrollTop = 0;
}

async function procurar(jaFoi = false) {
  const campo = $("ibCampo"), termo = campo.value.trim().slice(0, 80), eu = ++vez;
  $("ibLimpar").hidden = !campo.value;
  clearTimeout(espera);
  try { sessionStorage.setItem(CHAVE_VOLTA, termo); } catch {}
  if (termo.length < 2) { pintarComeco(); return; }
  const longe = !!palavraChave(termo);
  const aqui = await montar(termo, memoria.get(termo) || null);
  if (eu !== vez) return;
  pintarResultado(termo, aqui, { procurando: longe && !memoria.has(termo) });
  if (!longe || memoria.has(termo)) return;
  espera = setTimeout(async () => {
    let usado = termo, s = await noServidor(termo), r = await montar(termo, s);
    const um = noSingular(termo);
    if (eu === vez && !r.grupos.length && um !== termo) { usado = um; s = await noServidor(um); r = await montar(um, s); }
    if (eu !== vez) return;
    pintarResultado(r.grupos.length ? usado : termo, r, { falhou: !s || s.falhou });
  }, jaFoi ? 0 : 350);
}
function usar(t) { const c = $("ibCampo"); c.value = t; lembrar(t); procurar(true); $("ibCorpo").scrollTop = 0; }

export function abrirBusca(termo = null) {
  const t = $("buscaInicio"); t.hidden = false; t.classList.add("on"); // a troca de classe avisa o voltar.js
  document.body.classList.add("ib-aberta");
  if (termo != null) usar(termo); else { $("ibCampo").focus(); procurar(); }
}
function fechar() {
  const t = $("buscaInicio"); if (t.hidden) return;
  t.hidden = true; t.classList.remove("on"); document.body.classList.remove("ib-aberta"); vez++; clearTimeout(espera);
  try { sessionStorage.removeItem(CHAVE_VOLTA); } catch {}
  $("buscaAbrir")?.focus({ preventScroll: true });
}
// O Início manda o que já leu (e a conta), para a 1ª letra já ter resposta.
export function dadosDaBusca(d) {
  if (d.fb) fb = d.fb; if (d.uid) uid = d.uid;
  if (d.negocios) locais.negocios = d.negocios; if (d.imoveis) locais.imoveis = d.imoveis;
  if (!$("buscaInicio").hidden && $("ibCampo").value.trim().length > 1) procurar(true);
}
export function ligarBusca() {
  $("buscaAbrir").addEventListener("click", () => { $("ibCampo").value = ""; abrirBusca(); });
  $("ibCampo").addEventListener("input", () => procurar());
  $("ibForm").addEventListener("submit", (e) => { e.preventDefault(); const v = $("ibCampo").value.trim(); if (v) { lembrar(v); $("ibCampo").blur(); procurar(true); } });
  $("ibLimpar").addEventListener("click", () => { $("ibCampo").value = ""; $("ibCampo").focus(); procurar(); });
  $("buscaInicio").querySelector("[data-fechar]").addEventListener("click", fechar);
  $("buscaInicio").addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); fechar(); } });
  $("ibCorpo").addEventListener("click", (e) => { if (e.target.closest("a")) lembrar($("ibCampo").value); });
  $("ibCorpo").addEventListener("scroll", () => { if (document.activeElement === $("ibCampo") && matchMedia("(pointer: coarse)").matches) $("ibCampo").blur(); }, { passive: true });
  // Voltou de um perfil (o index.html já deixou a tela aberta) ou chegou com ?q=.
  const u = new URL(location.href), q = (u.searchParams.get("q") || "").trim();
  if (q) { u.searchParams.delete("q"); history.replaceState(history.state, "", u); abrirBusca(q.slice(0, 80)); }
  else if (!$("buscaInicio").hidden) { try { $("ibCampo").value = sessionStorage.getItem(CHAVE_VOLTA) || ""; } catch {} document.body.classList.add("ib-aberta"); procurar(true); }
}
