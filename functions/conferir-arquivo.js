// Conferência do CONTEÚDO dos arquivos enviados ao Storage (13/12/2026).
// As regras do Storage (storage.rules) só veem o tipo que o aparelho DECLARA (contentType) e o tamanho: um app
// modificado poderia mandar uma página HTML, um script ou um programa dizendo que é "image/jpeg". Esta função roda
// logo depois de cada envio (gatilho do Storage), lê os primeiros bytes do arquivo (a "assinatura" de cada formato)
// e apaga o arquivo se o conteúdo não for do tipo declarado. Fica um registro no painel (admin_log, "arquivo_recusado").
//   image/*          → JPEG, PNG ou WebP
//   video/*          → MP4/MOV/3GP (caixa "ftyp"), WebM/MKV, Ogg, AVI ou MPEG
//   audio/*          → MP4/M4A, WebM, Ogg, WAV, MP3/AAC, FLAC ou AMR
//   application/pdf  → PDF ("%PDF-" no começo)
// Qualquer outro tipo declarado é recusado (as regras já não aceitam outros).

import { pdfPerigoso } from "./exame-arquivo.js";
import { dimensoesImagem, imagemPerigosa } from "./anti-trava.js";

const BYTES = 1024;
// Imagens: lê mais do começo (o tamanho do JPEG pode vir depois dos dados da câmera) para achar a "bomba" de pixels.
const BYTES_IMAGEM = 256 * 1024;

const tem = (b, i, ...v) => v.every((x, k) => b[i + k] === x);
const asc = (b, i, s) => tem(b, i, ...[...s].map((c) => c.charCodeAt(0)));

// Formato real pelos primeiros bytes (ou "" se não reconhece).
export function formatoReal(b) {
  if (!b || b.length < 4) return "";
  if (tem(b, 0, 0xff, 0xd8, 0xff)) return "jpeg";
  if (tem(b, 0, 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)) return "png";
  if (asc(b, 0, "RIFF") && asc(b, 8, "WEBP")) return "webp";
  if (asc(b, 0, "RIFF") && asc(b, 8, "WAVE")) return "wav";
  if (asc(b, 0, "RIFF") && asc(b, 8, "AVI ")) return "avi";
  if (b.length >= 8 && ["ftyp", "moov", "mdat", "wide", "free", "skip", "pnot"].some((t) => asc(b, 4, t))) return "mp4";
  if (tem(b, 0, 0x1a, 0x45, 0xdf, 0xa3)) return "webm";
  if (asc(b, 0, "OggS")) return "ogg";
  if (asc(b, 0, "fLaC")) return "flac";
  if (asc(b, 0, "#!AMR")) return "amr";
  if (tem(b, 0, 0x00, 0x00, 0x01, 0xba) || tem(b, 0, 0x00, 0x00, 0x01, 0xb3)) return "mpeg";
  if (asc(b, 0, "ID3") || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)) return "mp3";
  // PDF: a assinatura pode vir depois de alguns bytes (o padrão aceita até 1024).
  const ini = Buffer.from(b.subarray(0, BYTES)).toString("latin1");
  if (ini.includes("%PDF-")) return "pdf";
  return "";
}

const IMAGEM = ["jpeg", "png", "webp"];
const VIDEO = ["mp4", "webm", "ogg", "avi", "mpeg"];
const AUDIO = ["mp4", "webm", "ogg", "wav", "mp3", "flac", "amr"];

// O conteúdo combina com o tipo declarado?
export function conteudoConfere(tipoDeclarado, bytes) {
  const t = String(tipoDeclarado || "").toLowerCase().split(";")[0].trim();
  const real = formatoReal(bytes);
  if (!real) return { ok: false, real: "desconhecido" };
  if (t.startsWith("image/")) return { ok: IMAGEM.includes(real), real };
  if (t.startsWith("video/")) return { ok: VIDEO.includes(real), real };
  if (t.startsWith("audio/")) return { ok: AUDIO.includes(real), real };
  if (t === "application/pdf") return { ok: real === "pdf", real };
  return { ok: false, real };
}

// De quem é o arquivo, pelo caminho (para o registro no painel).
export function donoDoCaminho(nome) {
  const p = String(nome || "").split("/");
  if (p[0] === "mensagens") return p[2] || "";
  if (["diario", "stories", "comunidade", "negociacoes", "suporte"].includes(p[0])) return String(p[1] || "").replace(/^equipe_/, "");
  return String(p[1] || "").split(/[_.]/)[0];
}

// ---------- Limite por dia (15/12/2026: "pra não afogar os sistemas") ----------
// Cada conta envia até LIMITE_DIA.arquivos arquivos e LIMITE_DIA.mb megabytes por dia (horário de Brasília), somando
// todos os lugares (fotos, vídeos, áudios, PDFs). Passou: o arquivo é apagado na hora e fica um registro no painel
// (só o primeiro do dia, para não encher o registro). Contagem em servidor_arquivos/{uid} {dia, n, mb}.
// A equipe (pasta suporte/equipe_*) não entra no limite.
export const LIMITE_DIA = { arquivos: 300, mb: 2048 };
const diaBR = (agora = Date.now()) => new Date(agora - 3 * 3600e3).toISOString().slice(0, 10);

export async function contarNoDia(db, uid, tamanho, agora = Date.now()) {
  const ref = db.doc(`servidor_arquivos/${uid}`), dia = diaBR(agora), mb = tamanho / 1048576;
  return db.runTransaction(async (t) => {
    const d = await t.get(ref);
    const atual = d.exists && d.get("dia") === dia ? { n: d.get("n") || 0, mb: d.get("mb") || 0, avisado: !!d.get("avisado") } : { n: 0, mb: 0, avisado: false };
    if (atual.n + 1 > LIMITE_DIA.arquivos || atual.mb + mb > LIMITE_DIA.mb) {
      t.set(ref, { dia, n: atual.n, mb: atual.mb, avisado: true, recusados: (d.exists && d.get("dia") === dia ? d.get("recusados") || 0 : 0) + 1 });
      return { ok: false, primeiro: !atual.avisado, ...atual };
    }
    t.set(ref, { dia, n: atual.n + 1, mb: Math.round((atual.mb + mb) * 100) / 100, avisado: atual.avisado, recusados: d.exists && d.get("dia") === dia ? d.get("recusados") || 0 : 0 });
    return { ok: true };
  });
}

// Chamado pelo gatilho (index.js). Devolve o que fez (para os testes e o log).
export async function conferirArquivo({ db, bucket, objeto, FieldValue, logger }) {
  const nome = objeto?.name || "";
  if (!nome || nome.endsWith("/")) return { feito: "pulou" };
  // documentos/: só o servidor grava, e só depois do exame (arquivos.js).
  if (nome.startsWith("documentos/")) return { feito: "pulou" };
  const arq = bucket.file(nome);
  const tamanho = Number(objeto.size) || 0;
  let bytes = Buffer.alloc(0);
  if (tamanho > 0) {
    const ler = String(objeto.contentType || "").startsWith("image/") ? BYTES_IMAGEM : BYTES;
    try { [bytes] = await arq.download({ start: 0, end: Math.min(tamanho, ler) - 1 }); }
    catch (e) {
      if (e?.code === 404) return { feito: "sumiu" }; // já apagado (ou trocado) antes de conferir
      throw e;
    }
  }
  let r = conteudoConfere(objeto.contentType, bytes);
  // Anti-trava: imagem com tamanho absurdo (feita para estourar a memória de quem abre) é apagada.
  if (r.ok && ["jpeg", "png", "webp"].includes(r.real)) {
    const d = dimensoesImagem(bytes);
    if (imagemPerigosa(d)) r = { ok: false, real: `${r.real} de ${d.w} × ${d.h} pixels (feita para travar)` };
  }
  // PDF (suporte e comprovantes): examina o arquivo inteiro, não só o começo.
  if (r.ok && r.real === "pdf" && tamanho <= 25 * 1024 * 1024) {
    const [tudo] = await arq.download(), perigo = pdfPerigoso(tudo);
    if (perigo) r = { ok: false, real: `perigoso (${perigo})` };
  }
  const dono = donoDoCaminho(nome);
  // Limite do dia (só arquivos que passaram na conferência do conteúdo; a equipe e o que o próprio servidor grava,
  // como a passagem das fotos antigas para o Storage, ficam de fora)
  const doServidor = !!objeto?.metadata?.migradoDe;
  if (r.ok && dono && !doServidor && !/^suporte\/equipe_/.test(nome)) {
    const lim = await contarNoDia(db, dono, tamanho).catch(() => ({ ok: true }));
    if (!lim.ok) {
      await arq.delete({ ignoreNotFound: true });
      logger?.warn?.("arquivo recusado: passou do limite do dia", { nome, dono });
      if (lim.primeiro) await db.collection("admin_log").add({
        acao: "arquivo_recusado", alvo: dono,
        detalhe: `Passou do limite de envios do dia (${LIMITE_DIA.arquivos} arquivos ou ${LIMITE_DIA.mb / 1024} GB). Os próximos arquivos de hoje são apagados. Primeiro recusado: ${nome.slice(0, 200)}.`,
        por: "servidor", porNome: "Servidor (conferência de arquivos)", em: FieldValue.serverTimestamp(),
      });
      return { feito: "apagou", real: "limite do dia" };
    }
  }
  if (r.ok) return { feito: "ok", real: r.real };
  await arq.delete({ ignoreNotFound: true });
  logger?.warn?.("arquivo recusado: o conteúdo não é do tipo declarado ou é uma imagem feita para travar", { nome, declarado: objeto.contentType || "", real: r.real, dono });
  await db.collection("admin_log").add({
    acao: "arquivo_recusado",
    alvo: dono,
    detalhe: `Arquivo apagado: ${nome.slice(0, 300)} dizia ser ${String(objeto.contentType || "sem tipo").slice(0, 60)}, mas o conteúdo é ${r.real}.`,
    por: "servidor",
    porNome: "Servidor (conferência de arquivos)",
    em: FieldValue.serverTimestamp(),
  });
  return { feito: "apagou", real: r.real };
}
