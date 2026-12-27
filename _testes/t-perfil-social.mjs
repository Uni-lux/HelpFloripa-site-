// Perfil e Social elegantes (14/11/2026): segurar uma publicação = prévia; tocar = lista rolando; capa 3:1 igual no seu
// perfil e no de quem visita; negócios em cartões; Social, Configurações e Notificações com o topo de app.
// Uso: node seed.mjs | tail -1 > saida/seed-ids.json && FIRESTORE_EMULATOR_HOST=127.0.0.1:8085 node dados-perfil.mjs && node t-perfil-social.mjs
import { navegador, entrar } from "./nav.mjs";
import { readFileSync } from "node:fs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const ids = JSON.parse(readFileSync("saida/seed-ids.json", "utf8"));
const erros = [];
const A = await navegador({ mobile: true });
const p = await entrar(A.ctx, "ana", "usuarios.html");
p.on("pageerror", (e) => erros.push(e.message));
await p.waitForSelector("#meuPerfil .pf-nome", { timeout: 25000 }); await p.waitForTimeout(3000);
const painel = await p.evaluate(() => ({ raio: parseFloat(getComputedStyle(document.querySelector("#meuPerfil > .pf2")).borderTopLeftRadius), capa: document.querySelector("#meuPerfil .pf-capa").getBoundingClientRect().height }));
ok(painel.raio >= 20 && painel.capa >= 140, "tema claro: perfil no painel de antes, com a capa alta (" + JSON.stringify(painel) + ")");
ok(await p.locator("#meuPerfil .pf-rosa").count() === 1, "rosinha do duo no seu perfil");
// segurar uma publicação
await p.evaluate(() => document.querySelector("#gradePosts .tile").scrollIntoView({ block: "center" })); await p.waitForTimeout(300);
const b = await p.locator("#gradePosts .tile").first().boundingBox();
await p.mouse.move(b.x + 30, b.y + 30); await p.mouse.down(); await p.waitForTimeout(650); await p.mouse.up(); await p.waitForTimeout(400);
ok(await p.locator(".pp-previa .ppv-cartao").count() === 1, "segurar abre a prévia grande");
ok(await p.locator(".pp-previa .ppv-acao").count() === 4, "prévia com Abrir, Salvar, Compartilhar e Copiar link");
ok(await p.locator("#folhaFeed.aberta").count() === 0, "segurar não abre a lista junto");
await p.goBack(); await p.waitForTimeout(500);
ok(await p.locator(".pp-previa").count() === 0, "voltar fecha a prévia");
// tocar: lista rolando
await p.locator("#gradePosts .tile").nth(2).click(); await p.waitForTimeout(1500);
const f = await p.evaluate(() => {
  const c = document.querySelector("#folhaFeed .folha-corpo"), it = [...document.querySelectorAll("#feedLista .pfd-item")];
  const r = it[2]?.getBoundingClientRect(), cr = c.getBoundingClientRect();
  return { n: it.length, terceira: r && Math.abs(r.top - cr.top) < 4, barra: !!it[2]?.querySelector(".interacoes") };
});
ok(f.n === 5, "lista com as 5 publicações (" + f.n + ")");
ok(f.terceira, "a lista abre na publicação tocada");
ok(f.barra, "a publicação aberta tem estrelas e ações");
await p.locator("#feedLista .pfd-item").nth(2).locator(".pfd-mais").click(); await p.waitForTimeout(400);
ok(await p.locator("text=Estatísticas").count() >= 1, "⋯ da sua publicação: Editar, Estatísticas, Apagar...");
await p.keyboard.press("Escape"); await p.waitForTimeout(300);
await p.goBack(); await p.waitForTimeout(600);
ok(await p.locator("#folhaFeed.aberta").count() === 0, "voltar fecha a lista");
// perfil de outra pessoa: capa igual e negócios em cartões
await p.goto(`http://127.0.0.1:5057/usuarios.html?perfil=${ids.bruno}`); await p.waitForSelector("#ppCabecalho .pf-nome", { timeout: 20000 }); await p.waitForTimeout(3000);
const v = await p.evaluate(() => {
  const r = document.querySelector("#ppCabecalho .pf-capa").getBoundingClientRect();
  const neg = [...document.querySelectorAll("#ppCabecalho [data-el=negocios] .vinculo")].map((x) => { const s = getComputedStyle(x.querySelector(".nome")); return { tipo: x.dataset.cat, nome: x.getAttribute("aria-label"), tam: x.querySelector(".avatar").getBoundingClientRect().height }; });
  return { capa: r.height, neg, sw: document.documentElement.scrollWidth, vw: innerWidth };
});
ok(v.capa >= 85, "capa no perfil de quem visita (sem foto: baixinha, " + Math.round(v.capa) + " px)");
ok(v.neg.length >= 1 && v.neg.every((n) => n.nome && n.tipo && n.tam <= 36), "negócios pequenos ao lado das redes, com o nome no botão (" + v.neg.map((n) => n.tipo).join(", ") + ")");
ok(v.sw <= v.vw, "sem passar da largura");
// Social, Configurações e Notificações: topo de app, sem a marca antiga
for (const [pg, tit] of [["social.html", "Meu diário"], ["configuracoes.html", "Configurações"], ["notificacoes.html", "Notificações"]]) {
  await p.goto("http://127.0.0.1:5057/" + pg); await p.waitForTimeout(3500);
  const t = await p.evaluate(() => ({ app: !!document.querySelector(".topo.topo-app"), marca: !!document.querySelector(".topo .marca"), tit: document.querySelector(".topo-tit")?.textContent || "",
    voltar: !!document.querySelector(".topo-app .icone-btn use[href='#i-voltar']"), sw: document.documentElement.scrollWidth, vw: innerWidth }));
  ok(t.app && !t.marca && t.tit.startsWith(tit) && t.voltar && t.sw <= t.vw, `${pg}: topo voltar · ${tit} (${t.tit})`);
  if (pg === "social.html") {
    ok(await p.locator("#duo:not([hidden]) .ak-linha").count() === 1, "Social: cartão do duo (Akai Ito) no Salão");
    await p.locator("#abaConexoes").click(); await p.waitForTimeout(300);
    const ceu = await p.evaluate(() => ({ atalhos: document.querySelectorAll("#secCuidado .cd-i").length, cartoes: document.querySelectorAll("#rede .pessoa").length,
      filtros: document.querySelectorAll("#filtros button").length }));
    ok(ceu.atalhos === 4 && ceu.cartoes === 3 && ceu.filtros === 4, `Social: 4 atalhos, 3 pessoas e 4 filtros (só os grupos que têm alguém) (${JSON.stringify(ceu)})`);
    await p.locator('#filtros button[data-cat="familia"]').click(); await p.waitForTimeout(300);
    ok(await p.locator("#rede .pessoa").count() === 1 && await p.locator("#duo").isHidden(), "Social: filtro Família mostra só o grupo");
    await p.locator('#filtros button:not([data-cat])').click(); await p.waitForTimeout(300);
  }
}
ok(!erros.length, "sem erros" + (erros.length ? ": " + erros.join(" | ") : ""));
await A.browser.close();
