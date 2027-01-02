// Chat: "Como chegar" dentro do app (percurso.js), cartão da localização ao vivo e "Enviar endereço" (23/12/2026).
// Uso: node seed.mjs && node t-percurso.mjs [caminho|vivo|endereco]   (as partes usam pessoas diferentes: dá para rodar juntas)
import { navegador, entrar, garantirImagem, USUARIOS as U } from "./nav.mjs";
import { readFileSync } from "node:fs";
import { initializeApp } from "firebase-admin/app";
import { getFirestore, FieldValue, Timestamp } from "firebase-admin/firestore";
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
const db = getFirestore(initializeApp({ projectId: "demo-hf" }));
let ruins = 0; const ok = (c, m) => { if (!c) ruins++; console.log(c ? "  ✔" : "  ✘", m); };
const conv = [U.ana, U.bruno].sort().join("_"), msgs = db.collection(`conversas/${conv}/mensagens`);
const azulejo = readFileSync(garantirImagem("saida/azulejo.png", 256, 256));
const parte = process.argv[2] || "tudo", quer = (p) => parte === "tudo" || parte === p;
const espera = (p, f, a, t = 9000) => p.waitForFunction(f, a, { timeout: t }).then(() => true, () => false);
// Rota de mentira: linha reta em 20 pontos, com uma virada no meio.
const rotaFalsa = (url) => { const [a, b] = url.match(/driving\/([^?]+)/)[1].split(";").map((x) => x.split(",").map(Number)); const c = Array.from({ length: 21 }, (_, i) => [a[0] + (b[0] - a[0]) * i / 20, a[1] + (b[1] - a[1]) * i / 20]); return { routes: [{ distance: 4300, duration: 720, geometry: { coordinates: c }, legs: [{ steps: [
  { name: "Rua Lauro Linhares", distance: 2150, maneuver: { type: "depart", location: c[0] } }, { name: "Rua das Flores", distance: 2150, maneuver: { type: "turn", modifier: "right", location: c[10] } }, { name: "", distance: 0, maneuver: { type: "arrive", location: c[20] } }] }] }] }; };
async function abrir(quem, { gps = true, rotas = "ok", nomin = [{ lat: "-27.5880", lon: "-48.5230", name: "Rua das Flores", address: { road: "Rua das Flores", suburb: "Trindade", city: "Florianópolis" } }] } = {}) {
  const { browser, ctx } = await navegador({ mobile: true }), est = { rotas, pedidos: [], nomin, buscas: [] };
  await ctx.route(/tile\.openstreetmap\.org/, (r) => r.fulfill({ body: azulejo, contentType: "image/png" }));
  await ctx.route(/project-osrm\.org|routing\.openstreetmap\.de/, (r) => { const u = r.request().url(); est.pedidos.push(u); return est.rotas === "ok" ? r.fulfill({ json: rotaFalsa(u) }) : est.rotas === "carro" && /project-osrm/.test(u) ? r.fulfill({ status: 503, body: "x" }) : est.rotas === "carro" ? r.fulfill({ json: rotaFalsa(u) }) : r.abort(); });
  await ctx.route(/nominatim/, (r) => { const u = decodeURIComponent(r.request().url()); est.buscas.push(u); return r.fulfill({ json: /reverse/.test(u) ? { address: { road: "Rua X" } } : typeof est.nomin === "function" ? est.nomin(u) : est.nomin }); });
  if (gps) { await ctx.grantPermissions(["geolocation"]); await ctx.setGeolocation({ latitude: -27.5954, longitude: -48.548 }); }
  const p = await entrar(ctx, quem, `mensagens.html?conversa=${conv}`); await p.waitForSelector("#btnAnexar", { timeout: 20000 });
  const erros = []; p.on("pageerror", (e) => erros.push(e.message));
  return { browser, ctx, p, est, erros };
}
// Como um celular de verdade: uma leitura por segundo no lugar novo (uma só, longe, o filtro do GPS recusa como salto).
const irAte = async (ctx, la, lo) => { for (let i = 0; i < 4; i++) { await ctx.setGeolocation({ latitude: la + i * 1e-6, longitude: lo, accuracy: 8 }); await new Promise((r) => setTimeout(r, 800)); } };
const usuario = (u, d) => db.doc(`usuarios/${u}`).set(d, { merge: true });
const minAtras = (m) => Timestamp.fromMillis(Date.now() - m * 60000);

if (quer("caminho")) {
  const cart = await msgs.add({ remetenteId: U.bruno, texto: "", tipoArquivo: "cartao", cartao: { tipo: "local", lat: -27.58, lng: -48.52, endereco: "Rua Teste, 10" }, criadoEm: FieldValue.serverTimestamp() });
  const { browser, ctx, p, est, erros } = await abrir("ana");
  const card = p.locator(".bolha.local-msg", { hasText: "Rua Teste, 10" }).last(); await card.waitFor({ timeout: 12000 });
  const abas = []; ctx.on("page", (x) => abas.push(x));
  await card.locator(".lc-acoes a", { hasText: "Como chegar" }).click();
  ok(await espera(p, () => document.querySelector(".pcr-resumo b")?.textContent === "12 min"), "Como chegar abre o caminho aqui, com o tempo");
  ok(/4,3 km · chega às \d\d:\d\d/.test(await p.locator(".pcr-resumo").textContent()), "distância e hora de chegada");
  ok(!abas.length && p.url().includes("mensagens.html"), "não abriu o Google Maps nem saiu do chat");
  ok(await p.locator(".pcr-mapa path.mv-rota").count() === 1, "caminho desenhado no mapa");
  await p.waitForTimeout(700); await p.screenshot({ path: "saida/percurso.png" });
  await p.click('.pcr-modos [data-modo="pe"]'); await p.waitForTimeout(500);
  ok(est.pedidos.some((u) => /routed-foot/.test(u)), "a pé usa o caminho de pedestre");
  await p.click('.pcr-modos [data-modo="carro"]'); await p.waitForTimeout(500);
  await p.locator(".pcr-acoes button", { hasText: "Passo a passo" }).click();
  ok(/Comece pela Rua Lauro Linhares.*Vire à direita na Rua das Flores.*Você chegou/s.test(await p.locator(".pcr-passos").textContent()), "passo a passo em português");
  await p.locator(".pcr-acoes button", { hasText: "Acompanhar" }).click();
  ok(await espera(p, () => /Vire à direita na Rua das Flores/.test(document.querySelector(".pcr-agora")?.textContent || "") && !document.querySelector(".pcr-agora").hidden), "acompanhar mostra a próxima virada");
  await irAte(ctx, -27.5954 + 0.0154 * .75, -48.548 + 0.028 * .75);
  ok(await espera(p, () => /Chegando ao destino/.test(document.querySelector(".pcr-agora")?.textContent || "") && document.querySelector(".pcr-resumo b")?.textContent === "3 min"), "andou: a virada passou e o tempo diminuiu");
  await p.screenshot({ path: "saida/percurso-acompanhar.png" });
  const antes = est.pedidos.length; await ctx.setGeolocation({ latitude: -27.61, longitude: -48.50 }); await p.waitForTimeout(1500); await ctx.setGeolocation({ latitude: -27.6101, longitude: -48.50 });
  let refez = false; for (let i = 0; i < 14 && !refez; i++) { await p.waitForTimeout(1500); await ctx.setGeolocation({ latitude: -27.61 - i * 1e-4, longitude: -48.50 }); refez = est.pedidos.length > antes; }
  ok(refez && est.pedidos.length <= antes + 2, "saiu do caminho: refez a rota, sem repetir pedidos");
  await irAte(ctx, -27.58, -48.52);
  ok(await espera(p, () => document.querySelector(".pcr-resumo b")?.textContent === "Você chegou"), "avisa que chegou");
  await p.goBack(); await p.waitForTimeout(700);
  ok(await p.locator(".pcr-tela").count() === 0 && p.url().includes("conversa="), "voltar fecha o mapa e continua na conversa");
  // Sem o serviço de rotas: linha reta honesta e tentar de novo
  est.rotas = "nada"; await ctx.setGeolocation({ latitude: -27.60, longitude: -48.56 });
  await card.locator(".lc-acoes a", { hasText: "Como chegar" }).click();
  ok(await espera(p, () => /em linha reta/.test(document.querySelector(".pcr-resumo")?.textContent || "")) && /Não deu para traçar/.test(await p.locator(".pcr-nota").textContent()), "sem rota: diz que é linha reta (sem inventar tempo)");
  est.rotas = "carro"; await p.locator(".pcr-acoes button", { hasText: "Tentar de novo" }).click();
  ok(await espera(p, () => document.querySelector(".pcr-resumo b")?.textContent === "12 min"), "tentar de novo: servidor de reserva responde");
  // Outra partida
  await p.click(".pcr-de"); await p.fill(".pcr-busca input", "Rua das Flores"); await p.locator(".pcr-busca button", { hasText: "Rua das Flores" }).first().click();
  ok(await espera(p, () => /Rua das Flores/.test(document.querySelector(".pcr-de span")?.textContent || "") && document.querySelector(".pcr-resumo b")), "dá para sair de outro endereço");
  await p.keyboard.press("Escape"); await p.waitForTimeout(500);
  await card.locator(".lc-abrir").click(); await p.waitForTimeout(800);
  ok(await p.locator(".pcr-tela").count() === 1 && await p.locator(".pcr-modos").isHidden() && await p.locator(".pcr-acoes button", { hasText: "Como chegar" }).count() === 1, "tocar no mapa do cartão abre o mapa aqui");
  ok(!erros.length, "sem erro na página " + erros.join(" | ")); await browser.close();
  // Sem permissão de localização
  const s = await abrir("ana", { gps: false }); const c2 = s.p.locator(".bolha.local-msg", { hasText: "Rua Teste, 10" }).last(); await c2.waitFor({ timeout: 12000 });
  await c2.locator(".lc-acoes a", { hasText: "Como chegar" }).click();
  ok(await espera(s.p, () => /Permita a localização|Não deu para achar/.test(document.querySelector(".pcr-nota")?.textContent || ""), null, 17000), "sem permissão: explica e deixa digitar de onde sai");
  await s.p.screenshot({ path: "saida/percurso-semgps.png" }); await s.browser.close(); await cart.delete();
}

if (quer("vivo")) {
  const vivo = (id, d) => db.doc(`locais_vivos/${id}`).set({ uid: U.bruno, conv, participantes: conv.split("_"), lat: -27.58, lng: -48.52, precisao: 8, rumo: 0, parado: false, ate: Timestamp.fromMillis(Date.now() + 40 * 60000), criadoEm: minAtras(20), atualizadoEm: FieldValue.serverTimestamp(), ...d });
  const manda = (id, min, quando) => msgs.add({ remetenteId: U.bruno, texto: "", tipoArquivo: "cartao", cartao: { tipo: "local_vivo", id, minutos: min }, criadoEm: quando });
  await vivo("vivoTeste001", {}); await vivo("vivoTeste002", { ate: minAtras(100), atualizadoEm: minAtras(101) }); await vivo("vivoTeste003", { atualizadoEm: minAtras(30) });
  const ms = [await manda("vivoTeste002", 15, minAtras(115)), await manda("vivoTeste003", 60, minAtras(20)), await manda("vivoTeste001", 60, minAtras(19))];
  const { browser, ctx, p, erros } = await abrir("ana");
  const c = (n) => p.locator(".lv-cartao").nth(n);
  ok(await espera(p, () => /Ao vivo · termina em/.test([...document.querySelectorAll(".lv-cartao")].at(-1)?.textContent || ""), null, 15000), "compartilhando de verdade: Ao vivo");
  const tx = async () => p.locator(".lv-cartao").allTextContents(); let t = await tx();
  ok(/encerrada.*Encerrado às/.test(t.at(-3)), "prazo passou: encerrada"); ok(/Última localização recebida.*Sem sinal há 30 min/.test(t.at(-2)), "sem sinal há 30 min: não finge que está ativa");
  await p.locator(".lv-cartao").last().scrollIntoViewIfNeeded(); await p.waitForTimeout(400); await p.screenshot({ path: "saida/vivo-cartoes.png" });
  // Como chegar de quem está andando
  await p.locator(".lv-cartao").last().locator("button", { hasText: "Ver ao vivo" }).click();
  await p.locator(".lv-rodape button:not([disabled])", { hasText: "Como chegar" }).click();
  ok(await espera(p, () => document.querySelector(".pcr-resumo b")?.textContent === "12 min"), "Como chegar até quem compartilha, aqui dentro");
  await vivo("vivoTeste001", { parado: true });
  ok(await espera(p, () => /Encerrado às/.test(document.querySelector(".pcr-topo small")?.textContent || "")), "parou no meio: a tela do caminho avisa");
  await p.goBack(); await p.waitForTimeout(500); await p.goBack(); await p.waitForTimeout(600);
  ok(await p.locator(".lv-tela, .pcr-tela").count() === 0 && /encerrada/.test((await tx()).at(-1)), "voltar duas vezes: na conversa, cartão encerrado: " + await p.locator(".lv-tela, .pcr-tela").count() + " " + (await tx()).at(-1));
  // A cópia do aparelho diz "ao vivo", o servidor (lento) diz que acabou: nunca aparece como ativa
  await vivo("vivoTeste001", {}); await espera(p, () => true); await p.reload(); await p.waitForSelector("#btnAnexar");
  ok(await espera(p, () => /Ao vivo/.test([...document.querySelectorAll(".lv-cartao")].at(-1)?.textContent || ""), null, 15000), "(preparo: cópia do aparelho ativa)");
  await p.goto(p.url().replace("mensagens.html", "sobre.html")); await vivo("vivoTeste001", { parado: true });
  await ctx.route(/127\.0\.0\.1:8085/, async (r) => { await new Promise((ok) => setTimeout(ok, 1500)); return r.fallback(); });
  await ctx.addInitScript(() => { window.__vistos = []; const ver = () => { const e = [...document.querySelectorAll(".lv-cartao")].at(-1); if (e) { const x = e.textContent; if (window.__vistos.at(-1) !== x) window.__vistos.push(x); } requestAnimationFrame(ver); }; ver(); });
  await p.goto(p.url().replace("sobre.html", "mensagens.html"));
  ok(await espera(p, () => /encerrada/.test([...document.querySelectorAll(".lv-cartao")].at(-1)?.textContent || ""), null, 25000), "já encerrada: termina como encerrada");
  const vistos = await p.evaluate(() => window.__vistos);
  ok(!vistos.some((x) => /Ao vivo ·|Parar/.test(x)), "e em nenhum momento apareceu como ativa: " + JSON.stringify(vistos));
  ok(!erros.length, "sem erro na página " + erros.join(" | ")); await browser.close(); await Promise.all(ms.map((m) => m.delete()));
}

if (quer("endereco")) {
  const fim = async () => (await msgs.orderBy("criadoEm", "desc").limit(1).get()).docs[0]?.data()?.cartao;
  const anexar = async (p) => { await p.click("#btnAnexar"); await p.waitForTimeout(500); await p.locator(".ax-op", { hasText: "Endereço" }).click(); };
  await usuario(U.bruno, { endereco: FieldValue.delete() }); await db.doc(`usuarios/${U.bruno}`).update({ endereco: { rua: "Rua das Flores", numero: "120", bairro: "Trindade", cidade: "Florianópolis", uf: "SC", cep: "88036000" } });
  // O mapa só conhece a rua sem o número
  const { browser, ctx, p, est, erros } = await abrir("bruno", { nomin: (u) => (/120/.test(u) ? [] : [{ lat: "-27.5880", lon: "-48.5230", name: "Rua das Flores", address: { road: "Rua das Flores", suburb: "Trindade", city: "Florianópolis" } }]) });
  await p.waitForTimeout(1500);
  await anexar(p); const t0 = Date.now(); await p.waitForSelector(".pv-fundo .lc-previa", { timeout: 9000 });
  ok(Date.now() - t0 < 900, `endereço salvo aparece na hora (${Date.now() - t0} ms)`);
  ok(await espera(p, () => /Ponto aproximado/.test(document.querySelector(".lc-previa")?.textContent || "")), "número que o mapa não conhece: vai com o ponto aproximado da rua");
  await p.waitForTimeout(400); await p.screenshot({ path: "saida/endereco-gaveta.png" });
  await p.locator(".pv-fundo .pv-btn.pri").click(); await p.waitForTimeout(1500); let c = await fim();
  ok(c?.tipo === "endereco" && /Rua das Flores, 120 · Trindade/.test(c.endereco) && c.lat === -27.588 && c.precisao === 300, "cartão enviado com o endereço e o ponto");
  await espera(p, () => false, null, 600); const n = est.buscas.length;
  ok((await db.doc(`usuarios/${U.bruno}`).get()).data().endereco.ponto?.lat === -27.588, "ponto guardado na conta");
  await anexar(p); await p.waitForTimeout(1200); ok(est.buscas.length === n, "da próxima vez não procura de novo no mapa");
  await p.locator(".op-lin", { hasText: "Enviar outro endereço" }).click();
  await p.fill(".en-busca", "Rua das Flores 55, Florianópolis"); await p.locator(".en-achados .op-lin", { hasText: "Rua das Flores, 55" }).click();
  await p.locator(".pv-fundo .pv-btn.pri").click(); await p.waitForTimeout(1500); c = await fim();
  ok(c?.endereco === "Rua das Flores, 55" && c.lat === -27.588, "outro endereço buscado ali mesmo: " + c?.endereco);
  est.nomin = []; await anexar(p); await p.locator(".op-lin", { hasText: "Enviar outro endereço" }).click();
  await p.fill(".en-busca", "Servidão Desconhecida 9"); await p.locator(".en-achados .op-lin", { hasText: "Do jeito que você escreveu" }).click(); await p.waitForTimeout(500);
  await p.locator(".pv-fundo .pv-btn.pri").click(); await p.waitForTimeout(1500); c = await fim();
  ok(c?.endereco === "Servidão Desconhecida 9" && !("lat" in c), "rua que o mapa não conhece vai assim mesmo");
  await p.locator(".bolha.local-msg").last().locator("a", { hasText: "Como chegar" }).click();
  ok(await espera(p, () => /Não achamos esse endereço/.test(document.querySelector(".pv-fundo")?.textContent || "")), "Como chegar sem ponto: avisa e oferece o Google Maps");
  await p.keyboard.press("Escape"); ok(!erros.length, "sem erro na página " + erros.join(" | ")); await browser.close();
  // Conta sem endereço
  await db.doc(`usuarios/${U.bruno}`).update({ endereco: FieldValue.delete() });
  const s = await abrir("bruno"); await s.p.waitForTimeout(1500); await anexar(s.p);
  ok(await espera(s.p, () => !!document.querySelector(".en-busca")) && await s.p.locator(".op-lin", { hasText: "Salvar meu endereço" }).count() === 1, "sem endereço salvo: busca ali mesmo e oferece salvar");
  await s.p.screenshot({ path: "saida/endereco-sem.png" }); await s.browser.close();
}
console.log(ruins ? `${ruins} falha(s)` : "tudo certo"); process.exit(ruins ? 1 : 0);
