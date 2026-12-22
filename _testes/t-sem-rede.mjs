// Sem internet e sem a cópia no aparelho, nas áreas de segurança (22/12/2026): a consulta de IMEI/placa não diz "nada consta", o Help
// avisa que NÃO saiu e sai sozinho quando a conexão volta, a Rede de Help não apaga quem recebe, e as listas não dizem "nenhum".
// Uso: node seed.mjs && FIRESTORE_EMULATOR_HOST=127.0.0.1:8085 node t-sem-rede.mjs [consulta|help|rede|listas] (com FUNCOES=1 no emulador)
import { navegador, entrar, BASE } from "./nav.mjs";
import { readFileSync } from "node:fs";
import { initializeApp } from "firebase-admin/app";
import { getFirestore, FieldValue } from "firebase-admin/firestore";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const U = JSON.parse(readFileSync("saida/seed-ids.json", "utf8"));
initializeApp({ projectId: "demo-hf" });
const db = getFirestore(), erros = [], P = (process.argv[2] || "consulta,help,rede,listas").split(",");
const espera = async (f, t = 20000) => { const fim = Date.now() + t; while (Date.now() < fim) { try { if (await f()) return true; } catch {} await new Promise((r) => setTimeout(r, 250)); } return false; };
const novo = async (quem, pagina) => {
  const N = await navegador({ mobile: true });
  await N.ctx.grantPermissions(["geolocation"]); await N.ctx.setGeolocation({ latitude: -27.5954, longitude: -48.548 });
  const p = await entrar(N.ctx, quem, pagina); p.on("pageerror", (e) => erros.push(e.message)); p.setDefaultTimeout(20000);
  return { N, p };
};
const RE = /:(8085|5001)\//;
const semNet = async (N, p) => { await N.ctx.route(RE, (r) => r.abort()); await p.evaluate(() => { Object.defineProperty(navigator, "onLine", { configurable: true, get: () => false }); window.dispatchEvent(new Event("offline")); }); };
const comNet = async (N, p) => { await N.ctx.unroute(RE); await p.evaluate(() => { Object.defineProperty(navigator, "onLine", { configurable: true, get: () => true }); window.dispatchEvent(new Event("online")); }); };
const meusSos = async (uid) => (await db.collection("sos").where("uid", "==", uid).get()).docs;

if (P.includes("consulta")) {
  console.log("Consultar antes de comprar");
  const imei = "490154203237518", oc = db.doc("ocorrencias/teste-sem-rede");
  await oc.set({ autorId: "", tipo: "roubo", objeto: "celular", identificador: imei, status: "ativo", descricao: "Levaram o celular", quando: new Date(), criadoEm: new Date(), lat: -23.55, lng: -46.63, geo4: "6gyf" });
  const { N, p } = await novo("bruno", "alertas.html?aba=roubos");
  await p.locator('[data-acao="consultar"]').tap(); await p.locator("#alConsulta").fill(imei);
  await semNet(N, p); await p.locator("#alConsultar").tap();
  ok(await espera(async () => /consulta NÃO foi feita/.test(await p.locator(".al-res").textContent())), "sem internet: avisa que a consulta não foi feita");
  ok(await p.locator(".al-res .verde").count() === 0 && await p.evaluate(() => !Object.keys(localStorage).some((k) => k.startsWith("hf-consultas-"))), "não mostra o verde nem guarda como 'sem alerta'");
  await p.screenshot({ path: "saida/semrede-consulta.png" });
  await comNet(N, p); await p.waitForTimeout(1500); const t0 = Date.now();
  ok(await espera(async () => { if (/consta roubo/i.test(await p.locator(".al-res").textContent())) return true; const b = p.locator(".al-res .sem-rede .ent-btn"); if (await b.count()) await b.tap({ timeout: 1000 }).catch(() => {}); await p.waitForTimeout(700); }, 40000), `(${Date.now() - t0} ms) com internet, Tentar de novo acha o roubo`);
  await N.browser.close(); await oc.delete();
}
if (P.includes("help")) {
  console.log("Help sem internet");
  await db.doc(`usuarios/${U.ana}`).set({ help: { contatos: [{ nome: "Mãe", tel: "48999990000" }], whats: true, sms: true, ligar: "", perto: "depois", equipe: false, rapido: true, tipoRapido: "seguranca", msg: "" } }, { merge: true });
  const par = [U.ana, U.bruno].sort();
  await db.doc(`vinculos/${par.join("_")}`).set({ participantes: par, de: U.ana, para: U.bruno, tipoDe: "amigo", tipoPara: "amigo", status: "aceito", criadoEm: new Date() });
  for (const d of await meusSos(U.ana)) await d.ref.delete();
  const { N, p } = await novo("ana", "alertas.html");
  await p.waitForTimeout(2500); await p.locator("#alSos").tap(); await p.locator("#alSosEnviar").waitFor();
  await espera(async () => /recebe/.test(await p.locator(".ent-folha").textContent()));
  await semNet(N, p);
  await p.locator(".ent-folha [data-sos-tipo], .ent-folha .al-tipo, .ent-folha .op-cartao, .ent-folha .op").first().tap();
  await p.locator("#alSosEnviar").tap();
  ok(await espera(async () => /ainda não saiu/.test(await p.locator("#alSemRede").textContent()), 15000), "diz na hora que o Help não saiu");
  const t = await p.locator(".ent-folha").innerHTML();
  ok(/tel:190/.test(t) && /sms:\+5548999990000/.test(t) && /maps\.google\.com/.test(decodeURIComponent(t)) && !/wa\.me/.test(t), "ligar e SMS com o mapa à mão (WhatsApp, que não funciona sem internet, não)");
  ok((await meusSos(U.ana)).length === 0, "nada foi gravado");
  await p.waitForTimeout(700); await p.screenshot({ path: "saida/semrede-help.png" });
  await comNet(N, p);
  ok(await espera(async () => (await meusSos(U.ana)).length === 1, 40000), "a internet voltou: sai sozinho, uma vez só");
  const s = (await meusSos(U.ana))[0]?.data();
  ok(s?.avisados?.includes(U.bruno) && s.publico === false, "avisando o Social, e quem está perto só depois, como a pessoa escolheu");
  ok(await espera(async () => await p.locator("#alSosEstado").isVisible()), "e abre o acompanhamento");
  await N.browser.close(); for (const d of await meusSos(U.ana)) await d.ref.delete();
  await db.doc(`usuarios/${U.ana}`).update({ help: FieldValue.delete() });
}
if (P.includes("rede")) {
  console.log("Rede de Help de quem não tem ninguém no Social");
  await db.doc(`usuarios/${U.edu}`).set({ help: FieldValue.delete() }, { merge: true });
  const { N, p } = await novo("edu", "alertas.html?sos=rede");
  await p.locator("#hpSalvar").waitFor(); await p.locator("#hpSalvar").tap();
  ok(await espera(async () => (await db.doc(`usuarios/${U.edu}`).get()).data().help), "salvou");
  ok((await db.doc(`usuarios/${U.edu}`).get()).data().help.social === null, "continua valendo 'todo o meu Social' para quem entrar depois");
  const r = await p.evaluate(async () => { const u = [...document.scripts, ...performance.getEntriesByType("resource")].map((x) => x.src || x.name).find((x) => /help-rede\.js/.test(x)); const m = await import(u);
    return [m.lerHelp({ help: { social: [] } }).social, m.lerHelp({ help: { social: [], semSocial: true } }).social]; });
  ok(r[0] === null && Array.isArray(r[1]) && !r[1].length, "conta que já tinha sido salva errada volta a avisar o Social; quem desmarcou todos continua sem avisar");
  await N.browser.close();
}
if (P.includes("listas")) {
  console.log("Listas sem internet");
  const N = await navegador({ mobile: true }), l = await entrar(N.ctx, "edu", "termos.html"); await l.waitForTimeout(1000);
  await N.ctx.addInitScript(() => Object.defineProperty(navigator, "onLine", { get: () => false })); await N.ctx.route(RE, (r) => r.abort());
  await Promise.all([["alertas.html?aba=veiculos", /não deu para carregar os seus veículos/i, /Nenhum veículo cadastrado/], ["alertas.html?aba=pets", /não deu para carregar/i, /Nenhum pet cadastrado/],
    ["presentes.html", /não deu para carregar os presentes/i, /Nenhum presente recebido/], ["social.html", /Não foi possível carregar/i, /Adicione a primeira/]].map(async ([u, sim, nao]) => {
    const p = await N.ctx.newPage(); p.on("pageerror", (e) => erros.push(u + ": " + e.message)); await p.goto(BASE + u);
    let t = ""; ok(await espera(async () => sim.test(t = await p.evaluate(() => document.body.innerText)), 40000) && !nao.test(t), u + ": diz que não carregou");
  }));
  await N.browser.close();
}
ok(!erros.length, "sem erro nas páginas " + erros.join(" | "));
process.exit(process.exitCode || 0);
