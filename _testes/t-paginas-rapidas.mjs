// Páginas que demoravam ao reabrir (02/01/2027), com o banco atrasado de propósito (350 ms), e o aviso falso de "Não deu para carregar".
// Uso: seed.mjs | tail -1 > saida/seed-ids.json → dados-perfil.mjs → node t-paginas-rapidas.mjs [vazias|perfil|negocios|corridas|diario]
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U, BASE } from "./nav.mjs";
const db = getFirestore(initializeApp({ projectId: "demo-hf" })), parte = process.argv[2] || "";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const w = (ms) => new Promise((r) => setTimeout(r, ms)), vale = (p) => !parte || parte === p, T = () => Timestamp.now();
let cair = false;
async function abrir(quem) {
  const n = await navegador({ mobile: true });
  await n.ctx.route(/127\.0\.0\.1:(8085|9099|5001)/, async (r) => { await w(350); (cair ? r.abort() : r.continue()).catch(() => {}); });
  const p = await entrar(n.ctx, quem, "index.html"); n.erros = []; p.on("pageerror", (e) => n.erros.push(e.message)); await w(800);
  return { ...n, p };
}
const texto = (p) => p.evaluate(() => document.body.innerText.replace(/\s+/g, " "));
// Abre a página e devolve em quantos ms o texto apareceu (99999 = não apareceu).
async function quando(p, pag, t, prazo = 9000) {
  if (pag) { await p.goto("about:blank"); await p.goto(BASE + pag); }
  try { return await (await p.waitForFunction((x) => getComputedStyle(document.documentElement).visibility !== "hidden" && new RegExp(x).test(document.body.innerText.replace(/\s+/g, " ")) && Math.round(performance.now()), t, { timeout: prazo, polling: 30 })).jsonValue(); } catch { return 99999; }
}
const FALSO = /Não deu para carregar|Sem conexão/;
if (vale("vazias")) {
  console.log("Listas sem nada"); const { browser, p, erros } = await abrir("gui");
  for (const [pag, t] of [["delivery.html", "Nenhum delivery cadastrado"], ["automotivo.html", "Ninguém do Automotivo"], ["mensagens.html", "Nenhuma conversa ainda"]]) {
    await quando(p, pag, t); await w(700);
    const x = await quando(p, pag, t); let falso = false; for (let i = 0; i < 25; i++) { if (FALSO.test(await texto(p))) falso = true; await w(100); }
    ok(x < 1000, `${pag} reabrindo: ${x} ms`); ok(!falso, "  com internet, nunca diz que não carregou");
  }
  await quando(p, "reclamacoes.html", "recebidas"); await w(1500); await quando(p, "reclamacoes.html", "recebidas"); await w(1500);
  ok(!FALSO.test(await texto(p)), "Reclamações sem nada: sem aviso falso ao reabrir");
  // Servidor fora e SEM resposta anterior: não pode dizer "nenhum".
  await p.evaluate(() => localStorage.removeItem("hf-validade")); cair = true;
  const x = await quando(p, "delivery.html", "Não deu para carregar", 20000); ok(x < 99999 && !/Nenhum delivery/.test(await texto(p)), "servidor fora, sem resposta guardada: diz que não carregou"); cair = false;
  // Conversa nova entra sozinha por cima do "Nenhuma conversa ainda".
  const id = [U.gui, U.ana].sort().join("_");
  await db.doc("conversas/" + id).set({ participantes: [U.gui, U.ana].sort(), ultimaMensagem: "Oi, tudo bem?", ultimoRemetente: U.ana, criadoEm: T(), atualizadoEm: T() });
  const c = await quando(p, "mensagens.html", "Ana Souza"); ok(c < 6000, `conversa nova entra sozinha: ${c} ms`); await db.doc("conversas/" + id).delete();
  ok(!erros.length, "sem erro na página " + erros.join()); await browser.close();
}
if (vale("perfil")) {
  console.log("Perfil"); const { browser, p, erros } = await abrir("edu"), outro = "usuarios.html?perfil=" + U.ana;
  await quando(p, "usuarios.html", "0 publicações"); await w(500);
  let t = await quando(p, "usuarios.html", "0 publicações.*Sua vitrine começa aqui"); ok(t < 1000, `o seu, sem publicações: ${t} ms (antes ~2100)`);
  await quando(p, outro, "[1-9]\\d* publicaç"); await w(600);
  const n = (await texto(p)).match(/(\d+) publicaç/)?.[1];
  t = await quando(p, outro, n + " publicaç"); ok(t < 1000, `o de outra pessoa, com o número: ${t} ms (antes ~2200)`);
  await db.doc("diario/pr-nova").set({ autorId: U.ana, nome: "Ana Souza", texto: "Publicação que chegou agora", tipo: "texto", criadoEm: T() });
  t = await quando(p, outro, Number(n) + 1 + " publicaç"); ok(t < 7000, `publicação nova entra sozinha: ${t} ms`); await db.doc("diario/pr-nova").delete();
  await p.evaluate(() => Object.keys(localStorage).filter((k) => /^hf-conta-/.test(k)).forEach((k) => localStorage.removeItem(k)));
  await p.goto("about:blank"); await p.goto(BASE + outro); let zero = false; for (let i = 0; i < 30; i++) { if (/(^|\D)0 publicaç/.test((await p.locator("#ppCabecalho").innerText().catch(() => "")).replace(/\s+/g, " "))) zero = true; await w(60); }
  ok(!zero, "sem número guardado: nunca mostra 0 a quem tem publicações");
  await db.doc(`bloqueios/${U.ana}_${U.edu}`).set({ bloqueadorId: U.ana, bloqueadoId: U.edu, criadoEm: T() }); await p.evaluate(() => localStorage.removeItem("hf-validade"));
  await p.goto("about:blank"); await p.goto(BASE + outro); let vazou = false; for (let i = 0; i < 40; i++) { if (await p.locator("#ppGrade .tile:not(.pp-esq)").count().catch(() => 0)) vazou = true; await w(60); }
  ok(!vazou && /indisponível/.test(await texto(p)), "bloqueado: nenhuma publicação aparece"); await db.doc(`bloqueios/${U.ana}_${U.edu}`).delete();
  ok(!erros.length, "sem erro na página " + erros.join()); await browser.close();
}
if (vale("negocios")) {
  console.log("Meus negócios"); const { browser, p, erros } = await abrir("bruno");
  await quando(p, "negocios.html", "Nenhuma pendente|para responder"); await w(900); // com dois perfis sem plano, um fica pausado
  let t = await quando(p, "negocios.html", "Pausado.*(Sem plano|dias grátis).*(Nenhuma pendente|para responder)"); ok(t < 1200, `tudo na tela: ${t} ms (antes ~2900)`);
  // O plano foi ligado: a tela troca sozinha.
  await db.doc("planos/" + U.bruno).set({ uid: U.bruno, plano: "premium", meses: 1, inicio: T(), ate: Timestamp.fromMillis(Date.now() + 20 * 864e5) });
  t = await quando(p, "negocios.html", "Plano Premium"); ok(t < 7000, `plano novo entra sozinho: ${t} ms`); await w(300); ok(!/Pausado/.test(await texto(p)), "e nenhum perfil continua como pausado");
  await db.doc("planos/" + U.bruno).delete();
  ok(!erros.length, "sem erro na página " + erros.join()); await browser.close();
}
if (vale("corridas")) {
  console.log("Entregas e Entregador"); const { browser, p, erros } = await abrir("dani");
  await quando(p, "entregas.html", "De onde sai"); await w(800);
  let t = await quando(p, "entregas.html", "De onde sai"); ok(t < 1000, `Entregas: ${t} ms (antes ~1200)`);
  await quando(p, "entregador.html", "Faça entregas e corridas"); await w(800);
  t = await quando(p, "entregador.html", "Faça entregas e corridas"); ok(t < 1000, `Entregador, quem não é: ${t} ms (antes ~1200)`);
  await db.doc("corridas/rap1").set({ clienteId: U.dani, servico: "entrega", modalidade: "entrega_moto", status: "procurando", valor: 15, pagamento: "pix", origem: { lat: -27.59, lng: -48.54, endereco: "Rua A, 1" }, destino: { lat: -27.6, lng: -48.53, endereco: "Rua B, 2" }, distancia: 2000, duracao: 400, criadoEm: T(), atualizadoEm: T(), expiraEm: Timestamp.fromMillis(Date.now() + 6e5) });
  t = await quando(p, "entregas.html", "Você tem um pedido em andamento"); ok(t < 6000, `pedido feito em outro aparelho: vai para ele (${t} ms)`); await w(500);
  await db.doc("corridas/rap1").delete();
  await db.doc("entregadores/" + U.dani).set({ uid: U.dani, servicos: ["entrega"], veiculo: "moto", modelo: "CG", cor: "Preta", placa: "ABC1D23", criadoEm: T() });
  t = await quando(p, "entregador.html", "[Oo]nline"); await w(2000); ok(!/Faça entregas e corridas/.test(await texto(p)), "virou entregador: o painel entra no lugar do cadastro");
  await p.evaluate(() => indexedDB.databases().then((l) => Promise.all(l.filter((d) => /firestore/.test(d.name)).map((d) => new Promise((ok) => { const r = indexedDB.deleteDatabase(d.name); r.onsuccess = r.onerror = r.onblocked = ok; }))))).catch(() => {});
  cair = true; t = await quando(p, "entregador.html", "Sem conexão|Faça entregas e corridas", 25000); ok(!/Faça entregas e corridas/.test(await texto(p)), `servidor fora: não oferece o cadastro a quem já é entregador (${t} ms)`); cair = false;
  await db.doc("entregadores/" + U.dani).delete();
  ok(!erros.length, "sem erro na página " + erros.join()); await browser.close();
}
if (vale("diario")) {
  console.log("Diário"); const { browser, p, erros } = await abrir("fabi");
  // Saiu antes de a lista inteira chegar: a próxima abertura já tem o que mostrar.
  await p.goto("about:blank"); await p.goto(BASE + "feed.html"); await p.waitForSelector("#listaFeed .post-card", { timeout: 12000 }); await w(150);
  const cartao = async () => { await p.goto("about:blank"); await p.goto(BASE + "feed.html"); return (await p.waitForFunction(() => document.querySelector("#listaFeed .post-card") && Math.round(performance.now()), null, { timeout: 12000, polling: 30 })).jsonValue(); };
  let t = await cartao(); ok(t < 1000, `primeira publicação reabrindo: ${t} ms (antes ~1230)`); await w(4500);
  await db.doc("diario/di-nova").set({ autorId: U.ana, nome: "Ana Souza", texto: "Novidade fresquinha do teste", tipo: "texto", criadoEm: T() });
  await p.evaluate(() => localStorage.removeItem("hf-validade")); t = await quando(p, "feed.html", "Novidade fresquinha"); ok(t < 8000, `publicação nova entra sozinha: ${t} ms`);
  await quando(p, "feed.html?aba=explorar", "Em alta"); await w(4000); await p.goto("about:blank"); await p.goto(BASE + "feed.html?aba=explorar");
  t = await (await p.waitForFunction(() => document.querySelector("#exploraGrade")?.children.length && !document.querySelector("#exploraGrade .vazio") && Math.round(performance.now()), null, { timeout: 12000, polling: 30 })).jsonValue(); ok(t < 1000, `Explorar reabrindo: ${t} ms (antes ~1200)`);
  await db.doc("diario/di-nova").delete();
  ok(!erros.length, "sem erro na página " + erros.join()); await browser.close();
}
process.exit();
