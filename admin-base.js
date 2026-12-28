// =====================================================
// Painel do administrador — base compartilhada
// Estado (D), utilitários, janelas, ações de moderação (todas registradas
// em admin_log) e a ficha completa do usuário.
// =====================================================
import { confirmarHF, avisoHF } from "./confirmar.js?v=32";
import { completarGuardados } from "./guardar.js?v=1";
import { chamarFuncao } from "./funcoes.js?v=9";
import { nivelPlano, nomePlano, emTolerancia, diasRestantes, textoFalta, negocioPausado, reais } from "./planos-base.js?v=18";
// Moderação pelo servidor (função "moderacao"): confere o papel, faz a mudança e grava o registro de ações.
// Erro com texto do servidor (e.hf): os botões mostram a mensagem.
export const fnMod = async (acao, dados) => { try { const r = await chamarFuncao("moderacao", acao, dados, 120000); try { C.contadores(); } catch {} return r; } catch (e) { e.hf = true; throw e; } };
export const C = { fb: null, A: null, eu: null, nome: "", irPara: () => {}, recarregar: async () => {}, contadores: () => {}, presenca: new Map(), chat: [], online: () => false, marcarChatVisto: () => {}, aoMudarEquipe: null, papel: "dono", tarefas: [], marcarItem: null, pintarVendo: null, aoMudarTarefas: null };
export const D = {
  pessoas: new Map(), negocios: [], anuncios: [], posts: [], denuncias: [], queixas: [], suporte: [], parcerias: [], planosPedidos: [], planosNeg: [], planos: new Map(), reportes: [], notasSuporte: [], verificacoes: [],
  sancoes: new Map(), exclusoes: new Map(), notas: new Map(), comunicados: [], log: [], admins: [], estatisticas: [],
  contagens: {}, carregadoEm: 0,
  contNeg: {}, negociosProntos: false, // negócios: só os totais ao abrir; a lista inteira só quando uma seção precisa
  contPessoas: {}, novos30: [], pendVerif: [], pessoasCompletas: false // pessoas: totais + só quem aparece na tela
};
// ---------- pessoas ----------
// O painel não lê todas as contas ao abrir: lê os totais e só as pessoas que aparecem
// (denúncias, chamados, listas paginadas, buscas). A lista inteira só nas Estatísticas e Relatórios.
// Perfil público + dados da conta (e-mail, telefone...) quando o papel pode ver.
export function juntarPessoa(uid, pub = {}, priv = null) {
  const p = { uid, ...pub };
  if (priv) Object.assign(p, priv, { uid, ultimoAcesso: pub.ultimoAcesso, desativadaAte: pub.desativadaAte, fotoPerfil: priv.fotoPerfil || pub.fotoPerfil, verificado: priv.verificado ?? pub.verificado });
  return p;
}
// Até 30 documentos por id, de uma vez.
const lerPorIds = (col, l) => { const { fb } = C; return !l.length ? Promise.resolve(new Map()) : fb.getDocs(fb.query(fb.collection(fb.db, col), fb.where(fb.documentId(), "in", l))).then((s) => new Map(s.docs.map((d) => [d.id, d.data()]))).catch(() => new Map()); };
// Notas dos negócios que estão na tela (o painel não lê todas ao abrir) e, para os gráficos e filtros, todas.
export async function lerNotas(ids) {
  if (D.notasProntas) return; const faltam = [...new Set(ids)].map((x) => "neg_" + x).filter((x) => !D.notas.has(x)), l = [];
  for (let i = 0; i < faltam.length; i += 30) l.push(lerPorIds("notas", faltam.slice(i, i + 30))); (await Promise.all(l)).forEach((m) => m.forEach((v, k) => D.notas.set(k, { id: k, ...v })));
}
export async function garantirNotas() {
  if (D.notasProntas) return; const { fb } = C, s = await fb.getDocs(fb.query(fb.collection(fb.db, "notas"), fb.limit(10000))).catch(() => null);
  if (s) { D.notas = new Map(s.docs.map((d) => [d.id, { id: d.id, ...d.data() }])); D.notasProntas = true; }
}
export async function carregarPessoas(uids) {
  const { fb } = C;
  // Só ids de conta (o registro de ações também guarda textos como "usuarios" ou "suporte:ID",
  // que viravam contas falsas "Usuário removido" e entravam nas contagens).
  const faltam = [...new Set(uids)].filter((u) => typeof u === "string" && /^[A-Za-z0-9]{20,40}$/.test(u) && !D.pessoas.has(u));
  const lotes = [];
  for (let i = 0; i < faltam.length; i += 30) lotes.push(faltam.slice(i, i + 30));
  const ler = lerPorIds;
  await Promise.all(lotes.map(async (l) => {
    // Punições e planos passaram do que o painel lê ao abrir: busca os de quem vai aparecer na tela.
    for (const [n, m] of [["sancoes", D.sancoes], ["planos", D.planos]]) if (D.parcial?.[n]) ler(n, l.filter((u) => !m.has(u))).then((r) => r.forEach((v, k) => m.set(k, { id: k, ...v })));
    const [pub, priv] = await Promise.all([ler("perfis_publicos", l), pode("moderar") ? ler("usuarios", l) : Promise.resolve(new Map())]);
    l.forEach((u) => {
      if (!pub.has(u) && !priv.has(u)) D.pessoas.set(u, { uid: u, nome: "Usuário removido", removido: true });
      else D.pessoas.set(u, juntarPessoa(u, pub.get(u) || {}, priv.get(u) || null));
    });
  }));
}
// Perfis públicos que já vieram de uma consulta: completa com os dados da conta (se o papel pode ver).
export async function guardarPessoas(docsPub) {
  const { fb } = C;
  const novos = docsPub.filter((d) => !D.pessoas.has(d.id));
  const priv = new Map();
  if (pode("moderar") && novos.length) {
    const ids = novos.map((d) => d.id);
    const lotes = []; for (let i = 0; i < ids.length; i += 30) lotes.push(ids.slice(i, i + 30));
    await Promise.all(lotes.map((l) => fb.getDocs(fb.query(fb.collection(fb.db, "usuarios"), fb.where(fb.documentId(), "in", l))).then((s) => s.docs.forEach((d) => priv.set(d.id, d.data()))).catch(() => {})));
  }
  novos.forEach((d) => D.pessoas.set(d.id, juntarPessoa(d.id, d.data(), priv.get(d.id) || null)));
  return docsPub.map((d) => D.pessoas.get(d.id));
}
// Todas as contas (Estatísticas, Relatórios e planilha de usuários). Lido uma vez, quando precisa.
let carregandoTodas = null;
export function garantirTodasPessoas() {
  if (D.pessoasCompletas) return Promise.resolve();
  if (!carregandoTodas) {
    const { fb } = C;
    const todos = (n) => fb.getDocs(fb.query(fb.collection(fb.db, n), fb.limit(5000))).then((s) => new Map(s.docs.map((d) => [d.id, d.data()])));
    carregandoTodas = Promise.all([todos("perfis_publicos"), pode("moderar") ? todos("usuarios") : Promise.resolve(new Map())]).then(([pub, priv]) => {
      new Set([...pub.keys(), ...priv.keys()]).forEach((u) => D.pessoas.set(u, juntarPessoa(u, pub.get(u) || {}, priv.get(u) || null)));
      D.pessoasCompletas = true;
    }).finally(() => { carregandoTodas = null; });
  }
  return carregandoTodas;
}
// A lista inteira de negócios, anúncios e publicações (para estatísticas, relatórios, moderação do Diário e filtros por dono).
// Lida uma vez, quando alguém abre uma seção que precisa dela.
let carregandoNeg = null;
export function garantirNegocios() {
  if (D.negociosProntos) return Promise.resolve();
  if (!carregandoNeg) {
    const { fb } = C;
    const todos = (n) => fb.getDocs(fb.query(fb.collection(fb.db, n), fb.limit(3000))).then((s) => s.docs.map((d) => ({ id: d.id, ...d.data() })));
    const posts = fb.getDocs(fb.query(fb.collection(fb.db, "diario"), fb.orderBy("criadoEm", "desc"), fb.limit(3000))).catch(() => fb.getDocs(fb.query(fb.collection(fb.db, "diario"), fb.limit(3000))))
      .then(async (s) => {
        // Escondidas de verdade (esqueletos sem criadoEm) não vêm na consulta ordenada: lê à parte.
        const esq = await fb.getDocs(fb.query(fb.collection(fb.db, "diario"), fb.where("guardado", "==", true), fb.limit(1000))).catch(() => ({ docs: [] }));
        const vistos = new Set(s.docs.map((d) => d.id));
        return [...s.docs, ...esq.docs.filter((d) => !vistos.has(d.id))].map((d) => ({ id: d.id, ...d.data() }));
      });
    // Escondidos de verdade (esqueletos): a equipe lê o conteúdo guardado (guardar.js).
    carregandoNeg = Promise.all([garantirNotas(), todos("negocios").then((l) => completarGuardados(fb, "negocios", l)), todos("anuncios").then((l) => completarGuardados(fb, "anuncios", l)), posts.then((l) => completarGuardados(fb, "diario", l))])
      .then(([, n, a, p]) => { D.negocios = n; D.anuncios = a; D.posts = p; D.negociosProntos = true; })
      .finally(() => { carregandoNeg = null; });
  }
  return carregandoNeg;
}
// Negócios e anúncios de uma pessoa (ficha), sem precisar da lista inteira.
export async function negociosDe(uid) {
  if (D.negociosProntos) return { negocios: D.negocios.filter((n) => n.donoId === uid), anuncios: D.anuncios.filter((a) => a.donoId === uid) };
  const { fb } = C;
  const ler = (n) => fb.getDocs(fb.query(fb.collection(fb.db, n), fb.where("donoId", "==", uid), fb.limit(50))).then((s) => completarGuardados(fb, n, s.docs.map((d) => ({ id: d.id, ...d.data() })))).catch(() => []);
  const [negocios, anuncios] = await Promise.all([ler("negocios"), ler("anuncios")]);
  return { negocios, anuncios };
}

// ---------- utilitários ----------
export const $ = (id) => document.getElementById(id);
export function h(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
export const ms = (t) => t?.toMillis?.() ?? (typeof t === "number" ? t : 0);
export const DIA = 864e5;
export const agora = () => Date.now();
export const data = (t) => (ms(t) ? new Date(ms(t)).toLocaleDateString("pt-BR") : "—");
export const dataHora = (t) => (ms(t) ? new Date(ms(t)).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) : "—");
export function relativo(t) {
  const v = ms(t); if (!v) return "nunca";
  const d = (agora() - v) / 1000;
  if (d < 60) return "agora"; if (d < 3600) return `há ${Math.floor(d / 60)} min`; if (d < 86400) return `há ${Math.floor(d / 3600)} h`;
  if (d < 86400 * 30) return `há ${Math.floor(d / 86400)} d`; return data(v);
}
export function idade(nasc) {
  if (!nasc) return null;
  const n = new Date(nasc + "T00:00:00"); if (isNaN(n)) return null;
  const hj = new Date(); let i = hj.getFullYear() - n.getFullYear();
  if (hj.getMonth() < n.getMonth() || (hj.getMonth() === n.getMonth() && hj.getDate() < n.getDate())) i--;
  return i >= 0 && i < 120 ? i : null;
}
export const nomeCidade = (v) => (v === "florianopolis" ? "Florianópolis" : v === "saojose" ? "São José" : String(v || "").trim());
export const iniciais = (n) => { const p = String(n || "").replace(/[^\p{L}\p{N}\s]/gu, " ").trim().split(/\s+/).filter(Boolean); return ((p[0]?.[0] || "?") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase(); };
export const fotoOk = (u) => /^(data:image\/|https:\/\/firebasestorage\.googleapis\.com\/|https:\/\/lh3\.googleusercontent\.com\/)/.test(String(u || ""));
export function avatar(p, grande = false) {
  const a = h("div", "ad-av" + (grande ? " g" : ""));
  if (fotoOk(p?.fotoPerfil)) { const i = document.createElement("img"); i.src = p.fotoPerfil; i.alt = ""; a.appendChild(i); } else a.textContent = iniciais(p?.nome);
  return a;
}
export function pessoaCel(p, sub) {
  const d = h("div", "ad-pessoa");
  const tx = h("div", "tx"), nm = h("strong", null, p?.nome || "Usuário");
  if (p?.verificado) { const s = h("span", "ad-vselo"); s.title = "Verificado"; s.innerHTML = '<svg class="i" aria-label="Verificado"><use href="#i-selo"/></svg>'; nm.append(s); }
  tx.append(nm, h("small", null, sub ?? (p?.nickname ? "@" + p.nickname : p?.uid || "")));
  d.append(avatar(p), tx);
  return d;
}
export const selo = (texto, tipo = "neutro") => h("span", "ad-selo " + tipo, texto);
// E-mail confirmado ou não (usuarios.emailConfirmado, que a própria conta anota ao entrar e as regras só aceitam
// com o valor verdadeiro do login). Sem o campo: a pessoa não entrou desde 03/11/2026.
export function seloEmail(p) {
  if (!p || p.removido) return null;
  if (p.emailConfirmado === true) return selo("E-mail confirmado", "bom");
  if (p.emailConfirmado === false) return selo("E-mail não confirmado", "atencao");
  return null;
}
const textoEmail = (p) => (p.emailConfirmado === true ? "Confirmado" : p.emailConfirmado === false ? "NÃO confirmado — a conta não consegue entrar até confirmar" : "Sem informação (não entrou desde 03/11/2026)");
export const TIPOS_NEG = { servicos: "Freelances", delivery: "Delivery", lojinha: "Lojinha", imoveis: "Imóveis", saude: "Saúde", automotivo: "Automotivo" };
export const MOTIVOS_DEN = { golpe: "Golpe ou fraude", falso: "Perfil falso", assedio: "Assédio ou ofensa", odio: "Discurso de ódio", improprio: "Conteúdo impróprio", spam: "Spam", menor: "Menor de idade", venda: "Venda/cobrança na Comunidade", outro: "Outro" };
export const MOTIVOS_QX = { atraso: "Atraso", qualidade: "Qualidade", cobranca: "Cobrança", ausencia: "Não compareceu", atendimento: "Atendimento", golpe: "Suspeita de golpe", outro: "Outro" };

let tempoToast = null;
export function toast(t) {
  document.querySelector(".ad-toast")?.remove();
  const e = h("div", "ad-toast", String(t ?? "").replace(/(R\$|\d)\s+(?=\S)/g, "$1\u00a0")); e.setAttribute("role", "status"); document.body.appendChild(e);
  clearTimeout(tempoToast); tempoToast = setTimeout(() => e.remove(), 3500);
}

// Situação da pessoa (para selos e filtros)
export function estado(p) {
  const s = D.sancoes.get(p.uid);
  if (s && (s.tipo === "banimento" || ms(s.ate) > agora())) return s.tipo === "banimento" ? { k: "banido", t: "Banida", c: "critico" } : { k: "suspenso", t: `Suspensa até ${data(s.ate)}`, c: "serio" };
  if (D.exclusoes.has(p.uid) || p.exclusao) return { k: "exclusao", t: "Exclusão agendada", c: "atencao" };
  if (ms(p.desativadaAte) > agora() || p.desativacao) return { k: "desativado", t: "Desativada", c: "neutro" };
  return { k: "ativo", t: "Ativa", c: "bom" };
}
export const ativoHa = (p, dias) => ms(p.ultimoAcesso) > agora() - dias * DIA;

// ---------- janelas ----------
// Sem campos e com botão "Fechar"/"OK" é só um aviso: aparece um botão só.
export function modal({ titulo, texto = "", campos = [], botao = "Confirmar", perigo = false, cancelar = !(campos.length === 0 && /^(fechar|ok|entendi)$/i.test(botao)) }) {
  return new Promise((resolver) => {
    const fundo = h("div", "ad-modal-fundo");
    const cx = h("form", "ad-modal"); cx.setAttribute("role", "dialog"); cx.setAttribute("aria-modal", "true");
    cx.append(h("h3", null, titulo)); if (texto) cx.append(h("p", null, texto));
    const els = {};
    campos.forEach((c) => {
      const w = h("div", "ad-campo"); const l = h("label", null, c.rotulo); w.appendChild(l);
      let inp;
      // multi: caixinhas (opcoes [valor, texto]); devolve a lista dos marcados.
      if (c.tipo === "multi") {
        inp = h("div", "ad-multi"); inp.setAttribute("role", "group"); inp.setAttribute("aria-label", c.rotulo);
        c.opcoes.forEach(([v, t]) => { const lb = h("label", "ad-multi-op"); const ck = document.createElement("input"); ck.type = "checkbox"; ck.value = v; ck.checked = (c.valor || []).includes(v); lb.append(ck, h("span", null, t)); inp.appendChild(lb); });
      } else if (c.tipo === "select") { inp = document.createElement("select"); c.opcoes.forEach(([v, t]) => { const o = document.createElement("option"); o.value = v; o.textContent = t; inp.appendChild(o); }); }
      else if (c.tipo === "textarea") { inp = document.createElement("textarea"); inp.maxLength = c.max || 2000; }
      else { inp = document.createElement("input"); inp.type = c.tipo || "text"; if (c.max) inp.maxLength = c.max; }
      if (c.valor != null && c.tipo !== "multi") inp.value = c.valor;
      if (c.dica) inp.placeholder = c.dica;
      if (c.ajuda) w.appendChild(h("small", "ad-campo-ajuda", c.ajuda));
      w.appendChild(inp); cx.appendChild(w); els[c.nome] = inp; c._w = w;
    });
    // seCampo: [nome, valor] = o campo só aparece quando o outro campo tem esse valor.
    const condicionais = () => campos.forEach((c) => { if (c.seCampo) c._w.hidden = els[c.seCampo[0]]?.value !== c.seCampo[1]; });
    campos.forEach((c) => { if (c.seCampo) els[c.seCampo[0]]?.addEventListener("change", condicionais); });
    condicionais();
    const ac = h("div", "ad-acoes");
    const no = h("button", "ad-bt", "Cancelar"); no.type = "button";
    const ok = h("button", "ad-bt " + (perigo ? "perigo cheio" : "pri"), botao); ok.type = "submit";
    if (cancelar) ac.append(no); ac.append(ok); cx.appendChild(ac); fundo.appendChild(cx); document.body.appendChild(fundo);
    const fim = (v) => { fundo.remove(); resolver(v); };
    no.addEventListener("click", () => fim(null));
    fundo.addEventListener("click", (e) => { if (e.target === fundo) fim(null); });
    fundo.addEventListener("keydown", (e) => { if (e.key === "Escape") fim(null); });
    cx.addEventListener("submit", (e) => {
      e.preventDefault();
      const v = {}; for (const [k, el] of Object.entries(els)) v[k] = el.classList.contains("ad-multi") ? [...el.querySelectorAll("input:checked")].map((x) => x.value) : el.value.trim();
      const falta = campos.find((c) => c.obrigatorio && !c._w.hidden && !(Array.isArray(v[c.nome]) ? v[c.nome].length : v[c.nome]));
      if (falta) { toast(`Preencha: ${falta.rotulo}`); els[falta.nome].focus(); return; }
      fim(v);
    });
    (Object.values(els)[0] || ok).focus();
  });
}

// ---------- listas em páginas (28/12/2026) ----------
// Só uma página na tela e, se "ler" existe, só o que foi pedido vem do servidor. ler() → { itens, fim } traz o próximo pedaço.
// desenhar(itens) põe a página na tela; total() (opcional) = quantos existem ao todo.
export function paginar({ por = 25, ler = null, itens = [], desenhar, total = () => null }) {
  const nav = h("nav", "ad-pags"); nav.setAttribute("aria-label", "Páginas");
  let lista = itens, fim = !ler, pag = 0, vez = 0, lendo = false;
  const bt = (rot, seta, fn) => { const b = h("button", "ad-pag"); b.type = "button"; b.setAttribute("aria-label", rot); b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${seta}"/></svg>`; b.addEventListener("click", fn); return b; };
  const antes = bt("Página anterior", "M15 5l-7 7 7 7", () => ir(pag - 1, true)), depois = bt("Próxima página", "M9 5l7 7-7 7", () => ir(pag + 1, true)), tx = h("span");
  nav.append(antes, tx, depois);
  function pintar() {
    const l = lista.slice(pag * por, (pag + 1) * por), t = total() ?? (fim ? lista.length : null), n = (v) => Number(v).toLocaleString("pt-BR");
    desenhar(l);
    tx.textContent = l.length ? `${n(pag * por + 1)}–${n(pag * por + l.length)}${t != null ? ` de ${n(Math.max(t, lista.length))}` : ""}` : "";
    antes.disabled = !pag || lendo; depois.disabled = lendo || (fim && (pag + 1) * por >= lista.length); nav.hidden = !l.length || (!pag && depois.disabled && !lendo);
  }
  async function ir(p, subir) {
    if (p < 0 || lendo) return; const minha = vez;
    while (!fim && lista.length < (p + 1) * por) {
      lendo = true; tx.textContent = "Carregando…"; antes.disabled = depois.disabled = true;
      let r; try { r = await ler(); } catch (e) { console.warn("Lista:", e); if (minha === vez) { lendo = false; fim = true; toast("Não foi possível carregar: " + (e.code || e.message)); } break; }
      if (minha !== vez) return; lista.push(...r.itens); fim = r.fim; lendo = false;
    }
    if (minha !== vez) return;
    if (p * por < lista.length || !p) pag = p; // página cheia no limite exato: a próxima veio vazia
    pintar(); if (subir) document.getElementById("principal")?.scrollIntoView({ block: "start" });
  }
  // Recomeçar: { ler, itens } novos. tirar(x): saiu da lista (apagado).
  const recomecar = (o = {}) => { vez++; lendo = false; if ("ler" in o) ler = o.ler; lista = o.itens || []; fim = !ler; pag = 0; if (ler) { desenhar(null); nav.hidden = true; } return ir(0); };
  return { nav, ir, pintar, recomecar, tirar: (x) => { lista = lista.filter((y) => y !== x); if (pag && pag * por >= lista.length) pag--; pintar(); }, get itens() { return lista; } };
}

// ---------- peças enxutas (27/12/2026) ----------
// Nos testes (nav.mjs) tudo fica à vista; { secoes: true } = como a pessoa vê.
if (window.__hfSecoesAbertas) document.documentElement.classList.add("ad-tudo");
const icone = (n) => { const s = h("span", "ad-ic"); s.innerHTML = `<svg class="i s" aria-hidden="true"><use href="#i-${n}"/></svg>`; return s; };
// Fechar a folha desfaz o passo dela no histórico (voltar.js), e isso chega depois: a ação espera, senão o "voltar"
// atrasado fecharia o que ela acabou de abrir.
function depoisDoVoltar(fn) {
  if (!history.state?.hfCamadas) { fn(); return; }
  let feito = false; const ir = () => { if (feito) return; feito = true; removeEventListener("popstate", ir); setTimeout(fn, 0); };
  addEventListener("popstate", ir); setTimeout(ir, 300);
}
// Lista de escolhas numa folha embaixo (no computador, no meio). ops: [texto, ação, { marcado, perigo, desligado }]
export function opcoes(titulo, ops) {
  const fundo = h("div", "ad-modal-fundo ad-ops-fundo"), cx = h("div", "ad-modal ad-ops"); cx.setAttribute("role", "dialog"); cx.setAttribute("aria-modal", "true"); cx.setAttribute("aria-label", titulo);
  if (titulo) cx.append(h("h3", null, titulo));
  const fim = () => fundo.remove();
  ops.forEach(([t, fn, o = {}]) => { const b = h("button", "ad-op" + (o.perigo ? " perigo" : ""), t); b.type = "button"; b.disabled = !!o.desligado; if (o.marcado != null) b.setAttribute("aria-pressed", String(!!o.marcado)); b.addEventListener("click", () => { fim(); depoisDoVoltar(fn); }); cx.append(b); });
  fundo.append(cx); fundo.addEventListener("click", (e) => { if (e.target === fundo) fim(); }); fundo.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); fim(); } });
  document.body.append(fundo); (cx.querySelector(".ad-op[aria-pressed=true]") || cx.querySelector(".ad-op"))?.focus({ preventScroll: true });
}
// Muitos botões num item: ficam a ação principal e mais uma; as outras vão para o ⋯ (que aperta o botão de verdade).
export function enxugar(ac) {
  if (ac.dataset.enxuto) return; ac.dataset.enxuto = "1";
  const bs = [...ac.children].filter((b) => b.matches(".ad-bt") && !b.hidden); if (bs.length <= 3) return;
  const pri = bs.find((b) => b.matches(".pri")) || bs[0], outro = bs.find((b) => b !== pri && !b.matches(".perigo")), resto = bs.filter((b) => b !== pri && b !== outro);
  ac.append(botaoMais(resto));
}
export function botaoMais(resto) {
  resto.forEach((b) => b.classList.add("no-mais"));
  const m = h("button", "ad-bt ad-mais-bt"); m.type = "button"; m.setAttribute("aria-label", "Mais ações"); m.append(icone("mais"));
  m.addEventListener("click", (e) => { e.stopPropagation(); opcoes("", [...resto].sort((a, b) => a.matches(".perigo") - b.matches(".perigo")).map((b) => [b.textContent, () => b.click(), { perigo: b.matches(".perigo"), desligado: b.disabled }])); });
  return m;
}
// Assunto que abre e fecha; o conteúdo só é montado na 1ª vez (gráfico precisa da largura certa).
export function dobra(titulo, montar, aberta = false) {
  const d = h("details", "ad-dobra"), s = h("summary", null, titulo); d.append(s); let feito = false;
  const abrir = () => { if (d.open && !feito) { feito = true; d.append(montar()); } };
  d.addEventListener("toggle", abrir); if (aberta || window.__hfSecoesAbertas) { d.open = true; abrir(); }
  return d;
}

// ---------- ações (todas registradas) ----------
// ref (opcional): o item da ação ("suporte:ID", "denuncias:ID"...), para o Registro abrir direto o que aconteceu.
export async function registrar(acao, alvo = "", detalhe = "", ref = "") {
  const { fb } = C;
  try { await fb.addDoc(fb.collection(fb.db, "admin_log"), { acao, alvo, detalhe: String(detalhe).slice(0, 1000), ...(ref ? { ref: String(ref).slice(0, 300) } : {}), por: C.eu.uid, porNome: C.nome, em: fb.serverTimestamp() }); }
  catch (e) { console.warn("Registro de ação falhou:", e); }
  try { C.contadores(); } catch {}
}
export async function enviarAviso(uid, { titulo, texto, tipo = "info" }) {
  const { fb } = C;
  await fb.addDoc(fb.collection(fb.db, "avisos"), { uid, titulo: titulo.slice(0, 120), texto: texto.slice(0, 2000), tipo, por: C.eu.uid, em: fb.serverTimestamp(), lidoEm: null });
  await registrar("aviso", uid, `${tipo}: ${titulo}`);
}
// Sanção: o servidor grava a sanção, esconde o conteúdo (guardados, até o fim da suspensão), avisa e registra.
// Aqui só atualiza o que o painel já tem carregado.
function marcarLocal(uid, ate) {
  const marca = ate ? { toMillis: () => ate } : null;
  [...D.negocios, ...D.anuncios].filter((x) => x.donoId === uid).forEach((x) => { x.ocultoAte = marca; });
  D.posts.filter((x) => x.autorId === uid).forEach((x) => { x.ocultoAte = marca; });
  const p = D.pessoas.get(uid); if (p) p.desativadaAte = marca;
}
// Esconde de verdade um item pela equipe (moderação) ou devolve (servidor, mesma lógica do guardar.js).
export const esconderItem = async (col, id, motivo = "moderacao") => (await fnMod("esconder", { col, id, motivo })).ok;
export async function mostrarItem(col, id) { await fnMod("mostrar", { col, id }); return true; }
const SEM_DATA = new Date("2999-12-31T00:00:00Z");
export async function sancionar(uid, { tipo, dias = 0, motivo }) {
  const r = await fnMod("sancao", { uid, tipo, dias, motivo: motivo.slice(0, 500) });
  const ate = r.ate || null;
  marcarLocal(uid, ate || SEM_DATA.getTime());
  const atual = D.sancoes.get(uid);
  D.sancoes.set(uid, { tipo, motivo, ate: ate ? { toMillis: () => ate } : null, historico: [...(atual?.historico || []), { tipo, motivo, em: new Date().toISOString(), por: C.nome }] });
}
export async function tirarSancao(uid, motivo = "Sanção removida pela equipe") {
  await fnMod("tirarSancao", { uid, motivo });
  const p = D.pessoas.get(uid) || {};
  if (!p.desativacao && !p.exclusao) marcarLocal(uid, null);
  const atual = D.sancoes.get(uid) || {};
  D.sancoes.set(uid, { tipo: "suspensao", ate: { toMillis: () => agora() - 1 }, historico: [...(atual.historico || []), { tipo: "removida", motivo, em: new Date().toISOString(), por: C.nome }] });
}
export async function definirSelo(uid, sim, detalhe = "", direto = false) {
  await fnMod("selo", { uid, sim, detalhe: String(detalhe).slice(0, 600), direto });
  const p = D.pessoas.get(uid); if (p) { p.verificado = sim; p.solicitacaoVerificacao = false; }
  D.pendVerif = D.pendVerif.filter((x) => x !== uid);
}
// Selo direto, sem pedido: só o dono do site (parceiros, órgãos públicos, pessoas conhecidas). Motivo obrigatório
// (fica no Registro de ações) e nunca para menor de 18. A moderação dá o selo só pelo pedido aprovado.
export const MOTIVOS_SELO = { parceiro: "Parceiro oficial do Help Floripa", orgao: "Órgão público ou instituição", conhecido: "Pessoa ou marca conhecida", imprensa: "Imprensa", outro: "Outro" };
export async function darSeloDireto(uid) {
  if ((C.papel || "suporte") !== "dono") { semPermissao(); return false; }
  const p = D.pessoas.get(uid) || {};
  const anos = idade(p.dataNascimento);
  if (anos != null && anos < 18) { await avisoHF({ titulo: "Não dá para verificar", texto: `Pelo cadastro, esta pessoa tem ${anos} anos. O selo é só para maiores de 18.`, icone: "alerta" }); return false; }
  const r = await modal({ titulo: "Dar o selo direto", texto: "Sem pedido e sem documento: use só em casos especiais. O motivo fica no Registro de ações.", campos: [
    { nome: "tipo", rotulo: "Por quê", tipo: "select", opcoes: Object.entries(MOTIVOS_SELO) },
    { nome: "texto", rotulo: "Como a identidade foi confirmada", tipo: "textarea", max: 500, obrigatorio: true, dica: "Ex.: contrato de parceria assinado em 10/10; conta oficial confirmada por e-mail da prefeitura." }
  ], botao: "Dar o selo" });
  if (!r) return false;
  if (r.texto.length < 10) { toast("Conte em poucas palavras como a identidade foi confirmada."); return false; }
  // O servidor confere (só dono, maior de 18), grava, registra e avisa a pessoa.
  await definirSelo(uid, true, `Selo direto (dono) · ${MOTIVOS_SELO[r.tipo] || r.tipo}: ${r.texto}`, true);
  return true;
}

// Fluxos com janela (usados na ficha, nas denúncias e nas verificações)
export async function fluxoAviso(uid) {
  const v = await modal({ titulo: "Enviar aviso", texto: "A pessoa vê o aviso na próxima vez que abrir o Help Floripa.", campos: [
    { nome: "tipo", rotulo: "Tipo", tipo: "select", opcoes: [["info", "Informativo"], ["alerta", "Alerta (comportamento)"], ["grave", "Grave (última chance)"]] },
    { nome: "titulo", rotulo: "Título", max: 120, obrigatorio: true, dica: "Ex.: Evite combinar pagamento fora do chat" },
    { nome: "texto", rotulo: "Mensagem", tipo: "textarea", obrigatorio: true }
  ], botao: "Enviar aviso" });
  if (!v) return false;
  await enviarAviso(uid, v); toast("Aviso enviado"); return true;
}
// A equipe abre uma conversa de suporte com a pessoa: aparece para ela como "Suporte Help Floripa"
// (conta oficial) nas Notificações, no sino, em Mensagens e na página de suporte.
// Com as regras antigas no servidor (antes da publicação da Etapa 5) a conversa é recusada:
// a mensagem vai como aviso da equipe, para não se perder.
export async function abrirConversaSuporte(uid) {
  const { fb } = C;
  const p = D.pessoas.get(uid) || {};
  const v = await modal({ titulo: "Abrir conversa de suporte", texto: `${p.nome || "A pessoa"} recebe a mensagem como "Suporte Help Floripa" (conta oficial) e pode responder pela página de suporte.`, campos: [
    { nome: "categoria", rotulo: "Assunto", tipo: "select", opcoes: [["conta", "Conta"], ["negocio", "Negócio ou anúncio"], ["golpe", "Golpe ou fraude"], ["denuncia", "Denúncia"], ["contestacao", "Contestação"], ["pagamento", "Pagamento"], ["outro", "Outro"]] },
    { nome: "assunto", rotulo: "Título da conversa", max: 120, obrigatorio: true, dica: "Ex.: Sobre o seu anúncio de apartamento" },
    { nome: "texto", rotulo: "Mensagem", tipo: "textarea", obrigatorio: true, max: 2000 }
  ], botao: "Enviar" });
  if (!v) return false;
  if (v.assunto.length < 3) { toast("Escreva um título com pelo menos 3 letras."); return false; }
  const ref = fb.doc(fb.collection(fb.db, "suporte"));
  const lote = fb.writeBatch(fb.db);
  const chamado = { uid, nome: String(p.nome || "").slice(0, 80), assunto: v.assunto.slice(0, 120), categoria: v.categoria, status: "respondido", criadoEm: fb.serverTimestamp(), atualizadoEm: fb.serverTimestamp(), ultimaDe: "equipe",
    abertoPor: C.eu.uid, atendidoPor: C.eu.uid, responsavel: C.eu.uid, responsavelNome: nomeEquipe(C.eu.uid).slice(0, 80), assumidoEm: fb.serverTimestamp() };
  lote.set(ref, chamado);
  lote.set(fb.doc(fb.db, "suporte", ref.id, "mensagens", "inicio"), { autorId: C.eu.uid, equipe: true, texto: v.texto.slice(0, 2000), em: fb.serverTimestamp() });
  try {
    await lote.commit();
    D.suporte.unshift({ id: ref.id, ...chamado, criadoEm: { toMillis: () => agora() }, atualizadoEm: { toMillis: () => agora() }, assumidoEm: { toMillis: () => agora() } });
    await registrar("suporte_conversa", uid, v.assunto);
    toast("Conversa de suporte aberta");
    return true;
  } catch (e) {
    if (e?.code !== "permission-denied") throw e;
    await enviarAviso(uid, { titulo: v.assunto, texto: v.texto, tipo: "info" });
    toast("Enviado como aviso. A conversa de suporte fica disponível depois da atualização das regras do Firestore.");
    return true;
  }
}
export async function fluxoSancao(uid, tipoInicial = "suspensao") {
  const banir = tipoInicial === "banimento";
  const v = await modal({ titulo: banir ? "Banir conta" : "Suspender conta",
    texto: banir ? "A pessoa não consegue publicar, mandar mensagens, avaliar nem anunciar, e tudo dela some do Help Floripa. Recebe um aviso com o motivo e pode contestar no suporte." : "Durante a suspensão a pessoa não age no Help Floripa e o conteúdo dela fica escondido. Tudo volta sozinho no fim do prazo.",
    campos: [
      ...(banir ? [] : [{ nome: "dias", rotulo: "Duração", tipo: "select", opcoes: [["1", "1 dia"], ["3", "3 dias"], ["7", "7 dias"], ["15", "15 dias"], ["30", "30 dias"], ["90", "90 dias"]], valor: "7" }]),
      { nome: "motivo", rotulo: "Motivo (a pessoa vai ver)", tipo: "textarea", obrigatorio: true, max: 500 }
    ], botao: banir ? "Banir" : "Suspender", perigo: true });
  if (!v) return false;
  await sancionar(uid, { tipo: banir ? "banimento" : "suspensao", dias: Number(v.dias || 0), motivo: v.motivo });
  toast(banir ? "Conta banida" : "Conta suspensa"); return true;
}

// ---------- ficha completa do usuário ----------
export async function abrirFicha(uid) {
  const { fb } = C;
  document.querySelector(".ad-gaveta-fundo")?.remove(); document.querySelector(".ad-gaveta")?.remove();
  const fundo = h("div", "ad-gaveta-fundo"), g = h("aside", "ad-gaveta"); g.setAttribute("role", "dialog"); g.setAttribute("aria-modal", "true");
  const topo = h("div", "ad-gaveta-topo"); const tt = h("h2", null, "Ficha do usuário");
  const x = h("button", "ad-icone"); x.type = "button"; x.setAttribute("aria-label", "Fechar"); x.innerHTML = '<svg class="i s"><use href="#i-fechar"/></svg>';
  topo.append(tt, x);
  const corpo = h("div", "ad-gaveta-corpo"); corpo.appendChild(h("div", "ad-vazio", "Carregando ficha..."));
  g.append(topo, corpo); document.body.append(fundo, g);
  const fechar = () => { fundo.remove(); g.remove(); document.removeEventListener("keydown", tecla); marcarItem(null); };
  marcarItem(`usuario:${uid}`, D.pessoas.get(uid)?.nome || "");
  const tecla = (e) => { if (e.key === "Escape" && !document.querySelector(".ad-modal-fundo")) fechar(); };
  x.addEventListener("click", fechar); fundo.addEventListener("click", fechar); document.addEventListener("keydown", tecla);

  let p = D.pessoas.get(uid);
  if (!p) {
    const [u, pp] = await Promise.all([pode("moderar") ? fb.getDoc(fb.doc(fb.db, "usuarios", uid)).catch(() => null) : null, fb.getDoc(fb.doc(fb.db, "perfis_publicos", uid)).catch(() => null)]);
    p = { uid, ...(pp?.exists() ? pp.data() : {}), ...(u?.exists() ? u.data() : {}) };
  }
  const contar = (col, ...f) => fb.getCountFromServer(fb.query(fb.collection(fb.db, col), ...f)).then((s) => s.data().count).catch(() => "—");
  const lista = (col, ...f) => fb.getDocs(fb.query(fb.collection(fb.db, col), ...f, fb.limit(50))).then((s) => s.docs.map((d) => ({ id: d.id, ...d.data() }))).catch(() => []);
  const [seguidores, seguindo, posts, conversas, comentarios, avFeitas, avRecebidas, queixasContra, queixasFeitas, denContra, denFeitas, avisos, chamados] = await Promise.all([
    contar("relacoes", fb.where("alvoId", "==", uid)), contar("relacoes", fb.where("seguidorId", "==", uid)), contar("diario", fb.where("autorId", "==", uid)),
    pode("moderar") ? contar("conversas", fb.where("participantes", "array-contains", uid)) : "—", contar("comentarios", fb.where("autorId", "==", uid)),
    lista("avaliacoes", fb.where("autorId", "==", uid)), lista("avaliacoes", fb.where("alvoId", "==", uid)),
    lista("queixas", fb.where("alvoId", "==", uid)), lista("queixas", fb.where("autorId", "==", uid)),
    lista("denuncias", fb.where("alvoId", "==", uid)), contar("denuncias", fb.where("autorId", "==", uid)),
    lista("avisos", fb.where("uid", "==", uid)), lista("suporte", fb.where("uid", "==", uid))
  ]);
  const { negocios, anuncios } = await negociosDe(uid);
  const ligadas = pode("moderar") ? await contasLigadas(uid, p, negocios) : new Map();
  const plano = D.planos?.get(uid) || await fb.getDoc(fb.doc(fb.db, "planos", uid)).then((d) => (d.exists() ? { uid, ...d.data() } : null)).catch(() => null);
  const sancao = D.sancoes.get(uid);
  const st = estado(p);
  const mediaRec = avRecebidas.length ? avRecebidas.reduce((a, b) => a + (Number(b.nota) || 0), 0) / avRecebidas.length : 0;

  corpo.replaceChildren();
  // cabeçalho
  const cab = h("div", "ad-ficha-cab"); const tx = h("div");
  tx.append(h("h3", null, p.nome || "Usuário"), h("p", null, [p.nickname ? "@" + p.nickname : "", nomeCidade(p.cidade)].filter(Boolean).join(" · ") || uid));
  const selos = h("div", "ad-selos"); selos.append(selo(st.t, st.c));
  if (p.verificado) selos.append(selo("Verificado", "info"));
  if (nivelPlano(plano)) selos.append(selo(`Plano ${nomePlano(plano.plano)}`, "info"));
  if (p.emailConfirmado === false) selos.append(selo("E-mail não confirmado", "atencao"));
  if (p.solicitacaoVerificacao) selos.append(selo("Pediu verificação", "atencao"));
  if (D.admins.some((a) => a.id === uid)) selos.append(selo("Equipe", "info"));
  if (denContra.length >= 3) selos.append(selo(`${denContra.length} denúncias`, "critico"));
  const vendo = vendoAgora(`usuario:${uid}`); if (vendo.length) selos.append(selo(`${vendo.join(", ")} também ${vendo.length > 1 ? "estão" : "está"} vendo`, "atencao"));
  tx.appendChild(selos); cab.append(avatar(p, true), tx); corpo.appendChild(cab);

  // ações
  const ac = h("div", "ad-acoes");
  const bt = (t, cls, fn) => { const b = h("button", "ad-bt " + cls, t); b.type = "button"; b.addEventListener("click", async () => { b.disabled = true; try { if (await fn()) { await C.recarregar(false); abrirFicha(uid); } } catch (e) { console.error(e); toast(e?.hf ? e.message : "Não foi possível: " + (e.code || e.message)); } finally { b.disabled = false; } }); ac.appendChild(b); };
  bt("Abrir conversa de suporte", "pri", () => abrirConversaSuporte(uid));
  bt("Enviar aviso", "", () => fluxoAviso(uid));
  const sancionado = st.k === "suspenso" || st.k === "banido";
  const mod = pode("moderar");
  if (mod && sancionado) bt("Remover sanção", "pri", async () => { if (!(await confirmarHF({ titulo: "Remover a sanção?", texto: "A suspensão ou o banimento desta conta deixa de valer.", ok: "Remover", icone: "escudo", cor: "normal" }))) return false; await tirarSancao(uid); toast("Sanção removida"); return true; });
  else if (mod) { bt("Suspender", "perigo", async () => { if (!(await confirmarItem(null, `usuario:${uid}`))) return false; return fluxoSancao(uid, "suspensao"); }); bt("Banir", "perigo", async () => { if (!(await confirmarItem(null, `usuario:${uid}`))) return false; return fluxoSancao(uid, "banimento"); }); }
  if (mod) bt("Banir de um programa", "perigo", () => banirPrograma(uid));
  if (mod) bt("Punir má-fé (anunciar)", "perigo", () => punirMaFe(uid, ligadas));
  bt("Criar tarefa", "", () => editarTarefa({ ligacao: `usuario:${uid}`, ligacaoNome: p.nome || uid }).then(() => false));
  // Selo: tirar (moderação); dar direto só o dono; a moderação vai pelo pedido (Verificações).
  if (mod && p.verificado) bt("Tirar selo", "", async () => { if (!(await confirmarHF({ titulo: "Tirar o selo?", texto: "O perfil deixa de aparecer como verificado.", ok: "Tirar o selo", icone: "olhoOff" }))) return false; await definirSelo(uid, false); toast("Selo retirado"); return true; });
  else if ((C.papel || "suporte") === "dono") bt("Dar selo direto", "", async () => { if (!(await darSeloDireto(uid))) return false; toast("Perfil verificado"); return true; });
  else if (mod && D.pendVerif.includes(uid)) bt("Ver pedido de verificação", "", () => { C.irPara("verificacoes"); return false; });
  const ver = h("a", "ad-bt", "Ver perfil no Help Floripa"); ver.href = `usuarios.html?perfil=${encodeURIComponent(uid)}`; ver.target = "_blank"; ac.appendChild(ver);
  if (p.email) { const em = h("a", "ad-bt", "E-mail"); em.href = `mailto:${p.email}`; ac.appendChild(em); }
  // Apagar a conta (só os donos): a mesma limpeza da exclusão automática, pela Cloud Function apagarConta.
  if ((C.papel || "suporte") === "dono" && uid !== C.eu.uid && !D.admins.some((a) => a.id === uid)) bt("Apagar conta", "perigo", () => apagarContaPeloPainel(uid, p));
  const tel = String(p.telefone || "").replace(/\D/g, ""); if (tel.length >= 10) { const w = h("a", "ad-bt", "WhatsApp"); w.href = `https://wa.me/55${tel}`; w.target = "_blank"; w.rel = "noopener"; ac.appendChild(w); }
  corpo.appendChild(ac); enxugar(ac);

  await lerNotas(negocios.map((n) => n.id));
  // ---------- abas (nos testes tudo fica à vista) ----------
  const abas = h("div", "ad-chips ad-filtros ad-ficha-abas"); abas.setAttribute("role", "tablist"); corpo.appendChild(abas);
  const pag = {};
  [["resumo", "Resumo"], ["conta", "Conta"], ["negocios", "Negócios"], ["historico", "Histórico"]].forEach(([k, r], i) => {
    const sec = pag[k] = h("div", "ad-ficha-pag"); sec.dataset.pag = k; sec.hidden = i > 0;
    const b = h("button", "ad-chip", r); b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-pressed", String(!i));
    b.addEventListener("click", () => { abas.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); Object.values(pag).forEach((x) => { x.hidden = x !== sec; }); });
    abas.append(b); corpo.append(sec);
  });
  // Linha: nome à esquerda, valor à direita. opc: { copiar, cls, ir, sub }
  const grupo = (onde, titulo) => { const b = h("section", "ad-fg"); if (titulo) b.append(h("h3", null, titulo)); pag[onde].append(b); return b; };
  const par = (g, k, v, opc = {}) => {
    if (v == null || v === "") return; const d = h(opc.copiar || opc.ir ? "button" : "div", "ad-fl" + (opc.cls ? " " + opc.cls : "")); if (d.tagName === "BUTTON") d.type = "button";
    const e = h("span", "k", k); if (opc.sub) e.append(h("small", null, opc.sub)); d.append(e, h("span", "v", String(v)));
    if (opc.copiar) { d.title = "Copiar"; d.addEventListener("click", () => { navigator.clipboard?.writeText(String(v)); toast("Copiado"); }); } else if (opc.ir) d.addEventListener("click", opc.ir); g.append(d);
  };
  const irAba = (k) => () => abas.children[Object.keys(pag).indexOf(k)].click();
  const pl = (n, um, mais) => `${n} ${n === 1 ? um : mais}`;
  const pedidosPl = (D.planosPedidos || []).filter((x) => x.uid === uid), pagos = pedidosPl.filter((x) => x.status === "pago");
  const denAbertas = denContra.filter((d) => ["nova", "em_analise"].includes(d.status)), semResp = queixasContra.filter((q) => q.status === "aberta" && !q.resposta);

  // RESUMO: o que pede atenção, o plano e os números principais
  const at = [];
  if (sancionado) at.push([st.t, irAba("historico")]);
  if (denAbertas.length) at.push([pl(denAbertas.length, "denúncia em aberto", "denúncias em aberto"), irAba("historico")]);
  if (semResp.length) at.push([pl(semResp.length, "reclamação sem resposta", "reclamações sem resposta"), irAba("negocios")]);
  if (ligadas.size) at.push([pl(ligadas.size, "conta parecida com esta", "contas parecidas com esta"), irAba("conta")]);
  if (p.emailConfirmado === false) at.push(["E-mail não confirmado", irAba("conta")]);
  if (p.exclusao) at.push([`Pediu para excluir a conta em ${data(p.exclusao.pedidaEm)}`, irAba("conta")]);
  if (at.length) { const g = grupo("resumo", "Atenção"); at.forEach(([t, fn]) => par(g, t, "›", { ir: fn, cls: "aten" })); }
  const gP = grupo("resumo", "Plano"), nv = nivelPlano(plano);
  if (nv) {
    par(gP, `Plano ${nomePlano(plano.plano)}`, emTolerancia(plano) ? "venceu" : textoFalta(diasRestantes(plano)), pode("dono") ? { ir: () => { C.irPara("planos"); document.querySelector(".ad-gaveta-fundo")?.click(); } } : {});
    par(gP, "Vale até", data(plano.ate)); par(gP, "Desde", plano.ativadoEm ? data(plano.ativadoEm) : "");
    par(gP, "Origem", plano.negociacaoId ? "Condição combinada" : plano.pedidoId ? "Assinatura paga" : "Liberado pela equipe");
  } else par(gP, "Sem plano", plano ? `venceu em ${data(plano.ate)}` : "nunca assinou");
  if (pode("dono") && pagos.length) par(gP, "Já pagou", reais(pagos.reduce((x, y) => x + (Number(y.valor) || 0), 0)), { sub: pl(pagos.length, "pagamento", "pagamentos") });
  const gN = grupo("resumo", "Em números");
  par(gN, "Último acesso", p.ultimoAcesso ? relativo(p.ultimoAcesso) : p.privacidade?.mostrarOnline === false ? "oculto pela pessoa" : "nunca");
  par(gN, "Conta criada", p.criadoEm ? `${relativo(p.criadoEm)}`.replace(/^há (\d+) d$/, (_, n) => `há ${pl(n, "dia", "dias")}`) : "");
  par(gN, "Seguidores", seguidores); par(gN, "Seguindo", seguindo); par(gN, "Publicações", posts); par(gN, "Comentários", comentarios); if (mod) par(gN, "Conversas", conversas);
  par(gN, "Avaliação recebida", avRecebidas.length ? `${mediaRec.toFixed(1).replace(".", ",")} ★` : "sem avaliações", avRecebidas.length ? { sub: pl(avRecebidas.length, "avaliação", "avaliações") } : {});
  par(gN, "Avaliações feitas", avFeitas.length || ""); par(gN, "Reclamações feitas", queixasFeitas.length || ""); par(gN, "Denúncias feitas", denFeitas || "");

  // CONTA: identidade, contato, acesso e segurança
  const id = idade(p.dataNascimento), gI = grupo("conta", "Identidade"), ver2 = mod ? D.verificacoes?.find((v) => v.id === uid) : null;
  par(gI, "Nome", p.nome); par(gI, "Usuário", p.nickname ? "@" + p.nickname : "", { copiar: true });
  par(gI, "Nascimento", p.dataNascimento ? `${new Date(p.dataNascimento + "T00:00:00").toLocaleDateString("pt-BR")}${id != null ? ` (${id} anos)` : ""}` : "");
  par(gI, "Selo de verificado", p.verificado ? "Sim" : ver2 ? { pendente: "Pedido esperando", em_analise: "Pedido em análise", recusada: "Pedido não aprovado", cancelada: "Pedido cancelado" }[ver2.status] || "Não" : "Não", ver2 ? { ir: () => { document.querySelector(".ad-gaveta-fundo")?.click(); C.irPara("verificacoes"); } } : {});
  if (mod) par(gI, "Nome no documento", ver2?.nomeLegal);
  par(gI, "ID da conta", uid, { copiar: true, cls: "longo" });
  const gC = grupo("conta", "Contato"); par(gC, "E-mail", p.email, { copiar: true, cls: "longo" });
  if (mod) par(gC, "Confirmação do e-mail", textoEmail(p) + (p.emailConferidoEm ? ` · ${data(p.emailConferidoEm)}` : ""), { cls: "longo" });
  par(gC, "Telefone", p.telefone, { copiar: true }); par(gC, "Cidade", [nomeCidade(p.cidade), p.uf && !String(p.cidade).includes("/") ? p.uf : ""].filter(Boolean).join("/"));
  par(gC, "Endereço", p.endereco?.rua ? [p.endereco.rua, p.endereco.numero, p.endereco.bairro, nomeCidade(p.endereco.cidade), p.endereco.uf].filter(Boolean).join(", ") : "", { cls: "longo" });
  if (!gC.querySelector(".ad-fl")) gC.remove();
  const gA = grupo("conta", "Acesso"), apar = Array.isArray(p.pushTokens) ? p.pushTokens : [];
  par(gA, "Cadastro", dataHora(p.criadoEm)); par(gA, "Último acesso", p.ultimoAcesso ? dataHora(p.ultimoAcesso) : "");
  if (mod) par(gA, "Aparelhos com notificação", apar.length ? [...new Set(apar.map((x) => (x.tipo === "android" || x.nativo ? "App Android" : x.app ? "App instalado" : "Navegador")))].join(", ") : "nenhum");
  if (mod) par(gA, "Mostra que está online", p.privacidade?.mostrarOnline === false ? "Não" : "Sim"); if (mod) par(gA, "Confirmação de leitura", p.privacidade?.confirmacaoLeitura === false ? "Desligada" : "Ligada");
  if (p.desativacao) par(gA, "Desativação", `${p.desativacao.modo === "automatica" ? "Volta em " + data(p.desativacao.ate) : "Até reativar"} · ${p.desativacao.motivo || "sem motivo"}${p.desativacao.detalhe ? " · " + p.desativacao.detalhe : ""}`, { cls: "longo" });
  if (p.exclusao) par(gA, "Exclusão", `Pedida em ${data(p.exclusao.pedidaEm)} · ${p.exclusao.motivo || "sem motivo"}`, { cls: "longo" });
  if (p.bio) { const g = grupo("conta", "Bio"); g.append(h("p", "ad-fbio", p.bio)); }
  // Contas ligadas (mesmo WhatsApp, CNPJ, telefone ou nome do documento): ajuda a achar quem burla o limite do perfil grátis.
  if (ligadas.size) {
    const g = grupo("conta", `Contas ligadas (${ligadas.size})`); g.classList.add("ad-ligadas"); g.append(h("p", "ad-fnota", "Confira antes de punir: pode ser família ou sócio."));
    ligadas.forEach((motivos, outro) => { const q = D.pessoas.get(outro) || {}; const d = h("button", "ad-ligada"); d.type = "button"; d.append(h("b", null, q.nome || outro), h("span", null, [...motivos].join(" · "))); d.addEventListener("click", () => abrirFicha(outro)); g.append(d); });
  }

  // NEGÓCIOS: perfis, anúncios, reclamações e pagamentos
  const gB = grupo("negocios", negocios.length ? "Perfis de negócio" : "");
  if (!negocios.length && !anuncios.length) gB.append(h("p", "ad-fnota", "Esta pessoa não anuncia."));
  negocios.forEach((n) => {
    const nt = D.notas.get("neg_" + n.id), sit = ms(n.ocultoAte) > agora() ? "Escondido" : negocioPausado(n, plano) ? "Pausado" : "No ar";
    par(gB, n.nome || "Sem nome", sit, { sub: [TIPOS_NEG[n.tipo] || n.tipo, nt?.total ? `${(nt.soma / nt.total).toFixed(1).replace(".", ",")} ★ (${nt.total})` : "sem avaliações", Array.isArray(n.itens) && n.itens.length ? pl(n.itens.length, "item", "itens") : ""].filter(Boolean).join(" · "), cls: sit === "No ar" ? "" : "aten" });
  });
  if (anuncios.length) par(gB, "Anúncios de imóvel", anuncios.length);
  if (queixasContra.length) {
    const g = grupo("negocios", `Reclamações recebidas (${queixasContra.length})`);
    queixasContra.sort((x, y) => ms(y.abertaEm) - ms(x.abertaEm)).slice(0, 10).forEach((q) => par(g, MOTIVOS_QX[q.motivo] || q.motivo, q.status === "resolvida" ? "Resolvida" : q.resposta ? "Respondida" : "Sem resposta", { sub: data(q.abertaEm), cls: q.status === "aberta" && !q.resposta ? "aten" : "" }));
  }
  if (pode("dono") && pedidosPl.length) {
    const g = grupo("negocios", "Pagamentos de planos"), SIT = { pago: "Pago", pendente: "Esperando", recusado: "Recusado", cancelado: "Cancelado" };
    pedidosPl.sort((x, y) => ms(y.criadoEm) - ms(x.criadoEm)).slice(0, 12).forEach((x) => par(g, `${nomePlano(x.plano)} · ${pl(x.meses || 1, "mês", "meses")}`, reais(x.valor), { sub: `${data(x.criadoEm)} · ${SIT[x.status] || x.status}` }));
  }

  // notas internas da equipe
  const bN = h("section", "ad-fg"); bN.append(h("h3", null, "Notas da equipe"));
  const lN = h("div", "ad-hist"); lN.style.marginTop = "10px";
  const fN = h("form", "ad-nota-form"); const tN = document.createElement("textarea"); tN.maxLength = 2000; tN.rows = 2; tN.placeholder = "Escreva uma nota (só a equipe vê)"; tN.setAttribute("aria-label", "Nova nota interna");
  const bS = h("button", "ad-bt pri", "Salvar nota"); bS.type = "submit"; fN.append(tN, bS);
  const pintarNotas = async () => {
    const lista = await fb.getDocs(fb.query(fb.collection(fb.db, "notas_internas"), fb.where("alvo", "==", uid), fb.limit(100))).then((s) => s.docs.map((d) => ({ id: d.id, ...d.data() }))).catch(() => []);
    lista.sort((a, b2) => ms(b2.em) - ms(a.em));
    lN.replaceChildren(...(lista.length ? lista.map((n) => { const d = h("div", "ad-nota"); d.append(h("b", null, `${n.autorNome || nomeEquipe(n.autorId)} · ${dataHora(n.em)}`), h("span", null, n.texto)); if (n.autorId === C.eu.uid || C.papel === "dono") { const x = h("button", "ad-link-perigo", "apagar"); x.type = "button"; x.addEventListener("click", async () => { if (!(await confirmarHF({ titulo: "Apagar esta nota?", texto: "A nota interna some para toda a equipe.", ok: "Apagar", icone: "lixo" }))) return; await fb.deleteDoc(fb.doc(fb.db, "notas_internas", n.id)); pintarNotas(); }); d.appendChild(x); } return d; }) : [h("div", null, "Nenhuma nota ainda.")]));
  };
  fN.addEventListener("submit", async (e) => { e.preventDefault(); const t = tN.value.trim(); if (!t) return; bS.disabled = true; try { await fb.addDoc(fb.collection(fb.db, "notas_internas"), { alvo: uid, texto: t, autorId: C.eu.uid, autorNome: C.nome.slice(0, 80), em: fb.serverTimestamp() }); tN.value = ""; await registrar("nota_interna", uid, t.slice(0, 120)); toast("Nota salva"); pintarNotas(); } catch (err) { toast("Não foi possível: " + (err.code || err.message)); } finally { bS.disabled = false; } });
  bN.append(fN, lN); pag.resumo.appendChild(bN); pintarNotas();

  // HISTÓRICO: tudo da equipe com esta conta, do mais novo para o mais antigo
  const ST_DEN = { nova: "nova", em_analise: "em análise", resolvida: "resolvida", descartada: "descartada" }, ST_CH = { aberto: "esperando", respondido: "respondido", fechado: "encerrado" };
  const hist = [...(sancao?.historico || []).map((x) => ({ k: "punicao", q: Date.parse(x.em), t: `${x.tipo === "removida" ? "Restrição removida" : x.tipo === "banimento" ? "Conta banida" : "Conta suspensa"}${x.ate ? " até " + new Date(x.ate).toLocaleDateString("pt-BR") : ""}`, s: x.motivo, p: `por ${x.por || "equipe"}` })),
    ...denContra.map((d) => ({ k: "denuncia", q: ms(d.criadoEm), t: `Denúncia: ${MOTIVOS_DEN[d.motivo] || d.motivo}`, s: d.trecho || d.detalhe, p: ST_DEN[d.status] || d.status })),
    ...avisos.map((x) => ({ k: "aviso", q: ms(x.em), t: `Aviso: ${x.titulo}`, s: x.texto, p: x.lidoEm ? `lido em ${data(x.lidoEm)}` : "ainda não lido" })),
    ...chamados.map((c) => ({ k: "chamado", q: ms(c.criadoEm), t: `${c.abertoPor ? "Conversa aberta pela equipe" : "Chamado"}: ${c.assunto}`, p: ST_CH[c.status] || c.status, ir: () => { document.querySelector(".ad-gaveta-fundo")?.click(); C.abrirChamado?.(D.suporte.find((x) => x.id === c.id) || c); } }))].sort((x, y) => y.q - x.q);
  const gH = grupo("historico"), lH = h("div", "ad-ft"); let tipoH = "", ate = 15;
  const pintarH = () => {
    const l = hist.filter((x) => !tipoH || x.k === tipoH);
    lH.replaceChildren(...(l.length ? l.slice(0, ate).map((x) => {
      const d = h("article"); d.append(h("time", null, x.q ? new Date(x.q).toLocaleDateString("pt-BR") : ""), h("b", null, x.t)); if (x.s) { const q = h("p", null, x.s); q.addEventListener("click", () => q.classList.toggle("todo")); d.append(q); } d.append(h("small", null, x.p));
      if (x.ir) { d.classList.add("clicavel"); d.tabIndex = 0; d.addEventListener("click", x.ir); d.addEventListener("keydown", (e) => { if (e.key === "Enter") x.ir(); }); } return d;
    }) : [h("p", "ad-fnota", "Nada por aqui.")]));
    if (l.length > ate) { const b = h("button", "ad-bt", "Ver mais"); b.type = "button"; b.addEventListener("click", () => { ate += 20; pintarH(); }); lH.append(b); }
  };
  const ops = [["", "Tudo"], ["punicao", "Punições"], ["denuncia", "Denúncias"], ["aviso", "Avisos"], ["chamado", "Chamados"]].filter(([k]) => !k || hist.some((x) => x.k === k));
  if (ops.length > 2) { const f = h("div", "ad-chips ad-filtros"); ops.forEach(([k, t]) => { const b = h("button", "ad-chip", t); b.type = "button"; b.setAttribute("aria-pressed", String(k === tipoH)); b.addEventListener("click", () => { tipoH = k; ate = 15; f.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); pintarH(); }); f.append(b); }); gH.append(f); }
  gH.append(lH); pintarH();
}

// ---------- contas ligadas e punição por má-fé ----------
// Contas ligadas: outras contas com o mesmo WhatsApp ou CNPJ nos negócios, o mesmo telefone no cadastro ou o mesmo
// nome legal no pedido de verificação. Devolve Map(uid → Set de motivos).
export async function contasLigadas(uid, p, negocios = []) {
  const { fb } = C;
  const res = new Map();
  const marcar = (outro, motivo) => { if (!outro || outro === uid) return; if (!res.has(outro)) res.set(outro, new Set()); res.get(outro).add(motivo); };
  const digitos = (v) => String(v || "").replace(/\D/g, "");
  const consultas = [];
  for (const w of new Set(negocios.map((n) => n.whatsapp).filter(Boolean))) consultas.push(fb.getDocs(fb.query(fb.collection(fb.db, "negocios"), fb.where("whatsapp", "==", w), fb.limit(20))).then((s) => s.docs.forEach((d) => marcar(d.data().donoId, `mesmo WhatsApp ${w}`))).catch(() => {}));
  for (const c of new Set(negocios.map((n) => n.cnpj).filter(Boolean))) consultas.push(fb.getDocs(fb.query(fb.collection(fb.db, "negocios"), fb.where("cnpj", "==", c), fb.limit(20))).then((s) => s.docs.forEach((d) => marcar(d.data().donoId, "mesmo CNPJ"))).catch(() => {}));
  consultas.push(fb.getDoc(fb.doc(fb.db, "verificacoes", uid)).then(async (v) => {
    const nome = v.exists() ? String(v.data().nomeLegal || "").trim() : "";
    if (!nome) return;
    const s = await fb.getDocs(fb.query(fb.collection(fb.db, "verificacoes"), fb.where("nomeLegal", "==", nome), fb.limit(20)));
    s.docs.forEach((d) => marcar(d.id, "mesmo nome no documento"));
  }).catch(() => {}));
  await Promise.all(consultas);
  const tel = digitos(p?.telefone);
  if (tel.length >= 10) D.pessoas.forEach((q, outro) => { if (digitos(q.telefone) === tel) marcar(outro, "mesmo telefone"); });
  return res;
}

// Má-fé para anunciar (contas duplicadas para burlar o limite do perfil grátis, verificação com documento de outra pessoa,
// perfil falso). Punição em níveis, aplicada também às contas ligadas escolhidas:
//   1ª vez: todos os perfis de negócio saem do ar, fica 30 dias sem poder anunciar e perde o selo (verifica de novo depois);
//   reincidência: proibido de anunciar sem prazo e conta suspensa por 30 dias;
//   documento falso, golpe ou 3ª vez: conta banida.
export const NIVEIS_MA_FE = {
  1: "1ª vez: perfis fora do ar, 30 dias sem anunciar e sem o selo",
  2: "Reincidência: proibido de anunciar sem prazo + conta suspensa 30 dias",
  3: "Grave (documento falso, golpe ou 3ª vez): conta banida"
};
const TIPOS_ANUNCIO = ["servicos", "delivery", "lojinha", "imoveis", "saude", "automotivo"];
const MARCA_MA_FE = "Má-fé ao anunciar";
async function nivelSugerido(uid) {
  const { fb } = C;
  const s = D.sancoes.get(uid);
  if ((s?.historico || []).some((x) => String(x.motivo || "").startsWith(MARCA_MA_FE))) return 3;
  const bans = await Promise.all(TIPOS_ANUNCIO.map((t) => fb.getDoc(fb.doc(fb.db, "programa_banidos", `${uid}_${t}`)).then((d) => (d.exists() ? d.data() : null)).catch(() => null)));
  return bans.some((b) => String(b?.motivo || "").startsWith(MARCA_MA_FE)) ? 2 : 1;
}
export async function punirMaFe(uid, ligadas = new Map()) {
  const { fb } = C;
  const p = D.pessoas.get(uid) || {};
  const sug = await nivelSugerido(uid);
  const campos = [
    { nome: "nivel", rotulo: `Nível (sugerido: ${sug}, pelo histórico)`, tipo: "select", valor: String(sug), opcoes: Object.entries(NIVEIS_MA_FE) },
    { nome: "motivo", rotulo: "O que aconteceu (a pessoa vê)", tipo: "textarea", max: 240, obrigatorio: true, valor: "Usou mais de uma conta para ter perfis grátis além do permitido." }
  ];
  if (ligadas.size) campos.push({ nome: "ligadas", rotulo: `Aplicar também às ${ligadas.size} conta(s) ligada(s)?`, tipo: "select", valor: "nao", opcoes: [["nao", "Não, só esta conta"], ["sim", "Sim, a todas as contas ligadas"]] });
  const v = await modal({ titulo: "Punir má-fé ao anunciar", texto: `${p.nome || "A pessoa"} recebe um aviso grave com o motivo e pode contestar pelo Suporte. Use só com prova (contas ligadas, documento, denúncias).`, campos, botao: "Aplicar punição", perigo: true });
  if (!v) return false;
  if (v.motivo.trim().length < 5) { toast("Escreva o que aconteceu."); return false; }
  const nivel = Number(v.nivel) || 1;
  const alvos = [uid, ...(v.ligadas === "sim" ? [...ligadas.keys()] : [])];
  // O servidor aplica tudo (programas, esconder, selo, suspensão/banimento), avisa e registra.
  await fnMod("maFe", { uid, nivel, motivo: v.motivo.trim(), ligadas: alvos.slice(1) });
  toast(`Punição aplicada a ${alvos.length} conta(s)`);
  return true;
}

// ---------- banimento de um programa (um tipo de negócio ou a Comunidade) ----------
// programa_banidos/{uid}_{tipo}: a pessoa não cria mais perfil daquele tipo (nem anúncio na Comunidade) até `ate`.
// O que ela já tem no programa é escondido pela equipe (o dono não consegue mostrar de novo).
export const PROGRAMAS = { comunidade: "Comunidade", saude: "Saúde", servicos: "Freelances", delivery: "Delivery", lojinha: "Lojinha", imoveis: "Imóveis", automotivo: "Automotivo" };
export async function banirPrograma(uid, tipoInicial = "comunidade", motivoInicial = "") {
  const { fb } = C;
  const p = D.pessoas.get(uid) || {};
  const v = await modal({ titulo: "Banir de um programa", texto: `${p.nome || "A pessoa"} não poderá mais anunciar no programa escolhido e o que tem nele sai do ar. A conta continua funcionando (para tudo, use Suspender ou Banir).`, campos: [
    { nome: "tipo", rotulo: "Programa", tipo: "select", valor: tipoInicial, opcoes: Object.entries(PROGRAMAS) },
    { nome: "dias", rotulo: "Por quanto tempo", tipo: "select", valor: "0", opcoes: [["7", "7 dias"], ["30", "30 dias"], ["90", "90 dias"], ["0", "Sem prazo"]] },
    { nome: "motivo", rotulo: "Motivo (a pessoa vê)", tipo: "textarea", max: 300, obrigatorio: true, valor: motivoInicial || (tipoInicial === "comunidade" ? "Venda ou cobrança na Comunidade, o que é proibido." : "") }
  ], botao: "Banir do programa", perigo: true });
  if (!v) return false;
  if (v.motivo.length < 3) { toast("Escreva o motivo."); return false; }
  // O servidor grava o banimento, esconde o que a pessoa tem no programa, avisa e registra.
  await fnMod("banirPrograma", { uid, tipo: v.tipo, dias: Number(v.dias) || 0, motivo: v.motivo.slice(0, 300) });
  toast(`Banido(a) de ${PROGRAMAS[v.tipo]}`);
  return true;
}

// ---------- equipe: papéis, quem assumiu cada item, quem está vendo ----------
// Papel vem do documento admins/{uid} (campo "papel"); sem campo = sem poderes extras (como suporte).
// As regras do Firestore garantem as permissões; aqui o painel só esconde o que não vale.
export const PAPEIS = { dono: "Dono", moderacao: "Moderação", suporte: "Suporte", comercial: "Comercial" };
export const DESC_PAPEIS = { dono: "Acesso total: planos, receita, negociações e registro de ações", moderacao: "Denúncias, publicações, selos, suspensões e comunicados", suporte: "Chamados de suporte e avisos", comercial: "Propostas de sócios e parcerias" };
// "dono": planos (pagamentos, negociações e parcerias pelos planos), receita e registro de ações.
export function pode(acao) {
  const p = C.papel || "suporte";
  if (acao === "dono") return p === "dono";
  if (acao === "moderar") return p === "dono" || p === "moderacao";
  if (acao === "comercial") return p === "dono" || p === "comercial";
  return true;
}
export const semPermissao = () => toast(`Seu papel (${PAPEIS[C.papel] || C.papel}) não permite esta ação.`);
export const nomeEquipe = (uid) => uid === "mercadopago" ? "Mercado Pago (automático)" : D.admins.find((a) => a.id === uid)?.nome || D.pessoas.get(uid)?.nome || "Equipe";
export const vendoAgora = (item) => [...C.presenca.entries()].filter(([uid, p]) => uid !== C.eu.uid && item && p.item === item && C.online(uid)).map(([uid, p]) => p.nome || nomeEquipe(uid));
export const marcarItem = (item, nome) => C.marcarItem?.(item, nome);

// Selo "Com fulano" / "Com você" / "Sem responsável".
export function seloResp(o) {
  if (!o?.responsavel) return selo("Sem responsável", "neutro");
  const meu = o.responsavel === C.eu.uid;
  return selo(meu ? "Com você" : `Com ${o.responsavelNome || nomeEquipe(o.responsavel)}`, meu ? "info" : "atencao");
}
// Antes de agir: avisa se outra pessoa assumiu o item ou está com ele aberto agora.
export async function confirmarItem(o, item) {
  const outros = vendoAgora(item);
  const dono = o?.responsavel && o.responsavel !== C.eu.uid ? (o.responsavelNome || nomeEquipe(o.responsavel)) : "";
  if (!dono && !outros.length) return true;
  const msg = [dono && `${dono} assumiu este item.`, outros.length && `${outros.join(", ")} ${outros.length > 1 ? "estão" : "está"} com ele aberto agora.`].filter(Boolean).join(" ");
  return confirmarHF({ titulo: "Continuar mesmo assim?", texto: `${msg}\n\nPara não fazerem o mesmo trabalho, combine no chat da equipe.`, ok: "Continuar", icone: "pessoa", cor: "normal" });
}
// Botões Assumir / Liberar / Passar para...
// membros (opcional): só essas pessoas da equipe podem receber o item (ex.: só os donos nos planos).
// gravar (opcional): grava pelo servidor (ex.: planos) e devolve o nome; o servidor também faz o registro.
export function controlesResp(colecao, o, { permitido = true, aoMudar, membros = null, gravar = null } = {}) {
  const w = h("div", "ad-resp");
  if (!permitido) return w; // quem não pode agir vê só o selo "Com fulano"
  const salvar = async (uid) => {
    if (!permitido) { semPermissao(); return; }
    const { fb } = C; let nome = uid ? nomeEquipe(uid) : null;
    if (gravar) nome = (await gravar(uid || null)) ?? nome;
    else await fb.updateDoc(fb.doc(fb.db, colecao, o.id), { responsavel: uid || null, responsavelNome: nome, assumidoEm: fb.serverTimestamp() });
    Object.assign(o, { responsavel: uid || null, responsavelNome: nome, assumidoEm: { toMillis: () => agora() } });
    if (!gravar) await registrar(uid ? (uid === C.eu.uid ? "assumiu" : "passou") : "liberou", `${colecao}:${o.id}`, nome || "");
    toast(uid ? (uid === C.eu.uid ? "Agora está com você" : `Passado para ${nome}`) : "Liberado para a equipe");
    aoMudar?.();
  };
  const bt = (t, cls, fn) => { const b = h("button", "ad-bt mini " + cls, t); b.type = "button"; b.addEventListener("click", async (e) => { e.stopPropagation(); b.disabled = true; try { await fn(); } catch (err) { console.error(err); toast(err?.hf ? err.message : "Não foi possível: " + (err.code || err.message)); } finally { b.disabled = false; } }); return b; };
  if (!o.responsavel) w.appendChild(bt("Assumir", "pri", () => salvar(C.eu.uid)));
  else if (o.responsavel === C.eu.uid) w.appendChild(bt("Liberar", "", () => salvar(null)));
  else w.appendChild(bt("Assumir no lugar", "", async () => { if (await confirmarHF({ titulo: "Assumir no lugar?", texto: `${o.responsavelNome || nomeEquipe(o.responsavel)} está com este item. Se você assumir, ele passa para você.`, ok: "Assumir", icone: "pessoa", cor: "normal" })) await salvar(C.eu.uid); }));
  const outros = (membros || D.admins).filter((a) => a.id !== o.responsavel);
  if (outros.length) {
    const sel = document.createElement("select"); sel.className = "ad-sel-mini"; sel.setAttribute("aria-label", "Passar para alguém da equipe");
    // Quem está "Fora do turno" não recebe item passado; "Em pausa" aparece marcado.
    sel.append(new Option("Passar para…", ""), ...outros.map((a) => {
      const st = a.id === C.eu.uid ? null : C.statusDe?.(a.id);
      const op = new Option(a.id === C.eu.uid ? "Mim" : `${a.nome || nomeEquipe(a.id)}${st === "pausa" ? " · em pausa" : st === "fora" ? " · fora do turno" : ""}`, a.id);
      op.disabled = st === "fora"; return op;
    }));
    sel.addEventListener("click", (e) => e.stopPropagation());
    sel.addEventListener("change", async () => { const v = sel.value; sel.value = ""; if (v) { try { await salvar(v); } catch (err) { toast("Não foi possível: " + (err.code || err.message)); } } });
    w.appendChild(sel);
  }
  return w;
}
// Tempo de espera ("há 5 h"), com cor quando passa do prazo.
export function espera(t, horasAlerta = 24) {
  const v = ms(t); if (!v) return h("span");
  const hrs = (agora() - v) / 36e5;
  return h("span", "ad-espera" + (hrs >= horasAlerta ? " atrasado" : hrs >= horasAlerta / 2 ? " atencao" : ""), `esperando ${relativo(v).replace(/^há /, "há ")}`);
}

// ---------- tarefas da equipe ----------
export const PRIORIDADES = { urgente: "Urgente", alta: "Alta", normal: "Normal", baixa: "Baixa" };
export async function editarTarefa(pre = {}, existente = null) {
  const hoje = new Date(); const iso = (d) => d ? new Date(ms(d)).toISOString().slice(0, 10) : "";
  const v = await modal({ titulo: existente ? "Editar tarefa" : "Nova tarefa", texto: pre.ligacaoNome ? `Sobre: ${pre.ligacaoNome}` : "", campos: [
    { nome: "titulo", rotulo: "O que precisa ser feito", max: 140, obrigatorio: true, valor: existente?.titulo || pre.titulo || "" },
    { nome: "descricao", rotulo: "Detalhes (opcional)", tipo: "textarea", max: 2000, valor: existente?.descricao || pre.descricao || "" },
    { nome: "responsavel", rotulo: "Quem vai fazer", tipo: "select", opcoes: [["", "Ninguém ainda"], ...D.admins.map((a) => [a.id, a.id === C.eu.uid ? `Eu (${a.nome || "você"})` : (a.nome || nomeEquipe(a.id))])], valor: existente ? (existente.responsavel || "") : (pre.responsavel ?? C.eu.uid) },
    { nome: "prioridade", rotulo: "Prioridade", tipo: "select", opcoes: Object.entries(PRIORIDADES), valor: existente?.prioridade || pre.prioridade || "normal" },
    { nome: "prazo", rotulo: "Prazo (opcional)", tipo: "date", valor: existente ? iso(existente.prazo) : "" }
  ], botao: existente ? "Salvar" : "Criar tarefa" });
  if (!v) return false;
  const { fb } = C;
  const prazo = v.prazo ? fb.Timestamp.fromDate(new Date(v.prazo + "T23:59:00")) : null;
  const dados = { titulo: v.titulo, descricao: v.descricao || null, prioridade: v.prioridade, responsavel: v.responsavel || null, responsavelNome: v.responsavel ? nomeEquipe(v.responsavel) : null, prazo, atualizadoEm: fb.serverTimestamp() };
  if (existente) {
    await fb.updateDoc(fb.doc(fb.db, "equipe_tarefas", existente.id), dados);
    await registrar("tarefa_editar", "", v.titulo);
  } else {
    await fb.addDoc(fb.collection(fb.db, "equipe_tarefas"), { ...dados, status: "a_fazer", ligacao: pre.ligacao || null, ligacaoNome: pre.ligacaoNome || null, criadoPor: C.eu.uid, criadoPorNome: C.nome.slice(0, 80), criadoEm: fb.serverTimestamp() });
    await registrar("tarefa_nova", "", `${v.titulo}${v.responsavel ? " → " + nomeEquipe(v.responsavel) : ""}`);
  }
  toast(existente ? "Tarefa atualizada" : "Tarefa criada"); void hoje;
  return true;
}
export async function moverTarefa(t, status) {
  const { fb } = C;
  const extra = status === "feito" ? { concluidaEm: fb.serverTimestamp() } : { concluidaEm: null };
  const dados = { status, atualizadoEm: fb.serverTimestamp(), ...extra };
  if (status === "fazendo" && !t.responsavel) Object.assign(dados, { responsavel: C.eu.uid, responsavelNome: nomeEquipe(C.eu.uid) });
  await fb.updateDoc(fb.doc(fb.db, "equipe_tarefas", t.id), dados);
  await registrar("tarefa_" + status, "", t.titulo);
}

// ---------- Apagar conta (só donos; Cloud Function apagarConta, precisa do plano Blaze) ----------
let fnsConta = null;
async function chamarApagarConta(dados) {
  fnsConta ||= import("https://www.gstatic.com/firebasejs/10.12.2/firebase-functions.js").then((m) => {
    const f = m.getFunctions(window.firebaseApp, "southamerica-east1");
    if (window.__hfFuncoesEmulador) m.connectFunctionsEmulator(f, "127.0.0.1", window.__hfFuncoesEmulador); // só nos testes
    return { m, f };
  });
  const { m, f } = await fnsConta;
  return (await m.httpsCallable(f, "apagarConta", { timeout: 320000 })(dados)).data;
}
// Contas apagadas pela metade (direto no banco ou só o login): o perfil continua aparecendo e o @ fica ocupado.
// O servidor acha e confere cada uma de novo antes de apagar (functions/sobras.js).
export async function limparContasApagadas(b) {
  const rotulo = b.textContent, plural = (n, um, mais) => `${n} ${n === 1 ? um : mais}`;
  try {
    b.textContent = "Procurando…";
    const { contas = [], presos = [] } = await chamarApagarConta({ acao: "sobras" });
    b.textContent = rotulo;
    if (!contas.length && !presos.length) { toast("Nada sobrou: todas as contas estão completas."); return false; }
    const arroba = (l) => l.map((n) => "@" + n).join(" ");
    const op = (c) => ["c:" + c.uid, [c.nome || c.email || (c.nicks.length ? "" : "Conta sem nome"), arroba(c.nicks)].filter(Boolean).join(" · ")];
    const sobras = contas.filter((c) => c.tipo === "sobra"), comLogin = contas.filter((c) => c.tipo !== "sobra");
    const campos = [];
    if (sobras.length) campos.push({ nome: "sobras", tipo: "multi", rotulo: `Sem login (${sobras.length})`, opcoes: sobras.map(op), valor: sobras.map((c) => "c:" + c.uid) });
    if (comLogin.length) campos.push({ nome: "comLogin", tipo: "multi", rotulo: `Sem cadastro, mas o login ainda existe (${comLogin.length})`, opcoes: comLogin.map(op), valor: [] });
    if (presos.length) campos.push({ nome: "presos", tipo: "multi", rotulo: `@ antigo preso (${presos.length}): só o @ é liberado`, opcoes: presos.map((x) => ["n:" + x.nick, `@${x.nick} · ${x.nome || "sem nome"}`]), valor: [] });
    const r = await modal({ titulo: "Contas apagadas pela metade", texto: "O que estiver marcado some de vez (perfil, publicações, negócios, fotos) e o @ fica livre. Não dá para desfazer.", campos, botao: "Apagar marcadas", perigo: true });
    if (!r) return false;
    const marc = [...(r.sobras || []), ...(r.comLogin || []), ...(r.presos || [])];
    const uids = marc.filter((x) => x.startsWith("c:")).map((x) => x.slice(2)), nicks = marc.filter((x) => x.startsWith("n:")).map((x) => x.slice(2));
    if (!marc.length) { toast("Nenhuma marcada: nada foi apagado."); return false; }
    const t = { apagadas: 0, liberados: 0, puladas: 0, falhas: 0 }, pedidos = [];
    for (let i = 0; i < uids.length; i += 5) pedidos.push({ uids: uids.slice(i, i + 5) });
    for (let i = 0; i < nicks.length; i += 50) pedidos.push({ nicks: nicks.slice(i, i + 50) });
    for (const p of pedidos) {
      b.textContent = `Apagando… ${t.apagadas} de ${uids.length}`;
      const x = await chamarApagarConta({ acao: "limparSobras", ...p }); for (const k in t) t[k] += x[k] || 0;
      (p.uids || []).forEach((u) => D.pessoas.delete(u));
    }
    toast([`${plural(t.apagadas, "conta apagada", "contas apagadas")}, ${plural(t.liberados, "@ liberado", "@ liberados")}.`, t.falhas ? `${t.falhas} não deram certo: tente de novo.` : "", t.puladas ? `${t.puladas} não eram mais sobras.` : ""].filter(Boolean).join(" "));
    try { C.recarregar(false); } catch {}
  } catch (e) {
    // "Conta inválida" = a função no ar ainda é a de antes, que não conhece esta ação.
    const velha = ["functions/not-found", "functions/unavailable", "functions/internal"].includes(e?.code) || /Conta inválida/.test(e?.message || "");
    toast(velha ? "Falta publicar a função apagarConta (ou o servidor não respondeu)." : (e?.message || "Não foi possível agora."));
  } finally { b.textContent = rotulo; }
  return false;
}
async function apagarContaPeloPainel(uid, p) {
  const nome = p.nome || p.email || uid;
  const semEmail = p.emailConfirmado === false;
  if (!(await confirmarHF({ titulo: `Apagar a conta de ${nome}?`, texto: `${semEmail ? "Esta conta não confirmou o e-mail. " : ""}Some para sempre: login, perfil, publicações, flashes, comentários, estrelas, seguidores, negócios, anúncios, Comunidade, as mensagens que a pessoa mandou e os arquivos. Avaliações e reclamações ficam, sem nome ("Ex-usuário"). Não dá para desfazer.`, ok: "Continuar", icone: "lixo" }))) return false;
  const r = await modal({ titulo: "Confirmar exclusão", texto: `Conta: ${nome}`, perigo: true, botao: "Apagar de vez", campos: [
    { nome: "motivo", rotulo: "Motivo (fica no registro de ações)", valor: semEmail ? "Conta sem e-mail confirmado" : "", max: 200 },
    { nome: "conf", rotulo: "Para confirmar, digite APAGAR", obrigatorio: true, dica: "APAGAR", max: 10 }
  ] });
  if (!r) return false;
  if (String(r.conf || "").trim().toUpperCase() !== "APAGAR") { toast("Exclusão cancelada: digite APAGAR para confirmar."); return false; }
  toast("Apagando a conta… pode levar alguns segundos.");
  try {
    await chamarApagarConta({ uid, motivo: String(r.motivo || "").slice(0, 200) });
    D.pessoas.delete(uid);
    toast(`Conta de ${nome} apagada.`);
    document.querySelector(".ad-gaveta-fundo")?.remove(); document.querySelector(".ad-gaveta")?.remove();
    try { C.recarregar(false); } catch {}
    return false;
  } catch (e) {
    const semServidor = ["functions/not-found", "functions/unavailable", "functions/internal"].includes(e?.code);
    await confirmarHF({ titulo: semServidor ? "Falta ligar o servidor" : "Não foi possível apagar", texto: semServidor ? "Apagar uma conta precisa das Cloud Functions (plano Blaze): só o servidor consegue apagar o login da pessoa. Passo a passo: _regras/SERVIDOR-LEIA-ME.md (função apagarConta). Enquanto isso, a conta sem e-mail confirmado já não consegue entrar na plataforma." : (e?.message || e?.code || "Erro desconhecido."), ok: "Entendi", soOk: true, icone: "alerta", cor: "normal" });
    return false;
  }
}
