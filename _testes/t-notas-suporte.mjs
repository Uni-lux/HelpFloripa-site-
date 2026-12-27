// Prints do dono de 22/12/2026 + varredura das Notas e do Suporte: campo cortado, cartão da ligação sem tique, logo nova, tarefa errada
// marcada no cartão, nota apagada que voltava, nota que subia só de abrir e resposta de um chamado indo para outro.
// Partes: node t-notas-suporte.mjs notas | suporte | ligacao (sem nada = todas).
// Uso: FUNCOES=1 ./emulador.sh && node servidor-csp.mjs && node seed.mjs
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const esperar = async (fn, ms = 10000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn().catch(() => false)) return true; await new Promise((r) => setTimeout(r, 150)); } return false; };
const partes = process.argv.slice(2), P = (k) => !partes.length || partes.includes(k), erros = [];
const N = await navegador({ mobile: true });
await N.ctx.addInitScript(() => { if (!localStorage.getItem("hf-chat-config")) localStorage.setItem("hf-chat-config", JSON.stringify({ tema: "escuro" })); });
const itens = db.collection(`notas/${U.ana}/itens`);
const lerNotas = (p) => p.evaluate((u) => JSON.parse(localStorage.getItem("hf-notas-" + u) || "{}").notas || [], U.ana);

if (P("notas")) {
  console.log("Notas");
  for (const d of (await itens.get()).docs) await d.ref.delete();
  const nota = (texto, em, extra = {}) => ({ titulo: "", texto, cor: "", pasta: "", fixada: false, arquivada: false, lixeira: 0, prazo: "", criadoEm: em, em, ...extra });
  const t = Date.now();
  await itens.doc("lista").set(nota("Feira\n[ ] pão\n[ ] leite\n[ ] café", t - 9e6));
  await itens.doc("velha").set(nota("Nota velha", t - 9e7));
  const p = await entrar(N.ctx, "ana", "mensagens.html"); p.on("pageerror", (e) => erros.push(e.message));
  await p.waitForSelector("#convNotas", { timeout: 20000 });
  // Toca nas Notas e volta antes de elas carregarem: a página termina de carregar fora da tela.
  await p.click("#convNotas"); await p.evaluate(() => window.__hfFecharNotas());
  const q = p.frameLocator("#quadroMinhasNotas");
  await q.locator(".nt-card").first().waitFor({ state: "attached", timeout: 15000 });
  await p.waitForTimeout(800); await p.click("#convNotas"); await p.waitForTimeout(400);
  const c = await q.locator("body").evaluate((e) => ({ bg: getComputedStyle(e).backgroundColor }));
  ok(c.bg === "rgb(0, 0, 0)", "fundo preto igual ao resto do Mensagens (" + c.bg + ")");
  await p.screenshot({ path: "saida/notas-depois.png" });
  await q.locator("#ntMenu").click(); await q.locator(".nt-op", { hasText: "Ver em grade" }).click(); await p.waitForTimeout(300); const cx = q.locator('.nt-card[data-id="lista"] input[data-linha]');
  await cx.nth(1).click(); await p.waitForTimeout(300);
  ok((await lerNotas(p)).find((n) => n.id === "lista")?.texto === "Feira\n[ ] pão\n[x] leite\n[ ] café", "marcar a 2ª tarefa no cartão marca a 2ª (não a de cima)");
  await q.locator('.nt-card[data-id="lista"] label.nt-chk span').nth(2).click(); await p.waitForTimeout(400);
  ok((await lerNotas(p)).find((n) => n.id === "lista")?.texto.endsWith("[x] café") && !(await q.locator(".nt-ed").count()), "tocar no texto da tarefa marca e não abre a nota");
  const em0 = (await lerNotas(p)).find((n) => n.id === "velha").em;
  await q.locator('.nt-card[data-id="velha"]').click(); await q.locator(".nt-ed").waitFor(); await q.locator(".nt-ed [data-fechar]").first().click(); await p.waitForTimeout(300);
  ok((await lerNotas(p)).find((n) => n.id === "velha").em === em0, "abrir e fechar sem mudar não põe a nota no topo");
  await q.locator('.nt-card[data-id="velha"]').click(); await q.locator("#edTexto").fill("Nota velha mudada"); await q.locator(".nt-ed [data-fechar]").first().click();
  ok(await esperar(async () => (await itens.doc("velha").get()).get("texto") === "Nota velha mudada"), "mudou: salva no aparelho e na conta");
  // Nota nova vai para a conta.
  await q.locator("#ntNova").click(); await q.locator(".nt-op", { hasText: "Nota completa" }).click(); await q.locator("#edTexto").fill("Nota pela caixa"); await q.locator(".nt-ed [data-fechar]").first().click();
  ok(await esperar(async () => (await itens.get()).docs.some((d) => d.get("texto") === "Nota pela caixa")), "nota nova chega à conta");
  await p.waitForTimeout(1200);
  // Apagada em outro aparelho: some daqui e não volta para a conta.
  await itens.doc("velha").delete();
  await p.reload(); await p.waitForSelector("#convNotas", { timeout: 20000 }).catch(() => {});
  if (!(await q.locator(".nt-card").count().catch(() => 0))) await p.click("#convNotas").catch(() => {});
  ok(await esperar(async () => { const l = await lerNotas(p); return l.length === 2 && !l.some((n) => n.id === "velha"); }), "nota apagada em outro aparelho some deste");
  await p.waitForTimeout(1200);
  ok(!(await itens.doc("velha").get()).exists, "e não volta para a conta");
  // Sem internet: as notas do aparelho continuam.
  await N.ctx.setOffline(true); await p.waitForTimeout(500);
  ok((await lerNotas(p)).length === 2 && await q.locator(".nt-card").count() === 2, "sem internet nada some");
  await N.ctx.setOffline(false);
  await p.close(); for (const d of (await itens.get()).docs) await d.ref.delete();
}
if (P("suporte")) {
  console.log("Suporte");
  const agora = new Date(), ch = (assunto) => ({ uid: U.ana, nome: "Ana", assunto, categoria: "conta", status: "respondido", ultimaDe: "equipe", criadoEm: agora, atualizadoEm: agora });
  for (const [id, a] of [["supA", "Chamado A"], ["supB", "Chamado B"]]) { await db.doc("suporte/" + id).set(ch(a)); await db.doc(`suporte/${id}/mensagens/inicio`).set({ autorId: U.ana, texto: "Texto de " + a, em: agora, equipe: false }); }
  const p = await entrar(N.ctx, "ana", "suporte.html"); p.on("pageerror", (e) => erros.push(e.message));
  const abrir = async (n) => { await p.locator(".sup-item", { hasText: n }).first().click(); await p.locator("#chMsgs", { hasText: "Texto de " + n }).waitFor({ timeout: 10000 }); };
  const fechar = async () => { await p.locator("#folhaChamado [data-fechar]").first().click(); await p.waitForTimeout(500); };
  await p.locator(".sup-item", { hasText: "Chamado A" }).first().waitFor({ timeout: 20000 });
  const logo = await p.locator(".sup-av img").first().evaluate((i) => ({ s: i.getAttribute("src"), w: i.naturalWidth }));
  ok(/icone-/.test(logo.s) && logo.w > 100, "logo nova no Suporte (" + logo.s + ")");
  await p.screenshot({ path: "saida/suporte-depois.png" });
  await abrir("Chamado A"); await p.fill("#chTexto", "resposta do A"); await fechar();
  await abrir("Chamado B");
  ok(await p.inputValue("#chTexto") === "", "o que foi escrito no chamado A não aparece no B");
  await p.fill("#chTexto", "resposta do B"); await p.click("#chEnviar");
  ok(await esperar(async () => (await db.collection("suporte/supB/mensagens").get()).docs.some((d) => d.get("texto") === "resposta do B")), "a resposta vai para o chamado aberto");
  await p.waitForTimeout(800); await fechar(); await abrir("Chamado A");
  ok(await p.inputValue("#chTexto") === "resposta do A", "e a do A continua guardada");
  await p.close();
  const p2 = await N.ctx.newPage();
  await p2.route(/127\.0\.0\.1:8085/, (r) => r.abort()); // banco sem resposta
  // Aparelho sem cópia dos chamados (com a cópia, eles aparecem mesmo sem internet).
  await p2.goto("http://127.0.0.1:5057/robots.txt");
  await p2.evaluate(async () => { for (const d of await indexedDB.databases()) if (/^firestore/.test(d.name)) await new Promise((r) => { const x = indexedDB.deleteDatabase(d.name); x.onsuccess = x.onerror = x.onblocked = r; }); for (const k of Object.keys(localStorage)) if (k.startsWith("hf-sup-lista-")) localStorage.removeItem(k); });
  await p2.goto("http://127.0.0.1:5057/suporte.html");
  const texto = () => p2.locator("#supLista").innerText();
  await esperar(async () => /Não deu para carregar|nenhum chamado/.test(await texto()), 25000);
  ok(/Não deu para carregar/.test(await texto().catch(() => "")), "sem conexão: avisa, em vez de dizer que não há chamados");
  await p2.close(); for (const id of ["supA", "supB"]) await db.recursiveDelete(db.doc("suporte/" + id));
}
if (P("ligacao")) {
  console.log("Cartão da ligação");
  const col = db.collection(`conversas/${U.conv}/mensagens`), refC = db.doc("conversas/" + U.conv), antes = (await refC.get()).data(), agora = new Date();
  await col.doc("ligT").set({ remetenteId: U.ana, texto: "", criadoEm: agora, tipoArquivo: "cartao", cartao: { tipo: "chamada", modo: "video", resultado: "cancelada", duracao: 0 } });
  await refC.set({ ultimaMensagem: "🎥 Chamada de vídeo · Cancelada", ultimaMensagemRemetenteId: U.ana, atualizadoEm: agora }, { merge: true });
  const p = await entrar(N.ctx, "ana", "mensagens.html"); p.on("pageerror", (e) => erros.push(e.message));
  const linha = p.locator(`.conv-item[data-id="${U.conv}"], .conv-item`, { hasText: "Chamada de vídeo" }).first(); await linha.waitFor({ timeout: 20000 });
  ok(await linha.locator(".check").count() === 0, "lista: ligação sem tique");
  await p.goto(`http://127.0.0.1:5057/mensagens.html?conversa=${U.conv}`);
  const lig = p.locator('.linha-msg[data-id="ligT"]'); await lig.waitFor({ timeout: 20000 });
  ok(await lig.locator(".meta .check").count() === 0, "conversa: cartão da ligação sem tique");
  await p.fill("#texto", "Oi depois da ligação"); await p.click("#btnEnviar");
  const msg = p.locator(".linha-msg.minha", { hasText: "Oi depois da ligação" }).last(); await msg.waitFor();
  ok(await msg.locator(".msg-visto").count() === 1, "mensagem comum diz se foi enviada ou vista");
  await p.waitForTimeout(600); await p.screenshot({ path: "saida/ligacao-depois.png" });
  for (const d of (await col.where("texto", "==", "Oi depois da ligação").get()).docs) await d.ref.delete();
  await col.doc("ligT").delete(); await refC.set(antes); await p.close();
}
ok(!erros.length, "sem erros na página " + erros.join(" | "));
await N.browser.close(); process.exit();
