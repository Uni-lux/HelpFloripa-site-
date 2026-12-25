// Mensagens desenhado pelo app (msgs-nativa.js + MensagensPlugin.java, 23/12/2026): quando a lista do app aparece, some e o que ela pede.
// App de mentira: o plugin anota o que a página manda. A tela de verdade é testada em MensagensNoAparelhoTest (Android virtual).
// Uso: ./emulador.sh && node seed.mjs && node t-msgs-nativa.mjs
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const esperar = async (fn, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn().catch(() => false)) return true; await new Promise((r) => setTimeout(r, 120)); } return false; };
const app = ({ uid, ligada, conta }) => {
  if (ligada) localStorage.setItem("hf-msgs-nativa", "1"); else localStorage.setItem("hf-msgs-nativa", "0");
  if (window.top !== window) { window.HFNativo = window.top.HFNativo; return; }
  const N = window.__n = { preparar: [], estado: [], mostrar: [], esconder: 0, lado: [], filtrar: [], topo: 0, desligar: 0, visivel: false };
  window.HFNativo = { msgLado: (f) => N.lado.push(f) };
  window.Capacitor = { isNativePlatform: () => true, Plugins: {
    ChamadaNativa: { estado: async () => ({ disponivel: true, uid: conta || uid }), entrar: async () => ({ uid: conta || uid }), sair: async () => {}, config: async () => ({}), pendentes: async () => ({ lista: [] }), feito: async () => {} },
    MensagensNativas: {
      preparar: async (o) => { N.preparar.push(o); if (o.uid !== uid) throw new Error("conta"); return { ok: true }; },
      estado: async (o) => { N.estado.push(o.pagina); }, mostrar: async (o) => { N.mostrar.push(o); N.visivel = true; }, esconder: async () => { N.esconder++; N.visivel = false; },
      filtrar: async (o) => { N.filtrar.push(o.filtro); }, topo: async () => { N.topo++; }, desligar: async () => { N.desligar++; N.visivel = false; }
    },
    HFNotif: { toque: async () => {}, limpar: async () => {}, conversa: async () => {}, sessao: async () => {}, estado: async () => ({ nativo: 2, telaCheia: true }), emLigacao: async () => ({}), addListener: () => ({ remove() {} }) }
  } };
};
const erros = [];
async function abrir(cfg) {
  const A = await navegador({ mobile: true, rede: true });
  await A.ctx.addInitScript(app, { uid: U.ana, ...cfg });
  const p = await entrar(A.ctx, "ana", "feed.html");
  p.on("pageerror", (e) => erros.push(e.message));
  await p.waitForFunction(() => !!document.querySelector('iframe.hf-quadro[data-id="mensagens"]')?.dataset.carregou, null, { timeout: 45000 });
  const m = () => p.frame({ url: /mensagens\.html/ });
  await esperar(() => m().evaluate(() => !!window.__hfEstadoNativa?.()), 20000);
  return { A, p, m, n: (f) => p.evaluate(f), vis: (sim, ms = 6000) => esperar(async () => (await p.evaluate(() => window.__n.visivel)) === sim, ms) };
}

{ // 1) ligada
  const { A, p, m, n, vis } = await abrir({ ligada: true });
  ok(await esperar(() => n(() => window.__n.preparar.length > 0)), "a tela do app é preparada antes do 1º toque");
  const pr = await n(() => window.__n.preparar[0]);
  ok(pr.uid === U.ana && typeof pr.escuro === "boolean" && await esperar(() => n(() => { const x = window.__n.estado.at(-1) || window.__n.preparar[0].pagina; return !!x?.notas && !!x.suporte; })), "com a conta, o tema e o que só a página sabe");
  ok(!(await n(() => window.__n.visivel)), "no Diário ela não aparece");
  await n(() => window.__hfShell.ir("mensagens"));
  ok(await vis(true), "tocar em Mensagens mostra a tela do app");
  const base = await n(() => window.__n.mostrar.at(-1).base);
  ok(base > .04 && base < .12, `acima da barra de baixo (${(base * 100).toFixed(1)}% da altura)`);

  await p.evaluate((c) => window.__hfMsgNativa({ acao: "conversa", conversa: c }), U.conv);
  ok(await vis(false) && await m().evaluate(() => document.body.classList.contains("chat-aberto")), "tocar numa conversa abre ela e a lista do app sai da frente");
  await m().fill("#texto", "rascunho de teste");
  await m().evaluate(() => history.back());
  ok(await vis(true), "voltar da conversa mostra a lista do app de novo");
  ok(await esperar(() => p.evaluate((c) => window.__n.estado.at(-1)?.rascunhos?.[c] === "rascunho de teste", U.conv)), "com o rascunho na linha");
  await n(() => window.__hfMsgNativa({ acao: "conversa", conversa: "../x" }));
  ok(await n(() => window.__n.visivel), "id estranho de conversa não faz nada");

  for (const [acao, id] of [["config", "painelConfig"], ["nova", "painelNova"], ["suporte", "painelSuporte"]]) {
    await p.evaluate((a) => window.__hfMsgNativa({ acao: a }), acao);
    const abriu = await vis(false) && await m().evaluate((i) => document.getElementById(i).classList.contains("aberto"), id);
    await m().evaluate(() => document.querySelector(".painel.aberto [data-fechar-painel]").click());
    ok(abriu && await vis(true), `${acao}: abre por cima e, ao fechar, a lista do app volta`);
  }
  await n(() => window.__hfMsgNativa({ acao: "notas" }));
  ok(await vis(false) && await m().evaluate(() => !document.getElementById("notasPane").hidden), "Notas abre");
  await m().evaluate(() => document.getElementById("btnFecharNotas").click());
  ok(await vis(true), "fechar as Notas volta para a lista do app");
  await n(() => window.__hfMsgNativa({ acao: "tirarNotas" }));
  ok(await esperar(() => n(() => window.__n.estado.at(-1)?.atalhoNotas === false)), "tirar as Notas da lista chega à tela do app");

  // Filtro pelas Configurações
  await n(() => window.__hfMsgNativa({ acao: "config" })); await vis(false);
  await m().evaluate(() => document.querySelector('[data-ir-filtro="arquivadas"]').click());
  ok(await vis(true) && await esperar(() => n(() => window.__n.filtrar.at(-1) === "arquivadas")), "Configurações → Arquivadas abre o filtro na lista do app");

  // Deslizar
  await n(() => { window.__n.lado = []; window.__hfMsgNativa({ acao: "arrastoComecou", lado: "esq" }); window.__hfMsgNativa({ acao: "arrasto", p: -.5 }); });
  ok(await n(() => window.__n.lado.at(-1) === -.5), "deslizar: a tela do app anda junto com a página");
  await n(() => window.__hfMsgNativa({ acao: "arrastoFim", vai: false, v: 0 }));
  ok(await esperar(() => n(() => window.__n.lado.some((x) => Math.abs(x) < .001))) && await vis(true), "soltar no começo: volta para o lugar");
  ok(await n(() => window.__hfShell.atual) === "mensagens", "e continua em Mensagens");
  await new Promise((r) => setTimeout(r, 600));
  await n(() => { window.__hfMsgNativa({ acao: "arrastoComecou", lado: "esq" }); window.__hfMsgNativa({ acao: "arrasto", p: -.6 }); window.__hfMsgNativa({ acao: "arrastoFim", vai: true, v: -1 }); });
  ok(await esperar(() => n(() => window.__hfShell.atual === "perfil")) && await vis(false), "deslizar até o fim: vai para o Perfil e a tela sai");
  await n(() => { window.__n.lado = []; window.__hfShell.comecar("perfil", "dir"); window.__hfShell.mover(innerWidth * .5); });
  ok(Math.abs(await n(() => window.__n.lado.at(-1)) + .5) < .01, "voltando do Perfil com o dedo, ela entra pela esquerda");
  await n(() => window.__hfShell.terminar(true, 1));
  await new Promise((r) => setTimeout(r, 700));
  ok(await vis(true), "e fica");

  // Janela da casca por cima
  await n(() => { const d = document.createElement("div"); d.className = "hf-confirma-fundo"; d.id = "xx"; document.body.appendChild(d); });
  ok(await vis(false), "pergunta por cima de tudo (ex.: Sair?) não fica escondida atrás da lista");
  await n(() => document.getElementById("xx").remove());
  ok(await vis(true), "fechou, a lista volta");
  await n(() => window.__hfShell.msgTopo());
  ok(await n(() => window.__n.topo) === 1, "tocar de novo na aba sobe a lista");
  await n(() => window.__hfShell.ir("diario"));
  ok(await vis(false), "sair da aba esconde");
  await A.fechar?.(); await A.ctx.close().catch(() => {});
}
{ // 2) desligada, conta diferente e a chave do teste
  const { A, p, m, n, vis } = await abrir({ ligada: false });
  await n(() => window.__hfShell.ir("mensagens"));
  await new Promise((r) => setTimeout(r, 1500));
  ok(!(await n(() => window.__n.preparar.length + window.__n.mostrar.length)), "chave desligada: a lista da página, como antes");
  await m().evaluate(() => document.getElementById("btnConfig").click());
  ok(await m().evaluate(() => document.getElementById("cfgNativaLinha").hidden), "a chave do teste não aparece mais");
  await m().evaluate((u) => { localStorage.setItem("hf-equipe-" + u, JSON.stringify({ eh: true })); document.querySelector('[data-cfg-pag="conversas"]').click(); }, U.ana);
  await m().evaluate(() => { document.querySelector("#painelConfig [data-fechar-painel]").click(); });
  await new Promise((r) => setTimeout(r, 500));
  ok(await m().evaluate(() => document.getElementById("cfgNativaLinha").hidden), "nem para a equipe (ligado para todos)");
  const chave = (v) => m().evaluate((v) => (v ? localStorage.removeItem("hf-msgs-nativa") : localStorage.setItem("hf-msgs-nativa", "0")), v);
  await m().evaluate(() => document.querySelector("#painelConfig [data-fechar-painel]").click());
  await chave(true);
  ok(await vis(true), "sem nada guardado: ligada para todos");
  await chave(false);
  ok(await vis(false) && await n(() => window.__n.desligar) === 1, "desligou: volta a de antes");
  await A.ctx.close().catch(() => {});
  const b = await abrir({ ligada: true, conta: "outra" });
  await b.n(() => window.__hfShell.ir("mensagens"));
  await new Promise((r) => setTimeout(r, 2000));
  ok(!(await b.n(() => window.__n.visivel)), "o app está em outra conta: não mostra nada dela");
  await b.A.ctx.close().catch(() => {});
}
ok(!erros.length, "sem erros de página" + (erros.length ? ": " + [...new Set(erros)].join(" | ").slice(0, 300) : ""));
process.exit(process.exitCode || 0);
