// Cada tipo de mensagem do chat no envio COMPLETO do site (mensagem + resumo da conversa + limite diário na mesma gravação)
// e quanto falta para o limite de 1.000 expressões das regras (23/12/2026: os cartões de localização e endereço passavam
// sozinhos e eram recusados no envio completo).
// Uso: node medir-chat.mjs [arquivo.rules] [--folga]   (--folga mede quantas expressões ainda cabem; leva uns 40 s)
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { readFileSync } from "node:fs";
import { doc, setDoc, collection, writeBatch, serverTimestamp, increment, Timestamp, setLogLevel } from "firebase/firestore";
setLogLevel("silent");
const FOLGA = process.argv.includes("--folga");
const arq = process.argv.slice(2).find((a) => !a.startsWith("--")) || new URL("../firestore.rules", import.meta.url).pathname;
const base = readFileSync(arq, "utf8");
const A = "ana", B = "bia", conv = "ana_bia";
const longo = (n) => "Rua das Flores da Trindade, 120 · apartamento 302 ".repeat(8).slice(0, n);
const TIPOS = {
  texto: { texto: "Oi, tudo bem?" },
  citando: { texto: "Sim", resposta: { id: "m0", texto: "Oi", remetenteId: B } },
  foto: { texto: "", tipoArquivo: "imagem", arquivoUrl: "https://firebasestorage.googleapis.com/v0/b/x/o/a.jpg", nomeArquivo: "a.jpg" },
  arquivo: { texto: "", tipoArquivo: "arquivo", arquivoUrl: "https://firebasestorage.googleapis.com/v0/b/x/o/d.pdf", nomeArquivo: "d.pdf" },
  avaliacao: { texto: "", tipoArquivo: "avaliacao", avaliacao: { pedidoId: "ped1", titulo: "Pintura", tipo: "servicos", negocioNome: "Ana" } },
  local: { cartao: { tipo: "local", lat: -27.595412, lng: -48.548123, precisao: 12, endereco: longo(200) } },
  endereco: { cartao: { tipo: "endereco", endereco: longo(200), linha2: longo(120), lat: -27.59, lng: -48.52 } },
  "endereco+cita": { cartao: { tipo: "endereco", endereco: longo(200), linha2: longo(120), lat: -27.59, lng: -48.52 }, resposta: { id: "m0", texto: "Oi", remetenteId: B } },
  local_vivo: { cartao: { tipo: "local_vivo", id: "vivoAna0001", minutos: 60 } },
  pix: { cartao: { tipo: "pix", chave: "ana@exemplo.com", tipoChave: "email", nome: "Ana Souza", cidade: "Florianopolis", valor: 50, descricao: "Conserto" } },
  chamada: { cartao: { tipo: "chamada", modo: "video", resultado: "encerrada", duracao: 65 } },
  negocio: { cartao: { tipo: "servicos", titulo: "Ana Reparos", sub: "Pintura · Trindade", preco: "R$ 50", foto: "https://firebasestorage.googleapis.com/v0/b/x/o/a.jpg", link: "servicos.html?negocio=ana_servicos&de=mensagens" } },
  publicacao: { cartao: { tipo: "publicacao", titulo: "Publicação de Ana", sub: "Diário", link: "feed.html?post=abc123", foto: "https://firebasestorage.googleapis.com/v0/b/x/o/a.jpg" } },
  flash: { cartao: { tipo: "flash", acao: "resposta", flashId: "flashBia001", autorId: B, nome: "Bia", texto: "Lindo" } },
  caixa: { cartao: { tipo: "caixa", pergunta: "O que acharam?", resposta: "Bom", cor: "azul", itemTipo: "f", itemId: "flashAna001", autorId: A } },
  sos: { cartao: { tipo: "sos", id: "sosDaAna001", sosTipo: "outro", nome: "Ana" } },
  pet: { cartao: { tipo: "pet", acao: "vi", petId: "petDaBia001", nome: "Rex", nota: 80 } },
  presente: { cartao: { tipo: "presente", id: "presenteAna1", ptipo: "mimo", resumo: "Flores", emoji: "x" } },
  entrega: { cartao: { tipo: "entrega", id: "corridaAna01", servico: "entrega", papel: "destinatario", titulo: "Entrega" } },
  pedido: { cartao: { tipo: "delivery", titulo: "Pedido", sub: "2 itens", preco: "R$ 30,00", link: "delivery.html?negocio=bia_delivery", pedidoChat: "pc1", pedido: { total: 30, itens: [{ nome: "X", qtd: 2, preco: 15 }] } } },
  status: { cartao: { tipo: "delivery", status: "cancelado", refMsg: "mPed", titulo: "Pedido" } }
};
const agora = Timestamp.now(), daqui = (min) => Timestamp.fromMillis(Date.now() + min * 60000);
let vez = 0;
async function montar(regras) {
  const env = await initializeTestEnvironment({ projectId: `demo-medir-${process.pid}-${++vez}`, firestore: { rules: regras, host: "127.0.0.1", port: 8085 } });
  await env.withSecurityRulesDisabled(async (c) => {
    const db = c.firestore(), p = (k, d) => setDoc(doc(db, k), d);
    await Promise.all([
      p(`conversas/${conv}`, { participantes: [A, B], ultimaMensagem: "Oi", ultimaMensagemRemetenteId: B, atualizadoEm: daqui(-60), criadoEm: daqui(-9000), lidoEm: { [A]: daqui(-60) }, contexto: { tipo: "servicos", titulo: "Pintura" }, falaram: { [B]: true } }),
      p(`conversas/${conv}/mensagens/m0`, { remetenteId: B, texto: "Oi", criadoEm: daqui(-60) }),
      p(`conversas/${conv}/mensagens/mPed`, { remetenteId: A, texto: "", tipoArquivo: "cartao", cartao: TIPOS.pedido.cartao, criadoEm: daqui(-50) }),
      ...[A, B].map((u) => p(`usuarios/${u}`, { nome: u, criadoEm: daqui(-90000), emailConfirmado: true })),
      ...[A, B].map((u) => p(`perfis_publicos/${u}`, { uid: u, nome: u, nickname: u, ultimoAcesso: agora })),
      p(`ritmo/${A}`, { inicio: daqui(-60), msg: 3, pub: 0, com: 0, parc: 0, ultimaEm: daqui(-5), ultimoTipo: "msg" }),
      p("locais_vivos/vivoAna0001", { uid: A, conv, participantes: [A, B], lat: 0, lng: 0, ate: daqui(60), parado: false }),
      p("pedidos/ped1", { vendedorId: A, clienteId: B }),
      p("stories/flashBia001", { autorId: B, criadoEm: agora }),
      p("sos/sosDaAna001", { uid: A, nome: "Ana", tipo: "outro", avisados: [B], status: "aberto" }),
      p("pets/petDaBia001", { donoId: B, nome: "Rex", status: "perdido", visivel: true }),
      p("presentes/presenteAna1", { de: A, para: B, tipo: "mimo", status: "pendente" }),
      p("corridas/corridaAna01", { clienteId: A, destinatarioId: B, servico: "entrega", status: "procurando" }),
      p("pedidos_chat/pc1", { clienteId: A, donoId: B, negocioId: "bia_delivery", conversaId: conv, cartao: TIPOS.pedido.cartao, criadoEm: agora })
    ]);
  });
  return env;
}
let n = 0;
async function mandar(env, dados, comItem) {
  const db = env.authenticatedContext(A, { email: "ana@exemplo.com", email_verified: true }).firestore(), b = writeBatch(db), id = `msg${++n}x${Date.now()}`;
  const m = { remetenteId: A, texto: "", criadoEm: serverTimestamp(), ...dados, ...(dados.cartao ? { tipoArquivo: "cartao" } : {}) };
  if (dados.tipoArquivo === "arquivo") await env.withSecurityRulesDisabled((c) => setDoc(doc(c.firestore(), `documentos/${id}`), { uid: A, conversaId: conv, tipo: "arquivo", url: dados.arquivoUrl, nome: dados.nomeArquivo }));
  b.set(doc(db, `conversas/${conv}/mensagens/${id}`), m);
  b.set(doc(db, `conversas/${conv}`), { ultimaMensagem: "Resumo da mensagem", ultimaMensagemRemetenteId: A, atualizadoEm: serverTimestamp(), lidoEm: { [A]: serverTimestamp() }, digitando: { [A]: null }, falaram: { [A]: true } }, { merge: true });
  b.set(doc(db, `ritmo/${A}`), { msg: increment(1), ultimaEm: serverTimestamp(), ultimoTipo: "msg", ...(comItem ? { ultimoItem: `${conv}/${id}`, itemEm: serverTimestamp() } : {}) }, { merge: true });
  try { await b.commit(); return ""; } catch (e) { return /1000 expressions/.test(e.message) ? "LIMITE" : "recusada"; }
}
// Regra com N expressões a mais na criação da mensagem (o que sobra até estourar é a folga).
const cheia = (k) => {
  const m = /match \/mensagens\/\{\w+\} ?\{/.exec(base), i = m.index + m[0].length, j = base.indexOf("allow create: if", i) + "allow create: if".length;
  return base.slice(0, i) + `\nfunction hf10() { return ${Array(10).fill("1 == 1").join(" && ")}; }\n` + base.slice(i, j) + ` ${Array(k / 10).fill("hf10()").join(" && ")} &&` + base.slice(j);
};
const comItem = /ultimoItem/.test(base);
const env = await montar(base);
let ruins = 0;
const nomes = Object.keys(TIPOS), res = {};
for (const k of nomes) { res[k] = await mandar(env, TIPOS[k], comItem); if (res[k]) ruins++; }
await env.cleanup();
if (FOLGA) {
  const folga = Object.fromEntries(nomes.map((k) => [k, 0]));
  for (const k of [10, 20, 40, 60, 80]) {
    const e = await montar(cheia(k)); for (const x of nomes) if (!res[x] && !(await mandar(e, TIPOS[x], comItem))) folga[x] = k; await e.cleanup();
  }
  for (const k of nomes) console.log(res[k] ? "  ✘" : "  ✔", k.padEnd(15), res[k] || `folga de ${folga[k]}+ comparações`);
} else for (const k of nomes) console.log(res[k] ? "  ✘" : "  ✔", k, res[k]);
console.log(ruins ? `${ruins} recusada(s)` : "todas passam", "·", arq.split("/").pop());
process.exit(ruins ? 1 : 0);
