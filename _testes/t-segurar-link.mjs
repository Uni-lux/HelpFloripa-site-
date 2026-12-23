// Segurar um item da barra de baixo não "arrasta" o endereço da página: aparecia um quadro cinza com o nome e o link (prints do
// dono, 23/12/2026). Vale em qualquer link, dentro da rede e fora dela. Uso: node seed.mjs && node t-segurar-link.mjs
import { navegador, entrar } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const A = await navegador({ mobile: true });
for (const pg of ["mensagens.html", "feed.html", "index.html"]) {
  const p = await entrar(A.ctx, "ana", pg);
  await p.waitForSelector(pg === "index.html" ? "main a" : "#barraRede a"); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => {
    const links = [...document.querySelectorAll("a[href]")].filter((a) => a.getClientRects().length);
    const solta = links.filter((a) => a.dispatchEvent(new DragEvent("dragstart", { bubbles: true, cancelable: true })));
    const menu = links.filter((a) => a.dispatchEvent(new MouseEvent("contextmenu", { bubbles: true, cancelable: true })));
    const css = links.filter((a) => getComputedStyle(a).webkitUserDrag !== "none");
    const campo = document.querySelector("input:not([type=hidden]), textarea");
    return { n: links.length, solta: solta.length, menu: menu.length, css: css.length, campo: !campo || campo.dispatchEvent(new DragEvent("dragstart", { bubbles: true, cancelable: true })) };
  });
  ok(r.n > 0 && !r.solta && !r.css, `${pg}: nenhum dos ${r.n} links é arrastado (${r.solta}, ${r.css})`);
  ok(!r.menu, `${pg}: nem abre o menu do link`);
  ok(r.campo, `${pg}: campo de texto continua normal`);
  await p.close();
}
await A.fechar?.(); process.exit();
