// Entrar com @usuário ou celular + senha (functions/entrar.js e login.js). Padrão de qualidade: os jeitos de abusar
// viram verificação (adivinhar senha, descobrir se a conta existe pela mensagem ou pelo tempo, celular repetido em duas
// contas, conta desativada, limite por endereço e por @, e-mail nunca devolvido ao navegador).
// Uso: FUNCOES=1 ./emulador.sh + servidor-csp + seed; node t-entrar.mjs
import { navegador } from "./nav.mjs";
import { identificar, formasDoFone } from "../functions/entrar.js";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
process.env.FIREBASE_AUTH_EMULATOR_HOST ||= "127.0.0.1:9099";
const { initializeApp } = await import("firebase-admin/app");
const { getFirestore } = await import("firebase-admin/firestore");
const { getAuth } = await import("firebase-admin/auth");
const app = initializeApp({ projectId: "demo-hf" }, "entrar");
const db = getFirestore(app), auth = getAuth(app);
let falhas = 0; const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) falhas++; };
const FN = "http://127.0.0.1:5001/demo-hf/southamerica-east1/entrar";
let ipN = 1;
const chamar = async (id, senha, ip = `200.1.1.${ipN++}`) => {
  const t0 = Date.now();
  const r = await fetch(FN, { method: "POST", headers: { "Content-Type": "application/json", "X-Forwarded-For": ip }, body: JSON.stringify({ data: { acao: "entrar", id, senha } }) });
  const j = await r.json(); return { ...j, ms: Date.now() - t0 };
};
const limpar = async () => { for (const d of (await db.collection("email_limites").get()).docs) if (d.id.startsWith("lg_")) await d.ref.delete(); };
await limpar();

const ana = (await auth.getUserByEmail("ana@teste.com")).uid, bruno = (await auth.getUserByEmail("bruno@teste.com")).uid;
const dani = (await auth.getUserByEmail("dani@teste.com")).uid;
await db.doc(`usuarios/${ana}`).set({ telefone: "(48) 99111-2222" }, { merge: true });
// Bruno com o MESMO celular da Ana (o celular não é conferido no cadastro) e outra senha.
await db.doc(`usuarios/${bruno}`).set({ telefone: "48991112222" }, { merge: true });
await auth.updateUser(bruno, { password: "Bruno#123" });

console.log("Reconhecer o que foi digitado");
ok(identificar("@anasouza")?.tipo === "nick" && identificar("AnaSouza")?.valor === "anasouza", "@usuário com ou sem @, sem diferenciar maiúsculas");
ok(identificar("(48) 99111-2222")?.valor === "48991112222" && identificar("+55 48 99111-2222")?.valor === "48991112222" && identificar("048 99111 2222")?.valor === "48991112222", "celular com DDD, com +55 e com 0 na frente viram o mesmo número");
ok(!identificar("1234") && !identificar("ab") && !identificar("a b c") && !identificar("<script>") && !identificar("x".repeat(80)), "texto estranho, curto ou longo demais é recusado");
ok(formasDoFone("48991112222").length <= 10, "no máximo 10 formas do celular por busca (limite do Firestore)");

console.log("Servidor");
let r = await chamar("@anasouza", "teste123");
ok(!!r.result?.token, "@usuário + senha certa: entra (devolve o token)");
ok(r.result && Object.keys(r.result).join() === "token" && !JSON.stringify(r).includes("ana@teste.com"), "a resposta não traz o e-mail da pessoa");
r = await chamar("(48) 99111-2222", "teste123");
let dec = r.result?.token && JSON.parse(Buffer.from(r.result.token.split(".")[1], "base64url").toString());
ok(dec?.uid === ana, "celular + senha da Ana: entra na conta da Ana");
r = await chamar("+55 48 99111-2222", "Bruno#123");
dec = r.result?.token && JSON.parse(Buffer.from(r.result.token.split(".")[1], "base64url").toString());
ok(dec?.uid === bruno, "mesmo celular em duas contas: entra só na conta cuja senha bate (Bruno)");
const errada = await chamar("@anasouza", "senhaErrada1");
const naoExiste = await chamar("@ninguemaqui99", "senhaErrada1");
const foneNao = await chamar("(11) 98888-7777", "senhaErrada1");
ok(errada.error?.message === "Usuário, celular ou senha incorretos." && naoExiste.error?.message === errada.error?.message && foneNao.error?.message === errada.error?.message, "senha errada, @ que não existe e celular sem conta: a MESMA mensagem");
ok(Math.abs(errada.ms - naoExiste.ms) < 900 && naoExiste.ms >= 1100, `o tempo não entrega se a conta existe (${errada.ms} × ${naoExiste.ms} ms)`);
r = await chamar("ab", "x");
ok(/Digite seu e-mail, @usuário ou celular/.test(r.error?.message || ""), "texto inválido: pede e-mail, @ ou celular");
r = await chamar("@anasouza", "");
ok(/Digite a sua senha/.test(r.error?.message || ""), "sem senha: pede a senha");

console.log("Limites");
for (let i = 0; i < 8; i++) await chamar("@danimod", "errada" + i);
r = await chamar("@danimod", "teste123");
ok(/Muitas tentativas/.test(r.error?.message || "") && !r.result, "8 erros no mesmo @ (de endereços diferentes): até a senha certa espera");
const ip = "200.9.9.9";
let bloqueou = false;
for (let i = 0; i < 21; i++) { const x = await chamar("@semconta" + i, "x" + i, ip); if (/Muitas tentativas/.test(x.error?.message || "")) { bloqueou = i >= 20; break; } }
ok(bloqueou, "20 tentativas do mesmo endereço em 10 min: a 21ª espera");
await auth.updateUser(dani, { disabled: true }); await limpar();
r = await chamar("@danimod", "teste123");
ok(/desativada/.test(r.error?.message || ""), "conta desativada: avisa como no login por e-mail");
await auth.updateUser(dani, { disabled: false }); await limpar();

console.log("Tela de login");
const { browser, ctx } = await navegador({ mobile: true });
const pg = await ctx.newPage();
await pg.goto("http://127.0.0.1:5057/login.html");
ok((await pg.getAttribute("#email", "placeholder")) === "E-mail, @usuário ou celular" && (await pg.getAttribute("#email", "type")) === "text", "o campo diz E-mail, @usuário ou celular");
await pg.fill("#email", "@anasouza"); await pg.fill("#senha", "errada99");
await pg.click("#entrar"); await pg.waitForSelector("#avisoLogin:not([hidden])", { timeout: 15000 });
ok((await pg.textContent("#avisoLogin")).includes("Usuário, celular ou senha incorretos"), "senha errada pelo @: mensagem certa");
ok(!(await pg.getAttribute("#esqueci", "href")).includes("anasouza"), "“Esqueceu a senha?” não leva o @ como se fosse e-mail");
await pg.fill("#senha", "teste123"); await pg.click("#entrar");
await pg.waitForURL((u) => !u.pathname.endsWith("login.html"), { timeout: 20000 }).catch(() => {});
const quem = await pg.evaluate(async () => { const u = window.firebaseAuth?.currentUser; if (!u) return null; const t = await u.getIdTokenResult(); return { uid: u.uid, email: t.claims.email, conf: t.claims.email_verified }; }).catch(() => null);
ok(quem?.uid === ana && quem.email === "ana@teste.com" && quem.conf === true, "entrou pelo @ e a sessão tem o e-mail confirmado (as regras continuam valendo)");
await browser.close();
{
  const { browser: b2, ctx: c2 } = await navegador({ mobile: true });
  const p2 = await c2.newPage();
  await p2.goto("http://127.0.0.1:5057/login.html");
  await p2.fill("#email", "48 99111-2222"); await p2.fill("#senha", "teste123"); await p2.click("#entrar");
  await p2.waitForURL((u) => !u.pathname.endsWith("login.html"), { timeout: 20000 }).catch(() => {});
  ok(await p2.evaluate(() => window.firebaseAuth?.currentUser?.uid).catch(() => null) === ana, "entrou pelo celular");
  await b2.close();
}
{
  const { browser: b3, ctx: c3 } = await navegador({ mobile: true });
  const p3 = await c3.newPage();
  await p3.goto("http://127.0.0.1:5057/login.html");
  await p3.fill("#email", "ana@teste.com"); await p3.fill("#senha", "errada"); await p3.click("#entrar");
  await p3.waitForSelector("#avisoLogin:not([hidden])", { timeout: 15000 });
  ok((await p3.textContent("#avisoLogin")).includes("E-mail ou senha incorretos"), "pelo e-mail continua igual (direto no Firebase)");
  await p3.fill("#senha", "teste123"); await p3.click("#entrar");
  await p3.waitForURL((u) => !u.pathname.endsWith("login.html"), { timeout: 20000 }).catch(() => {});
  ok(await p3.evaluate(() => window.firebaseAuth?.currentUser?.uid).catch(() => null) === ana, "e entra pelo e-mail");
  await b3.close();
}
{
  // E-mail ainda não confirmado: entrar pelo @ leva à tela de confirmar, como pelo e-mail.
  await auth.updateUser(dani, { emailVerified: false }); await limpar();
  const { browser: b4, ctx: c4 } = await navegador({ mobile: true });
  const p4 = await c4.newPage();
  await p4.goto("http://127.0.0.1:5057/login.html");
  await p4.fill("#email", "@danimod"); await p4.fill("#senha", "teste123"); await p4.click("#entrar");
  await p4.waitForURL(/verificar-email/, { timeout: 20000 }).catch(() => {});
  ok(p4.url().includes("verificar-email.html"), "e-mail não confirmado: pelo @ cai na tela de confirmar o e-mail");
  await b4.close(); await auth.updateUser(dani, { emailVerified: true });
}
{
  // Servidor fora do ar: aviso claro, sem travar o botão.
  const { browser: b5, ctx: c5 } = await navegador({ mobile: true });
  await c5.route("**/southamerica-east1/entrar**", (r) => r.abort());
  const p5 = await c5.newPage();
  await p5.goto("http://127.0.0.1:5057/login.html");
  await p5.fill("#email", "@anasouza"); await p5.fill("#senha", "teste123"); await p5.click("#entrar");
  await p5.waitForSelector("#avisoLogin:not([hidden])", { timeout: 25000 }).catch(() => {});
  const t5 = await p5.textContent("#avisoLogin").catch(() => "");
  ok(/conexão|servidor|Não foi possível/i.test(t5) && !(await p5.isDisabled("#entrar")), `servidor fora: "${t5.trim()}" e o botão volta`);
  await b5.close();
}
await auth.updateUser(bruno, { password: "teste123" });
await db.doc(`usuarios/${bruno}`).update({ telefone: null }); await limpar();
console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo"); process.exit(falhas ? 1 : 0);
