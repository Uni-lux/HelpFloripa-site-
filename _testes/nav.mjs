// Abre páginas do site (direto do disco) num Chromium ligado ao emulador demo-hf.
import { chromium } from "playwright-core";
import { readFileSync, existsSync, writeFileSync, mkdirSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";
export const SITE = process.env.SITE || fileURLToPath(new URL("..", import.meta.url));
export const BASE = process.env.CSP === "0" ? "http://127.0.0.1:5056/" : "http://127.0.0.1:5057/";
// FS_PORTA: porta do Firestore (8085; o medidor de leituras usa 8086, o proxy-contador.mjs).
const FS = process.env.FS_PORTA || "8085";
const FB = fileURLToPath(new URL("node_modules/firebase/", import.meta.url));
const TIPOS = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".webp": "image/webp", ".ico": "image/x-icon", ".svg": "image/svg+xml", ".json": "application/json" };
export const USUARIOS = JSON.parse(readFileSync(new URL("saida/seed.json", import.meta.url), "utf8"));

export function firebasePatch() {
  let s = readFileSync(join(SITE, "firebase.js"), "utf8");
  s = s.replace('projectId: "helpfloripa-61e0d"', 'projectId: "demo-hf"').replace(/apiKey: "[^"]+"/, 'apiKey: "fake-api-key"');
  s = s.replace("onAuthStateChanged } from", "onAuthStateChanged, connectAuthEmulator, signInWithEmailAndPassword } from");
  s = s.replace("import { getFirestore,", "import { connectFirestoreEmulator, getFirestore,");
  // App Check (reCAPTCHA) fica fora dos testes: o Google não é alcançável daqui e o emulador não confere a prova.
  s = s.replace(/const CHAVE_APP_CHECK = "[^"]*";/, 'const CHAVE_APP_CHECK = "";');
  s = s.replace(/const auth = contaNaHora\(.*?, app\);/, '$& connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true }); window.__login = (e, p) => signInWithEmailAndPassword(auth, e, p);');
  s = s.replace("window.firebaseApp = app;", `connectFirestoreEmulator(db, "127.0.0.1", ${FS});\nwindow.firebaseApp = app;`);
  if (!s.includes("connectAuthEmulator(auth") || !s.includes("connectFirestoreEmulator(db")) throw new Error("patch do firebase.js falhou");
  // STORAGE=1: liga a chave USAR_STORAGE e aponta o Storage para o emulador (porta 9199; a CSP do servidor-csp.mjs libera).
  // Sem STORAGE=1 os testes seguem sem o Storage (fotos dentro dos documentos), como antes de ele ser ligado.
  if (process.env.STORAGE !== "1") s = s.replace("const USAR_STORAGE = true;", "const USAR_STORAGE = false;");
  if (process.env.STORAGE === "1") {
    s = s.replace("const USAR_STORAGE = false;", "const USAR_STORAGE = true;");
    s = s.replace('const { getStorage } = await import(', 'const { getStorage, connectStorageEmulator } = await import(');
    s = s.replace("window.firebaseStorage = storage;", 'connectStorageEmulator(storage, "127.0.0.1", 9199); window.firebaseStorage = storage;');
    if (!s.includes("connectStorageEmulator(storage")) throw new Error("patch do Storage falhou");
  }
  return s;
}

// CSP de verdade: só acrescenta o emulador (127.0.0.1) e tira o upgrade-insecure-requests.
function cspDeTeste(html) {
  return html.replace(/(<meta http-equiv="Content-Security-Policy" content=")([^"]*)"/, (_, a, c) => a + c.replace("connect-src", `connect-src http://127.0.0.1:${FS} http://127.0.0.1:9099 ws://127.0.0.1:${FS}`).replace(/;\s*upgrade-insecure-requests/, "") + '"');
}
// camera: true liga uma câmera de mentira (vídeo de teste do Chromium) já com permissão.
export async function navegador({ mobile = false, headless = true, csp = process.env.CSP !== "0", camera = false, sw = false, rede = false, convite = false, secoes = false } = {}) {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || ["/opt/pw-browsers/chromium-1243/chrome-linux64/chrome", "/opt/pw-browsers/chromium-1194/chrome-linux/chrome"].find((c) => existsSync(c)), headless, args: ["--no-proxy-server", "--disable-features=LocalNetworkAccessChecks,BlockInsecurePrivateNetworkRequests", ...(camera ? ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream"] : [])] });
  const ctx = await browser.newContext({ bypassCSP: !csp, serviceWorkers: sw ? "allow" : "block", ...(mobile ? { viewport: { width: 390, height: 780 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { viewport: { width: 1280, height: 860 } }), locale: "pt-BR", timezoneId: "America/Sao_Paulo" });
  // Cartão "Ativar notificações" (push.js): fica por cima dos botões de baixo; só com { convite: true }.
  // Formulário de Meus negócios: os assuntos já abertos (os testes preenchem direto); { secoes: true } = como a pessoa vê, em linhas.
  if (!secoes) await ctx.addInitScript(() => { window.__hfSecoesAbertas = true; });
  if (!convite) await ctx.addInitScript(() => { window.__hfPushConvite = true; });
  // Os testes antigos abrem as páginas sozinhas; a rede numa página só (rede.html) só com { rede: true }.
  if (!rede) await ctx.addInitScript(() => { try { localStorage.setItem("hf-sem-rede", "1"); } catch {} });
  else await ctx.addInitScript(() => { try { localStorage.removeItem("hf-sem-rede"); } catch {} });
  // Funções do servidor (planos, corrida, roubos...): sempre no emulador (porta 5001), nunca no projeto de verdade.
  await ctx.addInitScript(() => { window.__hfFuncoesEmulador ||= 5001; window.__hfEmailsProprios ??= false; });
  // Capa dos vídeos (video-arquivo.js): no teste o Storage é o emulador (http://127.0.0.1:9199).
  await ctx.addInitScript(() => { window.__hfCapaTeste = /^http:\/\/127\.0\.0\.1:9199\/v0\/b\/[^/]+\/o\/[^#\s"'<>]+$/; });
  if (camera) await ctx.grantPermissions(["camera", "microphone"], { origin: BASE.replace(/\/$/, "") });
  await ctx.route("https://www.gstatic.com/firebasejs/**", (r) => {
    const nome = new URL(r.request().url()).pathname.split("/").pop();
    const p = FB + nome;
    return existsSync(p) ? r.fulfill({ body: readFileSync(p), contentType: "text/javascript" }) : r.abort();
  });
  // Aviso de manutenção (manutencao.js) fora dos testes: o cartão cobre botões embaixo da tela.
  await ctx.route(/\/manutencao\.js(\?.*)?$/, (r) => r.fulfill({ body: "export function avisoManutencao() {}", contentType: "text/javascript" }));
  await ctx.route(/\/firebase\.js(\?.*)?$/, (r) => r.fulfill({ body: firebasePatch(), contentType: "text/javascript" }));
  await ctx.route(/^https?:\/\/(?!hf\.local|127\.0\.0\.1|localhost|www\.gstatic\.com)/, (r) => r.abort());
  // STORAGE=1: os filtros de foto do site aceitam só https://firebasestorage.googleapis.com/ (o site real); no teste,
  // os .js saem com o endereço do emulador (http://127.0.0.1:9199/) aceito também. As páginas .html não são mexidas.
  if (process.env.STORAGE === "1") await ctx.route(/127\.0\.0\.1:505[67]\/[^?]*\.js(\?.*)?$/, async (r) => {
    if (/\/(firebase|manutencao)\.js/.test(r.request().url())) return r.fallback();
    const resp = await r.fetch();
    const corpo = (await resp.text()).replaceAll("https:\\/\\/firebasestorage\\.googleapis\\.com\\/", "(?:https:\\/\\/firebasestorage\\.googleapis\\.com|http:\\/\\/127\\.0\\.0\\.1:9199)\\/");
    return r.fulfill({ response: resp, body: corpo });
  });
  return { browser, ctx };
}

export async function entrar(ctx, quem, pagina) {
  const page = await ctx.newPage();
  page.on("pageerror", (e) => console.log(`[pageerror ${quem}]`, e.message));
  page.on("console", (m) => { if (m.type() === "error") console.log(`[console ${quem}]`, m.text().slice(0, 300)); });
  await page.goto(BASE + "login.html");
  await page.waitForFunction(() => !!window.__login, null, { timeout: 20000 });
  await page.evaluate(([e]) => window.__login(e, "teste123"), [`${quem}@teste.com`]);
  if (pagina) await page.goto(BASE + pagina);
  return page;
}

// Imagem de teste (PNG em degradê) criada na hora se ainda não existe: os testes não dependem da ordem.
export function garantirImagem(caminho, w = 1200, h = 800) {
  const arq = caminho.startsWith("/") ? caminho : fileURLToPath(new URL(caminho, import.meta.url));
  if (existsSync(arq)) return arq;
  mkdirSync(arq.replace(/\/[^/]*$/, ""), { recursive: true });
  const linhas = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) { const o = y * (w * 3 + 1); for (let x = 0; x < w; x++) { linhas[o + 1 + x * 3] = (x * 255 / w) | 0; linhas[o + 2 + x * 3] = (y * 255 / h) | 0; linhas[o + 3 + x * 3] = 160; } }
  const crc = (b) => { let c = ~0; for (const v of b) { c ^= v; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); } return ~c >>> 0; };
  const bloco = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  writeFileSync(arq, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), bloco("IHDR", ihdr), bloco("IDAT", deflateSync(linhas)), bloco("IEND", Buffer.alloc(0))]));
  return arq;
}

// Meus negócios: abre a página de um negócio (uma linha por negócio desde 27/12/2026).
export async function abrirNegocio(p, tipo, linha = "") {
  await p.waitForSelector(`#neg-${tipo}`, { timeout: 20000 });
  await p.click(`#neg-${tipo}`); await p.waitForSelector("#ngPag:not([hidden]) #ngEditar", { timeout: 8000 });
  if (linha) await p.click(linha);
}
