// Limite por dia de curtidas, salvar, republicar e denúncias (ritmo.js → ritmo_rede/{uid}) pelas funções que as telas usam:
// com as regras de antes (ainda sem o contador), com as novas e com o limite estourado (recado certo e nada gravado).
// Uso: emulador + servidor-csp + seed; git show origin/main:firestore.rules > saida/noar.rules (opcional); node t-limite-rede.mjs
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
import { readFileSync, existsSync } from "node:fs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const regras = (content) => fetch("http://127.0.0.1:8085/emulator/v1/projects/demo-hf:securityRules", { method: "PUT", body: JSON.stringify({ rules: { files: [{ name: "firestore.rules", content }] } }) });
const fonte = readFileSync(new URL("../firestore.rules", import.meta.url), "utf8"), novas = fonte.replace("timestamp.date(2027, 1, 15)", "timestamp.date(2020, 1, 15)");
initializeApp({ projectId: "demo-hf" }); const db = getFirestore(), conta = db.doc(`ritmo_rede/${U.ana}`);
const PUBS = ["lr1", "lr2", "lr3", "lr4"];
const itens = (p) => ({ est: db.doc(`curtidas/${p}_${U.ana}`), salv: db.doc(`salvamentos/${p}_${U.ana}`), rep: db.doc(`republicacoes/${p}_${U.ana}`), den: db.doc(`denuncias/publicacao_${p}_${U.ana}`) });
for (const p of PUBS) { await db.doc(`diario/${p}`).set({ autorId: U.bruno, texto: "Publicação " + p, criadoEm: Timestamp.now() }); for (const r of Object.values(itens(p))) await r.delete(); }
await conta.delete();
const N = await navegador({ mobile: true }), p = await entrar(N.ctx, "ana", "feed.html"), erros = []; p.on("pageerror", (e) => erros.push(e.message));
await p.waitForFunction(() => window.firebaseAuth?.currentUser); await p.waitForTimeout(2500);
// Faz as quatro ações numa publicação, pelos módulos da própria página.
const faz = (post) => p.evaluate(async ({ post, bruno }) => {
  const url = (n) => performance.getEntriesByType("resource").map((e) => e.name).find((x) => x.includes("/" + n + "?")) || "./" + n;
  const R = await import(url("rede.js")), D = await import(url("denuncias.js")), espera = (ms) => new Promise((r) => setTimeout(r, ms)), r = {}, x = { id: post, autorId: bruno, texto: "x" };
  const recado = () => [...document.querySelectorAll(".toast, #toast, [role=status], [role=alert]")].map((e) => e.textContent).join(" | ");
  const t0 = performance.now();
  try { r.est = (await R.darEstrelas(x, 5)).minha; } catch (e) { r.est = R.erroAmigavel(e); }
  r.msEst = Math.round(performance.now() - t0);
  r.salv = await R.alternarSalvo(x); await espera(900); r.recadoSalv = recado();
  r.rep = await R.alternarRepublicar(x); await espera(200); r.recadoRep = recado();
  await D.abrirDenuncia({ fb: R.fb, eu: R.eu, tipo: "publicacao", alvoId: bruno, itemId: post, trecho: "x", podeBloquear: false });
  document.querySelector('.hf-den input[value="spam"]').click(); document.querySelector(".hf-den .env").click();
  for (let i = 0; i < 40 && !document.querySelector(".hf-den .ok, .hf-confirma"); i++) await espera(150);
  r.den = document.querySelector(".hf-den .ok") ? "enviada" : document.querySelector(".hf-confirma")?.textContent || "nada";
  document.querySelectorAll(".hf-den-fundo").forEach((e) => e.remove()); [...document.querySelectorAll(".hf-confirma button")].at(-1)?.click(); await espera(300);
  for (const k in r) if (typeof r[k] === "string") r[k] = r[k].replace(/\s+/g, " "); // os textos da tela usam espaço que não quebra
  return r;
}, { post, bruno: U.bruno });
const gravou = async (post) => { const o = {}; for (const [k, r] of Object.entries(itens(post))) o[k] = (await r.get()).exists; return o; };
const todos = (o, v) => Object.values(o).every((x) => x === v);

try {
  if (existsSync("saida/noar.rules")) {
    await regras(readFileSync("saida/noar.rules", "utf8"));
    const a = await faz("lr1"); ok(todos(await gravou("lr1"), true) && a.est === 5 && a.den === "enviada", "regras de antes: tudo continua gravando " + JSON.stringify(a));
    ok(!(await conta.get()).exists, "  sem contador ainda");
    const b = await faz("lr2"); ok(todos(await gravou("lr2"), true) && b.msEst < 1500, `  a 2ª curtida não espera o erro de novo (${b.msEst} ms)`);
  }
  await regras(novas);
  const c = await faz("lr3"), d = (await conta.get()).data() || {};
  ok(todos(await gravou("lr3"), true) && c.den === "enviada", "regras novas, depois da data: tudo grava " + JSON.stringify(c));
  ok(d.est === 1 && d.salv === 1 && d.rep === 1 && d.den === 1, "  e cada ação somou 1: " + JSON.stringify({ est: d.est, salv: d.salv, rep: d.rep, den: d.den }));
  // No limite, com o aparelho recém-aberto
  await conta.set({ inicio: Timestamp.fromMillis(Date.now() - 36e5), est: 1000, salv: 300, rep: 100, den: 30 });
  await p.reload(); await p.waitForFunction(() => window.firebaseAuth?.currentUser); await p.waitForTimeout(2500);
  const e = await faz("lr4");
  ok(todos(await gravou("lr4"), false), "no limite: nada é gravado " + JSON.stringify(await gravou("lr4")));
  ok(/limite de 1\.000 curtidas/.test(e.est) && /limite de 300 publicações salvas/.test(e.recadoSalv) && /limite de 100 republicações/.test(e.recadoRep) && /limite de 30 denúncias/.test(e.den), "  com o recado certo em cada uma " + JSON.stringify(e));
  ok(!((await db.doc(`usuarios/${U.ana}`).get()).data().salvos || []).includes("lr4") && e.salv === false, "  e a publicação não fica marcada como salva");
  ok(await p.evaluate(async (bruno) => { const u = performance.getEntriesByType("resource").map((x) => x.name).find((x) => x.includes("/rede.js?")); const R = await import(u); return (await R.darEstrelas({ id: "lr3", autorId: bruno }, 0)).minha; }, U.bruno) === 0 && !(await itens("lr3").est.get()).exists, "  tirar a curtida continua podendo");
  ok(!erros.length, "sem erro na página " + erros.join(" | "));
} finally {
  await regras(fonte); await N.browser.close();
  for (const x of PUBS) { await db.doc(`diario/${x}`).delete(); for (const r of Object.values(itens(x))) await r.delete(); } await conta.delete();
}
console.log(process.exitCode ? "\nCOM FALHAS" : "\nTudo certo"); process.exit();
