// UM cartão para as seis vitrines (dono, 01/01/2027): foto 4:3, mesma largura e altura, nome numa linha e preço na última. E a foto do painel do Início.
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { navegador, entrar, BASE } from "./nav.mjs";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085"; initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
let falhas = 0; const ok = (c, t) => { console.log((c ? "ok   " : "FALHA ") + t); if (!c) falhas++; };
const T = Timestamp.now(), base = { bairro: "Centro", cidade: "Florianópolis", uf: "SC", cidadeIbge: 4205407, status: "ativo", telefone: "48999990000", fotos: [], criadoEm: T, atualizadoEm: T };
const CAT = { servicos: "limpeza", delivery: "pizza", lojinha: "roupas", saude: "medico", automotivo: "mecanica" }, PAG = { servicos: "servicos", delivery: "delivery", lojinha: "shopping", imoveis: "imoveis", saude: "saude", automotivo: "automotivo" };
const l = db.batch();
const DEZ = [...Array(10).keys()];
for (const t in CAT) for (const i of t === "saude" ? [0, 1, 2] : DEZ) l.set(db.doc(`negocios/vp${i}_${t}`), { ...base, donoId: `vp${i}${t}`, tipo: t, nome: i ? "Curto" : "Nome bem comprido que não cabe numa linha só do cartão", categoria: CAT[t], categorias: [CAT[t]], descricao: "x",
  ...(t === "delivery" ? { taxaEntrega: i * 5 } : t === "saude" ? { saude: { profissao: "medico", valorConsulta: i * 90 } } : { precoDesde: i * 50 }),
  itens: [{ nome: i ? "Blusa" : "<b>Camisa</b> de manga comprida com um nome enorme", preco: 80, precoAntigo: i === 1 ? 100 : 0, estoque: i === 2 ? 0 : 5 }] });
l.set(db.doc("planos/vp1servicos"), { plano: "premium", ate: Timestamp.fromMillis(Date.now() + 9e8), desde: T });
for (const i of DEZ) l.set(db.doc("anuncios/vp" + i), { ...base, tipo: "imovel", ativo: true, donoId: "vpi" + i, titulo: i ? "Casa" : "Casa enorme com vista para o mar e quintal", finalidade: ["venda", "aluguel", "temporada"][i % 3], categoria: "casa", preco: i * 900, quartos: i, area: 90 });
await l.commit();
const { browser, ctx } = await navegador({ mobile: true }); const p = await entrar(ctx, "ana"); const erros = []; p.on("pageerror", (e) => erros.push(e.message));
const larg = {};
for (const k in PAG) {
  await p.goto(`${BASE}${PAG[k]}.html`); await p.waitForSelector(".vt-pd", { timeout: 20000 }); await p.waitForTimeout(1500);
  const r = await p.evaluate(() => { const v = (e) => e.getBoundingClientRect(); const poucos = !document.querySelector("#vtDestaques .vt-pd"), L = [...document.querySelectorAll(poucos ? "#vtGrade" : ".vt-trilho")].map((t) => [...t.querySelectorAll(".vt-pd")]).filter((x) => x.length);
    const c = L.flat(); return { n: c.length, larguras: new Set(c.map((x) => Math.round(v(x).width))).size, w: Math.round(v(c[0]).width), html: !!document.querySelector(".vt-pd b b, .vt-pd .nm b"),
      foto: c.every((x) => { const f = v(x.querySelector(".ft")); return Math.abs(f.width / f.height - 4 / 3) < 0.03; }), altura: L.every((x) => new Set(x.map((y) => Math.round(v(y).height))).size === 1), poucos,
      bolinhas: document.querySelectorAll(".fl-bolhas").length, so: [...document.querySelectorAll(".vt-trilho")].some((t) => t.children.length < 3 && t.querySelector(".vt-pd")),
      nome: c.every((x) => v(x.querySelector(".nm")).height < 24), preco: c.every((x) => { const a = v(x.querySelector(".pd-preco")); return a.height > 0 && v(x).bottom - a.bottom < 15; }),
      tag: c.every((x) => x.querySelectorAll(".pd-tag").length <= 1), velho: document.querySelectorAll(".vt-cv, .vt-del, .vt-imo, .vt-prod").length, sobra: document.documentElement.scrollWidth - innerWidth }; });
  if (!r.poucos) larg[r.w] = 1;
  ok(!r.bolinhas && !r.so && r.poucos === (k === "saude"), `${k}: ${r.poucos ? "poucos perfis: direto para a lista" : "sem fileira de um cartão só"}`);
  ok(r.larguras === 1 && r.foto && r.altura && r.nome && r.preco && r.tag && !r.velho && !r.html && r.sobra <= 0, `${k}: foto 4:3, mesma altura, nome numa linha e preço embaixo (${JSON.stringify(r)})`);
  if (k === "servicos") ok(await p.locator(".vt-pd.hf-pl-premium .ft > .selo-pro").count() > 0, "quem tem plano leva o selo na foto");
  if (k === "lojinha") ok(/-20%/.test(await p.locator("#vitrine").innerText()), "desconto na etiqueta");
}
ok(Object.keys(larg).length === 1, "mesma largura nas seis vitrines: " + Object.keys(larg));
await p.goto(BASE + "servicos.html"); await p.waitForSelector(".vt-trilho .vt-pd"); await p.locator("#vitrine .vt-pd", { hasText: "Curto" }).first().click(); await p.waitForTimeout(900);
ok(await p.locator(".vt-modal, .vd").first().isVisible(), "tocar no cartão abre o negócio");
await p.goto(BASE + "index.html"); await p.waitForSelector(".hh-foto img"); await p.waitForTimeout(700);
ok(await p.evaluate(() => { const i = document.querySelector(".hh-foto img"); return i.naturalWidth > 0 && /painel-floripa/.test(i.currentSrc); }), "painel do Início com a foto livre");
ok(!erros.length, "sem erro na página " + erros.slice(0, 2)); await browser.close(); console.log(falhas ? falhas + " FALHA(S)" : "TUDO OK"); process.exit(falhas ? 1 : 0);
