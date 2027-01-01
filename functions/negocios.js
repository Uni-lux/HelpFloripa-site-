// Perfis de negócio (negocios/{uid}_{tipo}) e anúncios de imóveis (anuncios/{id}) pelo servidor (10/12/2026).
// As regras deixam o dono só LER e APAGAR o que é dele (e esconder/devolver pela conta, guardar.js); criar e editar
// passa por aqui, com tudo conferido: campos permitidos, tamanhos, números, fotos do próprio site, endereço, horário,
// promoção, Saúde e os itens do cardápio/loja/serviços.
//
//   salvar        { tipo, dados }        cria ou regrava o perfil do tipo (id = uid_tipo). Criar exige a conta
//                                        verificada (selo) e não estar banido do programa.
//   parcial       { tipo, campos }       muda só alguns campos de um perfil que já existe (itens, busca, principal,
//                                        promoção...). Cada campo é conferido do mesmo jeito.
//   principal     { tipo }               o perfil que fica no ar sem plano: grava em todos os perfis do dono.
//   anuncio       { id?, dados }         cria (sem id) ou regrava um anúncio de imóvel.
//   anuncioParcial{ id, campos }         muda só alguns campos do anúncio (ex.: busca).
//
// Nunca vêm do site: donoId, tipo, criadoEm, atualizadoEm, ocultoAte, ocultoPelaEquipe e guardado (o servidor põe/mantém).
// Perfil ou anúncio escondido (guardado: esqueleto) não se edita.
import { avisarMudanca } from "./reclamacoes-indice.js";
import { contarDia } from "./limite-dia.js";
import { arrumarNome, erroNome } from "./nome-padrao.js";
import { HttpsError } from "firebase-functions/v2/https";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { fotoOk } from "./perfil.js";

const erro = (codigo, texto) => new HttpsError(codigo, texto);
const ms = (t) => t?.toMillis?.() ?? (typeof t === "number" ? t : 0);
const ehObj = (v) => v != null && typeof v === "object" && !Array.isArray(v);

export const TIPOS = ["servicos", "delivery", "lojinha", "imoveis", "saude", "automotivo"];
const UFS = { RO: 11, AC: 12, AM: 13, RR: 14, PA: 15, AP: 16, TO: 17, MA: 21, PI: 22, CE: 23, RN: 24, PB: 25, PE: 26, AL: 27, SE: 28, BA: 29,
  MG: 31, ES: 32, RJ: 33, SP: 35, PR: 41, SC: 42, RS: 43, MS: 50, MT: 51, GO: 52, DF: 53 };
const HORA = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;
const FAIXA = /^([01][0-9]|2[0-3]):[0-5][0-9]-([01][0-9]|2[0-3]):[0-5][0-9]$/;
const CHAVE = /^[a-z][a-zA-Z0-9_-]{0,29}$/;          // escolhas do site (categorias, formas de pagamento...)
export const LIMITE_DOC = 1000000;                   // o Firestore aceita até ~1 MB por documento

// ---------- conferências pequenas ----------
const limpa = (v) => String(v ?? "").replace(/[\u0000-\u0008\u000b-\u001f]/g, " ");
function texto(v, max, nome, { linhas = false } = {}) {
  if (v == null) return "";
  if (typeof v !== "string" && typeof v !== "number") throw erro("invalid-argument", `${nome}: texto inválido.`);
  let s = limpa(v);
  s = linhas ? s.replace(/\r/g, "").replace(/\n{4,}/g, "\n\n\n") : s.replace(/[\r\n]+/g, " ");
  s = s.trim();
  if (s.length > max) throw erro("invalid-argument", `${nome}: no máximo ${max} letras.`);
  return s;
}
// Nome novo (ou mudado) entra no padrão: arrumado e dentro do tamanho. O que já estava gravado igual continua valendo.
const jaTinha = (velho) => new Set(velho ? [velho.nome, velho.titulo, ...(Array.isArray(velho.itens) ? velho.itens.map((i) => i?.nome) : [])].filter(Boolean) : []);
function nomeNoPadrao(v, max, rotulo, tipo, x) {
  const s = texto(v, max, rotulo); if (!s || x?.nomes?.has(s)) return s;
  const n = arrumarNome(s), e = erroNome(n, tipo); if (e) throw new HttpsError("invalid-argument", `${rotulo}: ${e}`, { hf: true });
  return n;
}
function numero(v, min, max, nome, { inteiro = false } = {}) {
  if (v == null || v === "") return null;
  const n = typeof v === "string" ? Number(v.replace(",", ".")) : v;
  if (typeof n !== "number" || !Number.isFinite(n) || n < min || n > max || (inteiro && !Number.isInteger(n)))
    throw erro("invalid-argument", `${nome}: número inválido.`);
  return n;
}
function lista(v, max, nome, cada) {
  if (v == null) return [];
  if (!Array.isArray(v)) throw erro("invalid-argument", `${nome}: lista inválida.`);
  if (v.length > max) throw erro("invalid-argument", `${nome}: no máximo ${max}.`);
  return v.map((x, i) => cada(x, i));
}
const chaves = (v, max, nome) => [...new Set(lista(v, max, nome, (x) => {
  if (typeof x !== "string" || !CHAVE.test(x)) throw erro("invalid-argument", `${nome}: opção inválida.`);
  return x;
}))];
const textos = (v, max, cadaMax, nome) => lista(v, max, nome, (x) => texto(x, cadaMax, nome)).filter(Boolean);
function bool(v, nome) {
  if (v == null) return false;
  if (typeof v !== "boolean") throw erro("invalid-argument", `${nome}: valor inválido.`);
  return v;
}
// Foto do site: a que já estava no documento passa direto (documentos antigos não travam); a nova é conferida.
function foto(v, uid, pasta, antigas) {
  if (v === "" || v == null) return "";
  if (typeof v === "string" && antigas.has(v)) return v;
  return fotoOk(v, uid, pasta);
}
function fotosAntigas(d) {
  const s = new Set();
  const add = (v) => { if (typeof v === "string" && v) s.add(v); };
  if (!d) return s;
  add(d.foto); add(d.capa);
  (Array.isArray(d.fotos) ? d.fotos : []).forEach(add);
  (Array.isArray(d.itens) ? d.itens : []).forEach((it) => add(it?.foto));
  return s;
}
// Palavras da busca nacional (busca.js termosBusca): minúsculas sem acento, até 15 letras, até 100.
function busca(v) {
  return [...new Set(lista(v, 100, "Busca", (x) => {
    if (typeof x !== "string" || !/^[a-z0-9]{1,15}$/.test(x)) throw erro("invalid-argument", "Palavras da busca inválidas.");
    return x;
  }))];
}
function local(d) {
  const uf = d.uf == null || d.uf === "" ? "" : String(d.uf).toUpperCase();
  if (uf && !UFS[uf]) throw erro("invalid-argument", "Estado inválido.");
  let ibge = d.cidadeIbge;
  if (ibge === "" || ibge == null) ibge = null;
  else {
    ibge = Number(ibge);
    if (!Number.isInteger(ibge) || !uf || Math.floor(ibge / 100000) !== UFS[uf]) throw erro("invalid-argument", "A cidade não é desse estado.");
  }
  return { uf, cidadeIbge: ibge };
}
function cep(v) {
  if (v == null || v === "") return "";
  const s = String(v).replace(/\D/g, "");
  if (!/^[0-9]{8}$/.test(s)) throw erro("invalid-argument", "CEP inválido.");
  return s;
}
export function geo(g) {
  if (g == null) return null;
  if (!ehObj(g) || Object.keys(g).some((k) => k !== "lat" && k !== "lng")) throw erro("invalid-argument", "Localização inválida.");
  const lat = Number(g.lat), lng = Number(g.lng);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -34 || lat > 6 || lng < -75 || lng > -28)
    throw erro("invalid-argument", "A localização precisa estar no Brasil.");
  return { lat: Math.round(lat * 1e6) / 1e6, lng: Math.round(lng * 1e6) / 1e6 };
}
// Data vinda do site: Timestamp do SDK ({seconds, nanoseconds}), número em ms ou texto ISO.
function quando(v) {
  if (v == null) return null;
  if (v instanceof Timestamp) return v.toMillis();
  if (typeof v === "number") return v;
  if (typeof v === "string") return Date.parse(v);
  if (ehObj(v)) {
    const s = v.seconds ?? v._seconds;
    if (typeof s === "number") return s * 1000 + Math.floor((v.nanoseconds ?? v._nanoseconds ?? 0) / 1e6);
  }
  return NaN;
}
export function promocao(p, agora = Date.now()) {
  if (p == null) return null;
  if (!ehObj(p) || Object.keys(p).some((k) => !["titulo", "texto", "codigo", "ate"].includes(k))) throw erro("invalid-argument", "Promoção inválida.");
  const titulo = texto(p.titulo, 60, "Título da promoção");
  if (titulo.length < 3) throw erro("invalid-argument", "Dê um título à promoção (pelo menos 3 letras).");
  const codigo = p.codigo == null || p.codigo === "" ? "" : String(p.codigo).trim().toUpperCase();
  if (codigo && !/^[A-Z0-9]{3,20}$/.test(codigo)) throw erro("invalid-argument", "O código do cupom precisa ter de 3 a 20 letras ou números.");
  const ate = quando(p.ate);
  if (!Number.isFinite(ate) || ate <= agora) throw erro("invalid-argument", "A data final da promoção já passou.");
  if (ate > agora + 62 * 864e5) throw erro("invalid-argument", "A promoção pode durar no máximo 60 dias.");
  return { titulo, texto: texto(p.texto, 200, "Texto da promoção"), codigo, ate: Timestamp.fromMillis(ate) };
}
function semana(v) {
  if (v == null) return null;
  if (!Array.isArray(v) || v.length !== 7 || v.some((f) => typeof f !== "string" || (f && !FAIXA.test(f))))
    throw erro("invalid-argument", "Confira o horário de cada dia.");
  return v.some(Boolean) ? v : null;
}
function hora(v, nome) {
  if (v == null || v === "") return null;
  if (typeof v !== "string" || !HORA.test(v)) throw erro("invalid-argument", `${nome}: horário inválido.`);
  return v;
}
function instagram(v) {
  const s = String(v ?? "").trim().replace(/^@/, "");
  if (s && !/^[A-Za-z0-9._]{1,30}$/.test(s)) throw erro("invalid-argument", "Instagram: use só o nome do perfil (letras, números, ponto e _).");
  return s;
}
function site(v) {
  const s = String(v ?? "").trim();
  if (s && (!/^https?:\/\/[^\s]{3,112}$/.test(s) || s.length > 120)) throw erro("invalid-argument", "Confira o endereço do site.");
  return s;
}
export function cnpjValido(c) {
  if (!/^[0-9]{14}$/.test(c) || /^(\d)\1{13}$/.test(c)) return false;
  const dv = (base) => {
    let soma = 0, peso = base.length - 7;
    for (const n of base) { soma += Number(n) * peso--; if (peso < 2) peso = 9; }
    const r = soma % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return dv(c.slice(0, 12)) === Number(c[12]) && dv(c.slice(0, 13)) === Number(c[13]);
}
function cnpj(v) {
  const s = String(v ?? "").replace(/\D/g, "");
  if (s && !cnpjValido(s)) throw erro("invalid-argument", "O CNPJ não é válido. Confira os números ou deixe em branco.");
  return s;
}
function telefone(v) {
  const s = texto(v, 20, "WhatsApp");
  if (s && !/^[0-9 ()+-]{8,20}$/.test(s)) throw erro("invalid-argument", "Confira o número do WhatsApp.");
  return s;
}

// ---------- Saúde ----------
const PROFISSOES = ["medico", "enfermeiro", "tecEnfermagem", "psicologo", "veterinario", "dentista", "fisioterapeuta", "nutricionista",
  "fonoaudiologo", "terapeutaOcupacional", "farmaceutico", "educadorFisico", "cuidador", "outros"];
const MODALIDADES = ["consultorio", "online", "domicilio"];
export function saude(s) {
  if (!ehObj(s)) throw erro("invalid-argument", "Preencha os dados de Saúde.");
  const ok = ["profissao", "profissaoOutra", "especialidades", "registro", "registroUf", "rqe", "modalidades", "convenios", "particular",
    "valorConsulta", "duracao", "publico", "idiomas", "acessivel", "formacao"];
  if (Object.keys(s).some((k) => !ok.includes(k))) throw erro("invalid-argument", "Dados de Saúde inválidos.");
  if (!PROFISSOES.includes(s.profissao)) throw erro("invalid-argument", "Escolha a profissão.");
  const registro = texto(s.registro, 20, "Registro");
  if (registro && !/^[0-9A-Za-z./ -]+$/.test(registro)) throw erro("invalid-argument", "Registro: use só letras, números, ponto, barra e traço.");
  const rqe = texto(s.rqe, 12, "RQE");
  if (rqe && !/^[0-9A-Za-z./-]+$/.test(rqe)) throw erro("invalid-argument", "RQE inválido.");
  const registroUf = s.registroUf ? String(s.registroUf) : "";
  if (registroUf && !UFS[registroUf]) throw erro("invalid-argument", "Estado do registro inválido.");
  const modalidades = [...new Set(lista(s.modalidades, 3, "Modalidades", (x) => {
    if (!MODALIDADES.includes(x)) throw erro("invalid-argument", "Modalidade inválida.");
    return x;
  }))];
  const publico = [...new Set(lista(s.publico, 6, "Público", (x) => {
    if (typeof x !== "string" || !/^[a-z]{3,14}$/.test(x)) throw erro("invalid-argument", "Público inválido.");
    return x;
  }))];
  return {
    profissao: s.profissao,
    profissaoOutra: s.profissao === "outros" ? texto(s.profissaoOutra, 40, "Profissão") : "",
    especialidades: textos(s.especialidades, 30, 40, "Especialidades"),
    registro, registroUf, rqe, modalidades,
    convenios: textos(s.convenios, 30, 40, "Convênios"),
    particular: bool(s.particular, "Particular"),
    valorConsulta: numero(s.valorConsulta, 0, 99999.99, "Valor da consulta"),
    duracao: numero(s.duracao, 1, 999, "Duração", { inteiro: true }),
    publico,
    idiomas: textos(s.idiomas, 30, 40, "Idiomas"),
    acessivel: bool(s.acessivel, "Acessível"),
    formacao: texto(s.formacao, 200, "Formação")
  };
}

// ---------- itens (cardápio, produtos, serviços) ----------
const CONDICOES = ["novo", "usado", "seminovo", "recondicionado"];
const UNIDADES = /^[a-z]{2,12}$/;
function veiculoItem(v) {
  if (v == null) return undefined;
  if (!ehObj(v)) throw erro("invalid-argument", "Veículo do item inválido.");
  const ok = ["tipo", "marca", "modelo", "ano", "cor", "ref", "conferido"];
  if (Object.keys(v).some((k) => !ok.includes(k))) throw erro("invalid-argument", "Veículo do item inválido.");
  const tipo = String(v.tipo || "");
  if (!["carro", "moto"].includes(tipo)) throw erro("invalid-argument", "Tipo do veículo inválido.");
  const ano = String(v.ano ?? "").trim();
  if (ano && !/^\d{4}$/.test(ano)) throw erro("invalid-argument", "Ano do veículo inválido.");
  const ref = String(v.ref ?? "");
  if (!/^[0-9a-f]{16}$/.test(ref)) throw erro("invalid-argument", "Placa do veículo não conferida. Salve de novo.");
  return { tipo, marca: texto(v.marca, 30, "Marca"), modelo: texto(v.modelo, 40, "Modelo"), ano, cor: texto(v.cor, 20, "Cor"), ref, conferido: true };
}
function item(it, tipo, uid, antigas, i, x) {
  if (!ehObj(it)) throw erro("invalid-argument", `Item ${i + 1} inválido.`);
  const nome = nomeNoPadrao(it.nome, 80, `Nome do item ${i + 1}`, "item", x);
  if (!nome) throw erro("invalid-argument", `Dê um nome ao item ${i + 1}.`);
  const out = { nome, preco: numero(it.preco, 0, 1e9, `Preço de "${nome}"`), foto: foto(it.foto, uid, "negocios", antigas) };
  const extras = {
    lojinha: ["estoque", "condicao", "marca", "precoAntigo", "tamanhos", "cores", "descricao", "ficha", "veiculo"],
    delivery: ["secao", "descricao", "precoAntigo"],
    servicos: ["unidade", "duracao", "descricao", "categoria"],
    automotivo: ["unidade", "duracao", "descricao", "veiculo"],
    saude: ["duracao", "descricao"],
    imoveis: []
  }[tipo];
  // Campo que não é deste tipo de perfil fica de fora (itens antigos com campos a mais não travam).
  for (const k of extras) {
    if (!(k in it)) continue;
    const v = it[k];
    if (k === "estoque") out.estoque = numero(v, 0, 99999, "Estoque", { inteiro: true });
    else if (k === "condicao") { if (v && !CONDICOES.includes(v)) throw erro("invalid-argument", "Condição do produto inválida."); out.condicao = v || "novo"; }
    else if (k === "marca") out.marca = texto(v, 30, "Marca");
    else if (k === "precoAntigo") out.precoAntigo = numero(v, 0, 1e9, "Preço antigo");
    else if (k === "tamanhos") out.tamanhos = textos(v, 20, 20, "Tamanhos");
    else if (k === "cores") out.cores = textos(v, 20, 20, "Cores");
    else if (k === "descricao") out.descricao = texto(v, tipo === "lojinha" ? 300 : 160, "Descrição do item", { linhas: true });
    else if (k === "ficha") out.ficha = texto(v, 500, "Ficha técnica", { linhas: true });
    else if (k === "secao") out.secao = texto(v, 24, "Seção");
    else if (k === "unidade") { if (v && !UNIDADES.test(v)) throw erro("invalid-argument", "Unidade inválida."); out.unidade = v || "fixo"; }
    else if (k === "duracao") out.duracao = texto(v, 30, "Duração");
    else if (k === "categoria") { if (v && !CHAVE.test(v)) throw erro("invalid-argument", "Área do serviço inválida."); out.categoria = v || ""; }
    else if (k === "veiculo") { const vv = veiculoItem(v); if (vv) out.veiculo = vv; }
  }
  return out;
}

// ---------- o perfil de negócio inteiro ----------
// Cada campo que o site pode mandar e como ele é conferido (c = valor, t = tipo do perfil, x = contexto).
const CAMPOS_NEG = {
  nome: (c, t, x) => { const s = nomeNoPadrao(c, 80, "Nome", "negocio", x); if (s.length < 2) throw erro("invalid-argument", "Dê um nome ao seu negócio."); return s; },
  descricao: (c) => texto(c, 600, "Descrição", { linhas: true }),
  cidade: (c) => texto(c, 60, "Cidade"),
  bairro: (c) => texto(c, 60, "Bairro"),
  rua: (c) => texto(c, 100, "Rua"),
  numero: (c) => texto(c, 10, "Número"),
  complemento: (c) => texto(c, 60, "Complemento"),
  cep: (c) => cep(c),
  whatsapp: (c) => telefone(c),
  foto: (c, t, x) => foto(c, x.uid, "negocios", x.antigas),
  capa: (c, t, x) => (t === "delivery" ? "" : foto(c, x.uid, "negocios", x.antigas)),
  fotos: (c, t, x) => lista(c, 5, "Fotos", (f) => foto(f, x.uid, "negocios", x.antigas)).filter(Boolean),
  itens: (c, t, x) => lista(c, 12, "Itens", (it, i) => item(it, t, x.uid, x.antigas, i, x)),
  categoria: (c) => { if (c && (typeof c !== "string" || !CHAVE.test(c))) throw erro("invalid-argument", "Categoria inválida."); return c || ""; },
  categorias: (c) => chaves(c, 6, "Áreas de atuação"),
  categoriaPersonalizada: (c) => texto(c, 30, "Categoria escrita"),
  precoDesde: (c) => numero(c, 0, 1e7, "A partir de"),
  horario: (c) => texto(c, 60, "Horário"),
  atendimento: (c) => chaves(c, 6, "Como você atende"),
  dias: (c) => chaves(c, 7, "Dias"),
  regiao: (c) => texto(c, 100, "Região"),
  experiencia: (c) => numero(c, 0, 100, "Anos de experiência"),
  diferenciais: (c) => chaves(c, 20, "Diferenciais"),
  pagamentos: (c) => chaves(c, 12, "Formas de pagamento"),
  cnh: (c) => lista(c, 6, "CNH", (x) => { if (typeof x !== "string" || !/^[A-E]{1,2}$/.test(x)) throw erro("invalid-argument", "Categoria de CNH inválida."); return x; }),
  veiculo: (c) => texto(c, 40, "Veículo"),
  horaAbre: (c) => hora(c, "Abre"),
  horaFecha: (c) => hora(c, "Fecha"),
  tempoMin: (c) => numero(c, 0, 999, "Tempo mínimo de entrega"),
  tempoMax: (c) => numero(c, 0, 999, "Tempo máximo de entrega"),
  taxaEntrega: (c) => numero(c, 0, 10000, "Taxa de entrega"),
  pedidoMinimo: (c) => numero(c, 0, 100000, "Pedido mínimo"),
  opcoesEntrega: (c) => chaves(c, 4, "Como o cliente recebe"),
  entrega: (c) => (Array.isArray(c) ? chaves(c, 4, "Formas de receber") : texto(c, 40, "Entrega")),
  tipoAnunciante: (c) => { if (c && !["proprietario", "corretor", "imobiliaria"].includes(c)) throw erro("invalid-argument", "Tipo de anunciante inválido."); return c || ""; },
  creci: (c) => texto(c, 20, "CRECI"),
  instagram: (c) => instagram(c),
  site: (c) => site(c),
  cnpj: (c) => cnpj(c),
  semana: (c) => semana(c),
  promocao: (c, t) => (t === "saude" ? null : promocao(c)),
  geo: (c) => geo(c),
  saude: (c, t) => (t === "saude" ? saude(c) : null),
  busca: (c) => busca(c),
  principal: (c) => { if (c != null && !TIPOS.includes(c)) throw erro("invalid-argument", "Perfil principal inválido."); return c ?? null; }
};
export const CAMPOS_NEGOCIO = Object.keys(CAMPOS_NEG);

export function limparNegocio(dados, tipo, x, { parcial = false } = {}) {
  if (!ehObj(dados)) throw erro("invalid-argument", "Dados inválidos.");
  const nao = Object.keys(dados).filter((k) => !(k in CAMPOS_NEG) && !["uf", "cidadeIbge", "donoId", "tipo", "criadoEm", "atualizadoEm"].includes(k));
  if (nao.length) throw erro("invalid-argument", `Campo não permitido: ${nao[0]}.`);
  if (dados.donoId != null && dados.donoId !== x.uid) throw erro("permission-denied", "Esse perfil não é seu.");
  if (dados.tipo != null && dados.tipo !== tipo) throw erro("invalid-argument", "O tipo do perfil não pode mudar.");
  const out = {};
  for (const [k, f] of Object.entries(CAMPOS_NEG)) if (k in dados) out[k] = f(dados[k], tipo, x);
  if ("uf" in dados || "cidadeIbge" in dados) Object.assign(out, local(dados));
  if (!parcial) {
    if (!out.nome) throw erro("invalid-argument", "Dê um nome ao seu negócio.");
    if (tipo === "saude" && !out.saude) throw erro("invalid-argument", "Preencha os dados de Saúde.");
    if (tipo === "servicos" && !(out.categorias || []).length) throw erro("invalid-argument", "Marque pelo menos uma área de atuação.");
  }
  return out;
}

// ---------- anúncio de imóvel ----------
const FINALIDADES = ["aluguel", "venda", "temporada"];
const CATEGORIAS_IMOVEL = ["apartamento", "casa", "kitnet", "terreno", "comercial", "outros"];
const CAMPOS_AN = {
  ativo: (c) => (c == null ? true : bool(c, "Ativo")),
  titulo: (c, x) => nomeNoPadrao(c, 100, "Título", "anuncio", x),
  finalidade: (c) => { const v = c || "aluguel"; if (!FINALIDADES.includes(v)) throw erro("invalid-argument", "Finalidade inválida."); return v; },
  categoria: (c) => { const v = c || "outros"; if (!CATEGORIAS_IMOVEL.includes(v)) throw erro("invalid-argument", "Tipo de imóvel inválido."); return v; },
  categoriaPersonalizada: (c) => texto(c, 30, "Tipo do imóvel"),
  preco: (c) => numero(c, 0, 1e9, "Preço"),
  condominio: (c) => numero(c, 0, 1e7, "Condomínio"),
  iptu: (c) => numero(c, 0, 1e7, "IPTU"),
  quartos: (c) => numero(c, 0, 100, "Quartos"),
  suites: (c) => numero(c, 0, 100, "Suítes"),
  banheiros: (c) => numero(c, 0, 100, "Banheiros"),
  vagas: (c) => numero(c, 0, 100, "Vagas"),
  area: (c) => numero(c, 0, 1e7, "Área"),
  hospedes: (c) => numero(c, 0, 999, "Hóspedes"),
  andar: (c) => texto(c, 12, "Andar"),
  disponivel: (c) => texto(c, 20, "Disponível a partir de"),
  mobiliado: (c) => bool(c, "Mobiliado"),
  caracteristicas: (c) => chaves(c, 20, "Características"),
  condicoes: (c) => chaves(c, 12, "Condições"),
  descricao: (c) => texto(c, 1000, "Descrição", { linhas: true }),
  cidade: (c) => texto(c, 60, "Cidade"),
  bairro: (c) => texto(c, 60, "Bairro"),
  rua: (c) => texto(c, 100, "Rua"),
  numero: (c) => texto(c, 10, "Número"),
  complemento: (c) => texto(c, 60, "Complemento"),
  cep: (c) => cep(c),
  fotos: (c, x) => lista(c, 5, "Fotos", (f) => foto(f, x.uid, "anuncios", x.antigas)).filter(Boolean),
  geo: (c) => geo(c),
  busca: (c) => busca(c)
};
export function limparAnuncio(dados, x, { parcial = false } = {}) {
  if (!ehObj(dados)) throw erro("invalid-argument", "Dados inválidos.");
  const nao = Object.keys(dados).filter((k) => !(k in CAMPOS_AN) && !["uf", "cidadeIbge", "donoId", "tipo", "criadoEm", "atualizadoEm"].includes(k));
  if (nao.length) throw erro("invalid-argument", `Campo não permitido: ${nao[0]}.`);
  if (dados.donoId != null && dados.donoId !== x.uid) throw erro("permission-denied", "Esse anúncio não é seu.");
  if (dados.tipo != null && dados.tipo !== "imovel") throw erro("invalid-argument", "Tipo de anúncio inválido.");
  const out = {};
  for (const [k, f] of Object.entries(CAMPOS_AN)) if (k in dados || (!parcial && ["ativo", "finalidade", "categoria"].includes(k))) out[k] = f(dados[k], x);
  if ("uf" in dados || "cidadeIbge" in dados) Object.assign(out, local(dados));
  if (!parcial && out.categoria === "outros" && !out.categoriaPersonalizada && !out.titulo) throw erro("invalid-argument", "Escreva o tipo do imóvel.");
  return out;
}

// ---------- quem pode ----------
async function contaLiberada(db, auth) {
  if (!auth) throw erro("unauthenticated", "Entre na sua conta.");
  if (auth.token?.email_verified !== true) throw erro("permission-denied", "Confirme seu e-mail para anunciar.");
  const s = await db.doc(`sancoes/${auth.uid}`).get();
  if (s.exists && (s.get("tipo") === "banimento" || ms(s.get("ate")) > Date.now())) throw erro("permission-denied", "Sua conta está com uma restrição no momento.");
}
async function podeCriar(db, uid, programa) {
  const [u, b] = await Promise.all([db.doc(`usuarios/${uid}`).get(), db.doc(`programa_banidos/${uid}_${programa}`).get()]);
  if (u.get("verificado") !== true) throw erro("failed-precondition", "Para anunciar, a conta precisa ser verificada (selo azul).");
  if (b.exists && (b.get("ate") == null || ms(b.get("ate")) > Date.now())) throw erro("permission-denied", "Você não pode anunciar neste programa no momento.");
}
const ESCONDIDO = "Este perfil está escondido no momento e não pode ser editado.";
// Grava só se nada mudou enquanto a função conferia: a equipe pode esconder o item bem nesse meio (sem isto, o conteúdo
// voltaria para dentro do esqueleto, à vista de todos).
async function gravarSe(db, ref, doc, existia, texto) {
  await db.runTransaction(async (tx) => {
    const s = await tx.get(ref);
    if (s.get("guardado") === true) throw erro("failed-precondition", texto);
    if (s.exists !== existia) throw erro("aborted", "Isto mudou em outro lugar. Recarregue a página e tente de novo.");
    tx.set(ref, doc, { merge: true });
  });
}
const tamanho = (d) => Buffer.byteLength(JSON.stringify(d), "utf8");
function caber(d, texto) { if (tamanho(d) > LIMITE_DOC - 20000) throw erro("invalid-argument", texto); }

// ---------- ações ----------
async function salvarNegocio(db, auth, d, parcial) {
  await contaLiberada(db, auth);
  const uid = auth.uid, tipo = d.tipo;
  if (!TIPOS.includes(tipo)) throw erro("invalid-argument", "Tipo de perfil inválido.");
  const ref = db.doc(`negocios/${uid}_${tipo}`);
  const atual = await ref.get();
  const velho = atual.exists ? atual.data() : null;
  if (velho?.guardado === true) throw erro("failed-precondition", ESCONDIDO);
  if (velho && velho.donoId !== uid) throw erro("permission-denied", "Esse perfil não é seu.");
  if (parcial && !velho) throw erro("not-found", "Perfil não encontrado.");
  if (!velho) {
    await podeCriar(db, uid, tipo);
    // Escondido pela equipe e apagado depois: não nasce outro no lugar.
    const g = await db.doc(`guardados/negocios_${ref.id}`).get();
    if (g.exists && g.get("porEquipe") === true) throw erro("failed-precondition", "Este perfil foi escondido pela equipe do Help Floripa. Se achar que foi um engano, fale com a gente pelo Suporte.");
  }
  const x = { uid, antigas: fotosAntigas(velho), nomes: jaTinha(velho) };
  const campos = limparNegocio(parcial ? d.campos : d.dados, tipo, x, { parcial });
  if (parcial && !Object.keys(campos).length) return { id: ref.id };
  const doc = { ...campos, atualizadoEm: FieldValue.serverTimestamp() };
  if (!velho) Object.assign(doc, { donoId: uid, tipo, criadoEm: FieldValue.serverTimestamp() });
  caber({ ...(velho || {}), ...campos }, "Fotos demais para um perfil. Remova algumas fotos e tente de novo.");
  await contarDia(db, uid, velho ? "negMuda" : "negNovo");
  await gravarSe(db, ref, doc, !!velho, ESCONDIDO);
  // Reclamações são achadas pelo nome e pela cidade do negócio: mudou, refaz.
  if (velho && ["nome", "uf", "cidade", "cidadeIbge"].some((k) => campos[k] !== undefined && campos[k] !== (velho[k] ?? ""))) await avisarMudanca(db, uid, "n:" + ref.id);
  return { id: ref.id, criado: !velho };
}

async function principalEmTodos(db, auth, d) {
  await contaLiberada(db, auth);
  if (!TIPOS.includes(d.tipo)) throw erro("invalid-argument", "Perfil principal inválido.");
  const meus = await db.collection("negocios").where("donoId", "==", auth.uid).get();
  if (!meus.docs.some((s) => s.get("tipo") === d.tipo)) throw erro("failed-precondition", "Você não tem esse perfil.");
  const g = db.batch();
  let n = 0;
  for (const s of meus.docs) if (s.get("guardado") !== true && s.get("principal") !== d.tipo) { g.update(s.ref, { principal: d.tipo }); n++; }
  if (n) await g.commit();
  return { mudou: n };
}

async function salvarAnuncio(db, auth, d, parcial) {
  await contaLiberada(db, auth);
  const uid = auth.uid;
  if (d.id != null && (typeof d.id !== "string" || !/^[A-Za-z0-9_-]{1,40}$/.test(d.id))) throw erro("invalid-argument", "Anúncio inválido.");
  const ref = d.id ? db.doc(`anuncios/${d.id}`) : db.collection("anuncios").doc();
  const atual = d.id ? await ref.get() : null;
  const velho = atual?.exists ? atual.data() : null;
  if (d.id && !velho) throw erro("not-found", "Anúncio não encontrado.");
  if (velho?.guardado === true) throw erro("failed-precondition", "Este anúncio está escondido no momento e não pode ser editado.");
  if (velho && velho.donoId !== uid) throw erro("permission-denied", "Esse anúncio não é seu.");
  if (parcial && !velho) throw erro("not-found", "Anúncio não encontrado.");
  if (!velho) await podeCriar(db, uid, "imoveis");
  const x = { uid, antigas: fotosAntigas(velho), nomes: jaTinha(velho) };
  const campos = limparAnuncio(parcial ? d.campos : d.dados, x, { parcial });
  if (parcial && !Object.keys(campos).length) return { id: ref.id };
  const doc = { ...campos, atualizadoEm: FieldValue.serverTimestamp() };
  if (!velho) Object.assign(doc, { donoId: uid, tipo: "imovel", criadoEm: FieldValue.serverTimestamp() });
  caber({ ...(velho || {}), ...campos }, "Fotos pesadas demais. Remova uma foto e tente de novo.");
  await contarDia(db, uid, velho ? "negMuda" : "anuNovo");
  await gravarSe(db, ref, doc, !!velho, "Este anúncio está escondido no momento e não pode ser editado.");
  return { id: ref.id, criado: !velho };
}

export async function acaoNegocios(db, auth, d = {}) {
  switch (d.acao) {
    case "salvar": return salvarNegocio(db, auth, d, false);
    case "parcial": return salvarNegocio(db, auth, d, true);
    case "principal": return principalEmTodos(db, auth, d);
    case "anuncio": return salvarAnuncio(db, auth, d, false);
    case "anuncioParcial": return salvarAnuncio(db, auth, d, true);
    default: throw erro("invalid-argument", "Ação desconhecida.");
  }
}
