// Arquivos nas conversas e nas Notas, pela tela (22/12/2026). Uso: FUNCOES=1 ./emulador.sh + node servidor-csp.mjs → seed.mjs →
//   node trocar-regras.mjs main → node t-arquivos-tela.mjs [chat|notas|semrede|compartilhar|painel|antigas] (as 4 primeiras podem rodar juntas; antigas troca as regras: sozinha)
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { navegador, entrar, garantirImagem, USUARIOS as U, BASE } from "./nav.mjs";
import { readFileSync } from "node:fs";
import { initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { pdf, office } from "./docs-teste.mjs";
const db = getFirestore(initializeApp({ projectId: "demo-hf" }, "tela"));
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const conv = [U.ana, U.bruno].sort().join("_");
const arq = (name, buffer, mimeType = "application/pdf") => ({ name, buffer: Buffer.from(buffer), mimeType });
// O link é o de verdade do Storage; no teste ele cai no emulador.
async function abrir(quem, pagina, op = {}) {
  const { browser, ctx } = await navegador({ mobile: true, camera: true, ...op });
  await ctx.route("https://firebasestorage.googleapis.com/**", async (r) => { try { const x = await fetch(r.request().url().replace("https://firebasestorage.googleapis.com", "http://127.0.0.1:9199")); await r.fulfill({ status: x.status, headers: { "content-type": x.headers.get("content-type") || "", "access-control-allow-origin": "*", ...(x.headers.get("content-disposition") ? { "content-disposition": x.headers.get("content-disposition") } : {}) }, body: Buffer.from(await x.arrayBuffer()) }); } catch { await r.abort().catch(() => {}); } });
  if (op.antes) await op.antes(ctx);
  const p = await entrar(ctx, quem, pagina); p.erros = []; p.on("pageerror", (e) => p.erros.push(e.message));
  return { browser, ctx, p };
}
const semErro = (p, t) => ok(!p.erros.length, `${t}: sem erro na página ${p.erros.join(" | ")}`);
const aviso = (p, re) => p.waitForFunction((s) => [...document.querySelectorAll(".toast, .hf-envio, .msg-visto.erro")].some((e) => new RegExp(s, "i").test(e.textContent)), re.source, { timeout: 25000 }).then(() => true, () => false);
const zerar = () => db.doc(`servidor_limites/${U.ana}`).set({ arqN: 0, arqMb: 0, arqRuins: 0 }, { merge: true });

const chat = async () => {
  console.log("Conversa"); await zerar();
  await db.doc(`conversas/${conv}`).set({ participantes: [U.ana, U.bruno].sort(), ultimaMensagem: "oi", ultimaMensagemRemetenteId: U.bruno, atualizadoEm: new Date() }, { merge: true });
  const { browser, p } = await abrir("ana", `mensagens.html?conversa=${conv}`);
  await p.waitForSelector("#btnAnexar", { timeout: 20000 }); await p.waitForTimeout(800);
  await p.locator("#btnAnexar").click(); await p.waitForSelector(".pv-gaveta .ax-op");
  ok(await p.locator(".ax-op", { hasText: "Arquivo" }).count() === 1, "Anexar tem Arquivo"); await p.waitForTimeout(400);
  await p.screenshot({ path: "saida/arq-1-anexar.png" });
  const [esc] = await Promise.all([p.waitForEvent("filechooser"), p.locator(".ax-op", { hasText: "Arquivo" }).click()]);
  await esc.setFiles(arq("Contrato de serviço.pdf", pdf()));
  await p.waitForSelector("#barraAnexo:not([hidden])"); ok(/Contrato de serviço\.pdf · 1 KB/.test(await p.locator("#anexoNome").textContent()), "mostra o que vai antes de enviar");
  await p.locator("#texto").fill("Segue o contrato"); await p.locator("#btnEnviar").click();
  await p.waitForSelector(".linha-msg.minha .hf-doc", { timeout: 25000 });
  ok(/Contrato de serviço\.pdf/.test(await p.locator(".minha .hf-doc").last().textContent()) && /PDF · 1 KB/.test(await p.locator(".minha .hf-doc small").last().textContent()), "chega na conversa com nome, tipo e tamanho");
  await p.waitForTimeout(600); await p.screenshot({ path: "saida/arq-2-chat.png" });
  await p.waitForFunction(() => [...document.querySelectorAll(".msg-visto")].some((e) => /Enviada|Visto/.test(e.textContent)), null, { timeout: 12000 }).catch(() => {});
  const m = (await db.collection(`conversas/${conv}/mensagens`).where("tipoArquivo", "==", "arquivo").get()).docs.at(-1);
  ok(m && (await db.doc(`documentos/${m.id}`).get()).exists, "a mensagem usa o id do arquivo examinado");
  // recusas
  const manda = async (a) => { await p.locator("#inputDocumento").setInputFiles(a); };
  await manda(arq("virus.exe", "MZ", "application/x-msdownload")); ok(await aviso(p, /não é aceito/), "programa: avisa na hora");
  await manda(arq("fotos.zip", "PK", "application/zip")); ok(await aviso(p, /compactados/), "ZIP: explica");
  await manda(arq("boleto.pdf", "MZ falso")); ok(await aviso(p, /não é um PDF de verdade/), "falso PDF: avisa na hora");
  await manda(arq("ruim.pdf", pdf({ extra: "/OpenAction<</S/JavaScript/JS(x)>>" }))); await p.waitForSelector("#barraAnexo:not([hidden])"); await p.locator("#btnEnviar").click();
  ok(await aviso(p, /programa \(JavaScript\) dentro/), "PDF com programa: o servidor recusa e a tela diz por quê");
  await p.waitForTimeout(300); await p.screenshot({ path: "saida/arq-3-recusado.png" });
  const ruins = async () => (await db.doc(`servidor_limites/${U.ana}`).get()).get("arqRuins"), antes = await ruins();
  await p.locator(".msg-visto.erro").click(); await p.waitForTimeout(700); ok(await ruins() === antes && await p.locator(".doc-saindo").count() === 0, "um recusado não oferece tentar de novo: tocar descarta, sem gastar as tentativas");
  semErro(p, "quem envia"); await browser.close();
  // quem recebe
  const b = await abrir("bruno", `mensagens.html?conversa=${conv}`), q = b.p;
  await q.waitForSelector(".linha-msg.outra .hf-doc", { timeout: 20000 });
  await q.locator(".outra .hf-doc").last().click(); await q.waitForSelector(".hf-confirma-fundo"); await q.waitForTimeout(300); await q.screenshot({ path: "saida/arq-4-recebe.png" });
  const [baixou] = await Promise.all([q.waitForEvent("download", { timeout: 15000 }), q.locator(".hf-confirma-fundo button", { hasText: "Baixar" }).click()]);
  console.log("   ", baixou.suggestedFilename(), readFileSync(await baixou.path()).length, pdf().length); ok(baixou.suggestedFilename() === "Contrato de serviço.pdf" && Buffer.compare(readFileSync(await baixou.path()), pdf()) === 0, "quem recebe confirma e baixa igual, com o nome certo");
  await q.waitForTimeout(500); const [de2] = await Promise.all([q.waitForEvent("download", { timeout: 15000 }), q.locator(".outra .hf-doc").last().click()]); ok(!!de2, "da segunda vez baixa direto");
  // mensagem forjada (gravada por fora das regras): não abre
  await db.collection(`conversas/${conv}/mensagens`).doc("forjadaArq01").set({ remetenteId: U.ana, texto: "", tipoArquivo: "arquivo", nomeArquivo: "x.pdf", arquivoUrl: "https://firebasestorage.googleapis.com/v0/b/outro/o/virus?alt=media&token=1", criadoEm: new Date() });
  await q.waitForSelector(".doc-ruim", { timeout: 15000 }); ok(true, "arquivo sem conferência aparece bloqueado");
  // guardar nas Notas
  await q.locator(".outra .bolha.doc-msg").first().hover().catch(() => {}); await q.locator(".outra .bolha.doc-msg .btn-opcoes").first().evaluate((e) => e.click());
  await q.locator("#menuMsg button", { hasText: "Guardar nas Notas" }).click(); ok(await aviso(q, /Guardado nas Notas/), "guardar nas Notas");
  await q.goto(BASE + "notas.html"); await q.waitForSelector(".nt-card", { timeout: 20000 });
  ok(await q.waitForFunction((k) => { const n = JSON.parse(localStorage.getItem(k)).notas[0]; return n.anexos?.[0]?.url && n.texto === "Segue o contrato"; }, `hf-notas-${U.bruno}`, { timeout: 20000 }).then(() => true, () => false), "a nota fica com o texto e uma cópia própria do arquivo");
  semErro(q, "quem recebe"); await b.browser.close();
  await db.doc(`conversas/${conv}/mensagens/forjadaArq01`).delete();
  // solicitação ainda não aceita
  await db.doc(`conversas/${conv}`).set({ pedido: { de: U.ana, status: "pendente", em: new Date() } }, { merge: true });
  const c = await abrir("ana", `mensagens.html?conversa=${conv}`); await c.p.waitForSelector("#btnAnexar"); await c.p.waitForTimeout(1500); await c.p.locator("#btnAnexar").click(); await c.p.locator(".ax-op", { hasText: "Arquivo" }).click();
  ok(await aviso(c.p, /quando a pessoa aceitar/), "solicitação não aceita: explica"); await c.browser.close();
  const { FieldValue } = await import("firebase-admin/firestore"); await db.doc(`conversas/${conv}`).update({ pedido: FieldValue.delete() });
};

const K = `hf-notas-${U.edu}`;
const escolher = async (p, oq, l) => { await p.locator('.nt-ed-barra [data-t="anexar"]').click(); const [e] = await Promise.all([p.waitForEvent("filechooser"), p.locator(".nt-op", { hasText: oq }).click()]); await e.setFiles(l); };
const notas = async () => {
  console.log("Notas");
  for (const d of (await db.collection(`notas/${U.edu}/itens`).get()).docs) await d.ref.delete();
  const { browser, ctx, p } = await abrir("edu", "notas.html");
  await p.waitForSelector("#ntNova", { timeout: 20000 }); await p.waitForTimeout(1200);
  await p.locator("#ntNova").click(); const [e] = await Promise.all([p.waitForEvent("filechooser"), p.locator(".nt-op", { hasText: "Da galeria" }).click()]);
  await e.setFiles([garantirImagem("saida/nt-a.png", 1400, 900), garantirImagem("saida/nt-b.png", 700, 900)]);
  await p.waitForFunction((k) => JSON.parse(localStorage.getItem(k) || "{}").notas?.[0]?.anexos?.filter((a) => a.url).length === 2, K, { timeout: 25000 });
  ok(true, "foto pelo botão +: vira nota nova e sobe");
  await p.locator("#edTitulo").fill("Obra da cozinha");
  await escolher(p, "PDF, Word", [arq("Orçamento.docx", office("docx"), "application/vnd.openxmlformats-officedocument.wordprocessingml.document")]);
  await p.waitForSelector(".nt-an .hf-doc:not(:disabled)", { timeout: 20000 }); ok(true, "Word anexado e conferido");
  await escolher(p, "PDF, Word", [arq("x.docm", "PK", "application/x")]); ok(await aviso(p, /macros não são aceitos/), "arquivo com macro: explica");
  await escolher(p, "PDF, Word", [arq("v.mp4", "xx", "video/mp4")]); ok(await aviso(p, /Vídeos ainda não/), "vídeo: explica");
  // áudio
  await p.locator('.nt-ed-barra [data-t="anexar"]').click(); await p.locator(".nt-op", { hasText: "Gravar áudio" }).click(); await p.waitForSelector(".nt-grava");
  await p.waitForTimeout(1600); await p.locator('[data-g="pausa"]').click(); await p.waitForTimeout(900); const t1 = await p.locator(".nt-g-tempo").textContent(); await p.waitForTimeout(1200);
  ok(t1 === await p.locator(".nt-g-tempo").textContent() && t1 !== "0:00", "gravador pausa"); await p.screenshot({ path: "saida/arq-5-gravador.png" });
  await p.locator('[data-g="pausa"]').click(); await p.waitForTimeout(700); await p.locator('[data-g="ok"]').click();
  await p.waitForFunction((k) => JSON.parse(localStorage.getItem(k)).notas[0].anexos.some((a) => a.tipo === "audio" && a.url && a.dur >= 1), K, { timeout: 25000 }); ok(true, "áudio gravado e guardado");
  await p.locator('.nt-ed-barra [data-t="anexar"]').click(); await p.locator(".nt-op", { hasText: "Gravar áudio" }).click(); await p.waitForSelector(".nt-grava"); await p.waitForTimeout(500); await p.goBack(); await p.waitForTimeout(600);
  ok(await p.locator(".nt-grava").count() === 0 && await p.locator(".nt-ed").count() === 1 && await p.locator(".nt-an-audio").count() === 1, "voltar do celular descarta a gravação que mal começou e continua na nota");
  // comentários
  await p.locator('.nt-ed-barra [data-t="comentar"]').click(); const c = p.locator(".nt-com textarea");
  await c.fill("O pedreiro confirmou\nsegunda"); await p.locator(".nt-com [type=submit]").click(); await c.fill("Comprar tinta"); await p.locator(".nt-com [type=submit]").click();
  ok(await p.locator(".nt-com article").count() === 2 && /Hoje às/.test(await p.locator(".nt-com article small").first().textContent()), "comentários com data");
  await p.locator(".nt-com article button").first().click(); await p.locator(".nt-op", { hasText: "Editar" }).click();
  ok(await p.locator("textarea.nt-campo").inputValue() === "O pedreiro confirmou\nsegunda", "editar mantém as linhas"); await p.waitForTimeout(100); await p.locator("textarea.nt-campo").fill("O pedreiro confirmou terça"); await p.locator(".nt-folha .nt-pri").click();
  await p.locator(".nt-com article button").nth(1).click(); await p.locator(".nt-op", { hasText: "Apagar" }).click(); ok(await p.locator(".nt-com article").count() === 1, "apagar comentário");
  await p.locator(".nt-snack button").click(); ok(await p.locator(".nt-com article").count() === 2, "e desfazer");
  await p.locator("#edAnexos").scrollIntoViewIfNeeded(); await p.waitForTimeout(400); await p.screenshot({ path: "saida/arq-6-nota.png" });
  await p.locator(".nt-an-foto").first().click(); await p.waitForSelector(".nt-verfoto img"); await p.waitForTimeout(300); await p.goBack(); await p.waitForTimeout(500);
  ok(await p.locator(".nt-verfoto").count() === 0 && await p.locator(".nt-ed").count() === 1, "voltar do celular fecha só a foto");
  await p.locator(".nt-ed [data-fechar]").first().click(); await p.waitForTimeout(1500);
  const n = (await db.collection(`notas/${U.edu}/itens`).get()).docs[0]?.data();
  ok(n?.anexos?.length === 4 && n.anexos.every((a) => a.url && !a.pend) && n.comentarios.length === 2 && n.comentarios[0].ed, "tudo guardado na conta");
  await p.screenshot({ path: "saida/arq-7-lista.png" });
  await p.locator("#ntLupa").click(); await p.locator("#ntBusca").fill("terça"); await p.waitForTimeout(400); ok(await p.locator(".nt-card").count() === 1, "a busca acha pelo comentário"); await p.goBack(); await p.waitForTimeout(500);
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "cabe na largura do celular");
  // duplicar e apagar: o arquivo só sai quando ninguém usa
  await p.locator(".nt-card").first().click(); await p.locator("#edMais").click(); await p.locator(".nt-op", { hasText: "Duplicar" }).click(); await p.waitForTimeout(600);
  const doc = n.anexos.find((a) => a.tipo === "arquivo"), existe = async () => (await db.doc(`documentos/${doc.id}`).get()).exists;
  const tirar = async () => { await p.locator(".nt-an-arquivo .nt-an-x").click(); await p.locator(".hf-confirma-fundo button", { hasText: "Tirar" }).click(); await p.waitForTimeout(1800); };
  await tirar(); ok(await existe(), "tirar da cópia não apaga o arquivo da nota original");
  await p.locator(".nt-ed [data-fechar]").first().click(); await p.locator(".nt-card", { hasNotText: "(cópia)" }).first().click(); await tirar(); ok(!(await existe()), "tirar da última nota apaga do servidor");
  semErro(p, "Notas"); void ctx; await browser.close();
  // outro aparelho
  const o = await abrir("edu", "notas.html"); await o.p.waitForSelector(".nt-extras", { timeout: 20000, state: "attached" }); await o.p.locator(".nt-card", { hasNotText: "(cópia)" }).first().click(); await o.p.waitForSelector(".nt-an-imagem img");
  ok(await o.p.locator(".nt-com article").count() === 2 && await o.p.waitForFunction(() => document.querySelector(".nt-an-imagem img").naturalWidth > 0, null, { timeout: 10000 }).then(() => true, () => false), "em outro aparelho: comentários e fotos aparecem"); await o.browser.close();
};

// Sem internet: o anexo fica no aparelho e sobe depois. Usa outra conta (roda junto com as outras partes).
const semrede = async () => {
  console.log("Sem internet"); const k = `hf-notas-${U.dani}`;
  const { browser, ctx, p } = await abrir("dani", "notas.html"); await p.waitForSelector("#ntNova"); await p.waitForTimeout(1500);
  await p.locator("#ntRapida").fill("Nota da rua"); await p.locator("#ntRapidaEnviar").click(); await p.waitForTimeout(1200); await p.locator(".nt-card").first().click(); await p.waitForSelector(".nt-ed");
  await ctx.setOffline(true); await escolher(p, "Da galeria", [garantirImagem("saida/nt-a.png", 1400, 900)]);
  await p.waitForSelector(".nt-an-st"); ok(/Esperando a internet/.test(await p.locator(".nt-an-st").textContent()), "a foto entra e espera");
  ok(await p.waitForFunction(() => document.querySelector(".nt-an-imagem img").naturalWidth > 0).then(() => true, () => false), "e já aparece"); await p.screenshot({ path: "saida/arq-8-semrede.png" });
  await p.locator(".nt-ed [data-fechar]").first().click(); await ctx.setOffline(false); await p.evaluate(() => dispatchEvent(new Event("online")));
  ok(await p.waitForFunction((x) => JSON.parse(localStorage.getItem(x)).notas.find((n) => n.texto === "Nota da rua")?.anexos?.[0]?.url, k, { timeout: 30000 }).then(() => true, () => false), "a internet voltou: sobe sozinha");
  semErro(p, "sem internet"); await browser.close();
};

const compartilhar = async () => {
  console.log("Compartilhar de outro app"); const ID = "123e4567-e89b-12d3-a456-426614174000", b = pdf();
  const P = ([id, b64, tam]) => { const M = "hf-teste-apagado", a = atob(b64); if (window.top === window) window.Capacitor = { isNativePlatform: () => true, isPluginAvailable: (n) => n === "Recebido", Plugins: { Recebido: {
    async info(x) { if (x.id !== id || localStorage.getItem(M)) throw new Error("x"); return { texto: "", itens: [{ nome: "Boleto.pdf", mime: "application/pdf", tam }], foraTipo: 0 }; },
    async ler({ pos, tam: t }) { return { dados: btoa(a.slice(pos, pos + t)) }; }, async apagar() { localStorage.setItem(M, "1"); } } } }; };
  const { browser, p } = await abrir("fabi", `compartilhar.html?id=${ID}`, { antes: (ctx) => ctx.addInitScript(P, [ID, b.toString("base64"), b.length]) });
  await p.waitForSelector(".op-card", { timeout: 20000 }); await p.waitForTimeout(300); await p.screenshot({ path: "saida/arq-9-compartilhar.png" });
  ok(await p.locator(".op-card").count() === 2 && await p.locator(".cp-mini.doc", { hasText: "Boleto.pdf" }).count() === 1, "PDF: só conversa e Notas");
  await p.locator(".op-card", { hasText: "Notas" }).click(); await p.waitForSelector(".nt-ed .hf-doc", { timeout: 20000 });
  ok(await p.waitForSelector(".nt-ed .hf-doc:not(:disabled)", { timeout: 20000 }).then(() => true, () => false), "vira nota com o arquivo guardado"); semErro(p, "compartilhar"); await browser.close();
};
// Site novo com as regras de antes (sem anexos/comentários): nada se perde e, depois da publicação, sobe sozinho. Roda SOZINHA (troca as regras).
const antigas = async () => {
  console.log("Antes de publicar as regras"); const { execFileSync } = await import("node:child_process"), k = `hf-notas-${U.fabi}`;
  const trocar = (qual) => execFileSync("node", ["trocar-regras.mjs", qual]);
  const { writeFileSync } = await import("node:fs"); writeFileSync("saida/sem-anexos.rules", readFileSync("../firestore.rules", "utf8").replace(", 'anexos', 'comentarios'])", "])"));
  for (const d of (await db.collection(`notas/${U.fabi}/itens`).get()).docs) await d.ref.delete();
  trocar("saida/sem-anexos.rules");
  try {
    const { browser, p } = await abrir("fabi", "notas.html"); await p.waitForSelector("#ntNova"); await p.waitForTimeout(1500);
    await p.locator("#ntRapida").fill("Com comentário"); await p.locator("#ntRapidaEnviar").click(); await p.locator(".nt-card").first().click(); await p.locator('.nt-ed-barra [data-t="comentar"]').click();
    await p.locator(".nt-com textarea").fill("guardar isto"); await p.locator(".nt-com [type=submit]").click(); await p.waitForTimeout(2500);
    const d1 = (await db.collection(`notas/${U.fabi}/itens`).get()).docs[0]?.data();
    ok(d1?.texto === "Com comentário" && !d1.comentarios && await p.evaluate((x) => JSON.parse(localStorage.getItem(x)).notas[0].comentarios.length === 1, k), "a nota sobe e o comentário espera no aparelho");
    ok(await p.locator("#ntAviso").isHidden(), "sem o aviso de que as notas só ficam no aparelho");
    trocar("main"); await p.reload(); await p.waitForTimeout(3500);
    ok((await db.collection(`notas/${U.fabi}/itens`).get()).docs[0]?.data().comentarios?.length === 1, "regras publicadas: o comentário sobe sozinho");
    semErro(p, "regras antigas"); await browser.close();
  } finally { trocar("main"); }
};
// Painel da moderação: arquivo denunciado, baixar com aviso e bloquear.
const painel = async () => {
  console.log("Painel"); await zerar(); const id = "painelArq" + Date.now().toString(36), url = `https://firebasestorage.googleapis.com/v0/b/helpfloripa-61e0d.firebasestorage.app/o/documentos%2F${U.ana}%2F${id}.pdf?alt=media&token=x#t=142`;
  await db.doc(`documentos/${id}`).set({ uid: U.ana, nota: false, conversaId: conv, nome: "suspeito.pdf", tam: 142, tipo: "arquivo", caminho: `documentos/${U.ana}/${id}.pdf`, sha: id, url });
  await db.doc(`conversas/${conv}/mensagens/${id}`).set({ remetenteId: U.ana, texto: "", tipoArquivo: "arquivo", nomeArquivo: "suspeito.pdf", arquivoUrl: url, criadoEm: new Date() });
  const { browser, p } = await abrir("dani", "admin.html", { mobile: false }); await p.waitForTimeout(2500);
  const dd = { id: "x", tipo: "mensagem", alvoId: U.ana, itemId: id, conversaId: conv, autorId: U.bruno, contexto: [], criadoEm: null };
  await p.evaluate(async (d) => { const s = [...document.scripts].map((x) => x.src).find((x) => /admin\.js/.test(x)), t = await (await fetch(s)).text(); const sec = await (await fetch("admin-secoes.js?" + Date.now())).text(); const v = /admin-denuncia\.js\?v=\d+/.exec(t + sec)[0]; const m = await import("/" + v); const f = Object.values(m).find((x) => typeof x === "function"); window.__m = Object.keys(m); const c = document.createElement("div"); c.id = "tst"; c.style.cssText = "position:fixed;inset:40px;z-index:99999;background:#fff;color:#111;overflow:auto"; document.body.appendChild(c); await f(d, c); }, dd).catch((e) => console.log("   ", e.message.split("\n")[0]));
  await p.waitForTimeout(1500); await p.screenshot({ path: "saida/arq-10-painel.png" });
  const b = p.locator("button", { hasText: "Bloquear este arquivo" }).first(); ok(await b.count() === 1 && await p.locator(".hf-doc", { hasText: "suspeito.pdf" }).count() >= 1, "a moderação vê o arquivo e o botão de bloquear");
  await b.evaluate((e) => e.click()); await p.locator(".hf-confirma-fundo button", { hasText: "Bloquear" }).evaluate((e) => e.click()); await p.waitForTimeout(2500);
  ok((await db.doc(`documentos_bloqueados/${id}`).get()).exists, "bloqueado"); semErro(p, "painel"); await browser.close(); await db.doc(`conversas/${conv}/mensagens/${id}`).delete(); await db.doc(`documentos/${id}`).delete();
};
const partes = { chat, notas, semrede, compartilhar, painel, antigas }, quais = process.argv.slice(2);
for (const [n, f] of Object.entries(partes)) if (!quais.length || quais.includes(n)) await f().catch((e) => ok(false, `${n}: ${e.message.split("\n").slice(0, 4).join(" ")}`));
process.exit(process.exitCode || 0);
