// Dados para as Reclamações: Bruno com 2 negócios e reclamações em todas as situações, Ana como cliente, Fabi, Edu e uma conta apagada.
// Uso: node seed.mjs && node dados-reclamacoes.mjs (apaga as avaliações 1–2 e as reclamações do emulador).
import { initializeApp, getApps } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore"; import { readFileSync } from "node:fs"; import { deflateSync } from "node:zlib";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
const U = JSON.parse(readFileSync(new URL("saida/seed.json", import.meta.url), "utf8")), db = getFirestore(getApps()[0] || initializeApp({ projectId: "demo-hf" }));
const T = (d) => Timestamp.fromMillis(Date.now() - d * 864e5);
// Foto de mentira (PNG): cabeça e ombros.
function foto(fundo, pele, roupa) {
  const w = 120, l = Buffer.alloc((w * 3 + 1) * w);
  for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const c = Math.hypot(x - 60, y - 48) < 25 ? pele : Math.hypot((x - 60) / 1.15, y - 125) < 46 ? roupa : fundo.map((v) => Math.min(255, v + y / 2)); l.set(c, y * (w * 3 + 1) + 1 + x * 3); }
  const crc = (b) => { let c = ~0; for (const v of b) { c ^= v; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); } return ~c >>> 0; };
  const bl = (t, d) => { const a = Buffer.alloc(4), z = Buffer.alloc(4), td = Buffer.concat([Buffer.from(t), d]); a.writeUInt32BE(d.length); z.writeUInt32BE(crc(td)); return Buffer.concat([a, td, z]); };
  const h = Buffer.alloc(13); h.writeUInt32BE(w, 0); h.writeUInt32BE(w, 4); h[8] = 8; h[9] = 2;
  return "data:image/png;base64," + Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bl("IHDR", h), bl("IDAT", deflateSync(l)), bl("IEND", Buffer.alloc(0))]).toString("base64");
}
for (const c of ["queixas", "reclamacoes"]) for (const d of (await db.collection(c).get()).docs) await d.ref.delete();
for (const d of (await db.collection("avaliacoes").where("nota", "in", [1, 2]).get()).docs) await d.ref.delete();
for (const d of (await db.collection("avisos").get()).docs) await d.ref.delete(); // a janela de alerta do seed fica na frente
const casa = { cidade: "Florianópolis/SC", uf: "SC", cidadeIbge: 4205407 };
for (const [u, extra] of [["ana", { fotoPerfil: foto([20, 90, 120], [232, 190, 160], [150, 40, 70]) }], ["bruno", { nome: "Bruno Almeida", verificado: true, fotoPerfil: foto([60, 60, 70], [190, 140, 105], [30, 50, 80]) }], ["fabi", {}], ["edu", {}], ["gui", {}], ["hele", {}]])
  for (const c of ["usuarios", "perfis_publicos"]) await db.doc(`${c}/${U[u]}`).set({ ...casa, ...extra, criadoEm: T(150) }, { merge: true });
const neg = (u, tipo, nome, mais = {}) => db.doc(`negocios/${U[u]}_${tipo}`).set({ donoId: U[u], tipo, nome, ...casa, criadoEm: T(90), atualizadoEm: T(1), ...mais }, { merge: true });
await neg("bruno", "servicos", "Bruno Reparos", { categoria: "eletrica" }); await neg("bruno", "automotivo", "Almeida Auto Center", { categoria: "mecanica" }); await neg("fabi", "delivery", "Fabi Lanches", { categoria: "lanches" }); await neg("edu", "imoveis", "Edu Imóveis");
await db.doc(`notas/neg_${U.bruno}_servicos`).set({ total: 31, soma: 138, n1: 2, n2: 1, n3: 2, n4: 8, n5: 18 }); await db.doc(`notas/neg_${U.bruno}_automotivo`).set({ total: 9, soma: 38, n1: 0, n2: 1, n3: 1, n4: 2, n5: 5 }); await db.doc(`notas/neg_${U.fabi}_delivery`).set({ total: 12, soma: 50, n1: 1, n2: 0, n3: 2, n4: 2, n5: 7 });
const q = (de, para, tipo, motivo, texto, dias, mais = {}) => db.doc(`queixas/${U[para]}_${tipo}_${U[de]}`).set({ negocioId: `${U[para]}_${tipo}`, alvoId: U[para], autorId: U[de], autorNome: de, motivo, texto, status: "aberta", abertaEm: T(dias), criadoEm: T(dias), aberturas: 1, resposta: "", ...mais });
await q("ana", "bruno", "servicos", "atraso", "Combinamos a instalação do chuveiro para segunda de manhã e ele só apareceu na quarta, sem avisar. Perdi dois dias de trabalho esperando.", 2);
await q("gui", "bruno", "servicos", "qualidade", "A tomada da cozinha parou de funcionar três dias depois do serviço.", 12, { resposta: "Oi, Gui! Sinto muito. Já passei aí hoje e troquei a peça sem custo nenhum.", respondidaEm: T(11.7), status: "resolvida", resolvidaEm: T(10) });
await q("hele", "bruno", "automotivo", "cobranca", "O orçamento era um valor e na hora de pagar apareceu uma peça que ninguém me falou.", 25, { resposta: "Helena, a peça estava no orçamento enviado pelo chat no dia 2. Posso mostrar e conversar sobre o valor.", respondidaEm: T(23) });
await q("edu", "bruno", "servicos", "atraso", "Marcou e não veio. Mandei mensagem e não tive retorno.", 20);
await q("ana", "fabi", "delivery", "ausencia", "O pedido nunca chegou e o valor não foi devolvido.", 4, { resposta: "Ana, devolvemos o Pix agora. Desculpe!", respondidaEm: T(3.8), status: "resolvida", resolvidaEm: T(3) });
await q("gui", "edu", "imoveis", "golpe", "Pediu sinal antes da visita.", 40);
const av = async (id, de, para, tipo, nota, comentario, dias, resp) => { await db.doc(`avaliacoes/${id}`).set({ tipo: "negocio", autorId: de === "apagada" ? "conta_apagada_1" : U[de], autorNome: "Cliente", alvoId: para === "apagada" ? "conta_apagada_2" : U[para], negocioId: `${para === "apagada" ? "conta_apagada_2" : U[para]}_${tipo}`, nota, comentario, criadoEm: T(dias) }); if (resp) await db.doc(`reclamacoes/${id}`).set({ autorId: U[para], alvoId: U[para], texto: resp, criadoEm: T(dias - 1), resolvido: false }); };
await av("rv1", "apagada", "bruno", "servicos", 2, "Serviço ficou torto.", 60, "Voltei para acertar e ficou tudo certo."); await av("rv2", "edu", "fabi", "delivery", 1, "", 30, "Edu, pode me contar o que houve?"); await av("rv3", "hele", "apagada", "lojinha", 2, "Produto diferente da foto.", 70);
console.log("ok: reclamações de exemplo");
if (process.argv[1]?.endsWith("dados-reclamacoes.mjs")) process.exit();
