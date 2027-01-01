// Nome do imóvel em todas as telas (pedido do dono, 01/01/2027: "melhora os imóveis sem título"). O título que a pessoa escreveu vale sempre; sem ele, o
// nome é montado só com o que está no anúncio: "Casa com 3 quartos para alugar", "Terreno de 300 m² à venda". Nada é gravado: escreveu um título, ele aparece.
const TIPO = { apartamento: "Apartamento", casa: "Casa", kitnet: "Kitnet", terreno: "Terreno", comercial: "Imóvel comercial" };
const FIM = { aluguel: "para alugar", venda: "à venda", temporada: "para temporada" };
const MAX = 60; // o mesmo limite do título (LIMITE_NOME.anuncio)
/** O nome montado com os dados do anúncio, sem olhar o título. */
export function nomeMontado(a) {
  const proprio = String((a?.categoria === "outros" && a.categoriaPersonalizada) || "").replace(/\s+/g, " ").trim();
  const tipo = proprio ? proprio[0].toUpperCase() + proprio.slice(1) : (Object.hasOwn(TIPO, a?.categoria) && TIPO[a.categoria]) || "Imóvel";
  const q = Math.floor(Number(a?.quartos)) || 0, m2 = Number(a?.area) || 0, fim = (Object.hasOwn(FIM, a?.finalidade) && FIM[a.finalidade]) || "";
  const detalhe = q > 0 && !["terreno", "comercial", "kitnet"].includes(a.categoria) ? `com ${q} ${q === 1 ? "quarto" : "quartos"}` : m2 > 0 ? `de ${m2.toLocaleString("pt-BR")} m²` : "";
  const inteiro = [tipo, detalhe, fim].filter(Boolean).join(" ");
  return inteiro.length <= MAX ? inteiro : [tipo, fim].filter(Boolean).join(" ");
}
/** O nome para mostrar. Título só com espaço ou sinais (".", "-") conta como sem título. */
export function nomeImovel(a) {
  const t = String(a?.titulo ?? "").trim();
  return /[\p{L}\p{N}]/u.test(t) ? t : nomeMontado(a);
}
