// =====================================================
// Contas apagadas pela metade (28/12/2026). Apagar uma conta direto no banco (ou só o login, em Authentication) deixa o
// resto para trás: o perfil público continua aparecendo e o @ fica ocupado. Função apagarConta:
//   { acao: "sobras" }                    lista o que sobrou
//   { acao: "limparSobras", uids, nicks } apaga essas sobras (cada uma é conferida DE NOVO na hora)
// Tipos: "sobra"  = o login não existe mais (ninguém consegue entrar nela);
//        "semCadastro" = o login existe, mas o cadastro (usuarios/{uid}) foi apagado;
//        "nick"   = a conta está inteira, mas um @ antigo ficou preso a ela.
// =====================================================
const DIA = 864e5;
export const UID_OK = /^[A-Za-z0-9_-]{1,128}$/;
// Conta recém-criada pode estar no meio do cadastro (o login nasce antes dos dados).
const NOVA = DIA;
const DONOS = [["negocios", "donoId"], ["anuncios", "donoId"], ["comunidade", "donoId"], ["diario", "autorId"]];

const usando = (nick, perfil, conta) => [perfil?.nickname, conta?.nickname].some((n) => String(n || "").toLowerCase() === String(nick).toLowerCase());

async function todosLogins(auth) {
  const m = new Map(); let pag;
  do { const r = await auth.listUsers(1000, pag); r.users.forEach((u) => m.set(u.uid, u)); pag = r.pageToken; } while (pag);
  return m;
}

export async function listarSobras({ db, auth }) {
  const ler = (c, ...campos) => db.collection(c).select(...campos).get().then((s) => s.docs);
  const [nicks, perfis, contas, equipe, ...donos] = await Promise.all([ler("nicknames", "uid"), ler("perfis_publicos", "nome", "nickname"),
    ler("usuarios", "nome", "nickname", "email"), ler("admins"), ...DONOS.map(([c, campo]) => ler(c, campo).then((l) => l.map((d) => d.get(campo))))]);
  // Os logins por último: quem se cadastrou durante a leitura já aparece aqui.
  const logins = await todosLogins(auth);
  const perfil = new Map(perfis.map((d) => [d.id, d.data()])), conta = new Map(contas.map((d) => [d.id, d.data()])), daEquipe = new Set(equipe.map((d) => d.id));
  const arrobas = new Map(); nicks.forEach((d) => { const u = d.get("uid"); if (u) arrobas.set(u, [...(arrobas.get(u) || []), d.id]); });
  const lista = [], presos = [];
  for (const uid of new Set([...arrobas.keys(), ...perfil.keys(), ...conta.keys(), ...logins.keys(), ...donos.flat()])) {
    if (!uid || !UID_OK.test(uid) || daEquipe.has(uid)) continue;
    const l = logins.get(uid), p = perfil.get(uid), c = conta.get(uid);
    if (l && c) { for (const n of arrobas.get(uid) || []) if ((p || c).nickname && !usando(n, p, c)) presos.push({ nick: n, uid, nome: p?.nome || c.nome || "" }); continue; }
    if (l && Date.now() - Date.parse(l.metadata.creationTime) < NOVA) continue;
    lista.push({ uid, tipo: l ? "semCadastro" : "sobra", nome: p?.nome || c?.nome || "", email: c?.email || l?.email || "", nicks: arrobas.get(uid) || [], perfil: !!p });
  }
  return { contas: lista, presos };
}

// A conta ainda é uma sobra agora? Devolve o que ficou no lugar do nome, ou null (conta inteira, nova ou da equipe: não mexe).
async function aindaSobra({ db, auth }, uid) {
  if ((await db.doc(`admins/${uid}`).get()).exists) return null;
  const [c, p] = await Promise.all([db.doc(`usuarios/${uid}`).get(), db.doc(`perfis_publicos/${uid}`).get()]);
  const l = await auth.getUser(uid).catch((e) => { if (e.code === "auth/user-not-found") return null; throw e; });
  if (l && (c.exists || Date.now() - Date.parse(l.metadata.creationTime) < NOVA)) return null;
  return { nome: p.get("nome") || c.get("nome") || "", email: c.get("email") || l?.email || "" };
}

export async function limparSobras({ db, auth, limpar, registrar }, { uids = [], nicks = [] }) {
  const r = { apagadas: 0, liberados: 0, puladas: 0, falhas: 0 };
  for (const uid of uids) {
    try {
      const s = await aindaSobra({ db, auth }, uid); if (!s) { r.puladas++; continue; }
      const arrobas = (await db.collection("nicknames").where("uid", "==", uid).get()).docs.map((d) => d.id);
      await limpar(uid); r.apagadas++; r.liberados += arrobas.length;
      await registrar("apagar_conta", uid, [s.nome || "sem nome", s.email, arrobas.map((n) => "@" + n).join(" "), "sobra de conta apagada"].filter(Boolean).join(" · "));
    } catch (e) { r.falhas++; console.warn("limparSobras", uid, e?.message || e); }
  }
  for (const nick of nicks) {
    try {
      const ref = db.doc(`nicknames/${nick}`);
      const uid = await db.runTransaction(async (tx) => {
        const n = await tx.get(ref); if (!n.exists) return null;
        const [p, c] = [await tx.get(db.doc(`perfis_publicos/${n.get("uid")}`)), await tx.get(db.doc(`usuarios/${n.get("uid")}`))];
        if (!c.exists || usando(nick, p.data(), c.data())) return null;
        tx.delete(ref); return n.get("uid");
      });
      if (uid) { r.liberados++; await registrar("liberar_nick", uid, `@${nick} estava preso a esta conta`); } else r.puladas++;
    } catch (e) { r.falhas++; console.warn("limparSobras @", nick, e?.message || e); }
  }
  return r;
}
