// Diário desenhado pelo app do Android (tela-nativa.js, telas-nativas.js + TelaRetrato.java, 26/12/2026): o desenho que a página manda, quando a tela
// aparece e o que os toques de lá fazem aqui. App de mentira; a tela de verdade é o DiarioNoAparelhoTest (usa saida/feed-modelo*.json).
// Uso: ./emulador.sh && node servidor-csp.mjs && node seed.mjs && node t-diario-nativo.mjs [360] [claro] [antigo]
import fs from "fs"; import { execSync } from "child_process";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const tem = (x) => process.argv.includes(x), CLARO = tem("claro"), ANTIGO = tem("antigo");
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
const esperar = async (fn, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await Promise.resolve().then(fn).catch(() => false)) return true; await espera(100); } return false; };
const app = ({ uid, claro, v }) => {
  localStorage.setItem("hf-msgs-nativa", "1"); localStorage.setItem("hf-chat-config", JSON.stringify({ tema: claro ? "claro" : "escuro" }));
  if (window.top !== window) { window.HFNativo = window.top.HFNativo; return; }
  const T = {}, N = window.__n = { T, m: [], mostrar: [], visivel: "", transp: false };
  window.HFNativo = { telaLado: () => {}, msgLado: () => {} };
  window.Capacitor = { isNativePlatform: () => true, Plugins: {
    MensagensNativas: { preparar: async () => { throw new Error("fora do teste"); }, esconder: async () => {}, mostrar: async () => {}, estado: async () => {}, desligar: async () => {} },
    TelasNativas: {
      preparar: async () => ({ ok: true, copia: false, v }), transparente: async ({ sim }) => { N.transp = sim; }, vidro: async ({ sim }) => { N.vidro = sim; },
      receber: async ({ m }) => { m = JSON.parse(JSON.stringify(m)); N.m.push(m); const t = T[m.tela] ||= { b: {}, ordem: [] }; if (!("aviso" in m)) Object.assign(t.b, m.b || {}); for (const k of ["ordem", "topo", "fundo", "w", "flut", "some", "segue"]) if (k in m) t[k] = m[k]; },
      mostrar: async (o) => { N.mostrar.push(o); N.visivel = o.tela; N.transp = false; }, esconder: async () => { N.visivel = ""; }, desligar: async () => { N.visivel = ""; }
    }
  } };
};
// Publicações: 3 fotos, um texto, uma enquete.
const px = (c) => "data:image/svg+xml;utf8," + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="400" height="500"><rect width="400" height="500" fill="${c}"/></svg>`);
const J = fs.existsSync("saida/fotos-pub") ? fs.readdirSync("saida/fotos-pub").filter((x) => x.endsWith(".jpg")).slice(0, 3).map((f) => "data:image/jpeg;base64," + fs.readFileSync("saida/fotos-pub/" + f).toString("base64")) : [];
const fotos = J.length === 3 && J.every((x) => x.length < 200000) ? J : ["#c33", "#3a3", "#33c"].map(px);
const agora = Date.now(), cria = (id, o, min) => db.doc("diario/" + id).set({ autorId: U.bruno, nome: "Bruno", fotoPerfil: "", texto: "", mediaUrl: "", mediaTipo: "", criadoEm: Timestamp.fromMillis(agora - min * 60000), ...o });
await cria("dnfotos", { texto: "Três fotos do dia #praia", mediaUrl: fotos[0], mediaTipo: "imagem", midias: fotos }, 4);
await cria("dntexto", { texto: "Só um texto para o Diário no app" }, 5);
await cria("dnenq", { texto: "", enquete: { pergunta: "Qual prefere?", opcoes: ["Praia", "Serra"], fimEm: Timestamp.fromMillis(agora + 864e5) } }, 6);
for (const id of ["dnfotos", "dntexto"]) await db.doc(`curtidas/${id}_${U.ana}`).delete();

const erros = [];
const A = await navegador({ mobile: true, rede: true });
await A.ctx.addInitScript(app, { uid: U.ana, claro: CLARO, v: ANTIGO ? undefined : tem("v2") ? 2 : 3 });
// O Firebase de teste trava com as 4 abas da rede abertas: aqui só o Diário (e o Perfil, no fim).
await A.ctx.route(/\/(mural|mensagens)\.html/, (r) => r.fulfill({ contentType: "text/html", body: "<title>x</title>" }));
let comPerfil = ANTIGO; await A.ctx.route(/\/usuarios\.html/, (r) => (comPerfil ? r.fallback() : r.fulfill({ contentType: "text/html", body: "<title>x</title>" })));
const p = await entrar(A.ctx, "ana", "feed.html"); if (tem("360")) await p.setViewportSize({ width: 360, height: 760 });
p.on("pageerror", (e) => erros.push(e.message));
const n = (f, a) => p.evaluate(f, a), q = () => p.frame({ url: /feed\.html/ });
const vis = (t, ms = 9000) => esperar(async () => (await n(() => window.__n.visivel)) === t, ms);
const tudo = () => n(() => { const T = window.__n.T.diario; const r = [T.topo]; for (const l of T.ordem) for (const [, , i] of l[2]) r.push({ i, y: l[0], ...T.b[i] }); return r.filter(Boolean); });
const textos = (r) => r.l.filter((x) => x[0] === "t").map((x) => x[5]).join(" ¦ ");
const manda = (o) => n((o) => window.__hfTelasApp(o), o);
/** O bloco da publicação com este texto. */
const cartao = async (t) => (await tudo()).find((r) => textos(r).includes(t));
const tocar = async (nome, bloco = null) => { const alvo = await n(([nome, bloco]) => { const T = window.__n.T.diario, r = [["topo", T.topo], ...T.ordem.flatMap((l) => l[2].map(([, , i]) => [i, T.b[i]])), ...(T.flut || []).map((x) => [x.id, x])]; for (const [b, x] of r) if (!bloco || b === bloco) for (const c of x?.l || []) if (c[0] === "b" && c[7].startsWith(nome)) return { b, n: c[6], nome: c[7] }; return null; }, [nome, bloco]); if (!alvo) return false; await manda({ acao: "toque", ...alvo, y: await q().evaluate(() => scrollY) }); return true; };

await esperar(() => q().evaluate(() => !!document.querySelector("#listaFeed .post-card")), 30000);
if (ANTIGO) {
  await espera(4000); ok(await n(() => window.__n.visivel === "" && !window.__n.T.diario), "app antigo: o Diário continua sendo a página");
  ok(await q().evaluate(() => getComputedStyle(document.querySelector("main")).opacity === "1"), "e a página está à vista");
  await n(() => window.__hfShell.ir("perfil")); ok(await vis("perfil", 30000), "o Perfil continua no app"); await A.browser.close(); process.exit();
}
ok(await vis("diario", 25000), "o Diário aparece desenhado pelo app");
await espera(2500);
const l1 = await tudo(), t1 = l1.map(textos).join(" ¦ ");
ok(/Para você/.test(t1) && /Seguindo/.test(t1) && /Textos/.test(t1) && l1[0].h < 80 && !/Seguindo/.test(textos(l1[0])) && l1.findIndex((r) => /Seguindo/.test(textos(r))) > l1.findIndex((r) => /Seu flash|Criar/.test(textos(r))), "as abas ficam embaixo do flash, fora do topo");
ok(/Seu flash|Criar/.test(t1) && /Só um texto para o Diário no app/.test(t1) && /Qual prefere\?/.test(t1), "Flash, texto e enquete no desenho");
const T = await n(() => window.__n.T.diario); ok(T.some === 1 && T.segue === 1, "o topo some ao descer e a página acompanha");
ok(T.flut?.length === 1 && T.flut[0].l.some((x) => x[0] === "b") && T.flut[0].x > 200, "o + vai solto, por cima");
ok(await q().evaluate(() => getComputedStyle(document.querySelector("main")).opacity === "0" && getComputedStyle(document.getElementById("barraRede")).opacity === "1"), "a página não aparece por baixo; a barra continua");
const m = { w: T.w, fundo: T.fundo, topo: T.topo, ordem: T.ordem, b: T.b, flut: T.flut, some: 1, segue: 1, escuro: !CLARO }; fs.writeFileSync(`saida/feed-modelo${CLARO ? "-claro" : ""}.json`, JSON.stringify(m));
ok(l1.every((r) => !r.l.some((x) => x[0] === "t" && /^(Curtir|Comentar|Republicar|Enviar|Compartilhar|Salvar)$/.test(x[5]))), "os nomes escondidos dos botões não aparecem desenhados"); ok(await esperar(async () => /Toque para votar/.test((await tudo()).map(textos).join(" ¦ "))), "a primeira letra sai maiúscula");
const kb = Math.round(JSON.stringify(m).length / 1024); ok(kb < 3000, `tamanho do desenho: ${kb} KB`);
await espera(1200); const ant = await n(() => window.__n.m.length); await espera(2500); ok(await n((a) => window.__n.m.length - a <= 1, ant), "parado, a página não fica mandando nada");

const f = await cartao("Três fotos") || (await tudo()).find((r) => r.l.some((x) => x[0] === "h" && x[7] === 1));
const tri = f?.l.find((x) => x[0] === "h" && x[7] === 1), dup = f?.l.find((x) => x[0] === "d");
ok(tri && tri[5] > tri[3] * 2.8 && dup, "3 fotos: uma por vez, e dois toques curtem");
await manda({ acao: "trilho", b: f.i, n: tri[8], x: tri[3] });
ok(await esperar(() => q().evaluate(() => Math.round(document.querySelector('[data-id="dnfotos"] .car-trilho').scrollLeft) > 100)), "passar a foto no app passa na página");
ok(await esperar(async () => textos((await tudo()).find((r) => r.i === f.i)).includes("2/3")), "e o contador vira 2/3");
await manda({ acao: "duplo", b: f.i, n: dup[6] });
ok(await esperar(async () => (await db.doc(`curtidas/dnfotos_${U.ana}`).get()).exists), "dois toques curtem de verdade");
ok(await q().evaluate(() => !document.querySelector(".coracao-pulo")), "sem um segundo coração por baixo");
const tx = await cartao("Só um texto"); ok(await tocar("Curtir", tx.i) && await esperar(async () => (await db.doc(`curtidas/dntexto_${U.ana}`).get()).exists), "o coração da barra curte");

const alto = await q().evaluate(() => Math.min(600, document.documentElement.scrollHeight - innerHeight)); await manda({ acao: "rolou", y: alto });
ok(await esperar(() => q().evaluate((y) => Math.abs(scrollY - y) < 3, alto)), "a página acompanha a rolagem");
ok(await q().evaluate(() => !document.getElementById("barraRede").style.transform), "e a barra de baixo fica parada");
const rm = await n(() => window.__n.m.length); await espera(700); ok(await n((a) => !window.__n.m.slice(a).some((x) => "rolar" in x), rm), "sem devolver a rolagem para o app");
await manda({ acao: "rolou", y: 0 }); await espera(300);

if (tem("v2")) ok(await tocar("Comentar", tx.i) && await vis(""), "app de antes: comentários abrem na página e a tela sai da frente");
else {
  ok(await tocar("Comentar", tx.i) && await esperar(() => n(() => window.__n.vidro === true)), "comentários abrem por cima e a tela do app fica parada atrás"); await espera(700);
  ok(await n(() => window.__n.visivel === "diario"), "sem trocar uma pela outra");
  // Fundo transparente de verdade: o ponto fora da janela não tem cor própria da página (só o véu da janela).
  await p.screenshot({ omitBackground: true, path: "saida/vidro.png" });
  const al = JSON.parse(execSync(`python3 -c "from PIL import Image; i=Image.open('saida/vidro.png').convert('RGBA'); w,h=i.size; print([i.getpixel((w//2,20))[3], i.getpixel((w//2,h-60))[3]])"`).toString());
  ok(al[0] < 230 && al[1] > 250, "a página fica transparente fora da janela " + al);
  await q().click("#folhaComentarios .cf-campo textarea"); ok(await q().evaluate(() => document.activeElement?.closest("#folhaComentarios") !== null), "os toques chegam na janela");
}
await esperar(() => q().evaluate(() => !!document.querySelector(".folha.aberta"))); await espera(500); await q().evaluate(() => document.querySelector(".folha.aberta [data-fechar]").click()); ok(await vis("diario"), "fechou, a tela volta");
await espera(600); ok(await n(() => !window.__n.vidro) && await q().evaluate(() => !document.documentElement.classList.contains("app-vidro") && document.documentElement.classList.contains("app-cobre")), "fechou: a tela volta para a frente");
ok(await tocar("Criar uma publicação") && await vis(tem("v2") ? "" : "diario") && await esperar(() => q().evaluate(() => !!document.querySelector("#folhaPublicar.aberta"))), "o + abre o formulário");
await espera(500); await q().evaluate(() => document.querySelector("#folhaPublicar [data-fechar]").click()); await vis("diario"); await espera(900);
ok(await tocar("Textos") && await esperar(async () => { const r = (await tudo()).map(textos).join(" "); return r.includes("Só um texto") && !r.includes("Três fotos"); }), "a aba Textos muda a lista no app");
await tocar("Para você"); await esperar(async () => (await tudo()).map(textos).join(" ").includes("praia") || !!(await cartao("Três fotos")));

// gesto: a página faz o movimento
await manda({ acao: "arrastoComecou", lado: "esq", y: 0 });
ok(await n(() => window.__n.transp) && await q().evaluate(() => getComputedStyle(document.querySelector("main")).opacity === "1"), "deslizar: a tela fica transparente e a página se mexe");
await manda({ acao: "arrasto", p: -0.4 }); ok(await q().evaluate(() => /-1\d\dpx/.test(document.getElementById("listaFeed").style.transform)), "o Diário anda com o dedo");
await manda({ acao: "arrastoFim", vai: true, v: -1 });
ok(await esperar(() => q().evaluate(() => document.querySelector("#abasDiario [aria-selected=true]").dataset.dia === "seguindo")) && await n(() => window.__hfShell.atual === "diario") && await vis("diario"), "e troca para Seguindo, na aba de cima");
await espera(900); ok(await n(() => !window.__n.transp), "a tela do app volta"); await tocar("Para você"); await espera(900);
await manda({ acao: "arrastoComecou", lado: "dir", y: 0 }); await manda({ acao: "arrasto", p: 0.1 }); await manda({ acao: "arrastoFim", vai: false, v: 0 });
await espera(900); ok(await n(() => !window.__n.transp && window.__n.visivel === "diario"), "desistir do gesto volta ao normal");
comPerfil = true; await p.evaluate(() => { const f = [...document.querySelectorAll("iframe")].find((x) => /usuarios/.test(x.src)); if (f) f.src = "usuarios.html"; });
await n(() => window.__hfShell.ir("perfil")); ok(await vis("perfil", 30000), "Perfil e Diário não se atrapalham"); await n(() => window.__hfShell.ir("diario")); ok(await vis("diario"), "e de volta");
await manda({ acao: "puxar" }); ok(await esperar(() => n(() => window.__n.m.some((x) => x.tela === "diario" && x.puxou))), "puxar atualiza e avisa que acabou");
ok(!erros.length, "sem erro na página " + erros.slice(0, 2));
await A.browser.close(); process.exit();
