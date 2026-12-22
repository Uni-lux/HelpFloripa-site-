// Varreduras de 22/12/2026 (Mensagens, gavetas, negócio): voltar do celular, sem internet, dois toques, bloqueio e solicitação.
// Uso: node seed.mjs && node t-varredura-chat.mjs [1,2,3,4,5]  (a 3 e a 4 usam a mesma conversa: não juntas em janelas separadas)
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, FieldValue } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U, BASE } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const P = (process.argv[2] || "1,2,3,4,5").split(","), erros = [];
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
process.on("uncaughtException", (e) => { console.log("  ✘", String(e.message).split("\n")[0]); process.exit(1); });
const espera = async (f, t = 8000) => { const fim = Date.now() + t; while (Date.now() < fim) { if (await f().catch(() => false)) return true; await new Promise((r) => setTimeout(r, 200)); } return false; };
const pronto = async (p) => { p.on("pageerror", (e) => erros.push(e.message)); await p.waitForFunction(() => document.getElementById("carregandoApp")?.hidden); await p.waitForTimeout(2300); return p; };
const gav = (p) => p.locator(".pv-fundo:not([data-sem-voltar]) .pv-gaveta");
const menu = async (p) => { await p.locator("#btnMenuConversa").tap(); await p.waitForTimeout(500); };
const op = (p, t) => gav(p).locator(".op-lin, .op-at", { hasText: t }).first();
const aviso = (p) => p.locator(".toast, #toast").last().textContent().catch(() => "");
const base = BASE || "http://127.0.0.1:5057/";

if (P.includes("1")) {
  console.log("Voltar do celular depois de classificar pela seleção");
  const N = await navegador({ mobile: true }), p = await pronto(await entrar(N.ctx, "ana", "mensagens.html"));
  const b = await p.locator("#listaConversas .conv-item[data-outro]").first().boundingBox(), c = await N.ctx.newCDPSession(p);
  await c.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: b.x + 120, y: b.y + 30 }] }); await p.waitForTimeout(700);
  await c.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await p.waitForTimeout(700);
  await p.locator("#selMais").tap(); await p.waitForTimeout(500);
  await p.locator("#menuMsg button", { hasText: "Classificar" }).tap(); await p.waitForTimeout(1200);
  ok(await gav(p).count() === 1, "a gaveta abre e fica");
  await p.goBack(); ok(await espera(async () => await gav(p).count() === 0, 1500) && /mensagens\.html/.test(p.url()), "UM voltar fecha a gaveta (antes o primeiro não fazia nada)");
  await N.browser.close();
}
if (P.includes("2")) {
  console.log("Sem internet, com o aparelho sem a cópia");
  const N = await navegador({ mobile: true }), l = await entrar(N.ctx, "bruno", "termos.html"); await l.waitForTimeout(1500);
  await l.evaluate((u) => localStorage.setItem("hf-tem-negocio-" + u, "1"), U.bruno);
  await N.ctx.addInitScript(() => Object.defineProperty(navigator, "onLine", { get: () => false }));
  await N.ctx.route(/:8085\//, (r) => r.abort());
  const p = await N.ctx.newPage(); p.on("pageerror", (e) => erros.push(e.message)); await p.goto(base + "mensagens.html"); await p.waitForTimeout(15000);
  ok(await p.locator('.modos [data-modo="negocios"]').isVisible() && await p.evaluate((u) => localStorage.getItem("hf-tem-negocio-" + u), U.bruno) === "1", "a aba Negócios não some sem internet");
  await p.locator("#btnConfig").tap(); await p.waitForTimeout(700); await p.locator('#painelConfig button:has-text("Chave Pix")').first().tap(); await p.waitForTimeout(9000);
  ok(/Não deu para ler/.test(await gav(p).textContent()), "Pix: diz que não conseguiu ler (antes: 'você ainda não tem')");
  await N.browser.close();
}
const conv = db.doc(`conversas/${U.conv}`), blq = db.doc(`bloqueios/${U.bruno}_${U.ana}`), conta = db.doc(`usuarios/${U.bruno}`);
if (P.includes("3")) {
  console.log("Dois toques, bloqueio e restrição");
  await blq.delete(); await conta.update({ restritos: FieldValue.delete() }); await conv.update({ pedido: FieldValue.delete(), contexto: { tipo: "servicos", titulo: "Conserto" } });
  const N = await navegador({ mobile: true }), p = await pronto(await entrar(N.ctx, "bruno", `mensagens.html?conversa=${U.conv}`));
  await menu(p);
  await op(p, "Restringir").evaluate((b) => { b.click(); b.click(); }); await p.waitForTimeout(900);
  ok(await p.locator(".hf-confirma-fundo").count() === 1, "dois toques na opção abrem uma pergunta só");
  // sem internet a partir daqui: vale na tela na hora
  await N.ctx.route(/:8085\//, (r) => r.abort());
  await p.locator(".hf-confirma-fundo button", { hasText: "Restringir" }).click();
  ok(await espera(async () => /Contato restrito/.test(await aviso(p)), 5000), "sem internet, Restringir responde");
  await p.waitForTimeout(900); await menu(p); await op(p, "Bloquear").tap(); await p.locator(".hf-confirma-fundo button", { hasText: "Bloquear" }).click();
  ok(await espera(async () => await p.locator("#barraBloqueio").isVisible() && !(await p.locator("#rodapeConversa").isVisible()), 5000), "sem internet, Bloquear já fecha o campo");
  await N.ctx.unroute(/:8085\//);
  ok(await espera(async () => (await blq.get()).exists, 40000) && ((await conta.get()).data().restritos || []).includes(U.ana), "e as duas coisas chegam ao servidor quando a internet volta");
  await p.waitForTimeout(800); await menu(p); const t = await gav(p).textContent();
  ok(!/Cobrar ou mudar|Respostas rápidas|Pedir avaliação/.test(t) && /Desbloquear/.test(t) && /Notas do cliente/.test(t), "bloqueada: o menu não oferece o que o servidor recusa");
  await p.screenshot({ path: "saida/varr-bloq.png" });
  await op(p, "Desbloquear").tap(); ok(await espera(async () => await p.locator("#rodapeConversa").isVisible(), 6000), "Desbloquear devolve o campo");
  await p.waitForTimeout(700); await menu(p); ok(/Cobrar ou mudar/.test(await gav(p).textContent()), "e o Pix volta ao menu");
  await N.browser.close(); await blq.delete(); await conta.update({ restritos: FieldValue.delete() });
}
if (P.includes("4")) {
  console.log("Solicitação que ainda não aceitei e classificação de outro aparelho");
  await blq.delete(); await conta.update({ classConversas: FieldValue.delete() }); await conv.update({ contexto: { tipo: "servicos", titulo: "Conserto" }, pedido: { de: U.ana, status: "pendente", em: new Date() } });
  const N = await navegador({ mobile: true }), p = await pronto(await entrar(N.ctx, "bruno", `mensagens.html?conversa=${U.conv}`));
  await menu(p); ok(!/Cobrar ou mudar|Pedir avaliação/.test(await gav(p).textContent()), "antes de aceitar: sem Pix nem avaliação no menu");
  await p.goBack(); await p.waitForTimeout(700); await p.locator("#pedidoAceitar").tap();
  ok(await espera(async () => (await conv.get()).data().pedido.status === "aceito" && await p.locator("#rodapeConversa").isVisible()), "aceitou");
  await p.waitForTimeout(700); await menu(p); ok(/Cobrar ou mudar/.test(await gav(p).textContent()), "e as ferramentas aparecem"); await p.goBack(); await p.waitForTimeout(600);
  const c = (await conv.get()).data().contexto;
  await conta.set({ classConversas: { [U.conv]: { t: "pessoal", de: `${c.tipo}|${c.titulo}`, em: Date.now() } } }, { merge: true });
  await p.evaluate(() => { const d = Date.now; Date.now = () => d() + 11 * 60000; document.dispatchEvent(new Event("visibilitychange")); });
  ok(await espera(async () => await p.locator(".assunto-topo").count() === 0, 6000), "classificada em outro aparelho: muda aqui ao voltar para a tela");
  await N.browser.close(); await conta.update({ classConversas: FieldValue.delete() }); await conv.update({ pedido: FieldValue.delete() });
}
if (P.includes("5")) {
  console.log("Sem internet e sem cópia: não diz que a pessoa não tem nada");
  const N = await navegador({ mobile: true }), l = await entrar(N.ctx, "bruno", "termos.html"); await l.waitForTimeout(1200);
  await N.ctx.addInitScript(() => Object.defineProperty(navigator, "onLine", { get: () => false }));
  await N.ctx.route(/:8085\//, (r) => r.abort());
  await Promise.all([["negocios.html", /Não deu para carregar os seus negócios/, /Crie seu primeiro|Primeira assinatura|\+ Criar/, "Meus negócios: avisa e não oferece criar por cima"],
    ["usuarios.html", /Não deu para carregar as suas publicações/, /Sua vitrine começa aqui/, "Perfil: avisa em vez de 'sua vitrine começa aqui'"]].map(async ([u, sim, nao, tx]) => {
    const p = await N.ctx.newPage(); p.on("pageerror", (e) => erros.push(u + ": " + e.message)); await p.goto(base + u);
    let t = ""; ok(await espera(async () => sim.test(t = await p.evaluate(() => document.body.innerText)), 30000) && !nao.test(t), tx);
  }));
  // Conta sem conversas na cópia: a lista também não afirma que está vazia.
  const N2 = await navegador({ mobile: true }), l2 = await entrar(N2.ctx, "edu", "termos.html"); await l2.waitForTimeout(800);
  await l2.evaluate(async () => { const f = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js"); await f.terminate(window.firebaseDb).catch(() => {}); await f.clearIndexedDbPersistence(window.firebaseDb).catch(() => {}); });
  await N2.ctx.addInitScript(() => Object.defineProperty(navigator, "onLine", { get: () => false })); await N2.ctx.route(/:8085\//, (r) => r.abort());
  const m = await N2.ctx.newPage(); m.on("pageerror", (e) => erros.push("mensagens: " + e.message)); await m.goto(base + "mensagens.html");
  ok(await espera(async () => /Não deu para carregar as conversas/.test(await m.locator("#listaConversas").textContent()), 30000), "Mensagens: 'não deu para carregar as conversas'");
  await N.browser.close(); await N2.browser.close();
  // Criar o que já existe (feito em outro aparelho com esta página aberta) não apaga o que está lá.
  const B = await navegador({ mobile: true }), q = await entrar(B.ctx, "bruno", "negocios.html"); await q.locator(".neg-card").first().waitFor({ timeout: 20000 });
  const antes = (await db.doc(`negocios/${U.bruno}_servicos`).get()).data();
  ok(await q.locator("#neg-servicos").count() === 1 && /No ar|Pausado/.test(await q.locator("#slotsNegocios").textContent()), "com internet, Meus negócios continua normal (" + antes.nome + ")");
  // Outro aparelho cria o delivery com o formulário de "novo" aberto aqui.
  const d = db.doc(`negocios/${U.bruno}_delivery`); await d.delete();
  await q.locator(".ng-novo.delivery").click(); await q.waitForTimeout(900);
  if (await q.locator(".hf-confirma .sim").count()) { await q.locator(".hf-confirma .sim").click(); await q.waitForTimeout(900); }
  await q.fill("#negNome", "Nome por cima"); await d.set({ donoId: U.bruno, tipo: "delivery", nome: "Lanches do Bruno", itens: [{ nome: "X-salada", preco: 20 }], atualizadoEm: new Date() });
  await q.locator("#negSalvar").click(); const viu = await espera(async () => /já tem um perfil/.test(await aviso(q)), 10000);
  ok(viu && (await d.get()).data().nome === "Lanches do Bruno" && await espera(async () => await q.locator("#neg-delivery").count() === 1, 8000), "criar o que já existe avisa, não grava por cima e mostra o que existe " + await aviso(q));
  await d.delete(); await B.browser.close();
}
ok(!erros.length, "sem erro nas páginas " + erros.join(" | "));
process.exit(process.exitCode || 0);
