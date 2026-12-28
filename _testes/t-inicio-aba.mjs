// 28/12/2026 (9 prints do dono): Início como aba viva, barra de baixo parada, menu lateral (painel na hora, aberto ao voltar, rodapé) e botões que vão
// direto ao destino. node t-inicio-aba.mjs [aba] [barra] [menu] [direto] [preso] [claro] (precisa do seed e do dados-perfil)
import { navegador, entrar, BASE, USUARIOS as U } from "./nav.mjs";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085"; initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
let ruim = 0; const args = process.argv.slice(2), claro = args.includes("claro"), partes = args.filter((x) => x !== "claro"), quer = (k) => !partes.length || partes.includes(k);
const ok = (c, t) => { console.log(`${c ? "✔" : "✘"} ${t}`); if (!c) ruim++; };
async function abrir(quem, pag, w = 360) {
  const n = await navegador({ mobile: true, rede: true }); if (claro) await n.ctx.addInitScript(() => { try { localStorage.setItem("hf-chat-config", JSON.stringify({ tema: "claro" })); } catch {} });
  const p = await entrar(n.ctx, quem); await p.setViewportSize({ width: w, height: 740 }); const erros = []; p.on("pageerror", (e) => erros.push(e.message));
  const q = (re) => p.frames().filter((f) => f.parentFrame() && re.test(f.url())).pop();
  const ate = async (f, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { try { if (await f()) return true; } catch {} await p.waitForTimeout(80); } return false; };
  if (pag) await p.goto(BASE + pag);
  return { ...n, p, q, ate, erros, foto: (x) => p.screenshot({ path: `saida/aba-${x}${claro ? "-claro" : ""}.png` }) };
}
const INI = /index\.html/, PERF = /usuarios\.html/;
const cheio = (f) => f.evaluate(() => document.querySelectorAll("#trilhoNovos .mini:not(.esqueleto)").length > 0);
const atual = (p) => p.evaluate(() => window.__hfShell.atual);

async function aba() {
  const a = await abrir("ana", "index.html"), { p, q, ate } = a;
  // já entrou neste aparelho: o Início abre dentro da rede
  await p.evaluate(() => localStorage.setItem("hf-barra-av", "A")); await p.goto(BASE + "index.html?origem=app");
  ok(await ate(() => /rede\.html\?aba=inicio/.test(p.url())), "endereço do Início abre a rede, na aba Início");
  ok(await ate(() => cheio(q(INI))), "listas do Início aparecem"); await a.foto("inicio");
  ok(await ate(() => p.evaluate(() => !document.getElementById("carregandoRede")), 4000), "Carregando some");
  await q(INI).evaluate(() => { window.__marca = 1; scrollTo(0, 500); }); await p.waitForTimeout(400);
  await p.evaluate(() => window.__hfShell.ir("perfil")); await ate(async () => (await atual(p)) === "perfil"); await ate(() => !!q(PERF)?.evaluate(() => !!document.querySelector("#barraRede [data-barra=inicio]")));
  await p.waitForTimeout(800); const t = Date.now(); await q(PERF).tap("#barraRede [data-barra=inicio]"); await ate(async () => (await atual(p)) === "inicio");
  const v = await q(INI).evaluate(() => [window.__marca, Math.round(scrollY)]); ok(v[0] === 1 && v[1] === 500, `tocar no Início não recarrega e mantém a rolagem (${v}, ${Date.now() - t} ms)`);
  // cartão abre por cima e volta ao mesmo lugar
  await q(INI).evaluate(() => { scrollTo(0, 300); document.querySelector("#trilhoNovos .mini a, #trilhoNovos a.mini, #trilhoNovos .mini").click(); });
  ok(await ate(() => p.evaluate(() => !!document.querySelector(".pagina-cima.por-cima"))), "cartão abre por cima");
  await p.waitForTimeout(900); for (let i = 0; i < 2 && await p.evaluate(() => !!document.querySelector(".pagina-cima.por-cima")); i++) { await p.goBack(); await p.waitForTimeout(900); }
  ok((await q(INI).evaluate(() => window.__marca)) === 1 && (await atual(p)) === "inicio", "voltar cai no mesmo Início");
  // lugar escolhido: refaz sem recarregar
  await q(INI).evaluate(() => { localStorage.setItem("hf-busca-local", JSON.stringify({ uf: "SC", cidade: "Florianópolis", cidadeIbge: 4205407 })); dispatchEvent(new StorageEvent("storage", { key: "hf-busca-local" })); });
  ok(await ate(async () => /Florianópolis|Santa Catarina/.test(await q(INI).innerText("#t-secNovos")), 6000) && (await q(INI).evaluate(() => window.__marca)) === 1, "trocar o lugar refaz as listas sem recarregar");
  // segunda abertura com o servidor muito lento: a cópia aparece na hora
  await p.waitForTimeout(1500); await a.ctx.route(/127\.0\.0\.1:8085/, async (r) => { await new Promise((k) => setTimeout(k, 6000)); r.continue().catch(() => {}); });
  await p.goto(BASE + "rede.html?aba=inicio"); const t2 = Date.now(); ok(await ate(() => cheio(q(INI)), 5000), `com o servidor 6 s atrasado a lista já aparece (${Date.now() - t2} ms)`);
  ok(!a.erros.length, `sem erro ${a.erros.slice(0, 3).join(" | ")}`); await a.browser.close();
}
async function preso() {
  // O servidor nunca responde: diz que não carregou em vez de retângulos cinzas para sempre.
  const a = await abrir("bruno", null), { p, ate } = a; await a.ctx.addInitScript(() => { localStorage.setItem("hf-sem-rede", "1"); });
  await a.ctx.route(/127\.0\.0\.1:8085/, () => {}); await p.goto(BASE + "index.html");
  ok(await ate(() => p.locator("#inicioSemResposta").isVisible(), 55000), "sem resposta: Não deu para carregar + Tentar de novo"); await a.foto("preso");
  await a.ctx.unroute(/127\.0\.0\.1:8085/); await p.reload(); ok(await ate(() => cheio(p.mainFrame()), 25000), "com o servidor de volta, carrega"); await a.browser.close();
}
async function barra() {
  const a = await abrir("ana", "rede.html?aba=inicio"), { p, q, ate } = a; await ate(() => cheio(q(INI)));
  for (const [k, re] of [["inicio", INI], ["diario", /feed\.html/], ["comunidade", /mural\.html/], ["perfil", PERF], ["mensagens", /mensagens\.html/]]) {
    await p.evaluate((x) => window.__hfShell.ir(x), k); await ate(() => q(re)?.evaluate(() => !!document.querySelector("#barraRede"))); await p.waitForTimeout(1500);
    const v = await q(re).evaluate(async () => { document.body.style.minHeight = "3000px"; const pe = () => { const r = document.getElementById("barraRede").getBoundingClientRect(); return Math.round(innerHeight - r.bottom); }; const l = []; for (let y = 0; y <= 700; y += 35) { scrollTo(0, y); await new Promise((r) => requestAnimationFrame(r)); l.push(pe()); } const t = document.querySelector("header.topo")?.getBoundingClientRect(); await new Promise((r) => setTimeout(r, 400)); l.push(pe()); document.body.style.minHeight = ""; scrollTo(0, 0); return { b: [...new Set(l)], topo: t && Math.round(t.bottom) }; });
    ok(v.b.length === 1 && Math.abs(v.b[0]) <= 1, `${k}: barra parada ao rolar (${v.b}; topo termina em ${v.topo})`);
  }
  // Diário no app: a página rolou e a tela do app cobriu no meio do gesto
  const d = q(/feed\.html/); await p.evaluate(() => window.__hfShell.ir("diario")); await p.waitForTimeout(800);
  ok(await d.evaluate(async () => { document.body.style.minHeight = "3000px"; scrollTo(0, 400); await new Promise((r) => setTimeout(r, 60)); document.documentElement.classList.add("app-cobre"); scrollTo(0, 460); await new Promise((r) => setTimeout(r, 300)); const t = document.querySelector("header.topo").style.transform; document.documentElement.classList.remove("app-cobre"); return !t; }), "app cobre no meio da rolagem: o topo volta ao lugar");
  await a.browser.close();
}
async function menu() {
  const a = await abrir("bruno", "rede.html?aba=inicio"), { p, q, ate } = a; const i = () => q(INI);
  await db.doc(`admins/${U.bruno}`).set({ papel: "suporte", nome: "Bruno" });
  try {
    await p.evaluate(() => Object.keys(localStorage).filter((k) => /hf-equipe/.test(k)).forEach((k) => localStorage.removeItem(k))); await p.reload(); await ate(() => cheio(i()));
    ok(await ate(() => p.evaluate((u) => /"eh":true/.test(localStorage.getItem("hf-equipe-" + u) || ""), U.bruno), 12000), "a equipe é conferida antes de abrir o menu");
    // aberto na primeira fração, com o servidor atrasado
    await a.ctx.route(/127\.0\.0\.1:(8085|9099)/, async (r) => { await new Promise((k) => setTimeout(k, 4000)); r.continue().catch(() => {}); });
    await p.reload(); await ate(() => i()?.evaluate(() => !!document.getElementById("btnMenu") && !!window.__hfFecharMenu), 9000);
    const na = await i().evaluate(() => { document.getElementById("btnMenu").click(); return { painel: !!document.getElementById("gavetaPainel"), nome: document.querySelector("#gaveta").innerText.slice(0, 60) }; });
    ok(na.painel && /Bruno/.test(na.nome) && !/Entrar/.test(na.nome), `menu completo no primeiro desenho: ${JSON.stringify(na)}`);
    await a.ctx.unroute(/127\.0\.0\.1:(8085|9099)/); await p.waitForTimeout(700); await a.foto("menu");
    await i().evaluate(() => { const g = document.getElementById("gaveta"); g.scrollTop = 9999; }); await p.waitForTimeout(300); await a.foto("menu-pe");
    const pe = await i().evaluate(() => { const r = document.querySelector(".gaveta-rodape"); return { t: r.innerText.replace(/\s+/g, " "), img: [...r.querySelectorAll(".gaveta-unilux img")].filter((x) => x.offsetWidth).length, linha: new Set([...r.querySelectorAll(".links a")].map((x) => Math.round(x.getBoundingClientRect().top))).size, larga: r.scrollWidth <= r.clientWidth }; });
    ok(/Termos Privacidade Contato Instagram/.test(pe.t) && !/uma marca/.test(pe.t) && /CNPJ/.test(pe.t) && pe.img === 1 && pe.linha === 1 && pe.larga, `rodapé: ${JSON.stringify(pe)}`);
    // três páginas seguidas pelo menu, sem reabrir
    for (const href of ["notas.html", "configuracoes.html", "ajuda.html", "admin.html"]) {
      const r0 = await i().evaluate((h) => { const x = document.querySelector(`#gaveta a[href^="${h}"]`); if (!x) return null; x.scrollIntoView({ block: "center" }); const y = Math.round(document.getElementById("gaveta").scrollTop); x.click(); return y; }, href);
      if (r0 === null) { ok(false, href + " não está no menu"); continue; }
      const abriu = await ate(() => p.evaluate((h) => [...document.querySelectorAll(".pagina-cima.por-cima iframe, iframe.pagina-cima.por-cima")].some((f) => f.contentWindow.location.pathname.endsWith(h)), href), 12000);
      await p.waitForTimeout(700); await p.goBack(); const v = async () => i().evaluate(() => [document.body.classList.contains("gaveta-aberta"), Math.round(document.getElementById("gaveta").scrollTop)]);
      await ate(() => p.evaluate(() => !document.querySelector(".pagina-cima.por-cima")), 5000); await p.waitForTimeout(300); const x = await v();
      ok(abriu && x[0] && x[1] === r0, `${href}: abre por cima (${abriu}) e o voltar cai no menu aberto, no mesmo lugar (${x} / ${r0})`);
    }
    await p.goBack(); await p.waitForTimeout(600); ok(!(await i().evaluate(() => document.body.classList.contains("gaveta-aberta"))) && (await atual(p)) === "inicio", "voltar com o menu aberto só fecha o menu");
    // item que é uma aba
    await i().evaluate(() => document.getElementById("btnMenu").click()); await p.waitForTimeout(500); await p.evaluate(() => window.__hfShell.ir("mensagens")); await ate(async () => (await atual(p)) === "mensagens"); await p.waitForTimeout(700);
    ok(!(await i().evaluate(() => document.body.classList.contains("gaveta-aberta"))) && (await atual(p)) === "mensagens", "trocar de aba com o menu aberto: vai e fecha o menu");
    // fora da rede: volta com o menu aberto
    await p.evaluate(() => localStorage.setItem("hf-sem-rede", "1")); await a.ctx.addInitScript(() => localStorage.setItem("hf-sem-rede", "1"));
    await p.goto(BASE + "servicos.html"); await p.waitForTimeout(1500); await p.click("#btnMenu"); await p.waitForTimeout(500); await p.evaluate(() => document.querySelector('#gaveta a[href^="notas.html"]').click()); await p.waitForURL(/notas/); await p.waitForTimeout(900); await p.goBack(); 
    ok(await ate(() => p.evaluate(() => document.body.classList.contains("gaveta-aberta")), 8000), "fora da rede o menu também está aberto ao voltar");
    ok(!a.erros.length, `sem erro ${a.erros.slice(0, 3).join(" | ")}`);
  } finally { await db.doc(`admins/${U.bruno}`).delete(); }
  await a.browser.close();
}
// Anota, quadro a quadro, o que a pessoa vê: a página de cima, a tampa ou a aba.
const olhar = (p) => p.evaluate(() => { window.__v = []; window.__olha = true; const t0 = performance.now(); const f = () => { if (!window.__olha) return; const c = document.querySelector(".pagina-cima.por-cima"), e = document.querySelector(".hf-flash-espera"), pc = document.querySelector(".hf-quadro.por-cima:not(.pagina-cima), .perfil-cima"); let k; if (e) k = "tampa"; else if (c) k = "cima:" + (c.contentWindow || c.querySelector("iframe").contentWindow).location.pathname.split("/").pop(); else { k = window.__hfShell.atual; try { const d = document.querySelector(".hf-quadro.ativo").contentDocument; if (k === "mensagens") k += d.body.classList.contains("chat-aberto") ? ":conversa" : ":lista"; } catch {} } if (window.__v.at(-1)?.[0] !== k) window.__v.push([k, Math.round(performance.now() - t0)]); requestAnimationFrame(f); }; f(); });
const visto = (p) => p.evaluate(() => { window.__olha = false; return window.__v; });
async function direto() {
  const a = await abrir("ana", "rede.html?aba=perfil"), { p, q, ate } = a; await ate(() => q(PERF)?.evaluate(() => !!document.querySelector("#barraRede"))); await p.waitForTimeout(9000); // as outras abas carregam
  const s = [U.ana, U.bruno].sort().join("_");
  // Meu diário (por cima) → conversa
  await q(PERF).evaluate(() => window.__hfIrPagina ? window.__hfIrPagina("social.html") : (location.href = "social.html")); await ate(() => p.evaluate(() => !!document.querySelector(".pagina-cima.por-cima"))); await p.waitForTimeout(1500);
  await olhar(p); await p.evaluate((id) => window.__hfShell.abrirConversa(id), s); await ate(() => p.evaluate(() => window.__v.at(-1)[0] === "mensagens:conversa"), 15000); await p.waitForTimeout(900); let v = await visto(p);
  ok(!v.some(([k]) => k === "perfil" || k === "mensagens:lista" || k === "inicio") && v.at(-1)[0] === "mensagens:conversa", `Meu diário → conversa direto: ${JSON.stringify(v)}`);
  // página por cima → outra aba
  await p.evaluate(() => window.__hfShell.ir("perfil")); await p.waitForTimeout(1200); await q(PERF).evaluate(() => { const l = document.createElement("a"); l.href = "configuracoes.html"; document.body.append(l); l.click(); l.remove(); }); await ate(() => p.evaluate(() => !!document.querySelector(".pagina-cima.por-cima"))); await p.waitForTimeout(1200);
  await olhar(p); await p.evaluate(() => window.__hfShell.ir("comunidade")); await ate(async () => (await atual(p)) === "comunidade" && await p.evaluate(() => !document.querySelector(".pagina-cima.por-cima"))); await p.waitForTimeout(700); v = await visto(p);
  ok(!v.some(([k]) => k === "perfil") && v.at(-1)[0] === "comunidade", `Configurações → Comunidade direto: ${JSON.stringify(v)}`);
  // vitrine que nasce com o perfil do negócio
  await p.evaluate(() => window.__hfShell.ir("inicio")); await ate(() => cheio(q(INI))); await p.waitForTimeout(600);
  await q(INI).evaluate((u) => { const l = document.createElement("a"); l.href = `servicos.html?negocio=${u}_servicos`; document.body.append(l); l.click(); l.remove(); }, U.bruno);
  await ate(() => p.evaluate(() => !!document.querySelector(".pagina-cima.por-cima")), 12000); const ja = await p.evaluate(() => { const c = document.querySelector(".pagina-cima.por-cima"), d = (c.contentDocument || c.querySelector("iframe").contentDocument); return !!d.querySelector(".vt-modal, .vd"); }); ok(ja, "vitrine só aparece já com o perfil do negócio aberto"); await a.foto("negocio");
  await p.goBack(); await p.waitForTimeout(900); if (await p.evaluate(() => !!document.querySelector(".pagina-cima.por-cima"))) { await p.goBack(); await p.waitForTimeout(900); }
  // publicação vista de outra página: no Diário já carregado
  const post = (await db.collection("diario").limit(20).get()).docs.find((d) => d.data().autorId !== U.ana && !d.data().guardado);
  if (post) { const n0 = p.frames().filter((f) => /feed\.html/.test(f.url())).length; await q(INI).evaluate((id) => { const l = document.createElement("a"); l.href = "feed.html?post=" + id; document.body.append(l); l.click(); l.remove(); }, post.id); ok(await ate(() => q(/feed\.html/).evaluate(() => !!document.querySelector(".visor-exp")), 12000) && p.frames().filter((f) => /feed\.html/.test(f.url())).length === n0, "link de publicação abre no Diário já carregado"); await p.goBack(); await p.waitForTimeout(900); ok((await atual(p)) === "inicio", `voltar cai no Início (${await atual(p)})`); }
  ok(!a.erros.length, `sem erro ${a.erros.slice(0, 3).join(" | ")}`); await a.browser.close();
}
for (const [k, f] of Object.entries({ aba, barra, menu, direto, preso })) if (quer(k)) try { await f(); } catch (e) { ok(false, `${k}: ${e.stack.slice(0, 500)}`); }
console.log(ruim ? `${ruim} falha(s)` : "tudo certo"); process.exit(ruim ? 1 : 0);
