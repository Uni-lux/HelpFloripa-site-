// Conversor de cidades antigas (local-conta.js): negócio/anúncio com a cidade só em texto vira
// { cidade, uf, cidadeIbge } pelo servidor (função negocios), sem erro de permissão.
import { navegador, entrar, USUARIOS } from "./nav.mjs";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
const db = getFirestore(initializeApp({ projectId: "demo-hf" }));
let falhas = 0; const ok = (c, t) => { console.log((c ? "ok  " : "FALHOU ") + t); if (!c) falhas++; };
const uid = USUARIOS.bruno;
await db.doc(`negocios/${uid}_servicos`).set({ cidade: "florianopolis", uf: FieldValue.delete(), cidadeIbge: FieldValue.delete() }, { merge: true });
const an = db.collection("anuncios").doc("conv_teste");
await an.set({ donoId: uid, tipo: "imovel", titulo: "Casa teste", cidade: "São José/SC", ativo: true, finalidade: "aluguel", categoria: "casa", criadoEm: new Date(), atualizadoEm: new Date() });
const { browser, ctx } = await navegador();
const erros = [];
const p = await entrar(ctx, "bruno", "index.html");
p.on("console", (m) => { if (/Não converteu/.test(m.text())) erros.push(m.text()); });
let n = null, a = null;
for (let i = 0; i < 30; i++) {
  await p.waitForTimeout(1000);
  n = (await db.doc(`negocios/${uid}_servicos`).get()).data(); a = (await an.get()).data();
  if (n.cidadeIbge && a.cidadeIbge) break;
}
ok(n.cidadeIbge === 4205407 && n.uf === "SC" && n.cidade === "Florianópolis", "negócio convertido: " + JSON.stringify([n.cidade, n.uf, n.cidadeIbge]));
ok(a.cidadeIbge === 4216602 && a.uf === "SC", "anúncio convertido: " + JSON.stringify([a.cidade, a.uf, a.cidadeIbge]));
ok(!erros.length, "sem erro de permissão no console " + erros.join(" | "));
await an.delete(); await browser.close();
console.log(falhas ? `${falhas} falha(s)` : "0 falhas"); process.exit(falhas ? 1 : 0);
