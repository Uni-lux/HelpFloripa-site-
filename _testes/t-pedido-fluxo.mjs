// Pedido e aceite nos casos difíceis (02/01/2027). Três partes com pessoas diferentes, que rodam juntas:
//   pedir: mapa que não carrega, resposta que se perde, pedidos vencidos, nada do pedido anterior no novo
//   levar: aceitar estando offline, aceite sem conexão, lista parada debaixo do dedo, desistir, cancelar com o PIN aberto, 5 min
//   relogio: celular com a hora errada nos dois lados
// Uso: FUNCOES=1 ./emulador.sh && node servidor-csp.mjs && node seed.mjs && node t-pedido-fluxo.mjs [parte]
import { navegador, entrar, BASE, USUARIOS as U } from "./nav.mjs";
import { spawn } from "node:child_process";
import { initializeApp } from "firebase-admin/app";
import { getFirestore, Timestamp, FieldValue } from "firebase-admin/firestore";
const PARTE = process.argv[2];
if (!PARTE) {
  const r = await Promise.all(["pedir", "levar", "relogio"].map((x) => new Promise((ok) => { const f = spawn(process.execPath, [process.argv[1], x]); let t = ""; f.stdout.on("data", (d) => t += d); f.stderr.on("data", (d) => t += d); f.on("close", (c) => { console.log(`— ${x}\n${t}`); ok(c); }); })));
  process.exit(r.every((c) => c === 0) ? 0 : 1);
}
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
const db = getFirestore(initializeApp({ projectId: "demo-hf" })), dorme = (ms) => new Promise((r) => setTimeout(r, ms));
const ok = (c, m) => { if (!c) process.exitCode = 1; console.log(c ? "  ✔" : "  ✘", m); };
const [CLI, MOT] = { pedir: ["ana", "bruno"], levar: ["dani", "edu"], relogio: ["fabi", "gui"] }[PARTE];
const SUL = { pedir: 0, levar: 1, relogio: 2 }[PARTE], A0 = { latitude: -27.595 + SUL, longitude: -48.548 }; // cada parte numa região: o pedido de uma não entra na lista da outra
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
for (const k of [CLI, MOT]) for (const c of ["usuarios", "perfis_publicos"]) await db.doc(`${c}/${U[k]}`).set({ cidade: "Florianópolis", uf: "SC", cidadeIbge: 4205407, verificado: true }, { merge: true });
const nomeMot = (await db.doc(`usuarios/${U[MOT]}`).get()).get("nome");
const ENT = { uid: U[MOT], nome: nomeMot, status: "ativo", veiculo: "carro", modelo: "Onix", cor: "Prata", placa: "ABC1D23", cnh: "B", servicos: ["corrida", "entrega"], criadoEm: Timestamp.now() };
await db.doc(`entregadores/${U[MOT]}`).set(ENT);
async function abrir(quem, pagina, { geo = A0, nomeLento = 0, extra } = {}) {
  const n = await navegador({ mobile: true }); await n.ctx.addInitScript(() => { window.__hfFuncoesEmulador = 5001; });
  await n.ctx.route(/tile\.openstreetmap\.org/, (r) => r.fulfill({ body: PNG, contentType: "image/png" }));
  await n.ctx.route(/nominatim\.openstreetmap\.org\/reverse/, async (r) => { await dorme(nomeLento); r.fulfill({ json: { address: { road: "Rua Felipe Schmidt", house_number: "100", suburb: "Centro", city: "Florianópolis" } } }).catch(() => {}); });
  await n.ctx.route(/nominatim\.openstreetmap\.org\/search/, (r) => r.fulfill({ json: [{ lat: "-27.6010", lon: "-48.5200", name: "Rua Lauro Linhares", address: { road: "Rua Lauro Linhares", house_number: "900", suburb: "Trindade", city: "Florianópolis", state: "Santa Catarina" } }] }));
  await n.ctx.route(/project-osrm\.org|routing\.openstreetmap\.de/, (r) => { const [a, b] = r.request().url().match(/driving\/([^?]+)/)[1].split(";").map((x) => x.split(",").map(Number)); return r.fulfill({ json: { routes: [{ distance: 4300, duration: 720, geometry: { coordinates: [a, b] }, legs: [{ steps: [] }] }] } }); });
  await n.ctx.grantPermissions(["geolocation"]); await n.ctx.setGeolocation({ ...geo, accuracy: 8 }); if (extra) await extra(n.ctx);
  const p = await entrar(n.ctx, quem, pagina); n.erros = []; p.on("pageerror", (e) => n.erros.push(e.message)); return { ...n, p };
}
const espera = (p, fn, arg, ms = 12000) => p.waitForFunction(fn, arg, { timeout: ms }).then(() => true, () => false);
const painelDiz = (p, re, ms) => espera(p, (r) => new RegExp(r).test(document.getElementById("painel")?.textContent || ""), re, ms);
const meus = async (...st) => (await db.collection("corridas").where("clienteId", "==", U[CLI]).get()).docs.map((d) => ({ id: d.id, ...d.data() })).filter((c) => !st.length || st.includes(c.status));
const o = { lat: -27.595 + SUL, lng: -48.548, nome: "Rua Exata, 10", sub: "Centro · Florianópolis" }, d = { lat: -27.601 + SUL, lng: -48.52, nome: "Rua Final, 20", sub: "Trindade · Florianópolis" }, r2 = (x) => Math.round(x * 100) / 100;
let ord = 0;
// Pedido pronto no banco, igual ao que o servidor grava.
async function pedido(extra = {}) {
  const ref = db.doc(`corridas/fluxo${PARTE}${String(++ord).padStart(8, "0")}`), g = "6gjq";
  const { geohash } = await import("../corridas-base.js").catch(() => import("../functions/corridas-base.js"));
  const reg = (p) => ({ lat: r2(p.lat), lng: r2(p.lng), nome: "Região de Centro", sub: "Florianópolis" });
  await ref.collection("privado").doc("rota").set({ origem: o, destino: d }); await ref.collection("privado").doc("pin").set({ pin: "4321", erros: 0 }); await ref.collection("privado").doc("contato").set({ nome: "", telefone: "", obs: "" });
  await ref.set({ clienteId: U[CLI], clienteNome: "Cliente", servico: "corrida", modalidade: "corrida_carro", veiculo: "carro", origem: reg(o), destino: reg(d), km: 4.3, min: 12, valor: 20, pagamento: "pix", pacote: null, status: "procurando", paraId: "", destinatarioId: "", geo4: geohash(o.lat, o.lng, 4) || g, geo5: geohash(o.lat, o.lng, 5), raioKm: 5, pinEm: "embarque", criadoEm: FieldValue.serverTimestamp(), atualizadoEm: FieldValue.serverTimestamp(), ...extra });
  return ref;
}
const dados = async (ref) => (await ref.get()).data();
async function destino(p) { await p.click('[data-end="destino"]'); await p.fill(".ent-folha input", "Lauro Linhares 900"); await p.waitForSelector("[data-res]", { timeout: 8000 }); await p.click("[data-res]"); await p.waitForFunction(() => /R\$/.test(document.getElementById("btPedir")?.textContent || ""), null, { timeout: 12000 }); }
const ligado = (p) => espera(p, () => !document.getElementById("btPedir")?.disabled);

if (PARTE === "pedir") {
  for (let i = 0; i < 3; i++) await pedido({ criadoEm: Timestamp.fromMillis(Date.now() - 60 * 60000) });
  // 1. Leaflet fora do ar, nome da rua demorado.
  let n = await abrir(CLI, "entregas.html", { nomeLento: 3500, extra: (c) => c.route(/mapa\/leaflet\.js/, (r) => r.abort()) }), p = n.p;
  await p.waitForSelector('[data-end="destino"]', { timeout: 20000 });
  ok(await espera(p, () => document.getElementById("mapa").classList.contains("sem-mapa")), "o mapa não carregou");
  ok(!(await painelDiz(p, "em andamento", 1000)), "pedidos vencidos não prendem a tela"); await dorme(1500);
  ok((await meus("procurando")).length === 0, "os três vencidos foram encerrados");
  await espera(p, () => /Felipe|Minha/.test(document.querySelector('[data-end="origem"]').textContent));
  await p.click('[data-servico="corrida"]'); await destino(p); ok(await ligado(p), "mesmo sem o mapa dá para pedir, com o valor calculado");
  await p.click("#btPedir"); ok(await painelDiz(p, "Procurando motorista"), "pediu sem o mapa");
  const c1 = (await meus("procurando"))[0], rota = (await db.doc(`corridas/${c1.id}/privado/rota`).get()).data();
  ok(/Felipe Schmidt/.test(rota.origem.nome), "quem leva recebe o nome da rua, não \"Minha localização\": " + rota.origem.nome);
  await p.click("text=Cancelar pedido"); await p.click("text=Mudei de planos"); await p.click("text=Cancelar o pedido"); ok(await painelDiz(p, "Pedido cancelado"), "cancelar antes de alguém aceitar");
  ok(!n.erros.length, "sem erro na página " + n.erros); await n.browser.close();
  // 2. O servidor grava, mas a resposta se perde.
  let perder = true, chamadas = 0;
  n = await abrir(CLI, "entregas.html", { extra: (c) => c.route(/5001\/.*\/corrida$/, async (r) => { if (/"criar"/.test(r.request().postData() || "") && perder) { chamadas++; await r.fetch(); perder = false; return r.abort(); } return r.continue(); }) }); p = n.p;
  await p.waitForSelector('[data-end="destino"]', { timeout: 20000 }); await p.click('[data-servico="corrida"]'); await p.waitForTimeout(1200); await destino(p); await ligado(p);
  await p.click("#btContato"); await p.fill(".ent-folha textarea", "Portão azul"); await p.click(".ent-folha >> text=Salvar");
  await p.evaluate(() => { const b = document.getElementById("btPedir"); b.click(); b.click(); }); // toque duplo
  ok(await painelDiz(p, "Procurando motorista") && (await meus("procurando")).length === 1, `a resposta se perdeu: acompanha o pedido que entrou, sem duplicar (${chamadas})`);
  // 3. Aceita e desiste; aceita de novo por outro.
  const c2 = (await meus("procurando"))[0], ref = db.doc(`corridas/${c2.id}`);
  const ent = { nome: nomeMot, veiculo: "carro", modelo: "Onix", cor: "Prata", placa: "ABC1D23" }, pos = (x) => ({ lat: -27.59, lng: -48.54 + x, rumo: 0, vel: 5, em: FieldValue.serverTimestamp() });
  await ref.update({ status: "aceita", entregadorId: U[MOT], entregador: ent, aceitaEm: FieldValue.serverTimestamp(), pos: pos(0) });
  ok(await painelDiz(p, "Motorista a caminho") && await espera(p, () => document.querySelectorAll(".mv-veic:not(.livre)").length === 1), "aceitou: carrinho e placa na tela");
  ok(await painelDiz(p, "PIN para embarcar"), "e o PIN");
  await ref.update({ status: "procurando", entregadorId: "", entregador: FieldValue.delete(), pos: FieldValue.delete(), procurandoEm: FieldValue.serverTimestamp(), desistencias: 1 });
  ok(await painelDiz(p, "Procurando motorista") && await espera(p, () => !document.querySelector(".mv-veic:not(.livre)")), "desistiu: volta a procurar e o carrinho some");
  ok(/não pode mais levar/.test(await p.textContent(".toast").catch(() => "")), "e avisa o que houve");
  await p.screenshot({ path: "saida/fluxo-desistiu.png" });
  await ref.update({ status: "aceita", entregadorId: U[MOT], entregador: ent, aceitaEm: FieldValue.serverTimestamp(), pos: pos(.003) });
  ok(await painelDiz(p, "Motorista a caminho") && await espera(p, () => document.querySelectorAll(".mv-veic:not(.livre)").length === 1), "outro aceitou: o carrinho volta");
  // 4. Cancelada por quem levava; pedir de novo traz tudo; novo pedido vem limpo.
  await ref.update({ status: "cancelada", canceladaPor: "entregador", motivo: "Passageiro não apareceu" }); await painelDiz(p, "Cancelado por quem ia levar");
  await p.click("text=Pedir de novo"); ok(await ligado(p) && await painelDiz(p, "Portão azul"), "pedir de novo: mesmo trajeto e recado"); 
  ok(!/Região de/.test(await p.textContent(".ent-rota")), "com o endereço exato, não a região");
  await p.click("#btPedir"); await painelDiz(p, "Procurando motorista"); const c3 = (await meus("procurando"))[0];
  await db.doc(`corridas/${c3.id}`).update({ status: "cancelada", canceladaPor: "cliente" }); await painelDiz(p, "Pedido cancelado");
  await p.click("text=Novo pedido"); await p.waitForTimeout(1500); await destino(p); ok(!(await painelDiz(p, "Portão azul", 800)) && /Felipe/.test(await p.textContent('[data-end="origem"]')), "novo pedido: sem o recado antigo e saindo de onde a pessoa está");
  // 5. Presente: não oferece aumentar; vencido, volta com o presente e sem passar do valor dele.
  await db.doc("presentes/prFluxo").set({ de: U.hele, para: U[CLI], deNome: "Hele", tipo: "corrida", valor: 20, status: "usado", criadoEm: Timestamp.now() });
  const pv = await pedido({ pagamento: "presente", presenteId: "prFluxo", pagadorId: U.hele, valor: 19 }); await db.doc("presentes/prFluxo").update({ corridaId: pv.id });
  await p.goto(BASE + `entregas.html?id=${pv.id}`); await painelDiz(p, "Procurando motorista"); ok(await p.locator("[data-mais]").count() === 0, "presente: sem botões de aumentar a oferta");
  await pv.update({ criadoEm: Timestamp.fromMillis(Date.now() - 41 * 60000) }); ok(await painelDiz(p, "Ninguém aceitou a tempo"), "venceu"); await p.click("text=Pedir de novo");
  ok(await ligado(p) && await painelDiz(p, "Presente de Hele"), "pedir de novo continua com o presente, que voltou a valer"); await p.click("#btPedir"); ok(await painelDiz(p, "Procurando motorista"), "e o servidor aceita");
  const pn = (await meus("procurando"))[0]; ok(pn?.valor <= 20 && pn.pagamento === "presente", "sem passar do valor do presente: " + pn?.valor); if (pn) await db.doc(`corridas/${pn.id}`).update({ status: "cancelada" });
  // Presente cancelado: paga direto.
  const pr = await pedido({ status: "cancelada", canceladaPor: "cliente", pagamento: "presente", presenteId: "prNaoExiste" }); await p.goto(BASE + `entregas.html?id=${pr.id}`); await painelDiz(p, "Pedido cancelado"); await p.click("text=Pedir de novo"); await ligado(p);
  ok(/Pix direto/.test(await p.textContent("#btPagamento")), "pedido de presente que não vale mais: passa para Pix, sem travar");
  ok(!n.erros.length, "sem erro na página " + n.erros); await n.browser.close(); process.exit();
}

if (PARTE === "levar") {
  const n = await abrir(MOT, "entregador.html", { extra: (c) => c.addInitScript(() => { window.__sem = false; }) }), p = n.p; let cortar = false;
  await n.ctx.route(/5001\/.*\/corrida$/, (r) => (cortar ? r.abort() : r.continue()));
  await p.waitForSelector("#egOnline", { timeout: 20000 });
  // 1. Nunca ligou o GPS: liga, desliga, e aceita um chamado direto estando offline.
  await p.click("#egOnline"); ok(await espera(p, () => document.getElementById("egOnline")?.getAttribute("aria-checked") === "true"), "online"); await dorme(1000);
  await p.click("#egOnline"); await espera(p, () => document.getElementById("egOnline")?.getAttribute("aria-checked") === "false"); await dorme(500);
  for (const vez of ["1º", "2º"]) {
    const r = await pedido({ paraId: U[MOT] }); await p.click(`[data-aceitar="${r.id}"]`, { timeout: 12000 }); await p.waitForSelector("#egAvancar", { timeout: 12000 });
    for (let i = 0; i < 8; i++) { await n.ctx.setGeolocation({ latitude: A0.latitude + .0002 * i, longitude: A0.longitude, accuracy: 8 }); await dorme(900); }
    ok(!!(await dados(r)).pos, `offline, ${vez} chamado direto aceito: o GPS liga e a posição chega em quem pediu`);
    await r.update({ status: "cancelada", canceladaPor: "cliente", motivo: "Mudei de planos" }); await p.waitForSelector("#egOnline", { timeout: 10000 });
  }
  // 2. Lista que não se mexe debaixo do dedo; aceite sem conexão.
  await p.click("#egOnline"); await espera(p, () => document.getElementById("egOnline")?.getAttribute("aria-checked") === "true");
  const a = await pedido(); await p.waitForSelector(`[data-aceitar="${a.id}"]`, { timeout: 12000 }); await dorme(1500);
  await p.evaluate(() => { window.MEXEU = 0; new MutationObserver(() => window.MEXEU++).observe(document.getElementById("egPedidos"), { childList: true }); });
  for (let i = 0; i < 5; i++) { await n.ctx.setGeolocation({ latitude: A0.latitude + .00002 * i, longitude: A0.longitude, accuracy: 8 }); await dorme(900); }
  const mexeu = await p.evaluate(() => window.MEXEU); ok(mexeu === 0, `GPS andando não refaz a lista a cada segundo (${mexeu})`);
  cortar = true; await p.click(`[data-aceitar="${a.id}"]`); ok(await espera(p, () => /Não foi possível aceitar/.test(document.querySelector(".toast")?.textContent || "")) && await p.locator(`[data-aceitar="${a.id}"]:not([disabled])`).count() === 1, "aceite sem conexão: avisa e o pedido continua na lista"); cortar = false;
  // 3. Toque duplo e dois pedidos.
  const b = await pedido({ valor: 30 }); await p.waitForSelector(`[data-aceitar="${b.id}"]`, { timeout: 12000 });
  await p.evaluate(([x, y]) => { document.querySelector(`[data-aceitar="${x}"]`).click(); document.querySelector(`[data-aceitar="${y}"]`)?.click(); }, [a.id, b.id]); await p.waitForSelector("#egAvancar", { timeout: 12000 }); await dorme(1000);
  const [da, dbb] = [await dados(a), await dados(b)]; ok(da.status === "aceita" && dbb.status === "procurando", "tocou em dois: só o primeiro é aceito");
  ok(await painelDiz(p, "Rua Exata, 10"), "depois de aceitar vê o endereço exato");
  // 4. Desistir: volta aos pedidos e o mesmo não reaparece.
  await p.click("text=Desistir deste pedido"); await p.click(".hf-confirma-fundo >> text=/^Desistir$/"); await p.waitForSelector("#egOnline", { timeout: 12000 }); await dorme(1200);
  ok((await dados(a)).status === "procurando" && !(await dados(a)).pos && await p.locator(`[data-pedido="${a.id}"]`).count() === 0 && await p.locator(`[data-pedido="${b.id}"]`).count() === 1, "desistiu: o pedido procura outro e não volta para quem desistiu");
  // 5. PIN aberto e quem pediu cancela.
  await p.click(`[data-aceitar="${b.id}"]`); await p.waitForSelector("#egAvancar"); await p.click("#egAvancar"); await espera(p, () => /PIN/.test(document.getElementById("egAvancar")?.textContent || "")); 
  ok((await dados(b)).status === "chegou", "cheguei no embarque"); await dorme(3000);
  const pinos = await p.locator(".mv-icone").count(), novo = await pedido({ valor: 40 }); await dorme(2500);
  ok(await p.locator(".mv-icone").count() === pinos && !/Pedido novo/.test(await p.evaluate(() => document.querySelector(".toast")?.textContent || "")), `levando alguém: pedido novo não toca nem põe pino no mapa (${pinos})`); await novo.update({ status: "cancelada" });
  await p.click("#egAvancar"); await p.fill("#egPin", "12"); await b.update({ status: "cancelada", canceladaPor: "cliente", motivo: "Mudei de planos" });
  ok(await espera(p, () => !document.querySelector("[data-pin]")) && await painelDiz(p, "Você está online"), "quem pediu cancelou com o PIN aberto: a tela do PIN fecha e volta aos pedidos");
  // 6. Cinco minutos esperando: a opção aparece sozinha.
  const c = await pedido({ status: "chegou", entregadorId: U[MOT], entregador: ENT, aceitaEm: Timestamp.now(), chegouEm: Timestamp.fromMillis(Date.now() - (5 * 60000 - 9000)) });
  await painelDiz(p, "daqui a 1 min"); ok(await espera(p, () => { const l = [...document.querySelectorAll(".ent-linha")].find((x) => /não apareceu/.test(x.textContent)); return l && !l.disabled; }, null, 45000), "passou de 5 min: \"Passageiro não apareceu\" libera sozinho");
  // 7. PIN errado, certo, fim e avaliação.
  await p.click("#egAvancar"); await p.fill("#egPin", "0000"); await p.click(".ent-folha >> text=Confirmar"); ok(await espera(p, () => /PIN errado/.test(document.querySelector(".toast")?.textContent || "")) && await p.locator("#egPin").count() === 1, "PIN errado: avisa e deixa tentar de novo");
  await p.fill("#egPin", "4321"); await p.click(".ent-folha >> text=Confirmar"); ok(await espera(p, () => /Finalizar viagem/.test(document.getElementById("egAvancar")?.textContent || "")), "PIN certo: em viagem");
  await p.reload(); ok(await espera(p, () => /Finalizar viagem/.test(document.getElementById("egAvancar")?.textContent || ""), null, 20000), "fechou e abriu: continua no pedido");
  cortar = true; await p.click("#egAvancar"); ok(await espera(p, () => /Não foi possível/.test(document.querySelector(".toast")?.textContent || "")) && await p.locator("#egAvancar:not([disabled])").count() === 1, "finalizar sem conexão: avisa e o botão volta"); cortar = false;
  await p.click("#egAvancar"); ok(await painelDiz(p, "Viagem concluída"), "finalizou"); await p.click('[aria-label="5 estrelas"]'); await dorme(1500); ok((await dados(c)).avaliacaoEntregador?.nota === 5, "avaliou quem pediu");
  ok(!n.erros.length, "sem erro na página " + n.erros); await n.browser.close(); process.exit();
}

if (PARTE === "relogio") {
  const adiantar = (min) => (c) => c.addInitScript((m) => { const D = Date, d = m * 60000; window.Date = class extends D { constructor(...a) { if (a.length) super(...a); else super(D.now() + d); } static now() { return D.now() + d; } }; }, min);
  const r = await pedido();
  const [a, b] = await Promise.all([abrir(CLI, `entregas.html?id=${r.id}`, { extra: adiantar(75) }), abrir(MOT, "entregador.html", { extra: adiantar(75) })]);
  ok(await painelDiz(a.p, "Procurando motorista", 15000), "celular 75 min adiantado: o pedido novo não aparece como vencido"); 
  await b.p.waitForSelector("#egOnline", { timeout: 20000 }); await b.p.click("#egOnline"); ok(await b.p.waitForSelector(`[data-aceitar="${r.id}"]`, { timeout: 12000 }).then(() => true, () => false), "e quem leva, com o relógio errado, vê o pedido");
  await b.p.click(`[data-aceitar="${r.id}"]`); ok(await painelDiz(a.p, "Motorista a caminho", 15000), "aceitou"); 
  for (let i = 0; i < 6; i++) { await b.ctx.setGeolocation({ latitude: A0.latitude + .0003 * i, longitude: A0.longitude, accuracy: 8 }); await dorme(900); }
  ok(!!(await dados(r)).pos && !/Sem sinal/.test(await a.p.textContent("#painel")), "a posição chega e não diz \"sem sinal\" à toa");
  await r.update({ status: "cancelada", canceladaPor: "cliente" });
  const v = await pedido({ criadoEm: Timestamp.fromMillis(Date.now() - 41 * 60000) }); await a.p.goto(BASE + `entregas.html?id=${v.id}`); ok(await painelDiz(a.p, "Ninguém aceitou a tempo"), "pedido vencido de verdade: diz que ninguém aceitou");
  // O acompanhamento que cai por erro volta sozinho, e para quando a pessoa sai da tela.
  const volta = await a.p.evaluate(async () => {
    const src = performance.getEntriesByType("resource").map((x) => x.name).find((x) => /entregas-comum\.js/.test(x)), { ouvirSempre } = await import(src); let ligou = 0, veio = 0, erro = 0, parou = 0;
    const falso = { onSnapshot: (_, ok, ruim) => { ligou++; setTimeout(() => (ligou === 1 ? ruim({ code: "unavailable" }) : ok({ metadata: {} })), 10); return () => parou++; } };
    const fim = ouvirSempre(falso, {}, () => veio++, () => erro++); await new Promise((r) => setTimeout(r, 3400)); fim(); return [ligou, veio, erro, parou].join();
  });
  ok(volta === "2,1,1,1", "acompanhamento que cai volta sozinho: " + volta);
  await a.p.screenshot({ path: "saida/fluxo-vencido.png" }); ok(!a.erros.length && !b.erros.length, "sem erro nas páginas " + a.erros + b.erros); await Promise.all([a.browser.close(), b.browser.close()]); process.exit();
}
