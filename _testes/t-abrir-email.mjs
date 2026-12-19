// Botão "Abrir o Gmail/Outlook/meu e-mail" (acesso.js ligarAbrirEmail, 20/12/2026): no celular abre o APLICATIVO.
// Android = endereço intent: com o pacote (e a página de reserva); outro provedor = app de e-mail padrão do celular;
// iPhone = endereço do app; computador = a página do provedor. Precisa só do servidor-csp.mjs.
import { chromium } from "playwright-core";
import { existsSync } from "node:fs";
const BASE = "http://127.0.0.1:5057/";
const UA = {
  android: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36",
  ios: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1",
  pc: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36",
};
let falhas = 0; const ok = (v, t) => { console.log((v ? "  ✔ " : "  ✘ ") + t); if (!v) falhas++; };
const nav = await chromium.launch({ executablePath: process.env.CHROMIUM || ["/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", "/opt/pw-browsers/chromium-1194/chrome-linux/chrome"].find((c) => existsSync(c)), args: ["--no-proxy-server"] });
async function botao(ua, email) {
  const ctx = await nav.newContext({ userAgent: UA[ua] }); const p = await ctx.newPage();
  await p.goto(BASE + "recuperar-senha.html");
  const r = await p.evaluate(async ([v, email]) => {
    const { ligarAbrirEmail } = await import("./" + v);
    const a = document.createElement("a"); a.hidden = true; document.body.append(a);
    ligarAbrirEmail(a, email);
    return { href: a.getAttribute("href"), texto: a.textContent, hidden: a.hidden, alvo: a.getAttribute("target"), clique: !!a.onclick };
  }, ["acesso.js?v=8", email]);
  await ctx.close(); return r;
}
let r = await botao("android", "ana@gmail.com");
ok(r.href.startsWith("intent:#Intent;") && r.href.includes("package=com.google.android.gm;") && !r.hidden, "Android + Gmail: abre o app do Gmail");
ok(r.href.includes("S.browser_fallback_url=" + encodeURIComponent("https://mail.google.com/mail/u/0/#inbox")), "Android + Gmail: sem o app, a página do Gmail");
ok(r.alvo === null && r.texto === "Abrir o Gmail", "Android: mesma aba (intent em aba nova falha) e texto certo");
r = await botao("android", "ana@hotmail.com");
ok(r.href.includes("package=com.microsoft.office.outlook;") && r.texto === "Abrir o Outlook", "Android + Hotmail: app do Outlook");
r = await botao("android", "ana@empresa.com.br");
ok(!r.hidden && r.href.includes("category=android.intent.category.APP_EMAIL") && !r.href.includes("package=") && r.texto === "Abrir meu e-mail", "Android + e-mail de outro provedor: app de e-mail padrão do celular");
r = await botao("android", "ana@uol.com.br");
ok(r.href.includes("APP_EMAIL") && r.href.includes(encodeURIComponent("https://email.uol.com.br/")), "Android + UOL (sem app próprio): app de e-mail, com a página do UOL de reserva");
r = await botao("ios", "ana@gmail.com");
ok(!r.hidden && r.clique && r.href === "https://mail.google.com/mail/u/0/#inbox" && r.texto === "Abrir o Gmail", "iPhone + Gmail: tenta o app (googlegmail://) e cai na página");
r = await botao("ios", "ana@empresa.com.br");
ok(!r.hidden && r.href === "message://" && r.texto === "Abrir o Mail", "iPhone + outro provedor: abre o app Mail");
r = await botao("pc", "ana@gmail.com");
ok(!r.hidden && r.href.startsWith("https://mail.google.com") && r.alvo === "_blank", "Computador + Gmail: página do Gmail em aba nova");
r = await botao("pc", "ana@empresa.com.br");
ok(r.hidden, "Computador + outro provedor: botão escondido");
r = await botao("android", "<img src=x>@gmail.com");
ok(!r.href.includes("<"), "e-mail estranho não entra no endereço");
await nav.close();
console.log(falhas + " falhas"); process.exit(falhas ? 1 : 0);
