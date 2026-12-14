// Barras do celular no app do Android (app-barras.js, 14/12/2026): com um Capacitor de mentira, a página pede ao app
// a cor das barras no tema do site (ícones escuros no claro, claros no escuro), também na rede (só a janela de cima),
// e o app antigo (sem o plugin Barras) recebe a cor dos ícones pelo SystemBars. O quadro laranja de foco não aparece.
// Uso: ./emulador.sh  →  node seed.mjs  →  node t-app-barras.mjs
import { navegador, entrar, BASE } from "./nav.mjs";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };

const appNovo = () => {
  if (window.top !== window) return;
  window.__barras = [];
  window.__app = [];
  window.Capacitor = { isNativePlatform: () => true, isPluginAvailable: (n) => ["Barras", "HFApp"].includes(n), Plugins: {
    Barras: { cor: async (d) => { window.__barras.push(d); } },
    HFApp: { baixar: async (d) => { window.__app.push(["baixar", d]); return { onde: "downloads" }; }, compartilhar: async (d) => { window.__app.push(["compartilhar", d]); } } } };
};
const appAntigo = () => {
  if (window.top !== window) return;
  window.__estilos = [];
  window.Capacitor = { isNativePlatform: () => true, Plugins: { SystemBars: { setStyle: async (d) => { window.__estilos.push(d); } } } };
};
const ultima = (p) => p.evaluate(() => (window.__barras || []).at(-1) || null);
const esperarCor = async (p, fn, t = 8000) => { for (let i = 0; i < t / 200; i++) { const u = await ultima(p); if (u && fn(u)) return u; await p.waitForTimeout(200); } return ultima(p); };
const tema = (t) => `localStorage.setItem("hf-chat-config", JSON.stringify({ tema: "${t}" }))`;

// 1) App novo, Início no claro e no escuro.
const B = await navegador({ mobile: true });
await B.ctx.addInitScript(appNovo);
await B.ctx.addInitScript(tema("claro"));
const p = await entrar(B.ctx, "ana", "index.html");
let u = await esperarCor(p, (x) => x.claroCima);
ok(u?.cima === "#ffffff" && u.claroCima === true, `Início claro: barra de cima branca com ícones escuros (${JSON.stringify(u)})`);
ok(u?.claroBaixo === true, "Início claro: barra de baixo clara");
ok(await p.evaluate(() => document.documentElement.classList.contains("hf-app")), "a página sabe que está no app (html.hf-app)");

// Troca o tema na própria página (como o menu): a barra acompanha.
await p.evaluate(() => { document.documentElement.dataset.theme = "dark"; document.querySelector('meta[name="theme-color"]').content = "#000000"; });
u = await esperarCor(p, (x) => !x.claroCima);
ok(u?.cima === "#000000" && u.claroCima === false && u.claroBaixo === false, `trocou para o escuro: barras pretas com ícones claros (${JSON.stringify(u)})`);

// 2) Rede (rede.html): só a janela de cima fala com o app, no tema da casca.
await p.evaluate(() => localStorage.setItem("hf-chat-config", JSON.stringify({ tema: "claro" })));
await p.goto(BASE + "rede.html?aba=perfil");
await p.waitForTimeout(2500);
u = await esperarCor(p, (x) => x.claroCima);
ok(u?.cima === "#ffffff" && u.baixo === "#ffffff" && u.claroBaixo, `rede no claro: em cima e embaixo brancos, ícones escuros (${JSON.stringify(u)})`);
ok(await p.evaluate(() => [...document.querySelectorAll("iframe")].every((f) => { try { return !f.contentWindow.__hfAppBarras; } catch { return true; } })), "os quadros da rede não falam com o app");

// Quadro laranja de foco: item da barra focado não tem contorno.
const fr = p.frames().find((f) => /usuarios\.html|feed\.html/.test(f.url()));
if (fr) {
  await fr.waitForSelector("#barraRede a", { timeout: 15000 }).catch(() => {});
  const contorno = await fr.evaluate(() => { const a = document.querySelector("#barraRede a"); if (!a) return "sem barra"; a.focus(); return getComputedStyle(a).outlineStyle; });
  ok(contorno === "none", `item da barra de baixo focado sem o quadro de foco (outline: ${contorno})`);
} else ok(false, "achou o quadro da rede");

// Baixar e compartilhar (app-nativo.js): no quadro da rede, pelo app da janela de cima.
if (fr) {
  await fr.evaluate(() => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["olá"], { type: "text/plain" })); a.download = "nota.txt"; a.click(); URL.revokeObjectURL(a.href); });
  await p.waitForTimeout(800);
  let ch = await p.evaluate(() => window.__app);
  const b = ch.find((x) => x[0] === "baixar")?.[1];
  ok(b?.nome === "nota.txt" && b.mime.startsWith("text/plain") && Buffer.from(b.dados, "base64").toString() === "olá", `baixar (a.download + a.click) vai para o app (${JSON.stringify(b)})`);
  await fr.evaluate(() => navigator.share({ title: "Perfil", text: "Veja", url: "https://helpfloripa.com.br/@ana", files: [new File(["x"], "qr.png", { type: "image/png" })] }));
  await p.waitForTimeout(500);
  ch = await p.evaluate(() => window.__app);
  const c = ch.find((x) => x[0] === "compartilhar")?.[1];
  ok(c?.texto.includes("Veja") && c.texto.includes("@ana") && c.arquivos?.[0]?.nome === "qr.png", "navigator.share abre o Compartilhar do Android com o arquivo");
}
await B.browser.close();

// 3) App antigo (sem o plugin Barras): só a cor dos ícones, pelo SystemBars.
const C = await navegador({ mobile: true });
await C.ctx.addInitScript(appAntigo);
await C.ctx.addInitScript(tema("claro"));
const q = await entrar(C.ctx, "ana", "index.html");
await q.waitForFunction(() => (window.__estilos || []).length >= 2, null, { timeout: 8000 }).catch(() => {});
const est = await q.evaluate(() => window.__estilos || []);
ok(est.some((e) => e.bar === "StatusBar" && e.style === "LIGHT"), `app antigo, tema claro: barra de status LIGHT = ícones escuros (${JSON.stringify(est)})`);
ok(est.some((e) => e.bar === "NavigationBar"), "app antigo: barra de navegação também");
await C.browser.close();

// 4) Fora do app: nada acontece.
const D = await navegador({ mobile: true });
const r = await entrar(D.ctx, "ana", "index.html");
await r.waitForTimeout(1500);
ok(!(await r.evaluate(() => document.documentElement.classList.contains("hf-app"))), "no navegador comum o app-barras.js não faz nada");
await D.browser.close();
