// Prints do dono de 22/12/2026. Partes (rodar juntas em abas separadas): audio | nativo | painel | perfil | vivo
//   node t-chat-gaveta.mjs audio     gavetinha: arrastar para descartar, voltar pergunta, prévia
//   node t-chat-gaveta.mjs nativo    gravador do app (plugin de mentira): grava, pausa, prévia, envia .m4a, cancela, reserva
//   node t-chat-gaveta.mjs painel    painel do tamanho do teclado, rolar não aumenta, tom de pele, humores sem corte
//   node t-chat-gaveta.mjs perfil    tocar no nome do topo não passa pelo próprio perfil; voltar cai na conversa
//   node t-chat-gaveta.mjs vivo      localização ao vivo: encerrada, sem sinal, app nativo
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
const parte = process.argv[2] || "audio";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
const CONV = [U.ana, U.bruno].sort().join("_");
const EU = parte === "nativo" ? "bruno" : "ana"; // contas diferentes: as partes podem rodar ao mesmo tempo
const audios = async () => (await db.collection(`conversas/${CONV}/mensagens`).where("tipoArquivo", "==", "audio").get()).docs.map((d) => d.data()).filter((d) => d.remetenteId === U[EU]);
const A = await navegador({ mobile: true, camera: parte === "audio" || parte === "nativo" });
const foto = (n) => p.screenshot({ path: `saida/fv/${n}.png` });
if (parte === "nativo" || parte === "vivo") await A.ctx.addInitScript((op) => {
  // 1 s de silêncio em WAV faz o papel do .m4a (só para a prévia ter o que tocar)
  const wav = () => { const n = 8000, b = new Uint8Array(44 + n), v = new DataView(b.buffer), t = (o, s) => [...s].forEach((c, i) => { b[o + i] = c.charCodeAt(0); }); t(0, "RIFF"); v.setUint32(4, 36 + n, true); t(8, "WAVEfmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); t(36, "data"); v.setUint32(40, n, true); b.fill(128, 44); return btoa(String.fromCharCode(...b)); };
  const N = window.__nat = { log: [], ouv: {}, erro: "" };
  const reg = (n, r) => async (a) => { N.log.push(n); if (N.erro === n) throw Object.assign(new Error(n), { code: "falhou" }); return typeof r === "function" ? r(a) : r; };
  window.Capacitor = { isNativePlatform: () => true, Plugins: {
    Gravador: { addListener: async (n, f) => { N.ouv[n] = f; return { remove() { delete N.ouv[n]; } }; }, iniciar: reg("iniciar"), fundo: reg("fundo"), pausar: reg("pausar"), continuar: reg("continuar"), cancelar: reg("cancelar"),
      previa: reg("previa", () => ({ tipo: "audio/wav", ms: 1000, dados: wav() })), parar: reg("parar", () => ({ tipo: "audio/mp4", ms: 1500, dados: wav() })) },
    LocalVivo: { iniciar: async (a) => { N.log.push("vivo:" + a.id); N.vivo = a.id; return { ok: true }; }, parar: async (a) => { N.log.push("parar:" + a.id); N.vivo = ""; }, estado: async () => ({ ids: N.vivo ? [N.vivo] : [], parados: [] }) } } };
}, {});
if (parte === "vivo") await A.ctx.grantPermissions(["geolocation"]), await A.ctx.setGeolocation({ latitude: -27.5954, longitude: -48.548, accuracy: 12 });
if (parte === "perfil") await A.ctx.addInitScript(() => {
  // Anota tudo o que apareceu de verdade na página de perfis antes do perfil da outra pessoa abrir.
  if (!location.pathname.endsWith("usuarios.html")) return;
  window.__visto = [];
  const olhar = () => {
    const c = document.querySelector("#meuPerfil .pf-nome"), f = document.querySelector("#folhaPerfil.aberta");
    if (c && c.offsetParent !== null && getComputedStyle(c).visibility === "visible" && c.textContent && !f) window.__visto.push(c.textContent);
    requestAnimationFrame(olhar);
  }; olhar();
});
const p = await entrar(A.ctx, EU, `mensagens.html?conversa=${CONV}`);
const erros = []; p.on("pageerror", (e) => erros.push(e.message));
await p.waitForSelector("body.chat-aberto", { timeout: 15000 }); await p.waitForTimeout(1200);
const s = await A.ctx.newCDPSession(p);
const toque = (type, x, y) => s.send("Input.dispatchTouchEvent", { type, touchPoints: type === "touchEnd" ? [] : [{ x, y }] });
const arrastar = async (x0, y0, x1, y1, soltar = true) => { await toque("touchStart", x0, y0); for (let i = 1; i <= 10; i++) { await toque("touchMove", x0 + (x1 - x0) * i / 10, y0 + (y1 - y0) * i / 10); await p.waitForTimeout(16); } if (soltar) await toque("touchEnd"); await p.waitForTimeout(350); };
const bt = p.locator("#btnEnviar"), gav = p.locator(".composer.gaveta #gravacao");
const meio = async (l) => { const b = await l.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, b }; };

if (parte === "audio" || parte === "nativo") {
  const antes = (await audios()).length;
  await bt.tap(); await p.waitForTimeout(900);
  ok(await gav.isVisible(), "toque no microfone: abre a gavetinha");
  const g = (await gav.boundingBox()), lixo = await meio(p.locator("#cancelarGravacao")), pausa = await meio(p.locator("#gravPausa")), env = await meio(bt), onda = await meio(p.locator("#gravOnda"));
  ok(lixo.y > onda.y + 20 && Math.abs(lixo.y - pausa.y) < 8 && Math.abs(env.y - pausa.y) < 10 && lixo.x < pausa.x && pausa.x < env.x, "duas linhas: tempo e onda em cima; lixeira, pausa e enviar embaixo");
  ok(g.x >= 0 && g.x + g.width <= 391 && g.y + g.height <= (await p.evaluate(() => innerHeight)) + 1, "gavetinha inteira na tela");
  if (parte === "nativo") { ok((await p.evaluate(() => __nat.log)).join() === "iniciar,fundo", "app: quem grava é o celular, e travado continua no fundo"); await p.evaluate(() => { for (let i = 0; i < 40; i++) __nat.ouv.nivel({ n: i % 7 / 7 }); }); }
  await foto(`${parte}-gravando`);
  // arrastar um pouco e soltar: continua
  await arrastar(g.x + 60, g.y + 30, g.x + 60, g.y + 70);
  ok(await gav.isVisible() && (await p.locator("#gravacao").getAttribute("data-modo")) === "travado", "arrastou pouco e soltou: continua gravando");
  await arrastar(g.x + 60, g.y + 30, g.x + 60, g.y + 140, false);
  ok(await p.locator("#gravacao.sai").count() === 1 && (await p.locator("#gravAviso").textContent()) === "Solte para descartar", "arrastou para baixo: avisa “Solte para descartar”");
  await foto(`${parte}-arrastando`);
  await toque("touchEnd"); await p.waitForTimeout(700);
  ok(await p.locator("#gravacao").isHidden() && await p.locator("#caixaTexto").isVisible(), "soltou: descartado e o campo volta");
  // para a esquerda também
  await p.waitForTimeout(300); await bt.tap(); await p.waitForTimeout(700);
  const g2 = await gav.boundingBox(); await arrastar(g2.x + 220, g2.y + 30, g2.x + 90, g2.y + 34);
  await p.waitForTimeout(500); ok(await p.locator("#gravacao").isHidden(), "arrastar para a esquerda também descarta");
  // voltar do celular pergunta
  await bt.tap(); await p.waitForTimeout(3600);
  await p.evaluate(() => history.back()); await p.waitForTimeout(700);
  ok(await p.locator(".hf-confirma-fundo").isVisible() && await p.locator("#gravacao[data-modo=pausado]").isVisible(), "voltar com 3 s gravados: pausa e pergunta antes de descartar");
  await p.locator(".hf-confirma-fundo button", { hasText: "Continuar" }).tap(); await p.waitForTimeout(600);
  ok(await p.locator("#gravacao[data-modo=pausado]").isVisible() && await p.locator("body.chat-aberto").count() === 1, "Continuar: o áudio e a conversa ficam");
  await p.locator("#gravOuvir").tap(); await p.waitForTimeout(350);
  ok(await p.locator("#gravOuvir use").getAttribute("href") === "#i-pausa", "ouvir antes de enviar toca");
  await foto(`${parte}-pausado`);
  await p.locator("#gravPausa").tap(); await p.waitForTimeout(600);
  ok(await p.locator("#gravacao[data-modo=travado]").isVisible(), "continuar gravando depois de ouvir");
  await bt.tap(); await p.waitForTimeout(2600);
  const agora = await audios();
  ok(agora.length === antes + 1, "só o que foi enviado chegou (os descartados não)");
  ok(await p.locator("body.chat-aberto").count() === 1, "depois de enviar continua na conversa");
  if (parte === "nativo") {
    ok(/^data:audio\/mp4/.test(agora.sort((a, b) => b.criadoEm.toMillis() - a.criadoEm.toMillis())[0].arquivoUrl), "áudio do celular vai como audio/mp4");
    const l = await p.evaluate(() => __nat.log); ok(l.filter((x) => x === "cancelar").length === 2 && l.at(-1) === "parar" && l.includes("continuar"), "o celular recebeu cancelar, continuar e parar");
    await bt.tap(); await p.waitForTimeout(500); await p.evaluate(() => __nat.ouv.pausou({ ms: 5000, motivo: "som" })); await p.waitForTimeout(300);
    ok(await p.locator("#gravacao[data-modo=pausado]").isVisible() && (await p.locator("#gravacaoTempo").textContent()) === "0:05", "ligação do chip no meio: fica pausado, nada se perde");
    await p.locator("#cancelarGravacao").tap(); await p.waitForTimeout(500);
    await p.evaluate(() => { __nat.erro = "iniciar"; __nat.log.length = 0; }); await bt.tap(); await p.waitForTimeout(1200);
    ok(await gav.isVisible(), "gravador do celular falhou: grava pela página"); await p.waitForTimeout(600);
    await bt.tap(); await p.waitForTimeout(2500); ok((await audios()).length === antes + 2, "e o áudio vai do mesmo jeito");
  }
}
if (parte === "painel") {
  await p.locator("#btnEmoji").tap(); await p.waitForTimeout(500);
  const pe = p.locator("#painelEmoji"), H = await p.evaluate(() => innerHeight), h0 = (await pe.boundingBox()).height;
  ok(h0 >= 240 && h0 <= H * .46, `abre do tamanho do teclado (${Math.round(h0)} de ${H})`);
  await foto("painel-emojis");
  const c = await meio(p.locator("#peCorpo"));
  await arrastar(c.x, c.y + 60, c.x, c.y - 80);
  ok(Math.abs((await pe.boundingBox()).height - h0) < 3 && await p.locator("#peCorpo").evaluate((e) => e.scrollTop) > 40, "rolar a lista só rola (não aumenta o painel)");
  await p.locator("#peAlca").tap(); await p.waitForTimeout(450);
  const msgs = await p.locator("#msgs").boundingBox();
  ok((await pe.boundingBox()).height > h0 + 60 && msgs.height >= 100, `aumentado: a conversa continua à vista (${Math.round(msgs.height)} px)`);
  await foto("painel-grande");
  await p.locator("#peAlca").tap(); await p.waitForTimeout(400);
  await p.locator("#peCorpo").evaluate((e) => { e.scrollTop = 0; });
  ok(await p.locator("#peBusca").isHidden(), "pesquisa só aparece na lupa");
  await p.locator("#peLupa").tap(); await p.locator("#peBusca").fill("ok"); await p.waitForTimeout(300);
  const mao = p.locator("#peCorpo .pe-grade button.tem-tom").first(), m = await meio(mao);
  await toque("touchStart", m.x, m.y); await p.waitForTimeout(600); await toque("touchEnd"); await p.waitForTimeout(250);
  ok(await p.locator(".pe-tons button").count() === 6, "segurar uma mão: 6 tons de pele");
  const tb = await p.locator(".pe-tons").boundingBox(); ok(tb.x >= 0 && tb.x + tb.width <= 390, "tons dentro da tela");
  await foto("painel-tons");
  await p.locator(".pe-tons button").nth(4).tap(); await p.waitForTimeout(200);
  ok(/\u{1F3FE}/u.test(await p.locator("#texto").inputValue()) && /\u{1F3FE}/u.test(await mao.textContent()), "o tom vai para o campo e fica guardado");
  await p.locator("#peLupa").tap(); ok(await p.locator("#peCats").isVisible() && await p.locator("#peBusca").inputValue() === "", "fechar a pesquisa volta às categorias");
  await p.locator("[data-pe=figurinhas]").tap(); await p.waitForSelector(".pe-humor .pe-chip"); await p.waitForTimeout(400);
  const lim = await p.locator(".pe-chip").evaluateAll((l) => l.every((x) => { const r = x.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && x.scrollWidth <= x.clientWidth + 1; }));
  ok(lim && await p.locator(".pe-chip").count() === 7, "os 7 humores inteiros, sem corte");
  ok(await p.locator(".pe-convite").isVisible() && await p.locator(".pe-dica").count() === 0, "sem figurinhas: convite numa linha, sem o vazio e o texto longo");
  await foto("painel-figs");
  await p.locator("#peNovo").tap(); await p.waitForTimeout(300); ok(await p.locator(".pe-menu", { hasText: "Nova figurinha" }).isVisible(), "“+” na barra de baixo cria");
  await foto("painel-criar");
}
if (parte === "perfil") {
  await p.locator("#btnQuem").tap(); await p.waitForURL(/usuarios\.html/); await p.waitForSelector("#folhaPerfil.aberta", { timeout: 15000 }); await p.waitForTimeout(1800);
  ok((await p.evaluate(() => window.__visto)).length === 0, "tocar no nome: o seu perfil não aparece antes");
  ok(/Bruno/.test(await p.locator("#ppCabecalho .pf-nome").textContent()), "abre o perfil da outra pessoa");
  await foto("perfil");
  await p.reload(); await p.waitForSelector("#folhaPerfil.aberta", { timeout: 15000 }); ok((await p.evaluate(() => window.__visto)).length === 0, "recarregar mantém a mesma pessoa");
  await p.locator("#folhaPerfil [data-fechar]").first().tap(); await p.waitForURL(/mensagens\.html/, { timeout: 8000 }).catch(() => {});
  await p.waitForSelector("body.chat-aberto", { timeout: 15000 }).catch(() => {});
  ok(/mensagens\.html/.test(p.url()) && await p.locator("body.chat-aberto").count() === 1, "a seta de voltar cai direto na conversa");
  await p.waitForTimeout(1200); await p.locator("#btnQuem").tap(); await p.waitForSelector("#folhaPerfil.aberta", { timeout: 15000 }); await p.waitForTimeout(600);
  await p.goBack(); await p.waitForSelector("body.chat-aberto", { timeout: 15000 }).catch(() => {});
  ok(await p.locator("body.chat-aberto").count() === 1, "o voltar do celular também, com um toque só");
  // Link direto (sem vir de outra página): fechar mostra o seu perfil
  const url = p.url().replace(/mensagens\.html.*/, `usuarios.html?perfil=${U.bruno}`); await p.close(); // duas abas travam o banco de teste
  const q = await A.ctx.newPage(); await q.goto(url); await q.waitForSelector("#folhaPerfil.aberta", { timeout: 15000 }); await q.waitForTimeout(500);
  await q.locator("#folhaPerfil [data-fechar]").first().tap(); await q.waitForTimeout(2000);
  ok(await q.locator("#meuPerfil .pf-nome").isVisible() && !/perfil=/.test(q.url()), "link direto: fechar mostra o seu perfil");
}
if (parte === "vivo") {
  const agora = Date.now(), part = CONV.split("_");
  const base = { uid: U.ana, conv: CONV, participantes: part, lat: -27.59, lng: -48.54, precisao: 10, rumo: 0, criadoEm: Timestamp.fromMillis(agora - 36e5) };
  const por = async (id, d, de) => { await db.doc(`locais_vivos/${id}`).set({ ...base, ...d }); await db.collection(`conversas/${CONV}/mensagens`).add({ remetenteId: de || U.ana, texto: "", tipoArquivo: "cartao", cartao: { tipo: "local_vivo", id, minutos: 60 }, criadoEm: Timestamp.fromMillis(Date.now()) }); };
  const k = String(agora).slice(-8);
  await por("vivoparado" + k, { parado: true, ate: Timestamp.fromMillis(agora + 9e5), atualizadoEm: Timestamp.fromMillis(agora - 6e5) });
  await por("vivovencid" + k, { parado: false, ate: Timestamp.fromMillis(agora - 6e4), atualizadoEm: Timestamp.fromMillis(agora - 6e4) });
  await por("vivosemsin" + k, { parado: false, ate: Timestamp.fromMillis(agora + 36e5), atualizadoEm: Timestamp.fromMillis(agora - 12e5) });
  await p.waitForTimeout(2500);
  const c = p.locator(".lv-cartao"), n = await c.count(), tx = (i) => c.nth(n - 3 + i).textContent();
  ok(/Você parou de compartilhar/.test(await tx(0)) && /Encerrado às \d\d:\d\d/.test(await tx(0)) && /Ver o último lugar/.test(await tx(0)) && !/Ver ao vivo/.test(await tx(0)), "parado: diz a hora e não oferece mais “Ver ao vivo”");
  ok(/tempo do compartilhamento acabou/.test(await tx(1)), "tempo acabou: não diz que você parou");
  ok(/Sem sinal há 20 min/.test(await tx(2)) && /Ver o último lugar/.test(await tx(2)) && !/Ver ao vivo/.test(await tx(2)), "aparelho parou de mandar: diz há quanto tempo");
  await c.last().scrollIntoViewIfNeeded(); await foto("vivo-cartoes");
  // compartilhar de verdade
  await p.locator("#btnAnexar").tap(); await p.waitForTimeout(500); await p.locator(".pv-fundo button", { hasText: "Localização" }).first().tap(); await p.waitForSelector(".lv-tela"); await p.waitForTimeout(1200);
  await p.locator("[data-lv=vivo], .lv-tela button", { hasText: "tempo real" }).first().tap(); await p.waitForSelector("#lvComecar"); await p.waitForTimeout(500); await p.locator("#lvComecar").tap(); await p.waitForFunction(() => __nat.log.some((x) => x.startsWith("vivo:")), null, { timeout: 25000 }).catch(() => {}); await p.waitForTimeout(1500); await foto("vivo-comecou");
  const vv = (await db.collection("locais_vivos").where("uid", "==", U.ana).get()).docs.map((d) => ({ id: d.id, ...d.data() })).filter((d) => !d.id.startsWith("vivo")).sort((a, b) => b.criadoEm.toMillis() - a.criadoEm.toMillis())[0];
  ok(vv && !vv.parado && Math.abs(vv.lat + 27.5954) < .001, "compartilhou a posição certa");
  ok((await p.evaluate(() => __nat.log)).includes("vivo:" + vv?.id), "app: o serviço do celular assume o envio");
  await A.ctx.setGeolocation({ latitude: -27.61, longitude: -48.55 }); await p.waitForTimeout(2500);
  ok(Math.abs((await db.doc(`locais_vivos/${vv.id}`).get()).data().lat + 27.5954) < .001, "a página não manda junto (só o celular)");
  await p.evaluate(() => { __nat.vivo = ""; }); await p.reload(); await p.waitForSelector("body.chat-aberto"); await p.waitForTimeout(7000);
  ok(Math.abs((await db.doc(`locais_vivos/${vv.id}`).get()).data().lat + 27.61) < .001, "o serviço caiu: a página volta a mandar");
  await p.locator(".lv-cartao").last().locator(".lv-parar").tap(); await p.waitForTimeout(1500);
  ok((await db.doc(`locais_vivos/${vv.id}`).get()).data().parado === true && await p.locator(".lv-cartao").last().locator(".lv-parar").isHidden(), "Parar encerra na hora");
}
ok(!erros.length, "sem erros" + (erros.length ? ": " + erros.join(" | ") : ""));
await A.browser.close();
