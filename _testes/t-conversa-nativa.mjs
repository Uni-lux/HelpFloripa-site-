// Conversa desenhada pelo app (conversa-nativa.js + MsgConversa.java): o retrato que a página manda e o que os toques do app fazem aqui.
// App de mentira (anota tudo). O que foi mandado fica em saida/conversa-modelo.json, usado pelo ConversaNoAparelhoTest (Android virtual).
// Uso: ./emulador.sh && node servidor-csp.mjs && node seed.mjs && node t-conversa-nativa.mjs [claro]
import { readFileSync, writeFileSync } from "node:fs";
import { initializeApp } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
const db = getFirestore(initializeApp({ projectId: "demo-hf" })), claro = process.argv[2] === "claro";
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) process.exitCode = 1; };
const esperar = async (fn, ms = 12000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await Promise.resolve().then(fn).catch(() => false)) return true; await new Promise((r) => setTimeout(r, 100)); } return false; };
const conv = db.doc("conversas/" + U.conv), ms = conv.collection("mensagens"), ha = (min) => Timestamp.fromMillis(Date.now() - min * 60000);
await Promise.all([db.recursiveDelete(ms), db.recursiveDelete(conv.collection("apagadas"))]);
await conv.set({ participantes: [U.ana, U.bruno].sort(), ultimaMensagem: "oi", ultimaMensagemRemetenteId: U.bruno, atualizadoEm: ha(3), lidoEm: { [U.ana]: ha(1), [U.bruno]: ha(1) }, contexto: { tipo: "servicos", titulo: "Bruno Reparos" }, pedido: null, mensagemFixada: null }, { merge: true });
const A = U.ana, B = U.bruno, foto = readFileSync("saida/conv-foto.txt", "utf8"), audio = readFileSync("saida/conv-audio.txt", "utf8");
const F2 = [["g1", 57.9], ["g2", 57.8], ["g3", 57.7]]; // com a m05, viram um álbum
const M = [
  ["m01", B, 1600, { texto: "Oi, Ana! Vi seu pedido de orçamento." }], ["m02", A, 1595, { texto: "Oi, Bruno!" }], ["m03", A, 1594, { texto: "Preciso trocar o piso da cozinha, são uns 12 m². Você consegue vir ver nesta semana? Moro perto da Lagoa e estou em casa depois das 18h." }],
  ["m04", B, 60, { texto: "Consigo sim. O modelo é este: https://helpfloripa.com.br/servicos.html e https://example.com/piso", resposta: { id: "m03", texto: "Preciso trocar", remetenteId: A } }],
  ["m05", B, 58, { texto: "", tipoArquivo: "imagem", arquivoUrl: foto, nomeArquivo: "foto" }], ["m06", A, 55, { texto: "", tipoArquivo: "audio", arquivoUrl: audio, nomeArquivo: "audio" }],
  ["m07", B, 50, { texto: "", tipoArquivo: "cartao", cartao: { tipo: "pix", chave: "bruno@teste.com", tipoChave: "email", nome: "Bruno Reparos", cidade: "Florianopolis", valor: 180, descricao: "Sinal do piso" } }],
  ["m08", A, 45, { texto: "", tipoArquivo: "cartao", cartao: { tipo: "local", lat: -27.6, lng: -48.46, endereco: "Rua das Rendeiras, Lagoa da Conceição" } }],
  ["m09", B, 40, { texto: "", tipoArquivo: "cartao", cartao: { tipo: "chamada", modo: "audio", resultado: "encerrada", duracao: 125 } }],
  ["m10", A, 35, { texto: "", tipoArquivo: "cartao", cartao: { tipo: "delivery", titulo: "Pizza da Ana", link: "delivery.html?negocio=x", pedido: { itens: [{ nome: "Pizza calabresa", qtd: 2, preco: 45 }, { nome: "Guaraná 2 L", qtd: 1, preco: 12 }], subtotal: 102, entrega: 8, total: 110, modo: "entrega", endereco: "Rua A, 10", pagamento: "Pix" } } }],
  ["m11", A, 30, { apagada: { por: A, em: ha(29) } }], ["m12", B, 20, { texto: "👍🏽" }], ["m13", B, 12, { texto: "Fechado então, sexta às 19h", reacoes: { [A]: "❤️", [B]: "👍" } }], ["m14", A, 3, { texto: "Combinado! Até sexta", editadaEm: ha(2), edicoes: [{ texto: "Combinado", em: ha(3) }] }]
];
for (const [id, de, min, d] of M) await ms.doc(id).set({ remetenteId: de, criadoEm: ha(min), ...(d.apagada ? {} : { texto: "" }), ...d });
await conv.set({ mensagemFixada: { id: "m13", texto: "Fechado então, sexta às 19h", por: B, em: ha(11) } }, { merge: true });
for (const [id, min] of F2) await ms.doc(id).set({ remetenteId: B, criadoEm: ha(min), texto: "", tipoArquivo: "imagem", arquivoUrl: foto, nomeArquivo: "foto" });

const app = ({ uid, claro }) => {
  localStorage.setItem("hf-msgs-nativa", "1"); if (!localStorage.getItem("hf-chat-config")) localStorage.setItem("hf-chat-config", JSON.stringify({ tema: claro ? "claro" : "escuro" }));
  if (window.top !== window) return;
  const N = window.__n = { mostrar: [], m: [], midia: [], envio: [], visivel: "" }, nada = async () => ({});
  window.HFNativo = { msgLado() {} };
  window.Capacitor = { isNativePlatform: () => true, Plugins: {
    ChamadaNativa: { estado: async () => ({ disponivel: true, uid }), entrar: async () => ({ uid }), sair: nada, config: nada, pendentes: async () => ({ lista: [] }), feito: nada },
    MensagensNativas: { preparar: async () => ({ ok: true, conversa: true }), estado: nada, filtrar: nada, topo: nada, desligar: async () => { N.visivel = ""; }, mostrar: async (o) => { N.mostrar.push(o); N.visivel = o.conversa ? "c:" + o.conversa : "lista"; }, esconder: async () => { N.visivel = ""; },
      conversa: async (o) => { N.m.push(JSON.parse(JSON.stringify(o.m))); }, midia: async (o) => { N.midia.push(o); return { cancelado: true }; } },
    HFNotif: { envio: async (o) => { N.envio.push(o); }, toque: nada, limpar: nada, conversa: nada, sessao: nada, estado: async () => ({ nativo: 2, telaCheia: true }), emLigacao: nada, addListener: () => ({ remove() {} }) }
  } };
};
const N = await navegador({ mobile: true, rede: true }), erros = [];
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
await N.ctx.route(/tile\.openstreetmap\.org/, (r) => r.fulfill({ contentType: "image/png", body: PNG }));
await N.ctx.addInitScript(app, { uid: A, claro });
const p = await entrar(N.ctx, "ana", "feed.html"); p.on("pageerror", (e) => erros.push(e.message));
await p.waitForFunction(() => !!document.querySelector('iframe.hf-quadro[data-id="mensagens"]')?.dataset.carregou, null, { timeout: 45000 });
const m = () => p.frame({ url: /mensagens\.html/ });
await esperar(() => m().evaluate(() => !!window.__hfEstadoNativa?.()), 20000);
await p.evaluate(() => window.__hfShell.ir("mensagens"));
const vis = (x, t) => esperar(() => p.evaluate((x) => window.__n.visivel === x, x), t), todas = () => p.evaluate(() => window.__n.m);
const da = (o) => p.evaluate((c) => window.__hfMsgNativa({ acao: "naConversa", c }), { conv: U.conv, ...o });
const estado = async () => { const r = { itens: {}, topo: {}, ordem: [] }; for (const x of await todas()) { for (const i of x.itens || []) r.itens[i.id] = i; if (x.topo) r.topo = x.topo; if (x.ordem) r.ordem = x.ordem; } return r; };
const ultima = async (k) => (await todas()).filter((x) => k in x).at(-1);
ok(await vis("lista"), "a lista do app aparece");
const antes = await p.evaluate(() => window.__n.mostrar.length);
await p.evaluate((c) => window.__hfMsgNativa({ acao: "conversa", conversa: c, jaAberta: true }), U.conv);
ok(await vis("lista", 300) && await esperar(async () => (await estado()).ordem.length === 14), "a conversa chega ao app com as 14 mensagens");
await new Promise((r) => setTimeout(r, 1500));
ok(await p.evaluate((n) => window.__n.mostrar.length === n, antes), "sem mandar a lista de volta no meio do caminho");
const e = await estado(), i = e.itens;
writeFileSync(`saida/conversa-modelo${claro ? "-claro" : ""}.json`, JSON.stringify({ conv: U.conv, m: await todas(), arquivos: { m05: foto, m06: audio } }));
ok(e.topo.nome && e.topo.liga === 1 && e.topo.rod.campo === 1 && e.topo.tp, `topo: ${e.topo.nome} · ${e.topo.tp}`);
ok(e.topo.fix === "Fechado então, sexta às 19h", "mensagem fixada");
ok(i.m01.k === "texto" && !i.m01.eu && i.m01.nd && i.m02.eu && !i.m02.st && i.m14.vi?.[0] === "Visto há 1 min" && i.m14.vi[1] === 1 && !i.m02.vi, "texto, dia e só a última com Visto: " + i.m14.vi);
ok(i.m04.r?.id === "m03" && i.m04.lk?.length === 2 && i.m04.t.substr(i.m04.lk[1][0], i.m04.lk[1][1]) === "https://example.com/piso", "citação e links no lugar certo");
ok(i.m05.k === "album" && i.m05.g.length === 4 && i.m05.g[0].u === "#" && !e.ordem.includes("g2"), "4 fotos seguidas = um álbum; foto de dentro da mensagem não vai no retrato (é pedida depois)");
ok(i.m06.k === "audio" && i.m06.on.length === 34, "áudio com onda");
await da({ acao: "medir", m: "m06" }); ok(await esperar(async () => (await estado()).itens.m06.du === "0:05", 8000), "duração e onda quando o app mostra o áudio");
const tx = (c) => c.l.filter((x) => x[0] === "t").map((x) => x[5]).join(" "), bts = (c) => c.l.filter((x) => x[0] === "b");
ok(/180/.test(tx(i.m07.c)) && bts(i.m07.c).length >= 2, `Pix: ${bts(i.m07.c).map((x) => x[7]).join(" · ")}`);
ok(i.m08.c.l.some((x) => x[0] === "i" && /openstreetmap/.test(x[6])) && /Rendeiras/.test(tx(i.m08.c)), "mapa com o endereço");
ok(/Pizza calabresa/.test(tx(i.m10.c)) && /110/.test(tx(i.m10.c)), "pedido com itens e total");
ok(/apagou/.test(tx(i.m11.c)) && i.m12.em === 1 && i.m13.re?.n === 2 && i.m13.re.eu && i.m14.ed === 1, "apagada, emoji grande, reações e editada");
ok(JSON.stringify(await todas()).length < 90000, `leve: ${Math.round(JSON.stringify(await todas()).length / 1024)} KB`);

await da({ acao: "arquivo", m: "m05" }); ok((await ultima("arq"))?.d === foto, "a foto vai quando o app pede");
await da({ acao: "texto", t: "Rascunho do app" }); ok(await m().evaluate(() => document.getElementById("texto").value) === "Rascunho do app", "o texto acompanha a página (rascunho, digitando)");
await da({ acao: "responder", m: "m13" }); ok(await esperar(async () => (await estado()).topo.rod?.resp?.t === "Fechado então, sexta às 19h"), "responder mostra a barra");
await da({ acao: "enviar", t: "Resposta pelo app" });
ok(await esperar(async () => { const s = await ms.where("texto", "==", "Resposta pelo app").get(); return s.size === 1 && s.docs[0].data().resposta?.id === "m13"; }), "enviar grava uma vez, com a resposta");
ok(await esperar(async () => { const x = await estado(); return Object.values(x.itens).some((q) => q.t === "Resposta pelo app" && !q.pe) && !x.topo.rod.resp; }), "e volta para o app como enviada, sem a barra");
await da({ acao: "enviar", t: "ok" }); await da({ acao: "enviar", t: "ok" }); ok(await esperar(async () => (await ms.where("texto", "==", "ok").get()).size === 2), "duas iguais seguidas vão as duas");
await new Promise((r) => setTimeout(r, 2500)); { const n = (await ms.where("texto", "==", "ok").get()).size; ok(n === 2, "e continuam duas (nada repetido): " + n); }
await da({ acao: "reagir", m: "m01" }); ok(await esperar(async () => (await ms.doc("m01").get()).data().reacoes?.[A] === "❤️"), "toque duplo reage");
await da({ acao: "segurar", m: "m14" }); let mn = await ultima("menu"); const op = (r) => mn.s.flatMap((x) => x.l).find((x) => x.r === r);
ok(mn.re.length === 8 && op("Editar") && op("Apagar")?.p === 1 && !op("Denunciar"), "segurar: reações e opções da minha mensagem");
await da({ acao: "menu", id: mn.menu, n: op("Editar").n }); let pg = await ultima("perg"); ok(pg?.campo === "Combinado! Até sexta", "editar abre com o texto");
await da({ acao: "resposta", id: pg.perg, v: "Combinado! Até sábado" }); ok(await esperar(async () => (await ms.doc("m14").get()).data().texto === "Combinado! Até sábado"), "e grava a edição");
await esperar(async () => { const x = (await estado()).itens.m14; return x.t === "Combinado! Até sábado" && !x.pe; });
await da({ acao: "segurar", m: "m14" }); mn = await ultima("menu"); await da({ acao: "menu", id: mn.menu, n: op("Apagar").n }); mn = await ultima("menu"); ok(mn.t === "Apagar mensagem?" && !!op("Apagar para todos"), "apagar pergunta como");
await da({ acao: "menu", id: mn.menu, n: op("Apagar para todos").n }); ok(await esperar(async () => !!(await ms.doc("m14").get()).data().apagada && (await estado()).itens.m14.k === "cartao", 40000), "apaga para todos"); if (process.exitCode) console.log(JSON.stringify([(await ms.doc("m14").get()).data(), (await estado()).itens.m14, (await todas()).slice(-3)]).slice(0, 900));
ok(await esperar(async () => /apagada/i.test((await ultima("aviso"))?.aviso || "")), "o aviso aparece no app");
await da({ acao: "opcoes" }); mn = await ultima("menu"); ok(mn.at.length === 4 && op("Pix") && op("Bloquear"), "menu da conversa");
await da({ acao: "menu", id: mn.menu, n: mn.at.find((x) => x.k === "Pesquisar").n }); ok(!!(await ultima("buscar")) && await vis("c:" + U.conv, 300) | 1, "pesquisar é no app");
await da({ acao: "anexar" }); mn = await ultima("menu"); ok(["Galeria", "Câmera", "Arquivo", "Localização", "Pix", "Help"].every((x) => op(x)), "anexar: " + mn.s.flatMap((x) => x.l).map((x) => x.r).join(", "));
await da({ acao: "menu", id: mn.menu, n: op("Galeria").n }); ok(await esperar(() => p.evaluate(() => window.__n.midia.at(-1)?.tipo === "galeria")), "a galeria é a do app");
await da({ acao: "figurinhas" }); ok(await esperar(async () => (await ultima("figs"))?.figs?.some((x) => x.l.length >= 10)), "figurinhas chegam ao app");
await da({ acao: "emojis" }); const em = await ultima("emo"); ok(em?.cats?.length >= 8 && em.cats[0][2].split(" ").length > 100, "emojis chegam ao app por categoria");
await da({ acao: "buscarEmoji", t: "cafe" }); ok((await ultima("emoB")).emoB.includes("☕"), "busca em português"); await da({ acao: "tonsEmoji", e: "👍" }); ok((await ultima("emoT")).emoT.length === 6, "tons de pele");
await da({ acao: "segurar", m: "g2" }); mn = await ultima("menu"); ok(op("Dados da mensagem") && op("Responder"), "segurar uma foto do álbum: o menu é dela"); await da({ acao: "menu", id: mn.menu, n: op("Dados da mensagem").n }); ok((await ultima("menu")).t === "Dados da mensagem", "dados da mensagem no app");
await m().setInputFiles("#inputArquivo", ["saida/fotos-pub/env0.jpg", "saida/fotos-pub/env1.jpg"]); await esperar(async () => !!(await estado()).topo.rod?.anexo); await da({ acao: "enviar", t: "" });
ok(await esperar(async () => (await todas()).some((x) => (x.itens || []).some((q) => q.k === "album" && q.g.some((z) => z.ev === 1)))), "2 fotos: o álbum aparece no app já saindo"); ok(await esperar(async () => Object.values((await estado()).itens).some((q) => q.k === "album" && q.g.length === 2 && q.g.every((z) => !z.ev && z.mi))), "e termina, com a cópia pequena de cada uma");
ok(await esperar(() => p.evaluate(() => window.__n.envio.at(-1)?.estado === "ok")) && (await p.evaluate(() => window.__n.envio)).at(-1)?.estado === "ok" && (await p.evaluate(() => window.__n.envio))[0].titulo.startsWith("Enviando 2 fotos para"), "notificação de envio: " + (await p.evaluate(() => window.__n.envio.map((x) => x.estado + " " + x.p).join(", "))));
const pix = bts(i.m07.c).find((x) => /copiar/i.test(x[7])); await da({ acao: "cartao", m: "m07", n: pix[6] }); ok(await esperar(async () => !!(await ultima("copiar"))?.copiar), "botão do cartão: copia pelo app");
await ms.add({ remetenteId: B, texto: "Chegou agora", criadoEm: Timestamp.now() }); ok(await esperar(async () => Object.values((await estado()).itens).some((x) => x.t === "Chegou agora")), "mensagem nova chega");
// abre uma gaveta da página por cima e volta
await da({ acao: "previa" }); ok(await vis("", 5000), "uma gaveta da página (prévia do perfil) aparece: o app sai da frente");
await m().evaluate(() => document.querySelector(".pv-x").click()); ok(await vis("c:" + U.conv, 5000), "fechou: a conversa do app volta");

await p.evaluate((c) => window.__hfMsgNativa({ acao: "naConversa", lista: true, c: { acao: "voltar", conv: c } }), U.conv);
ok(await esperar(() => m().evaluate(() => !document.body.classList.contains("chat-aberto"))), "voltar fecha a conversa na página");
await da({ acao: "enviar", t: "fora da conversa" }); await new Promise((r) => setTimeout(r, 700)); ok((await ms.where("texto", "==", "fora da conversa").get()).empty, "com a conversa fechada, um pedido atrasado não envia nada");
ok(!erros.length, "sem erros de página" + (erros.length ? ": " + erros.join(" | ") : ""));
await N.b?.close?.(); process.exit();
