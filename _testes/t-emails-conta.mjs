// E-mails da conta pelo Help Floripa (functions/emails-conta.js + funcoes.js emailDaConta), com o Resend de mentira:
// senha nova (com e sem conta, limite de 60 s, link abre a página do site e troca a senha), confirmação do e-mail
// (reenviar na tela "Confirme seu e-mail" e abrir o link), troca de e-mail nas Configurações, e a chave desligada
// (cai no e-mail do Firebase, nada vai para o Resend).
// Uso: FUNCOES=1 ./emulador.sh + node servidor-csp.mjs + node email-falso.mjs; node t-emails-conta.mjs (roda o seed antes e depois).
import { execSync } from "node:child_process";
import { navegador, entrar } from "./nav.mjs";
// O e-mail vai com espaços invisíveis (&#8203;) no endereço, para o Gmail não pintar de link azul.
const limpo = (h) => String(h || "").replace(/&#8203;/g, "");
let falhas = 0; const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) falhas++; };
const BASE = "http://127.0.0.1:5057/", AUTH = "http://127.0.0.1:9099", RS = "http://127.0.0.1:5097";
const emails = async () => (await fetch(RS + "/__emails")).json();
const limpar = () => fetch(RS + "/__limpar", { method: "POST" });
const linkDe = (m) => (m.html.match(/href="([^"]*conta-acao\.html[^"]*)"/) || [])[1]?.replace(/&amp;/g, "&");
const esperarEmail = async (para, n = 1) => { for (let i = 0; i < 40; i++) { const e = (await emails()).filter((x) => x.to[0] === para); if (e.length >= n) return e.at(-1); await new Promise((r) => setTimeout(r, 250)); } return null; };
execSync("node seed.mjs", { stdio: "ignore" });
await limpar();

const ligar = (ctx) => ctx.addInitScript(() => { window.__hfEmailsProprios = true; });

// 1) senha nova
{
  const { browser, ctx } = await navegador({ mobile: true }); await ligar(ctx);
  const p = await ctx.newPage(); const erros = []; p.on("pageerror", (e) => erros.push(e.message));
  await p.goto(BASE + "recuperar-senha.html?email=ana@teste.com"); await p.waitForTimeout(1200);
  await p.click("#enviar");
  await p.waitForSelector("#etapaEnviado:not([hidden])", { timeout: 15000 }).catch(() => {});
  const m = await esperarEmail("ana@teste.com");
  ok(!!m, "senha nova: e-mail enviado pelo Help Floripa");
  ok(m?.from === "Help Floripa <noreply@helpfloripa.com.br>" && m?.subject === "Crie uma senha nova no Help Floripa", "remetente e assunto: " + m?.from + " · " + m?.subject);
  ok(/Olá, Ana/.test(m?.html || "") && /HELP/.test(m?.html || "") && /Criar senha nova/.test(m?.html || "") && m?.text?.includes("conta-acao.html"), "texto com o nome, a marca, o botão e a versão sem HTML");
  const link = linkDe(m || { html: "" });
  ok(!!link && link.startsWith(BASE + "conta-acao.html?mode=resetPassword&oobCode="), "link abre a página do site: " + (link || "").slice(0, 70));
  ok(/continueUrl=.*login\.html/.test(decodeURIComponent(link || "")), "depois volta para o login com o e-mail");
  await p.goto(link);
  await p.waitForSelector("#telaSenha:not([hidden])", { timeout: 10000 }).catch(() => {});
  ok((await p.textContent("#emailConta").catch(() => "")) === "ana@teste.com", "página “Criar senha nova” abre com a conta certa");
  await p.fill("#senha", "Kq8!vRt2mz"); await p.fill("#senha2", "Kq8!vRt2mz"); await p.click("#salvar");
  await p.waitForTimeout(2000);
  const r = await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=x`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: "ana@teste.com", password: "Kq8!vRt2mz", returnSecureToken: true }) }).then((x) => x.json());
  ok(!!r.idToken, "a senha nova funciona");

  // sem conta: mesma tela, nenhum e-mail
  const q = await ctx.newPage();
  await q.goto(BASE + "recuperar-senha.html?email=ninguem@teste.com"); await q.waitForTimeout(1000);
  await q.click("#enviar");
  await q.waitForSelector("#etapaEnviado:not([hidden])", { timeout: 15000 }).catch(() => {});
  ok(await q.isVisible("#etapaEnviado"), "e-mail sem conta: mesma tela de “enviado”");
  await q.waitForTimeout(800);
  ok(!(await emails()).some((x) => x.to[0] === "ninguem@teste.com"), "e-mail sem conta: nada é enviado");

  // limite de 60 s (outra aba, sem a espera guardada no aparelho)
  const c2 = await navegador({ mobile: true }); await ligar(c2.ctx);
  const s = await c2.ctx.newPage();
  await s.goto(BASE + "recuperar-senha.html?email=ana@teste.com"); await s.waitForTimeout(1000);
  await s.click("#enviar"); await s.waitForTimeout(2500);
  ok(/Muitas|Espere|vários|travad/i.test(await s.textContent("#avisoSenha").catch(() => "")) && (await emails()).filter((x) => x.to[0] === "ana@teste.com").length === 1, "pedir de novo antes de 60 s: avisa e não envia");
  ok(!erros.length, "sem erros na página " + erros.join(" | "));
  await c2.browser.close(); await browser.close();
}

// 2) confirmar o e-mail (conta nova sem confirmar)
{
  await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=x`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: "novo@teste.com", password: "teste123", displayName: "Nina Nova" }) });
  const { browser, ctx } = await navegador({ mobile: true }); await ligar(ctx);
  const p = await entrar(ctx, "novo", "verificar-email.html?continuar=feed.html");
  await p.waitForSelector("#reenviar", { timeout: 15000 }); await p.waitForTimeout(1500);
  await p.click("#reenviar");
  const m = await esperarEmail("novo@teste.com");
  ok(m?.subject === "Confirme seu e-mail no Help Floripa" && /Olá, Nina/.test(m?.html || ""), "confirmação: e-mail do Help Floripa com o nome");
  ok(/E-mail reenviado/.test(await p.textContent("#avisoVerif").catch(() => "")), "tela avisa que reenviou");
  const link = linkDe(m || { html: "" });
  ok(!!link && /mode=verifyEmail/.test(link) && /continueUrl=.*feed\.html/.test(decodeURIComponent(link)), "link de confirmação abre a página do site e segue para onde ia");
  const q = await ctx.newPage(); await q.goto(link); await q.waitForTimeout(3000);
  const u = await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=x`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: "novo@teste.com", password: "teste123", returnSecureToken: true }) }).then((x) => x.json());
  const info = await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:lookup?key=x`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ idToken: u.idToken }) }).then((x) => x.json());
  ok(info.users?.[0]?.emailVerified === true, "abrir o link confirma o e-mail");
  await browser.close();
}

// 3) trocar o e-mail nas Configurações
{
  const { browser, ctx } = await navegador({ mobile: true }); await ligar(ctx);
  const p = await entrar(ctx, "bruno", "configuracoes.html#seguranca");
  await p.waitForSelector("#cfgEmailTrocar", { timeout: 20000 }); await p.waitForTimeout(1500);
  await p.click("#cfgEmailTrocar");
  await p.fill("#emailNovo", "bruno.novo@teste.com"); await p.fill("#emailSenha", "teste123");
  await p.click("#emailSalvar");
  const m = await esperarEmail("bruno.novo@teste.com");
  ok(m?.subject === "Confirme o novo e-mail da sua conta Help Floripa" && /bruno\.novo@teste\.com/.test(limpo(m?.html)), "troca: e-mail vai para o endereço NOVO");
  const link = linkDe(m || { html: "" });
  ok(!!link && /mode=verifyAndChangeEmail/.test(link), "link da troca abre a página do site");
  const av = await esperarEmail("bruno@teste.com");
  ok(av?.subject === "Pediram para trocar o e-mail da sua conta Help Floripa" && /b\*\*\*o@teste\.com/.test(limpo(av?.html)) && !/bruno\.novo@/.test(limpo(av?.html)), "aviso para o e-mail ANTIGO no pedido, com o novo escondido (b***o@)");
  ok(/mode=resetPassword/.test(linkDe(av || { html: "" }) || ""), "aviso traz o botão para trocar a senha");
  const q = await ctx.newPage(); await q.goto(link); await q.waitForTimeout(3000);
  const r = await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=x`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: "bruno.novo@teste.com", password: "teste123", returnSecureToken: true }) }).then((x) => x.json());
  ok(!!r.idToken, "abrir o link troca o e-mail (entra com o novo)");
  const tq = await q.locator("#telaResultado").innerText().catch(() => "");
  const ent = await q.locator("#resBotoes a").first().getAttribute("href").catch(() => "");
  ok(/E-mail trocado/.test(tq) && /login\.html\?email=bruno\.novo%40teste\.com/.test(ent || ""), "depois da troca: 'Entrar com o e-mail novo' já preenchido");
  const q2 = await ctx.newPage(); await q2.goto(link); await q2.waitForTimeout(2500);
  const t2 = await q2.locator("#telaResultado").innerText().catch(() => "");
  ok(/não vale mais/i.test(t2) && !/E-mail trocado/.test(t2), "link da troca aberto de novo: avisa que já foi usado (não diz 'trocado')");
  await browser.close();
}

// 4) chave desligada: e-mail do Firebase, nada no Resend
{
  execSync("node seed.mjs", { stdio: "ignore" });
  await limpar();
  const { browser, ctx } = await navegador({ mobile: true });
  const p = await ctx.newPage();
  await p.goto(BASE + "recuperar-senha.html?email=ana@teste.com"); await p.waitForTimeout(1000);
  await p.click("#enviar");
  await p.waitForSelector("#etapaEnviado:not([hidden])", { timeout: 15000 }).catch(() => {});
  await p.waitForTimeout(800);
  const cods = (await (await fetch(`${AUTH}/emulator/v1/projects/demo-hf/oobCodes`)).json()).oobCodes || [];
  ok(!(await emails()).length && cods.some((c) => c.email === "ana@teste.com" && c.requestType === "PASSWORD_RESET"), "desligado: usa o e-mail do Firebase (como hoje)");
  await browser.close();
}

// 5) brechas fechadas
{
  const M = await import("../functions/emails-conta.js");
  ok(M.primeiroNome("www.golpe.com") === "" && M.primeiroNome("Clique:http://x") === "" && M.primeiroNome("Ana Maria") === "Ana" && M.primeiroNome("João") === "João", "nome no “Olá” só com letras (sem link de golpe pelo nome)");
  const N = M.normalizarEmail;
  ok(N(" Ana.Silva+hf@Gmail.com ") === "ana.silva+hf@gmail.com" && !N("a@b.com,evil.com") && !N("a@b.com, c@d.com") && !N('"x"@b.com') && !N("a<b@c.com") && !N("a..b@c.com") && !N("a@b"),
    "e-mail: só o formato comum (sem vírgula, aspas, < >, pontos seguidos)");
  const estranho = await M.acaoEmailConta({ auth: {}, db: null, enviar: async () => {} }, null, { acao: "senha", email: "joão@exemplo.com" }).then(() => "ok", (e) => e.code);
  const invalido = await M.acaoEmailConta({ auth: {}, db: null, enviar: async () => {} }, null, { acao: "senha", email: "nada" }).then(() => "ok", (e) => e.code + (e.details?.hf ? "+hf" : ""));
  const nulo = await M.acaoEmailConta({ auth: {}, db: null, enviar: async () => {} }, null, null).then(() => "ok", (e) => e.code);
  ok(estranho === "unavailable" && invalido === "invalid-argument+hf" && nulo === "unauthenticated", `e-mail fora do comum vai para o Firebase; aviso de propósito marcado (${estranho}, ${invalido}, ${nulo})`);
  const ip = (x) => M.ipDe({ headers: { "x-forwarded-for": x } });
  ok(ip("1.2.3.4, 200.1.1.1, 35.191.5.6") === "200.1.1.1" && ip("1.2.3.4, 200.1.1.1") === "200.1.1.1" && ip("200.1.1.1") === "200.1.1.1" && ip("9.9.9.9, 8.8.8.8, 200.1.1.1, 130.211.0.7") === "200.1.1.1",
    "IP: com e sem balanceador do Google, nunca usa o que o aparelho escreveu à esquerda");
  execSync("node seed.mjs", { stdio: "ignore" });
  await limpar();
  const chamar = async (dados) => { const t = Date.now(); const r = await fetch("http://127.0.0.1:5001/demo-hf/southamerica-east1/emailConta", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ data: dados }) }).then((x) => x.json()); return { r, ms: Date.now() - t }; };
  const com = await chamar({ acao: "senha", email: "bruno@teste.com" }), sem = await chamar({ acao: "senha", email: "nao.existe@teste.com" });
  ok(com.r.result?.ok && sem.r.result?.ok && com.ms >= 1450 && sem.ms >= 1450 && Math.abs(com.ms - sem.ms) < 900, `com e sem conta respondem igual e no mesmo tempo (${com.ms} × ${sem.ms} ms)`);
  // teto do dia: o site cai no e-mail do Firebase
  process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
  const { initializeApp } = await import("firebase-admin/app"); const { getFirestore } = await import("firebase-admin/firestore");
  const db = getFirestore(initializeApp({ projectId: "demo-hf" }, "emails"));
  const dia = new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
  await db.doc(`email_limites/_dia_${dia}`).set({ n: 90 });
  await limpar();
  const { browser, ctx } = await navegador({ mobile: true }); await ligar(ctx);
  const p = await ctx.newPage();
  await p.goto(BASE + "recuperar-senha.html?email=ana@teste.com"); await p.waitForTimeout(1000);
  await p.click("#enviar");
  await p.waitForSelector("#etapaEnviado:not([hidden])", { timeout: 20000 }).catch(() => {});
  const cods = (await (await fetch(`${AUTH}/emulator/v1/projects/demo-hf/oobCodes`)).json()).oobCodes || [];
  ok(await p.isVisible("#etapaEnviado") && !(await emails()).length && cods.some((c) => c.email === "ana@teste.com" && c.requestType === "PASSWORD_RESET"), "teto do dia cheio: a pessoa recebe o e-mail do Firebase (ninguém fica sem o link)");
  await db.doc(`email_limites/_dia_${dia}`).delete();
  await browser.close();

  // Resend ocupado (429): tenta de novo sozinho e o e-mail sai
  for (const d of (await db.collection("email_limites").get()).docs) await d.ref.delete();
  await limpar(); await fetch(RS + "/__falhar?status=429", { method: "POST" });
  const r429 = await chamar({ acao: "senha", email: "ana@teste.com" });
  ok(r429.r.result?.ok && (await emails()).some((x) => x.to?.[0] === "ana@teste.com"), "Resend ocupado (429): tenta de novo e o e-mail sai");

  // por endereço: a partir do 4º do dia, o site usa o e-mail do Firebase
  const t0 = Date.now(); const alvo = `escala${t0}@teste.com`; const res = [];
  for (let k = 0; k < 4; k++) res.push(await M.conferirLimites(db, alvo, "", t0 + k * 61e3));
  const depois = await M.conferirLimites(db, alvo, "", t0 + 3 * 61e3 + 15 * 60e3 + 1000);
  ok(res.slice(0, 3).every((x) => x.ok) && !res[3].ok && res[3].firebase && depois.ok, "por endereço: 3 no minuto a minuto, depois vai o do Firebase (ninguém trava o e-mail de outra pessoa)");

  // troca: o limite vem antes de dizer "já é de outra conta" (não dá para testar e-mails à vontade)
  const authFalso = { getUser: async (uid) => ({ uid, email: "dono@teste.com", displayName: "Dono" }), getUserByEmail: async (e) => ({ uid: "x", email: e }) };
  const quem = { uid: `tt${t0}`, token: { auth_time: Math.floor(Date.now() / 1000) } };
  const codigos = [];
  for (let k = 0; k < 4; k++) codigos.push(await M.acaoEmailConta({ auth: authFalso, db, enviar: async () => {} }, quem, { acao: "trocar", novo: `outro${k}.${t0}@teste.com` }).then(() => "ok", (e) => e.code));
  ok(codigos.slice(0, 3).every((c) => c === "already-exists") && codigos[3] === "resource-exhausted", `troca: depois de 3 tentativas para de responder se o e-mail tem conta (${codigos.join(", ")})`);

  // envio que falha não responde mais rápido (o erro rápido entregaria que a conta existe)
  const authCom = { getUserByEmail: async (e) => ({ uid: "y", email: e }), generatePasswordResetLink: async () => "https://x.firebaseapp.com/__/auth/action?mode=resetPassword&oobCode=abc" };
  const ti = Date.now();
  const cod = await M.acaoEmailConta({ auth: authCom, db, tempoMin: 600, enviar: async () => { throw new Error("Resend 500"); } }, null, { acao: "senha", email: `falha${t0}@teste.com` }).then(() => "ok", (e) => e.message);
  ok(cod === "Resend 500" && Date.now() - ti >= 580, `envio que falha espera o mesmo tempo (${Date.now() - ti} ms)`);
}

execSync("node seed.mjs", { stdio: "ignore" });
console.log(falhas ? `${falhas} falha(s)` : "0 falhas"); process.exit(falhas ? 1 : 0);
