// Câmera do Flash que não responde (16/12/2026): "Abrindo a câmera…" não fica para sempre; em ~7 s volta para a
// escolha Câmera/Galeria. Uso: node t-camera-presa.mjs (emulador + seed.mjs antes)
import { navegador, entrar, BASE } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const A = await navegador({ mobile: true });
await A.ctx.addInitScript(() => {
  try { localStorage.setItem("hf-cam-ok", "1"); } catch {}
  if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia = () => new Promise(() => {}); // nunca responde
});
const p = await entrar(A.ctx, "ana", "feed.html?novoFlash=1");
await p.waitForSelector(".flash-criar", { timeout: 20000 });
await p.waitForTimeout(1200);
ok(await p.evaluate(() => document.querySelector(".flash-palco")?.classList.contains("abrindo-cam")), "abre com “Abrindo a câmera…”");
await p.waitForFunction(() => !document.querySelector(".flash-palco")?.classList.contains("abrindo-cam"), null, { timeout: 12000 }).catch(() => {});
ok(await p.evaluate(() => !document.querySelector(".flash-palco").classList.contains("abrindo-cam")), "a câmera presa não deixa carregando para sempre");
ok(await p.evaluate(() => { const e = document.querySelector(".flash-escolher"); return !!e && getComputedStyle(e).visibility !== "hidden" && e.offsetHeight > 0; }), "volta a escolha Câmera/Galeria");
await p.waitForTimeout(3000);
ok(await p.evaluate(() => localStorage.getItem("hf-cam-ok") !== "1"), "na próxima vez não tenta abrir direto");
await A.browser.close();
