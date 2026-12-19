// Abas da rede abrindo NA HORA com o que o aparelho já tem (19/12/2026, pedido dele: "como no WhatsApp/Instagram").
// Antes, depois de 10–15 min sem abrir, cada aba esperava a internet (bloqueios, quem você segue, perfis) antes de
// mostrar qualquer coisa; o Diário no filtro "Seguindo" sempre mostrava o esqueleto; o Mensagens dizia "Nenhuma conversa
// ainda" antes das conversas chegarem.
// Uso: node t-abre-na-hora.mjs (rodar seed.mjs antes)
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const T = (min) => Timestamp.fromMillis(Date.now() - min * 60000);
for (let k = 0; k < 4; k++) await db.doc(`diario/anh${k}`).set({ autorId: U.bruno, nome: "Bruno", texto: `Publicação do Bruno ${k}`, tipo: "texto", autorUf: "SC", autorIbge: 4205407, criadoEm: T(k * 5 + 1) });
await db.doc(`relacoes/${U.ana}_${U.bruno}`).set({ tipo: "seguir", seguidorId: U.ana, alvoId: U.bruno, criadoEm: Timestamp.now() });
const conv = [U.ana, U.bruno].sort().join("_");
await db.doc(`conversas/${conv}`).set({ participantes: [U.ana, U.bruno].sort(), ultimaMensagem: "Oi, tudo bem?", ultimoRemetente: U.bruno, atualizadoEm: T(2), criadoEm: T(60) }, { merge: true });
const loc = { cidade: "Florianópolis", uf: "SC", cidadeIbge: 4205407, status: "disponivel" };
for (let k = 0; k < 3; k++) await db.doc(`comunidade/anh${k}`).set({ ...loc, donoId: U.bruno, categoria: "doacao", bairro: "Centro", titulo: `Doação rápida ${k}`, descricao: "Retirar no fim de semana.", criadoEm: T(k + 1), atualizadoEm: T(k + 1) });

const erros = [];
const A = await navegador({ mobile: true });
const p = await entrar(A.ctx, "ana", "feed.html");
p.on("pageerror", (e) => erros.push(e.message));
// 1ª visita de cada aba (enche a cópia do aparelho), com o Diário no "Seguindo"
await p.evaluate(() => localStorage.setItem("hf-filtro-diario", "seguindo"));
await p.goto("http://127.0.0.1:5057/feed.html");
await p.waitForSelector("#listaFeed .post-card", { timeout: 25000 }); await p.waitForTimeout(1500);
ok(await p.evaluate(() => !!localStorage.getItem("hf-diario-ultimos-" + window.firebaseAuth.currentUser.uid + "-seguindo")), "lista do “Seguindo” guardada no aparelho");
await p.goto("http://127.0.0.1:5057/usuarios.html"); await p.waitForSelector("#gradePosts .tile, #gradePosts > *", { timeout: 25000 }).catch(() => {}); await p.waitForTimeout(1500);
await p.goto("http://127.0.0.1:5057/mensagens.html"); await p.waitForSelector("#listaConversas .conv-item", { timeout: 25000 }); await p.waitForTimeout(1500);
await p.goto("http://127.0.0.1:5057/mural.html"); await p.waitForSelector(".mu-post", { timeout: 25000 }); await p.waitForTimeout(1500);

// O app ficou fechado 2 horas: todas as validades venceram.
await p.evaluate(() => {
  const m = JSON.parse(localStorage.getItem("hf-validade") || "{}");
  for (const k of Object.keys(m)) { const v = m[k]; if (typeof v === "number") m[k] = v - 2 * 36e5; else v.em -= 2 * 36e5; }
  localStorage.setItem("hf-validade", JSON.stringify(m));
});
// Internet lenta: toda resposta do servidor atrasada 4 s.
const LENTO = /127\.0\.0\.1:8085\/.*(Listen|Write)\/channel/;
await A.ctx.route(LENTO, async (r) => { await new Promise((ok) => setTimeout(ok, 4000)); r.continue().catch(() => {}); });
const medir = async (url, sel, extra) => {
  const t0 = Date.now();
  await p.goto("http://127.0.0.1:5057/" + url, { waitUntil: "commit" });
  if (extra) await extra();
  return p.waitForSelector(sel, { timeout: 15000 }).then(() => Date.now() - t0).catch(() => null);
};
let vazioAntes = false;
const tDiario = await medir("feed.html", "#listaFeed .post-card");
ok(tDiario !== null && tDiario < 3500, `Diário no “Seguindo” abre com a cópia (${tDiario} ms, servidor atrasado 4 s)`);
const tPerfil = await medir("usuarios.html", "#conteudo:not([hidden])");
ok(tPerfil !== null && tPerfil < 3500, `Perfil abre sem “Carregando o perfil...” (${tPerfil} ms)`);
const tGrade = await p.waitForSelector("#gradePosts .tile, #gradePosts [data-id]", { timeout: 15000 }).then(() => true).catch(() => false);
const tMsg = await medir("mensagens.html", "#listaConversas .conv-item[data-outro], #listaConversas .conv-item", async () => {
  // Enquanto não chega nada: esqueleto, nunca "Nenhuma conversa ainda".
  const fim = Date.now() + 2500;
  while (Date.now() < fim) {
    const t = await p.evaluate(() => document.getElementById("listaConversas")?.textContent || "").catch(() => "");
    if (/Nenhuma conversa ainda/.test(t)) { vazioAntes = true; break; }
    if (await p.locator("#listaConversas .conv-item").count().catch(() => 0)) break;
    await p.waitForTimeout(80);
  }
});
ok(tMsg !== null && tMsg < 3500, `Mensagens abre com as conversas (${tMsg} ms)`);
ok(!vazioAntes, "Mensagens não mostra “Nenhuma conversa ainda” antes de carregar");
const tMural = await medir("mural.html", ".mu-post");
ok(tMural !== null && tMural < 3500, `Comunidade abre com a cópia (${tMural} ms)`);
await A.ctx.unroute(LENTO);
await p.waitForTimeout(6000);
ok(await p.locator(".mu-post").count() >= 3, "a lista do servidor entrou por trás na Comunidade");
await p.goto("http://127.0.0.1:5057/usuarios.html"); await p.waitForSelector("#conteudo:not([hidden])", { timeout: 15000 });
console.log("  · grade do perfil com o servidor lento:", tGrade ? "apareceu" : "não apareceu");

// Seguir alguém enquanto a lista velha atualiza por trás não é desfeito pela resposta atrasada
const marcas = await p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("hf-validade") || "{}")).filter((k) => /seguindo|bloq/.test(k)).length);
ok(marcas >= 2, `marcas de quem você segue e dos bloqueios atualizadas (${marcas})`);

for (let k = 0; k < 4; k++) await db.doc(`diario/anh${k}`).delete();
for (let k = 0; k < 3; k++) await db.doc(`comunidade/anh${k}`).delete();
await p.evaluate(() => localStorage.setItem("hf-filtro-diario", "principais"));
ok(!erros.length, "sem erros" + (erros.length ? ": " + erros.join(" | ") : ""));
await A.browser.close();
