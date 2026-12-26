// Capa do perfil (26/12/2026): vazia = ícone de foto; de 2 a 4 fotos num modelo; vídeo curto; remover.
// Uso: FUNCOES=1 ./emulador.sh && node servidor-csp.mjs && node seed.mjs && STORAGE=1 node t-capa-modelos.mjs (saida/nav-video.webm = qualquer vídeo curto)
import { createRequire } from "module"; import { execFileSync } from "child_process";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs"; process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
const req = createRequire(new URL("../functions/", import.meta.url).pathname); req("firebase-admin/app").initializeApp({ projectId: "demo-hf" }); const { getFirestore, Timestamp } = req("firebase-admin/firestore"), db = getFirestore();
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; }, erros = [];
await db.doc("usuarios/" + U.ana).set({ fotoCapa: "" }, { merge: true }); await db.doc("perfis_publicos/" + U.ana).set({ fotoCapa: "" }, { merge: true });
const cores = ["#d33", "#3a3", "#33d", "#dd3"], arq = cores.map((c, i) => { const f = `saida/capa-${i}.jpg`; execFileSync("python3", ["-c", `from PIL import Image\nImage.new("RGB",(${i % 2 ? "600,900" : "900,600"}),"${c}").save("${f}")`]); return f; });
const A = await navegador({ mobile: true }), p = await entrar(A.ctx, "ana", "usuarios.html"); p.on("pageerror", (e) => erros.push(e.message)); await p.setViewportSize({ width: 390, height: 844 });
await p.waitForSelector("#meuPerfil .pf-nome", { timeout: 25000 }); await p.waitForTimeout(2500);
ok(await p.locator("#meuPerfil .pf-capa .capa-vazia svg").count() === 1, "sem capa: ícone de foto no meio"); await p.screenshot({ path: "saida/capa-vazia.png" });
const abre = async (rot, arqs) => { await p.locator("#meuPerfil .pf-editar-capa").click(); const o = p.locator("#opcoesCorpo button", { hasText: rot }); if (!arqs) return o.click(); const [fc] = await Promise.all([p.waitForEvent("filechooser"), o.click()]); await fc.setFiles(arqs); };
await abre("De 2 a 4 fotos", arq); await p.waitForSelector(".cm-fundo"); await p.waitForTimeout(500);
ok(await p.locator(".cm-mod").count() === 4 && await p.locator(".cm-marca").count() === 1, "4 modelos e o lugar da foto de perfil"); await p.screenshot({ path: "saida/capa-modelo.png" });
const cor = (x, y) => p.evaluate(([x, y]) => { const c = document.querySelector(".cm-palco canvas"), d = c.getContext("2d").getImageData(c.width * x, c.height * y, 1, 1).data; return [d[0], d[1], d[2]].map((v) => v > 150).join(); }, [x, y]);
await p.locator(".cm-mod", { hasText: "Grade" }).click(); ok(await cor(.25, .25) === "true,false,false" && await cor(.75, .75) === "true,true,false", "modelo Grade: uma foto em cada canto");
await p.locator(".cm-ord").click(); ok(await cor(.25, .25) === "false,true,false", "trocar a ordem");
await p.locator(".cm-ok").click(); await p.locator("#meuPerfil .pf-capa > img").waitFor({ timeout: 15000 });
let pub; for (let i = 0; i < 30; i++) { pub = (await db.doc("perfis_publicos/" + U.ana).get()).data().fotoCapa; if (pub) break; await p.waitForTimeout(300); }
ok(!!pub && !(await p.locator("#meuPerfil .capa-vazia").count()), "capa com 4 fotos salva no perfil público"); await p.waitForTimeout(600); await p.screenshot({ path: "saida/capa-4.png" });
await p.waitForTimeout(600); await abre("De 2 a 4 fotos", arq.slice(0, 2)); await p.waitForSelector(".cm-fundo"); await p.goBack(); await p.waitForTimeout(500);
ok(await p.locator(".cm-fundo").count() === 0 && /usuarios/.test(p.url()), "voltar fecha só a montagem");
if (process.env.STORAGE === "1") {
  await abre("Vídeo curto", "saida/nav-video.webm"); await p.locator(".vc-ok").waitFor({ timeout: 15000 }); await p.waitForTimeout(700); await p.locator(".vc-ok").click();
  await p.locator("#meuPerfil .pf-capa > video").waitFor({ timeout: 25000 }).catch(() => {}); await p.waitForTimeout(2500);
  const v = await p.evaluate(() => { const v = document.querySelector("#meuPerfil .pf-capa > video"); return v && { mudo: v.muted, toca: !v.paused && v.currentTime > 0, w: v.offsetWidth }; });
  const link = (await db.doc("perfis_publicos/" + U.ana).get()).data().fotoCapa;
  ok(v?.mudo && v.toca && v.w > 300 && /#video=diario%2F/.test(link) && link.length <= 600, `vídeo na capa: toca sem som e o link cabe (${link?.length} letras) ` + JSON.stringify(v)); await p.screenshot({ path: "saida/capa-video.png" });
  await p.evaluate(() => scrollTo(0, 900)); await p.waitForTimeout(600); ok(await p.evaluate(() => scrollY < 200 || document.querySelector("#meuPerfil .pf-capa > video").paused), "fora da tela: para"); await p.evaluate(() => scrollTo(0, 0));
} else console.log("  – vídeo: rodar com STORAGE=1");
await p.waitForTimeout(500); await abre("Remover capa"); await p.locator(".hfc button, .hf-confirma-fundo button", { hasText: "Remover capa" }).last().click(); await p.waitForTimeout(1800);
ok(await p.locator("#meuPerfil .capa-vazia").count() === 1 && !(await db.doc("perfis_publicos/" + U.ana).get()).data().fotoCapa, "remover: volta o ícone");
ok(!erros.length, "sem erro na página " + erros.join(" | ")); process.exit();
