import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
// Quanto Notas e Suporte demoram para abrir dentro do Mensagens (celular simples: processador 4x mais lento + 4G).
process.env.PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS = "1";
const N = await navegador({ mobile: true, sw: true });
const p = await entrar(N.ctx, "ana", "mensagens.html");
await p.waitForFunction(() => navigator.serviceWorker?.controller, null, { timeout: 15000 }).catch(() => {});
await p.waitForSelector("#convNotas", { timeout: 20000 }); await p.waitForTimeout(3000);
const rede = await N.ctx.newCDPSession(p); await rede.send("Network.enable");
await rede.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: 4e6 / 8, uploadThroughput: 1e6 / 8 }).catch(() => {});
await rede.send("Emulation.setCPUThrottlingRate", { rate: 4 });
await p.evaluate((u) => localStorage.setItem("hf-notas-" + u, JSON.stringify({ notas: [{ id: "a", titulo: "Compras", texto: "[ ] pão", em: Date.now(), criadoEm: 1 }] })), U.ana);
const medir = async (nome, abrir, pronto, fechar) => { for (const vez of [1, 2]) { const t = Date.now(); await abrir(); await pronto(); console.log(nome, vez + "ª", Date.now() - t, "ms"); if (vez === 1 && nome === "Notas") { console.log(JSON.stringify(await p.frameLocator("#quadroMinhasNotas").locator("#ntRapida").evaluate((e) => ({ alt: e.offsetHeight, est: e.style.height, bg: getComputedStyle(document.body).backgroundColor })))); await p.screenshot({ path: "saida/notas-antes.png" }); } await p.waitForTimeout(500); await fechar(); await p.waitForTimeout(700); } };
await medir("Notas", () => p.click("#convNotas"), () => p.frameLocator("#quadroMinhasNotas").locator(".nt-card").first().waitFor({ timeout: 20000 }), () => p.click("#btnFecharNotas"));
await medir("Suporte", () => p.evaluate(() => document.querySelector("#btnSuporte, [data-suporte], #btnAjuda").click()), () => p.frameLocator("#quadroSuporte").locator(".sup-hero-selo").waitFor({ timeout: 20000 }), () => p.goBack());
await N.browser.close();
