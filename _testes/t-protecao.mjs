// Proteção de conteúdo (protecao.js, 14/12/2026): a Ana liga "Proteger minhas fotos e publicações" nas Configurações
// (função perfil grava perfis_publicos.protegido). O Bruno vê as fotos dela com o @ dele por cima, não consegue
// imprimir (o conteúdo some na impressão e Ctrl+P avisa); a própria Ana vê sem proteção. Desligar tira tudo.
// Uso: FUNCOES=1 ./emulador.sh  →  FIRESTORE_EMULATOR_HOST=127.0.0.1:8085 node t-protecao.mjs
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { readFileSync } from "node:fs";
import { navegador, entrar, BASE } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const U = JSON.parse(readFileSync("saida/seed-ids.json", "utf8"));
const agora = Date.now(), ts = (m) => Timestamp.fromMillis(agora - m * 60000);
// Foto de verdade (PNG 8×8 azul) para a publicação e a mensagem.
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEklEQVR4nGNgYPiPBTEMWiEAQ9g/wbqLKwYAAAAASUVORK5CYII=";
const proteger = async (p) => { await p.locator("[data-chave=cfgProtegido]").click(); await p.locator("#folhaOpcoes.aberta .op-escolha[aria-pressed=false]").click(); };
await db.doc("diario/prot_ana").set({ autorId: U.ana, nome: "Ana", fotoPerfil: "", tipo: "foto", texto: "Minha foto", mediaUrl: PNG, mediaTipo: "imagem", curtidas: 0, criadoEm: ts(5) });
await db.doc("diario/prot_bruno").set({ autorId: U.bruno, nome: "Bruno", fotoPerfil: "", tipo: "foto", texto: "Foto do Bruno", mediaUrl: PNG, mediaTipo: "imagem", curtidas: 0, criadoEm: ts(6) });
await db.doc(`relacoes/${U.bruno}_${U.ana}`).set({ seguidor: U.bruno, seguido: U.ana, criadoEm: ts(500) }, { merge: true });
await db.doc(`perfis_publicos/${U.ana}`).set({ fotoCapa: PNG }, { merge: true });
await db.doc(`conversas/${U.conv}/mensagens/prot_foto`).set({ remetenteId: U.ana, texto: "", tipoArquivo: "imagem", arquivoUrl: PNG, criadoEm: ts(1) });
await db.doc(`conversas/${U.conv}`).set({ ultimaMensagem: "Foto", atualizadoEm: ts(1) }, { merge: true });
const nickBruno = (await db.doc(`perfis_publicos/${U.bruno}`).get()).get("nickname");

// 1) A Ana liga a proteção nas Configurações (pelo servidor).
const A = await navegador({ mobile: true });
const pa = await entrar(A.ctx, "ana", "configuracoes.html#privacidade");
await pa.waitForSelector("#cfgProtegido", { state: "attached", timeout: 20000 });
await pa.waitForTimeout(1500);
ok(!(await pa.locator("#cfgProtegido").isChecked()), "começa desligada");
await proteger(pa);
let prot = false;
for (let i = 0; i < 30 && !prot; i++) { await pa.waitForTimeout(500); prot = (await db.doc(`perfis_publicos/${U.ana}`).get()).get("protegido") === true; }
ok(prot, "a opção foi gravada no perfil público pelo servidor");
// A própria Ana não vê proteção nas fotos dela.
await pa.goto(BASE + "feed.html");
await pa.waitForSelector(".post-card .post-midia-f", { timeout: 20000 }).catch(() => {});
await pa.waitForTimeout(2500);
const daAna = await pa.evaluate(() => { const c = [...document.querySelectorAll(".post-card")].find((x) => x._post?.id === "prot_ana"); return c ? { prot: c.classList.contains("hf-prot"), marca: !!c.querySelector(".hf-marca") } : null; });
ok(daAna && !daAna.prot && !daAna.marca, "a Ana vê a própria foto sem marca d'água");

// 2) O Bruno vê a foto da Ana protegida, com o @ dele.
const B = await navegador({ mobile: true });
const pb = await entrar(B.ctx, "bruno", "feed.html");
await pb.waitForSelector(".post-card .post-midia-f", { timeout: 20000 }).catch(() => {});
await pb.waitForFunction(() => [...document.querySelectorAll(".post-card")].some((x) => x._post?.id === "prot_ana" && x.classList.contains("hf-prot")), null, { timeout: 15000 }).catch(() => {});
const r = await pb.evaluate(() => {
  const achar = (id) => [...document.querySelectorAll(".post-card")].find((x) => x._post?.id === id);
  const a = achar("prot_ana"), b = achar("prot_bruno");
  const m = a?.querySelector(".post-midia-f > .hf-marca");
  return { a: !!a, prot: a?.classList.contains("hf-prot"), marca: !!m, fundo: m ? getComputedStyle(m).backgroundImage : "", toque: m ? getComputedStyle(m).pointerEvents : "",
    bProt: b?.classList.contains("hf-prot"), bMarca: !!b?.querySelector(".hf-marca") };
});
ok(r.a && r.prot, "Bruno: a publicação da Ana fica protegida");
ok(r.marca && r.toque === "none", "Bruno: marca d'água por cima da foto (sem atrapalhar o toque)");
ok(decodeURIComponent(r.fundo).includes("@" + nickBruno), `Bruno: a marca d'água tem o @ do Bruno (@${nickBruno})`);
ok(!r.bProt && !r.bMarca, "Bruno: a própria foto dele não ganha marca");
// Impressão: o conteúdo protegido some; o resto continua.
await pb.emulateMedia({ media: "print" });
const imp = await pb.evaluate(() => {
  const a = [...document.querySelectorAll(".post-card")].find((x) => x._post?.id === "prot_ana");
  const b = [...document.querySelectorAll(".post-card")].find((x) => x._post?.id === "prot_bruno");
  return { a: getComputedStyle(a).visibility, b: b ? getComputedStyle(b).visibility : "?", aviso: getComputedStyle(document.body, "::before").content };
});
ok(imp.a === "hidden", "imprimir: a publicação da Ana some");
ok(imp.b === "visible", "imprimir: a do Bruno continua");
ok(/protegida/.test(imp.aviso), "imprimir: aparece o aviso de conteúdo protegido");
await pb.emulateMedia({ media: "screen" });
await pb.keyboard.press("Control+p");
ok(await pb.locator(".hf-prot-aviso").isVisible().catch(() => false), "Ctrl+P: avisa que não dá para imprimir");

// 3) Perfil da Ana: capa com marca d'água.
await pb.goto(BASE + `usuarios.html?perfil=${U.ana}`);
await pb.waitForFunction(() => !!document.querySelector("#ppCabecalho .pf-capa .hf-marca, .pf-capa.hf-prot"), null, { timeout: 15000 }).catch(() => {});
const capa = await pb.evaluate(() => { const c = document.querySelector("#ppCabecalho .pf-capa"); return c ? { prot: c.classList.contains("hf-prot"), marca: !!c.querySelector(".hf-marca") } : null; });
ok(capa?.prot && capa?.marca, "perfil da Ana: capa com marca d'água e fora da impressão");
// Perfil de quem não protege (Hele): nada.
await pb.goto(BASE + `usuarios.html?perfil=${U.hele}`);
await pb.waitForTimeout(3000);
ok(await pb.evaluate(() => { const c = document.querySelector("#ppCabecalho .pf-capa"); return !!c && !c.classList.contains("hf-prot") && !c.querySelector(".hf-marca"); }), "perfil de quem não protege: capa sem marca d'água");

// 4) Conversa com a Ana: fora da impressão e a foto dela com marca d'água; sem o botão de baixar.
await pb.goto(BASE + `mensagens.html?conversa=${U.conv}`);
await pb.waitForFunction(() => document.querySelector("#msgs")?.classList.contains("hf-prot"), null, { timeout: 15000 }).catch(() => {});
await pb.waitForTimeout(1500);
const chat = await pb.evaluate(() => {
  const img = [...document.querySelectorAll("#msgs img.foto")].pop();
  return { msgs: document.querySelector("#msgs")?.classList.contains("hf-prot"), marca: !!img?.closest(".bolha")?.querySelector(".hf-marca") };
});
ok(chat.msgs, "conversa com a Ana: fica fora da impressão");
ok(chat.marca, "conversa com a Ana: a foto dela tem a marca d'água");
await pb.locator("#msgs img.foto").last().click();
await pb.waitForTimeout(500);
const vis = await pb.evaluate(() => ({ baixar: !document.querySelector("#visualizadorBaixar").hidden, marca: !!document.querySelector("#visualizador > .hf-marca") }));
ok(!vis.baixar && vis.marca, "foto aberta: sem o botão de baixar e com a marca d'água");
await pb.click("#visualizadorFechar"); await pb.waitForTimeout(300);
ok(await pb.evaluate(() => !document.querySelector("#visualizador").classList.contains("hf-prot") && !document.querySelector("#visualizador > .hf-marca")), "foto fechada: a proteção dela sai junto");

// 5) A Ana desliga: a foto volta ao normal para o Bruno.
await pa.goto(BASE + "configuracoes.html#privacidade");
await pa.waitForSelector("#cfgProtegido", { state: "attached", timeout: 20000 });
await pa.waitForFunction(() => document.querySelector("#cfgProtegido").checked, null, { timeout: 10000 }).catch(() => {});
ok(await pa.locator("#cfgProtegido").isChecked(), "Configurações mostram a proteção ligada");
await proteger(pa);
for (let i = 0; i < 30 && prot; i++) { await pa.waitForTimeout(500); prot = (await db.doc(`perfis_publicos/${U.ana}`).get()).get("protegido") === true; }
ok(!prot, "desligou no servidor");
const B2 = await navegador({ mobile: true });
const pb2 = await entrar(B2.ctx, "bruno", "feed.html");
await pb2.waitForSelector(".post-card .post-midia-f", { timeout: 20000 }).catch(() => {});
await pb2.waitForTimeout(3000);
const depois = await pb2.evaluate(() => { const c = [...document.querySelectorAll(".post-card")].find((x) => x._post?.id === "prot_ana"); return c ? { prot: c.classList.contains("hf-prot"), marca: !!c.querySelector(".hf-marca") } : null; });
ok(depois && !depois.prot && !depois.marca, "desligada: a foto da Ana aparece sem marca");

await pb.screenshot({ path: "saida/protecao-visor.png" }).catch(() => {});
await Promise.all([A.browser.close(), B.browser.close(), B2.browser.close()]);
await db.doc("diario/prot_ana").delete(); await db.doc("diario/prot_bruno").delete();
await db.doc(`conversas/${U.conv}/mensagens/prot_foto`).delete();
console.log(process.exitCode ? "\nFalhou algo." : "\nTudo certo.");
