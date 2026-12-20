// Conexão presa no Wi-Fi (20/12/2026, relato do dono: "no Wi-Fi as mensagens e o entregue/lida não chegam, no 4G sim").
// A escuta da conversa fica "pendurada" (window.__hfTesteEscutaPresa: as respostas dela são ignoradas, como num Wi-Fi
// ruim sem erro nenhum). O vigia da conversa (mensagens-app.js conferirConversa) lê do servidor, vê que tem coisa mais
// nova (a Ana leu) e religa a rede do Firebase (firebase.js __hfReconectar). Sem problema, não religa à toa.
// Uso: node seed.mjs && node t-conexao-presa.mjs
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const ref = db.doc(`conversas/${U.conv}`);

const A = await navegador({ mobile: true });
const p = await entrar(A.ctx, "ana", `mensagens.html?conversa=${U.conv}`);
const erros = []; p.on("pageerror", (e) => erros.push(e.message));
const religou = []; p.on("console", (m) => { if (/Reconectando/.test(m.text())) religou.push(m.text()); });
await p.waitForTimeout(6000);
ok(await p.evaluate(() => typeof window.__hfReconectar === "function" && typeof window.__hfConferirConversa === "function"), "vigia e religar existem");

// Sem problema nenhum: conferir não religa à toa.
await p.evaluate(() => window.__hfConferirConversa());
await p.waitForTimeout(4000);
ok(religou.length === 0, "com a conexão boa, o vigia não religa à toa");

// Escuta pendurada + o Bruno leu (gravado no servidor): o vigia percebe e religa.
await p.evaluate(() => { window.__hfTesteEscutaPresa = true; });
await ref.set({ lidoEm: { [U.bruno]: FieldValue.serverTimestamp() }, atualizadoEm: FieldValue.serverTimestamp() }, { merge: true });
await p.waitForTimeout(1500);
await p.evaluate(() => window.__hfConferirConversa());
await p.waitForTimeout(6000);
ok(religou.length >= 1, "escuta atrasada em relação ao servidor: o Firebase foi religado " + religou.join(" | "));
// Religar de novo em seguida não acontece (espera 8 s entre uma e outra).
await p.evaluate(() => { window.__hfTesteEscutaPresa = false; return window.__hfReconectar("teste"); });
ok(religou.length === 1, "não religa duas vezes seguidas");
ok(!erros.length, "sem erros na página " + erros.join(" | "));
await A.browser.close();
