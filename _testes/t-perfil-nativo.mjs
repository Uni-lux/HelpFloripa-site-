// Perfil desenhado pelo app (tela-nativa.js, telas-nativas.js + TelaRetrato.java, 25/12/2026): o desenho que a página manda, quando a tela do
// app aparece e o que os toques de lá fazem aqui. App de mentira; a tela de verdade é o PerfilNoAparelhoTest (usa saida/perfil-modelo*.json).
// Uso: ./emulador.sh && node servidor-csp.mjs && node seed.mjs && node dados-perfil.mjs && node t-perfil-nativo.mjs [claro]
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
      transparente: async ({ sim }) => { N.transp = sim; },
      preparar: async (o) => { N.preparar.push(o); return { ok: true, copia: !!copia }; },
      receber: async ({ m }) => { m = JSON.parse(JSON.stringify(m)); N.m.push(m); Object.assign(N.b, m.b || {}); if (m.ordem) N.ordem = m.ordem; if (m.topo) N.topo = m.topo; if (m.fundo) N.fundo = m.fundo; if ("w" in m) N.w = m.w; },
      mostrar: async (o) => { N.mostrar.push(o); N.visivel = true; }, esconder: async () => { N.visivel = false; }, desligar: async () => { N.visivel = false; }
    }
  } };
};
const erros = [];
const A = await navegador({ mobile: true, rede: true });
await A.ctx.addInitScript(app, { uid: U.ana, claro: CLARO });
// O Firebase de teste trava com as 4 abas da rede abertas: Comunidade e Mensagens ficam vazias aqui.
await A.ctx.route(/\/(mural|mensagens)\.html/, (r) => r.fulfill({ contentType: "text/html", body: "<title>x</title>" }));
const p = await entrar(A.ctx, "ana", "feed.html"); if (process.argv.includes("360")) await p.setViewportSize({ width: 360, height: 760 }); // a largura do Android virtual (PerfilNoAparelhoTest)
p.on("pageerror", (e) => erros.push(e.message));
const n = (f, a) => p.evaluate(f, a), q = () => p.frame({ url: /usuarios\.html/ });
const vis = (sim, ms = 9000) => esperar(async () => (await n(() => window.__n.visivel)) === sim, ms);
const textos = (r) => r.l.filter((x) => x[0] === "t").map((x) => x[5]).join(" ¦ ");
const tudo = () => n(() => { const N = window.__n, r = [N.topo]; for (const l of N.ordem) for (const [, , i] of l[2]) r.push(N.b[i]); return r.filter(Boolean); });
/** Aperta no app o botão com este nome. */
const tocar = (nome, o = {}) => n(([nome, o]) => { const N = window.__n, r = [["topo", N.topo], ...N.ordem.flatMap((l) => l[2].map(([, , i]) => [i, N.b[i]]))]; for (const [b, x] of r) for (const c of x?.l || []) if (c[0] === "b" && c[7].startsWith(nome)) { window.__hfTelasApp({ acao: "toque", b, n: c[6], nome: c[7], y: 0, ...o }); return true; } return false; }, [nome, o]);

ok(await esperar(() => n(() => window.__n.preparar.length > 0), 25000), "a tela do Perfil é preparada antes do 1º toque");
ok(await n(() => !window.__n.visivel), "no Diário ela não aparece");
await n(() => window.__hfShell.ir("perfil"));
ok(await vis(true, 30000), "tocar em Perfil mostra a tela do app");
await espera(2500);
const base = await n(() => window.__n.mostrar.at(-1).base); ok(base > .04 && base < .12, `acima da barra de baixo (${(base * 100).toFixed(1)}%)`);
const l1 = await tudo(), t1 = l1.map(textos).join(" ¦ ");
ok(/Ana/.test(t1) && /publicaç/.test(t1) && /seguidores/.test(t1) && l1.some((r) => r.l.some((x) => x[0] === "b" && x[7].startsWith("Editar perfil"))), "nome, números e botões no desenho");
{ await esperar(() => n(() => window.__n.ordem.some((l) => l[2].length === 3)), 12000); }
ok((await n(() => window.__n.ordem.some((l) => l[2].length === 3))), "a grade vai de 3 em 3");
ok(await q().evaluate(() => getComputedStyle(document.querySelector(".pagina")).opacity === "0" && document.getElementById("barraRede").getBoundingClientRect().height > 40 && getComputedStyle(document.getElementById("barraRede")).opacity === "1"), "a página não se desenha por baixo; a barra de baixo continua");
const modelo = await n(() => { const N = window.__n; return { w: N.w, fundo: N.fundo, topo: N.topo, ordem: N.ordem, b: N.b }; }); modelo.escuro = !CLARO;
fs.mkdirSync("saida", { recursive: true }); fs.writeFileSync(`saida/perfil-modelo${CLARO ? "-claro" : ""}.json`, JSON.stringify(modelo));
{ await q().evaluate(() => { const st = document.createElement("style"); st.id = "ver"; st.textContent = "html.app-cobre body > .topo, html.app-cobre body > .pagina { opacity: 1 !important; }"; document.body.appendChild(st); }); await espera(400); await p.screenshot({ path: `saida/perfil-site${CLARO ? "-claro" : ""}.png` }); await q().evaluate(() => document.getElementById("ver").remove()); }
const kb = Math.round(JSON.stringify(modelo).length / 1024); ok(kb < 1500, `tamanho do desenho: ${kb} KB`);
await espera(1500); const antes = await n(() => window.__n.m.length); await espera(2500); ok(await n((a) => window.__n.m.length - a <= 1, antes), "parado, a página não fica mandando nada");

// menu, aviso e pergunta do app
ok(await tocar("Mais opções do perfil") && await esperar(() => n(() => !!window.__n.m.findLast((m) => m.menu))), "⋯ abre o menu do app");
const menu = await n(() => window.__n.m.findLast((m) => m.menu)); const linhas = menu?.s?.[0]?.l || [];
ok(linhas.some((x) => x.r === "O que aparece no perfil") && linhas.every((x) => !x.i || menu.ic[x.i]), "com as opções e os ícones");
ok(await n(() => window.__n.visivel) && !(await q().evaluate(() => document.getElementById("folhaOpcoes")?.classList.contains("aberta"))), "sem a folha da página por baixo");
await n(([id, i]) => window.__hfTelasApp({ acao: "menu", id, n: i }), [menu.menu, linhas.findIndex((x) => x.r === "O que aparece no perfil")]);
ok(await esperar(() => n((v) => window.__n.m.findLast((m) => m.menu).menu > v, menu.menu)), "escolher leva ao menu seguinte");
await q().evaluate(() => window.__hfTelaApp.aviso("oi"));
ok(await esperar(() => n(() => window.__n.m.some((m) => m.aviso === "oi"))), "aviso curto vai para o app");
{ const r = q().evaluate(() => window.__hfTelaApp.perguntar({ titulo: "Certeza?" })); await espera(300); const g = await n(() => window.__n.m.findLast((m) => m.perg)); await n((id) => window.__hfTelasApp({ acao: "resposta", id, v: true }), g.perg); ok(await r === true, "pergunta com a resposta do app"); }

// janela da página por cima
ok(await tocar("Editar perfil") && await vis(false), "Editar perfil abre na página e a tela do app sai da frente");
await esperar(() => q().evaluate(() => !!document.querySelector(".folha.aberta")));
await espera(500); await q().evaluate(() => document.querySelector(".folha.aberta [data-fechar]").click());
ok(await vis(true), "fechou, a tela volta");
const stat = await n(() => { const N = window.__n; for (const l of N.ordem) for (const [, , i] of l[2]) for (const c of N.b[i]?.l || []) if (c[0] === "b" && /seguidores/.test(c[7])) return [i, c[6], c[7]]; });
await n(([b, k, nome]) => window.__hfTelasApp({ acao: "toque", b, n: k, nome, y: 0 }), stat);
ok(await vis(false), "seguidores abre a lista"); await espera(500); await q().evaluate(() => document.querySelector(".folha.aberta [data-fechar]").click()); await vis(true);

// abas da grade
ok(await tocar("Vídeos") && await esperar(async () => (await tudo()).some((r) => r.l.some((x) => x[0] === "b" && x[7] === "Vídeos" && x[9] === 1))), "trocar para Vídeos muda no app");
await tocar("Publicações"); await espera(700);
// publicação: tocar abre a lista; segurar, a prévia
const tile = await n(() => { const N = window.__n; const l = N.ordem.find((x) => x[2].length === 3); const i = l[2][0][2]; const c = N.b[i].l.find((x) => x[0] === "b"); return { i, k: c[6], segura: c[8], nome: c[7], y: l[0] }; });
ok(tile.segura === 1, "publicação avisa que também se segura");
await n((t) => window.__hfTelasApp({ acao: "segurar", b: t.i, n: t.k, nome: t.nome, y: 0 }), tile);
ok(await esperar(() => q().evaluate(() => !!document.querySelector(".pp-previa, .ppv-midia"))) && await vis(false), "segurar abre a prévia");
await q().evaluate(() => history.back()); ok(await vis(true), "voltar fecha e a tela volta");
await n((t) => window.__hfTelasApp({ acao: "toque", b: t.i, n: t.k, nome: t.nome, y: 120 }), tile);
ok(await esperar(() => q().evaluate(() => document.getElementById("folhaFeed").classList.contains("aberta"))), "tocar abre as publicações");
await espera(600); await q().evaluate(() => document.querySelector("#folhaFeed [data-fechar]").click()); ok(await vis(true), "e volta");
await n((t) => window.__hfTelasApp({ acao: "toque", b: t.i, n: t.k, nome: "outro botão", y: 0 }), tile); await espera(500);
ok(await n(() => window.__n.visivel), "toque de um botão que mudou de lugar não aperta outro");
await n(() => { for (const x of [null, {}, { acao: "toque", b: "nada", n: 3 }, { acao: "menu", id: 9999, n: 0 }, { acao: "resposta" }]) window.__hfTelasApp(x); }); ok(!erros.length, "pedidos estranhos não quebram nada");

// site de fora: o celular abre
await q().evaluate(() => { const a = document.createElement("a"); a.href = "https://www.instagram.com/x"; a.target = "_blank"; a.textContent = "Insta teste"; a.style.display = "inline-block"; document.querySelector("#meuPerfil .pf-corpo").appendChild(a); });
ok(await esperar(() => tocar("Insta teste")) && await esperar(() => n(() => window.__n.m.some((m) => m.abrir === "https://www.instagram.com/x"))), "link de fora é aberto pelo celular");
// puxar para atualizar, rolagem e topo
await n(() => window.__hfTelasApp({ acao: "puxar" })); ok(await esperar(() => n(() => window.__n.m.some((m) => m.puxou)), 15000), "puxar para atualizar termina");
await q().evaluate(() => window.dispatchEvent(new CustomEvent("hf:aba-de-novo"))); ok(await esperar(() => n(() => window.__n.m.some((m) => m.topoJa))), "tocar de novo na aba sobe");
// abrir a galeria pede um toque de verdade: se ele não chegar à página, ela aparece por uns segundos para a pessoa tocar nela
{ let abriu = false; p.on("filechooser", () => { abriu = true; });
  const uma = async () => { const antes = await n(() => window.__n.m.filter((m) => m.menu).length); if (!(await tocar("Trocar a capa"))) return false; let m; if (!(await esperar(async () => (m = await n((k) => window.__n.m.filter((x) => x.menu)[k], antes))))) return false;
    const ls = m.s[0].l; await n(([id, i]) => window.__hfTelasApp({ acao: "menu", id, n: i }), [m.menu, ls.findIndex((x) => x.r === "Uma foto")]); return ls.map((x) => x.r).join(); };
  const r1 = await uma(); ok(/Uma foto,De 2 a 4 fotos/.test(r1) && await esperar(() => abriu), "Trocar a capa: as opções no menu do app e a galeria abre (" + r1 + ")"); abriu = false; await vis(true);
  await q().evaluate(() => Object.defineProperty(navigator, "userActivation", { value: { isActive: false }, configurable: true })); ok(await uma() && await vis(false) && !abriu, "capa sem toque de verdade: a página aparece para a pessoa tocar");
  await p.keyboard.press("Escape"); await q().evaluate(() => document.querySelector(".folha.aberta [data-fechar]")?.click()); ok(await vis(true, 11000), "fechou as opções: a tela do app volta"); }
// deslizar: as abas de cima do Perfil
const abaP = () => q().evaluate(() => document.querySelector("#abasMeuPerfil [aria-selected=true]").getAttribute("aria-label"));
const gesto = async (lado, vai) => { await n(([lado]) => { window.__hfTelasApp({ acao: "arrastoComecou", lado, y: 0 }); window.__hfTelasApp({ acao: "arrasto", p: lado === "esq" ? -.5 : .5 }); }, [lado]); await espera(250); const t = await n(() => window.__n.transp); await n((vai) => window.__hfTelasApp({ acao: "arrastoFim", vai, v: 0 }), vai); await espera(1300); return t; };
const a0 = await abaP(); ok(await gesto("esq", true) === true && await abaP() !== a0 && await vis(true), `deslizar troca a aba de cima (${a0} → ${await abaP()}) e a tela do app volta`);
ok(await n(() => window.__hfShell.atual) === "perfil", "sem sair do Perfil"); await gesto("dir", true); ok(await abaP() === a0, "e volta");
await gesto("esq", false); ok(await abaP() === a0 && await vis(true), "desistir deixa como estava");
await n(() => { const d = document.createElement("div"); d.className = "hf-confirma-fundo"; d.id = "xx"; document.body.appendChild(d); }); ok(await vis(false), "pergunta da casca não fica escondida atrás"); await n(() => document.getElementById("xx").remove()); ok(await vis(true), "e volta");
// outra página no quadro
const tela = () => n(() => (window.__n.visivel ? window.__n.mostrar.at(-1).tela : "")), conf = () => p.frame({ url: /configuracoes\.html/ });
ok(await tocar("Configurações") && await esperar(async () => await tela() === "config", 25000), "engrenagem: Configurações também na tela do app");
await espera(1200); const tc = await n(() => { const N = window.__n; return [N.topo, ...N.ordem.map((l) => N.b[l[2][0][2]])].filter(Boolean).flatMap((r) => r.l.filter((x) => x[0] === "t").map((x) => x[5])).join(" ¦ "); });
ok(/Dados da conta/.test(tc) && /Aparência/.test(tc) && /Sair da conta/.test(tc), "com os itens do menu");
{ const N = await n(() => { const N = window.__n; return { w: N.w, fundo: N.fundo, escuro: true, topo: N.topo, ordem: N.ordem, b: N.b }; }); N.escuro = !CLARO; fs.writeFileSync(`saida/config-modelo${CLARO ? "-claro" : ""}.json`, JSON.stringify(N)); }
ok(await tocar("Aparência") && await esperar(() => n(() => window.__n.m.at(-1).ir === 0 || window.__n.m.slice(-4).some((m) => m.ir === 0))) && await tela() === "config", "entrar num assunto troca o desenho e começa do alto");
ok(await tocar("Tema") && await esperar(() => n(() => window.__n.m.findLast((m) => m.menu)?.t === "Tema")), "as escolhas abrem no menu do app");
ok(await n(() => window.__n.m.findLast((m) => m.menu).s[0].l.filter((x) => x.m === 1).length) === 1, "com a de agora marcada");
await tocar("Voltar"); ok(await esperar(async () => /Dados da conta/.test((await tudo()).map(textos).join(" "))), "a seta volta ao menu");
ok(await tocar("Privacidade") && await esperar(async () => /Status online/.test((await tudo()).map(textos).join(" "))), "outro assunto"); await tocar("Voltar"); await espera(600);
await tocar("Voltar"); ok(await esperar(async () => await tela() === "perfil", 25000), "e do menu, ao Perfil"); await esperar(() => !!q()); await esperar(() => q().evaluate(() => window.__hfTelaPronta === true), 20000); await espera(800);
// chave desligada
await q().evaluate(() => { localStorage.setItem("hf-msgs-nativa", "0"); }); ok(await vis(false), "chave desligada: a página, como antes");
ok(await q().evaluate(() => getComputedStyle(document.querySelector(".pagina")).opacity === "1"), "e ela aparece");
ok(!erros.length, "nenhum erro na página" + (erros.length ? ": " + erros[0] : ""));
process.exit();
