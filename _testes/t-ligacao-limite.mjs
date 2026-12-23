// Limite de ligações sem resposta e limpeza dos dados da conexão (23/12/2026).
// Uso: FUNCOES=1 ./emulador.sh && node seed.mjs && node t-ligacao-limite.mjs
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
import { somarLigacao, atendeuLigacao, LIMITE_LIGACAO as L } from "../functions/limite-ligacoes.js";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const esperar = async (fn, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn().catch(() => false)) return true; await new Promise((r) => setTimeout(r, 250)); } return false; };

// 1) A conta
{
  const T = 1e12; let d = {}, r;
  for (let i = 0; i < L.mesma; i++) { r = somarLigacao(d, { id: "a" + i, para: "x" }, T + i); d = r; if (r.excesso) break; }
  ok(!r.excesso && r.travas.x === T + L.mesma - 1 + L.mesmaMs, `${L.mesma} tentativas tocam; depois, espera de 15 min só para essa pessoa`);
  ok(somarLigacao(d, { id: "b", para: "x" }, T + 99).excesso && !somarLigacao(d, { id: "b", para: "y" }, T + 99).excesso, "a seguinte não toca; para outra pessoa toca");
  ok(!somarLigacao(d, { id: "a0", para: "x" }, T + 99).mudou, "a mesma chamada de novo não soma outra vez");
  ok(!somarLigacao(d, { id: "c", para: "x" }, T + L.mesmaMs + 100).excesso, "passados os 15 min, toca de novo");
  const at = atendeuLigacao(d, "x", T + 100);
  ok(at.mudou && !at.travas.x && !somarLigacao(at, { id: "c", para: "x" }, T + 101).excesso, "atendeu = zera (ligação que cai e volta não é barrada)");
  d = {}; for (let i = 0; i < L.total; i++) d = somarLigacao(d, { id: "g" + i, para: "p" + i }, T + i);
  ok(d.ate > T && somarLigacao(d, { id: "z", para: "nova" }, T + 99).excesso, `${L.total} pessoas diferentes em 1 h: espera geral`);
  ok(!somarLigacao({ recentes: "x", travas: null, ate: "y" }, { id: "1", para: "x" }, T).excesso, "documento estranho não quebra a conta");
}

initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const ref = db.doc(`servidor_ligacoes/${U.bruno}`), refAna = db.doc(`usuarios/${U.ana}`);
const antes = (await refAna.get()).get("pushTokens") || null;
const criar = async (id, x = {}) => { const r = db.doc(`chamadas/${id}`); await r.set({ de: U.bruno, para: U.ana, conv: U.conv, tipo: "audio", status: "chamando", oferta: { type: "offer", sdp: "v=0 192.0.2.1" }, criadoEm: Timestamp.now(), ...x }); return r; };
const avisos = async (id) => (await db.collection("push_teste").where("uid", "==", U.ana).get()).docs.filter((d) => d.get("data")?.chamada === id).map((d) => d.get("tipo"));
const marca = "lim" + Date.now().toString(36);
await ref.delete(); await refAna.set({ pushTokens: [{ t: "token-de-teste-limite-123456789", em: Date.now(), tipo: "android", nativo: 2 }], pushPref: { ligado: true } }, { merge: true });
try {
  // 2) Servidor
  const c1 = await criar(marca + "1");
  ok(await esperar(async () => (await ref.get()).get("recentes")?.length === 1 && (await avisos(c1.id)).includes("chamada")), "a ligação conta uma vez e avisa a outra pessoa");
  await c1.collection("candidatos").add({ de: U.bruno, c: { candidate: "192.0.2.1", sdpMid: "0", sdpMLineIndex: 0 }, em: Timestamp.now() });
  await c1.update({ status: "aceita", aceitaEm: Timestamp.now(), resposta: { type: "answer", sdp: "v=0 192.0.2.2" } });
  ok(await esperar(async () => (await ref.get()).get("recentes")?.length === 0), "atendida deixa de contar");
  ok(!!(await c1.get()).get("oferta"), "durante a ligação, os dados da conexão continuam lá");
  await c1.update({ status: "encerrada", fimEm: Timestamp.now(), encerradaPor: U.bruno });
  ok(await esperar(async () => { const s = await c1.get(); return !s.get("oferta") && !s.get("resposta") && (await c1.collection("candidatos").get()).empty; }), "acabou: os endereços de internet dos dois saem do banco");
  const s1 = await c1.get(); ok(s1.get("status") === "encerrada" && s1.get("aceitaEm") && s1.get("tipo") === "audio" && s1.get("de") === U.bruno, "o registro da chamada fica");

  const falta = Timestamp.fromMillis(Date.now() + 9.5 * 60000);
  await ref.set({ recentes: [], travas: { [U.ana]: falta }, ate: null });
  const c2 = await criar(marca + "2");
  ok(await esperar(async () => (await c2.get()).get("status") === "perdida"), "passou do limite (app modificado): o servidor encerra na hora");
  await new Promise((r) => setTimeout(r, 2500));
  ok((await avisos(c2.id)).every((t) => t === "chamada_fim"), "sem tocar e sem 'ligação perdida' no celular da outra pessoa");

  // 3) Tela de quem liga
  const B = await navegador({ mobile: true, camera: true }); const erros = [];
  const bru = await entrar(B.ctx, "bruno", `mensagens.html?conversa=${U.conv}`); bru.on("pageerror", (e) => erros.push(e.message));
  await bru.waitForSelector("#btnLigar:not([hidden])", { timeout: 20000 });
  await bru.click("#btnLigar");
  ok(await esperar(() => bru.getByText(/já ligou muitas vezes para esta pessoa.*(9|10).min ou mande uma mensagem/).first().isVisible()), "a tela explica e diz quanto falta");
  ok(await esperar(async () => await bru.locator(".hfl").count() === 0, 5000), "a tela da ligação fecha");
  await ref.delete();
  await bru.click("#btnLigar");
  ok(await esperar(async () => (await db.collection("chamadas").where("de", "==", U.bruno).where("status", "==", "chamando").get()).size === 1), "sem a espera, a ligação sai normal");
  await bru.locator(".hfl .hfl-bt.fim").click();
  ok(await esperar(async () => (await db.collection("chamadas").where("status", "==", "chamando").get()).empty), "e o cancelar é aceito pelas regras");
  ok(!erros.length, "sem erro de código na página" + (erros.length ? ": " + erros.join(" | ") : ""));
} finally { await ref.delete(); await refAna.set({ pushTokens: antes || [] }, { merge: true }); }
process.exit();
