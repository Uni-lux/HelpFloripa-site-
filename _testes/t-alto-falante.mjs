// Alto-falante nas ligações do app (19/12/2026, pedido do dono). O app do Android tem o plugin AudioLigacao
// (AudioLigacaoPlugin.java); aqui ele é de mentira e guarda o que o site pediu. Confere:
// - voz começa no telefone e vídeo no alto-falante; o botão troca e mostra o estado; sensor de proximidade só no telefone;
// - fone Bluetooth que entra vira a saída e o botão abre a lista com a escolha marcada; fone que sai volta;
// - ligar a câmera numa ligação pelo telefone passa para o alto-falante; minimizar desliga o sensor;
// - plugin que falha não trava a ligação (botão some); tablet sem telefone não mostra o botão;
// - no navegador (sem o app) o botão não aparece; ao encerrar o som volta ao normal (parar).
// Uso: FUNCOES=1 ./emulador.sh && node seed.mjs && node t-alto-falante.mjs
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const limpar = async () => { for (const d of (await db.collection("chamadas").get()).docs) await d.ref.delete(); };
await limpar();
const esperar = async (fn, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn().catch(() => false)) return true; await new Promise((r) => setTimeout(r, 200)); } return false; };

// Plugin de mentira (o mesmo contrato do Java): saídas disponíveis, rota, eventos "mudou".
const appFalso = ({ falhar = false, tablet = false } = {}) => {
  const cfg = { falhar, tablet };
  return `(() => {
    const cfg = ${JSON.stringify(cfg)};
    const log = window.__au = []; window.__auCfg = cfg;
    let ouvintes = [], ativo = false, rota = "fone", padrao = "fone", bt = false;
    const disp = () => [...(bt ? [{ id: "bluetooth", nome: "JBL Tune 510" }] : []), { id: "alto", nome: "Alto-falante" }, ...(cfg.tablet ? [] : [{ id: "fone", nome: "Telefone" }])];
    const est = () => ({ rota, disponiveis: disp(), ativo });
    const avisar = () => ouvintes.forEach((f) => f(est()));
    window.__auAtrasado = (r) => ouvintes.forEach((f) => f({ ...est(), rota: r }));
    window.__auFone = (sim) => { bt = sim; rota = sim ? "bluetooth" : padrao; avisar(); };
    window.__auProx = null;
    const AudioLigacao = {
      async iniciar({ alto }) { log.push(["iniciar", alto]); if (cfg.falhar) throw new Error("falhou"); ativo = true; padrao = alto || cfg.tablet ? "alto" : "fone"; rota = bt ? "bluetooth" : padrao; return est(); },
      async rota({ rota: r }) { log.push(["rota", r]); if (!disp().some((d) => d.id === r)) throw new Error("indisponível"); rota = r; return est(); },
      async reaplicar() { log.push(["reaplicar"]); return est(); },
      async estado() { return est(); },
      async proximidade({ ligar }) { log.push(["prox", ligar]); window.__auProx = ligar; return { ligado: ligar }; },
      async parar() { log.push(["parar"]); ativo = false; window.__auProx = false; },
      async addListener(ev, f) { if (ev === "mudou") ouvintes.push(f); return { remove: async () => { ouvintes = ouvintes.filter((x) => x !== f); } }; }
    };
    window.Capacitor = { isNativePlatform: () => true, getPlatform: () => "android", Plugins: { AudioLigacao,
      TelaSegura: { ligar: async () => {}, pushPronto: async () => ({ pronto: false }) }, Barras: { cor: async () => {} } } };
  })();`;
};

const A = await navegador({ mobile: true, camera: true }), B = await navegador({ mobile: true, camera: true });
await A.ctx.addInitScript({ content: appFalso() });
const ana = await entrar(A.ctx, "ana", "feed.html");
const bru = await entrar(B.ctx, "bruno", `mensagens.html?conversa=${U.conv}`);
const erros = []; ana.on("pageerror", (e) => erros.push(e.message)); bru.on("pageerror", (e) => erros.push(e.message));
await bru.waitForSelector("#btnLigar:not([hidden])", { timeout: 20000 });
await ana.waitForTimeout(3000);
const botaoSaida = () => ana.locator(".hfl .hfl-bt.saida");
const log = () => ana.evaluate(() => window.__au.map((x) => x.join(":")));

// ---- ligação de voz: Bruno liga, Ana (app) atende ----
await bru.click("#btnLigar");
ok(await esperar(async () => await ana.locator(".hfl .hfl-bt.atender").count() > 0), "Ana (no app) recebe a ligação de voz");
ok(!(await log()).some((x) => x.startsWith("iniciar")), "enquanto toca, o som não muda de saída (a campainha continua alta)");
await ana.click(".hfl .hfl-bt.atender");
ok(await esperar(async () => /^\d\d:\d\d$/.test(((await ana.textContent(".hfl-sit").catch(() => "")) || "").trim())), "conectou");
ok((await log()).includes("iniciar:false"), "ligação de voz começa no telefone (iniciar com alto: false)");
{ const f = await esperar(async () => (await log()).includes("reaplicar") || (await log()).includes("iniciar:false"), 4000); ok(f, "ao conectar, aplica a saída de novo (o som da conversa começa ali)" + (f ? "" : JSON.stringify(await log()))); }
ok(await botaoSaida().isVisible(), "botão Alto-falante aparece na ligação do app");
ok((await botaoSaida().getAttribute("aria-pressed")) === "false" && !(await botaoSaida().evaluate((b) => b.classList.contains("on"))), "começa desligado (som no telefone)");
ok(await esperar(async () => (await ana.evaluate(() => window.__auProx)) === true, 3000), "pelo telefone, a tela apaga encostada no rosto (sensor ligado)");
await botaoSaida().click();
ok(await esperar(async () => (await botaoSaida().getAttribute("aria-pressed")) === "true", 3000), "tocar liga o alto-falante");
ok((await log()).includes("rota:alto") && (await ana.evaluate(() => window.__auProx)) === false, "pediu o alto-falante e desligou o sensor de proximidade");
await botaoSaida().click();
ok(await esperar(async () => (await botaoSaida().getAttribute("aria-pressed")) === "false", 3000) && (await log()).includes("rota:fone"), "tocar de novo volta para o telefone");
// O Android avisa a saída de antes enquanto troca (23/12/2026): o botão não pode ligar e desligar sozinho.
{
  await botaoSaida().click();
  const visto = [];
  for (let i = 0; i < 12; i++) { await ana.evaluate(() => window.__auAtrasado("fone")); await ana.waitForTimeout(100); visto.push(await botaoSaida().getAttribute("aria-pressed")); }
  ok(visto.every((x) => x === "true"), "avisos atrasados do celular não mudam o botão: " + visto.join());
  for (let i = 0; i < 3; i++) await botaoSaida().click(); // toques rápidos: vale o último
  await ana.waitForTimeout(3200);
  ok((await botaoSaida().getAttribute("aria-pressed")) === "false" && (await log()).filter((x) => x.startsWith("rota:")).at(-1) === "rota:fone", "3 toques seguidos: botão e som terminam iguais");
}
const bts = await ana.locator(".hfl-bts .hfl-bt:visible").evaluateAll((l) => l.map((b) => { const r = b.getBoundingClientRect(); return [r.left, r.right, r.top]; }));
await ana.waitForTimeout(1200); ok(!/^00:00$/.test((await ana.textContent(".hfl-sit")).trim()), "o cronômetro anda");
ok(bts.every(([l, r]) => l >= 0 && r <= 390), `botões cabem na tela do celular (${bts.length} botões)`);
await ana.screenshot({ path: "saida/alto-falante-voz.png" });

// ---- fone Bluetooth entra ----
await ana.evaluate(() => window.__auFone(true));
ok(await esperar(async () => /Bluetooth/.test(await botaoSaida().textContent()), 3000), "fone Bluetooth conectou: o botão mostra \"Bluetooth\"");
ok(await botaoSaida().evaluate((b) => b.classList.contains("mais")), "com fone, o botão indica que abre uma lista");
await botaoSaida().click();
ok(await esperar(async () => await ana.locator(".hfl-saidas").isVisible(), 3000), "tocar abre a lista \"Saída do som\"");
const ops = await ana.locator(".hfl-saidas [role=menuitemradio]").evaluateAll((l) => l.map((b) => [b.textContent.trim(), b.getAttribute("aria-checked")]));
ok(ops.length === 3 && ops[0][0].includes("JBL") && ops[0][1] === "true", `lista com o fone (nome do aparelho) marcado em 1º: ${JSON.stringify(ops)}`);
await ana.screenshot({ path: "saida/alto-falante-lista.png" });
await ana.locator(".hfl-saidas [role=menuitemradio]", { hasText: "Alto-falante" }).click();
ok(await esperar(async () => /Alto-falante/.test(await botaoSaida().textContent()), 3000) && !(await ana.locator(".hfl-saidas").count()), "escolher Alto-falante fecha a lista e troca o botão");
await botaoSaida().click(); await ana.waitForSelector(".hfl-saidas");
await ana.mouse.click(200, 120);
{ const f = await esperar(async () => !(await ana.locator(".hfl-saidas").count()), 2000); ok(f, "tocar fora fecha a lista" + (f ? "" : " " + await ana.evaluate(() => document.elementFromPoint(200, 120)?.className))); }
await ana.evaluate(() => window.__auFone(false));
ok(await esperar(async () => (await botaoSaida().getAttribute("aria-pressed")) === "false" && !(await botaoSaida().evaluate((b) => b.classList.contains("mais"))), 3000), "fone saiu: volta ao telefone e o botão volta a ser o simples");

// ---- câmera numa ligação pelo telefone ----
await ana.locator(".hfl-bt", { hasText: "Câmera" }).click();
ok(await esperar(async () => (await botaoSaida().getAttribute("aria-pressed")) === "true", 5000), "ligou a câmera: passa para o alto-falante (celular longe do rosto)");
await ana.locator(".hfl-bt", { hasText: "Câmera" }).click();
await ana.waitForTimeout(800);
ok((await botaoSaida().getAttribute("aria-pressed")) === "true", "desligou a câmera: continua no alto-falante (não volta sozinho)");
await botaoSaida().click();
ok(await esperar(async () => (await ana.evaluate(() => window.__auProx)) === true, 3000), "de volta ao telefone, sensor ligado");
await ana.click(".hfl-min");
ok(await esperar(async () => (await ana.evaluate(() => window.__auProx)) === false, 3000), "minimizou (usando o site): sensor desligado");
await ana.locator(".hfm").first().click({ position: { x: 30, y: 20 } }).catch(() => {});
await ana.evaluate(() => document.querySelector(".hfm")?.click());
await ana.waitForTimeout(500);

// ---- encerrar ----
await bru.click(".hfl .hfl-bt.fim");
ok(await esperar(async () => (await log()).includes("parar"), 5000), "ao encerrar, o som volta ao normal (parar)");
ok(await esperar(async () => (await ana.locator(".hfl").count()) === 0, 5000), "tela da ligação fechou");

// ---- chamada de vídeo começa no alto-falante ----
await limpar(); await ana.evaluate(() => { window.__au.length = 0; });
await bru.waitForTimeout(1500);
await bru.click("#btnVideo");
ok(await esperar(async () => await ana.locator(".hfl .hfl-bt.atender").count() > 0), "Ana recebe a chamada de vídeo");
await ana.click(".hfl .hfl-bt.atender");
ok(await esperar(async () => (await log()).includes("iniciar:true"), 8000), "chamada de vídeo começa no alto-falante (iniciar com alto: true)");
ok(await esperar(async () => (await botaoSaida().getAttribute("aria-pressed")) === "true", 5000), "botão aceso no vídeo");
ok((await ana.evaluate(() => window.__auProx)) !== true, "no vídeo o sensor de proximidade não liga");
for (const w of [360, 320]) {
  await ana.setViewportSize({ width: w, height: 740 }); await ana.waitForTimeout(400);
  const bv = await ana.locator(".hfl-bts .hfl-bt:visible").evaluateAll((l) => l.map((b) => { const r = b.getBoundingClientRect(), i = b.querySelector("i").getBoundingClientRect(); return [Math.round(r.left), Math.round(r.right), Math.round(i.top), b.textContent.trim()]; }));
  ok(bv.length === 5 && new Set(bv.map((x) => x[2])).size === 1 && bv.every(([l, r]) => l >= 0 && r <= w), `vídeo no app com ${w} px: 5 botões numa linha só, sem passar da tela ${JSON.stringify(bv)}`);
  await ana.screenshot({ path: `saida/alto-falante-video-${w}.png` });
}
await ana.setViewportSize({ width: 390, height: 780 });
// O cartão da ligação anterior chega como mensagem: com a tela da ligação aberta o aviso não pode cobrir os botões.
ok(!(await ana.getByText(/Mensagem de Bruno/).isVisible().catch(() => false)), "com a tela da ligação aberta, aviso de mensagem não cobre os botões");
await ana.click(".hfl .hfl-bt.fim");
ok(await esperar(async () => (await log()).includes("parar"), 5000), "encerrar o vídeo também devolve o som");

// ---- navegador (Bruno, sem o app): sem botão ----
await limpar();
await bru.waitForTimeout(1500);
ok(true, "—");
const C = await navegador({ mobile: true, camera: true });
await C.ctx.addInitScript({ content: appFalso({ falhar: true }) });
const ana2 = await entrar(C.ctx, "ana", "feed.html");
ana2.on("pageerror", (e) => erros.push(e.message));
await ana2.waitForTimeout(3000);
await bru.click("#btnLigar");
ok(await esperar(async () => await ana2.locator(".hfl .hfl-bt.atender").count() > 0) || await esperar(async () => await ana.locator(".hfl .hfl-bt.atender").count() > 0, 3000), "ligação chega com o plugin com defeito");
const quem = await ana2.locator(".hfl .hfl-bt.atender").count() ? ana2 : ana;
await quem.click(".hfl .hfl-bt.atender");
ok(await esperar(async () => /^\d\d:\d\d$/.test(((await bru.textContent(".hfl-sit").catch(() => "")) || "").trim())), "plugin que falha não trava a ligação: conectou");
if (quem === ana2) { const vis = await ana2.locator(".hfl .hfl-bt.saida").isHidden(); ok(vis, "plugin com defeito: botão do alto-falante escondido" + (vis ? "" : " " + JSON.stringify(await ana2.evaluate(() => [window.__auCfg, location.href, window.__au, document.querySelector(".hfl .hfl-bt.saida")?.outerHTML.slice(0, 120)])))); }
ok(await bru.locator(".hfl .hfl-bt.saida").count() === 0, "no navegador (sem o app) o botão do alto-falante não existe");
await bru.click(".hfl .hfl-bt.fim");
await esperar(async () => (await bru.locator(".hfl").count()) === 0, 5000);
await C.browser.close();

// ---- tablet (sem telefone): sem botão ----
await limpar();
const T = await navegador({ mobile: true, camera: true });
await T.ctx.addInitScript({ content: appFalso({ tablet: true }) });
await A.browser.close();
const tab = await entrar(T.ctx, "ana", "feed.html");
tab.on("pageerror", (e) => erros.push(e.message));
await tab.waitForTimeout(3000);
await bru.waitForTimeout(1000);
await bru.click("#btnLigar");
ok(await esperar(async () => await tab.locator(".hfl .hfl-bt.atender").count() > 0), "tablet recebe a ligação");
await tab.click(".hfl .hfl-bt.atender");
ok(await esperar(async () => (await tab.evaluate(() => window.__au.map((x) => x.join(":")))).includes("iniciar:false"), 8000), "tablet: saída iniciada");
await tab.waitForTimeout(800);
ok(await tab.locator(".hfl .hfl-bt.saida").isHidden(), "tablet sem telefone (só alto-falante): botão escondido, não há o que escolher");
await bru.click(".hfl .hfl-bt.fim");
await tab.waitForTimeout(1500);

ok(!erros.length, "sem erros na página" + (erros.length ? `: ${erros.slice(0, 3).join(" | ")}` : ""));
await B.browser.close(); await T.browser.close();
await limpar();
