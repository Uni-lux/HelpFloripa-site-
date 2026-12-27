// Notas como ferramenta (22/12/2026): visões Notas | Tarefas | Agenda, assistente do dia, seleção, pastas, desfazer/refazer,
// Organizar e versões anteriores. Uso: node t-notas-pro.mjs
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
initializeApp({ projectId: "demo-hf" }); const itens = getFirestore().collection(`notas/${U.ana}/itens`);
for (const d of (await itens.get()).docs) await d.ref.delete(); // sobras de outra rodada
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const A = await navegador({ mobile: true });
const p = await entrar(A.ctx, "ana", "notas.html"); p.setDefaultTimeout(12000);
const erros = []; p.on("pageerror", (e) => erros.push(e.message));
await p.waitForSelector("#ntGrade .nt-card, #ntGrade .nt-vazio b", { timeout: 20000 }); await p.waitForTimeout(1500);
const foto = (n) => p.screenshot({ path: `saida/fv/notas-${n}.png` });
// dados: só no aparelho, com datas relativas a hoje
const M = Date.now().toString(36); // ids novos a cada rodada (a conta guarda os das outras)
await p.evaluate((m) => {
  const k = Object.keys(localStorage).find((x) => /^hf-notas-[^-]+$/.test(x)) || "hf-notas-" + window.firebaseAuth.currentUser.uid;
  const iso = (n) => { const d = new Date(); d.setDate(d.getDate() + n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; }, dm = (n) => iso(n).split("-").slice(1).reverse().join("/");
  const b = { cor: "", pasta: "", fixada: false, arquivada: false, lixeira: 0, prazo: "", criadoEm: Date.now() - 864e5 }, e = Date.now() - 1000;
  localStorage.setItem(k, JSON.stringify({ pastas: ["Pessoal", "Trabalho"], ordem: "em", notas: [
    { ...b, id: "tq1" + m, titulo: "Obra do Bruno", texto: `[ ] Comprar tinta\n[ ] Pagar o frete ${dm(-1)}\n[x] Medir a parede\n[ ] Chamar ajudante ${dm(4)}`, prazo: iso(0), pasta: "Trabalho", em: e },
    { ...b, id: "tq2" + m, titulo: "Mercado", texto: "arroz\nfeijão\ncafé\narroz", em: e - 10, cor: "verde" },
    { ...b, id: "tq3" + m, titulo: "Aniversário da mãe", texto: "Bolo de cenoura", prazo: iso(2), em: e - 20 } ] }));
}, M); await p.reload(); await p.waitForSelector(".nt-card"); await p.waitForTimeout(1500);
ok(/para hoje/.test(await p.locator("#ntPainel").innerText()) && /1 atrasada/.test(await p.locator("#ntPainel").innerText()) && await p.locator("#ntPainel .nt-tl").count() === 2, "assistente: hoje e atrasadas, com as tarefas ali");
await foto("inicio");
// tarefas
await p.locator(".nt-visoes [data-visao=tarefas]").tap(); await p.waitForTimeout(300);
const sec = await p.locator(".nt-tg .nt-secao").allInnerTexts();
ok(sec.length === 3 && /Atrasadas 1/.test(sec[0]) && /Hoje 1/.test(sec[1]) && /7 dias 1/.test(sec[2]), "Tarefas: todas as notas juntas, separadas pelo dia (" + sec.join(" | ") + ")");
await foto("tarefas");
await p.locator(".nt-tl", { hasText: "Pagar o frete" }).locator("input").tap(); await p.waitForTimeout(1100);
ok(!/Atrasadas/.test(await p.locator("#ntGrade").innerText()) && /Mostrar 2 concluídas/.test(await p.locator("#ntGrade").innerText()), "marcar tira da lista e conta nas concluídas");
await p.locator("#ntRapida").fill("1/2 kg de carne\nPlantão 24/7"); await p.locator("#ntRapidaEnviar").tap(); await p.waitForTimeout(500);
ok(await p.locator(".nt-tl", { hasText: "Minhas tarefas" }).count() === 2, "escrever em Tarefas cria tarefas em “Minhas tarefas”");
ok(await p.locator(".nt-tg", { hasText: "Sem data" }).locator(".nt-tl").count() === 2, "“1/2 kg” e “24/7” não viram data");
// agenda
await p.locator(".nt-visoes [data-visao=agenda]").tap(); await p.waitForTimeout(300);
ok(await p.locator(".nt-cal-g button.hoje.tem, .nt-cal-g button.hoje.on").count() === 1 && await p.locator(".nt-tl", { hasText: "Comprar tinta" }).count() === 1, "Agenda: hoje marcado e com o que vence");
const amanha = await p.evaluate(() => { const d = new Date(); d.setDate(d.getDate() + 1); return [`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, d.getMonth() !== new Date().getMonth()]; });
if (amanha[1]) await p.locator("[data-m='1']").tap(); await p.locator(`[data-dia="${amanha[0]}"]`).tap(); await p.locator("#ntNova").tap(); await p.locator(".nt-op", { hasText: "Nota completa" }).tap(); await p.locator("#edTitulo").fill("Reunião com a contadora"); await p.waitForTimeout(700); await p.locator(".nt-ed [data-fechar]").tap(); await p.waitForTimeout(500);
ok(await p.locator("#ntGrade .nt-card", { hasText: "Reunião com a contadora" }).count() === 1 && /Amanhã/.test(await p.locator("#ntGrade .nt-card", { hasText: "Reunião" }).innerText()), "escrever num dia da Agenda já põe o prazo dele");
await foto("agenda");
// editor
await p.locator(".nt-visoes [data-visao=notas]").tap(); await p.locator(`.nt-card[data-id="tq2${M}"]`).tap(); await p.waitForSelector(".nt-ed");
const org = async (n) => { await p.locator("[data-t=organizar]").tap(); await p.locator(".nt-op", { hasText: n }).tap(); await p.waitForTimeout(250); }, tx = () => p.locator("#edTexto").inputValue();
await org("Tirar linhas repetidas"); ok(await tx() === "arroz\nfeijão\ncafé", "Organizar: tira repetidas");
await org("Ordem alfabética"); ok(await tx() === "arroz\ncafé\nfeijão", "Organizar: ordem alfabética");
await org("Transformar em tarefas"); ok(await tx() === "[ ] arroz\n[ ] café\n[ ] feijão", "Organizar: linhas viram tarefas");
await foto("editor");
await p.locator("#edDesfazer").tap(); await p.locator("#edDesfazer").tap(); ok(await tx() === "arroz\nfeijão\ncafé", "desfazer volta passo a passo");
await p.locator("#edRefazer").tap(); ok(await tx() === "arroz\ncafé\nfeijão", "refazer");
await p.locator("#edMais").tap(); await p.locator(".nt-op", { hasText: "Versões anteriores" }).tap(); await p.locator(".nt-op").first().tap(); await p.waitForTimeout(300);
ok(await tx() === "arroz\nfeijão\ncafé\narroz", "versão anterior volta");
await p.locator(".nt-ed [data-fechar]").first().tap(); await p.waitForTimeout(500);
// seleção
await p.locator(`.nt-card[data-id="tq3${M}"]`).evaluate((e) => e.scrollIntoView({ block: "center" })); await p.waitForTimeout(400);
const b = await p.locator(`.nt-card[data-id="tq3${M}"] h3`).boundingBox(), cx = await A.ctx.newCDPSession(p);
await cx.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: b.x + 10, y: b.y + 8 }] }); await p.waitForTimeout(650); await cx.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] }); await p.waitForTimeout(300);
ok(await p.locator("#ntSel").isVisible() && !(await p.locator(".nt-ed").count()) && await p.locator("#ntSel b").innerText() === "1", "segurar uma nota começa a seleção (sem abrir)");
await p.locator(`.nt-card[data-id="tq2${M}"]`).tap(); ok(await p.locator("#ntSel b").innerText() === "2", "tocar marca outra"); await foto("selecao");
await p.locator("[data-s=pasta]").tap(); await p.locator(".nt-op", { hasText: "Pessoal" }).tap(); await p.waitForTimeout(400);
ok(await p.locator(".nt-card .nt-pasta", { hasText: "Pessoal" }).count() === 2 && !(await p.locator("#ntSel").count()), "mover várias de uma vez");
await p.locator(".nt-snack button").tap(); await p.waitForTimeout(300); ok(await p.locator(".nt-card .nt-pasta", { hasText: "Pessoal" }).count() === 0, "desfazer a mudança de várias");
await p.locator("#ntMenu").tap(); await p.locator(".nt-op", { hasText: "Selecionar" }).tap(); await p.locator(`.nt-card[data-id="tq2${M}"]`).tap(); await p.waitForTimeout(400); await p.evaluate(() => history.back()); await p.waitForTimeout(600);
ok(!(await p.locator("#ntSel").count()) && /notas\.html/.test(p.url()), "voltar do celular sai da seleção");
await p.locator("#ntMenu").tap(); await p.locator(".nt-op", { hasText: "Ver em grade" }).tap(); await p.waitForTimeout(300); ok(!(await p.locator(".em-lista").count()), "ver em grade"); await p.locator("#ntMenu").tap(); await p.locator(".nt-op", { hasText: "Ver em lista" }).tap(); await p.waitForTimeout(300); ok(await p.locator(".em-lista .nt-card").count() >= 4, "ver em lista"); await foto("lista");
await p.locator("#ntMenu").tap(); await p.locator(".nt-op", { hasText: "Pastas" }).tap(); await p.locator(".nt-op", { hasText: "Trabalho" }).tap(); await p.locator(".nt-op", { hasText: "Renomear" }).tap(); await p.locator(".nt-campo").fill("Obras"); await p.locator(".nt-pri").tap(); await p.waitForTimeout(400);
ok(await p.locator(`.nt-card[data-id="tq1${M}"] .nt-pasta`).textContent() === "Obras", "renomear a pasta leva as notas junto");
ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "sem rolagem para o lado"); ok(!erros.length, "sem erros" + erros.join(" | "));
await A.browser.close();
