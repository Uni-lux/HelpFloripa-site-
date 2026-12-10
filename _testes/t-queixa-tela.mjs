// Reclamação pela tela, com o servidor (função "avaliacoes"): Gui reclama da Fabi pela vitrine (botão "Reclamar"),
// a Fabi responde publicamente na página Reclamações e o Gui marca como resolvida.
// Uso: FUNCOES=1 ./emulador.sh, node servidor-csp.mjs e node seed.mjs antes.
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";

const db = getFirestore(initializeApp({ projectId: "demo-hf" }, "adm"));
let falhas = 0;
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) falhas++; };
const NEG = `${U.fabi}_servicos`, QID = `${NEG}_${U.gui}`;
const par = (a, b) => (a < b ? `${a}_${b}` : `${b}_${a}`);
const AID = `n_${NEG}_${U.hele}`;
async function limpar() { await db.doc(`queixas/${QID}`).delete(); await db.doc(`cotas/${U.gui}`).delete(); await db.doc(`avaliacoes/${AID}`).delete(); await db.doc(`reclamacoes/${AID}`).delete(); }
// Gui e Fabi com cidade (senão a janela "complete sua cidade" fica na frente).
for (const u of [U.gui, U.fabi, U.hele]) for (const c of ["usuarios", "perfis_publicos"]) await db.doc(`${c}/${u}`).set({ cidade: "Florianópolis", uf: "SC", cidadeIbge: 4205407 }, { merge: true });
await limpar();
await db.doc(`conversas/${par(U.gui, U.fabi)}`).set({ participantes: [U.gui, U.fabi].sort(), falaram: { [U.gui]: true } }, { mergeFields: ["participantes", "falaram"] });

const B = await navegador({ mobile: true });
let p = await entrar(B.ctx, "gui", `servicos.html?negocio=${NEG}`);
await p.waitForSelector(".vt-btn.reclamar", { timeout: 30000 });
await p.locator(".vt-btn.reclamar").first().click();
await p.waitForSelector(".qx-motivos button", { timeout: 15000 });
await p.locator(".qx-motivos button", { hasText: "Atraso" }).click();
await p.locator(".hf-aval textarea").fill("A diarista não apareceu no dia combinado e não avisou.");
await p.locator(".hf-aval .pri.vermelho").click();
let q = null;
for (let i = 0; i < 30 && !q; i++) { await p.waitForTimeout(500); const s = await db.doc(`queixas/${QID}`).get(); q = s.exists ? s.data() : null; }
ok(q?.status === "aberta" && q.motivo === "atraso" && q.alvoId === U.fabi, "reclamação aberta pela tela (servidor)");
ok(((await db.doc(`cotas/${U.gui}`).get()).data() || {}).n === 1, "cota contou 1");
// Segunda vez: o servidor recusa e a janela mostra o motivo.
await p.goto(p.url().replace(/reclamacoes\.html.*/, `servicos.html?negocio=${NEG}`));
await p.waitForSelector(".vt-btn.reclamar", { timeout: 30000 });
await p.locator(".vt-btn.reclamar").first().click();
await p.waitForTimeout(2500);
const txtJanela = await p.evaluate(() => document.body.innerText);
ok(/aberta/i.test(txtJanela), "segunda reclamação: avisa que já tem uma aberta");
await p.close();

// A Fabi responde na página Reclamações.
p = await entrar(B.ctx, "fabi", `reclamacoes.html?negocio=${encodeURIComponent(NEG)}`);
await p.waitForFunction(() => [...document.querySelectorAll("button")].some((b) => /Responder publicamente/.test(b.textContent)), null, { timeout: 30000 }).catch(async () => {
  await p.locator(".rec-card").first().click().catch(() => {});
  await p.waitForFunction(() => [...document.querySelectorAll("button")].some((b) => /Responder publicamente/.test(b.textContent)), null, { timeout: 15000 });
});
await p.locator("button", { hasText: "Responder publicamente" }).first().click();
await p.locator("textarea[id^=resp_]").fill("Desculpe! Houve um problema com o carro. Vamos remarcar sem custo.");
await p.locator("button.botao", { hasText: "Publicar resposta" }).click();
await p.waitForTimeout(2500);
ok(/remarcar sem custo/.test((await db.doc(`queixas/${QID}`).get()).data().resposta || ""), "a Fabi respondeu pela tela (servidor)");
await p.close();

// O Gui marca como resolvida.
p = await entrar(B.ctx, "gui", `reclamacoes.html?negocio=${encodeURIComponent(NEG)}`);
await p.waitForFunction(() => [...document.querySelectorAll("button")].some((b) => /Marcar como resolvida/.test(b.textContent)), null, { timeout: 30000 }).catch(async () => {
  await p.locator(".rec-card").first().click().catch(() => {});
  await p.waitForFunction(() => [...document.querySelectorAll("button")].some((b) => /Marcar como resolvida/.test(b.textContent)), null, { timeout: 15000 });
});
await p.locator("button", { hasText: "Marcar como resolvida" }).first().click();
await p.waitForTimeout(2500);
ok((await db.doc(`queixas/${QID}`).get()).data().status === "resolvida", "o Gui marcou como resolvida pela tela (servidor)");
await p.screenshot({ path: "saida/queixa-tela.png" });

// Nota de 1 estrela da Hele (reclamação pela nota): a Fabi responde e a Hele marca como resolvida.
await db.doc(`avaliacoes/${AID}`).set({ tipo: "negocio", autorId: U.hele, autorNome: "Helena", alvoId: U.fabi, negocioId: NEG, nota: 1, comentario: "Quebrou um vaso e não quis pagar.", chaves: [`neg_${NEG}`], criadoEm: Timestamp.now() });
// Um navegador (aparelho) para cada pessoa: a página guarda a lista e as respostas no aparelho por alguns minutos.
const abertos = [];
for (const [quem, botao] of [["fabi", "Responder publicamente"], ["hele", "Marcar como resolvida"]]) {
  const B2 = await navegador({ mobile: true }); abertos.push(B2);
  p = await entrar(B2.ctx, quem, `reclamacoes.html?negocio=${encodeURIComponent(NEG)}`);
  await p.waitForSelector(".rec-card", { timeout: 30000 });
  await p.locator(".rec-card", { hasText: "Quebrou um vaso" }).first().click();
  await p.waitForFunction((t) => [...document.querySelectorAll("button")].some((b) => b.textContent.includes(t)), botao, { timeout: 15000 });
  await p.locator("button", { hasText: botao }).first().click();
  if (quem === "fabi") { await p.locator("textarea[id^=resp_]").fill("Sentimos muito, vamos ressarcir o vaso."); await p.locator("button.botao", { hasText: "Publicar resposta" }).click(); }
  await p.waitForTimeout(2500);
  await p.close();
}
const rr = (await db.doc(`reclamacoes/${AID}`).get()).data() || {};
ok(rr.autorId === U.fabi && /ressarcir/.test(rr.texto || ""), "nota de 1 estrela: a Fabi respondeu pela tela (servidor)");
ok(rr.resolvido === true, "nota de 1 estrela: a Hele marcou como resolvida pela tela (servidor)");

await limpar();
await B.browser?.close?.(); for (const x of abertos) await x.browser.close();
console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo.");
process.exit(falhas ? 1 : 0);
