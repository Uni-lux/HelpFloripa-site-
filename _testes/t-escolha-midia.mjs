// Seletor de fotos do app do Android (app-nativo.js + EscolhaMidia.java, 22/12/2026), com o app de mentira: antes de abrir
// um campo de arquivo, a página avisa quantas fotos cabem e se precisa do gerenciador de arquivos (importar figurinha).
// Também confere que nada muda no navegador, no app antigo (sem o aviso) e que cancelar "Trocar imagem" não troca depois.
// Uso: ./emulador.sh + node servidor-csp.mjs  →  node seed.mjs  →  node t-escolha-midia.mjs
import { navegador, entrar, garantirImagem, USUARIOS as U } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const fotos = [0, 1, 2, 3].map((i) => garantirImagem(`saida/em-foto${i}.png`, 700 + i * 10, 700));

const app = (antigo) => {
  window.__avisos = [];
  const base = { telaSegura() {}, versao: () => "1" };
  window.HFNativo = antigo ? base : { ...base, escolha: (n, arq) => { window.__avisos.push([n, arq]); } };
  window.Capacitor = { isNativePlatform: () => true, isPluginAvailable: (n) => n === "HFApp", Plugins: { HFApp: {} } };
};
const abrir = async (modo, pagina) => {
  const { browser, ctx } = await navegador({ mobile: true });
  if (modo) await ctx.addInitScript(app, modo === "antigo");
  const p = await entrar(ctx, "ana", pagina);
  p.erros = []; p.on("pageerror", (e) => p.erros.push(e.message));
  return { browser, p };
};
const avisos = (p) => p.evaluate(() => JSON.stringify(window.__avisos.splice(0)));
const tocar = async (p, alvo) => (await Promise.all([p.waitForEvent("filechooser", { timeout: 15000 }), typeof alvo === "string" ? p.locator(alvo).click() : alvo()]))[0];
const enquadrar = async (p, n) => {
  await p.locator(".hfe-btn.pri").click({ timeout: 15000 });
  await p.waitForFunction((k) => document.querySelectorAll("#pubPrevia .pub-foto").length === k, n, { timeout: 15000 });
};
const abrirForm = async (p) => {
  await p.waitForSelector("#btnComporFeed", { timeout: 30000 }); await p.waitForTimeout(1200);
  await p.locator("#btnComporFeed").click(); await p.waitForSelector("#folhaPublicar.aberta"); await p.waitForTimeout(300);
};

const diario = async () => {
  const { browser, p } = await abrir("novo", "feed.html");
  await abrirForm(p);
  await p.locator('.pub-tipo[data-tipo="foto"]').click();
  let fc = await tocar(p, "#pubEscolher");
  ok(await avisos(p) === "[[4,false]]", "Diário, Foto vazia: cabem 4");
  await fc.setFiles(fotos.slice(0, 1)); await enquadrar(p, 1);
  fc = await tocar(p, ".pub-foto-mais");
  ok(await avisos(p) === "[[3,false]]", "já tem 1: cabem 3");
  await fc.setFiles(fotos.slice(1, 3)); await enquadrar(p, 2); await enquadrar(p, 3);
  await tocar(p, ".pub-foto-mais");
  ok(await avisos(p) === "[[1,false]]", "já tem 3: cabe 1");

  // Texto com imagem: uma só; desistir de "Trocar imagem" não faz a próxima foto trocar a que estava.
  for (let i = 0; i < 3; i++) await p.locator("#pubPrevia .pub-foto .icone-btn").first().click();
  await p.locator('.pub-tipo[data-tipo="texto"]').click();
  await p.locator("#pubTexto").fill("Texto com imagem");
  fc = await tocar(p, "#pubFoto");
  ok(await avisos(p) === "[[1,false]]", "Texto: cabe 1 imagem");
  await fc.setFiles(fotos[0]); await p.locator(".hfe-btn.pri").click({ timeout: 15000 });
  await p.waitForSelector(".pub-casada-trocar", { timeout: 15000 });
  await tocar(p, ".pub-casada-trocar");
  await p.evaluate(() => document.getElementById("pubArquivoFoto").dispatchEvent(new Event("cancel", { bubbles: true })));
  fc = await tocar(p, "#pubFoto");
  await fc.setFiles(fotos[1]); await enquadrar(p, 2);
  ok(true, "cancelou a troca: a próxima imagem entra como 2ª foto (vira Foto)");
  ok(!p.erros.length, "Diário sem erro na página " + p.erros.join(" | "));
  await browser.close();
};

const flash = async () => {
  const { browser, p } = await abrir("novo", "feed.html?novoFlash=1");
  const gal = p.locator(".flash-esc-btn", { hasText: "Galeria" });
  await gal.waitFor({ timeout: 30000 });
  let fc = await tocar(p, () => gal.click());
  ok(await avisos(p) === "[[10,false]]", "Flash, galeria (campo fora da página): cabem 10");
  await fc.setFiles(fotos.slice(0, 3));
  await p.waitForSelector(".flash-lote:not([hidden]) .fl-mais", { timeout: 15000 }); await p.waitForTimeout(600);
  await tocar(p, ".flash-lote .fl-mais");
  ok(await avisos(p) === "[[7,false]]", "Flash com 3 fotos: cabem mais 7");
  ok(!p.erros.length, "Flash sem erro na página " + p.erros.join(" | "));
  await browser.close();
};

const chat = async () => {
  const { browser, p } = await abrir("novo", `mensagens.html?conversa=${U.conv}`);
  await p.waitForSelector("#btnEmoji", { timeout: 20000 }); await p.waitForTimeout(1500);
  await p.locator("#btnEmoji").click(); await p.waitForSelector("#painelEmoji.aberto");
  await p.locator("#painelEmoji").getByRole("tab", { name: "Figurinhas" }).or(p.locator("#painelEmoji button", { hasText: "Figurinhas" })).first().click();
  const menu = async (txt) => { await p.locator(".pe-novo").first().click(); await p.waitForSelector(".pe-menu"); return tocar(p, () => p.locator(".pe-menu").last().locator("button", { hasText: txt }).first().click()); };
  await menu("Importar figurinha");
  ok(await avisos(p) === "[[0,true]]", "importar figurinha: pede o gerenciador de arquivos");
  await menu("Criar de uma foto");
  ok(await avisos(p) === "[[0,false]]", "criar de uma foto: volta ao seletor de fotos");
  ok(!p.erros.length, "Mensagens sem erro na página " + p.erros.join(" | "));
  await browser.close();
};

const semApp = async (modo, nome) => {
  const { browser, p } = await abrir(modo, "feed.html");
  await abrirForm(p);
  await p.locator('.pub-tipo[data-tipo="foto"]').click();
  const fc = await tocar(p, "#pubEscolher");
  await fc.setFiles(fotos.slice(0, 2)); await enquadrar(p, 1); await enquadrar(p, 2);
  ok(!p.erros.length, `${nome}: escolher fotos continua igual ` + p.erros.join(" | "));
  await browser.close();
};

const PARTES = { diario, flash, chat, antigo: () => semApp("antigo", "app antigo"), navegador: () => semApp(null, "navegador") };
const pedidas = process.argv.slice(2);
for (const [n, fn] of Object.entries(PARTES)) if (!pedidas.length || pedidas.includes(n)) { console.log(n); try { await fn(); } catch (e) { ok(false, `${n}: ${e.message.split("\n")[0]}`); } }
process.exit();
