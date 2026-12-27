// Anúncios variados para ver e testar a Comunidade (fotos de dados-explorar.mjs). Uso: node seed.mjs && node dados-explorar.mjs && node dados-comunidade.mjs [limpar]
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore"; import { readFileSync } from "node:fs";
import { USUARIOS as U } from "./nav.mjs";
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
for (const d of (await db.collection("comunidade").get()).docs) if (/^(cx|exC)/.test(d.id)) await d.ref.delete();
if (process.argv[2] === "limpar") process.exit();
const F = JSON.parse(readFileSync("saida/fotos-explorar.json", "utf8"));
const L = { fl: { uf: "SC", cidade: "Florianópolis", cidadeIbge: 4205407 }, sj: { uf: "SC", cidade: "São José", cidadeIbge: 4216602 }, sp: { uf: "SP", cidade: "São Paulo", cidadeIbge: 3550308 } };
const A = [
  ["bruno", "doacao", "Sofá de dois lugares", "Bom estado, só precisa de uma limpeza. Retirar no prédio, tem elevador.", "Trindade", "fl", 2, { tipoItem: "moveis", estado: "usado", entrega: "retirar" }],
  ["edu", "troca", "Violão por bicicleta aro 29", "Violão Giannini com capa. Aceito bicicleta usada, desde que esteja andando.", "Campeche", "fl", 1, { tipoItem: "outros", estado: "usado", entrega: "combinar" }],
  ["fabi", "pedido", "Preciso de um berço", "Minha irmã está grávida de oito meses e ainda não conseguiu o berço. Posso buscar em qualquer bairro da ilha.", "Centro", "fl", 0, { tipoItem: "bebe" }],
  ["gui", "quarto", "Vaga perto da UFSC", "Casa com três pessoas, quintal e internet. Ônibus na esquina.", "Pantanal", "fl", 3, { quarto: { vaga: "individual", rateio: 650, contasInclusas: true, mobiliado: true, vagas: 1, para: "todos", disponivelEm: "2027-01-15", regras: "Sem festas e sem fumar dentro de casa." } }],
  ["hele", "achados", "Encontrei um molho de chaves", "Três chaves com um chaveiro azul.", "Centro", "fl", 1, { achado: { tipo: "encontrado", data: "2026-12-26", local: "TICEN, plataforma B" } }],
  ["ana", "pedido", "Preciso de um sofá", "Mudei faz pouco e estou sem sofá na sala.", "Trindade", "fl", 0, { tipoItem: "moveis" }],
  ["ana", "doacao", "Livros do ensino médio", "Matemática, física e química.", "Trindade", "fl", 1, { tipoItem: "livros", estado: "usado", entrega: "combinar" }],
  ["bruno", "doacao", "Roupas de bebê até 6 meses", "Uma sacola cheia, tudo lavado.", "Kobrasol", "sj", 1, { tipoItem: "roupas", estado: "seminovo", entrega: "combinar" }],
  ["edu", "achados", "Perdi minha carteira marrom", "Tinha documentos. Agradeço muito a quem encontrar.", "Campinas", "sj", 0, { achado: { tipo: "perdido", data: "2026-12-25", local: "Ônibus Kobrasol" } }],
  ["fabi", "troca", "Patins 38 por skate", "Usei poucas vezes.", "Kobrasol", "sj", 1, { tipoItem: "outros", estado: "seminovo", entrega: "entrego" }],
  ["gui", "doacao", "Mudas de manjericão e hortelã", "Tenho mais de dez.", "Lagoa da Conceição", "fl", 2, { tipoItem: "outros", estado: "novo", entrega: "retirar" }],
  ["hele", "doacao", "Geladeira que precisa de reparo", "Liga, mas não gela direito.", "Pinheiros", "sp", 1, { tipoItem: "eletro", estado: "reparo", entrega: "retirar" }],
];
let n = 0; for (const [quem, categoria, titulo, descricao, bairro, l, fotos, x] of A) { const em = Timestamp.fromMillis(Date.now() - (12 + n * 190) * 60000); await db.doc("comunidade/cx" + String(n).padStart(2, "0")).set({ donoId: U[quem], categoria, titulo, descricao, bairro, ...L[l], fotos: Array.from({ length: fotos }, (_, i) => F[(n * 3 + i) % F.length]), status: n === 9 ? "reservado" : "disponivel", aceiteRegras: true, criadoEm: em, atualizadoEm: em, ...x }); n++; }
console.log("ok", n); process.exit();
