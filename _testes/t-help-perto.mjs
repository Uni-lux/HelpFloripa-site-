// Help "perto de você" pelo servidor (23/12/2026): bloqueio, suspensão, e-mail, raio, regiões por dia, o que o cartão recebe e a tela
// (relê sozinha, servidor fora do ar, sem internet, faixa do Mural). Aplica as regras de "depois de 06/01/2027" e devolve as do repositório.
// Uso: FUNCOES=1 ./emulador.sh + node servidor-csp.mjs → seed.mjs → node t-help-perto.mjs [servidor|tela]
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { readFileSync } from "node:fs";
import { initializeApp as appAdmin } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator, signInWithEmailAndPassword } from "firebase/auth";
import { getFunctions, connectFunctionsEmulator, httpsCallable } from "firebase/functions";
import { navegador, entrar, USUARIOS as U, BASE } from "./nav.mjs";
const db = getFirestore(appAdmin({ projectId: "demo-hf" }, "adm")), parte = process.argv[2] || "";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const regras = (content) => fetch("http://127.0.0.1:8085/emulator/v1/projects/demo-hf:securityRules", { method: "PUT", body: JSON.stringify({ rules: { files: [{ name: "firestore.rules", content }] } }) });
const fonte = readFileSync("../firestore.rules", "utf8");
const { geohash } = await import("../functions/alertas-base.js");
const P = { lat: -27.597, lng: -48.546 };
const sos = (id, x = {}) => { const p = { lat: x.lat ?? -27.6, lng: x.lng ?? -48.55 }; return db.doc("sos/" + id).set({ uid: U.ana, nome: "Ana Souza Lima", tipo: "saude", texto: "Tontura", ...p, precisao: 10, geo4: geohash(p.lat, p.lng, 4), publico: true, avisados: [], status: "aberto", ajudanteId: "", criadoEm: Timestamp.now(), atualizadoEm: Timestamp.now(), ...x }); };
const limpar = async () => {
  for (const d of (await db.collection("sos").get()).docs) await d.ref.delete();
  for (const u of [U.fabi, U.gui]) { await db.doc(`servidor_limites/${u}`).delete(); await db.doc(`sancoes/${u}`).delete(); }
  await db.doc(`bloqueios/${U.ana}_${U.fabi}`).delete(); await db.doc(`bloqueios/${U.fabi}_${U.ana}`).delete();
};
async function cliente(k) {
  const app = initializeApp({ apiKey: "demo", projectId: "demo-hf" }, k), a = getAuth(app); connectAuthEmulator(a, "http://127.0.0.1:9099", { disableWarnings: true });
  await signInWithEmailAndPassword(a, `${k}@teste.com`, "teste123");
  const f = getFunctions(app, "southamerica-east1"); connectFunctionsEmulator(f, "127.0.0.1", 5001); const fn = httpsCallable(f, "help");
  return async (dados = {}) => { try { return { ok: true, ...(await fn({ acao: "perto", ...P, raio: 10, ...dados })).data }; } catch (e) { return { ok: false, code: e.code, msg: e.message }; } };
}
const bloq = (a, b) => db.doc(`bloqueios/${a}_${b}`).set({ de: a, para: b, criadoEm: Timestamp.now() });

async function servidor() {
  console.log("Servidor"); await limpar();
  const fabi = await cliente("fabi"), gui = await cliente("gui"), ids = (r) => (r.itens || []).map((x) => x.id).join();
  await sos("pertoA"); await sos("ajudado", { lat: -27.61, uid: U.bruno, nome: "Bruno", status: "atendido", ajudanteId: U.dani, ajudanteNome: "Dani Reis" });
  await sos("privado", { publico: false }); await sos("fim", { status: "resolvido" }); await sos("velho", { criadoEm: Timestamp.fromMillis(Date.now() - 4 * 3600e3) });
  await sos("meu", { uid: U.fabi }); await sos("longe", { lat: -27.8 }); await sos("bem-longe", { lat: -23.5, lng: -46.6 });
  let r = await fabi();
  ok(ids(r) === "pertoA,ajudado", "só os abertos, públicos, de outra pessoa e dentro do raio, do mais perto: " + (ids(r) || r.msg));
  const a = r.itens?.[0] || {};
  ok(Object.keys(a).sort().join() === "ajudanteNome,em,id,km,nome,status,texto,tipo" && a.nome === "Ana" && r.itens[1].ajudanteNome === "Dani" && a.km === 0.5, "vai só o do cartão: 1º nome e distância, sem uid nem o ponto exato " + JSON.stringify(a));
  ok(ids(await fabi({ raio: 25 })) === "pertoA,ajudado,longe", "raio de 25 km pega quem está a 22 km ao sul"); ok(ids(await fabi({ raio: 9999 })) === "pertoA,ajudado", "raio inventado vira 10 km");
  await bloq(U.ana, U.fabi); ok(ids(await fabi()) === "ajudado", "quem me bloqueou não aparece");
  await db.doc(`bloqueios/${U.ana}_${U.fabi}`).delete(); await bloq(U.fabi, U.ana); ok(ids(await fabi()) === "ajudado", "quem eu bloqueei não aparece");
  r = await gui(); ok(ids(r) === "meu,pertoA,ajudado", "o bloqueio de uma pessoa não muda a lista das outras " + (r.msg || ids(r)));
  for (const x of [{ tipo: "banimento" }, { tipo: "suspensao", ate: Timestamp.fromMillis(Date.now() + 864e5) }]) { await db.doc(`sancoes/${U.gui}`).set(x); r = await gui(); ok(!r.ok && /suspensa/.test(r.msg), x.tipo + ": não vê e explica"); }
  await db.doc(`sancoes/${U.gui}`).set({ tipo: "suspensao", ate: Timestamp.fromMillis(Date.now() - 1000) }); ok((await gui()).ok, "suspensão que já acabou volta a ver"); await db.doc(`sancoes/${U.gui}`).delete();
  for (const [x, t] of [[{ lat: 200 }, "latitude impossível"], [{ lat: "x" }, "texto no lugar do número"], [{ lng: null }, "sem longitude"]]) ok(!(await gui(x)).ok, t + " é recusado");
  const dia = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10), cheia = Array.from({ length: 40 }, (_, i) => "x" + i);
  await db.doc(`servidor_limites/${U.gui}`).set({ dia, sos: 2, helpCel: cheia }); r = await gui(); ok(!r.ok && /muitas regiões/.test(r.msg), "41ª região do dia é recusada");
  await db.doc(`servidor_limites/${U.gui}`).set({ dia, sos: 2, helpCel: [...cheia.slice(1), geohash(P.lat, P.lng, 4)] }); r = await gui(); ok(r.ok, "região já consultada hoje continua abrindo");
  await db.doc(`servidor_limites/${U.gui}`).set({ dia, sos: 2 }); await gui(); r = (await db.doc(`servidor_limites/${U.gui}`).get()).data(); ok(r.sos === 2 && r.helpCel.length === 1, "não apaga os outros limites do dia");
  const m = []; for (let i = 0; i < 36; i++) m.push(await gui()); // um depois do outro: o limite por minuto é de cada cópia da função
  ok(m.some((x) => !x.ok && /Espere um minuto/.test(x.msg)), "robô repetindo é parado");
}
async function tela() {
  console.log("Tela (com as regras de depois de 06/01/2027)"); await limpar(); await sos("telaA");
  const n = await navegador({ mobile: true }), erros = [];
  await n.ctx.addInitScript(([la, lo]) => { try { localStorage.setItem("hf-perto", JSON.stringify({ lat: la, lng: lo, em: Date.now() })); } catch {} }, [P.lat, P.lng]);
  const p = await entrar(n.ctx, "fabi"); p.on("pageerror", (e) => erros.push(e.message));
  const abrir = async (u) => { await p.goto(BASE + u); };
  const tem = (id, x = 15000) => p.waitForSelector(`#alPerto [data-sos="${id}"]`, { timeout: x }).then(() => true).catch(() => false);
  await abrir("alertas.html?aba=sos");
  ok(await tem("telaA"), "o pedido perto aparece"); const tx = await p.textContent('#alPerto [data-sos="telaA"]').catch(() => "");
  ok(/Ana · Hoje, \d\d:\d\d · \d+ m/.test(tx), "nome, hora e distância: " + tx); await p.screenshot({ path: "saida/help-perto.png" });
  await p.click('#alPerto [data-sos="telaA"]'); ok(await p.waitForSelector("#alVouAjudar", { timeout: 15000 }).then(() => true, () => false), "tocar abre o pedido com Vou ajudar");
  await sos("telaB", { uid: U.bruno, nome: "Bruno", lat: -27.598 }); ok(await tem("telaB", 32000), "pedido novo entra sozinho, sem recarregar"); ok(await p.locator("#alVouAjudar").count() === 1, "e não fecha o pedido aberto");
  await n.ctx.setOffline(true); await p.waitForTimeout(22000); ok(await tem("telaA", 1000) && !/Nenhum pedido de ajuda perto/.test(await p.textContent("#alPerto")), "sem internet: a última lista fica"); await n.ctx.setOffline(false);
  await bloq(U.ana, U.fabi); await abrir("alertas.html?aba=sos"); ok(await tem("telaB") && await p.locator('#alPerto [data-sos="telaA"]').count() === 0, "quem me bloqueou não aparece na tela");
  await abrir("mural.html"); ok(await p.waitForFunction(() => document.querySelector("#muAlertas .sos b")?.textContent === "1", null, { timeout: 20000 }).then(() => true, () => false), "faixa do Mural conta 1");
  await abrir("alertas.html?sos=telaA"); ok(await p.getByText("Você não tem acesso a este pedido.").waitFor({ timeout: 15000 }).then(() => true, () => false), "e pelo link também não abre");
  await db.doc(`bloqueios/${U.ana}_${U.fabi}`).delete();
  await p.route("**/southamerica-east1/help", (r) => r.abort()); await abrir("alertas.html?aba=sos");
  ok(await p.locator("#alPerto .sem-rede").waitFor({ timeout: 25000 }).then(() => true, () => false), "servidor fora do ar: diz que não carregou (nunca \"nenhum pedido\")");
  await regras(fonte); await abrir("alertas.html?aba=sos"); ok(await tem("telaA", 25000), "até 06/01/2027, servidor fora do ar: lê direto como antes");
  await p.unroute("**/southamerica-east1/help");
  ok(!erros.length, "sem erro na página " + erros.join(" | ")); await n.browser.close();
}
await regras(fonte.replace("timestamp.date(2027, 1, 6)", "timestamp.date(2020, 1, 6)"));
try { if (parte !== "tela") await servidor(); if (parte !== "servidor") await tela(); }
catch (e) { ok(false, e.message); } finally { await limpar(); await regras(fonte); }
process.exit(process.exitCode || 0);
