// Fotos, destaque, pets e presente de mentira da Ana, para ver o Meu diário cheio (_foto-social.mjs, t-social-nativo.mjs). Uso: node dados-diario.mjs [limpar]
import fs from "fs";
import { createRequire } from "module";
import { USUARIOS as U } from "./nav.mjs";
const req = createRequire(new URL("../functions/", import.meta.url).pathname);
const { initializeApp } = req("firebase-admin/app"), { getFirestore, Timestamp } = req("firebase-admin/firestore");
initializeApp({ projectId: "demo-hf" }); const db = getFirestore();
for (const c of ["momentos", "destaques", "pets", "presentes"]) { const k = { momentos: "uid", destaques: "uid", pets: "donoId", presentes: "para" }[c]; for (const d of (await db.collection(c).where(k, "==", U.ana).get()).docs) await d.ref.delete(); }
if (process.argv[2] !== "limpar") {
  const fotos = JSON.parse(fs.readFileSync("saida/fotos-diario.json", "utf8")), T = (d) => Timestamp.fromMillis(Date.now() - d * 864e5);
  const cats = ["viagem", "familia", "amizade", "viagem", "familia", "viagem", "familia"];
  for (let i = 0; i < 7; i++) await db.doc(`momentos/dd_${i}`).set({ uid: U.ana, tipo: "foto", foto: fotos[i], titulo: ["Gramado no frio", "", "Trilha da Lagoinha", "", "Natal em casa", "", ""][i], texto: "", categoria: cats[i], ver: i === 3 ? "social" : "todos", fixado: i === 2, data: "", local: "", com: [], criadoEm: T(i), atualizadoEm: T(i) });
  for (let i = 0; i < 3; i++) await db.doc(`destaques/dd_${i}`).set({ uid: U.ana, nome: ["Viagens", "Trabalho", "Família"][i], ids: ["x" + i], capa: "x" + i, capaMini: fotos[i + 2], criadoEm: T(i), atualizadoEm: T(i) });
  await db.doc("pets/dd_mia").set({ donoId: U.ana, donoNome: "Ana", nome: "Mia", especie: "gato", raca: "Siamês", idade: "3 anos", status: "casa", visivel: true, foto: fotos[5], criadoEm: T(3), atualizadoEm: T(3) });
  await db.doc("presentes/dd_1").set({ de: U.bruno, para: U.ana, deNome: "Bruno Reparos", tipo: "mimo", mensagem: "Pra alegrar o seu dia", status: "pendente", criadoEm: T(0) });
}
process.exit(0);
