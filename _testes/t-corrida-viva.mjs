// Corrida ao vivo, como na Uber: o motorista (Bruno) dirige de verdade por uma rota com curvas, com o GPS tremendo, e mede-se o
// carrinho na tela de quem pediu (Ana). Também: túnel, antena errada, rua errada, sem internet, tela apagada e fim da corrida.
// Duas partes que não dependem uma da outra (pessoas e pedidos diferentes): sem dizer qual, rodam juntas.
//   andar: seguir a rota, antena errada, curva · erros: rua errada, sem internet, etapas, fim da corrida
//   avisos: posição antiga, quem dirige sem permissão, app mandando no lugar da página e parando
// Uso: FUNCOES=1 ./emulador.sh && node servidor-csp.mjs && node seed.mjs && node t-corrida-viva.mjs
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
import { readFileSync } from "node:fs";
import { spawn } from "node:child_process";
import { initializeApp } from "firebase-admin/app";
import { getFirestore, Timestamp, FieldValue } from "firebase-admin/firestore";
const PARTE = process.argv[2];
if (!PARTE) {
  const r = await Promise.all(["andar", "erros", "avisos"].map((x) => new Promise((ok) => { const f = spawn(process.execPath, [process.argv[1], x]); let t = ""; f.stdout.on("data", (d) => t += d); f.stderr.on("data", (d) => t += d); f.on("close", (c) => { console.log(`— ${x}\n${t}`); ok(c); }); })));
  process.exit(r.every((c) => c === 0) ? 0 : 1);
}
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
const db = getFirestore(initializeApp({ projectId: "demo-hf" })), dorme = (ms) => new Promise((r) => setTimeout(r, ms));
const ok = (c, m) => { if (!c) process.exitCode = 1; console.log(c ? "  ✔" : "  ✘", m); };
const { criarTrajeto, metrosEntre } = await import("data:text/javascript;base64," + readFileSync("../gps.js").toString("base64"));
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
// Rota: 600 m para o leste, 500 m para o norte, 600 m para o leste. Coleta no fim da 1ª perna.
const LA = -27.5954, LO = -48.548, pt = (x, y) => ({ lat: LA + y / 110574, lng: LO + x / (111320 * Math.cos(LA * Math.PI / 180)) });
const coleta = { ...pt(600, 500), nome: "Rua A, 10", sub: "Centro" }, destino = { ...pt(1200, 500), nome: "Rua B, 20", sub: "Centro" };
const cantos = [pt(0, 0), pt(600, 0), pt(600, 500), pt(1200, 500)], rua = criarTrajeto(cantos.map((p) => [p.lat, p.lng]));
const [CLI, MOT, id] = { andar: ["ana", "bruno", "corridaViva000001"], erros: ["dani", "edu", "corridaViva000002"], avisos: ["fabi", "gui", "corridaViva000003"] }[PARTE], ref = db.doc(`corridas/${id}`);
await db.recursiveDelete(ref);
await db.doc(`entregadores/${U[MOT]}`).set({ uid: U[MOT], status: "ativo", veiculo: "carro", modelo: "Onix", cor: "Prata", placa: "ABC1D23", servicos: ["corrida", "entrega"], criadoEm: Timestamp.now() });
await ref.set({ clienteId: U[CLI], clienteNome: "Ana", entregadorId: U[MOT], entregador: { nome: "Bruno", veiculo: "carro", modelo: "Onix", cor: "Prata", placa: "ABC1D23" }, paraId: "", destinatarioId: "", pagadorId: "", servico: "corrida", modalidade: "corrida_carro", veiculo: "carro",
  origem: coleta, destino, status: "aceita", valor: 15, km: 1.7, pagamento: "pix", raioKm: 5, criadoEm: Timestamp.now(), aceitaEm: Timestamp.now(), atualizadoEm: Timestamp.now() });
// O carrinho e o próximo ponto aparecem de verdade (não atrás do painel nem fora da tela).
const noQuadro = async (p, quem) => { await dorme(1800); const l = await p.evaluate(() => { const t = document.getElementById("painel").getBoundingClientRect().top; return [...document.querySelectorAll(".mv-veic:not(.livre)")].map((e) => { const r = e.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom), Math.round(t), r.top > 0 && r.bottom <= t && r.left >= 0 && r.right <= innerWidth]; }); }); ok(l.length === 1 && l[0][3], `o carrinho aparece inteiro acima do painel (${quem}: ${JSON.stringify(l)})`); };
const pedidosRota = { [CLI]: [], [MOT]: [] };
async function abrir(quem, pagina) {
  const n = await navegador({ mobile: true }); await n.ctx.addInitScript(() => { window.__hfFuncoesEmulador = 5001; });
  await n.ctx.route(/tile\.openstreetmap\.org/, (r) => r.fulfill({ body: PNG, contentType: "image/png" })); await n.ctx.route(/nominatim/, (r) => r.fulfill({ json: [] }));
  // Serviço de rotas de mentira: o pedaço da rua que falta (ou uma reta até ela, se a pessoa saiu).
  await n.ctx.route(/project-osrm\.org|routing\.openstreetmap\.de/, (r) => { pedidosRota[quem].push(Date.now()); const [a, b] = r.request().url().match(/driving\/([^?]+)/)[1].split(";").map((x) => { const [lng, lat] = x.split(",").map(Number); return { lat, lng }; });
    const s0 = rua.de(a), s1 = rua.de(b), l = [[a.lat, a.lng], ...rua.restante(s0).filter((_, i, v) => i === 0 || rua.de({ lat: v[i][0], lng: v[i][1] }) < s1), [b.lat, b.lng]]; const t = criarTrajeto(l);
    return r.fulfill({ json: { routes: [{ distance: t.total, duration: t.total / 10, geometry: { coordinates: l.map(([la, lo]) => [lo, la]) }, legs: [{ steps: [] }] }] } }); });
  await n.ctx.grantPermissions(["geolocation"]); await n.ctx.setGeolocation({ latitude: LA, longitude: LO, accuracy: 8 });
  const p = await entrar(n.ctx, quem, pagina); const erros = []; p.on("pageerror", (e) => erros.push(e.message)); return { ...n, p, erros };
}
if (PARTE === "avisos") {
  await ref.update({ pos: { ...pt(100, 0), rumo: 90, vel: 0, em: Timestamp.fromMillis(Date.now() - 180000) } });
  const A = await abrir(CLI, `entregas.html?id=${id}`), aviso = (p, sel, re) => p.waitForFunction(([s, r]) => { const e = document.querySelector(s); return e && !e.hidden && new RegExp(r).test(e.textContent); }, [sel, re], { timeout: 20000 }).then(() => true, () => false);
  ok(await aviso(A.p, "#entGps", "Sem sinal do GPS de Bruno há 3 min"), "posição antiga: diz há quanto tempo, não finge que é de agora");
  await noQuadro(A.p, "quem pediu"); await A.p.screenshot({ path: "saida/corrida-sem-sinal.png" });
  await A.ctx.setOffline(true); ok(await aviso(A.p, "#entGps", "Você está sem internet"), "sem internet em quem pediu: avisa"); await A.ctx.setOffline(false);
  // App: o Android manda a posição; quando ele para, a página assume.
  const B = await abrir(MOT, ""), chamou = []; await B.p.exposeFunction("__app", (m, o) => { chamou.push([m, o]); });
  await B.ctx.addInitScript(() => { const L = { corrida: async (o) => { window.__app("corrida", o); return { ok: true }; }, pararCorrida: async (o) => { window.__app("pararCorrida", o); }, estado: async () => ({ ids: [], parados: [] }) };
    window.Capacitor = { isNativePlatform: () => true, getPlatform: () => "android", Plugins: { LocalVivo: L }, isPluginAvailable: (n) => n === "LocalVivo" }; });
  await B.p.goto((await import("./nav.mjs")).BASE + "entregador.html"); await B.p.waitForSelector("#egAvancar", { timeout: 20000 }); await dorme(2500);
  ok(chamou.some(([m, o]) => m === "corrida" && o.id === id && o.uid === U[MOT] && o.ate > Date.now()), "pedido aceito: passa a posição para o app"); await noQuadro(B.p, "quem dirige"); await B.p.screenshot({ path: "saida/corrida-motorista.png" });
  let la = 0; const doApp = async () => ref.update({ pos: { ...pt(300 + la++, 0), rumo: 90, vel: 5, em: FieldValue.serverTimestamp() } });
  const anda = (x) => B.ctx.setGeolocation({ latitude: pt(x, 0).lat, longitude: pt(x, 0).lng, accuracy: 8 });
  let intrusa = 0; await doApp(); await dorme(1500); for (let i = 0; i < 8; i++) { await anda(12 * i); await doApp(); await dorme(900); if ((await ref.get()).data().pos.lng < pt(295, 0).lng) intrusa++; }
  ok(intrusa <= 1, `com o app mandando, a página não manda também (${intrusa})`);
  const grav = new Set(), t = Date.now(); while (Date.now() - t < 45000) { await anda(96 + (Date.now() - t) / 1000 * 10); await dorme(900); const d = (await ref.get()).data().pos; if (!(d.vel === 5 && d.rumo === 90)) grav.add(d.em.toMillis()); }
  ok(grav.size >= 3, `o app parou: a página assume e segue mandando a cada poucos segundos (${grav.size} em 20 s)`);
  await ref.update({ status: "concluida", concluidaEm: FieldValue.serverTimestamp() }); await dorme(2500);
  ok(chamou.some(([m, o]) => m === "pararCorrida" && o.id === id), "terminou: o app para de mandar");
  // Sem permissão de localização
  await ref.update({ status: "aceita", concluidaEm: FieldValue.delete() }); await B.ctx.clearPermissions(); await B.p.reload();
  ok(await aviso(B.p, "#egGps", "localização está desligada"), "quem dirige sem permissão: a tela explica");
  await B.ctx.grantPermissions(["geolocation"]); await anda(500);
  ok(await B.p.waitForFunction(() => document.querySelector("#egGps")?.hidden && /min|chegou/.test(document.querySelector("#egEta")?.textContent), null, { timeout: 15000 }).then(() => true, () => false), "liberou a permissão: o GPS volta sozinho");
  ok(!A.erros.length && !B.erros.length, "sem erro nas telas " + [...A.erros, ...B.erros].join("|"));
  await Promise.all([A.browser.close(), B.browser.close()]); process.exit();
}
const [B, A] = await Promise.all([abrir(MOT, "entregador.html"), abrir(CLI, `entregas.html?id=${id}`)]);
await B.p.waitForSelector("#egAvancar", { timeout: 20000 }); await A.p.waitForSelector(".mv-veic:not(.livre)", { timeout: 20000 });
// A tela da Ana anota, quadro a quadro, onde o carrinho está (pela transformação do Leaflet) e quantas vezes o painel foi refeito.
await A.p.evaluate(() => { const px = []; window.PX = px; window.REFEZ = 0; new MutationObserver((l) => { if (l.some((m) => m.target.id === "painel")) window.REFEZ++; }).observe(document.getElementById("painel"), { childList: true });
  const f = () => { const e = document.querySelector(".mv-veic:not(.livre)")?.parentElement, m = e && /translate3d\((-?[\d.]+)px, (-?[\d.]+)px/.exec(e.style.transform); if (m) px.push([performance.now(), +m[1], +m[2], getComputedStyle(e.firstElementChild).getPropertyValue("--rumo")]); requestAnimationFrame(f); }; f(); });
let sem = 3; const rnd = () => ((sem = (sem * 16807) % 2147483647) / 2147483647 - .5) * 2;
const gps = (p, acc = 8) => B.ctx.setGeolocation({ latitude: p.lat, longitude: p.lng, accuracy: acc });
const dirigir = async (de, ate, v = 12, tremor = 4) => { for (let s = de; s <= ate; s += v) { const e = rua.em(s); await gps({ lat: e.lat + rnd() * tremor / 110574, lng: e.lng + rnd() * tremor / 98600 }); await dorme(1000); } };
const quadro = () => A.p.evaluate(() => ({ eta: document.getElementById("entEta")?.textContent, sub: document.getElementById("entEtaSub")?.textContent, gps: document.getElementById("entGps")?.hidden ? "" : document.getElementById("entGps")?.textContent, refez: window.REFEZ }));
await dorme(2500); await A.p.evaluate(() => { PX.length = 0; REFEZ = 0; });
const t0 = Date.now();
if (PARTE === "andar") {
const n0 = pedidosRota[CLI].length; await dirigir(0, 360);
const px = await A.p.evaluate(() => PX), q1 = await quadro();
{ const ini = px.findIndex((x) => Math.hypot(x[1] - px[0][1], x[2] - px[0][2]) > 3), v = px.slice(ini); let parado = 0, pior = 0, volta = 0, salto = 0;
  for (let i = 1; i < v.length; i++) { const d = Math.hypot(v[i][1] - v[i - 1][1], v[i][2] - v[i - 1][2]), dt = v[i][0] - v[i - 1][0]; if (d < .01) { parado += dt; pior = Math.max(pior, parado); } else parado = 0; if (d > 30) salto++; }
  ok(ini > 0 && v.length > 200, `o carrinho anda na tela de quem pediu (${v.length} quadros)`);
  ok(pior < 1500, `anda sem parar entre uma leitura e outra (maior parada: ${Math.round(pior)} ms)`); ok(salto <= 1, `sem pulos no mapa (${salto})`); }
ok(q1.refez === 0, `a tela não é refeita a cada posição (${q1.refez})`); ok(/^\d+ min$/.test(q1.eta) && /às \d\d:\d\d/.test(q1.sub), `previsão: ${q1.eta} · ${q1.sub}`);
ok(pedidosRota[CLI].length === n0, "seguindo a rota não gasta pedido de rota novo");
const d1 = (await ref.get()).data().pos; ok(metrosEntre(d1, rua.em(360)) < 70, `posição gravada perto da real (${metrosEntre(d1, rua.em(360)).toFixed(0)} m, com até 4 s de atraso)`);
// antena errada no meio
await gps(pt(4000, 3000), 900); await dorme(1000); await gps(pt(2500, 0), 9); await dorme(900); await dirigir(384, 480); await dorme(1200);
ok(metrosEntre((await ref.get()).data().pos, rua.em(480)) < 80, "antena errada e salto do GPS não levam o carrinho para longe");
// a curva
await dirigir(492, 780); await dorme(3500);
const r1 = await A.p.evaluate(() => parseFloat(PX.at(-1)[3])); ok(Math.abs(((r1 % 360) + 540) % 360 - 180) < 25, `virou na esquina: o carrinho aponta para o norte (${r1}°)`);
await noQuadro(A.p, "quem pediu, andando"); await A.p.screenshot({ path: "saida/corrida-viva.png" });
} else {
await dirigir(0, 760, 40, 0); // chega rápido ao meio do caminho
// rua errada
const n1 = pedidosRota[CLI].length, b1 = pedidosRota[MOT].length; for (let x = 0; x < 20; x++) { await gps(pt(600 - 12 * x, 190)); await dorme(1000); }
ok(pedidosRota[MOT].length > b1 && pedidosRota[MOT].length <= b1 + 3, `motorista entrou na rua errada: refez o caminho dele (${pedidosRota[MOT].length - b1} pedidos)`);
ok(pedidosRota[CLI].length > n1 && pedidosRota[CLI].length <= n1 + 3, `e quem pediu vê o caminho novo (${pedidosRota[CLI].length - n1} pedidos)`);
// sem internet no meio e volta: vai a posição de agora
await B.ctx.setOffline(true); for (let x = 0; x < 8; x++) { await gps(pt(372 + 25 * x, 190)); await dorme(1000); } const parou = (await ref.get()).data().pos;
await B.ctx.setOffline(false); let voltou = null; for (let i = 0; i < 40; i++) { await gps(pt(590 + rnd(), 200 + i * 2)); await dorme(700); voltou = (await ref.get()).data().pos; if (metrosEntre(voltou, pt(590, 200 + i * 2)) < 40) break; }
ok(metrosEntre(parou, voltou) > 100 && metrosEntre(voltou, pt(590, 220)) < 90, "ficou sem internet: na volta manda o lugar de agora");
// etapas: o botão avança mesmo com o GPS andando
await dirigir(900, 1090, 25); await dorme(1500); const fim = await quadro(); ok(/Chegando|1 min/.test(fim.eta), `perto da coleta: ${fim.eta}`);
await B.p.click("#egAvancar"); await A.p.waitForFunction(() => document.getElementById("entEta")?.textContent === "Chegou", null, { timeout: 12000 }).then(() => ok(true, "quem pediu vê: Chegou"), () => ok(false, "quem pediu vê: Chegou"));
await ref.update({ status: "em_rota", coletadoEm: FieldValue.serverTimestamp() }); await dorme(2500); ok(/\d+ min/.test((await quadro()).eta), "embarcou: a rota agora é até o destino");
await dirigir(1100, 1300, 14); ok((await quadro()).gps === "", "com sinal não aparece aviso");
// fim
await ref.update({ status: "concluida", concluidaEm: FieldValue.serverTimestamp() }); await dorme(2500); const antesFim = (await ref.get()).data().pos.em.toMillis(); await dirigir(1310, 1350, 14); await dorme(1500);
ok((await ref.get()).data().pos.em.toMillis() === antesFim, "terminou: a posição de quem leva não sai mais"); ok(await A.p.locator(".ent-estrelas").count() === 1, "quem pediu avalia");
}
ok(!A.erros.length && !B.erros.length, "sem erro nas telas " + [...A.erros, ...B.erros].join("|")); console.log(`  (${Math.round((Date.now() - t0) / 1000)} s)`);
await Promise.all([A.browser.close(), B.browser.close()]); process.exit();
