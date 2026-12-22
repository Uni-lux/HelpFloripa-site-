// Varredura dos envios do chat e das Configurações (22/12/2026): valor com ponto no Pix, CPF × celular, copiar sem a
// área de transferência, GPS que sobrava, avaliação repetida, negócio fora do ar, sem internet, Arquivadas pela aba Chamadas.
// Uso: node seed.mjs && node t-chat-envios.mjs [1|2|3|4|5]
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp, FieldValue } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U, BASE } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
process.on("uncaughtException", (e) => { console.log("  ✘", String(e.message).split("\n")[0]); process.exit(1); });
const db = getFirestore(initializeApp({ projectId: "demo-hf" })), P = process.argv[2] || "12345", erros = [];
const conv = [U.ana, U.bruno].sort().join("_");
const esperar = async (fn, t = 9000) => { const t0 = Date.now(); while (Date.now() - t0 < t) { if (await Promise.resolve(fn()).catch(() => false)) return true; await new Promise((r) => setTimeout(r, 150)); } return false; };
const cartoes = async (tipo) => (await db.collection(`conversas/${conv}/mensagens`).orderBy("criadoEm", "desc").limit(12).get()).docs.map((d) => d.data()).filter((m) => m.cartao?.tipo === tipo);
const abrir = async (quem, antes) => {
  const N = await navegador({ mobile: true }); if (antes) await antes(N.ctx);
  const p = await entrar(N.ctx, quem, `mensagens.html?conversa=${conv}`); p.setDefaultTimeout(8000);
  p.on("pageerror", (e) => erros.push(e.message));
  await p.waitForSelector("#btnAnexar", { timeout: 20000 }); await p.waitForFunction(() => document.getElementById("carregandoApp")?.hidden); await p.waitForTimeout(1500);
  return { N, p };
};
const anexar = async (p, rot) => { await p.click("#btnAnexar"); await p.waitForTimeout(700); await p.locator(".ax-op", { hasText: rot }).first().click(); };

// ---------- valores e chaves (sem navegador) ----------
{
  const { valorBR } = await import("../valor-br.js").catch(() => ({ valorBR: () => null }));
  const casos = [["50.00", 50], ["50,00", 50], ["1.234,56", 1234.56], ["1.500", 1500], ["1234.5", 1234.5], ["R$ 80", 80], ["1,234.50", 1234.5], ["12.345.678", 12345678], ["", NaN], ["abc", NaN], ["-5", NaN], ["1.2.3", NaN]];
  const ruins = casos.filter(([t, v]) => !Object.is(valorBR(t), v)).map(([t]) => t + "=" + valorBR(t));
  ok(!ruins.length, "valores em reais com ponto ou vírgula " + ruins);
  const { tipoChavePix } = await import("../pix.js");
  const t = (s) => tipoChavePix(s)?.tipo || null;
  ok(tipoChavePix("12.ABC.345/01DE-35")?.chave === "12ABC34501DE35" && t("12.ABC.345/01DE-36") === null && t("61.935.934/0001-00") === "CNPJ", "CNPJ com letras (formato novo) e o de números");
  ok(t("52998224725") === "CPF" && t("529.982.247-25") === "CPF", "CPF continua CPF");
  ok(t("11944477735") === null || t("11944477735") === "Celular", "11 números que não são CPF: celular");
  const cpf = (b) => { for (const n of [9, 10]) { let s = 0; for (let i = 0; i < n; i++) s += b[i] * (n + 1 - i); b += ((s * 10) % 11) % 10; } return b; };
  const c9 = cpf("489991234");
  ok(t(c9) === "CPF" && tipoChavePix(c9).outra?.tipo === "Celular" && t("(48) 99991-" + "2345") === "Celular", `CPF com 9 no 3º número (${c9}) é CPF, não celular`);
  ok(t("07997370077") === null, "DDD com zero não é celular");
  ok(t("48999991111") === "Celular" && t("(48) 99999-1111") === "Celular" && t("+5548999991111") === "Celular", "celular continua celular");
  ok(t("529.982.247-26") === null && t("61.935.934/0001-01") === null, "CPF e CNPJ com número errado são recusados");
}
// ---------- 1) Pix, copiar, sem internet ----------
if (P.includes("1")) {
  const { N, p } = await abrir("bruno", (c) => c.addInitScript(() => { Object.defineProperty(navigator, "clipboard", { value: { writeText: async () => { throw new Error("bloqueado"); } } }); window.__copiado = ""; const o = document.execCommand.bind(document); document.execCommand = (c) => { if (c === "copy") { window.__copiado = document.activeElement?.value || ""; return true; } return o(c); }; }));
  await db.doc(`usuarios/${U.bruno}`).update({ pix: { chave: "bruno@exemplo.com", nome: "Bruno Reparos", cidade: "" } });
  await anexar(p, "Pix"); await p.waitForSelector(".px-valor");
  const c = p.locator(".px-campo input");
  await c.nth(0).fill("50.00"); await p.waitForTimeout(200);
  ok(/R\$\s50,00/.test(await p.textContent(".px-valor .px-tipo")), "50.00 é R$ 50,00 (era R$ 5.000,00)");
  await c.nth(0).fill("5o"); const n0 = (await cartoes("pix")).length;
  await p.locator(".pv-btn.pri", { hasText: "Enviar cartão de Pix" }).click(); await p.waitForTimeout(1200);
  ok(await p.locator(".px-campo").count() > 0 && (await cartoes("pix")).length === n0, "valor que não é número: não envia como 'a combinar'");
  await c.nth(0).fill("50.00");
  await N.ctx.setOffline(true);
  await p.locator(".pv-btn.pri", { hasText: "Enviar cartão de Pix" }).click();
  ok(await esperar(async () => (await p.locator(".px-campo").count()) === 0, 7000), "sem internet: a janela fecha e o cartão espera na conversa");
  ok(await esperar(async () => (await p.locator(".pix-msg").count()) > 0), "o cartão já aparece na conversa");
  await N.ctx.setOffline(false);
  ok(await esperar(async () => (await cartoes("pix"))[0]?.cartao.valor === 50, 30000), "a internet voltou: chegou uma vez, com R$ 50");
  await p.locator(".pix-msg").last().locator("button", { hasText: "Copiar chave" }).click(); await p.waitForTimeout(300);
  ok((await p.evaluate(() => window.__copiado)) === "bruno@exemplo.com", "copiar funciona mesmo com a área de transferência bloqueada");
  // Cartões montados de propósito: um no polo (a conta do mapa dava infinito e a página travava) e um sem sentido.
  const col = db.collection(`conversas/${conv}/mensagens`);
  await col.add({ remetenteId: U.ana, texto: "", tipoArquivo: "cartao", cartao: { tipo: "local", lat: -90, lng: 0 }, criadoEm: Timestamp.now() });
  await col.add({ remetenteId: U.ana, texto: "", tipoArquivo: "cartao", cartao: { tipo: "servicos", solicitacao: { itens: 5, obs: { a: 1 }, fotos: "x" }, titulo: "Estranho" }, criadoEm: Timestamp.now() });
  await col.add({ remetenteId: U.ana, texto: "depois do estranho", criadoEm: Timestamp.now() });
  ok(await esperar(() => Promise.race([p.locator(".bolha", { hasText: "depois do estranho" }).count().then((n) => n > 0), new Promise((r) => setTimeout(() => r(false), 3000))]), 10000), "cartão estranho não trava nem derruba a conversa");
  await Promise.race([N.browser.close(), new Promise((r) => setTimeout(r, 4000))]);
}
// ---------- 2) Localização ----------
if (P.includes("2")) {
  const { N, p } = await abrir("ana", (c) => c.addInitScript(() => { window.__gps = new Set(); let n = 0; const g = { watchPosition: () => { window.__gps.add(++n); return n; }, clearWatch: (i) => window.__gps.delete(i), getCurrentPosition: (f) => f({ coords: { latitude: -27.6, longitude: -48.5, accuracy: 9 } }) }; Object.defineProperty(navigator, "geolocation", { value: g }); }));
  await N.ctx.route(/leaflet|mapa-vivo\.js/, async (r) => { await new Promise((x) => setTimeout(x, 2500)); r.continue(); });
  await anexar(p, "Localização"); await p.waitForSelector(".lv-tela"); await p.locator('.lv-tela [aria-label="Voltar"]').click();
  await p.waitForTimeout(4500);
  ok(await p.evaluate(() => window.__gps.size) === 0, "fechou antes de o mapa carregar: o GPS não fica ligado");
  await N.browser.close();
}
// ---------- 3) Avaliação e cartão de negócio ----------
if (P.includes("3")) {
  const neg = db.doc(`negocios/${U.bruno}_servicos`), antes = (await neg.get()).data();
  const antigas = await db.collection(`conversas/${conv}/mensagens`).where("tipoArquivo", "==", "avaliacao").get(); for (const d of antigas.docs) await d.ref.delete();
  const { N, p } = await abrir("bruno");
  const pedir = async () => { await p.click("#btnMenuConversa"); await p.waitForTimeout(300); await p.locator(".pv-gaveta .op-lin", { hasText: "Pedir avaliação" }).click(); await p.waitForTimeout(1200); const m = p.locator(".pv-gaveta .op-lin", { hasText: "Freelances" }); if (await m.count() && await m.first().isVisible()) await m.first().click(); await p.waitForTimeout(1500); };
  const total = async () => (await db.collection(`conversas/${conv}/mensagens`).where("tipoArquivo", "==", "avaliacao").get()).size;
  await pedir(); const um = await total(); await pedir();
  ok(um === 1 && await total() === 1, `pedir avaliação de novo não manda outra igual (${um} → ${await total()})`);
  await neg.update({ ocultoAte: Timestamp.fromMillis(Date.now() + 864e5), ocultoPelaEquipe: true });
  await p.reload(); await p.waitForFunction(() => document.getElementById("carregandoApp")?.hidden); await p.waitForTimeout(2000);
  await p.click("#btnAnexar"); await p.waitForTimeout(1800);
  ok(await p.locator(".ax-op", { hasText: antes.nome }).count() === 0, "negócio fora do ar não aparece para mandar");
  await neg.set(antes);
  ok(await p.locator(".ax-op", { hasText: "Fazer pedido" }).count() === 0, "quem não tem negócio: sem 'Fazer pedido' (abria uma janela vazia)");
  await N.browser.close();
  const A = await abrir("ana"); await A.p.click("#btnAnexar");
  ok(await esperar(async () => (await A.p.locator(".ax-op", { hasText: "Fazer pedido" }).count()) === 1), "conversando com um negócio: 'Fazer pedido' aparece");
  await A.p.goBack(); await A.p.waitForTimeout(400); await A.p.click("#btnMenuConversa"); await A.p.waitForTimeout(300);
  ok(await A.p.locator(".pv-gaveta .op-lin", { hasText: "Pedir avaliação" }).count() === 0, "sem negócio: 'Pedir avaliação' não aparece");
  await A.N.browser.close();
}
// ---------- 4) Configurações ----------
if (P.includes("4")) {
  await db.doc(`conversas/${conv}`).set({ arquivadaPara: { [U.ana]: Timestamp.now() } }, { merge: true });
  const N = await navegador({ mobile: true });
  await N.ctx.addInitScript(() => { try { if (!localStorage.getItem("_x")) { localStorage.setItem("_x", "1"); localStorage.setItem("hf-chat-respostas", JSON.stringify(["Já te respondo"])); } } catch {} });
  const p = await entrar(N.ctx, "ana", "mensagens.html"); p.setDefaultTimeout(8000); p.on("pageerror", (e) => erros.push(e.message));
  await p.waitForFunction(() => document.getElementById("carregandoApp")?.hidden, null, { timeout: 20000 }); await p.waitForTimeout(1500);
  await p.locator(".modos [data-modo=chamadas]").click(); await p.waitForTimeout(800);
  await p.click("#btnConfig"); await p.waitForTimeout(500); await p.locator('[data-ir-filtro="arquivadas"]').click(); await p.waitForTimeout(1200);
  ok(await p.locator("#listaConversas .conv-item").count() >= 1 && await p.evaluate(() => !document.body.classList.contains("modo-chamadas")), "pela aba Chamadas: Arquivadas mostra as conversas");
  await db.doc(`conversas/${conv}`).set({ arquivadaPara: { [U.ana]: FieldValue.delete() } }, { merge: true });
  // Suporte aberto pelas Configurações: voltar devolve para elas
  await p.click("#btnConfig"); await p.waitForTimeout(500); await p.locator("#painelConfig [data-suporte]").click(); await p.waitForTimeout(1500);
  ok(await p.evaluate(() => document.getElementById("painelSuporte").classList.contains("aberto")), "Ajuda e suporte abre");
  await p.evaluate(() => { history.back(); }); await p.waitForTimeout(700);
  ok(await p.evaluate(() => document.getElementById("painelConfig").classList.contains("aberto") && !document.getElementById("painelSuporte").classList.contains("aberto") && !document.getElementById("cfgInicio").hidden), "voltar do Suporte cai nas Configurações");
  // Restaurar padrões não mexe na privacidade
  const chave = (k) => p.evaluate((k) => JSON.parse(localStorage.getItem("hf-chat-config") || "{}")[k], k);
  await p.locator('[data-cfg-pag="privacidade"]').click(); await p.locator('label:has([data-cfg-bool="mostrarDigitando"])').click();
  await p.locator("#painelConfig [data-fechar-painel]").click(); await p.waitForTimeout(250);
  await p.locator('[data-cfg-pag="notificacoes"]').click(); await p.locator('label:has([data-cfg-bool="previaNotificacao"])').click();
  await p.locator("#painelConfig [data-fechar-painel]").click(); await p.waitForTimeout(250);
  await p.locator('[data-cfg-pag="aparencia"]').click(); await p.locator('[data-cfg="fonte"] [data-valor="grande"]').click();
  await p.click("#btnRestaurar"); await p.waitForTimeout(400); await p.locator(".hf-confirma-fundo button", { hasText: "Restaurar" }).click(); await p.waitForTimeout(600);
  ok(await chave("fonte") === "media" && await chave("mostrarDigitando") === false && await chave("previaNotificacao") === false, "restaurar volta a aparência e não liga de novo o que estava escondido");
  // Respostas rápidas por conta
  ok(await p.evaluate((u) => JSON.parse(localStorage.getItem("hf-chat-respostas-" + u) || "[]")[0], U.ana) === "Já te respondo" && await p.evaluate(() => localStorage.getItem("hf-chat-respostas")) === null, "respostas rápidas ficam na conta de quem escreveu");
  await N.browser.close();
}
// ---------- 5) Notas do cliente, atendimento e mapa ----------
if (P.includes("5")) {
  const ref = db.doc(`notas_clientes/${U.bruno}_${U.ana}`); await ref.delete();
  const { N, p } = await abrir("bruno");
  await ref.set({ donoId: U.bruno, clienteId: U.ana, etiquetas: ["VIP"], nota: "escrita no computador", atualizadoEm: Timestamp.now() });
  await p.click("#btnMenuConversa"); await p.waitForTimeout(300); await p.locator(".pv-gaveta .op-lin", { hasText: "Notas do cliente" }).click(); await p.waitForTimeout(1500);
  ok(await p.inputValue("#notasTexto") === "escrita no computador", "notas do cliente: mostra a versão de agora (antes abria vazio e salvar apagava a outra)");
  await p.goBack(); await p.waitForTimeout(500);
  // Atendimento: muda, fecha e reabre em seguida
  await p.goto(BASE.replace(/\/$/, "") + "/mensagens.html"); await p.waitForFunction(() => document.getElementById("carregandoApp")?.hidden); await p.waitForTimeout(1500);
  const abreAt = async () => { await p.click("#btnConfig"); await p.waitForSelector("#cfgIrAtend:not([hidden])"); await p.click("#cfgIrAtend"); };
  await abreAt(); await p.waitForFunction(() => !document.getElementById("secaoAtend").classList.contains("carregando")); await p.waitForTimeout(300);
  await p.evaluate(() => { const m = document.getElementById("atendAusente"); if (!m.checked) m.click(); const t = document.getElementById("atendMensagem"); t.value = "Recado novo " + "x"; t.dispatchEvent(new Event("input", { bubbles: true })); document.querySelectorAll(".painel.aberto").forEach((x) => x.classList.remove("aberto")); document.getElementById("btnConfig").click(); });
  ok(await esperar(async () => (await db.doc(`perfis_publicos/${U.bruno}`).get()).data().atendimento?.mensagem === "Recado novo x", 12000), "atendimento: mudar, fechar e reabrir logo não perde a mudança");
  ok(await p.inputValue("#atendMensagem") === "Recado novo x", "a tela continua com o recado novo");
  // Coordenada absurda (link montado de propósito) não trava a página
  const r = await Promise.race([p.evaluate(async () => { const src = await (await fetch("feed.js")).text(); const m = await import("./" + src.match(/stories\.js\?v=\d+/)[0]); return m.mapaDoLugar(-27, 1e300).childElementCount; }).then((n) => n > 0, (e) => String(e)), new Promise((x) => setTimeout(() => x("travou"), 8000))]);
  ok(r === true, "mapa com longitude absurda não trava: " + r);
  await Promise.race([N.browser.close(), new Promise((x) => setTimeout(x, 4000))]);
}
ok(!erros.length, "sem erros na página " + erros.slice(0, 3));
process.exit(process.exitCode || 0);
