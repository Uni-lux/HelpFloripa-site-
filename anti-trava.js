// =====================================================
// Proteção "anti-trava" (o famoso "trava-zap"), 15/12/2026. Sem dependências: usado no site e copiado para
// functions/ (o servidor usa as mesmas contas).
// Mensagens feitas para travar o aparelho de quem recebe usam:
//  - milhares de acentos/sinais empilhados numa letra (texto "zalgo"): o celular trava calculando a altura da linha;
//  - caracteres invisíveis e de direção do texto (RTL/LTR) aos montes: o texto fica embaralhado e pesado de desenhar;
//  - milhares de quebras de linha.
// O que fazemos: quem ENVIA tem a mensagem recusada (`ehTrava`); quem RECEBE sempre vê o texto limpo (`limparTexto`),
// mesmo que venha de um app modificado. Arquivos: imagens com tamanho absurdo ("bomba" de pixels, que estoura a
// memória ao abrir) são recusadas aqui (`dimensoesImagem`/`imagemPerigosa`) e apagadas pelo servidor.
// =====================================================

// Controles de direção do texto (embaralham e são usados para disfarçar). Nada de útil numa conversa.
const BIDI = /[‪-‮⁦-⁩]/g;
// Invisíveis sem uso no português (o ZWJ U+200D fica: ele monta emojis como 👨‍👩‍👧).
const INVISIVEIS = /[​‌‎‏⁠-⁤⁪-⁯᠎﻿­͏ᅟᅠㅤﾠ⠀]/g;
// Sinais que se juntam à letra anterior (acentos, til, sinais de emoji). Português usa 1 ou 2; emojis até 2.
const SINAIS = /\p{M}{4,}/gu;
const MAX_SINAIS = 3;
// Caracteres "tag" (bandeiras como a da Inglaterra usam 5 ou 6 seguidos).
const TAGS = /[\u{E0000}-\u{E007F}]{9,}/gu;
const ZWJ_SEGUIDOS = /‍{2,}/g;
const MAX_LINHAS = 200;

// Quantas coisas "estranhas" o texto tem (para decidir se é uma tentativa de travar).
export function analisarTexto(s) {
  const t = String(s ?? "");
  const conta = (re) => (t.match(re) || []).length;
  let sinaisSobrando = 0, maiorPilha = 0;
  for (const m of t.matchAll(/\p{M}+/gu)) { const n = [...m[0]].length; maiorPilha = Math.max(maiorPilha, n); if (n > MAX_SINAIS) sinaisSobrando += n - MAX_SINAIS; }
  return {
    bidi: conta(BIDI),
    invisiveis: conta(INVISIVEIS),
    sinaisSobrando, maiorPilha,
    linhas: conta(/\n/g),
    zwj: conta(/‍/g)
  };
}

// Mensagem feita para travar? (quem envia recebe o aviso e ela não sai)
export function ehTrava(s) {
  const a = analisarTexto(s);
  return a.maiorPilha > 8 || a.sinaisSobrando > 20 || a.bidi > 6 || a.invisiveis > 30 || a.linhas > 400
    || a.zwj > 200 || (String(s ?? "").length > 0 && (a.invisiveis + a.bidi + a.sinaisSobrando) / String(s).length > 0.3);
}

// Texto seguro para mostrar: tira direção/invisíveis, deixa no máximo 3 sinais por letra, junta ZWJ repetidos e
// corta quebras de linha demais. Texto normal sai igual (acentos, emojis, bandeiras).
export function limparTexto(s) {
  if (s == null) return s;
  let t = String(s);
  // atalho: só caracteres comuns (letras latinas com acento, números, pontuação, emojis comuns) = nada a fazer
  if (!/[̀-ͯ҃-҉֑-ׇؐ-ًؚ-ٟั-๎᪰-᷿​-‏‪-‮⁠-⁯⃐-⃿︀-︯﻿­͏ᅟᅠ᠎ㅤﾠ⠀\u{E0000}-\u{E01EF}\n]/u.test(t)) return t;
  t = t.replace(BIDI, "").replace(INVISIVEIS, "").replace(ZWJ_SEGUIDOS, "‍");
  t = t.replace(SINAIS, (m) => [...m].slice(0, MAX_SINAIS).join(""));
  t = t.replace(TAGS, (m) => [...m].slice(0, 8).join(""));
  // quebras de linha: no máximo 3 linhas vazias seguidas e 200 no total (o resto vira espaço)
  t = t.replace(/\n{4,}/g, "\n\n\n");
  let n = 0;
  t = t.replace(/\n/g, () => (++n > MAX_LINHAS ? " " : "\n"));
  return t;
}

// ---------- Imagens ----------
// Largura e altura pelo começo do arquivo (sem abrir a imagem): PNG, GIF, WebP e JPEG. null = não deu para ler.
export function dimensoesImagem(b) {
  if (!b || b.length < 24) return null;
  const u16 = (i) => (b[i] << 8) | b[i + 1], u32 = (i) => ((b[i] << 24) >>> 0) + (b[i + 1] << 16) + (b[i + 2] << 8) + b[i + 3];
  const le16 = (i) => b[i] | (b[i + 1] << 8), le24 = (i) => b[i] | (b[i + 1] << 8) | (b[i + 2] << 16);
  const asc = (i, s) => [...s].every((c, k) => b[i + k] === c.charCodeAt(0));
  if (b[0] === 0x89 && asc(1, "PNG")) return asc(12, "IHDR") ? { w: u32(16), h: u32(20) } : null; // sem o cabeçalho certo = arquivo quebrado, não "bomba"
  if (asc(0, "GIF8")) return { w: le16(6), h: le16(8) };
  if (asc(0, "RIFF") && asc(8, "WEBP")) {
    if (asc(12, "VP8X")) return { w: le24(24) + 1, h: le24(27) + 1 };
    if (asc(12, "VP8L") && b.length >= 25) { const v = b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24); return { w: (v & 0x3fff) + 1, h: ((v >> 14) & 0x3fff) + 1 }; }
    if (asc(12, "VP8 ") && b.length >= 30) return { w: le16(26) & 0x3fff, h: le16(28) & 0x3fff };
    return null;
  }
  if (b[0] === 0xff && b[1] === 0xd8) {
    let i = 2;
    while (i + 9 < b.length) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1];
      if (m === 0xff) { i++; continue; }
      if (m === 0xd8 || m === 0x01 || (m >= 0xd0 && m <= 0xd7)) { i += 2; continue; }
      // SOF0..SOF15 (menos DHT C4, JPG C8 e DAC CC): altura e largura
      if (m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc) return { w: u16(i + 7), h: u16(i + 5) };
      if (m === 0xda) return null; // começou a imagem sem dizer o tamanho
      i += 2 + u16(i + 2);
    }
    return null;
  }
  return null;
}

// Limites: um celular de 200 MP tira 16320 × 12240. Acima disso é "bomba" (feita para estourar a memória).
export const MAX_LADO = 20000;
export const MAX_PIXELS = 210e6;
export const imagemPerigosa = (d) => !!d && (d.w <= 0 || d.h <= 0 || d.w > MAX_LADO || d.h > MAX_LADO || d.w * d.h > MAX_PIXELS);

// No aparelho: confere o arquivo antes de enviar (lê só o começo). true = pode travar, recusar.
export async function arquivoPerigoso(arq) {
  try {
    if (!String(arq?.type || "").startsWith("image/") && !/\.(png|jpe?g|webp|gif)$/i.test(arq?.name || "")) return false;
    const b = new Uint8Array(await arq.slice(0, 256 * 1024).arrayBuffer());
    return imagemPerigosa(dimensoesImagem(b));
  } catch { return false; }
}

export const AVISO_TRAVA = "Essa mensagem tem caracteres feitos para travar outros aparelhos e não foi enviada.";
export const AVISO_ARQUIVO = "Este arquivo tem um tamanho de imagem fora do normal (pode travar o aparelho de quem recebe) e não foi enviado.";
