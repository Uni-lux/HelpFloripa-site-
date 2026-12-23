// Diário (varredura das regras, item 8): publicar, comentar e republicar pela tela levam o nome do PERFIL PÚBLICO (as regras só
// aceitam ele), mesmo quando a conta guarda outro nome; a data é a do servidor; agendada com nome antigo sai com o de agora.
// Uso: node seed.mjs && node t-diario-nome.mjs
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const PUB = "Ana do Perfil", CONTA = "Nome Só Da Conta";
await db.doc(`perfis_publicos/${U.ana}`).update({ nome: PUB });
await db.doc(`usuarios/${U.ana}`).update({ nome: CONTA });
await db.doc("diario/dn_outro").set({ autorId: U.dani, nome: "Dani", fotoPerfil: "", texto: "Publicação da Dani", criadoEm: Timestamp.fromMillis(Date.now() - 36e5) });
await db.doc("agendadas/dn_ag").set({ autorId: U.ana, quando: Timestamp.fromMillis(Date.now() - 6e4), dados: { autorId: U.ana, nome: "Nome Antigo", fotoPerfil: "https://lh3.googleusercontent.com/velha", texto: "Agendada velha", mediaUrl: "", mediaTipo: "" }, criadoEm: Timestamp.now() });
const { browser, ctx } = await navegador({ mobile: true });
try {
  const p = await entrar(ctx, "ana", "feed.html"), erros = []; p.on("pageerror", (e) => erros.push(String(e)));
  await p.waitForSelector(".post-card", { timeout: 25000 });
  let ag; for (let i = 0; i < 20 && !ag?.exists; i++) { await p.waitForTimeout(500); ag = await db.doc("diario/dn_ag").get(); }
  ok(ag?.data()?.nome === PUB && ag.data().fotoPerfil === "", "agendada vencida sai com o nome e a foto do perfil de agora");
  await p.click("#btnComporFeed"); await p.waitForSelector("#pubTexto", { state: "visible" });
  const t0 = Date.now(); await p.fill("#pubTexto", "Publicação pela tela dn"); await p.click("#pubEnviar");
  let d; for (let i = 0; i < 20 && !d; i++) { await p.waitForTimeout(500); d = (await db.collection("diario").where("autorId", "==", U.ana).get()).docs.map((x) => x.data()).find((x) => x.texto === "Publicação pela tela dn"); }
  ok(d?.nome === PUB, "publicou com o nome do perfil: " + d?.nome);
  ok(Math.abs((d?.criadoEm?.toMillis() || 0) - t0) < 30000, "a data é a de agora");
  const card = p.locator(".post-card", { hasText: "Publicação da Dani" }).first();
  await card.locator(".acao.republicar").click(); await p.waitForTimeout(1500);
  ok((await db.doc(`republicacoes/dn_outro_${U.ana}`).get()).data()?.nome === PUB, "republicou com o nome do perfil");
  await card.locator(".acao.comentar").click(); const tx = p.locator(".folha.aberta textarea").first(); await tx.waitFor(); await tx.fill("Comentário dn"); await tx.press("Tab"); await p.locator(".folha.aberta form button[type=submit]").first().click();
  let c; for (let i = 0; i < 14 && !c; i++) { await p.waitForTimeout(500); c = (await db.collection("comentarios").where("postId", "==", "dn_outro").get()).docs[0]?.data(); }
  ok(c?.nome === PUB, "comentou com o nome do perfil: " + c?.nome);
  ok(!erros.length, "sem erro na página " + erros.join(" | "));
} finally { await browser.close(); }
process.exit(process.exitCode || 0);
