// Mensagens de quem TEM negócio (22/12/2026): classificar só muda para mim, busca nas duas abas, pedido cai em Negócios só ao
// enviar, aba Negócios aparece ao criar o 1º, volta da ausência, horário até a madrugada, notas do cliente ao voltar.
// Uso: node seed.mjs && node t-negocio-chat.mjs [partes: 1,2,3]
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, FieldValue, Timestamp } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const P = (process.argv[2] || "1,2,3").split(",");
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const erros = [], espera = async (f, t = 8000) => { const fim = Date.now() + t; while (Date.now() < fim) { if (await f()) return true; await new Promise((r) => setTimeout(r, 250)); } return false; };
const abrir = async (quem, url = "mensagens.html") => { const N = await navegador({ mobile: true }); const p = await entrar(N.ctx, quem, url); p.on("pageerror", (e) => erros.push(e.message)); await p.waitForFunction(() => document.getElementById("carregandoApp")?.hidden); await p.waitForTimeout(2200); return { N, p }; };
const gav = (p) => p.locator(".pv-fundo:not([data-sem-voltar]) .pv-gaveta");
const menu = async (p, rot) => { await p.locator("#btnMenuConversa").tap(); await p.waitForTimeout(500); await gav(p).locator(".op-lin", { hasText: rot }).first().tap(); await p.waitForTimeout(1200); };
const conv = db.doc(`conversas/${U.conv}`), bruno = db.doc(`usuarios/${U.bruno}`);
const lista = (p) => p.locator("#listaConversas .conv-item[data-outro]", { hasText: "Ana" }).count();
const aba = (p, m) => p.locator(`.modos [data-modo="${m}"]`).tap().then(() => p.waitForTimeout(400));

if (P.includes("1")) {
  await bruno.update({ classConversas: FieldValue.delete() }); await conv.update({ contexto: { tipo: "servicos", titulo: "Conserto de chuveiro" } });
  const { N, p } = await abrir("bruno");
  await aba(p, "pessoal"); ok(await lista(p) === 0, "conversa de negócio não fica na aba Pessoal");
  await p.fill("#buscaConversas", "ana"); await p.waitForTimeout(500); ok(await lista(p) === 1, "pesquisar em Pessoal acha o cliente que está em Negócios"); await p.fill("#buscaConversas", "");
  await aba(p, "negocios"); ok(await lista(p) === 1, "aba Negócios mostra a conversa"); await p.screenshot({ path: "saida/neg-lista.png" });
  await p.locator("#listaConversas .conv-item[data-outro]", { hasText: "Ana" }).tap(); await p.waitForTimeout(1500);
  await menu(p, "Classificar"); await p.screenshot({ path: "saida/neg-classificar.png" });
  ok(await gav(p).locator(".op-lin", { hasText: "Publicação" }).count() === 0, "sem 'Publicação' (o servidor recusava)");
  await gav(p).locator(".op-lin", { hasText: "Pessoal" }).tap(); await p.waitForTimeout(1500);
  ok((await conv.get()).data().contexto?.tipo === "servicos" && (await bruno.get()).data().classConversas?.[U.conv]?.t === "pessoal", "classificar como Pessoal vale só para mim: a conversa da outra pessoa não muda");
  ok(await p.locator(".assunto-topo").count() === 0, "o tipo sai do topo na hora");
  await p.goBack(); await p.waitForTimeout(700); ok(await p.evaluate(() => document.querySelector('.modos [data-modo="pessoal"]').getAttribute("aria-selected")) === "true" && await lista(p) === 1, "e a lista acompanha para a aba Pessoal");
  await p.reload(); await p.waitForFunction(() => document.getElementById("carregandoApp")?.hidden); await p.waitForTimeout(2500); await aba(p, "pessoal"); ok(await lista(p) === 1, "recarregou: continua");
  await conv.update({ contexto: { tipo: "delivery", titulo: "Pedido novo" } }); await p.waitForTimeout(1200); await aba(p, "negocios"); ok(await lista(p) === 1, "chegou pedido novo: volta para Negócios");
  // notas do cliente: voltar sem salvar
  await p.locator("#listaConversas .conv-item[data-outro]", { hasText: "Ana" }).tap(); await p.waitForTimeout(1200);
  await menu(p, "Notas do cliente"); await p.fill("#notasTexto", "prefere à tarde"); await p.fill("#notasNovaEtiqueta", "Portão azul"); await p.goBack();
  const nota = db.doc(`notas_clientes/${U.bruno}_${U.ana}`);
  ok(await espera(async () => { const n = (await nota.get()).data(); return n?.nota === "prefere à tarde" && n.etiquetas.includes("Portão azul"); }), "notas do cliente: voltar salva (e a etiqueta escrita também)");
  await p.waitForTimeout(600); const em = (await nota.get()).updateTime.toMillis(); await menu(p, "Notas do cliente"); await p.goBack(); await p.waitForTimeout(1500);
  ok((await nota.get()).updateTime.toMillis() === em, "abrir e voltar sem mudar não grava de novo");
  // título da avaliação
  await conv.update({ contexto: { tipo: "lojinha", titulo: "Bolsa da Ana" } }); for (const d of (await conv.collection("mensagens").where("tipoArquivo", "==", "avaliacao").get()).docs) await d.ref.delete(); await p.waitForTimeout(1000); await menu(p, "Pedir avaliação"); if (await gav(p).count()) await gav(p).locator(".op-lin", { hasText: "Freelances" }).first().tap();
  let av; await espera(async () => { av = (await conv.collection("mensagens").where("tipoArquivo", "==", "avaliacao").get()).docs.map((d) => d.data()).sort((a, b) => b.criadoEm - a.criadoEm)[0]; return !!av; });
  ok(av && !/Bolsa/.test(av.avaliacao.titulo), "avaliação do meu negócio não sai com o título do negócio da outra pessoa: " + av?.avaliacao.titulo);
  await N.browser.close();
}
if (P.includes("2")) {
  const C = db.doc(`conversas/${[U.ana, U.bruno].sort().join("_")}`);
  // atendimento
  await db.doc(`perfis_publicos/${U.bruno}`).update({ atendimento: { horario: { dias: [0, 1, 2, 3, 4, 5, 6], inicio: "09:00", fim: "18:00" }, ausente: true, mensagem: "Férias", volta: Timestamp.fromMillis(Date.now() - 3 * 864e5) } });
  const { N, p } = await abrir("bruno");
  await p.locator("#btnConfig").tap(); await p.waitForTimeout(2000); await p.locator('[data-cfg-pag="atendimento"]').tap(); await p.waitForTimeout(500);
  ok(!(await p.isChecked("#atendAusente")), "a data de volta passou: ausência aparece desligada");
  await p.evaluate(() => { document.querySelectorAll("#atendSemana .fim").forEach((i) => { i.value = "02:00"; i.dispatchEvent(new Event("change")); }); });
  ok(await espera(async () => /✓ Salvo/.test(await p.textContent("#atendStatus")), 20000), "horário que fecha às 2h salva: " + await p.textContent("#atendStatus"));
  const at = (await db.doc(`perfis_publicos/${U.bruno}`).get()).data().atendimento; ok(at.ausente === false && at.semana?.[1] === "09:00-02:00", "gravado " + JSON.stringify(at.semana));
  await p.screenshot({ path: "saida/neg-atend.png" }); await N.browser.close();
  // cliente: abrir e desistir não muda a conversa; enviar muda
  await C.update({ contexto: null });
  const B = await abrir("ana", `mensagens.html?conversa=${C.id}`), q = B.p;
  await q.locator("#btnAnexar").tap(); await q.waitForTimeout(1500); await gav(q).locator(".ax-op", { hasText: "Fazer pedido" }).tap(); await q.waitForTimeout(1500);
  await gav(q).locator(".pv-neg", { hasText: "Freelances" }).first().tap(); await q.waitForSelector(".vt-modal", { timeout: 15000 }); await q.waitForTimeout(1500); await q.screenshot({ path: "saida/neg-detalhe.png" });
  await q.locator(".vt-modal button", { hasText: "Conversar pelo chat" }).tap(); await q.waitForTimeout(1500);
  ok(await q.locator("#barraCartao").isVisible() && !(await C.get()).data().contexto, "cliente: cartão pronto, e a conversa ainda não mudou de aba");
  await q.fill("#texto", "Oi, preciso de um conserto"); await q.locator("#btnEnviar").tap();
  ok(await espera(async () => (await C.get()).data().contexto?.tipo === "servicos"), "enviou: a conversa vira de Freelances (cai em Negócios para o dono)");
  // pela vitrine: abrir e desistir
  await q.waitForTimeout(2500); // o aparelho confirma o envio antes de sair da página (senão reenvia ao abrir a próxima)
  await C.update({ contexto: null }); await q.goto("http://127.0.0.1:5057/servicos.html?negocio=" + U.bruno + "_servicos"); await q.waitForSelector(".vt-modal", { timeout: 20000 }); await q.waitForTimeout(1500);
  await q.locator(".vt-modal button", { hasText: "Conversar pelo chat" }).tap(); await q.waitForTimeout(6000);
  ok(!(await C.get()).data().contexto, "vitrine: abrir o chat e desistir não muda a conversa da outra pessoa"); await q.screenshot({ path: "saida/neg-vitrine.png" });
  await B.N.browser.close();
}
if (P.includes("3")) {
  const { N, p } = await abrir("ana"); const m = p.locator('.modos [data-modo="negocios"]');
  ok(!(await m.isVisible()), "sem negócio: sem aba Negócios");
  const o = await N.ctx.newPage(); await o.goto("http://127.0.0.1:5057/termos.html"); const chave = "hf-tem-negocio-" + U.ana;
  await o.evaluate((k) => localStorage.setItem(k, "1"), chave); await p.waitForTimeout(600); ok(await m.isVisible(), "criou o 1º negócio em outra aba: Negócios aparece sem recarregar");
  await m.tap(); await o.evaluate((k) => localStorage.setItem(k, "0"), chave); await p.waitForTimeout(600); ok(!(await m.isVisible()) && await p.locator('.modos [data-modo="pessoal"][aria-selected=true]').count() === 1, "excluiu o último: volta para Pessoal");
  await N.browser.close();
  // horário que passa da meia-noite (a conta da faixa)
  const { readFileSync } = await import("node:fs"); const f = readFileSync("../mensagens-app.js", "utf8"), peg = (a, b) => f.slice(f.indexOf(a), f.indexOf(b, f.indexOf(a)));
  const sit = new Function(peg("const DIAS_CURTOS", "\n") + "\n" + peg("const hm =", "function semanaDe") + peg("const viraNoite", "const tempoTxt") + "return situacaoHorario;")();
  const sem = Array.from({ length: 7 }, (_, d) => (d === 1 ? null : { ini: "18:00", fim: "02:00" })), t = (d, h, mi = 0) => sit(sem, "", new Date(2026, 11, 20 + d, h, mi)).txt; // 20/12/2026 = domingo
  ok(/até 2h/.test(t(0, 23)) && /até 2h/.test(t(1, 1, 59)) && /Fora/.test(t(1, 2)) && /Fora/.test(t(2, 1)) && /Fora/.test(t(0, 12)), `18h às 2h: ${[t(0, 23), t(1, 1), t(1, 2), t(2, 1)].join(" / ")}`);
}
ok(!erros.length, "sem erros " + erros.join(" | ")); process.exit();
