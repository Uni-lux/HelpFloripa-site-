// "Compartilhar" de outros apps → Help Floripa (app do Android, 22/12/2026), com o app de mentira (plugin Recebido):
// compartilhar.html mostra o que veio e leva para a conversa, o Diário ou o Flash; nada sai sem a pessoa enviar.
// Uso: ./emulador.sh + node servidor-csp.mjs → node seed.mjs → [STORAGE=1] node t-compartilhar.mjs [pagina|chat|diario|flash|login|video|videosRede]
//   As de vídeo precisam de STORAGE=1. As partes podem rodar juntas (menos chat e video, que usam a mesma conversa).
import { navegador, entrar, garantirImagem, USUARIOS as U, BASE } from "./nav.mjs";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const ID = "123e4567-e89b-12d3-a456-426614174000";
const foto = (i) => readFileSync(garantirImagem(`saida/cp-foto${i}.png`, 900 + i * 10, 700)).toString("base64");

// O app de mentira: cada página lê os mesmos arquivos, como o celular lê da pasta, até alguém apagar.
const app = ([itens, texto, extra]) => {
  const M = "hf-teste-apagado"; // "apagar" vale para as próximas páginas
  const arqs = itens.map((x) => atob(x.b64));
  const P = {
    async info({ id }) { if (id !== "123e4567-e89b-12d3-a456-426614174000" || localStorage.getItem(M)) throw new Error("nao-existe"); return { texto, itens: itens.map((x, i) => ({ nome: x.nome, mime: x.mime, tam: x.tam || arqs[i].length, mini: x.mini || "" })), foraTipo: 0, foraTamanho: 0, foraErro: 0, ...extra }; },
    async ler({ i, pos, tam }) { window.__lidos = (window.__lidos || 0) + 1; return { dados: btoa(arqs[i].slice(pos, pos + tam)) }; },
    async apagar() { localStorage.setItem(M, "1"); }
  };
  if (window.top === window) window.Capacitor = { isNativePlatform: () => true, isPluginAvailable: (n) => n === "Recebido", Plugins: { Recebido: P } };
};
const abrir = async (itens, texto = "", { extra = {}, pagina = `compartilhar.html?id=${ID}`, quem = "ana", semLogin = false, antes = null } = {}) => {
  const { browser, ctx } = await navegador({ mobile: true });
  await ctx.addInitScript(app, [itens, texto, extra]);
  const p = semLogin ? await ctx.newPage() : await entrar(ctx, quem, antes);
  p.erros = []; p.on("pageerror", (e) => p.erros.push(e.message));
  if (semLogin || antes !== pagina) await p.goto(BASE + pagina);
  return { browser, ctx, p };
};
const F = (n) => Array.from({ length: n }, (_, i) => ({ nome: `f${i}.png`, mime: "image/png", b64: foto(i % 3) }));
const op = (p, t) => p.locator(".op-card", { hasText: t });
const semErro = (p, t) => ok(!p.erros.length, `${t}: sem erro na página ${p.erros.join(" | ")}`);
const pos = (n) => new Promise((r) => setTimeout(r, n));

const pagina = async () => {
  // A lista guardada pelo Mensagens dá as conversas recentes.
  let { browser, p } = await abrir(F(5), "Olha isso", { extra: { foraTipo: 2 }, antes: "mensagens.html" });
  await p.waitForSelector(".op-card", { timeout: 20000 });
  ok(await p.locator(".cp-mini").count() === 5, "mostra as 5 fotos");
  ok((await p.locator(".cp-texto").textContent()) === "Olha isso", "mostra o texto");
  ok(/2 arquivos ficaram de fora/.test(await p.locator(".cp-aviso").textContent()), "avisa o que ficou de fora");
  ok(/4 primeiras/.test(await op(p, "Diário").textContent()), "Diário avisa que entram 4");
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "cabe na largura do celular");
  await p.goto(BASE + "mensagens.html"); await p.waitForSelector("#listaConversas .conv-item", { timeout: 20000 });
  await p.waitForFunction(() => Object.keys(localStorage).some((k) => k.startsWith("hf-lista-msgs-")), null, { timeout: 10000 });
  await p.goto(BASE + `compartilhar.html?id=${ID}`); await p.waitForSelector(".cp-pessoa", { timeout: 15000 });
  ok(await p.locator(".cp-pessoa").count() >= 1, "conversas recentes aparecem");
  await p.screenshot({ path: "saida/compartilhar-1.png" });
  await p.locator("#cpFechar").click(); await p.waitForURL(/mensagens\.html/, { timeout: 10000 });
  ok(await p.evaluate(() => localStorage.getItem("hf-teste-apagado") === "1"), "cancelar volta para onde estava e apaga a cópia");
  semErro(p, "página"); await browser.close();

  ({ browser, p } = await abrir([], "https://exemplo.com/x"));
  await p.waitForSelector(".op-card", { timeout: 20000 });
  ok(await op(p, "flash").count() === 0, "link: sem a opção Flash");
  await p.goto(BASE + "compartilhar.html?id=../../x"); await p.waitForSelector(".cp-vazio strong", { timeout: 20000 });
  ok(/Nada para compartilhar/.test(await p.locator(".cp-vazio").textContent()), "endereço estranho: nada para compartilhar");
  semErro(p, "link"); await browser.close();

  ({ browser, p } = await abrir([{ nome: "v.mp4", mime: "video/mp4", b64: "AAAA", tam: 90 * 1024 * 1024 }]));
  await p.waitForSelector(".op-card", { timeout: 20000 });
  ok(!(await op(p, "conversa").isDisabled()) && !(await op(p, "Diário").isDisabled()), "vídeo de 90 MB: conversa e Diário ligados (até 200 MB)");
  await browser.close();
};

const chat = async () => {
  let { browser, p } = await abrir(F(3), "Legenda das fotos");
  await op(p, "conversa").click({ timeout: 20000 });
  await p.waitForSelector("#faixaRecebido:not([hidden])", { timeout: 20000 });
  ok(/3 fotos/.test(await p.locator("#frTexto").textContent()), "faixa no alto da lista: 3 fotos esperando a conversa");
  ok(!/recebido/.test(p.url()), "o endereço não guarda o recebido (recarregar não traz de novo)");
  await p.waitForSelector("#listaConversas .conv-item[data-outro]", { timeout: 20000 });
  await p.screenshot({ path: "saida/compartilhar-2.png" });
  await p.locator("#listaConversas .conv-item[data-outro]").first().click();
  await p.waitForSelector("#barraAnexo:not([hidden])", { timeout: 10000 });
  ok((await p.locator("#anexoTipo").textContent()) === "3 fotos" && (await p.locator("#texto").inputValue()) === "Legenda das fotos", "na conversa: 3 fotos e o texto prontos, sem enviar");
  await p.screenshot({ path: "saida/compartilhar-3.png" });
  // Conversa errada: volta e continua com o que foi compartilhado; não vira rascunho.
  await p.goBack(); await p.waitForSelector("#faixaRecebido:not([hidden])", { timeout: 10000 });
  ok(!(await p.evaluate(() => Object.entries(localStorage).some(([k, v]) => k.startsWith("hf-rascunhos-") && v.includes("Legenda das fotos")))), "voltou sem enviar: não vira rascunho da conversa");
  await p.locator("#listaConversas .conv-item[data-outro]").first().click();
  await p.waitForSelector("#barraAnexo:not([hidden])"); await pos(1200);
  const antes = await p.locator("#msgs img").count();
  await p.locator("#btnEnviar").click();
  await p.waitForFunction(() => !document.querySelector(".env-anel") && /Enviada|Visto/.test(document.querySelector(".msg-visto")?.textContent || ""), null, { timeout: 30000 });
  await p.waitForFunction((n) => document.querySelectorAll("#msgs img").length >= n + 3, antes, { timeout: 15000 });
  ok(await p.locator("#msgs", { hasText: "Legenda das fotos" }).count() === 1 && await p.locator("#barraAnexo").isHidden(), "enviou as 3, com o texto na primeira");
  await p.goBack(); await pos(600);
  ok(await p.locator("#faixaRecebido").isHidden(), "depois de enviar, a faixa não volta");
  semErro(p, "chat"); await browser.close();

  // Direto na conversa (recentes) e só link, com rascunho que já estava lá.
  ({ browser, p } = await abrir([], "https://exemplo.com/x", { pagina: `mensagens.html?conversa=${U.conv}&recebido=${ID}` }));
  await p.waitForFunction(() => document.getElementById("texto")?.value === "https://exemplo.com/x", null, { timeout: 20000 });
  ok(true, "link direto na conversa: fica no campo, sem enviar");
  await p.reload(); await p.waitForSelector("#chatPane:not([hidden])", { timeout: 20000 }); await pos(1500);
  ok(await p.locator("#faixaRecebido").isHidden(), "recarregar não traz de novo");
  semErro(p, "chat direto"); await browser.close();

  ({ browser, p } = await abrir(F(1), "", { pagina: `mensagens.html?recebido=${ID}` }));
  await p.waitForSelector("#faixaRecebido:not([hidden])", { timeout: 20000 });
  await p.locator("#frCancelar").click(); await p.locator("#listaConversas .conv-item[data-outro]").first().click(); await pos(1200);
  ok(await p.locator("#barraAnexo").isHidden(), "cancelou na faixa: a conversa abre normal");
  await browser.close();
};

const enquadrar = async (p, n) => { for (let i = 1; i <= n; i++) { await p.locator(".hfe-btn.pri").click({ timeout: 15000 }); await p.waitForFunction((k) => document.querySelectorAll("#pubPrevia .pub-foto").length === k, i, { timeout: 15000 }); } };
const diario = async () => {
  let { browser, p } = await abrir(F(6), "Reforma pronta");
  await op(p, "Diário").click({ timeout: 20000 });
  await p.waitForSelector("#folhaPublicar.aberta", { timeout: 25000 });
  await enquadrar(p, 4);
  ok((await p.locator("#pubTexto").inputValue()) === "Reforma pronta" && await p.locator('.pub-tipo.ativo[data-tipo="foto"]').count() === 1, "Diário: 4 das 6 fotos e o texto, no tipo Foto");
  await p.screenshot({ path: "saida/compartilhar-4.png" });
  await p.waitForTimeout(900); semErro(p, "Diário fotos");
  // Ficou uma publicação não terminada: compartilhar de novo pergunta.
  await p.evaluate(() => localStorage.removeItem("hf-teste-apagado"));
  p.on("dialog", (d) => d.accept());
  await p.goto(BASE + `feed.html?recebido=${ID}`);
  const cx = p.locator(".hf-confirma-fundo"); await cx.waitFor({ timeout: 25000 });
  ok(/não terminada/.test(await cx.textContent()), "já havia uma publicação: pergunta antes");
  await cx.locator("button", { hasText: "Começar a nova" }).click();
  await p.locator(".hfe-btn.pri").waitFor({ timeout: 20000 });
  await enquadrar(p, 4); ok(true, "a de antes foi para os Rascunhos e a nova começou");
  semErro(p, "Diário de novo"); await browser.close();

  ({ browser, p } = await abrir([], "Casa nova\nhttps://exemplo.com/x " + "a".repeat(1200), { pagina: `feed.html?recebido=${ID}`, quem: "bruno" }));
  await p.waitForFunction(() => document.getElementById("pubTexto")?.value.length === 1000, null, { timeout: 25000 });
  ok(await p.locator('.pub-tipo.ativo[data-tipo="texto"]').count() === 1, "link e texto longo: tipo Texto, cortado em 1000");
  semErro(p, "Diário texto"); await browser.close();
};

const flash = async () => {
  let { browser, p } = await abrir([...F(3), { nome: "v.mp4", mime: "video/mp4", b64: "AAAA" }], "Minha legenda");
  await op(p, "flash").click({ timeout: 20000 });
  await p.waitForSelector(".flash-lote:not([hidden])", { timeout: 25000 }); await p.waitForTimeout(600);
  ok(/3 fotos/.test(await p.locator(".flash-lote").textContent()), "Flash: 3 fotos, uma em cada flash (o vídeo fica de fora)");
  ok((await p.locator(".flash-legenda").inputValue()) === "Minha legenda", "o texto vira a legenda");
  await p.screenshot({ path: "saida/compartilhar-5.png" });
  semErro(p, "Flash"); await browser.close();
  ({ browser, p } = await abrir(F(1), "", { pagina: `feed.html?novoFlash=1&recebido=99999999-e89b-12d3-a456-426614174000` }));
  await p.waitForFunction(() => /não está mais aqui/.test(document.body.innerText) && !document.documentElement.classList.contains("hf-volta-flash"), null, { timeout: 20000 });
  ok(true, "cópia que já saiu do celular: avisa e não deixa a tela preta");
  await browser.close();
};

// As regras só aceitam o link do Storage de verdade: no teste, também o do emulador (e voltam no fim), como no t-storage.
const regras = (qual) => execFileSync("node", ["trocar-regras.mjs", qual], { cwd: new URL(".", import.meta.url).pathname });
const video = async () => {
  const RG = new URL("saida/regras-storage-teste.rules", import.meta.url).pathname;
  writeFileSync(RG, readFileSync(new URL("../firestore.rules", import.meta.url), "utf8").replaceAll("https://firebasestorage[.]googleapis[.]com/", "(https://firebasestorage[.]googleapis[.]com|http://127[.]0[.]0[.]1:9199)/"));
  regras(RG);
  try { await videoNoChat(); } finally { regras("main"); }
};
const videoNoChat = async () => {
  const grande = Buffer.concat([Buffer.from("1a45dfa3", "hex"), Buffer.alloc(2_000_000, 7)]);
  const { browser, p } = await abrir([{ nome: "v.webm", mime: "video/webm", b64: grande.toString("base64") }, ...F(1)], "", { pagina: `mensagens.html?conversa=${U.conv}&recebido=${ID}` });
  await p.waitForSelector("#barraAnexo:not([hidden])", { timeout: 25000 });
  ok(/1 foto e 1 vídeo/.test(await p.locator("#anexoTipo").textContent()), "vídeo + foto na conversa");
  ok(await p.evaluate(() => window.__lidos) >= 4, "vídeo lido em pedaços");
  const antes = await p.locator("#msgs video").count();
  await p.locator("#btnEnviar").click();
  await p.waitForFunction(() => !document.querySelector(".env-anel") && /Enviada|Visto/.test(document.querySelector(".msg-visto")?.textContent || ""), null, { timeout: 40000 });
  await p.waitForFunction((n) => document.querySelectorAll("#msgs video").length > n, antes, { timeout: 15000 });
  const { initializeApp } = await import("firebase-admin/app"), { getFirestore } = await import("firebase-admin/firestore"); process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
  const lv = (await getFirestore(initializeApp({ projectId: "demo-hf" }, "video")).collection(`conversas/${U.conv}/mensagens`).where("tipoArquivo", "==", "video").get()).docs.sort((x, y) => x.data().criadoEm.toMillis() - y.data().criadoEm.toMillis());
  const r = await fetch(lv.at(-1).data().arquivoUrl.replace(/#.*/, "")), b = Buffer.from(await r.arrayBuffer());
  ok(b.equals(grande), "o vídeo chegou inteiro, byte por byte");
  semErro(p, "vídeo"); await browser.close();
};
const videosRede = async () => {
  const WEBM = new URL("saida/cp-video.webm", import.meta.url).pathname;
  if (!existsSync(WEBM)) execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-f", "lavfi", "-i", "testsrc=size=320x568:rate=15:duration=3", "-c:v", "libvpx", WEBM]);
  const v = { nome: "v.webm", mime: "video/webm", b64: readFileSync(WEBM).toString("base64") };
  let { browser, p } = await abrir([v, v], "Meu vídeo", { pagina: `feed.html?recebido=${ID}` });
  await p.waitForSelector("#folhaPublicar.aberta #pubPrevia:not([hidden]) video", { timeout: 25000 });
  ok(await p.locator('.pub-tipo.ativo[data-tipo="video"]').count() === 1 && (await p.locator("#pubTexto").inputValue()) === "Meu vídeo", "Diário: entra o 1º vídeo, com o texto");
  semErro(p, "Diário vídeo"); await browser.close();
  ({ browser, p } = await abrir([v], "Olha", { pagina: `feed.html?novoFlash=1&recebido=${ID}` }));
  await p.waitForSelector(".flash-criar video", { timeout: 25000 }); await p.waitForTimeout(500);
  ok((await p.locator(".flash-legenda").inputValue()) === "Olha", "Flash: vídeo no criador, com a legenda");
  semErro(p, "Flash vídeo"); await browser.close();
};

const login = async () => {
  const { browser, p } = await abrir(F(1), "", { semLogin: true });
  await p.waitForURL(/login\.html\?redirect=/, { timeout: 25000 });
  await p.waitForFunction(() => !!window.__login); await p.waitForTimeout(800);
  await p.locator("#email").fill("ana@teste.com"); await p.locator("#senha").fill("teste123"); await p.locator("#formLogin button[type=submit], #entrar").first().click();
  await p.waitForSelector(".cp-mini", { timeout: 25000 });
  ok(/compartilhar\.html/.test(p.url()), "sem estar entrado: passa pelo login e volta para o que compartilhou");
  await browser.close();
};

const PARTES = { pagina, chat, diario, flash, login, ...(process.env.STORAGE === "1" ? { video, videosRede } : {}) };
const pedidas = process.argv.slice(2);
for (const [n, fn] of Object.entries(PARTES)) if (!pedidas.length || pedidas.includes(n)) { console.log(n); try { await fn(); } catch (e) { ok(false, `${n}: ${e.message.split("\n")[0]}`); } }
process.exit();
