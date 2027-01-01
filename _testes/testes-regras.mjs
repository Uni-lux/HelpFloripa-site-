// Testes das regras do Firestore (firestore.rules) no emulador, projeto separado "demo-regras"
// (não apaga os dados do demo-hf que o navegador usa). Uso: node testes-regras.mjs [arquivo.rules]
import { initializeTestEnvironment, assertSucceeds, assertFails } from "@firebase/rules-unit-testing";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { doc, setDoc as setDocSdk, updateDoc as updateSdk, getDoc, getDocs, collection, query, where, writeBatch as loteSdk, Timestamp, serverTimestamp, increment, deleteField, deleteDoc, orderBy, limit, addDoc, documentId, getCountFromServer } from "firebase/firestore";

const arquivo = process.argv[2] || new URL("../firestore.rules", import.meta.url).pathname;
// Limite diário (ritmoOk): as regras aceitam o contador antigo (sem ultimoItem) até 06/01/2027. Aqui a data é trocada para os
// testes não dependerem do dia: o normal roda "antes da data"; HF_ESTRITO=1 roda "depois", com o contador novo em todos os envios.
const ESTRITO = process.env.HF_ESTRITO === "1";
const comData = (txt, ano) => { const n = txt.replace(/timestamp\.date\(2027, ?1, ?(6|15)\)/g, `timestamp.date(${ano}, 1, $1)`); if (n === txt) throw new Error("não achei a data do ritmoOk nas regras"); return n; };
const ITENS = [[/^conversas\/([^/]+)\/mensagens\/([^/]+)$/, "msg"], [/^diario\/([^/]+)$/, "pub"], [/^comentarios\/([^/]+)$/, "com"], [/^parcerias\/([^/]+)$/, "parc"], [/^stories\/([^/]+)$/, "flash"], [/^comunidade\/([^/]+)$/, "anu"], [/^caixa_respostas\/([^/]+)$/, "cx"]];
function writeBatch(db) {
  const b = loteSdk(db);
  if (!ESTRITO) return b;
  const set = b.set.bind(b), commit = b.commit.bind(b), espera = []; let item = "";
  b.set = (r, ...resto) => { if (r.path.startsWith("ritmo/")) { espera.push([r, resto]); return b; } for (const [re] of ITENS) { const m = !item && re.exec(r.path); if (m) item = m.slice(1).join("/"); } return set(r, ...resto); };
  b.commit = () => { for (const [r, [d, ...op]] of espera) set(r, { ...d, ...(item && !("ultimoItem" in d) ? { ultimoItem: item, itemEm: serverTimestamp() } : {}) }, ...op); return commit(); };
  return b;
}
const env = await initializeTestEnvironment({ projectId: ESTRITO ? "demo-regras-estrito" : "demo-regras", firestore: { rules: comData(readFileSync(arquivo, "utf8"), ESTRITO ? 2020 : 2099), host: "127.0.0.1", port: 8085 } });
let ok = 0, falhou = 0, guardados = 0;
// Partes guardadas para a próxima atualização (_regras/proxima-atualizacao.rules): sem elas nas regras, os testes delas
// não rodam (corridas/entregas, roubos/ocorrências, veículos e desaparecidos).
const textoRegras = readFileSync(arquivo, "utf8");
const GUARDADAS = !/match \/ocorrencias\//.test(textoRegras);
// Corridas voltaram em 25/11/2026 (pelo servidor); com regras antigas sem elas, os testes delas são pulados.
const SEM_CORRIDAS = !/match \/corridas\//.test(textoRegras);
// Roubos/veículos voltaram em 25/11/2026 (pelo servidor); desaparecidos continuam guardados.
const SEM_DESAP = !/match \/desaparecidos\//.test(textoRegras);
const SO_GUARDADAS = /^(ocorrência|autoria:|consulta:|pista|pistas|pistas_autoria|ocorrência anônima)/;
const resultados = [];
async function t(nome, fn) {
  if (GUARDADAS && SO_GUARDADAS.test(nome)) { guardados++; return; }
  try { await fn(); ok++; resultados.push(["ok", nome]); }
  catch (e) { falhou++; resultados.push(["FALHOU", nome, e.message.split("\n")[0].slice(0, 200)]); }
}
const antigo = Timestamp.fromMillis(Date.now() - 10 * 864e5);
const uidDe = new WeakMap();
const ctx = (uid, verificado = true) => { const f = env.authenticatedContext(uid, { email: `${uid}@t.com`, email_verified: verificado }).firestore(); uidDe.set(f, uid); if (f._delegate) uidDe.set(f._delegate, uid); return f; };
// Contador do dia (janela nova) para um item de Comunidade ou de caixa de perguntas.
const contaDoDia = (tipo, item) => ({ inicio: serverTimestamp(), msg: 0, pub: 0, com: 0, parc: 0, [tipo]: 1, ultimaEm: serverTimestamp(), ultimoTipo: tipo, ultimoItem: item, itemEm: serverTimestamp() });
// HF_ESTRITO: anúncio da Comunidade e resposta de caixa só entram com o contador; aqui ele vai junto, como o site faz.
async function setDoc(ref, dados, ...op) {
  const uid = ESTRITO && uidDe.get(ref.firestore), m = uid && /^(comunidade|caixa_respostas)\/([^/]+)$/.exec(ref.path);
  const q = tipoDaRede(ref); if (q) return comContaDaRede(ref, q, (b) => b.set(ref, dados, ...op));
  if (!m) return setDocSdk(ref, dados, ...op);
  await semRegras((db) => deleteDoc(doc(db, "ritmo", uid)));
  const b = loteSdk(ref.firestore);
  b.set(ref, dados, ...op); b.set(doc(ref.firestore, "ritmo", uid), contaDoDia(m[1] === "comunidade" ? "anu" : "cx", m[2]));
  return b.commit();
}
// E os da rede (curtidas, salvar, republicar, denúncias) com o contador deles, ritmo_rede.
const DA_REDE = [[/^curtidas(?:_comentarios)?\/([^/]+)$/, "est"], [/^salvamentos\/([^/]+)$/, "salv"], [/^republicacoes\/([^/]+)$/, "rep"], [/^denuncias\/([^/]+)$/, "den"]];
const tipoDaRede = (ref) => { const uid = ESTRITO && uidDe.get(ref.firestore); if (uid) for (const [re, tipo] of DA_REDE) { const m = re.exec(ref.path); if (m) return { uid, tipo, item: m[1] }; } return null; };
async function comContaDaRede(ref, q, por) {
  await semRegras((db) => deleteDoc(doc(db, "ritmo_rede", q.uid)));
  const b = loteSdk(ref.firestore); por(b);
  b.set(doc(ref.firestore, "ritmo_rede", q.uid), { inicio: serverTimestamp(), [q.tipo]: 1, ultimaEm: serverTimestamp(), ultimoTipo: q.tipo, ultimoItem: q.item, itemEm: serverTimestamp() });
  return b.commit();
}
async function updateDoc(ref, ...resto) { const q = tipoDaRede(ref); return q ? comContaDaRede(ref, q, (b) => b.update(ref, ...resto)) : updateSdk(ref, ...resto); }
async function semRegras(fn) { await env.withSecurityRulesDisabled(async (c) => fn(c.firestore())); }

// ---------- dados base ----------
await env.clearFirestore();
await semRegras(async (db) => {
  // Para anunciar a conta precisa ser verificada (usuarios.verificado): quem cria negócios nos testes já é.
  for (const u of ["ana", "bia", "dono"]) await setDoc(doc(db, "usuarios", u), { uid: u, nome: u, criadoEm: antigo, aceiteTermos: true, verificado: true });
  for (const u of ["loja", "med", "edu"]) await setDoc(doc(db, "usuarios", u), { uid: u, nome: u, criadoEm: antigo, aceiteTermos: true, verificado: true }, { merge: true });
  await setDoc(doc(db, "perfis_publicos", "bia"), { uid: "bia", nome: "Bia", cidade: "Florianópolis" });
  await setDoc(doc(db, "admins", "adm"), { nome: "Adm", papel: "dono" });
});

// ===================== ETAPA 3: endereço para o Brasil todo =====================
const perfil = (extra) => ({ uid: "ana", nome: "Ana", cidade: "Florianópolis", ...extra });
await semRegras((db) => setDoc(doc(db, "perfis_publicos", "ana"), perfil({ uf: "SC", cidadeIbge: 4205407, nickname: "ana" }))); // o servidor criou (função perfil)
await t("perfil: a pessoa NÃO cria o perfil público direto (só pelo servidor)", () => assertFails(setDoc(doc(ctx("edu"), "perfis_publicos", "edu"), { uid: "edu", nome: "Edu", cidade: "Florianópolis" })));
await t("perfil: a pessoa NÃO muda a cidade direto (só pelo servidor)", () => assertFails(updateDoc(doc(ctx("ana"), "perfis_publicos", "ana"), { cidade: "São Paulo", uf: "SP", cidadeIbge: 3550308 })));
await t("perfil: nem o nome, a bio ou a foto", async () => { await assertFails(updateDoc(doc(ctx("ana"), "perfis_publicos", "ana"), { nome: "Outra" })); await assertFails(updateDoc(doc(ctx("ana"), "perfis_publicos", "ana"), { bio: "x" })); await assertFails(updateDoc(doc(ctx("ana"), "perfis_publicos", "ana"), { fotoPerfil: "data:image/jpeg;base64,AAAA" })); });
await t("perfil: o online não vai junto com outro campo", () => assertFails(updateDoc(doc(ctx("ana"), "perfis_publicos", "ana"), { ultimoAcesso: serverTimestamp(), nome: "Outra" })));
await t("perfil: ninguém mexe no online de outra pessoa", () => assertFails(updateDoc(doc(ctx("bia"), "perfis_publicos", "ana"), { ultimoAcesso: serverTimestamp() })));
await t("perfil: a pessoa não desativa a conta direto (só pelo servidor)", () => assertFails(updateDoc(doc(ctx("ana"), "perfis_publicos", "ana"), { desativadaAte: Timestamp.fromMillis(Date.now() + 864e5) })));
await t("perfil: online agora com a hora de agora", () => assertSucceeds(updateDoc(doc(ctx("ana"), "perfis_publicos", "ana"), { ultimoAcesso: serverTimestamp() })));
await t("perfil: online no futuro (sempre online) é recusado", () => assertFails(updateDoc(doc(ctx("ana"), "perfis_publicos", "ana"), { ultimoAcesso: Timestamp.fromMillis(Date.now() + 365 * 864e5) })));
await t("perfil: esconder o online (null)", () => assertSucceeds(updateDoc(doc(ctx("ana"), "perfis_publicos", "ana"), { ultimoAcesso: null })));
await t("seguir: com a data de agora", () => assertSucceeds(setDoc(doc(ctx("ana"), "relacoes", "ana_teste-seg"), { tipo: "seguir", seguidorId: "ana", alvoId: "teste-seg", criadoEm: serverTimestamp() })));
await t("seguir: data inventada é recusada", () => assertFails(setDoc(doc(ctx("ana"), "relacoes", "ana_teste-seg2"), { tipo: "seguir", seguidorId: "ana", alvoId: "teste-seg2", criadoEm: Timestamp.fromMillis(Date.now() + 864e5) })));
await t("perfil: recusa UF inexistente", () => assertFails(updateDoc(doc(ctx("ana"), "perfis_publicos", "ana"), { uf: "XX" })));
await t("perfil: recusa código de outro estado (SC + código de SP)", () => assertFails(updateDoc(doc(ctx("ana"), "perfis_publicos", "ana"), { uf: "SC", cidadeIbge: 3550308 })));
await t("perfil: recusa código em texto", () => assertFails(updateDoc(doc(ctx("ana"), "perfis_publicos", "ana"), { uf: "SC", cidadeIbge: "4205407" })));
await t("perfil: recusa código sem estado", () => assertFails(setDoc(doc(ctx("bia"), "perfis_publicos", "bia"), { uid: "bia", nome: "Bia", cidadeIbge: 4205407 })));
await t("perfil: recusa código fora da faixa", () => assertFails(updateDoc(doc(ctx("ana"), "perfis_publicos", "ana"), { uf: "SC", cidadeIbge: 42054070 })));
await t("perfil: nem limpar o local direto", () => assertFails(updateDoc(doc(ctx("ana"), "perfis_publicos", "ana"), { cidade: "", uf: "", cidadeIbge: null })));
await t("perfil antigo: o nome também só pelo servidor", () => assertFails(updateDoc(doc(ctx("bia"), "perfis_publicos", "bia"), { nome: "Bia S." })));
await t("perfil: recusa campo desconhecido", () => assertFails(updateDoc(doc(ctx("ana"), "perfis_publicos", "ana"), { estado: "SC" })));

const neg = (extra) => ({ donoId: "dono", tipo: "servicos", nome: "Reparos", cidade: "Florianópolis", uf: "SC", cidadeIbge: 4205407, bairro: "Centro", criadoEm: serverTimestamp(), atualizadoEm: serverTimestamp(), ...extra });
await t("negócio: cria com estado, cidade, bairro e endereço — agora só pelo servidor", () => assertFails(setDoc(doc(ctx("dono"), "negocios", "dono_servicos"), neg({ rua: "Rua Felipe Schmidt", numero: "120", complemento: "Sala 3", cep: "88010001" }))));
await t("negócio: recusa CEP com traço", () => assertFails(setDoc(doc(ctx("dono"), "negocios", "dono_delivery"), neg({ tipo: "delivery", cep: "88010-001" }))));
await t("negócio: recusa rua com mais de 100 letras", () => assertFails(setDoc(doc(ctx("dono"), "negocios", "dono_delivery"), neg({ tipo: "delivery", rua: "x".repeat(101) }))));
await t("negócio: recusa cidade de outro estado", () => assertFails(setDoc(doc(ctx("dono"), "negocios", "dono_delivery"), neg({ tipo: "delivery", uf: "RS", cidadeIbge: 4205407 }))));
await t("negócio: sem endereço detalhado continua valendo — agora só pelo servidor", () => assertFails(setDoc(doc(ctx("dono"), "negocios", "dono_lojinha"), { donoId: "dono", tipo: "lojinha", nome: "Loja", cidade: "Palhoça" })));

const anuncio = (extra) => ({ donoId: "dono", tipo: "imovel", titulo: "Apto 2 quartos", finalidade: "aluguel", categoria: "apartamento", bairro: "Trindade", cidade: "Florianópolis", uf: "SC", cidadeIbge: 4205407, ...extra });
await t("anúncio: cria com estado, cidade, bairro, rua e CEP — agora só pelo servidor", () => assertFails(setDoc(doc(ctx("dono"), "anuncios", "a1"), anuncio({ rua: "Rua Lauro Linhares", cep: "88036001" }))));
await t("busca: anúncio de imóvel com as palavras da busca — agora só pelo servidor", () => assertFails(setDoc(doc(ctx("dono"), "anuncios", "a1"), anuncio({ busca: ["apartamento", "apa", "trindade"] }))));
await t("anúncio: recusa UF errada", () => assertFails(setDoc(doc(ctx("dono"), "anuncios", "a2"), anuncio({ uf: "sc" }))));
await t("anúncio: tipo escrito pela pessoa (Outro) até 30 letras — agora só pelo servidor", () => assertFails(setDoc(doc(ctx("dono"), "anuncios", "a4"), anuncio({ categoria: "outros", categoriaPersonalizada: "Chácara" }))));
await t("anúncio: recusa tipo escrito com mais de 30 letras", () => assertFails(setDoc(doc(ctx("dono"), "anuncios", "a5"), anuncio({ categoria: "outros", categoriaPersonalizada: "x".repeat(31) }))));
await t("negócio: ponto do endereço (geo) no Brasil — agora só pelo servidor", () => assertFails(setDoc(doc(ctx("dono"), "negocios", "dono_lojinha"), neg({ tipo: "lojinha", geo: { lat: -27.595, lng: -48.548 } }))));
await t("negócio: recusa geo fora do Brasil", () => assertFails(setDoc(doc(ctx("dono"), "negocios", "dono_lojinha"), neg({ tipo: "lojinha", geo: { lat: 48.85, lng: 2.35 } }))));
await t("negócio: recusa geo com campo a mais", () => assertFails(setDoc(doc(ctx("dono"), "negocios", "dono_lojinha"), neg({ tipo: "lojinha", geo: { lat: -27.5, lng: -48.5, precisao: 5 } }))));
await t("anúncio: ponto do endereço (geo) — agora só pelo servidor", () => assertFails(setDoc(doc(ctx("dono"), "anuncios", "a6"), anuncio({ geo: { lat: -27.6, lng: -48.52 } }))));
await t("anúncio: recusa geo como texto", () => assertFails(setDoc(doc(ctx("dono"), "anuncios", "a7"), anuncio({ geo: { lat: "-27.6", lng: -48.52 } }))));
await t("anúncio: recusa campo desconhecido", () => assertFails(setDoc(doc(ctx("dono"), "anuncios", "a3"), anuncio({ estado: "SC" }))));
await t("anúncio: preço e números de verdade passam — agora só pelo servidor", () => assertFails(setDoc(doc(ctx("dono"), "anuncios", "aNum1"), anuncio({ preco: 2500, condominio: 450.5, iptu: 90, quartos: 2, suites: 1, banheiros: 2, vagas: 1, area: 68.5, hospedes: 4, ativo: true, mobiliado: false }))));
await t("anúncio: preço negativo é recusado", () => assertFails(setDoc(doc(ctx("dono"), "anuncios", "aNum2"), anuncio({ preco: -100 }))));
await t("anúncio: quartos como texto é recusado", () => assertFails(setDoc(doc(ctx("dono"), "anuncios", "aNum3"), anuncio({ quartos: "dois" }))));
await t("anúncio: área absurda é recusada", () => assertFails(setDoc(doc(ctx("dono"), "anuncios", "aNum4"), anuncio({ area: 99999999999 }))));
await t("anúncio: 'ativo' como texto é recusado", () => assertFails(setDoc(doc(ctx("dono"), "anuncios", "aNum5"), anuncio({ ativo: "sim" }))));
await t("anúncio: finalidade fora da lista é recusada", () => assertFails(setDoc(doc(ctx("dono"), "anuncios", "aNum6"), anuncio({ finalidade: "permuta" }))));
await t("anúncio: tipo de imóvel fora da lista é recusado", () => assertFails(setDoc(doc(ctx("dono"), "anuncios", "aNum7"), anuncio({ categoria: "castelo" }))));
await t("usuário: endereço completo na parte privada", () => assertSucceeds(setDoc(doc(ctx("ana"), "usuarios", "ana"), { cidade: "Florianópolis", uf: "SC", cidadeIbge: 4205407, endereco: { cep: "88010001", uf: "SC", cidade: "Florianópolis", cidadeIbge: 4205407, bairro: "Centro", rua: "Rua A", numero: "1", complemento: "" } }, { merge: true })));
await t("usuário: outra pessoa não lê o endereço", () => assertFails(getDoc(doc(ctx("bia"), "usuarios", "ana"))));


// ===================== ETAPA 4: avaliações, denúncias, suporte e atendimento =====================
const par = (a, b) => (a < b ? `${a}_${b}` : `${b}_${a}`);
await semRegras(async (db) => {
  await setDoc(doc(db, "usuarios", "nova"), { uid: "nova", nome: "Nova", criadoEm: Timestamp.now(), aceiteTermos: true });
  await setDoc(doc(db, "usuarios", "edu"), { uid: "edu", nome: "Edu", criadoEm: antigo, aceiteTermos: true });
  for (const u of ["ana", "bia", "nova", "edu"]) await setDoc(doc(db, "conversas", par(u, "dono")), { participantes: [u, "dono"].sort(), falaram: { [u]: true, dono: u !== "edu" } });
  await setDoc(doc(db, "vinculos", par("ana", "dono")), { participantes: [par("ana", "dono").split("_")].flat(), de: "ana", para: "dono", tipoDe: "amigo", tipoPara: "amigo", status: "aceito" });
  await setDoc(doc(db, "conversas", par("ana", "bia"), "mensagens", "m1"), { remetenteId: "bia", texto: "oi", criadoEm: antigo });
  await setDoc(doc(db, "conversas", par("ana", "bia")), { participantes: ["ana", "bia"], falaram: { ana: true, bia: true } });
});
// Avaliações, resumo das notas, respostas e reclamações: desde 09/12/2026 quem grava é o servidor (função
// "avaliacoes"; teste t-avaliacoes-servidor.mjs). Aqui: ninguém grava direto e todos leem.
async function avaliarNeg(quem, idAval, nota = 5) {
  const db = ctx(quem), b = writeBatch(db);
  b.set(doc(db, "avaliacoes", idAval), { tipo: "negocio", autorId: quem, alvoId: "dono", negocioId: "dono_servicos", nota, comentario: "", chaves: ["neg_dono_servicos"], criadoEm: serverTimestamp() });
  b.set(doc(db, "notas", "neg_dono_servicos"), { total: 1, soma: nota, n1: 0, n2: 0, n3: 0, n4: 0, n5: 0, [`n${nota}`]: 1, ultima: idAval });
  return b.commit();
}
await t("avaliação: nem quem pode avaliar grava direto (só o servidor)", () => assertFails(avaliarNeg("ana", "n_dono_servicos_ana")));
await t("avaliação: resumo das notas não se grava direto", () => assertFails(setDoc(doc(ctx("ana"), "notas", "neg_dono_servicos"), { total: 1, soma: 5, n5: 1 })));
await semRegras(async (db) => {
  await setDoc(doc(db, "avaliacoes", "n_dono_servicos_bia"), { tipo: "negocio", autorId: "bia", alvoId: "dono", negocioId: "dono_servicos", nota: 1, comentario: "Ruim", chaves: ["neg_dono_servicos"], criadoEm: Timestamp.now() });
  await setDoc(doc(db, "notas", "neg_dono_servicos"), { total: 1, soma: 1, n1: 1, n2: 0, n3: 0, n4: 0, n5: 0, ultima: "n_dono_servicos_bia" });
});
await t("avaliação: todos leem a avaliação e o resumo", async () => { await assertSucceeds(getDoc(doc(ctx("ana"), "avaliacoes", "n_dono_servicos_bia"))); await assertSucceeds(getDoc(doc(ctx("ana"), "notas", "neg_dono_servicos"))); });
await t("avaliação: o autor não edita direto", () => assertFails(updateDoc(doc(ctx("bia"), "avaliacoes", "n_dono_servicos_bia"), { nota: 5, atualizadoEm: serverTimestamp() })));
await t("reclamação: o negócio não responde direto", () => assertFails(setDoc(doc(ctx("dono"), "reclamacoes", "n_dono_servicos_bia"), { texto: "Vamos resolver", autorId: "dono", criadoEm: serverTimestamp() })));
await t("reclamação: todos leem a resposta", async () => { await semRegras((db) => setDoc(doc(db, "reclamacoes", "n_dono_servicos_bia"), { texto: "Vamos resolver", autorId: "dono", criadoEm: Timestamp.now() })); await assertSucceeds(getDoc(doc(ctx("edu"), "reclamacoes", "n_dono_servicos_bia"))); });
await t("reclamação: o cliente não marca resolvida direto", () => assertFails(updateDoc(doc(ctx("bia"), "reclamacoes", "n_dono_servicos_bia"), { resolvido: true, resolvidoEm: serverTimestamp() })));

const den = (extra) => ({ tipo: "mensagem", alvoId: "bia", itemId: "m1", conversaId: par("ana", "bia"), autorId: "ana", motivo: "spam", detalhe: "", trecho: "oi", status: "nova", criadoEm: serverTimestamp(), ...extra });
await t("denúncia: mensagem com contexto (ids antes e depois)", () => assertSucceeds(setDoc(doc(ctx("ana"), "denuncias", "mensagem_m1_ana"), den({ contexto: ["m0", "m1", "m2"] }))));
await t("denúncia: contexto com mais de 12 ids é recusado", () => assertFails(setDoc(doc(ctx("ana"), "denuncias", "mensagem_m1_ana"), den({ contexto: Array.from({ length: 13 }, (_, i) => "m" + i) }))));
await t("denúncia: contexto com coisa que não é id de mensagem é recusado", () => assertFails(setDoc(doc(ctx("ana"), "denuncias", "mensagem_m1_ana"), den({ contexto: ["m0", "texto inventado com espaço"] }))));
await t("denúncia: contexto só vale para mensagem", () => assertFails(setDoc(doc(ctx("ana"), "denuncias", "perfil_bia_ana"), { tipo: "perfil", alvoId: "bia", itemId: "bia", autorId: "ana", motivo: "spam", status: "nova", criadoEm: serverTimestamp(), contexto: ["x"] })));
await t("denúncia: moderação abre a mensagem do contexto (uma por vez)", async () => { await semRegras((db) => setDoc(doc(db, "admins", "mod"), { nome: "Mod", papel: "moderacao" })); await assertSucceeds(getDoc(doc(ctx("mod"), "conversas", par("ana", "bia"), "mensagens", "m1"))); });

async function abrirConversaSuporte(quem, uid, extra = {}, comMensagem = true) {
  const db = ctx(quem), b = writeBatch(db), id = "eq_" + uid + "_" + Math.random().toString(36).slice(2, 7);
  b.set(doc(db, "suporte", id), { uid, nome: "Ana", assunto: "Sobre seu anúncio", categoria: "negocio", status: "respondido", criadoEm: serverTimestamp(), atualizadoEm: serverTimestamp(), ultimaDe: "equipe", abertoPor: quem, atendidoPor: quem, ...extra });
  if (comMensagem) b.set(doc(db, "suporte", id, "mensagens", "inicio"), { autorId: quem, equipe: true, texto: "Olá! Aqui é o suporte.", em: serverTimestamp() });
  await b.commit();
  return id;
}
let idSup = "";
await t("suporte: a equipe abre conversa com um usuário", async () => { idSup = await abrirConversaSuporte("adm", "ana"); });
await t("suporte: o usuário vê a conversa aberta pela equipe", () => assertSucceeds(getDoc(doc(ctx("ana"), "suporte", idSup))));
await t("suporte: o usuário lê a mensagem da equipe", () => assertSucceeds(getDoc(doc(ctx("ana"), "suporte", idSup, "mensagens", "inicio"))));
// Desde 09/12/2026 a pessoa escreve, encerra e reabre pelo servidor (função "suporte", t-suporte-servidor.mjs).
await t("suporte: o usuário NÃO responde direto (só pelo servidor)", async () => { const db = ctx("ana"), b = writeBatch(db); b.set(doc(db, "suporte", idSup, "mensagens", "r1"), { autorId: "ana", equipe: false, texto: "Obrigada!", em: serverTimestamp() }); b.update(doc(db, "suporte", idSup), { status: "aberto", atualizadoEm: serverTimestamp(), ultimaDe: "usuario" }); await assertFails(b.commit()); });
const msgSup = (quem, extra) => setDoc(doc(ctx(quem), "suporte", idSup, "mensagens", "ax" + Math.random().toString(36).slice(2, 8)), { autorId: quem, equipe: quem === "adm", texto: "", em: serverTimestamp(), ...extra });
await t("suporte: o usuário NÃO manda anexo direto", () => assertFails(msgSup("ana", { anexo: { tipo: "imagem", url: "data:image/jpeg;base64,AAAA", nome: "print.jpg" } })));
await t("suporte: equipe manda vídeo pelo Storage (pasta da equipe)", () => assertSucceeds(msgSup("adm", { anexo: { tipo: "video", url: "https://firebasestorage.googleapis.com/v0/b/helpfloripa-61e0d.firebasestorage.app/o/suporte%2Fequipe_adm%2Fv.mp4?alt=media", nome: "tela.mp4" } })));
await t("suporte: equipe: anexo de outra pasta do Storage é recusado", () => assertFails(msgSup("adm", { anexo: { tipo: "imagem", url: "https://firebasestorage.googleapis.com/v0/b/helpfloripa-61e0d.firebasestorage.app/o/negocios%2Fbia_servicos.jpg?alt=media", nome: "x.jpg" } })));
await t("suporte: equipe responde com foto", () => assertSucceeds(msgSup("adm", { texto: "Veja como fazer", anexo: { tipo: "imagem", url: "data:image/jpeg;base64,AAAA", nome: "passo.jpg" } })));
await t("suporte: recusa anexo de outro site", () => assertFails(msgSup("adm", { anexo: { tipo: "imagem", url: "https://exemplo.com/x.jpg" } })));
await t("suporte: recusa PNG/HTML em data:", () => assertFails(msgSup("adm", { anexo: { tipo: "arquivo", url: "data:text/html;base64,PGgxPg==" } })));
await t("suporte: recusa mensagem vazia sem anexo", () => assertFails(msgSup("adm", {})));
await t("suporte: recusa anexo grande demais", () => assertFails(msgSup("adm", { anexo: { tipo: "imagem", url: "data:image/jpeg;base64," + "A".repeat(760000) } })));
await t("suporte: outra pessoa não lê", () => assertFails(getDoc(doc(ctx("bia"), "suporte", idSup))));
await t("suporte: usuário comum não abre conversa em nome de outro", () => assertFails(abrirConversaSuporte("bia", "ana")));
await t("suporte: equipe não abre sem a primeira mensagem", () => assertFails(abrirConversaSuporte("adm", "ana", {}, false)));
await t("suporte: equipe não abre para conta que não existe", () => assertFails(abrirConversaSuporte("adm", "fantasma")));
await t("suporte: quem abre pode ficar como responsável", () => assertSucceeds(abrirConversaSuporte("adm", "bia", { responsavel: "adm", responsavelNome: "Adm", assumidoEm: serverTimestamp() })));
await t("suporte: não põe outra pessoa como responsável ao abrir", () => assertFails(abrirConversaSuporte("adm", "bia", { responsavel: "mod", responsavelNome: "Mod", assumidoEm: serverTimestamp() })));
await t("suporte: abertoPor precisa ser quem abre", () => assertFails(abrirConversaSuporte("adm", "ana", { abertoPor: "mod" })));

// ---------- suporte nacional: prioridade, fila, notas internas e respostas prontas ----------
// Desde 09/12/2026 a pessoa abre o chamado pelo servidor (função "suporte": limite de 3 em andamento, 5 por dia e a
// prioridade; testes em t-suporte-servidor.mjs). Aqui: ninguém abre direto, e os chamados de teste nascem "pelo servidor".
async function chamadoSrv(uid, extra = {}, id = "sn_" + Math.random().toString(36).slice(2, 8)) {
  await semRegras(async (db) => {
    await setDoc(doc(db, "suporte", id), { uid, nome: uid, email: uid + "@t.com", assunto: "Preciso de ajuda", categoria: "conta", prioridade: "normal", status: "aberto", criadoEm: Timestamp.now(), atualizadoEm: Timestamp.now(), ultimaDe: "usuario", ...extra });
    await setDoc(doc(db, "suporte", id, "mensagens", "inicio"), { autorId: uid, equipe: false, texto: "Detalhes do problema", em: Timestamp.now() });
  });
  return id;
}
const abrirDireto = (uid, extra = {}) => { const db = ctx(uid), b = writeBatch(db), id = "dx_" + Math.random().toString(36).slice(2, 8);
  b.set(doc(db, "suporte", id), { uid, nome: uid, email: uid + "@t.com", assunto: "Preciso de ajuda", categoria: "conta", status: "aberto", criadoEm: serverTimestamp(), atualizadoEm: serverTimestamp(), ultimaDe: "usuario", ...extra });
  b.set(doc(db, "suporte", id, "mensagens", "inicio"), { autorId: uid, equipe: false, texto: "Detalhes do problema", em: serverTimestamp() });
  return b.commit(); };
await t("suporte: abrir chamado direto é recusado (só pelo servidor)", () => assertFails(abrirDireto("ana")));
await t("suporte: abrir SOS direto também é recusado", () => assertFails(abrirDireto("ana", { categoria: "sos", prioridade: "urgente" })));
const idFila = await chamadoSrv("ana", { categoria: "golpe", prioridade: "urgente" });
await t("suporte: a pessoa lê o próprio chamado", () => assertSucceeds(getDoc(doc(ctx("ana"), "suporte", idFila))));
await t("suporte: a pessoa não encerra direto", () => assertFails(updateDoc(doc(ctx("ana"), "suporte", idFila), { status: "fechado", atualizadoEm: serverTimestamp(), ultimaDe: "usuario" })));
await t("suporte: a lista suporte_abertos não existe mais (ninguém grava)", () => assertFails(setDoc(doc(ctx("ana"), "suporte_abertos", "ana"), { ids: [idFila], ultimo: idFila, acao: "entrou", atualizadoEm: serverTimestamp() })));
await t("fila: a equipe pega o chamado (assume)", () => assertSucceeds(updateDoc(doc(ctx("adm"), "suporte", idFila), { responsavel: "adm", responsavelNome: "Adm", assumidoEm: serverTimestamp() })));
await t("fila: a equipe transfere de setor e escala para os donos", () => assertSucceeds(updateDoc(doc(ctx("adm"), "suporte", idFila), { categoria: "denuncia", escalonadoPara: "donos", prioridade: "alta" })));
await t("fila: escalar para um lugar que não existe é recusado", () => assertFails(updateDoc(doc(ctx("adm"), "suporte", idFila), { escalonadoPara: "estagiario" })));
await t("fila: a equipe responde e marca a 1ª resposta", async () => {
  const db = ctx("adm"), b = writeBatch(db);
  b.set(doc(db, "suporte", idFila, "mensagens", "r1"), { autorId: "adm", equipe: true, texto: "Estamos verificando.", em: serverTimestamp() });
  b.update(doc(db, "suporte", idFila), { status: "respondido", ultimaDe: "equipe", atendidoPor: "adm", atualizadoEm: serverTimestamp(), primeiraRespostaEm: serverTimestamp() });
  await assertSucceeds(b.commit());
});
await t("fila: quem abriu não mexe na prioridade", () => assertFails(updateDoc(doc(ctx("ana"), "suporte", idFila), { prioridade: "urgente", atualizadoEm: serverTimestamp(), ultimaDe: "usuario", status: "aberto" })));
const nota = (quem, extra) => setDoc(doc(ctx(quem), "suporte", idFila, "notas", "n" + Math.random().toString(36).slice(2, 7)), { autorId: quem, nome: quem, texto: "Golpe conhecido, ver denúncia #ABC", em: serverTimestamp(), ...extra });
await t("notas internas: a equipe escreve", () => assertSucceeds(nota("adm")));
await t("notas internas: a pessoa do chamado NÃO lê", () => assertFails(getDocs(collection(ctx("ana"), "suporte", idFila, "notas"))));
await t("notas internas: a pessoa do chamado NÃO escreve", () => assertFails(nota("ana")));
await t("notas internas: a equipe lê", () => assertSucceeds(getDocs(collection(ctx("adm"), "suporte", idFila, "notas"))));
const resposta = (quem, extra) => setDoc(doc(ctx(quem), "suporte_respostas", "rp1"), { titulo: "Pix não caiu", texto: "Olá! O Pix pode levar até 30 minutos.", categoria: "pagamento", autorId: quem, autorNome: quem, em: serverTimestamp(), ...extra });
await t("respostas prontas: a equipe cria", () => assertSucceeds(resposta("adm")));
await t("respostas prontas: usuário comum não cria nem lê", async () => { await assertFails(resposta("ana")); await assertFails(getDoc(doc(ctx("ana"), "suporte_respostas", "rp1"))); });
await t("respostas prontas: a equipe apaga", () => assertSucceeds(deleteDoc(doc(ctx("adm"), "suporte_respostas", "rp1"))));

const atend = (a) => updateDoc(doc(ctx("bia"), "perfis_publicos", "bia"), { atendimento: a });
await t("atendimento: a pessoa NÃO grava direto (só pelo servidor)", () => assertFails(atend({ horario: { dias: [1, 2, 3, 4, 5, 6], inicio: "08:00", fim: "18:00" }, semana: ["", "08:00-18:00", "08:00-18:00", "08:00-18:00", "08:00-18:00", "08:00-17:00", "09:00-12:00"], almoco: "12:00-13:00", ausente: true, mensagem: "Férias", volta: Timestamp.fromMillis(Date.now() + 5 * 864e5) })));
await t("atendimento: nem os 7 dias", () => assertFails(atend({ semana: ["10:00-14:00", "08:00-18:00", "08:00-18:00", "08:00-18:00", "08:00-18:00", "08:00-18:00", "08:00-12:00"], almoco: null, volta: null, ausente: false })));
await t("perfil público: a gravação com TUDO junto também só pelo servidor", () => assertFails(updateDoc(doc(ctx("bia"), "perfis_publicos", "bia"), { nome: "Bia Souza", bio: "Bio completa da Bia", cidade: "Florianópolis", uf: "SC", cidadeIbge: 4205407, busca: ["bia", "souza", "bia", "s", "so", "sou", "souz", "b", "bi", "x", "y", "z"], socialVisibilidade: "amigos", duoCapa: "rosa", fotoPerfil: "data:image/jpeg;base64,AAAA", fotoCapa: "data:image/jpeg;base64,AAAA", atualizadoEm: serverTimestamp(), atendimento: { horario: { dias: [1, 2, 3, 4, 5, 6], inicio: "08:00", fim: "18:00" }, semana: ["", "08:00-18:00", "08:00-18:00", "08:00-18:00", "08:00-18:00", "08:00-17:00", "09:00-12:00"], almoco: "12:00-13:00", ausente: true, mensagem: "Férias", volta: Timestamp.fromMillis(Date.now() + 5 * 864e5) } })));
await t("atendimento: recusa hora inválida", () => assertFails(atend({ semana: ["", "25:00-26:00", "", "", "", "", ""] })));
await t("atendimento: recusa texto solto num dia", () => assertFails(atend({ semana: ["", "8h às 18h", "", "", "", "", ""] })));
await t("atendimento: recusa número no lugar do texto", () => assertFails(atend({ semana: ["", 8, "", "", "", "", ""] })));
await t("atendimento: recusa semana com 8 dias", () => assertFails(atend({ semana: ["", "", "", "", "", "", "", "08:00-18:00"] })));
await t("atendimento: recusa semana em mapa", () => assertFails(atend({ semana: { 1: "08:00-18:00" } })));
await t("atendimento: recusa almoço em formato errado", () => assertFails(atend({ almoco: "12h-13h" })));
await t("atendimento: recusa volta em texto", () => assertFails(atend({ volta: "20/10" })));
await t("atendimento: recusa campo desconhecido", () => assertFails(atend({ feriados: [] })));
await t("atendimento: nem o formato antigo direto (só pelo servidor)", () => assertFails(atend({ horario: { dias: [1, 3], inicio: "10:00", fim: "16:00" }, ausente: false, mensagem: "" })));


// ===================== ETAPA 5: conferência geral (o que já existia antes) =====================
// Mensagens: participante, limite diário (ritmo/{uid}) gravado junto, bloqueio.
async function mandarMsg(quem, conv, texto, primeira) {
  const db = ctx(quem), b = writeBatch(db);
  b.set(doc(collection(db, "conversas", conv, "mensagens")), { remetenteId: quem, texto, criadoEm: serverTimestamp() });
  if (primeira) b.set(doc(db, "ritmo", quem), { inicio: serverTimestamp(), msg: 1, pub: 0, com: 0, parc: 0, ultimaEm: serverTimestamp(), ultimoTipo: "msg" });
  else b.set(doc(db, "ritmo", quem), { msg: increment(1), ultimaEm: serverTimestamp(), ultimoTipo: "msg" }, { merge: true });
  return b.commit();
}
const convAB = par("ana", "bia");
await t("mensagem: participante manda (com o limite diário junto)", () => assertSucceeds(mandarMsg("ana", convAB, "Oi Bia", true)));
await t("mensagem: segunda mensagem soma 1 no limite", () => assertSucceeds(mandarMsg("ana", convAB, "Tudo bem?", false)));
await t("mensagem: sem contar no limite diário é recusada", () => assertFails(setDoc(doc(collection(ctx("ana"), "conversas", convAB, "mensagens")), { remetenteId: "ana", texto: "x", criadoEm: serverTimestamp() })));
await t("mensagem: quem não participa não manda", () => assertFails(mandarMsg("edu", convAB, "intruso", true)));
await t("mensagem: quem não participa não lê", () => assertFails(getDocs(collection(ctx("edu"), "conversas", convAB, "mensagens"))));
// Pedido do chat: só o cartão montado pelo servidor (pedidos_chat), da própria pessoa, para esta conversa, sem mudar nada.
const cartaoPed = { tipo: "delivery", titulo: "Pedido · Lanche", sub: "2 itens", preco: "R$ 30,00", link: "delivery.html?negocio=bia_delivery&de=mensagens", pedidoChat: "pc1",
  pedido: { itens: [{ nome: "X-Burger", qtd: 2, preco: 15 }], subtotal: 30, taxa: 0, total: 30, obs: "", modo: "retirada", endereco: "", pagamento: "pix", troco: null, cupom: null, prazo: "" } };
await semRegras(async (db) => {
  await setDoc(doc(db, "pedidos_chat", "pc1"), { clienteId: "ana", donoId: "bia", negocioId: "bia_delivery", conversaId: convAB, cartao: cartaoPed, presenteId: null, criadoEm: Timestamp.now() });
  await setDoc(doc(db, "pedidos_chat", "pc2"), { clienteId: "edu", donoId: "bia", negocioId: "bia_delivery", conversaId: par("bia", "edu"), cartao: { ...cartaoPed, pedidoChat: "pc2" }, presenteId: null, criadoEm: Timestamp.now() });
});
async function mandarCartao(quem, conv, cartao) {
  const db = ctx(quem), b = writeBatch(db);
  b.set(doc(collection(db, "conversas", conv, "mensagens")), { remetenteId: quem, texto: "", tipoArquivo: "cartao", cartao, criadoEm: serverTimestamp() });
  b.set(doc(db, "ritmo", quem), { msg: increment(1), ultimaEm: serverTimestamp(), ultimoTipo: "msg" }, { merge: true });
  return b.commit();
}
await t("pedido do chat: o cartão montado pelo servidor vai", () => assertSucceeds(mandarCartao("ana", convAB, cartaoPed)));
await t("pedido do chat: cartão com preço mudado é recusado", () => assertFails(mandarCartao("ana", convAB, { ...cartaoPed, pedido: { ...cartaoPed.pedido, total: 1, itens: [{ nome: "X-Burger", qtd: 2, preco: 0.5 }] } })));
await t("pedido do chat: cartão de pedido sem passar pelo servidor é recusado", () => { const { pedidoChat, ...sem } = cartaoPed; return assertFails(mandarCartao("ana", convAB, sem)); });
await t("pedido do chat: o pedido de outra pessoa não vai", () => assertFails(mandarCartao("ana", convAB, { ...cartaoPed, pedidoChat: "pc2" })));
await t("pedido do chat: nem em outra conversa", () => assertFails(mandarCartao("bia", convAB, cartaoPed)));
await t("pedido do chat: cartão sem pedido (negócio) vai", () => assertSucceeds(mandarCartao("ana", convAB, { tipo: "delivery", titulo: "Lanche", link: "delivery.html?negocio=x" })));
await semRegras((db) => setDoc(doc(db, "conversas", convAB, "mensagens", "mPed"), { remetenteId: "ana", texto: "", tipoArquivo: "cartao", cartao: cartaoPed, criadoEm: antigo }));
const stCard = (status, refMsg = "mPed", tipo = "delivery") => ({ tipo, status, refMsg, titulo: "Pedido · Lanche" });
await t("cartões: o negócio muda o andamento do pedido", async () => { await assertSucceeds(mandarMsg("bia", convAB, "Recebi", true)); await assertSucceeds(mandarCartao("bia", convAB, stCard("preparando"))); await semRegras((db) => deleteDoc(doc(db, "ritmo", "bia"))); });
await t("cartões: o cliente só cancela", async () => { await assertSucceeds(mandarCartao("ana", convAB, stCard("cancelado"))); await assertFails(mandarCartao("ana", convAB, stCard("entregue"))); });
await t("cartões: andamento de pedido que não existe é recusado", () => assertFails(mandarCartao("bia", convAB, stCard("entregue", "naoExiste"))));
await t("cartões: andamento com outro tipo ou status inventado é recusado", async () => { await assertFails(mandarCartao("bia", convAB, stCard("entregue", "mPed", "lojinha"))); await assertFails(mandarCartao("bia", convAB, stCard("pago"))); });
// Cartões do chat (13/12/2026): cada tipo só com os seus campos e ligado a algo que existe.
await semRegras(async (db) => {
  await setDoc(doc(db, "sos", "sosAna000001"), { uid: "ana", nome: "Ana Silva", tipo: "saude", status: "aberto", avisados: ["bia"], ajudanteId: "", criadoEm: Timestamp.now() });
  await setDoc(doc(db, "sos", "sosBia000001"), { uid: "bia", nome: "Bia", tipo: "saude", status: "atendido", avisados: ["ana"], ajudanteId: "ana", criadoEm: Timestamp.now() });
  await setDoc(doc(db, "pets", "petBia000001"), { donoId: "bia", nome: "Rex", especie: "cao", status: "perdido", visivel: true });
  await setDoc(doc(db, "pets", "petAna000001"), { donoId: "ana", nome: "Mimi", especie: "gato", status: "perdido", visivel: true });
  await setDoc(doc(db, "pets_achados", "achAna00001"), { autorId: "ana", especie: "cao", status: "ativo" });
  await setDoc(doc(db, "pets_achados", "achBia00001"), { autorId: "bia", especie: "gato", status: "ativo" });
  await setDoc(doc(db, "presentes", "preAna00001"), { de: "ana", para: "bia", tipo: "mimo", mimo: "coracao", status: "pendente" });
  await setDoc(doc(db, "presentes", "preVale0001"), { de: "edu", deNome: "Edu", para: "ana", tipo: "vale", negocioId: "bia_servicos", donoId: "bia", status: "aceito" });
  await setDoc(doc(db, "corridas", "corAna00001"), { clienteId: "ana", servico: "entrega", destinatarioId: "bia", paraId: "", status: "procurando" });
  await setDoc(doc(db, "locais_vivos", "vivoAna0001"), { uid: "ana", conv: convAB, participantes: ["ana", "bia"], lat: -27.6, lng: -48.5, ate: Timestamp.now(), parado: false });
  await setDoc(doc(db, "stories", "flashBia001"), { autorId: "bia", criadoEm: Timestamp.now() });
});
const pix = { tipo: "pix", chave: "ana@exemplo.com", tipoChave: "E-mail", nome: "Ana Silva", cidade: "Florianópolis", valor: 30, descricao: "Bolo" };
await t("cartões: Pix com a própria chave vai", () => assertSucceeds(mandarCartao("ana", convAB, pix)));
await t("cartões: Pix se passando pelo Help Floripa é recusado", async () => {
  await assertFails(mandarCartao("ana", convAB, { ...pix, nome: "HELP FLORIPA" }));
  await assertFails(mandarCartao("ana", convAB, { ...pix, descricao: "Plano Help  Floripa" }));
  await assertFails(mandarCartao("ana", convAB, { ...pix, chave: "61.935.934/0001-00" }));
});
await t("cartões: Pix com campo a mais ou valor negativo é recusado", async () => { await assertFails(mandarCartao("ana", convAB, { ...pix, link: "https://golpe" })); await assertFails(mandarCartao("ana", convAB, { ...pix, valor: -5 })); });
await t("cartões: chamada só com modo, resultado e duração", async () => {
  await assertSucceeds(mandarCartao("ana", convAB, { tipo: "chamada", modo: "audio", resultado: "encerrada", duracao: 65 }));
  await assertFails(mandarCartao("ana", convAB, { tipo: "chamada", modo: "audio", resultado: "encerrada", duracao: 65, titulo: "Pagar R$ 50" }));
});
await t("cartões: localização com números e endereço curto", async () => {
  await assertSucceeds(mandarCartao("ana", convAB, { tipo: "local", lat: -27.6, lng: -48.5, precisao: 10, endereco: "Rua A" }));
  await assertFails(mandarCartao("ana", convAB, { tipo: "local", lat: "x", lng: -48.5 }));
});
await t("cartões: localização ao vivo só a minha e desta conversa", async () => {
  await assertSucceeds(mandarCartao("ana", convAB, { tipo: "local_vivo", id: "vivoAna0001", minutos: 60 }));
  await assertFails(mandarCartao("bia", convAB, { tipo: "local_vivo", id: "vivoAna0001", minutos: 60 }));
});
await t("cartões: Help de quem pediu para quem está na lista", async () => {
  await assertSucceeds(mandarCartao("ana", convAB, { tipo: "sos", id: "sosAna000001", sosTipo: "saude", nome: "Ana Silva" }));
  await assertFails(mandarCartao("bia", convAB, { tipo: "sos", id: "sosAna000001", sosTipo: "saude", nome: "Ana Silva" }));
  await assertFails(mandarCartao("ana", convAB, { tipo: "sos", id: "sosAna000001", sosTipo: "violencia", nome: "Ana Silva" }));
  await assertFails(mandarCartao("ana", convAB, { tipo: "sos", id: "naoExiste0001", sosTipo: "saude", nome: "Ana" }));
});
await t("cartões: 'estou indo ajudar' só de quem está ajudando", async () => {
  await assertSucceeds(mandarCartao("ana", convAB, { tipo: "sos", id: "sosBia000001", sosTipo: "saude", nome: "Bia", acao: "ajudando" }));
  await assertFails(mandarCartao("ana", convAB, { tipo: "sos", id: "sosAna000001", sosTipo: "saude", nome: "Ana Silva", acao: "ajudando" }));
});
await t("cartões: pet — vi, achei e pode ser o meu", async () => {
  await assertSucceeds(mandarCartao("ana", convAB, { tipo: "pet", acao: "vi", petId: "petBia000001", nome: "Rex" }));
  await assertSucceeds(mandarCartao("ana", convAB, { tipo: "pet", acao: "achado", petId: "petBia000001", achadoId: "achAna00001", nota: 80, nome: "Rex" }));
  await assertSucceeds(mandarCartao("ana", convAB, { tipo: "pet", acao: "dono", petId: "petAna000001", achadoId: "achBia00001", nota: 75, nome: "Mimi" }));
});
await t("cartões: pet de mentira é recusado", async () => {
  await assertFails(mandarCartao("ana", convAB, { tipo: "pet", acao: "vi", petId: "petAna000001", nome: "Mimi" }));
  await assertFails(mandarCartao("ana", convAB, { tipo: "pet", acao: "vi", petId: "petBia000001", nome: "Outro nome" }));
  await assertFails(mandarCartao("ana", convAB, { tipo: "pet", acao: "achado", petId: "petBia000001", achadoId: "achBia00001", nota: 80, nome: "Rex" }));
  await assertFails(mandarCartao("ana", convAB, { tipo: "pet", acao: "vi", petId: "petBia000001", nome: "Rex", nota: 500 }));
});
await t("cartões: presente só de quem deu, para quem recebe", async () => {
  await assertSucceeds(mandarCartao("ana", convAB, { tipo: "presente", id: "preAna00001", ptipo: "mimo", resumo: "Um coração", emoji: "❤️" }));
  await assertFails(mandarCartao("bia", convAB, { tipo: "presente", id: "preAna00001", ptipo: "mimo", resumo: "Um coração", emoji: "❤️" }));
  await assertFails(mandarCartao("ana", convAB, { tipo: "presente", id: "preAna00001", ptipo: "pix", resumo: "R$ 500 em dinheiro", emoji: "💸" }));
  await assertFails(mandarCartao("ana", convAB, { tipo: "presente", id: "naoExiste0001", ptipo: "mimo", resumo: "x" }));
});
await t("cartões: vale-presente vai de quem recebeu para o negócio", async () => {
  await assertSucceeds(mandarCartao("ana", convAB, { tipo: "presente", id: "preVale0001", ptipo: "vale", resumo: "Vale", emoji: "🎟️", acao: "usar", deNome: "Edu" }));
  await assertFails(mandarCartao("ana", convAB, { tipo: "presente", id: "preVale0001", ptipo: "vale", resumo: "Vale", emoji: "🎟️", acao: "usar", deNome: "Outro" }));
});
await t("cartões: entrega só de quem pediu, para quem recebe", async () => {
  const en = { tipo: "entrega", id: "corAna00001", servico: "entrega", titulo: "Entrega: bolo", de: "Centro", para: "Trindade", papel: "destinatario" };
  await assertSucceeds(mandarCartao("ana", convAB, en));
  await assertFails(mandarCartao("bia", convAB, en));
  await assertFails(mandarCartao("ana", convAB, { ...en, papel: "entregador", valor: 20 }));
  await assertFails(mandarCartao("ana", convAB, { ...en, servico: "corrida" }));
});
await t("cartões: flash ligado ao flash de verdade", async () => {
  await assertSucceeds(mandarCartao("ana", convAB, { tipo: "flash", acao: "reacao", flashId: "flashBia001", autorId: "bia", nome: "Bia", emoji: "🔥" }));
  await assertFails(mandarCartao("ana", convAB, { tipo: "flash", acao: "reacao", flashId: "flashBia001", autorId: "edu", nome: "Edu" }));
});
await t("cartões: publicação só com o link do Diário", async () => {
  await assertSucceeds(mandarCartao("ana", convAB, { tipo: "publicacao", titulo: "Oi", sub: "Publicação de Bia", link: "feed.html?post=abc123" }));
  await assertFails(mandarCartao("ana", convAB, { tipo: "publicacao", titulo: "Oi", link: "https://golpe.com" }));
});
await t("cartões: negócio com link do site e tipo conhecido", async () => {
  await assertSucceeds(mandarCartao("ana", convAB, { tipo: "servicos", titulo: "Orçamento · Bia", sub: "Pintura", preco: "Urgente", link: "servicos.html?negocio=bia_servicos&de=mensagens", solicitacao: { servicos: ["Pintura"] } }));
  await assertFails(mandarCartao("ana", convAB, { tipo: "servicos", titulo: "Bia", link: "https://golpe.com/servicos.html?x=1" }));
  await assertFails(mandarCartao("ana", convAB, { tipo: "banco", titulo: "Seu banco", link: "servicos.html?x=1" }));
});
await t("pedido do chat: quem pediu e o negócio leem", async () => { await assertSucceeds(getDoc(doc(ctx("ana"), "pedidos_chat", "pc1"))); await assertSucceeds(getDoc(doc(ctx("bia"), "pedidos_chat", "pc1"))); });
await t("pedido do chat: outra pessoa não lê", () => assertFails(getDoc(doc(ctx("edu"), "pedidos_chat", "pc1"))));
await t("pedido do chat: ninguém grava pelo site", () => assertFails(setDoc(doc(ctx("ana"), "pedidos_chat", "pc3"), { clienteId: "ana", donoId: "bia", conversaId: convAB, cartao: cartaoPed })));
// Reações nas mensagens (cada um só a própria).
await semRegras((db) => setDoc(doc(db, "conversas", convAB, "mensagens", "mReac"), { remetenteId: "bia", texto: "oi", criadoEm: antigo }));
const mReac = (q) => doc(ctx(q), "conversas", convAB, "mensagens", "mReac");
await t("reação no chat: participante reage (mesmo depois de 10 min)", () => assertSucceeds(updateDoc(mReac("ana"), { "reacoes.ana": "❤️" })));
await t("reação no chat: quem enviou também reage", () => assertSucceeds(updateDoc(mReac("bia"), { "reacoes.bia": "😂" })));
await t("reação no chat: troca o emoji", () => assertSucceeds(updateDoc(mReac("ana"), { "reacoes.ana": "🔥" })));
await t("reação no chat: não mexe na reação da outra pessoa", () => assertFails(updateDoc(mReac("ana"), { "reacoes.bia": "👍" })));
await t("reação no chat: emoji fora da lista é recusado", () => assertFails(updateDoc(mReac("ana"), { "reacoes.ana": "💩" })));
await t("reação no chat: não muda o texto junto", () => assertFails(updateDoc(mReac("ana"), { "reacoes.ana": "👍", texto: "mudei" })));
await t("reação no chat: quem não participa não reage", () => assertFails(updateDoc(mReac("edu"), { "reacoes.edu": "👍" })));
await t("reação no chat: tira a própria", () => assertSucceeds(updateDoc(mReac("ana"), { "reacoes.ana": deleteField() })));
await t("mensagem: não se passa por outra pessoa", async () => { const db = ctx("ana"), b = writeBatch(db); b.set(doc(collection(db, "conversas", convAB, "mensagens")), { remetenteId: "bia", texto: "fake", criadoEm: serverTimestamp() }); b.set(doc(db, "ritmo", "ana"), { msg: increment(1), ultimaEm: serverTimestamp(), ultimoTipo: "msg" }, { merge: true }); await assertFails(b.commit()); });
await t("mensagem: citação de mensagem real é aceita", async () => { const db = ctx("ana"), b = writeBatch(db); b.set(doc(collection(db, "conversas", convAB, "mensagens")), { remetenteId: "ana", texto: "respondendo", resposta: { id: "m1", texto: "oi", remetenteId: "bia" }, criadoEm: serverTimestamp() }); b.set(doc(db, "ritmo", "ana"), { msg: increment(1), ultimaEm: serverTimestamp(), ultimoTipo: "msg" }, { merge: true }); await assertSucceeds(b.commit()); });
await t("mensagem: citação inventada (autor errado) é recusada", async () => { const db = ctx("ana"), b = writeBatch(db); b.set(doc(collection(db, "conversas", convAB, "mensagens")), { remetenteId: "ana", texto: "x", resposta: { id: "m1", texto: "oi", remetenteId: "ana" }, criadoEm: serverTimestamp() }); b.set(doc(db, "ritmo", "ana"), { msg: increment(1), ultimaEm: serverTimestamp(), ultimoTipo: "msg" }, { merge: true }); await assertFails(b.commit()); });
await semRegras((db) => setDoc(doc(db, "bloqueios", "bia_ana"), { bloqueadorId: "bia", bloqueadoId: "ana" }));
await t("mensagem: com bloqueio, ninguém manda", () => assertFails(mandarMsg("ana", convAB, "oi?", false)));
await semRegras(async (db) => { const { deleteDoc } = await import("firebase/firestore"); await deleteDoc(doc(db, "bloqueios", "bia_ana")); });
await t("conversa: cada um marca só a própria leitura", () => assertSucceeds(updateDoc(doc(ctx("ana"), "conversas", convAB), { "lidoEm.ana": serverTimestamp() })));
await t("conversa: não marca a leitura da outra pessoa", () => assertFails(updateDoc(doc(ctx("ana"), "conversas", convAB), { "lidoEm.bia": serverTimestamp() })));
await t("conversa: marca a própria entrega (✓✓)", () => assertSucceeds(updateDoc(doc(ctx("ana"), "conversas", convAB), { "entregueEm.ana": serverTimestamp() })));
await t("conversa: não marca a entrega da outra pessoa", () => assertFails(updateDoc(doc(ctx("ana"), "conversas", convAB), { "entregueEm.bia": serverTimestamp() })));
await t("conversa: marca os próprios áudios ouvidos", () => assertSucceeds(updateDoc(doc(ctx("ana"), "conversas", convAB), { "ouvidos.ana": ["m1", "m2"] })));
await t("conversa: não marca áudio ouvido pela outra pessoa", () => assertFails(updateDoc(doc(ctx("ana"), "conversas", convAB), { "ouvidos.bia": ["m1"] })));
await t("conversa: lista de ouvidos tem no máximo 50", () => assertFails(updateDoc(doc(ctx("ana"), "conversas", convAB), { "ouvidos.ana": Array.from({ length: 51 }, (_, i) => "m" + i) })));

// Chat da equipe: grupo, conversa individual, anexos, citar e reações.
await semRegras((db) => setDoc(doc(db, "admins", "mod2"), { nome: "Mod 2", papel: "suporte" }));
await t("equipe: manda no grupo", () => assertSucceeds(setDoc(doc(ctx("adm"), "equipe_chat", "g1"), { autorId: "adm", nome: "Adm", texto: "Bom dia", em: serverTimestamp() })));
await t("equipe: quem não é da equipe não lê o grupo", () => assertFails(getDoc(doc(ctx("ana"), "equipe_chat", "g1"))));
await t("equipe: citar uma mensagem", () => assertSucceeds(setDoc(doc(ctx("mod"), "equipe_chat", "g2"), { autorId: "mod", nome: "Mod", texto: "Combinado", resposta: { id: "g1", autorId: "adm", nome: "Adm", texto: "Bom dia" }, em: serverTimestamp() })));
await t("equipe: reagir com emoji (só a própria reação)", () => assertSucceeds(updateDoc(doc(ctx("mod"), "equipe_chat", "g1"), { "reacoes.mod": "👍" })));
await t("equipe: não reage em nome de outra pessoa", () => assertFails(updateDoc(doc(ctx("mod"), "equipe_chat", "g1"), { "reacoes.adm": "👍" })));
await t("equipe: emoji fora da lista é recusado", () => assertFails(updateDoc(doc(ctx("mod"), "equipe_chat", "g1"), { "reacoes.mod": "💩" })));
await t("equipe: tirar a própria reação", () => assertSucceeds(updateDoc(doc(ctx("mod"), "equipe_chat", "g1"), { "reacoes.mod": deleteField() })));
await t("equipe: não edita o texto de uma mensagem", () => assertFails(updateDoc(doc(ctx("adm"), "equipe_chat", "g1"), { texto: "editado" })));
const parEq = par("adm", "mod");
await t("equipe: abre conversa individual", () => assertSucceeds(setDoc(doc(ctx("adm"), "equipe_dm", parEq), { participantes: parEq.split("_"), ultimaEm: serverTimestamp(), ultimaTexto: "Oi", ultimoAutor: "adm", lidoEm: {} })));
await t("equipe: manda na conversa individual com anexo de áudio (gravado junto)", async () => {
  const db = ctx("adm"), b = writeBatch(db);
  b.set(doc(db, "equipe_anexos", "ax1"), { autorId: "adm", conversa: parEq, dados: "data:audio/webm;codecs=opus;base64,AAAA", em: serverTimestamp() });
  b.set(doc(db, "equipe_dm", parEq, "mensagens", "d1"), { autorId: "adm", nome: "Adm", texto: "", tipoArquivo: "audio", anexo: "ax1", nomeArquivo: "audio", tamanho: 4, duracao: 3, em: serverTimestamp() });
  await assertSucceeds(b.commit());
});
await t("equipe: a outra pessoa da conversa ouve o anexo", () => assertSucceeds(getDoc(doc(ctx("mod"), "equipe_anexos", "ax1"))));
await t("equipe: terceira pessoa da equipe não lê a conversa individual", () => assertFails(getDoc(doc(ctx("mod2"), "equipe_dm", parEq, "mensagens", "d1"))));
await t("equipe: terceira pessoa da equipe não abre o anexo", () => assertFails(getDoc(doc(ctx("mod2"), "equipe_anexos", "ax1"))));
await t("equipe: anexo de outra conversa é recusado", async () => {
  const db = ctx("adm"), b = writeBatch(db);
  b.set(doc(db, "equipe_anexos", "ax2"), { autorId: "adm", conversa: "equipe", dados: "data:image/png;base64,AAAA", em: serverTimestamp() });
  b.set(doc(db, "equipe_dm", parEq, "mensagens", "d2"), { autorId: "adm", nome: "Adm", texto: "", tipoArquivo: "imagem", anexo: "ax2", em: serverTimestamp() });
  await assertFails(b.commit());
});
await t("equipe: reage na conversa individual", () => assertSucceeds(updateDoc(doc(ctx("mod"), "equipe_dm", parEq, "mensagens", "d1"), { "reacoes.mod": "❤️" })));
await t("equipe: marca a leitura da conversa individual", () => assertSucceeds(updateDoc(doc(ctx("mod"), "equipe_dm", parEq), { "lidoEm.mod": serverTimestamp() })));
await t("equipe: não marca a leitura do outro", () => assertFails(updateDoc(doc(ctx("mod"), "equipe_dm", parEq), { [`lidoEm.${parEq.split("_").find((x) => x !== "mod")}`]: serverTimestamp() })));
await t("equipe: não põe o outro como autor da última mensagem", () => assertFails(updateDoc(doc(ctx("mod"), "equipe_dm", parEq), { ultimoAutor: parEq.split("_").find((x) => x !== "mod"), ultimaTexto: "falso" })));

// Editar e apagar mensagens (para todos fica "apagou esta mensagem"; o conteúdo abre por 24 horas).
// Só até 10 minutos depois de enviar: "recente" = enviada há 1 minuto.
const recente = Timestamp.fromMillis(Date.now() - 60e3), passou = Timestamp.fromMillis(Date.now() - 11 * 60e3);
await semRegras(async (db) => {
  await setDoc(doc(db, "conversas", convAB, "mensagens", "e1"), { remetenteId: "ana", texto: "Oi Bia", criadoEm: recente });
  await setDoc(doc(db, "conversas", convAB, "mensagens", "e2"), { remetenteId: "ana", texto: "foto", tipoArquivo: "imagem", arquivoUrl: "data:image/png;base64,AAAA", criadoEm: recente });
  await setDoc(doc(db, "conversas", convAB, "mensagens", "e3"), { remetenteId: "ana", texto: "", tipoArquivo: "cartao", cartao: { nome: "x" }, criadoEm: recente });
  await setDoc(doc(db, "admins", "mod"), { nome: "Mod", papel: "moderacao" }, { merge: true });
});
const editar = (quem, id, texto, edicoes) => updateDoc(doc(ctx(quem), "conversas", convAB, "mensagens", id), { texto, editadaEm: serverTimestamp(), edicoes });
await t("editar: quem enviou edita (guarda o texto de antes)", () => assertSucceeds(editar("ana", "e1", "Oi Bia!", [{ texto: "Oi Bia", em: recente }])));
await t("editar: segunda edição mantém a primeira", async () => { const m = (await getDoc(doc(ctx("ana"), "conversas", convAB, "mensagens", "e1"))).data(); await assertSucceeds(editar("ana", "e1", "Oi Bia!!", [...m.edicoes, { texto: m.texto, em: m.editadaEm }])); });
await t("editar: não reescreve o histórico", async () => { const m = (await getDoc(doc(ctx("ana"), "conversas", convAB, "mensagens", "e1"))).data(); await assertFails(editar("ana", "e1", "x", [{ texto: "outra coisa", em: recente }, m.edicoes[1], { texto: m.texto, em: m.editadaEm }])); });
await t("editar: versão anterior com texto inventado é recusada", async () => { const m = (await getDoc(doc(ctx("ana"), "conversas", convAB, "mensagens", "e1"))).data(); await assertFails(editar("ana", "e1", "x", [...m.edicoes, { texto: "nunca disse", em: m.editadaEm }])); });
await t("editar: a outra pessoa não edita", () => assertFails(editar("bia", "e1", "hack", [{ texto: "Oi Bia!!", em: recente }])));
await t("editar: legenda de foto", () => assertSucceeds(editar("ana", "e2", "foto da obra", [{ texto: "foto", em: recente }])));
await t("editar: não troca a foto junto", () => assertFails(updateDoc(doc(ctx("ana"), "conversas", convAB, "mensagens", "e2"), { arquivoUrl: "data:image/png;base64,BBBB" })));
await t("editar: cartão não se edita", () => assertFails(editar("ana", "e3", "x", [{ texto: "", em: recente }])));
async function apagarTodos(quem, id, conteudo) {
  const db = ctx(quem), b = writeBatch(db);
  b.set(doc(db, "conversas", convAB, "mensagens", id), { remetenteId: quem, criadoEm: recente, apagada: { por: quem, em: serverTimestamp() } });
  b.set(doc(db, "conversas", convAB, "apagadas", id), { remetenteId: quem, conteudo, apagadaEm: serverTimestamp() });
  return b.commit();
}
await t("apagar p/ todos: a outra pessoa não apaga", () => assertFails(apagarTodos("bia", "e2", { texto: "foto da obra", tipoArquivo: "imagem", arquivoUrl: "data:image/png;base64,AAAA" })));
await t("apagar p/ todos: conteúdo inventado é recusado", () => assertFails(apagarTodos("ana", "e2", { texto: "outra", tipoArquivo: "imagem", arquivoUrl: "data:image/png;base64,AAAA" })));
await t("conversa: um dos dois não apaga a conversa inteira", () => assertFails(deleteDoc(doc(ctx("ana"), "conversas", convAB))));
await t("apagar p/ todos: sem guardar o conteúdo é recusado", () => assertFails(updateDoc(doc(ctx("ana"), "conversas", convAB, "mensagens", "e2"), { texto: deleteField(), tipoArquivo: deleteField(), arquivoUrl: deleteField(), edicoes: deleteField(), editadaEm: deleteField(), apagada: { por: "ana", em: serverTimestamp() } })));
await t("apagar p/ todos: cópia com cartão que a mensagem não tinha é recusada", () => assertFails(apagarTodos("ana", "e2", { texto: "foto da obra", tipoArquivo: "imagem", arquivoUrl: "data:image/png;base64,AAAA", edicoes: [{ texto: "foto", em: recente }], cartao: { tipo: "pix", valor: 999 } })));
await t("apagar p/ todos: cópia com histórico de edição trocado é recusada", () => assertFails(apagarTodos("ana", "e2", { texto: "foto da obra", tipoArquivo: "imagem", arquivoUrl: "data:image/png;base64,AAAA", edicoes: [{ texto: "nunca disse", em: recente }] })));
await t("apagar p/ todos: quem enviou apaga (foto)", () => assertSucceeds(apagarTodos("ana", "e2", { texto: "foto da obra", tipoArquivo: "imagem", arquivoUrl: "data:image/png;base64,AAAA", edicoes: [{ texto: "foto", em: recente }] })));
await t("apagar p/ todos: os dois veem a mensagem apagada (24 h)", async () => { await assertSucceeds(getDoc(doc(ctx("ana"), "conversas", convAB, "apagadas", "e2"))); await assertSucceeds(getDoc(doc(ctx("bia"), "conversas", convAB, "apagadas", "e2"))); });
await t("apagar p/ todos: quem não participa não vê", () => assertFails(getDoc(doc(ctx("edu"), "conversas", convAB, "apagadas", "e2"))));
await t("apagar p/ todos: mensagem apagada não se edita", () => assertFails(editar("ana", "e2", "volta", [{ texto: "", em: recente }])));
await t("apagar p/ todos: ninguém apaga o conteúdo antes das 24 h", () => assertFails(deleteDoc(doc(ctx("ana"), "conversas", convAB, "apagadas", "e2"))));
await t("apagar p/ todos: quem recebeu marca como denunciada", () => assertSucceeds(updateDoc(doc(ctx("bia"), "conversas", convAB, "apagadas", "e2"), { denunciada: true })));
await t("apagar p/ todos: quem apagou não marca nem muda o conteúdo", async () => { await assertFails(updateDoc(doc(ctx("ana"), "conversas", convAB, "apagadas", "e2"), { denunciada: true })); await assertFails(updateDoc(doc(ctx("bia"), "conversas", convAB, "apagadas", "e2"), { conteudo: {} })); });
await t("apagar p/ todos: a moderação abre o conteúdo", () => assertSucceeds(getDoc(doc(ctx("mod"), "conversas", convAB, "apagadas", "e2"))));
await semRegras((db) => setDoc(doc(db, "conversas", convAB, "apagadas", "velha"), { remetenteId: "ana", conteudo: { texto: "x" }, apagadaEm: Timestamp.fromMillis(Date.now() - 25 * 36e5) }));
await semRegras((db) => setDoc(doc(db, "conversas", convAB, "apagadas", "velhaDen"), { remetenteId: "ana", conteudo: { texto: "x" }, apagadaEm: Timestamp.fromMillis(Date.now() - 25 * 36e5), denunciada: true }));
await t("apagar p/ todos: depois de 24 h ninguém da conversa lê", async () => { await assertFails(getDoc(doc(ctx("ana"), "conversas", convAB, "apagadas", "velha"))); await assertFails(getDoc(doc(ctx("bia"), "conversas", convAB, "apagadas", "velha"))); });
await t("apagar p/ todos: depois de 24 h qualquer um dos dois apaga de vez", () => assertSucceeds(deleteDoc(doc(ctx("bia"), "conversas", convAB, "apagadas", "velha"))));
await semRegras(async (db) => {
  await setDoc(doc(db, "conversas", convAB, "apagadas", "velhaDenAntes"), { remetenteId: "ana", conteudo: { texto: "x" }, apagadaEm: Timestamp.fromMillis(Date.now() - 25 * 36e5) });
  await setDoc(doc(db, "denuncias", "mensagem_velhaDenAntes_bia"), { tipo: "mensagem", alvoId: "ana", itemId: "velhaDenAntes", conversaId: convAB, autorId: "bia", motivo: "outro", status: "nova", criadoEm: recente });
});
await t("apagar p/ todos: denunciada antes de apagar também fica (existe a denúncia)", () => assertFails(deleteDoc(doc(ctx("ana"), "conversas", convAB, "apagadas", "velhaDenAntes"))));
await t("apagar p/ todos: a moderação apaga a denunciada quando quiser", () => assertSucceeds(deleteDoc(doc(ctx("mod"), "conversas", convAB, "apagadas", "velhaDenAntes"))));
await t("apagar p/ todos: denunciada fica para a moderação", async () => { await assertFails(deleteDoc(doc(ctx("ana"), "conversas", convAB, "apagadas", "velhaDen"))); await assertSucceeds(getDoc(doc(ctx("mod"), "conversas", convAB, "apagadas", "velhaDen"))); });
await semRegras(async (db) => { await setDoc(doc(db, "conversas", convAB, "mensagens", "v1"), { remetenteId: "ana", texto: "de 11 minutos atrás", criadoEm: passou }); });
await t("10 min: depois de 10 minutos não edita", () => assertFails(updateDoc(doc(ctx("ana"), "conversas", convAB, "mensagens", "v1"), { texto: "mudou", editadaEm: serverTimestamp(), edicoes: [{ texto: "de 11 minutos atrás", em: passou }] })));
await t("10 min: depois de 10 minutos não apaga para todos", async () => { const db = ctx("ana"), b = writeBatch(db); b.set(doc(db, "conversas", convAB, "mensagens", "v1"), { remetenteId: "ana", criadoEm: passou, apagada: { por: "ana", em: serverTimestamp() } }); b.set(doc(db, "conversas", convAB, "apagadas", "v1"), { remetenteId: "ana", conteudo: { texto: "de 11 minutos atrás" }, apagadaEm: serverTimestamp() }); await assertFails(b.commit()); });
await t("10 min: depois de 10 minutos não apaga de vez", () => assertFails(deleteDoc(doc(ctx("ana"), "conversas", convAB, "mensagens", "v1"))));
await semRegras(async (db) => { await setDoc(doc(db, "conversas", convAB, "mensagens", "dv1"), { remetenteId: "ana", texto: "apago já", criadoEm: Timestamp.now() }); });
await t("apagar de vez (10 min): sem guardar a cópia é recusado", () => assertFails(deleteDoc(doc(ctx("ana"), "conversas", convAB, "mensagens", "dv1"))));
await t("apagar de vez (10 min): com a cópia em apagadas/ na mesma gravação", async () => {
  const db = ctx("ana"), b = writeBatch(db);
  b.delete(doc(db, "conversas", convAB, "mensagens", "dv1"));
  b.set(doc(db, "conversas", convAB, "apagadas", "dv1"), { remetenteId: "ana", conteudo: { texto: "apago já" }, apagadaEm: serverTimestamp() });
  await assertSucceeds(b.commit());
});
await t("apagar de vez: a moderação abre a cópia", () => assertSucceeds(getDoc(doc(ctx("mod"), "conversas", convAB, "apagadas", "dv1"))));
await t("apagar para mim: fica só na própria conta", () => assertSucceeds(setDoc(doc(ctx("bia"), "usuarios", "bia"), { ocultasMsg: { [convAB]: ["e1"] } }, { merge: true })));

// Chat da equipe: editar e apagar.
await semRegras(async (db) => {
  await setDoc(doc(db, "equipe_chat", "q1"), { autorId: "adm", nome: "Adm", texto: "Reunião 10h", em: recente });
  await setDoc(doc(db, "equipe_dm", parEq, "mensagens", "q2"), { autorId: "adm", nome: "Adm", texto: "Oi", em: recente });
});
await t("equipe: edita a própria mensagem", () => assertSucceeds(updateDoc(doc(ctx("adm"), "equipe_chat", "q1"), { texto: "Reunião 11h", editadaEm: serverTimestamp(), edicoes: [{ texto: "Reunião 10h", em: recente }] })));
await t("equipe: não edita a de outra pessoa", () => assertFails(updateDoc(doc(ctx("mod"), "equipe_chat", "q1"), { texto: "x", editadaEm: serverTimestamp(), edicoes: [{ texto: "Reunião 11h", em: recente }] })));
async function apagarEq(quem, ref, conversa, conteudo, base) {
  const db = ctx(quem), b = writeBatch(db);
  b.set(doc(db, ...ref), { autorId: quem, nome: "Adm", em: recente, apagada: { por: quem, em: serverTimestamp() } });
  b.set(doc(db, "equipe_apagadas", ref[ref.length - 1]), { autorId: quem, conversa, conteudo, apagadaEm: serverTimestamp() });
  return b.commit();
}
await t("equipe: outra pessoa não apaga para todos", () => assertFails(apagarEq("mod", ["equipe_chat", "q1"], "equipe", { texto: "Reunião 11h" })));
await t("equipe: apaga para todos no grupo", async () => { const m = (await getDoc(doc(ctx("adm"), "equipe_chat", "q1"))).data(); await assertSucceeds(apagarEq("adm", ["equipe_chat", "q1"], "equipe", { texto: m.texto, edicoes: m.edicoes })); });
await t("equipe: todos do grupo veem a apagada (24 h)", () => assertSucceeds(getDoc(doc(ctx("mod2"), "equipe_apagadas", "q1"))));
await t("equipe: apagar na conversa individual", () => assertSucceeds(apagarEq("adm", ["equipe_dm", parEq, "mensagens", "q2"], parEq, { texto: "Oi" })));
await t("equipe: terceira pessoa não vê a apagada da individual", () => assertFails(getDoc(doc(ctx("mod2"), "equipe_apagadas", "q2"))));
await t("equipe: conteúdo de outra conversa é recusado", () => assertFails(apagarEq("adm", ["equipe_dm", parEq, "mensagens", "d1"], "equipe", { texto: "" })));
await semRegras((db) => setDoc(doc(db, "equipe_chat", "q3"), { autorId: "adm", nome: "Adm", texto: "Antiga", em: passou }));
await t("equipe 10 min: depois de 10 minutos não edita", () => assertFails(updateDoc(doc(ctx("adm"), "equipe_chat", "q3"), { texto: "x", editadaEm: serverTimestamp(), edicoes: [{ texto: "Antiga", em: passou }] })));
await t("equipe 10 min: depois de 10 minutos não apaga para todos", async () => { const db = ctx("adm"), b = writeBatch(db); b.set(doc(db, "equipe_chat", "q3"), { autorId: "adm", nome: "Adm", em: passou, apagada: { por: "adm", em: serverTimestamp() } }); b.set(doc(db, "equipe_apagadas", "q3"), { autorId: "adm", conversa: "equipe", conteudo: { texto: "Antiga" }, apagadaEm: serverTimestamp() }); await assertFails(b.commit()); });
await t("equipe 10 min: reagir continua liberado", () => assertSucceeds(updateDoc(doc(ctx("mod"), "equipe_chat", "q3"), { "reacoes.mod": "👍" })));
await t("equipe: ninguém apaga o conteúdo antes das 24 h", () => assertFails(deleteDoc(doc(ctx("adm"), "equipe_apagadas", "q1"))));

// Canais da equipe por setor (equipe_canais) e situação no painel (equipe_presenca.status).
const msgCanal = (quem, texto = "Golpe novo no Pix") => ({ autorId: quem, nome: quem, texto, em: serverTimestamp() });
const resumoCanal = (quem) => ({ ultimaEm: serverTimestamp(), ultimaTexto: "Golpe novo", ultimoAutor: quem, ultimoNome: quem, mencoes: [] });
await t("canais: suporte escreve no canal Segurança", () => assertSucceeds(setDoc(doc(ctx("mod2"), "equipe_canais", "seguranca", "mensagens", "c1"), msgCanal("mod2"))));
await t("canais: resumo do canal (última mensagem)", () => assertSucceeds(setDoc(doc(ctx("mod2"), "equipe_canais", "seguranca"), resumoCanal("mod2"))));
await t("canais: resumo em nome de outra pessoa é recusado", () => assertFails(setDoc(doc(ctx("mod2"), "equipe_canais", "seguranca"), resumoCanal("adm"))));
await t("canais: resumo com campo a mais é recusado", () => assertFails(setDoc(doc(ctx("mod2"), "equipe_canais", "seguranca"), { ...resumoCanal("mod2"), lidoPor: [] })));
await t("canais: toda a equipe lê o canal", () => assertSucceeds(getDoc(doc(ctx("mod"), "equipe_canais", "seguranca", "mensagens", "c1"))));
await t("canais: quem não é da equipe não lê", () => assertFails(getDoc(doc(ctx("ana"), "equipe_canais", "seguranca", "mensagens", "c1"))));
await t("canais: quem não é da equipe não escreve", () => assertFails(setDoc(doc(ctx("ana"), "equipe_canais", "seguranca", "mensagens", "c2"), msgCanal("ana"))));
await t("canais: canal que não existe é recusado", () => assertFails(setDoc(doc(ctx("adm"), "equipe_canais", "festa", "mensagens", "c3"), msgCanal("adm"))));
await t("canais: só os donos escrevem em Avisos", () => assertFails(setDoc(doc(ctx("mod"), "equipe_canais", "avisos", "mensagens", "c4"), msgCanal("mod", "Aviso"))));
await t("canais: dono escreve em Avisos", () => assertSucceeds(setDoc(doc(ctx("adm"), "equipe_canais", "avisos", "mensagens", "c5"), msgCanal("adm", "Reunião sexta"))));
await t("canais: moderação não muda o resumo de Avisos", () => assertFails(setDoc(doc(ctx("mod"), "equipe_canais", "avisos"), resumoCanal("mod"))));
await t("canais: reagir em mensagem do canal", () => assertSucceeds(updateDoc(doc(ctx("mod"), "equipe_canais", "avisos", "mensagens", "c5"), { "reacoes.mod": "👍" })));
await t("canais: anexo no canal (foto)", async () => {
  const db = ctx("mod2"), b = writeBatch(db);
  b.set(doc(db, "equipe_anexos", "axc1"), { autorId: "mod2", conversa: "canal-conta", dados: "data:image/png;base64,AAAA", em: serverTimestamp() });
  b.set(doc(db, "equipe_canais", "conta", "mensagens", "c6"), { autorId: "mod2", nome: "mod2", texto: "", tipoArquivo: "imagem", anexo: "axc1", em: serverTimestamp() });
  await assertSucceeds(b.commit());
});
await t("canais: toda a equipe abre o anexo do canal", () => assertSucceeds(getDoc(doc(ctx("mod"), "equipe_anexos", "axc1"))));
await t("canais: anexo de outro canal é recusado", async () => {
  const db = ctx("mod2"), b = writeBatch(db);
  b.set(doc(db, "equipe_anexos", "axc2"), { autorId: "mod2", conversa: "canal-conta", dados: "data:image/png;base64,AAAA", em: serverTimestamp() });
  b.set(doc(db, "equipe_canais", "negocios", "mensagens", "c7"), { autorId: "mod2", nome: "mod2", texto: "", tipoArquivo: "imagem", anexo: "axc2", em: serverTimestamp() });
  await assertFails(b.commit());
});
await semRegras((db) => setDoc(doc(db, "equipe_canais", "negocios", "mensagens", "c8"), { autorId: "adm", nome: "Adm", texto: "Perfil duplicado", em: recente }));
await t("canais: edita a própria mensagem (10 min)", () => assertSucceeds(updateDoc(doc(ctx("adm"), "equipe_canais", "negocios", "mensagens", "c8"), { texto: "Perfil duplicado: resolvido", editadaEm: serverTimestamp(), edicoes: [{ texto: "Perfil duplicado", em: recente }] })));
await t("canais: apaga para todos (conteúdo por 24 h)", async () => {
  const m = (await getDoc(doc(ctx("adm"), "equipe_canais", "negocios", "mensagens", "c8"))).data();
  await assertSucceeds(apagarEq("adm", ["equipe_canais", "negocios", "mensagens", "c8"], "canal-negocios", { texto: m.texto, edicoes: m.edicoes }));
});
await t("canais: a equipe vê a apagada do canal", () => assertSucceeds(getDoc(doc(ctx("mod2"), "equipe_apagadas", "c8"))));
await t("canais: apagada apontando outro canal é recusada", () => assertFails(apagarEq("adm", ["equipe_canais", "seguranca", "mensagens", "c1"], "canal-negocios", { texto: "Golpe novo no Pix" })));
const pres = (quem, extra) => ({ nome: quem, em: serverTimestamp(), secao: "suporte", item: null, itemNome: null, ...extra });
await t("presença: marca \"Em pausa\"", () => assertSucceeds(setDoc(doc(ctx("mod"), "equipe_presenca", "mod"), pres("mod", { status: "pausa" }))));
await t("presença: \"Fora do turno\"", () => assertSucceeds(setDoc(doc(ctx("mod"), "equipe_presenca", "mod"), pres("mod", { status: "fora" }))));
await t("presença: situação inventada é recusada", () => assertFails(setDoc(doc(ctx("mod"), "equipe_presenca", "mod"), pres("mod", { status: "ferias" }))));
await t("presença: sem situação continua valendo (versão antiga)", () => assertSucceeds(setDoc(doc(ctx("mod"), "equipe_presenca", "mod"), pres("mod"))));

// Suporte do usuário e avisos.
await t("suporte: chamado da Bia (aberto pelo servidor) com a primeira mensagem", async () => { await chamadoSrv("bia", { nome: "Bia", email: "bia@t.com", assunto: "Ajuda com a conta" }, "cb1"); await assertSucceeds(getDoc(doc(ctx("bia"), "suporte", "cb1", "mensagens", "inicio"))); });
await t("suporte: usuário não escreve como equipe", () => assertFails(setDoc(doc(ctx("bia"), "suporte", "cb1", "mensagens", "x"), { autorId: "bia", equipe: true, texto: "oficial", em: serverTimestamp() })));
await t("suporte: equipe responde", async () => {
  const db = ctx("mod2"), b = writeBatch(db);
  b.set(doc(db, "suporte", "cb1", "mensagens", "r1"), { autorId: "mod2", equipe: true, texto: "Vamos ver!", em: serverTimestamp() });
  b.update(doc(db, "suporte", "cb1"), { status: "respondido", atualizadoEm: serverTimestamp(), ultimaDe: "equipe", atendidoPor: "mod2" });
  await assertSucceeds(b.commit());
});
await t("suporte: usuário guarda a leitura na própria conta", () => assertSucceeds(setDoc(doc(ctx("bia"), "usuarios", "bia"), { suporteLido: { cb1: serverTimestamp() } }, { merge: true })));
await t("aviso: a equipe envia", () => assertSucceeds(setDoc(doc(ctx("adm"), "avisos", "av1"), { uid: "bia", titulo: "Olá", texto: "Bem-vinda", tipo: "info", por: "adm", em: serverTimestamp(), lidoEm: null })));
await t("aviso: quem recebeu lê e marca como lido", async () => { await assertSucceeds(getDoc(doc(ctx("bia"), "avisos", "av1"))); await assertSucceeds(updateDoc(doc(ctx("bia"), "avisos", "av1"), { lidoEm: serverTimestamp() })); });
await t("aviso: outra pessoa não lê", () => assertFails(getDoc(doc(ctx("ana"), "avisos", "av1"))));
await t("aviso: usuário comum não envia aviso", () => assertFails(setDoc(doc(ctx("ana"), "avisos", "av2"), { uid: "bia", titulo: "Falso", texto: "x", tipo: "grave", por: "ana", em: serverTimestamp(), lidoEm: null })));


// Foto do grupo do chat da equipe.
const fotoP = "data:image/jpeg;base64,/9j/4AAQ";
await t("equipe: troca a foto do grupo", () => assertSucceeds(setDoc(doc(ctx("mod2"), "equipe_info", "grupo"), { foto: fotoP, por: "mod2", em: serverTimestamp() })));
await t("equipe: todos da equipe veem a foto do grupo", () => assertSucceeds(getDoc(doc(ctx("adm"), "equipe_info", "grupo"))));
await t("equipe: quem não é da equipe não vê nem troca a foto", async () => { await assertFails(getDoc(doc(ctx("ana"), "equipe_info", "grupo"))); await assertFails(setDoc(doc(ctx("ana"), "equipe_info", "grupo"), { foto: fotoP, por: "ana", em: serverTimestamp() })); });
await t("equipe: foto de outro site é recusada", () => assertFails(setDoc(doc(ctx("adm"), "equipe_info", "grupo"), { foto: "https://exemplo.com/a.jpg", por: "adm", em: serverTimestamp() })));
await t("equipe: só o documento 'grupo'", () => assertFails(setDoc(doc(ctx("adm"), "equipe_info", "outro"), { foto: fotoP, por: "adm", em: serverTimestamp() })));
await t("equipe: tirar a foto do grupo", () => assertSucceeds(setDoc(doc(ctx("adm"), "equipe_info", "grupo"), { foto: null, por: "adm", em: serverTimestamp() })));

// Diário: várias fotos (2 a 4) numa publicação; salvos ficam na própria conta.
async function publicar(quem, dadosPub) {
  const db = ctx(quem), b = writeBatch(db);
  b.set(doc(collection(db, "diario")), { autorId: quem, nome: "", fotoPerfil: "", texto: "", criadoEm: serverTimestamp(), ...dadosPub });
  b.set(doc(db, "ritmo", quem), { inicio: serverTimestamp(), msg: 0, pub: 1, com: 0, parc: 0, ultimaEm: serverTimestamp(), ultimoTipo: "pub" });
  return b.commit();
}
const fP = (n) => "data:image/jpeg;base64,/9j/" + "A".repeat(n);
await t("diário: publicação com local", () => assertSucceeds(publicar("bia", { texto: "Na praia", local: { nome: "Jurerê, Florianópolis", lat: -27.44, lng: -48.5 } })));
await t("região: publicação com o estado e a cidade de quem publica", () => assertSucceeds(publicar("hele", { texto: "Oi, Floripa", autorUf: "SC", autorIbge: 4205407 })));
await t("região: estado em minúsculas é recusado", () => assertFails(publicar("ana", { autorUf: "sc" })));
await t("região: código de cidade inválido é recusado", () => assertFails(publicar("ana", { autorUf: "SC", autorIbge: "4205407" })));
await t("diário: recusa local fora do Brasil", () => assertFails(publicar("ana", { local: { nome: "Paris", lat: 48.85, lng: 2.35 } })));
await t("diário: recusa local com campo a mais", () => assertFails(publicar("ana", { local: { nome: "Centro", lat: -27.5, lng: -48.5, endereco: "Rua X, 10" } })));
await semRegras(async (db) => { const { deleteDoc: dd } = await import("firebase/firestore"); for (const u of ["edu", "nova", "dono"]) await dd(doc(db, "ritmo", u)); });
await t("diário: publica com 3 fotos", () => assertSucceeds(publicar("edu", { mediaUrl: fP(4), mediaTipo: "image", midias: [fP(4), fP(5), fP(6)] })));
const fotosN = (n) => ({ mediaUrl: fP(4), mediaTipo: "image", midias: Array.from({ length: n }, (_, i) => fP(4 + i)) });
await t("diário: 20 fotos", () => assertSucceeds(publicar("nova", fotosN(20))));
await t("diário: recusa 21 fotos", () => assertFails(publicar("dono", fotosN(21))) /* o mesmo com 20 passa, logo acima */);
await t("diário: 20 fotos com uma de outro site no meio: recusa", () => assertFails(publicar("dono", { ...fotosN(20), midias: fotosN(20).midias.map((u, i) => (i === 11 ? "https://exemplo.com/a.jpg" : u)) })));
await t("diário: duas fotos coladas numa só com espaço: recusa", () => assertFails(publicar("dono", { ...fotosN(3), midias: [fP(4), fP(5) + " https://exemplo.com/a.jpg", fP(6)] })));
await t("diário: recusa foto de outro site no meio", () => assertFails(publicar("dono", { mediaUrl: fP(4), mediaTipo: "image", midias: [fP(4), "https://exemplo.com/a.jpg"] })));
await t("diário: a primeira tem que ser a mesma da capa (mediaUrl)", () => assertFails(publicar("dono", { mediaUrl: fP(4), mediaTipo: "image", midias: [fP(9), fP(5)] })));
await t("diário: uma foto só continua igual (sem midias)", () => assertSucceeds(publicar("dono", { mediaUrl: fP(4), mediaTipo: "image" })));
await semRegras((db) => setDoc(doc(db, "diario", "pEdu"), { autorId: "edu", nome: "Edu", texto: "oi", criadoEm: antigo }));
// Estrelas: o aparelho grava só a nota (srv: true); o resumo (diario_notas) é o servidor que sobe (contadores.js).
async function estrela(quem, postId, autor, nota, antes = 0, extra = {}) {
  const ref = doc(ctx(quem), "curtidas", `${postId}_${quem}`);
  if (!nota) return deleteDoc(ref);
  if (antes) return updateDoc(ref, { nota, srv: true, atualizadoEm: serverTimestamp(), ...extra });
  return setDoc(ref, { postId, uid: quem, postAutorId: autor, nota, srv: true, criadoEm: serverTimestamp(), ...extra });
}
await t("estrelas: dá estrelas na própria publicação", () => assertSucceeds(estrela("edu", "pEdu", "edu", 5)));
await t("estrelas: não finge que é de outra pessoa (autor errado)", () => assertFails(estrela("bia", "pEdu", "bia", 5)));
await t("estrelas: outra pessoa dá 4", () => assertSucceeds(estrela("bia", "pEdu", "edu", 4)));
await t("estrelas: nota nova sem srv é recusada (o servidor não contaria)", () => assertFails(setDoc(doc(ctx("ana"), "curtidas", "pEdu_ana"), { postId: "pEdu", uid: "ana", postAutorId: "edu", nota: 3, criadoEm: serverTimestamp() })));
await t("estrelas: nota 6 é recusada", () => assertFails(estrela("ana", "pEdu", "edu", 6)));
await t("estrelas: troca de 4 para 2", () => assertSucceeds(estrela("bia", "pEdu", "edu", 2, 4)));
await t("estrelas: trocar sem srv é recusado", () => assertFails(updateDoc(doc(ctx("bia"), "curtidas", "pEdu_bia"), { nota: 3, srv: false, atualizadoEm: serverTimestamp() })));
await t("estrelas: tira a nota", () => assertSucceeds(estrela("bia", "pEdu", "edu", 0, 2)));
await t("estrelas: ninguém mexe no resumo (só o servidor)", () => assertFails(setDoc(doc(ctx("ana"), "diario_notas", "pEdu"), { total: increment(1), soma: increment(5), n5: increment(1) }, { merge: true })));
await t("estrelas: nem a moderação grava o resumo direto (recalcular = função)", () => assertFails(setDoc(doc(ctx("mod"), "diario_notas", "pEdu"), { total: 1, soma: 5, n1: 0, n2: 0, n3: 0, n4: 0, n5: 1 })));
await t("estrelas: todos leem o resumo", () => assertSucceeds(getDoc(doc(ctx("bia"), "diario_notas", "pEdu"))));
await semRegras(async (db) => { await setDoc(doc(db, "curtidas", "pAnt_ana"), { postId: "pEdu", uid: "ana", postAutorId: "edu", nota: 4 }); });
await t("estrelas: nota de antes (sem srv) ganha a marca antes de sair", async () => { await assertSucceeds(updateDoc(doc(ctx("ana"), "curtidas", "pAnt_ana"), { srv: true, atualizadoEm: serverTimestamp() })); await assertSucceeds(deleteDoc(doc(ctx("ana"), "curtidas", "pAnt_ana"))); });
await semRegras(async (db) => { await setDoc(doc(db, "curtidas", "pSumiu_ana"), { postId: "pSumiu", uid: "ana", postAutorId: "edu", nota: 4 }); });
await t("estrelas: nota de publicação que já não existe sai (limpeza de conta)", () => assertSucceeds(deleteDoc(doc(ctx("ana"), "curtidas", "pSumiu_ana"))));
await t("estrelas: outra pessoa não apaga a nota", () => assertFails(deleteDoc(doc(ctx("bia"), "curtidas", "pEdu_edu"))));
await t("diário: salvar publicação fica na própria conta", () => assertSucceeds(setDoc(doc(ctx("bia"), "usuarios", "bia"), { salvos: ["p1"] }, { merge: true })));

// Comentários: quem pode comentar, comentário fixado e reações.
await semRegras(async (db) => {
  await setDoc(doc(db, "diario", "pCom"), { autorId: "dono", nome: "Dono", texto: "post", criadoEm: antigo });
  await setDoc(doc(db, "relacoes", "bia_dono"), { tipo: "seguir", seguidorId: "bia", alvoId: "dono" });   // bia segue o dono
  await setDoc(doc(db, "relacoes", "edu_dono"), { tipo: "seguir", seguidorId: "edu", alvoId: "dono" });   // edu segue o dono...
  await setDoc(doc(db, "relacoes", "dono_edu"), { tipo: "seguir", seguidorId: "dono", alvoId: "edu" });   // ...e o dono segue o edu
  for (const u of ["ana", "bia", "edu", "dono"]) await setDoc(doc(db, "ritmo", u), { inicio: Timestamp.now(), msg: 0, pub: 0, com: 0, parc: 0 });
});
async function comentar(quem, id, extra = {}) {
  const db = ctx(quem), b = writeBatch(db);
  b.set(doc(db, "comentarios", id), { postId: "pCom", postAutorId: "dono", autorId: quem, nome: "", foto: "", texto: "oi", criadoEm: serverTimestamp(), ...extra });
  b.set(doc(db, "ritmo", quem), { com: increment(1), ultimaEm: serverTimestamp(), ultimoTipo: "com" }, { merge: true });
  return b.commit();
}
await t("comentários: todos podem comentar (padrão)", () => assertSucceeds(comentar("ana", "c1")));
await t("comentários: o dono escolhe 'só seguidores'", () => assertSucceeds(updateDoc(doc(ctx("dono"), "diario", "pCom"), { quemComenta: "seguidores" })));
await t("comentários: quem não segue não comenta", () => assertFails(comentar("ana", "c2")));
await t("comentários: seguidor comenta", () => assertSucceeds(comentar("bia", "c3")));
await t("comentários: o dono sempre comenta", () => assertSucceeds(comentar("dono", "c4")));
await t("comentários: 'seguidores que você segue' recusa quem só segue", async () => { await assertSucceeds(updateDoc(doc(ctx("dono"), "diario", "pCom"), { quemComenta: "mutuos" })); await assertFails(comentar("bia", "c5")); });
await t("comentários: 'seguidores que você segue' aceita seguidor seguido de volta", () => assertSucceeds(comentar("edu", "c6")));
await t("comentários: 'ninguém' fecha os comentários", async () => { await assertSucceeds(updateDoc(doc(ctx("dono"), "diario", "pCom"), { quemComenta: "ninguem" })); await assertFails(comentar("edu", "c7")); });
await t("comentários: valor estranho é recusado", () => assertFails(updateDoc(doc(ctx("dono"), "diario", "pCom"), { quemComenta: "amigos" })));
await t("comentários: outra pessoa não muda a regra", () => assertFails(updateDoc(doc(ctx("ana"), "diario", "pCom"), { quemComenta: "todos" })));
await t("comentários: o dono fixa e tira o fixado", async () => { await assertSucceeds(updateDoc(doc(ctx("dono"), "diario", "pCom"), { comentarioFixo: "c3" })); await assertSucceeds(updateDoc(doc(ctx("dono"), "diario", "pCom"), { comentarioFixo: null })); });
await t("comentários: o dono apaga comentário de outra pessoa", () => assertSucceeds(deleteDoc(doc(ctx("dono"), "comentarios", "c1"))));
await t("reações: reage com emoji", () => assertSucceeds(setDoc(doc(ctx("ana"), "curtidas_comentarios", "c3_ana"), { comentarioId: "c3", uid: "ana", reacao: "😂", criadoEm: serverTimestamp() })));
await t("reações: troca o emoji", () => assertSucceeds(updateDoc(doc(ctx("ana"), "curtidas_comentarios", "c3_ana"), { reacao: "❤️" })));
await t("reações: emoji fora da lista é recusado", () => assertFails(updateDoc(doc(ctx("ana"), "curtidas_comentarios", "c3_ana"), { reacao: "💩" })));
await t("reações: não troca a reação de outra pessoa", () => assertFails(updateDoc(doc(ctx("bia"), "curtidas_comentarios", "c3_ana"), { reacao: "👍" })));
await t("reações: curtida antiga (sem emoji) continua valendo", () => assertSucceeds(setDoc(doc(ctx("bia"), "curtidas_comentarios", "c3_bia"), { comentarioId: "c3", uid: "bia", criadoEm: serverTimestamp() })));
// Comentários com foto, áudio, figurinha e enquete do autor (como no Instagram).
await t("comentário: o dono abre de novo os comentários", () => assertSucceeds(updateDoc(doc(ctx("dono"), "diario", "pCom"), { quemComenta: "todos" })));
await t("comentário: com foto e sem texto", () => assertSucceeds(comentar("ana", "cFoto", { texto: "", midia: { tipo: "imagem", url: fP(200) } })));
await t("comentário: com áudio de 12 s", () => assertSucceeds(comentar("ana", "cAud", { texto: "", midia: { tipo: "audio", url: "data:audio/webm;codecs=opus;base64,GkXf", dur: 12 } })));
await t("comentário: com figurinha", () => assertSucceeds(comentar("bia", "cFig", { texto: "", midia: { tipo: "figurinha", url: "data:image/webp;base64,UklG" } })));
await t("comentário: áudio com mais de 60 s é recusado", () => assertFails(comentar("ana", "cAud2", { texto: "", midia: { tipo: "audio", url: "data:audio/webm;base64,GkXf", dur: 90 } })));
await t("comentário: foto de fora do site é recusada", () => assertFails(comentar("ana", "cFoto2", { texto: "", midia: { tipo: "imagem", url: "https://x.com/a.jpg" } })));
await t("comentário: áudio no campo de foto é recusado", () => assertFails(comentar("ana", "cFoto3", { texto: "", midia: { tipo: "imagem", url: "data:audio/webm;base64,GkXf" } })));
await t("comentário: tipo de mídia estranho é recusado", () => assertFails(comentar("ana", "cFoto4", { texto: "", midia: { tipo: "pdf", url: fP(10) } })));
await t("comentário: vazio (sem texto nem mídia) é recusado", () => assertFails(comentar("ana", "cVazio", { texto: "" })));
const enqC = { pergunta: "Qual cor?", opcoes: ["Azul", "Preto", "Branco"] };
await t("comentário: o autor da publicação faz uma enquete", () => assertSucceeds(comentar("dono", "cEnq", { texto: "", enquete: enqC })));
await t("comentário: quem não é o autor não faz enquete", () => assertFails(comentar("ana", "cEnq2", { texto: "", enquete: enqC })));
await t("comentário: enquete com 5 opções é recusada", () => assertFails(comentar("dono", "cEnq3", { texto: "", enquete: { pergunta: "?", opcoes: ["a", "b", "c", "d", "e"] } })));
await t("comentário: opção vazia é recusada", () => assertFails(comentar("dono", "cEnq4", { texto: "", enquete: { pergunta: "?", opcoes: ["a", ""] } })));
const votoC = (q, opcao, id = "cEnq", extra = {}) => setDoc(doc(ctx(q), "comentario_votos", `${id}_${q}`), { comentarioId: id, uid: q, opcao, autorId: "dono", srv: true, criadoEm: serverTimestamp(), ...extra });
await t("comentário: vota na enquete", () => assertSucceeds(votoC("ana", 1)));
await t("comentário: não vota duas vezes (não muda)", () => assertFails(votoC("ana", 2)));
await t("comentário: opção que não existe é recusada", () => assertFails(votoC("bia", 3)));
await t("comentário: voto em comentário sem enquete é recusado", () => assertFails(votoC("bia", 0, "cFoto")));
await t("comentário: bloqueado com quem fez a enquete não vota", async () => { await semRegras((db) => setDoc(doc(db, "bloqueios", "dono_edu"), { bloqueadorId: "dono", bloqueadoId: "edu" })); await assertFails(votoC("edu", 0)); await semRegras((db) => deleteDoc(doc(db, "bloqueios", "dono_edu"))); });
await t("comentário: enquete escondida não recebe voto", async () => { await semRegras(async (db) => { const x = (await getDoc(doc(db, "comentarios", "cEnq"))).data(); await setDoc(doc(db, "comentarios", "cEnqO"), { ...x, oculto: true }); }); await assertFails(votoC("bia", 0, "cEnqO")); });
await t("comentário: voto em nome de outra pessoa é recusado", () => assertFails(setDoc(doc(ctx("bia"), "comentario_votos", "cEnq_edu"), { comentarioId: "cEnq", uid: "edu", opcao: 0, autorId: "dono", srv: true, criadoEm: serverTimestamp() })));
await t("comentário: voto sem o autor do comentário é recusado", () => assertFails(votoC("bia", 0, "cEnq", { autorId: "bia" })));
await t("comentário: voto sem srv (o servidor não contaria) é recusado", () => assertFails(votoC("bia", 0, "cEnq", { srv: false })));
await t("comentário: quem votou lê o próprio voto", () => assertSucceeds(getDoc(doc(ctx("ana"), "comentario_votos", "cEnq_ana"))));
await t("comentário: o autor do comentário lê os votos", () => assertSucceeds(getDocs(query(collection(ctx("dono"), "comentario_votos"), where("autorId", "==", "dono")))));
await t("comentário: outra conta NÃO lê o voto de alguém", () => assertFails(getDoc(doc(ctx("bia"), "comentario_votos", "cEnq_ana"))));
await t("comentário: outra conta NÃO lista os votos da enquete", () => assertFails(getDocs(query(collection(ctx("bia"), "comentario_votos"), where("comentarioId", "==", "cEnq")))));
await t("comentário: voto que não existe dá para conferir (não votou)", () => assertSucceeds(getDoc(doc(ctx("bia"), "comentario_votos", "cEnq_bia"))));
await t("comentário: qualquer conta lê a contagem (só números)", () => assertSucceeds(getDoc(doc(ctx("bia"), "comentario_contas", "cEnq"))));
await t("comentário: ninguém grava a contagem", () => assertFails(setDoc(doc(ctx("dono"), "comentario_contas", "cEnq"), { n0: 50 })));
await t("comentário: quem comentou corrige o texto da foto", () => assertSucceeds(updateDoc(doc(ctx("ana"), "comentarios", "cFoto"), { texto: "olha isso", editadoEm: serverTimestamp() })));
// Comentário oculto pelo dono da publicação: vira esqueleto e o conteúdo vai para comentarios_ocultos (só quem escreveu, o dono e a moderação leem).
const ESQ = ["postId", "postAutorId", "autorId", "respostaA", "respostaAutorId", "criadoEm"];
async function ocultarComent(quem, id, mexer = (x) => x) {
  const db = ctx(quem), atual = (await getDoc(doc(db, "comentarios", id))).data();
  const esq = { oculto: true }; ESQ.forEach((k) => { if (k in atual) esq[k] = atual[k]; });
  const b = writeBatch(db);
  b.set(doc(db, "comentarios_ocultos", id), mexer({ dados: atual, autorId: atual.autorId, postAutorId: atual.postAutorId, por: quem, em: serverTimestamp() }));
  b.set(doc(db, "comentarios", id), esq);
  return b.commit();
}
async function mostrarComent(quem, id) {
  const db = ctx(quem), oc = (await getDoc(doc(db, "comentarios_ocultos", id))).data();
  const b = writeBatch(db); b.set(doc(db, "comentarios", id), oc.dados); b.delete(doc(db, "comentarios_ocultos", id));
  return b.commit();
}
await assertSucceeds(comentar("bia", "cOc", { texto: "comentário chato" }));
await t("oculto: só a troca de oculto (conteúdo continua lá) é recusada", () => assertFails(updateDoc(doc(ctx("dono"), "comentarios", "cOc"), { oculto: true })));
await t("oculto: outra pessoa não oculta", () => assertFails(ocultarComent("ana", "cOc")));
await t("oculto: cópia com texto trocado é recusada", () => assertFails(ocultarComent("dono", "cOc", (x) => ({ ...x, dados: { ...x.dados, texto: "outra coisa" } }))));
await t("oculto: o dono oculta (esqueleto + cópia)", () => assertSucceeds(ocultarComent("dono", "cOc")));
await t("oculto: qualquer conta lê o esqueleto sem o texto", async () => { const d = (await assertSucceeds(getDoc(doc(ctx("ana"), "comentarios", "cOc")))).data(); if (d.texto !== undefined || d.oculto !== true) throw new Error("esqueleto com conteúdo"); });
await t("oculto: outra conta NÃO lê o conteúdo", () => assertFails(getDoc(doc(ctx("ana"), "comentarios_ocultos", "cOc"))));
await t("oculto: quem escreveu lê o conteúdo", () => assertSucceeds(getDoc(doc(ctx("bia"), "comentarios_ocultos", "cOc"))));
await t("oculto: o dono da publicação lê o conteúdo", () => assertSucceeds(getDoc(doc(ctx("dono"), "comentarios_ocultos", "cOc"))));
await t("oculto: quem escreveu NÃO edita para pôr o texto de volta", () => assertFails(updateDoc(doc(ctx("bia"), "comentarios", "cOc"), { texto: "voltei", editadoEm: serverTimestamp() })));
await t("oculto: quem escreveu NÃO apaga a cópia com o comentário ainda oculto", () => assertFails(deleteDoc(doc(ctx("bia"), "comentarios_ocultos", "cOc"))));
await t("oculto: mostrar com texto diferente é recusado", async () => { const db = ctx("dono"), oc = (await getDoc(doc(db, "comentarios_ocultos", "cOc"))).data(); const b = writeBatch(db); b.set(doc(db, "comentarios", "cOc"), { ...oc.dados, texto: "trocado" }); b.delete(doc(db, "comentarios_ocultos", "cOc")); await assertFails(b.commit()); });
await t("oculto: o dono mostra de volta (igual ao original)", () => assertSucceeds(mostrarComent("dono", "cOc")));
await t("oculto: depois de mostrar, o texto voltou", async () => { const d = (await getDoc(doc(ctx("ana"), "comentarios", "cOc"))).data(); if (d.texto !== "comentário chato") throw new Error("texto não voltou"); });
await t("oculto: oculta de novo e quem escreveu apaga comentário + cópia", async () => { await assertSucceeds(ocultarComent("dono", "cOc")); const db = ctx("bia"), b = writeBatch(db); b.delete(doc(db, "comentarios", "cOc")); b.delete(doc(db, "comentarios_ocultos", "cOc")); await assertSucceeds(b.commit()); });
await t("oculto (jeito antigo, com conteúdo): o dono pode mostrar", async () => { await semRegras((db) => setDoc(doc(db, "comentarios", "cVelho"), { postId: "pCom", postAutorId: "dono", autorId: "bia", nome: "bia", foto: "", texto: "velho", oculto: true, criadoEm: antigo })); await assertSucceeds(updateDoc(doc(ctx("dono"), "comentarios", "cVelho"), { oculto: false })); });
await t("oculto (jeito antigo): o dono passa para o jeito novo", async () => { await semRegras((db) => updateDoc(doc(db, "comentarios", "cVelho"), { oculto: true })); await assertSucceeds(ocultarComent("dono", "cVelho")); });

// Diário: hashtags, marcar pessoas, agendar; alcance; salvamentos; stories; rascunhos; aviso de reação.
async function publicar2(quem, dadosPub) {
  const db = ctx(quem), b = writeBatch(db);
  b.set(doc(collection(db, "diario")), { autorId: quem, nome: "", fotoPerfil: "", texto: "x", criadoEm: serverTimestamp(), ...dadosPub });
  b.set(doc(db, "ritmo", quem), { pub: increment(1), ultimaEm: serverTimestamp(), ultimoTipo: "pub" }, { merge: true });
  return b.commit();
}
const EDU_PUB = { nome: "Edu Silva", fotoPerfil: "https://firebasestorage.googleapis.com/v0/b/helpfloripa-61e0d.firebasestorage.app/o/fotosPerfil%2Fedu_1.jpg?alt=media&token=1" };
await semRegras((db) => setDoc(doc(db, "perfis_publicos", "edu"), { uid: "edu", ...EDU_PUB }));
await t("diário: hashtags e pessoas marcadas", () => assertSucceeds(publicar2("edu", { tags: ["reforma", "floripa", "obra_2026", "decoração"], marcados: ["bia", "dono"] })));
await t("diário: hashtag com maiúscula ou espaço é recusada", () => assertFails(publicar2("edu", { tags: ["Reforma"] })));
await t("diário: mais de 10 marcados é recusado", () => assertFails(publicar2("edu", { marcados: Array.from({ length: 11 }, (_, i) => "usuario" + i) })));
await t("diário: agendada não entra direto no Diário (vai para agendadas/)", () => assertFails(publicar2("edu", { agendadoPara: Timestamp.fromMillis(Date.now() + 2 * 864e5) })));
// Público da publicação (direcionamento): idade, gênero, lugar e seguidores.
const pubAlvo = { idadeMin: 18, idadeMax: 35, genero: "f", local: "estados", ufs: ["SC", "PR", "RS"], seguidores: "novos" };
await t("público: idade, gênero, estados e quem não segue", () => assertSucceeds(publicar2("bia", { publico: pubAlvo })));
await t("público: cidades (código IBGE)", () => assertSucceeds(publicar2("bia", { publico: { local: "cidades", cidades: ["4205407", "4211900"] } })));
await t("público: perto de um ponto (km)", () => assertSucceeds(publicar2("bia", { publico: { local: "perto", perto: { lat: -27.6, lng: -48.5, km: 25, nome: "Florianópolis" } } })));
await t("público: idade abaixo de 16 é recusada", () => assertFails(publicar2("bia", { publico: { idadeMin: 12 } })));
await t("público: gênero fora da lista é recusado", () => assertFails(publicar2("bia", { publico: { genero: "x" } })));
await t("público: estado inválido é recusado", () => assertFails(publicar2("bia", { publico: { local: "estados", ufs: ["sc"] } })));
await t("público: mais de 10 cidades é recusado", () => assertFails(publicar2("bia", { publico: { local: "cidades", cidades: Array.from({ length: 11 }, (_, i) => String(4205400 + i)) } })));
await t("público: raio fora do Brasil é recusado", () => assertFails(publicar2("bia", { publico: { local: "perto", perto: { lat: 48.8, lng: 2.3, km: 25 } } })));
await t("público: idade mínima maior que a máxima é recusada", () => assertFails(publicar2("bia", { publico: { idadeMin: 40, idadeMax: 20 } })));
await t("público: campo estranho é recusado", () => assertFails(publicar2("bia", { publico: { idadeMin: 18, renda: "alta" } })));
await semRegras((db) => setDoc(doc(db, "diario", "pPub"), { autorId: "bia", nome: "Bia", texto: "x", criadoEm: antigo }));
await t("público: o autor muda o público depois", () => assertSucceeds(updateDoc(doc(ctx("bia"), "diario", "pPub"), { publico: { local: "cidades", cidades: ["4205407"], seguidores: "seguidores" } })));
await t("público: o autor tira o público (volta para todos)", () => assertSucceeds(updateDoc(doc(ctx("bia"), "diario", "pPub"), { publico: null })));
await t("público: outra pessoa não muda", () => assertFails(updateDoc(doc(ctx("edu"), "diario", "pPub"), { publico: { genero: "m" } })));
await t("público: publicação com TUDO junto (fotos, enquete, local, marcados, hashtags, região e público) cabe", () => assertSucceeds(publicar2("edu", { ...EDU_PUB,
  texto: "x".repeat(900), mediaUrl: fP(10), mediaTipo: "image", midias: Array(20).fill(fP(10)),
  tags: Array.from({ length: 10 }, (_, i) => "tag" + i), marcados: Array.from({ length: 10 }, (_, i) => "usuario" + i),
  local: { nome: "Jurerê, Florianópolis", lat: -27.44, lng: -48.5 }, autorUf: "SC", autorIbge: 4205407,
  enquete: { pergunta: "Qual?", opcoes: ["A", "B", "C", "D"], fimEm: Timestamp.fromMillis(Date.now() + 864e5) },
  publico: { idadeMin: 18, idadeMax: 65, genero: "m", local: "cidades", cidades: Array.from({ length: 10 }, (_, i) => String(4205400 + i)), seguidores: "todos" } })));
// Tipos de publicação e o que cada um aceita.
const enqT = { pergunta: "Qual?", opcoes: ["A", "B"], fimEm: Timestamp.fromMillis(Date.now() + 864e5) };
await t("tipo texto: só texto", () => assertSucceeds(publicar2("edu", { tipo: "texto", texto: "Bom dia" })));
await t("tipo texto: com imagem casada (até 500 letras)", () => assertSucceeds(publicar2("edu", { tipo: "texto", texto: "y".repeat(500), mediaUrl: fP(10), mediaTipo: "image", estilo: "casada" })));
await t("tipo texto: imagem sem o estilo casada é recusada", () => assertFails(publicar2("edu", { tipo: "texto", texto: "oi", mediaUrl: fP(10), mediaTipo: "image" })));
await t("tipo texto: casada com mais de 500 letras é recusada", () => assertFails(publicar2("edu", { tipo: "texto", texto: "y".repeat(501), mediaUrl: fP(10), mediaTipo: "image", estilo: "casada" })));
await t("tipo texto: várias fotos são recusadas", () => assertFails(publicar2("edu", { tipo: "texto", texto: "oi", mediaUrl: fP(10), mediaTipo: "image", estilo: "casada", midias: [fP(10), fP(10)] })));
await t("tipo texto: vazio é recusado", () => assertFails(publicar2("edu", { tipo: "texto", texto: "" })));
await t("tipo texto: com enquete é recusado", () => assertFails(publicar2("edu", { tipo: "texto", texto: "oi", enquete: enqT })));
await t("tipo foto: 4 fotos e legenda", () => assertSucceeds(publicar2("edu", { tipo: "foto", texto: "Obra", mediaUrl: fP(10), mediaTipo: "image", midias: [fP(10), fP(10), fP(10), fP(10)] })));
await t("tipo foto: sem foto é recusado", () => assertFails(publicar2("edu", { tipo: "foto", texto: "Obra" })));
await t("tipo foto: com enquete é recusado", () => assertFails(publicar2("edu", { tipo: "foto", mediaUrl: fP(10), mediaTipo: "image", enquete: enqT })));
await t("tipo foto: estilo casada é recusado", () => assertFails(publicar2("edu", { tipo: "foto", mediaUrl: fP(10), mediaTipo: "image", estilo: "casada" })));
await t("tipo vídeo: um vídeo", () => assertSucceeds(publicar2("edu", { tipo: "video", mediaUrl: "https://firebasestorage.googleapis.com/v0/b/helpfloripa-61e0d.firebasestorage.app/o/diario%2Fedu%2F1.mp4?alt=media", mediaTipo: "video" })));
await t("publicação: vídeo da pasta de outra pessoa é recusado", () => assertFails(publicar2("edu", { tipo: "video", mediaUrl: "https://firebasestorage.googleapis.com/v0/b/helpfloripa-61e0d.firebasestorage.app/o/diario%2Fana%2F1.mp4?alt=media", mediaTipo: "video" })));
await t("publicação: foto de outra pasta do Storage é recusada", () => assertFails(publicar2("edu", { tipo: "foto", mediaUrl: "https://firebasestorage.googleapis.com/v0/b/helpfloripa-61e0d.firebasestorage.app/o/mensagens%2Fx%2F1.jpg?alt=media", mediaTipo: "image" })));
await t("tipo vídeo: com foto (image) é recusado", () => assertFails(publicar2("edu", { tipo: "video", mediaUrl: fP(10), mediaTipo: "image" })));
await t("tipo enquete: enquete com uma imagem", () => assertSucceeds(publicar2("edu", { tipo: "enquete", texto: "", enquete: enqT, mediaUrl: fP(10), mediaTipo: "image" })));
await t("tipo enquete: sem a enquete é recusado", () => assertFails(publicar2("edu", { tipo: "enquete", texto: "oi" })));
await t("tipo enquete: com caixa junto é recusado", () => assertFails(publicar2("edu", { tipo: "enquete", enquete: enqT, caixa: { pergunta: "Pergunte", anonima: false } })));
await t("tipo enquete: várias fotos são recusadas", () => assertFails(publicar2("edu", { tipo: "enquete", enquete: enqT, mediaUrl: fP(10), mediaTipo: "image", midias: [fP(10), fP(10)] })));
await t("tipo caixa: caixa de perguntas", () => assertSucceeds(publicar2("edu", { tipo: "caixa", caixa: { pergunta: "Me pergunte", anonima: true } })));
await t("tipo caixa: sem a caixa é recusado", () => assertFails(publicar2("edu", { tipo: "caixa", texto: "oi" })));
await t("tipo estranho é recusado", () => assertFails(publicar2("edu", { tipo: "reels", texto: "oi" })));
await t("estilo sem tipo é recusado", () => assertFails(publicar2("edu", { texto: "oi", estilo: "casada" })));
await t("título: publicação com título e modelo", () => assertSucceeds(publicar2("edu", { tipo: "foto", titulo: "Reforma da cozinha", layout: "pizza", texto: "Ficou ótima #reforma", tags: ["reforma"], mediaUrl: fP(10), mediaTipo: "image", midias: [fP(10), fP(10), fP(10)] })));
await t("título: mais de 90 letras é recusado", () => assertFails(publicar2("edu", { tipo: "texto", titulo: "t".repeat(91), texto: "oi" })));
await t("título: vazio é recusado", () => assertFails(publicar2("edu", { tipo: "texto", titulo: "", texto: "oi" })));
await t("modelo: nome estranho é recusado", () => assertFails(publicar2("edu", { tipo: "texto", texto: "oi", layout: "<script>" })));
await t("modelo: o autor troca o título e o modelo depois", () => assertSucceeds(updateDoc(doc(ctx("bia"), "diario", "pPub"), { titulo: "Novo título", layout: "destaque" })));
await t("configurações: quem comenta e ocultar estrelas na hora de publicar", () => assertSucceeds(publicar2("edu", { tipo: "texto", texto: "oi", quemComenta: "seguidores", ocultarNotas: true })));
await t("configurações: quem comenta estranho é recusado", () => assertFails(publicar2("edu", { tipo: "texto", texto: "oi", quemComenta: "amigos" })));
await t("configurações: ocultar estrelas não-bool é recusado", () => assertFails(publicar2("edu", { tipo: "texto", texto: "oi", ocultarNotas: "sim" })));
await semRegras((db) => setDoc(doc(db, "diario", "pCas"), { autorId: "edu", nome: "Edu", tipo: "texto", estilo: "casada", texto: "curto", mediaUrl: fP(10), mediaTipo: "image", criadoEm: antigo }));
await t("configurações: o autor oculta as estrelas depois", () => assertSucceeds(updateDoc(doc(ctx("edu"), "diario", "pCas"), { ocultarNotas: true })));
await t("casada: editar o texto para mais de 500 letras é recusado", () => assertFails(updateDoc(doc(ctx("edu"), "diario", "pCas"), { texto: "z".repeat(501), editadoEm: serverTimestamp() })));
await t("tipo: não dá para trocar o tipo depois", () => assertFails(updateDoc(doc(ctx("edu"), "diario", "pCas"), { tipo: "foto" })));
await t("tipo: publicação com TUDO junto (texto casado, local, marcados, hashtags, região, público e configurações) cabe", () => assertSucceeds(publicar2("edu", { ...EDU_PUB,
  tipo: "texto", estilo: "casada", titulo: "t".repeat(90), layout: "lado", texto: "x".repeat(500), mediaUrl: fP(10), mediaTipo: "image", quemComenta: "mutuos", ocultarNotas: true,
  tags: Array.from({ length: 10 }, (_, i) => "tag" + i), marcados: Array.from({ length: 10 }, (_, i) => "usuario" + i),
  local: { nome: "Jurerê, Florianópolis", lat: -27.44, lng: -48.5 }, autorUf: "SC", autorIbge: 4205407,
  publico: { idadeMin: 18, idadeMax: 65, genero: "m", local: "cidades", cidades: Array.from({ length: 10 }, (_, i) => String(4205400 + i)), seguidores: "todos" } })));
await t("tipo: enquete com TUDO junto cabe", () => assertSucceeds(publicar2("edu", { ...EDU_PUB,
  tipo: "enquete", titulo: "Vote!", layout: "duelo", texto: "x".repeat(900), mediaUrl: fP(10), mediaTipo: "image", enquete: { pergunta: "Qual?", opcoes: ["A", "B", "C", "D"], fimEm: Timestamp.fromMillis(Date.now() + 864e5), anonima: true },
  tags: Array.from({ length: 10 }, (_, i) => "tag" + i), marcados: Array.from({ length: 10 }, (_, i) => "usuario" + i), quemComenta: "todos", ocultarNotas: false,
  local: { nome: "Jurerê, Florianópolis", lat: -27.44, lng: -48.5 }, autorUf: "SC", autorIbge: 4205407,
  publico: { idadeMin: 18, idadeMax: 65, genero: "m", local: "cidades", cidades: Array.from({ length: 10 }, (_, i) => String(4205400 + i)), seguidores: "todos" } })));
await t("diário: agendar no passado é recusado", () => assertFails(publicar2("edu", { agendadoPara: Timestamp.fromMillis(Date.now() - 3600e3) })));
await t("diário: agendar para mais de 60 dias é recusado", () => assertFails(publicar2("edu", { agendadoPara: Timestamp.fromMillis(Date.now() + 61 * 864e5) })));
await semRegras((db) => setDoc(doc(db, "diario", "pAlc"), { autorId: "dono", nome: "Dono", texto: "x", criadoEm: antigo }));
await t("alcance: quem vê marca a visualização (uma vez)", () => assertSucceeds(setDoc(doc(ctx("ana"), "diario", "pAlc", "vistas", "ana"), { criadoEm: serverTimestamp(), origem: "principais" })));
await t("alcance: não marca em nome de outra pessoa", () => assertFails(setDoc(doc(ctx("ana"), "diario", "pAlc", "vistas", "bia"), { criadoEm: serverTimestamp() })));
await t("alcance: o autor conta quem viu; outra pessoa não", async () => { await assertSucceeds(getDocs(collection(ctx("dono"), "diario", "pAlc", "vistas"))); await assertFails(getDocs(collection(ctx("ana"), "diario", "pAlc", "vistas"))); });
await t("salvamentos: salvar deixa um registro para a contagem do autor", () => assertSucceeds(setDoc(doc(ctx("ana"), "salvamentos", "pAlc_ana"), { postId: "pAlc", uid: "ana", postAutorId: "dono", criadoEm: serverTimestamp() })));
await t("salvamentos: o autor conta; outra pessoa não lista", async () => { await assertSucceeds(getDocs(query(collection(ctx("dono"), "salvamentos"), where("postAutorId", "==", "dono")))); await assertFails(getDocs(query(collection(ctx("bia"), "salvamentos"), where("postAutorId", "==", "dono")))); });
// Republicar
const repub = (quem, extra = {}) => ({ postId: "pAlc", uid: quem, postAutorId: "dono", nome: "", criadoEm: serverTimestamp(), ...extra });
await t("republicar: republica a publicação de outra pessoa", () => assertSucceeds(setDoc(doc(ctx("ana"), "republicacoes", "pAlc_ana"), repub("ana"))));
await t("republicar: todos leem (aparece para quem segue)", () => assertSucceeds(getDocs(query(collection(ctx("bia"), "republicacoes"), where("uid", "in", ["ana"])))));
await t("republicar: não republica em nome de outra pessoa", () => assertFails(setDoc(doc(ctx("ana"), "republicacoes", "pAlc_bia"), repub("bia"))));
await t("republicar: não republica a própria publicação", () => assertFails(setDoc(doc(ctx("dono"), "republicacoes", "pAlc_dono"), repub("dono"))));
await t("republicar: autor errado é recusado", () => assertFails(setDoc(doc(ctx("edu"), "republicacoes", "pAlc_edu"), repub("edu", { postAutorId: "bia" }))));
await t("republicar: campo a mais é recusado", () => assertFails(setDoc(doc(ctx("edu"), "republicacoes", "pAlc_edu"), repub("edu", { texto: "oi" }))));
await semRegras((db) => setDoc(doc(db, "bloqueios", "dono_bia"), { bloqueadorId: "dono", bloqueadoId: "bia" }));
await t("republicar: com bloqueio entre os dois é recusado", () => assertFails(setDoc(doc(ctx("bia"), "republicacoes", "pAlc_bia"), repub("bia"))));
await semRegras(async (db) => { const { deleteDoc } = await import("firebase/firestore"); await deleteDoc(doc(db, "bloqueios", "dono_bia")); });
await t("republicar: desfazer (apagar) só quem republicou", async () => { await assertFails(deleteDoc(doc(ctx("bia"), "republicacoes", "pAlc_ana"))); await assertSucceeds(deleteDoc(doc(ctx("ana"), "republicacoes", "pAlc_ana"))); });
const fotoS = "data:image/jpeg;base64,/9j/AAAA";
// Flash: cada um soma 1 no limite diário (ritmo/{uid}, tipo "flash", 50 por dia) na mesma gravação.
// Como o site grava (13/11/2026): restrito = Amigos próximos ou com gente ocultada; Amigos próximos leva só a lista
// (sem os ocultados); para todos com ocultados ganha o índice stories_restritos. semPrivacidade: grava como veio.
function comPrivacidade(d) {
  if ("restrito" in d) return d;
  const x = { ...d }, amigos = x.publico === "amigos";
  if (amigos) { x.lista = (x.lista || []).filter((u) => !(x.ocultoPara || []).includes(u)); delete x.ocultoPara; }
  else delete x.lista;
  x.restrito = amigos || (x.ocultoPara || []).length > 0;
  return x;
}
async function criarFlash(ref, dados0, { semPrivacidade = false } = {}) {
  const dados = semPrivacidade ? dados0 : comPrivacidade(dados0);
  const db = ref.firestore, uid = dados.autorId, r = doc(db, "ritmo", uid);
  const s = await getDoc(r).catch(() => null);
  const b = writeBatch(db); b.set(ref, dados);
  if (dados.restrito && dados.publico !== "amigos") b.set(doc(db, "stories_restritos", ref.id), { autorId: uid, criadoEm: serverTimestamp(), ...(dados.negocios ? { negocios: dados.negocios } : {}), ...(dados.perfil === false ? { perfil: false } : {}) });
  if (s?.exists() && s.data().inicio?.toMillis?.() > Date.now() - 864e5) b.set(r, { flash: increment(1), ultimaEm: serverTimestamp(), ultimoTipo: "flash" }, { merge: true });
  else b.set(r, { inicio: serverTimestamp(), msg: 0, pub: 0, com: 0, parc: 0, flash: 1, ultimaEm: serverTimestamp(), ultimoTipo: "flash" });
  return b.commit();
}
await t("flash: sem somar no limite diário é recusado", () => assertFails(setDoc(doc(ctx("ana"), "stories", "sSemRitmo"), { autorId: "ana", nome: "Ana", tipo: "imagem", midia: fotoS, criadoEm: serverTimestamp() })));
await t("stories: publica foto", () => assertSucceeds(criarFlash(doc(ctx("ana"), "stories", "s1"), { autorId: "ana", nome: "Ana", tipo: "imagem", midia: fotoS, texto: "bom dia", criadoEm: serverTimestamp() })));
await t("stories: vídeo dentro do documento é recusado (só Storage)", () => assertFails(criarFlash(doc(ctx("ana"), "stories", "s2"), { autorId: "ana", nome: "Ana", tipo: "video", midia: fotoS, criadoEm: serverTimestamp() })));
await t("stories: quem vê marca; só a autora lista quem viu", async () => { await assertSucceeds(setDoc(doc(ctx("bia"), "stories", "s1", "vistos", "bia"), { criadoEm: serverTimestamp() })); await assertSucceeds(getDocs(collection(ctx("ana"), "stories", "s1", "vistos"))); await assertFails(getDocs(collection(ctx("edu"), "stories", "s1", "vistos"))); });
// Estrela (curtir) e reação no flash: stories/{id}/reacoes/{uid}
const reac = (u, x) => doc(ctx(u), "stories", "s1", "reacoes", u);
await t("flash: quem vê dá a estrela", () => assertSucceeds(setDoc(reac("bia"), { curtiu: true, em: serverTimestamp() })));
await t("flash: tira a estrela e reage com emoji (mesmo documento)", () => assertSucceeds(setDoc(reac("bia"), { curtiu: false, emoji: "🔥", em: serverTimestamp() }, { merge: true })));
await t("flash: recusa emoji fora da lista", () => assertFails(setDoc(reac("bia"), { emoji: "💩", em: serverTimestamp() }, { merge: true })));
await t("flash: recusa campo a mais", () => assertFails(setDoc(reac("bia"), { curtiu: true, em: serverTimestamp(), texto: "oi" })));
await t("flash: recusa curtiu que não é sim/não", () => assertFails(setDoc(reac("bia"), { curtiu: "sim", em: serverTimestamp() })));
await t("flash: recusa data falsa", () => assertFails(setDoc(reac("bia"), { curtiu: true, em: Timestamp.fromMillis(Date.now() - 3600e3) })));
await t("flash: não grava no lugar de outra pessoa", () => assertFails(setDoc(doc(ctx("edu"), "stories", "s1", "reacoes", "bia"), { curtiu: true, em: serverTimestamp() })));
await t("flash: a autora não curte o próprio flash", () => assertFails(setDoc(doc(ctx("ana"), "stories", "s1", "reacoes", "ana"), { curtiu: true, em: serverTimestamp() })));
await t("flash: a autora lê as reações; outra pessoa não", async () => { await assertSucceeds(getDocs(collection(ctx("ana"), "stories", "s1", "reacoes"))); await assertFails(getDocs(collection(ctx("edu"), "stories", "s1", "reacoes"))); await assertSucceeds(getDoc(reac("bia"))); });
await t("flash: quem reagiu apaga a própria reação", () => assertSucceeds(deleteDoc(reac("bia"))));
await t("stories: outra pessoa não apaga", () => assertFails(deleteDoc(doc(ctx("bia"), "stories", "s1"))));
// Privacidade do Flash (13/11/2026)
await t("flash privado: sem o campo restrito é recusado", () => assertFails(criarFlash(doc(ctx("ana"), "stories", "pv0"), { autorId: "ana", nome: "Ana", tipo: "imagem", midia: fotoS, criadoEm: serverTimestamp() }, { semPrivacidade: true })));
await t("flash privado: restrito falso com gente ocultada é recusado", () => assertFails(criarFlash(doc(ctx("ana"), "stories", "pv1"), { autorId: "ana", nome: "Ana", tipo: "imagem", midia: fotoS, ocultoPara: ["edu"], restrito: false, criadoEm: serverTimestamp() }, { semPrivacidade: true })));
await t("flash privado: Amigos próximos com lista e ocultados juntos é recusado", () => assertFails(criarFlash(doc(ctx("ana"), "stories", "pv2"), { autorId: "ana", nome: "Ana", tipo: "imagem", midia: fotoS, publico: "amigos", lista: ["bia"], ocultoPara: ["edu"], restrito: true, criadoEm: serverTimestamp() }, { semPrivacidade: true })));
await t("flash privado: Amigos próximos publica", () => assertSucceeds(criarFlash(doc(ctx("ana"), "stories", "pvAm"), { autorId: "ana", nome: "Ana", tipo: "imagem", midia: fotoS, publico: "amigos", lista: ["bia"], criadoEm: serverTimestamp() })));
await t("flash privado: quem está nos Amigos próximos abre", () => assertSucceeds(getDoc(doc(ctx("bia"), "stories", "pvAm"))));
await t("flash privado: quem NÃO está nos Amigos próximos não abre", () => assertFails(getDoc(doc(ctx("edu"), "stories", "pvAm"))));
await t("flash privado: Amigos próximos aparecem na consulta da lista", () => assertSucceeds(getDocs(query(collection(ctx("bia"), "stories"), where("lista", "array-contains", "bia"), where("criadoEm", ">=", Timestamp.fromMillis(Date.now() - 864e5))))));
await t("flash privado: com ocultados publica (e o índice junto)", () => assertSucceeds(criarFlash(doc(ctx("ana"), "stories", "pvOc"), { autorId: "ana", nome: "Ana", tipo: "imagem", midia: fotoS, ocultoPara: ["edu"], criadoEm: serverTimestamp() })));
await t("flash privado: quem foi ocultado não abre", () => assertFails(getDoc(doc(ctx("edu"), "stories", "pvOc"))));
await t("flash: quem foi ocultado não marca visto nem reage", async () => {
  await assertFails(setDoc(doc(ctx("edu"), "stories", "pvOc", "vistos", "edu"), { criadoEm: serverTimestamp() }));
  await assertFails(setDoc(doc(ctx("edu"), "stories", "pvOc", "reacoes", "edu"), { curtiu: true, em: serverTimestamp() }));
});
await t("flash: quem pode ver marca visto", () => assertSucceeds(setDoc(doc(ctx("bia"), "stories", "pvOc", "vistos", "bia"), { criadoEm: serverTimestamp() })));
await t("flash: a consulta dos 'para todos' não traz o flash de quem foi ocultado", async () => {
  const q = await getDocs(query(collection(ctx("edu"), "stories"), where("autorId", "in", ["ana"]), where("restrito", "==", false), where("criadoEm", ">=", Timestamp.fromMillis(Date.now() - 864e5))));
  if (q.docs.some((d) => d.id === "pvOc")) throw new Error("veio o flash ocultado");
});
await t("flash privado: quem não foi ocultado abre", () => assertSucceeds(getDoc(doc(ctx("bia"), "stories", "pvOc"))));
await t("flash privado: consulta sem 'restrito == false' é recusada", () => assertFails(getDocs(query(collection(ctx("edu"), "stories"), where("autorId", "in", ["ana"]), where("criadoEm", ">=", Timestamp.fromMillis(Date.now() - 864e5))))));
await t("flash privado: consulta dos para todos funciona", () => assertSucceeds(getDocs(query(collection(ctx("edu"), "stories"), where("autorId", "in", ["ana"]), where("restrito", "==", false), where("criadoEm", ">=", Timestamp.fromMillis(Date.now() - 864e5))))));
await t("flash privado: o índice dos restritos é lido (sem foto)", () => assertSucceeds(getDocs(query(collection(ctx("bia"), "stories_restritos"), where("autorId", "in", ["ana"]), where("criadoEm", ">=", Timestamp.fromMillis(Date.now() - 864e5))))));
await t("flash privado: índice falso (flash para todos) é recusado", async () => { await criarFlash(doc(ctx("ana"), "stories", "pvPub"), { autorId: "ana", nome: "Ana", tipo: "imagem", midia: fotoS, criadoEm: serverTimestamp() }); await assertFails(setDoc(doc(ctx("ana"), "stories_restritos", "pvPub"), { autorId: "ana", criadoEm: serverTimestamp() })); });
await t("flash antigo: a autora completa o restrito com o valor certo (e o índice)", async () => {
  await semRegras((db) => setDoc(doc(db, "stories", "velhoOc"), { autorId: "ana", nome: "Ana", tipo: "imagem", midia: fotoS, ocultoPara: ["edu"], criadoEm: Timestamp.fromMillis(Date.now() - 3600e3) }));
  await assertFails(updateDoc(doc(ctx("ana"), "stories", "velhoOc"), { restrito: false }));
  const db = ctx("ana"), b = writeBatch(db), c = Timestamp.fromMillis(Date.now() - 3600e3);
  const x = await getDoc(doc(db, "stories", "velhoOc"));
  b.update(doc(db, "stories", "velhoOc"), { restrito: true });
  b.set(doc(db, "stories_restritos", "velhoOc"), { autorId: "ana", criadoEm: x.data().criadoEm });
  await assertSucceeds(b.commit());
  await assertFails(getDoc(doc(ctx("edu"), "stories", "velhoOc")));
});
await t("flash antigo: outra pessoa não completa", async () => { await semRegras((db) => setDoc(doc(db, "stories", "velhoB"), { autorId: "ana", nome: "Ana", tipo: "imagem", midia: fotoS, criadoEm: Timestamp.now() })); await assertFails(updateDoc(doc(ctx("bia"), "stories", "velhoB"), { restrito: false })); });
await t("flash privado: a autora lê os próprios", async () => { await assertSucceeds(getDoc(doc(ctx("ana"), "stories", "pvAm"))); await assertSucceeds(getDoc(doc(ctx("ana"), "stories", "pvOc"))); });
await t("notas: só a própria pessoa lê e grava", async () => {
  const n = { titulo: "Estratégia", texto: "[ ] ligar\n[x] orçamento", cor: "azul", pasta: "Trabalho", fixada: true, arquivada: false, lixeira: 0, prazo: "2026-11-20", criadoEm: 1, em: 2 };
  await assertSucceeds(setDoc(doc(ctx("ana"), "notas", "ana", "itens", "n1"), n));
  await assertFails(getDoc(doc(ctx("bia"), "notas", "ana", "itens", "n1")));
  await assertFails(setDoc(doc(ctx("bia"), "notas", "ana", "itens", "n2"), n));
  await assertFails(setDoc(doc(ctx("ana"), "notas", "ana", "itens", "n3"), { ...n, texto: "x".repeat(20001) }));
  await assertFails(setDoc(doc(ctx("ana"), "notas", "ana", "itens", "n4"), { ...n, publica: true }));
  await assertFails(setDoc(doc(ctx("ana"), "notas", "ana", "itens", "n1"), { ...n, criadoEm: 99, em: 3 }));
  await assertSucceeds(setDoc(doc(ctx("ana"), "notas", "ana", "itens", "n1"), { ...n, texto: "mudou", em: 3 }));
  await assertSucceeds(deleteDoc(doc(ctx("ana"), "notas", "ana", "itens", "n1")));
});
await t("rascunhos: só a própria pessoa", async () => { await assertSucceeds(setDoc(doc(ctx("ana"), "rascunhos", "ana", "itens", "r1"), { texto: "ideia", fotos: [], atualizadoEm: serverTimestamp() })); await assertFails(getDoc(doc(ctx("bia"), "rascunhos", "ana", "itens", "r1"))); });
await t("reação com o autor do comentário certo (para o aviso)", () => assertSucceeds(setDoc(doc(ctx("edu"), "curtidas_comentarios", "c3_edu"), { comentarioId: "c3", uid: "edu", reacao: "👏", comentarioAutorId: "bia", criadoEm: serverTimestamp() })));
await t("reação com autor do comentário errado é recusada", () => assertFails(setDoc(doc(ctx("dono"), "curtidas_comentarios", "c3_dono"), { comentarioId: "c3", uid: "dono", reacao: "👏", comentarioAutorId: "ana", criadoEm: serverTimestamp() })));

// Enquetes (publicação e flash), menções e escolhas do flash, "quem pode me marcar" no perfil.
await semRegras((db) => setDoc(doc(db, "diario", "pEnq"), { autorId: "dono", nome: "Dono", texto: "Qual cor?", enquete: { pergunta: "Qual cor?", opcoes: ["Azul", "Verde", "Rosa"] }, criadoEm: antigo }));
await t("enquete: publicação com enquete (3 opções)", () => assertSucceeds(publicar2("edu", { enquete: { pergunta: "Qual é melhor?", opcoes: ["Sim", "Não", "Talvez"] } })));
await t("enquete: com 1 opção é recusada", () => assertFails(publicar2("edu", { enquete: { pergunta: "?", opcoes: ["Só uma"] } })));
await t("enquete: com 5 opções é recusada", () => assertFails(publicar2("edu", { enquete: { pergunta: "?", opcoes: ["a", "b", "c", "d", "e"] } })));
await t("enquete: opção com mais de 40 letras é recusada", () => assertFails(publicar2("edu", { enquete: { pergunta: "?", opcoes: ["a", "x".repeat(41)] } })));
// Voto: o aparelho grava só o voto (srv: true, fatia 0–9); o pedaço da contagem é o servidor que sobe (contadores.js).
const votoLote = (col, quem, opcao, item, tipo, { fatia = 3, fimEm = null, autorId = null, srv = true } = {}) => {
  const alvo = `${tipo}_${item}`;
  return setDoc(doc(ctx(quem), col, `${alvo}_${quem}`), { alvo, tipo, itemId: item, uid: quem, opcao, ...(fatia !== null ? { fatia } : {}), ...(fimEm ? { fimEm } : {}), ...(autorId ? { autorId } : {}), ...(srv !== null ? { srv } : {}), criadoEm: serverTimestamp() });
};
const voto = (quem, opcao, item = "pEnq", tipo = "d", op = {}) => votoLote("enquete_votos", quem, opcao, item, tipo, op);
await t("voto: vota na opção 2 (com o autor da enquete)", () => assertSucceeds(voto("bia", 2, "pEnq", "d", { autorId: "dono" })));
await t("voto: autor errado no voto é recusado", () => assertFails(voto("ana", 1, "pEnq", "d", { autorId: "ana" })));
await t("votos: o autor da enquete lista os votos", () => assertSucceeds(getDocs(query(collection(ctx("dono"), "enquete_votos"), where("alvo", "==", "d_pEnq"), where("autorId", "==", "dono")))));
await t("votos: outra pessoa NÃO vê em quem cada um votou", async () => { await assertFails(getDocs(query(collection(ctx("edu"), "enquete_votos"), where("alvo", "==", "d_pEnq")))); await assertFails(getDoc(doc(ctx("edu"), "enquete_votos", "d_pEnq_bia"))); });
await t("votos: a pessoa vê o próprio voto", async () => { await assertSucceeds(getDoc(doc(ctx("bia"), "enquete_votos", "d_pEnq_bia"))); await assertSucceeds(getDocs(query(collection(ctx("bia"), "enquete_votos"), where("uid", "==", "bia")))); });
await t("contagem: voto sem srv é recusado (o servidor não contaria)", () => assertFails(voto("ana", 0, "pEnq", "d", { srv: null })));
await t("contagem: fatia 10 (fora de 0–9) é recusada", () => assertFails(voto("ana", 0, "pEnq", "d", { fatia: 10 })));
await t("contagem: voto sem fatia vale (o servidor escolhe o pedaço)", () => assertSucceeds(voto("edu", 2, "pEnq", "d", { fatia: null })));
await t("contagem: ninguém sobe o pedaço direto (só o servidor)", () => assertFails(setDoc(doc(ctx("ana"), "enquete_contas", "d_pEnq_3"), { n0: increment(1) }, { merge: true })));
await semRegras((db) => setDoc(doc(db, "enquete_contas", "d_pEnq_3"), { n2: 1 }));
await t("contagem: todos leem os pedaços (consulta por id)", () => assertSucceeds(getDocs(query(collection(ctx("ana"), "enquete_contas"), where(documentId(), "in", ["d_pEnq_3", "d_pEnq_7", "d_pEnq_0"])))));
await t("voto: opção que não existe é recusada", () => assertFails(voto("ana", 3)));
await t("voto: em nome de outra pessoa é recusado", () => assertFails(setDoc(doc(ctx("ana"), "enquete_votos", "d_pEnq_bia"), { alvo: "d_pEnq", tipo: "d", itemId: "pEnq", uid: "bia", opcao: 0, criadoEm: serverTimestamp() })));
await t("voto único: não troca o voto", () => assertFails(updateDoc(doc(ctx("bia"), "enquete_votos", "d_pEnq_bia"), { opcao: 0 })));
await t("voto único: não tira o voto", () => assertFails(deleteDoc(doc(ctx("bia"), "enquete_votos", "d_pEnq_bia"))));
await t("voto único: não vota de novo por cima", () => assertFails(voto("bia", 0)));
await t("voto: outra pessoa não apaga o voto", () => assertFails(deleteDoc(doc(ctx("ana"), "enquete_votos", "d_pEnq_bia"))));
await t("flash: com enquete (posição), menções e escolhas", () => assertSucceeds(criarFlash(doc(ctx("ana"), "stories", "sEnq"), { autorId: "ana", nome: "Ana", tipo: "imagem", midia: fotoS, enquete: { pergunta: "Gostou?", opcoes: ["Sim", "Não"], x: 0.5, y: 0.6 }, mencoes: ["bia", "edu"], respostas: "seguindo", publico: "amigos", lista: ["bia"], ocultoPara: ["edu"], criadoEm: serverTimestamp() })));
await t("flash: quem responde com valor estranho é recusado", () => assertFails(criarFlash(doc(ctx("ana"), "stories", "sX"), { autorId: "ana", nome: "Ana", tipo: "imagem", midia: fotoS, respostas: "qualquer", criadoEm: serverTimestamp() })));
await t("voto: na enquete do flash", () => assertSucceeds(voto("bia", 1, "sEnq", "f")));
// Enquete com duração (fimEm): publicação até 7 dias (a partir da data agendada, se houver), flash até 24 h; votar só até o fim.
const daqui = (min) => Timestamp.fromMillis(Date.now() + min * 60000);
await t("enquete: com fim em 1 dia", () => assertSucceeds(publicar2("bia", { enquete: { pergunta: "Vai?", opcoes: ["Sim", "Não"], fimEm: daqui(1440) } })));
await t("enquete: fim em 7 dias (personalizado)", () => assertSucceeds(publicar2("bia", { enquete: { pergunta: "Vai?", opcoes: ["Sim", "Não"], fimEm: daqui(7 * 1440) } })));
await t("enquete: fim depois de 7 dias é recusado", () => assertFails(publicar2("bia", { enquete: { pergunta: "Vai?", opcoes: ["Sim", "Não"], fimEm: daqui(7 * 1440 + 60) } })));
await t("enquete: fim no passado é recusado", () => assertFails(publicar2("bia", { enquete: { pergunta: "Vai?", opcoes: ["Sim", "Não"], fimEm: daqui(-5) } })));
await t("enquete: fim que não é data é recusado", () => assertFails(publicar2("bia", { enquete: { pergunta: "Vai?", opcoes: ["Sim", "Não"], fimEm: "amanhã" } })));
await t("enquete agendada direto no Diário é recusada (agendadas/ publica na hora)", () => assertFails(publicar2("bia", { agendadoPara: daqui(3 * 1440), enquete: { pergunta: "Vai?", opcoes: ["Sim", "Não"], fimEm: daqui(3 * 1440 + 1440) } })));
await t("enquete agendada: fim antes de aparecer é recusado", () => assertFails(publicar2("bia", { agendadoPara: daqui(3 * 1440), enquete: { pergunta: "Vai?", opcoes: ["Sim", "Não"], fimEm: daqui(1440) } })));
await t("flash: enquete com fim em 24 h", () => assertSucceeds(criarFlash(doc(ctx("ana"), "stories", "sEnq2"), { autorId: "ana", nome: "Ana", tipo: "imagem", midia: fotoS, enquete: { pergunta: "Gostou?", opcoes: ["Sim", "Não"], x: 0.5, y: 0.6, fimEm: daqui(1440) }, criadoEm: serverTimestamp() })));
await t("flash: enquete passando de 24 h é recusada", () => assertFails(criarFlash(doc(ctx("ana"), "stories", "sEnq3"), { autorId: "ana", nome: "Ana", tipo: "imagem", midia: fotoS, enquete: { pergunta: "Gostou?", opcoes: ["Sim", "Não"], fimEm: daqui(1440 + 60) }, criadoEm: serverTimestamp() })));
await semRegras(async (db) => {
  await setDoc(doc(db, "diario", "pAberta"), { autorId: "dono", nome: "Dono", texto: "?", enquete: { pergunta: "Qual?", opcoes: ["A", "B"], fimEm: daqui(600) }, criadoEm: antigo });
  await setDoc(doc(db, "diario", "pFechada"), { autorId: "dono", nome: "Dono", texto: "?", enquete: { pergunta: "Qual?", opcoes: ["A", "B"], fimEm: daqui(-10) }, criadoEm: antigo });
});
const votoF = (quem, item, fimEm) => voto(quem, 0, item, "d", { fimEm });
const fimAberta = (await (async () => { let v; await semRegras(async (db) => { v = (await getDoc(doc(db, "diario", "pAberta"))).data().enquete.fimEm; }); return v; })());
await t("voto: com o fim igual ao da enquete", () => assertSucceeds(votoF("bia", "pAberta", fimAberta)));
await t("voto: com fim diferente do da enquete é recusado", () => assertFails(votoF("edu", "pAberta", daqui(5000))));
await t("voto: sem o campo fim também vale (versão antiga do site)", () => assertSucceeds(votoF("ana", "pAberta")));
await t("voto: depois do fim da enquete é recusado", () => assertFails(votoF("bia", "pFechada")));
await t("voto: com fim numa enquete sem fim é recusado", () => assertFails(votoF("edu", "pEnq", daqui(60))));
// Enquete anônima (votos em enquete_anon + contagem em enquete_contas na mesma gravação) e caixa de perguntas.
await t("enquete anônima: publicação com anonima", () => assertSucceeds(publicar2("bia", { enquete: { pergunta: "Segredo?", opcoes: ["Sim", "Não"], anonima: true } })));
await t("enquete: anonima que não é sim/não é recusada", () => assertFails(publicar2("bia", { enquete: { pergunta: "?", opcoes: ["a", "b"], anonima: "sim" } })));
await semRegras(async (db) => {
  await setDoc(doc(db, "diario", "pAnon"), { autorId: "dono", nome: "Dono", texto: "?", enquete: { pergunta: "Qual?", opcoes: ["A", "B"], anonima: true }, criadoEm: antigo });
  await setDoc(doc(db, "diario", "pCaixa"), { autorId: "dono", nome: "Dono", texto: "Perguntem!", caixa: { pergunta: "Me pergunte algo", anonima: false }, criadoEm: antigo });
  await setDoc(doc(db, "diario", "pCaixaA"), { autorId: "dono", nome: "Dono", texto: "Perguntem!", caixa: { pergunta: "Anônimo", anonima: true }, criadoEm: antigo });
});
const votoAnon = (quem, opcao, item = "pAnon", op = {}) => votoLote("enquete_anon", quem, opcao, item, "d", op);
await t("anônima: vota (só o voto, com srv)", () => assertSucceeds(votoAnon("bia", 1)));
await t("anônima: segundo voto também vale (outra pessoa)", () => assertSucceeds(votoAnon("edu", 1)));
await t("anônima: voto sem srv é recusado", () => assertFails(votoAnon("ana", 0, "pAnon", { srv: null })));
await t("anônima: mexer na contagem é recusado (só o servidor)", () => assertFails(setDoc(doc(ctx("ana"), "enquete_contas", "d_pAnon_3"), { n0: increment(1) }, { merge: true })));
await t("anônima: não vota duas vezes", () => assertFails(votoAnon("bia", 0)));
await t("anônima: voto público (enquete_votos) é recusado", () => assertFails(voto("ana", 0, "pAnon")));
await t("anônima: o autor não lista quem votou", () => assertFails(getDocs(query(collection(ctx("dono"), "enquete_anon"), where("alvo", "==", "d_pAnon")))));
await t("anônima: o autor não lê o voto de alguém", () => assertFails(getDoc(doc(ctx("dono"), "enquete_anon", "d_pAnon_bia"))));
await t("anônima: a pessoa lista os próprios votos", () => assertSucceeds(getDocs(query(collection(ctx("bia"), "enquete_anon"), where("uid", "==", "bia")))));
await t("anônima: listar votos de outra pessoa é recusado", () => assertFails(getDocs(query(collection(ctx("ana"), "enquete_anon"), where("uid", "==", "bia")))));
await t("anônima: a pessoa lê o próprio voto (e o que não existe)", async () => { await assertSucceeds(getDoc(doc(ctx("bia"), "enquete_anon", "d_pAnon_bia"))); await assertSucceeds(getDoc(doc(ctx("ana"), "enquete_anon", "d_pAnon_ana"))); });
await t("anônima: todos leem a contagem", () => assertSucceeds(getDoc(doc(ctx("ana"), "enquete_contas", "d_pAnon_3"))));
await t("caixa: publicação com caixa de perguntas", () => assertSucceeds(publicar2("bia", { caixa: { pergunta: "Me pergunte", anonima: true } })));
await t("caixa: sem dizer se é anônima é recusada", () => assertFails(publicar2("bia", { caixa: { pergunta: "Me pergunte" } })));
await t("caixa: no flash", () => assertSucceeds(criarFlash(doc(ctx("ana"), "stories", "sCaixa"), { autorId: "ana", nome: "Ana", tipo: "imagem", midia: fotoS, caixa: { pergunta: "Pergunte", anonima: false, x: 0.5, y: 0.5 }, criadoEm: serverTimestamp() })));
const resp = (quem, item, extra = {}) => setDoc(doc(collection(ctx(quem), "caixa_respostas")), { alvo: `d_${item}`, tipo: "d", itemId: item, autorId: "dono", uid: quem, ...(ESTRITO ? {} : { nome: quem }), texto: "Oi, tudo bem?", anonima: false, criadoEm: serverTimestamp(), ...extra });
await t("caixa: responde com nome", () => assertSucceeds(resp("bia", "pCaixa")));
await t("caixa: responde em nome de outra pessoa é recusado", () => assertFails(resp("bia", "pCaixa", { uid: "ana" })));
await t("caixa: dono errado é recusado", () => assertFails(resp("bia", "pCaixa", { autorId: "ana" })));
await t("caixa: texto de mais de 300 letras é recusado", () => assertFails(resp("bia", "pCaixa", { texto: "x".repeat(301) })));
await t("caixa: dizer anônima numa caixa que não é é recusado", () => assertFails(resp("bia", "pCaixa", { anonima: true })));
const respAnon = async (quem, comNome = false, autoriaDe = quem) => { const db = ctx(quem); const b = writeBatch(db); const r = doc(collection(db, "caixa_respostas")); b.set(r, { alvo: "d_pCaixaA", tipo: "d", itemId: "pCaixaA", autorId: "dono", texto: "Pergunta secreta", anonima: true, ...(comNome ? { uid: quem } : {}), criadoEm: serverTimestamp() }); b.set(doc(db, "caixa_autoria", r.id), { uid: autoriaDe, criadoEm: serverTimestamp() }); if (ESTRITO) { await semRegras((x) => deleteDoc(doc(x, "ritmo", quem))); b.set(doc(db, "ritmo", quem), contaDoDia("cx", r.id)); } return b.commit().then(() => r.id); };
let idAnon = "";
await t("caixa anônima: responde sem nome (autoria só para a moderação)", async () => { idAnon = await respAnon("edu"); });
await t("caixa anônima: com uid junto é recusada", () => assertFails(respAnon("edu", true)));
await t("caixa anônima: sem autoria é recusada", () => assertFails(setDoc(doc(collection(ctx("edu"), "caixa_respostas")), { alvo: "d_pCaixaA", tipo: "d", itemId: "pCaixaA", autorId: "dono", texto: "x", anonima: true, criadoEm: serverTimestamp() })));
await t("caixa anônima: autoria em nome de outra pessoa é recusada", () => assertFails(respAnon("edu", false, "ana")));
await t("caixa: o dono lista as respostas", () => assertSucceeds(getDocs(query(collection(ctx("dono"), "caixa_respostas"), where("autorId", "==", "dono")))));
await t("caixa: outra pessoa não lista as respostas do dono", () => assertFails(getDocs(query(collection(ctx("ana"), "caixa_respostas"), where("autorId", "==", "dono")))));
await t("caixa anônima: o dono não lê a autoria", () => assertFails(getDoc(doc(ctx("dono"), "caixa_autoria", idAnon))));
await t("caixa anônima: a moderação lê a autoria", () => assertSucceeds(getDoc(doc(ctx("mod"), "caixa_autoria", idAnon))));
await t("caixa: o dono apaga uma resposta", () => assertSucceeds(deleteDoc(doc(ctx("dono"), "caixa_respostas", idAnon))));
// Varredura das regras, item 6: quem pode responder, com que nome e quantas vezes.
{
  const h = (n) => Timestamp.fromMillis(Date.now() - n * 3600e3), caixa = { pergunta: "Pergunte", anonima: false }, caixaA = { pergunta: "Pergunte", anonima: true };
  const pf = (extra) => ({ autorId: "cxd", nome: "Dona", tipo: "imagem", midia: fotoS, caixa, criadoEm: h(1), restrito: false, ...extra });
  await semRegras(async (db) => {
    for (const u of ["cxd", "cxr", "cxb", "cxo"]) await setDoc(doc(db, "perfis_publicos", u), { uid: u, nome: "Nome " + u });
    await setDoc(doc(db, "diario", "cxPost"), { autorId: "cxd", texto: "x", caixa, criadoEm: h(1) });
    await setDoc(doc(db, "diario", "cxEsc"), { autorId: "cxd", texto: "x", caixa, criadoEm: h(1), ocultoAte: Timestamp.fromMillis(Date.now() + 9e9) });
    await setDoc(doc(db, "diario", "cxAnon"), { autorId: "cxd", texto: "x", caixa: caixaA, criadoEm: h(1) });
    await setDoc(doc(db, "stories", "cxAr"), pf()); await setDoc(doc(db, "stories", "cxVelho"), pf({ criadoEm: h(40) }));
    await setDoc(doc(db, "stories", "cxDest"), pf({ criadoEm: h(400), destacado: true }));
    await setDoc(doc(db, "stories", "cxAmigos"), pf({ publico: "amigos", restrito: true, lista: ["cxr"] }));
    await setDoc(doc(db, "stories", "cxOculto"), pf({ restrito: true, ocultoPara: ["cxo"] }));
    await setDoc(doc(db, "bloqueios", "cxd_cxb"), { bloqueadorId: "cxd", bloqueadoId: "cxb" });
  });
  const base = (tipo, item, quem, anonima) => ({ alvo: `${tipo}_${item}`, tipo, itemId: item, autorId: "cxd", texto: "Oi", anonima, criadoEm: serverTimestamp(), ...(anonima ? {} : { uid: quem }) });
  const env1 = (quem, tipo, item, extra = {}) => setDoc(doc(collection(ctx(quem), "caixa_respostas")), { ...base(tipo, item, quem, false), ...extra });
  const envA = async (quem, { id, extra } = {}) => {
    if (ESTRITO) await semRegras((x) => deleteDoc(doc(x, "ritmo", quem)));
    const db = ctx(quem), b = loteSdk(db), r = id ? doc(db, "caixa_respostas", id) : doc(collection(db, "caixa_respostas"));
    b.set(r, base("d", "cxAnon", quem, true)); b.set(doc(db, "caixa_autoria", r.id), { uid: quem, criadoEm: serverTimestamp() });
    if (ESTRITO) b.set(doc(db, "ritmo", quem), contaDoDia("cx", r.id)); extra?.(b, db);
    await b.commit(); return r.id;
  };
  await t("caixa: resposta só com o uid passa", () => assertSucceeds(env1("cxr", "d", "cxPost")));
  await t("caixa: o próprio autor não responde a sua", () => assertFails(env1("cxd", "d", "cxPost")));
  await t("caixa: quem foi bloqueado não responde", () => assertFails(env1("cxb", "d", "cxPost")));
  await t("caixa anônima: quem foi bloqueado também não", () => assertFails(envA("cxb")));
  await t("caixa anônima: quem não foi, sim", () => assertSucceeds(envA("cxr")));
  await t("caixa: publicação escondida não recebe resposta", () => assertFails(env1("cxr", "d", "cxEsc")));
  await t("caixa: flash no ar recebe", () => assertSucceeds(env1("cxr", "f", "cxAr")));
  await t("caixa: flash que saiu do ar não recebe", () => assertFails(env1("cxr", "f", "cxVelho")));
  await t("caixa: flash num destaque recebe", () => assertSucceeds(env1("cxr", "f", "cxDest")));
  await t("caixa: Amigos próximos, quem está na lista responde", () => assertSucceeds(env1("cxr", "f", "cxAmigos")));
  await t("caixa: Amigos próximos, quem está fora não", () => assertFails(env1("cxo", "f", "cxAmigos")));
  await t("caixa: quem foi ocultado do flash não responde", () => assertFails(env1("cxo", "f", "cxOculto")));
  await t("caixa: os outros respondem esse flash", () => assertSucceeds(env1("cxr", "f", "cxOculto")));
  await t(ESTRITO ? "caixa: nome escrito pelo aparelho é recusado" : "caixa: o site antigo ainda manda o nome", () => (ESTRITO ? assertFails : assertSucceeds)(env1("cxr", "d", "cxPost", { nome: "Outro Nome" })));
  if (ESTRITO) await t("caixa: foto escrita pelo aparelho é recusada", () => assertFails(env1("cxr", "d", "cxPost", { foto: "https://exemplo.com/x.jpg" })));
  let idCom = "";
  await semRegras(async (db) => { idCom = "cxComNome"; await setDoc(doc(db, "caixa_respostas", idCom), { ...base("d", "cxPost", "cxr", false) }); await setDoc(doc(db, "caixa_respostas", "cxSemDono"), { ...base("d", "cxAnon", "cxr", true) }); });
  const autoria = (id) => setDoc(doc(ctx("cxo"), "caixa_autoria", id), { uid: "cxo", criadoEm: serverTimestamp() });
  await t("caixa: ninguém se põe como autor de uma resposta que já existe", () => assertFails(autoria("cxSemDono")));
  await t("caixa: nem de uma resposta com nome", () => assertFails(autoria(idCom)));
  const conta = async (n, item, extra) => {
    await semRegras((db) => setDoc(doc(db, "ritmo", "cxr"), { inicio: Timestamp.now(), msg: 0, pub: 0, com: 0, parc: 0, cx: n }));
    const db = ctx("cxr"), b = loteSdk(db), r = doc(collection(db, "caixa_respostas"));
    b.set(r, base("d", "cxPost", "cxr", false)); extra?.(b, db);
    b.set(doc(db, "ritmo", "cxr"), { cx: increment(1), ultimaEm: serverTimestamp(), ultimoTipo: "cx", ultimoItem: r.id, itemEm: serverTimestamp() }, { merge: true });
    return b.commit();
  };
  await t("caixa limite: a 50ª resposta do dia passa", () => assertSucceeds(conta(49)));
  await t("caixa limite: a 51ª é recusada", () => assertFails(conta(50)));
  if (ESTRITO) {
    await t("caixa limite: sem o contador é recusada", () => assertFails(setDocSdk(doc(collection(ctx("cxr"), "caixa_respostas")), base("d", "cxPost", "cxr", false))));
    await t("caixa limite: duas respostas com uma soma só é recusado", () => assertFails(conta(1, "", (b, db) => b.set(doc(collection(db, "caixa_respostas")), base("d", "cxPost", "cxr", false)))));
  }
}
// Flash: figurinha com link para um negócio e repostar quando foi mencionado.
await semRegras(async (db) => {
  await setDoc(doc(db, "negocios", "dono_servicos"), { donoId: "dono", tipo: "servicos", nome: "Reparos", criadoEm: antigo }, { merge: true });
  await setDoc(doc(db, "stories", "sMen"), { autorId: "dono", nome: "Dono", tipo: "imagem", midia: fotoS, mencoes: ["bia"], criadoEm: Timestamp.now() });
});
const flash = (quem, extra) => criarFlash(doc(collection(ctx(quem), "stories")), { autorId: quem, nome: quem, tipo: "imagem", midia: fotoS, criadoEm: serverTimestamp(), ...extra });
await t("flash: o 51º flash do dia é recusado", async () => {
  await semRegras((db) => setDoc(doc(db, "ritmo", "hele"), { inicio: Timestamp.now(), msg: 0, pub: 0, com: 0, parc: 0, flash: 50 }));
  await assertFails(criarFlash(doc(collection(ctx("hele"), "stories")), { autorId: "hele", nome: "hele", tipo: "imagem", midia: fotoS, criadoEm: serverTimestamp() }));
  await semRegras((db) => setDoc(doc(db, "ritmo", "hele"), { inicio: Timestamp.now(), msg: 0, pub: 0, com: 0, parc: 0, flash: 49 }));
  await assertSucceeds(criarFlash(doc(collection(ctx("hele"), "stories")), { autorId: "hele", nome: "hele", tipo: "imagem", midia: fotoS, criadoEm: serverTimestamp() }));
});
await t("ritmo: mensagem com o contador de flash de antes continua aceita", async () => {
  const db = ctx("hele"), b = writeBatch(db);
  b.set(doc(db, "ritmo", "hele"), { msg: increment(1), ultimaEm: serverTimestamp(), ultimoTipo: "msg" }, { merge: true });
  await assertSucceeds(b.commit());
});
await t("ritmo: não dá para zerar o contador de flash", async () => {
  const db = ctx("hele"), b = writeBatch(db);
  b.set(doc(db, "ritmo", "hele"), { flash: 0, msg: increment(1), ultimaEm: serverTimestamp(), ultimoTipo: "msg" }, { merge: true });
  await assertFails(b.commit());
});
await t("flash: publicação do Diário compartilhada (com crédito)", () => assertSucceeds(flash("ana", { postDe: { postId: "pCom", autorId: "dono", nome: "Dono" } })));
await t("flash: recusa publicação com autor errado", () => assertFails(flash("ana", { postDe: { postId: "pCom", autorId: "bia", nome: "Bia" } })));
await t("flash: recusa publicação que não existe", () => assertFails(flash("ana", { postDe: { postId: "naoExiste", autorId: "dono", nome: "Dono" } })));
await t("flash: figurinha de link para um negócio", () => assertSucceeds(flash("ana", { link: { negocioId: "dono_servicos", nome: "Reparos", tipo: "servicos", x: 0.5, y: 0.7 } })));
await t("flash: link para negócio que não existe é recusado", () => assertFails(flash("ana", { link: { negocioId: "nao_existe", nome: "X", tipo: "servicos" } })));
await t("flash: link com tipo estranho é recusado", () => assertFails(flash("ana", { link: { negocioId: "dono_servicos", nome: "X", tipo: "site" } })));
await t("flash: quem foi mencionado reposta", () => assertSucceeds(flash("bia", { repostDe: { storyId: "sMen", autorId: "dono", nome: "Dono" } })));
await t("flash: com TUDO junto (repost, link, caixa, enquete anônima, menções, amigos, ocultar) fica dentro do limite", () => assertSucceeds(flash("bia", { texto: "Tudo", repostDe: { storyId: "sMen", autorId: "dono", nome: "Dono" }, link: { negocioId: "dono_servicos", nome: "Reparos", tipo: "servicos", x: 0.5, y: 0.8 }, negocios: ["bia_servicos", "bia_delivery", "bia_lojinha", "bia_imoveis"], perfil: false, caixa: { pergunta: "Pergunte", anonima: true, x: 0.5, y: 0.3 }, enquete: { pergunta: "Gostou?", opcoes: ["Sim", "Não", "Talvez", "Mais ou menos"], x: 0.5, y: 0.6, anonima: true, fimEm: daqui(1400) }, mencoes: ["ana", "edu", "dono"], respostas: "seguindo", publico: "amigos", lista: ["ana", "edu"], ocultoPara: ["dono"] })));
// Flash: localização/hashtag/menção tocáveis, menção oculta e cor da enquete/caixa.
await t("flash: localização tocável no Brasil", () => assertSucceeds(flash("ana", { toques: ["l|Praia da Joaquina, Florianópolis|-27.629|-48.449|0.5|0.3|0.42|0.06"] })));
await t("flash: localização no Norte (Manaus) e no extremo Sul (Chuí)", () => assertSucceeds(flash("ana", { toques: ["l|Manaus|-3.119|-60.021|0.5|0.3|0.4|0.05", "l|Chuí|-33.69|-53.457|0.5|0.6|0.4|0.05"] })));
await t("flash: localização fora do Brasil é recusada", () => assertFails(flash("ana", { toques: ["l|Paris|48.85|2.35|0.5|0.3|0.4|0.05"] })));
await t("flash: localização sem a posição é recusada", () => assertFails(flash("ana", { toques: ["l|Centro|-27.6|-48.5"] })));
await t("flash: campo local solto (fora das figurinhas) é recusado", () => assertFails(flash("ana", { local: { nome: "Centro", lat: -27.6, lng: -48.5 } })));
await t("flash: hashtag e menção tocáveis", () => assertSucceeds(flash("ana", { mencoes: ["edu"], toques: ["h|praia|0.5|0.42|0.3|0.05", "h|verão_2026|0.4|0.6|0.25|0.05", "m|edu|0.5|0.2|0.3|0.05"] })));
await t("flash: toque com posição estranha é recusado", () => assertFails(flash("ana", { toques: ["h|praia|2|0.4|0.3|0.05"] })));
await t("flash: toque com tipo estranho é recusado", () => assertFails(flash("ana", { toques: ["x|praia|0.5|0.4|0.3|0.05"] })));
await t("flash: mais de 18 toques é recusado (8 figurinhas + 10 negócios)", () => assertFails(flash("ana", { toques: Array.from({ length: 19 }, (_, i) => `h|t${i}|0.5|0.5|0.2|0.05`) })));
await t("flash: menção oculta (está nas menções)", () => assertSucceeds(flash("ana", { mencoes: ["edu", "bia"], mencoesOcultas: ["bia"] })));
await t("flash: menção oculta com mais de 10 pessoas é recusada", () => assertFails(flash("ana", { mencoes: ["edu"], mencoesOcultas: Array.from({ length: 11 }, (_, i) => "u" + i) })));
await t("flash: enquete e caixa com cor", () => assertSucceeds(flash("ana", { enquete: { pergunta: "Qual?", opcoes: ["A", "B"], cor: "roxo", fimEm: daqui(600) }, caixa: { pergunta: "Pergunte", anonima: false, cor: "azul" } })));
await t("flash: cor estranha na enquete é recusada", () => assertFails(flash("ana", { enquete: { pergunta: "Qual?", opcoes: ["A", "B"], cor: "#ff0000", fimEm: daqui(600) } })));
await t("flash: com TUDO junto + localização, 8 toques, menção oculta e cores fica dentro do limite", () => assertSucceeds(flash("bia", { texto: "Tudo", repostDe: { storyId: "sMen", autorId: "dono", nome: "Dono" }, link: { negocioId: "dono_servicos", nome: "Reparos", tipo: "servicos", x: 0.5, y: 0.8 }, negocios: ["bia_servicos", "bia_delivery", "bia_lojinha", "bia_imoveis"], perfil: false, caixa: { pergunta: "Pergunte", anonima: true, x: 0.5, y: 0.3, cor: "rosa" }, enquete: { pergunta: "Gostou?", opcoes: ["Sim", "Não", "Talvez", "Mais ou menos"], x: 0.5, y: 0.6, anonima: true, fimEm: daqui(1400), cor: "escuro" }, mencoes: ["ana", "edu", "dono"], mencoesOcultas: ["dono"], respostas: "seguindo", publico: "amigos", lista: ["ana", "edu"], ocultoPara: ["dono"], toques: ["l|Lagoa da Conceição, Florianópolis|-27.60123|-48.47|0.5|0.2|0.4|0.05", ...Array.from({ length: 5 }, (_, i) => `h|tag${i}|0.5|0.${i + 1}|0.2|0.05`), "m|ana|0.3|0.9|0.2|0.05", "m|edu|0.7|0.9|0.2|0.05"] })));
// Teste (quiz) no flash: enquete com a resposta certa marcada (02/11/2026)
await t("teste: flash com quiz (certa = 2) é aceito", () => assertSucceeds(flash("bia", { texto: "Quiz", enquete: { pergunta: "Capital de SC?", opcoes: ["Joinville", "Blumenau", "Florianópolis"], certa: 2, x: 0.5, y: 0.6, cor: "verde" } })));
await t("teste: certa fora das opções é recusada", () => assertFails(flash("bia", { texto: "Quiz", enquete: { pergunta: "?", opcoes: ["A", "B"], certa: 2 } })));
await t("teste: certa negativa é recusada", () => assertFails(flash("bia", { texto: "Quiz", enquete: { pergunta: "?", opcoes: ["A", "B"], certa: -1 } })));
await t("teste: certa em texto é recusada", () => assertFails(flash("bia", { texto: "Quiz", enquete: { pergunta: "?", opcoes: ["A", "B"], certa: "0" } })));
// Contagem regressiva, público do flash e lembretes (02/11/2026)
const fimCt = Timestamp.fromMillis(Math.floor((Date.now() + 2 * 864e5) / 1000) * 1000);
await t("contagem: flash com contagem regressiva é aceito", () => assertSucceeds(flash("bia", { texto: "Ct", contagem: { titulo: "Lançamento", fim: fimCt, x: 0.5, y: 0.4, cor: "rosa" } })));
await t("contagem: terminando em menos de 4 min é recusada", () => assertFails(flash("bia", { texto: "Ct", contagem: { titulo: "Já", fim: daqui(2) } })));
await t("contagem: mais de 1 ano é recusada", () => assertFails(flash("bia", { texto: "Ct", contagem: { titulo: "Longe", fim: daqui(367 * 1440) } })));
await t("contagem: sem título é recusada", () => assertFails(flash("bia", { texto: "Ct", contagem: { titulo: "", fim: fimCt } })));
await t("contagem: campo a mais é recusado", () => assertFails(flash("bia", { texto: "Ct", contagem: { titulo: "X", fim: fimCt, link: "http://x" } })));
await t("público do flash: mulheres de SC e PR é aceito", () => assertSucceeds(flash("bia", { texto: "Alvo", alvo: { genero: "f", local: "estados", ufs: ["SC", "PR"], idadeMin: 18 } })));
await t("público do flash: campo estranho é recusado", () => assertFails(flash("bia", { texto: "Alvo", alvo: { genero: "f", quem: "todos" } })));
await t("público do flash: em texto é recusado", () => assertFails(flash("bia", { texto: "Alvo", alvo: "todos" })));
await t("flash: com TUDO junto + teste + contagem + público fica dentro do limite", () => assertSucceeds(flash("bia", { texto: "Tudo", repostDe: { storyId: "sMen", autorId: "dono", nome: "Dono" }, link: { negocioId: "dono_servicos", nome: "Reparos", tipo: "servicos", x: 0.5, y: 0.8 }, negocios: ["bia_servicos", "bia_delivery", "bia_lojinha", "bia_imoveis"], perfil: false, caixa: { pergunta: "Pergunte", anonima: true, x: 0.5, y: 0.3, cor: "rosa" }, enquete: { pergunta: "Qual a certa?", opcoes: ["Uma", "Duas", "Três", "Quatro"], certa: 3, x: 0.5, y: 0.6, cor: "escuro" }, contagem: { titulo: "Grande lançamento", fim: fimCt, x: 0.5, y: 0.2, cor: "azul" }, alvo: { idadeMin: 18, idadeMax: 40, genero: "m", local: "perto", perto: { lat: -27.6, lng: -48.5, km: 25, nome: "Floripa" }, seguidores: "seguidores" }, mencoes: ["ana", "edu", "dono"], mencoesOcultas: ["dono"], respostas: "seguindo", publico: "amigos", lista: ["ana", "edu"], ocultoPara: ["dono"], toques: ["l|Lagoa da Conceição, Florianópolis|-27.60123|-48.47|0.5|0.2|0.4|0.05", ...Array.from({ length: 5 }, (_, i) => `h|tag${i}|0.5|0.${i + 1}|0.2|0.05`), "m|ana|0.3|0.9|0.2|0.05", "m|edu|0.7|0.9|0.2|0.05"] })));
await t("flash: com TUDO junto + tamanho (k) na enquete, caixa, contagem e link fica dentro do limite", () => assertSucceeds(flash("bia", { texto: "Tudo", repostDe: { storyId: "sMen", autorId: "dono", nome: "Dono" }, link: { negocioId: "dono_servicos", nome: "Reparos", tipo: "servicos", x: 0.5, y: 0.8, k: 1.35 }, negocios: ["bia_servicos", "bia_delivery", "bia_lojinha", "bia_imoveis"], perfil: false, caixa: { pergunta: "Pergunte", anonima: true, x: 0.5, y: 0.3, k: 0.75, cor: "rosa" }, enquete: { pergunta: "Qual a certa?", opcoes: ["Uma", "Duas", "Três", "Quatro"], certa: 3, x: 0.5, y: 0.6, k: 1.3, cor: "escuro" }, contagem: { titulo: "Grande lançamento", fim: fimCt, x: 0.5, y: 0.2, k: 0.6, cor: "azul" }, alvo: { idadeMin: 18, idadeMax: 40, genero: "m", local: "perto", perto: { lat: -27.6, lng: -48.5, km: 25, nome: "Floripa" }, seguidores: "seguidores" }, mencoes: ["ana", "edu", "dono"], mencoesOcultas: ["dono"], respostas: "seguindo", publico: "amigos", lista: ["ana", "edu"], ocultoPara: ["dono"], toques: ["l|Lagoa da Conceição, Florianópolis|-27.60123|-48.47|0.5|0.2|0.4|0.05", ...Array.from({ length: 5 }, (_, i) => `h|tag${i}|0.5|0.${i + 1}|0.2|0.05`), "m|ana|0.3|0.9|0.2|0.05", "m|edu|0.7|0.9|0.2|0.05"] })));
await t("flash: tamanho (k) aceito na enquete, caixa e link (o visor prende entre 0,6 e 1,3); campo desconhecido continua recusado", async () => {
  await assertSucceeds(flash("bia", { enquete: { pergunta: "Oi?", opcoes: ["A", "B"], x: 0.5, y: 0.5, k: 1.05, fimEm: daqui(600) } }));
  await assertSucceeds(flash("bia", { caixa: { pergunta: "Oi?", anonima: false, x: 0.5, y: 0.5, k: 0.8 } }));
  await assertFails(flash("bia", { caixa: { pergunta: "Oi?", anonima: false, x: 0.5, y: 0.5, escala: 3 } }));
});
await semRegras((db) => setDoc(doc(db, "stories", "sCt"), { autorId: "bia", nome: "Bia", tipo: "imagem", midia: fotoS, contagem: { titulo: "Lançamento", fim: fimCt }, criadoEm: Timestamp.now() }));
const lem = (quem, extra = {}) => setDoc(doc(ctx(quem), "contagem_lembretes", `sCt_${quem}`), { flashId: "sCt", autorId: "bia", uid: quem, titulo: "Lançamento", fim: fimCt, criadoEm: serverTimestamp(), ...extra });
await t("lembrete: quem vê pede para ser lembrado", () => assertSucceeds(lem("ana")));
await t("lembrete: com o título trocado é recusado", () => assertFails(lem("edu", { titulo: "Outro" })));
await t("lembrete: com o fim trocado é recusado", () => assertFails(lem("edu", { fim: daqui(60) })));
await t("lembrete: em nome de outra pessoa é recusado", () => assertFails(setDoc(doc(ctx("edu"), "contagem_lembretes", "sCt_ana"), { flashId: "sCt", autorId: "bia", uid: "ana", titulo: "Lançamento", fim: fimCt, criadoEm: serverTimestamp() })));
await t("lembrete: o autor não pede no próprio flash", () => assertFails(lem("bia")));
await t("lembrete: o autor do flash vê quem pediu", () => assertSucceeds(getDoc(doc(ctx("bia"), "contagem_lembretes", "sCt_ana"))));
await t("lembrete: outra pessoa não vê", () => assertFails(getDoc(doc(ctx("edu"), "contagem_lembretes", "sCt_ana"))));
await t("lembrete: a pessoa tira o dela", () => assertSucceeds(deleteDoc(doc(ctx("ana"), "contagem_lembretes", "sCt_ana"))));
await t("enquete: posição fora do cartão (x = 1,2) é recusada", () => assertFails(flash("bia", { texto: "E", enquete: { pergunta: "?", opcoes: ["A", "B"], x: 1.2, y: 0.5 } })));
await t("enquete: posição negativa (y = -0,1) é recusada", () => assertFails(flash("bia", { texto: "E", enquete: { pergunta: "?", opcoes: ["A", "B"], x: 0.5, y: -0.1 } })));
await t("enquete: posição nas bordas (x = 0, y = 1) e com 3 casas é aceita", () => assertSucceeds(flash("bia", { texto: "E", enquete: { pergunta: "?", opcoes: ["A", "B"], x: 0, y: 1 } })) .then(() => assertSucceeds(flash("bia", { texto: "E2", enquete: { pergunta: "?", opcoes: ["A", "B"], x: 0.123, y: 0.987 } }))));
await t("teste: certa com casa decimal é recusada", () => assertFails(flash("bia", { texto: "Quiz", enquete: { pergunta: "?", opcoes: ["A", "B"], certa: 0.5 } })));
await t("teste: flash com TUDO junto + quiz fica dentro do limite", () => assertSucceeds(flash("bia", { texto: "Tudo", repostDe: { storyId: "sMen", autorId: "dono", nome: "Dono" }, link: { negocioId: "dono_servicos", nome: "Reparos", tipo: "servicos", x: 0.5, y: 0.8 }, negocios: ["bia_servicos", "bia_delivery", "bia_lojinha", "bia_imoveis"], perfil: false, caixa: { pergunta: "Pergunte", anonima: true, x: 0.5, y: 0.3, cor: "rosa" }, enquete: { pergunta: "Qual a certa?", opcoes: ["Uma", "Duas", "Três", "Quatro"], certa: 3, x: 0.5, y: 0.6, fimEm: daqui(1400), cor: "escuro" }, mencoes: ["ana", "edu", "dono"], mencoesOcultas: ["dono"], respostas: "seguindo", publico: "amigos", lista: ["ana", "edu"], ocultoPara: ["dono"], toques: ["l|Lagoa da Conceição, Florianópolis|-27.60123|-48.47|0.5|0.2|0.4|0.05", ...Array.from({ length: 5 }, (_, i) => `h|tag${i}|0.5|0.${i + 1}|0.2|0.05`), "m|ana|0.3|0.9|0.2|0.05", "m|edu|0.7|0.9|0.2|0.05"] })));
// negócios marcados (11/11/2026): até 10 dentro de "toques" (na tela / na lista / oculto)
await t("flash: 10 negócios marcados (na tela, na lista e ocultos)", () => assertSucceeds(flash("bia", { toques: Array.from({ length: 10 }, (_, i) => i < 4 ? `n|dono_servicos|t|Reparos ${i} — Lagoa|0.${i + 1}5|0.7|1.15|0` : i < 7 ? `n|dono_delivery|l|Lanches da Ilha ${i}|0|0|0|0` : `n|ana_saude|o|Clínica Ana ${i}|0|0|0|0`) })));
await t("flash: 8 figurinhas tocáveis + 10 negócios", () => assertSucceeds(flash("bia", { toques: [...["l|Lagoa da Conceição, Florianópolis|-27.60123|-48.47|0.5|0.2|0.4|0.05", ...Array.from({ length: 5 }, (_, i) => `h|tag${i}|0.5|0.${i + 1}|0.2|0.05`), "m|ana|0.3|0.9|0.2|0.05", "m|edu|0.7|0.9|0.2|0.05"], ...Array.from({ length: 10 }, (_, i) => i < 4 ? `n|dono_servicos|t|Reparos ${i} — Lagoa|0.${i + 1}5|0.7|1.15|0` : i < 7 ? `n|dono_delivery|l|Lanches da Ilha ${i}|0|0|0|0` : `n|ana_saude|o|Clínica Ana ${i}|0|0|0|0`)] })));
await t("flash: 19 itens nos toques é recusado", () => assertFails(flash("bia", { toques: [...["l|Lagoa da Conceição, Florianópolis|-27.60123|-48.47|0.5|0.2|0.4|0.05", ...Array.from({ length: 5 }, (_, i) => `h|tag${i}|0.5|0.${i + 1}|0.2|0.05`), "m|ana|0.3|0.9|0.2|0.05", "m|edu|0.7|0.9|0.2|0.05"], ...Array.from({ length: 10 }, (_, i) => i < 4 ? `n|dono_servicos|t|Reparos ${i} — Lagoa|0.${i + 1}5|0.7|1.15|0` : i < 7 ? `n|dono_delivery|l|Lanches da Ilha ${i}|0|0|0|0` : `n|ana_saude|o|Clínica Ana ${i}|0|0|0|0`), "h|mais|0.5|0.5|0.2|0.05"] })));
await t("flash: negócio com tipo estranho é recusado", () => assertFails(flash("bia", { toques: ["n|dono_site|l|Site|0|0|0|0"] })));
await t("flash: negócio com modo estranho é recusado", () => assertFails(flash("bia", { toques: ["n|dono_servicos|x|Reparos|0|0|0|0"] })));
await t("flash: negócio sem os números é recusado", () => assertFails(flash("bia", { toques: ["n|dono_servicos|t|Reparos"] })));
await t("flash: nome do negócio com mais de 60 letras é recusado", () => assertFails(flash("bia", { toques: ["n|dono_servicos|l|" + "a".repeat(61) + "|0|0|0|0"] })));
await t("flash: toques que não é lista é recusado", () => assertFails(flash("bia", { toques: "h|tag|0.5|0.5|0.2|0.05" })));
await t("flash: com TUDO junto + 8 figurinhas + 10 negócios marcados fica dentro do limite", () => assertSucceeds(flash("bia", { texto: "Tudo", repostDe: { storyId: "sMen", autorId: "dono", nome: "Dono" }, link: { negocioId: "dono_servicos", nome: "Reparos", tipo: "servicos", x: 0.5, y: 0.8, k: 1.15 }, negocios: ["bia_servicos", "bia_delivery", "bia_lojinha", "bia_imoveis"], perfil: false, caixa: { pergunta: "Pergunte", anonima: true, x: 0.5, y: 0.3, k: 0.75, cor: "rosa" }, enquete: { pergunta: "Qual a certa?", opcoes: ["Uma", "Duas", "Três", "Quatro"], certa: 3, x: 0.5, y: 0.6, k: 1.3, cor: "escuro" }, contagem: { titulo: "Grande lançamento", fim: Timestamp.fromMillis(Date.now() + 3 * 864e5), x: 0.5, y: 0.2, k: 0.6, cor: "azul" }, alvo: { idadeMin: 18, idadeMax: 40, genero: "m", local: "perto", perto: { lat: -27.6, lng: -48.5, km: 25, nome: "Floripa" }, seguidores: "seguidores" }, mencoes: ["ana", "edu", "dono"], mencoesOcultas: ["dono"], respostas: "seguindo", publico: "amigos", lista: ["ana", "edu"], ocultoPara: ["dono"], toques: [...["l|Lagoa da Conceição, Florianópolis|-27.60123|-48.47|0.5|0.2|0.4|0.05", ...Array.from({ length: 5 }, (_, i) => `h|tag${i}|0.5|0.${i + 1}|0.2|0.05`), "m|ana|0.3|0.9|0.2|0.05", "m|edu|0.7|0.9|0.2|0.05"], ...Array.from({ length: 10 }, (_, i) => i < 4 ? `n|dono_servicos|t|Reparos ${i} — Lagoa|0.${i + 1}5|0.7|1.15|0` : i < 7 ? `n|dono_delivery|l|Lanches da Ilha ${i}|0|0|0|0` : `n|ana_saude|o|Clínica Ana ${i}|0|0|0|0`)] })));
await t("flash: aparece em 2 perfis de negócio seus", () => assertSucceeds(flash("dono", { negocios: ["dono_servicos", "dono_delivery"] })));
await t("flash: só nos negócios (não no perfil pessoal)", () => assertSucceeds(flash("dono", { negocios: ["dono_imoveis"], perfil: false })));
await t("flash: em todos os 4 negócios", () => assertSucceeds(flash("dono", { negocios: ["dono_servicos", "dono_delivery", "dono_lojinha", "dono_imoveis"] })));
await t("flash: no negócio de outra pessoa é recusado", () => assertFails(flash("ana", { negocios: ["dono_servicos"] })));
await t("flash: tipo de negócio estranho é recusado", () => assertFails(flash("dono", { negocios: ["dono_site"] })));
await t("flash: lista de negócios vazia é recusada", () => assertFails(flash("dono", { negocios: [] })));
await t("flash: fora do perfil sem negócio nenhum é recusado", () => assertFails(flash("dono", { perfil: false })));
await t("flash: quem não foi mencionado não reposta", () => assertFails(flash("ana", { repostDe: { storyId: "sMen", autorId: "dono", nome: "Dono" } })));
await t("flash: repost com autor errado é recusado", () => assertFails(flash("bia", { repostDe: { storyId: "sMen", autorId: "ana", nome: "Ana" } })));
await t("flash: repost de flash que não existe é recusado", () => assertFails(flash("bia", { repostDe: { storyId: "naoExiste", autorId: "dono", nome: "Dono" } })));
await t("preferências: quem pode me marcar (seguindo)", () => assertSucceeds(setDoc(doc(ctx("ana"), "pref_publicas", "ana"), { permiteMarcar: "seguindo", atualizadoEm: serverTimestamp() })));
await t("preferências: não permitir compartilhar no flash", () => assertSucceeds(setDoc(doc(ctx("dono"), "pref_publicas", "dono"), { permiteFlash: false, atualizadoEm: serverTimestamp() })));
await t("flash: autor desligou o compartilhamento → recusado", () => assertFails(flash("ana", { postDe: { postId: "pCom", autorId: "dono", nome: "Dono" } })));
await t("flash: o próprio autor ainda compartilha a dele", () => assertSucceeds(flash("dono", { postDe: { postId: "pCom", autorId: "dono", nome: "Dono" } })));
await t("preferências: permiteFlash só verdadeiro/falso", () => assertFails(setDoc(doc(ctx("dono"), "pref_publicas", "dono"), { permiteFlash: "sim" })));
await t("preferências: valor estranho é recusado", () => assertFails(setDoc(doc(ctx("ana"), "pref_publicas", "ana"), { permiteMarcar: "todo mundo" })));
await t("preferências: outra pessoa não grava", () => assertFails(setDoc(doc(ctx("bia"), "pref_publicas", "ana"), { permiteMarcar: "todos" })));
await t("preferências: qualquer pessoa logada lê", () => assertSucceeds(getDoc(doc(ctx("bia"), "pref_publicas", "ana"))));

// ---------- reportes do suporte e nota do atendimento ----------
const rep = (quem, id, extra) => setDoc(doc(ctx(quem), "reportes", id), { tipo: "atendimento", chamadoId: "cb1", assunto: "Ajuda com a conta", autorId: quem, alvoId: "mod2", motivo: "grosseria", detalhe: "Foi rude", status: "novo", criadoEm: serverTimestamp(), ...extra });
await t("reporte: quem abriu o chamado reporta o atendimento", () => assertSucceeds(rep("bia", "atendimento_cb1_bia")));
await t("reporte: id fora do padrão é recusado", () => assertFails(rep("bia", "qualquer")));
await t("reporte: outra pessoa não reporta o chamado de alguém", () => assertFails(rep("ana", "atendimento_cb1_ana")));
await t("reporte: motivo estranho é recusado", () => assertFails(rep("bia", "atendimento_cb1_bia", { motivo: "xingou" })));
await t("reporte: quem reportou vê o próprio reporte", () => assertSucceeds(getDoc(doc(ctx("bia"), "reportes", "atendimento_cb1_bia"))));
await t("reporte: o suporte (quem atendeu) não lê", () => assertFails(getDoc(doc(ctx("mod2"), "reportes", "atendimento_cb1_bia"))));
await t("reporte: o suporte não lista os reportes", () => assertFails(getDocs(query(collection(ctx("mod2"), "reportes")))));
await t("reporte: a moderação lê", () => assertSucceeds(getDoc(doc(ctx("mod"), "reportes", "atendimento_cb1_bia"))));
await t("reporte: o dono lista", () => assertSucceeds(getDocs(query(collection(ctx("adm"), "reportes")))));
await t("reporte: a moderação NÃO resolve direto (só pelo servidor)", () => assertFails(updateDoc(doc(ctx("mod"), "reportes", "atendimento_cb1_bia"), { status: "resolvido", nota: "Conversamos com a equipe", analisadaPor: "mod", analisadaEm: serverTimestamp() })));
await t("reporte: quem reportou não muda a situação", () => assertFails(updateDoc(doc(ctx("bia"), "reportes", "atendimento_cb1_bia"), { status: "descartado" })));
await t("reporte: a equipe reporta a pessoa do chamado", () => assertSucceeds(setDoc(doc(ctx("mod2"), "reportes", "usuario_cb1_mod2"), { tipo: "usuario", chamadoId: "cb1", assunto: "Ajuda", autorId: "mod2", alvoId: "bia", alvoNome: "Bia", motivo: "ofensa", status: "novo", criadoEm: serverTimestamp() })));
await t("reporte: a equipe não reporta outra pessoa que não é do chamado", () => assertFails(setDoc(doc(ctx("mod2"), "reportes", "usuario_cb1_mod2"), { tipo: "usuario", chamadoId: "cb1", autorId: "mod2", alvoId: "ana", motivo: "ofensa", status: "novo", criadoEm: serverTimestamp() })));
await t("reporte: usuário comum não reporta como equipe", () => assertFails(setDoc(doc(ctx("bia"), "reportes", "usuario_cb1_bia"), { tipo: "usuario", chamadoId: "cb1", autorId: "bia", alvoId: "bia", motivo: "ofensa", status: "novo", criadoEm: serverTimestamp() })));
await t("nota do atendimento: quem abriu dá 5 estrelas", () => assertSucceeds(setDoc(doc(ctx("bia"), "suporte_notas", "cb1"), { uid: "bia", nota: 5, comentario: "Rápido!", atendidoPor: "mod2", criadoEm: serverTimestamp() })));
await t("nota do atendimento: não troca depois", () => assertFails(setDoc(doc(ctx("bia"), "suporte_notas", "cb1"), { uid: "bia", nota: 1, criadoEm: serverTimestamp() })));
await t("nota do atendimento: outra pessoa não avalia", () => assertFails(setDoc(doc(ctx("ana"), "suporte_notas", "cb1"), { uid: "ana", nota: 1, criadoEm: serverTimestamp() })));
await t("nota do atendimento: atendente inventado é recusado", async () => {
  await semRegras((db) => setDoc(doc(db, "suporte", "cbNota"), { uid: "bia", status: "fechado", atendidoPor: "mod2" }));
  await assertFails(setDoc(doc(ctx("bia"), "suporte_notas", "cbNota"), { uid: "bia", nota: 1, atendidoPor: "mod", criadoEm: serverTimestamp() }));
});
await t("reporte: resolvido não volta para novo", async () => {
  await semRegras((db) => setDoc(doc(db, "reportes", "repFim"), { tipo: "atendimento", chamadoId: "cb1", autorId: "bia", alvoId: "mod2", motivo: "grosseria", status: "resolvido", criadoEm: Timestamp.now() }));
  await assertFails(updateDoc(doc(ctx("mod"), "reportes", "repFim"), { status: "novo", analisadaPor: "mod", analisadaEm: serverTimestamp() }));
});
await t("reporte: nem com a hora do servidor (só pela função moderacao)", async () => {
  await semRegras((db) => setDoc(doc(db, "reportes", "repNovo"), { tipo: "atendimento", chamadoId: "cb1", autorId: "bia", alvoId: "mod2", motivo: "grosseria", status: "novo", criadoEm: Timestamp.now() }));
  await assertFails(updateDoc(doc(ctx("mod"), "reportes", "repNovo"), { status: "em_analise", analisadaPor: "mod", analisadaEm: Timestamp.fromMillis(Date.now() - 864e5) }));
  await assertFails(updateDoc(doc(ctx("mod"), "reportes", "repNovo"), { status: "em_analise", analisadaPor: "mod", analisadaEm: serverTimestamp() })); // só pelo servidor
});
await t("nota do atendimento: nota 6 é recusada", async () => { await semRegras((db) => setDoc(doc(db, "suporte", "cb9"), { uid: "bia", assunto: "x", categoria: "conta", status: "fechado" })); await assertFails(setDoc(doc(ctx("bia"), "suporte_notas", "cb9"), { uid: "bia", nota: 6, criadoEm: serverTimestamp() })); });
await t("nota do atendimento: a equipe lê", () => assertSucceeds(getDoc(doc(ctx("mod2"), "suporte_notas", "cb1"))));

await t("perfil: a rosinha do duo só pelo servidor", () => assertFails(updateDoc(doc(ctx("ana"), "perfis_publicos", "ana"), { duoCapa: "rosa" })));
await t("perfil: nem a gaveta do duo", async () => { await assertFails(updateDoc(doc(ctx("ana"), "perfis_publicos", "ana"), { duoCapa: "gaveta" })); await assertFails(updateDoc(doc(ctx("ana"), "perfis_publicos", "ana"), { duoCapa: "gaveta-fixa" })); });
await t("perfil: rosinha com valor estranho é recusada", () => assertFails(updateDoc(doc(ctx("ana"), "perfis_publicos", "ana"), { duoCapa: "piscando" })));

// ---------- verificação do perfil ----------
const docJ = "data:image/jpeg;base64," + "A".repeat(4000);
const pedidoV = (extra) => ({ uid: "bia", categoria: "profissional", nomeLegal: "Beatriz Souza", conhecidoComo: "Bia", documentoTipo: "rg", selfie: "data:image/jpeg;base64,/9j/U0VMRklF", documento: docJ, links: ["https://instagram.com/bia"], motivo: "Tenho perfis falsos com meu nome.", status: "pendente", criadoEm: serverTimestamp(), atualizadoEm: serverTimestamp(), ...extra });
await semRegras((db) => setDoc(doc(db, "verificacoes", "bia"), { ...pedidoV(), criadoEm: Timestamp.now(), atualizadoEm: Timestamp.now() })); // o servidor gravou
await t("verificação: a pessoa NÃO envia o pedido direto (só pelo servidor, que confere tudo)", () => assertFails(setDoc(doc(ctx("edu"), "verificacoes", "edu"), pedidoV({ uid: "edu" }))));
await t("verificação: nem em nome de outra pessoa", () => assertFails(setDoc(doc(ctx("ana"), "verificacoes", "bia2"), pedidoV({ uid: "bia2" }))));
await t("verificação: a pessoa lê o próprio pedido", () => assertSucceeds(getDoc(doc(ctx("bia"), "verificacoes", "bia"))));
await t("verificação: outra pessoa não lê o pedido", () => assertFails(getDoc(doc(ctx("ana"), "verificacoes", "bia"))));
await t("verificação: o suporte não lê (só a moderação)", () => assertFails(getDoc(doc(ctx("mod2"), "verificacoes", "bia"))));
await t("sanção: moderação não suspende quem é dono da equipe", () => assertFails(setDoc(doc(ctx("mod"), "sancoes", "adm"), { tipo: "suspensao", motivo: "x", ate: Timestamp.fromMillis(Date.now() + 864e5), por: "mod", em: serverTimestamp() })));
await t("sanção: a moderação NÃO grava direto (só pelo servidor)", async () => {
  await semRegras((db) => setDoc(doc(db, "sancoes", "hx"), { tipo: "suspensao", motivo: "a", ate: Timestamp.fromMillis(Date.now() + 864e5), por: "mod", em: Timestamp.now(), historico: [{ tipo: "suspensao", motivo: "a" }] }));
  await assertFails(setDoc(doc(ctx("mod"), "sancoes", "hx"), { tipo: "banimento", motivo: "b", ate: null, por: "mod", em: serverTimestamp(), historico: [{ tipo: "suspensao", motivo: "a" }, { tipo: "banimento", motivo: "b" }] }));
});
await t("sanção: ninguém reescreve o histórico", () => assertFails(setDoc(doc(ctx("mod"), "sancoes", "hx"), { tipo: "banimento", motivo: "c", ate: null, por: "mod", em: serverTimestamp(), historico: [{ tipo: "banimento", motivo: "c" }] })));
await t("sanção: moderação não apaga a sanção (só os donos)", () => assertFails(deleteDoc(doc(ctx("mod"), "sancoes", "hx"))));
await t("comunicado: link de outro site ou 'javascript:' é recusado", async () => {
  const c = (link) => setDoc(doc(ctx("mod"), "comunicados", "cmL"), { titulo: "Aviso", texto: "x", tipo: "info", ativo: true, por: "mod", em: serverTimestamp(), link });
  await assertFails(c("javascript:alert(1)")); await assertFails(c("https://golpe.com")); await assertFails(c("//golpe.com")); await assertSucceeds(c("ajuda.html#planos"));
});
await t("comunicado: data 'em' inventada é recusada", () => assertFails(setDoc(doc(ctx("mod"), "comunicados", "cmL2"), { titulo: "Aviso", tipo: "info", ativo: true, por: "mod", em: Timestamp.fromMillis(Date.now() - 864e5) })));
await t("notas do cliente: etiquetas curtas passam", () => assertSucceeds(setDoc(doc(ctx("ana"), "notas_clientes", "ana_bia"), { donoId: "ana", clienteId: "bia", etiquetas: ["VIP", "Paga em dia"], nota: "ok", atualizadoEm: serverTimestamp() })));
await t("notas do cliente: etiqueta enorme ou que não é texto é recusada", async () => {
  await assertFails(setDoc(doc(ctx("ana"), "notas_clientes", "ana_bia"), { donoId: "ana", clienteId: "bia", etiquetas: ["x".repeat(30)], atualizadoEm: serverTimestamp() }));
  await assertFails(setDoc(doc(ctx("ana"), "notas_clientes", "ana_bia"), { donoId: "ana", clienteId: "bia", etiquetas: [{ a: 1 }], atualizadoEm: serverTimestamp() }));
});
await t("queixa: abrir direto é recusado (só o servidor, que confere a cota)", async () => {
  const db = ctx("ana"), b = writeBatch(db);
  b.set(doc(db, "cotas", "ana"), { inicio: serverTimestamp(), n: 1, ultimaEm: serverTimestamp() });
  b.set(doc(db, "queixas", "dono_servicos_ana"), { negocioId: "dono_servicos", alvoId: "dono", autorId: "ana", tipo: "servicos", motivo: "atraso", texto: "O serviço atrasou duas semanas sem aviso.", status: "aberta", aberturas: 1, resposta: null, criadoEm: serverTimestamp(), abertaEm: serverTimestamp() });
  await assertFails(b.commit());
});
await t("queixa: cota não se mexe direto", () => assertFails(setDoc(doc(ctx("ana"), "cotas", "ana"), { inicio: serverTimestamp(), n: 0, ultimaEm: serverTimestamp() })));
await semRegras(async (db) => {
  await setDoc(doc(db, "queixas", "dono_servicos_edu"), { negocioId: "dono_servicos", alvoId: "dono", autorId: "edu", tipo: "servicos", motivo: "atraso", texto: "Atrasou duas semanas e ninguém avisou.", status: "aberta", aberturas: 1, resposta: null, criadoEm: Timestamp.now(), abertaEm: Timestamp.now() });
  await setDoc(doc(db, "cotas", "edu"), { inicio: Timestamp.now(), n: 1, ultimaEm: Timestamp.now() });
});
await t("queixa: todos leem (página Reclamações)", () => assertSucceeds(getDoc(doc(ctx("bia"), "queixas", "dono_servicos_edu"))));
await t("queixa: o negócio não responde direto", () => assertFails(updateDoc(doc(ctx("dono"), "queixas", "dono_servicos_edu"), { resposta: "Desculpe", respondidaEm: serverTimestamp() })));
await t("queixa: o cliente não resolve direto", () => assertFails(updateDoc(doc(ctx("edu"), "queixas", "dono_servicos_edu"), { status: "resolvida", resolvidaEm: serverTimestamp() })));
await t("cota: só a própria pessoa lê a sua", async () => { await assertSucceeds(getDoc(doc(ctx("edu"), "cotas", "edu"))); await assertFails(getDoc(doc(ctx("ana"), "cotas", "edu"))); });
await t("verificação: a moderação lê", () => assertSucceeds(getDoc(doc(ctx("mod"), "verificacoes", "bia"))));
await t("verificação: a moderação NÃO decide direto (só pelo servidor, que apaga as fotos)", () => assertFails(updateDoc(doc(ctx("mod"), "verificacoes", "bia"), { status: "aprovada", analisadaPor: "mod", analisadaEm: serverTimestamp(), atualizadoEm: serverTimestamp(), documento: deleteField(), selfie: deleteField() })));
await t("verificação: nem o dono do site decide direto", () => assertFails(updateDoc(doc(ctx("adm"), "verificacoes", "bia"), { status: "recusada", motivoRecusa: "x", analisadaPor: "adm", analisadaEm: serverTimestamp(), atualizadoEm: serverTimestamp(), documento: deleteField(), selfie: deleteField() })));
await t("verificação: a pessoa NÃO cancela direto (só pelo servidor)", () => assertFails(updateDoc(doc(ctx("bia"), "verificacoes", "bia"), { status: "cancelada", atualizadoEm: serverTimestamp(), documento: deleteField(), selfie: deleteField() })));
await t("verificação: a pessoa não muda o pedido", () => assertFails(updateDoc(doc(ctx("bia"), "verificacoes", "bia"), { nomeLegal: "Outro Nome" })));
await t("verificação: ninguém apaga o pedido direto", async () => { await assertFails(deleteDoc(doc(ctx("bia"), "verificacoes", "bia"))); await assertFails(deleteDoc(doc(ctx("mod"), "verificacoes", "bia"))); });
// selo: a moderação só dá com o pedido aprovado; o dono dá direto; tirar é livre
await semRegras(async (db) => { for (const u of ["bia", "edu", "hele"]) { await setDoc(doc(db, "usuarios", u), { uid: u, nome: u }, { merge: true }); await setDoc(doc(db, "perfis_publicos", u), { uid: u, nome: u }, { merge: true }); } });
await t("selo: a moderação NÃO dá o selo direto, nem com o pedido aprovado (só pelo servidor)", () => assertFails(updateDoc(doc(ctx("mod"), "usuarios", "bia"), { verificado: true, solicitacaoVerificacao: false, verificacaoRespondidaEm: serverTimestamp() })));
await semRegras((db) => updateDoc(doc(db, "usuarios", "bia"), { verificado: true })); // o servidor deu o selo
await t("selo: nem a moderação põe o selo no perfil público direto (o servidor põe junto com a conta)", () => assertFails(updateDoc(doc(ctx("mod"), "perfis_publicos", "bia"), { verificado: true })));
await t("selo: a moderação NÃO dá o selo com o pedido ainda em análise", () => assertFails(updateDoc(doc(ctx("mod"), "usuarios", "edu"), { verificado: true })));
await t("selo: nem no perfil público", () => assertFails(updateDoc(doc(ctx("mod"), "perfis_publicos", "edu"), { verificado: true })));
await t("selo: a moderação NÃO dá o selo para quem não pediu", () => assertFails(updateDoc(doc(ctx("mod"), "usuarios", "hele"), { verificado: true })));
await t("selo: nem o dono do site dá direto (só pelo servidor)", () => assertFails(updateDoc(doc(ctx("adm"), "usuarios", "hele"), { verificado: true })));
await t("selo: sem a conta verificada, nem o dono põe no perfil público", () => assertFails(updateDoc(doc(ctx("adm"), "perfis_publicos", "hele"), { verificado: true })));
await t("selo: a moderação NÃO tira direto (só pelo servidor)", () => assertFails(updateDoc(doc(ctx("mod"), "usuarios", "hele"), { verificado: false })));
await t("selo: nem tira do perfil público direto (só pelo servidor)", () => assertFails(updateDoc(doc(ctx("mod"), "perfis_publicos", "hele"), { verificado: false })));
await t("selo: o suporte não dá nem tira", () => assertFails(updateDoc(doc(ctx("mod2"), "usuarios", "bia"), { verificado: false })));
await t("selo: a pessoa não se dá o selo", () => assertFails(updateDoc(doc(ctx("hele"), "usuarios", "hele"), { verificado: true })));

// ===================== NEGÓCIOS: campos novos e estatísticas (neg_visitas + neg_stats) =====================
await semRegras(async (db) => {
  await setDoc(doc(db, "usuarios", "loja"), { uid: "loja", nome: "Loja", criadoEm: antigo, aceiteTermos: true });
  await setDoc(doc(db, "negocios", "loja_delivery"), { donoId: "loja", tipo: "delivery", nome: "Burger", cidade: "Florianópolis" });
});
const negX = (extra) => ({ donoId: "loja", tipo: "delivery", nome: "Burger", cidade: "Florianópolis", atualizadoEm: serverTimestamp(), ...extra });
const grava = (extra) => setDoc(doc(ctx("loja"), "negocios", "loja_delivery"), negX(extra));
await t("negócio: Instagram, site, CNPJ, capa, horário por dia e promoção — agora só pelo servidor", () => assertFails(grava({
  instagram: "burger.da_ilha", site: "https://burgerdailha.com.br", cnpj: "11222333000181", capa: "data:image/jpeg;base64,AAAA",
  semana: ["", "11:00-23:00", "11:00-23:00", "11:00-23:00", "11:00-23:00", "11:00-23:59", "18:00-23:59"],
  promocao: { titulo: "10% no primeiro pedido", texto: "Use o cupom no chat.", codigo: "BEMVINDO10", ate: Timestamp.fromMillis(Date.now() + 10 * 864e5) } })));
await t("negócio com TUDO junto (de vazio para completo: 12 itens, 5 fotos, todos os campos, busca com 100 palavras) cabe no limite — agora só pelo servidor", async () => { await assertFails(grava({
  busca: Array.from({ length: 100 }, (_, i) => "palavra" + i), descricao: "x".repeat(600), whatsapp: "48999998888", foto: "data:image/jpeg;base64,AAAA", fotos: Array(5).fill("data:image/jpeg;base64,AAAA"),
  itens: Array.from({ length: 12 }, (_, i) => ({ nome: "Item " + i, preco: 10, foto: "data:image/jpeg;base64,AAAA", secao: "Lanches", descricao: "abc", precoAntigo: 12 })),
  categoria: "hamburguer", horaAbre: "11:00", horaFecha: "23:00", tempoMin: 30, tempoMax: 50, taxaEntrega: 5, pedidoMinimo: 20, dias: ["seg", "ter"], opcoesEntrega: ["entrega"], pagamentos: ["pix"],
  uf: "SC", cidadeIbge: 4205407, bairro: "Centro", rua: "Rua A", numero: "1", complemento: "", cep: "88010001",
  instagram: "burger", site: "https://burger.com", cnpj: "11222333000181", capa: "data:image/jpeg;base64,AAAA",
  semana: ["", "11:00-23:00", "11:00-23:00", "11:00-23:00", "11:00-23:00", "11:00-23:59", "18:00-23:59"],
  promocao: { titulo: "Promo", texto: "x".repeat(200), codigo: "CUPOM10", ate: Timestamp.fromMillis(Date.now() + 864e5) }, principal: "delivery" })); });
await t("negócio: principal (perfil que fica no ar sem plano) aceita um tipo de perfil — agora só pelo servidor", () => assertFails(grava({ principal: "servicos" })));
await t("negócio: principal vazio (null) vale — agora só pelo servidor", () => assertFails(grava({ principal: null })));
await t("negócio: principal que não é tipo de perfil é recusado", () => assertFails(grava({ principal: "comunidade" })));
await t("negócio: principal que não é texto é recusado", () => assertFails(grava({ principal: true })));
// Para anunciar, a conta precisa ser verificada (usuarios.verificado).
await semRegras(async (db) => { await setDoc(doc(db, "usuarios", "semselo"), { uid: "semselo", nome: "Sem selo", criadoEm: antigo, aceiteTermos: true }); });
const negSemSelo = { donoId: "semselo", tipo: "servicos", nome: "Reparos sem selo", cidade: "Florianópolis", atualizadoEm: serverTimestamp() };
await t("negócio: conta NÃO verificada não cria perfil de negócio", () => assertFails(setDoc(doc(ctx("semselo"), "negocios", "semselo_servicos"), negSemSelo)));
await t("anúncio: conta NÃO verificada não cria anúncio de imóvel", () => assertFails(setDoc(doc(ctx("semselo"), "anuncios", "aSemSelo"), { donoId: "semselo", tipo: "imovel", ativo: true, titulo: "Casa", cidade: "Florianópolis", atualizadoEm: serverTimestamp() })));
await t("negócio: a pessoa não se dá o \"verificado\" para poder anunciar", () => assertFails(setDoc(doc(ctx("semselo"), "usuarios", "semselo"), { verificado: true }, { merge: true })));
await semRegras(async (db) => { await setDoc(doc(db, "negocios", "semselo_servicos"), { ...negSemSelo, atualizadoEm: Timestamp.now() }); });
await t("negócio: quem já tinha perfil (de antes da regra) ainda edita enquanto verifica — agora só pelo servidor", () => assertFails(updateDoc(doc(ctx("semselo"), "negocios", "semselo_servicos"), { descricao: "Atualizado", atualizadoEm: serverTimestamp() })));
await semRegras(async (db) => { await setDoc(doc(db, "usuarios", "semselo"), { verificado: true }, { merge: true }); });
await t("negócio: depois de verificada, a conta cria o perfil — agora só pelo servidor", () => assertFails(setDoc(doc(ctx("semselo"), "negocios", "semselo_delivery"), { ...negSemSelo, tipo: "delivery" })));
await t("negócio: site com mais de 120 letras é recusado", () => assertFails(grava({ site: "https://" + "a".repeat(120) })));
await t("negócio: Instagram com espaço/@ é recusado", () => assertFails(grava({ instagram: "@burger da ilha" })));
await t("negócio: site que não é http(s) é recusado", () => assertFails(grava({ site: "javascript:alert(1)" })));
await t("negócio: CNPJ com 13 números é recusado", () => assertFails(grava({ cnpj: "1122233300018" })));
await t("negócio: capa de outro site é recusada", () => assertFails(grava({ capa: "https://exemplo.com/x.jpg" })));
await t("negócio: horário com 6 dias é recusado", () => assertFails(grava({ semana: ["", "", "", "", "", ""] })));
await t("negócio: horário inválido (25:00) é recusado", () => assertFails(grava({ semana: ["25:00-26:00", "", "", "", "", "", ""] })));
await t("negócio: promoção de 90 dias é recusada (máx. 62)", () => assertFails(grava({ promocao: { titulo: "Promo longa", ate: Timestamp.fromMillis(Date.now() + 90 * 864e5) } })));
await t("negócio: cupom com minúsculas é recusado", () => assertFails(grava({ promocao: { titulo: "Promo", codigo: "abc10", ate: Timestamp.fromMillis(Date.now() + 864e5) } })));
await t("negócio: promoção que já acabou é recusada", () => assertFails(grava({ promocao: { titulo: "Promo velha", ate: Timestamp.fromMillis(Date.now() - 864e5) } })));
await t("negócio: promoção e campos novos vazios valem — agora só pelo servidor", () => assertFails(grava({ instagram: "", site: "", cnpj: "", promocao: null, semana: null })));

const agoraBR = () => { const d = new Date(Date.now() - 3 * 3600e3); return { dia: `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, "0")}${String(d.getUTCDate()).padStart(2, "0")}`, hora: d.getUTCHours() }; };
const NEG = "loja_delivery";
// Desde 09/12/2026: o aparelho grava só a visita (srv: true) e as ações; os números do dia são do servidor (contadores.js).
async function visitar(quem, origem = "vitrine", mexer = {}) {
  const { dia, hora } = agoraBR();
  const visita = { negocioId: NEG, uid: quem, dia, hora, origem, acoes: [], itens: [], srv: true, ...(mexer.visita || {}) };
  if (mexer.semSrv) delete visita.srv;
  return setDoc(doc(ctx(quem), "neg_visitas", mexer.idVisita || `${NEG}_${quem}_${dia}`), visita);
}
async function agir(quem, campo, x, mexer = {}) {
  const { dia } = agoraBR();
  let antes = []; await semRegras(async (d0) => { antes = (await getDoc(doc(d0, "neg_visitas", `${NEG}_${quem}_${dia}`))).data()?.[campo] || []; });
  return updateDoc(doc(ctx(quem), "neg_visitas", `${NEG}_${quem}_${dia}`), { [campo]: [...antes, x], ...(mexer.semSrv ? {} : { srv: true }), ...(mexer.extra || {}) });
}
await t("estatística: a pessoa confere a visita do dia que ainda não existe", () => assertSucceeds(getDoc(doc(ctx("ana"), "neg_visitas", `${NEG}_ana_${agoraBR().dia}`))));
await t("estatística: cliente visita o negócio (só a visita, com srv)", () => assertSucceeds(visitar("ana", "busca")));
await t("estatística: a mesma pessoa no mesmo dia não conta de novo", () => assertFails(visitar("ana", "busca")));
await t("estatística: outra pessoa visita", () => assertSucceeds(visitar("bia", "link")));
await t("estatística: o dono visitando o próprio negócio não conta", () => assertFails(visitar("loja")));
await t("estatística: visita sem srv é recusada (o servidor não contaria)", () => assertFails(visitar("edu", "vitrine", { semSrv: true })));
await t("estatística: dia errado é recusado", () => assertFails(visitar("edu", "vitrine", { visita: { dia: "20200101" } })));
await t("estatística: hora errada é recusada", () => assertFails(visitar("edu", "vitrine", { visita: { hora: (agoraBR().hora + 5) % 24 } })));
await t("estatística: origem desconhecida é recusada", () => assertFails(visitar("edu", "hacker")));
await t("estatística: visita em nome de outra pessoa é recusada", () => assertFails(visitar("edu", "vitrine", { visita: { uid: "ana" } })));
await t("estatística: visita já com ações é recusada", () => assertFails(visitar("edu", "vitrine", { visita: { acoes: ["whats"] } })));
await t("estatística: ninguém mexe nos números (só o servidor)", async () => {
  await assertFails(setDoc(doc(ctx("edu"), "neg_stats", `${NEG}_${agoraBR().dia}`), { negocioId: NEG, donoId: "loja", dia: agoraBR().dia, v: 50, o: {}, h: {}, a: {}, it: {} }));
  await semRegras((db) => setDoc(doc(db, "neg_stats", `${NEG}_${agoraBR().dia}`), { negocioId: NEG, donoId: "loja", dia: agoraBR().dia, v: 2, o: { busca: 1, link: 1 }, h: {}, a: {}, it: {} }));
  await assertFails(updateDoc(doc(ctx("edu"), "neg_stats", `${NEG}_${agoraBR().dia}`), { v: increment(1) }));
});
await t("estatística: tocar no WhatsApp entra na visita", () => assertSucceeds(agir("ana", "acoes", "whats")));
await t("estatística: a mesma ação no mesmo dia não entra de novo", () => assertFails(agir("ana", "acoes", "whats")));
await t("estatística: outra ação (rota) entra", () => assertSucceeds(agir("ana", "acoes", "rota")));
await t("estatística: ação mudando outro campo junto é recusada", () => assertFails(agir("ana", "acoes", "site", { extra: { origem: "link" } })));
await t("estatística: ação desconhecida é recusada", () => assertFails(agir("ana", "acoes", "hackear")));
await t("estatística: item visto (prato) entra", () => assertSucceeds(agir("bia", "itens", "p_x_bacon")));
await t("estatística: item com nome estranho é recusado", () => assertFails(agir("bia", "itens", "p_X Bacon!")));
await semRegras((db) => setDoc(doc(db, "neg_visitas", `${NEG}_edu_${agoraBR().dia}`), { negocioId: NEG, uid: "edu", dia: agoraBR().dia, hora: agoraBR().hora, origem: "vitrine", acoes: [], itens: [] }));
await t("estatística: visita de antes (sem srv): ação sem srv é recusada", () => assertFails(agir("edu", "acoes", "site", { semSrv: true })));
await t("estatística: visita de antes (sem srv) ganha srv junto com a ação", () => assertSucceeds(agir("edu", "acoes", "site")));
await t("estatística: o dono lê os números do negócio", () => assertSucceeds(getDocs(query(collection(ctx("loja"), "neg_stats"), where("donoId", "==", "loja")))));
await t("estatística: outra pessoa não lê os números", () => assertFails(getDocs(query(collection(ctx("bia"), "neg_stats"), where("donoId", "==", "loja")))));
await t("estatística: o dono NÃO lê quem visitou", () => assertFails(getDoc(doc(ctx("loja"), "neg_visitas", `${NEG}_ana_${agoraBR().dia}`))));
await t("estatística: a pessoa lê a própria visita", () => assertSucceeds(getDoc(doc(ctx("ana"), "neg_visitas", `${NEG}_ana_${agoraBR().dia}`))));
await t("estatística: ninguém apaga visitas nem números", () => assertFails(deleteDoc(doc(ctx("loja"), "neg_stats", `${NEG}_${agoraBR().dia}`))));

// ---------- planos dos negócios: desde 09/12/2026 só o servidor (função "planos") grava; aqui só a leitura ----------
await semRegras((db) => setDoc(doc(db, "admins", "com"), { nome: "Comercial", papel: "comercial" }));
const pedidoPlano = (uid, x = {}) => ({ uid, nome: "Loja X", email: uid + "@t.com", plano: "pro", meses: 3, valor: 119.7, txid: "HFLOJA123ABC", status: "pendente", criadoEm: serverTimestamp(), ...x });
const negPlano = (uid, x = {}) => ({ uid, nome: "Loja X", email: uid + "@t.com", tipo: "apoio", plano: "pro", valorProposto: 19.95, contato: "48 99999-0000", mensagem: "Sou autônoma e a renda caiu este mês, preciso de ajuda.", status: "novo", criadoEm: serverTimestamp(), comprovanteTipo: "bolsa", declaracao: true, comprovante: { tipo: "imagem", url: "data:image/jpeg;base64,/9j/", nome: "bolsa.jpg" }, ...x });
await semRegras(async (db) => {
  await setDoc(doc(db, "planos_pedidos", "pp1"), { ...pedidoPlano("loja"), criadoEm: Timestamp.now() });
  await setDoc(doc(db, "planos", "loja"), { plano: "pro", ate: Timestamp.fromMillis(Date.now() + 90 * 864e5), meses: 3, pedidoId: "pp1", ativadoEm: Timestamp.now(), ativadoPor: "adm" });
  await setDoc(doc(db, "planos_negociacoes", "loja"), { ...negPlano("loja"), criadoEm: Timestamp.now() });
});
await t("plano: a pessoa NÃO cria pedido direto (só pelo servidor)", () => assertFails(setDoc(doc(ctx("loja"), "planos_pedidos", "pp2"), pedidoPlano("loja"))));
await t("plano: a pessoa NÃO cancela direto (só pelo servidor)", () => assertFails(updateDoc(doc(ctx("loja"), "planos_pedidos", "pp1"), { status: "cancelado" })));
await t("plano: a pessoa não marca o próprio pedido como pago", () => assertFails(updateDoc(doc(ctx("loja"), "planos_pedidos", "pp1"), { status: "pago" })));
await t("plano: a pessoa lê os próprios pedidos", () => assertSucceeds(getDocs(query(collection(ctx("loja"), "planos_pedidos"), where("uid", "==", "loja")))));
await t("plano: outra pessoa não lê o pedido", () => assertFails(getDoc(doc(ctx("bia"), "planos_pedidos", "pp1"))));
await t("plano: comercial NÃO lê os pedidos (só donos)", () => assertFails(getDocs(query(collection(ctx("com"), "planos_pedidos"), where("status", "==", "pendente")))));
await t("plano: moderação NÃO lê os pedidos", () => assertFails(getDoc(doc(ctx("mod"), "planos_pedidos", "pp1"))));
await t("plano: dono lê os pedidos", () => assertSucceeds(getDocs(query(collection(ctx("adm"), "planos_pedidos"), where("status", "==", "pendente")))));
await t("plano: nem o dono confirma o pagamento direto (só pelo servidor)", () => assertFails(updateDoc(doc(ctx("adm"), "planos_pedidos", "pp1"), { status: "pago", decididoPor: "adm", decididoEm: serverTimestamp() })));
await t("plano: nem o dono ativa o plano direto", () => assertFails(setDoc(doc(ctx("adm"), "planos", "bia"), { plano: "pro", ate: Timestamp.fromMillis(Date.now() + 90 * 864e5), meses: 3, ativadoEm: serverTimestamp(), ativadoPor: "adm" })));
await t("plano: a pessoa não se dá o Pro", () => assertFails(setDoc(doc(ctx("bia"), "planos", "bia"), { plano: "pro", ate: Timestamp.fromMillis(Date.now() + 9e9), ativadoEm: serverTimestamp(), ativadoPor: "bia" })));
await t("plano: a pessoa não estica o próprio plano", () => assertFails(updateDoc(doc(ctx("loja"), "planos", "loja"), { ate: Timestamp.fromMillis(Date.now() + 300 * 864e5) })));
await t("plano: qualquer logado lê o plano (selo)", () => assertSucceeds(getDoc(doc(ctx("bia"), "planos", "loja"))));
await t("plano: ninguém apaga pedido nem plano", async () => { await assertFails(deleteDoc(doc(ctx("adm"), "planos_pedidos", "pp1"))); await assertFails(deleteDoc(doc(ctx("adm"), "planos", "loja"))); });
await t("negociação: a pessoa NÃO pede direto (só pelo servidor)", () => assertFails(setDoc(doc(ctx("bia"), "planos_negociacoes", "bia"), negPlano("bia"))));
await t("negociação: a pessoa não se aprova", () => assertFails(updateDoc(doc(ctx("loja"), "planos_negociacoes", "loja"), { status: "aprovado" })));
await t("negociação: a pessoa lê o próprio pedido", () => assertSucceeds(getDoc(doc(ctx("loja"), "planos_negociacoes", "loja"))));
await t("negociação: outra pessoa não lê", () => assertFails(getDoc(doc(ctx("bia"), "planos_negociacoes", "loja"))));
await t("negociação: comercial não lê", () => assertFails(getDocs(collection(ctx("com"), "planos_negociacoes"))));
await t("negociação: moderação não lê", () => assertFails(getDoc(doc(ctx("mod"), "planos_negociacoes", "loja"))));
await t("negociação: dono lista os pedidos", () => assertSucceeds(getDocs(collection(ctx("adm"), "planos_negociacoes"))));
await t("negociação: nem o dono aprova direto (só pelo servidor)", () => assertFails(updateDoc(doc(ctx("adm"), "planos_negociacoes", "loja"), { status: "em_conversa", decididoPor: "adm", decididoEm: serverTimestamp() })));
await t("negociação: ninguém apaga", () => assertFails(deleteDoc(doc(ctx("adm"), "planos_negociacoes", "loja"))));

// ---------- registro de ações: só os donos leem (o resto vê só as cobranças) ----------
await semRegras((db) => Promise.all([setDoc(doc(db, "admin_log", "l1"), { acao: "aviso", alvo: "bia", por: "mod", em: Timestamp.now() }), setDoc(doc(db, "admin_log", "l2"), { acao: "cobrar_reclamacao", alvo: "loja", detalhe: "queixa:q1", por: "mod", em: Timestamp.now() })]));
await t("registro: dono lê tudo", () => assertSucceeds(getDocs(query(collection(ctx("adm"), "admin_log"), orderBy("em", "desc"), limit(50)))));
await t("registro: dono lê o dia (histórico por pessoa)", () => assertSucceeds(getDocs(query(collection(ctx("adm"), "admin_log"), where("em", ">=", Timestamp.fromMillis(Date.now() - 864e5)), orderBy("em", "asc")))));
await t("registro: moderação NÃO lê o registro", () => assertFails(getDocs(query(collection(ctx("mod"), "admin_log"), orderBy("em", "desc"), limit(50)))));
await t("registro: comercial NÃO lê uma ação", () => assertFails(getDoc(doc(ctx("com"), "admin_log", "l1"))));
await semRegras((db) => setDoc(doc(db, "admins", "semPapel"), { nome: "Sem papel" }));
await t("registro: equipe SEM o campo papel NÃO vira dono", () => assertFails(getDoc(doc(ctx("semPapel"), "admin_log", "l1"))));
await t("registro: a equipe grava uma ação como o painel", () => assertSucceeds(addDoc(collection(ctx("mod"), "admin_log"), { acao: "aviso", alvo: "bia", detalhe: "x", ref: "suporte:1", por: "mod", porNome: "Mod", em: serverTimestamp() })));
await t("registro: campo a mais no registro é recusado", () => assertFails(addDoc(collection(ctx("mod"), "admin_log"), { acao: "aviso", por: "mod", em: serverTimestamp(), extra: "x".repeat(5000) })));
await t("tarefa: concluir com data inventada é recusado; com a do servidor passa", async () => {
  await assertSucceeds(setDoc(doc(ctx("mod"), "equipe_tarefas", "tfC"), { titulo: "Ligar para a loja", status: "a_fazer", prioridade: "normal", criadoPor: "mod", criadoEm: serverTimestamp(), atualizadoEm: serverTimestamp() }));
  await assertFails(updateDoc(doc(ctx("mod"), "equipe_tarefas", "tfC"), { status: "feito", concluidaEm: Timestamp.fromMillis(Date.now() - 30 * 864e5), atualizadoEm: serverTimestamp() }));
  await assertSucceeds(updateDoc(doc(ctx("mod"), "equipe_tarefas", "tfC"), { status: "feito", concluidaEm: serverTimestamp(), atualizadoEm: serverTimestamp() }));
  await assertSucceeds(updateDoc(doc(ctx("mod"), "equipe_tarefas", "tfC"), { status: "a_fazer", concluidaEm: null, atualizadoEm: serverTimestamp() }));
});
await t("registro: moderação lê as cobranças das reclamações", () => assertSucceeds(getDocs(query(collection(ctx("mod"), "admin_log"), where("acao", "==", "cobrar_reclamacao")))));
await t("registro: toda a equipe continua registrando", () => assertSucceeds(addDoc(collection(ctx("mod"), "admin_log"), { acao: "entrou", alvo: "", detalhe: "Entrou no painel", por: "mod", porNome: "Mod", em: serverTimestamp() })));
await t("registro: fora da equipe não registra", () => assertFails(addDoc(collection(ctx("bia"), "admin_log"), { acao: "entrou", por: "bia", em: serverTimestamp() })));

// ---------- Saúde (perfil de negócio) ----------
const sau = (uid, x = {}, s = {}) => ({ donoId: uid, tipo: "saude", nome: "Dra. Ana · Psicóloga", cidade: "Florianópolis", uf: "SC", cidadeIbge: 4205407, categoria: "psicologo", criadoEm: serverTimestamp(), atualizadoEm: serverTimestamp(),
  saude: { profissao: "psicologo", profissaoOutra: "", especialidades: ["Ansiedade e depressão", "TCC"], registro: "12/34567", registroUf: "SC", rqe: "", modalidades: ["consultorio", "online"], convenios: ["Unimed"], particular: true, valorConsulta: 180, duracao: 50, publico: ["adultos", "adolescentes"], idiomas: ["Português"], acessivel: true, formacao: "Psicologia UFSC", ...s }, ...x });
await t("saúde: cria o perfil completo — agora só pelo servidor", () => assertFails(setDoc(doc(ctx("ana"), "negocios", "ana_saude"), sau("ana"))));
await t("saúde: atualiza a especialidade — agora só pelo servidor", () => assertFails(updateDoc(doc(ctx("ana"), "negocios", "ana_saude"), { "saude.especialidades": ["Luto"], atualizadoEm: serverTimestamp() })));
await t("saúde: profissão que não existe é recusada", () => assertFails(setDoc(doc(ctx("bia"), "negocios", "bia_saude"), sau("bia", {}, { profissao: "mago" }))));
await t("saúde: perfil sem o mapa saúde é recusado", async () => { const d = sau("bia"); delete d.saude; await assertFails(setDoc(doc(ctx("bia"), "negocios", "bia_saude"), d)); });
await t("saúde: campo estranho no mapa é recusado", () => assertFails(setDoc(doc(ctx("bia"), "negocios", "bia_saude"), sau("bia", {}, { nota: 5 }))));
await t("saúde: registro com caractere estranho é recusado", () => assertFails(setDoc(doc(ctx("bia"), "negocios", "bia_saude"), sau("bia", {}, { registro: "<script>" }))));
await t("saúde: modalidade estranha é recusada", () => assertFails(setDoc(doc(ctx("bia"), "negocios", "bia_saude"), sau("bia", {}, { modalidades: ["teletransporte"] }))));
await t("saúde: especialidade com mais de 40 letras é recusada", () => assertFails(setDoc(doc(ctx("bia"), "negocios", "bia_saude"), sau("bia", {}, { especialidades: ["x".repeat(41)] }))));
await t("saúde: mais de 30 itens nas listas é recusado", () => assertFails(setDoc(doc(ctx("bia"), "negocios", "bia_saude"), sau("bia", {}, { especialidades: Array(10).fill("a"), convenios: Array(15).fill("b"), idiomas: Array(7).fill("c") }))));
await t("saúde: faltando campo no mapa é recusado", async () => { const d = sau("bia"); delete d.saude.formacao; await assertFails(setDoc(doc(ctx("bia"), "negocios", "bia_saude"), d)); });
await t("saúde: particular que não é sim/não é recusado", () => assertFails(setDoc(doc(ctx("bia"), "negocios", "bia_saude"), sau("bia", {}, { particular: "sim" }))));
await t("saúde: duração absurda é recusada", () => assertFails(setDoc(doc(ctx("bia"), "negocios", "bia_saude"), sau("bia", {}, { duracao: 5000 }))));
await t("saúde: valor da consulta absurdo é recusado", () => assertFails(setDoc(doc(ctx("bia"), "negocios", "bia_saude"), sau("bia", {}, { valorConsulta: 999999 }))));
await t("saúde: veterinário com público de pets e sem registro de RQE — agora só pelo servidor", () => assertFails(setDoc(doc(ctx("bia"), "negocios", "bia_saude"), sau("bia", { categoria: "veterinario" }, { profissao: "veterinario", publico: ["caes", "gatos"], registro: "1234", rqe: "" }))));
await t("saúde: perfil de saúde com TUDO junto (máximo, com busca) cabe nas regras — agora só pelo servidor", () => assertFails(setDoc(doc(ctx("dono"), "negocios", "dono_saude"), sau("dono", { busca: Array.from({ length: 100 }, (_, i) => "palavra" + i), instagram: "dra.ana", site: "https://ana.com.br", cnpj: "", semana: ["", "08:00-12:00", "08:00-18:00", "08:00-18:00", "08:00-18:00", "08:00-18:00", ""], promocao: { titulo: "Primeira consulta", texto: "10% na primeira", codigo: "BEMVINDO", ate: Timestamp.fromMillis(Date.now() + 10 * 864e5) }, geo: { lat: -27.6, lng: -48.5 }, capa: "data:image/jpeg;base64,AAA" },
  { profissao: "medico", especialidades: ["Clínica geral", "Pediatria", "Geriatria", "Cardiologia", "Neurologia", "Dermatologia"], registro: "123456", rqe: "9876", modalidades: ["consultorio", "online", "domicilio"], convenios: ["Unimed", "Bradesco Saúde", "SulAmérica", "Amil", "Hapvida NotreDame", "Porto Saúde", "Cassi", "Geap", "Saúde Caixa", "Postal Saúde", "SC Saúde", "Petlove Saúde", "Outro 1", "Outro 2", "Outro 3"], publico: ["bebes", "criancas", "adolescentes", "adultos", "idosos", "gestantes"], idiomas: ["Português", "Inglês", "Espanhol", "Libras", "Italiano", "Francês", "Alemão"], formacao: "y".repeat(200) }))));

// ---------- Automotivo (tipo novo, 10/11/2026) ----------
const auto = (uid, x = {}) => ({ donoId: uid, tipo: "automotivo", nome: "Oficina do Zé", cidade: "Florianópolis", uf: "SC", cidadeIbge: 4205407, categoria: "mecanica", categoriaPersonalizada: "",
  precoDesde: 80, atendimento: ["local", "leva"], diferenciais: ["garantia", "cartao"], pagamentos: ["pix", "credito"], regiao: "Grande Florianópolis", experiencia: 12, dias: ["seg", "ter"], horario: "08:00 às 18:00",
  itens: [{ nome: "Troca de óleo", preco: 120, foto: "", unidade: "fixo", duracao: "1 hora", descricao: "Óleo e filtro" }], fotos: [], criadoEm: serverTimestamp(), atualizadoEm: serverTimestamp(), ...x });
await t("automotivo: cria o perfil — agora só pelo servidor", () => assertFails(setDoc(doc(ctx("ana"), "negocios", "ana_automotivo"), auto("ana"))));
await t("automotivo: atualiza o preço — agora só pelo servidor", () => assertFails(updateDoc(doc(ctx("ana"), "negocios", "ana_automotivo"), { precoDesde: 90, atualizadoEm: serverTimestamp() })));
await t("automotivo: id que não bate com o tipo é recusado", () => assertFails(setDoc(doc(ctx("bia"), "negocios", "bia_servicos"), auto("bia"))));
await t("automotivo: perfil de outra pessoa é recusado", () => assertFails(setDoc(doc(ctx("bia"), "negocios", "ana2_automotivo"), auto("ana2"))));
await t("automotivo: tipo que não existe continua recusado", () => assertFails(setDoc(doc(ctx("bia"), "negocios", "bia_aviao"), auto("bia", { tipo: "aviao" }))));
await t("automotivo: pode ser o perfil principal — agora só pelo servidor", () => assertFails(updateDoc(doc(ctx("ana"), "negocios", "ana_automotivo"), { principal: "automotivo", atualizadoEm: serverTimestamp() })));
await t("automotivo: perfil com TUDO junto (máximo, com busca) cabe nas regras — agora só pelo servidor", () => assertFails(setDoc(doc(ctx("dono"), "negocios", "dono_automotivo"), auto("dono", { busca: Array.from({ length: 100 }, (_, i) => "palavra" + i), instagram: "oficina.ze", site: "https://ze.com.br", cnpj: "", principal: "automotivo",
  semana: ["", "08:00-12:00", "08:00-18:00", "08:00-18:00", "08:00-18:00", "08:00-18:00", ""], promocao: { titulo: "Revisão completa", texto: "10% na revisão", codigo: "REVISA10", ate: Timestamp.fromMillis(Date.now() + 10 * 864e5) }, geo: { lat: -27.6, lng: -48.5 }, capa: "data:image/jpeg;base64,AAA",
  itens: Array.from({ length: 12 }, (_, i) => ({ nome: "Serviço " + i, preco: 100 + i, foto: "", unidade: "fixo", duracao: "1 hora", descricao: "x".repeat(160) })) }))));
await t("automotivo: a moderação NÃO bane direto (só pelo servidor)", () => assertFails(setDoc(doc(ctx("mod"), "programa_banidos", "bia_automotivo"), { uid: "bia", tipo: "automotivo", motivo: "Golpe", por: "mod", em: serverTimestamp() })));
await semRegras((db) => setDoc(doc(db, "programa_banidos", "bia_automotivo"), { uid: "bia", tipo: "automotivo", motivo: "Golpe", por: "mod", em: Timestamp.now() }));
await t("imóveis: banido do programa Imóveis não cria anúncio", async () => {
  await semRegras((db) => setDoc(doc(db, "programa_banidos", "dono_imoveis"), { uid: "dono", tipo: "imoveis", motivo: "Golpe", por: "mod", em: Timestamp.now() }));
  await assertFails(setDoc(doc(ctx("dono"), "anuncios", "a-ban"), anuncio()));
  await assertFails(deleteDoc(doc(ctx("mod"), "programa_banidos", "dono_imoveis"))); // só pelo servidor
  await semRegras((db) => deleteDoc(doc(db, "programa_banidos", "dono_imoveis")));
});
await t("automotivo: banido não cria o perfil", () => assertFails(setDoc(doc(ctx("bia"), "negocios", "bia_automotivo"), auto("bia"))));

// ---------- banimento de um programa ----------
await t("banimento: a moderação NÃO bane direto (só pelo servidor)", () => assertFails(setDoc(doc(ctx("mod"), "programa_banidos", "bia_comunidade"), { uid: "bia", tipo: "comunidade", motivo: "Vendendo celular", por: "mod", em: serverTimestamp() })));
await semRegras((db) => setDoc(doc(db, "programa_banidos", "bia_comunidade"), { uid: "bia", tipo: "comunidade", motivo: "Vendendo celular", por: "mod", em: Timestamp.now() }));
await t("banimento: a pessoa lê o próprio", () => assertSucceeds(getDoc(doc(ctx("bia"), "programa_banidos", "bia_comunidade"))));
await t("banimento: outra pessoa não lê", () => assertFails(getDoc(doc(ctx("ana"), "programa_banidos", "bia_comunidade"))));
await t("banimento: usuário comum não bane", () => assertFails(setDoc(doc(ctx("ana"), "programa_banidos", "bia_saude"), { uid: "bia", tipo: "saude", motivo: "teste", por: "ana", em: serverTimestamp() })));
await t("banimento: id que não bate é recusado", () => assertFails(setDoc(doc(ctx("mod"), "programa_banidos", "bia_x"), { uid: "bia", tipo: "saude", motivo: "teste", por: "mod", em: serverTimestamp() })));
await t("banimento: banido do programa Saúde não cria o perfil de novo — agora só pelo servidor", async () => {
  await semRegras((db) => setDoc(doc(db, "programa_banidos", "bia_saude"), { uid: "bia", tipo: "saude", motivo: "Registro falso", por: "mod", em: Timestamp.now() }));
  await assertFails(setDoc(doc(ctx("bia"), "negocios", "bia_saude"), sau("bia", { categoria: "veterinario" }, { profissao: "veterinario", publico: ["caes"], registro: "1234" })));
});
await t("banimento: com prazo vencido, volta a poder — agora só pelo servidor", async () => {
  await semRegras((db) => setDoc(doc(db, "programa_banidos", "bia_saude"), { uid: "bia", tipo: "saude", motivo: "Registro falso", ate: Timestamp.fromMillis(Date.now() - 1000), por: "mod", em: Timestamp.now() }));
  await assertFails(setDoc(doc(ctx("bia"), "negocios", "bia_saude"), sau("bia", { categoria: "veterinario" }, { profissao: "veterinario", publico: ["caes"], registro: "1234" })));
});
await t("banimento: escondido pela equipe, o dono não mostra o perfil de novo", async () => {
  await semRegras((db) => setDoc(doc(db, "negocios", "bia_saude"), sau("bia", { categoria: "veterinario" }, { profissao: "veterinario", publico: ["caes"], registro: "1234" })));
  await assertSucceeds(updateDoc(doc(ctx("mod"), "negocios", "bia_saude"), { ocultoAte: Timestamp.fromMillis(Date.now() + 9e9), ocultoPelaEquipe: true }));
  await assertFails(updateDoc(doc(ctx("bia"), "negocios", "bia_saude"), { ocultoAte: null, atualizadoEm: serverTimestamp() }));
});

// ---------- Comunidade ----------
const com = (uid, x = {}) => ({ donoId: uid, categoria: "doacao", tipoItem: "moveis", titulo: "Sofá de 3 lugares", descricao: "Em bom estado, retirar no Centro.", fotos: [], estado: "usado", entrega: "retirar", status: "disponivel", uf: "SC", cidade: "Florianópolis", cidadeIbge: 4205407, bairro: "Centro", aceiteRegras: true, criadoEm: serverTimestamp(), atualizadoEm: serverTimestamp(), ...x });
await t("comunidade: doação", () => assertSucceeds(setDoc(doc(ctx("ana"), "comunidade", "c1"), com("ana"))));
await t("busca: anúncio da Comunidade com as palavras da busca", () => assertSucceeds(setDoc(doc(ctx("ana"), "comunidade", "cb1"), com("ana", { busca: ["berco", "ber", "berc", "madeira"] }))));
await t("busca: mais de 100 palavras é recusado", () => assertFails(setDoc(doc(ctx("ana"), "comunidade", "cb2"), com("ana", { busca: Array.from({ length: 101 }, (_, i) => "p" + i) }))));
await t("busca: o dono preenche só a busca num negócio antigo — agora só pelo servidor", () => assertFails(updateDoc(doc(ctx("loja"), "negocios", "loja_delivery"), { busca: ["burger", "bur", "burg", "lanche"] })));
await t("busca: outra pessoa não mexe na busca de um negócio", () => assertFails(updateDoc(doc(ctx("ana"), "negocios", "loja_delivery"), { busca: ["golpe"] })));
await t("busca: negócio com mais de 100 palavras é recusado", () => assertFails(updateDoc(doc(ctx("loja"), "negocios", "loja_delivery"), { busca: Array.from({ length: 101 }, (_, i) => "p" + i) })));
await t("comunidade: sem aceitar as regras é recusado", () => assertFails(setDoc(doc(ctx("ana"), "comunidade", "c2"), com("ana", { aceiteRegras: false }))));
await t("comunidade: 'vendo' no texto é recusado", () => assertFails(setDoc(doc(ctx("ana"), "comunidade", "c2"), com("ana", { titulo: "Vendo sofá" }))));
await t("comunidade: 'VENDA' na descrição é recusado", () => assertFails(setDoc(doc(ctx("ana"), "comunidade", "c2"), com("ana", { descricao: "Faço VENDA barato" }))));
await t("comunidade: 'R$' na doação é recusado", () => assertFails(setDoc(doc(ctx("ana"), "comunidade", "c2"), com("ana", { descricao: "Só R$ 20 do frete" }))));
await t("comunidade: 'R $' com espaço é recusado", () => assertFails(setDoc(doc(ctx("ana"), "comunidade", "c2"), com("ana", { descricao: "Só R $ 20 do frete" }))));
await t("comunidade: '50 reais' sem R$ é recusado", () => assertFails(setDoc(doc(ctx("ana"), "comunidade", "c2"), com("ana", { descricao: "Deixo por 50 reais" }))));
await t("comunidade: '30 conto' é recusado", () => assertFails(setDoc(doc(ctx("ana"), "comunidade", "c2"), com("ana", { descricao: "Me dá 30 conto" }))));
await t("comunidade: 'aceito proposta' é recusado", () => assertFails(setDoc(doc(ctx("ana"), "comunidade", "c2"), com("ana", { descricao: "Aceito proposta" }))));
await t("comunidade: venda escondida no tipo do item é recusada", () => assertFails(setDoc(doc(ctx("ana"), "comunidade", "c2"), com("ana", { tipoItem: "vendo" }))));
await t("comunidade: venda escondida no local do achado é recusada", () => assertFails(setDoc(doc(ctx("ana"), "comunidade", "c2"), com("ana", { categoria: "achados", tipoItem: "", achado: { tipo: "encontrado", data: "", local: "Centro, vendo por 50 reais" } }))));
await t("comunidade: 'problemas reais' (sem valor) passa", () => assertSucceeds(setDoc(doc(ctx("ana"), "comunidade", "cReais"), com("ana", { descricao: "Ajuda com problemas reais da casa, sem custo." }))));
await t("comunidade: palavra parecida (vendedor) passa", () => assertSucceeds(setDoc(doc(ctx("ana"), "comunidade", "c2"), com("ana", { descricao: "Era do meu avô, que foi vendedor ambulante." }))));
await t("comunidade: quarto compartilhado com divisão das despesas", () => assertSucceeds(setDoc(doc(ctx("ana"), "comunidade", "c3"), com("ana", { categoria: "quarto", titulo: "Vaga no Pantanal", tipoItem: "", estado: "usado", quarto: { vaga: "compartilhado", rateio: 600, contasInclusas: true, mobiliado: true, vagas: 1, para: "mulheres", disponivelEm: "2026-11-01", regras: "Não fumantes" }, descricao: "Divisão R$ 600 com contas." }))));
await t("comunidade: quarto sem os dados da vaga é recusado", () => assertFails(setDoc(doc(ctx("ana"), "comunidade", "c4"), com("ana", { categoria: "quarto" }))));
await t("comunidade: quarto com divisão absurda é recusado", () => assertFails(setDoc(doc(ctx("ana"), "comunidade", "c4"), com("ana", { categoria: "quarto", quarto: { vaga: "individual", rateio: 99000, para: "todos" } }))));
await t("comunidade: doação não leva dados de quarto", () => assertFails(setDoc(doc(ctx("ana"), "comunidade", "c4"), com("ana", { quarto: { vaga: "individual", para: "todos" } }))));
await t("comunidade: achados e perdidos", () => assertSucceeds(setDoc(doc(ctx("ana"), "comunidade", "c5"), com("ana", { categoria: "achados", titulo: "Carteira marrom", achado: { tipo: "perdido", data: "2026-10-20", local: "TICEN" } }))));
await t("comunidade: categoria estranha é recusada", () => assertFails(setDoc(doc(ctx("ana"), "comunidade", "c6"), com("ana", { categoria: "venda" }))));
await t("comunidade: em nome de outra pessoa é recusado", () => assertFails(setDoc(doc(ctx("dono"), "comunidade", "c6"), com("ana"))));
await t("comunidade: banido do programa não anuncia", () => assertFails(setDoc(doc(ctx("bia"), "comunidade", "c7"), com("bia"))));
await t("comunidade: dono marca como concluído", () => assertSucceeds(updateDoc(doc(ctx("ana"), "comunidade", "c1"), { status: "concluido" })));
await t("comunidade: dono não troca o texto para venda", () => assertFails(updateDoc(doc(ctx("ana"), "comunidade", "c2"), { titulo: "Vendo tudo" })));
await t("comunidade: outra pessoa não edita", () => assertFails(updateDoc(doc(ctx("dono"), "comunidade", "c2"), { status: "concluido" })));
// Varredura das regras, item 5: data e fotos do anúncio.
{
  const B = "https://firebasestorage.googleapis.com/v0/b/helpfloripa-61e0d.firebasestorage.app/o/";
  const minha = (n) => `${B}comunidade%2Fana%2F${n}_mrz1k.jpg?alt=media&token=0a1b-2c3d`, JPG = "data:image/jpeg;base64,/9j/4AAQ+Zz=";
  const novo = (id, x) => setDoc(doc(ctx("ana"), "comunidade", id), com("ana", x)), muda = (id, x) => updateDoc(doc(ctx("ana"), "comunidade", id), { ...x });
  const futuro = Timestamp.fromMillis(Date.now() + 300 * 864e5), passado = Timestamp.fromMillis(Date.now() - 30 * 864e5);
  await t("comunidade data: anúncio com data no futuro é recusado", () => assertFails(novo("it5a", { atualizadoEm: futuro })));
  await t("comunidade data: anúncio com data no passado é recusado", () => assertFails(novo("it5a", { atualizadoEm: passado })));
  await t("comunidade data: anúncio sem a data de atualização é recusado", () => { const d = com("ana"); delete d.atualizadoEm; return assertFails(setDoc(doc(ctx("ana"), "comunidade", "it5a"), d)); });
  await t("comunidade data: a do servidor passa", () => assertSucceeds(novo("it5a")));
  await t("comunidade data: editar pondo data no futuro é recusado", () => assertFails(muda("it5a", { atualizadoEm: futuro })));
  await t("comunidade data: editar com data de texto é recusado", () => assertFails(muda("it5a", { atualizadoEm: "2099-01-01" })));
  // Volta ao topo no máximo uma vez a cada 24 h (o site antigo, que mandava a data sempre, vale até a data do ritmoOk).
  const deHoras = (h) => Timestamp.fromMillis(Date.now() - h * 3600e3), nasce = (id, h) => semRegras((db) => setDoc(doc(db, "comunidade", id), { ...com("ana"), criadoEm: deHoras(90), atualizadoEm: deHoras(h) }));
  await nasce("it5d2", 2); await nasce("it5d25", 25);
  await t("comunidade topo: reservar sem mexer na data passa", () => assertSucceeds(muda("it5d2", { status: "reservado" })));
  await t("comunidade topo: voltar a disponível sem mexer na data passa", () => assertSucceeds(muda("it5d2", { status: "disponivel" })));
  await t(ESTRITO ? "comunidade topo: subir 2 h depois é recusado" : "comunidade topo: site antigo ainda sobe a qualquer hora", () => (ESTRITO ? assertFails : assertSucceeds)(muda("it5d2", { status: "disponivel", atualizadoEm: serverTimestamp() })));
  await t("comunidade topo: subir depois de 24 h passa", () => assertSucceeds(muda("it5d25", { atualizadoEm: serverTimestamp() })));
  await t("comunidade topo: pôr uma data de ontem é recusado", () => assertFails(muda("it5d25", { atualizadoEm: deHoras(25) })));
  // 10 anúncios novos por dia
  const comConta = async (n, id, item, extra) => {
    await semRegras((db) => setDoc(doc(db, "ritmo", "ana"), { inicio: Timestamp.now(), msg: 1, pub: 0, com: 0, parc: 0, anu: n }));
    const db = ctx("ana"), b = loteSdk(db);
    b.set(doc(db, "comunidade", id), com("ana")); extra?.(b, db);
    b.set(doc(db, "ritmo", "ana"), { anu: increment(1), ultimaEm: serverTimestamp(), ultimoTipo: "anu", ultimoItem: item, itemEm: serverTimestamp() }, { merge: true });
    return b.commit();
  };
  await t("comunidade limite: o 10º anúncio do dia passa", () => assertSucceeds(comConta(9, "it5l10", "it5l10")));
  await t("comunidade limite: o 11º é recusado", () => assertFails(comConta(10, "it5l11", "it5l11")));
  if (ESTRITO) {
    await t("comunidade limite: sem o contador é recusado", () => assertFails(setDocSdk(doc(ctx("ana"), "comunidade", "it5l12"), com("ana"))));
    await t("comunidade limite: dois anúncios com uma soma só é recusado", () => assertFails(comConta(1, "it5l13", "it5l13", (b, db) => b.set(doc(db, "comunidade", "it5l14"), com("ana")))));
  }
  await t("comunidade limite: zerar o contador é recusado", () => assertFails(updateDoc(doc(ctx("ana"), "ritmo", "ana"), { anu: 0, ultimaEm: serverTimestamp(), ultimoTipo: "msg", msg: increment(1) })));
  await semRegras((db) => deleteDoc(doc(db, "ritmo", "ana")));
  await semRegras((db) => setDoc(doc(db, "comunidade", "it5v"), { ...com("ana"), criadoEm: passado, atualizadoEm: futuro }));
  await t("comunidade data: anúncio antigo com data no futuro não muda mantendo ela", () => assertFails(muda("it5v", { status: "reservado" })));
  await t("comunidade data: e volta ao normal com a hora do servidor", () => assertSucceeds(muda("it5v", { status: "reservado", atualizadoEm: serverTimestamp() })));
  for (const [nome, fotos] of [
    ["de outro site", ["https://exemplo.com/foto.jpg"]], ["de outro site depois de uma boa", [JPG, "https://exemplo.com/foto.jpg"]],
    ["da pasta de outra pessoa", [minha(0).replace("%2Fana%2F", "%2Fbia%2F")]], ["de outra pasta (chat)", [minha(0).replace("comunidade%2F", "mensagens%2F")]],
    ["do Storage de outro projeto", [minha(0).replace("helpfloripa-61e0d.firebasestorage.app", "outro.appspot.com")]],
    ["em SVG", ["data:image/svg+xml;base64,PHN2Zz4="]], ["com aspas no link", [minha(0) + '");x:url("https://exemplo.com']], ["com quebra de linha", [minha(0) + "\nhttps://exemplo.com"]],
    ["que não é texto", [123]], ["que é um mapa", [{ url: JPG }]], ["vazia", [""]], ["cinco fotos", [JPG, JPG, JPG, JPG, JPG]], ["fotos em texto", JPG]
  ]) {
    await t(`comunidade fotos: ${nome} é recusada`, () => assertFails(novo("it5f", { fotos })));
    await t(`comunidade fotos: ${nome} é recusada também ao editar`, () => assertFails(muda("it5a", { fotos })));
  }
  await t("comunidade fotos: quatro do Storage passam", () => assertSucceeds(novo("it5s", { fotos: [0, 1, 2, 3].map(minha) })));
  await t("comunidade fotos: dentro do documento e do Storage juntas passam", () => assertSucceeds(novo("it5m", { fotos: [JPG, minha(1)] })));
  await t("comunidade fotos: quatro fotos grandes no documento passam", () => assertSucceeds(novo("it5g", { fotos: [1, 2, 3, 4].map(() => "data:image/jpeg;base64," + "Ab9/".repeat(55000)) })));
  await t("comunidade fotos: tirar uma foto passa", () => assertSucceeds(muda("it5s", { fotos: [minha(0), minha(2)] })));
  await t("comunidade: quarto com TUDO junto (4 fotos, busca, lugar) cabe", () => assertSucceeds(novo("it5q", { categoria: "quarto", tipoItem: "", titulo: "Vaga perto da UFSC", descricao: "x".repeat(1000), fotos: [0, 1, 2, 3].map(minha), geo: { lat: -27.6, lng: -48.5 }, busca: Array.from({ length: 100 }, (_, i) => "p" + i), quarto: { vaga: "compartilhado", rateio: 600, contasInclusas: true, mobiliado: true, vagas: 2, para: "mulheres", disponivelEm: "2027-01-10", regras: "Sem fumar" } })));
  await semRegras((db) => setDoc(doc(db, "comunidade", "it5h"), { ...com("ana"), fotos: ["https://exemplo.com/antiga.jpg"] }));
  await t("comunidade fotos: anúncio antigo com foto de fora ainda pode ser concluído", () => assertSucceeds(muda("it5h", { status: "concluido" })));
  await t("comunidade fotos: mas não volta ao ar com ela", () => assertFails(muda("it5h", { status: "disponivel" })));
}
await t("comunidade: moderação esconde", () => assertSucceeds(updateDoc(doc(ctx("mod"), "comunidade", "c2"), { ocultoAte: Timestamp.fromMillis(Date.now() + 9e9), ocultoPelaEquipe: true })));
await t("comunidade: escondido pela equipe, o dono não mostra de novo", () => assertFails(updateDoc(doc(ctx("ana"), "comunidade", "c2"), { ocultoAte: null })));
await t("comunidade: moderação apaga", () => assertSucceeds(deleteDoc(doc(ctx("mod"), "comunidade", "c5"))));
await t("comunidade: denúncia de venda no anúncio", () => assertSucceeds(setDoc(doc(ctx("dono"), "denuncias", "comunidade_c3_dono"), { tipo: "comunidade", alvoId: "ana", itemId: "c3", autorId: "dono", motivo: "venda", detalhe: "", trecho: "Vaga no Pantanal", status: "nova", criadoEm: serverTimestamp() })));
await t("comunidade: denúncia contra quem não é o dono é recusada", () => assertFails(setDoc(doc(ctx("dono"), "denuncias", "comunidade_c3_dono2"), { tipo: "comunidade", alvoId: "bia", itemId: "c3", autorId: "dono", motivo: "venda", status: "nova", criadoEm: serverTimestamp() })));
await semRegras((db) => setDoc(doc(db, "relacoes", "zeca_ana"), { tipo: "seguir", seguidorId: "zeca", alvoId: "ana", criadoEm: serverTimestamp() }));
await t("conversa: assunto Saúde e Comunidade", () => assertSucceeds(setDoc(doc(ctx("ana"), "conversas", "ana_zeca"), { participantes: ["ana", "zeca"], ultimaMensagem: "", atualizadoEm: serverTimestamp(), contexto: { tipo: "comunidade", titulo: "Sofá" } })));
// ---------- solicitações de mensagem (12/11/2026) ----------
{
  const nova = (de, para, extra = {}) => { const ps = [de, para].sort(); return setDoc(doc(ctx(de), "conversas", ps.join("_")), { participantes: ps, ultimaMensagem: "", atualizadoEm: serverTimestamp(), ...extra }); };
  const pedido = (de) => ({ pedido: { de, status: "pendente", em: serverTimestamp() } });
  await semRegras(async (db) => {
    await setDoc(doc(db, "pref_publicas", "sfech"), { msgPessoal: "fechado" });
    await setDoc(doc(db, "pref_publicas", "stodos"), { msgPessoal: "todos" });
    await setDoc(doc(db, "pref_publicas", "sneg"), { msgNegocios: "pedidos" });
    await setDoc(doc(db, "negocios", "sloja_servicos"), { donoId: "sloja", tipo: "servicos", nome: "Loja" });
    await setDoc(doc(db, "negocios", "sneg_servicos"), { donoId: "sneg", tipo: "servicos", nome: "Neg" });
    await setDoc(doc(db, "relacoes", "sseg_sa"), { tipo: "seguir", seguidorId: "sseg", alvoId: "sa", criadoEm: serverTimestamp() });
    await setDoc(doc(db, "vinculos", "sa_svin"), { participantes: ["sa", "svin"], de: "sa", para: "svin", tipoDe: "amigo", tipoPara: "amigo", status: "aceito" });
    await setDoc(doc(db, "corridas", "corr1"), { clienteId: "sa", entregadorId: "smot", status: "aceita" });
    await setDoc(doc(db, "sos", "sos1"), { uid: "ssos", status: "aberto", ajudanteId: "", publico: true });
    await setDoc(doc(db, "pets", "pet1"), { donoId: "spet", status: "perdido", visivel: true });
    await setDoc(doc(db, "pets", "pet2"), { donoId: "spet2", status: "em_casa" });
  });
  await t("solicitação: desconhecido sem pedido é recusado (padrão: quem eu sigo)", () => assertFails(nova("sa", "sb")));
  await t("solicitação: desconhecido com pedido pendente é aceito", () => assertSucceeds(nova("sa", "sb", pedido("sa"))));
  await t("solicitação: pedido em nome de outra pessoa é recusado", () => assertFails(nova("sa", "sc", pedido("sc"))));
  await t("solicitação: pedido já aceito na criação é recusado", () => assertFails(nova("sa", "sd", { pedido: { de: "sa", status: "aceito", em: serverTimestamp() } })));
  await t("solicitação: quem recebe segue quem escreve → direto", () => assertSucceeds(nova("sa", "sseg")));
  await t("solicitação: quem recebe aceita todos → direto", () => assertSucceeds(nova("sa", "stodos")));
  await t("solicitação: vínculo aceito no Social → direto", () => assertSucceeds(nova("sa", "svin")));
  await t("solicitação: \"só quem eu sigo\" recusa até o pedido", () => assertFails(nova("sa", "sfech", pedido("sa"))));
  await t("solicitação: negócio aberto (padrão) fala direto", () => assertSucceeds(nova("sa", "sloja", { contexto: { tipo: "servicos", titulo: "Orçamento" } })));
  await t("solicitação: negócio com \"novos contatos pedem\" exige pedido", () => assertFails(nova("sa", "sneg", { contexto: { tipo: "servicos", titulo: "Orçamento" } })));
  await t("solicitação: negócio com \"novos contatos pedem\" aceita o pedido", () => assertSucceeds(nova("sa", "sneg", { contexto: { tipo: "servicos", titulo: "Orçamento" }, ...pedido("sa") })));
  await t("solicitação: contexto de negócio que a pessoa não tem não fura o pessoal", () => assertFails(nova("sa", "se", { contexto: { tipo: "delivery", titulo: "x" } })));
  await t("serviço: corrida dos dois vai direto", () => assertSucceeds(nova("smot", "sa", { servico: { tipo: "corrida", id: "corr1" } })));
  await t("serviço: corrida de outra pessoa é recusada", () => assertFails(nova("sx", "sa", { servico: { tipo: "corrida", id: "corr1" } })));
  await t("serviço: falar com quem pediu SOS vai direto", () => assertSucceeds(nova("sy", "ssos", { servico: { tipo: "sos", id: "sos1" } })));
  await t("serviço: falar com o tutor do pet perdido vai direto", () => assertSucceeds(nova("sy", "spet", { servico: { tipo: "pet", id: "pet1" } })));
  await t("serviço: pet que não está perdido não libera", () => assertFails(nova("sy", "spet2", { servico: { tipo: "pet", id: "pet2" } })));
  const convSB = ["sa", "sb"].sort().join("_");
  await t("solicitação: quem pediu escreve enquanto espera", () => assertSucceeds(mandarMsg("sa", convSB, "Oi, vi seu anúncio", true)));
  await t("solicitação: quem recebeu não responde antes de aceitar", () => assertFails(mandarMsg("sb", convSB, "oi", true)));
  await t("solicitação: quem pediu não aceita o próprio pedido", () => assertFails(updateDoc(doc(ctx("sa"), "conversas", convSB), { "pedido.status": "aceito" })));
  await t("solicitação: quem recebeu aceita", () => assertSucceeds(updateDoc(doc(ctx("sb"), "conversas", convSB), { "pedido.status": "aceito", "pedido.decididoEm": serverTimestamp() })));
  await t("solicitação: depois de aceita, ninguém muda a decisão", () => assertFails(updateDoc(doc(ctx("sb"), "conversas", convSB), { "pedido.status": "recusado", "pedido.decididoEm": serverTimestamp() })));
  await t("solicitação: depois de aceitar, quem recebeu responde", () => assertSucceeds(mandarMsg("sb", convSB, "Oi!", true)));
  const convSN = ["sa", "sneg"].sort().join("_");
  await t("solicitação: quem recebeu recusa (e esconde da lista)", () => assertSucceeds(updateDoc(doc(ctx("sneg"), "conversas", convSN), { "pedido.status": "recusado", "pedido.decididoEm": serverTimestamp(), "ocultaPara.sneg": serverTimestamp() })));
  await t("solicitação: recusada, quem pediu não escreve mais", () => assertFails(mandarMsg("sa", convSN, "insistindo", false)));
  await t("solicitação: recusada, quem pediu não aceita por conta própria", () => assertFails(updateDoc(doc(ctx("sa"), "conversas", convSN), { "pedido.status": "aceito", "pedido.decididoEm": serverTimestamp() })));
  await t("solicitação: recusada não volta a pendente", () => assertFails(updateDoc(doc(ctx("sneg"), "conversas", convSN), { "pedido.status": "pendente", "pedido.decididoEm": serverTimestamp() })));
  await t("solicitação: quem recusou pode aceitar depois", () => assertSucceeds(updateDoc(doc(ctx("sneg"), "conversas", convSN), { "pedido.status": "aceito", "pedido.decididoEm": serverTimestamp() })));
  await t("solicitação: status estranho é recusado", () => assertFails(updateDoc(doc(ctx("sneg"), "conversas", convSN), { "pedido.status": "talvez" })));
  await t("preferências: quem pode mandar mensagem (pessoal e negócios) e atalhos no perfil", () => assertSucceeds(setDoc(doc(ctx("sa"), "pref_publicas", "sa"), { msgPessoal: "fechado", msgNegocios: "pedidos", negociosNoPerfil: false, atualizadoEm: serverTimestamp() })));
  await t("preferências: valor estranho de mensagem é recusado", () => assertFails(setDoc(doc(ctx("sa"), "pref_publicas", "sa"), { msgPessoal: "amigos" })));
  await t("preferências: o que aparece no perfil (cidade, avaliação, destaques)", () => assertSucceeds(setDoc(doc(ctx("sa"), "pref_publicas", "sa"), { perfil: { cidade: false, nota: true, destaques: false }, atualizadoEm: serverTimestamp() }, { merge: true })));
  await t("preferências: perfil só com as chaves conhecidas", () => assertFails(setDoc(doc(ctx("sa"), "pref_publicas", "sa"), { perfil: { telefone: true } }, { merge: true })));
  await t("preferências: perfil só verdadeiro/falso", () => assertFails(setDoc(doc(ctx("sa"), "pref_publicas", "sa"), { perfil: { cidade: "sim" } }, { merge: true })));
  await t("preferências: atalhos no perfil só verdadeiro/falso", () => assertFails(setDoc(doc(ctx("sa"), "pref_publicas", "sa"), { negociosNoPerfil: "sim" })));
}

// ---------- ligações de voz e vídeo (chamadas) ----------
await semRegras((db) => Promise.all([setDoc(doc(db, "conversas", "lg1_lg2"), { participantes: ["lg1", "lg2"] }), setDoc(doc(db, "conversas", "lg1_lg3"), { participantes: ["lg1", "lg3"] }), setDoc(doc(db, "bloqueios", "lg3_lg1"), { em: Timestamp.now() })]));
const OF = { type: "offer", sdp: "v=0\r\no=- 1 2 IN IP4 127.0.0.1\r\n" };
const chamadaNova = (x = {}) => ({ de: "lg1", para: "lg2", conv: "lg1_lg2", tipo: "video", status: "chamando", oferta: OF, criadoEm: serverTimestamp(), ...x });
await t("ligação: quem já conversa liga", () => assertSucceeds(setDoc(doc(ctx("lg1"), "chamadas", "c1"), chamadaNova())));
await t("ligação: sem conversa antes é recusada", () => assertFails(setDoc(doc(ctx("lg1"), "chamadas", "c2"), chamadaNova({ para: "lg9", conv: "lg1_lg9" }))));
await t("ligação: com bloqueio é recusada", () => assertFails(setDoc(doc(ctx("lg1"), "chamadas", "c3"), chamadaNova({ para: "lg3", conv: "lg1_lg3" }))));
await semRegras((db) => setDoc(doc(db, "conversas", "lg1_lg7"), { participantes: ["lg1", "lg7"], pedido: { de: "lg1", status: "pendente" } }));
await t("ligação: com solicitação de mensagem ainda não aceita é recusada", () => assertFails(setDoc(doc(ctx("lg1"), "chamadas", "c7"), chamadaNova({ para: "lg7", conv: "lg1_lg7" }))));
await t("ligação: em nome de outra pessoa é recusada", () => assertFails(setDoc(doc(ctx("lg2"), "chamadas", "c4"), chamadaNova())));
await t("ligação: conversa que não é dos dois é recusada", () => assertFails(setDoc(doc(ctx("lg1"), "chamadas", "c5"), chamadaNova({ conv: "lg1_lg3" }))));
await t("ligação: tipo estranho é recusado", () => assertFails(setDoc(doc(ctx("lg1"), "chamadas", "c6"), chamadaNova({ tipo: "tela" }))));
await t("ligação: oferta grande demais é recusada", () => assertFails(setDoc(doc(ctx("lg1"), "chamadas", "c7"), chamadaNova({ oferta: { type: "offer", sdp: "x".repeat(31000) } }))));
await t("ligação: quem recebe ouve a campainha (lista as que tocam)", () => assertSucceeds(getDocs(query(collection(ctx("lg2"), "chamadas"), where("para", "==", "lg2"), where("status", "==", "chamando")))));
await t("ligação: outra pessoa não lê", () => assertFails(getDoc(doc(ctx("lg3"), "chamadas", "c1"))));
await t("ligação: quem liga não atende a própria chamada", () => assertFails(updateDoc(doc(ctx("lg1"), "chamadas", "c1"), { status: "aceita", resposta: { type: "answer", sdp: "v=0" }, aceitaEm: serverTimestamp() })));
await t("ligação: candidato de quem liga", () => assertSucceeds(addDoc(collection(ctx("lg1"), "chamadas", "c1", "candidatos"), { de: "lg1", c: { candidate: "candidate:1 1 udp 1 127.0.0.1 5000 typ host", sdpMid: "0", sdpMLineIndex: 0 }, em: serverTimestamp() })));
await t("ligação: candidato de outra pessoa é recusado", () => assertFails(addDoc(collection(ctx("lg3"), "chamadas", "c1", "candidatos"), { de: "lg3", c: { candidate: "x", sdpMid: "0", sdpMLineIndex: 0 }, em: serverTimestamp() })));
await t("ligação: quem recebe atende com a resposta", () => assertSucceeds(updateDoc(doc(ctx("lg2"), "chamadas", "c1"), { status: "aceita", resposta: { type: "answer", sdp: "v=0" }, aceitaEm: serverTimestamp() })));
await t("ligação: quem ligou pede reconexão (reoferta)", () => assertSucceeds(updateDoc(doc(ctx("lg1"), "chamadas", "c1"), { reoferta: { type: "offer", sdp: "v=0 re" } })));
await t("ligação: quem recebe responde a reconexão", () => assertSucceeds(updateDoc(doc(ctx("lg2"), "chamadas", "c1"), { reresposta: { type: "answer", sdp: "v=0 re" } })));
await t("ligação: quem recebe não manda reoferta", () => assertFails(updateDoc(doc(ctx("lg2"), "chamadas", "c1"), { reoferta: { type: "offer", sdp: "v=0 x" } })));
await t("ligação: reoferta não troca o status junto", () => assertFails(updateDoc(doc(ctx("lg1"), "chamadas", "c1"), { reoferta: { type: "offer", sdp: "v=0 y" }, status: "chamando" })));
await t("ligação: outra pessoa não reconecta", () => assertFails(updateDoc(doc(ctx("lg3"), "chamadas", "c1"), { reoferta: { type: "offer", sdp: "v=0 z" } })));
await t("ligação: reoferta grande demais é recusada", () => assertFails(updateDoc(doc(ctx("lg1"), "chamadas", "c1"), { reoferta: { type: "offer", sdp: "x".repeat(31000) } })));
await t("ligação: quem recebe lê os candidatos", () => assertSucceeds(getDocs(collection(ctx("lg2"), "chamadas", "c1", "candidatos"))));
await t("ligação: não troca a oferta depois", () => assertFails(updateDoc(doc(ctx("lg2"), "chamadas", "c1"), { oferta: { type: "offer", sdp: "outra" }, status: "encerrada", fimEm: serverTimestamp(), encerradaPor: "lg2" })));
await t("ligação: encerrar em nome do outro é recusado", () => assertFails(updateDoc(doc(ctx("lg2"), "chamadas", "c1"), { status: "encerrada", fimEm: serverTimestamp(), encerradaPor: "lg1" })));
await t("ligação: qualquer um encerra", () => assertSucceeds(updateDoc(doc(ctx("lg2"), "chamadas", "c1"), { status: "encerrada", fimEm: serverTimestamp(), encerradaPor: "lg2" })));
await t("ligação: encerrada não volta a tocar", () => assertFails(updateDoc(doc(ctx("lg1"), "chamadas", "c1"), { status: "perdida", fimEm: serverTimestamp(), encerradaPor: "lg1" })));
await t("ligação: reconexão depois de encerrada é recusada", () => assertFails(updateDoc(doc(ctx("lg1"), "chamadas", "c1"), { reoferta: { type: "offer", sdp: "v=0 w" } })));
await t("ligação: candidato depois de encerrada é recusado", () => assertFails(addDoc(collection(ctx("lg1"), "chamadas", "c1", "candidatos"), { de: "lg1", c: { candidate: "x", sdpMid: "0", sdpMLineIndex: 0 }, em: serverTimestamp() })));
await semRegras((db) => setDoc(doc(db, "equipe_dm", "lg5_lg6"), { participantes: ["lg5", "lg6"] }));
await semRegras((db) => Promise.all(["lg5", "lg6"].map((u) => setDoc(doc(db, "admins", u), { papel: "suporte" }))));
await t("ligação: conversa individual da equipe também liga", () => assertSucceeds(setDoc(doc(ctx("lg5"), "chamadas", "c8"), chamadaNova({ de: "lg5", para: "lg6", conv: "lg5_lg6", tipo: "audio" }))));
await t("ligação: status desconhecido é recusado", () => assertFails(updateDoc(doc(ctx("lg5"), "chamadas", "c8"), { status: "sumiu", fimEm: serverTimestamp(), encerradaPor: "lg5" })));
await t("ligação: ocupado (já em outra ligação) é aceito", () => assertSucceeds(updateDoc(doc(ctx("lg6"), "chamadas", "c8"), { status: "ocupada", fimEm: serverTimestamp(), encerradaPor: "lg6" })));
// Varredura das regras, item 4 (23/12/2026).
{
  const FIM = (st, por) => ({ status: st, fimEm: serverTimestamp(), encerradaPor: por });
  const ANS = { type: "answer", sdp: "v=0" };
  const por = (id, x = {}) => semRegras((db) => setDoc(doc(db, "chamadas", id), { ...chamadaNova(), criadoEm: Timestamp.now(), ...x }));
  const cand = (c) => ({ de: "lg1", c: { candidate: "candidate:1 1 udp 1 127.0.0.1 5000 typ host", sdpMid: "0", sdpMLineIndex: 0, ...c }, em: serverTimestamp() });
  const min = (n) => Timestamp.fromMillis(Date.now() - n * 60000);
  await semRegras((db) => Promise.all([
    ...["lgs_lg2", "lge_lg2", "lga_lg2", "lgb_lg2", "lgc_lg2"].map((c) => { const [a, b] = c.split("_").sort(); return setDoc(doc(db, "conversas", a + "_" + b), { participantes: [a, b] }); }),
    setDoc(doc(db, "sancoes", "lgs"), { tipo: "banimento" }),
    setDoc(doc(db, "equipe_dm", "lg8_lg9"), { participantes: ["lg8", "lg9"] }), setDoc(doc(db, "admins", "lg8"), { papel: "suporte" }),
    setDoc(doc(db, "servidor_ligacoes", "lga"), { travas: { lg2: min(-10) } }),
    setDoc(doc(db, "servidor_ligacoes", "lgb"), { ate: min(-10) }),
    setDoc(doc(db, "servidor_ligacoes", "lgc"), { ate: min(10), travas: { lg2: min(10), lg7: min(-10) } })
  ]));
  const de = (u) => chamadaNova({ de: u, conv: [u, "lg2"].sort().join("_") });
  // Quem pode me ligar (pref_publicas.ligacoes, 25/12/2026)
  const quer = (v) => semRegras((db) => setDoc(doc(db, "pref_publicas", "lg2"), v ? { ligacoes: v } : { msgPessoal: "todos" }));
  const liga = (id) => setDoc(doc(ctx("lg1"), "chamadas", id), chamadaNova());
  await quer("ninguem"); await t("quem pode me ligar: Ninguém recusa", () => assertFails(liga("ql1")));
  await t("quem pode me ligar: quem escolheu Ninguém continua ligando", () => assertSucceeds(setDoc(doc(ctx("lg2"), "chamadas", "ql2"), chamadaNova({ de: "lg2", para: "lg1" }))));
  await quer("seguindo"); await t("quem pode me ligar: Quem eu sigo recusa quem não é seguido", () => assertFails(liga("ql3")));
  await semRegras((db) => setDoc(doc(db, "relacoes", "lg1_lg2"), { seguidorId: "lg1", seguidoId: "lg2" }));
  await t("quem pode me ligar: seguir a pessoa não basta, é ela que precisa seguir", () => assertFails(liga("ql4")));
  // pior caso de consultas: quem liga já tem a conta das ligações (servidor_ligacoes) e a conversa nasceu como solicitação aceita
  await semRegras((db) => Promise.all([setDoc(doc(db, "servidor_ligacoes", "lg1"), { ate: min(10), travas: { lg2: min(10) } }), setDoc(doc(db, "conversas", "lg1_lg2"), { participantes: ["lg1", "lg2"], pedido: { de: "lg1", status: "aceito" } }), setDoc(doc(db, "relacoes", "lg2_lg1"), { seguidorId: "lg2", seguidoId: "lg1" })]));
  await t("quem pode me ligar: seguido liga", () => assertSucceeds(liga("ql7")));
  await quer(""); await t("quem pode me ligar: sem escolha, liga", () => assertSucceeds(liga("ql8")));
  await semRegras((db) => Promise.all([deleteDoc(doc(db, "servidor_ligacoes", "lg1")), setDoc(doc(db, "conversas", "lg1_lg2"), { participantes: ["lg1", "lg2"] }), deleteDoc(doc(db, "pref_publicas", "lg2")), deleteDoc(doc(db, "relacoes", "lg1_lg2")), deleteDoc(doc(db, "relacoes", "lg2_lg1")), setDoc(doc(db, "pref_publicas", "lg9b"), { ligacoes: "ninguem" }), setDoc(doc(db, "equipe_dm", "lg8_lg9b"), {}), setDoc(doc(db, "admins", "lg9b"), { papel: "suporte" })]));
  await t("quem pode me ligar: entre colegas da equipe sempre liga", () => assertSucceeds(setDoc(doc(ctx("lg8"), "chamadas", "ql9"), chamadaNova({ de: "lg8", para: "lg9b", conv: "lg8_lg9b" }))));
  await t("quem pode me ligar: a pessoa grava a própria escolha", () => assertSucceeds(setDoc(doc(ctx("lg2"), "pref_publicas", "lg2"), { ligacoes: "seguindo", atualizadoEm: serverTimestamp() }, { merge: true })));
  await t("quem pode me ligar: valor estranho ou de outra pessoa é recusado", async () => { await assertFails(setDoc(doc(ctx("lg2"), "pref_publicas", "lg2"), { ligacoes: "x" }, { merge: true })); await assertFails(setDoc(doc(ctx("lg1"), "pref_publicas", "lg2"), { ligacoes: "ninguem" }, { merge: true })); });
  await semRegras((db) => deleteDoc(doc(db, "pref_publicas", "lg2")));
  await t("ligação: conta suspensa ou banida não liga", () => assertFails(setDoc(doc(ctx("lgs"), "chamadas", "n1"), de("lgs"))));
  await t("ligação: sem e-mail confirmado não liga", () => assertFails(setDoc(doc(env.authenticatedContext("lge", { email_verified: false }).firestore(), "chamadas", "n2"), de("lge"))));
  await t("ligação: quem saiu da equipe não liga pelo chat da equipe", () => assertFails(setDoc(doc(ctx("lg9"), "chamadas", "n3"), chamadaNova({ de: "lg9", para: "lg8", conv: "lg8_lg9" }))));
  await t("ligação: ligou demais para a mesma pessoa, espera", () => assertFails(setDoc(doc(ctx("lga"), "chamadas", "n4"), de("lga"))));
  await t("ligação: ligou demais no geral, espera", () => assertFails(setDoc(doc(ctx("lgb"), "chamadas", "n5"), de("lgb"))));
  await t("ligação: a espera que já passou não prende", () => assertSucceeds(setDoc(doc(ctx("lgc"), "chamadas", "n6"), de("lgc"))));
  await t("ligação: a espera só o servidor grava, a pessoa lê a sua", async () => {
    await assertSucceeds(getDoc(doc(ctx("lga"), "servidor_ligacoes", "lga")));
    await assertSucceeds(getDoc(doc(ctx("lg1"), "servidor_ligacoes", "lg1")));
    await assertFails(getDoc(doc(ctx("lg2"), "servidor_ligacoes", "lga")));
    await assertFails(setDoc(doc(ctx("lga"), "servidor_ligacoes", "lga"), {}));
    await assertFails(deleteDoc(doc(ctx("lga"), "servidor_ligacoes", "lga")));
  });
  await t("ligação: a oferta é uma oferta de verdade", async () => {
    await assertFails(setDoc(doc(ctx("lg1"), "chamadas", "n7"), chamadaNova({ oferta: { type: "x".repeat(500000), sdp: "v=0" } })));
    await assertFails(setDoc(doc(ctx("lg1"), "chamadas", "n7"), chamadaNova({ oferta: { type: "answer", sdp: "v=0" } })));
    await assertFails(setDoc(doc(ctx("lg1"), "chamadas", "n7"), chamadaNova({ oferta: { type: "offer", sdp: "" } })));
  });
  for (const st of ["recusada", "ocupada"]) { await por("p" + st); await t(`ligação: quem ligou não escreve "${st}" no lugar da outra pessoa`, () => assertFails(updateDoc(doc(ctx("lg1"), "chamadas", "p" + st), FIM(st, "lg1")))); }
  await por("pcan"); await t("ligação: quem recebe não cancela no lugar de quem ligou", () => assertFails(updateDoc(doc(ctx("lg2"), "chamadas", "pcan"), FIM("cancelada", "lg2"))));
  for (const st of ["cancelada", "perdida", "encerrada"]) { await por("q" + st); await t(`ligação: quem ligou termina com "${st}"`, () => assertSucceeds(updateDoc(doc(ctx("lg1"), "chamadas", "q" + st), FIM(st, "lg1")))); }
  for (const st of ["recusada", "ocupada", "perdida", "encerrada"]) { await por("r" + st); await t(`ligação: quem recebe termina com "${st}"`, () => assertSucceeds(updateDoc(doc(ctx("lg2"), "chamadas", "r" + st), FIM(st, "lg2")))); }
  await por("s1", { criadoEm: min(5) });
  await t("ligação: não dá para atender uma chamada velha", () => assertFails(updateDoc(doc(ctx("lg2"), "chamadas", "s1"), { status: "aceita", resposta: ANS, aceitaEm: serverTimestamp() })));
  await t("ligação: chamada velha ainda pode ser encerrada", () => assertSucceeds(updateDoc(doc(ctx("lg1"), "chamadas", "s1"), FIM("perdida", "lg1"))));
  await por("s2"); await t("ligação: a resposta é uma resposta de verdade", () => assertFails(updateDoc(doc(ctx("lg2"), "chamadas", "s2"), { status: "aceita", resposta: { type: "offer", sdp: "v=0" }, aceitaEm: serverTimestamp() })));
  await por("s3", { criadoEm: min(60 * 30), status: "aceita" });
  await t("ligação: esquecida aberta há mais de um dia não recebe mais nada", async () => {
    await assertFails(updateDoc(doc(ctx("lg1"), "chamadas", "s3"), { reoferta: OF }));
    await assertFails(addDoc(collection(ctx("lg1"), "chamadas", "s3", "candidatos"), cand()));
  });
  await por("s4");
  await t("ligação: caminho com campos gigantes é recusado", async () => {
    await assertFails(addDoc(collection(ctx("lg1"), "chamadas", "s4", "candidatos"), cand({ sdpMid: "x".repeat(200000) })));
    await assertFails(addDoc(collection(ctx("lg1"), "chamadas", "s4", "candidatos"), cand({ sdpMLineIndex: "x".repeat(200000) })));
    await assertSucceeds(addDoc(collection(ctx("lg1"), "chamadas", "s4", "candidatos"), cand({ sdpMid: null, sdpMLineIndex: null })));
  });
}
await t("ligação: ninguém apaga", () => assertFails(deleteDoc(doc(ctx("lg1"), "chamadas", "c1"))));

// Arquivo do Flash: depois de 24 h só o autor lê (como no Instagram); o que está num destaque continua visível.
const velho = Timestamp.fromMillis(Date.now() - 30 * 3600e3);
await semRegras(async (db) => {
  await setDoc(doc(db, "stories", "arq1"), { autorId: "ana", nome: "Ana", tipo: "imagem", midia: fotoS, criadoEm: velho });
  await setDoc(doc(db, "stories", "arq2"), { autorId: "ana", nome: "Ana", tipo: "imagem", midia: fotoS, criadoEm: velho, destacado: true });
  await setDoc(doc(db, "stories", "noar1"), { autorId: "ana", nome: "Ana", tipo: "imagem", midia: fotoS, criadoEm: Timestamp.fromMillis(Date.now() - 3600e3) });
});
await t("arquivo: flash de mais de 24 h só o autor lê", async () => { await assertSucceeds(getDoc(doc(ctx("ana"), "stories", "arq1"))); await assertFails(getDoc(doc(ctx("bia"), "stories", "arq1"))); });
await t("arquivo: flash no ar todos leem", () => assertSucceeds(getDoc(doc(ctx("bia"), "stories", "noar1"))));
await t("arquivo: flash num destaque todos leem", () => assertSucceeds(getDoc(doc(ctx("bia"), "stories", "arq2"))));
await t("arquivo: lista dos flashes no ar de alguém (com o prazo e só os para todos) é aceita", () => assertSucceeds(getDocs(query(collection(ctx("bia"), "stories"), where("autorId", "==", "ana"), where("restrito", "==", false), where("criadoEm", ">=", Timestamp.fromMillis(Date.now() - 24 * 3600e3)), orderBy("criadoEm", "desc"), limit(30)))));
await t("arquivo: lista de TODOS os flashes de outra pessoa é recusada", () => assertFails(getDocs(query(collection(ctx("bia"), "stories"), where("autorId", "==", "ana"), limit(30)))));
await t("arquivo: a autora lista o próprio arquivo", () => assertSucceeds(getDocs(query(collection(ctx("ana"), "stories"), where("autorId", "==", "ana"), orderBy("criadoEm", "desc"), limit(12)))));
await t("arquivo: Diário lista os flashes para todos das últimas 24 h", () => assertSucceeds(getDocs(query(collection(ctx("bia"), "stories"), where("restrito", "==", false), where("criadoEm", ">=", Timestamp.fromMillis(Date.now() - 24 * 3600e3)), orderBy("criadoEm", "asc"), limit(400)))));
await t("arquivo: a autora marca o flash como destacado", () => assertSucceeds(updateDoc(doc(ctx("ana"), "stories", "arq1"), { destacado: true })));
await t("arquivo: outra pessoa não marca", () => assertFails(updateDoc(doc(ctx("bia"), "stories", "noar1"), { destacado: true })));
await t("arquivo: a autora não muda a foto depois de publicado", () => assertFails(updateDoc(doc(ctx("ana"), "stories", "noar1"), { texto: "mudou", destacado: true })));
await t("arquivo: destacado tem que ser sim/não", () => assertFails(updateDoc(doc(ctx("ana"), "stories", "noar1"), { destacado: "sim" })));

// Destaques do Flash (destaques/{id}): ficam no perfil; só o dono mexe.
const dqMini = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAACf/EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AKp//2Q==";
const dqNovo = (extra = {}) => ({ uid: "ana", nome: "Viagem", ids: ["s1", "s2"], capa: "s2", capaMini: dqMini, criadoEm: serverTimestamp(), atualizadoEm: serverTimestamp(), ...extra });
await semRegras(async (db) => { for (const [i, a] of [["s1", "ana"], ["s2", "ana"], ["s3", "ana"], ["sB", "bia"]]) await setDoc(doc(db, "stories", i), { autorId: a, nome: a, tipo: "imagem", midia: "data:image/jpeg;base64,AA", criadoEm: Timestamp.now() }); });
await t("destaque: a dona cria", () => assertSucceeds(setDoc(doc(ctx("ana"), "destaques", "dq1"), dqNovo())));
await t("destaque: capa com flash de outra pessoa é recusada", () => assertFails(setDoc(doc(ctx("ana"), "destaques", "dqX"), dqNovo({ ids: ["s1", "sB"], capa: "sB" }))));
await t("destaque: capa que não existe é recusada", () => assertFails(setDoc(doc(ctx("ana"), "destaques", "dqX"), dqNovo({ ids: ["s1", "nada"], capa: "nada" }))));
await t("destaque: flash repetido é recusado", () => assertFails(setDoc(doc(ctx("ana"), "destaques", "dqX"), dqNovo({ ids: ["s1", "s2", "s2"] }))));
await t("destaque: id estranho é recusado", () => assertFails(setDoc(doc(ctx("ana"), "destaques", "dqX"), dqNovo({ ids: ["s1", "../x"], capa: "s1" }))));
await t("destaque: em nome de outra pessoa é recusado", () => assertFails(setDoc(doc(ctx("bia"), "destaques", "dq2"), dqNovo())));
await t("destaque: nome com mais de 30 letras é recusado", () => assertFails(setDoc(doc(ctx("ana"), "destaques", "dq3"), dqNovo({ nome: "x".repeat(31) }))));
await t("destaque: sem flash é recusado", () => assertFails(setDoc(doc(ctx("ana"), "destaques", "dq3"), dqNovo({ ids: [] }))));
await t("destaque: mais de 100 flashes é recusado", () => assertFails(setDoc(doc(ctx("ana"), "destaques", "dq3"), dqNovo({ ids: Array.from({ length: 101 }, (_, i) => "s" + i), capa: "s1" }))));
await t("destaque: capa que não está no destaque é recusada", () => assertFails(setDoc(doc(ctx("ana"), "destaques", "dq3"), dqNovo({ capa: "s9" }))));
await t("destaque: miniatura que não é JPEG é recusada", () => assertFails(setDoc(doc(ctx("ana"), "destaques", "dq3"), dqNovo({ capaMini: "data:image/svg+xml;base64,PHN2Zz4=" }))));
await t("destaque: campo a mais é recusado", () => assertFails(setDoc(doc(ctx("ana"), "destaques", "dq3"), dqNovo({ publico: "todos" }))));
await t("destaque: quem está logado lê", () => assertSucceeds(getDoc(doc(ctx("edu"), "destaques", "dq1"))));
await t("destaque: a dona põe mais flashes e troca o nome", () => assertSucceeds(updateDoc(doc(ctx("ana"), "destaques", "dq1"), { nome: "Férias", ids: ["s1", "s2", "s3"], atualizadoEm: serverTimestamp() })));
await t("destaque: outra pessoa não mexe", () => assertFails(updateDoc(doc(ctx("bia"), "destaques", "dq1"), { nome: "Meu", atualizadoEm: serverTimestamp() })));
await t("destaque: não passa para outra pessoa", () => assertFails(updateDoc(doc(ctx("ana"), "destaques", "dq1"), { uid: "bia", atualizadoEm: serverTimestamp() })));
await t("destaque: tirar a miniatura (capa de vídeo)", () => assertSucceeds(updateDoc(doc(ctx("ana"), "destaques", "dq1"), { capaMini: deleteField(), atualizadoEm: serverTimestamp() })));
await t("destaque: outra pessoa não apaga", () => assertFails(deleteDoc(doc(ctx("bia"), "destaques", "dq1"))));
await t("destaque: a dona apaga", () => assertSucceeds(deleteDoc(doc(ctx("ana"), "destaques", "dq1"))));

// Ranking do Diário (Etapa A): só o servidor grava; quem está logado lê. Perfil: o tempo de resposta do servidor
// (respostaServ) o dono não grava. Espera do atendimento: ninguém.
await semRegras((db) => setDoc(doc(db, "ranking_diario", "br"), { itens: [], atualizadoEm: Date.now(), versao: 1 }));
await t("ranking: quem está logado lê", () => assertSucceeds(getDoc(doc(ctx("bia"), "ranking_diario", "br"))));
await t("nicknames: sem login confere um @ (cadastro e link curto)", () => assertSucceeds(getDoc(doc(env.unauthenticatedContext().firestore(), "nicknames", "ana"))));
await t("nicknames: sem login não lista todos os @", () => assertFails(getDocs(query(collection(env.unauthenticatedContext().firestore(), "nicknames"), limit(5)))));
await t("nicknames: com a conta lista (busca de @)", () => assertSucceeds(getDocs(query(collection(env.authenticatedContext("ana").firestore(), "nicknames"), limit(5)))));
await t("nicknames: a pessoa NÃO reserva um @ direto (só pelo servidor, junto com o perfil)", () => assertFails(setDoc(doc(ctx("ana"), "nicknames", "ana_nova"), { uid: "ana", criadoEm: serverTimestamp() })));
await t("ranking: sem login não lê", () => assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), "ranking_diario", "br"))));
await t("ranking: ninguém grava pelo site", () => assertFails(setDoc(doc(ctx("ana"), "ranking_diario", "br"), { itens: [] })));
await t("ranking: ninguém grava um estado", () => assertFails(setDoc(doc(ctx("ana"), "ranking_diario", "uf_SC"), { itens: [] })));
await t("perfil: o dono não grava o tempo de resposta do servidor", () => assertFails(updateDoc(doc(ctx("ana"), "perfis_publicos", "ana"), { respostaServ: { media: 1, n: 50, em: Date.now() } })));
await t("atendimento do servidor: ninguém lê", () => assertFails(getDoc(doc(ctx("ana"), "servidor_atendimento", "ana_bia"))));
await t("atendimento do servidor: ninguém grava", () => assertFails(setDoc(doc(ctx("ana"), "servidor_atendimento", "ana_bia"), { de: null, desde: 0 })));

// E-mail confirmado na conta (usuarios.emailConfirmado): só o valor que o login diz.
await t("e-mail: conta confirmada grava emailConfirmado true", () => assertSucceeds(setDoc(doc(ctx("ana"), "usuarios", "ana"), { emailConfirmado: true }, { merge: true })));
await t("e-mail: conta confirmada não grava false", () => assertFails(setDoc(doc(ctx("ana"), "usuarios", "ana"), { emailConfirmado: false }, { merge: true })));
await semRegras((db) => setDoc(doc(db, "usuarios", "semEmail"), { uid: "semEmail", aceiteTermos: true }));
await t("e-mail: conta sem confirmar não se marca como confirmada", () => assertFails(setDoc(doc(ctx("semEmail", false), "usuarios", "semEmail"), { emailConfirmado: true }, { merge: true })));
await t("e-mail: conta sem confirmar grava false", () => assertSucceeds(setDoc(doc(ctx("semEmail", false), "usuarios", "semEmail"), { emailConfirmado: false }, { merge: true })));
await t("e-mail: cadastro novo não nasce marcado como confirmado sem confirmar", () => assertFails(setDoc(doc(ctx("novoSem", false), "usuarios", "novoSem"), { uid: "novoSem", aceiteTermos: true, emailConfirmado: true })));
await t("e-mail: outros campos da conta continuam livres", () => assertSucceeds(setDoc(doc(ctx("semEmail", false), "usuarios", "semEmail"), { bio: "oi" }, { merge: true })));

// E-mail gravado na conta tem que ser o do login (o painel mostra e busca por ele).
await t("e-mail da conta: grava o próprio", () => assertSucceeds(setDoc(doc(ctx("ana"), "usuarios", "ana"), { email: "ana@t.com" }, { merge: true })));
await t("e-mail da conta: maiúsculas não contam", () => assertSucceeds(setDoc(doc(ctx("ana"), "usuarios", "ana"), { email: "Ana@T.com" }, { merge: true })));
await t("e-mail da conta: não grava o de outra pessoa", () => assertFails(setDoc(doc(ctx("ana"), "usuarios", "ana"), { email: "bia@t.com" }, { merge: true })));
await t("e-mail da conta: cadastro com o e-mail de outra pessoa é recusado", () => assertFails(setDoc(doc(ctx("novoEmail"), "usuarios", "novoEmail"), { uid: "novoEmail", aceiteTermos: true, email: "ana@t.com" })));
await t("e-mail da conta: cadastro com o próprio e-mail passa", () => assertSucceeds(setDoc(doc(ctx("novoEmail"), "usuarios", "novoEmail"), { uid: "novoEmail", aceiteTermos: true, email: "novoEmail@t.com" })));
await t("cadastro: plano no cadastro é recusado", () => assertFails(setDoc(doc(ctx("novoPlano"), "usuarios", "novoPlano"), { uid: "novoPlano", aceiteTermos: true, plano: "premium" })));
await t("cadastro: valorPlanoMensal no cadastro é recusado", () => assertFails(setDoc(doc(ctx("novoPlano"), "usuarios", "novoPlano"), { uid: "novoPlano", aceiteTermos: true, valorPlanoMensal: 0 })));
await t("cadastro: tipoUsuario diferente de 'usuario' é recusado", () => assertFails(setDoc(doc(ctx("novoPlano"), "usuarios", "novoPlano"), { uid: "novoPlano", aceiteTermos: true, tipoUsuario: "admin" })));
await t("cadastro: tipoUsuario 'usuario' (o que o site grava) passa", () => assertSucceeds(setDoc(doc(ctx("novoPlano"), "usuarios", "novoPlano"), { uid: "novoPlano", aceiteTermos: true, tipoUsuario: "usuario" })));

// ===================== Entregas e corridas =====================
if (!SEM_CORRIDAS) {
  const db0 = (fn) => semRegras(fn);
  await db0(async (db) => {
    for (const u of ["cli", "moto1", "moto2", "carro1", "semVerif", "dest"]) await setDoc(doc(db, "usuarios", u), { uid: u, nome: u, criadoEm: antigo, aceiteTermos: true, verificado: u !== "semVerif" });
    // Quem recebe a entrega precisa já conversar com quem pede (conversa aceita, sem bloqueio).
    await setDoc(doc(db, "conversas", "cli_dest"), { participantes: ["cli", "dest"], criadoEm: antigo });
    await setDoc(doc(db, "conversas", "cli_pend"), { participantes: ["cli", "pend"], criadoEm: antigo, pedido: { de: "cli", status: "pendente", em: antigo } });
    await setDoc(doc(db, "conversas", "bloq_cli"), { participantes: ["bloq", "cli"], criadoEm: antigo });
    await setDoc(doc(db, "bloqueios", "bloq_cli"), { criadoEm: antigo });
    await setDoc(doc(db, "entregadores", "moto2"), { uid: "moto2", nome: "Moto 2", servicos: ["entrega", "corrida"], veiculo: "moto", modelo: "CG", cor: "Preta", placa: "ABC1D23", cnh: "A", declaracoes: { maior: true, documentos: true, autonomo: true }, status: "ativo", criadoEm: antigo, atualizadoEm: antigo });
    await setDoc(doc(db, "entregadores", "carro1"), { uid: "carro1", nome: "Carro 1", servicos: ["entrega"], veiculo: "carro", modelo: "Gol", cor: "Branco", placa: "XYZ9876", cnh: "B", declaracoes: { maior: true, documentos: true, autonomo: true }, status: "ativo", criadoEm: antigo, atualizadoEm: antigo });
  });
  const cad = (extra) => ({ uid: "moto1", nome: "Moto 1", servicos: ["entrega", "corrida"], veiculo: "moto", modelo: "Honda CG 160", cor: "Vermelha", placa: "QWE1R23", cnh: "A", cidade: "Florianópolis", uf: "SC", declaracoes: { maior: true, documentos: true, autonomo: true }, status: "ativo", criadoEm: serverTimestamp(), atualizadoEm: serverTimestamp(), ...extra });
  await t("entregador: o aparelho não se cadastra direto (só o servidor)", () => assertFails(setDoc(doc(ctx("moto1"), "entregadores", "moto1"), cad())));
  await semRegras((db) => setDoc(doc(db, "entregadores", "moto1"), { ...cad(), criadoEm: Timestamp.now(), atualizadoEm: Timestamp.now() }));
  await t("entregador: apaga o próprio cadastro", () => assertSucceeds(deleteDoc(doc(ctx("moto1"), "entregadores", "moto1"))));
  await t("entregador: qualquer conta abre um cadastro pelo id (quem pede vê a placa de quem vai levar)", () => assertSucceeds(getDoc(doc(ctx("ana"), "entregadores", "moto2"))));
  await t("entregador: conta comum NÃO lista todos os entregadores (placas)", () => assertFails(getDocs(query(collection(ctx("ana"), "entregadores"), limit(10)))));
  await semRegras((db) => setDoc(doc(db, "entregadores", "moto1"), { ...cad(), criadoEm: Timestamp.now(), atualizadoEm: Timestamp.now() }));
  await t("entregador: não se suspende/desuspende sozinho", () => assertFails(updateDoc(doc(ctx("moto1"), "entregadores", "moto1"), { status: "suspenso", atualizadoEm: serverTimestamp() })));
  await t("entregador: o aparelho não pausa direto (só o servidor)", () => assertFails(updateDoc(doc(ctx("moto1"), "entregadores", "moto1"), { status: "pausado", atualizadoEm: serverTimestamp() })));
  const online = (uid, extra) => ({ uid, lat: -27.595, lng: -48.548, geo4: "6gkz", geo5: "6gkzm", veiculo: "moto", servicos: ["entrega"], ocupado: false, em: serverTimestamp(), ...extra });
  await t("online: entregador ativo fica online", () => assertSucceeds(setDoc(doc(ctx("moto1"), "entregadores_online", "moto1"), online("moto1"))));
  await t("online: posição exata (sem arredondar) é recusada", () => assertFails(setDoc(doc(ctx("moto1"), "entregadores_online", "moto1"), online("moto1", { lat: -27.5954321 }))));
  await t("online: quem não é entregador não fica online", () => assertFails(setDoc(doc(ctx("cli"), "entregadores_online", "cli"), online("cli"))));
  await t("online: veículo tem que ser o do cadastro", () => assertFails(setDoc(doc(ctx("moto1"), "entregadores_online", "moto1"), online("moto1", { veiculo: "carro" }))));
  await t("online: geo5 tem que começar com o geo4", () => assertFails(setDoc(doc(ctx("moto1"), "entregadores_online", "moto1"), online("moto1", { geo5: "6gkym" }))));
  await t("online: quem pede lista os entregadores perto", () => assertSucceeds(getDocs(query(collection(ctx("cli"), "entregadores_online"), where("geo4", "in", ["6gkz", "6gky"])))));

  const ponto = (lat, lng, nome) => ({ lat: Math.round(lat * 100) / 100, lng: Math.round(lng * 100) / 100, nome, sub: "Centro · Florianópolis" });
  const rotaExata = { origem: { lat: -27.5954, lng: -48.5481, nome: "Rua A, 10", sub: "Centro" }, destino: { lat: -27.6012, lng: -48.5203, nome: "Rua B, 20", sub: "Saco" } };
  const pedido = (extra) => ({ servico: "entrega", modalidade: "entrega_moto", veiculo: "moto", clienteId: "cli", clienteNome: "Cli", origem: ponto(-27.595, -48.548, "Rua A, 10"), destino: ponto(-27.6, -48.52, "Rua B, 20"), km: 4.2, min: 12, valor: 15, valorSugerido: 14.5, pagamento: "pix", pacote: { tamanho: "P", oque: "Documentos" }, status: "procurando", paraId: "", destinatarioId: "dest", geo4: "6gkz", geo5: "6gkzm", raioKm: 5, pinEm: "entrega", criadoEm: serverTimestamp(), atualizadoEm: serverTimestamp(), ...extra });
  // Desde 25/11/2026 os pedidos são gravados pelo SERVIDOR (functions/corridas.js, testado em t-corridas-servidor.mjs).
  // Aqui: o aparelho não cria nem muda nada (menos a posição ao vivo de quem leva) e quem pode ler.
  const criar = (db, id, extra, pin = "1234") => { const b = writeBatch(db); b.set(doc(db, "corridas", id), pedido(extra)); b.set(doc(db, "corridas", id, "privado", "pin"), { pin, erros: 0 }); b.set(doc(db, "corridas", id, "privado", "rota"), rotaExata); b.set(doc(db, "corridas", id, "privado", "contato"), { nome: "Dest", telefone: "48999990000", obs: "Apto 302" }); return b.commit(); };
  const peloServidor = (id, extra, pin) => semRegras((db) => criar(db, id, extra, pin));
  const mudarServidor = (id, dados) => semRegras((db) => updateDoc(doc(db, "corridas", id), dados));
  await t("pedido: o aparelho NÃO cria pedido (só o servidor)", () => assertFails(criar(ctx("cli"), "pedidoEntrega99")));
  await peloServidor("pedidoEntrega01");
  await peloServidor("pedidoPara00002", { paraId: "moto2", raioKm: 40 });
  await t("PIN: quem pede lê", () => assertSucceeds(getDoc(doc(ctx("cli"), "corridas", "pedidoEntrega01", "privado", "pin"))));
  await t("PIN: quem recebe lê", () => assertSucceeds(getDoc(doc(ctx("dest"), "corridas", "pedidoEntrega01", "privado", "pin"))));
  await t("PIN: o entregador NÃO lê", () => assertFails(getDoc(doc(ctx("moto1"), "corridas", "pedidoEntrega01", "privado", "pin"))));
  await t("PIN: ninguém troca depois", () => assertFails(setDoc(doc(ctx("cli"), "corridas", "pedidoEntrega01", "privado", "pin"), { pin: "0000" })));
  await t("pedido: entregadores listam os pedidos perto", () => assertSucceeds(getDocs(query(collection(ctx("moto1"), "corridas"), where("status", "==", "procurando"), where("paraId", "==", ""), where("geo4", "in", ["6gkz"])))));
  await t("pedido: quem não é entregador não lista os pedidos", () => assertFails(getDocs(query(collection(ctx("dest"), "corridas"), where("status", "==", "procurando"), where("paraId", "==", ""), where("geo4", "in", ["6gkz"])))));
  await t("pedido: o direcionado só aparece para quem foi chamado", () => assertSucceeds(getDocs(query(collection(ctx("moto2"), "corridas"), where("status", "==", "procurando"), where("paraId", "==", "moto2")))));
  await t("pedido: outro entregador não lê o direcionado", () => assertFails(getDoc(doc(ctx("moto1"), "corridas", "pedidoPara00002"))));
  await t("rota exata: entregador não lê antes de aceitar", () => assertFails(getDoc(doc(ctx("moto1"), "corridas", "pedidoEntrega01", "privado", "rota"))));
  await t("rota exata: quem pede lê", () => assertSucceeds(getDoc(doc(ctx("cli"), "corridas", "pedidoEntrega01", "privado", "rota"))));
  await t("rota exata: quem recebe lê", () => assertSucceeds(getDoc(doc(ctx("dest"), "corridas", "pedidoEntrega01", "privado", "rota"))));
  await t("contato: entregador não lê antes de aceitar", () => assertFails(getDoc(doc(ctx("moto1"), "corridas", "pedidoEntrega01", "privado", "contato"))));
  await t("pedido: quem pede NÃO muda a oferta direto (só pelo servidor)", () => assertFails(updateDoc(doc(ctx("cli"), "corridas", "pedidoEntrega01"), { valor: 18, raioKm: 10, atualizadoEm: serverTimestamp() })));
  const ent = (extra) => ({ nome: "Moto 1", veiculo: "moto", modelo: "Honda CG 160", cor: "Vermelha", placa: "QWE1R23", ...extra });
  await t("aceitar: o entregador NÃO aceita direto (só pelo servidor)", () => assertFails(updateDoc(doc(ctx("moto1"), "corridas", "pedidoEntrega01"), { status: "aceita", entregadorId: "moto1", aceitaEm: serverTimestamp(), atualizadoEm: serverTimestamp(), entregador: ent() })));
  await mudarServidor("pedidoEntrega01", { status: "aceita", entregadorId: "moto1", aceitaEm: serverTimestamp(), atualizadoEm: serverTimestamp(), entregador: ent() });
  await t("rota exata: quem aceitou lê", () => assertSucceeds(getDoc(doc(ctx("moto1"), "corridas", "pedidoEntrega01", "privado", "rota"))));
  await t("rota exata: outro entregador não lê", () => assertFails(getDoc(doc(ctx("moto2"), "corridas", "pedidoEntrega01", "privado", "rota"))));
  await t("contato: o entregador do pedido lê", () => assertSucceeds(getDoc(doc(ctx("moto1"), "corridas", "pedidoEntrega01", "privado", "contato"))));
  await t("posição: o entregador manda a posição ao vivo", () => assertSucceeds(updateDoc(doc(ctx("moto1"), "corridas", "pedidoEntrega01"), { pos: { lat: -27.59, lng: -48.55, rumo: 90, vel: 8, em: serverTimestamp() } })));
  await t("posição: quem pede não mexe na posição", () => assertFails(updateDoc(doc(ctx("cli"), "corridas", "pedidoEntrega01"), { pos: { lat: -27.59, lng: -48.55, rumo: 0, vel: 0, em: serverTimestamp() } })));
  await t("posição: recusa ponto fora do Brasil", () => assertFails(updateDoc(doc(ctx("moto1"), "corridas", "pedidoEntrega01"), { pos: { lat: 40, lng: -48.55, rumo: 0, vel: 0, em: serverTimestamp() } })));
  await t("posição: não leva outra mudança junto", () => assertFails(updateDoc(doc(ctx("moto1"), "corridas", "pedidoEntrega01"), { pos: { lat: -27.59, lng: -48.55, rumo: 0, vel: 0, em: serverTimestamp() }, status: "concluida" })));
  await t("etapa: o entregador NÃO avança direto (só pelo servidor, que confere o PIN)", () => assertFails(updateDoc(doc(ctx("moto1"), "corridas", "pedidoEntrega01"), { status: "chegou", chegouEm: serverTimestamp(), atualizadoEm: serverTimestamp() })));
  await t("quem recebe acompanha o pedido", () => assertSucceeds(getDoc(doc(ctx("dest"), "corridas", "pedidoEntrega01"))));
  await t("outra pessoa não vê o pedido", () => assertFails(getDoc(doc(ctx("moto2"), "corridas", "pedidoEntrega01"))));
  await mudarServidor("pedidoEntrega01", { status: "concluida", concluidaEm: serverTimestamp() });
  await t("posição: depois de concluído não manda mais", () => assertFails(updateDoc(doc(ctx("moto1"), "corridas", "pedidoEntrega01"), { pos: { lat: -27.59, lng: -48.55, rumo: 0, vel: 0, em: serverTimestamp() } })));
  await t("avaliação: quem pediu NÃO grava direto (só pelo servidor)", () => assertFails(updateDoc(doc(ctx("cli"), "corridas", "pedidoEntrega01"), { avaliacao: { nota: 5, elogios: [], texto: "", em: serverTimestamp() } })));
  await t("notas: ninguém sobe a própria nota", () => assertFails(setDoc(doc(ctx("moto1"), "entregadores_notas", "moto1"), { soma: 100, n: 20, ultima: "pedidoEntrega01" })));
  await t("notas: todos leem o resumo", () => assertSucceeds(getDoc(doc(ctx("cli"), "entregadores_notas", "moto1"))));
  await t("pedido: ninguém apaga", () => assertFails(deleteDoc(doc(ctx("cli"), "corridas", "pedidoPara00002"))));
  await t("pedido: quem pede lista o histórico", () => assertSucceeds(getDocs(query(collection(ctx("cli"), "corridas"), where("clienteId", "==", "cli"), orderBy("criadoEm", "desc"), limit(30)))));
  await t("pedido: entregador lista o trabalho ativo", () => assertSucceeds(getDocs(query(collection(ctx("moto1"), "corridas"), where("entregadorId", "==", "moto1"), where("status", "in", ["aceita", "chegou", "em_rota"])))));
  await t("programa: nem o dono bane direto (só pelo servidor)", () => assertFails(setDoc(doc(ctx("adm"), "programa_banidos", "moto2_entregas"), { uid: "moto2", tipo: "entregas", motivo: "Golpe", ate: null, por: "adm", em: serverTimestamp() })));
  await semRegras((db) => setDoc(doc(db, "programa_banidos", "moto2_entregas"), { uid: "moto2", tipo: "entregas", motivo: "Golpe", ate: null, por: "adm", em: Timestamp.now() }));
  await t("programa: banido das entregas não muda o cadastro", () => assertFails(updateDoc(doc(ctx("moto2"), "entregadores", "moto2"), { modelo: "Outra", atualizadoEm: serverTimestamp() })));
}

// ===================== Presentes e localização em tempo real =====================
{
  await semRegras(async (db) => {
    for (const u of ["gi", "go", "gu", "loja2"]) await setDoc(doc(db, "usuarios", u), { uid: u, nome: u, criadoEm: antigo, aceiteTermos: true, verificado: true });
    await setDoc(doc(db, "relacoes", "go_gi"), { tipo: "seguir", seguidorId: "go", alvoId: "gi", criadoEm: antigo }); // go segue gi
    await setDoc(doc(db, "negocios", "loja2_delivery"), { donoId: "loja2", tipo: "delivery", nome: "Lanches" });
    await setDoc(doc(db, "conversas", "gi_go"), { participantes: ["gi", "go"], ultimaMensagem: "" });
  });
  const pres = (extra) => { const o = { de: "gi", deNome: "Gi", para: "go", paraNome: "Go", tipo: "mimo", mimo: "rosa", mensagem: "Pra você", status: "pendente", criadoEm: serverTimestamp(), atualizadoEm: serverTimestamp(), ...extra }; for (const k of Object.keys(o)) if (o[k] === undefined) delete o[k]; return o; };
  // Presentes (09/12/2026, item 6): quem grava é o servidor (functions/presentes.js). Aqui: o aparelho não grava nada e a leitura.
  const presSrv = (id, extra) => semRegras((db) => setDoc(doc(db, "presentes", id), { ...pres(extra), criadoEm: Timestamp.now(), atualizadoEm: Timestamp.now() }));
  await t("presente: o aparelho NÃO manda direto (só pelo servidor)", () => assertFails(setDoc(doc(ctx("gi"), "presentes", "pr1"), pres())));
  await t("presente: nem produto com o dono certo da loja", () => assertFails(setDoc(doc(ctx("gi"), "presentes", "pr9"), pres({ tipo: "produto", mimo: undefined, valor: 30, itens: [{ nome: "X-burguer", qtd: 1, preco: 30 }], negocioId: "loja2_delivery", negocioNome: "Lanches", donoId: "loja2" }))));
  await t("pref: recusa valor desconhecido", () => assertFails(setDoc(doc(ctx("go"), "pref_publicas", "go"), { presentes: "amigos" }, { merge: true })));
  await t("pref: quem pode mandar presentes", () => assertSucceeds(setDoc(doc(ctx("go"), "pref_publicas", "go"), { presentes: "seguindo", atualizadoEm: serverTimestamp() }, { merge: true })));
  await presSrv("pr1"); await presSrv("prV", { tipo: "vale", mimo: undefined, valor: 80, negocioId: "loja2_delivery", negocioNome: "Loja", donoId: "loja2" });
  await t("presente: quem mandou e quem recebe leem", async () => { await assertSucceeds(getDoc(doc(ctx("gi"), "presentes", "pr1"))); await assertSucceeds(getDoc(doc(ctx("go"), "presentes", "pr1"))); });
  await t("presente: outra pessoa não lê", () => assertFails(getDoc(doc(ctx("gu"), "presentes", "pr1"))));
  await t("presente: quem recebe NÃO aceita direto (só pelo servidor)", () => assertFails(updateDoc(doc(ctx("go"), "presentes", "pr1"), { status: "aceito", respondidoEm: serverTimestamp(), atualizadoEm: serverTimestamp() })));
  await t("presente: quem mandou NÃO cancela direto", () => assertFails(updateDoc(doc(ctx("gi"), "presentes", "pr1"), { status: "cancelado", atualizadoEm: serverTimestamp() })));
  await t("presente: o vale não é usado direto", () => assertFails(updateDoc(doc(ctx("go"), "presentes", "prV"), { status: "usado", usadoEm: serverTimestamp(), atualizadoEm: serverTimestamp() })));
  await t("presente: ninguém apaga", () => assertFails(deleteDoc(doc(ctx("gi"), "presentes", "pr1"))));
  await t("presente: lista os recebidos", () => assertSucceeds(getDocs(query(collection(ctx("go"), "presentes"), where("para", "==", "go")))));
  await t("presente: lista os enviados", () => assertSucceeds(getDocs(query(collection(ctx("gi"), "presentes"), where("de", "==", "gi")))));
  await t("presente: não lista os dos outros", () => assertFails(getDocs(query(collection(ctx("gu"), "presentes"), where("para", "==", "go")))));
  if (!SEM_CORRIDAS) { // Corrida de presente e gorjeta
  await presSrv("prC", { tipo: "corrida", mimo: undefined, valor: 40, status: "aceito" });
  const ponto = (lat, lng) => ({ lat, lng, nome: "Rua", sub: "" });
  const corridaP = (extra) => ({ servico: "corrida", modalidade: "corrida_carro", veiculo: "carro", clienteId: "go", clienteNome: "Go", origem: ponto(-27.59, -48.54), destino: ponto(-27.6, -48.52), km: 4, min: 10, valor: 30, valorSugerido: 20, pagamento: "presente", pacote: null, status: "procurando", paraId: "", destinatarioId: "", geo4: "6gkz", geo5: "6gkzm", raioKm: 5, pinEm: "embarque", presenteId: "prC", pagadorId: "gi", criadoEm: serverTimestamp(), atualizadoEm: serverTimestamp(), ...extra });
  // Usar o presente agora é pelo servidor (ele cria o pedido e marca "usado" juntos): o aparelho não faz nenhum dos dois.
  const usar = (db, id, extra) => { const b = writeBatch(db); b.set(doc(db, "corridas", id), corridaP(extra)); b.set(doc(db, "corridas", id, "privado", "pin"), { pin: "1111" }); b.update(doc(db, "presentes", "prC"), { status: "usado", corridaId: id, usadoEm: serverTimestamp(), atualizadoEm: serverTimestamp() }); return b.commit(); };
  await t("corrida de presente: o aparelho NÃO usa o presente sozinho", () => assertFails(usar(ctx("go"), "corridaPres01")));
  await t("corrida de presente: não marca 'usado' sem o servidor", () => assertFails(updateDoc(doc(ctx("go"), "presentes", "prC"), { status: "usado", corridaId: "x", usadoEm: serverTimestamp(), atualizadoEm: serverTimestamp() })));
  await semRegras((db) => usar(db, "corridaPres04"));
  await t("corrida de presente: quem pagou acompanha", () => assertSucceeds(getDoc(doc(ctx("gi"), "corridas", "corridaPres04"))));
  await t("corrida de presente: quem pagou lê o endereço (rota)", () => semRegras((db) => setDoc(doc(db, "corridas", "corridaPres04", "privado", "rota"), { origem: ponto(-27.59, -48.54), destino: ponto(-27.6, -48.52) })).then(() => assertSucceeds(getDoc(doc(ctx("gi"), "corridas", "corridaPres04", "privado", "rota")))));
  await t("corrida de presente: quem pagou NÃO lê o PIN", () => assertFails(getDoc(doc(ctx("gi"), "corridas", "corridaPres04", "privado", "pin"))));
  await semRegras((db) => setDoc(doc(db, "corridas", "corridaGorj1"), corridaP({ status: "concluida", entregadorId: "gu", presenteId: null, pagadorId: null, pagamento: "pix" })));
  await t("gorjeta: nem quem pediu grava direto (só pelo servidor)", () => assertFails(setDoc(doc(ctx("go"), "presentes", "gorj1"), pres({ tipo: "pix", mimo: undefined, valor: 5, para: "gu", de: "go", corridaId: "corridaGorj1" }))));
  }
  // Localização em tempo real
  const vivo = (extra) => ({ uid: "gi", conv: "gi_go", participantes: ["gi", "go"], lat: -27.59, lng: -48.54, precisao: 12, rumo: 0, ate: Timestamp.fromMillis(Date.now() + 3600e3), parado: false, criadoEm: serverTimestamp(), atualizadoEm: serverTimestamp(), ...extra });
  // Começar a compartilhar é pelo servidor (função "help", ação local); a posição continua direto.
  await t("local ao vivo: o aparelho NÃO cria direto (só pelo servidor)", () => assertFails(setDoc(doc(ctx("gi"), "locais_vivos", "lv0"), vivo())));
  await semRegras((db) => setDoc(doc(db, "locais_vivos", "lv1"), { ...vivo(), criadoEm: Timestamp.now(), atualizadoEm: Timestamp.now() }));
  await t("local ao vivo: a outra pessoa da conversa lê", () => assertSucceeds(getDoc(doc(ctx("go"), "locais_vivos", "lv1"))));
  await t("local ao vivo: depois de um bloqueio a outra pessoa não lê mais e a posição não muda", async () => {
    await semRegras((db) => setDoc(doc(db, "bloqueios", "go_gi"), { de: "go", para: "gi", criadoEm: Timestamp.now() }));
    await assertFails(getDoc(doc(ctx("go"), "locais_vivos", "lv1")));
    await assertSucceeds(getDoc(doc(ctx("gi"), "locais_vivos", "lv1")));
    await assertFails(updateDoc(doc(ctx("gi"), "locais_vivos", "lv1"), { lat: -27.61, lng: -48.55, precisao: 8, rumo: 0, atualizadoEm: serverTimestamp() }));
    await semRegras((db) => deleteDoc(doc(db, "bloqueios", "go_gi")));
  });
  await t("local ao vivo: quem não é da conversa não lê", () => assertFails(getDoc(doc(ctx("gu"), "locais_vivos", "lv1"))));
  await t("local ao vivo: quem compartilha atualiza a posição", () => assertSucceeds(updateDoc(doc(ctx("gi"), "locais_vivos", "lv1"), { lat: -27.6, lng: -48.55, precisao: 8, rumo: 90, atualizadoEm: serverTimestamp() })));
  await t("local ao vivo: a outra pessoa não mexe", () => assertFails(updateDoc(doc(ctx("go"), "locais_vivos", "lv1"), { lat: 0, atualizadoEm: serverTimestamp() })));
  await t("local ao vivo: não aumenta o prazo", () => assertFails(updateDoc(doc(ctx("gi"), "locais_vivos", "lv1"), { ate: Timestamp.fromMillis(Date.now() + 7 * 3600e3), atualizadoEm: serverTimestamp() })));
  await t("local ao vivo: parar", () => assertSucceeds(updateDoc(doc(ctx("gi"), "locais_vivos", "lv1"), { parado: true, atualizadoEm: serverTimestamp() })));
  await t("local ao vivo: parado não volta a compartilhar", () => assertFails(updateDoc(doc(ctx("gi"), "locais_vivos", "lv1"), { parado: false, atualizadoEm: serverTimestamp() })));
  await t("local ao vivo: quem compartilha apaga", () => assertSucceeds(deleteDoc(doc(ctx("gi"), "locais_vivos", "lv1"))));
}

// ===================== SOS, ocorrências e RG do pet =====================
{
  await semRegras(async (db) => {
    for (const u of ["sa", "sb", "sc"]) await setDoc(doc(db, "usuarios", u), { uid: u, nome: u, criadoEm: antigo, aceiteTermos: true });
  });
  const sos = (extra) => ({ uid: "sa", nome: "Sa", tipo: "saude", texto: "Passando mal", lat: -27.59, lng: -48.54, precisao: 10, geo4: "6gj7", publico: true, avisados: ["sb"], status: "aberto", ajudanteId: "", criadoEm: serverTimestamp(), atualizadoEm: serverTimestamp(), ...extra });
  // Help (09/12/2026, item 6): pedir, aceitar, desistir, encerrar e escalar são pelo servidor (functions/help.js).
  // Aqui: o aparelho não faz nada disso, a leitura, e a posição de quem pediu (direto).
  const sosSrv = (id, extra) => semRegras((db) => setDoc(doc(db, "sos", id), { ...sos(extra), criadoEm: Timestamp.now(), atualizadoEm: Timestamp.now() }));
  await t("sos: o aparelho NÃO pede direto (só pelo servidor)", () => assertFails(setDoc(doc(ctx("sa"), "sos", "s0"), sos())));
  await sosSrv("s1"); await sosSrv("s4", { publico: false });
  await t("sos privado: o Social lê", () => assertSucceeds(getDoc(doc(ctx("sb"), "sos", "s4"))));
  await t("sos privado: quem não é do Social não lê", () => assertFails(getDoc(doc(ctx("sc"), "sos", "s4"))));
  await t("sos público: quem está perto lê", () => assertSucceeds(getDoc(doc(ctx("sc"), "sos", "s1"))));
  await t(ESTRITO ? "sos público: depois da data, a lista por região só pelo servidor" : "sos público: antes da data, a versão antiga do site ainda lista (só os abertos)", () => (ESTRITO ? assertFails : assertSucceeds)(getDocs(query(collection(ctx("sc"), "sos"), where("publico", "==", true), where("status", "in", ["aberto", "atendido"]), where("geo4", "in", ["6gj7"])))));
  await t("sos público: lista sem filtrar os abertos é recusada", () => assertFails(getDocs(query(collection(ctx("sc"), "sos"), where("publico", "==", true), where("geo4", "in", ["6gj7"])))));
  await t("sos: o Social lista os avisados", () => assertSucceeds(getDocs(query(collection(ctx("sb"), "sos"), where("avisados", "array-contains", "sb")))));
  await t("sos: ninguém aceita direto (só pelo servidor)", () => assertFails(updateDoc(doc(ctx("sc"), "sos", "s1"), { status: "atendido", ajudanteId: "sc", ajudanteNome: "sc", aceitoEm: serverTimestamp(), atualizadoEm: serverTimestamp() })));
  await t("sos: quem pediu atualiza a posição", () => assertSucceeds(updateDoc(doc(ctx("sa"), "sos", "s1"), { lat: -27.6, lng: -48.55, precisao: 8, geo4: "6gj7", atualizadoEm: serverTimestamp() })));
  await t("sos: posição com geohash inválido é recusada", () => assertFails(updateDoc(doc(ctx("sa"), "sos", "s1"), { lat: -27.6, lng: -48.55, precisao: 8, geo4: "XX!", atualizadoEm: serverTimestamp() })));
  await t("sos: quem ajuda não muda a posição", () => assertFails(updateDoc(doc(ctx("sc"), "sos", "s1"), { lat: 0, lng: 0, precisao: 1, geo4: "6gj7", atualizadoEm: serverTimestamp() })));
  await t("sos: quem pediu NÃO encerra direto", () => assertFails(updateDoc(doc(ctx("sa"), "sos", "s1"), { status: "resolvido", fimEm: serverTimestamp(), atualizadoEm: serverTimestamp() })));
  await t("sos: quem pediu NÃO escala direto", () => assertFails(updateDoc(doc(ctx("sa"), "sos", "s4"), { publico: true, escaladoEm: serverTimestamp(), atualizadoEm: serverTimestamp() })));
  await t("sos: posição junto com outro campo é recusada", () => assertFails(updateDoc(doc(ctx("sa"), "sos", "s1"), { lat: -27.6, lng: -48.55, precisao: 8, geo4: "6gj7", status: "resolvido", atualizadoEm: serverTimestamp() })));
  await t("sos: chamado urgente (aberto pelo servidor) na fila de Segurança", async () => { await chamadoSrv("sa", { prioridade: "urgente", nome: "Sa", email: "", assunto: "SOS: Mal-estar", categoria: "sos" }, "sup-sos"); await assertSucceeds(getDoc(doc(ctx("sa"), "suporte", "sup-sos"))); });
  await t("sos resolvido: quem estava perto (sem ser do Social nem ajudante) não lê mais", async () => {
    await sosSrv("s7", { avisados: [], status: "cancelado" });
    await assertFails(getDoc(doc(ctx("sc"), "sos", "s7")));
    await assertSucceeds(getDoc(doc(ctx("sa"), "sos", "s7")));
  });
  await t("sos resolvido: quem pediu não muda mais a posição", () => assertFails(updateDoc(doc(ctx("sa"), "sos", "s7"), { lat: -27.6, lng: -48.55, precisao: 8, geo4: "6gj7", atualizadoEm: serverTimestamp() })));
  await t("sos: ninguém apaga", () => assertFails(deleteDoc(doc(ctx("sa"), "sos", "s1"))));
  // Ocorrências (25/11/2026): quem grava é o servidor (functions/roubos.js); aqui só a leitura e "o aparelho não grava".
  const oc = (extra) => ({ anonimo: false, autorId: "sa", autorNome: "Sa", tipo: "furto", objeto: "celular", identificador: "356789012345678", descricao: "Levaram meu celular no ônibus", quando: Timestamp.fromMillis(Date.now() - 3600e3), lat: -27.59, lng: -48.54, geo4: "6gj7", bairro: "Centro", cidade: "Florianópolis", uf: "SC", status: "ativo", criadoEm: serverTimestamp(), atualizadoEm: serverTimestamp(), ...extra });
  await t("ocorrência: o aparelho não registra direto (só o servidor)", () => assertFails(setDoc(doc(ctx("sa"), "ocorrencias", "o0"), oc())));
  await semRegras(async (db) => {
    await setDoc(doc(db, "ocorrencias", "o1"), oc());
    const o = oc({ anonimo: true, autorId: "" }); delete o.autorNome;
    await setDoc(doc(db, "ocorrencias", "o2"), o); await setDoc(doc(db, "ocorrencias_autoria", "o2"), { uid: "sb" });
    await setDoc(doc(db, "ocorrencias", "o3"), oc({ status: "removido" }));
    await setDoc(doc(db, "ocorrencias", "o2", "pistas", "p1"), { texto: "Vi à venda na praça", anonimo: true, criadoEm: Timestamp.now() });
    await setDoc(doc(db, "pistas_autoria", "o2_p1"), { uid: "sc" });
    await setDoc(doc(db, "admins", "sMod"), { papel: "moderacao" });
  });
  await t("ocorrência: ativa, qualquer conta lê", () => assertSucceeds(getDoc(doc(ctx("sc"), "ocorrencias", "o1"))));
  await t("ocorrência: tirada do ar, outra pessoa não lê", () => assertFails(getDoc(doc(ctx("sc"), "ocorrencias", "o3"))));
  await t("ocorrência: tirada do ar, quem registrou lê", () => assertSucceeds(getDoc(doc(ctx("sa"), "ocorrencias", "o3"))));
  await t("ocorrência: sem conta não lê", () => assertFails(getDoc(doc(env.unauthenticatedContext().firestore(), "ocorrencias", "o1"))));
  await t("ocorrência: o aparelho não muda o status", () => assertFails(updateDoc(doc(ctx("sa"), "ocorrencias", "o1"), { status: "recuperado", atualizadoEm: serverTimestamp() })));
  await t("ocorrência: ninguém apaga", () => assertFails(deleteDoc(doc(ctx("sa"), "ocorrencias", "o1"))));
  await t("autoria: outra pessoa não lê quem registrou", () => assertFails(getDoc(doc(ctx("sc"), "ocorrencias_autoria", "o2"))));
  await t("autoria: quem registrou lê a própria", () => assertSucceeds(getDoc(doc(ctx("sb"), "ocorrencias_autoria", "o2"))));
  await t("autoria: a moderação lê", () => assertSucceeds(getDoc(doc(ctx("sMod"), "ocorrencias_autoria", "o2"))));
  await t("autoria: o aparelho não grava", () => assertFails(setDoc(doc(ctx("sb"), "ocorrencias_autoria", "o9"), { uid: "sb" })));
  await t("consulta: busca pelo IMEI", () => assertSucceeds(getDocs(query(collection(ctx("sc"), "ocorrencias"), where("status", "==", "ativo"), where("identificador", "==", "356789012345678")))));
  await t("consulta: quem registrou lista as próprias", () => assertSucceeds(getDocs(query(collection(ctx("sa"), "ocorrencias"), where("autorId", "==", "sa")))));
  await t("pista: o aparelho não grava (só o servidor)", () => assertFails(setDoc(doc(ctx("sc"), "ocorrencias", "o1", "pistas", "p3"), { texto: "Vi na feira", anonimo: false, uid: "sc", nome: "Sc", criadoEm: serverTimestamp() })));
  await t("pistas: quem registrou (anônimo) lê", () => assertSucceeds(getDocs(collection(ctx("sb"), "ocorrencias", "o2", "pistas"))));
  await t("pistas: outra pessoa não lê", () => assertFails(getDocs(collection(ctx("sc"), "ocorrencias", "o2", "pistas"))));
  await t("pistas: a moderação lê", () => assertSucceeds(getDocs(collection(ctx("sMod"), "ocorrencias", "o2", "pistas"))));
  await t("pistas_autoria: só a moderação lê", () => assertFails(getDoc(doc(ctx("sb"), "pistas_autoria", "o2_p1"))));
  await t("pistas_autoria: a moderação lê", () => assertSucceeds(getDoc(doc(ctx("sMod"), "pistas_autoria", "o2_p1"))));
  // Pets
  const pet = (extra) => ({ donoId: "sa", donoNome: "Sa", nome: "Pipoca", especie: "cao", raca: "SRD", cores: ["caramelo", "branco"], porte: "M", sexo: "f", sinais: "coleira vermelha", microchip: "985112003456789", cidade: "Florianópolis", uf: "SC", geo4: "6gj7", status: "casa", visivel: true, criadoEm: serverTimestamp(), atualizadoEm: serverTimestamp(), ...extra });
  await t("pet: cor fora da lista é recusada", () => assertFails(setDoc(doc(ctx("sa"), "pets", "petCor"), pet({ cores: ["azul-bebê"] }))));
  await t("pet: cadastra o RG", () => assertSucceeds(setDoc(doc(ctx("sa"), "pets", "pt1"), pet())));
  await t("pet: não cadastra em nome de outra pessoa", () => assertFails(setDoc(doc(ctx("sb"), "pets", "pt2"), pet())));
  await t("pet: outra pessoa não edita", () => assertFails(setDoc(doc(ctx("sb"), "pets", "pt1"), pet({ donoId: "sb" }))));
  await t("pet: marca como perdido", () => assertSucceeds(updateDoc(doc(ctx("sa"), "pets", "pt1"), { status: "perdido", perdidoEm: serverTimestamp(), perdidoLocal: { lat: -27.59, lng: -48.54, nome: "Praça" }, atualizadoEm: serverTimestamp() })));
  await t("pet: perdidos perto (visíveis)", () => assertSucceeds(getDocs(query(collection(ctx("sc"), "pets"), where("visivel", "==", true), where("status", "==", "perdido"), where("geo4", "in", ["6gj7"])))));
  await t("pet escondido: outra pessoa não lê", async () => { await setDoc(doc(ctx("sa"), "pets", "pt3"), pet({ visivel: false })); await assertFails(getDoc(doc(ctx("sc"), "pets", "pt3"))); });
  await t("pet: microchip inválido", () => assertFails(setDoc(doc(ctx("sa"), "pets", "pt4"), pet({ microchip: "985-112" }))));
  const achado = (extra) => ({ autorId: "sc", autorNome: "Sc", especie: "cao", raca: "", cores: ["caramelo"], porte: "M", sexo: "", sinais: "coleira vermelha", microchip: "", local: { lat: -27.591, lng: -48.541, nome: "Rua X" }, geo4: "6gj7", quando: serverTimestamp(), status: "ativo", criadoEm: serverTimestamp(), atualizadoEm: serverTimestamp(), ...extra });
  await t("achado: publica animal encontrado", () => assertSucceeds(setDoc(doc(ctx("sc"), "pets_achados", "a1"), achado())));
  await t("achado: outra pessoa não encerra", () => assertFails(updateDoc(doc(ctx("sa"), "pets_achados", "a1"), { status: "devolvido", atualizadoEm: serverTimestamp() })));
  await t("achado: quem achou marca devolvido", () => assertSucceeds(updateDoc(doc(ctx("sc"), "pets_achados", "a1"), { status: "devolvido", atualizadoEm: serverTimestamp() })));
  await t("achado: recusa local fora do Brasil", () => assertFails(setDoc(doc(ctx("sc"), "pets_achados", "a9"), achado({ local: { lat: 48.85, lng: 2.35, nome: "Paris" } }))));
  // ---------- varredura de 22/12/2026, item 2: Help e pets ----------
  await semRegras(async (db) => {
    const S = Timestamp.now();
    await setDoc(doc(db, "sos/hMeu"), { uid: "hmau", tipo: "saude", status: "aberto", publico: true, ajudanteId: "", avisados: [], criadoEm: S });
    await setDoc(doc(db, "sos/hPriv"), { uid: "hvit", tipo: "saude", status: "aberto", publico: false, ajudanteId: "", avisados: ["hami"], criadoEm: S });
    await setDoc(doc(db, "sos/hPub"), { uid: "hvit", tipo: "saude", status: "atendido", publico: true, ajudanteId: "haju", avisados: ["hami"], criadoEm: S });
    await setDoc(doc(db, "sos/hFim"), { uid: "hvit", tipo: "saude", status: "expirado", publico: true, ajudanteId: "", avisados: ["hami"], criadoEm: S });
    await setDoc(doc(db, "pets/hPet"), { donoId: "hmau", nome: "Rex", status: "perdido", visivel: true });
    await setDoc(doc(db, "pets/hPet2"), { donoId: "hvit", nome: "Bob", status: "perdido", visivel: true });
    await setDoc(doc(db, "pets_achados/hAch"), { autorId: "hmau", status: "ativo" });
    await setDoc(doc(db, "pets_achados/hAch2"), { autorId: "hvit", status: "ativo" });
    await setDoc(doc(db, "pets_achados/hRem"), { autorId: "hmau", status: "removido", microchip: "999" });
    await setDoc(doc(db, "sancoes/hban"), { tipo: "banimento" });
    await setDoc(doc(db, "bloqueios/hvit_hblo"), { bloqueadorId: "hvit", bloqueadoId: "hblo" });
  });
  const abre = (de, para, tipo, id) => { const ps = [de, para].sort(); return setDoc(doc(ctx(de), "conversas", ps.join("_")), { participantes: ps, ultimaMensagem: "", atualizadoEm: serverTimestamp(), servico: { tipo, id } }); };
  await t("serviço: o próprio Help não abre conversa com qualquer pessoa", () => assertFails(abre("hmau", "hvit", "sos", "hMeu")));
  await t("serviço: o próprio pet perdido também não", () => assertFails(abre("hmau", "hvit", "pet", "hPet")));
  await t("serviço: o próprio aviso de animal encontrado também não", () => assertFails(abre("hmau", "hvit", "achado", "hAch")));
  await t("serviço: Help só da rede não abre para quem não foi avisado", () => assertFails(abre("hmau", "hvit", "sos", "hPriv")));
  await t("serviço: Help encerrado não abre", () => assertFails(abre("hami", "hvit", "sos", "hFim")));
  await t("serviço: quem foi avisado fala com quem pediu", () => assertSucceeds(abre("hami", "hvit", "sos", "hPriv")));
  await t("serviço: quem pediu fala com quem está ajudando", () => assertSucceeds(abre("hvit", "haju", "sos", "hPub")));
  await t("serviço: quem está perto fala com quem pediu", () => assertSucceeds(abre("hper", "hvit", "sos", "hPub")));
  await t("serviço: quem viu o pet fala com o tutor", () => assertSucceeds(abre("hx1", "hvit", "pet", "hPet2")));
  await t("serviço: o tutor fala com quem encontrou", () => assertSucceeds(abre("hx2", "hvit", "achado", "hAch2")));
  await t("sos perto: conta banida não abre nem lista", async () => { await assertFails(getDoc(doc(ctx("hban"), "sos/hPub"))); await assertFails(getDocs(query(collection(ctx("hban"), "sos"), where("publico", "==", true), where("status", "in", ["aberto", "atendido"]), where("geo4", "in", ["6gj7"])))); });
  await t("sos perto: conta sem e-mail confirmado não abre", () => assertFails(getDoc(doc(ctx("hsem", false), "sos/hPub"))));
  await t("sos perto: quem a pessoa bloqueou não abre", () => assertFails(getDoc(doc(ctx("hblo"), "sos/hPub"))));
  await t("sos perto: conta normal continua abrindo", () => assertSucceeds(getDoc(doc(ctx("hper"), "sos/hPub"))));
  await t("sos expirado: quem está perto não lê; quem pediu e o Social leem", async () => { await assertFails(getDoc(doc(ctx("hper"), "sos/hFim"))); await assertSucceeds(getDoc(doc(ctx("hvit"), "sos/hFim"))); await assertSucceeds(getDoc(doc(ctx("hami"), "sos/hFim"))); });
  await t("pet: 'onde sumiu' com campo a mais é recusado", () => assertFails(setDoc(doc(ctx("sa"), "pets", "pt7"), pet({ perdidoLocal: { lat: -27.5, lng: -48.5, nome: "x", extra: "y" } }))));
  await t("pet: 'onde sumiu' com texto gigante é recusado", () => assertFails(setDoc(doc(ctx("sa"), "pets", "pt7"), pet({ perdidoLocal: { lat: -27.5, lng: -48.5, nome: "x".repeat(5000) } }))));
  await t("pet: 'perdido em' como texto é recusado", () => assertFails(setDoc(doc(ctx("sa"), "pets", "pt7"), pet({ perdidoEm: "ontem" }))));
  await t("pet: data de cadastro inventada é recusada", () => assertFails(setDoc(doc(ctx("sa"), "pets", "pt7"), pet({ criadoEm: antigo }))));
  await t("pet: editar perdido, como o site grava", async () => { const r = doc(ctx("sa"), "pets", "pt1"), a = (await getDoc(r)).data(); await assertSucceeds(setDoc(r, { ...a, sinais: "coleira azul", atualizadoEm: serverTimestamp() })); });
  await t("achado: removido pela moderação não volta", () => assertFails(updateDoc(doc(ctx("hmau"), "pets_achados/hRem"), { status: "ativo", atualizadoEm: serverTimestamp() })));
  await t("achado: removido, outra pessoa não abre; quem publicou abre", async () => { await assertFails(getDoc(doc(ctx("sa"), "pets_achados/hRem"))); await assertSucceeds(getDoc(doc(ctx("hmau"), "pets_achados/hRem"))); });
  await t("achado: buscas do site continuam (região, microchip novo e o antigo)", async () => {
    const c = collection(ctx("sa"), "pets_achados");
    await assertSucceeds(getDocs(query(c, where("status", "==", "ativo"), where("geo4", "in", ["6gj7"]))));
    await assertSucceeds(getDocs(query(c, where("status", "==", "ativo"), where("microchip", "==", "985112003456789"))));
    await assertSucceeds(getDocs(query(c, where("microchip", "==", "985112003456789"))));
  });
}

// ===================== Veículos: carro/moto da pessoa, índice de venda com o hash da placa (gravados pelo servidor) =====================
if (!GUARDADAS) {
  const H = createHash("sha256").update("hf-veiculo:ABC1D23").digest("hex"), H2 = "b".repeat(64);
  const vei = (extra) => ({ donoId: "vd", tipo: "carro", placa: "ABC1D23", placaHash: H, marca: "Fiat", modelo: "Uno", ano: "2015", cor: "Prata", apelido: "", chassiFim: "", status: "ok", ocorrenciaId: "", criadoEm: serverTimestamp(), atualizadoEm: serverTimestamp(), ...extra });
  const venda = (extra) => ({ negocioId: "vl_lojinha", donoId: "vl", tipoNegocio: "lojinha", item: "Fiat Uno 2015", tipo: "carro", placaHash: H, marca: "Fiat", modelo: "Uno", ano: "2015", cor: "Prata", cidade: "Florianópolis", uf: "SC", criadoEm: Timestamp.now(), atualizadoEm: Timestamp.now(), ...extra });
  await t("veículo: o aparelho não cadastra direto (só o servidor)", () => assertFails(setDoc(doc(ctx("vd"), "veiculos", "v0"), vei())));
  await t("venda: o aparelho não indexa direto (só o servidor)", () => assertFails(setDoc(doc(ctx("vl"), "veiculos_venda", "vl_lojinha_" + H.slice(0, 16)), venda())));
  await semRegras(async (db) => {
    await setDoc(doc(db, "veiculos", "v1"), vei({ criadoEm: Timestamp.now(), atualizadoEm: Timestamp.now() }));
    await setDoc(doc(db, "veiculos", "v2"), vei({ criadoEm: Timestamp.now(), atualizadoEm: Timestamp.now() }));
    await setDoc(doc(db, "veiculos_venda", "vl_lojinha_" + H.slice(0, 16)), venda());
    await setDoc(doc(db, "veiculos_venda", "vl_automotivo_" + H2.slice(0, 16)), venda({ negocioId: "vl_automotivo", tipoNegocio: "automotivo", placaHash: H2 }));
    await setDoc(doc(db, "admins", "vMod"), { papel: "moderacao" });
  });
  await t("veículo: outra pessoa não lê (a placa é só do dono)", () => assertFails(getDoc(doc(ctx("vo"), "veiculos", "v1"))));
  await t("veículo: o dono lista os dele", () => assertSucceeds(getDocs(query(collection(ctx("vd"), "veiculos"), where("donoId", "==", "vd")))));
  await t("veículo: a moderação lê", () => assertSucceeds(getDoc(doc(ctx("vMod"), "veiculos", "v1"))));
  await t("veículo: o dono não muda direto (status pelo servidor)", () => assertFails(updateDoc(doc(ctx("vd"), "veiculos", "v1"), { status: "recuperado", atualizadoEm: serverTimestamp() })));
  await t("veículo: outra pessoa não apaga", () => assertFails(deleteDoc(doc(ctx("vo"), "veiculos", "v1"))));
  await t("veículo: o dono apaga", () => assertSucceeds(deleteDoc(doc(ctx("vd"), "veiculos", "v2"))));
  await t("venda: qualquer conta procura pelo hash", () => assertSucceeds(getDocs(query(collection(ctx("vo"), "veiculos_venda"), where("placaHash", "==", H)))));
  await t("venda: o dono não muda direto", () => assertFails(updateDoc(doc(ctx("vl"), "veiculos_venda", "vl_lojinha_" + H.slice(0, 16)), { item: "Outro" })));
  await t("venda: outra pessoa não apaga", () => assertFails(deleteDoc(doc(ctx("vo"), "veiculos_venda", "vl_lojinha_" + H.slice(0, 16)))));
  await t("venda: o dono tira", () => assertSucceeds(deleteDoc(doc(ctx("vl"), "veiculos_venda", "vl_automotivo_" + H2.slice(0, 16)))));
  await t("venda: a moderação tira", () => assertSucceeds(deleteDoc(doc(ctx("vMod"), "veiculos_venda", "vl_lojinha_" + H.slice(0, 16)))));
}

// ===================== Desaparecidos (18/11/2026) =====================
if (!SEM_DESAP) {
  // Desaparecidos (25/11/2026): quem grava é o servidor (functions/roubos.js); aqui só a leitura e "o aparelho não grava".
  const des = (extra) => ({ autorId: "dsA", autorNome: "Ds A", nome: "Joana Silva", idade: 8, condicao: "crianca", parentesco: "pais", descricao: "Cabelo cacheado, camiseta amarela", sinais: "", visto: "Praça XV", quando: Timestamp.fromMillis(Date.now() - 3600e3), bo: "2026/123456", lat: -27.59, lng: -48.54, geo4: "6gj7", cidade: "Florianópolis", uf: "SC", status: "analise", criadoEm: Timestamp.now(), atualizadoEm: Timestamp.now(), ...extra });
  await t("desaparecido: o aparelho não registra direto (só o servidor)", () => assertFails(setDoc(doc(ctx("dsA"), "desaparecidos", "d0"), des({ criadoEm: serverTimestamp(), atualizadoEm: serverTimestamp() }))));
  await semRegras(async (db) => {
    await setDoc(doc(db, "admins", "dsMod"), { papel: "moderacao" });
    await setDoc(doc(db, "desaparecidos", "d1"), des());
    await setDoc(doc(db, "desaparecidos", "d2"), des({ status: "ativo" }));
    await setDoc(doc(db, "desaparecidos", "d2", "pistas", "p1"), { texto: "Vi perto do terminal", anonimo: true, criadoEm: Timestamp.now() });
    await setDoc(doc(db, "pistas_desap_autoria", "d2_p1"), { uid: "dsB" });
  });
  await t("desaparecido: em análise outra pessoa não lê", () => assertFails(getDoc(doc(ctx("dsB"), "desaparecidos", "d1"))));
  await t("desaparecido: em análise quem registrou lê", () => assertSucceeds(getDoc(doc(ctx("dsA"), "desaparecidos", "d1"))));
  await t("desaparecido: em análise a moderação lê", () => assertSucceeds(getDoc(doc(ctx("dsMod"), "desaparecidos", "d1"))));
  await t("desaparecido: publicado, quem está perto lê", () => assertSucceeds(getDocs(query(collection(ctx("dsB"), "desaparecidos"), where("status", "==", "ativo"), where("geo4", "in", ["6gj7"])))));
  await t("desaparecido: lista sem filtrar os publicados é recusada", () => assertFails(getDocs(query(collection(ctx("dsB"), "desaparecidos"), where("geo4", "in", ["6gj7"])))));
  await t("desaparecido: quem registrou lista os seus", () => assertSucceeds(getDocs(query(collection(ctx("dsA"), "desaparecidos"), where("autorId", "==", "dsA")))));
  await t("desaparecido: quem registrou não publica sozinho", () => assertFails(updateDoc(doc(ctx("dsA"), "desaparecidos", "d1"), { status: "ativo", atualizadoEm: serverTimestamp() })));
  await t("desaparecido: nem a moderação muda direto (pelo servidor)", () => assertFails(updateDoc(doc(ctx("dsMod"), "desaparecidos", "d1"), { status: "ativo", bo: deleteField(), atualizadoEm: serverTimestamp() })));
  await t("desaparecido: pista direta é recusada (só o servidor)", () => assertFails(setDoc(doc(ctx("dsB"), "desaparecidos", "d2", "pistas", "p9"), { texto: "Vi", anonimo: false, uid: "dsB", nome: "B", criadoEm: serverTimestamp() })));
  await t("desaparecido: quem registrou lê as pistas", () => assertSucceeds(getDocs(collection(ctx("dsA"), "desaparecidos", "d2", "pistas"))));
  await t("desaparecido: outra pessoa não lê as pistas", () => assertFails(getDocs(collection(ctx("dsC"), "desaparecidos", "d2", "pistas"))));
  await t("desaparecido: autoria da pista só para a moderação", () => assertFails(getDoc(doc(ctx("dsA"), "pistas_desap_autoria", "d2_p1"))));
  await t("desaparecido: a moderação lê a autoria", () => assertSucceeds(getDoc(doc(ctx("dsMod"), "pistas_desap_autoria", "d2_p1"))));
  await t("desaparecido: ninguém apaga", () => assertFails(deleteDoc(doc(ctx("dsA"), "desaparecidos", "d1"))));
}

// ===================== Escondido pela equipe / agendado: não abre por link direto =====================
{
  const futuro = Timestamp.fromMillis(Date.now() + 9e9), passado = Timestamp.fromMillis(Date.now() - 9e6);
  await semRegras(async (db) => {
    await setDoc(doc(db, "admins", "esc_mod"), { papel: "moderacao" });
    await setDoc(doc(db, "negocios", "esc_dono_servicos"), { donoId: "esc_dono", tipo: "servicos", nome: "Escondido", ocultoAte: futuro, ocultoPelaEquipe: true });
    await setDoc(doc(db, "negocios", "esc_dono_delivery"), { donoId: "esc_dono", tipo: "delivery", nome: "Voltou", ocultoAte: passado });
    await setDoc(doc(db, "anuncios", "escAn1"), { donoId: "esc_dono", tipo: "imovel", titulo: "Casa", ocultoAte: futuro });
    await setDoc(doc(db, "comunidade", "escCm1"), { donoId: "esc_dono", categoria: "doacao", titulo: "Sofá", status: "disponivel", ocultoAte: futuro, ocultoPelaEquipe: true });
    await setDoc(doc(db, "diario", "escPost1"), { autorId: "esc_dono", texto: "oi", ocultoAte: futuro, criadoEm: antigo });
    await setDoc(doc(db, "diario", "escAgend1"), { autorId: "esc_dono", texto: "depois", agendadoPara: futuro, criadoEm: antigo });
    await setDoc(doc(db, "diario", "escAgend2"), { autorId: "esc_dono", texto: "já saiu", agendadoPara: passado, criadoEm: antigo });
  });
  await t("escondido: negócio escondido não abre por link", () => assertFails(getDoc(doc(ctx("esc_outro"), "negocios", "esc_dono_servicos"))));
  await t("escondido: o dono abre o próprio negócio escondido", () => assertSucceeds(getDoc(doc(ctx("esc_dono"), "negocios", "esc_dono_servicos"))));
  await t("escondido: a equipe abre o negócio escondido", () => assertSucceeds(getDoc(doc(ctx("esc_mod"), "negocios", "esc_dono_servicos"))));
  await t("escondido: prazo vencido volta a abrir", () => assertSucceeds(getDoc(doc(ctx("esc_outro"), "negocios", "esc_dono_delivery"))));
  await t("escondido: negócio que não existe continua respondendo (não existe)", () => assertSucceeds(getDoc(doc(ctx("esc_outro"), "negocios", "ninguem_servicos"))));
  await t("escondido: a lista dos negócios continua abrindo", () => assertSucceeds(getDocs(query(collection(ctx("esc_outro"), "negocios"), where("tipo", "==", "servicos")))));
  await t("escondido: anúncio de imóvel escondido não abre", () => assertFails(getDoc(doc(ctx("esc_outro"), "anuncios", "escAn1"))));
  await t("escondido: anúncio da Comunidade escondido não abre", () => assertFails(getDoc(doc(ctx("esc_outro"), "comunidade", "escCm1"))));
  await t("escondido: o dono abre o próprio anúncio da Comunidade", () => assertSucceeds(getDoc(doc(ctx("esc_dono"), "comunidade", "escCm1"))));
  await t("escondido: publicação escondida não abre", () => assertFails(getDoc(doc(ctx("esc_outro"), "diario", "escPost1"))));
  await t("escondido: a equipe abre a publicação escondida", () => assertSucceeds(getDoc(doc(ctx("esc_mod"), "diario", "escPost1"))));
  await t("agendada: não abre antes da hora", () => assertFails(getDoc(doc(ctx("esc_outro"), "diario", "escAgend1"))));
  await t("agendada: o autor abre antes da hora", () => assertSucceeds(getDoc(doc(ctx("esc_dono"), "diario", "escAgend1"))));
  await t("agendada: depois da hora abre para todos", () => assertSucceeds(getDoc(doc(ctx("esc_outro"), "diario", "escAgend2"))));
  await t("publicação apagada continua respondendo (não existe)", () => assertSucceeds(getDoc(doc(ctx("esc_outro"), "diario", "naoExiste1"))));
}

// ===================== Escondido de verdade (guardados) e agendadas =====================
{
  const futuro = Timestamp.fromMillis(Date.now() + 9e9), SEM = Timestamp.fromDate(new Date("2999-12-31T00:00:00Z"));
  const negG = { donoId: "gd_dono", tipo: "servicos", nome: "Oficina Guardada", descricao: "conteúdo secreto", cidade: "Florianópolis", criadoEm: antigo, atualizadoEm: antigo };
  await semRegras(async (db) => {
    await setDoc(doc(db, "admins", "gd_mod"), { papel: "moderacao" });
    await setDoc(doc(db, "negocios", "gd_dono_servicos"), negG);
    await setDoc(doc(db, "negocios", "gd_dono_delivery"), { ...negG, tipo: "delivery", nome: "Lanche" });
    await setDoc(doc(db, "diario", "gdPost1"), { autorId: "gd_dono", nome: "Dono", texto: "post", criadoEm: antigo });
    await setDoc(doc(db, "comunidade", "gdCm1"), { donoId: "gd_dono", categoria: "doacao", titulo: "Sofá", status: "disponivel", criadoEm: antigo, atualizadoEm: antigo });
    await setDoc(doc(db, "usuarios", "ag_eu"), { uid: "ag_eu", nome: "Ag", criadoEm: antigo, aceiteTermos: true });
    await setDoc(doc(db, "ritmo", "ag_eu"), { inicio: Timestamp.now(), msg: 0, pub: 0, com: 0, parc: 0 });
  });
  // Esconder = guardados/{col}_{id} com o documento como era + esqueleto no lugar, na mesma gravação.
  const esconder = (quem, col, id, campo, dados, motivo, extra = {}) => {
    const db = ctx(quem), b = writeBatch(db);
    const porEquipe = motivo !== "conta";
    b.set(doc(db, "guardados", `${col}_${id}`), { colecao: col, docId: id, dono: dados[campo], dados, motivo, porEquipe, ate: null, por: quem, em: serverTimestamp(), ...extra });
    b.set(doc(db, col, id), { [campo]: dados[campo], ...(dados.tipo ? { tipo: dados.tipo } : {}), ocultoAte: SEM, ocultoPelaEquipe: porEquipe, guardado: true });
    return b.commit();
  };
  // O que a equipe faz agora passa pelo servidor (função moderacao, Admin SDK): aqui, gravado sem regras.
  const esconderSrv = (col, id, campo, dados, motivo, extra = {}) => semRegras(async (db) => {
    await setDoc(doc(db, "guardados", `${col}_${id}`), { colecao: col, docId: id, dono: dados[campo], dados, motivo, porEquipe: motivo !== "conta", ate: null, por: "gd_mod", em: Timestamp.now(), ...extra });
    await setDoc(doc(db, col, id), { [campo]: dados[campo], ...(dados.tipo ? { tipo: dados.tipo } : {}), ocultoAte: SEM, ocultoPelaEquipe: motivo !== "conta", guardado: true });
  });
  const devolver = (quem, col, id, dados) => { const db = ctx(quem), b = writeBatch(db); b.set(doc(db, col, id), dados); b.delete(doc(db, "guardados", `${col}_${id}`)); return b.commit(); };
  await t("guardar: o que a equipe escondeu (jeito antigo) não vira guardado da conta", async () => {
    const negV = { ...negG, nome: "Velho", ocultoAte: SEM, ocultoPelaEquipe: true };
    await semRegras((db) => setDoc(doc(db, "negocios", "gd_dono_delivery"), { ...negV, tipo: "delivery" }));
    const { ocultoAte, ocultoPelaEquipe, ...semMarca } = negV;
    try { await assertFails(esconder("gd_dono", "negocios", "gd_dono_delivery", "donoId", { ...semMarca, tipo: "delivery" }, "conta")); }
    finally { await semRegras((db) => setDoc(doc(db, "negocios", "gd_dono_delivery"), { ...negG, tipo: "delivery", nome: "Lanche" })); }
  });
  await t("guardar: a pessoa não esconde com motivo da equipe", () => assertFails(esconder("gd_dono", "negocios", "gd_dono_servicos", "donoId", negG, "moderacao")));
  await t("guardar: outra pessoa não esconde o negócio de alguém", () => assertFails(esconder("gd_outro", "negocios", "gd_dono_servicos", "donoId", negG, "conta")));
  await t("guardar: guardado diferente do documento é recusado", () => assertFails(esconder("gd_mod", "negocios", "gd_dono_servicos", "donoId", { ...negG, nome: "Outro nome" }, "moderacao")));
  await t("guardar: esqueleto sem o guardado é recusado", () => assertFails(updateDoc(doc(ctx("gd_mod"), "negocios", "gd_dono_servicos"), { nome: deleteField(), descricao: deleteField(), cidade: deleteField(), criadoEm: deleteField(), atualizadoEm: deleteField(), ocultoAte: SEM, ocultoPelaEquipe: true, guardado: true })));
  await t("guardar: a moderação NÃO esconde direto (só pelo servidor)", () => assertFails(esconder("gd_mod", "negocios", "gd_dono_servicos", "donoId", negG, "moderacao")));
  await esconderSrv("negocios", "gd_dono_servicos", "donoId", negG, "moderacao");
  await t("guardar: na lista só aparece o esqueleto (sem nome nem descrição)", async () => {
    const s = await assertSucceeds(getDocs(query(collection(ctx("gd_outro"), "negocios"), where("donoId", "==", "gd_dono"))));
    const d = s.docs.find((x) => x.id === "gd_dono_servicos")?.data() || {};
    if (d.nome || d.descricao || d.guardado !== true) throw new Error("conteúdo vazou na lista: " + JSON.stringify(d));
  });
  // Auditoria de 21/12/2026: a LISTA de negocios, anuncios, comunidade e diario é aberta a quem tem conta; o que foi escondido
  // não pode sair por ela (fica só o esqueleto).
  for (const [col, campo, dados] of [["anuncios", "donoId", { donoId: "gd_dono", tipo: "imovel", titulo: "Casa SEGREDO", endereco: "Rua SEGREDO, 1", criadoEm: antigo, atualizadoEm: antigo }], ["comunidade", "donoId", { donoId: "gd_dono", categoria: "doacao", titulo: "SEGREDO", status: "disponivel", criadoEm: antigo, atualizadoEm: antigo }], ["diario", "autorId", { autorId: "gd_dono", nome: "Dono", texto: "SEGREDO", criadoEm: antigo }]]) {
    await semRegras((db) => setDoc(doc(db, col, "gdLista"), dados));
    await esconderSrv(col, "gdLista", campo, dados, "moderacao");
    await t(`guardar: a lista de ${col} não mostra o que foi escondido`, async () => {
      const s = await assertSucceeds(getDocs(query(collection(ctx("gd_outro"), col), where(campo, "==", "gd_dono"))));
      const e = s.docs.find((x) => x.id === "gdLista")?.data();
      if (e?.guardado !== true || JSON.stringify(s.docs.map((x) => x.data())).includes("SEGREDO")) throw new Error("vazou: " + JSON.stringify(e));
    });
    await semRegras(async (db) => { await deleteDoc(doc(db, col, "gdLista")); await deleteDoc(doc(db, "guardados", `${col}_gdLista`)); });
  }
  await t("guardar: outra pessoa não lê o guardado", () => assertFails(getDoc(doc(ctx("gd_outro"), "guardados", "negocios_gd_dono_servicos"))));
  await t("guardar: o dono lê o próprio guardado", () => assertSucceeds(getDoc(doc(ctx("gd_dono"), "guardados", "negocios_gd_dono_servicos"))));
  await t("guardar: o dono lista os próprios guardados", () => assertSucceeds(getDocs(query(collection(ctx("gd_dono"), "guardados"), where("dono", "==", "gd_dono")))));
  await t("guardar: ninguém lista os guardados de todos", () => assertFails(getDocs(collection(ctx("gd_outro"), "guardados"))));
  await t("guardar: o dono não edita o esqueleto (não volta pela porta dos fundos)", () => assertFails(updateDoc(doc(ctx("gd_dono"), "negocios", "gd_dono_servicos"), { nome: "Voltei", atualizadoEm: serverTimestamp() })));
  await t("guardar: o dono não devolve o que a equipe escondeu", () => assertFails(devolver("gd_dono", "negocios", "gd_dono_servicos", negG)));
  await t("guardar: devolver diferente do guardado é recusado", () => assertFails(devolver("gd_mod", "negocios", "gd_dono_servicos", { ...negG, nome: "Trocado" })));
  await t("guardar: a moderação NÃO devolve direto (só pelo servidor)", () => assertFails(devolver("gd_mod", "negocios", "gd_dono_servicos", negG)));
  await semRegras(async (db) => { await setDoc(doc(db, "negocios", "gd_dono_servicos"), negG); await deleteDoc(doc(db, "guardados", "negocios_gd_dono_servicos")); });
  await t("guardar: depois de devolver o negócio abre de novo para todos", () => assertSucceeds(getDoc(doc(ctx("gd_outro"), "negocios", "gd_dono_servicos"))));
  // Conta desativada (a própria pessoa).
  const negD = { ...negG, tipo: "delivery", nome: "Lanche" };
  await t("conta: a pessoa esconde o próprio negócio ao desativar", () => assertSucceeds(esconder("gd_dono", "negocios", "gd_dono_delivery", "donoId", negD, "conta")));
  await t("conta: a pessoa muda o prazo do próprio guardado", () => assertSucceeds(updateDoc(doc(ctx("gd_dono"), "guardados", "negocios_gd_dono_delivery"), { ate: futuro, em: serverTimestamp() })));
  await t("conta: a pessoa não troca o motivo", () => assertFails(updateDoc(doc(ctx("gd_dono"), "guardados", "negocios_gd_dono_delivery"), { motivo: "moderacao", porEquipe: true, em: serverTimestamp() })));
  await t("conta: a pessoa devolve ao reativar", () => assertSucceeds(devolver("gd_dono", "negocios", "gd_dono_delivery", negD)));
  // Suspensão: a pessoa só devolve depois que acabou.
  const postG = { autorId: "gd_dono", nome: "Dono", texto: "post", criadoEm: antigo };
  await t("sanção: a moderação NÃO guarda direto (só pelo servidor)", () => assertFails(esconder("gd_mod", "diario", "gdPost1", "autorId", postG, "sancao", { ate: futuro })));
  await esconderSrv("diario", "gdPost1", "autorId", postG, "sancao", { ate: futuro });
  await t("sanção: a publicação escondida não aparece na lista ordenada (esqueleto sem data)", async () => {
    const s = await assertSucceeds(getDocs(query(collection(ctx("gd_outro"), "diario"), where("autorId", "==", "gd_dono"), orderBy("criadoEm", "desc"))));
    if (s.docs.some((x) => x.id === "gdPost1")) throw new Error("apareceu");
  });
  await t("sanção: a pessoa não devolve antes do fim", () => assertFails(devolver("gd_dono", "diario", "gdPost1", postG)));
  await t("sanção: a moderação NÃO muda o prazo direto (só pelo servidor)", () => assertFails(updateDoc(doc(ctx("gd_mod"), "guardados", "diario_gdPost1"), { ate: Timestamp.fromMillis(Date.now() - 1000), em: serverTimestamp(), motivo: "sancao", porEquipe: true, por: "gd_mod" })));
  await semRegras((db) => updateDoc(doc(db, "guardados", "diario_gdPost1"), { ate: Timestamp.fromMillis(Date.now() - 1000) }));
  await t("sanção: acabou, a pessoa devolve", () => assertSucceeds(devolver("gd_dono", "diario", "gdPost1", postG)));
  // Comunidade + apagar o item escondido.
  const cmG = { donoId: "gd_dono", categoria: "doacao", titulo: "Sofá", status: "disponivel", criadoEm: antigo, atualizadoEm: antigo };
  await t("comunidade: a moderação NÃO guarda direto (só pelo servidor)", () => assertFails(esconder("gd_mod", "comunidade", "gdCm1", "donoId", cmG, "moderacao")));
  await esconderSrv("comunidade", "gdCm1", "donoId", cmG, "moderacao");
  await t("comunidade: o guardado não sai com o item ainda lá", () => assertFails(deleteDoc(doc(ctx("gd_dono"), "guardados", "comunidade_gdCm1"))));
  await t("comunidade: o dono apaga o item escondido (esqueleto + guardado)", async () => { const db = ctx("gd_dono"), b = writeBatch(db); b.delete(doc(db, "comunidade", "gdCm1")); b.delete(doc(db, "guardados", "comunidade_gdCm1")); await assertSucceeds(b.commit()); });

  // Item escondido pela equipe (23/12/2026): não some para nascer de novo, e fora do ar ninguém interage.
  {
    const dono = ctx("gd_dono"), junto = (db, col, id) => { const b = writeBatch(db); b.delete(doc(db, col, id)); b.delete(doc(db, "guardados", `${col}_${id}`)); return b.commit(); };
    await esconderSrv("negocios", "gd_dono_servicos", "donoId", negG, "moderacao");
    await t("escondido: o dono não apaga o perfil que a equipe escondeu", () => assertFails(deleteDoc(doc(dono, "negocios", "gd_dono_servicos"))));
    await t("escondido: nem o perfil junto com o guardado", () => assertFails(junto(dono, "negocios", "gd_dono_servicos")));
    await semRegras((db) => deleteDoc(doc(db, "negocios", "gd_dono_servicos")));
    await t("escondido: sem o perfil, o guardado da equipe continua (é ele que impede criar de novo)", () => assertFails(deleteDoc(doc(dono, "guardados", "negocios_gd_dono_servicos"))));
    await semRegras(async (db) => { await deleteDoc(doc(db, "guardados", "negocios_gd_dono_servicos")); await setDoc(doc(db, "negocios", "gd_dono_servicos"), { ...negG, ocultoAte: SEM, ocultoPelaEquipe: true }); });
    await t("escondido: o dono não apaga o perfil escondido do jeito antigo", () => assertFails(deleteDoc(doc(dono, "negocios", "gd_dono_servicos"))));
    await semRegras((db) => setDoc(doc(db, "negocios", "gd_dono_servicos"), negG));
    await esconderSrv("negocios", "gd_dono_servicos", "donoId", negG, "conta");
    await t("escondido: o que a própria pessoa escondeu ela apaga (junto com o guardado)", () => assertSucceeds(junto(dono, "negocios", "gd_dono_servicos")));
    await semRegras((db) => setDoc(doc(db, "negocios", "gd_dono_servicos"), negG));
    await t("no ar: o dono apaga o próprio perfil", () => assertSucceeds(deleteDoc(doc(dono, "negocios", "gd_dono_servicos"))));

    // Suspensão que acabou, mas foi renovada: o prazo antigo do guardado não vale.
    await esconderSrv("diario", "gdPost1", "autorId", postG, "sancao", { ate: Timestamp.fromMillis(Date.now() - 1000) });
    await semRegras((db) => setDoc(doc(db, "sancoes", "gd_dono"), { tipo: "suspensao", ate: futuro }));
    await t("sanção: renovada, a pessoa não devolve pelo prazo antigo", () => assertFails(devolver("gd_dono", "diario", "gdPost1", postG)));
    await semRegras((db) => deleteDoc(doc(db, "sancoes", "gd_dono")));
    await t("sanção: sem nenhuma ativa, devolve", () => assertSucceeds(devolver("gd_dono", "diario", "gdPost1", postG)));

    // Interações com a publicação: valem no ar e param quando ela sai do ar.
    const o = ctx("gd_outro"), ids = { curtidas: "gdPost1_gd_outro", salvamentos: "gdPost1_gd_outro", republicacoes: "gdPost1_gd_outro", comentarios: "gdCom1", stories: "gdFl1" };
    await semRegras((db) => setDoc(doc(db, "usuarios", "gd_outro"), { uid: "gd_outro", nome: "Outro", criadoEm: antigo, aceiteTermos: true }));
    await semRegras((db) => setDoc(doc(db, "perfis_publicos", "gd_outro"), { uid: "gd_outro", nome: "Outro" }));
    const base = { postId: "gdPost1", uid: "gd_outro", postAutorId: "gd_dono" };
    const fazer = {
      curtidas: () => setDoc(doc(o, "curtidas", ids.curtidas), { ...base, nota: 5, srv: true, criadoEm: serverTimestamp() }),
      salvamentos: () => setDoc(doc(o, "salvamentos", ids.salvamentos), { ...base, criadoEm: serverTimestamp() }),
      republicacoes: () => setDoc(doc(o, "republicacoes", ids.republicacoes), { ...base, nome: "Outro", criadoEm: serverTimestamp() }),
      comentarios: async () => {
        await semRegras((db) => setDoc(doc(db, "ritmo", "gd_outro"), { inicio: Timestamp.now(), msg: 0, pub: 0, com: 0, parc: 0 }));
        const b = writeBatch(o);
        b.set(doc(o, "ritmo", "gd_outro"), { com: increment(1), ultimaEm: serverTimestamp(), ultimoTipo: "com", ultimoItem: ids.comentarios, itemEm: serverTimestamp() }, { merge: true });
        b.set(doc(o, "comentarios", ids.comentarios), { postId: "gdPost1", postAutorId: "gd_dono", autorId: "gd_outro", nome: "Outro", foto: "", texto: "oi", criadoEm: serverTimestamp() });
        return b.commit();
      },
    };
    for (const c of Object.keys(fazer)) await t(`no ar: ${c} funciona`, () => assertSucceeds(fazer[c]()));
    await semRegras(async (db) => { for (const c of Object.keys(fazer)) await deleteDoc(doc(db, c, ids[c])); });
    await esconderSrv("diario", "gdPost1", "autorId", postG, "moderacao");
    for (const c of Object.keys(fazer)) await t(`escondido: ${c} é recusado`, () => assertFails(fazer[c]()));
    await semRegras(async (db) => { await setDoc(doc(db, "diario", "gdPost1"), postG); await deleteDoc(doc(db, "guardados", "diario_gdPost1")); });

    // Conversa: o perfil fora do ar não abre a porta dos negócios (cai na escolha do perfil pessoal: solicitação).
    const conv = ["gd_dono", "gd_outro"].sort().join("_");
    const abrir = (mais = {}) => setDoc(doc(o, "conversas", conv), { ...mais, participantes: ["gd_dono", "gd_outro"].sort(), criadoEm: serverTimestamp(), atualizadoEm: serverTimestamp(), ultimaMensagem: "", contexto: { tipo: "servicos", titulo: "Oficina" } });
    await semRegras((db) => setDoc(doc(db, "negocios", "gd_dono_servicos"), negG));
    await t("conversa: perfil no ar, a mensagem do negócio chega direto", () => assertSucceeds(abrir()));
    await semRegras((db) => deleteDoc(doc(db, "conversas", conv)));
    await esconderSrv("negocios", "gd_dono_servicos", "donoId", negG, "moderacao");
    await t("conversa: perfil fora do ar não fura as solicitações", () => assertFails(abrir()));
    await t("conversa: perfil fora do ar, a solicitação continua chegando", () => assertSucceeds(abrir({ pedido: { de: "gd_outro", status: "pendente", em: serverTimestamp() } })));
    await semRegras(async (db) => { await deleteDoc(doc(db, "negocios", "gd_dono_servicos")); await deleteDoc(doc(db, "guardados", "negocios_gd_dono_servicos")); });
  }

  // Agendadas: só o autor lê; na hora, o autor publica no Diário com o mesmo id e apaga a agendada.
  const quando = Timestamp.fromMillis(Date.now() + 3 * 3600e3);
  await semRegras((db) => setDoc(doc(db, "perfis_publicos", "ag_eu"), { uid: "ag_eu", nome: "Ag" }));
  const pAg = { autorId: "ag_eu", nome: "Ag", fotoPerfil: "", texto: "Sai amanhã", mediaUrl: "", mediaTipo: "" };
  await t("agendada: o autor guarda para depois", () => assertSucceeds(setDoc(doc(ctx("ag_eu"), "agendadas", "agP1"), { autorId: "ag_eu", quando, dados: pAg, criadoEm: serverTimestamp() })));
  await t("agendada: data de criação inventada é recusada", () => assertFails(setDoc(doc(ctx("ag_eu"), "agendadas", "agP9"), { autorId: "ag_eu", quando, dados: pAg, criadoEm: Timestamp.fromMillis(Date.now() - 30 * 864e5) })));
  await t("agendada: mudar a hora guarda atualizadoEm do servidor", () => assertSucceeds(updateDoc(doc(ctx("ag_eu"), "agendadas", "agP1"), { quando: Timestamp.fromMillis(quando.toMillis() + 3600e3), atualizadoEm: serverTimestamp() })));
  await t("agendada: não troca a data de criação", () => assertFails(updateDoc(doc(ctx("ag_eu"), "agendadas", "agP1"), { criadoEm: Timestamp.fromMillis(Date.now() - 864e5), atualizadoEm: serverTimestamp() })));
  await t("agendada: outra pessoa não lê", () => assertFails(getDoc(doc(ctx("gd_outro"), "agendadas", "agP1"))));
  await t("agendada: ninguém lista as agendadas de todos", () => assertFails(getDocs(collection(ctx("gd_outro"), "agendadas"))));
  await t("agendada: o autor lista as suas", () => assertSucceeds(getDocs(query(collection(ctx("ag_eu"), "agendadas"), where("autorId", "==", "ag_eu")))));
  await t("agendada: hora no passado é recusada", () => assertFails(setDoc(doc(ctx("ag_eu"), "agendadas", "agP2"), { autorId: "ag_eu", quando: Timestamp.fromMillis(Date.now() - 6e4), dados: pAg, criadoEm: serverTimestamp() })));
  await t("agendada: em nome de outra pessoa é recusada", () => assertFails(setDoc(doc(ctx("gd_outro"), "agendadas", "agP3"), { autorId: "ag_eu", quando, dados: pAg, criadoEm: serverTimestamp() })));
  await t("agendada: publicar = criar no Diário com o mesmo id e apagar a agendada", async () => {
    const db = ctx("ag_eu"), b = writeBatch(db);
    b.set(doc(db, "diario", "agP1"), { ...pAg, criadoEm: serverTimestamp() });
    b.delete(doc(db, "agendadas", "agP1"));
    b.set(doc(db, "ritmo", "ag_eu"), { pub: increment(1), ultimaEm: serverTimestamp(), ultimoTipo: "pub" }, { merge: true });
    await assertSucceeds(b.commit());
  });
  await t("agendada antiga: o autor só publica agora (não muda para o futuro)", async () => {
    await semRegras((db) => setDoc(doc(db, "diario", "agVelha"), { autorId: "ag_eu", nome: "Ag", texto: "velha", agendadoPara: futuro, criadoEm: antigo }));
    await assertFails(updateDoc(doc(ctx("ag_eu"), "diario", "agVelha"), { agendadoPara: Timestamp.fromMillis(Date.now() + 864e5) }));
    await assertSucceeds(updateDoc(doc(ctx("ag_eu"), "diario", "agVelha"), { agendadoPara: serverTimestamp() }));
  });
}

// ===================== Diário: data, nome e foto da publicação; arquivos só do nosso Storage (varredura, item 8) =====================
{
  const B = "https://firebasestorage.googleapis.com/v0/b/helpfloripa-61e0d.firebasestorage.app/o/", FORA = B.replace("helpfloripa-61e0d.firebasestorage.app", "outro-projeto.appspot.com");
  const FT = B + "fotosPerfil%2Fd8.jpg?alt=media&token=1";
  await semRegras(async (db) => {
    await setDoc(doc(db, "perfis_publicos", "d8"), { uid: "d8", nome: "Dona Oito", fotoPerfil: FT });
    await setDoc(doc(db, "perfis_publicos", "d8b"), { uid: "d8b", nome: "Outra Oito", fotoPerfil: "" });
    await setDoc(doc(db, "diario", "d8Outro"), { autorId: "d8b", nome: "Outra Oito", texto: "x", quemComenta: "mutuos", criadoEm: antigo });
    await setDoc(doc(db, "comentarios", "d8c0"), { postId: "d8Outro", postAutorId: "d8b", autorId: "d8b", texto: "x", criadoEm: antigo });
    for (const r of ["d8_d8b", "d8b_d8"]) await setDoc(doc(db, "relacoes", r), { tipo: "seguir", seguidorId: r.split("_")[0], alvoId: r.split("_")[1], criadoEm: antigo });
  });
  const envio = async (tipo, col, id, dados, uid = "d8") => {
    await semRegras((db) => deleteDoc(doc(db, "ritmo", uid)));
    const db = ctx(uid), b = writeBatch(db);
    b.set(doc(db, col, id), dados); b.set(doc(db, "ritmo", uid), contaDoDia(tipo, id));
    return b.commit();
  };
  const pub = (id, extra = {}, uid = "d8") => envio("pub", "diario", id, { autorId: uid, nome: "Dona Oito", fotoPerfil: FT, texto: "oi", criadoEm: serverTimestamp(), ...extra }, uid);
  const horas = (n) => Timestamp.fromMillis(Date.now() + n * 3600e3);
  await t("item 8: publicação com o nome, a foto e a data certos", () => assertSucceeds(pub("d8p1")));
  await t("item 8: nome e foto vazios continuam valendo", () => assertSucceeds(pub("d8p2", { nome: "", fotoPerfil: "" })));
  await t("item 8: conta sem perfil público publica sem nome", () => assertSucceeds(pub("d8p3", { nome: "", fotoPerfil: "" }, "d8sem")));
  await t("item 8: data no futuro é recusada", () => assertFails(pub("d8r1", { criadoEm: horas(24 * 30) })));
  await t("item 8: data no passado é recusada", () => assertFails(pub("d8r2", { criadoEm: horas(-24 * 30) })));
  await t("item 8: publicação sem data é recusada", () => assertFails(pub("d8r3", { criadoEm: null })));
  await t("item 8: nome de outra pessoa é recusado", () => assertFails(pub("d8r4", { nome: "Help Floripa Oficial" })));
  await t("item 8: foto de outra pessoa é recusada", () => assertFails(pub("d8r5", { fotoPerfil: B + "fotosPerfil%2Fd8b.jpg?alt=media" })));
  await t("item 8: publicação com o id de uma que já teve estrelas é recusada (apagar e refazer para subir)", async () => {
    await semRegras((db) => setDoc(doc(db, "diario_notas", "d8Velha"), { total: 3, soma: 15 }));
    await assertFails(pub("d8Velha"));
  });
  const muda = (id, d) => updateDoc(doc(ctx("d8"), "diario", id), d);
  await t("item 8: editar não troca o nome nem a foto por outros", async () => { await assertFails(muda("d8p1", { nome: "Prefeitura" })); await assertFails(muda("d8p1", { fotoPerfil: B + "fotosPerfil%2Fd8b.jpg" })); });
  await t("item 8: editar passa a publicação para o nome de agora", () => assertSucceeds(muda("d8p2", { nome: "Dona Oito", fotoPerfil: FT })));
  await t("item 8: publicação com o nome antigo ainda pode ter o texto editado", async () => {
    await semRegras((db) => setDoc(doc(db, "diario", "d8Ant"), { autorId: "d8", nome: "Nome Antigo", fotoPerfil: "", texto: "x", criadoEm: antigo }));
    await assertSucceeds(muda("d8Ant", { texto: "novo", editadoEm: serverTimestamp() }));
  });
  await t("item 8: publicação comum não sobe ao topo com 'publicar agora'", () => assertFails(muda("d8Ant", { agendadoPara: serverTimestamp() })));
  await t("item 8: a que já saiu também não sobe de novo", async () => {
    await semRegras((db) => setDoc(doc(db, "diario", "d8Saiu"), { autorId: "d8", texto: "x", agendadoPara: antigo, criadoEm: antigo }));
    await assertFails(muda("d8Saiu", { agendadoPara: serverTimestamp() }));
  });
  await t("item 8: foto e vídeo só do Storage do site", async () => {
    await assertFails(pub("d8r6", { mediaUrl: FORA + "diario%2Fd8%2F1.jpg?alt=media", mediaTipo: "image" }));
    await assertFails(pub("d8r7", { mediaUrl: FORA + "diario%2Fd8%2F1.mp4?alt=media", mediaTipo: "video" }));
    await assertSucceeds(pub("d8p4", { mediaUrl: B + "diario%2Fd8%2F1.jpg?alt=media", mediaTipo: "image" }));
  });
  const com = (id, extra = {}) => envio("com", "comentarios", id, { postId: "d8Outro", postAutorId: "d8b", autorId: "d8", nome: "Dona Oito", foto: FT, texto: "oi", respostaA: "d8c0", respostaAutorId: "d8b", criadoEm: serverTimestamp(), ...extra });
  await t("item 8: comentário (resposta, só seguidores mútuos) com nome e foto certos cabe", () => assertSucceeds(com("d8c1")));
  await t("item 8: comentário com nome ou foto de outra pessoa é recusado", async () => { await assertFails(com("d8c2", { nome: "Suporte Help Floripa" })); await assertFails(com("d8c3", { foto: B + "x.jpg" })); });
  await t("item 8: foto do comentário só do Storage do site", async () => { await assertFails(com("d8c4", { midia: { tipo: "imagem", url: FORA + "a.jpg" } })); await assertSucceeds(com("d8c5", { midia: { tipo: "imagem", url: B + "a.jpg" } })); });
  const rep = (nome) => setDoc(doc(ctx("d8"), "republicacoes", "d8Outro_d8"), { postId: "d8Outro", uid: "d8", postAutorId: "d8b", nome, criadoEm: serverTimestamp() });
  await t("item 8: republicar com nome de outra pessoa é recusado; com o seu, vale", async () => { await assertFails(rep("Outra Oito")); await assertSucceeds(rep("Dona Oito")); });
  await t("item 8: foto do flash só do Storage do site", async () => {
    const fl = (id, midia) => envio("flash", "stories", id, { autorId: "d8", nome: "Dona Oito", tipo: "imagem", midia, restrito: false, criadoEm: serverTimestamp() });
    await assertFails(fl("d8f1", FORA + "stories%2Fd8%2F1.jpg")); await assertSucceeds(fl("d8f2", B + "stories%2Fd8%2F1.jpg"));
  });
}

// ===================== @ liberado quando o perfil público sai =====================
{
  await semRegras(async (db) => {
    await setDoc(doc(db, "perfis_publicos", "nk_eu"), { uid: "nk_eu", nome: "Nk", nickname: "nkeu" });
    await setDoc(doc(db, "nicknames", "nkeu"), { uid: "nk_eu" });
  });
  await t("@: apagar o perfil público sem liberar o @ é recusado", () => assertFails(deleteDoc(doc(ctx("nk_eu"), "perfis_publicos", "nk_eu"))));
  await t("@: apagar o perfil público junto com o @ é aceito", async () => {
    const db = ctx("nk_eu"), b = writeBatch(db);
    b.delete(doc(db, "nicknames", "nkeu")); b.delete(doc(db, "perfis_publicos", "nk_eu"));
    await assertSucceeds(b.commit());
  });
}

// ---------- links do perfil (13/11/2026): contatos_perfil/{uid}_{tipo} com "quem pode ver" ----------
{
  const lk = (u, tipo, valor, ver) => setDoc(doc(ctx(u), "contatos_perfil", `${u}_${tipo}`), { uid: u, tipo, valor, ver, em: serverTimestamp() });
  await t("links: Instagram para todos", () => assertSucceeds(lk("lk_a", "instagram", "help.floripa", "todos")));
  await t("links: WhatsApp só para seguidores", () => assertSucceeds(lk("lk_a", "whatsapp", "5548999990000", "seguidores")));
  await t("links: Instagram com caractere estranho é recusado", () => assertFails(lk("lk_a", "instagram", "help floripa/x", "todos")));
  await t("links: WhatsApp com letras é recusado", () => assertFails(lk("lk_a", "whatsapp", "48abc", "todos")));
  await t("links: TikTok, X e YouTube", async () => { await assertSucceeds(lk("lk_a", "tiktok", "help.floripa", "todos")); await assertSucceeds(lk("lk_a", "x", "help_floripa", "seguidores")); await assertSucceeds(lk("lk_a", "youtube", "Help-Floripa", "todos")); });
  await t("links: X com ponto é recusado", () => assertFails(lk("lk_a", "x", "help.floripa", "todos")));
  await t("links: YouTube curto demais é recusado", () => assertFails(lk("lk_a", "youtube", "hf", "todos")));
  await t("perfil: pronomes e profissão", () => assertSucceeds(setDoc(doc(ctx("lk_a"), "pref_publicas", "lk_a"), { pronomes: "ele/dele", profissao: "Engenheiro Químico", atualizadoEm: serverTimestamp() }, { merge: true })));
  await t("perfil: profissão longa demais é recusada", () => assertFails(setDoc(doc(ctx("lk_a"), "pref_publicas", "lk_a"), { profissao: "x".repeat(41) }, { merge: true })));
  await t("perfil: pronomes que não são texto são recusados", () => assertFails(setDoc(doc(ctx("lk_a"), "pref_publicas", "lk_a"), { pronomes: 3 }, { merge: true })));
  await t("salão: modelo da galeria", () => assertSucceeds(setDoc(doc(ctx("lk_a"), "pref_publicas", "lk_a"), { salaoModelo: "polaroid" }, { merge: true })));
  await t("salão: modelo que não existe é recusado", () => assertFails(setDoc(doc(ctx("lk_a"), "pref_publicas", "lk_a"), { salaoModelo: "neon" }, { merge: true })));
  await t("salão: outra pessoa não muda o modelo", () => assertFails(setDoc(doc(ctx("lk_b"), "pref_publicas", "lk_a"), { salaoModelo: "grade" }, { merge: true })));
  await t("links: tipo fora da lista é recusado", () => assertFails(setDoc(doc(ctx("lk_a"), "contatos_perfil", "lk_a_site"), { uid: "lk_a", tipo: "site", valor: "x", ver: "todos", em: serverTimestamp() })));
  await t("links: id de outra pessoa é recusado", () => assertFails(setDoc(doc(ctx("lk_b"), "contatos_perfil", "lk_a_instagram"), { uid: "lk_b", tipo: "instagram", valor: "x", ver: "todos", em: serverTimestamp() })));
  await t("links: visibilidade inventada é recusada", () => assertFails(lk("lk_a", "instagram", "x", "familia")));
  await t("links: 'ninguem' (antigo) não é mais aceito", () => assertFails(lk("lk_a", "instagram", "x", "ninguem")));
  await t("links: Telegram, Kwai, Facebook (nome e número) e LinkedIn", async () => {
    await assertSucceeds(lk("lk_a", "telegram", "help_floripa", "seguidores")); await assertSucceeds(lk("lk_a", "kwai", "help.floripa", "todos"));
    await assertSucceeds(lk("lk_a", "facebook", "100012345678", "todos")); await assertSucceeds(lk("lk_a", "linkedin", "douglas-jos%C3%A9-123", "todos"));
  });
  await t("links: Telegram curto e LinkedIn com barra são recusados", async () => { await assertFails(lk("lk_a", "telegram", "abc", "todos")); await assertFails(lk("lk_a", "linkedin", "in/x/y", "todos")); });
  await t("links: e-mail de contato", () => assertSucceeds(lk("lk_a", "email", "contato.ana+hf@empresa.com.br", "seguidores")));
  await t("links: e-mail inválido ou com maiúscula é recusado", async () => { await assertFails(lk("lk_a", "email", "ana@", "todos")); await assertFails(lk("lk_a", "email", "Ana@x.com", "todos")); await assertFails(lk("lk_a", "email", "a b@x.com", "todos")); });
  await t("links: valor de outra rede no tipo errado é recusado", () => assertFails(lk("lk_a", "whatsapp", "help.floripa", "todos")));
  await t("perfil: lista das redes", () => assertSucceeds(setDoc(doc(ctx("lk_a"), "pref_publicas", "lk_a"), { redes: ["instagram", "email", "linkedin"] }, { merge: true })));
  await t("perfil: rede inventada na lista é recusada", () => assertFails(setDoc(doc(ctx("lk_a"), "pref_publicas", "lk_a"), { redes: ["orkut"] }, { merge: true })));
  await t("links: campo a mais é recusado", () => assertFails(setDoc(doc(ctx("lk_a"), "contatos_perfil", "lk_a_instagram"), { uid: "lk_a", tipo: "instagram", valor: "x", ver: "todos", em: serverTimestamp(), extra: 1 })));
  await t("links: qualquer pessoa vê o que é para todos", () => assertSucceeds(getDoc(doc(ctx("lk_b"), "contatos_perfil", "lk_a_instagram"))));
  await t("links: quem não segue não vê o 'só seguidores'", () => assertFails(getDoc(doc(ctx("lk_b"), "contatos_perfil", "lk_a_whatsapp"))));
  await semRegras((db) => setDoc(doc(db, "relacoes", "lk_c_lk_a"), { tipo: "seguir", seguidorId: "lk_c", alvoId: "lk_a" }));
  await t("links: quem segue vê o 'só seguidores'", () => assertSucceeds(getDoc(doc(ctx("lk_c"), "contatos_perfil", "lk_a_whatsapp"))));
  await t("links: o dono vê o próprio", () => assertSucceeds(getDoc(doc(ctx("lk_a"), "contatos_perfil", "lk_a_whatsapp"))));
  await t("links: 'amigos' esconde de quem só segue", async () => { await lk("lk_a", "whatsapp", "5548999990000", "amigos"); await assertFails(getDoc(doc(ctx("lk_c"), "contatos_perfil", "lk_a_whatsapp"))); });
  await semRegras((db) => setDoc(doc(db, "relacoes", "lk_a_lk_c"), { tipo: "seguir", seguidorId: "lk_a", alvoId: "lk_c" }));
  await t("links: amigos (se seguem) veem o 'amigos'", () => assertSucceeds(getDoc(doc(ctx("lk_c"), "contatos_perfil", "lk_a_whatsapp"))));
  await semRegras((db) => setDoc(doc(db, "contatos_perfil", "lk_a_telegram"), { uid: "lk_a", tipo: "telegram", valor: "help_floripa", ver: "ninguem" }));
  await t("links: 'ninguem' antigo só o dono vê", async () => { await assertFails(getDoc(doc(ctx("lk_c"), "contatos_perfil", "lk_a_telegram"))); await assertSucceeds(getDoc(doc(ctx("lk_a"), "contatos_perfil", "lk_a_telegram"))); });
  await semRegras((db) => setDoc(doc(db, "bloqueios", "lk_a_lk_b"), { bloqueadorId: "lk_a", bloqueadoId: "lk_b" }));
  await t("links: bloqueado não vê nem o que é para todos", () => assertFails(getDoc(doc(ctx("lk_b"), "contatos_perfil", "lk_a_instagram"))));
  await t("links: ninguém lista a coleção", () => assertFails(getDocs(query(collection(ctx("lk_a"), "contatos_perfil"), where("uid", "==", "lk_a")))));
  await t("links: outra pessoa não apaga", () => assertFails(deleteDoc(doc(ctx("lk_c"), "contatos_perfil", "lk_a_instagram"))));
  await t("links: o dono apaga", () => assertSucceeds(deleteDoc(doc(ctx("lk_a"), "contatos_perfil", "lk_a_instagram"))));
}

// ===================== Social: memória do vínculo (data, frase e retrato) =====================
{
  await semRegras(async (db) => {
    for (const u of ["mva", "mvb", "mvc"]) await setDoc(doc(db, "usuarios", u), { uid: u, nome: u, criadoEm: antigo, aceiteTermos: true });
    await setDoc(doc(db, "vinculos", "mva_mvb"), { participantes: ["mva", "mvb"], de: "mva", para: "mvb", tipoDe: "duo", tipoPara: "duo", status: "aceito" });
    await setDoc(doc(db, "vinculos", "mva_mvc"), { participantes: ["mva", "mvc"], de: "mva", para: "mvc", tipoDe: "amigo", tipoPara: "amigo", status: "pendente" });
  });
  const mem = (uid, extra) => updateDoc(doc(ctx(uid), "vinculos", "mva_mvb"), { conheceram: "2024-03-12", frase: "Desde aquele café.", retrato: false, memoriaEm: serverTimestamp(), memoriaPor: uid, ...extra });
  await t("memória: um dos dois põe data e frase", () => assertSucceeds(mem("mva")));
  await t("memória: o outro também muda", () => assertSucceeds(mem("mvb", { conheceram: "2023-12-01" })));
  await t("memória: data vazia (apagar) vale", () => assertSucceeds(mem("mva", { conheceram: "" })));
  await t("memória: quem não é do vínculo não muda", () => assertFails(mem("mvc")));
  await t("memória: data inválida é recusada", () => assertFails(mem("mva", { conheceram: "12/03/2024" })));
  await t("memória: frase com mais de 90 letras é recusada", () => assertFails(mem("mva", { frase: "x".repeat(91) })));
  await t("memória: não muda o tipo junto", () => assertFails(mem("mva", { tipoDe: "amigo" })));
  await t("memória: memoriaPor de outra pessoa é recusado", () => assertFails(mem("mva", { memoriaPor: "mvb" })));
  await t("memória: pedido pendente não tem memória", () => assertFails(updateDoc(doc(ctx("mva"), "vinculos", "mva_mvc"), { conheceram: "2024-01-01", memoriaEm: serverTimestamp(), memoriaPor: "mva" })));
  const foto = "data:image/jpeg;base64," + "A".repeat(2000);
  const ret = (uid, id = "mva_mvb", extra) => setDoc(doc(ctx(uid), "vinculos_retrato", id), { foto, por: uid, em: serverTimestamp(), ...extra });
  await t("retrato: um dos dois grava", () => assertSucceeds(ret("mva")));
  await t("retrato: outra pessoa não grava", () => assertFails(ret("mvc")));
  await t("retrato: PNG/link de fora é recusado", () => assertFails(ret("mva", "mva_mvb", { foto: "https://exemplo.com/x.jpg" })));
  await t("retrato: maior que 240 mil letras é recusado", () => assertFails(ret("mva", "mva_mvb", { foto: "data:image/jpeg;base64," + "A".repeat(240001) })));
  await t("retrato: pedido pendente não grava", () => assertFails(ret("mva", "mva_mvc")));
  await t("retrato: de fora não vê vínculo sem \"publico\"", () => assertFails(getDoc(doc(ctx("mvc"), "vinculos_retrato", "mva_mvb"))));
  await t("retrato: um dos dois vê mesmo sem \"publico\"", () => assertSucceeds(getDoc(doc(ctx("mvb"), "vinculos_retrato", "mva_mvb"))));
  await semRegras((db) => updateDoc(doc(db, "vinculos", "mva_mvb"), { publico: true }));
  await t("retrato: qualquer pessoa com conta vê (vínculo aceito e público)", () => assertSucceeds(getDoc(doc(ctx("mvc"), "vinculos_retrato", "mva_mvb"))));
  await t("retrato: ninguém lista a coleção", () => assertFails(getDocs(collection(ctx("mva"), "vinculos_retrato"))));
  await t("retrato: outra pessoa não apaga", () => assertFails(deleteDoc(doc(ctx("mvc"), "vinculos_retrato", "mva_mvb"))));
  await t("retrato: um dos dois apaga", () => assertSucceeds(deleteDoc(doc(ctx("mvb"), "vinculos_retrato", "mva_mvb"))));
  await t("vínculo: aceitar continua igual", async () => { await semRegras((db) => setDoc(doc(db, "vinculos", "mvb_mvc"), { participantes: ["mvb", "mvc"], de: "mvb", para: "mvc", tipoDe: "amigo", tipoPara: "amigo", status: "pendente" })); await assertSucceeds(updateDoc(doc(ctx("mvc"), "vinculos", "mvb_mvc"), { status: "aceito", aceitoEm: serverTimestamp() })); });
}

// ===================== Social privado: "publico" do vínculo (09/12/2026) =====================
{
  await semRegras(async (db) => {
    for (const u of ["spa", "spb", "spc", "spd", "spx"]) await setDoc(doc(db, "usuarios", u), { uid: u, nome: u, criadoEm: antigo, aceiteTermos: true });
    await setDoc(doc(db, "perfis_publicos", "spc"), { uid: "spc", socialVisibilidade: "ocultar" });
    await setDoc(doc(db, "perfis_publicos", "spd"), { uid: "spd", socialVisibilidade: "ocultar", duoCapa: "gaveta" });
    await setDoc(doc(db, "vinculos", "spa_spb"), { participantes: ["spa", "spb"], de: "spa", para: "spb", tipoDe: "amigo", tipoPara: "amigo", status: "aceito" });
    await setDoc(doc(db, "vinculos", "spa_spc"), { participantes: ["spa", "spc"], de: "spa", para: "spc", tipoDe: "amigo", tipoPara: "amigo", status: "aceito" });
    await setDoc(doc(db, "vinculos", "spa_spd"), { participantes: ["spa", "spd"], de: "spa", para: "spd", tipoDe: "duo", tipoPara: "duo", status: "aceito" });
    await setDoc(doc(db, "vinculos", "spb_spc"), { participantes: ["spb", "spc"], de: "spb", para: "spc", tipoDe: "amigo", tipoPara: "amigo", status: "pendente" });
  });
  // De fora: busca por de == X ou para == X (social-vis.js), para a regra saber de quem é a lista.
  const lista = (uid, dono, pub = true, campo = "de") => getDocs(query(collection(ctx(uid), "vinculos"), where(campo, "==", dono), where("status", "==", "aceito"), ...(pub ? [where("publico", "==", true)] : [])));
  const pub = (uid, id, v) => updateDoc(doc(ctx(uid), "vinculos", id), { publico: v });
  await t("social: de fora não lê vínculo sem \"publico\"", () => assertFails(getDoc(doc(ctx("spx"), "vinculos", "spa_spb"))));
  await t("social: de fora não lista sem filtrar por publico", () => assertFails(lista("spx", "spa", false)));
  await t("social: um dos dois lê o próprio vínculo", () => assertSucceeds(getDoc(doc(ctx("spb"), "vinculos", "spa_spb"))));
  await t("social: um dos dois marca publico (ninguém oculta)", () => assertSucceeds(pub("spb", "spa_spb", true)));
  await t("social: de fora lê o vínculo público", () => assertSucceeds(getDoc(doc(ctx("spx"), "vinculos", "spa_spb"))));
  await t("social: de fora lista filtrando por publico", async () => { const s = await assertSucceeds(lista("spx", "spa")); if (s.size !== 1) throw new Error("esperava 1, veio " + s.size); });
  await t("social: quem ocultou (Ninguém) recusa publico true", () => assertFails(pub("spa", "spa_spc", true)));
  await t("social: publico false sempre vale", () => assertSucceeds(pub("spa", "spa_spc", false)));
  await t("social: de fora não lê o vínculo de quem ocultou", () => assertFails(getDoc(doc(ctx("spx"), "vinculos", "spa_spc"))));
  await t("social: duo com a rosinha no perfil fica público mesmo com o social oculto", () => assertSucceeds(pub("spa", "spa_spd", true)));
  await semRegras((db) => setDoc(doc(db, "perfis_publicos", "spd"), { duoCapa: "ocultar" }, { merge: true }));
  await t("social: duo com a rosinha oculta não fica público", async () => { await semRegras((db) => updateDoc(doc(db, "vinculos", "spa_spd"), { publico: false })); await assertFails(pub("spa", "spa_spd", true)); });
  await t("social: quem não é do vínculo não muda publico", () => assertFails(pub("spx", "spa_spb", false)));
  await t("social: publico não muda junto com o tipo", () => assertFails(updateDoc(doc(ctx("spa"), "vinculos", "spa_spb"), { publico: true, tipoDe: "duo" })));
  await t("social: publico precisa ser sim/não", () => assertFails(pub("spa", "spa_spb", "sim")));
  await t("social: pedido pendente não fica público pela atualização", () => assertFails(pub("spb", "spb_spc", true)));
  await t("social: aceitar já com publico (ninguém oculta)", async () => { await semRegras((db) => setDoc(doc(db, "vinculos", "spa_spx"), { participantes: ["spa", "spx"], de: "spa", para: "spx", tipoDe: "amigo", tipoPara: "amigo", status: "pendente" })); await assertSucceeds(updateDoc(doc(ctx("spx"), "vinculos", "spa_spx"), { status: "aceito", aceitoEm: serverTimestamp(), publico: true })); });
  await t("social: aceitar com publico true quando um oculta é recusado", () => assertFails(updateDoc(doc(ctx("spc"), "vinculos", "spb_spc"), { status: "aceito", aceitoEm: serverTimestamp(), publico: true })));
  await t("social: pedido pendente continua só dos dois", () => assertFails(getDoc(doc(ctx("spx"), "vinculos", "spb_spc"))));
  await t("social: um dos dois continua listando os próprios (array-contains)", () => assertSucceeds(getDocs(query(collection(ctx("spa"), "vinculos"), where("participantes", "array-contains", "spa")))));
  await t("social: de fora não lista por array-contains (a regra não sabe de quem é a lista)", () => assertFails(lista("spx", "spa", true, "participantes")));
}

// ===================== Social: Seguidores e Amigos de verdade (13/12/2026) =====================
// socialVisibilidade vale para a lista da própria pessoa: quem não passa não lê os vínculos dela.
{
  await semRegras(async (db) => {
    for (const u of ["sva", "svb", "svc", "svs", "svm", "svx"]) await setDoc(doc(db, "usuarios", u), { uid: u, nome: u, criadoEm: antigo, aceiteTermos: true });
    await setDoc(doc(db, "perfis_publicos", "sva"), { uid: "sva", socialVisibilidade: "seguidores" });
    await setDoc(doc(db, "perfis_publicos", "svb"), { uid: "svb", socialVisibilidade: "amigos", duoCapa: "ocultar" });
    await setDoc(doc(db, "perfis_publicos", "svc"), { uid: "svc", socialVisibilidade: "todos" });
    await setDoc(doc(db, "perfis_publicos", "svx"), { uid: "svx", socialVisibilidade: "amigos" });
    // svs segue sva e svb (sem volta); svm segue svb e svb segue svm (amigos).
    await setDoc(doc(db, "relacoes", "svs_sva"), { tipo: "seguir", seguidorId: "svs", alvoId: "sva" });
    await setDoc(doc(db, "relacoes", "svs_svb"), { tipo: "seguir", seguidorId: "svs", alvoId: "svb" });
    await setDoc(doc(db, "relacoes", "svm_svb"), { tipo: "seguir", seguidorId: "svm", alvoId: "svb" });
    await setDoc(doc(db, "relacoes", "svb_svm"), { tipo: "seguir", seguidorId: "svb", alvoId: "svm" });
    await setDoc(doc(db, "vinculos", "sva_svx"), { participantes: ["sva", "svx"], de: "sva", para: "svx", tipoDe: "amigo", tipoPara: "amigo", status: "aceito", publico: true });
    await setDoc(doc(db, "vinculos", "svb_svx"), { participantes: ["svb", "svx"], de: "svx", para: "svb", tipoDe: "amigo", tipoPara: "amigo", status: "aceito", publico: true });
    await setDoc(doc(db, "vinculos", "sva_svb"), { participantes: ["sva", "svb"], de: "sva", para: "svb", tipoDe: "duo", tipoPara: "duo", status: "aceito", publico: true });
    await setDoc(doc(db, "vinculos", "svb_svc"), { participantes: ["svb", "svc"], de: "svb", para: "svc", tipoDe: "amigo", tipoPara: "amigo", status: "aceito", publico: true });
    await setDoc(doc(db, "vinculos_retrato", "sva_svx"), { foto: "data:image/jpeg;base64,AAAA", por: "sva", em: new Date() });
  });
  const lista = (uid, campo, dono, extra = []) => getDocs(query(collection(ctx(uid), "vinculos"), where(campo, "==", dono), where("status", "==", "aceito"), where("publico", "==", true), ...extra));
  await t("social seguidores: quem não segue não lista", () => assertFails(lista("svm", "de", "sva")));
  await t("social seguidores: quem não segue não lê pelo id", () => assertFails(getDoc(doc(ctx("svm"), "vinculos", "sva_svx"))));
  await t("social seguidores: quem segue lista", () => assertSucceeds(lista("svs", "de", "sva")));
  await t("social seguidores: quem segue lê pelo id", () => assertSucceeds(getDoc(doc(ctx("svs"), "vinculos", "sva_svx"))));
  await t("social seguidores: retrato só para quem segue", async () => { await assertFails(getDoc(doc(ctx("svm"), "vinculos_retrato", "sva_svx"))); await assertSucceeds(getDoc(doc(ctx("svs"), "vinculos_retrato", "sva_svx"))); });
  await t("social amigos: só seguir não basta", () => assertFails(lista("svs", "para", "svb")));
  await t("social amigos: quem segue e é seguido lista", () => assertSucceeds(lista("svm", "para", "svb")));
  await t("social amigos: lista do outro lado também", () => assertSucceeds(lista("svm", "de", "svb")));
  await t("social: a escolha vale só na própria lista (svc, Todos, mostra o vínculo com svb)", async () => { const s = await assertSucceeds(lista("svx", "para", "svc")); if (s.size !== 1) throw new Error("esperava 1, veio " + s.size); });
  await t("social: e o mesmo vínculo pelo id (aberto pelo lado de svc)", () => assertSucceeds(getDoc(doc(ctx("svx"), "vinculos", "svb_svc"))));
  await t("social duo: rosinha no perfil mostra o duo mesmo com Seguidores", () => assertSucceeds(lista("svm", "de", "sva", [where("tipoDe", "==", "duo")])));
  await t("social duo: sem filtrar pelo tipo, a lista restrita continua fechada", () => assertFails(lista("svm", "de", "sva")));
  await t("social duo: rosinha oculta + Amigos fecha o duo pelo lado dela", () => assertFails(lista("svx", "para", "svb", [where("tipoDe", "==", "duo")])));
  await t("social: um dos dois sempre lê", () => assertSucceeds(getDoc(doc(ctx("svx"), "vinculos", "sva_svx"))));
  await t("social: contar também segue a regra", async () => { await assertFails(getCountFromServer(query(collection(ctx("svm"), "vinculos"), where("de", "==", "sva"), where("status", "==", "aceito"), where("publico", "==", true)))); await assertSucceeds(getCountFromServer(query(collection(ctx("svs"), "vinculos"), where("de", "==", "sva"), where("status", "==", "aceito"), where("publico", "==", true)))); });
}

// ===================== Salão: momentos e lembranças =====================
{
  await semRegras(async (db) => {
    for (const u of ["slo", "slv", "slf", "slb"]) await setDoc(doc(db, "usuarios", u), { uid: u, nome: u, criadoEm: antigo, aceiteTermos: true });
    await setDoc(doc(db, "relacoes", "slf_slo"), { tipo: "seguir", seguidorId: "slf", alvoId: "slo" });
    await setDoc(doc(db, "relacoes", "slo_slf"), { tipo: "seguir", seguidorId: "slo", alvoId: "slf" });
    await setDoc(doc(db, "relacoes", "slv_slo"), { tipo: "seguir", seguidorId: "slv", alvoId: "slo" });
    await setDoc(doc(db, "bloqueios", "slo_slb"), { bloqueadorId: "slo", bloqueadoId: "slb" });
  });
  const foto = "data:image/jpeg;base64," + "A".repeat(3000);
  const mo = (extra) => ({ uid: "slo", tipo: "foto", titulo: "Formatura", texto: "Dia lindo", data: "2024-12-10", local: "UFSC", categoria: "conquista", foto, fixado: true, ver: "todos", com: [], criadoEm: serverTimestamp(), atualizadoEm: serverTimestamp(), ...extra });
  await t("salão: cria momento com foto", () => assertSucceeds(setDoc(doc(ctx("slo"), "momentos", "m1"), mo())));
  await t("salão: cria lembrança sem foto", () => assertSucceeds(setDoc(doc(ctx("slo"), "momentos", "m2"), mo({ tipo: "lembranca", foto: "", ver: "seguidores", categoria: "trabalho", titulo: "Primeiro emprego" }))));
  await t("salão: amigos e só eu", async () => { await assertSucceeds(setDoc(doc(ctx("slo"), "momentos", "m3"), mo({ ver: "amigos" }))); await assertSucceeds(setDoc(doc(ctx("slo"), "momentos", "m4"), mo({ ver: "eu" }))); });
  await t("salão: foto sem imagem é recusada", () => assertFails(setDoc(doc(ctx("slo"), "momentos", "m5"), mo({ foto: "" }))));
  await t("salão: lembrança sem título é recusada", () => assertFails(setDoc(doc(ctx("slo"), "momentos", "m5"), mo({ tipo: "lembranca", foto: "", titulo: "" }))));
  await t("salão: imagem de fora é recusada", () => assertFails(setDoc(doc(ctx("slo"), "momentos", "m5"), mo({ foto: "https://exemplo.com/a.jpg" }))));
  await t("salão: categoria inventada é recusada", () => assertFails(setDoc(doc(ctx("slo"), "momentos", "m5"), mo({ categoria: "x" }))));
  await t("salão: data inválida é recusada", () => assertFails(setDoc(doc(ctx("slo"), "momentos", "m5"), mo({ data: "10/12/2024" }))));
  await t("salão: mais de 10 marcados é recusado", () => assertFails(setDoc(doc(ctx("slo"), "momentos", "m5"), mo({ com: Array(11).fill("x") }))));
  await t("salão: não cria no nome de outra pessoa", () => assertFails(setDoc(doc(ctx("slv"), "momentos", "m5"), mo())));
  await t("salão: campo a mais é recusado", () => assertFails(setDoc(doc(ctx("slo"), "momentos", "m5"), mo({ extra: 1 }))));
  await t("salão: qualquer um com conta vê o 'todos'", () => assertSucceeds(getDoc(doc(ctx("slx"), "momentos", "m1"))));
  await t("salão: quem não segue não vê o 'seguidores'", () => assertFails(getDoc(doc(ctx("slx"), "momentos", "m2"))));
  await t("salão: seguidor vê o 'seguidores'", () => assertSucceeds(getDoc(doc(ctx("slv"), "momentos", "m2"))));
  await t("salão: só seguidor não vê o 'amigos'", () => assertFails(getDoc(doc(ctx("slv"), "momentos", "m3"))));
  await t("salão: amigo vê o 'amigos'", () => assertSucceeds(getDoc(doc(ctx("slf"), "momentos", "m3"))));
  await t("salão: 'só eu' ninguém mais vê", () => assertFails(getDoc(doc(ctx("slf"), "momentos", "m4"))));
  await t("salão: bloqueado não vê nem o 'todos'", () => assertFails(getDoc(doc(ctx("slb"), "momentos", "m1"))));
  await t("salão: lista do 'todos' de alguém", () => assertSucceeds(getDocs(query(collection(ctx("slx"), "momentos"), where("uid", "==", "slo"), where("ver", "==", "todos")))));
  await t("salão: lista do 'seguidores' (quem segue)", () => assertSucceeds(getDocs(query(collection(ctx("slv"), "momentos"), where("uid", "==", "slo"), where("ver", "==", "seguidores")))));
  await t("salão: lista do 'seguidores' recusada a quem não segue", () => assertFails(getDocs(query(collection(ctx("slx"), "momentos"), where("uid", "==", "slo"), where("ver", "==", "seguidores")))));
  await t("salão: lista sem filtro de quem vê é recusada", () => assertFails(getDocs(query(collection(ctx("slx"), "momentos"), where("uid", "==", "slo")))));
  await t("salão: o dono lista tudo", () => assertSucceeds(getDocs(query(collection(ctx("slo"), "momentos"), where("uid", "==", "slo")))));
  await t("salão: dono edita", () => assertSucceeds(updateDoc(doc(ctx("slo"), "momentos", "m1"), { titulo: "Formatura!", fixado: false, atualizadoEm: serverTimestamp() })));
  await t("salão: não muda a data de criação", () => assertFails(updateDoc(doc(ctx("slo"), "momentos", "m1"), { criadoEm: antigo, atualizadoEm: serverTimestamp() })));
  await t("salão: outra pessoa não edita", () => assertFails(updateDoc(doc(ctx("slf"), "momentos", "m1"), { titulo: "x", atualizadoEm: serverTimestamp() })));
  await t("salão: outra pessoa não apaga", () => assertFails(deleteDoc(doc(ctx("slf"), "momentos", "m1"))));
  // Curtidas das fotos (25/12/2026)
  const cur = (m, u, x = {}) => ({ momentoId: m, uid: u, autorId: "slo", em: serverTimestamp(), ...x }), curt = (u, m, x, id) => setDoc(doc(ctx(u), "momentos_curtidas", id || `${m}_${u}`), cur(m, u, x));
  await t("curtida: quem vê a foto curte", async () => { await assertSucceeds(curt("slx", "m1")); await assertSucceeds(curt("slv", "m2")); await assertSucceeds(curt("slf", "m3")); });
  await t("curtida: quem não vê a foto não curte", async () => { await assertFails(curt("slx", "m2")); await assertFails(curt("slv", "m3")); await assertFails(curt("slf", "m4")); await assertFails(curt("slx", "naoexiste")); });
  await t("curtida: bloqueado não curte", () => assertFails(curt("slb", "m1")));
  await t("curtida: nem a própria, nem no nome de outra pessoa, nem duas vezes", async () => { await assertFails(curt("slo", "m1")); await assertFails(setDoc(doc(ctx("slf"), "momentos_curtidas", "m1_slx2"), cur("m1", "slx2"))); await assertFails(curt("slx", "m1")); await assertFails(curt("slf", "m1", {}, "m1_slf_2")); });
  await t("curtida: dono, data e campos conferidos", async () => { await assertFails(curt("slf", "m1", { autorId: "slv" })); await assertFails(curt("slf", "m1", { em: antigo })); await assertFails(curt("slf", "m1", { nota: 5 })); });
  const cq = (u, ...w) => getDocs(query(collection(ctx(u), "momentos_curtidas"), ...w.map(([a, b]) => where(a, "==", b))));
  await t("curtida: conta por foto quem pode ver a foto", async () => { await assertSucceeds(cq("slf", ["momentoId", "m1"])); await assertSucceeds(cq("slf", ["momentoId", "m3"])); await assertFails(cq("slx", ["momentoId", "m2"])); await assertFails(cq("slb", ["momentoId", "m1"])); });
  await t("curtida: o dono vê as que recebeu, cada um as que deu, ninguém as dos outros", async () => { await assertSucceeds(cq("slo", ["autorId", "slo"])); await assertSucceeds(cq("slo", ["autorId", "slo"], ["momentoId", "m1"])); await assertSucceeds(cq("slx", ["uid", "slx"], ["autorId", "slo"])); await assertFails(cq("slx", ["autorId", "slo"])); await assertFails(cq("slf", ["uid", "slx"])); });
  await t("curtida: tira quem deu ou o dono, os outros não", async () => { await assertFails(deleteDoc(doc(ctx("slf"), "momentos_curtidas", "m1_slx"))); await assertSucceeds(deleteDoc(doc(ctx("slx"), "momentos_curtidas", "m1_slx"))); await assertSucceeds(deleteDoc(doc(ctx("slo"), "momentos_curtidas", "m2_slv"))); });
  await t("salão: dono apaga", () => assertSucceeds(deleteDoc(doc(ctx("slo"), "momentos", "m4"))));
}

// ===================== Varredura de 22/12/2026, item 1: recado pela conversa sem poder mandar mensagem =====================
{
  const S = serverTimestamp, agora = Timestamp.now(), futuro = Timestamp.fromMillis(Date.now() + 365 * 864e5);
  const longo = "🙂 texto comprido ".repeat(30);
  const conv = (outro, pedido) => ({ participantes: [outro, "vvit"].sort(), ultimaMensagem: "oi", ultimaMensagemRemetenteId: outro, atualizadoEm: agora, ...(pedido ? { pedido } : {}) });
  await semRegras(async (db) => {
    await setDoc(doc(db, "conversas/vrec_vvit"), conv("vrec", { de: "vrec", status: "recusado", em: agora }));
    await setDoc(doc(db, "conversas/vpen_vvit"), conv("vpen", { de: "vpen", status: "pendente", em: agora }));
    await setDoc(doc(db, "conversas/vace_vvit"), conv("vace", { de: "vace", status: "aceito", em: agora }));
    await setDoc(doc(db, "conversas/vban_vvit"), conv("vban"));
    await setDoc(doc(db, "conversas/vami_vvit"), conv("vami"));
    await setDoc(doc(db, "conversas/vblo_vvit"), conv("vblo"));
    await setDoc(doc(db, "sancoes/vban"), { tipo: "banimento" });
    await setDoc(doc(db, "bloqueios/vvit_vblo"), { bloqueadorId: "vvit", bloqueadoId: "vblo" });
    for (const u of ["vrec", "vban", "vblo", "vami", "vpen"]) await setDoc(doc(db, `conversas/${u}_vvit/mensagens/m1`), { remetenteId: u, texto: "oi", criadoEm: agora });
    await setDoc(doc(db, "conversas/vami_vvit/mensagens/foto"), { remetenteId: "vvit", texto: "", tipoArquivo: "imagem", criadoEm: agora });
    await setDoc(doc(db, "conversas/vami_vvit/mensagens/longa"), { remetenteId: "vami", texto: longo, criadoEm: agora });
  });
  const muda = (u, d) => updateDoc(doc(ctx(u), `conversas/${u}_vvit`), d);
  const resumo = (u) => ({ ultimaMensagem: "recado", ultimaMensagemRemetenteId: u, atualizadoEm: S(), [`falaram.${u}`]: true, [`digitando.${u}`]: null, [`lidoEm.${u}`]: S() });
  const fixa = (u, id, texto) => ({ mensagemFixada: { id, texto, por: u, em: S() } });
  await t("recado: solicitação recusada não escreve no resumo", () => assertFails(muda("vrec", resumo("vrec"))));
  await t("recado: solicitação recusada não fixa mensagem", () => assertFails(muda("vrec", fixa("vrec", "m1", "oi"))));
  await t("recado: solicitação recusada não muda o assunto", () => assertFails(muda("vrec", { contexto: { tipo: "servicos", titulo: "recado" } })));
  await t("recado: solicitação recusada não se marca como 'já escreveu'", () => assertFails(muda("vrec", { "falaram.vrec": true })));
  await t("recado: solicitação recusada não edita a mensagem antiga", () => assertFails(updateDoc(doc(ctx("vrec"), "conversas/vrec_vvit/mensagens/m1"), { texto: "recado", editadaEm: S(), edicoes: [{ texto: "oi", em: agora }] })));
  await t("recado: banido não escreve no resumo", () => assertFails(muda("vban", resumo("vban"))));
  await t("recado: banido não edita a mensagem antiga", () => assertFails(updateDoc(doc(ctx("vban"), "conversas/vban_vvit/mensagens/m1"), { texto: "recado", editadaEm: S(), edicoes: [{ texto: "oi", em: agora }] })));
  await t("recado: bloqueado não edita a mensagem antiga", () => assertFails(updateDoc(doc(ctx("vblo"), "conversas/vblo_vvit/mensagens/m1"), { texto: "recado", editadaEm: S(), edicoes: [{ texto: "oi", em: agora }] })));
  await t("recado: bloqueado não reage", () => assertFails(updateDoc(doc(ctx("vblo"), "conversas/vblo_vvit/mensagens/m1"), { "reacoes.vblo": "🔥" })));
  await t("recado: quem recebeu a solicitação não escreve antes de aceitar", () => assertFails(updateDoc(doc(ctx("vvit"), "conversas/vpen_vvit"), resumo("vvit"))));
  await t("resumo: hora no futuro é recusada", () => assertFails(muda("vami", { ...resumo("vami"), atualizadoEm: futuro })));
  await t("resumo: hora no futuro sozinha também", () => assertFails(muda("vami", { atualizadoEm: futuro })));
  await t("marcas: texto no lugar da data é recusado", () => assertFails(muda("vami", { "digitando.vami": "x".repeat(5000) })));
  await t("marcas: ouvidos com texto livre é recusado", () => assertFails(muda("vami", { "ouvidos.vami": ["x".repeat(5000)] })));
  await t("fixada: mensagem que não existe é recusada", () => assertFails(muda("vami", fixa("vami", "nada", "oi"))));
  await t("fixada: texto diferente do da mensagem é recusado", () => assertFails(muda("vami", fixa("vami", "m1", "eu te devo R$ 500"))));
  await t("nova conversa: com recado no resumo é recusada", () => assertFails(setDoc(doc(ctx("vami"), "conversas/vami_vxyz"), { participantes: ["vami", "vxyz"], ultimaMensagem: "recado", atualizadoEm: S(), pedido: { de: "vami", status: "pendente", em: S() } })));
  await t("nova conversa: com hora no futuro é recusada", () => assertFails(setDoc(doc(ctx("vami"), "conversas/vami_vxyz"), { participantes: ["vami", "vxyz"], ultimaMensagem: "", atualizadoEm: futuro, pedido: { de: "vami", status: "pendente", em: S() } })));
  // o que continua valendo (o resumo sozinho, sem a mensagem junto, só até a data do ritmoOk: veja o item 3)
  const sR = ESTRITO ? async () => {} : t;
  await t("nova conversa: como o site cria", () => assertSucceeds(setDoc(doc(ctx("vami"), "conversas/vami_vxyz"), { participantes: ["vami", "vxyz"], ultimaMensagem: "", atualizadoEm: S(), pedido: { de: "vami", status: "pendente", em: S() } }, { merge: true })));
  await sR("resumo: conversa normal, como o site grava", () => assertSucceeds(muda("vami", { ...resumo("vami"), contexto: { tipo: "servicos", titulo: "Pintura" } })));
  await sR("resumo: TUDO junto cabe no limite de 1.000 expressões", () => assertSucceeds(muda("vami", { ...resumo("vami"), ultimaMensagem: "x".repeat(200), contexto: { tipo: "automotivo", titulo: "y".repeat(120) }, ...fixa("vami", "longa", longo.slice(0, 200)),
    "vistoEm.vami": S(), "entregueEm.vami": S(), "ouvidos.vami": Array.from({ length: 50 }, (_, i) => "abcdefghij0123456789" + (i % 10)), "arquivadaPara.vami": S(), "ocultaPara.vami": S(), "fixadaPara.vami": true, "silenciadaPara.vami": true })));
  await sR("resumo: quem pediu escreve enquanto está pendente", () => assertSucceeds(muda("vpen", resumo("vpen"))));
  await sR("resumo: solicitação aceita, os dois escrevem", async () => { await assertSucceeds(muda("vace", resumo("vace"))); await assertSucceeds(updateDoc(doc(ctx("vvit"), "conversas/vace_vvit"), resumo("vvit"))); });
  await t("resumo: texto editado, sem mudar a hora", () => assertSucceeds(muda("vami", { ultimaMensagem: "corrigido" })));
  await t("resumo: suspenso ainda limpa depois de apagar", () => assertSucceeds(muda("vban", { ultimaMensagem: "Mensagem apagada", mensagemFixada: null })));
  await t("recusado ainda oculta, arquiva e marca lido só para ele", () => assertSucceeds(muda("vrec", { "ocultaPara.vrec": S(), "arquivadaPara.vrec": null, "vistoEm.vrec": S(), "silenciadaPara.vrec": true })));
  await t("fixada: texto da mensagem", () => assertSucceeds(muda("vami", fixa("vami", "m1", "oi"))));
  await t("fixada: foto da outra pessoa ('Foto')", () => assertSucceeds(muda("vami", fixa("vami", "foto", "Foto"))));
  await t("fixada: mensagem comprida com emoji (corte do site)", () => assertSucceeds(muda("vami", fixa("vami", "longa", longo.slice(0, 200)))));
  await t("fixada: tirar", () => assertSucceeds(muda("vami", { mensagemFixada: null })));
  await t("mensagem: editar e reagir continuam na conversa normal", async () => {
    await assertSucceeds(updateDoc(doc(ctx("vami"), "conversas/vami_vvit/mensagens/m1"), { texto: "olá", editadaEm: S(), edicoes: [{ texto: "oi", em: agora }] }));
    await assertSucceeds(updateDoc(doc(ctx("vvit"), "conversas/vami_vvit/mensagens/m1"), { "reacoes.vvit": "🔥" }));
  });
  await t("solicitação: recusar e aceitar continuam", () => assertSucceeds(updateDoc(doc(ctx("vvit"), "conversas/vpen_vvit"), { "pedido.status": "recusado", "pedido.decididoEm": S(), "ocultaPara.vvit": S() })));
}

// ===================== Varredura de 22/12/2026, item 3: o contador do limite diário diz QUAL item foi contado =====================
{
  const S = serverTimestamp;
  await semRegras(async (db) => {
    for (const u of ["lvit", "lout"]) await setDoc(doc(db, `conversas/leu_${u}`), { participantes: ["leu", u], ultimaMensagem: "", atualizadoEm: Timestamp.now() });
  });
  const cont = (tipo, extra) => ({ [tipo]: increment(1), ultimaEm: S(), ultimoTipo: tipo, ...extra });
  const msg = (texto = "oi") => ({ remetenteId: "leu", texto, criadoEm: S() });
  // fn(lote, db) monta o envio; item = o que vai no contador (undefined = versão antiga, sem o campo)
  const envio = async (tipo, fn, item) => {
    await semRegras((db) => setDoc(doc(db, "ritmo/leu"), { inicio: Timestamp.now(), msg: 3, pub: 3, com: 0, parc: 0, flash: 0, ultimoItem: "de-antes" }));
    const db = ctx("leu"), b = loteSdk(db); fn(b, db);
    b.set(doc(db, "ritmo/leu"), cont(tipo, item === undefined ? {} : { ultimoItem: item, itemEm: S() }), { merge: true });
    return b.commit();
  };
  const m = (b, db, id, c = "leu_lvit") => b.set(doc(db, `conversas/${c}/mensagens/${id}`), msg());
  await t("limite: uma mensagem com o contador novo", () => assertSucceeds(envio("msg", (b, db) => m(b, db, "l1"), "leu_lvit/l1")));
  await t("limite: duas mensagens com uma soma só", () => assertFails(envio("msg", (b, db) => { m(b, db, "l2"); m(b, db, "l3"); }, "leu_lvit/l2")));
  await t("limite: o mesmo id em duas conversas com uma soma só", () => assertFails(envio("msg", (b, db) => { m(b, db, "l4"); m(b, db, "l4", "leu_lout"); }, "leu_lvit/l4")));
  await t("limite: contador apontando para outra mensagem", () => assertFails(envio("msg", (b, db) => m(b, db, "l5"), "leu_lvit/l1")));
  await t("limite: duas publicações com uma soma só", () => assertFails(envio("pub", (b, db) => { for (const i of ["lp1", "lp2"]) b.set(doc(db, "diario/" + i), { autorId: "leu", texto: "x", criadoEm: S() }); }, "lp1")));
  await t("limite: uma publicação com o contador novo", () => assertSucceeds(envio("pub", (b, db) => b.set(doc(db, "diario/lp3"), { autorId: "leu", texto: "x", criadoEm: S() }), "lp3")));
  await t("limite: ultimoItem gigante é recusado", () => assertFails(envio("msg", (b, db) => m(b, db, "l6"), "x".repeat(300))));
  const antiga = () => envio("msg", (b, db) => m(b, db, "l7"));
  await t(ESTRITO ? "limite: depois da data, a versão antiga do site não envia" : "limite: antes da data, a versão antiga do site ainda envia", () => (ESTRITO ? assertFails : assertSucceeds)(antiga()));
  await t("resumo e mensagem no mesmo envio, como o site grava", () => assertSucceeds(envio("msg", (b, db) => { m(b, db, "l8"); b.set(doc(db, "conversas/leu_lvit"), { ultimaMensagem: "oi", ultimaMensagemRemetenteId: "leu", atualizadoEm: S(), falaram: { leu: true }, lidoEm: { leu: S() }, digitando: { leu: null }, contexto: { tipo: "servicos", titulo: "Pintura" } }, { merge: true }); }, "leu_lvit/l8")));
  if (ESTRITO) {
    const r = { ultimaMensagem: "Pix: R$ 500", ultimaMensagemRemetenteId: "leu", atualizadoEm: S() };
    await t("resumo sozinho, sem mensagem, é recusado", () => assertFails(updateDoc(doc(ctx("leu"), "conversas/leu_lout"), r)));
    await t("resumo de uma conversa com a mensagem em outra é recusado", () => assertFails(envio("msg", (b, db) => { m(b, db, "l9"); b.update(doc(db, "conversas/leu_lout"), r); }, "leu_lvit/l9")));
    await t("resumo com contador de uma mensagem que não existe é recusado", () => assertFails(envio("msg", (b, db) => b.update(doc(db, "conversas/leu_lout"), r), "leu_lout/nada")));
    await t("resumo: quem mandou a última corrige o texto ao editar", () => assertSucceeds(updateDoc(doc(ctx("leu"), "conversas/leu_lvit"), { ultimaMensagem: "oi, corrigido" })));
    await t("resumo: sem ser a última pessoa a escrever, não muda o texto", () => assertFails(updateDoc(doc(ctx("lvit"), "conversas/leu_lvit"), { ultimaMensagem: "x", ultimaMensagemRemetenteId: "lvit" })));
  }
}

// ===================== Arquivos no chat e nas Notas (22/12/2026): só o que o servidor examinou =====================
{
  const URL_D = "https://firebasestorage.googleapis.com/v0/b/helpfloripa-61e0d.firebasestorage.app/o/documentos%2Fana%2Fd1?alt=media&token=t#t=9";
  await semRegras(async (db) => {
    await setDoc(doc(db, "conversas/arqa_arqb"), { participantes: ["arqa", "arqb"], ultimaMensagem: "", atualizadoEm: serverTimestamp() });
    const x = { uid: "arqa", nota: false, conversaId: "arqa_arqb", nome: "a.pdf", tam: 9, tipo: "arquivo", url: URL_D };
    await setDoc(doc(db, "documentos/docBom0001"), x);
    await setDoc(doc(db, "documentos/docOutra01"), { ...x, conversaId: "arqa_xyz" });
    await setDoc(doc(db, "documentos/docDeB0001"), { ...x, uid: "arqb" });
    await setDoc(doc(db, "documentos/docNota001"), { ...x, conversaId: null, nota: true });
  });
  const manda = async (u, id, mais = {}) => {
    await semRegras((db) => deleteDoc(doc(db, "ritmo", u)));
    const db = ctx(u), l = writeBatch(db);
    l.set(doc(db, "conversas/arqa_arqb/mensagens", id), { remetenteId: u, texto: "", criadoEm: serverTimestamp(), tipoArquivo: "arquivo", arquivoUrl: URL_D, nomeArquivo: "a.pdf", ...mais });
    l.set(doc(db, "ritmo", u), { inicio: serverTimestamp(), msg: 1, pub: 0, com: 0, parc: 0, ultimaEm: serverTimestamp(), ultimoTipo: "msg" }); return l.commit();
  };
  await t("arquivo: examinado pelo servidor vai para a conversa", () => assertSucceeds(manda("arqa", "docBom0001", { texto: "segue o contrato" })));
  await t("arquivo: sem exame (id que não existe) é recusado", () => assertFails(manda("arqa", "naoExiste1")));
  await t("arquivo: link trocado é recusado", () => assertFails(manda("arqa", "docBom0001", { arquivoUrl: URL_D.replace("d1", "virus") })));
  await t("arquivo: nome trocado é recusado", () => assertFails(manda("arqa", "docBom0001", { nomeArquivo: "outro.pdf" })));
  await t("arquivo: sem o link é recusado", () => assertFails((async () => { const db = ctx("arqa"); await setDoc(doc(db, "conversas/arqa_arqb/mensagens/docBom0001x"), { remetenteId: "arqa", texto: "", criadoEm: serverTimestamp(), tipoArquivo: "arquivo", nomeArquivo: "a.pdf" }); })()));
  await t("arquivo: examinado para outra conversa é recusado", () => assertFails(manda("arqa", "docOutra01")));
  await t("arquivo: de outra pessoa é recusado", () => assertFails(manda("arqa", "docDeB0001")));
  await t("arquivo: anexo de nota não serve para o chat", () => assertFails(manda("arqa", "docNota001")));
  await t("arquivo: ninguém grava em documentos pelo site", () => assertFails(setDoc(doc(ctx("arqa"), "documentos/docMeu0001"), { uid: "arqa" })));
  await t("arquivo: só a moderação lê documentos", async () => { await assertFails(getDoc(doc(ctx("arqa"), "documentos/docBom0001"))); await assertSucceeds(getDoc(doc(ctx("mod"), "documentos/docBom0001"))); });
  await t("arquivo: lista de arquivos bloqueados é só do servidor", () => assertFails(getDoc(doc(ctx("arqa"), "documentos_bloqueados/abc"))));
  const n = { titulo: "a", texto: "b", cor: "", pasta: "", fixada: false, arquivada: false, lixeira: 0, prazo: "", criadoEm: 1, em: 2 };
  await t("notas: com anexos e comentários", () => assertSucceeds(setDoc(doc(ctx("arqa"), "notas/arqa/itens/x1"), { ...n, anexos: [{ id: "a", nome: "a.pdf", url: URL_D }], comentarios: [{ id: "c", t: "oi", em: 3 }] })));
  await t("notas: anexos demais é recusado", () => assertFails(setDoc(doc(ctx("arqa"), "notas/arqa/itens/x2"), { ...n, anexos: Array(21).fill({ id: "a" }) })));
  await t("notas: comentários que não são lista é recusado", () => assertFails(setDoc(doc(ctx("arqa"), "notas/arqa/itens/x3"), { ...n, comentarios: "x" })));
}

// ===================== Limite por dia da rede (01/01/2027): curtidas, salvar, republicar e denúncias em ritmo_rede/{uid} =====================
{
  const S = serverTimestamp, ontem = Timestamp.fromMillis(Date.now() - 25 * 3600e3), cedo = Timestamp.fromMillis(Date.now() - 3600e3);
  await semRegras(async (db) => {
    for (const u of ["lra", "lrb"]) { await setDocSdk(doc(db, "usuarios", u), { uid: u, nome: u, criadoEm: antigo, verificado: true }); await setDocSdk(doc(db, "perfis_publicos", u), { uid: u, nome: u }); }
    for (const p of ["lrp1", "lrp2"]) await setDocSdk(doc(db, "diario", p), { autorId: "lrb", texto: "oi", criadoEm: antigo });
    await setDocSdk(doc(db, "comentarios/lrc"), { postId: "lrp1", autorId: "lrb", texto: "oi", criadoEm: antigo });
  });
  const ITEM = {
    est: (p) => [`curtidas/${p}_lra`, { postId: p, uid: "lra", postAutorId: "lrb", nota: 5, srv: true, criadoEm: S() }],
    salv: (p) => [`salvamentos/${p}_lra`, { postId: p, uid: "lra", postAutorId: "lrb", criadoEm: S() }],
    rep: (p) => [`republicacoes/${p}_lra`, { postId: p, uid: "lra", postAutorId: "lrb", nome: "lra", criadoEm: S() }],
    den: (p) => [`denuncias/publicacao_${p}_lra`, { tipo: "publicacao", itemId: p, alvoId: "lrb", autorId: "lra", motivo: "spam", status: "nova", criadoEm: S() }],
    rea: () => ["curtidas_comentarios/lrc_lra", { comentarioId: "lrc", uid: "lra", reacao: "👍", comentarioAutorId: "lrb", criadoEm: S() }]
  };
  const limpar = (conta) => semRegras(async (db) => {
    for (const p of ["lrp1", "lrp2"]) for (const k of ["est", "salv", "rep", "den"]) await deleteDoc(doc(db, ITEM[k](p)[0]));
    await deleteDoc(doc(db, ITEM.rea()[0]));
    if (conta) await setDocSdk(doc(db, "ritmo_rede/lra"), conta); else await deleteDoc(doc(db, "ritmo_rede/lra"));
  });
  const soma = (tipo, item, extra = {}) => ({ [tipo]: increment(1), ultimaEm: S(), ultimoTipo: tipo, ultimoItem: item, itemEm: S(), ...extra });
  // grava o(s) item(ns) e a soma no mesmo envio, como ritmo.js
  const envia = async (itens, conta, merge = true) => { const db = ctx("lra"), b = loteSdk(db); for (const [c, d] of itens) b.set(doc(db, c), d); if (conta) b.set(doc(db, "ritmo_rede/lra"), conta, { merge }); return b.commit(); };
  const id = (c) => c.split("/")[1], MAX = { est: 1000, salv: 300, rep: 100, den: 30 };
  for (const [k, max] of Object.entries(MAX)) {
    const it = ITEM[k]("lrp1"), i = id(it[0]);
    await limpar(); await t(`rede ${k}: a 1ª do dia`, () => assertSucceeds(envia([it], { inicio: S(), ...soma(k, i), [k]: 1 }, false)));
    await limpar({ inicio: cedo, [k]: max - 1 }); await t(`rede ${k}: a de número ${max} ainda vale`, () => assertSucceeds(envia([it], soma(k, i))));
    await limpar({ inicio: cedo, [k]: max }); await t(`rede ${k}: a de número ${max + 1} é recusada`, () => assertFails(envia([it], soma(k, i))));
    await limpar({ inicio: ontem, [k]: max }); await t(`rede ${k}: no dia seguinte começa de novo`, () => assertSucceeds(envia([it], { inicio: S(), ...soma(k, i), [k]: 1 }, false)));
    await limpar({ inicio: cedo, [k]: 2 }); await t(`rede ${k}: sem a soma ${ESTRITO ? "é recusada" : "(app de antes) vale até a data"}`, () => (ESTRITO ? assertFails : assertSucceeds)(envia([it])));
    if (ESTRITO) { await limpar({ inicio: cedo, [k]: 2 }); await t(`rede ${k}: duas com uma soma só`, () => assertFails(envia([it, ITEM[k]("lrp2")], soma(k, i)))); }
  }
  const e1 = ITEM.est("lrp1"), i1 = id(e1[0]);
  await limpar({ inicio: cedo, est: 1000 });
  await t("rede: recomeçar a janela antes de 24 h é recusado", () => assertFails(setDocSdk(doc(ctx("lra"), "ritmo_rede/lra"), { inicio: S(), ...soma("est", i1), est: 1 })));
  await t("rede: baixar o contador é recusado", () => assertFails(updateSdk(doc(ctx("lra"), "ritmo_rede/lra"), { ...soma("est", i1), est: 1 })));
  await t("rede: apagar o contador é recusado", () => assertFails(deleteDoc(doc(ctx("lra"), "ritmo_rede/lra"))));
  await t("rede: somar num tipo e dizer que foi outro é recusado", () => assertFails(updateSdk(doc(ctx("lra"), "ritmo_rede/lra"), soma("salv", i1, { salv: 0, den: increment(1) }))));
  await t("rede: mexer no contador de outra pessoa é recusado", () => assertFails(setDocSdk(doc(ctx("lrb"), "ritmo_rede/lra"), { inicio: S(), ...soma("est", i1), est: 1 })));
  await t("rede: ler o contador de outra pessoa é recusado", () => assertFails(getDoc(doc(ctx("lrb"), "ritmo_rede/lra"))));
  await limpar({ inicio: cedo, est: 5 });
  await t("rede: reação em comentário conta como curtida", () => assertSucceeds(envia([ITEM.rea()], soma("est", "lrc_lra"))));
  const nota = (d) => semRegras((db) => setDocSdk(doc(db, e1[0]), { postId: "lrp1", uid: "lra", postAutorId: "lrb", nota: 5, criadoEm: antigo, ...d }));
  await nota({}); await t("rede: marcar a nota antiga para tirar não precisa da soma", () => assertSucceeds(updateSdk(doc(ctx("lra"), e1[0]), { srv: true, atualizadoEm: S() })));
  await nota({ srv: true });
  if (ESTRITO) await t("rede: trocar a nota sem a soma é recusado", () => assertFails(updateSdk(doc(ctx("lra"), e1[0]), { nota: 2, srv: true, atualizadoEm: S() })));
  await t("rede: trocar a nota com a soma", () => assertSucceeds((() => { const db = ctx("lra"), b = loteSdk(db); b.set(doc(db, e1[0]), { nota: 2, srv: true, atualizadoEm: S() }, { merge: true }); b.set(doc(db, "ritmo_rede/lra"), soma("est", i1), { merge: true }); return b.commit(); })()));
  await limpar({ inicio: cedo, est: 1000 }); await nota({ srv: true });
  await t("rede: no limite, tirar a curtida continua podendo", () => assertSucceeds(deleteDoc(doc(ctx("lra"), e1[0]))));
}

// ---------- resultado ----------
for (const r of resultados) console.log(r[0] === "ok" ? "  ✔" : "  ✘", r[1], r[2] ? "→ " + r[2] : "");
console.log(`\n${ok} passaram, ${falhou} falharam${guardados ? `, ${guardados} guardados para a próxima atualização` : ""} (${arquivo})`);
await env.cleanup();
process.exit(falhou ? 1 : 0);
