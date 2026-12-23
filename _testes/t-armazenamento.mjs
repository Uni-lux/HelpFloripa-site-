// Armazenamento e dados (19/12/2026, Configurações) e o menu sem internet: o que está guardado no aparelho, conferir
// atualizações, apagar as cópias, e o "Painel da equipe" do menu com a última contagem (sem ficar em "Conferindo...").
// Uso: node seed.mjs && node t-armazenamento.mjs (emulador + servidor-csp)
process.env.PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS = "1";
import { createHash } from "node:crypto";
import { navegador, entrar, firebasePatch } from "./nav.mjs";
const hash = (x) => createHash("sha256").update(x).digest("hex").slice(0, 12);
// o firebase.js dos testes é trocado (aponta o emulador): o índice dos testes leva o resumo dessa versão
const indiceDoTeste = (ctx) => ctx.route(/\/app-versoes\.json$/, async (r) => {
  const res = await r.fetch(); if (res.status() !== 200) return r.fulfill({ response: res });
  const d = JSON.parse(await res.text()); d.arquivos["firebase.js"] = hash(firebasePatch()); d.v = hash(JSON.stringify([d.paginas, d.arquivos, d.imagens]));
  r.fulfill({ response: res, body: JSON.stringify(d) });
});
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const B = "http://127.0.0.1:5057/";
const esperar = async (fn, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn().catch(() => false)) return true; await new Promise((r) => setTimeout(r, 300)); } return false; };
const erros = [];
// ---- Armazenamento (Ana) ----
const A = await navegador({ mobile: true, sw: true });
await indiceDoTeste(A.ctx);
const p = await entrar(A.ctx, "ana", "configuracoes.html");
p.on("pageerror", (e) => erros.push(e.message));
await p.waitForFunction(() => navigator.serviceWorker?.controller, null, { timeout: 15000 }).catch(() => {});
await p.evaluate(() => new Promise((ok) => { navigator.serviceWorker.addEventListener("message", (e) => { if (e.data?.tipo === "hf-guardado") ok(); }); navigator.serviceWorker.controller.postMessage({ tipo: "hf-sincronizar", agora: true }); setTimeout(ok, 60000); }));
await p.goto(B + "configuracoes.html"); await p.waitForTimeout(2500);
ok(await esperar(() => p.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith("hf-msgs-ultima-") && localStorage.getItem(k).length > 4)), 25000), "nas Configurações (rede.js) as conversas também descem para o aparelho");
await p.reload(); await p.waitForTimeout(2500);
ok(await esperar(() => p.evaluate(() => /\d.*[KMG]B/.test(document.getElementById("cfgArmTxt").textContent))), "linha das Configurações resume o que está guardado: " + await p.locator("#cfgArmTxt").textContent());
await p.locator("#cfgArmazenamento").click();
ok(await esperar(() => p.evaluate(() => /Tudo guardado neste aparelho/.test(document.getElementById("armCorpo").innerText))), "folha: Tudo guardado neste aparelho");
const tx = (await p.locator("#armCorpo").innerText()).replace(/\s+/g, " ");
ok(/(\d+) de \1(?!\d)/.test(tx), "todas as páginas guardadas: " + (/\d+ de \d+/.exec(tx) || [""])[0]);
ok(/Mensagens/.test(tx) && /Espaço usado/.test(tx) && /Proteção contra limpeza/.test(tx), "mostra mensagens, espaço usado e proteção contra limpeza");
await p.screenshot({ path: "saida/armazenamento-escuro.png" });
// conferir agora (nada mudou)
await p.locator(".ad-conferir").click();
ok(await esperar(() => p.evaluate(() => /Tudo em dia|Atualizado/.test(document.body.innerText)), 30000), "Conferir atualizações agora: avisa \"Tudo em dia\"");
// apagar as cópias (pergunta antes)
await p.locator(".ad-apagar").click();
await p.waitForSelector(".hf-confirma-fundo .sim");
ok(/Nada some da sua conta/.test(await p.locator(".hf-confirma-fundo").innerText()), "apagar pergunta antes e explica que nada some da conta");
await p.locator(".hf-confirma-fundo .nao").click(); await p.waitForTimeout(400);
let e = await p.evaluate(async () => (await (await caches.open("hf-pag-1")).keys()).length);
ok(e >= 40, "Cancelar não apaga nada");
await p.locator(".ad-apagar").click();
await p.locator(".hf-confirma-fundo .sim").click();
ok(await esperar(() => p.evaluate(async () => (await (await caches.open("hf-pag-1")).keys()).length === 0 && /Vamos guardar/.test(document.getElementById("armCorpo").innerText))), "Apagar: as cópias saem e a folha mostra que falta guardar");
ok(await p.evaluate(() => !Object.keys(localStorage).some((k) => k.startsWith("hf-msgs-ultima-") && localStorage.getItem(k) !== "{}" )), "Apagar: o índice das mensagens guardadas também sai");
// sem internet: o botão de conferir fica desligado
await A.ctx.setOffline(true);
await p.evaluate(() => dispatchEvent(new Event("offline")));
await p.locator('#folhaArmazenamento [data-fechar]').first().click(); await p.waitForTimeout(400);
await p.locator("#cfgArmazenamento").click();
ok(await esperar(() => p.evaluate(() => { const b = document.querySelector(".ad-conferir"); return b && b.disabled && /Sem internet/.test(b.innerText); })), "sem internet: \"Sem internet agora\" e o botão desligado");
await A.ctx.setOffline(false);
// tema claro
await p.emulateMedia({ colorScheme: "light" });
await p.evaluate(() => document.documentElement.setAttribute("data-theme", "light"));
await p.waitForTimeout(300); await p.screenshot({ path: "saida/armazenamento-claro.png" });
ok(await p.evaluate(() => document.querySelector("#armCorpo").scrollWidth <= document.querySelector("#armCorpo").clientWidth + 1), "nada passa da largura no celular");
await A.browser.close();
// ---- Menu sem internet (equipe) ----
const C = await navegador({ mobile: true, sw: true });
await indiceDoTeste(C.ctx);
const q = await entrar(C.ctx, "admin", "index.html");
q.on("pageerror", (e) => erros.push(e.message));
await q.waitForFunction(() => navigator.serviceWorker?.controller, null, { timeout: 15000 }).catch(() => {});
await q.waitForTimeout(3000);
await q.locator("#btnMenu").click();
ok(await esperar(() => q.evaluate(() => { const s = document.getElementById("gavetaPainelSub")?.textContent || ""; return s && !/Conferindo/.test(s); })), "menu com internet: a contagem do painel aparece (" + await q.evaluate(() => document.getElementById("gavetaPainelSub")?.textContent) + ")");
const online = await q.evaluate(() => document.getElementById("gavetaPainelSub").textContent);
await q.evaluate(() => new Promise((ok) => { navigator.serviceWorker.addEventListener("message", (e) => { if (e.data?.tipo === "hf-guardado") ok(); }); navigator.serviceWorker.controller.postMessage({ tipo: "hf-sincronizar", agora: true }); setTimeout(ok, 60000); }));
await C.ctx.setOffline(true);
await q.goto(B + "index.html", { waitUntil: "domcontentloaded" });
await q.evaluate(() => dispatchEvent(new Event("offline")));
await q.waitForTimeout(2500);
await q.locator("#btnMenu").click(); await q.waitForTimeout(2500);
const off = await q.evaluate(() => document.getElementById("gavetaPainelSub")?.textContent || "SEM");
ok(off.startsWith(online) && /sem internet/.test(off), `menu sem internet: a última contagem com "sem internet" (${off})`);
ok(/Carla Equipe/.test(await q.locator("#gavetaAvatar").locator("xpath=..").innerText().catch(() => "")) || /Carla/.test(await q.evaluate(() => document.querySelector(".gaveta")?.innerText || "")), "menu sem internet: o seu perfil aparece");
await C.ctx.setOffline(false);
ok(!erros.length, "sem erros na página " + erros.slice(0, 2).join(" | "));
await C.browser.close();
