// =====================================================
// Moderação pelo servidor (09/12/2026). O painel chama a função "moderacao" com uma ação; aqui se confere o papel
// (admins/{uid}.papel: dono ou moderacao), se faz a mudança e se grava o registro de ações (admin_log) e o aviso.
// As regras de sancoes, programa_banidos, denúncias/reportes (análise) e do selo ficam só de leitura para a equipe.
// Ações:
//   sancao        { uid, tipo: suspensao|banimento, dias, motivo }  esconde o conteúdo (guardados) e avisa
//   tirarSancao   { uid, motivo }  devolve o que foi escondido pela sanção (se a pessoa não desativou a conta)
//   selo          { uid, sim, detalhe, direto }  dar: moderação só com o pedido aprovado; dono também direto (≥ 18 anos)
//   esconder      { col, id, motivo: moderacao|sancao|sem_verif, ate? }   mostrar { col, id }
//   banirPrograma { uid, tipo, dias, motivo }
//   maFe          { uid, nivel 1|2|3, motivo, ligadas: [uid] }
//   recalcularEstrelas {}  refaz diario_notas a partir das notas (curtidas) e comentario_contas a partir dos votos
//   denuncia      { id, status, acaoTomada?, nota?, responsavel? }  (acaoTomada: "acao" é o nome da ação da função)   responsavelDenuncia { id, responsavel|null }
//   reporte       { id, status, nota? }
// =====================================================
import { HttpsError } from "firebase-functions/v2/https";
import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { recalcularEstrelas as recalcularEstrelasTudo, recalcularVotosComentarios } from "./contadores.js";

const DIA = 864e5;
const erro = (codigo, texto) => new HttpsError(codigo, texto);
const txt = (v, n) => String(v ?? "").replace(/[\u0000-\u0009\u000b-\u001f]/g, " ").trim().slice(0, n);
const idOk = (v) => typeof v === "string" && /^[A-Za-z0-9_-]{1,160}$/.test(v);
const ms = (t) => t?.toMillis?.() ?? (typeof t === "number" ? t : 0);
const agora = () => Date.now();
const dataBR = (t) => new Date(t).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });

export const CAMPO_DONO = { negocios: "donoId", anuncios: "donoId", diario: "autorId", comunidade: "donoId" };
export const SEM_DATA = Date.parse("2999-12-31T00:00:00Z"), MARCA_SEM_VERIF = Date.parse("2999-11-30T00:00:00Z");
const FORCA = { conta: 1, sancao: 2, sem_verif: 3, moderacao: 4 };
const TIRAR = ["ocultoAte", "ocultoPelaEquipe", "guardado"];
export const DIAS_SUSPENSAO = [1, 3, 7, 15, 30, 90];
export const PROGRAMAS = { comunidade: "Comunidade", saude: "Saúde", servicos: "Freelances", delivery: "Delivery", lojinha: "Lojinha", imoveis: "Imóveis", automotivo: "Automotivo" };
const TIPOS_ANUNCIO = ["servicos", "delivery", "lojinha", "imoveis", "saude", "automotivo"];
const MARCA_MA_FE = "Má-fé ao anunciar";
const NIVEIS_MA_FE = { 1: "1ª vez: 30 dias sem anunciar", 2: "Reincidência: sem anunciar + suspensão de 30 dias", 3: "Grave: banimento da conta" };

// ---------- quem pode ----------
export async function equipe(db, auth) {
  if (!auth) throw erro("unauthenticated", "Entre na sua conta.");
  const a = await db.doc(`admins/${auth.uid}`).get();
  const papel = a.exists ? a.get("papel") : null;
  if (!["dono", "moderacao"].includes(papel)) throw erro("permission-denied", "Só a moderação e os donos do site fazem isso.");
  const u = await db.doc(`usuarios/${auth.uid}`).get();
  return { uid: auth.uid, papel, nome: txt(a.get("nome") || u.get("nome") || "", 80) };
}
// Alguém da equipe só recebe (ou perde) sanção pelas mãos de um dono; ninguém se pune.
async function podeAgirEm(db, eu, uid) {
  if (!idOk(uid)) throw erro("invalid-argument", "Conta inválida.");
  if (uid === eu.uid) throw erro("failed-precondition", "Você não pode fazer isso na sua própria conta.");
  if (eu.papel !== "dono" && (await db.doc(`admins/${uid}`).get()).exists) throw erro("permission-denied", "Só um dono do site age sobre alguém da equipe.");
}
export function registrar(g, db, eu, acao, alvo, detalhe, ref = "") {
  g.create(db.collection("admin_log").doc(), { acao, alvo, detalhe: txt(detalhe, 1000), ...(ref ? { ref } : {}), por: eu.uid, porNome: eu.nome, em: FieldValue.serverTimestamp() });
}
export function avisar(g, db, eu, uid, titulo, texto, tipo = "info") {
  g.create(db.collection("avisos").doc(), { uid, titulo: txt(titulo, 120), texto: String(texto || "").slice(0, 2000), tipo, por: eu.uid, em: FieldValue.serverTimestamp(), lidoEm: null });
}

// ---------- guardar (esconder de verdade) e devolver: mesma lógica do guardar.js do site ----------
export async function guardar(db, col, id, { motivo = "moderacao", ate = null, por = "" } = {}) {
  const campo = CAMPO_DONO[col];
  if (!campo || !idOk(id)) throw erro("invalid-argument", "Item inválido.");
  const ref = db.doc(`${col}/${id}`), gRef = db.doc(`guardados/${col}_${id}`);
  return db.runTransaction(async (tx) => {
    const [s, g] = await Promise.all([tx.get(ref), tx.get(gRef)]);
    if (!s.exists) return false;
    const d = s.data(), porEquipe = motivo !== "conta";
    const ateTs = ate ? Timestamp.fromMillis(ate) : null;
    if (d.guardado === true) {
      // Já guardado: só troca o motivo se o novo "manda mais".
      const atual = g.exists ? g.data() : null;
      if (!atual || FORCA[motivo] < FORCA[atual.motivo] || (motivo === atual.motivo && ms(atual.ate) === (ate || 0))) return true;
      tx.update(gRef, { motivo, porEquipe, ate: ateTs, por, em: FieldValue.serverTimestamp() });
      if (porEquipe && d.ocultoPelaEquipe !== true) tx.update(ref, { ocultoPelaEquipe: true });
      return true;
    }
    const dados = Object.fromEntries(Object.entries(d).filter(([k]) => !TIRAR.includes(k)));
    tx.set(gRef, { colecao: col, docId: id, dono: d[campo] || "", dados, motivo, porEquipe, ate: ateTs, por, em: FieldValue.serverTimestamp() });
    tx.set(ref, { [campo]: d[campo] || "", ...(d.tipo !== undefined ? { tipo: d.tipo } : {}), ocultoAte: Timestamp.fromMillis(motivo === "sem_verif" ? MARCA_SEM_VERIF : SEM_DATA), ocultoPelaEquipe: porEquipe, guardado: true });
    return true;
  });
}
export async function devolver(db, col, id) {
  if (!CAMPO_DONO[col] || !idOk(id)) throw erro("invalid-argument", "Item inválido.");
  const ref = db.doc(`${col}/${id}`), gRef = db.doc(`guardados/${col}_${id}`);
  return db.runTransaction(async (tx) => {
    const g = await tx.get(gRef);
    if (!g.exists) {
      // Escondido do jeito antigo (só a marca): tira a marca.
      const s = await tx.get(ref);
      if (s.exists && s.get("guardado") !== true) tx.update(ref, { ocultoAte: null, ocultoPelaEquipe: false });
      return false;
    }
    tx.set(ref, g.get("dados")); tx.delete(gRef);
    return true;
  });
}
async function devolverDe(db, uid, motivos) {
  const s = await db.collection("guardados").where("dono", "==", uid).get();
  let n = 0;
  for (const g of s.docs) if (motivos.includes(g.get("motivo"))) { await devolver(db, g.get("colecao"), g.get("docId")); n++; }
  return n;
}
// A sanção saiu, mas a própria pessoa tinha desativado a conta: o que estava escondido passa a ser "da conta" e volta
// quando ela reativar (antes ficava preso à sanção que não existe mais).
async function passarParaConta(db, uid, ate) {
  const s = await db.collection("guardados").where("dono", "==", uid).where("motivo", "==", "sancao").get();
  for (const g of s.docs) await db.runTransaction(async (tx) => {
    const ref = db.doc(`${g.get("colecao")}/${g.get("docId")}`), item = await tx.get(ref);
    tx.update(g.ref, { motivo: "conta", porEquipe: false, ate: ate ? Timestamp.fromMillis(ate) : null });
    if (item.exists) tx.update(ref, { ocultoPelaEquipe: false });
  }).catch((e) => console.warn("moderacao: guardado não passou para a conta", g.id, e?.message || e));
}
async function conteudoDe(db, uid) {
  const [neg, an, posts, com] = await Promise.all([
    db.collection("negocios").where("donoId", "==", uid).get(), db.collection("anuncios").where("donoId", "==", uid).get(), db.collection("diario").where("autorId", "==", uid).get(),
    db.collection("comunidade").where("donoId", "==", uid).get()]);
  return [["negocios", neg], ["anuncios", an], ["diario", posts], ["comunidade", com]].flatMap(([col, x]) => x.docs.map((d) => [col, d.id]));
}

// ---------- sanções ----------
async function aplicarSancao(db, eu, uid, tipo, dias, motivo) {
  const ate = tipo === "banimento" ? null : agora() + dias * DIA;
  const ref = db.doc(`sancoes/${uid}`);
  await db.runTransaction(async (tx) => {
    const atual = (await tx.get(ref)).data();
    const historico = [...(atual?.historico || []), { tipo, motivo: motivo.slice(0, 300), ate: ate ? new Date(ate).toISOString() : null, em: new Date().toISOString(), por: eu.nome || eu.uid }].slice(-50);
    tx.set(ref, { tipo, motivo, ate: ate ? Timestamp.fromMillis(ate) : null, por: eu.uid, em: FieldValue.serverTimestamp(), historico });
    avisar(tx, db, eu, uid, tipo === "banimento" ? "Sua conta foi banida" : `Sua conta foi suspensa por ${dias} ${dias === 1 ? "dia" : "dias"}`,
      `${tipo === "banimento" ? "Sua conta foi banida do Help Floripa" : `Sua conta fica suspensa até ${dataBR(ate)}`} por descumprir os Termos de Uso.\n\nMotivo: ${motivo}\n\nSe achar que foi um engano, abra um chamado no suporte.`, "grave");
    registrar(tx, db, eu, tipo === "banimento" ? "banir" : "suspender", uid, `${tipo === "banimento" ? "sem prazo" : dias + " dias"} · ${motivo}`);
  });
  for (const [col, id] of await conteudoDe(db, uid)) await guardar(db, col, id, { motivo: "sancao", ate, por: eu.uid }).catch(() => {});
  await db.doc(`perfis_publicos/${uid}`).update({ desativadaAte: Timestamp.fromMillis(ate || SEM_DATA) }).catch(() => {});
  return ate;
}
async function sancao(db, eu, d) {
  await podeAgirEm(db, eu, d.uid);
  const tipo = d.tipo === "banimento" ? "banimento" : d.tipo === "suspensao" ? "suspensao" : "";
  if (!tipo) throw erro("invalid-argument", "Escolha suspender ou banir.");
  const dias = Number(d.dias);
  if (tipo === "suspensao" && !DIAS_SUSPENSAO.includes(dias)) throw erro("invalid-argument", "Escolha a duração.");
  const motivo = txt(d.motivo, 500);
  if (motivo.length < 3) throw erro("invalid-argument", "Escreva o motivo.");
  const ate = await aplicarSancao(db, eu, d.uid, tipo, dias, motivo);
  return { ok: true, ate };
}
async function tirarSancao(db, eu, d) {
  await podeAgirEm(db, eu, d.uid);
  const motivo = txt(d.motivo, 300) || "Sanção removida pela equipe";
  const ref = db.doc(`sancoes/${d.uid}`);
  await db.runTransaction(async (tx) => {
    const atual = (await tx.get(ref)).data();
    if (!atual) throw erro("failed-precondition", "Esta conta não tem sanção.");
    const historico = [...(atual.historico || []), { tipo: "removida", motivo, em: new Date().toISOString(), por: eu.nome || eu.uid }].slice(-50);
    // Mantém o histórico: vira uma "suspensão" que já terminou.
    tx.set(ref, { tipo: "suspensao", motivo, ate: Timestamp.fromMillis(agora()), por: eu.uid, em: FieldValue.serverTimestamp(), historico });
    avisar(tx, db, eu, d.uid, "Sua conta foi liberada", "A restrição da sua conta foi removida. Obrigado por seguir os Termos de Uso.");
    registrar(tx, db, eu, "remover_sancao", d.uid, motivo);
  });
  const u = (await db.doc(`usuarios/${d.uid}`).get()).data() || {};
  if (!u.desativacao && !u.exclusao) { // se a própria pessoa desativou, continua escondido
    await devolverDe(db, d.uid, ["sancao"]);
    await db.doc(`perfis_publicos/${d.uid}`).update({ desativadaAte: null }).catch(() => {});
  } else await passarParaConta(db, d.uid, u.exclusao ? null : ms(u.desativacao?.ate) || null);
  return { ok: true };
}

// ---------- selo ----------
export const idade = (v) => {
  const t = ms(v) || (typeof v === "string" ? Date.parse(v) : 0);
  if (!t) return null;
  const n = new Date(t), h = new Date(); let a = h.getFullYear() - n.getFullYear();
  if (h.getMonth() < n.getMonth() || (h.getMonth() === n.getMonth() && h.getDate() < n.getDate())) a--;
  return a;
};
async function definirSelo(db, eu, uid, sim, detalhe, { avisoDireto = false } = {}) {
  const uref = db.doc(`usuarios/${uid}`);
  await db.runTransaction(async (tx) => {
    tx.update(uref, { verificado: sim, solicitacaoVerificacao: false, verificacaoRespondidaEm: FieldValue.serverTimestamp() });
    registrar(tx, db, eu, sim ? "verificar" : "tirar_selo", uid, detalhe);
    if (avisoDireto) avisar(tx, db, eu, uid, "Seu perfil foi verificado", "Parabéns! O seu perfil agora tem o selo azul de verificado, ao lado do seu nome em todo o Help Floripa.\n\nPara manter o selo, mantenha o mesmo nome e siga os Termos de Uso.");
  });
  await db.doc(`perfis_publicos/${uid}`).update({ verificado: sim }).catch(() => {});
}
async function selo(db, eu, d) {
  if (!idOk(d.uid)) throw erro("invalid-argument", "Conta inválida.");
  if (d.uid === eu.uid && eu.papel !== "dono") throw erro("permission-denied", "Você não pode mudar o seu próprio selo.");
  const sim = d.sim === true, detalhe = txt(d.detalhe, 600);
  const u = await db.doc(`usuarios/${d.uid}`).get();
  if (!u.exists) throw erro("not-found", "Conta não encontrada.");
  if (sim) {
    const anos = idade(u.get("dataNascimento"));
    if (anos != null && anos < 18) throw erro("failed-precondition", `Pelo cadastro, esta pessoa tem ${anos} anos. O selo é só para maiores de 18.`);
    if (d.direto === true) {
      if (eu.papel !== "dono") throw erro("permission-denied", "Só os donos do site dão o selo direto.");
      if (detalhe.length < 10) throw erro("invalid-argument", "Conte como a identidade foi confirmada.");
    } else {
      const v = await db.doc(`verificacoes/${d.uid}`).get();
      if (v.get("status") !== "aprovada" && eu.papel !== "dono") throw erro("failed-precondition", "O selo só sai com o pedido de verificação aprovado.");
    }
  }
  await definirSelo(db, eu, d.uid, sim, detalhe, { avisoDireto: sim && d.direto === true });
  return { ok: true };
}

// ---------- esconder / mostrar itens ----------
async function esconder(db, eu, d) {
  if (!CAMPO_DONO[d.col]) throw erro("invalid-argument", "Item inválido.");
  // "conta": item que a própria pessoa escondeu (passar do jeito antigo para guardados).
  const motivo = ["moderacao", "sancao", "sem_verif", "conta"].includes(d.motivo) ? d.motivo : "moderacao";
  const ate = d.ate != null ? Number(d.ate) : null;
  if (ate != null && !(ate > agora() && ate < SEM_DATA + DIA)) throw erro("invalid-argument", "Data inválida.");
  const s = await db.doc(`${d.col}/${d.id}`).get();
  if (s.exists && s.get(CAMPO_DONO[d.col]) === eu.uid && eu.papel !== "dono") throw erro("failed-precondition", "Você não esconde o seu próprio conteúdo por aqui.");
  const r = await guardar(db, d.col, d.id, { motivo, ate, por: eu.uid });
  return { ok: r };
}
async function mostrar(db, eu, d) {
  const r = await devolver(db, d.col, d.id);
  return { ok: true, devolvido: r };
}

// ---------- banir de um programa ----------
async function gravarPrograma(db, eu, uid, tipo, motivo, ate) {
  await db.doc(`programa_banidos/${uid}_${tipo}`).set({ uid, tipo, motivo, ...(ate ? { ate: Timestamp.fromMillis(ate) } : {}), por: eu.uid, em: FieldValue.serverTimestamp() });
}
async function banirPrograma(db, eu, d) {
  await podeAgirEm(db, eu, d.uid);
  if (!PROGRAMAS[d.tipo]) throw erro("invalid-argument", "Escolha o programa.");
  const dias = Number(d.dias) || 0;
  if (![0, 7, 30, 90].includes(dias)) throw erro("invalid-argument", "Escolha por quanto tempo.");
  const motivo = txt(d.motivo, 300);
  if (motivo.length < 3) throw erro("invalid-argument", "Escreva o motivo.");
  const ate = dias ? agora() + dias * DIA : null;
  await gravarPrograma(db, eu, d.uid, d.tipo, motivo, ate);
  let escondidos = 0;
  if (d.tipo === "comunidade") {
    const s = await db.collection("comunidade").where("donoId", "==", d.uid).limit(100).get();
    for (const x of s.docs) if (await guardar(db, "comunidade", x.id, { motivo: "moderacao", por: eu.uid }).catch(() => false)) escondidos++;
  } else if (await guardar(db, "negocios", `${d.uid}_${d.tipo}`, { motivo: "moderacao", por: eu.uid }).catch(() => false)) escondidos++;
  const b = db.batch();
  registrar(b, db, eu, "banir_programa", d.uid, `${PROGRAMAS[d.tipo]} · ${dias ? dias + " dias" : "sem prazo"} · ${motivo}${escondidos ? ` · ${escondidos} item(ns) escondido(s)` : ""}`);
  avisar(b, db, eu, d.uid, `Você foi banido(a) de ${PROGRAMAS[d.tipo]}`, `${dias ? `Por ${dias} dias.` : "Sem prazo para acabar."} Motivo: ${motivo}\n\nSe achar que foi um engano, fale com a gente pelo Suporte.`, "grave");
  await b.commit();
  return { ok: true, escondidos };
}

// ---------- má-fé ao anunciar ----------
async function maFe(db, eu, d) {
  const nivel = [1, 2, 3].includes(Number(d.nivel)) ? Number(d.nivel) : 0;
  if (!nivel) throw erro("invalid-argument", "Escolha o nível.");
  const texto = txt(d.motivo, 240);
  if (texto.length < 5) throw erro("invalid-argument", "Escreva o que aconteceu.");
  const motivo = `${MARCA_MA_FE}: ${texto}`.slice(0, 300);
  const ligadas = Array.isArray(d.ligadas) ? d.ligadas.filter(idOk).slice(0, 20) : [];
  const alvos = [...new Set([d.uid, ...ligadas])];
  for (const alvo of alvos) await podeAgirEm(db, eu, alvo);
  for (const alvo of alvos) {
    if (nivel === 3) { await aplicarSancao(db, eu, alvo, "banimento", 0, motivo); continue; }
    const ate = nivel === 1 ? agora() + 30 * DIA : null;
    for (const t of TIPOS_ANUNCIO) await gravarPrograma(db, eu, alvo, t, motivo, ate);
    for (const [col, campo] of [["negocios", "donoId"], ["anuncios", "donoId"]]) {
      const s = await db.collection(col).where(campo, "==", alvo).get();
      for (const x of s.docs) await guardar(db, col, x.id, { motivo: "moderacao", por: eu.uid }).catch(() => {});
    }
    const u = await db.doc(`usuarios/${alvo}`).get();
    if (u.get("verificado") === true) await definirSelo(db, eu, alvo, false, motivo);
    if (nivel === 2) await aplicarSancao(db, eu, alvo, "suspensao", 30, motivo);
    else {
      const b = db.batch();
      avisar(b, db, eu, alvo, "Seus perfis de negócio saíram do ar", `Por 30 dias você não pode anunciar no Help Floripa e o selo de verificado foi retirado.\n\nMotivo: ${texto}\n\nSe repetir, a conta é suspensa. Se achar que foi um engano, fale com a gente pelo Suporte.`, "grave");
      await b.commit();
    }
  }
  const b = db.batch();
  registrar(b, db, eu, "punir_ma_fe", d.uid, `${NIVEIS_MA_FE[nivel]} · ${alvos.length} conta(s) · ${texto}`);
  await b.commit();
  return { ok: true, contas: alvos.length };
}

// ---------- denúncias e reportes ----------
// Sobre alguém da equipe: a própria pessoa não decide, e o que é sobre um dono só outro dono decide.
async function semConflito(db, eu, alvo) {
  if (!alvo) return;
  if (alvo === eu.uid) throw erro("failed-precondition", "Isto é sobre você: outra pessoa da equipe precisa decidir.");
  if (eu.papel === "dono") return;
  if ((await db.doc(`admins/${alvo}`).get()).get("papel") === "dono") throw erro("permission-denied", "Isto é sobre um dono: só outro dono decide.");
}
async function nomeEquipe(db, uid) {
  const [a, u] = await Promise.all([db.doc(`admins/${uid}`).get(), db.doc(`usuarios/${uid}`).get()]);
  if (!a.exists) throw erro("invalid-argument", "Essa pessoa não é da equipe.");
  return txt(a.get("nome") || u.get("nome") || "Equipe", 80);
}
async function denuncia(db, eu, d) {
  if (!idOk(d.id)) throw erro("invalid-argument", "Denúncia inválida.");
  if (!["em_analise", "resolvida", "descartada"].includes(d.status)) throw erro("invalid-argument", "Situação inválida.");
  const ref = db.doc(`denuncias/${d.id}`);
  const resp = d.responsavel ? { uid: d.responsavel, nome: await nomeEquipe(db, d.responsavel) } : null;
  await db.runTransaction(async (tx) => {
    const x = (await tx.get(ref)).data();
    if (!x) throw erro("not-found", "Denúncia não encontrada.");
    await semConflito(db, eu, x.alvoId);
    if (x.status === "resolvida" || x.status === "descartada") throw erro("failed-precondition", "Esta denúncia já foi decidida.");
    tx.update(ref, { status: d.status, ...(d.acaoTomada ? { acao: txt(d.acaoTomada, 120) } : {}), ...(d.nota != null ? { nota: txt(d.nota, 1000) } : {}),
      analisadaEm: FieldValue.serverTimestamp(), analisadaPor: eu.uid,
      ...(resp ? { responsavel: resp.uid, responsavelNome: resp.nome, assumidoEm: FieldValue.serverTimestamp() } : {}) });
    registrar(tx, db, eu, "denuncia_" + d.status, x.alvoId || "", `${d.id}${d.acaoTomada ? " · " + txt(d.acaoTomada, 120) : ""}`, `denuncias:${d.id}`);
  });
  return { ok: true, responsavelNome: resp?.nome || null };
}
async function responsavelDenuncia(db, eu, d) {
  if (!idOk(d.id)) throw erro("invalid-argument", "Denúncia inválida.");
  const resp = d.responsavel ? { uid: d.responsavel, nome: await nomeEquipe(db, d.responsavel) } : null;
  const ref = db.doc(`denuncias/${d.id}`);
  await db.runTransaction(async (tx) => {
    const x = (await tx.get(ref)).data();
    if (!x) throw erro("not-found", "Denúncia não encontrada.");
    if (resp && resp.uid === x.alvoId) throw erro("failed-precondition", "A denúncia é sobre essa pessoa: escolha outra.");
    tx.update(ref, { responsavel: resp?.uid || null, responsavelNome: resp?.nome || null, assumidoEm: FieldValue.serverTimestamp() });
    registrar(tx, db, eu, resp ? (resp.uid === eu.uid ? "assumiu" : "passou") : "liberou", `denuncias:${d.id}`, resp?.nome || "");
  });
  return { ok: true, responsavelNome: resp?.nome || null };
}
const PASSOS_REP = { novo: ["em_analise", "resolvido", "descartado"], em_analise: ["resolvido", "descartado"] };
async function reporte(db, eu, d) {
  if (!idOk(d.id)) throw erro("invalid-argument", "Reporte inválido.");
  const ref = db.doc(`reportes/${d.id}`);
  await db.runTransaction(async (tx) => {
    const r = (await tx.get(ref)).data();
    if (!r) throw erro("not-found", "Reporte não encontrado.");
    if (r.tipo === "atendimento") await semConflito(db, eu, r.alvoId);
    if (!(PASSOS_REP[r.status] || []).includes(d.status)) throw erro("failed-precondition", "Este reporte já foi decidido.");
    tx.update(ref, { status: d.status, ...(d.nota != null ? { nota: txt(d.nota, 1000) } : {}), analisadaPor: eu.uid, analisadaEm: FieldValue.serverTimestamp() });
    registrar(tx, db, eu, "reporte_" + d.status, r.tipo === "usuario" ? r.alvoId || "" : r.autorId || "", `${String(r.chamadoId || "").slice(-6).toUpperCase()} ${txt(r.motivo, 60)}`);
  });
  return { ok: true };
}

// Recalcular o resumo das estrelas (diario_notas) a partir de todas as notas (functions/contadores.js).
async function recalcularEstrelas(db, eu) {
  const r = await recalcularEstrelasTudo(db);
  const v = await recalcularVotosComentarios(db);
  const g = db.batch();
  registrar(g, db, eu, "recalcular_estrelas", "", `${r.publicacoes} publicações, ${r.notas} notas, ${v.enquetes} enquetes de comentários`);
  await g.commit();
  return { ok: true, ...r, enquetesComentarios: v.enquetes, votosComentarios: v.votos };
}

// ---------- entrada ----------
const ACOES = { sancao, tirarSancao, selo, esconder, mostrar, banirPrograma, maFe, denuncia, responsavelDenuncia, reporte, recalcularEstrelas };
export async function acaoModeracao(db, auth, d = {}) {
  const fn = ACOES[d?.acao];
  if (!fn) throw erro("invalid-argument", "Ação desconhecida.");
  const eu = await equipe(db, auth);
  return fn(db, eu, d);
}
