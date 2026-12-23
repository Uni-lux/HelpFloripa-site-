// Perfis de negócio e anúncios de imóveis pelo servidor (functions/negocios.js, função "negocios"): criar exige a
// conta verificada e não estar banido do programa; todos os campos conferidos (tamanhos, números, fotos do site,
// endereço, horário, promoção, CNPJ, Saúde, itens); o site não escolhe dono, datas nem o "escondido"; parcial
// (itens, busca), principal em todos os perfis, anúncio (criar, editar, parcial) e perfil escondido que não se edita.
// Uso: FUNCOES=1 ./emulador.sh (porta 5001) + node seed.mjs. Usa as contas edu e fabi do seed (limpa no fim).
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
  const fn = httpsCallable(f, "negocios", { timeout: 120000 });
  return async (acao, dados = {}) => { try { return { ok: true, ...(await fn({ acao, ...dados })).data }; } catch (e) { return { ok: false, code: e.code, msg: e.message }; } };
}
const edu = await cliente("edu"), fabi = await cliente("fabi");
const E = U.edu, F = U.fabi;
async function limpar() {
  for (const u of [E, F]) {
    for (const col of ["negocios", "anuncios"]) {
      const s = await db.collection(col).where("donoId", "==", u).get();
      for (const d of s.docs) await d.ref.delete();
    }
    for (const t of ["servicos", "delivery", "lojinha", "imoveis", "saude", "automotivo"]) await db.doc(`programa_banidos/${u}_${t}`).delete();
  }
}
await limpar();
const neg = async (id) => (await db.doc(`negocios/${id}`).get()).data();
const FOTO = "data:image/jpeg;base64,/9j/AAAA";
const base = (x = {}) => ({ nome: "Edu Reparos", descricao: "Conserto tudo.", cidade: "São Paulo", uf: "SP", cidadeIbge: 3550308, bairro: "Centro",
  whatsapp: "(11) 99999-8888", foto: FOTO, categorias: ["reparos"], categoria: "reparos", atendimento: ["domicilio"], pagamentos: ["pix"],
  itens: [{ nome: "Troca de chuveiro", preco: 80, foto: "", unidade: "fixo", duracao: "1 hora", descricao: "Com material", categoria: "reparos" }],
  busca: ["edu", "reparos", "rep"], ...x });

console.log("Criar o perfil");
await db.doc(`usuarios/${E}`).set({ verificado: false }, { merge: true });
let r = await edu("salvar", { tipo: "servicos", dados: base() });
ok(!r.ok && /verificada/.test(r.msg), "conta sem o selo não cria");
await db.doc(`usuarios/${E}`).set({ verificado: true }, { merge: true });
await db.doc(`programa_banidos/${E}_servicos`).set({ uid: E, tipo: "servicos", motivo: "teste" });
r = await edu("salvar", { tipo: "servicos", dados: base() });
ok(!r.ok && /programa/.test(r.msg), "banido do programa não cria");
await db.doc(`programa_banidos/${E}_servicos`).set({ ate: Timestamp.fromMillis(Date.now() - 1000) }, { merge: true });
r = await edu("salvar", { tipo: "servicos", dados: base({ donoId: E, tipo: "servicos" }) });
let n = await neg(`${E}_servicos`);
ok(r.ok && r.criado && n?.donoId === E && n.tipo === "servicos" && n.criadoEm && n.atualizadoEm && n.nome === "Edu Reparos", "com o selo (e banimento vencido) cria, com dono e datas do servidor");
ok(n.itens.length === 1 && n.itens[0].unidade === "fixo" && n.uf === "SP" && n.cidadeIbge === 3550308, "itens e local guardados");
r = await edu("salvar", { tipo: "fantasia", dados: base() }); ok(!r.ok, "tipo de perfil inexistente é recusado");
r = await edu("salvar", { tipo: "servicos", dados: base({ donoId: F }) }); ok(!r.ok && /não é seu/.test(r.msg), "não grava em nome de outra pessoa");
r = await edu("salvar", { tipo: "servicos", dados: base({ tipo: "delivery" }) }); ok(!r.ok, "o tipo dentro dos dados não pode mudar");
r = await edu("salvar", { tipo: "servicos", dados: base({ ocultoAte: null }) }); ok(!r.ok && /não permitido/.test(r.msg), "o site não mexe no escondido (ocultoAte)");
r = await edu("salvar", { tipo: "servicos", dados: base({ verificado: true }) }); ok(!r.ok && /não permitido/.test(r.msg), "campo que não existe é recusado");
r = await edu("salvar", { tipo: "servicos", dados: base({ categorias: [] }) }); ok(!r.ok && /área/.test(r.msg), "Freelances sem área de atuação é recusado");

console.log("Campos conferidos");
const recusa = async (x, padrao, texto) => { const q = await edu("salvar", { tipo: "servicos", dados: base(x) }); ok(!q.ok && padrao.test(q.msg), texto); };
await recusa({ nome: "x".repeat(81) }, /Nome/, "nome com mais de 80 letras");
await recusa({ descricao: "x".repeat(601) }, /Descrição/, "descrição com mais de 600 letras");
await recusa({ uf: "SC", cidadeIbge: 3550308 }, /estado/, "cidade de outro estado");
await recusa({ cep: "123" }, /CEP/, "CEP inválido");
await recusa({ foto: "https://site-estranho.com/foto.jpg" }, /Help Floripa/, "foto de outro site");
await recusa({ fotos: Array(6).fill(FOTO) }, /Fotos/, "mais de 5 fotos");
await recusa({ itens: Array.from({ length: 13 }, (_, i) => ({ nome: "Item " + i })) }, /Itens/, "mais de 12 itens");
await recusa({ itens: [{ nome: "Caro", preco: -5 }] }, /Preço/, "preço negativo no item");
await recusa({ itens: [{ preco: 10 }] }, /nome/, "item sem nome");
await recusa({ precoDesde: 1e12 }, /A partir de/, "preço absurdo");
await recusa({ instagram: "com espaço" }, /Instagram/, "Instagram com espaço");
await recusa({ site: "javascript:alert(1)" }, /site/, "site que não é http(s)");
await recusa({ cnpj: "11222333000182" }, /CNPJ/, "CNPJ com dígito errado");
await recusa({ semana: ["", "08:00-18:00"] }, /horário/, "horário sem os 7 dias");
await recusa({ semana: ["", "25:00-18:00", "", "", "", "", ""] }, /horário/, "hora que não existe");
await recusa({ promocao: { titulo: "Oi", ate: Date.now() + 864e5 } }, /título/, "promoção sem título");
await recusa({ promocao: { titulo: "Semana", ate: Date.now() - 1000 } }, /passou/, "promoção vencida");
await recusa({ promocao: { titulo: "Semana", ate: Date.now() + 70 * 864e5 } }, /60 dias/, "promoção de mais de 60 dias");
await recusa({ promocao: { titulo: "Semana", codigo: "com espaço", ate: Date.now() + 864e5 } }, /cupom/, "código do cupom inválido");
await recusa({ geo: { lat: 40, lng: -8 } }, /Brasil/, "ponto fora do Brasil");
await recusa({ busca: ["Com Espaço"] }, /busca/, "palavras da busca fora do padrão");
await recusa({ busca: Array.from({ length: 101 }, (_, i) => "p" + i) }, /Busca/, "mais de 100 palavras na busca");
await recusa({ pagamentos: ["<script>"] }, /pagamento/, "forma de pagamento inventada");
await recusa({ principal: "fantasia" }, /principal/, "perfil principal que não existe");
r = await edu("salvar", { tipo: "lojinha", dados: { nome: "Edu Carros", itens: [{ nome: "Gol 2012", preco: 30000, veiculo: { tipo: "carro", ref: "nao-conferida" } }] } });
ok(!r.ok && /Placa/.test(r.msg), "carro à venda sem a placa conferida é recusado");

console.log("Editar");
r = await edu("salvar", { tipo: "servicos", dados: base({ nome: "Edu Reparos e Pinturas", instagram: "@edu.reparos", site: "https://edu.com.br", cnpj: "11.222.333/0001-81",
  semana: ["", "08:00-18:00", "08:00-18:00", "08:00-18:00", "08:00-18:00", "08:00-18:00", ""], geo: { lat: -23.55, lng: -46.63 },
  promocao: { titulo: "10% na 1ª visita", texto: "Use o cupom", codigo: "edu10", ate: Date.now() + 10 * 864e5 } }) });
n = await neg(`${E}_servicos`);
ok(r.ok && !r.criado && n.nome === "Edu Reparos e Pinturas" && n.instagram === "edu.reparos" && n.cnpj === "11222333000181", "edita: Instagram sem @, CNPJ só com números");
ok(n.promocao?.codigo === "EDU10" && n.promocao.ate instanceof Timestamp && n.semana.length === 7 && n.geo.lat === -23.55, "promoção (cupom em maiúsculas, data de verdade), horário e ponto");
const criado = n.criadoEm.toMillis();
r = await edu("parcial", { tipo: "servicos", campos: { itens: [{ nome: "Pintura", preco: 300, extra: "sumirá" }] } });
n = await neg(`${E}_servicos`);
ok(r.ok && n.itens.length === 1 && n.itens[0].nome === "Pintura" && !("extra" in n.itens[0]) && n.nome === "Edu Reparos e Pinturas" && n.criadoEm.toMillis() === criado, "parcial muda só os itens (campo a mais no item fica de fora)");
r = await edu("parcial", { tipo: "delivery", campos: { nome: "Nada" } }); ok(!r.ok && r.code === "functions/not-found", "parcial de perfil que não existe é recusado");
r = await edu("parcial", { tipo: "servicos", campos: { donoId: F } }); ok(!r.ok, "parcial não troca o dono");

console.log("Saúde e outros perfis");
r = await edu("salvar", { tipo: "saude", dados: { nome: "Dr. Edu", cidade: "São Paulo", uf: "SP", cidadeIbge: 3550308 } });
ok(!r.ok && /Saúde/.test(r.msg), "Saúde sem os dados de saúde é recusado");
const sd = { profissao: "psicologo", profissaoOutra: "", especialidades: ["Ansiedade"], registro: "06/123456", registroUf: "SP", rqe: "", modalidades: ["online"],
  convenios: [], particular: true, valorConsulta: 180, duracao: 50, publico: ["adultos"], idiomas: ["Português"], acessivel: false, formacao: "USP" };
r = await edu("salvar", { tipo: "saude", dados: { nome: "Dr. Edu", cidade: "São Paulo", uf: "SP", cidadeIbge: 3550308, saude: { ...sd, profissao: "astrologo" } } });
ok(!r.ok && /profissão/.test(r.msg), "profissão que não existe é recusada");
r = await edu("salvar", { tipo: "saude", dados: { nome: "Dr. Edu", cidade: "São Paulo", uf: "SP", cidadeIbge: 3550308, saude: sd,
  promocao: { titulo: "Primeira consulta", ate: Date.now() + 864e5 }, principal: "servicos" } });
n = await neg(`${E}_saude`);
ok(r.ok && n.saude.profissao === "psicologo" && n.saude.valorConsulta === 180 && n.promocao === null, "Saúde criado; promoção em Saúde não fica");
r = await edu("salvar", { tipo: "delivery", dados: { nome: "Edu Lanches", capa: FOTO, itens: [{ nome: "X-Burger", preco: 25, secao: "Lanches", descricao: "Pão e carne", precoAntigo: 30, unidade: "hora" }],
  horaAbre: "18:00", horaFecha: "23:00", tempoMin: 30, tempoMax: 50, taxaEntrega: 5, pedidoMinimo: 20, opcoesEntrega: ["entrega"] } });
n = await neg(`${E}_delivery`);
ok(r.ok && n.capa === "" && n.itens[0].secao === "Lanches" && !("unidade" in n.itens[0]), "Delivery: sem capa separada e item só com os campos do tipo");

console.log("Principal");
r = await edu("principal", { tipo: "saude" });
const todos = (await db.collection("negocios").where("donoId", "==", E).get()).docs.map((d) => d.get("principal"));
ok(r.ok && todos.length === 3 && todos.every((p) => p === "saude"), "principal gravado em todos os perfis");
r = await edu("principal", { tipo: "lojinha" }); ok(!r.ok && /não tem/.test(r.msg), "principal de um perfil que você não tem é recusado");

console.log("Escondido");
await db.doc(`negocios/${E}_delivery`).set({ donoId: E, tipo: "delivery", ocultoAte: Timestamp.fromMillis(Date.now() + 9e9), ocultoPelaEquipe: true, guardado: true });
r = await edu("salvar", { tipo: "delivery", dados: { nome: "Voltei" } }); ok(!r.ok && /escondido/.test(r.msg), "perfil escondido (guardado) não se edita");
r = await edu("parcial", { tipo: "delivery", campos: { nome: "Voltei" } }); ok(!r.ok && /escondido/.test(r.msg), "nem pelo parcial");
ok((await neg(`${E}_delivery`)).nome === undefined, "e continua escondido");

console.log("Anúncios de imóveis");
const an = (x = {}) => ({ titulo: "Apto 2 quartos", finalidade: "aluguel", categoria: "apartamento", preco: 2500, quartos: 2, banheiros: 1, vagas: 1, area: 60,
  cidade: "São Paulo", uf: "SP", cidadeIbge: 3550308, bairro: "Pinheiros", fotos: [FOTO], caracteristicas: ["piscina"], descricao: "Perto do metrô", busca: ["apto", "pinheiros"], ...x });
await db.doc(`usuarios/${F}`).set({ verificado: false }, { merge: true });
r = await fabi("anuncio", { dados: an() }); ok(!r.ok && /verificada/.test(r.msg), "anúncio: conta sem o selo não cria");
r = await edu("anuncio", { dados: an({ preco: -1 }) }); ok(!r.ok && /Preço/.test(r.msg), "anúncio: preço negativo");
r = await edu("anuncio", { dados: an({ quartos: 500 }) }); ok(!r.ok && /Quartos/.test(r.msg), "anúncio: 500 quartos");
r = await edu("anuncio", { dados: an({ finalidade: "roubo" }) }); ok(!r.ok && /Finalidade/.test(r.msg), "anúncio: finalidade inventada");
r = await edu("anuncio", { dados: an({ categoria: "outros", categoriaPersonalizada: "", titulo: "" }) }); ok(!r.ok && /tipo do imóvel/.test(r.msg), "anúncio: Outro sem o tipo escrito");
r = await edu("anuncio", { dados: an({ tipo: "carro" }) }); ok(!r.ok, "anúncio: tipo que não é imóvel");
r = await edu("anuncio", { dados: an() });
const idA = r.id; let a = (await db.doc(`anuncios/${idA}`).get()).data();
ok(r.ok && r.criado && a.donoId === E && a.tipo === "imovel" && a.ativo === true && a.preco === 2500 && a.criadoEm, "anúncio criado com dono, tipo e datas do servidor");
r = await edu("anuncio", { id: idA, dados: an({ preco: 2700, titulo: "Apto reformado" }) });
a = (await db.doc(`anuncios/${idA}`).get()).data();
ok(r.ok && !r.criado && a.preco === 2700 && a.titulo === "Apto reformado", "anúncio editado");
r = await edu("anuncioParcial", { id: idA, campos: { busca: ["apto", "reformado"] } });
a = (await db.doc(`anuncios/${idA}`).get()).data();
ok(r.ok && a.busca.includes("reformado") && a.preco === 2700, "anúncio parcial (só a busca)");
r = await fabi("anuncio", { id: idA, dados: an({ preco: 1 }) }); ok(!r.ok && /não é seu/.test(r.msg), "outra pessoa não edita o anúncio");
r = await edu("anuncio", { id: "naoExiste123", dados: an() }); ok(!r.ok && r.code === "functions/not-found", "anúncio que não existe não é criado pelo id");

console.log("Escondido pela equipe");
{
  const ref = db.doc(`negocios/${E}_saude`), gRef = db.doc(`guardados/negocios_${E}_saude`), SEM = Timestamp.fromDate(new Date("2999-12-31T00:00:00Z"));
  const G = (motivo) => ({ colecao: "negocios", docId: `${E}_saude`, dono: E, dados: { donoId: E, tipo: "saude", nome: "Antigo" }, motivo, porEquipe: motivo !== "conta", ate: null, por: "x", em: Timestamp.now() });
  const esq = { donoId: E, tipo: "saude", ocultoAte: SEM, ocultoPelaEquipe: true, guardado: true };
  await ref.delete(); await gRef.set(G("moderacao"));
  // Um tipo comum: Freelances, com o perfil apagado e o guardado da equipe ainda lá.
  const rs = db.doc(`negocios/${E}_servicos`), gs = db.doc(`guardados/negocios_${E}_servicos`);
  await rs.delete(); await gs.set({ ...G("moderacao"), docId: `${E}_servicos` });
  let x = await edu("salvar", { tipo: "servicos", dados: base() });
  ok(!x.ok && /escondido pela equipe/.test(x.msg) && !(await rs.get()).exists, "apagou o perfil escondido: não cria outro no lugar");
  await gs.set({ ...G("conta"), docId: `${E}_servicos` });
  x = await edu("salvar", { tipo: "servicos", dados: base() });
  ok(x.ok && x.criado, "sobra de um perfil que a própria pessoa escondeu não impede criar");
  await gs.delete();
  // Editando sem parar enquanto a equipe esconde: o conteúdo nunca volta para dentro do esqueleto.
  let vazou = 0;
  for (let i = 0; i < 6; i++) {
    await rs.set({ donoId: E, tipo: "servicos", nome: "Edu Reparos", categorias: ["reparos"], categoria: "reparos", criadoEm: Timestamp.now(), atualizadoEm: Timestamp.now() });
    const envios = [0, 1, 2, 3].map(() => edu("salvar", { tipo: "servicos", dados: base() }));
    await new Promise((f) => setTimeout(f, 8 + i * 12));
    await rs.set({ ...esq, tipo: "servicos" });
    await Promise.all(envios);
    if ((await rs.get()).get("nome")) vazou++;
  }
  ok(!vazou, `editar no mesmo instante em que a equipe esconde não devolve o conteúdo (${vazou} de 6)`);
  await gRef.delete(); await ref.delete();
}

await limpar();
await db.doc(`usuarios/${E}`).set({ verificado: false }, { merge: true });
console.log(falhas ? `\n${falhas} falha(s)` : "\nTudo certo");
process.exit(falhas ? 1 : 0);
