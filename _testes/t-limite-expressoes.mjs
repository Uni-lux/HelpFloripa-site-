// Mandar mensagem com TUDO mudando ao mesmo tempo na conversa não pode estourar o limite de 1.000 expressões das regras: no app isso vira
// "não foi enviado" de vez em quando. Uso: emulador ligado; node t-limite-expressoes.mjs [regras]   (24/12/2026)
import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { readFileSync } from "node:fs";
import { doc, setDoc, writeBatch, Timestamp, serverTimestamp, increment } from "firebase/firestore";
const arq = process.argv[2] || new URL("../firestore.rules", import.meta.url).pathname;
let falhas = 0;
for (const [nome, ano, projeto] of [["antes de 06/01/2027", 2099, "demo-expr-a"], ["depois", 2020, "demo-expr-b"]]) {
  const env = await initializeTestEnvironment({ projectId: projeto, firestore: { rules: readFileSync(arq, "utf8").replace(/timestamp\.date\(2027, ?1, ?6\)/g, `timestamp.date(${ano}, 1, 6)`), host: "127.0.0.1", port: 8085 } });
  await env.clearFirestore();
  const antigo = Timestamp.fromMillis(Date.now() - 864e6), marca = { ana: antigo, bia: antigo };
  const f = env.authenticatedContext("ana", { email: "ana@t.com", email_verified: true }).firestore(), S = serverTimestamp;
  for (const pedido of [null, { de: "bia", status: "aceito", em: antigo, decididoEm: antigo }]) for (const [tipo, m] of Object.entries({
    texto: { texto: "oi", resposta: { id: "m0", texto: "Oi", remetenteId: "bia" } }, foto: { texto: "olha", tipoArquivo: "imagem", arquivoUrl: "data:image/jpeg;base64,/9j/AAAA", nomeArquivo: "foto.jpg", resposta: { id: "m0", texto: "Oi", remetenteId: "bia" } },
    ligacao: { texto: "", tipoArquivo: "cartao", cartao: { tipo: "chamada", modo: "video", resultado: "encerrada", duracao: 51 } }, pix: { texto: "", tipoArquivo: "cartao", cartao: { tipo: "pix", chave: "ana@t.com", tipoChave: "email", nome: "Ana", cidade: "Florianopolis", valor: 50, descricao: "Sinal" } }
  })) {
    await env.withSecurityRulesDisabled(async (c) => {
      const d = c.firestore();
      for (const u of ["ana", "bia"]) { await setDoc(doc(d, "usuarios", u), { uid: u, nome: u }); await setDoc(doc(d, "perfis_publicos", u), { uid: u, nome: u }); }
      await setDoc(doc(d, "conversas", "ana_bia"), { participantes: ["ana", "bia"], ultimaMensagem: "antes", ultimaMensagemRemetenteId: "bia", atualizadoEm: antigo, lidoEm: marca, vistoEm: marca, entregueEm: marca, digitando: marca, arquivadaPara: marca, ocultaPara: marca, falaram: { bia: true }, contexto: { tipo: "servicos", titulo: "Bia" }, mensagemFixada: { id: "m0", texto: "Oi", por: "bia", em: antigo }, pedido });
      await setDoc(doc(d, "conversas/ana_bia/mensagens", "m0"), { remetenteId: "bia", texto: "Oi", criadoEm: antigo });
      await setDoc(doc(d, "ritmo", "ana"), { inicio: Timestamp.now(), msg: 3, pub: 0, com: 0, parc: 0, ultimaEm: antigo, ultimoTipo: "msg" });
    });
    const id = "n" + Math.random().toString(36).slice(2, 12), b = writeBatch(f);
    b.set(doc(f, "conversas/ana_bia/mensagens", id), { remetenteId: "ana", criadoEm: S(), ...m });
    b.set(doc(f, "conversas", "ana_bia"), { ultimaMensagem: "novo", ultimaMensagemRemetenteId: "ana", atualizadoEm: S(), lidoEm: { ana: S() }, digitando: { ana: null }, contexto: { tipo: "delivery", titulo: "Pizza" }, falaram: { ana: true } }, { merge: true });
    b.set(doc(f, "ritmo", "ana"), { msg: increment(1), ultimaEm: S(), ultimoTipo: "msg", ultimoItem: "ana_bia/" + id, itemEm: S() }, { merge: true });
    let r = "ok"; try { await b.commit(); } catch (e) { falhas++; r = "RECUSADA " + (/1000 expressions/.test(e.message) ? "(1.000 expressões) " : "") + e.message.replace(/\s+/g, " ").slice(0, 160); }
    console.log(`  ${r === "ok" ? "✔" : "✘"} ${nome} · ${pedido ? "solicitação aceita" : "direta"} · ${tipo}: ${r}`);
  }
  await env.cleanup();
}
process.exit(falhas ? 1 : 0);
