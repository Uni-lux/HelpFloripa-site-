// Notificações de todos os tipos para a Ana (tela cheia para ver e testar). Uso: node dados-notif.mjs [limpar]
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
import { initializeApp, getApps } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { USUARIOS as U } from "./nav.mjs";
if (!getApps().length) initializeApp({ projectId: "demo-hf" });
const db = getFirestore(), M = 60e3, H = 60 * M, D = 24 * H;
export const agora = Date.now(), ts = (m) => Timestamp.fromMillis(m);
import { execFileSync } from "node:child_process";
const jpg = (cor) => "data:image/jpeg;base64," + execFileSync("python3", ["-c", `
import sys,io;from PIL import Image,ImageDraw
i=Image.new("RGB",(240,240),"${cor}");ImageDraw.Draw(i).ellipse((60,60,180,180),fill="#ffd28a");b=io.BytesIO();i.save(b,"JPEG");sys.stdout.buffer.write(b.getvalue())`]).toString("base64");
export const D0 = {
  "diario/ntFoto": { autorId: U.ana, nome: "Ana Souza", texto: "Fim de tarde na Lagoa", mediaUrl: jpg("#3b6ea5"), mediaTipo: "imagem", criadoEm: ts(agora - 2 * D) },
  "diario/ntTexto": { autorId: U.ana, nome: "Ana Souza", texto: "Alguém indica um bom marceneiro na Trindade?", mediaUrl: "", criadoEm: ts(agora - 3 * D) },
  "diario/ntMarca": { autorId: U.bruno, nome: "Bruno Reparos", texto: "Trabalho entregue", mediaUrl: jpg("#7a4b2a"), mediaTipo: "imagem", marcados: [U.ana], criadoEm: ts(agora - 5 * H) },
  "comentarios/ntC1": { postId: "ntFoto", postAutorId: U.ana, autorId: U.bruno, nome: "Bruno", texto: "Que lugar lindo! Essa luz do fim do dia aí é a melhor da ilha, preciso voltar logo com a família toda.", criadoEm: ts(agora - 12 * M) },
  "comentarios/ntC2": { postId: "ntTexto", postAutorId: U.ana, autorId: U.edu, nome: "Edu", texto: "Eu indico o Seu João", criadoEm: ts(agora - 26 * H) },
  "comentarios/ntC3": { postId: "ntMarca", postAutorId: U.bruno, autorId: U.dani, nome: "Dani", texto: "Concordo com você", respostaA: "x", respostaAutorId: U.ana, criadoEm: ts(agora - 3 * D) },
  [`relacoes/${U.gui}_${U.ana}`]: { tipo: "seguir", seguidorId: U.gui, alvoId: U.ana, criadoEm: ts(agora - 8 * M) },
  [`relacoes/${U.hele}_${U.ana}`]: { tipo: "seguir", seguidorId: U.hele, alvoId: U.ana, criadoEm: ts(agora - 28 * H) },
  [`relacoes/${U.fabi}_${U.ana}`]: { tipo: "seguir", seguidorId: U.fabi, alvoId: U.ana, criadoEm: ts(agora - 29 * H) },
  "vinculos/ntV1": { participantes: [U.edu, U.ana], de: U.edu, para: U.ana, tipoDe: "amigo", tipoPara: "amigo", status: "pendente", criadoEm: ts(agora - 30 * M) },
  "vinculos/ntV2": { participantes: [U.gui, U.ana], de: U.gui, para: U.ana, tipoDe: "irmao", tipoPara: "irmao", status: "pendente", criadoEm: ts(agora - 2 * H) },
  "vinculos/ntV3": { participantes: [U.hele, U.ana], de: U.ana, para: U.hele, tipoDe: "primo", tipoPara: "primo", status: "aceito", criadoEm: ts(agora - 5 * D), aceitoEm: ts(agora - 4 * D) },
  [`republicacoes/ntFoto_${U.dani}`]: { postId: "ntFoto", uid: U.dani, postAutorId: U.ana, nome: "Dani", criadoEm: ts(agora - 3 * H) },
  "avaliacoes/ntR1": { tipo: "negocio", autorId: U.fabi, autorNome: "Fabi", alvoId: U.ana, negocioId: `${U.ana}_servicos`, nota: 1, comentario: "Demorou muito para chegar", criadoEm: ts(agora - 27 * H) },
  "avaliacoes/ntR2": { tipo: "negocio", autorId: U.edu, autorNome: "Edu", alvoId: U.ana, negocioId: `${U.ana}_servicos`, nota: 2, comentario: "Não gostei do acabamento", criadoEm: ts(agora - 6 * D) },
  "reclamacoes/ntR2": { texto: "Pedimos desculpas, já refizemos.", criadoEm: ts(agora - 5 * D), negocioDonoId: U.ana },
  "avisos/ntA1": { uid: U.ana, tipo: "info", titulo: "Boas-vindas", texto: "Seu perfil foi verificado. Agora você já pode anunciar.", em: ts(agora - 9 * D), lidoEm: null },
  "diario/ntEnq": { autorId: U.ana, nome: "Ana Souza", texto: "", enquete: { pergunta: "Praia ou serra no feriado?", opcoes: ["Praia", "Serra", "Ficar em casa"], fimEm: ts(agora - 5 * D) }, criadoEm: ts(agora - 6 * D) },
  "enquete_contas/d_ntEnq_0": { n0: 6, n1: 2, n2: 1 },
};
for (const [k, u] of ["bruno", "edu", "fabi", "gui"].entries()) D0[`curtidas/ntFoto_${U[u]}`] = { uid: U[u], postId: "ntFoto", postAutorId: U.ana, nota: 5, criadoEm: ts(agora - (k + 1) * 60e3) };
D0[`curtidas/ntTexto_${U.dani}`] = { uid: U.dani, postId: "ntTexto", postAutorId: U.ana, nota: 5, criadoEm: ts(agora - 2 * D) };
export async function por() {
  for (const [k, d] of Object.entries(D0)) await db.doc(k).set(d);
  await db.doc(`planos/${U.ana}`).set({ plano: "pro", meses: 1, ate: ts(agora + 2.5 * D) });
  await db.doc(`usuarios/${U.ana}`).set({ notificacoesVistasEm: ts(agora - 3600e3), prefNotif: {}, enquetes: [{ a: "d_ntEnq", p: "Praia ou serra no feriado?", o: ["Praia", "Serra", "Ficar em casa"], f: agora - 5 * D }] }, { merge: true });
}
export async function tirar() { for (const k of Object.keys(D0)) await db.doc(k).delete().catch(() => {}); await db.doc(`planos/${U.ana}`).delete().catch(() => {}); await db.doc(`usuarios/${U.ana}`).set({ enquetes: [], prefNotif: {} }, { merge: true }); }
if (process.argv[1]?.endsWith("dados-notif.mjs")) { await (process.argv[2] === "limpar" ? tirar() : por()); console.log("ok"); process.exit(); }
