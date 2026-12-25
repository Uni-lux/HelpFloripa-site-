// Mensagens com UM modelo só e as Configurações em páginas (22/12/2026). No app, tocar na aba e deslizar mostram a mesma
// lista; Configurações = menu + página de cada assunto, com os ajustes do Android quando é o app.
// Partes: node t-config-mensagens.mjs 1 | 2 | 3 | 4 (sem nada = todas).
// Uso: FUNCOES=1 ./emulador.sh && node seed.mjs && node t-config-mensagens.mjs
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
import { mkdirSync } from "node:fs";
mkdirSync("saida", { recursive: true });
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const esperar = async (fn, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn().catch(() => false)) return true; await new Promise((r) => setTimeout(r, 150)); } return false; };
const erros = [], P = process.argv[2] || "1234";
process.on("uncaughtException", (e) => { console.log("  ✘", String(e.message).split("\n")[0]); process.exit(1); });
const app = (cfg) => {
  if (window.top !== window) return;
  window.__nat = { lista: 0, ajuste: [], texto: [], tela: 0, pip: 0, est: { nativo: 2, telaCheia: false, permitidas: true, ajustes: !cfg.antigo } };
  const N = window.__nat, og = async () => {};
  const HFNotif = { toque: og, limpar: og, limparVistas: og, conversa: og, sessao: og, emLigacao: async () => ({}), addListener: () => ({ remove() {} }),
    estado: async () => { const e = { ...N.est }; if (cfg.antigo) { delete e.ajustes; delete e.permitidas; } return e; }, pip: async () => ({ existe: true, permitida: true }),
    ajusteTelaCheia: async () => { N.tela++; }, ajustePip: async () => { N.pip++; } };
  if (!cfg.antigo) { HFNotif.ajusteNotif = async (o) => { N.ajuste.push(o.canal || ""); }; HFNotif.texto = async (o) => { N.texto.push(o.mostrar); }; }
  window.Capacitor = { isNativePlatform: () => true, Plugins: { HFNotif,
    ConversasNativas: { abrir: async () => { N.lista++; return { ok: true }; }, addListener: () => ({ remove() {} }) },
    PushNotifications: { checkPermissions: async () => ({ receive: "granted" }), requestPermissions: async () => ({ receive: "granted" }), createChannel: og, register: og, unregister: og, addListener: async () => ({ remove() {} }), removeAllDeliveredNotifications: og } } };
};
const pag = (f) => f.evaluate(() => ({ tit: document.getElementById("cfgTitulo").textContent, menu: !document.getElementById("cfgInicio").hidden, pags: [...document.querySelectorAll("#painelConfig .cfg-pag")].filter((x) => !x.hidden).map((x) => x.dataset.pag).join(), aberto: document.getElementById("painelConfig").classList.contains("aberto") }));

// ---------- 1) App: a lista é uma só ----------
if (P.includes("1")) {
  const A = await navegador({ mobile: true, rede: true });
  await A.ctx.addInitScript(app, {});
  const p = await entrar(A.ctx, "ana", "feed.html");
  p.setDefaultTimeout(6000); p.on("pageerror", (e) => erros.push(e.message));
  await p.waitForURL(/rede\.html/, { timeout: 15000 }).catch(() => {});
  const feed = () => p.frame({ url: /feed\.html/ }), msg = () => p.frame({ url: /mensagens\.html/ });
  await esperar(async () => !!(await feed()?.locator('#barraRede [data-barra="mensagens"]').count()), 25000);
  await feed().locator('#barraRede [data-barra="mensagens"]').click();
  ok(await esperar(() => p.evaluate(() => window.__hfShell.atual === "mensagens")), "app: tocar em Mensagens abre a aba (a mesma do gesto)");
  await esperar(async () => (await msg().locator("#listaConversas .conv-item").count()) > 1, 20000);
  ok(await p.evaluate(() => window.__nat.lista) === 0, "a 2ª lista (do app) não abre mais");
  ok(await msg().locator("#btnConfig").isVisible() && await msg().locator('#barraRede [data-barra="perfil"], #barraRede a').last().isVisible(), "com Configurações e a barra de baixo");
  await msg().locator("#listaConversas .conv-item:not(.conv-notas)").first().click();
  ok(await esperar(() => msg().evaluate(() => document.body.classList.contains("chat-aberto"))), "a conversa abre");
  await msg().evaluate(() => history.back());
  await esperar(async () => !(await msg().evaluate(() => document.body.classList.contains("chat-aberto"))));
  await new Promise((r) => setTimeout(r, 1200));
  ok(await p.evaluate(() => window.__nat.lista) === 0 && await p.evaluate(() => window.__hfShell.atual === "mensagens"), "voltar da conversa fica na mesma lista");
  // Configurações dentro da rede: página → voltar → menu → voltar → lista
  const f = msg();
  await f.locator("#btnConfig").click(); await f.waitForTimeout(900);
  await f.locator('[data-cfg-pag="notificacoes"]').click();
  ok((await pag(f)).pags === "notificacoes", "na rede: Notificações abre a página dela");
  ok(await esperar(async () => /Ligadas|Desligadas/.test(await f.locator("#notifStatus").textContent())), "no app diz se as notificações estão ligadas (antes: 'Este navegador não suporta')");
  ok(await f.locator("#cfgSomMsg").isVisible() && !(await f.locator("#linhaSons").isVisible()) && !(await f.locator("#linhaVibrar").isVisible()), "no app: som e vibração pelos ajustes do Android (sem as chaves que não valiam)");
  await p.screenshot({ path: "saida/cfg-notif-app.png" });
  for (const id of ["#cfgSomMsg", "#cfgSomLig", "#cfgTelaCheia", "#cfgJanelinha"]) await f.locator(id).click();
  const n = await p.evaluate(() => window.__nat);
  ok(n.ajuste.join() === "mensagens,ligacoes" && n.tela === 1 && n.pip === 1, "cada linha abre o ajuste certo do Android");
  ok(/Desligada/.test(await f.locator("#cfgTelaCheiaTx").textContent()) && /Ligada/.test(await f.locator("#cfgJanelinhaTx").textContent()), "e mostra a situação de agora");
  await f.locator('label:has([data-cfg-bool="previaNotificacao"])').click();
  ok((await p.evaluate(() => window.__nat.texto.at(-1))) === false, "esconder o texto chega à notificação do app");
  await f.locator('label:has([data-cfg-bool="previaNotificacao"])').click();
  // Bloqueadas no Android
  await p.evaluate(() => { window.__nat.est.permitidas = false; });
  await f.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  ok(await esperar(() => f.locator("#btnNotifAjuste").isVisible()) && await f.locator("#cfgPush").isDisabled(), "desligadas no Android: explica e oferece os ajustes");
  await f.evaluate(() => { history.back(); }); await f.waitForTimeout(500);
  let e = await pag(f); ok(e.aberto && e.menu && !e.pags && e.tit === "Configurações das mensagens", "voltar do celular: da página para o menu");
  ok(/Bloqueadas/.test(await f.locator("#resNotif").textContent()), "o menu mostra o resumo atualizado");
  await f.evaluate(() => { history.back(); }); await f.waitForTimeout(500);
  e = await pag(f); ok(!e.aberto && await p.evaluate(() => window.__hfShell.atual) === "mensagens", "voltar de novo: do menu para as conversas");
  await A.browser.close();
}
// ---------- 2) App antigo (sem os ajustes novos) ----------
if (P.includes("2")) {
  const A = await navegador({ mobile: true });
  await A.ctx.addInitScript(app, { antigo: true });
  const p = await entrar(A.ctx, "bruno", "mensagens.html");
  p.setDefaultTimeout(6000); p.on("pageerror", (e) => erros.push(e.message));
  await esperar(() => p.locator("#btnConfig").isVisible(), 20000);
  await p.waitForFunction(() => document.getElementById("carregandoApp").hidden);
  await p.locator("#btnConfig").click(); await p.waitForTimeout(700);
  await p.locator('[data-cfg-pag="notificacoes"]').click();
  await esperar(() => p.locator("#cfgTelaCheia").isVisible());
  ok(!(await p.locator("#cfgSomMsg").isVisible()) && await p.locator("#cfgTelaCheia").isVisible(), "app antigo: só o que ele sabe abrir");
  await p.locator("#painelConfig [data-fechar-painel]").click(); await p.waitForTimeout(400);
  ok(await esperar(() => p.locator("#cfgIrAtend").isVisible()), "com negócio: Atendimento do negócio no menu");
  ok(await esperar(async () => /^(Com horário|Ausente|)$/.test(await p.locator("#resAtend").textContent())), "com o resumo");
  await p.locator("#cfgIrAtend").click(); ok(await p.locator("#atendHorarioLig + span").isVisible(), "abre a página do atendimento");
  await A.browser.close();
}
// ---------- 3) Navegador: todas as páginas, celular (claro/escuro) e computador ----------
if (P.includes("3")) for (const [nome, op, tema] of [["celular-escuro", { mobile: true }, "escuro"], ["celular-claro", { mobile: true }, "claro"], ["computador", {}, "escuro"]]) {
  const B = await navegador(op);
  await B.ctx.addInitScript((t) => { try { if (!localStorage.getItem("hf-chat-config")) localStorage.setItem("hf-chat-config", JSON.stringify({ tema: t })); } catch {} }, tema);
  const p = await entrar(B.ctx, "ana", "mensagens.html");
  p.setDefaultTimeout(6000); p.on("pageerror", (e) => erros.push(e.message));
  await esperar(() => p.locator("#btnConfig").isVisible(), 20000);
  await p.waitForFunction(() => document.getElementById("carregandoApp").hidden);
  if (nome === "celular-escuro") await p.setViewportSize({ width: 360, height: 740 });
  await p.locator("#btnConfig").click(); await esperar(async () => /Notif|Ligad|Deslig|Só|Bloq/.test(await p.locator("#resNotif").textContent()));
  await p.waitForTimeout(900);
  await p.screenshot({ path: `saida/cfg-${nome}-menu.png` });
  const vaza = () => p.evaluate(() => { const c = document.querySelector("#painelConfig .painel-corpo"); return c.scrollWidth - c.clientWidth; });
  let largura = await vaza(), faltou = [];
  ok(!(await p.locator("#cfgIrAtend").isVisible()), `${nome}: sem negócio, sem Atendimento`);
  for (const k of ["notificacoes", "quem", "privacidade", "aparencia", "conversas", "dicas"]) {
    await p.locator(`[data-cfg-pag="${k}"]`).click(); await p.waitForTimeout(250);
    const e = await pag(p); if (e.pags !== k || e.menu) faltou.push(k);
    largura = Math.max(largura, await vaza());
    if (nome !== "celular-claro" || k === "aparencia") await p.screenshot({ path: `saida/cfg-${nome}-${k}.png` });
    await p.locator("#painelConfig [data-fechar-painel]").click(); await p.waitForTimeout(200);
    if (!(await pag(p)).menu) faltou.push(k + " (voltar)");
  }
  ok(!faltou.length, `${nome}: as 6 páginas abrem e voltam ${faltou}`);
  ok(largura <= 1, `${nome}: nada passa da largura (${largura})`);
  if (nome === "celular-escuro") {
    await p.locator('[data-cfg-pag="aparencia"]').click(); await p.locator('[data-cfg="fonte"] [data-valor="grande"]').click();
    await p.goBack(); await p.waitForTimeout(300);
    ok(/Claro|Escuro|Automático/.test(await p.locator("#resApar").textContent()), "o menu mostra o tema");
    await p.locator("#cfgIrPix").click(); await p.waitForTimeout(900);
    await p.screenshot({ path: "saida/cfg-pix.png" });
    ok(await p.locator(".pv-fundo.on :is(.px-convite, .px-minha)").first().isVisible(), "Chave Pix abre por cima das configurações");
    await p.keyboard.press("Escape"); await p.waitForTimeout(500);
    if (!(await pag(p)).aberto) { await p.locator("#btnConfig").click(); await p.waitForTimeout(500); }
    await p.locator('[data-ir-filtro="arquivadas"]').click(); await p.waitForTimeout(800);
    ok(!(await pag(p)).aberto && await p.evaluate(() => document.querySelector('.pill[data-filtro="arquivadas"]').matches(".on, .ativo, [aria-pressed=true], [aria-selected=true], .ativa")), "Arquivadas: fecha e mostra as arquivadas");
  }
  if (nome === "celular-claro") {
    await p.locator('[data-cfg-pag="notificacoes"]').click(); await p.locator('#painelConfig [data-conta="avisos"]').click();
    ok(await esperar(async () => { const q = p.frames().find((x) => /configuracoes/.test(x.url())); return !!q && await q.locator("#folhaPush.aberta #pushCats input").first().count(); }, 15000), "“Escolher o que avisa” abre a lista de avisos direto");
  }
  if (nome === "computador") { await p.locator('[data-cfg-pag="quem"]').click(); await p.keyboard.press("Escape"); await p.waitForTimeout(300); const a = await pag(p); await p.keyboard.press("Escape"); await p.waitForTimeout(300); ok(a.menu && a.aberto && !(await pag(p)).aberto, "Esc volta uma página de cada vez"); }
  await B.browser.close();
}
// ---------- 4) "Mostrar o texto na notificação" com o site fechado (service worker) ----------
if (P.includes("4")) {
  const A = await navegador({ mobile: true, sw: true });
  await A.ctx.grantPermissions(["notifications"], { origin: "http://127.0.0.1:5057" });
  const p = await entrar(A.ctx, "ana", "mensagens.html");
  await p.waitForFunction(() => document.getElementById("carregandoApp").hidden, null, { timeout: 20000 });
  await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(1500);
  const sw = A.ctx.serviceWorkers()[0] || await A.ctx.waitForEvent("serviceworker");
  // O navegador do teste não recebe push de verdade: entrega o evento dentro do service worker e lê o que ele mostraria.
  const avisar = (tag, tipo = "mensagem") => sw.evaluate(async ({ tag, tipo }) => {
    let corpo = null; self.registration.showNotification = async (t, o) => { corpo = o.body; };
    self.dispatchEvent(new PushEvent("push", { data: JSON.stringify({ data: { tipo, titulo: "Bruno", texto: "O segredo é azul", tag, url: "mensagens.html" } }) }));
    for (let i = 0; i < 40 && corpo == null; i++) await new Promise((r) => setTimeout(r, 100));
    return corpo;
  }, { tag, tipo });
  ok((await avisar("conv-1")) === "O segredo é azul", "ligado: a notificação mostra o texto");
  await p.locator("#btnConfig").click(); await p.waitForTimeout(500); await p.locator('[data-cfg-pag="notificacoes"]').click();
  await p.locator('label:has([data-cfg-bool="previaNotificacao"])').click(); await p.waitForTimeout(700);
  ok((await avisar("conv-2")) === "Nova mensagem", "desligado: só 'Nova mensagem', mesmo com o site fechado");
  ok((await avisar("seguidores", "seguidor")) === "O segredo é azul", "os outros avisos continuam com o texto");
  await A.browser.close();
}
ok(!erros.length, `sem erros na página ${erros.slice(0, 3)}`);
process.exit(process.exitCode || 0);
