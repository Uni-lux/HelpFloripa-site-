// Bloqueio de print no app do Android (protecao.js, 14/12/2026): com a ponte `HFNativo.telaSegura` (o app de verdade
// liga o FLAG_SECURE), o bloqueio liga SÓ enquanto um conteúdo protegido está à vista e desliga quando sai da tela.
// Aqui a ponte é de mentira e anota as chamadas. Vale também na rede numa página só (quadros pedem para a janela de cima).
// Uso: FUNCOES=1 ./emulador.sh  →  node seed.mjs  →  FIRESTORE_EMULATOR_HOST=127.0.0.1:8085 node t-protecao-app.mjs
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { readFileSync, existsSync } from "node:fs";
import { navegador, entrar, BASE } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const U = JSON.parse(readFileSync(existsSync("saida/seed-ids.json") ? "saida/seed-ids.json" : "saida/seed.json", "utf8"));
const agora = Date.now(), ts = (m) => Timestamp.fromMillis(agora - m * 60000);
const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEklEQVR4nGNgYPiPBTEMWiEAQ9g/wbqLKwYAAAAASUVORK5CYII=";
await db.doc("diario/papp_ana").set({ autorId: U.ana, nome: "Ana", fotoPerfil: "", tipo: "foto", texto: "Foto protegida", mediaUrl: PNG, mediaTipo: "imagem", curtidas: 0, criadoEm: ts(2) });
await db.doc(`relacoes/${U.bruno}_${U.ana}`).set({ seguidor: U.bruno, seguido: U.ana, criadoEm: ts(500) }, { merge: true });
await db.doc(`perfis_publicos/${U.ana}`).set({ protegido: true }, { merge: true });
await db.doc(`perfis_publicos/${U.bruno}`).set({ protegido: false }, { merge: true });

// Ponte de mentira: o app do Android põe `HFNativo` na janela; aqui anota o último valor e quantas vezes mudou.
const ponte = () => {
  if (window.top !== window) return; // como no app: só a janela de cima tem a ponte
  window.__chamadas = [];
  window.HFNativo = { telaSegura: (s) => window.__chamadas.push(!!s) };
};
const estado = (p) => p.evaluate(() => (window.__chamadas || []).at(-1) === true);
const esperar = async (p, quer, t = 6000) => { for (let i = 0; i < t / 200; i++) { if ((await estado(p)) === quer) return true; await p.waitForTimeout(200); } return false; };

// 1) Páginas sozinhas.
const B = await navegador({ mobile: true });
await B.ctx.addInitScript(ponte);
const pb = await entrar(B.ctx, "bruno", "feed.html");
await pb.waitForFunction(() => [...document.querySelectorAll(".post-card")].some((x) => x._post?.id === "papp_ana" && x.classList.contains("hf-prot")), null, { timeout: 20000 }).catch(() => {});
await pb.evaluate(() => [...document.querySelectorAll(".post-card")].find((x) => x._post?.id === "papp_ana")?.scrollIntoView({ block: "center" }));
ok(await esperar(pb, true), "Diário: com a foto protegida da Ana na tela, o bloqueio de print liga");
ok(await pb.evaluate(() => (window.__chamadas || []).filter(Boolean).length) >= 1, "a ponte do Android foi chamada");
// Rola para longe: desliga.
await pb.evaluate(() => { const c = [...document.querySelectorAll(".post-card")].find((x) => x._post?.id === "papp_ana"); c.style.marginBottom = "4000px"; window.scrollTo(0, c.getBoundingClientRect().bottom + scrollY + 1500); });
ok(await esperar(pb, false), "Diário: a foto saiu da tela, o bloqueio desliga");
await pb.evaluate(() => { const c = [...document.querySelectorAll(".post-card")].find((x) => x._post?.id === "papp_ana"); c.scrollIntoView({ block: "center" }); });
ok(await esperar(pb, true), "Diário: voltou para a foto, liga de novo");
// Conversa com a Ana: a conversa inteira fica protegida.
await pb.goto(BASE + `mensagens.html?conversa=${U.conv}`);
await pb.waitForFunction(() => document.querySelector("#msgs")?.classList.contains("hf-prot"), null, { timeout: 15000 }).catch(() => {});
ok(await esperar(pb, true), "Mensagens: na conversa com a Ana, o bloqueio liga");
// Lista de conversas (fechou a conversa): desliga.
await pb.goto(BASE + "mensagens.html");
await pb.waitForTimeout(2500);
ok(!(await estado(pb)), "Mensagens: na lista de conversas, sem bloqueio");
// O próprio Bruno no perfil dele: nada.
await pb.goto(BASE + "usuarios.html");
await pb.waitForTimeout(3000);
ok(!(await estado(pb)), "Perfil do Bruno (dono): sem bloqueio");

// 2) A Ana nunca tem bloqueio no próprio conteúdo.
const A = await navegador({ mobile: true });
await A.ctx.addInitScript(ponte);
const pa = await entrar(A.ctx, "ana", "feed.html");
await pa.waitForTimeout(4000);
await pa.evaluate(() => [...document.querySelectorAll(".post-card")].find((x) => x._post?.id === "papp_ana")?.scrollIntoView({ block: "center" }));
await pa.waitForTimeout(1500);
ok(!(await estado(pa)), "a Ana vê a própria foto sem bloqueio");

// 3) Rede numa página só: o quadro do Diário pede para a janela de cima; trocar de aba desliga.
const R = await navegador({ mobile: true, rede: true });
await R.ctx.addInitScript(ponte);
const pr = await entrar(R.ctx, "bruno", "rede.html?aba=diario");
const quadroDiario = async () => pr.frames().find((f) => /feed\.html/.test(f.url()));
let fd = null; for (let i = 0; i < 50 && !fd; i++) { fd = await quadroDiario(); if (!fd) await pr.waitForTimeout(300); }
await fd?.waitForFunction(() => [...document.querySelectorAll(".post-card")].some((x) => x._post?.id === "papp_ana" && x.classList.contains("hf-prot")), null, { timeout: 20000 }).catch(() => {});
await fd?.evaluate(() => [...document.querySelectorAll(".post-card")].find((x) => x._post?.id === "papp_ana")?.scrollIntoView({ block: "center" }));
ok(await esperar(pr, true), "rede: foto protegida no quadro do Diário liga o bloqueio na janela de cima");
await pr.evaluate(() => window.__hfShell?.ir("perfil"));
ok(await esperar(pr, false), "rede: trocou para o Perfil (Diário escondido), desliga");
await pr.evaluate(() => window.__hfShell?.ir("diario"));
ok(await esperar(pr, true), "rede: voltou ao Diário, liga de novo");

// 4) Sem a ponte (navegador comum) nada quebra.
const N = await navegador({ mobile: true });
const pn = await entrar(N.ctx, "bruno", "feed.html");
const erros = []; pn.on("pageerror", (e) => erros.push(String(e)));
await pn.waitForTimeout(4000);
ok(erros.length === 0, "navegador comum: sem erros" + (erros.length ? " · " + erros[0] : ""));

await Promise.all([A.browser.close(), B.browser.close(), R.browser.close(), N.browser.close()]);
await db.doc("diario/papp_ana").delete();
await db.doc(`perfis_publicos/${U.ana}`).set({ protegido: false }, { merge: true });
console.log(process.exitCode ? "\nFalhou algo." : "\nTudo certo.");
