// Comunidade: publicar com foto, editar LOGO DEPOIS (dava erro), reservar e concluir; a data é sempre a do servidor.
// Uso: node t-comunidade-editar.mjs [storage]   ("storage" = STORAGE=1, fotos no emulador do Storage)
const COM_ST = process.argv[2] === "storage"; if (COM_ST) process.env.STORAGE = "1";
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { readFileSync, writeFileSync } from "node:fs";
import { execSync } from "node:child_process";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
const { navegador, entrar, garantirImagem, USUARIOS: U } = await import("./nav.mjs");
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const db = getFirestore(initializeApp({ projectId: "demo-hf" }));
const meus = async () => (await db.collection("comunidade").where("donoId", "==", U.ana).get()).docs;
for (const d of await meus()) await d.ref.delete();
if (COM_ST) {
  const rg = new URL("saida/regras-storage-teste.rules", import.meta.url).pathname;
  writeFileSync(rg, readFileSync(new URL("../firestore.rules", import.meta.url), "utf8").replaceAll("https://firebasestorage[.]googleapis[.]com/", "(https://firebasestorage[.]googleapis[.]com|http://127[.]0[.]0[.]1:9199)/"));
  execSync(`node trocar-regras.mjs ${rg}`);
}
const N = await navegador({ mobile: true });
try {
  const p = await entrar(N.ctx, "ana", "comunidade.html");
  const erros = []; p.on("pageerror", (e) => erros.push(e.message));
  await p.waitForSelector("#cmGrade", { timeout: 20000 }); await p.waitForTimeout(1500);
  const campo = (rot, t) => p.locator(".cm-campo", { hasText: rot }).locator(t);
  await p.locator(".cm-atalho.doacao").click(); await p.waitForSelector(".cm-form", { timeout: 10000 });
  await campo("Título", "input").fill("Mesa de teste do item cinco");
  await campo("O que é", "select").selectOption({ index: 1 });
  await campo("Descrição", "textarea").fill("Só retirar.");
  await p.setInputFiles("#cmArquivo", garantirImagem("saida/ce-1.png", 900, 700)); await p.waitForTimeout(1200);
  await p.check("#cmAceite"); await p.locator(".cm-form .cm-btn.pri").click();
  await p.waitForSelector(".cm-form", { state: "detached", timeout: 15000 }).catch(() => {});
  let d = (await meus())[0]?.data();
  ok(d?.fotos?.length === 1, "publicou com 1 foto");
  ok(d && d.criadoEm.isEqual(d.atualizadoEm) && Math.abs(Date.now() - d.atualizadoEm.toMillis()) < 60000, "a data é a do servidor");
  ok(COM_ST ? /comunidade%2F/.test(d?.fotos[0]) : /^data:image\//.test(d?.fotos[0] || ""), COM_ST ? "a foto foi para o Storage" : "a foto ficou no documento");
  const criado = d?.criadoEm;
  const abrir = async () => { await p.locator(".cm-card:visible", { hasText: "Mesa de teste do item cinco" }).first().click({ timeout: 8000 }); await p.waitForTimeout(800); };
  await abrir(); await p.getByRole("button", { name: /Editar/ }).first().click(); await p.waitForSelector(".cm-form", { timeout: 10000 });
  await campo("Descrição", "textarea").fill("Mudei a descrição logo depois.");
  await p.setInputFiles("#cmArquivo", garantirImagem("saida/ce-2.png", 800, 900)); await p.waitForTimeout(1200);
  if (!(await p.isChecked("#cmAceite"))) await p.check("#cmAceite");
  await p.locator(".cm-form .cm-btn.pri").click(); await p.waitForTimeout(3500);
  d = (await meus())[0].data();
  ok(d.descricao === "Mudei a descrição logo depois.", "editou logo depois de publicar");
  ok(d.fotos.length === 2, "a segunda foto entrou");
  ok(d.criadoEm.isEqual(criado) && d.atualizadoEm.toMillis() > criado.toMillis(), "a data de criação não mudou e a de atualização andou");
  if (await p.locator(".cm-form").count()) await p.reload();
  await p.waitForTimeout(800);
  await abrir(); await p.getByRole("button", { name: "Marcar como reservado" }).click(); await p.waitForTimeout(1500);
  ok((await meus())[0].data().status === "reservado", "marcou como reservado");
  ok(!erros.length, "sem erro na página" + (erros[0] ? ": " + erros[0] : ""));
} finally { await N.browser.close(); if (COM_ST) execSync("node trocar-regras.mjs main"); }
process.exit();
