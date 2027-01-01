// Nomes no padrão (pedido do dono, 01/01/2027): tamanho máximo e arrumação do que as pessoas escrevem no nome do negócio, do item e do anúncio. Sem dependências:
// usado no site e copiado para functions/ (o servidor confere com as mesmas contas). Nome que já existia maior continua valendo até a pessoa mudar.
export const LIMITE_NOME = { negocio: 45, item: 50, anuncio: 60 };
const PEQUENAS = /^(de|da|do|das|dos|e|a|o|em|na|no|para|com)$/i;
const EMOJI = /\p{Extended_Pictographic}(\p{M}|\u200d\p{Extended_Pictographic}|[\u{1F3FB}-\u{1F3FF}])*/gu;
/** "LOJA   DA  MARIAAAAA!!!! 🔥🔥🔥" → "Loja da Maria! 🔥". Sigla e nome curto em maiúsculas (SENAI, CVC) ficam como estão. */
export function arrumarNome(v) {
  let t = String(v ?? "").normalize("NFC").replace(/\s+/g, " ").trim(), emojis = 0;
  t = t.replace(EMOJI, (e) => (/^\d|^[©®™]/.test(e) ? e : ++emojis > 1 ? "" : e)); // um emoji só
  t = t.replace(/(\p{L})\1{3,}/giu, "$1").replace(/([!?*.,;:_~=+#@$%&|/\\-])\1+/g, "$1").replace(/\s+/g, " ").trim(); // 4 letras iguais ou sinais repetidos
  const letras = t.match(/\p{L}/gu) || [];
  if (letras.length > 12 && / /.test(t) && t === t.toUpperCase()) t = t.toLowerCase().split(" ").map((p, i) => (i && PEQUENAS.test(p) ? p : p.replace(/\p{L}/u, (c) => c.toUpperCase()))).join(" ");
  return t;
}
/** O que há de errado com o nome novo ("" = está certo). tipo: negocio | item | anuncio. */
export function erroNome(t, tipo) {
  if (Array.from(t).length > LIMITE_NOME[tipo]) return `no máximo ${LIMITE_NOME[tipo]} letras.`;
  if (t && !/[\p{L}\p{N}]/u.test(t)) return "use letras ou números.";
  if (t.split(/[\s/-]/).some((p) => Array.from(p).length > 24)) return "separe as palavras com espaço.";
  if (tipo !== "item" && (/https?:|www\./i.test(t) || /\(?\d{2}\)?[\s.-]?9?\d{4}[\s.-]?\d{4}/.test(t))) return "telefone e link vão nos campos próprios.";
  return "";
}
