// Online com a tela apagada, pelo app (02/01/2027). Duas partes:
//   contas: EsperaCorridas.java dá o mesmo que corridas-base.js e a lista da página (geohash, vizinhos, quem serve, textos). Precisa de java.
//   tela:   o painel de quem leva com um app de mentira: liga, apaga a tela, volta, botão da notificação, app que caiu, app antigo.
// Uso: FUNCOES=1 ./emulador.sh && node servidor-csp.mjs && node seed.mjs && node t-espera-app.mjs [parte]
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, rmSync, copyFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
const ok = (c, m) => { if (!c) process.exitCode = 1; console.log(c ? "  ✔" : "  ✘", m); }, parte = process.argv[2], dorme = (ms) => new Promise((r) => setTimeout(r, ms));
const B = await (async () => { const d = mkdtempSync(join(tmpdir(), "hf-cb-")); copyFileSync(new URL("../corridas-base.js", import.meta.url), join(d, "b.mjs")); const m = await import(join(d, "b.mjs")); rmSync(d, { recursive: true }); return m; })();

if (!parte || parte === "contas") {
  const d = mkdtempSync(join(tmpdir(), "hf-esp-")), pac = join(d, "br/com/helpfloripa/app"); mkdirSync(pac, { recursive: true });
  copyFileSync(new URL("../app-android/android/app/src/main/java/br/com/helpfloripa/app/EsperaCorridas.java", import.meta.url), join(pac, "EsperaCorridas.java"));
  let semente = 7; const ale = () => (semente = (semente * 16807) % 2147483647) / 2147483647;
  const casos = Array.from({ length: 1500 }, (_, i) => {
    const a = { lat: -33 + ale() * 38, lng: -74 + ale() * 45 }, perto = ale() * 0.5;
    const c = { clienteId: i % 11 ? "cli" : "eu", paraId: i % 7 === 0 ? "eu" : i % 13 === 0 ? "outro" : "", veiculo: i % 3 ? "moto" : "carro", servico: i % 2 ? "corrida" : "entrega", origem: { lat: a.lat + perto * (ale() - .5), lng: a.lng + perto * (ale() - .5) }, raioKm: [0, 5, 10, 20, 40][i % 5], criadoEm: 1e12 - Math.floor(ale() * 60) * 60000 - 1, status: "procurando", valor: Math.round(ale() * 300000) / 100 };
    return { a, c, serv: i % 4 ? ["corrida", "entrega"] : ["entrega"] };
  });
  writeFileSync(join(d, "in.txt"), casos.map(({ a, c, serv }) => [a.lat, a.lng, c.origem.lat, c.origem.lng, c.clienteId, c.paraId || "-", c.veiculo, c.servico, c.raioKm, c.criadoEm, c.valor, serv.join("+")].join(" ")).join("\n"));
  writeFileSync(join(pac, "Roda.java"), `package br.com.helpfloripa.app; import java.nio.file.*; import java.util.*;
public class Roda { public static void main(String[] x) throws Exception { StringBuilder s = new StringBuilder(); for (String l : Files.readAllLines(Paths.get(x[0]))) { String[] c = l.split(" "); double la = Double.parseDouble(c[0]), ln = Double.parseDouble(c[1]);
 EsperaCorridas.Pedido p = new EsperaCorridas.Pedido(); p.lat = Double.parseDouble(c[2]); p.lng = Double.parseDouble(c[3]); p.cliente = c[4]; p.paraId = c[5].equals("-") ? "" : c[5]; p.veiculo = c[6]; p.servico = c[7]; p.raio = Double.parseDouble(c[8]); p.desde = Long.parseLong(c[9]); p.valor = Double.parseDouble(c[10]); p.origem = "Região de Centro"; p.destino = "Região de Trindade";
 s.append(EsperaCorridas.geohash(la, ln, 5)).append("|").append(String.join(",", EsperaCorridas.vizinhos(la, ln))).append("|").append(EsperaCorridas.serve(p, "eu", "moto", Arrays.asList(c[11].split("\\\\+")), la, ln, 1000000000000L)).append("|").append(EsperaCorridas.titulo(p, "eu")).append("|").append(EsperaCorridas.texto(p, la, ln)).append("\\n"); }
 EsperaCorridas.Pedido q = new EsperaCorridas.Pedido(); q.veiculo = "moto"; q.servico = "corrida"; q.lat = -27; q.lng = -48; List<String> sv = Arrays.asList("corrida"); s.append(EsperaCorridas.serve(q, "eu", "moto", sv, Double.NaN, Double.NaN, 1)); q.paraId = "eu"; s.append(EsperaCorridas.serve(q, "eu", "moto", sv, Double.NaN, Double.NaN, 1)).append("|").append(EsperaCorridas.texto(q, Double.NaN, 0));
 Files.write(Paths.get(x[1]), s.toString().getBytes("UTF-8")); } }`);
  execFileSync("javac", ["-encoding", "UTF-8", "-d", d, join(pac, "EsperaCorridas.java"), join(pac, "Roda.java")], { stdio: "pipe" }); execFileSync("java", ["-cp", d, "br.com.helpfloripa.app.Roda", join(d, "in.txt"), join(d, "out.txt")], { stdio: "pipe" });
  const { readFileSync } = await import("node:fs"); const saiu = readFileSync(join(d, "out.txt"), "utf8").split("\n"); rmSync(d, { recursive: true });
  const ruins = { geohash: 0, vizinhos: 0, serve: 0, titulo: 0, texto: 0 }; let servem = 0;
  casos.forEach(({ a, c, serv }, i) => {
    const [g, v, s, t, x] = saiu[i].split("|"), direto = c.paraId === "eu";
    const esperado = !(B.expirada(c, 1e12)) && c.clienteId !== "eu" && (!c.paraId || direto) && c.veiculo === "moto" && serv.includes(c.servico) && (direto || B.distanciaKm(a, c.origem) <= (c.raioKm || 5)); servem += esperado;
    if (g !== B.geohash(a.lat, a.lng, 5)) ruins.geohash++; if (v !== B.vizinhos(a.lat, a.lng, 4).join()) ruins.vizinhos++; if (s !== String(esperado)) ruins.serve++;
    if (t !== `${direto ? "Chamado direto para você" : c.servico === "corrida" ? "Corrida nova" : "Entrega nova"} · ${B.reais(c.valor).replace(/\s/g, " ")}`) ruins.titulo++;
    if (x !== `${B.textoKm(B.kmPelaRua(a, c.origem))} até você chegar · Centro → Trindade`) ruins.texto++;
  });
  ok(Object.values(ruins).every((n) => n === 0) && servem > 100, `app e página dão a mesma resposta em ${casos.length} pedidos (${servem} servem) ${JSON.stringify(ruins)}`);
  ok(saiu[casos.length] === "falsetrue|", "sem posição ainda: só o chamado direto vale");
}

if (!parte || parte === "tela") {
  process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
  const { navegador, entrar, BASE, USUARIOS: U } = await import("./nav.mjs"), { initializeApp } = await import("firebase-admin/app"), { getFirestore, Timestamp, FieldValue } = await import("firebase-admin/firestore");
  const db = getFirestore(initializeApp({ projectId: "demo-hf" })), A0 = { latitude: -27.595, longitude: -48.548 }, PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
  for (const c of ["usuarios", "perfis_publicos"]) await db.doc(`${c}/${U.edu}`).set({ cidade: "Florianópolis", uf: "SC", cidadeIbge: 4205407, verificado: true }, { merge: true });
  await db.doc(`entregadores/${U.edu}`).set({ uid: U.edu, nome: "Edu", status: "ativo", veiculo: "carro", modelo: "Onix", cor: "Prata", placa: "ABC1D23", cnh: "B", servicos: ["corrida", "entrega"], criadoEm: Timestamp.now() });
  const on = async () => (await db.doc(`entregadores_online/${U.edu}`).get()).exists;
  let n = 0; const pedido = async () => { const r = db.doc(`corridas/esperaapp${Date.now()}${n++}`), p = { lat: -27.6, lng: -48.55, nome: "Região de Centro", sub: "" }; await r.collection("privado").doc("rota").set({ origem: { lat: -27.595, lng: -48.548, nome: "Rua A, 1" }, destino: { lat: -27.6, lng: -48.52, nome: "Rua B, 2" } }); await r.set({ clienteId: U.ana, clienteNome: "Ana", servico: "corrida", modalidade: "corrida_carro", veiculo: "carro", origem: p, destino: p, km: 4, min: 10, valor: 20, pagamento: "pix", pacote: null, status: "procurando", paraId: "", destinatarioId: "", geo4: B.geohash(-27.595, -48.548, 4), geo5: B.geohash(-27.595, -48.548, 5), raioKm: 5, pinEm: "embarque", criadoEm: FieldValue.serverTimestamp(), atualizadoEm: FieldValue.serverTimestamp() }); return r; };
  const app = { espera: false, fimEspera: "", avisos: true, caiu: false }, chamou = [];
  async function abrir(temEspera) {
    const x = await navegador({ mobile: true }); await x.ctx.route(/tile\.openstreetmap\.org/, (r) => r.fulfill({ body: PNG, contentType: "image/png" }));
    await x.ctx.route(/project-osrm\.org|routing\.openstreetmap\.de|nominatim/, (r) => r.fulfill({ json: {} })); await x.ctx.grantPermissions(["geolocation"]); await x.ctx.setGeolocation({ ...A0, accuracy: 8 });
    await x.ctx.exposeFunction("__app", (m, o) => { chamou.push([m, o]); if (m === "esperar") { if (app.recusa) return { ok: false }; app.espera = true; app.fimEspera = ""; return { ok: true, avisos: app.avisos }; } if (m === "pararEspera") app.espera = false; return m === "estado" ? { ids: [], parados: [], espera: app.espera, fimEspera: app.fimEspera } : { ok: true }; });
    await x.ctx.addInitScript((tem) => {
      window.__hfFuncoesEmulador = 5001; const L = {}; for (const m of ["corrida", "pararCorrida", "estado", ...(tem ? ["esperar", "pararEspera", "vista"] : [])]) L[m] = async (o) => { const r = await window.__app(m, o || {}); return tem || m !== "estado" ? r : { ids: [], parados: [] }; };
      window.Capacitor = { isNativePlatform: () => true, getPlatform: () => "android", Plugins: { LocalVivo: L }, isPluginAvailable: (k) => k === "LocalVivo" };
      window.TELA = 0; Object.defineProperty(navigator, "wakeLock", { value: { request: async () => { window.TELA++; return { released: false, release: async () => { window.TELA--; } }; } } });
      let oculta = false; Object.defineProperty(document, "hidden", { get: () => oculta }); Object.defineProperty(document, "visibilityState", { get: () => (oculta ? "hidden" : "visible") }); window.__tela = (acesa) => { oculta = !acesa; document.dispatchEvent(new Event("visibilitychange")); };
    }, temEspera);
    const p = await entrar(x.ctx, "edu", "entregador.html"), erros = []; p.on("pageerror", (e) => erros.push(e.message)); await p.waitForSelector("#egOnline", { timeout: 20000 }); return { ...x, p, erros };
  }
  const ligada = (p, sim) => p.waitForFunction((s) => document.getElementById("egOnline")?.getAttribute("aria-checked") === String(s), sim, { timeout: 12000 }).then(() => true, () => false);
  const quando = (m) => chamou.filter(([a]) => a === m), tem = (p, r, ms = 10000) => p.waitForSelector(`[data-pedido="${r.id}"]`, { timeout: ms }).then(() => true, () => false);
  let x = await abrir(true), p = x.p;
  await p.click("#egOnline"); ok(await ligada(p, true), "online"); const e1 = quando("esperar")[0]?.[1] || {};
  ok(e1.uid === U.edu && e1.veiculo === "carro" && e1.servicos?.join() === "corrida,entrega" && e1.ate > Date.now() + 11 * 3600000, "passa a espera para o app, com veículo, serviços e prazo de 12 h");
  ok(/Pode apagar a tela/.test(await p.textContent(".eg-online")) && await p.evaluate(() => window.TELA) === 0, "a tela pode apagar: nada a segura acesa"); await dorme(800);
  ok(!(await on()), "a página não grava a presença: é o app"); await p.screenshot({ path: "saida/espera-app.png" });
  const a = await pedido(); ok(await tem(p, a), "com a tela acesa, o pedido aparece na página");
  await p.evaluate(() => window.__tela(false)); await dorme(600); ok(quando("vista").at(-1)?.[1].sim === false, "apagou a tela: avisa o app, que passa a tocar");
  const b = await pedido(); ok(!(await tem(p, b, 2500)), "com a tela apagada, só o app escuta (a página não lê em dobro)");
  await p.evaluate(() => window.__tela(true)); ok(await tem(p, b) && quando("vista").at(-1)?.[1].sim === true, "acendeu: a lista volta com o que chegou"); 
  await p.goto(BASE + "rede.html"); await dorme(500); ok(app.espera, "saiu da página: o app continua online");
  await p.goto(BASE + `entregador.html?pedido=${b.id}`); ok(await ligada(p, true) && await tem(p, b), "tocou no aviso: abre online e no pedido");
  await a.update({ status: "cancelada" }); await p.goto(BASE + `entregador.html?pedido=${a.id}`); ok(await p.waitForFunction(() => /não está mais disponível/.test(document.querySelector(".toast")?.textContent || ""), null, { timeout: 15000 }).then(() => true, () => false), "aviso antigo: diz que o pedido não está mais disponível");
  app.espera = false; app.fimEspera = ""; const antes = quando("esperar").length; await p.evaluate(() => { window.__tela(false); window.__tela(true); }); await dorme(1500); ok(quando("esperar").length === antes + 1 && await ligada(p, true), "o serviço caiu sozinho: a página liga de novo");
  app.espera = false; app.fimEspera = "pessoa"; await p.evaluate(() => { window.__tela(false); window.__tela(true); }); ok(await ligada(p, false), "\"Ficar offline\" na notificação: a página mostra offline");
  app.avisos = false; await p.click("#egOnline"); ok(await p.waitForFunction(() => /Ative as notificações/.test(document.querySelector(".toast")?.textContent || ""), null, { timeout: 8000 }).then(() => true, () => false), "notificações desligadas: avisa a pessoa"); app.avisos = true; await ligada(p, true);
  await b.update({ status: "aceita", entregadorId: U.edu, entregador: { nome: "Edu", veiculo: "carro", placa: "ABC1D23" }, aceitaEm: FieldValue.serverTimestamp() }); ok(await p.waitForSelector("#egAvancar", { timeout: 12000 }).then(() => true, () => false), "pedido aceito"); await dorme(1200);
  ok(quando("corrida").length === 1 && await p.evaluate(() => window.TELA) === 1, "levando: o app manda a posição e a tela fica acesa"); await b.update({ status: "cancelada", canceladaPor: "cliente" }); await p.waitForSelector("#egOnline", { timeout: 12000 }); await dorme(600);
  ok(await ligada(p, true) && app.espera && await p.evaluate(() => window.TELA) === 0, "acabou: volta a esperar, e a tela pode apagar");
  await p.click("#egOnline"); ok(await ligada(p, false) && !app.espera, "ficar offline desliga o app"); ok(!x.erros.length, "sem erro na página " + x.erros); await x.browser.close();
  for (const [nome, temE, rec] of [["app antigo", false, false], ["app que recusa", true, true]]) {
    app.recusa = rec; x = await abrir(temE); p = x.p; await p.click("#egOnline"); ok(await ligada(p, true) && /Deixe esta tela aberta/.test(await p.textContent(".eg-online")) && await p.evaluate(() => window.TELA) === 1, `${nome}: funciona como antes, com a tela acesa`); await dorme(1200);
    ok(await on(), `${nome}: a página grava a presença`); await p.click("#egOnline"); await dorme(800); ok(!(await on()), `${nome}: offline apaga a presença`); ok(!x.erros.length, "sem erro " + x.erros); await x.browser.close();
  }
  process.exit();
}
