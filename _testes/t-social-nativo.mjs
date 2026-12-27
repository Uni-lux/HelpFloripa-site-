// Meu diário e Conexões desenhados pelo app (social.html + tela-nativa.js, 25/12/2026): o que a página manda, os menus e os toques. App de mentira.
// Uso: ./emulador.sh && node servidor-csp.mjs && node seed.mjs && node dados-perfil.mjs && node dados-diario.mjs && node t-social-nativo.mjs [360] [claro]
// (dados-diario.mjs usa saida/fotos-diario.json: lista de 7 fotos JPEG pequenas em data:)
import fs from "fs";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const CLARO = process.argv.includes("claro");
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const esperar = async (fn, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await Promise.resolve().then(fn).catch(() => false)) return true; await espera(100); } return false; };
const app = ({ uid, claro, copia }) => {
  localStorage.setItem("hf-msgs-nativa", "1"); if (claro !== undefined) localStorage.setItem("hf-chat-config", JSON.stringify({ tema: claro ? "claro" : "escuro" }));
  if (copia) localStorage.setItem("hf-msgs-uid", uid);
  if (window.top !== window) { window.HFNativo = window.top.HFNativo; return; }
  const N = window.__n = { preparar: [], m: [], mostrar: [], lado: [], visivel: false, b: {}, ordem: [], topo: null, copia };
  window.HFNativo = { telaLado: (t, f) => N.lado.push(f), msgLado: () => {} };
  window.Capacitor = { isNativePlatform: () => true, Plugins: {
    MensagensNativas: { preparar: async () => { throw new Error("fora do teste"); }, esconder: async () => {}, mostrar: async () => {}, estado: async () => {}, desligar: async () => {} },
    TelasNativas: {
      preparar: async (o) => { N.preparar.push(o); return { ok: true, copia: !!copia }; },
      receber: async ({ m }) => { m = JSON.parse(JSON.stringify(m)); N.m.push(m); Object.assign(N.b, m.b || {}); if (m.ordem) N.ordem = m.ordem; if (m.topo) N.topo = m.topo; if (m.fundo) N.fundo = m.fundo; if ("w" in m) N.w = m.w; },
      mostrar: async (o) => { N.mostrar.push(o); N.visivel = true; }, esconder: async () => { N.visivel = false; }, desligar: async () => { N.visivel = false; }
    }
  } };
};
const erros = [];
const A = await navegador({ mobile: true, rede: true });
await A.ctx.addInitScript(app, { uid: U.ana, claro: CLARO });
const p = await entrar(A.ctx, "ana", "feed.html"); if (process.argv.includes("360")) await p.setViewportSize({ width: 360, height: 760 }); // a largura do Android virtual (PerfilNoAparelhoTest)
p.on("pageerror", (e) => erros.push(e.message));
const n = (f, a) => p.evaluate(f, a), q = () => p.frame({ url: /social\.html/ });
const vis = (sim, ms = 9000) => esperar(async () => (await n(() => window.__n.visivel)) === sim, ms);
const textos = (r) => r.l.filter((x) => x[0] === "t").map((x) => x[5]).join(" ¦ ");
const tudo = () => n(() => { const N = window.__n, r = [N.topo]; for (const l of N.ordem) for (const [, , i] of l[2]) r.push(N.b[i]); return r.filter(Boolean); });
/** Aperta no app o botão com este nome. */
const tocar = (nome, o = {}) => n(([nome, o]) => { const N = window.__n, r = [["topo", N.topo], ...N.ordem.flatMap((l) => l[2].map(([, , i]) => [i, N.b[i]]))]; for (const [b, x] of r) for (const c of x?.l || []) if (c[0] === "b" && c[7].startsWith(nome)) { window.__hfTelasApp({ acao: "toque", b, n: c[6], nome: c[7], y: 0, ...o }); return true; } return false; }, [nome, o]);


const tela = () => n(() => (window.__n.visivel ? window.__n.mostrar.at(-1).tela : "")), perfil = () => p.frame({ url: /usuarios\.html/ });
const menu = () => n(() => window.__n.m.findLast((m) => m.menu)), escolher = async (r) => { const m = await menu(); await n(([id, i]) => window.__hfTelasApp({ acao: "menu", id, n: i }), [m.menu, m.s[0].l.findIndex((x) => x.r === r)]); };
const texto = async () => (await tudo()).map(textos).join(" ¦ ");
const salvar = async (arq) => { const m = await n(() => { const N = window.__n, b = {}; for (const l of N.ordem) for (const [, , i] of l[2]) b[i] = N.b[i]; return { w: N.w, fundo: N.fundo, topo: N.topo, ordem: N.ordem, b }; }); m.escuro = !CLARO; fs.writeFileSync(`saida/${arq}${CLARO ? "-claro" : ""}.json`, JSON.stringify(m)); return m; };

await esperar(() => n(() => window.__n.preparar.length > 0), 25000);
await n(() => window.__hfShell.ir("perfil")); ok(await esperar(async () => await tela() === "perfil", 30000), "Perfil na tela do app"); await espera(1500);
// O Firebase de teste só aceita poucas conexões por navegador (HTTP/1.1; o de verdade é HTTP/2): solta as das outras abas.
await n(() => { for (const f of document.querySelectorAll("iframe")) if (!/usuarios/.test(f.contentWindow.location.href)) f.contentWindow.location.replace("about:blank"); }); await espera(500);
ok(await tocar("Meu diário") && await esperar(async () => await tela() === "social", 30000), "o ícone abre o Meu diário também na tela do app"); await espera(1800);
await esperar(async () => /Viagens/.test(await texto()) && /Akai Ito/i.test(await texto()), 8000); const t1 = await texto();
ok(/momentos/.test(t1) && /conexões/.test(t1) && /Akai Ito/i.test(t1) && /Viagens/.test(t1) && /Conexões/.test(t1), "foto, números, abas, destaques e duo no desenho");
const m1 = await salvar("diario-modelo"); const fotos = Object.values(m1.b).flatMap((r) => r.l).filter((x) => x[0] === "b" && /Foto|Gramado|Trilha|Natal/.test(x[7])).length;
ok(fotos === 7, `as 7 fotos da galeria (${fotos})`); ok(m1.ordem.length === 5, `5 partes na tela (${m1.ordem.length})`);
// menus
ok(await tocar("Mais opções") && await esperar(async () => (await menu())?.t === "Meu diário"), "⋯ no menu do app");
{ const m = await menu(), l = m.s[0].l; ok(l.map((x) => x.r).join() === "Configurações,Modelo da galeria,Arquivo do Flash,Compartilhar" && l.every((x) => m.ic[x.i]), "com as opções e os ícones"); }
await escolher("Modelo da galeria"); ok(await vis(false) && await q().evaluate(() => !!document.getElementById("mgEscolha")), "a gaveta da página aparece"); await q().evaluate(() => document.querySelector("[data-fechar]").click()); ok(await vis(true), "fechou, a tela volta");
ok(await tocar("Adicionar") && await esperar(async () => (await menu())?.t === "Adicionar"), "+ no menu do app");
await escolher("Foto"); ok(await vis(false) && await esperar(() => q().evaluate(() => !!document.querySelector(".ed-m"))), "Foto abre o editor"); await q().evaluate(() => [...document.querySelectorAll("[data-fechar]")].at(-1).click()); await vis(true);
// foto grande
ok(await tocar("Trilha da Lagoinha") && await vis(false) && await q().evaluate(() => !!document.querySelector(".mv")), "tocar numa foto abre a foto grande"); await q().evaluate(() => document.querySelector(".mv [data-fechar]").click()); await vis(true);
{ const d = await n(() => { const N = window.__n; for (const l of N.ordem) for (const [, , i] of l[2]) for (const c of N.b[i].l) if (c[0] === "b" && c[7] === "Destaque Viagens") return c[8]; }); ok(d === 1, "destaque avisa que também se segura"); }
// conexões
await tocar("Conexões"); ok(await esperar(async () => /Pedir ajuda/.test(await texto())), "aba Conexões"); await espera(500);
{ const t = await texto(); ok(/Rede de Help/.test(t) && /Pets/.test(t) && /Presentes/.test(t) && /Bruno Reparos/.test(t) && !/Viagens/.test(t), "atalhos e pessoas, sem o que é do Diário"); } await salvar("conexoes-modelo");
ok(await tela() === "social", "com a aba no endereço a tela continua");
await tocar("Amizades"); ok(await esperar(async () => { const t = await texto(); return /Daniel/.test(t) && !/Bruno/.test(t); }), "filtro"); await tocar("Todas"); await espera(400);
ok(await n(() => { const N = window.__n; for (const l of N.ordem) for (const [, , i] of l[2]) for (const c of N.b[i].l) if (c[0] === "b" && c[7] === "Mais opções" && i !== "topo") { window.__hfTelasApp({ acao: "toque", b: i, n: c[6], nome: c[7], y: 0 }); return true; } return false; }) && await esperar(async () => /Bruno|Carla|Daniel|Eduardo|Fabi/.test((await menu())?.t)), "⋯ da pessoa no menu do app");
await escolher("Desfazer vínculo"); ok(await esperar(() => n(() => window.__n.m.findLast((m) => m.perg)?.t === "Desfazer o vínculo?")), "desfazer pergunta antes"); await n(() => window.__hfTelasApp({ acao: "resposta", id: window.__n.m.findLast((m) => m.perg).perg, v: false })); await espera(400); ok(/Bruno Reparos/.test(await texto()), "Cancelar não desfaz nada");
for (const [b, s] of [["Presentes", ".pr-fila"], ["Pets", "#petsNovo"], ["Rede de Help", ".hp-fundo"]]) { ok(await tocar(b) && await vis(false) && await esperar(() => q().evaluate((s) => !!document.querySelector(s), s)), `${b} abre a gaveta`); await espera(400); await q().evaluate(() => { const l = [...document.querySelectorAll("[data-fechar]")]; l.at(-1)?.click(); }); await vis(true); }
// atualizar e voltar
await n(() => window.__hfTelasApp({ acao: "puxar" })); ok(await esperar(() => n(() => window.__n.m.some((m) => m.puxou))), "puxar para atualizar"); await espera(800); ok(await esperar(() => q()?.evaluate(() => window.__hfTelaPronta === true), 25000) && await esperar(async () => await tela() === "social" && /Bruno Reparos/.test(await texto())), "e volta na mesma aba");
ok(await tocar("Voltar ao perfil") && await esperar(async () => await tela() === "perfil", 25000), "a seta volta ao Perfil"); await esperar(() => perfil()?.evaluate(() => window.__hfTelaPronta === true), 25000);
// o de outra pessoa continua na página
await espera(1800); /* a página de cima sai do lugar 1,5 s depois de fechar */ await perfil().evaluate((u) => { location.href = "social.html?uid=" + u; }, U.bruno); ok(await vis(false, 25000) && await esperar(() => q()?.evaluate(() => !document.getElementById("conteudo").hidden), 25000), "diário de outra pessoa: na página"); ok(await n(() => !window.__n.visivel), "sem a tela do app por cima");
ok(!erros.length, "nenhum erro na página" + (erros.length ? ": " + erros[0] : ""));
process.exit();
