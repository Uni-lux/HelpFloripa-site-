// Meu diário (o seu e o de outra pessoa) e Suporte abrindo na hora (02/01/2027), com o banco atrasado de propósito (350 ms).
// Uso: seed.mjs | tail -1 > saida/seed-ids.json → dados-perfil.mjs → node t-diario-suporte-rapido.mjs [diario|outra|suporte]
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U, BASE } from "./nav.mjs";
const db = getFirestore(initializeApp({ projectId: "demo-hf" })), parte = process.argv[2] || "";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const w = (ms) => new Promise((r) => setTimeout(r, ms)), vale = (p) => !parte || parte === p, T = () => Timestamp.now();
let cair = false;
async function abrir(quem) {
  const n = await navegador({ mobile: true });
  await n.ctx.route(/127\.0\.0\.1:(8085|9099|5001)/, async (r) => { await w(350); (cair ? r.abort() : r.continue()).catch(() => {}); });
  const p = await entrar(n.ctx, quem, "index.html"); n.erros = []; p.on("pageerror", (e) => n.erros.push(e.message)); await w(800);
  return { ...n, p };
}
const main = (p) => p.evaluate(() => document.querySelector("main").innerText.replace(/\s+/g, " "));
const quando = async (p, pag, texto, prazo = 9000) => { if (pag) { await p.goto("about:blank"); await p.goto(BASE + pag); } try { await p.waitForFunction((t) => getComputedStyle(document.documentElement).visibility !== "hidden" && document.querySelector("main")?.innerText.replace(/\s+/g, " ").includes(t), texto, { timeout: prazo, polling: 30 }); return p.evaluate(() => Math.round(performance.now())); } catch { return 99999; } };
const momento = (id, uid, ver) => db.doc("momentos/" + id).set({ uid, ver, tipo: "foto", foto: "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAAA//EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AN//Z", titulo: "M-" + id, categoria: "outro", criadoEm: T() });

if (vale("diario")) {
  console.log("Meu diário"); const { browser, p, erros } = await abrir("fabi");
  await quando(p, "social.html", "0 curtidas"); await w(1200);
  let t = await quando(p, "social.html", "0 conexões"); ok(t < 900, `sem conexões, reabrindo: ${t} ms (antes ~1290)`);
  ok(/0 curtidas/.test(await main(p)), "o número de curtidas já vem, sem \"–\"");
  const id = [U.fabi, U.gui].sort().join("_");
  await db.doc("vinculos/" + id).set({ participantes: [U.fabi, U.gui].sort(), de: U.gui, para: U.fabi, tipoDe: "amigo", tipoPara: "amigo", status: "aceito", publico: true, criadoEm: T(), aceitoEm: T() });
  t = await quando(p, "social.html", "1 conexão"); ok(t < 6000, `conexão nova entra sozinha: ${t} ms`); await db.doc("vinculos/" + id).delete();
  await p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith("hf-vazia-vinculos") || k.startsWith("hf-diario-")).forEach((k) => localStorage.removeItem(k)));
  ok(!erros.length, "sem erro na página " + erros.join()); await browser.close();
}
if (vale("outra")) {
  console.log("Diário de outra pessoa"); const { browser, p, erros } = await abrir("edu"), pag = "social.html?uid=" + U.bruno;
  await momento("todos1", U.bruno, "todos"); await momento("amigos1", U.bruno, "amigos");
  for (const d of (await db.collection("vinculos").where("participantes", "array-contains", U.bruno).get()).docs) await d.ref.set({ publico: true }, { merge: true });
  let t = await quando(p, pag, "conexão"); ok(t < 3600, `abre em ${t} ms (antes ~4550)`);
  let m = await main(p); ok(/Ana/.test(m), "com o nome da conexão"); console.log("    " + m.slice(0, 160));
  ok(/^\S+ 1 momento /.test(m), "só o momento que é para todos conta");
  await db.doc(`perfis_publicos/${U.bruno}`).set({ socialVisibilidade: "ocultar" }, { merge: true });
  t = await quando(p, pag, "momento"); await w(500); await p.evaluate(() => document.getElementById("abaConexoes").click()); await w(200);
  m = await main(p); ok(/preferiu não mostrar/.test(m) && !/Ana S/.test(m), "escolheu \"Ninguém\": a lista não aparece");
  await db.doc(`perfis_publicos/${U.bruno}`).set({ socialVisibilidade: "seguidores" }, { merge: true });
  await quando(p, pag, "momento"); await p.evaluate(() => document.getElementById("abaConexoes").click()); await w(200); ok(/Só quem segue/.test(await main(p)), "\"Seguidores\": quem não segue não vê");
  await db.doc(`perfis_publicos/${U.bruno}`).set({ socialVisibilidade: "todos" }, { merge: true });
  await db.doc(`bloqueios/${U.bruno}_${U.edu}`).set({ bloqueadorId: U.bruno, bloqueadoId: U.edu, criadoEm: T() });
  await p.goto("about:blank"); await p.goto(BASE + pag); let vazou = false; for (let i = 0; i < 60; i++) { if (/momento|Ana|conex/.test(await main(p).catch(() => ""))) vazou = true; await w(60); }
  ok(!vazou && /indisponível/.test(await main(p)), "bloqueado: nada do diário aparece em momento nenhum");
  await db.doc(`bloqueios/${U.bruno}_${U.edu}`).delete(); for (const x of ["todos1", "amigos1"]) await db.doc("momentos/" + x).delete();
  ok(!erros.length, "sem erro na página " + erros.join()); await browser.close();
}
if (vale("suporte")) {
  console.log("Suporte"); const { browser, p, erros } = await abrir("gui"), vz = "Nenhum chamado em andamento";
  await quando(p, "suporte.html", vz); await w(300);
  let t = await quando(p, "suporte.html", vz); ok(t < 900, `sem chamados, reabrindo: ${t} ms (antes ~1240)`);
  await db.doc("suporte/rapido1").set({ uid: U.gui, nome: "Gui", assunto: "Chamado novo", categoria: "conta", status: "respondido", ultimaDe: "equipe", criadoEm: T(), atualizadoEm: T() });
  t = await quando(p, "suporte.html", "Chamado novo"); ok(t < 5000, `resposta da equipe entra sozinha: ${t} ms`);
  t = await quando(p, "suporte.html", "Chamado novo"); ok(t < 900, `e depois já abre com ela: ${t} ms`); await db.doc("suporte/rapido1").delete();
  await quando(p, "suporte.html", vz); await w(300);
  cair = true; t = await quando(p, "suporte.html", vz); await quando(p, "", "Não deu para carregar", 20000).then((x) => ok(x < 99999, "servidor fora: depois diz que não deu para carregar")); cair = false;
  await p.evaluate(() => { const k = Object.keys(localStorage).find((x) => x.startsWith("hf-sup-lista-")), g = JSON.parse(localStorage.getItem(k)); g.em = Date.now() - 4 * 864e5; localStorage.setItem(k, JSON.stringify(g)); });
  cair = true; await p.goto("about:blank"); await p.goto(BASE + "suporte.html"); await w(1000); ok(!(await main(p)).includes(vz), "resposta vazia com mais de 3 dias não é usada"); cair = false;
  ok(!erros.length, "sem erro na página " + erros.join()); await browser.close();
}
console.log(process.exitCode ? "FALHOU" : "TUDO OK"); process.exit();
