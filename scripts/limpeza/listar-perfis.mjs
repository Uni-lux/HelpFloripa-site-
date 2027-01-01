// Lista as contas e o que cada uma tem no ar, para o dono escolher quais perfis de teste apagar. SÓ LÊ: nada é gravado nem apagado.
// No Cloud Shell, depois do git reset e do npm install de functions/: node scripts/limpeza/listar-perfis.mjs
// E-mail sai escondido (jo***@gmail.com). Apagar continua no painel (Apagar conta), que limpa tudo da pessoa.
import { createRequire } from "node:module";
process.env.GOOGLE_CLOUD_QUOTA_PROJECT ||= process.env.PROJETO || "helpfloripa-61e0d"; // o Cloud Shell precisa dizer de qual projeto é a consulta às contas
const req = createRequire(new URL("../../functions/package.json", import.meta.url));
const { initializeApp } = req("firebase-admin/app"), { getFirestore } = req("firebase-admin/firestore"), { getAuth } = req("firebase-admin/auth");
initializeApp({ projectId: process.env.PROJETO || "helpfloripa-61e0d" });
const db = getFirestore(), auth = getAuth();
const limpo = (t, n = 40) => String(t || "").replace(/[\p{Cc}\p{Cf}]/gu, " ").trim().slice(0, n);
const dia = (t) => (t ? new Date(t).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }) : "nunca");
const email = (e) => (e ? e.replace(/^(.{1,2})[^@]*/, "$1***") : "sem e-mail");

const contas = new Map(); let semLogin = false;
try { for (let pg; ;) { const r = await auth.listUsers(1000, pg); r.users.forEach((u) => contas.set(u.uid, u)); if (!(pg = r.pageToken)) break; } } catch (e) { semLogin = true; console.warn("Sem a lista de logins (segue só com os perfis):", e.code || e.message); }
const ler = async (col, ...campos) => (await db.collection(col).select(...campos).get()).docs.map((d) => ({ id: d.id, ...d.data() }));
const [perfis, equipe, negocios, anuncios, comunidade, diario] = await Promise.all([ler("perfis_publicos", "nome", "nickname", "apelido"), ler("admins", "papel"),
  ler("negocios", "donoId", "tipo", "nome"), ler("anuncios", "donoId", "titulo", "categoria", "finalidade", "bairro"), ler("comunidade", "donoId", "titulo"), ler("diario", "autorId")]);
const nomes = new Map(perfis.map((p) => [p.id, p])), daEquipe = new Set(equipe.map((a) => a.id));
const AREA = { servicos: "Freelances", delivery: "Delivery", lojinha: "Shopping", saude: "Saúde", automotivo: "Automotivo" };
const tem = new Map(), posts = new Map(), soma = (uid, t) => tem.set(uid, [...(tem.get(uid) || []), t]);
negocios.forEach((n) => soma(n.donoId, `${AREA[n.tipo] || n.tipo}: ${limpo(n.nome)}`));
anuncios.forEach((a) => soma(a.donoId, `Imóvel: ${limpo(a.titulo) || `sem título (${[a.categoria, a.finalidade, a.bairro].map((x) => limpo(x)).filter(Boolean).join(", ") || "sem dados"})`}`));
comunidade.forEach((c) => soma(c.donoId, `Comunidade: ${limpo(c.titulo)}`));
diario.forEach((d) => posts.set(d.autorId, (posts.get(d.autorId) || 0) + 1));

const todos = new Set([...contas.keys(), ...(semLogin ? nomes.keys() : []), ...tem.keys(), ...posts.keys()]);
const lista = [...todos].sort((a, b) => (tem.get(b)?.length || 0) - (tem.get(a)?.length || 0) || (posts.get(b) || 0) - (posts.get(a) || 0));
console.log(`\n${semLogin ? nomes.size : contas.size} contas · ${negocios.length} negócios · ${anuncios.length} imóveis · ${comunidade.length} da Comunidade · ${diario.length} publicações\n`);
lista.forEach((uid, i) => {
  const u = contas.get(uid), p = nomes.get(uid) || {}, arroba = p.nickname || p.apelido;
  console.log(`${i + 1}. ${limpo(p.nome || u?.displayName) || "sem nome"}${arroba ? " @" + limpo(arroba) : ""}${daEquipe.has(uid) ? "  [EQUIPE: não apagar]" : ""}${u || semLogin ? "" : "  [conta já não existe, sobrou o cadastro]"}`);
  if (u) console.log(`   ${email(u.email)} · criada em ${dia(u.metadata.creationTime)} · última entrada ${dia(u.metadata.lastSignInTime)}`);
  (tem.get(uid) || []).forEach((t) => console.log("   - " + t));
  if (posts.get(uid)) console.log(`   - ${posts.get(uid)} publicação(ões) no Diário`);
});
console.log("\nNada foi apagado nem mudado.");
