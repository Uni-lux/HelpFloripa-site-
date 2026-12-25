// Data de nascimento no cadastro (25/12/2026): Dia, Mês e Ano em qualquer ordem, o calendário (que perdia a troca de mês
// ou ano feita depois do dia) e os casos de erro. Não cria conta. Uso: node t-nascimento.mjs
import { navegador, BASE } from "./nav.mjs";
const { browser, ctx } = await navegador({ mobile: true });
let bom = 0, ruim = 0; const ok = (n, v, x = "") => { v ? bom++ : ruim++; console.log(v ? "ok  " : "FALHOU", n, v ? "" : x); };
const p = await ctx.newPage(); const erros = []; p.on("pageerror", (e) => erros.push(e.message)); await p.setViewportSize({ width: 360, height: 740 });
const abre = async () => { await p.goto(BASE + "cadastre-se.html"); await p.waitForSelector("#nascAno option:nth-child(5)", { state: "attached" }); await p.waitForTimeout(700); };
const val = () => p.inputValue("#nascimento"), pausa = (n = 350) => p.waitForTimeout(n);
const lista = async (id, txt) => { await p.tap(id); await pausa(); await p.locator(".hfc .hfc-op", { hasText: new RegExp(`^${txt}$`) }).first().tap(); await pausa(550); };
const DADO = { d: ["#nascDia", "8"], m: ["#nascMes", "Fevereiro"], a: ["#nascAno", "1974"] };
for (const ordem of ["dma", "mda", "amd"]) {
  await abre(); for (const c of ordem) await lista(...DADO[c]);
  ok(`listas na ordem ${ordem}: guarda 08/02/1974`, await val() === "1974-02-08", await val());
}
await lista("#nascDia", "31").catch(() => {}); ok("fevereiro não oferece o dia 31", await val() === "1974-02-08", await val());
await p.keyboard.press("Escape"); await pausa(500);
// calendário: a data já escolhida, depois só o ano e o mês (o defeito que o dono achou)
await p.tap("#nascCal"); await pausa(500);
ok("o calendário abre na data escolhida", /8 de fevereiro de 1974/.test(await p.textContent(".hfc .hfc-dia-visor")));
await p.tap(".hfc .hfc-mes-tit"); await pausa(); await p.locator(".hfc-grade button", { hasText: /^1990$/ }).tap(); await pausa(); await p.locator(".hfc-grade button", { hasText: /^out$/ }).tap(); await pausa();
ok("trocar ano e mês leva o dia junto", /8 de outubro de 1990/.test(await p.textContent(".hfc .hfc-dia-visor")), await p.textContent(".hfc .hfc-dia-visor"));
await p.locator(".hfc-rodape .pri").tap(); await pausa(500);
ok("Pronto grava a data nova", await val() === "1990-10-08", await val());
ok("e as três listas acompanham", (await p.evaluate(() => [nascDia.value, nascMes.value, nascAno.value].join())) === "08,10,1990");
await p.tap("#nascCal"); await pausa(500); await p.locator('.hfc-dias button[aria-label*=", 31 de"]').tap(); await pausa();
for (let i = 0; i < 2; i++) { await p.tap('.hfc [aria-label="Próximo mês"]'); await pausa(150); }
ok("setas: 31/10 → 30/11 → 31/12 (não perde o dia 31)", /31 de dezembro de 1990/.test(await p.textContent(".hfc .hfc-dia-visor")), await p.textContent(".hfc .hfc-dia-visor"));
await p.locator(".hfc-rodape .sec").tap(); await pausa(500); ok("Cancelar não muda nada", await val() === "1990-10-08", await val());
// calendário sem data
await abre(); await p.tap("#nascCal"); await pausa(500);
ok("sem data: começa pela escolha do ano", await p.locator(".hfc-grade button", { hasText: /^2000$/ }).count() === 1);
await p.locator(".hfc-grade button", { hasText: /^2000$/ }).tap(); await pausa(); await p.locator(".hfc-grade button", { hasText: /^mai$/ }).tap(); await pausa();
await p.locator(".hfc-rodape .pri").tap(); await pausa();
ok("Pronto sem o dia: continua aberto e diz o que falta", /Falta tocar no dia/.test(await p.textContent(".hfc .hfc-dia-visor").catch(() => "")) && await val() === "");
await p.locator('.hfc-dias button[aria-label*=", 15 de maio"]').tap(); await pausa(); await p.locator(".hfc-rodape .pri").tap(); await pausa(500);
ok("ano → mês → dia grava 15/05/2000", await val() === "2000-05-15", await val());
// 29/02 com ano que não é bissexto
await abre(); await lista("#nascDia", "29"); await lista("#nascMes", "Fevereiro"); await lista("#nascAno", "2001");
ok("29/02/2001 não existe: volta a pedir o dia", await val() === "" && await p.inputValue("#nascDia") === "");
// erros do Continuar
const cont = async () => { await p.fill("#nome", "Maria Souza"); await p.fill("#nick", "maria" + Date.now().toString(36)); await pausa(1600); await p.tap("#continuar"); await pausa(400); return p.textContent("#avisoCadastro"); };
ok("faltando uma parte: diz o que escolher", /dia, o mês e o ano/.test(await cont()));
const y = new Date().getFullYear(); await lista("#nascDia", "5"); await lista("#nascAno", String(y - 15));
ok("menos de 16 anos pode ser escolhido, e o aviso é claro", (await val()).startsWith(String(y - 15)) && /16 anos ou mais/.test(await cont()), await val());
await lista("#nascAno", "1995"); await cont();
ok("com 16 ou mais segue para o passo 2", await p.evaluate(() => !document.querySelector('[data-passo="2"]').hidden));
await p.goBack(); await pausa(500); await p.screenshot({ path: "saida/nascimento.png" });
ok("cabe em 360 px e sem erro", await p.evaluate(() => document.documentElement.scrollWidth <= 361) && !erros.length, erros.join());
await browser.close(); console.log(`${bom} ok, ${ruim} falhas`); process.exit(ruim ? 1 : 0);
