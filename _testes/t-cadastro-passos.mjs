// Cadastro em 3 passos (15/12/2026, pedido do dono: no estilo do login, profissional e completo).
// Confere: logo e progresso, passo 1 recusa sem nome completo / @ / data, gênero em botões, passo 2 com e-mail,
// telefone e cidade, voltar (botão e voltar do celular) mantém o que foi digitado, Enter = Continuar, senha com
// "as senhas são iguais", conta criada no fim. Celular escuro e claro, computador, sem rolagem para o lado.
// Uso: FUNCOES=1 ./emulador.sh, servidor-csp.mjs e node seed.mjs antes.
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
process.env.FIREBASE_AUTH_EMULATOR_HOST = "127.0.0.1:9099";
import { navegador, BASE } from "./nav.mjs";
import { initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
initializeApp({ projectId: "demo-hf" });
let falhas = 0;
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) falhas++; };
const marca = Date.now().toString(36).slice(-6);
const erros = [];
const visivel = (p, sel) => p.locator(sel).isVisible();
const passoAtual = (p) => p.evaluate(() => Number(document.querySelector(".cad-passo:not([hidden])")?.dataset.passo));
const aviso = async (p) => (await p.textContent("#avisoCadastro")).trim();

const { browser, ctx } = await navegador({ mobile: true });
const p = await ctx.newPage(); p.on("pageerror", (e) => erros.push(e.message));
await p.addInitScript(() => { try { localStorage.setItem("hf-chat-config", JSON.stringify({ tema: "escuro" })); } catch {} });
await p.goto(BASE + "cadastre-se.html"); await p.waitForSelector("#cadLocal select", { state: "attached" }); await p.waitForTimeout(600);

console.log("Passo 1 · Sobre você");
ok(await visivel(p, ".marca-hf.no-cartao") && (await p.textContent("h1")).trim() === "Criar sua conta", "logo da ponte e título");
ok(await p.locator(".cad-progresso span.on").count() === 1 && /Passo 1 de 3/.test(await p.textContent("#passoNome")), "progresso: passo 1 de 3");
ok(await passoAtual(p) === 1 && !(await visivel(p, "#email")) && !(await visivel(p, "#senha")), "só os campos do passo 1 à mostra");
ok(!(await visivel(p, "select#genero")) && await p.locator("[data-genero]").count() === 4, "gênero em botões (sem a lista do celular)");
await p.screenshot({ path: "saida/cad-passo1.png", fullPage: true });
await p.click("#continuar"); await p.waitForTimeout(200);
ok(/nome completo/.test(await aviso(p)) && await passoAtual(p) === 1, "sem nome completo não passa");
await p.fill("#nome", "Lia Duarte"); await p.fill("#nick", "lia" + marca); await p.dispatchEvent("#nick", "input");
await p.waitForFunction(() => /disponível/.test(document.getElementById("nickStatus").textContent), null, { timeout: 10000 }).catch(() => {});
ok(/disponível/.test(await p.textContent("#nickStatus")), "@ conferido: disponível");
await p.click("#continuar"); await p.waitForTimeout(200);
ok(/data de nascimento/.test(await aviso(p)), "sem data de nascimento não passa");
await p.evaluate(() => { const i = document.getElementById("nascimento"); const d = new Date(); d.setFullYear(d.getFullYear() - 12); i.value = d.toISOString().slice(0, 10); });
await p.click("#continuar"); await p.waitForTimeout(200);
ok(/16 anos/.test(await aviso(p)), "menos de 16 anos não passa");
await p.evaluate(() => { document.getElementById("nascimento").value = "1994-03-09"; });
await p.click("[data-genero=f]");
ok(await p.inputValue("#genero") === "f" && await p.getAttribute("[data-genero=f]", "aria-checked") === "true", "gênero escolhido no botão");
await p.click("#continuar"); await p.waitForTimeout(500);

console.log("Passo 2 · Contato e cidade");
ok(await passoAtual(p) === 2 && /Passo 2 de 3/.test(await p.textContent("#passoNome")) && await p.locator(".cad-progresso span.on").count() === 2, "foi para o passo 2");
ok(await visivel(p, "#voltarPasso") && (await visivel(p, "#continuar")) && !(await visivel(p, "#criar")), "botões Voltar e Continuar");
await p.fill("#email", "lia" + marca); await p.press("#email", "Enter"); await p.waitForTimeout(200);
ok(/e-mail válido/.test(await aviso(p)) && await passoAtual(p) === 2, "Enter confere o passo: e-mail inválido avisa");
await p.fill("#email", `lia${marca}@teste.com`); await p.fill("#telefone", "48991112222");
ok(await p.inputValue("#telefone") === "(48) 99111-2222", "telefone formatado");
// preenchimento automático do celular manda com o +55: o DDD não pode virar 55
await p.fill("#telefone", "+55 87 98135-2848");
ok(await p.inputValue("#telefone") === "(87) 98135-2848", "telefone com +55 do preenchimento automático: " + await p.inputValue("#telefone"));
await p.fill("#telefone", "48991112222");
await p.click("#continuar"); await p.waitForTimeout(200);
ok(await passoAtual(p) === 2 && (await aviso(p)).length > 0, "sem cidade não passa");
await p.selectOption("#cadLocal select", "SC"); await p.waitForTimeout(400);
await p.locator("#cadLocal input[role=combobox]").fill("florian"); await p.waitForTimeout(300);
await p.locator("#cadLocal .hf-end-lista li").first().click();
await p.screenshot({ path: "saida/cad-passo2.png", fullPage: true });
// voltar do celular volta um passo (e não sai do cadastro), mantendo o que foi digitado
await p.goBack(); await p.waitForTimeout(400);
ok(await passoAtual(p) === 1 && /cadastre-se/.test(p.url()) && await p.inputValue("#nome") === "Lia Duarte", "voltar do celular: volta ao passo 1 com os dados");
await p.click("#continuar"); await p.waitForTimeout(400);
ok(await passoAtual(p) === 2 && await p.inputValue("#email") === `lia${marca}@teste.com`, "de novo no passo 2, e-mail guardado");
await p.click("#voltarPasso"); await p.waitForTimeout(400);
ok(await passoAtual(p) === 1, "botão Voltar volta ao passo 1");
await p.click("#continuar"); await p.waitForTimeout(400);
await p.click("#continuar"); await p.waitForTimeout(500);

console.log("Passo 3 · Senha");
ok(await passoAtual(p) === 3 && (await visivel(p, "#criar")) && !(await visivel(p, "#continuar")), "passo 3 com Criar minha conta");
ok(await p.locator(".cad-progresso span.on").count() === 3, "progresso completo");
await p.fill("#senha", "Vento!Mar_8264"); await p.fill("#confirmar", "Vento!Mar_8263");
ok(/não são iguais/.test(await p.textContent("#confirmarStatus")), "avisa quando as senhas não são iguais");
await p.fill("#confirmar", "Vento!Mar_8264");
ok(/são iguais/.test(await p.textContent("#confirmarStatus")) && !/não/.test(await p.textContent("#confirmarStatus")), "avisa quando são iguais");
await p.click("#criar"); await p.waitForTimeout(300);
ok(/Termos/.test(await aviso(p)), "sem aceitar os Termos não cria");
// Termos: abre só o documento por cima, sem marcar a caixinha nem perder o que foi preenchido
await p.click(".cad-termos a[href='termos.html']"); await p.waitForTimeout(1500);
const fr = p.frameLocator(".doc-folha iframe");
ok(await p.locator(".doc-folha").count() === 1, "Termos abre numa janela por cima");
ok(await fr.locator(".leitura-topo").isVisible() && !(await fr.locator("header.topo").isVisible()) && !(await fr.locator(".nav-inst").isVisible()), "só o documento (sem menu nem abas)");
ok(!(await p.isChecked("#aceite")), "tocar no link não marca a caixinha");
await p.screenshot({ path: "saida/cad-termos.png" });
await fr.locator("#leituraFechar").click(); await p.waitForTimeout(500);
ok(await p.locator(".doc-folha").count() === 0 && await passoAtual(p) === 3 && await p.inputValue("#senha") === "Vento!Mar_8264", "X fecha e volta ao passo 3 com tudo preenchido");
await p.click(".cad-termos a[href='privacidade.html']"); await p.waitForTimeout(1200);
await p.goBack(); await p.waitForTimeout(500);
ok(await p.locator(".doc-folha").count() === 0 && await passoAtual(p) === 3, "voltar do celular fecha a Privacidade e fica no passo 3");
await p.click(".cad-termos .ct-caixa");
ok(await p.isChecked("#aceite"), "tocar na caixinha marca o aceite");
const larg = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
ok(larg <= 0, "sem rolagem para o lado no celular");
await p.screenshot({ path: "saida/cad-passo3.png", fullPage: true });
// Atrasa a criação da conta para ver a tela DURANTE o "Criando" (o emulador responde rápido demais).
await p.route(/accounts:signUp/, async (r) => { await new Promise((ok) => setTimeout(ok, 1500)); await r.continue(); });
await p.click("#criar");
await p.waitForTimeout(300);
ok(await p.locator("#criar.carregando").count() === 1 && await p.isDisabled("#criar"), "criando: botão com a rodinha e travado");
ok(await p.locator("#avisoCadastro").isHidden(), "criando: só o botão mostra (sem repetir num aviso)");
await p.waitForURL(/verificar-email/, { timeout: 25000 }).catch(() => {});
const u = await getAuth().getUserByEmail(`lia${marca}@teste.com`).catch(() => null);
ok(!!u && /verificar-email/.test(p.url()), "conta criada e vai para confirmar o e-mail");
await browser.close();

console.log("Tema claro e computador");
for (const [tema, mobile] of [["claro", true], ["escuro", false]]) {
  const N = await navegador({ mobile });
  const q = await N.ctx.newPage(); q.on("pageerror", (e) => erros.push(e.message));
  await q.addInitScript((t) => { try { localStorage.setItem("hf-chat-config", JSON.stringify({ tema: t })); } catch {} }, tema);
  await q.goto(BASE + "cadastre-se.html"); await q.waitForTimeout(1200);
  const fundo = await q.evaluate(() => getComputedStyle(document.body).backgroundColor);
  ok(fundo === (tema === "claro" ? "rgb(255, 255, 255)" : "rgb(0, 0, 0)"), `${tema}${mobile ? "" : " (computador)"}: fundo ${fundo}`);
  ok(await q.evaluate(() => document.documentElement.scrollWidth - innerWidth) <= 0, "sem rolagem para o lado");
  await q.screenshot({ path: `saida/cad-${tema}-${mobile ? "cel" : "pc"}.png` });
  await N.browser.close();
}
ok(!erros.length, "sem erros na página" + (erros.length ? ": " + erros.join(" | ") : ""));
console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo"); process.exit(falhas ? 1 : 0);
