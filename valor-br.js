// Valor em reais digitado pela pessoa → número (22/12/2026). Aceita vírgula OU ponto nos centavos: o teclado de números de
// muitos Androids só tem o ponto, e "50.00" virava 5000. NaN = não é um valor (quem chama avisa, nunca adivinha).
// "1.500" (ponto e 3 números) é mil e quinhentos, como se escreve aqui.
export function valorBR(texto) {
  const t = String(texto ?? "").replace(/R\$/i, "").replace(/[\s\u00a0]/g, "");
  if (!/^\d[\d.,]*$/.test(t)) return NaN;
  const v = t.lastIndexOf(","), p = t.lastIndexOf(".");
  let n;
  if (v < 0 && p < 0) n = t;
  else if (v >= 0 && p >= 0) { // os dois: o último separa os centavos, o outro separa os milhares
    const dec = v > p ? "," : ".", mil = dec === "," ? "." : ",";
    const [int, cent, ...mais] = t.split(dec);
    if (mais.length || cent.includes(mil) || !int.split(mil).every((g, i) => (i ? /^\d{3}$/ : /^\d{1,3}$/).test(g))) return NaN;
    n = int.split(mil).join("") + "." + cent;
  } else {
    const sep = v >= 0 ? "," : ".", g = t.split(sep);
    if (g.length > 2 || (sep === "." && /^\d{3}$/.test(g[1]) && g[0].length <= 3 && g[0] !== "0")) {
      if (sep === "," || !g.every((x, i) => (i ? /^\d{3}$/ : /^\d{1,3}$/).test(x))) return NaN;
      n = g.join("");
    } else n = g[0] + "." + (g[1] || "0");
  }
  return Math.round(Number(n) * 100) / 100;
}
