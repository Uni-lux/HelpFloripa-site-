// Começo nativo da publicação e do flash (app do Android, 23/12/2026), com o app de mentira (plugins Criar e Recebido).
// Uso: FUNCOES=1 ./emulador.sh + node servidor-csp.mjs → node seed.mjs → [STORAGE=1] node t-criar-nativo.mjs [diario|flash|perfil|site|video]
//   As partes podem rodar juntas ("video" precisa de STORAGE=1).
import { navegador, entrar, garantirImagem, BASE } from "./nav.mjs";
import { existsSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
let ruins = 0; const ok = (c, m) => { if (!c) ruins++; console.log(c ? "  ✔" : "  ✘", m); };
const ID = "123e4567-e89b-12d3-a456-426614174000";
const foto = (i) => ({ nome: `f${i}.png`, mime: "image/png", b64: readFileSync(garantirImagem(`saida/cp-foto${i}.png`, 900 + i * 10, 700)).toString("base64") });
const F = [foto(0), foto(1), foto(2)];
// respostas: fila do que o app devolve a cada abertura ({ modo, itens: n } vira arquivos).
const app = ([itens]) => {
  if (window.top !== window) return;
  window.__pedidos = []; window.__fila = JSON.parse(sessionStorage.getItem("fila") || "[]");
  let agora = [];
  window.Capacitor = { isNativePlatform: () => true, isPluginAvailable: (n) => ["Criar", "Recebido"].includes(n), Plugins: {
    Criar: { async abrir(o) { window.__pedidos.push(o); const r = window.__fila.shift() || { cancelado: true }; await new Promise((k) => setTimeout(k, r.espera || 60)); if (r.falha) throw new Error("quebrou"); agora = (r.quais || []).map((i) => itens[i]); return { ...r, ...(r.quais ? { id: "123e4567-e89b-12d3-a456-426614174000" } : {}) }; } },
    Recebido: { async info() { if (!agora.length) throw new Error("nao-existe"); return { texto: "", itens: agora.map((x) => ({ nome: x.nome, mime: x.mime, tam: atob(x.b64).length })) }; }, async ler({ i, pos, tam }) { return { dados: btoa(atob(agora[i].b64).slice(pos, pos + tam)) }; }, async apagar() { agora = []; window.__apagou = true; } }
  } };
};
const abrir = async (pagina, { fila = [], itens = F, quem = "ana", camera = false } = {}) => {
  const { browser, ctx } = await navegador({ mobile: true, camera });
  await ctx.addInitScript((f) => { if (!sessionStorage.getItem("fila")) sessionStorage.setItem("fila", f); }, JSON.stringify(fila));
  await ctx.addInitScript(app, [itens]);
  const p = await entrar(ctx, quem, pagina); p.erros = []; p.on("pageerror", (e) => p.erros.push(e.message));
  return { browser, p };
};
const responder = (p, r) => p.evaluate((x) => window.__fila.push(x), r);
const semErro = (p, t) => ok(!p.erros.length, `${t}: sem erro na página ${p.erros.join(" | ")}`);
const mais = (p) => p.locator("#btnComporFeed").click();
const espera = (p, f, t = 9000) => p.waitForFunction(f, null, { timeout: t }).then(() => true, () => false);
const fecharPub = async (p) => { await p.evaluate(() => { for (const k of Object.keys(localStorage)) if (k.startsWith("hf-pub-auto-")) localStorage.removeItem(k); }); };

const diario = async () => {
  const { browser, p } = await abrir("feed.html");
  await p.waitForSelector("#btnComporFeed", { timeout: 20000 }); await espera(p, () => !!window.__hfAbrirFlash, 20000);
  await mais(p); await p.waitForTimeout(900);
  ok(await p.evaluate(() => window.__pedidos.length === 1 && window.__pedidos[0].modo === "diario" && !window.__pedidos[0].camera), "“+” abre a galeria do app em Publicação");
  ok(await p.locator("#folhaPublicar.aberta").count() === 0, "desistir não abre o formulário");
  await responder(p, { cancelado: true, espera: 700 }); await mais(p); await mais(p); await p.waitForTimeout(1000);
  ok(await p.evaluate(() => window.__pedidos.length) === 2, "dois toques seguidos abrem uma vez só");
  await responder(p, { modo: "enquete" }); await mais(p);
  await p.waitForSelector("#folhaPublicar.aberta #pubEnquete:not([hidden])", { timeout: 9000 });
  ok(await p.locator('.pub-tipo.ativo[data-tipo="enquete"]').count() === 1, "“Enquete” na barra abre o formulário na enquete");
  await p.locator("#folhaPublicar [data-fechar]").first().click(); await p.waitForTimeout(700);
  await responder(p, { modo: "diario", quais: [0, 1] }); await mais(p);
  await p.waitForSelector(".hfe-fundo", { timeout: 15000 });
  for (let i = 0; i < 2; i++) { await p.waitForSelector(".hfe-btn.pri:enabled", { timeout: 15000 }); await p.waitForTimeout(400); await p.locator(".hfe-btn.pri").last().click(); await p.waitForTimeout(900); }
  ok(await espera(p, () => document.querySelectorAll("#pubPrevia img").length >= 2) && await p.locator('.pub-tipo.ativo[data-tipo="foto"]').count() === 1, "2 fotos da galeria do app entram na publicação");
  ok(await p.evaluate(() => window.__apagou === true), "a cópia sai do celular depois de lida");
  await p.screenshot({ path: "saida/criar-publicar.png" });
  await p.locator("#pubTexto").fill("Ainda escrevendo"); await p.waitForTimeout(900);
  // Publicação não terminada: o "+" continua dela, sem passar pela galeria.
  await p.reload(); await espera(p, () => !!window.__hfAbrirFlash, 20000); await mais(p);
  await p.waitForSelector("#folhaPublicar.aberta", { timeout: 9000 });
  ok(await p.evaluate(() => window.__pedidos.length) === 0 && (await p.locator("#pubTexto").inputValue()) === "Ainda escrevendo", "publicação não terminada: o “+” volta para ela");
  await fecharPub(p); semErro(p, "Diário"); await browser.close();
};
const flash = async () => {
  const { browser, p } = await abrir("feed.html?novoFlash=1", { fila: [{ modo: "flash", quais: [0, 1] }] });
  await p.waitForSelector(".flash-criar .flash-foto", { timeout: 25000 });
  ok(await p.evaluate(() => window.__pedidos[0].modo === "flash" && window.__pedidos[0].camera === true), "atalho/“Seu flash” começa na câmera do app");
  ok(await espera(p, () => document.querySelectorAll(".flash-lote img, .flash-lote button").length >= 2), "2 fotos: um flash cada");
  ok(!(await p.evaluate(() => document.documentElement.classList.contains("hf-volta-flash"))), "a tela preta de espera saiu");
  await p.screenshot({ path: "saida/criar-flash.png" }); semErro(p, "flash"); await browser.close();

  const s = await abrir("feed.html"); await espera(s.p, () => !!window.__hfAbrirFlash, 20000);
  await responder(s.p, { modo: "flashtexto" }); await s.p.evaluate(() => window.__hfAbrirFlash());
  await s.p.waitForSelector(".flash-criar", { timeout: 9000 }); await s.p.waitForTimeout(600);
  ok(await s.p.locator(".flash-criar textarea:visible").count() >= 1 && await s.p.locator(".flash-foto").count() === 0, "“Aa Só texto” abre o quadro de texto");
  await s.p.locator(".flash-criar [aria-label='Fechar']").first().click(); await s.p.waitForTimeout(700);
  await responder(s.p, { modo: "rascunhos" }); await s.p.evaluate(() => window.__hfAbrirFlash());
  ok(await s.p.waitForSelector("#folhaLista.aberta", { timeout: 9000 }).then(() => true, () => false) && /Rascunhos do Flash/.test(await s.p.locator("#folhaLista").textContent()), "“Rascunhos” abre a lista");
  await s.p.locator("#folhaLista [data-fechar]").first().click(); await s.p.waitForTimeout(600);
  await responder(s.p, { modo: "diario", quais: [2] }); await s.p.evaluate(() => window.__hfAbrirFlash());
  ok(await s.p.waitForSelector(".hfe-fundo", { timeout: 15000 }).then(() => true, () => false) && await s.p.locator(".flash-criar").count() === 0, "trocou para Publicação lá: a foto vai para o Diário");
  semErro(s.p, "texto/rascunhos"); await s.browser.close();
};
const perfil = async () => {
  const { browser, p } = await abrir("usuarios.html"); await p.waitForSelector("#btnCompor", { state: "attached", timeout: 20000 }); await p.waitForTimeout(2500);
  await responder(p, { modo: "texto" }); await p.evaluate(() => document.getElementById("btnCompor").click());
  ok(await p.waitForSelector("#folhaPublicar.aberta", { timeout: 9000 }).then(() => true, () => false) && await p.evaluate(() => window.__pedidos.length === 1), "Perfil: publicar também começa pelo app");
  semErro(p, "perfil"); await browser.close();
};
const site = async () => {
  // Sem permissão, erro do app ou arquivo ilegível: nunca fica travado.
  const { browser, p } = await abrir("feed.html", { camera: true }); await espera(p, () => !!window.__hfAbrirFlash, 20000);
  await responder(p, { modo: "site", pedido: "diario" }); await mais(p);
  ok(await p.waitForSelector("#folhaPublicar.aberta", { timeout: 9000 }).then(() => true, () => false), "sem a galeria: abre o formulário do site");
  await p.locator("#folhaPublicar [data-fechar]").first().click(); await p.waitForTimeout(600);
  await responder(p, { falha: true }); await mais(p);
  ok(await p.waitForSelector("#folhaPublicar.aberta", { timeout: 9000 }).then(() => true, () => false), "app falhou: abre o formulário do site");
  await p.locator("#folhaPublicar [data-fechar]").first().click(); await p.waitForTimeout(600);
  await responder(p, { erro: "leitura" }); await mais(p);
  ok(await espera(p, () => /Não deu para abrir o que você escolheu/.test(document.body.textContent)), "arquivo que não abre: avisa");
  await responder(p, { modo: "javascript:alert(1)" }); await mais(p); await p.waitForTimeout(700);
  ok(await p.locator("#folhaPublicar.aberta").count() === 0, "resposta desconhecida é ignorada");
  await responder(p, { modo: "site", pedido: "flash" }); await p.evaluate(() => window.__hfAbrirFlash());
  ok(await p.waitForSelector(".flash-criar", { timeout: 9000 }).then(() => true, () => false), "sem câmera do app: o criador do site abre");
  semErro(p, "reserva"); await browser.close();
  // Navegador comum e app antigo: tudo como antes.
  const n = await navegador({ mobile: true }), q = await entrar(n.ctx, "ana", "feed.html"); await espera(q, () => !!window.__hfAbrirFlash, 20000);
  await q.locator("#btnComporFeed").click(); ok(await q.waitForSelector("#folhaPublicar.aberta", { timeout: 9000 }).then(() => true, () => false), "navegador: “+” abre o formulário direto"); await n.browser.close();
};
const video = async () => {
  const W = new URL("saida/cp-video.webm", import.meta.url).pathname;
  if (!existsSync(W)) execFileSync("ffmpeg", ["-loglevel", "error", "-y", "-f", "lavfi", "-i", "testsrc=size=320x568:rate=15:duration=3", "-c:v", "libvpx", W]);
  const itens = [{ nome: "v.webm", mime: "video/webm", b64: readFileSync(W).toString("base64") }];
  const a = await abrir("feed.html", { itens }); await espera(a.p, () => !!window.__hfAbrirFlash, 20000);
  await responder(a.p, { modo: "diario", quais: [0] }); await mais(a.p);
  ok(await a.p.waitForSelector("#folhaPublicar.aberta #pubPrevia:not([hidden]) video", { timeout: 25000 }).then(() => true, () => false), "vídeo gravado no app entra na publicação"); await fecharPub(a.p); semErro(a.p, "vídeo Diário"); await a.browser.close();
  const b = await abrir("feed.html?novoFlash=1", { itens, fila: [{ modo: "flash", quais: [0] }] });
  ok(await b.p.waitForSelector(".flash-criar video", { timeout: 25000 }).then(() => true, () => false), "vídeo gravado no app entra no flash"); semErro(b.p, "vídeo Flash"); await b.browser.close();
};
const P = { diario, flash, perfil, site, ...(process.env.STORAGE === "1" ? { video } : {}) }, pedidas = process.argv.slice(2);
for (const [n, f] of Object.entries(P)) if (!pedidas.length || pedidas.includes(n)) { console.log(n); try { await f(); } catch (e) { ok(false, `${n}: ${e.message.split("\n")[0]}`); } }
console.log(ruins ? `\n${ruins} falha(s)` : "\nTudo certo"); process.exit(ruins ? 1 : 0);
