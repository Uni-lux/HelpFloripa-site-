// Contas apagadas pela metade: apagar direto no banco deixava o perfil no ar e o @ ocupado. Painel → Usuários → "Contas
// apagadas" acha e limpa; conta inteira, da equipe, recém-criada ou desmarcada não é tocada.
// Precisa de FUNCOES=1 ./emulador.sh. Roda: FIRESTORE_EMULATOR_HOST=127.0.0.1:8085 node t-sobras-conta.mjs [claro]
process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore"; import { getAuth } from "firebase-admin/auth";
import { navegador, entrar } from "./nav.mjs";
initializeApp({ projectId: "demo-hf" }); const db = getFirestore(), auth = getAuth();
let falhas = 0; const ok = (c, t) => { console.log((c ? "  ✔ " : "  ✘ ") + t); if (!c) falhas++; };
const ha = async (c) => (await db.doc(c).get()).exists;
const velho = new Date(Date.now() - 5 * 864e5).toUTCString();
const login = async (uid, antigo) => { await auth.deleteUser(uid).catch(() => {}); await auth.importUsers([{ uid, email: `${uid.toLowerCase()}@teste.com`, metadata: { creationTime: antigo ? velho : new Date().toUTCString(), lastSignInTime: velho } }]); };
const perfil = (uid, nome, nickname) => db.doc(`perfis_publicos/${uid}`).set({ uid, nome, nickname, busca: [nome.toLowerCase()], criadoEm: Timestamp.now() });
const U = { bot: "sobrabotAAAAAAAAAAAA01", login: "sobraloginAAAAAAAAAA02", nova: "sobranovaAAAAAAAAAAA03", inteira: "sobrainteiraAAAAAAAA04" };

// 1) cadastro e login apagados: ficaram perfil, @, publicação, negócio e links
await perfil(U.bot, "Robo Sobrando", "robosobra"); await db.doc("nicknames/robosobra").set({ uid: U.bot });
await db.doc("diario/sobrapost1").set({ autorId: U.bot, texto: "oi", criadoEm: Timestamp.now() });
await db.doc(`negocios/${U.bot}_servicos`).set({ donoId: U.bot, tipo: "servicos", nome: "Negócio do robô" });
await db.doc(`contatos_perfil/${U.bot}_tiktok`).set({ uid: U.bot, tipo: "tiktok", valor: "x", ver: "todos" });
// 2) só o cadastro apagado (login antigo existe)
await login(U.login, true); await perfil(U.login, "Login Sobrando", "loginsobra"); await db.doc("nicknames/loginsobra").set({ uid: U.login });
// 3) no meio do cadastro agora  4) inteira, com um @ antigo preso
await login(U.nova, false); await perfil(U.nova, "Nova Agora", "novaagora"); await db.doc("nicknames/novaagora").set({ uid: U.nova });
await login(U.inteira, true); await perfil(U.inteira, "Conta Inteira", "inteira1"); await db.doc(`usuarios/${U.inteira}`).set({ nome: "Conta Inteira", nickname: "inteira1" });
await db.doc("nicknames/inteira1").set({ uid: U.inteira }); await db.doc("nicknames/inteiravelho").set({ uid: U.inteira });

const N = await navegador({ mobile: true, secoes: true });
if (process.argv.includes("claro")) await N.ctx.addInitScript(() => localStorage.setItem("hf-chat-config", JSON.stringify({ tema: "claro" })));
const p = await entrar(N.ctx, "admin", "admin.html#usuarios"); const erros = []; p.on("pageerror", (e) => erros.push(e.message));
const chamar = (d) => p.evaluate(async (d) => { const m = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-functions.js"); const f = m.getFunctions(window.firebaseApp, "southamerica-east1"); try { m.connectFunctionsEmulator(f, "127.0.0.1", 5001); } catch {} try { return (await m.httpsCallable(f, "apagarConta")(d)).data; } catch (e) { return { erro: e.code }; } }, d);
const bt = p.locator(".ad-bt", { hasText: "Contas apagadas" }); await bt.waitFor({ timeout: 30000 });
await bt.evaluate((b) => b.click()); await p.waitForSelector(".ad-modal .ad-multi", { timeout: 30000 });
const linha = (t) => p.locator(".ad-multi-op", { hasText: t });
ok(await linha("@robosobra").count() === 1 && await linha("@robosobra").locator("input").isChecked(), "a sobra aparece com o @, já marcada");
ok(await linha("@loginsobra").count() === 1 && !(await linha("@loginsobra").locator("input").isChecked()), "com login ainda vivo: aparece desmarcada");
ok(await linha("@inteiravelho").count() === 1 && !(await linha("@inteiravelho").locator("input").isChecked()), "@ antigo preso aparece desmarcado");
ok(await linha("@novaagora").count() === 0, "conta no meio do cadastro não aparece");
ok(await linha("@inteira1").count() === 0, "conta inteira não aparece");
await p.screenshot({ path: "saida/sobras.png" });
// outras sobras do emulador ficam de fora: só as deste teste
await p.locator(".ad-multi-op input").evaluateAll((l) => l.forEach((c) => { c.checked = /robosobra|inteiravelho/.test(c.closest("label").textContent); }));
await p.locator(".ad-modal button[type=submit]").click();
for (let i = 0; i < 60 && (await ha("nicknames/robosobra") || await ha("nicknames/inteiravelho")); i++) await p.waitForTimeout(500);
await p.waitForTimeout(800);
ok(!(await ha("nicknames/robosobra")) && !(await ha(`perfis_publicos/${U.bot}`)), "@ livre e perfil fora do ar");
ok(!(await ha("diario/sobrapost1")) && !(await ha(`negocios/${U.bot}_servicos`)) && !(await ha(`contatos_perfil/${U.bot}_tiktok`)), "publicação, negócio e redes também saíram");
ok(!(await ha("nicknames/inteiravelho")) && await ha("nicknames/inteira1") && await ha(`usuarios/${U.inteira}`), "@ preso liberado, a conta continua inteira");
ok(await ha("nicknames/loginsobra"), "desmarcada não foi tocada");
// pedido montado à mão: o servidor confere de novo
const r1 = await chamar({ acao: "limparSobras", uids: [U.inteira, U.nova], nicks: ["inteira1"] });
ok(r1.apagadas === 0 && r1.liberados === 0 && await ha(`usuarios/${U.inteira}`) && await ha(`perfis_publicos/${U.nova}`) && await ha("nicknames/inteira1"), "conta inteira ou nova não é apagada nem pedindo direto");
const eq = (await db.collection("admins").get()).docs.map((d) => d.id).slice(0, 5);
const r2 = await chamar({ acao: "limparSobras", uids: eq }); ok(!r2.apagadas, "ninguém da equipe é apagado");
ok((await chamar({ acao: "limparSobras", uids: ["../x"] })).erro === "functions/invalid-argument", "id estranho recusado");
const r3 = await chamar({ acao: "limparSobras", uids: [U.login] });
ok(r3.apagadas === 1 && !(await auth.getUser(U.login).catch(() => null)) && !(await ha("nicknames/loginsobra")), "marcada: o login também sai e o e-mail fica livre");
ok((await db.collection("admin_log").where("alvo", "==", U.bot).get()).docs.some((d) => /@robosobra/.test(d.get("detalhe"))), "fica no registro");
await N.browser.close();
const A = await navegador({}); const pa = await entrar(A.ctx, "ana", "sobre.html");
const r4 = await pa.evaluate(async () => { for (let i = 0; i < 60 && !window.firebaseAuth?.currentUser; i++) await new Promise((r) => setTimeout(r, 250)); const m = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-functions.js"); const f = m.getFunctions(window.firebaseApp, "southamerica-east1"); try { m.connectFunctionsEmulator(f, "127.0.0.1", 5001); } catch {} try { await m.httpsCallable(f, "apagarConta")({ acao: "sobras" }); return "abriu"; } catch (e) { return e.code; } });
ok(r4 === "functions/permission-denied", "quem não é dono não lista (" + r4 + ")");
ok(!erros.length, "sem erros " + erros.join(" | "));
await A.browser.close();
for (const u of Object.values(U)) { await auth.deleteUser(u).catch(() => {}); await db.doc(`usuarios/${u}`).delete(); await db.doc(`perfis_publicos/${u}`).delete(); }
for (const n of ["novaagora", "inteira1"]) await db.doc(`nicknames/${n}`).delete();
console.log(falhas ? `${falhas} falha(s)` : "tudo certo"); process.exit(falhas ? 1 : 0);
