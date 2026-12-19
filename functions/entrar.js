// Entrar com @usuário ou celular + senha (pedido do dono, 19/12/2026).
// O Firebase só entra com e-mail e senha. Para não entregar o e-mail de ninguém ao navegador, o SERVIDOR descobre a
// conta pelo @ (nicknames/{nick}) ou pelo celular (usuarios.telefone), confere a senha no próprio Firebase
// (accounts:signInWithPassword, a mesma conferência do login normal, com o bloqueio de tentativas dele) e, se bater,
// devolve um token de entrada (createCustomToken). A senha nunca é guardada nem registrada.
//
// Jeitos de abusar e o que segura:
//  - robô testando senhas: até 20 tentativas a cada 10 min por endereço (IP) e 8 erros a cada 15 min por @/celular;
//    o Firebase ainda bloqueia a conta sozinho depois de muitos erros (TOO_MANY_ATTEMPTS_TRY_LATER).
//  - descobrir se um @ ou celular existe: a mesma mensagem e o mesmo tempo mínimo (1,2 s) para "não existe" e
//    "senha errada"; o limite conta igual nos dois casos.
//  - celular de outra pessoa no próprio cadastro: o celular não é conferido no cadastro, então pode haver mais de uma
//    conta com ele; a senha é tentada em no máximo 3 contas e só entra a que tiver a senha certa (pôr o número de
//    alguém não dá acesso a nada).
//  - conta desativada pelo Firebase: avisa como no login por e-mail.
const TEMPO_MIN = 1200;
export const LIMITE_IP = { n: 20, janela: 10 * 60 * 1000 };
export const LIMITE_ID = { n: 8, janela: 15 * 60 * 1000 };
const MAX_CONTAS_FONE = 3;
const REFERER = "https://helpfloripa.com.br/";

import { createHash } from "node:crypto";
import { HttpsError } from "firebase-functions/v2/https";

const erro = (codigo, texto) => new HttpsError(codigo, texto, { hf: true });
const dormir = (ms) => new Promise((r) => setTimeout(r, Math.max(0, ms)));
const hash = (t) => createHash("sha256").update("hf-entrar:" + t).digest("hex").slice(0, 40);
export const INCORRETO = "Usuário, celular ou senha incorretos.";

// "@ana.souza", "ana.souza" → {tipo: "nick", valor}; "(48) 99999-9999", "+55 48 99999 9999" → {tipo: "fone", valor: "48999999999"}.
export function identificar(texto) {
  const t = String(texto || "").trim();
  if (!t || t.length > 60) return null;
  if (/^[\d\s()+\-.]+$/.test(t)) {
    let d = t.replace(/\D/g, "");
    if ((d.length === 12 || d.length === 13) && d.startsWith("55")) d = d.slice(2);
    if (d.length === 11 && d[0] === "0") d = d.slice(1);
    if (d.length === 12 && d[0] === "0") d = d.slice(1);
    return /^[1-9]\d{9,10}$/.test(d) ? { tipo: "fone", valor: d } : null;
  }
  const n = t.replace(/^@/, "").toLowerCase();
  return /^[a-z0-9._]{3,20}$/.test(n) && /[a-z]/.test(n) ? { tipo: "nick", valor: n } : null;
}

// Jeitos em que o celular pode ter sido guardado (cadastro e Editar perfil gravam "(48) 99999-9999"; contas antigas
// podem ter só os números ou o +55). Até 10 (limite do "in").
export function formasDoFone(d) {
  const ddd = d.slice(0, 2), n = d.slice(2);
  const meio = n.length === 9 ? `${n.slice(0, 5)}-${n.slice(5)}` : `${n.slice(0, 4)}-${n.slice(4)}`;
  return [...new Set([`(${ddd}) ${meio}`, d, "55" + d, "+55" + d, `+55 (${ddd}) ${meio}`, `${ddd} ${meio}`, `(${ddd})${meio}`,
    `(${ddd}) ${n}`, `+55 ${ddd} ${meio}`, `${ddd}${meio}`])].slice(0, 10);
}

// Limite com janela: email_limites/{id} {ini, n, expiraEm} (a coleção já tem a limpeza automática pelo expiraEm).
async function contar(db, id, lim, agora, somar) {
  const ref = db.doc(`email_limites/${id}`);
  return db.runTransaction(async (t) => {
    const s = await t.get(ref);
    let ini = Number(s.get?.("ini") || 0), n = Number(s.get?.("n") || 0);
    if (!s.exists || agora - ini > lim.janela) { ini = agora; n = 0; }
    if (n >= lim.n) return { ok: false, espera: Math.ceil((ini + lim.janela - agora) / 60000) };
    if (somar) t.set(ref, { ini, n: n + 1, expiraEm: new Date(ini + lim.janela + 3600000) });
    return { ok: true };
  });
}

// Confere a senha no Firebase. Devolve "ok", "errada", "desativada", "bloqueada", "fechado" ou lança se o serviço falhou.
async function conferirSenha(opc, email, senha) {
  const url = opc.emulador
    ? `http://${opc.emulador}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo`
    : `https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${opc.chave}`;
  const r = await (opc.fetch || fetch)(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Referer: REFERER },
    body: JSON.stringify({ email, password: senha, returnSecureToken: false })
  });
  if (r.ok) return "ok";
  const j = await r.json().catch(() => ({}));
  const m = String(j?.error?.message || "");
  if (/USER_DISABLED/.test(m)) return "desativada";
  if (/TOO_MANY_ATTEMPTS/.test(m)) return "bloqueada";
  if (/OPERATION_NOT_ALLOWED|PASSWORD_LOGIN_DISABLED/.test(m)) return "fechado";
  if (/INVALID_PASSWORD|INVALID_LOGIN_CREDENTIALS|EMAIL_NOT_FOUND|INVALID_EMAIL|MISSING_PASSWORD/.test(m)) return "errada";
  throw new Error("signInWithPassword: " + (m || r.status));
}

async function contasDo(db, id) {
  if (id.tipo === "nick") {
    const s = await db.doc(`nicknames/${id.valor}`).get();
    const uid = s.exists ? s.get("uid") : "";
    return typeof uid === "string" && uid ? [uid] : [];
  }
  const q = await db.collection("usuarios").where("telefone", "in", formasDoFone(id.valor)).limit(MAX_CONTAS_FONE).get();
  return q.docs.map((d) => d.id);
}

export async function acaoEntrar(opc, dados) {
  const { db, auth, ip = "" } = opc;
  const agora = opc.agora ?? Date.now();
  const inicio = Date.now(), minimo = opc.tempoMin ?? TEMPO_MIN;
  const igualar = () => dormir(minimo + Math.random() * 300 - (Date.now() - inicio));
  const senha = typeof dados?.senha === "string" ? dados.senha : "";
  const id = identificar(dados?.id);
  if (!id) throw erro("invalid-argument", "Digite seu e-mail, @usuário ou celular com DDD.");
  if (!senha || senha.length > 200) throw erro("invalid-argument", "Digite a sua senha.");

  const chaveId = `lg_id_${hash(id.tipo + ":" + id.valor)}`;
  const lIp = ip ? await contar(db, `lg_ip_${hash(ip)}`, LIMITE_IP, agora, true) : { ok: true };
  const lId = await contar(db, chaveId, LIMITE_ID, agora, false);
  if (!lIp.ok || !lId.ok) {
    await igualar();
    const min = Math.max(1, (!lIp.ok ? lIp : lId).espera || 1);
    throw erro("resource-exhausted", `Muitas tentativas. Espere ${min} min e tente de novo.`);
  }

  for (const uid of await contasDo(db, id)) {
    let user;
    try { user = await auth.getUser(uid); } catch { continue; }
    if (!user.email) continue;
    const r = await conferirSenha(opc, user.email, senha);
    if (r === "ok") return { token: await auth.createCustomToken(uid) };
    if (r === "desativada") { await igualar(); throw erro("permission-denied", "Esta conta foi desativada. Fale com o suporte."); }
    if (r === "bloqueada") { await igualar(); throw erro("resource-exhausted", "Muitas tentativas nesta conta. Espere alguns minutos ou troque a senha em “Esqueceu a senha?”."); }
    if (r === "fechado") { await igualar(); throw erro("failed-precondition", "Esse tipo de login não está ativo. Fale com o suporte."); }
  }
  await contar(db, chaveId, LIMITE_ID, agora, true);
  await igualar();
  throw erro("unauthenticated", INCORRETO);
}
