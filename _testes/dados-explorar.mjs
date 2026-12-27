// Publicações variadas para ver e testar o Explorar (fotos desenhadas aqui, sem internet). Uso: node seed.mjs && node dados-explorar.mjs
process.env.FIRESTORE_EMULATOR_HOST ||= "127.0.0.1:8085";
import { initializeApp } from "firebase-admin/app"; import { getFirestore, Timestamp } from "firebase-admin/firestore"; import { execFileSync } from "node:child_process"; import { existsSync, readFileSync } from "node:fs";
import { USUARIOS as U } from "./nav.mjs";
const ARQ = "saida/fotos-explorar.json";
if (!existsSync(ARQ)) execFileSync("python3", ["-c", `
import json,base64,io,random,math
from PIL import Image,ImageDraw,ImageFilter
out=[]
for k in range(14):
    random.seed(k); a=tuple(random.randint(30,210) for _ in range(3)); b=tuple(random.randint(30,240) for _ in range(3))
    im=Image.new("RGB",(480,600)); d=ImageDraw.Draw(im)
    for y in range(600): t=y/600; d.line([(0,y),(480,y)],fill=tuple(int(a[i]*(1-t)+b[i]*t) for i in range(3)))
    r=random.randint(40,80); x=random.randint(80,400); d.ellipse([x-r,120-r,x+r,120+r],fill=(255,244,214))
    for j in range(3):
        c=tuple(int(v*(.7-.18*j)) for v in b); pts=[(0,600)]+[(q,330+j*70+int(46*math.sin(q/60+k+j*2))) for q in range(0,481,8)]+[(480,600)]; d.polygon(pts,fill=c)
    f=io.BytesIO(); im.filter(ImageFilter.GaussianBlur(.6)).save(f,"JPEG",quality=78); out.append("data:image/jpeg;base64,"+base64.b64encode(f.getvalue()).decode())
json.dump(out,open("${ARQ}","w"))`]);
const F = JSON.parse(readFileSync(ARQ, "utf8"));
initializeApp({ projectId: "demo-hf" }); const db = getFirestore(), min = (m) => Timestamp.fromMillis(Date.now() - m * 60000);
const LAGOA = { nome: "Lagoa da Conceição, Florianópolis", lat: -27.6012, lng: -48.4703 }, MERC = { nome: "Mercado Público, Florianópolis", lat: -27.5963, lng: -48.553 };
const G = [["bruno", "Bruno Reparos"], ["edu", "Eduardo Lima"], ["fabi", "Fabiana Rocha"], ["gui", "Gui Martins"], ["hele", "Helena Prado"]];
const TX = ["Fim de tarde na Lagoa", "Trilha da Lagoinha do Leste com os amigos", "Bolo de cenoura saindo do forno", "Reforma do banheiro terminada hoje", "Feira de domingo no Centro"];
const TAGS = [["floripa", "praia"], ["floripa", "trilha"], ["confeitaria"], ["reforma", "antesedepois"], ["floripa", "feira"], ["praia"]];
let n = 0; const por = async (id, i, x, m, curt) => { const [k, nome] = G[i % 5]; await db.doc("diario/" + id).set({ autorId: U[k], nome, criadoEm: min(m), tags: [], autorUf: "SC", autorIbge: 4205407, ...x }); if (curt) await db.doc("diario_notas/" + id).set({ total: curt, soma: curt * 5, n1: 0, n2: 0, n3: 0, n4: 0, n5: curt }); n++; };
for (let i = 0; i < 34; i++) { const t = TAGS[i % 6]; await por("ex" + String(i).padStart(2, "0"), i, { tipo: "foto", texto: `${TX[i % 5]} ${t.map((q) => "#" + q).join(" ")}`, tags: t, mediaUrl: F[i % 14], mediaTipo: "image", ...(i % 4 === 0 ? { midias: [F[i % 14], F[(i + 3) % 14]] } : {}), ...(i % 5 === 0 ? { local: LAGOA } : i % 7 === 0 ? { local: MERC } : {}) }, 15 + i * 150, (i * 7) % 23); }
for (const [i, t] of ["Alguém indica um bom eletricista no Centro?", "Abrimos vagas para faxina na próxima semana, me chama no chat.", "Cuidado com o golpe do Pix falso que está rodando na cidade."].entries()) await por("exT" + i, i + 1, { tipo: "texto", texto: t }, 40 + i * 300, i + 2);
for (const [i, [q, o, h]] of [["Qual o melhor doce para vender na praia?", ["Brigadeiro", "Beijinho", "Brownie"], 5], ["Vocês preferem feira de sábado ou domingo?", ["Sábado", "Domingo"], 20]].entries()) await por("exE" + i, i + 2, { tipo: "enquete", texto: "", enquete: { pergunta: q, opcoes: o, fimEm: Timestamp.fromMillis(Date.now() + h * 36e5) } }, 60 + i * 90, 3);
for (const [i, [c, t]] of [["doacao", "Doo berço em bom estado"], ["troca", "Troco violão por bicicleta"], ["achados", "Encontrei um chaveiro na Lagoa"], ["pedido", "Preciso de roupas de bebê"]].entries()) await db.doc("comunidade/exC" + i).set({ autorId: U[G[i][0]], nome: G[i][1], categoria: c, titulo: t, descricao: t, status: "disponivel", disponivel: true, uf: "SC", cidade: "Florianópolis", cidadeIbge: 4205407, bairro: "Centro", fotos: i % 2 ? [] : [F[i]], criadoEm: min(90 * i + 9), atualizadoEm: min(90 * i + 9) });
console.log("ok", n, "publicações"); process.exit();
