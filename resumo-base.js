// =====================================================
// Resumo do painel (Estatísticas, Relatórios e Receita). Sem dependências: a função "resumoPainel" monta de tempos em
// tempos e guarda pronto (painel_resumo/{lugar}); o painel lê UM documento por lugar, com 100 ou com 10 milhões de contas.
// Sem a função publicada, o próprio painel monta com este mesmo código, lendo tudo em páginas.
// Lugares: "br", "uf_SC", "cid_Florianópolis/SC" (e, só quando pedido, "bai_<cidade>|<bairro>").
// De cada lugar: t total · d novos por dia · a pessoas pelo dia do último acesso · i por idade · don com negócio ·
// oc online oculto. sd, sa, si = sem data. Só no "br": s séries por dia do resto da plataforma, notas e rec (receita).
// =====================================================
export const TIPOS_RESUMO = ["servicos", "delivery", "lojinha", "imoveis", "saude", "automotivo"];
const DIA = 864e5;
const msDe = (t) => (t?.toMillis ? t.toMillis() : typeof t === "number" ? t : 0);
export const diaBR = (t) => new Date(t - 3 * 36e5).toISOString().slice(0, 10); // dia em Brasília
const mais = (o, k, n = 1) => { o[k] = (o[k] || 0) + n; };
const grupo = () => ({ t: 0, d: {}, sd: 0, a: {}, sa: 0, i: {}, si: 0, don: 0, oc: 0 });

export function idadeEm(nasc, hoje) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(nasc || "")) return null;
  const i = Number(hoje.slice(0, 4)) - Number(nasc.slice(0, 4)) - (hoje.slice(5) < nasc.slice(5) ? 1 : 0);
  return i >= 0 && i <= 120 ? i : null;
}
// Conta antiga com a cidade em texto ("Florianópolis/SC"). A página passa uma conversão melhor (endereco.js).
export function localSimples(p) {
  const t = String(p.cidade || p.cidadeNome || "").trim().slice(0, 80);
  if (!t) return null;
  if (/^[A-Z]{2}$/.test(p.uf || "")) return { uf: p.uf, cidade: t.replace(/\s*\/\s*[A-Za-z]{2}$/, "") };
  const m = t.match(/^(.*?)\s*\/\s*([A-Za-z]{2})$/);
  return m ? { uf: m[2].toUpperCase(), cidade: m[1] } : { uf: "", cidade: t };
}
const rotulo = (l) => (l?.cidade ? (l.uf ? `${l.cidade}/${l.uf}` : `${l.cidade} (sem estado)`) : "");
const primeiros = (o, n) => Object.fromEntries(Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n));

// Uma pessoa dentro de um grupo.
function somarPessoa(g, p, hoje, temNegocio) {
  g.t++;
  const c = msDe(p.criadoEm), a = msDe(p.ultimoAcesso), i = idadeEm(p.dataNascimento, hoje);
  if (c) mais(g.d, diaBR(c)); else g.sd++;
  if (a) mais(g.a, diaBR(a)); else g.sa++;
  if (i != null) mais(g.i, i); else g.si++;
  if (temNegocio) g.don++;
  if (p.privacidade?.mostrarOnline === false) g.oc++;
}
// Perfil público + conta: as duas leituras vêm em ordem de id e andam juntas (não guarda ninguém na memória).
async function* juntar(perfis, contas) {
  const A = perfis[Symbol.asyncIterator](), B = contas[Symbol.asyncIterator]();
  let a = await A.next(), b = await B.next();
  while (!a.done || !b.done) {
    if (b.done || (!a.done && a.value.id < b.value.id)) { yield a.value; a = await A.next(); }
    else if (a.done || b.value.id < a.value.id) { yield { ...b.value, ultimoAcesso: undefined }; b = await B.next(); }
    else { yield { ...a.value, ...b.value, ultimoAcesso: a.value.ultimoAcesso }; a = await A.next(); b = await B.next(); }
  }
}
export function somarPessoas(lista, hoje, donos) { const g = grupo(); for (const p of lista) somarPessoa(g, p, hoje, donos.has(p.id)); return g; }

// Receita (em centavos): Pix e cartão confirmados + negociações antigas, aprovadas antes da cobrança pelo Help Floripa.
// d recebido por dia · nd pagamentos por dia · plano recebido por plano · ativos assinantes por plano · recorrente por mês.
export function novaReceita({ nivelPlano, PLANOS, agora = Date.now() }) {
  const r = { d: {}, nd: {}, plano: {}, n: 0, ativos: {}, teste: 0, vencem: 0, recorrente: 0 }, pagaram = new Set();
  const entrou = (t, valor, plano, uid) => {
    const v = msDe(t), c = Math.round((Number(valor) || 0) * 100); if (!v) return;
    const dia = diaBR(v); mais(r.d, dia, c); mais(r.nd, dia); mais(r.plano, plano || "pro", c); r.n++; pagaram.add(uid);
  };
  return {
    pedido: (p) => { if (p.status === "pago") entrou(p.decididoEm, p.valor, p.plano, p.uid); },
    negociacao: (n) => { if (n.status === "aprovado" && Number(n.valorAcordado) > 0 && !n.pedidoId) entrou(n.decididoEm, n.valorAcordado, n.planoConcedido || n.plano, n.uid || n.id); },
    plano: (p) => {
      if (!(nivelPlano(p) > 0)) return;
      mais(r.ativos, p.plano); if (p.teste) r.teste++; if (msDe(p.ate) < agora + 7 * DIA) r.vencem++;
      if (!p.negociacaoId && !p.teste) r.recorrente += Math.round((PLANOS[p.plano]?.preco || 0) * 100);
    },
    fim: () => ({ ...r, pagantes: pagaram.size })
  };
}

// ler(colecao, campos) devolve os documentos { id, ...dados } em ordem de id, um a um (iterador assíncrono).
// nivelPlano e PLANOS vêm do planos-base.js. opc: { bairros: um grupo por bairro também, local(p) }
export async function montarResumo(ler, { nivelPlano, PLANOS, agora = Date.now(), bairros = false, local = localSimples, andamento = () => {} }) {
  const hoje = diaBR(agora), R = new Map(), s = {}, notas = [0, 0, 0, 0, 0];
  let lidos = 0;
  const conta = (n = 1) => { lidos += n; if (lidos % 500 === 0) andamento(lidos); };
  const serie = (k, t, n = 1) => { const v = msDe(t) || (typeof t === "string" ? Date.parse(t) : 0); if (v) mais((s[k] ||= {}), diaBR(v), n); };
  const g = (id) => { let x = R.get(id); if (!x) R.set(id, (x = grupo())); return x; };

  // Escondidos pela equipe ou pela pessoa: o item vira um esqueleto e as datas ficam em guardados/.
  const item = (col, d) => (col === "negocios" ? serie("neg_" + d.tipo, d.criadoEm || d.atualizadoEm) : serie(col === "diario" ? "posts" : col, d.criadoEm));
  const donos = new Set();
  await Promise.all([
    (async () => { for await (const n of ler("negocios", ["donoId", "tipo", "criadoEm", "atualizadoEm", "guardado"])) { conta(); if (n.donoId) donos.add(n.donoId); if (n.guardado !== true) item("negocios", n); } })(),
    (async () => { for await (const n of ler("anuncios", ["criadoEm", "guardado"])) { conta(); if (n.guardado !== true) item("anuncios", n); } })(),
    (async () => { for await (const n of ler("diario", ["criadoEm", "guardado"])) { conta(); if (n.guardado !== true) item("diario", n); } })(),
    (async () => { for await (const n of ler("guardados", ["colecao", "dados.criadoEm", "dados.atualizadoEm", "dados.tipo"])) { conta(); if (["negocios", "anuncios", "diario"].includes(n.colecao)) item(n.colecao, n.dados || {}); } })(),
    (async () => { for await (const n of ler("notas", ["n1", "n2", "n3", "n4", "n5"])) { conta(); if (n.id.startsWith("neg_")) for (let i = 0; i < 5; i++) notas[i] += Number(n["n" + (i + 1)]) || 0; } })(),
    (async () => { for await (const q of ler("queixas", ["abertaEm", "resolvidaEm"])) { conta(); serie("queixas", q.abertaEm); serie("queixasRes", q.resolvidaEm); } })(),
    (async () => { for await (const x of ler("denuncias", ["criadoEm", "status", "analisadaEm"])) { conta(); serie("den", x.criadoEm); if (x.status === "resolvida") serie("denRes", x.analisadaEm); } })(),
    (async () => { for await (const c of ler("suporte", ["criadoEm", "status", "atualizadoEm", "primeiraRespostaEm"])) {
      conta(); serie("sup", c.criadoEm); if (c.status === "fechado") serie("supFech", c.atualizadoEm);
      const h = (msDe(c.primeiraRespostaEm) - msDe(c.criadoEm)) / 36e5; if (msDe(c.criadoEm) && h > 0) { serie("respHoras", c.criadoEm, h); serie("respN", c.criadoEm); }
    } })(),
    (async () => { for await (const p of ler("parcerias", ["criadoEm"])) { conta(); serie("parc", p.criadoEm); } })(),
    (async () => { for await (const x of ler("sancoes", ["historico"])) { conta(); for (const it of x.historico || []) if (it?.tipo !== "removida") serie("sanc", it?.em); } })()
  ]);

  const din = novaReceita({ nivelPlano, PLANOS, agora });
  for await (const p of ler("planos_pedidos", ["status", "decididoEm", "valor", "plano", "uid"])) { conta(); din.pedido(p); }
  for await (const n of ler("planos_negociacoes", ["status", "valorAcordado", "pedidoId", "decididoEm", "planoConcedido", "plano", "uid"])) { conta(); din.negociacao(n); }
  for await (const p of ler("planos", ["plano", "ate", "teste", "negociacaoId"])) { conta(); din.plano(p); }
  const rec = din.fim();

  const br = Object.assign(g("br"), { uf: {}, cid: {}, bai: {}, semUf: 0, semCid: 0, semBai: 0 });
  const campos = ["criadoEm", "cidade", "uf"];
  for await (const p of juntar(ler("perfis_publicos", [...campos, "ultimoAcesso"]), ler("usuarios", [...campos, "cidadeNome", "endereco.bairro", "dataNascimento", "privacidade.mostrarOnline"]))) {
    conta();
    const l = await local(p), cid = rotulo(l), uf = l?.uf || "", bai = String(p.endereco?.bairro || "").trim().slice(0, 60), neg = donos.has(p.id);
    const onde = ["br"]; if (uf) onde.push("uf_" + uf); if (cid) onde.push("cid_" + cid); if (bairros && bai && cid) onde.push(`bai_${cid}|${bai}`);
    for (const id of onde) somarPessoa(g(id), p, hoje, neg);
    if (uf) mais(br.uf, uf); else br.semUf++;
    if (cid) mais(br.cid, cid); else br.semCid++;
    if (uf && cid) mais((g("uf_" + uf).cid ||= {}), cid);
    if (cid) { const c = g("cid_" + cid); if (bai) mais((c.bai ||= {}), bai); else c.semBai = (c.semBai || 0) + 1; }
    if (!bai) br.semBai++;
  }
  // Bairros do estado e do Brasil: os maiores, com a cidade ("Centro" existe em toda cidade).
  for (const [id, c] of R) if (id.startsWith("cid_")) {
    c.bai = primeiros(c.bai || {}, 3000); const cid = id.slice(4), uf = cid.match(/\/([A-Z]{2})$/)?.[1];
    for (const [b, n] of Object.entries(primeiros(c.bai, 100))) { const k = `${b} · ${cid.replace(/\/[A-Z]{2}$/, "")}`; mais(br.bai, k, n); if (uf) mais((R.get("uf_" + uf).bai ||= {}), k, n); }
  }
  for (const [id, x] of R) if (id === "br" || id.startsWith("uf_")) x.bai = primeiros(x.bai || {}, 200);
  Object.assign(br, { s, notas, rec });
  return { lugares: R, lidos, em: agora };
}
// Cidades de quem entrou entre dois dias (Relatórios): as 5 maiores.
export function cidadesNovas(lugares, de, ate) {
  const l = [];
  for (const [id, x] of lugares) if (id.startsWith("cid_")) { const n = somaDias(x.d, de, ate); if (n) l.push([id.slice(4), n]); }
  return l.sort((a, b) => b[1] - a[1]).slice(0, 5);
}
export const somaDias = (m, de, ate) => { let t = 0; for (const k in m || {}) if (k >= de && k <= ate) t += m[k]; return t; };
