// Social privado de verdade (09/12/2026).
// Cada vínculo aceito leva "publico": true só se nenhum dos dois escolheu "Ninguém" para o social
// (perfis_publicos.socialVisibilidade == "ocultar"). As regras só deixam quem é de fora ler os públicos,
// então quem vê o social de outra pessoa precisa filtrar por where("publico", "==", true).
// No duo, quem oculta o social mas deixa a rosinha no perfil (duoCapa != "ocultar") continua mostrando o duo.
// Qualquer um dos dois acerta o campo: este arquivo roda 1× por sessão e sempre que a privacidade muda.
import {
  collection, query, where, limit, getDocs, getDoc, doc, updateDoc, documentId, getCountFromServer
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

// Seguidores/Amigos de verdade (13/12/2026): socialVisibilidade vale para a lista da própria pessoa, conferido nas
// regras. Quem é de fora busca por de == uid e para == uid (a regra precisa saber de quem é a lista; com
// array-contains ela recusa). Lista fechada para quem está vendo = as duas buscas recusadas = { fechado: true }.
export const TIPOS_DUO = ["duo", "namoro", "casamento"];

function buscasDe(db, uid, extra) {
  return ["de", "para"].map((campo) => query(collection(db, "vinculos"), where(campo, "==", uid), where("status", "==", "aceito"), where("publico", "==", true), ...extra));
}

// Vínculos aceitos e públicos de uid que quem está vendo pode ler. extra = filtros a mais (ex.: tipoDe do duo).
export async function vinculosVisiveis(db, uid, { extra = [], max = 60 } = {}) {
  const r = await Promise.allSettled(buscasDe(db, uid, extra).map((q) => getDocs(query(q, limit(max)))));
  const ok = r.filter((x) => x.status === "fulfilled");
  if (!ok.length) {
    const e = r[0].reason;
    if (e?.code === "permission-denied") return { fechado: true, lista: [] };
    throw e;
  }
  const mapa = new Map();
  ok.forEach((x) => x.value.docs.forEach((d) => mapa.set(d.id, { id: d.id, ...d.data() })));
  return { fechado: false, lista: [...mapa.values()] };
}

// Duo/namoro/casamento de uid (segue a rosinha, não a privacidade do social). Uma busca por lado e por tipo
// (a regra só abre o duo com tipoDe igual na busca).
export async function duoVisivel(db, uid) {
  const r = await Promise.allSettled(TIPOS_DUO.map((t) => vinculosVisiveis(db, uid, { extra: [where("tipoDe", "==", t)], max: 2 })));
  for (const x of r) if (x.status === "fulfilled" && x.value.lista.length) return x.value.lista[0];
  return null;
}

// Quantas conexões públicas uid tem (null se a lista é fechada para quem está vendo).
export async function contarVisiveis(db, uid) {
  try {
    const [a, b] = await Promise.all(buscasDe(db, uid, []).map((q) => getCountFromServer(q)));
    return a.data().count + b.data().count;
  } catch { return null; }
}

// Quem está vendo (eu) passa pela escolha de "dono" (perfis_publicos)? rel = { euSigo, meSegue }.
export function podeVerConexoes(dono, rel) {
  const vis = dono?.socialVisibilidade || "todos";
  if (vis === "todos") return true;
  if (vis === "seguidores") return !!rel?.euSigo;
  if (vis === "amigos") return !!(rel?.euSigo && rel?.meSegue);
  return false;
}

export function escondeSocial(perfil, duo) {
  return (perfil?.socialVisibilidade || "todos") === "ocultar" && (!duo || (perfil?.duoCapa || "gaveta") === "ocultar");
}

export function vinculoPublico(v, perfis) {
  const duo = TIPOS_DUO.includes(v.tipoDe);
  return !(v.participantes || []).some((u) => escondeSocial(perfis.get(u), duo));
}

async function lerPerfis(db, ids) {
  const mapa = new Map();
  for (let i = 0; i < ids.length; i += 30) {
    const lote = ids.slice(i, i + 30);
    const s = await getDocs(query(collection(db, "perfis_publicos"), where(documentId(), "in", lote)));
    s.docs.forEach((d) => mapa.set(d.id, d.data()));
  }
  return mapa;
}

// Acerta o "publico" dos vínculos aceitos de uid. meuPerfil = valores que acabaram de ser gravados (opcional).
// Devolve quantos mudaram, ou null se as regras do ar ainda não conhecem o campo.
export async function sincronizarSocial(db, uid, meuPerfil = null) {
  if (!db || !uid) return 0;
  const s = await getDocs(query(collection(db, "vinculos"), where("participantes", "array-contains", uid), where("status", "==", "aceito"), limit(100)));
  if (!s.size) return 0;
  const vins = s.docs.map((d) => ({ id: d.id, ...d.data() }));
  const ids = [...new Set(vins.flatMap((v) => v.participantes || []))];
  const perfis = await lerPerfis(db, ids);
  if (meuPerfil) perfis.set(uid, { ...(perfis.get(uid) || {}), ...meuPerfil });
  let mudou = 0;
  for (const v of vins) {
    const quer = vinculoPublico(v, perfis);
    if (v.publico === quer) continue;
    try { await updateDoc(doc(db, "vinculos", v.id), { publico: quer }); mudou++; }
    catch (e) { if (e?.code === "permission-denied") return null; }
  }
  return mudou;
}

// Um vínculo só (logo depois de aceitar o pedido).
export async function acertarVinculo(db, id) {
  try {
    const d = await getDoc(doc(db, "vinculos", id));
    if (!d.exists() || d.data().status !== "aceito") return;
    const v = d.data();
    const perfis = await lerPerfis(db, v.participantes || []);
    const quer = vinculoPublico(v, perfis);
    if (v.publico !== quer) await updateDoc(d.ref, { publico: quer });
  } catch { /* regras antigas: fica sem o campo */ }
}

// 1× por sessão (rede.js).
export function sincronizarNaSessao(db, uid) {
  const chave = "hf-social-sinc-" + uid;
  try { if (sessionStorage.getItem(chave)) return; sessionStorage.setItem(chave, "1"); } catch { /* sem sessionStorage */ }
  sincronizarSocial(db, uid).catch(() => {});
}
