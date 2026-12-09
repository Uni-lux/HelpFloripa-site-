// Social privado de verdade (09/12/2026).
// Cada vínculo aceito leva "publico": true só se nenhum dos dois escolheu "Ninguém" para o social
// (perfis_publicos.socialVisibilidade == "ocultar"). As regras só deixam quem é de fora ler os públicos,
// então quem vê o social de outra pessoa precisa filtrar por where("publico", "==", true).
// No duo, quem oculta o social mas deixa a rosinha no perfil (duoCapa != "ocultar") continua mostrando o duo.
// Qualquer um dos dois acerta o campo: este arquivo roda 1× por sessão e sempre que a privacidade muda.
import {
  collection, query, where, limit, getDocs, getDoc, doc, updateDoc, documentId
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";

export function escondeSocial(perfil, duo) {
  return (perfil?.socialVisibilidade || "todos") === "ocultar" && (!duo || (perfil?.duoCapa || "gaveta") === "ocultar");
}

export function vinculoPublico(v, perfis) {
  const duo = v.tipoDe === "duo";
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
