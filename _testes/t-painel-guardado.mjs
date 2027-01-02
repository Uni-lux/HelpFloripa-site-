// Equipe: os arquivos do painel ficam no aparelho antes da 1ª visita; quem não é da equipe não baixa nada. node seed.mjs && node t-painel-guardado.mjs
import { navegador, entrar } from "./nav.mjs";
const ok = (c, t, x = "") => { console.log(c ? "✔" : "✘", t, c ? "" : x); if (!c) process.exitCode = 1; };
const caso = async (quem) => {
  const { browser, ctx } = await navegador({ mobile: true, sw: true }), p = await entrar(ctx, quem, "index.html");
  await p.waitForFunction(() => navigator.serviceWorker?.controller, null, { timeout: 20000 }).catch(() => {});
  await p.reload(); await p.waitForFunction(() => localStorage.getItem("hf-painel-arq"), null, { timeout: quem === "admin" ? 30000 : 12000 }).catch(() => {});
  const r = await p.evaluate(async () => { let n = 0; for (const k of await caches.keys()) for (const q of await (await caches.open(k)).keys()) if (/\/admin-[\w-]+\.js\?v=/.test(q.url)) n++; return { n, marca: !!localStorage.getItem("hf-painel-arq") }; });
  await browser.close(); return r;
};
const [e, o] = await Promise.all([caso("admin"), caso("ana")]);
ok(e.marca && e.n >= 10, "equipe: arquivos do painel guardados antes de abrir", JSON.stringify(e)); ok(!o.marca && !o.n, "quem não é da equipe não baixa nada do painel", JSON.stringify(o)); process.exit();
