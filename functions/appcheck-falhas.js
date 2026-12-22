// =====================================================
// Falhas do App Check (função "appCheckFalha"): o aparelho que NÃO conseguiu a prova do site avisa aqui (uma vez por
// sessão), para a equipe ver no painel quantas pessoas de verdade ficariam de fora antes de ligar o "Exigir".
// Esta função NUNCA exige a prova (senão quem falhou não conseguiria avisar).
// Contagem por dia de Brasília em servidor_appcheck/{AAAA-MM-DD} (regras: ninguém lê nem grava pelo site).
//   anotar {motivo, pagina, app}  → qualquer pessoa (com ou sem conta)
//   ver                           → só donos e moderação: últimos 14 dias
// Números aproximados: alguém mal-intencionado pode chamar a função à toa (só sobe um contador, com limite de chaves, por
// endereço e por dia).
// =====================================================
import { HttpsError } from "firebase-functions/v2/https";

const CHAVE_OK = /^[a-z0-9-]{1,40}$/;
const MAX_CHAVES = 40; // por mapa (motivos, páginas): o resto vira "outros"
const DIA = 86400000;

export function diaBrasilia(ms = Date.now()) {
  return new Date(ms - 3 * 3600000).toISOString().slice(0, 10);
}
export function limparChave(v, padrao = "outro") {
  const s = String(v ?? "").toLowerCase().replace(/^appcheck\//, "").replace(/\.html$/, "").replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
  return CHAVE_OK.test(s) ? s : padrao;
}

// Limites (22/12/2026): a função é aberta de propósito, então cada endereço anota até 20 falhas a cada 10 min (por cópia da função, no máximo 2) e o dia
// tem um teto. A conta por endereço fica na memória do servidor (no máximo 2 cópias, maxInstances), sem gastar gravação.
// Passou do limite: responde "ok" sem gravar nada.
export const POR_ENDERECO = 20, JANELA_MS = 10 * 60e3, TETO_DIA = 3000, MAX_ENDERECOS = 5000;
const vistos = new Map(); // endereço -> { ini, n }
let cheio = ""; // dia que já chegou no teto
export function podeAnotar(ip, agora = Date.now()) {
  const k = String(ip || "sem-endereco").slice(0, 60);
  let v = vistos.get(k);
  if (!v || agora - v.ini >= JANELA_MS) {
    if (!v && vistos.size >= MAX_ENDERECOS) {
      for (const [x, y] of vistos) if (agora - y.ini >= JANELA_MS) vistos.delete(x);
      if (vistos.size >= MAX_ENDERECOS) return false; // ataque de muitos endereços: para de anotar até a janela passar
    }
    v = { ini: agora, n: 0 }; vistos.set(k, v);
  }
  return ++v.n <= POR_ENDERECO;
}

export async function anotarFalha(db, FieldValue, auth, data, ip = "") {
  if (cheio === diaBrasilia() || !podeAnotar(ip)) return { ok: true };
  const motivo = limparChave(data?.motivo);
  const pagina = limparChave(data?.pagina, "inicio");
  const dia = diaBrasilia();
  const ref = db.doc(`servidor_appcheck/${dia}`);
  await db.runTransaction(async (tx) => {
    const d = (await tx.get(ref)).data() || {};
    if ((d.total || 0) >= TETO_DIA) { cheio = dia; return; }
    const chave = (mapa, k) => (mapa && (k in mapa || Object.keys(mapa).length < MAX_CHAVES) ? k : "outros");
    tx.set(ref, {
      dia,
      total: FieldValue.increment(1),
      [auth ? "comConta" : "semConta"]: FieldValue.increment(1),
      ...(data?.app === true ? { app: FieldValue.increment(1) } : {}),
      motivos: { [chave(d.motivos || {}, motivo)]: FieldValue.increment(1) },
      paginas: { [chave(d.paginas || {}, pagina)]: FieldValue.increment(1) },
      atualizadoEm: FieldValue.serverTimestamp(),
    }, { merge: true });
  });
  return { ok: true };
}

export async function verFalhas(db, auth) {
  if (!auth) throw new HttpsError("unauthenticated", "Entre na sua conta.");
  const a = await db.doc(`admins/${auth.uid}`).get();
  if (!["dono", "moderacao"].includes(a.exists ? a.get("papel") : null)) throw new HttpsError("permission-denied", "Só a moderação e os donos do site veem isso.");
  const ids = Array.from({ length: 14 }, (_, i) => diaBrasilia(Date.now() - i * DIA));
  const docs = await db.getAll(...ids.map((id) => db.doc(`servidor_appcheck/${id}`)));
  return {
    dias: docs.map((s, i) => {
      const d = s.exists ? s.data() : {};
      return { dia: ids[i], total: d.total || 0, comConta: d.comConta || 0, semConta: d.semConta || 0, app: d.app || 0, motivos: d.motivos || {}, paginas: d.paginas || {} };
    }),
  };
}
