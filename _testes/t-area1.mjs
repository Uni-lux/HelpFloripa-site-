// Revisão da área 1 (25/12/2026): páginas de acesso e institucionais. Confere o que o visitante lê (nada inventado nem
// antigo), o Automotivo em todos os lugares, o celular compacto e a página 404. Não usa login. Uso: node t-area1.mjs
import { navegador, BASE } from "./nav.mjs";
const { browser, ctx } = await navegador({ mobile: true });
let bom = 0, ruim = 0; const ok = (n, v, x = "") => { v ? bom++ : ruim++; console.log(v ? "ok  " : "FALHOU", n, v ? "" : x); };
const INST = ["ajuda", "clientes", "como-ordenamos", "contato", "diretrizes", "privacidade", "profissionais", "seguranca", "sobre", "socios-parcerias", "termos"];
const VELHO = /login pelo Google|Mais escolhido|Ninguém dá estrelas|aviso amarelo|tem até 30\/11|antigo SOS|Tudo gratuito|média das publicações/i;
const p = await ctx.newPage(); const erros = []; p.on("pageerror", (e) => erros.push(p.url() + " " + e.message));
await p.setViewportSize({ width: 360, height: 740 });
const textos = {};
for (const f of INST) {
  await p.goto(BASE + f + ".html", { waitUntil: "load" }); await p.waitForTimeout(500);
  const r = await p.evaluate(() => ({ txt: document.body.textContent, largo: document.documentElement.scrollWidth, rod: !!document.querySelector('.rodape-home a[href="automotivo.html"]'),
    faltam: [...document.querySelectorAll("use")].map((u) => u.getAttribute("href")).filter((h) => h.startsWith("#") && !document.getElementById(h.slice(1))),
    ancoras: [...document.querySelectorAll('main a[href^="#"]')].map((a) => a.getAttribute("href")).filter((h) => h.length > 1 && !document.getElementById(h.slice(1))) }));
  textos[f] = r.txt;
  ok(f + ": cabe em 360 px, Automotivo no rodapé, ícones e atalhos existem, sem texto velho", r.largo <= 361 && r.rod && !r.faltam.length && !r.ancoras.length && !VELHO.test(r.txt), JSON.stringify({ l: r.largo, rod: r.rod, f: r.faltam, a: r.ancoras, v: r.txt.match(VELHO)?.[0] }));
}
ok("privacidade diz da verificação, das ligações e de quem envia os e-mails", /selfie/.test(textos.privacidade) && /ligações não são gravados/.test(textos.privacidade) && /Resend/.test(textos.privacidade));
for (const f of ["clientes", "profissionais", "sobre"]) {
  await p.goto(BASE + f + ".html"); await p.waitForTimeout(500);
  const alvo = await p.evaluate(() => { const c = document.querySelector(".card-info.automotivo"); if (!c) return null; c.scrollIntoView({ block: "center" }); const b = c.getBoundingClientRect(), i = c.querySelector(".ic").getBoundingClientRect(), s = c.querySelector("strong").getBoundingClientRect();
    return { lado: i.right < s.left && Math.abs(i.top - s.top) < 20, toque: document.elementFromPoint(b.left + 20, b.bottom - 12)?.closest("a")?.getAttribute("href") || "" }; });
  ok(f + ": cartão do Automotivo com o ícone ao lado e tocável inteiro", alvo?.lado && /automotivo/.test(alvo.toque), JSON.stringify(alvo));
}
await p.goto(BASE + "login.html"); await p.waitForTimeout(500);
ok("login: links de baixo sem ponto solto", await p.evaluate(() => [...document.querySelectorAll(".links-acesso a")].every((a) => ["none", "normal"].includes(getComputedStyle(a, "::before").content))));
await p.goto(BASE + "pasta/oficina-x").catch(() => {}); await p.waitForTimeout(900);
ok("404 dentro de uma pasta: a busca do Início, sem escolher a área", await p.evaluate(() => !!document.getElementById("termo") && !document.querySelector("select")));
for (const [de, para] of [["automotvo", "/automotivo.html"], ["corridas", "/entregas.html"], ["suport", "/suporte.html"], ["zzzzqqqq", ""]]) {
  await p.goto(BASE + de).catch(() => {}); await p.waitForTimeout(400);
  const s = await p.evaluate(() => { const a = document.getElementById("sugestao"); return a.hidden ? "" : new URL(a.href).pathname; });
  ok(`404: /${de} sugere ${para || "nada"}`, s === para, s);
}
await p.goto(BASE + "404.html"); await p.waitForTimeout(400);
ok("404 sem endereço: não mostra o quadro vazio", await p.evaluate(() => getComputedStyle(document.getElementById("endereco")).display === "none"));
// Estilo do app (pedido do dono): barra com voltar e a marca, título numa linha só, sem a foto da ponte (sem autorização)
for (const f of ["cadastre-se", "recuperar-senha", "conta-acao"]) {
  await p.goto(BASE + f + ".html"); await p.waitForTimeout(700);
  const r = await p.evaluate(() => { const h = [...document.querySelectorAll("h1")].find((x) => x.offsetParent), b = document.querySelector(".marca-topo").getBoundingClientRect(); return { linhas: Math.round(h.getBoundingClientRect().height / parseFloat(getComputedStyle(h).lineHeight || 28)) || h.getBoundingClientRect().height, alt: h.getBoundingClientRect().height, meio: Math.abs((b.left + b.right) / 2 - innerWidth / 2), topo: b.top, logo: !!document.querySelector(".marca-hf.no-cartao") }; });
  ok(f + ": barra com a marca no meio e título numa linha", r.alt < 42 && r.meio < 4 && r.topo < 10 && !r.logo, JSON.stringify(r));
}
const { readdirSync, readFileSync, existsSync } = await import("node:fs");
const raiz = new URL("..", import.meta.url).pathname;
const comFoto = readdirSync(raiz).filter((x) => /\.(html|css|js)$/.test(x) && /ponte-help/.test(readFileSync(raiz + x, "utf8")));
ok("a foto da ponte sem autorização saiu de tudo", !existsSync(raiz + "ponte-help.webp") && !existsSync(raiz + "ponte-help-800.webp") && !comFoto.length, comFoto.join());
const icone = await p.goto(BASE + "conta-acao.html").then(() => p.waitForTimeout(700)).then(() => p.evaluate(() => { const i = document.getElementById("resIcone").getBoundingClientRect(), h = document.getElementById("resTitulo").getBoundingClientRect(); return { lado: i.right < h.left, dif: Math.abs((i.top + i.bottom) / 2 - (h.top + h.bottom) / 2) }; }));
ok("ícone na linha do título", icone.lado && icone.dif < 3, JSON.stringify(icone));
ok("sem erro de JavaScript", !erros.length, erros.join("\n"));
await browser.close(); console.log(`${bom} ok, ${ruim} falhas`); process.exit(ruim ? 1 : 0);
