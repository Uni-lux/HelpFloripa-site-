// Varredura de todas as páginas (14/12/2026): abre cada página logado, no celular (390 px) e no computador, nos temas
// claro e escuro, e junta o que está quebrado: erro de JavaScript, arquivo do site que não existe (404), página
// rolando para o lado, imagem quebrada e botões pequenos demais para o dedo. Não muda nada no banco.
// Uso: ./emulador.sh → node seed.mjs → node t-varredura.mjs [pagina.html ...]   (SO_CEL=1 só celular)
import { readdirSync } from "node:fs";
import { navegador, entrar, BASE, SITE } from "./nav.mjs";

const FORA = new Set(["cadastrar_usuarios.html", "google7a51c72b558dfa77.html", "offline.html", "404.html", "link.html", "conta-acao.html", "rede.html"]);
const DA_EQUIPE = new Set(["admin.html"]);
const paginas = process.argv.slice(2).length ? process.argv.slice(2) : readdirSync(SITE).filter((f) => f.endsWith(".html") && !FORA.has(f)).sort();
const RUIDO = /ERR_CONNECTION_REFUSED|net::ERR_FAILED|Failed to load resource|tile\.openstreetmap|nominatim|gstatic|googleapis|firebasestorage|MetadataLookup|favicon|reCAPTCHA|recaptcha|App Check|appCheck|ERR_ABORTED|Could not reach Cloud Firestore|WebChannelConnection|\[App\]/i;
const achados = [];
const anotar = (pg, modo, tipo, txt) => { const k = `${pg} [${modo}] ${tipo}: ${txt}`; if (!achados.includes(k)) achados.push(k); };

for (const [modo, mobile, tema] of [["cel-claro", true, "claro"], ["cel-escuro", true, "escuro"], ...(process.env.SO_CEL ? [] : [["pc-claro", false, "claro"]])]) {
  for (const quem of ["ana", "admin"]) {
    const lista = paginas.filter((p) => (quem === "admin") === DA_EQUIPE.has(p));
    if (!lista.length) continue;
    const B = await navegador({ mobile });
    await B.ctx.addInitScript((t) => { try { localStorage.setItem("hf-chat-config", JSON.stringify({ ...(JSON.parse(localStorage.getItem("hf-chat-config") || "{}")), tema: t })); localStorage.setItem("hf-tema", t === "escuro" ? "dark" : "light"); } catch {} }, tema);
    const p = await entrar(B.ctx, quem, lista[0]);
    let atual = lista[0];
    p.on("pageerror", (e) => anotar(atual, modo, "ERRO JS", e.message.split("\n")[0]));
    p.on("console", (m) => { if (m.type() === "error" && !RUIDO.test(m.text())) anotar(atual, modo, "console", m.text().slice(0, 160)); });
    p.on("response", (r) => { const u = r.url(); if (u.startsWith(BASE) && r.status() === 404 && !/\/@|favicon/.test(u)) anotar(atual, modo, "404", u.replace(BASE, "")); });
    for (const pg of lista) {
      atual = pg;
      try { await p.goto(BASE + pg, { waitUntil: "load", timeout: 30000 }); } catch (e) { anotar(pg, modo, "não abriu", e.message.slice(0, 80)); continue; }
      await p.waitForTimeout(3500);
      const onde = new URL(p.url()).pathname.replace(/^\//, "");
      if (onde !== pg) { anotar(pg, modo, "foi para", p.url().replace(BASE, "")); if (/login\.html/.test(onde)) continue; }
      const r = await p.evaluate(() => {
        const w = innerWidth, out = {};
        const sw = Math.max(document.documentElement.scrollWidth, document.body?.scrollWidth || 0);
        if (sw > w + 2) {
          const largos = [...document.querySelectorAll("body *")].filter((e) => { const b = e.getBoundingClientRect(); const s = getComputedStyle(e); return b.width > 0 && b.right > w + 2 && s.position !== "fixed" && !e.closest("[style*='overflow'], .trilho, [class*=trilho], [class*=carrossel], [class*=fila], [class*=scroll]"); });
          out.lado = `${sw}px > ${w}px` + (largos[0] ? ` (${largos[0].tagName.toLowerCase()}.${String(largos[0].className).split(" ")[0]})` : "");
        }
        out.imgs = [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.src && !i.src.startsWith("data:") && getComputedStyle(i).display !== "none").map((i) => i.src.replace(location.origin + "/", "")).slice(0, 4);
        if (matchMedia("(pointer: coarse)").matches) {
          out.pequenos = [...document.querySelectorAll("button, a[href], [role=button]")].filter((e) => {
            const b = e.getBoundingClientRect(); if (!b.width || !b.height || b.bottom < 0 || b.top > innerHeight) return false;
            if (getComputedStyle(e).visibility === "hidden" || e.closest("p, li > p, .lead, small, footer")) return false;
            return b.width < 24 || b.height < 24;
          }).map((e) => (e.getAttribute("aria-label") || e.textContent || e.className || e.tagName).trim().slice(0, 30)).slice(0, 5);
        }
        return out;
      });
      if (r.lado) anotar(pg, modo, "rola para o lado", r.lado);
      for (const i of r.imgs || []) anotar(pg, modo, "imagem quebrada", i);
      if (r.pequenos?.length) anotar(pg, modo, "toque pequeno (<24px)", r.pequenos.join(" | "));
    }
    await B.browser.close();
  }
}
console.log(achados.length ? achados.join("\n") : "nada encontrado");
console.log(`\n${paginas.length} páginas, ${achados.length} achados`);
