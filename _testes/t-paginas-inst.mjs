// Páginas institucionais nacionais: barra entre páginas, Segurança, Diretrizes, Ajuda com temas, sem erros.
import { navegador, entrar, BASE } from "./nav.mjs";
const { browser, ctx } = await navegador({ mobile: true });
const erros = [];
const p = await entrar(ctx, "ana", "seguranca.html");
p.on("pageerror", (e) => erros.push(p.url() + " " + e.message));
p.on("console", (m) => { if (m.type() === "error" && !/favicon|Failed to load resource/.test(m.text())) erros.push(p.url() + " " + m.text()); });
const paginas = ["seguranca.html", "diretrizes.html", "ajuda.html", "sobre.html", "contato.html", "clientes.html", "profissionais.html", "socios-parcerias.html", "termos.html", "privacidade.html"];
for (const pg of paginas) {
  await p.goto(BASE + pg); await p.waitForTimeout(1300);
  const r = await p.evaluate(() => ({ nav: document.querySelectorAll(".nav-inst a").length, atual: document.querySelector('.nav-inst [aria-current="page"]')?.textContent, largura: document.documentElement.scrollWidth > innerWidth + 1, simbolosFaltando: [...document.querySelectorAll("use")].map((u) => u.getAttribute("href")).filter((h) => h.startsWith("#") && !document.getElementById(h.slice(1))) }));
  console.log(pg, JSON.stringify(r));
  await p.screenshot({ path: `saida/inst-${pg.replace(".html", "")}.png`, fullPage: true });
}
// Ajuda: link "mais procuradas" abre a pergunta; busca esconde os temas
await p.goto(BASE + "ajuda.html"); await p.waitForTimeout(1000);
await p.tap('.populares a[href="#p-planos"]'); await p.waitForTimeout(400);
console.log("pergunta aberta:", await p.evaluate(() => document.getElementById("p-planos").open));
await p.fill("#buscaFaq", "enquete"); await p.waitForTimeout(200);
console.log("busca:", await p.evaluate(() => ({ temas: document.getElementById("topicosAjuda").hidden, achadas: [...document.querySelectorAll(".faq details:not([hidden])")].map((d) => d.querySelector("summary").textContent) })));
// Topo limpo: voltar + título, sem menu nem abas
console.log("topo limpo:", await p.evaluate(() => ({ topo: getComputedStyle(document.querySelector(".leitura-topo")).display, menu: getComputedStyle(document.querySelector(".topo")).display, abas: getComputedStyle(document.querySelector(".nav-inst")).display, titulo: document.querySelector(".leitura-topo strong").textContent })));
// Menu com os itens novos (o menu continua nas outras páginas)
await p.evaluate(() => document.documentElement.classList.remove("limpo"));
await p.tap("#btnMenu"); await p.waitForTimeout(500);
console.log("menu:", await p.evaluate(() => [...document.querySelectorAll(".gaveta-item .rot")].map((r) => r.firstChild.textContent).join(" | ")));
// Sem WhatsApp nem e-mail: todo atendimento pelo Suporte
await p.keyboard.press("Escape");
const zaps = {};
for (const pg of paginas) { await p.goto(BASE + pg); await p.waitForTimeout(600); zaps[pg] = await p.evaluate(() => [...document.querySelectorAll('a[href*="wa.me"], a[href^="mailto:"]')].map((a) => a.id || a.textContent.trim().slice(0, 30))); }
console.log("whatsapp:", JSON.stringify(Object.fromEntries(Object.entries(zaps).filter(([, v]) => v.length))));
console.log("instagram no rodapé:", await p.evaluate(() => !!document.querySelector('.rodape-home a[href*="instagram"]')));
console.log("erros:", erros.length ? erros : "nenhum");
await browser.close();
