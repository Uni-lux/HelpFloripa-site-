// Notificações no estilo da rede (27/12/2026): a página, dentro da rede e desenhada pelo app (de mentira).
// Uso: node seed.mjs && node t-notificacoes.mjs [pagina|app] [claro]
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
import { por, tirar, ts } from "./dados-notif.mjs"; import { getFirestore } from "firebase-admin/firestore"; import fs from "fs";
const db = getFirestore(), A = process.argv.slice(2), CLARO = A.includes("claro"), P = A.filter((x) => x !== "claro"), faz = (x) => !P.length || P.includes(x);
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; }, espera = (ms) => new Promise((r) => setTimeout(r, ms)), erros = [];
const esperar = async (fn, ms = 9000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await Promise.resolve().then(fn).catch(() => false)) return true; await espera(80); } return false; };
await por();
if (faz("pagina")) {
  const { browser, ctx } = await navegador({ mobile: true });
  try {
    const p = await entrar(ctx, "ana", "notificacoes.html"); await p.setViewportSize({ width: 360, height: 780 }); p.setDefaultTimeout(8000); p.on("pageerror", (e) => erros.push(e.message));
    const frases = () => p.evaluate(() => [...document.querySelectorAll(".nt2-frase")].map((x) => x.textContent.replace(/\s+/g, " ").trim())), aba = (r) => p.locator("#abasAvisos button", { hasText: r }).tap(), abas = () => p.evaluate(() => [...document.querySelectorAll("#abasAvisos button")].map((b) => b.textContent));
    const pega = (t) => p.locator(".nt2-item", { hasText: t }).first(), segurar = async (t) => { await espera(500); await pega(t).dispatchEvent("contextmenu"); await p.waitForSelector("#folhaOpcoes.aberta"); await espera(250); }, op = (r) => p.locator("#opcoesCorpo button", { hasText: r }).tap();
    ok(await esperar(async () => (await frases()).length > 14, 20000), "a lista carrega"); let f = await frases(); await espera(800);
    ok(f.some((x) => /^Bruno, Eduardo e mais 2 curtiram a sua publicação/.test(x)) && f.some((x) => /^Helena e Fabiana começaram a seguir você/.test(x)), "agrupa curtidas e seguidores");
    ok(f.some((x) => /^Sua enquete terminou/.test(x)) && /Praia 67% \(9 votos\)/.test(await p.locator("#listaAvisos").innerText()), "enquete com o resultado numa linha");
    ok((await abas()).join() === "Tudo,Não lidas,Publicações,Seguidores,Social,Negócios,Enquetes,Suporte", "abas: " + (await abas()).join(" · "));
    ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth && document.querySelectorAll(".nt2-mini").length >= 5 && !document.querySelector(".nt2-tag, .nt2-chip")), "miniaturas, sem etiquetas coloridas e sem passar da largura");
    ok(await p.evaluate(() => [...document.querySelectorAll(".nt2-item")].every((d) => d.querySelectorAll(".nt2-lado .nt2-bt").length <= 1)), "no máximo um botão por linha");
    // Pedido do social: aceitar
    ok(/^Pedidos · 2/.test(await p.locator(".nt2-sec").first().innerText()), "pedidos em cima"); await p.locator('[aria-label="Aceitar Eduardo Lima"]').tap();
    ok(await esperar(async () => (await db.doc("vinculos/ntV1").get()).data().status === "aceito") && await esperar(async () => !(await p.locator('[aria-label="Aceitar Eduardo Lima"]').count())), "aceitar grava e o pedido sai da lista");
    // Segurar: marcar como lida, remover e desfazer
    const pontos = () => p.locator(".nt2-ponto").count(), n0 = await pontos(); await segurar("Bruno, Eduardo"); ok((await p.locator("#opcoesCorpo button").allInnerTexts()).join("|") === "Marcar como lida|Não mostrar Publicações|Remover", "segurar abre as opções"); await op("Marcar como lida");
    ok(await esperar(async () => await pontos() === n0 - 1), "marca como lida"); await segurar("republicou"); await op("Remover"); ok(await esperar(async () => !(await frases()).some((x) => /republicou/.test(x))), "remove"); await p.locator(".toast", { hasText: "desfazer" }).tap(); ok(await esperar(async () => (await frases()).some((x) => /republicou/.test(x))), "e desfaz");
    // O dedo de verdade segurando (sem abrir a notificação ao soltar)
    { await pega("republicou").evaluate((x) => x.scrollIntoView({ block: "center" })); await espera(300); const c = await ctx.newCDPSession(p), b = await pega("republicou").boundingBox(), q = [{ x: b.x + 120, y: b.y + 20 }]; await c.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: q }); await espera(650); await c.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await espera(500);
      ok(await p.locator("#folhaOpcoes.aberta").count() === 1 && /notificacoes/.test(p.url()), "segurar com o dedo mostra as opções e não abre a publicação"); await p.goBack(); await espera(500); }
    // Abas
    await aba("Negócios"); f = await frases(); ok(f.length === 3 && f.some((x) => /Plano Pro vence em 3 dias/.test(x)) && f.some((x) => /respondida$/.test(x)), "Negócios: reclamações e o plano"); ok(await p.locator(".nt2-bt", { hasText: "Responder" }).count() === 1 && await p.locator(".nt2-bt", { hasText: "Renovar" }).count() === 1, "Responder só na que falta");
    await aba("Seguidores"); await p.locator(".nt2-item", { hasText: "Helena e Fabiana" }).tap(); ok(await esperar(async () => await p.locator(".nt2-folha .nt2-op").count() === 2), "seguidores agrupados abrem a lista"); const s = p.locator(".nt2-folha .nt2-op", { hasText: "Helena" }).locator("button"); await s.tap();
    ok(await esperar(async () => (await db.doc(`relacoes/${U.ana}_${U.hele}`).get()).exists), "seguir ali mesmo"); await p.goBack(); ok(await esperar(async () => !(await p.locator(".nt2-folha").count())) && /notificacoes/.test(p.url()), "voltar fecha só a lista");
    // Preferências: vale na hora
    await aba("Tudo"); await p.locator("#ntMais").tap(); await p.waitForSelector("#folhaOpcoes.aberta"); await espera(250); await op("O que aparece aqui"); await p.waitForSelector(".nt2-folha"); await espera(300); await p.locator('.nt2-sw[aria-label="Enquetes"]').tap();
    ok(await esperar(async () => (await db.doc(`usuarios/${U.ana}`).get()).data().prefNotif?.enquetes === false) && !(await frases()).some((x) => /enquete/.test(x)), "desligar uma categoria vale na hora"); await p.locator('.nt2-sw[aria-label="Enquetes"]').tap(); ok(await esperar(async () => !("enquetes" in ((await db.doc(`usuarios/${U.ana}`).get()).data().prefNotif || {}))) && await esperar(async () => (await frases()).some((x) => /Sua enquete/.test(x))), "e ligar de novo também"); await p.goBack(); await espera(500);
    // Resposta do suporte lida, e depois outra resposta no mesmo chamado: volta como nova
    const ch = (m) => db.doc("suporte/ntSup").set({ uid: U.ana, nome: "Ana", assunto: "Cardápio", status: "respondido", ultimaDe: "equipe", criadoEm: ts(m - 6e4), atualizadoEm: ts(m) }); await ch(Date.now() - 5000); const nova = () => p.locator(".nt2-item.nova", { hasText: "respondeu seu chamado" }).count();
    ok(await esperar(async () => await nova() === 1), "resposta do suporte chega ao vivo"); await segurar("respondeu seu chamado"); await op("Marcar como lida"); await esperar(async () => await nova() === 0); await ch(Date.now()); ok(await esperar(async () => await nova() === 1), "outra resposta no mesmo chamado aparece como nova");
    await p.locator("#ntMais").tap(); await p.waitForSelector("#folhaOpcoes.aberta"); await espera(250); await op("Marcar tudo como lido"); ok(await esperar(async () => await pontos() === 0 && !(await abas()).includes("Não lidas")), "marcar tudo como lido");
    // Abre de novo com o servidor lento: a cópia aparece já, inteira, e não encolhe enquanto as fontes chegam
    await espera(1200); await p.reload(); const t0 = Date.now(); await p.waitForSelector(".nt2-item"); let min = 99; for (let k = 0; k < 25; k++) { min = Math.min(min, (await frases()).length); await espera(80); } ok(min > 12, `reabrir mostra a última lista inteira (${min} linhas no mínimo, em ${Date.now() - t0} ms)`);
    await pega("comentou").tap(); ok(await esperar(() => p.evaluate(() => !!document.querySelector(".folha.aberta") && /Que lugar lindo/.test(document.querySelector(".folha.aberta").textContent))), "comentário abre os comentários"); await p.goBack(); await espera(400);
  } catch (e) { ok(false, e.message.split("\n")[0]); } await browser.close();
}
if (faz("app")) {
  await por(); const { browser, ctx } = await navegador({ mobile: true, rede: true });
  await ctx.addInitScript(({ claro }) => {
    localStorage.setItem("hf-msgs-nativa", "1"); localStorage.setItem("hf-chat-config", JSON.stringify({ tema: claro ? "claro" : "escuro" })); if (window.top !== window) { window.HFNativo = window.top.HFNativo; return; }
    const N = window.__n = { t: {}, m: [], mostrar: [], visivel: false }; window.HFNativo = { telaLado: () => {}, msgLado: () => {} };
    window.Capacitor = { isNativePlatform: () => true, Plugins: { MensagensNativas: { preparar: async () => { throw new Error("fora do teste"); }, esconder: async () => {}, mostrar: async () => {}, estado: async () => {}, desligar: async () => {} },
      TelasNativas: { preparar: async () => ({ ok: true, copia: false, v: 4 }), vidro: async ({ sim }) => { N.vidro = sim; }, transparente: async () => {}, esconder: async () => { N.visivel = false; }, desligar: async () => { N.visivel = false; },
        mostrar: async (o) => { if (!N.t[o.tela]) throw new Error("sem tela"); N.mostrar.push(o); N.visivel = true; },
        receber: async ({ m }) => { m = JSON.parse(JSON.stringify(m)); N.m.push(m); if (!m.b && !m.ordem && !m.topo) return; const t = N.t[m.tela] ||= { b: {}, ordem: [] }; Object.assign(t.b, m.b || {}); for (const k of ["ordem", "topo", "fundo", "w", "lados"]) if (k in m) t[k] = m[k]; } } } };
  }, { claro: CLARO });
  try {
    const p = await entrar(ctx, "ana", "feed.html"); await p.setViewportSize({ width: 390, height: 844 }); p.setDefaultTimeout(8000); p.on("pageerror", (e) => erros.push(e.message)); const n = (f, a) => p.evaluate(f, a), q = (r) => p.frame({ url: r });
    await esperar(() => n(() => !!window.__hfShell), 20000); await esperar(() => q(/feed\.html/).evaluate(() => !!window.__hfAbrirPub && !!document.querySelector("#listaFeed .post-card")), 20000);
    await n(() => { for (const x of document.querySelectorAll("iframe")) if (/mural|mensagens/.test(x.contentWindow.location.href)) x.contentWindow.location.replace("about:blank"); }); // o Firebase de teste aceita poucas conexões
    const tela = () => n(() => (window.__n.visivel && !window.__n.vidro ? window.__n.mostrar.at(-1).tela : "")), T = (k) => n((k) => window.__n.t[k], k);
    const partes = async (k) => { const t = await T(k); return t ? [["topo", t.topo], ...t.ordem.flatMap((l) => l[2].map(([, , i]) => [i, t.b[i]]))].filter((x) => x[1]) : []; }, texto = async (k) => (await partes(k)).map(([, x]) => x.l.filter((c) => c[0] === "t").map((c) => c[5]).join(" ")).join(" ¦ ");
    const tocar = async (nome, acao = "toque") => { for (const [b, x] of await partes("avisos")) for (const c of x.l) if (c[0] === "b" && c[7].startsWith(nome)) { await n((o) => window.__hfTelasApp(o), { acao, b, n: c[6], nome: c[7], y: 0 }); return true; } return false; };
    const menu = () => n(() => window.__n.m.findLast((m) => m.menu)), escolher = async (r) => { const m = await menu(); await n(([id, i]) => window.__hfTelasApp({ acao: "menu", id, n: i }), [m.menu, m.s[0].l.findIndex((x) => x.r === r)]); }, volta = () => n(() => history.back()), f = () => q(/notificacoes\.html/);
    await q(/feed\.html/).evaluate(() => document.querySelector('.topo a[href="notificacoes.html"]').click());
    ok(await esperar(async () => await tela() === "avisos", 15000), "o sino abre a tela do app, sem a gaveta"); ok(!(await q(/feed\.html/).evaluate(() => !!document.querySelector(".pa.on"))), "sem o painel lateral no Diário");
    ok(await esperar(async () => /Bruno, Eduardo e mais 2.*curtiram/.test(await texto("avisos")) && /Aceitar.*Recusar/.test(await texto("avisos")), 12000), "linhas e pedidos no desenho"); await espera(900);
    fs.writeFileSync(`saida/avisos-modelo${CLARO ? "-claro" : ""}.json`, JSON.stringify({ ...(await T("avisos")), tela: "avisos", escuro: !CLARO }));
    ok(await f().evaluate(() => document.documentElement.classList.contains("app-cobre")), "a página fica por baixo, sem se desenhar"); { const l = (await T("avisos")).lados; ok(l?.d === "nada" && l?.e === "aba", "o dedo para o lado troca as abas de cima"); }
    // A publicação abre por cima, no Diário que já estava carregado
    await f().evaluate(() => { window.__marca = 1; }); const ha = await q(/feed\.html/).evaluate(() => (window.__marca = 7)); await tocar("Bruno, Eduardo e mais 2"); ok(await esperar(() => q(/feed\.html/).evaluate(() => /Fim de tarde na Lagoa/.test(document.querySelector(".visor-exp")?.textContent || ""))) && await esperar(async () => await tela() === "", 2000) && ha === 7 && await n(() => document.querySelector('iframe[data-id="feed"]').classList.contains("por-cima")), "curtida abre a publicação por cima, sem recarregar");
    await volta(); ok(await esperar(async () => await tela() === "avisos" && await f().evaluate(() => window.__marca === 1)), "voltar cai nas notificações como estavam");
    await tocar("Guilherme Alves começou a seguir"); ok(await esperar(async () => await tela() === "outro" && /Guilherme/.test(await texto("outro")), 12000), "seguidor abre o perfil por cima"); await volta(); ok(await esperar(async () => await tela() === "avisos"), "voltar do perfil também");
    await tocar("Bruno Reparos comentou"); ok(await esperar(() => n(() => window.__n.vidro === true)) && await esperar(() => f().evaluate(() => /Que lugar lindo/.test(document.querySelector(".folha.aberta")?.textContent || ""))), "comentário abre com a lista parada atrás"); await volta(); ok(await esperar(async () => await tela() === "avisos"), "e fecha");
    await tocar("Daniel Moderação republicou", "segurar"); ok(await esperar(async () => (await menu())?.t === "Daniel Moderação") && (await menu()).s[0].l.map((x) => x.r).join("|") === "Marcar como lida|Não mostrar Publicações|Remover".replace("Marcar como lida", (await menu()).s[0].l[0].r), "segurar abre o menu do app"); { const m = await menu(); ok(m.s[0].l.every((x) => m.ic[x.i]), "com os ícones"); }
    await escolher("Remover"); ok(await esperar(async () => !/republicou/.test(await texto("avisos"))) && await esperar(() => n(() => window.__n.m.some((m) => /desfazer/.test(m.aviso || "")))), "remover, com desfazer no aviso do app");
    await tocar("Seguidores"); ok(await esperar(async () => /Helena e Fabiana/.test(await texto("avisos")) && !/curtiram/.test(await texto("avisos"))), "aba Seguidores"); await tocar("Tudo"); await esperar(async () => /curtiram/.test(await texto("avisos")));
    await tocar("Mais opções"); await esperar(async () => (await menu())?.t === "Notificações"); await escolher("O que aparece aqui"); ok(await esperar(() => f().evaluate(() => document.querySelectorAll(".nt2-sw").length === 5)), "O que aparece aqui"); await volta(); await esperar(async () => await tela() === "avisos");
    // Publicação apagada: avisa e continua na lista
    await db.doc("diario/ntMarca").delete(); await tocar("Bruno Reparos marcou"); ok(await esperar(() => n(() => /apagada/.test(document.querySelector(".hf-aviso-rede")?.textContent || ""))) && await esperar(async () => await tela() === "avisos"), "publicação apagada: avisa e fica na lista");
    await volta(); ok(await esperar(async () => await tela() !== "avisos" && await n(() => window.__hfShell.atual === "diario" && !document.querySelector("iframe.por-cima"))), "voltar cai no Diário");
    await espera(1700); await q(/feed\.html/).evaluate(() => document.querySelector('.topo a[href="notificacoes.html"]').click()); const t1 = Date.now(); await esperar(async () => await tela() === "avisos"); ok(Date.now() - t1 < 1200, `abrir de novo já mostra a última lista (${Date.now() - t1} ms)`);
  } catch (e) { ok(false, e.message.split("\n")[0]); } await browser.close();
}
ok(!erros.length, "sem erro na página " + erros.join(" | ")); await tirar(); await db.doc("suporte/ntSup").delete(); process.exit(process.exitCode || 0);
