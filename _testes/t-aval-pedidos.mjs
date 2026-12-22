// Avaliação ligada ao pedido certo (auditoria de 21/12/2026): dois pedidos abertos na mesma conversa ganham um pedido de
// avaliação CADA um ao serem entregues (antes o primeiro impedia o segundo); se a gravação parou no meio, dá para
// completar pelo cartão, sem duplicar. Uso: node seed.mjs && node t-aval-pedidos.mjs
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
import { navegador, entrar, USUARIOS as U } from "./nav.mjs";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
const db = getFirestore(initializeApp({ projectId: "demo-hf" }));
let falhas = 0; const ok = (c, m) => { console.log(c ? "  ✔" : "  ✘", m); if (!c) falhas++; };
const conv = [U.ana, U.bruno].sort().join("_"), msgs = db.collection(`conversas/${conv}/mensagens`), T = (min) => Timestamp.fromMillis(Date.now() - min * 60e3);
await db.doc(`negocios/${U.bruno}_delivery`).set({ donoId: U.bruno, tipo: "delivery", nome: "Lanches do Bruno", cidade: "Florianópolis", uf: "SC", categoria: "hamburguer", itens: [{ nome: "X-Salada", preco: 22, foto: "" }], criadoEm: T(9), atualizadoEm: T(9) });
const pedido = async (id, min, status) => {
  await msgs.doc(id).set({ remetenteId: U.ana, texto: "", tipoArquivo: "cartao", criadoEm: T(min), cartao: { tipo: "delivery", titulo: "Pedido · Lanches do Bruno", negocioId: `${U.bruno}_delivery`, pedido: { itens: [{ nome: "X-Salada", preco: 22, qtd: 1 }], subtotal: 22, taxa: 0, total: 22, modo: "retirada", pagamento: "pix" } } });
  await msgs.doc("st" + id).set({ remetenteId: U.bruno, texto: "", tipoArquivo: "cartao", criadoEm: T(min - 0.5), cartao: { tipo: "delivery", status, refMsg: id, titulo: "Pedido" } });
};
await pedido("pedidoAAAAAA", 6, "saiu"); await pedido("pedidoBBBBBB", 5, "saiu"); await pedido("pedidoCCCCCC", 4, "entregue");
// C: a gravação do atendimento foi, a mensagem não (a internet caiu no meio).
await db.doc("pedidos/av_pedidoCCCCCC").set({ vendedorId: U.bruno, clienteId: U.ana, negocioId: `${U.bruno}_delivery`, tipo: "delivery", titulo: "Pedido", conversaId: conv, criadoEm: T(3) });
await db.doc(`conversas/${conv}`).set({ participantes: [U.ana, U.bruno].sort(), falaram: { [U.ana]: true, [U.bruno]: true }, ultimaMensagem: "Pedido", ultimaMensagemRemetenteId: U.ana, atualizadoEm: T(3) }, { merge: true });
const avs = async () => (await msgs.where("tipoArquivo", "==", "avaliacao").get()).docs.filter((d) => d.id.startsWith("av_"));

const { browser, ctx } = await navegador({ mobile: true });
const b = await entrar(ctx, "bruno", `mensagens.html?conversa=${conv}`);
await b.waitForSelector("[data-status-de=pedidoCCCCCC]", { timeout: 20000 });
const cartao = (id) => b.locator(`[data-status-de=${id}]`);
const ate = async (fn) => { for (let i = 0; i < 24 && !(await fn()); i++) await b.waitForTimeout(250); return fn(); };
await cartao("pedidoAAAAAA").locator(".pd-acoes .pri").click();
ok(await ate(async () => (await avs()).length === 1), "pedido A entregue: avaliação pedida");
await cartao("pedidoBBBBBB").locator(".pd-acoes .pri").click();
ok(await ate(async () => (await avs()).length === 2), "pedido B entregue depois, na mesma conversa: também ganha a avaliação dele");
const l = await avs();
ok(l.map((d) => d.id).sort().join() === "av_pedidoAAAAAA,av_pedidoBBBBBB" && l.every((d) => d.data().avaliacao.pedidoId === d.id), "cada avaliação aponta para o seu pedido");
ok(await cartao("pedidoAAAAAA").locator(".pd-aval").count() === 0, "já pedida: sem botão no cartão");
const bt = cartao("pedidoCCCCCC").locator(".pd-aval");
ok(await bt.count() === 1, "C (parou no meio): o cartão oferece \"Pedir avaliação ao cliente\"");
await bt.dblclick().catch(() => {});
ok(await ate(async () => (await avs()).length === 3), "completa a avaliação que faltava");
await b.waitForTimeout(1200);
ok((await avs()).length === 3 && (await db.collection("pedidos").where("conversaId", "==", conv).get()).docs.filter((d) => d.id === "av_pedidoCCCCCC").length === 1, "sem duplicar com o toque duplo");
await browser.close();
console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo"); process.exit(falhas ? 1 : 0);
