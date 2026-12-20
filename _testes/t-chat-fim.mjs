// Conversa grudada no fim (20/12/2026, prints do dono): com o teclado abrindo a última mensagem continua logo acima do
// campo (antes a conversa ficava no meio, com o botão de descer por cima); conteúdo que cresce depois de desenhar também;
// quem rolou para cima não é puxado; etiqueta do dia mostra o dia certo ao rolar.
// Uso: node seed.mjs && node t-chat-fim.mjs
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, FieldValue, Timestamp } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const CONV = [U.ana, U.bruno].sort().join("_");
const col = db.collection(`conversas/${CONV}/mensagens`);
for (const d of (await col.get()).docs) await d.ref.delete();
// "hoje" = começo do dia (fuso do navegador) + 1 min, ou 2 h atrás se já passou disso; "ontem" = 24 h antes (de madrugada,
// 2 h atrás ainda era ontem e o teste falhava pela hora do relógio).
process.env.TZ = "America/Sao_Paulo"; const inicioDia = new Date(); inicioDia.setHours(0, 1, 0, 0);
const hoje = Math.max(inicioDia.getTime(), Date.now() - 2 * 3600e3), ontem = hoje - 24 * 3600e3;
for (let i = 0; i < 14; i++) await col.add({ remetenteId: i % 2 ? U.ana : U.bruno, texto: `ontem ${i}`, criadoEm: Timestamp.fromMillis(ontem + i * 60e3) });
await col.add({ remetenteId: U.bruno, texto: "", cartao: { tipo: "chamada", modo: "audio", resultado: "perdida", duracao: 0 }, criadoEm: Timestamp.fromMillis(ontem + 20 * 60e3) });
for (let i = 0; i < 14; i++) await col.add({ remetenteId: i % 2 ? U.ana : U.bruno, texto: `hoje ${i}`, criadoEm: Timestamp.fromMillis(hoje + i * 60e3) });
await db.doc(`conversas/${CONV}`).set({ atualizadoEm: FieldValue.serverTimestamp(), ultimaMensagem: "hoje 13", ultimaMensagemRemetenteId: U.ana }, { merge: true });

const A = await navegador({ mobile: true });
const p = await entrar(A.ctx, "ana", `mensagens.html?conversa=${CONV}`);
const erros = []; p.on("pageerror", (e) => erros.push(e.message));
await p.waitForSelector("body.chat-aberto", { timeout: 20000 });
await p.waitForFunction(() => document.querySelectorAll("#msgs .linha-msg").length >= 29, null, { timeout: 20000 });
await p.waitForTimeout(1500);
const dist = () => p.evaluate(() => { const el = document.getElementById("msgs"); return Math.round(el.scrollHeight - el.scrollTop - el.clientHeight); });
const botao = () => p.evaluate(() => !document.getElementById("irFim").hidden);
const ultimaAcimaDoCampo = () => p.evaluate(() => {
  const l = [...document.querySelectorAll("#msgs .linha-msg")].pop().getBoundingClientRect();
  return l.bottom <= document.getElementById("rodapeConversa").getBoundingClientRect().top + 1;
});
ok(await dist() <= 2 && !(await botao()), "abre no fim, sem o botão de descer (" + await dist() + ")");

const tam = p.viewportSize();
await p.tap("#texto");
await p.setViewportSize({ width: tam.width, height: tam.height - 320 }); // teclado abrindo
await p.waitForTimeout(700);
ok(await dist() <= 2 && await ultimaAcimaDoCampo(), "teclado aberto: a última mensagem fica logo acima do campo (" + await dist() + ")");
ok(!(await botao()), "teclado aberto: sem o botão de descer");

await p.evaluate(() => { const x = document.createElement("div"); x.style.height = "240px"; [...document.querySelectorAll("#msgs .linha-msg")].pop().appendChild(x); });
await p.waitForTimeout(500);
ok(await dist() <= 2, "mensagem que cresce depois de desenhar continua à vista (" + await dist() + ")");

await p.setViewportSize(tam); await p.waitForTimeout(700);
ok(await dist() <= 2 && !(await botao()), "teclado fechando: continua no fim, sem o botão (" + await dist() + ")");

// a pessoa rola para cima: não é puxada de volta
await p.evaluate(() => { const el = document.getElementById("msgs"); el.scrollTop = el.scrollTop - 700; });
await p.waitForTimeout(400);
await p.setViewportSize({ width: tam.width, height: tam.height - 320 }); await p.waitForTimeout(700);
ok(await dist() > 300 && await botao(), "quem rolou para cima fica onde estava e vê o botão de descer (" + await dist() + ")");
await p.setViewportSize(tam); await p.waitForTimeout(500);

// etiqueta do dia: mensagens de ontem no topo = "Ontem"
await p.evaluate(() => {
  const el = document.getElementById("msgs");
  const alvo = [...el.querySelectorAll(".linha-msg")].find((x) => /ontem 10/.test(x.textContent));
  el.scrollTop = alvo.offsetTop - 8; el.dispatchEvent(new Event("scroll"));
  el.scrollTop += 30;
});
await p.waitForTimeout(150);
const chip = (await p.textContent("#diaFlutuante")).trim();
ok(/Ontem/i.test(chip), "rolando nas mensagens de ontem a etiqueta diz \"Ontem\" (" + chip + ")");
await p.evaluate(() => { const el = document.getElementById("msgs"); const alvo = [...el.querySelectorAll(".linha-msg")].find((x) => /hoje 6/.test(x.textContent)); el.scrollTop = alvo.offsetTop - 8; });
await p.waitForTimeout(150);
const chip2 = (await p.textContent("#diaFlutuante")).trim();
ok(/Hoje/i.test(chip2), "rolando nas de hoje a etiqueta diz \"Hoje\" (" + chip2 + ")");
await p.screenshot({ path: "saida/chat-fim.png" });
ok(!erros.length, "sem erros na página" + (erros.length ? ": " + erros[0] : ""));
await A.browser.close();
