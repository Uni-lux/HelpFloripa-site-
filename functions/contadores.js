// Contadores feitos pelo SERVIDOR (09/12/2026): antes o aparelho de quem dava a nota/votava/visitava subia o número
// na mesma gravação e as regras conferiam a conta (grandes e caras). Agora o aparelho grava só a nota, o voto ou a
// visita (com srv: true) e estas funções (gatilhos do Firestore, index.js) atualizam:
//   diario_notas/{postId} {total, soma, n1..n5}     ← curtidas/{postId}_{uid}
//   enquete_contas/{alvo}_{fatia} {n0..n3}          ← enquete_votos/{alvo}_{uid} e enquete_anon/{alvo}_{uid}
//   neg_stats/{negocio}_{dia} {v, o, h, a, it}      ← neg_visitas/{negocio}_{uid}_{dia}
//   comentario_contas/{comentarioId} {n0..n3}      ← comentario_votos/{comentarioId}_{uid} (13/12/2026: os votos
//                                                    passaram a ser lidos só por quem votou e pelo autor do comentário)
// Só conta o que tem srv: true (antes ou depois): o que o aparelho antigo gravou já foi contado por ele (versão com as
// regras de antes). Cada evento conta UMA vez: servidor_eventos/{id do evento} é criado na mesma transação (o Firebase
// pode entregar o mesmo evento duas vezes). Esses registros têm expiraEm (a política de TTL do console apaga).
import { FieldValue, Timestamp } from "firebase-admin/firestore";

export const FATIAS = 10;
const DIAS_EVENTO = 7;

// Fatia do voto: a que o aparelho mandou (0–9) ou uma fixa pela pessoa (assim apagar o voto acha o mesmo pedaço).
export function fatiaDo(v) {
  if (Number.isInteger(v?.fatia) && v.fatia >= 0 && v.fatia < FATIAS) return v.fatia;
  let h = 0;
  for (const c of String(v?.uid || "")) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % FATIAS;
}

const notaDe = (d) => { const n = Number(d?.nota); return Number.isInteger(n) && n >= 1 && n <= 5 ? n : 0; };

// Quanto muda o resumo das estrelas (null = nada a fazer).
export function deltaNotas(antes, depois) {
  const conta = (antes?.srv === true) || (depois?.srv === true);
  if (!conta) return null;
  const a = notaDe(antes), d = notaDe(depois);
  if (a === d) return null;
  const m = { total: (d ? 1 : 0) - (a ? 1 : 0), soma: d - a };
  if (a) m["n" + a] = (m["n" + a] || 0) - 1;
  if (d) m["n" + d] = (m["n" + d] || 0) + 1;
  return { postId: (depois || antes).postId, mudar: m };
}

// Voto: só nasce (+1) ou sai pela limpeza de contas (−1). Não se troca.
export function deltaVoto(antes, depois) {
  const v = depois || antes;
  if (!v || v.srv !== true || !v.alvo || !Number.isInteger(v.opcao) || v.opcao < 0 || v.opcao > 3) return null;
  if (antes && depois) return null;
  return { id: `${v.alvo}_${fatiaDo(v)}`, chave: "n" + v.opcao, mais: depois ? 1 : -1 };
}

// Voto na enquete de um comentário: nasce (+1) ou sai (−1; limpeza de contas/moderação).
export function deltaVotoComentario(antes, depois) {
  const v = depois || antes;
  if (!v || v.srv !== true || typeof v.comentarioId !== "string" || !/^[A-Za-z0-9]{1,40}$/.test(v.comentarioId)) return null;
  if (!Number.isInteger(v.opcao) || v.opcao < 0 || v.opcao > 3 || (antes && depois)) return null;
  return { id: v.comentarioId, chave: "n" + v.opcao, mais: depois ? 1 : -1 };
}

const ORIGENS = ["vitrine", "busca", "explorar", "inicio", "perfil", "link", "flash", "mensagens", "outro"];
const ACOES = ["whats", "mensagem", "orcamento", "pedido", "rota", "site", "instagram", "compartilhar", "cupom", "avaliar"];
const ITEM = /^(p_[a-z0-9_]{1,30}|an_[A-Za-z0-9]{1,30})$/;

// Visita: nova (+v, origem, hora) e ações/itens que entraram agora (cada um uma vez por pessoa no dia).
export function deltaVisita(antes, depois) {
  if (!depois || depois.srv !== true) return null;
  const m = {};
  if (!antes) {
    m.v = 1;
    m["o." + (ORIGENS.includes(depois.origem) ? depois.origem : "outro")] = 1;
    const h = Number(depois.hora);
    if (Number.isInteger(h) && h >= 0 && h < 24) m["h." + h] = 1;
  }
  const novos = (campo, ok) => {
    const ja = new Set(antes?.[campo] || []);
    return [...new Set(depois[campo] || [])].filter((x) => ok(x) && !ja.has(x));
  };
  novos("acoes", (x) => ACOES.includes(x)).forEach((x) => { m["a." + x] = 1; });
  novos("itens", (x) => typeof x === "string" && ITEM.test(x)).forEach((x) => { m["it." + x] = 1; });
  return Object.keys(m).length ? { mudar: m } : null;
}

// Marca o evento e aplica na mesma transação. Devolve false se o evento já tinha sido contado.
async function umaVez(db, eventoId, fn) {
  const marca = db.doc(`servidor_eventos/${eventoId}`);
  return db.runTransaction(async (tx) => {
    if ((await tx.get(marca)).exists) return false;
    await fn(tx);
    tx.create(marca, { em: FieldValue.serverTimestamp(), expiraEm: Timestamp.fromMillis(Date.now() + DIAS_EVENTO * 864e5) });
    return true;
  });
}
const inc = (m) => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, FieldValue.increment(v)]));

export async function contarNota(db, eventoId, antes, depois) {
  const d = deltaNotas(antes, depois);
  if (!d?.postId) return false;
  // Nota tirada de publicação que já não existe: não recria o resumo.
  if (!depois && !(await db.doc(`diario/${d.postId}`).get()).exists) return false;
  return umaVez(db, eventoId, async (tx) => { tx.set(db.doc(`diario_notas/${d.postId}`), inc(d.mudar), { merge: true }); });
}

export async function contarVoto(db, eventoId, antes, depois) {
  const d = deltaVoto(antes, depois);
  if (!d) return false;
  return umaVez(db, eventoId, async (tx) => { tx.set(db.doc(`enquete_contas/${d.id}`), { [d.chave]: FieldValue.increment(d.mais) }, { merge: true }); });
}

export async function contarVotoComentario(db, eventoId, antes, depois) {
  const d = deltaVotoComentario(antes, depois);
  if (!d) return false;
  return umaVez(db, eventoId, async (tx) => { tx.set(db.doc(`comentario_contas/${d.id}`), { [d.chave]: FieldValue.increment(d.mais) }, { merge: true }); });
}

export async function contarVisita(db, eventoId, antes, depois) {
  const d = deltaVisita(antes, depois);
  if (!d) return false;
  const { negocioId, dia } = depois;
  if (typeof negocioId !== "string" || !/^[0-9]{8}$/.test(String(dia))) return false;
  const neg = await db.doc(`negocios/${negocioId}`).get();
  if (!neg.exists) return false;
  const donoId = neg.data().donoId;
  if (!donoId || donoId === depois.uid) return false; // o dono não conta como visita
  const ref = db.doc(`neg_stats/${negocioId}_${dia}`);
  return umaVez(db, eventoId, async (tx) => {
    const s = await tx.get(ref);
    // update com caminhos (o.vitrine, a.whats...) sobe só aquela chave do mapa; o primeiro do dia cria a base.
    if (!s.exists) tx.set(ref, { negocioId, donoId, dia: String(dia), v: 0, o: {}, h: {}, a: {}, it: {} });
    tx.update(ref, inc(d.mudar));
  });
}

// Recalcular o resumo das estrelas de todas as publicações a partir das notas (painel, moderação).
export async function recalcularEstrelas(db) {
  const por = new Map();
  let ultimo = null, lidas = 0;
  for (;;) {
    let q = db.collection("curtidas").orderBy("__name__").limit(1000);
    if (ultimo) q = q.startAfter(ultimo);
    const s = await q.get();
    for (const c of s.docs) {
      const x = c.data(), n = notaDe(x);
      if (!x.postId || !n) continue;
      const r = por.get(x.postId) || { total: 0, soma: 0, n1: 0, n2: 0, n3: 0, n4: 0, n5: 0 };
      r.total++; r.soma += n; r["n" + n]++;
      por.set(x.postId, r);
    }
    lidas += s.size;
    if (s.size < 1000) break;
    ultimo = s.docs[s.docs.length - 1];
  }
  const ids = [...por.keys()];
  for (let i = 0; i < ids.length; i += 400) {
    const lote = db.batch();
    ids.slice(i, i + 400).forEach((id) => lote.set(db.doc(`diario_notas/${id}`), por.get(id)));
    await lote.commit();
  }
  return { publicacoes: ids.length, notas: lidas };
}

// Recontar as enquetes dos comentários a partir dos votos (painel, junto com "Recalcular estrelas"). Também completa
// os votos antigos: põe autorId (para o autor do comentário conseguir ler) e srv (para a limpeza descontar depois).
export async function recalcularVotosComentarios(db) {
  const por = new Map(), autores = new Map(), completar = [];
  let ultimo = null, lidos = 0;
  for (;;) {
    let q = db.collection("comentario_votos").orderBy("__name__").limit(1000);
    if (ultimo) q = q.startAfter(ultimo);
    const s = await q.get();
    for (const c of s.docs) {
      const x = c.data();
      if (typeof x.comentarioId !== "string" || !Number.isInteger(x.opcao) || x.opcao < 0 || x.opcao > 3) continue;
      const r = por.get(x.comentarioId) || { n0: 0, n1: 0, n2: 0, n3: 0 };
      r["n" + x.opcao]++;
      por.set(x.comentarioId, r);
      if (!x.autorId || x.srv !== true) completar.push(c);
    }
    lidos += s.size;
    if (s.size < 1000) break;
    ultimo = s.docs[s.docs.length - 1];
  }
  for (const c of completar) {
    const id = c.get("comentarioId");
    if (!autores.has(id)) autores.set(id, (await db.doc(`comentarios/${id}`).get()).get("autorId") || "");
  }
  const gravar = [
    ...[...por.keys()].map((id) => [db.doc(`comentario_contas/${id}`), por.get(id)]),
    ...completar.filter((c) => autores.get(c.get("comentarioId"))).map((c) => [c.ref, { autorId: autores.get(c.get("comentarioId")), srv: true }, true]),
  ];
  for (let i = 0; i < gravar.length; i += 400) {
    const lote = db.batch();
    // Completar o voto (merge) não dispara contagem: o gatilho só conta voto que nasce ou sai.
    gravar.slice(i, i + 400).forEach(([ref, dados, junta]) => lote.set(ref, dados, junta ? { merge: true } : {}));
    await lote.commit();
  }
  return { enquetes: por.size, votos: lidos };
}
