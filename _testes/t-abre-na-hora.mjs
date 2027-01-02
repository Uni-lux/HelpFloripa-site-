// Início, Help e Presentes abrindo na hora (02/01/2027), com o banco atrasado de propósito (350 ms).
// Uso: emulador + node servidor-csp.mjs → seed.mjs → node t-abre-na-hora.mjs [inicio|listas|falhas]
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U, BASE } from "./nav.mjs";
const db = getFirestore(initializeApp({ projectId: "demo-hf" })), parte = process.argv[2] || "";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const w = (ms) => new Promise((r) => setTimeout(r, ms)), vale = (p) => !parte || parte === p;
let atraso = 350, cair = false;
async function abrir(quem, op = {}) {
  const n = await navegador({ mobile: true });
  await n.ctx.route(/127\.0\.0\.1:(8085|9099|5001)/, async (r) => { await w(atraso); (cair ? r.abort() : r.continue()).catch(() => {}); });
  if (op.semGps) await n.ctx.addInitScript(() => { navigator.geolocation.getCurrentPosition = () => {}; }); // pergunta aberta, a pessoa não respondeu
  const p = await entrar(n.ctx, quem, "index.html"); n.erros = []; p.on("pageerror", (e) => n.erros.push(e.message)); await w(800);
  return { ...n, p };
}
const quando = async (p, pag, texto, prazo = 9000) => { await p.goto("about:blank"); await p.goto(BASE + pag); try { await p.waitForFunction((t) => getComputedStyle(document.documentElement).visibility !== "hidden" && document.querySelector("main")?.innerText.includes(t), texto, { timeout: prazo, polling: 30 }); return p.evaluate(() => Math.round(performance.now())); } catch { return 99999; } };
const main = (p) => p.evaluate(() => document.querySelector("main").innerText.replace(/\s+/g, " "));

if (vale("inicio")) {
  console.log("Início"); const { browser, p, erros } = await abrir("ana");
  await p.evaluate(async () => { localStorage.removeItem("hf-validade"); await new Promise((r) => { const q = indexedDB.deleteDatabase("hf-copias"); q.onsuccess = q.onerror = q.onblocked = r; }); });
  const a = await quando(p, "index.html", "Edu Pinturas"); ok(a < 2500, `sem nada guardado: ${a} ms (antes ~2800 nesta mesma condição)`);
  await w(3000); const notas = await p.evaluate(() => ({ novos: document.querySelectorAll("#trilhoNovos .mini").length, im: document.querySelectorAll("#trilhoImoveis .mini").length, perto: document.querySelectorAll("#trilhoPerto .mini").length, nota: document.querySelectorAll("#trilhoTop .mini").length, planos: [...document.querySelectorAll(".mini")].filter((x) => /hf-pl-/.test(x.className)).length }));
  console.log("   ", JSON.stringify(notas)); ok(notas.novos > 2 && notas.planos > 2, "listas completas, com a cor do plano");
  const b = await quando(p, "index.html", "Edu Pinturas"); ok(b < 900, `reabrindo: ${b} ms`);
  ok(!erros.length, "sem erro na página " + erros.join()); await browser.close();
}
if (vale("listas")) {
  console.log("Listas vazias"); const { browser, p, erros } = await abrir("fabi");
  for (const c of ["presentes", "sos"]) for (const d of (await db.collection(c).get()).docs) await d.ref.delete();
  await quando(p, "presentes.html", "Nenhum presente ainda"); await w(300);
  let t = await quando(p, "presentes.html", "Nenhum presente ainda"); ok(t < 800, `Presentes reabrindo: ${t} ms (antes ~1200)`);
  ok((await main(p)).includes("Quem pode me enviar"), "e já com \"Quem pode me enviar\"");
  await db.doc("presentes/novo1").set({ de: U.ana, para: U.fabi, deNome: "Ana", paraNome: "Fabiana", tipo: "mimo", mimo: "coracao", status: "pendente", mensagem: "Chegou agora", criadoEm: Timestamp.now() });
  t = await quando(p, "presentes.html", "Chegou agora"); ok(t < 5000, `presente que chegou no meio aparece sozinho: ${t} ms`);
  await db.doc("presentes/novo1").delete();
  await quando(p, "alertas.html", "Ninguém pedindo ajuda"); await w(500);
  t = await quando(p, "alertas.html", "Ninguém pedindo ajuda"); ok(t < 900, `Help reabrindo: ${t} ms (antes ~1260)`);
  await db.doc("sos/novo1").set({ uid: U.ana, nome: "Ana", tipo: "saude", texto: "Tontura forte", avisados: [U.fabi], status: "aberto", publico: false, lat: -27.6, lng: -48.55, criadoEm: Timestamp.now() });
  t = await quando(p, "alertas.html", "Tontura forte"); ok(t < 5000, `pedido novo entra no lugar da frase: ${t} ms`);
  ok(!(await main(p)).includes("Ninguém pedindo ajuda"), "e a frase some"); await db.doc("sos/novo1").delete();
  await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith("hf-vazia-help-sos")) localStorage.setItem(k, String(Date.now() - 11 * 60000)); });
  cair = true; await quando(p, "alertas.html", "Rede de Help"); await w(700); ok(!(await main(p)).includes("Ninguém pedindo ajuda"), "Help: resposta com mais de 10 min não é usada"); cair = false;
  ok(!erros.length, "sem erro na página " + erros.join()); await browser.close();
}
if (vale("falhas")) {
  console.log("Falhas"); const { browser, ctx, p } = await abrir("gui", { semGps: true });
  let t = await quando(p, "alertas.html", "Rede de Help"); ok(t < 3500, `sem cidade e GPS sem resposta: a página aparece em ${t} ms (antes até 9 s)`);
  ok(!(await main(p)).includes("Ative a localização"), "enquanto procura, não pede a localização");
  await p.waitForFunction(() => document.querySelector("main").innerText.includes("Ative a localização"), null, { timeout: 12000 }).then(() => ok(true, "sem resposta do GPS, oferece ativar"), () => ok(false, "oferece ativar a localização"));
  await quando(p, "presentes.html", "Nenhum presente ainda"); await w(500);
  cair = true; t = await quando(p, "presentes.html", "Nenhum presente ainda"); ok(t < 4000, `servidor fora: abre com a última resposta (${t} ms)`);
  await p.waitForFunction(() => /Não deu para carregar|Sem conexão/.test(document.querySelector("main").innerText), null, { timeout: 15000 }).then(() => ok(true, "e depois diz que não deu para carregar"), () => ok(false, "diz que não deu para carregar"));
  cair = false; await browser.close();
}
console.log(process.exitCode ? "FALHOU" : "TUDO OK"); process.exit();
