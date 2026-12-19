// Proteções do cadastro contra ataques e falhas de verdade (padrão de qualidade, CLAUDE.md 18/12/2026):
// embutir em outro site (iframe normal/sandbox), desviar para site falso (?redirect=), injeção pelo nome/@,
// clique duplo no Criar, @ escolhido por outra pessoa no meio, servidor recusando ou caindo, sem internet,
// e-mail que já tem conta e nenhuma conta "pela metade" sobrando depois de um erro.
// Uso: FUNCOES=1 ./emulador.sh, servidor-csp.mjs e node seed.mjs antes; node t-cadastro-protecao.mjs
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";
import { navegador, BASE } from "./nav.mjs";
import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
initializeApp({ projectId: "demo-hf" });
let falhas = 0; const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) falhas++; };
const PAG = BASE + "cadastre-se.html";
const marca = Date.now().toString(36).slice(-5);
const alertas = [], erros = [];
const novo = async (opc = {}) => { const n = await navegador({ mobile: true, ...opc }); n.ctx.on("page", (pg) => { pg.on("dialog", (d) => { alertas.push(d.message()); d.dismiss(); }); pg.on("pageerror", (e) => erros.push(e.message)); }); return n; };
const contaDe = (email) => getAuth().getUserByEmail(email).catch(() => null);
const aviso = async (p) => ((await p.textContent("#avisoCadastro")) || "").trim();
const INGLES = /missing|insufficient|permission|internal|error|failed|network|denied/i;

// Preenche os 3 passos e para antes de "Criar minha conta".
async function preencher(p, { nome = "Lia Duarte", nick, email, url = PAG }) {
  await p.goto(url); await p.waitForSelector("#cadLocal select", { state: "attached" }); await p.waitForTimeout(500);
  await p.fill("#nome", nome); await p.fill("#nick", nick); await p.dispatchEvent("#nick", "input");
  await p.waitForFunction(() => /disponível/.test(document.getElementById("nickStatus").textContent), null, { timeout: 10000 }).catch(() => {});
  await p.evaluate(() => { document.getElementById("nascimento").value = "1994-03-09"; });
  await p.click("#continuar"); await p.waitForTimeout(400);
  await p.fill("#email", email); await p.fill("#telefone", "48991112222");
  await p.selectOption("#cadLocal select", "SC"); await p.waitForTimeout(400);
  await p.locator("#cadLocal input[role=combobox]").fill("florian"); await p.waitForTimeout(300);
  await p.locator("#cadLocal .hf-end-lista li").first().click();
  await p.click("#continuar"); await p.waitForTimeout(400);
  await p.fill("#senha", "Vento!Mar_8264"); await p.fill("#confirmar", "Vento!Mar_8264");
  await p.click(".cad-termos .ct-caixa");
}
const esperarFim = (p) => Promise.race([
  p.waitForURL(/verificar-email/, { timeout: 20000 }),
  p.waitForFunction(() => document.getElementById("avisoCadastro")?.classList.contains("erro"), null, { timeout: 20000 })
]).catch(() => {});

console.log("Embutir em outro site (clickjacking)");
{
  const { browser, ctx } = await novo();
  let golpeHtml = "";
  await ctx.route("https://golpe.test/**", (r) => r.fulfill({ contentType: "text/html", body: golpeHtml }));
  for (const [nome, attrs] of [["iframe normal", ""], ["sandbox com scripts, sem sair do quadro", 'sandbox="allow-scripts allow-forms allow-same-origin"'], ["sandbox SEM scripts", 'sandbox="allow-forms"']]) {
    golpeHtml = `<!doctype html><title>Cadastre-se e ganhe</title><iframe ${attrs} src="${PAG}" width="400" height="700"></iframe>`;
    const pg = await ctx.newPage();
    await pg.goto("https://golpe.test/").catch(() => {});
    await pg.waitForTimeout(3500);
    const f = pg.frames().find((x) => x.url().includes("cadastre-se.html"));
    const vis = f ? await f.evaluate(() => getComputedStyle(document.documentElement).display !== "none").catch(() => null) : null;
    const saiu = pg.url().startsWith(PAG), branco = !!f && vis === false;
    ok(saiu || branco, `${nome}: ${saiu ? "sai do quadro e abre sozinha" : branco ? "carregou no quadro e ficou em branco" : !f ? "o quadro não carregou (teste inválido)" : "VISÍVEL dentro do site de golpe"}`);
    await pg.close();
  }
  const pg = await ctx.newPage(); await pg.goto(PAG); await pg.waitForTimeout(1500);
  ok(await pg.evaluate(() => getComputedStyle(document.documentElement).display !== "none") && await pg.isVisible("#formCadastro"), "aberta normalmente: aparece e o formulário está lá");
  await browser.close();
}

console.log("Desvio para site falso (?redirect=)");
{
  const golpes = ["https://golpe.test/x.html", "//golpe.test/index.html", "https://helpfloripa.com.br.golpe.test/", "javascript:alert(1)",
    "data:text/html,<script>alert(1)</script>", "/\\golpe.test/index.html", "index.html/../../golpe.html", "%2F%2Fgolpe.test"];
  const { browser, ctx } = await novo();
  const pg = await ctx.newPage();
  let seguro = 0;
  for (const g of golpes) {
    await pg.goto(`${PAG}?redirect=${encodeURIComponent(g)}`); await pg.waitForTimeout(700);
    const h = await pg.getAttribute("#linkLogin", "href");
    if (!/golpe|javascript|data:/i.test(decodeURIComponent(h || ""))) seguro++; else console.log("    ->", g, "=>", h);
  }
  ok(seguro === golpes.length, `"Entrar" com ${golpes.length} redirecionamentos de golpe: ${seguro} continuam no site`);
  await browser.close();
  // conta criada de verdade com redirect de golpe: depois de criar vai para o verificar-email com destino do site
  const N = await novo(); const p = await N.ctx.newPage();
  const email = `rd${marca}@teste.com`;
  await preencher(p, { nick: "rd" + marca, email, url: `${PAG}?redirect=${encodeURIComponent("https://golpe.test/x.html")}` });
  await p.click("#criar"); await esperarFim(p);
  const u = decodeURIComponent(p.url());
  ok(/verificar-email\.html\?continuar=index\.html/.test(u) && !/golpe/.test(u), `conta criada com redirect de golpe: ${u.replace(BASE, "")}`);
  await N.browser.close();
}

console.log("Injeção pelo nome e pelo @");
{
  const { browser, ctx } = await novo(); const p = await ctx.newPage();
  await p.goto(PAG); await p.waitForSelector("#cadLocal select", { state: "attached" }); await p.waitForTimeout(500);
  await p.fill("#nome", `Lia <img src=x onerror=alert('nome')> Duarte`);
  await p.evaluate(() => { const n = document.getElementById("nick"); n.value = "<b>x</b>"; n.dispatchEvent(new Event("input")); });
  ok(/letras, números/.test(await p.textContent("#nickStatus")) && !(await p.locator("#nickStatus b").count()), "@ com código: recusado e mostrado como texto");
  await p.fill("#nick", "inj" + marca); await p.dispatchEvent("#nick", "input");
  await p.waitForFunction(() => /disponível/.test(document.getElementById("nickStatus").textContent), null, { timeout: 10000 }).catch(() => {});
  await p.evaluate(() => { document.getElementById("nascimento").value = "1994-03-09"; });
  await p.click("#continuar"); await p.waitForTimeout(400);
  const passo = await p.evaluate(() => Number(document.querySelector(".cad-passo:not([hidden])")?.dataset.passo));
  ok(passo === 1 && /sinais/.test(await aviso(p)) && !(await p.locator("#avisoCadastro img").count()), `nome com código: fica no passo 1 com o aviso ("${await aviso(p)}")`);
  ok(!alertas.length, `nenhum código rodou (${alertas.length} alertas)`);
  await browser.close();
  // o servidor também recusa (app alterado que pula a tela): conferido no t-perfil-servidor.mjs
}

console.log("Clique duplo e @ escolhido por outra pessoa no meio");
{
  const { browser, ctx } = await novo(); const p = await ctx.newPage();
  const email = `dup${marca}@teste.com`;
  await preencher(p, { nick: "dup" + marca, email });
  let pedidos = 0; await p.route(/accounts:signUp/, async (r) => { pedidos++; await new Promise((ok) => setTimeout(ok, 600)); await r.continue(); });
  await p.evaluate(() => { const b = document.getElementById("criar"); b.click(); b.click(); b.click(); });
  await esperarFim(p);
  ok(pedidos === 1, `3 cliques seguidos no Criar: ${pedidos} conta(s) pedida(s)`);
  await browser.close();
}
{
  const { browser, ctx } = await novo(); const p = await ctx.newPage();
  const email = `rou${marca}@teste.com`, nick = "rou" + marca;
  await preencher(p, { nick, email });
  // outra pessoa pega o @ depois de aparecer "disponível" e antes do clique
  await getFirestore().doc(`nicknames/${nick}`).set({ uid: "outra-pessoa" });
  await p.click("#criar"); await esperarFim(p);
  ok(/acabou de ser escolhido/.test(await aviso(p)) && !(await contaDe(email)), "@ roubado no meio: avisa e não fica conta pela metade");
  ok(await p.isEnabled("#criar") && !(await p.locator("#criar.carregando").count()), "botão volta a funcionar para tentar de novo");
  await getFirestore().doc(`nicknames/${nick}`).delete();
  await browser.close();
}

console.log("Servidor recusando, caindo e sem internet");
for (const [nome, rota, espera] of [
  ["servidor com erro interno", (r) => r.fulfill({ status: 500, contentType: "application/json", body: JSON.stringify({ error: { status: "INTERNAL", message: "INTERNAL" } }) }), /falar com o servidor/],
  ["servidor sem resposta (rede caiu)", (r) => r.abort("failed"), /falar com o servidor/],
  ["servidor recusando de propósito", (r) => r.fulfill({ status: 400, contentType: "application/json", body: JSON.stringify({ error: { status: "INVALID_ARGUMENT", message: "Escreva um nome de verdade." } }) }), /Escreva um nome de verdade/]
]) {
  const { browser, ctx } = await novo(); const p = await ctx.newPage();
  const k = nome.slice(0, 3).replace(/\W/g, "");
  const email = `${k}${marca}${Math.random().toString(36).slice(2, 5)}@teste.com`;
  await preencher(p, { nick: `${k}${marca}${Math.random().toString(36).slice(2, 5)}`, email });
  await p.route(/\/perfil(\?|$)/, rota);
  await p.click("#criar"); await esperarFim(p); await p.waitForTimeout(800);
  const t = await aviso(p);
  ok(espera.test(t) && !INGLES.test(t), `${nome}: "${t}"`);
  ok(!(await contaDe(email)), `${nome}: a conta criada no meio foi desfeita`);
  await browser.close();
}
{
  const { browser, ctx } = await novo(); const p = await ctx.newPage();
  const email = `off${marca}@teste.com`;
  await preencher(p, { nick: "off" + marca, email });
  await ctx.setOffline(true);
  await p.click("#criar"); await esperarFim(p); await p.waitForTimeout(800);
  const t = await aviso(p);
  ok(/conexão|internet/i.test(t) && !INGLES.test(t), `sem internet ao criar: "${t}"`);
  await ctx.setOffline(false);
  ok(!(await contaDe(email)), "sem internet: nenhuma conta criada");
  await browser.close();
}

console.log("E-mail que já tem conta");
{
  const { browser, ctx } = await novo(); const p = await ctx.newPage();
  await preencher(p, { nick: "rep" + marca, email: "ana@teste.com" });
  await p.click("#criar"); await esperarFim(p);
  ok(/já tem uma conta/.test(await aviso(p)) && !(await getFirestore().doc(`nicknames/rep${marca}`).get()).exists, "e-mail repetido: avisa e o @ não fica reservado");
  await browser.close();
}

ok(!erros.length, `sem erros de JavaScript nas páginas${erros.length ? ": " + erros.slice(0, 3).join(" | ") : ""}`);
console.log(falhas ? `${falhas} falha(s)` : "0 falhas");
process.exit(falhas ? 1 : 0);
