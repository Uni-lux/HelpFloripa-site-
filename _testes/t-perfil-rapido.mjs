// Perfil de outra pessoa (26/12/2026, "demora pra carregar"): a tela abre na hora e cada parte entra quando chega; na 2ª visita vem do aparelho.
// Uso: node seed.mjs && node t-perfil-rapido.mjs [antes] (cada ida ao servidor demora ATRASO ms)
import { createRequire } from "module"; import { navegador, entrar, USUARIOS as U } from "./nav.mjs"; process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
const req = createRequire(new URL("../functions/", import.meta.url).pathname); req("firebase-admin/app").initializeApp({ projectId: "demo-hf" }); const { getFirestore, Timestamp } = req("firebase-admin/firestore"), db = getFirestore();
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; }, erros = [], ATRASO = 700;
for (let i = 0; i < 30; i++) await db.doc("diario/pr" + i).set({ autorId: U.bruno, nome: "Bruno", fotoPerfil: "", texto: "Trabalho " + i, criadoEm: Timestamp.fromMillis(Date.now() - i * 6e4) });
const A = await navegador({ mobile: true });
const p = await entrar(A.ctx, "ana", "feed.html"); p.on("pageerror", (e) => erros.push(e.message)); await p.waitForTimeout(1500);
await A.ctx.route(/127\.0\.0\.1:8085/, async (r) => { await new Promise((k) => setTimeout(k, ATRASO)); r.continue().catch(() => {}); });
await A.ctx.addInitScript(() => { const r = window.__t = {}; const ver = () => { const n = Math.round(performance.now()), q = (s) => document.querySelector(s);
  if (q("#folhaPerfil.aberta")) r.abriu ??= n; if (/Bruno/.test(q("#ppCabecalho .pf-nome")?.textContent || "")) r.nome ??= n; if (q("#ppCabecalho [data-seguir]")) r.seguir ??= n; if (/^\d/.test(q("#ppCabecalho [data-stat=seguidores] .num")?.textContent || "")) r.numeros ??= n; if (q("#ppGrade .tile:not(.pp-esq)")) r.publicacoes ??= n; if (document.querySelectorAll("#ppGrade .tile:not(.pp-esq)").length >= 30) r.todas ??= n; }; setInterval(ver, 15); });
const abrir = async () => { await p.goto(`http://127.0.0.1:5057/usuarios.html?perfil=${U.bruno}&x=${Date.now()}`); await p.waitForFunction(() => window.__t.todas, null, { timeout: 25000 }).catch(() => {}); return p.evaluate(() => window.__t); };
const a = await abrir(); console.log("  1ª visita", JSON.stringify(a)); await p.waitForTimeout(800); const b = await abrir(); console.log("  2ª visita", JSON.stringify(b));
ok(a.seguir - a.nome < 400, "Seguir e Mensagem junto com o nome"); ok(a.publicacoes <= a.nome + 900 && a.numeros >= 600, "publicações chegam junto com o nome, e nenhum \"0\" antes de o servidor responder"); ok(a.todas && b.todas, "as 30 publicações");
ok(b.publicacoes - b.nome < 500, "2ª visita: as publicações vêm do aparelho"); ok(!erros.length, "sem erro na página " + erros.join(" | ")); process.exit();
