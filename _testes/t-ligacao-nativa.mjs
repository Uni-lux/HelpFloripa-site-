// Ligações nativas do app (21/12/2026): o site entrega a ligação para o motor do Android (ChamadaNativa) quando ele está
// pronto, e continua fazendo tudo sozinho quando não está. App de mentira: o plugin anota o que o site pediu.
// Uso: FUNCOES=1 ./emulador.sh && node seed.mjs && node t-ligacao-nativa.mjs
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const limpar = async () => { for (const d of (await db.collection("chamadas").get()).docs) await d.ref.delete(); };
const esperar = async (fn, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn().catch(() => false)) return true; await new Promise((r) => setTimeout(r, 200)); } return false; };
await limpar();
const appNativo = (disponivel) => {
  window.__hfNativaTeste = true; window.__nat = { entrar: [], ligar: [], recebida: [], sair: 0 };
  let uid = "";
  window.Capacitor = { isNativePlatform: () => true, Plugins: {
    ChamadaNativa: {
      estado: async () => ({ disponivel, uid, emLigacao: false }),
      entrar: async ({ token }) => {
        window.__nat.entrar.push(token);
        try { uid = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).uid || ""; } catch { uid = ""; }
        return { uid };
      },
      sair: async () => { window.__nat.sair++; },
      config: async (o) => { window.__nat.config = (window.__nat.config || []).concat([o]); return { sistema: true }; },
      ligar: async (o) => { window.__nat.ligar.push(o); await new Promise((r) => setTimeout(r, 600)); return { status: "encerrada", duracaoSeg: 12, id: "nat1" }; },
      recebida: async (o) => { window.__nat.recebida.push(o); },
      pendentes: async () => ({ lista: JSON.parse(sessionStorage.getItem("__natPend") || "[]") }),
      feito: async ({ id }) => { window.__nat.feito = (window.__nat.feito || []).concat(id); sessionStorage.setItem("__natPend", JSON.stringify(JSON.parse(sessionStorage.getItem("__natPend") || "[]").filter((p) => p.id !== id))); }
    },
    HFNotif: { toque: async () => {}, limpar: async () => {}, conversa: async () => {}, sessao: async () => {}, estado: async () => ({ nativo: 2, telaCheia: true }), emLigacao: async () => ({ ok: true }), addListener: () => ({ remove() {} }) }
  } };
};
const A = await navegador({ mobile: true, camera: true }), B = await navegador({ mobile: true, camera: true });
await A.ctx.addInitScript(appNativo, true);
const erros = [];
const ana = await entrar(A.ctx, "ana", `mensagens.html?conversa=${U.conv}`);
const bru = await entrar(B.ctx, "bruno", `mensagens.html?conversa=${U.conv}`);
ana.on("pageerror", (e) => erros.push("ana: " + e.message)); bru.on("pageerror", (e) => erros.push("bruno: " + e.message));

// 1) O app entra no Firebase nativo com o token da MESMA conta.
ok(await esperar(() => ana.evaluate(() => window.__nat.entrar.length > 0), 20000), "o site pede o token e o app entra no Firebase nativo");
const tk = await ana.evaluate(() => window.__nat.entrar[0]);
const carga = JSON.parse(Buffer.from(tk.split(".")[1], "base64url").toString());
ok(carga.uid === U.ana, "o token é da própria conta (Ana)");
// 1b) Ligação no sistema do celular (Telefonia): o site manda a chave uma vez por página.
const cfg = await ana.evaluate(() => window.__nat.config || []);
ok(cfg.length === 1 && cfg[0].sistema === false, "o site diz ao app para NÃO pôr a ligação no sistema do celular (uma vez)");
ok(cfg[0].turn === false, "e diz que o TURN está desligado (chave TURN_LIGADO do servidor.js)");

// 2) Ligar pelo app: vai pelo motor nativo, sem a tela do site, e o cartão da ligação sai no chat com o resultado.
await ana.waitForSelector("#btnLigar:not([hidden])", { timeout: 20000 });
const antes = Date.now();
await ana.click("#btnLigar");
ok(await esperar(() => ana.evaluate(() => window.__nat.ligar.length === 1)), "Ligar usa a ligação nativa");
const pedido = await ana.evaluate(() => window.__nat.ligar[0]);
ok(pedido.para === U.bruno && pedido.conv === U.conv && pedido.tipo === "audio", "com para, conversa e tipo certos");
ok(await ana.locator(".hfl").count() === 0, "a tela de ligação do site não aparece");
ok(!(await db.collection("chamadas").get()).docs.length, "o site não criou chamada sozinho (quem cria é o app)");
const cartao = await esperar(async () => (await db.collection(`conversas/${U.conv}/mensagens`).where("remetenteId", "==", U.ana).get()).docs
  .some((d) => d.get("cartao")?.tipo === "chamada" && (d.get("criadoEm")?.toMillis?.() || 0) >= antes - 2000), 10000);
ok(cartao, "o cartão da ligação sai no chat quando a ligação nativa acaba");

ok(await esperar(() => ana.evaluate(() => (window.__nat.feito || []).includes("nat1")), 5000), "depois do cartão escrito, avisa o app (não escreve de novo)");

// 2a) Ligação cruzada: Bruno liga enquanto a ligação do app para ele está saindo. Quem decide é o app; o site não diz "ocupada".
await ana.evaluate(() => { const P = window.Capacitor.Plugins.ChamadaNativa; window.__ligarAntes = P.ligar; P.ligar = async () => { await new Promise((r) => { window.__soltar = r; }); return { status: "cruzada", id: "nat2" }; }; });
const nCart = await ana.locator(".chamada-msg").count();
await ana.click("#btnLigar");
await esperar(() => ana.evaluate(() => !!window.__soltar), 5000);
await db.doc("chamadas/cruz1").set({ de: U.bruno, para: U.ana, conv: U.conv, tipo: "audio", status: "chamando", oferta: { type: "offer", sdp: "x" }, criadoEm: new Date() });
ok(await esperar(() => ana.evaluate(() => window.__nat.recebida.some((r) => r.chamada === "cruz1")), 8000), "ligação cruzada: o site entrega a que chegou para o app decidir");
ok((await db.doc("chamadas/cruz1").get()).get("status") === "chamando", "e não responde \"Ocupado\"");
await db.doc("chamadas/cruz1").delete();
await ana.evaluate(() => { window.__soltar(); });
await ana.waitForTimeout(1200);
ok(await ana.locator(".chamada-msg").count() === nCart, "a que cedeu a vez não deixa cartão no chat");

// 2b) Ligação que terminou com outra página aberta: o cartão pendente entra quando o Mensagens abre.
await ana.evaluate((c) => sessionStorage.setItem("__natPend", JSON.stringify([{ id: "natVelha", conv: c, modo: "video", status: "encerrada", duracaoSeg: 75, em: Date.now() - 60000 }, { id: "natNova", conv: c, modo: "audio", status: "encerrada", duracaoSeg: 5, em: Date.now() }])), U.conv);
await ana.reload();
const pg2 = ana;
const cartaoVelho = await esperar(async () => (await db.collection(`conversas/${U.conv}/mensagens`).where("remetenteId", "==", U.ana).get()).docs
  .some((d) => d.get("cartao")?.tipo === "chamada" && d.get("cartao")?.modo === "video" && d.get("cartao")?.duracao === 75 && (d.get("criadoEm")?.toMillis?.() || 0) >= antes - 2000), 20000);
ok(cartaoVelho, "o cartão da ligação que ficou pendente aparece no chat");
await esperar(() => pg2.evaluate(() => (window.__nat.feito || []).includes("natVelha")), 5000); // o app é avisado logo depois de o cartão ser gravado
ok(await pg2.evaluate(() => (window.__nat.feito || []).includes("natVelha") && !(window.__nat.feito || []).includes("natNova")), "e o recém-terminado espera a página que ligou escrever");

// 3) Recebendo com o app aberto: a tela do celular (ChamadaActivity) toca no lugar da tela do site.
await bru.waitForSelector("#btnLigar:not([hidden])", { timeout: 20000 });
await bru.click("#btnLigar");
ok(await esperar(() => ana.evaluate(() => window.__nat.recebida.length === 1)), "a ligação recebida vai para a tela do app");
const rec = await ana.evaluate(() => window.__nat.recebida[0]);
const lig = (await db.collection("chamadas").orderBy("criadoEm", "desc").limit(1).get()).docs[0];
ok(rec.chamada === lig.id && rec.de === U.bruno && /Bruno/.test(rec.nome), "com o id, quem liga e o nome");
await ana.waitForTimeout(1500);
ok(await ana.locator(".hfl").count() === 0, "o site não mostra a tela dele junto (não toca duas vezes)");
await bru.locator(".hfl-bt", { hasText: "Cancelar" }).click().catch(() => {});
await limpar(); await A.browser.close();

// 4) App sem o motor (Firebase do app não configurado): tudo pelo site, como antes.
const C = await navegador({ mobile: true, camera: true });
await C.ctx.addInitScript(appNativo, false);
const ana2 = await entrar(C.ctx, "ana", "feed.html");
ana2.on("pageerror", (e) => erros.push("ana2: " + e.message));
await ana2.waitForTimeout(3500);
await bru.click("#btnLigar");
ok(await esperar(async () => await ana2.locator(".hfl .hfl-bt.atender").count() > 0), "sem o motor nativo, a ligação toca pelo site");
ok(await ana2.evaluate(() => window.__nat.recebida.length === 0 && window.__nat.entrar.length === 0), "e não chama o app");
await bru.locator(".hfl-bt", { hasText: "Cancelar" }).click().catch(() => {});
await limpar();

// 5) A função só dá token para quem está entrado.
const r = await fetch("http://127.0.0.1:5001/demo-hf/southamerica-east1/ligacao", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ data: { acao: "token" } }) }).then((x) => x.json());
ok(r.error?.status === "UNAUTHENTICATED", "sem login, nada de token");

ok(!erros.length, "sem erros na página " + erros.join(" | "));
await B.browser.close(); await C.browser.close();
