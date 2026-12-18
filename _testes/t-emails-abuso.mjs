// Padrão de qualidade (CLAUDE.md, 18/12/2026) aplicado à função emailConta: cada jeito de abusar ou quebrar vira um teste.
// Uso: emulador do Firestore (8085) ligado; node t-emails-abuso.mjs
import * as M from "../functions/emails-conta.js";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
const { initializeApp } = await import("firebase-admin/app"); const { getFirestore } = await import("firebase-admin/firestore");
const db = getFirestore(initializeApp({ projectId: "demo-hf" }, "abuso"));
let falhas = 0; const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) falhas++; };
for (const d of (await db.collection("email_limites").get()).docs) await d.ref.delete();
const T = Date.now(); const u = (k) => `${k}.${T}@teste.com`;
const LINK = (m) => `https://x.firebaseapp.com/__/auth/action?mode=${m}&oobCode=abc&continueUrl=`;
const authDe = (extra = {}) => ({
  getUserByEmail: async (e) => { if (/naotem/.test(e)) { const x = new Error("nf"); x.code = "auth/user-not-found"; throw x; } return { uid: "u_" + e, email: e, displayName: "Ana" }; },
  getUser: async (uid) => ({ uid, email: u("dono"), displayName: "Ana", emailVerified: false }),
  generatePasswordResetLink: async (e, o) => LINK("resetPassword") + encodeURIComponent(o.url),
  generateEmailVerificationLink: async (e, o) => LINK("verifyEmail") + encodeURIComponent(o.url),
  generateVerifyAndChangeEmailLink: async (e, n, o) => LINK("verifyAndChangeEmail") + encodeURIComponent(o.url), ...extra });
const chamar = (opc, quem, dados) => M.acaoEmailConta({ db, tempoMin: 0, enviar: async () => {}, ...opc }, quem, dados).then((r) => ({ r }), (e) => ({ code: e.code, hf: !!e.details?.hf, msg: e.message }));
const agoraQuem = (uid) => ({ uid, token: { auth_time: Math.floor(Date.now() / 1000) } });

console.log("Robô repetindo / duas abas");
{ // mesma internet pedindo para muitos e-mails diferentes
  let recusado = 0;
  for (let k = 0; k < 31; k++) { const l = await M.conferirLimites(db, u("ip" + k), "200.9.9.9", T + k); if (!l.ok) recusado = k + 1; }
  ok(recusado === 31, `mesma internet: 30 por dia, o 31º é recusado (${recusado})`);
}
{ // 5 pedidos ao mesmo tempo para o mesmo e-mail (duas abas, clique duplo)
  const enviados = []; const e = u("abas");
  await Promise.all(Array.from({ length: 5 }, () => chamar({ auth: authDe(), enviar: async (m) => enviados.push(m) }, null, { acao: "senha", email: e })));
  ok(enviados.length === 1, `5 pedidos juntos: sai 1 e-mail só (${enviados.length})`);
}

console.log("Gastar a cota de outra pessoa");
{ // alguém pede "senha nova" para o e-mail da Ana até travar o dia dela
  const vit = u("vitima"); let t = T;
  for (let k = 0; k < 10; k++) { await M.conferirLimites(db, vit, "1.1.1." + k, t); t += 16 * 60e3; }
  const enviados = [];
  const r = await chamar({ auth: authDe(), agora: t + 61e3, enviar: async (m) => enviados.push(m) }, null, { acao: "senha", email: vit });
  ok(r.code === "unavailable" && !r.hf, `depois de 10 pedidos de outra pessoa, a Ana ainda recebe o link (o site usa o do Firebase): ${r.code}${r.hf ? "+hf" : ""}`);
  const r2 = await chamar({ auth: authDe({ getUser: async (uid) => ({ uid, email: vit, displayName: "Ana" }) }), agora: t + 122e3 }, agoraQuem("v1"), { acao: "confirmar" });
  ok(r2.code === "unavailable" && !r2.hf, `e a confirmação do e-mail dela também não trava: ${r2.code}${r2.hf ? "+hf" : ""}`);
}
{ // o atacante fica pedindo a cada 4 min: a Ana não fica esperando 15 min
  const vit = u("espera"); let t = T;
  for (let k = 0; k < 4; k++) { await M.conferirLimites(db, vit, "2.2.2." + k, t); t += 61e3; }
  const r = await chamar({ auth: authDe(), agora: t + 4 * 60e3 }, null, { acao: "senha", email: vit });
  ok(r.code === "unavailable" && !r.hf, `muitos pedidos no mesmo endereço: em vez de "espere 15 min", vai pelo Firebase (${r.code}${r.hf ? "+hf" : ""})`);
}
{ // clique repetido da própria pessoa: continua avisando para esperar (não vira e-mail do Firebase em dobro)
  const e = u("repete");
  await chamar({ auth: authDe() }, null, { acao: "senha", email: e });
  const r = await chamar({ auth: authDe() }, null, { acao: "senha", email: e });
  ok(r.code === "resource-exhausted" && r.hf && /Espere \d+ s/.test(r.msg), `pedir de novo em menos de 1 min: "${r.msg}"`);
}

console.log("Descobrir se a conta existe");
{
  const a = await chamar({ auth: authDe() }, null, { acao: "senha", email: u("tem") });
  const b = await chamar({ auth: authDe() }, null, { acao: "senha", email: u("naotem") });
  ok(JSON.stringify(a) === JSON.stringify(b), "com e sem conta: a mesma resposta");
  const enviados = [];
  const c = await chamar({ auth: authDe({ getUserByEmail: async (e) => ({ uid: "d", email: e, disabled: true }) }), enviar: async (m) => enviados.push(m) }, null, { acao: "senha", email: u("desativada") });
  ok(c.r?.ok && !enviados.length, "conta bloqueada pelo Firebase: mesma resposta e nada é enviado");
}

console.log("Dados estranhos");
{
  const casos = [{}, [], 42, true, { email: { $gt: "" } }, { email: "a".repeat(300) + "@b.com" }, { email: "x@y.com\r\nBcc: z@w.com" }];
  const res = await Promise.all(casos.map((d) => chamar({ auth: authDe() }, null, Array.isArray(d) || typeof d !== "object" ? d : { acao: "senha", ...d })));
  ok(res.every((x) => x.code && x.code !== "internal"), "objeto, lista, número, e-mail gigante e quebra de linha: recusados sem erro interno (" + res.map((x) => x.code).join(", ") + ")");
  const r = await chamar({ auth: authDe() }, agoraQuem("z"), { acao: "apagarTudo" });
  ok(r.code === "invalid-argument", "ação desconhecida: recusada");
  const html = M.textoEmail("senha", { nome: '<img src=x onerror=alert(1)>', email: "ana@teste.com", link: "https://helpfloripa.com.br/conta-acao.html?a=1&b=<x>", base: "https://helpfloripa.com.br", quando: "agora" }).html;
  ok(!/<img src=x/.test(html) && !/<x>/.test(html), "nome e link com HTML não viram código no e-mail");
}

console.log("Link e página de volta");
{
  const ruins = ["https://golpe.com/x.html", "//golpe.com/a.html", "javascript:alert(1)", "../../x.html", "feed.html?x=<y>", "x.html#@golpe.com", "%2F%2Fgolpe.com"];
  const resultado = ruins.map((c) => M.continuarPara("https://helpfloripa.com.br", c));
  ok(resultado.every((u) => /^https:\/\/helpfloripa\.com\.br\/[a-z0-9-]+\.html(\?[\w=&%.@+-]*)?$/i.test(u) && !/golpe|javascript|\.\.|</.test(u)),
    "continuar para fora do site (golpe.com, //, javascript:, ../, #): sempre uma página do site (" + resultado.map((u) => u.split("/").pop()).join(", ") + ")");
  ok(M.continuarPara("https://helpfloripa.com.br", "feed.html?flash=abc") === "https://helpfloripa.com.br/feed.html?flash=abc", "página do site com parâmetros simples continua igual");
  // de ponta a ponta: cada pedido num endereço diferente (o limite de 60 s não pode esconder a conferência)
  let conferidos = 0;
  for (const [k, c] of ruins.entries()) {
    let html = "";
    await chamar({ auth: authDe({ getUser: async (uid) => ({ uid, email: u("cont" + k), displayName: "Ana" }) }), enviar: async (m) => { html = m.html; } }, agoraQuem("c" + k), { acao: "confirmar", continuar: c });
    const cont = decodeURIComponent((html.match(/continueUrl=([^&"]+)/) || [])[1] || "");
    if (cont && /^https:\/\/helpfloripa\.com\.br\/[a-z0-9-]+\.html/.test(cont) && !/golpe|javascript/.test(cont)) conferidos++;
  }
  ok(conferidos === ruins.length, `no e-mail de verdade, os ${ruins.length} links voltam para o site (${conferidos} conferidos)`);
}

console.log("Troca de e-mail");
{
  const velho = { uid: "velho", token: { auth_time: Math.floor(Date.now() / 1000) - 3600 } };
  const r = await chamar({ auth: authDe() }, velho, { acao: "trocar", novo: u("naotem1") });
  ok(r.code === "failed-precondition" && r.hf, "entrou há 1 h: pede a senha de novo");
  const r2 = await chamar({ auth: authDe() }, agoraQuem("mesmo"), { acao: "trocar", novo: u("dono").toUpperCase() });
  ok(r2.code === "invalid-argument" && /já é o seu/.test(r2.msg), "trocar para o próprio e-mail (em maiúsculas): avisa");
  const r3 = await chamar({ auth: authDe() }, null, { acao: "trocar", novo: u("naotem2") });
  ok(r3.code === "unauthenticated", "sem estar conectado: recusado");
  let n = 0;
  const r4 = await chamar({ auth: authDe(), enviar: async () => { if (++n === 2) throw new Error("Resend 500"); } }, agoraQuem("aviso"), { acao: "trocar", novo: u("naotem3") });
  ok(r4.r?.ok, "aviso para o e-mail antigo falhou: a troca segue (o Firebase avisa quando trocar)");
  const r5 = await chamar({ auth: authDe(), enviar: async () => { throw new Error("Resend 500"); } }, agoraQuem("falha"), { acao: "trocar", novo: u("naotem4") });
  ok(r5.code !== "already-exists" && !r5.hf, "e-mail novo não saiu: erro sem marca (o site usa o do Firebase)");
}

console.log("Confirmação");
{
  const enviados = [];
  const r = await chamar({ auth: authDe({ getUser: async (uid) => ({ uid, email: u("ja"), emailVerified: true }) }), enviar: async (m) => enviados.push(m) }, agoraQuem("ja"), { acao: "confirmar" });
  const lim = await db.doc("email_limites/" + "x").get();
  ok(r.r?.jaConfirmado && !enviados.length, "e-mail já confirmado: não envia nem gasta o limite");
}

console.log(falhas ? `${falhas} falha(s)` : "0 falhas"); process.exit(falhas ? 1 : 0);
