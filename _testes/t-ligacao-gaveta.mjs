// Gavetinha dos controles da ligação (19/12/2026, pedido do dono: "compacta, a pessoa puxa e aparece a gavetinha").
// Confere: começa fechada só com ícones (nomes só para o leitor de tela) e os botões funcionam assim; puxar para cima
// abre (nomes, conexão medida de verdade, extras); puxar para baixo fecha; arrasto curto não muda; tocar na alça
// alterna; Esc fecha; "Minha imagem" esconde/mostra a prévia no vídeo; "Usar o site" minimiza; a escolha vale na próxima.
// Uso: node seed.mjs && node t-ligacao-gaveta.mjs
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const limpar = async () => { for (const d of (await db.collection("chamadas").get()).docs) await d.ref.delete(); };
await limpar();
const esperar = async (fn, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn().catch(() => false)) return true; await new Promise((r) => setTimeout(r, 200)); } return false; };
const A = await navegador({ mobile: true, camera: true }), B = await navegador({ mobile: true, camera: true });
const ana = await entrar(A.ctx, "ana", "feed.html");
const bru = await entrar(B.ctx, "bruno", `mensagens.html?conversa=${U.conv}`);
const erros = []; ana.on("pageerror", (e) => erros.push(e.message)); bru.on("pageerror", (e) => erros.push(e.message));
await bru.waitForSelector("#btnVideo:not([hidden])", { timeout: 20000 });
await ana.waitForTimeout(3000);
await bru.click("#btnVideo");
ok(await esperar(async () => await ana.locator(".hfl .hfl-bt.atender").count() > 0), "Ana recebe a chamada de vídeo");
await ana.click(".hfl .hfl-bt.atender");
ok(await esperar(async () => /^\d\d:\d\d$/.test(((await ana.textContent(".hfl-sit").catch(() => "")) || "").trim())), "conectou");

const gav = ana.locator(".hfl .hfl-bts.gav");
const aberta = () => gav.evaluate((g) => g.classList.contains("aberta"));
const nomeVisivel = () => ana.locator(".hfl-linha .hfl-bt", { hasText: "Silenciar" }).locator("span").evaluate((s) => s.getBoundingClientRect().width > 20);
ok(await gav.count() === 1 && !(await aberta()), "começa fechada");
ok(!(await nomeVisivel()) && /Silenciar/.test(await ana.locator(".hfl-linha .hfl-bt").nth(1).getAttribute("aria-label")), "fechada: só os ícones (o nome fica para o leitor de tela)");
const caixa = await gav.boundingBox();
ok(caixa.height < 110, `fechada é baixa (${Math.round(caixa.height)} px)`);
ok((await ana.locator(".hfl-alca").getAttribute("aria-expanded")) === "false", "alça diz que está fechada");
// Botão funciona com ela fechada
await ana.locator(".hfl-linha .hfl-bt", { hasText: "Silenciar" }).click();
ok(await esperar(async () => /Mudo/.test(await ana.locator(".hfl-linha .hfl-bt").nth(1).textContent()), 3000) && !(await aberta()), "tocar num botão com ela fechada funciona e não abre a gaveta");
await ana.locator(".hfl-linha .hfl-bt", { hasText: "Mudo" }).click();
await ana.screenshot({ path: "saida/gaveta-fechada.png" });

const puxar = async (de, dy, passos = 8) => {
  const b = await ana.locator(de).boundingBox();
  const x = b.x + b.width / 2, y = b.y + b.height / 2;
  await ana.mouse.move(x, y); await ana.mouse.down();
  for (let i = 1; i <= passos; i++) await ana.mouse.move(x, y + (dy * i) / passos);
  await ana.mouse.up(); await ana.waitForTimeout(450);
};
await puxar(".hfl-alca", -12);
ok(!(await aberta()), "arrasto curto (12 px) não abre");
await puxar(".hfl-alca", -90);
ok(await aberta(), "puxar a alça para cima abre a gavetinha");
ok(await nomeVisivel(), "aberta: aparecem os nomes dos botões");
ok((await ana.locator(".hfl-alca").getAttribute("aria-expanded")) === "true", "alça diz que está aberta");
ok(await ana.locator(".hfl-extra", { hasText: "Usar o site" }).isVisible() && await ana.locator(".hfl-extra", { hasText: "Minha imagem" }).isVisible(), "aberta: extras Usar o site e Minha imagem");
ok(await esperar(async () => /Conexão (ótima|boa|fraca) · (direta|pelo servidor)/.test(await ana.textContent(".hfl-conexao")), 8000), "conexão medida de verdade: " + (await ana.textContent(".hfl-conexao")));
const n = await ana.locator(".hfl-conexao").getAttribute("data-n");
ok(["1", "2", "3"].includes(n), `barrinhas do sinal acesas (${n})`);
const bv = await ana.locator(".hfl-linha .hfl-bt:visible").evaluateAll((l) => l.map((b) => { const r = b.getBoundingClientRect(); return [r.left, r.right]; }));
ok(bv.every(([l, r]) => l >= 0 && r <= 390), "aberta: nada passa da tela");
await ana.screenshot({ path: "saida/gaveta-aberta.png" });
// Minha imagem
ok(await ana.locator(".hfl-local").isVisible(), "prévia da minha câmera à vista");
await ana.locator(".hfl-extra", { hasText: "Minha imagem" }).click();
ok(await ana.locator(".hfl-local").isHidden() && (await ana.locator(".hfl-extra", { hasText: "Minha imagem" }).getAttribute("aria-pressed")) === "false", "Minha imagem esconde a prévia");
await ana.locator(".hfl-extra", { hasText: "Minha imagem" }).click();
ok(await ana.locator(".hfl-local").isVisible(), "tocar de novo mostra a prévia");
// Fechar: puxar para baixo pelo espaço vazio
await puxar(".hfl-alca", 90);
ok(!(await aberta()), "puxar para baixo fecha");
// alça: toque alterna
await ana.locator(".hfl-alca").click(); await ana.waitForTimeout(300);
ok(await aberta(), "tocar na alça abre");
await ana.keyboard.press("Escape"); await ana.waitForTimeout(300);
ok(!(await aberta()) && await ana.locator(".hfl").isVisible(), "Esc fecha só a gavetinha (a ligação continua)");
// Teclado: Enter na alça abre, Enter de novo fecha
await ana.locator(".hfl-alca").focus(); await ana.keyboard.press("Enter"); await ana.waitForTimeout(300);
ok(await aberta(), "Enter na alça abre (teclado)");
await ana.keyboard.press("Enter"); await ana.waitForTimeout(300);
ok(!(await aberta()), "Enter de novo fecha");
// Usar o site
await ana.locator(".hfl-alca").click(); await ana.waitForTimeout(300);
await ana.locator(".hfl-extra", { hasText: "Usar o site" }).click();
ok(await esperar(async () => (await ana.locator(".hfl.minimizada").count()) === 1, 3000), "Usar o site minimiza a ligação");
await ana.evaluate(() => document.querySelector(".hfm")?.click());
await esperar(async () => (await ana.locator(".hfl:not(.minimizada)").count()) === 1, 3000);
// Abre e encerra: a próxima ligação começa aberta (a escolha fica na aba)
await ana.locator(".hfl-alca").click(); await ana.waitForTimeout(300);
ok(await aberta(), "aberta de novo");
await ana.locator(".hfl-linha .hfl-bt.fim").click();
ok(await esperar(async () => (await ana.locator(".hfl").count()) === 0, 5000), "Encerrar fecha a ligação");
await limpar(); await bru.waitForTimeout(1500);
await esperar(async () => (await bru.locator(".hfl").count()) === 0, 5000);
await bru.click("#btnLigar");
ok(await esperar(async () => await ana.locator(".hfl .hfl-bt.atender").count() > 0), "nova ligação de voz chega");
await ana.click(".hfl .hfl-bt.atender");
ok(await esperar(async () => await aberta(), 6000), "a escolha (aberta) vale na próxima ligação");
ok(await ana.locator(".hfl-extra", { hasText: "Minha imagem" }).isHidden(), "na voz sem câmera não aparece \"Minha imagem\"");
await ana.setViewportSize({ width: 320, height: 640 }); await ana.waitForTimeout(400);
const b320 = await ana.locator(".hfl-linha .hfl-bt:visible, .hfl-extra:visible").evaluateAll((l) => l.map((b) => b.getBoundingClientRect().right));
ok(b320.every((r) => r <= 320), "aberta em 320 px: nada passa da tela");
await ana.screenshot({ path: "saida/gaveta-320.png" });
await ana.locator(".hfl-linha .hfl-bt.fim").click();
await ana.waitForTimeout(1000);
ok(!erros.length, "sem erros na página" + (erros.length ? ": " + erros.slice(0, 3).join(" | ") : ""));
await A.browser.close(); await B.browser.close(); await limpar();
