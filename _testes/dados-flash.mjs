// Flashes, atividade, destaques e vídeos para ver e testar o visor e os Vídeos (27/12/2026). Uso: node dados-flash.mjs [limpar]
// As fotos e os vídeos têm endereço do Storage de verdade; o teste entrega os arquivos com `servir(ctx)` (sem rede).
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
import { initializeApp, getApps } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore";
import { execFileSync } from "node:child_process"; import { existsSync, readFileSync, mkdirSync } from "node:fs"; import { USUARIOS as U } from "./nav.mjs";
if (!getApps().length) initializeApp({ projectId: "demo-hf" });
const db = getFirestore(), M = 6e4, H = 60 * M, agora = Date.now(), ts = (m) => Timestamp.fromMillis(m), PASTA = new URL("saida/flash-midia/", import.meta.url).pathname;
const BASE = "https://firebasestorage.googleapis.com/v0/b/helpfloripa-61e0d.firebasestorage.app/o/";
export const link = (n) => `${BASE}stories%2Fteste%2F${n}?alt=media&token=11111111-1111-4111-8111-111111111111`;
const FOTOS = ["praia", "obra", "cafe", "trilha"], VIDEOS = ["v1", "v2", "v3"];
function gerar() {
  if (existsSync(PASTA + "v3.webm")) return; mkdirSync(PASTA, { recursive: true });
  execFileSync("python3", ["-c", `
from PIL import Image,ImageDraw,ImageFilter
C={"praia":[(24,78,119),(118,200,190),(247,215,148)],"obra":[(62,54,50),(160,120,90),(222,196,168)],"cafe":[(40,26,20),(120,72,44),(226,190,150)],"trilha":[(18,52,40),(70,120,76),(190,210,160)]}
for n,(a,b,c) in C.items():
  i=Image.new("RGB",(1080,1920));d=ImageDraw.Draw(i)
  for y in range(1920):
    t=y/1920;p,q,u=(a,b,t*2) if t<.5 else (b,c,t*2-1);d.line((0,y,1080,y),fill=tuple(int(p[k]+(q[k]-p[k])*u) for k in range(3)))
  d.ellipse((640,260,900,520),fill=(255,236,190));d.polygon([(0,1300),(380,820),(760,1300)],fill=a);d.polygon([(420,1300),(800,900),(1080,1240),(1080,1300)],fill=tuple(int(x*.7) for x in a))
  i.filter(ImageFilter.GaussianBlur(3)).save("${PASTA}"+n+".jpg",quality=86)
`]);
  for (const [k, n] of VIDEOS.entries()) execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-loop", "1", "-i", `${PASTA}${FOTOS[k]}.jpg`, "-f", "lavfi", "-i", "sine=frequency=330", "-t", "6", "-vf", "scale=360:640,zoompan=z='1+0.002*on':d=1:s=360x640:fps=15", "-c:v", "libvpx", "-b:v", "300k", "-c:a", "libvorbis", `${PASTA}${n}.webm`]);
}
gerar();
/** Entrega as mídias de teste no lugar do Storage. */
export const servir = (ctx) => ctx.route(/firebasestorage\.googleapis\.com/, (r) => {
  const n = /teste%2F(\w+)/.exec(r.request().url())?.[1]; const v = VIDEOS.includes(n), arq = PASTA + n + (v ? ".webm" : ".jpg"); if (!n || !existsSync(arq)) return r.fulfill({ status: 404 });
  const b = readFileSync(arq), h = { "content-type": v ? "video/webm" : "image/jpeg", "access-control-allow-origin": "*", "accept-ranges": "bytes" }, g = /bytes=(\d+)-(\d*)/.exec(r.request().headers().range || "");
  if (g) { const i = +g[1], f = g[2] ? +g[2] : b.length - 1; return r.fulfill({ status: 206, headers: { ...h, "content-range": `bytes ${i}-${f}/${b.length}` }, body: b.subarray(i, f + 1) }); }
  return r.fulfill({ status: 200, headers: h, body: b });
});
const S = (autor, nome, foto, h, mais = {}) => ({ restrito: false, autorId: autor, nome, tipo: "imagem", midia: link(foto), criadoEm: ts(agora - h * H), ...mais });
export const F = {
  "stories/fxA1": S(U.ana, "Ana Souza", "praia", 5, { legenda: "Fim de tarde na Lagoa com a turma toda @brunoreparos" }),
  "stories/fxA2": S(U.ana, "Ana Souza", "cafe", 3, { enquete: { pergunta: "Café ou chá?", opcoes: ["Café", "Chá"], fimEm: ts(agora + 20 * H), x: .5, y: .60 } }),
  "stories/fxA3": S(U.ana, "Ana Souza", "trilha", 1, { caixa: { pergunta: "Qual trilha eu faço?", anonima: false, x: .5, y: .60 } }),
  "stories/fxB1": S(U.bruno, "Bruno Reparos", "obra", 4, { legenda: "Reforma entregue hoje. Quem quer orçamento?", mencoes: [U.ana, U.edu], link: { negocioId: `${U.bruno}_servicos`, nome: "Bruno Reparos", tipo: "servicos", x: .5, y: .70 } }),
  "stories/fxB2": S(U.bruno, "Bruno Reparos", "v1", 2, { tipo: "video", duracao: 6 }),
  "stories/fxB3": S(U.bruno, "Bruno Reparos", "trilha", 1, { enquete: { pergunta: "Qual cor combina mais com a fachada?", opcoes: ["Azul", "Verde", "Branco"], fimEm: ts(agora + 20 * H), x: .5, y: .55 } }),
  "stories/fxB4": S(U.bruno, "Bruno Reparos", "praia", .6, { caixa: { pergunta: "O que você quer reformar?", anonima: false, x: .5, y: .55 } }),
  "stories/fxC1": S(U.dani, "Daniel", "cafe", 2, { legenda: "Bom dia" }),
  "stories/fxV1": S(U.ana, "Ana Souza", "obra", 24 * 6, { destacado: true }), "stories/fxV2": S(U.ana, "Ana Souza", "praia", 24 * 9, { destacado: true }), "stories/fxV3": S(U.ana, "Ana Souza", "cafe", 24 * 40),
  "destaques/fxD1": { uid: U.ana, nome: "Viagens", ids: ["fxV1", "fxV2"], capa: "fxV1", capaMini: "", criadoEm: ts(agora - 5 * 24 * H), atualizadoEm: ts(agora - 5 * 24 * H) },
  "caixa_respostas/fxR1": { alvo: "f_fxA3", tipo: "f", itemId: "fxA3", autorId: U.ana, uid: U.bruno, texto: "Lagoinha do Leste, vale cada minuto", anonima: false, criadoEm: ts(agora - 40 * M) },
  "caixa_respostas/fxR2": { alvo: "f_fxA3", tipo: "f", itemId: "fxA3", autorId: U.ana, uid: U.edu, texto: "Costa da Lagoa", anonima: false, criadoEm: ts(agora - 20 * M) },
  "diario/fxVid1": { autorId: U.bruno, nome: "Bruno Reparos", texto: "Antes e depois da cozinha. Três semanas de obra, tudo dentro do prazo combinado e sem sujeira para a família. #reforma #cozinha", tags: ["reforma", "cozinha"], mediaUrl: link("v1"), mediaTipo: "video", tipo: "video", marcados: [U.ana, U.edu], local: { nome: "Trindade, Florianópolis", lat: -27.6, lng: -48.52 }, criadoEm: ts(agora - 2 * H) },
  "diario/fxVid2": { autorId: U.dani, nome: "Daniel", texto: "Pôr do sol", mediaUrl: link("v2"), mediaTipo: "video", tipo: "video", criadoEm: ts(agora - 5 * H) },
  "diario/fxVid3": { autorId: U.ana, nome: "Ana Souza", texto: "", mediaUrl: link("v3"), mediaTipo: "video", tipo: "video", criadoEm: ts(agora - 26 * H) },
  "diario_notas/fxVid1": { total: 34, soma: 170, n1: 0, n2: 0, n3: 0, n4: 0, n5: 34 },
  "comentarios/fxCm1": { postId: "fxVid1", postAutorId: U.bruno, autorId: U.edu, nome: "Edu", texto: "Ficou demais!", criadoEm: ts(agora - H) },
  "enquete_contas/f_fxA2_0": { n0: 1, n1: 1 },
};
for (const [k, u] of ["bruno", "edu", "dani", "gui", "hele"].entries()) for (const s of ["fxA1", "fxA2", "fxA3"]) F[`stories/${s}/vistos/${U[u]}`] = { criadoEm: ts(agora - (k * 9 + 5) * M) };
F[`stories/fxA1/reacoes/${U.bruno}`] = { curtiu: true, emoji: "🔥", em: ts(agora - 30 * M) }; F[`stories/fxA1/reacoes/${U.edu}`] = { curtiu: true, em: ts(agora - 31 * M) };
F[`enquete_votos/f_fxA2_${U.bruno}`] = { alvo: "f_fxA2", tipo: "f", itemId: "fxA2", uid: U.bruno, autorId: U.ana, opcao: 0, criadoEm: ts(agora - H) }; F[`enquete_votos/f_fxA2_${U.edu}`] = { alvo: "f_fxA2", tipo: "f", itemId: "fxA2", uid: U.edu, autorId: U.ana, opcao: 1, criadoEm: ts(agora - H) };
F[`relacoes/${U.ana}_${U.bruno}`] = { tipo: "seguir", seguidorId: U.ana, alvoId: U.bruno, criadoEm: ts(agora - 9 * 24 * H) }; F[`relacoes/${U.ana}_${U.dani}`] = { tipo: "seguir", seguidorId: U.ana, alvoId: U.dani, criadoEm: ts(agora - 9 * 24 * H) };
export async function por() { const velhos = (await db.collection("stories").get()).docs; for (const d of velhos) await d.ref.delete(); for (const [k, d] of Object.entries(F)) await db.doc(k).set(d); await db.doc(`planos/${U.bruno}`).set({ plano: "pro", meses: 1, ate: ts(agora + 20 * 24 * H) }); }
export async function tirar() { for (const k of Object.keys(F)) await db.doc(k).delete().catch(() => {}); await db.doc(`planos/${U.bruno}`).delete(); }
if (process.argv[1]?.endsWith("dados-flash.mjs")) { await (process.argv[2] === "limpar" ? tirar() : por()); console.log("ok"); process.exit(); }
