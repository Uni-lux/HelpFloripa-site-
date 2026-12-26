// A barra de baixo nunca some (26/12/2026, prints do dono): do Início para o Perfil e entre as abas, com a página de cada aba demorando.
// Uso: ./emulador.sh && node servidor-csp.mjs && node seed.mjs && node t-barra-fixa.mjs
import { navegador, entrar } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const A = await navegador({ mobile: true, rede: true }), erros = [];
const p = await entrar(A.ctx, "ana", "index.html"); p.on("pageerror", (e) => erros.push(e.message));
await p.waitForTimeout(2500);
ok(await p.evaluate(() => document.getElementById("topoAvatar").textContent.trim() || document.querySelector("#topoAvatar img")), "Início com a foto ou as iniciais na barra"); 
for (const f of ["usuarios", "mensagens", "feed", "mural"]) await A.ctx.route(new RegExp(`/${f}\\.html`), async (r) => { await new Promise((ok) => setTimeout(ok, 1200)); r.fallback(); });
// De 40 em 40 ms, dentro da casca: há uma barra à vista no pé da tela? (a da casca, a cópia ou a do quadro de agora)
await A.ctx.addInitScript(() => {
  if (window.top !== window || !/rede\.html/.test(location.pathname)) return;
  const b = window.__b = { n: 0, falhas: [], casca: 0, duas: 0 }; let t0 = 0;
  const ver = () => {
    if (!document.body || !document.getElementById("barraCasca")) return requestAnimationFrame(ver); t0 ||= performance.now();
    const c = document.getElementById("barraCasca"), fx = document.querySelector(".barra-fixa"), q = document.querySelector(".hf-quadro.ativo"); let d = null; try { d = q?.contentDocument; } catch {}
    const n = d?.getElementById("barraRede"), r = n?.getBoundingClientRect(), dele = !!r && r.height > 40 && r.bottom <= innerHeight + 2 && r.top > innerHeight - 90;
    b.n++; if (!c.hidden) b.casca++; if (c.hidden && !fx && !dele) b.falhas.push(Math.round(performance.now() - t0) + ":" + (window.__hfShell.atual || "")); requestAnimationFrame(ver);
  }; requestAnimationFrame(ver);
});
await p.locator('#barraRede [data-barra="perfil"]').click(); await p.waitForURL(/rede\.html/, { timeout: 15000 }).catch(() => {});
await p.waitForFunction(() => document.getElementById("barraCasca")); await p.waitForTimeout(300); await p.screenshot({ path: "saida/barra-1.png" });
// À vista: a da casca (enquanto o Perfil carrega) ou já a do próprio Perfil.
const chegou = () => p.evaluate(() => { const c = document.getElementById("barraCasca"); if (!c.hidden) return document.querySelector("#barraCasca .ativa").dataset.aba === "perfil" && !!document.getElementById("cascaAvatar").innerHTML; return [...document.querySelectorAll("iframe")].some((f) => { const b = f.contentDocument?.querySelector("#barraRede [data-barra=perfil]"); return getComputedStyle(f).visibility === "visible" && b?.getAttribute("aria-current") === "page" && !!b.querySelector("#barraAvatar")?.innerHTML; }); });
const cg = await chegou();
ok(cg, "chegou na rede: a barra já está lá, no Perfil, com o avatar");
await p.waitForFunction(() => document.getElementById("barraCasca").hidden, null, { timeout: 20000 }); ok(true, "e a da página assume quando está pronta");
const res = async (t) => { const b = await p.evaluate(() => { const x = { ...window.__b }; window.__b.falhas = []; return x; }); ok(b.n > 20 && !b.falhas.length, `${t}: em ${b.n} quadros a barra nunca sumiu ${b.falhas.slice(0, 6)}`); };
await res("Início → Perfil");
for (const k of ["mensagens", "diario", "comunidade", "perfil"]) { await p.evaluate((k) => window.__hfShell.ir(k), k); await p.waitForTimeout(k === "diario" ? 3500 : 2600); await res("→ " + k); }
await p.evaluate(() => window.__hfShell.ir("diario")); await p.waitForTimeout(500); ok(await p.evaluate(() => document.getElementById("barraCasca").hidden), "aba já aberta: sem a barra da casca por cima");
ok(!erros.length, "sem erro " + erros.slice(0, 2)); await A.browser.close(); process.exit();
