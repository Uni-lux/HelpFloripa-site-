// =====================================================
// Agendadas e escondidos na HORA CERTA (13/12/2026, item 3 da lista de regras pendentes).
// Antes, sem servidor: a publicação agendada só entrava no Diário quando o autor abria o site depois da hora, e o que
// uma suspensão ou uma desativação com data escondeu só voltava quando a pessoa entrava depois da data.
// Agora uma função agendada (a cada 5 min) faz as duas coisas:
//  1) Agendadas vencidas: o servidor entra COMO O AUTOR (token feito aqui, signInWithCustomToken) e publica com a MESMA
//     lógica do site (agendadas.js publicarAgendada, com o limite diário de ritmo.js). Assim a publicação passa por todas
//     as regras do Diário de sempre — o conteúdo das agendadas não é conferido quando é guardado, então publicar com o
//     acesso de administrador deixaria passar uma agendada adulterada. Autor suspenso, banido ou com a conta desativada:
//     fica para depois. Recusada pelas regras: tenta até 5 vezes (servidor_agendadas/{id}) e depois deixa para o aparelho.
//  2) Guardados vencidos (motivo sancao ou conta, `ate` no passado): devolve exatamente como era (moderacao.js devolver).
//     Suspensão que acabou mas a pessoa desativou a conta: continua escondido, agora com o motivo da conta. Desativação
//     com data que passou: devolve, tira a desativação da conta e o "desativada" do perfil público. Sanção renovada ou
//     conta desativada de novo: só acerta a data. Exclusão pedida (30 dias): não mexe.
//  3) Pedidos de Help com mais de 3 horas ainda abertos: viram "expirado" (help.js expirarSos).
// =====================================================
import { getAuth as authAdmin } from "firebase-admin/auth";
import { FieldValue, Timestamp as TsAdmin } from "firebase-admin/firestore";
import { initializeApp, deleteApp } from "firebase/app";
import { getAuth, signInWithCustomToken, connectAuthEmulator, inMemoryPersistence, setPersistence } from "firebase/auth";
import * as F from "firebase/firestore";
import { publicarAgendada } from "./agendadas.js";
import { devolver } from "./moderacao.js";
import { expirarSos } from "./help.js";

const EMULADOR = process.env.FUNCTIONS_EMULATOR === "true";
// Configuração pública do site (a mesma do firebase.js).
const CONFIG = EMULADOR
  ? { apiKey: "demo", projectId: process.env.GCLOUD_PROJECT || "demo-hf" }
  : { apiKey: "AIzaSyBbRxwW0RdSNxRtdC6vKt3Ql66Y1lyVvO8", authDomain: "helpfloripa-61e0d.firebaseapp.com", projectId: "helpfloripa-61e0d" };
export const LOTE_AGENDADAS = 100, LOTE_GUARDADOS = 300, TENTATIVAS = 5;
const ms = (t) => (t?.toMillis ? t.toMillis() : typeof t === "number" ? t : t instanceof Date ? t.getTime() : 0);

// A chave do site pode estar limitada ao domínio: as chamadas de login daqui vão com o endereço do site.
if (!globalThis.__hfFetchSite && typeof globalThis.fetch === "function") {
  const original = globalThis.fetch;
  globalThis.fetch = (url, op = {}) => {
    if (/identitytoolkit|securetoken/.test(String(url?.url || url))) {
      const h = new Headers(op.headers || {});
      if (!h.has("Referer")) h.set("Referer", "https://helpfloripa.com.br/");
      op = { ...op, headers: h };
    }
    return original(url, op);
  };
  globalThis.__hfFetchSite = true;
}

// Firestore "do navegador" entrando como a pessoa: tudo passa pelas regras, como no aparelho dela.
async function comoAutor(uid, fn) {
  const app = initializeApp(CONFIG, `hc-${uid}-${Date.now()}`);
  try {
    const auth = getAuth(app);
    if (EMULADOR && process.env.FIREBASE_AUTH_EMULATOR_HOST) connectAuthEmulator(auth, `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}`, { disableWarnings: true });
    await setPersistence(auth, inMemoryPersistence).catch(() => {});
    const db = F.getFirestore(app);
    if (EMULADOR && process.env.FIRESTORE_EMULATOR_HOST) {
      const [h, p] = process.env.FIRESTORE_EMULATOR_HOST.split(":");
      F.connectFirestoreEmulator(db, h, Number(p));
    }
    const token = await authAdmin().createCustomToken(uid);
    await signInWithCustomToken(auth, token);
    const fb = { ...F, db };
    return await fn(fb);
  } finally {
    await deleteApp(app).catch(() => {});
  }
}

// Conta liberada para publicar agora? (sanção, conta desativada ou exclusão pedida: fica para depois)
function contaLivre(u, s, agora) {
  if (s && (s.tipo === "banimento" || ms(s.ate) > agora)) return false;
  if (u?.exclusao) return false;
  if (u?.desativacao && (!u.desativacao.ate || ms(u.desativacao.ate) > agora)) return false;
  return true;
}

async function agendadasVencidas(db, agora) {
  const s = await db.collection("agendadas").where("quando", "<=", TsAdmin.fromMillis(agora)).orderBy("quando").limit(LOTE_AGENDADAS).get();
  const porAutor = new Map();
  s.docs.forEach((d) => { const a = d.get("autorId"); if (a) porAutor.set(a, [...(porAutor.get(a) || []), d.id]); });
  let publicadas = 0, adiadas = 0, erros = 0;
  for (const [uid, ids] of porAutor) {
    const [u, sc] = await Promise.all([db.doc(`usuarios/${uid}`).get(), db.doc(`sancoes/${uid}`).get()]);
    if (!contaLivre(u.data(), sc.data(), agora)) { adiadas += ids.length; continue; }
    // Tentativas que já falharam (recusa das regras): depois de 5, fica para o aparelho do autor.
    const tent = await Promise.all(ids.map((id) => db.doc(`servidor_agendadas/${id}`).get()));
    const fila = ids.filter((id, i) => (tent[i].get("n") || 0) < TENTATIVAS);
    if (!fila.length) continue;
    const perfil = (await db.doc(`perfis_publicos/${uid}`).get()).data() || {};
    try {
      await comoAutor(uid, async (fb) => {
        for (const id of fila) {
          try {
            if (await publicarAgendada(fb, uid, id, { perfil: { nome: perfil.nome, fotoPerfil: perfil.fotoPerfil } })) publicadas++;
            await db.doc(`servidor_agendadas/${id}`).delete().catch(() => {});
          } catch (e) {
            // Limite diário: espera a próxima rodada sem contar tentativa.
            if (e?.code === "limite-diario") { adiadas++; continue; }
            erros++;
            await db.doc(`servidor_agendadas/${id}`).set({ autorId: uid, n: FieldValue.increment(1), erro: String(e?.code || e?.message || e).slice(0, 200), em: FieldValue.serverTimestamp() }, { merge: true });
          }
        }
      });
    } catch (e) {
      erros += fila.length;
      console.error("hora-certa: não entrou como o autor", uid, e?.code || e?.message || e);
    }
  }
  return { publicadas, adiadas, erros };
}

async function guardadosVencidos(db, agora) {
  const s = await db.collection("guardados").where("motivo", "in", ["sancao", "conta"]).where("ate", "<=", TsAdmin.fromMillis(agora)).limit(LOTE_GUARDADOS).get();
  const porDono = new Map();
  s.docs.forEach((g) => { const d = g.get("dono"); if (d) porDono.set(d, [...(porDono.get(d) || []), g]); });
  let devolvidos = 0, acertados = 0;
  for (const [uid, lista] of porDono) {
    const [us, sc] = await Promise.all([db.doc(`usuarios/${uid}`).get(), db.doc(`sancoes/${uid}`).get()]);
    const u = us.data() || {}, sa = sc.data();
    const sancaoAtiva = !!sa && (sa.tipo === "banimento" || ms(sa.ate) > agora);
    const desatAte = u.desativacao ? (u.desativacao.ate ? ms(u.desativacao.ate) : Infinity) : 0;
    const desativada = desatAte > agora;
    if (u.exclusao) {
      // Exclusão pedida: fica escondido sem data (a limpeza da conta cuida do resto).
      for (const g of lista) { await g.ref.update({ ate: null }); acertados++; }
      continue;
    }
    for (const g of lista) {
      const col = g.get("colecao"), id = g.get("docId");
      if (sancaoAtiva) {
        // Suspensão renovada/banimento: continua escondido pela sanção, com a data de agora.
        await g.ref.update({ motivo: "sancao", porEquipe: true, ate: sa.tipo === "banimento" ? null : sa.ate });
        acertados++;
      } else if (desativada) {
        // A própria pessoa desativou a conta: continua escondido, com o motivo e a data da conta.
        await g.ref.update({ motivo: "conta", porEquipe: false, ate: Number.isFinite(desatAte) ? TsAdmin.fromMillis(desatAte) : null });
        await db.doc(`${col}/${id}`).update({ ocultoPelaEquipe: false }).catch(() => {});
        acertados++;
      } else {
        try { await devolver(db, col, id); devolvidos++; } catch (e) { console.warn("hora-certa: não devolveu", g.id, e?.message || e); }
      }
    }
    if (!sancaoAtiva && !desativada) {
      // Conta livre de novo: tira a desativação vencida e o "desativada" do perfil público (o online volta sozinho).
      if (u.desativacao) await us.ref.update({ desativacao: FieldValue.delete() }).catch(() => {});
      await db.doc(`perfis_publicos/${uid}`).update({ desativadaAte: null }).catch(() => {});
    }
  }
  return { devolvidos, acertados };
}

export async function rodadaHoraCerta(db, agora = Date.now()) {
  // Uma parte não segura a outra (ex.: sem o índice de guardados, as agendadas continuam saindo).
  const falhou = (parte) => (e) => { console.error(`hora-certa: ${parte}`, e?.code || e?.message || e); return { [`falha_${parte}`]: String(e?.message || e).slice(0, 200) }; };
  const [a, g, h] = await Promise.all([agendadasVencidas(db, agora).catch(falhou("agendadas")), guardadosVencidos(db, agora).catch(falhou("guardados")), expirarSos(db, agora).catch(falhou("help"))]);
  return { ...a, ...g, ...h };
}
