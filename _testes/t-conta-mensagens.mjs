// Configurações da conta em páginas (mesmo estilo das do Mensagens) e tudo editado sem sair da aba Mensagens (23/12/2026).
// Uso: FUNCOES=1 ./emulador.sh && node seed.mjs && node t-conta-mensagens.mjs [pagina|mensagens|rede]
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore } from "firebase-admin/firestore";
import { navegador, entrar, BASE, USUARIOS as U } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const parte = process.argv[2] || "", faz = (n) => !parte || parte === n;
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const ate = async (fn, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await Promise.resolve(fn()).catch(() => false)) return true; await espera(120); } return false; };
const conta = async (u) => (await db.doc(`usuarios/${u}`).get()).data() || {};
const erros = [];
if (faz("pagina")) {
  const A = await navegador({ mobile: true }), p = await entrar(A.ctx, "ana", "configuracoes.html"); p.setDefaultTimeout(9000); p.on("pageerror", (e) => erros.push(e.message));
  await p.addStyleTag({ content: "#hfPushConvite{display:none!important}" });
  await p.waitForSelector("#cfgvInicio:not([hidden]) .cfgv-ir"); await espera(1200);
  await p.screenshot({ path: "saida/conta-menu.png", fullPage: true });
  ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "menu cabe na largura da tela");
  for (const k of ["conta", "seguranca", "privacidade", "notificacoes", "aparencia", "publicacoes", "termos", "encerrar"]) {
    await p.click(`[data-ir="${k}"]`); const vis = await p.locator(`.cfgv-pag[data-pag="${k}"]`).isVisible(), t = await p.textContent("#cfgvTitulo");
    ok(vis && t !== "Configurações" && !(await p.locator("#cfgvInicio").isVisible()), `página ${k}: "${t}"`);
    await p.screenshot({ path: `saida/conta-${k}.png` });
    if (k === "conta") await p.goBack(); else await p.click(".topo [data-voltar]");
    ok(await ate(() => p.locator("#cfgvInicio").isVisible()), `voltar da página ${k} cai no menu`);
  }
  await p.click('[data-ir="conta"]');
  ok(/ana/.test(await p.textContent("#cfgMeuEmailTxt")), "e-mail da conta em Dados da conta");
  await p.click("#cfgCelular"); await p.waitForSelector("#folhaCelular.aberta"); await p.fill("#celNumero", "489912"); await p.click("#celSalvar"); await espera(300);
  ok(await p.locator("#folhaCelular.aberta").count() === 1, "número incompleto não salva");
  await p.fill("#celNumero", "48991234567"); await p.screenshot({ path: "saida/conta-celular.png" }); await p.click("#celSalvar");
  ok(await ate(async () => (await conta(U.ana)).telefone === "(48) 99123-4567") && await ate(async () => (await p.textContent("#cfgCelularTxt")) === "(48) 99123-4567"), "celular salvo e à mostra");
  await p.click("#cfgNasc"); ok(await ate(() => p.locator("#folhaNasc.aberta, .hf-confirma-fundo").first().isVisible()), "nascimento abre"); await p.keyboard.press("Escape"); await espera(600);
  await p.click('[data-escolha="cfgGenero"]');
  await p.waitForSelector("#folhaOpcoes.aberta"); await espera(300); await p.screenshot({ path: "saida/conta-genero.png" });
  await p.locator("#opcoesCorpo button", { hasText: "Feminino" }).click();
  ok(await ate(async () => (await conta(U.ana)).genero === "f"), "gênero gravado pela lista");
  ok(await ate(async () => (await p.textContent('[data-val="cfgGenero"]')) === "Feminino"), "a linha mostra o valor de agora");
  await espera(700);
  ok(await p.locator('.cfgv-pag[data-pag="conta"]').isVisible(), "escolher não sai da página");
  await p.click(".topo [data-voltar]"); await ate(() => p.locator("#cfgvInicio").isVisible());
  await p.click('[data-ir="aparencia"]'); await p.click('[data-escolha="cfgTema"]'); await p.waitForSelector("#folhaOpcoes.aberta");
  await p.locator("#opcoesCorpo button", { hasText: "Escuro" }).click(); await espera(500);
  ok(await p.evaluate(() => document.documentElement.dataset.theme === "dark"), "tema muda na hora");
  await p.click(".topo [data-voltar]"); await ate(() => p.locator("#cfgvInicio").isVisible());
  ok((await p.textContent("#resTema")) === "Escuro", "resumo do tema no menu"); await p.screenshot({ path: "saida/conta-menu-escuro.png" });
  await p.click("#cfgEditar"); await p.waitForSelector("#folhaEditar.aberta");
  ok(p.url().includes("configuracoes.html"), "Editar perfil abre ali mesmo");
  await p.locator("#folhaEditar [data-fechar]").first().click(); await espera(400);
  for (const [h, alvo] of [["endereco", "#folhaEndereco.aberta"], ["notificacoes", "#folhaPush.aberta"], ["diario", '.cfgv-pag[data-pag="publicacoes"]:not([hidden])'], ["editar", "#folhaEditar.aberta"]]) {
    await p.goto("about:blank"); await p.goto(BASE + "configuracoes.html#" + h);
    ok(await p.waitForSelector(alvo, { timeout: 12000 }).then(() => true, () => false), `link direto #${h}`);
  }
  await A.browser.close();
}
// O mesmo roteiro na página sozinha e dentro da rede (rede.html)
for (const modo of ["mensagens", "rede"].filter(faz)) {
  const A = await navegador({ mobile: true, rede: modo === "rede" }), pg = await entrar(A.ctx, "bruno", modo === "rede" ? "rede.html?aba=mensagens" : "mensagens.html"); pg.setDefaultTimeout(10000); pg.on("pageerror", (e) => erros.push(modo + ": " + e.message));
  let p = pg;
  if (modo === "rede") { await ate(async () => { p = pg.frames().find((f) => /mensagens\.html/.test(f.url())); return !!p; }); }
  await p.addStyleTag({ content: "#hfPushConvite{display:none!important}" }); if (p !== pg) await pg.addStyleTag({ content: "#hfPushConvite{display:none!important}" });
  await p.waitForSelector("#listaConversas .conv-item"); await espera(1500);
  await p.click("#btnConfig"); await p.waitForSelector("#painelConfig.aberto"); await espera(500);
  const q = async () => { let f; await ate(async () => { f = pg.frames().find((x) => /configuracoes\.html/.test(x.url())); return !!f; }); return f; };
  const aberto = () => p.evaluate(() => document.querySelector(".painel.aberto")?.id || "");
  // 1) editar perfil
  await p.click('[data-conta="editar"]'); let f = await q();
  await f.waitForSelector("#folhaEditar.aberta", { timeout: 20000 }); await espera(500);
  ok(await aberto() === "painelConta", `${modo}: Editar perfil abre dentro do Mensagens`); await pg.screenshot({ path: `saida/conta-${modo}-editar.png` });
  const prof = "Pintor " + Date.now() % 1000, bio = "Bio de teste " + Date.now();
  await f.fill("#edBio", bio); await f.fill("#edProfissao", prof); await f.click("#edSalvar");
  ok(await ate(async () => await aberto() === "painelConfig", 15000), `${modo}: salvou e voltou para as Configurações do Mensagens`);
  ok((await conta(U.bruno)).bio === bio && (await conta(U.bruno)).profissao === prof, `${modo}: gravado de verdade`);
  await espera(900);
  // 2) de novo, desistindo
  await p.click('[data-conta="editar"]'); await f.waitForSelector("#folhaEditar.aberta"); await espera(400); await f.locator("#folhaEditar [data-fechar]").first().click();
  ok(await ate(async () => await aberto() === "painelConfig"), `${modo}: fechar sem salvar também volta`); await espera(900);
  // 3) configurações da conta: menu → página → voltar → voltar
  await p.locator('.cfg-ir[data-conta=""]').click(); await f.waitForSelector("#cfgvInicio:not([hidden])"); await espera(500);
  ok(await aberto() === "painelConta" && !(await f.locator("#cfgSair").isVisible()) && !(await f.locator("#barraRede").count()), `${modo}: menu da conta sem barra nem botão repetido`);
  await pg.screenshot({ path: `saida/conta-${modo}-menu.png` });
  await f.click('[data-ir="seguranca"]'); await f.click("#cfgSenha"); await f.waitForSelector("#folhaSenha.aberta"); await espera(400);
  await f.locator("#folhaSenha [data-fechar]").first().click(); await espera(700);
  ok(await f.locator('.cfgv-pag[data-pag="seguranca"]').isVisible(), `${modo}: fechar a senha fica na página da senha`);
  await f.click(".topo [data-voltar]"); ok(await ate(() => f.locator("#cfgvInicio").isVisible()), `${modo}: seta volta ao menu da conta`); await espera(400);
  await f.click(".topo [data-voltar]"); ok(await ate(async () => await aberto() === "painelConfig"), `${modo}: seta do menu volta às Configurações do Mensagens`); await espera(900);
  // 4) voltar do celular
  await p.locator('.cfg-ir[data-conta=""]').click(); await espera(500); await f.click('[data-ir="privacidade"]'); await espera(500);
  await pg.goBack().catch(() => {}); ok(await ate(() => f.locator("#cfgvInicio").isVisible()) && await aberto() === "painelConta", `${modo}: voltar do celular: página → menu da conta`); await espera(400);
  await pg.goBack().catch(() => {}); ok(await ate(async () => await aberto() === "painelConfig"), `${modo}: voltar do celular: menu da conta → Configurações`); await espera(500);
  await pg.goBack().catch(() => {}); ok(await ate(async () => await aberto() === ""), `${modo}: voltar do celular: Configurações → conversas`);
  ok(modo === "rede" ? pg.url().includes("rede.html") : pg.url().includes("mensagens.html"), `${modo}: continua na aba Mensagens`);
  await espera(600);
  // 5) escolher o que avisa
  await p.click("#btnConfig"); await p.click('[data-cfg-pag="notificacoes"]'); await espera(300); await p.click('[data-conta="avisos"]');
  ok(await f.waitForSelector("#folhaPush.aberta").then(() => true, () => false), `${modo}: "Escolher o que avisa" abre ali`); await espera(400);
  await f.locator("#folhaPush [data-fechar]").first().click(); await espera(700); await f.click(".topo [data-voltar]"); await espera(500);
  if (await aberto() === "painelConta") { await f.click(".topo [data-voltar]"); }
  ok(await ate(async () => await aberto() === "painelConfig" && await p.locator('.cfg-pag[data-pag="notificacoes"]').isVisible()), `${modo}: volta para a página de notificações do Mensagens`);
  await A.browser.close();
}
ok(!erros.length, "sem erros " + erros.join(" | ")); process.exit();
