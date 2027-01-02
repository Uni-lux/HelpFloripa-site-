// =====================================================
// Painel: planilhas com listas de verdade (contas, negócios, denúncias, reclamações). Lê em páginas, até o fim, e vai
// dizendo quanto já leu no próprio botão. Lista muito grande sai em mais de um arquivo (o Excel do celular não abre um só).
// =====================================================
import { C, D, ms, data, dataHora, idade, nomeCidade, estado, agora, DIA, toast, pode, juntarPessoa, TIPOS_NEG, MOTIVOS_DEN, MOTIVOS_QX } from "./admin-base.js?v=72";
import { percorrer, lerFirme } from "./admin-resumo.js?v=4";
import { baixarCSV, num } from "./graficos.js?v=10";
import { nivelPlano, nomePlano } from "./planos-base.js?v=18";

const POR_ARQUIVO = 50000;
// Documentos por id (de 30 em 30) ou por um campo com esses valores.
async function porIds(col, ids, campo = "") {
  const { fb } = C, l = [...new Set(ids)].filter(Boolean), r = [];
  await Promise.all(Array.from({ length: Math.ceil(l.length / 30) }, (_, i) => lerFirme(fb.query(fb.collection(fb.db, col), fb.where(campo || fb.documentId(), "in", l.slice(i * 30, i * 30 + 30)))).then((s) => s.docs.forEach((d) => r.push({ ...d.data(), id: d.id })))));
  return r;
}
// Quando a página vem em ordem de id, os vizinhos em outra coleção saem numa leitura só (do primeiro ao último id).
async function daFaixa(col, ids, dono = (x) => x.id) {
  if (!ids.length) return []; const quer = new Set(ids), r = [], o = [...ids].sort();
  for await (const l of percorrer(col, { de: o[0], ate: o.at(-1) + "\uf8ff" })) r.push(...l.filter((x) => quer.has(dono(x)))); return r;
}
async function* consulta(col, filtros, tam = 500) {
  const { fb } = C; let cursor = null;
  for (;;) {
    const s = await lerFirme(fb.query(fb.collection(fb.db, col), ...filtros, ...(cursor ? [fb.startAfter(cursor)] : []), fb.limit(tam)));
    yield s.docs.map((d) => ({ ...d.data(), id: d.id })); if (s.size < tam) return; cursor = s.docs.at(-1);
  }
}
// paginas: iterador de listas; linhas(lista) devolve as linhas prontas (só elas ficam na memória).
async function montar(b, nome, titulo, cabecalho, paginas, linhas, detalhe = "") {
  const rot = b.textContent; let l = [], total = 0, parte = 0;
  const baixar = async (fim) => { parte++; const p = parte > 1 || !fim ? ` (parte ${parte})` : "", dados = l; l = []; await baixarCSV(nome + (p && `-parte-${parte}`), cabecalho, dados, null, { titulo: titulo + p, descricao: `${num(dados.length)} linhas`, filtro: detalhe }); };
  try {
    b.textContent = "Preparando…";
    for await (const pag of paginas) {
      const novas = await linhas(pag); l.push(...novas); total += novas.length; b.textContent = `${num(total)} linhas…`;
      while (l.length >= POR_ARQUIVO) { const resto = l.splice(POR_ARQUIVO); await baixar(false); l = resto; }
    }
    if (l.length || !parte) await baixar(true);
    if (parte > 1) toast(`${parte} arquivos baixados`);
  } finally { b.textContent = rot; }
}

export function planilhaUsuarios(b, filtro = "todos", rotulo = "") {
  const { fb } = C, T = (d) => fb.Timestamp.fromMillis(agora() - d * DIA), em = async function* (l) { for (let i = 0; i < l.length; i += 300) yield l.slice(i, i + 300).map((id) => ({ id })); };
  const fontes = {
    todos: () => percorrer("perfis_publicos"),
    novos: () => consulta("perfis_publicos", [fb.where("criadoEm", ">=", T(7)), fb.orderBy("criadoEm", "desc")]),
    ativos: () => consulta("perfis_publicos", [fb.where("ultimoAcesso", ">=", T(7)), fb.orderBy("ultimoAcesso", "desc")]),
    inativos: () => consulta("perfis_publicos", [fb.where("ultimoAcesso", "<", T(30)), fb.orderBy("ultimoAcesso", "desc")]),
    verificados: () => consulta("perfis_publicos", [fb.where("verificado", "==", true)]),
    desativado: () => consulta("perfis_publicos", [fb.where("desativadaAte", ">", fb.Timestamp.now()), fb.orderBy("desativadaAte", "desc")]),
    semEmail: () => consulta("usuarios", [fb.where("emailConfirmado", "==", false)]),
    plano: () => consulta("planos", [fb.where("ate", ">", T(3)), fb.orderBy("ate")]),
    negocio: async function* () { let ultimo = ""; for await (const l of consulta("negocios", [fb.orderBy("donoId")])) { const u = [...new Set(l.map((n) => n.donoId))].filter((x) => x && x !== ultimo); ultimo = u.at(-1) || ultimo; yield u.map((id) => ({ id })); } },
    exclusao: () => (D.parcial?.exclusoes ? percorrer("exclusoes") : em([...D.exclusoes.keys()])),
    sancao: () => (D.parcial?.sancoes ? percorrer("sancoes") : em([...D.sancoes.values()].filter((x) => x.tipo === "banimento" || ms(x.ate) > agora()).map((x) => x.id)))
  };
  const dePerfis = ["todos", "novos", "ativos", "inativos", "verificados", "desativado"].includes(filtro);
  return montar(b, "usuarios", "Usuários", ["ID", "Nome", "@", "E-mail", "E-mail confirmado", "Telefone", "Cidade", "Idade", "Cadastro", "Último acesso", "Situação", "Verificado", "Plano", "Negócios"], (fontes[filtro] || fontes.todos)(), async (pag) => {
    const ids = pag.map((p) => p.id), perto = (n) => (filtro === "todos" ? daFaixa(n, ids) : porIds(n, ids)), [pub, contas, negs, planos] = await Promise.all([dePerfis ? pag : porIds("perfis_publicos", ids), pode("moderar") ? perto("usuarios") : [], filtro === "todos" ? daFaixa("negocios", ids, (n) => n.donoId) : porIds("negocios", ids, "donoId"), perto("planos"),
      ...["sancoes", "exclusoes"].filter((n) => D.parcial?.[n]).map((n) => perto(n).then((l) => l.forEach((x) => D[n].set(x.id, x))))]);
    const mapa = (l) => new Map(l.map((x) => [x.id, x])), P = mapa(pub), U = mapa(contas), PL = mapa(planos), quantos = new Map(); negs.forEach((n) => quantos.set(n.donoId, (quantos.get(n.donoId) || 0) + 1));
    return ids.filter((id) => P.has(id) || U.has(id)).map((id) => juntarPessoa(id, P.get(id) || {}, U.get(id) || null))
      .filter((p) => (filtro === "sancao" ? ["suspenso", "banido"].includes(estado(p).k) : filtro === "plano" ? nivelPlano(PL.get(p.uid)) : true))
      .map((p) => [p.uid, p.nome || "", p.nickname || "", p.email || "", p.emailConfirmado === true ? "sim" : p.emailConfirmado === false ? "não" : "sem informação", p.telefone || "", nomeCidade(p.cidade), idade(p.dataNascimento) ?? "", data(p.criadoEm), data(p.ultimoAcesso), estado(p).t, p.verificado ? "sim" : "não", nivelPlano(PL.get(p.uid)) ? nomePlano(PL.get(p.uid).plano) : "", quantos.get(p.uid) || 0]);
  }, rotulo && rotulo !== "todos" ? rotulo : "Todos");
}

const nomes = async (uids) => new Map((await porIds("perfis_publicos", uids)).map((p) => [p.id, p.nome || ""]));
export const planilhaNegocios = (b) => montar(b, "negocios", "Perfis de negócio", ["ID", "Nome", "Tipo", "Dono", "Cidade", "Nota", "Avaliações", "Criado", "Atualizado"], percorrer("negocios"), async (pag) => {
  const esc = pag.filter((n) => n.guardado === true), [donos, notas, guardados] = await Promise.all([nomes(pag.map((n) => n.donoId)), daFaixa("notas", pag.map((n) => "neg_" + n.id)), pode("moderar") ? porIds("guardados", esc.map((n) => "negocios_" + n.id)).catch(() => []) : []]);
  const N = new Map(notas.map((x) => [x.id.slice(4), x])), G = new Map(guardados.map((g) => [g.docId, g.dados || {}]));
  return pag.map((n) => ({ ...(G.get(n.id) || {}), ...n })).map((n) => { const r = N.get(n.id); return [n.id, n.nome || "", TIPOS_NEG[n.tipo] || n.tipo, donos.get(n.donoId) || n.donoId, nomeCidade(n.cidade), r?.total ? (r.soma / r.total).toFixed(2) : "", r?.total || 0, data(n.criadoEm), data(n.atualizadoEm)]; });
});
export const planilhaDenuncias = (b) => montar(b, "denuncias", "Denúncias", ["Data", "Tipo", "Motivo", "Denunciado", "Por", "Situação", "Ação", "Trecho"], consulta("denuncias", [C.fb.orderBy("criadoEm", "desc")]), async (pag) => {
  const N = await nomes(pag.flatMap((x) => [x.alvoId, x.autorId])); return pag.map((x) => [dataHora(x.criadoEm), x.tipo, MOTIVOS_DEN[x.motivo] || x.motivo, N.get(x.alvoId) || x.alvoId, N.get(x.autorId) || x.autorId, x.status, x.acao || "", x.trecho || ""]);
});
export const planilhaReclamacoes = (b) => montar(b, "reclamacoes", "Reclamações", ["Aberta", "Cliente", "Negócio", "Motivo", "Situação", "Respondida", "Relato"], consulta("queixas", [C.fb.orderBy("abertaEm", "desc")]), async (pag) => {
  const N = await nomes(pag.map((q) => q.autorId)); return pag.map((q) => [data(q.abertaEm), N.get(q.autorId) || "", q.negocioNome || q.negocioId, MOTIVOS_QX[q.motivo] || q.motivo, q.status, q.resposta ? "sim" : "não", q.texto || ""]);
});
