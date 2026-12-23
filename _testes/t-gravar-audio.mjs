// Gravação de áudio (20/12/2026): campo vazio = microfone no botão redondo; segurar grava e soltar envia; deslizar para
// a esquerda cancela; para cima trava; tocar começa travado; travado tem pausa, prévia e enviar; toque curto não envia
// sozinho; trocar de conversa descarta (não manda para a outra). Também: "lida" verde-menta (não azul). Uso: node t-gravar-audio.mjs
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const CONV = [U.ana, U.bruno].sort().join("_");
const audios = async () => (await db.collection(`conversas/${CONV}/mensagens`).where("tipoArquivo", "==", "audio").get()).size;
const A = await navegador({ mobile: true, camera: true });
const p = await entrar(A.ctx, "ana", `mensagens.html?conversa=${CONV}`);
const erros = []; p.on("pageerror", (e) => erros.push(e.message));
await p.waitForSelector("body.chat-aberto", { timeout: 15000 }); await p.waitForTimeout(1200);
const bt = p.locator("#btnEnviar");
ok(await bt.evaluate((b) => b.classList.contains("mic") && b.querySelector("use").getAttribute("href") === "#i-mic"), "campo vazio: botão redondo vira microfone");
ok(await p.locator("#btnAudio").isHidden(), "microfone pequeno escondido (fica só o redondo)");
await p.locator("#texto").fill("oi");
ok(await bt.evaluate((b) => !b.classList.contains("mic") && b.querySelector("use").getAttribute("href") === "#i-enviar"), "com texto: volta a ser enviar");
await p.locator("#texto").fill("");
const caixa = await bt.boundingBox(); const cx = caixa.x + caixa.width / 2, cy = caixa.y + caixa.height / 2;
const s = await A.ctx.newCDPSession(p);
const toque = (type, x, y) => s.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });

// 1) segurar 1,6 s e soltar = envia
let antes = await audios();
await toque("touchStart", cx, cy); await p.waitForTimeout(400);
ok(await p.locator("#gravacao[data-modo=segurando]").isVisible(), "segurando: barra de gravação aparece");
ok(await p.locator("#gravTrava").isVisible(), "segurando: cadeado para travar aparece");
ok(await p.locator("#gravacaoDica").isVisible(), "segurando: “Deslize para cancelar”");
await p.waitForTimeout(1200);
ok(/^0:0[1-2]$/.test(await p.locator("#gravacaoTempo").textContent()), "tempo andando");
await toque("touchEnd"); await p.waitForTimeout(2500);
ok((await audios()) === antes + 1, "soltou: áudio enviado");
ok(await p.locator("#gravacao").isHidden(), "barra some depois de enviar");

// 2) segurar e deslizar para a esquerda = cancela
antes = await audios();
await toque("touchStart", cx, cy); await p.waitForTimeout(1200);
for (let i = 1; i <= 8; i++) { await toque("touchMove", cx - i * 18, cy); await p.waitForTimeout(30); if (i === 4) { const b = await bt.boundingBox(); ok(b.x + b.width / 2 < cx - 55, "o microfone acompanha o dedo"); } }
await p.waitForTimeout(300); await toque("touchEnd"); await p.waitForTimeout(1500);
ok((await audios()) === antes && await p.locator("#gravacao").isHidden(), "deslizou para a esquerda: cancelado, nada enviado");

// 3) segurar e deslizar para cima = trava; depois pausa, prévia e enviar
await toque("touchStart", cx, cy); await p.waitForTimeout(900);
for (let i = 1; i <= 6; i++) { await toque("touchMove", cx, cy - i * 16); await p.waitForTimeout(30); }
await toque("touchEnd"); await p.waitForTimeout(600);
ok(await p.locator("#gravacao[data-modo=travado]").isVisible(), "deslizou para cima: travado, continua gravando depois de soltar");
ok(await p.locator("#cancelarGravacao").isVisible() && await p.locator("#gravPausa").isVisible(), "travado: lixeira e pausa");
await p.waitForTimeout(500);
const temOnda = await p.evaluate(() => { const c = document.getElementById("gravOnda"); const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; for (let i = 3; i < d.length; i += 4) if (d[i]) return true; return false; });
ok(temOnda, "travado: onda ao vivo desenhada");
await p.waitForTimeout(800);
await p.locator("#gravPausa").click(); await p.waitForTimeout(400);
ok(await p.locator("#gravacao[data-modo=pausado]").isVisible() && await p.locator("#gravOuvir").isVisible(), "pausado: botão de ouvir a prévia");
await p.locator("#gravOuvir").click(); await p.waitForTimeout(500);
ok(await p.locator("#gravOuvir use").getAttribute("href") === "#i-pausa", "prévia tocando");
await p.locator("#gravPausa").click(); await p.waitForTimeout(500);
ok(await p.locator("#gravacao[data-modo=travado]").isVisible(), "continuar gravando");
antes = await audios();
await bt.click(); await p.waitForTimeout(2500);
ok((await audios()) === antes + 1, "travado: enviar manda o áudio");

// 4) toque curto = começa travado (não envia sozinho)
antes = await audios();
await bt.tap(); await p.waitForTimeout(900);
ok(await p.locator("#gravacao[data-modo=travado]").isVisible(), "toque rápido: começa a gravar travado");
await p.waitForTimeout(800);
ok((await audios()) === antes, "o toque não enviou o áudio que acabou de começar");
// 5) trocar de conversa descarta
await p.locator("#btnFecharConversa").click(); await p.waitForTimeout(1500);
ok(await p.locator("#gravacao").isHidden(), "saiu da conversa: gravação descartada");
await p.waitForTimeout(1200);
ok((await audios()) === antes, "nada foi enviado ao sair");

// 6) 23/12/2026: travado, arrastar a partir do Enviar ou da pausa também descarta (antes nada acontecia)
await p.goto(p.url().split("?")[0] + `?conversa=${CONV}`); await p.waitForSelector("body.chat-aberto", { timeout: 15000 }); await p.waitForTimeout(1200);
const meio = async (l) => { const b = await l.boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
for (const [de, nome] of [["#btnEnviar", "do Enviar"], ["#gravPausa", "da pausa"]]) {
  await p.waitForTimeout(700); await bt.tap(); await p.waitForTimeout(1000);
  const [x, y] = await meio(p.locator(de));
  await toque("touchStart", x, y); for (let i = 1; i <= 3; i++) { await toque("touchMove", x - i * 14, y); await p.waitForTimeout(30); } await toque("touchEnd"); await p.waitForTimeout(500);
  ok(await p.locator("#gravacao[data-modo=travado]").isVisible(), `arrastou pouco a partir ${nome}: nem envia nem pausa, continua gravando`);
  await toque("touchStart", x, y); for (let i = 1; i <= 8; i++) { await toque("touchMove", x - i * 16, y); await p.waitForTimeout(30); } await toque("touchEnd"); await p.waitForTimeout(700);
  ok(await p.locator("#gravacao").isHidden(), `arrastou a partir ${nome}: descartado`);
}
ok((await audios()) === antes, "nenhum áudio enviado pelos arrastos");
// 7) microfone que demora a abrir: a barra já aparece, e deslizar nesse meio-tempo cancela
await p.evaluate(() => { const m = navigator.mediaDevices, o = m.getUserMedia.bind(m); m.getUserMedia = async (c) => { await new Promise((r) => setTimeout(r, 1500)); return o(c); }; });
await p.waitForTimeout(700); await toque("touchStart", cx, cy); await p.waitForTimeout(500);
ok(await p.locator("#gravacao[data-modo=segurando]").isVisible(), "microfone abrindo: “Deslize para cancelar” já aparece");
for (let i = 1; i <= 8; i++) { await toque("touchMove", cx - i * 18, cy); await p.waitForTimeout(25); } await toque("touchEnd"); await p.waitForTimeout(2200);
ok(await p.locator("#gravacao").isHidden() && await p.locator("#caixaTexto").isVisible() && (await audios()) === antes, "deslizou antes de abrir: cancelado, sem começar a gravar");
await toque("touchStart", cx, cy); await p.waitForTimeout(3300); await toque("touchEnd"); await p.waitForTimeout(2300);
ok((await audios()) === antes + 1, "depois disso, segurar e soltar envia normal");

// lida verde
const cor = await p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--read").trim());
ok(/3ee89e|0a9461/i.test(cor), `“lida” em verde-menta (${cor})`);
ok(!erros.length, "sem erros" + (erros.length ? ": " + erros.join(" | ") : ""));
await A.browser.close();
