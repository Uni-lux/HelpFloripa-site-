// Pedido do chat montado pelo servidor (13/12/2026, item 2 da lista de regras pendentes):
//  função "pedidos" ação criar → preços e taxa do cardápio de agora, estoque, item fora de venda, tamanho/cor, endereço,
//  pedido mínimo, cupom só com plano e código certo, bloqueio, próprio negócio, negócio escondido, presente de produto
//  aceito (só quem recebeu) e o documento pedidos_chat/{id} com quem pediu, o negócio e a conversa.
// Uso: FUNCOES=1 ./emulador.sh (porta 5001) e node seed.mjs antes.
process.env.FIRESTORE_EMULATOR_HOST = "127.0.0.1:8085";
import { initializeApp as appAdmin } from "firebase-admin/app";
import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { initializeApp } from "firebase/app";
import { getAuth, connectAuthEmulator, signInWithEmailAndPassword } from "firebase/auth";
import { getFunctions, connectFunctionsEmulator, httpsCallable } from "firebase/functions";
import { USUARIOS as U } from "./nav.mjs";

const db = getFirestore(appAdmin({ projectId: "demo-hf" }, "adm"));
let falhas = 0;
const ok = (c, t) => { console.log(c ? "  ✔" : "  ✘", t); if (!c) falhas++; };
async function cliente(k) {
  const app = initializeApp({ apiKey: "demo", projectId: "demo-hf" }, k);
  const a = getAuth(app); connectAuthEmulator(a, "http://127.0.0.1:9099", { disableWarnings: true });
  await signInWithEmailAndPassword(a, `${k}@teste.com`, "teste123");
  const f = getFunctions(app, "southamerica-east1"); connectFunctionsEmulator(f, "127.0.0.1", 5001);
  const fn = httpsCallable(f, "pedidos", { timeout: 60000 });
  return async (dados) => { try { return { ok: true, ...(await fn({ acao: "criar", ...dados })).data }; } catch (e) { return { ok: false, code: e.code, msg: e.message }; } };
}
const edu = await cliente("edu"), fabi = await cliente("fabi"), gui = await cliente("gui");
const par = (a, b) => (a < b ? `${a}_${b}` : `${b}_${a}`);
const DEL = `${U.fabi}_delivery`, LOJ = `${U.fabi}_lojinha`;
const futuro = Timestamp.fromMillis(Date.now() + 5 * 864e5);
async function limpar() {
  for (const u of [U.edu, U.gui, U.fabi]) {
    const s = await db.collection("pedidos_chat").where("clienteId", "==", u).get();
    for (const d of s.docs) await d.ref.delete();
    await db.doc(`servidor_limites/${u}`).delete();
  }
  for (const id of [`${U.fabi}_${U.edu}`, `${U.edu}_${U.fabi}`]) await db.doc(`bloqueios/${id}`).delete();
  await db.doc(`planos/${U.fabi}`).delete();
  await db.doc("presentes/presPedTeste").delete();
}
await limpar();
const negDel = { donoId: U.fabi, tipo: "delivery", nome: "Lanches da Fabi", taxaEntrega: 5, pedidoMinimo: 0, tempoMin: 30, tempoMax: 50,
  opcoesEntrega: ["entrega", "retirada"], pagamentos: ["pix", "dinheiro"], atualizadoEm: Timestamp.now(),
  itens: [{ nome: "X-Burger", preco: 15, estoque: 3 }, { nome: "Suco do dia", preco: 0 }, { nome: "Bolo", preco: 10, disponivel: false }],
  promocao: { titulo: "10% no primeiro pedido", texto: "x", codigo: "BEM10", ate: futuro } };
await db.doc(`negocios/${DEL}`).set(negDel);
await db.doc(`negocios/${LOJ}`).set({ donoId: U.fabi, tipo: "lojinha", nome: "Loja da Fabi", entrega: ["retirada"], atualizadoEm: Timestamp.now(),
  itens: [{ nome: "Camiseta", preco: 50, tamanhos: ["P", "M"], cores: ["Preta"], estoque: 5 }] });
const pedido = (x = {}) => ({ negocioId: DEL, linhas: [{ i: 0, qtd: 2 }], modo: "entrega", endereco: "Rua das Flores, 10, Centro", pagamento: "pix", ...x });

console.log("Preços e taxa do cardápio");
let r = await edu(pedido({ linhas: [{ i: 0, qtd: 2 }, { i: 1, qtd: 1 }] }));
const p = r.cartao?.pedido;
ok(r.ok && p && p.itens[0].preco === 15 && p.subtotal === 30 && p.taxa === 5 && p.total === 35, "itens com o preço do cardápio, taxa de entrega e total do servidor");
ok(p?.itens[1].preco === 0 && /a combinar/.test(r.cartao.preco), "item sem preço vai 'a combinar'");
ok(r.cartao?.titulo === "Pedido · Lanches da Fabi" && p?.prazo === "30–50 min" && r.cartao.pedidoChat === r.id, "título, prazo e o id do pedido no cartão");
const doc1 = (await db.doc(`pedidos_chat/${r.id}`).get()).data();
ok(doc1?.clienteId === U.edu && doc1.donoId === U.fabi && doc1.conversaId === par(U.edu, U.fabi) && JSON.stringify(doc1.cartao.pedido.itens) === JSON.stringify(p.itens), "pedidos_chat guarda quem pediu, o negócio, a conversa e o cartão");
r = await edu(pedido({ modo: "retirada", endereco: "" }));
ok(r.ok && r.cartao.pedido.taxa === 0 && r.cartao.pedido.endereco === "" && r.cartao.pedido.prazo === "", "retirada: sem taxa, sem endereço e sem prazo");
r = await edu(pedido({ pagamento: "credito" }));
ok(r.ok && r.cartao.pedido.pagamento === "pix", "forma de pagamento que o negócio não aceita vira a primeira dele");
r = await edu(pedido({ pagamento: "dinheiro", troco: 100 }));
ok(r.ok && r.cartao.pedido.troco === 100, "troco no dinheiro");

console.log("Cardápio e estoque");
r = await edu(pedido({ linhas: [{ i: 2, qtd: 1 }] }));
ok(!r.ok && /não está mais à venda/.test(r.msg), "item fora de venda é recusado");
r = await edu(pedido({ linhas: [{ i: 9, qtd: 1 }] }));
ok(!r.ok, "item que não existe é recusado");
r = await edu(pedido({ linhas: [{ i: 0, qtd: 4 }] }));
ok(!r.ok && /Só há 3/.test(r.msg), "mais que o estoque é recusado");
r = await edu(pedido({ linhas: [] }));
ok(!r.ok && /vazio/.test(r.msg), "carrinho vazio é recusado");
r = await edu(pedido({ endereco: "" }));
ok(!r.ok && /endereço/.test(r.msg), "entrega sem endereço é recusada");
await db.doc(`negocios/${DEL}`).update({ pedidoMinimo: 40 });
r = await edu(pedido());
ok(!r.ok && /pedido mínimo/.test(r.msg), "abaixo do pedido mínimo é recusado");
await db.doc(`negocios/${DEL}`).update({ pedidoMinimo: 0 });
r = await edu({ negocioId: LOJ, linhas: [{ i: 0, qtd: 1, tam: "M", cor: "Preta" }], modo: "entrega" });
ok(r.ok && r.cartao.pedido.itens[0].nome === "Camiseta (M, Preta)" && r.cartao.pedido.modo === "retirada" && r.cartao.link.startsWith("shopping.html"), "lojinha: variação no nome e só retirada");
r = await edu({ negocioId: LOJ, linhas: [{ i: 0, qtd: 1, tam: "GG" }] });
ok(!r.ok && /tamanho/.test(r.msg), "tamanho que não existe é recusado");

console.log("Cupom");
r = await edu(pedido({ cupom: "BEM10" }));
ok(r.ok && r.cartao.pedido.cupom === null, "sem plano a promoção não vale");
await db.doc(`planos/${U.fabi}`).set({ plano: "plus", ate: futuro, meses: 1 });
r = await edu(pedido({ cupom: "bem10" }));
ok(r.ok && r.cartao.pedido.cupom?.codigo === "BEM10" && r.cartao.pedido.total === 35, "com plano o cupom certo entra (o negócio confirma o desconto)");
r = await edu(pedido({ cupom: "OUTRO" }));
ok(r.ok && r.cartao.pedido.cupom === null, "cupom errado não entra");

console.log("Quem pode pedir");
r = await fabi(pedido());
ok(!r.ok && /próprio negócio/.test(r.msg), "o dono não pede no próprio negócio");
await db.doc(`bloqueios/${U.fabi}_${U.edu}`).set({ em: Timestamp.now() });
r = await edu(pedido());
ok(!r.ok && r.code === "functions/permission-denied", "com bloqueio é recusado");
await db.doc(`bloqueios/${U.fabi}_${U.edu}`).delete();
await db.doc(`negocios/${DEL}`).update({ ocultoAte: futuro });
r = await edu(pedido());
ok(!r.ok && /não está disponível/.test(r.msg), "negócio escondido é recusado");
await db.doc(`negocios/${DEL}`).update({ ocultoAte: null });

console.log("Presente de produto");
await db.doc("presentes/presPedTeste").set({ de: U.gui, deNome: "Gui Teste", para: U.edu, tipo: "produto", status: "aceito", negocioId: DEL, donoId: U.fabi,
  itens: [{ nome: "X-Burger", preco: 15, qtd: 1 }], valor: 15, criadoEm: Timestamp.now() });
r = await gui({ presenteId: "presPedTeste", endereco: "Rua A, 1" });
ok(!r.ok, "só quem recebeu o presente pede");
r = await edu({ presenteId: "presPedTeste", endereco: "Rua A, 1" });
ok(r.ok && r.cartao.presente?.id === "presPedTeste" && r.cartao.pedido.total === 15 && r.cartao.pedido.taxa === 0 && /Presente de Gui/.test(r.cartao.sub), "presente aceito vira pedido com os itens do presente");
const primeiro = r.id;
r = await edu({ presenteId: "presPedTeste", endereco: "Rua B, 2" });
ok(r.ok && r.id === primeiro, "pedir de novo com o mesmo presente devolve o mesmo pedido (um presente = um pedido)");
await db.doc("presentes/presPedTeste").update({ status: "usado" });
r = await edu({ presenteId: "presPedTeste", endereco: "Rua A, 1" });
ok(!r.ok, "presente já usado não vira pedido de novo");

await limpar();
await db.doc(`negocios/${DEL}`).delete(); await db.doc(`negocios/${LOJ}`).delete();
console.log(falhas ? `\n${falhas} falharam` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
