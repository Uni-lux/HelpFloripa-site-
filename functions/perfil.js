// Perfil público (perfis_publicos/{uid}) e @ (nicknames/{nick}) pelo servidor. As regras deixam a pessoa gravar só o
// "online agora" (ultimoAcesso) e apagar o próprio perfil junto com o @ (excluir a conta); o resto passa por aqui.
//
//   salvar     { nome?, bio?, cidade?, uf?, cidadeIbge?, fotoPerfil?, fotoCapa?, nickname?, socialVisibilidade?,
//                duoCapa?, atendimento?, protegido? }
//              Só os campos enviados mudam. Cria o perfil se ainda não existe (cadastro: nome e @ obrigatórios).
//              Trocar o @ reserva o novo e libera o antigo NA MESMA gravação. As palavras da busca (busca) são
//              calculadas aqui, do nome e do @. O tempo de resposta do atendimento é do servidor (não vem do site).
//   desativar  { ate }  ms (conta escondida até essa data) ou null (reativar). Quem está suspenso ou banido não mexe.
//
// Fotos: data:image (jpeg/png/webp) dentro do limite do documento, a própria pasta do Storage (fotosPerfil/<uid>...,
// fotosCapa/<uid>...) ou foto do Google (lh3). Foto que não mudou não é conferida de novo (perfis antigos não travam).
import { avisarMudanca } from "./reclamacoes-indice.js";
import { contarDia } from "./limite-dia.js";
import { HttpsError } from "firebase-functions/v2/https";
import { FieldValue, Timestamp } from "firebase-admin/firestore";

import { limparTexto } from "./anti-trava.js";

const erro = (codigo, texto) => new HttpsError(codigo, texto);
// anti-trava.js: nome e bio sem os caracteres feitos para travar (empilhados, invisíveis, direção do texto)
const txt = (v, n) => String(limparTexto(String(v ?? ""))).replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
// Bio guarda as quebras de linha (no máximo 2 seguidas).
const bioTxt = (v) => String(limparTexto(String(v ?? ""))).replace(/\r/g, "").replace(/[\u0000-\u0009\u000b-\u001f]/g, " ").replace(/[ \t]+/g, " ")
  .replace(/\n{3,}/g, "\n\n").trim().slice(0, 400);
const ms = (t) => t?.toMillis?.() ?? (typeof t === "number" ? t : 0);
const UFS = { RO: 11, AC: 12, AM: 13, RR: 14, PA: 15, AP: 16, TO: 17, MA: 21, PI: 22, CE: 23, RN: 24, PB: 25, PE: 26, AL: 27, SE: 28, BA: 29,
  MG: 31, ES: 32, RJ: 33, SP: 35, PR: 41, SC: 42, RS: 43, MS: 50, MT: 51, GO: 52, DF: 53 };
export const NICK_RE = /^[a-z0-9._]{3,20}$/;
const VISIBILIDADE = ["todos", "seguidores", "amigos", "ocultar"];
const DUO = ["gaveta", "gaveta-fixa", "clicavel", "foto", "rosa", "ocultar"];
const LIMITE_FOTO = 900000;
const FAIXA = /^([01][0-9]|2[0-3]):[0-5][0-9]-([01][0-9]|2[0-3]):[0-5][0-9]$/;
const HORA = /^([01][0-9]|2[0-3]):[0-5][0-9]$/;

// Palavras do nome e do @ (minúsculas, sem acento) para a busca de pessoas: igual ao palavrasBusca do pessoas.js.
const semAcento = (v) => String(v || "").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
export function palavrasBusca(nome, nickname) {
  const p = semAcento(nome).split(/[^a-z0-9]+/).filter((x) => x.length >= 2);
  if (nickname) p.push(semAcento(nickname));
  return [...new Set(p)].slice(0, 12).map((x) => x.slice(0, 30));
}

export function fotoOk(v, uid, pasta) {
  if (v === "" || v == null) return "";
  if (typeof v !== "string") throw erro("invalid-argument", "Foto inválida.");
  if (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(v)) {
    if (v.length > LIMITE_FOTO) throw erro("invalid-argument", "A foto ficou grande demais. Escolha outra.");
    return v;
  }
  const storage = process.env.FUNCTIONS_EMULATOR === "true" ? "(https://firebasestorage[.]googleapis[.]com|http://127[.]0[.]0[.]1:9199)" : "https://firebasestorage[.]googleapis[.]com";
  if (v.length <= 600 && (new RegExp(`^${storage}/v0/b/helpfloripa-61e0d[.]firebasestorage[.]app/o/${pasta}%2F${uid}[_.][^/?#]*([?][^\\s]*)?$`).test(v)
    || /^https:\/\/lh3[.]googleusercontent[.]com\/[^\s]{1,500}$/.test(v))) return v;
  throw erro("invalid-argument", "Essa foto não veio do Help Floripa. Envie a foto de novo.");
}

function localDe(d, atual) {
  const uf = d.uf === undefined ? (atual.uf ?? "") : String(d.uf || "").toUpperCase();
  if (uf && !UFS[uf]) throw erro("invalid-argument", "Estado inválido.");
  let ibge = d.cidadeIbge === undefined ? (atual.cidadeIbge ?? null) : d.cidadeIbge;
  if (ibge === "" || ibge == null) ibge = null;
  else {
    ibge = Number(ibge);
    if (!Number.isInteger(ibge) || !uf || Math.floor(ibge / 100000) !== UFS[uf]) throw erro("invalid-argument", "A cidade não é desse estado.");
  }
  return { uf, cidadeIbge: ibge };
}

// Atendimento do negócio: horário (resumo e por dia), almoço, ausência com data de volta e recado.
export function atendimentoOk(a, atual) {
  if (a == null) return null;
  if (typeof a !== "object" || Array.isArray(a)) throw erro("invalid-argument", "Atendimento inválido.");
  const out = {};
  if (a.semana != null) {
    if (!Array.isArray(a.semana) || a.semana.length !== 7 || a.semana.some((f) => typeof f !== "string" || (f && !FAIXA.test(f))))
      throw erro("invalid-argument", "Horário da semana inválido.");
    out.semana = a.semana;
  }
  if (a.almoco != null && a.almoco !== "") {
    if (typeof a.almoco !== "string" || !FAIXA.test(a.almoco)) throw erro("invalid-argument", "Horário do almoço inválido.");
    out.almoco = a.almoco;
  } else if ("almoco" in a) out.almoco = null;
  if (a.horario != null) {
    const h = a.horario;
    if (typeof h !== "object" || !Array.isArray(h.dias) || h.dias.length > 7 || h.dias.some((x) => !Number.isInteger(Number(x)) || Number(x) < 0 || Number(x) > 6)
      || !HORA.test(String(h.inicio || "")) || !HORA.test(String(h.fim || ""))) throw erro("invalid-argument", "Horário inválido.");
    out.horario = { dias: h.dias.map(Number), inicio: h.inicio, fim: h.fim };
  } else if ("horario" in a) out.horario = null;
  if ("ausente" in a) out.ausente = a.ausente === true;
  if ("mensagem" in a) out.mensagem = txt(a.mensagem, 200);
  if (a.volta != null && a.volta !== "") {
    const v = Number(a.volta);
    if (!Number.isFinite(v) || v < Date.now() - 864e5 || v > Date.now() + 400 * 864e5) throw erro("invalid-argument", "Data de volta inválida.");
    out.volta = Timestamp.fromMillis(v);
  } else if ("volta" in a) out.volta = null;
  // O tempo médio de resposta antigo (quando o site ainda calculava) fica como estava; o novo é respostaServ.
  if (atual?.resposta) out.resposta = atual.resposta;
  return out;
}

async function salvar(db, auth, d) {
  const uid = auth.uid;
  const pRef = db.doc(`perfis_publicos/${uid}`);
  let trocouNome = false; // Reclamações são achadas pelo nome: mudou, refaz por trás.
  const r = await db.runTransaction(async (tx) => {
    const p = await tx.get(pRef);
    const atual = p.exists ? p.data() : {};
    const novo = {}, criar = !p.exists;
    if (d.nome !== undefined || criar) {
      const nome = txt(d.nome ?? atual.nome, 80);
      if (nome.length < 2) throw erro("invalid-argument", "Escreva o seu nome.");
      if (/[<>{}\\]/.test(nome)) throw erro("invalid-argument", "O nome não pode ter sinais como < > { }.");
      novo.nome = nome;
    }
    if (d.bio !== undefined) novo.bio = bioTxt(d.bio);
    if (d.cidade !== undefined) novo.cidade = txt(d.cidade, 80);
    if (d.uf !== undefined || d.cidadeIbge !== undefined) Object.assign(novo, localDe(d, atual));
    for (const [campo, pasta] of [["fotoPerfil", "fotosPerfil"], ["fotoCapa", "fotosCapa"]]) {
      if (d[campo] === undefined || d[campo] === (atual[campo] ?? "")) continue;
      novo[campo] = fotoOk(d[campo], uid, pasta);
    }
    if (d.socialVisibilidade !== undefined) {
      if (!VISIBILIDADE.includes(d.socialVisibilidade)) throw erro("invalid-argument", "Opção de privacidade inválida.");
      novo.socialVisibilidade = d.socialVisibilidade;
    }
    if (d.duoCapa !== undefined) {
      if (!DUO.includes(d.duoCapa)) throw erro("invalid-argument", "Opção do duo inválida.");
      novo.duoCapa = d.duoCapa;
    }
    // Proteger minhas fotos e publicações (protecao.js): marca d'água com o @ de quem vê e fora da impressão.
    if (d.protegido !== undefined) {
      if (typeof d.protegido !== "boolean") throw erro("invalid-argument", "Opção de proteção inválida.");
      novo.protegido = d.protegido;
    }
    if (d.atendimento !== undefined) novo.atendimento = atendimentoOk(d.atendimento, atual.atendimento);

    // @: reserva o novo e libera o antigo (só o que é desta conta).
    const antigo = atual.nickname || "";
    let nick = antigo;
    if (d.nickname !== undefined && String(d.nickname || "") !== antigo) {
      nick = String(d.nickname || "").trim().replace(/^@/, "").toLowerCase();
      if (!NICK_RE.test(nick)) throw erro("invalid-argument", "O @ precisa ter de 3 a 20 letras, números, ponto ou underline.");
    }
    if (criar && !nick) throw erro("invalid-argument", "Escolha o seu @usuário.");
    if (nick !== antigo) {
      const nRef = db.doc(`nicknames/${nick}`);
      const n = await tx.get(nRef);
      if (n.exists && n.get("uid") !== uid) throw erro("already-exists", `@${nick} já está em uso. Escolha outro.`);
      let velho = null;
      if (antigo) velho = await tx.get(db.doc(`nicknames/${antigo}`));
      if (!n.exists) tx.create(nRef, { uid, criadoEm: FieldValue.serverTimestamp() });
      if (velho?.exists && velho.get("uid") === uid) tx.delete(velho.ref);
      novo.nickname = nick;
    }
    if (!Object.keys(novo).length) return { ok: true, mudou: false };
    if ("nome" in novo || "nickname" in novo || !atual.busca) novo.busca = palavrasBusca(novo.nome ?? atual.nome, nick);
    trocouNome = !criar && ["nome", "nickname", "uf", "cidadeIbge"].some((k) => k in novo && novo[k] !== atual[k]);
    novo.uid = uid;
    novo.atualizadoEm = FieldValue.serverTimestamp();
    if (!p.exists) novo.criadoEm = FieldValue.serverTimestamp();
    tx.set(pRef, novo, { merge: true });
    return { ok: true, mudou: true, nickname: nick, busca: novo.busca || atual.busca || [] };
  });
  if (trocouNome) await avisarMudanca(db, uid, "p:" + uid);
  return r;
}

async function desativar(db, auth, d) {
  const uid = auth.uid;
  let ate = null;
  if (d.ate != null) {
    ate = Number(d.ate);
    if (!Number.isFinite(ate) || ate <= Date.now()) throw erro("invalid-argument", "Data inválida.");
  }
  const s = await db.doc(`sancoes/${uid}`).get();
  if (s.exists && (s.get("tipo") === "banimento" || ms(s.get("ate")) > Date.now()))
    throw erro("permission-denied", "Sua conta está suspensa pela equipe. Fale com o suporte.");
  await db.doc(`perfis_publicos/${uid}`).set({ uid, desativadaAte: ate ? Timestamp.fromMillis(ate) : null, ultimoAcesso: null }, { merge: true });
  return { ok: true };
}

const ACOES = { salvar, desativar };
export async function acaoPerfil(db, auth, d = {}) {
  if (!auth) throw erro("unauthenticated", "Entre na sua conta.");
  const f = ACOES[d?.acao];
  if (!f) throw erro("invalid-argument", "Ação desconhecida.");
  // O tempo de resposta (atendimento) é gravado sozinho pelas Mensagens: não conta.
  if (["nome", "nickname", "fotoPerfil", "fotoCapa", "bio"].some((k) => d[k] !== undefined)) await contarDia(db, auth.uid, "perfilMuda");
  return f(db, auth, d);
}
