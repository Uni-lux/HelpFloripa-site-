// =====================================================
// PDF feito aqui mesmo, sem biblioteca (no app não existe "imprimir em PDF"). Folha A4, letras Helvetica (já vêm em todo
// leitor), linhas, retângulos e fotos JPEG. Medidas em pontos (72 = 1 polegada), com a origem no alto à esquerda.
// =====================================================
export const A4 = { w: 595.28, h: 841.89 };
// Largura de cada letra (milésimos do tamanho), em base 36 de duas em duas: do espaço ao ÿ (Windows-1252).
const LARG = {
  n: "7q7q9vfgfgopij5b9999atg87q997q7qfgfgfgfgfgfgfgfgfgfg7q7qg8g8g8fgs7ijijk2k2ijgzlmk27qdwijfgn5k2lmijlmk2ijgzk2ijq8ijijgz7q7q7qd1fg99fgfgdwfgfg7qfgfg6666dw66n5fgfgfgfg99dw7qfgdwk2dwdwdw9a789ag8kufg9q66fg99rsfgfg99rsij99rs9qgz9q9q666699999qfgrs99rsdw99q89qdwij7q99fgfgfgfg78fg99khaafgg800khfcb4f9999999g0ex999999a5fgn6n6n6gzijijijijijijrsk2ijijijij7q7q7q7qk2k2lmlmlmlmlmg8lmk2k2k2k2ijijgzfgfgfgfgfgfgopdwfgfgfgfg7q7q7q7qfgfgfgfgfgfgfgf9gzfgfgfgfgdwfgdw",
  b: "7q99d6fgfgopk26m9999atg87q997q7qfgfgfgfgfgfgfgfgfgfg9999g8g8g8gzr3k2k2k2k2ijgzlmk27qfgk2gzn5k2lmijlmk2ijgzk2ijq8ijijgz997q99g8fg99fggzfggzfg99gzgz7q7qfg7qopgzgzgzgzatfg99gzfglmfgfgdwat7satg8kufg9q7qfgdwrsfgfg99rsij99rs9qgz9q9q7q7qdwdw9qfgrs99rsfg99q89qdwij7q99fgfgfgfg7sfg99khaafgg800khfcb4f9999999g0fg999999a5fgn6n6n6gzk2k2k2k2k2k2rsk2ijijijij7q7q7q7qk2k2lmlmlmlmlmg8lmk2k2k2k2ijijgzfgfgfgfgfgfgopfgfgfgfgfg7q7q7q7qgzgzgzgzgzgzgzf9gzgzgzgzgzfggzfg"
};
const ESPECIAIS = { "€": 128, "‚": 130, "„": 132, "…": 133, "†": 134, "‰": 137, "Š": 138, "‹": 139, "Œ": 140, "‘": 145, "’": 146, "“": 147, "”": 148, "•": 149, "–": 150, "—": 151, "™": 153, "š": 154, "›": 155, "œ": 156, "−": 45, "\u00a0": 32, "\u202f": 32, "★": 42 };
// Texto → bytes do Windows-1252 (o que não existe nele, como emoji, sai).
const bytes = (t) => [...String(t ?? "").normalize("NFC")].map((c) => { const k = c.codePointAt(0); return ESPECIAIS[c] ?? (k === 10 || k === 9 ? 32 : (k >= 32 && k < 127) || (k >= 160 && k < 256) ? k : 0); }).filter(Boolean);
export const larguraTexto = (t, tam, negrito = false) => bytes(t).reduce((s, b) => s + parseInt(LARG[negrito ? "b" : "n"].substr((b - 32) * 2, 2), 36), 0) * tam / 1000;
export function cortar(t, larg, tam, negrito) { t = String(t ?? ""); if (larguraTexto(t, tam, negrito) <= larg) return t; while (t && larguraTexto(t + "…", tam, negrito) > larg) t = t.slice(0, -1); return t.trimEnd() + "…"; }
export function quebrar(t, larg, tam, negrito) { const l = []; let a = ""; for (const p of String(t ?? "").split(/\s+/)) { const x = a ? a + " " + p : p; if (a && larguraTexto(x, tam, negrito) > larg) { l.push(a); a = p; } else a = x; } if (a) l.push(a); return l; }
const n2 = (v) => (Math.round(v * 100) / 100).toString();
const cor3 = (hex) => [1, 3, 5].map((i) => n2(parseInt(hex.slice(i, i + 2), 16) / 255)).join(" ");

export class Pdf {
  constructor({ titulo = "", autor = "", assunto = "" } = {}) { this.info = { titulo, autor, assunto }; this.pags = []; this.imgs = new Map(); }
  pagina() { this.o = []; this.pags.push(this.o); return this; }
  // alinha: "e" | "d" (x é a ponta direita) | "c". rot em graus.
  texto(x, y, t, { tam = 10, b = false, cor = "#111418", alinha = "e", rot = 0 } = {}) {
    const w = alinha === "e" ? 0 : larguraTexto(t, tam, b), xx = alinha === "d" ? x - w : alinha === "c" ? x - w / 2 : x, a = rot * Math.PI / 180, c = n2(Math.cos(a)), s = n2(Math.sin(a));
    const esc = bytes(t).map((k) => (k === 40 || k === 41 || k === 92 ? "\\" + String.fromCharCode(k) : k > 126 ? "\\" + k.toString(8).padStart(3, "0") : String.fromCharCode(k))).join("");
    this.o.push(`BT /${b ? "F2" : "F1"} ${tam} Tf ${cor3(cor)} rg ${c} ${s} ${n2(-Math.sin(a))} ${c} ${n2(xx)} ${n2(A4.h - y)} Tm (${esc}) Tj ET`); return this;
  }
  ret(x, y, w, h, cor) { this.o.push(`${cor3(cor)} rg ${n2(x)} ${n2(A4.h - y - h)} ${n2(w)} ${n2(h)} re f`); return this; }
  caminho(pts, { cor = "#111418", larg = 1, traco = 0, cheio = "" } = {}) {
    const d = pts.map(([x, y], i) => `${n2(x)} ${n2(A4.h - y)} ${i ? "l" : "m"}`).join(" ");
    this.o.push(cheio ? `${cor3(cheio)} rg ${d} h f` : `q 1 J 1 j ${cor3(cor)} RG ${larg} w ${traco ? `[${traco} ${traco * 1.4}] 0 d ` : ""}${d} S Q`); return this;
  }
  linha(x1, y1, x2, y2, cor = "#dde1e4", larg = 0.6) { return this.caminho([[x1, y1], [x2, y2]], { cor, larg }); }
  // foto: { nome, dados: Uint8Array (JPEG), w, h }
  foto(f, x, y, w, h) { this.imgs.set(f.nome, f); this.o.push(`q ${n2(w)} 0 0 ${n2(h)} ${n2(x)} ${n2(A4.h - y - h)} cm /${f.nome} Do Q`); return this; }
  gerar() {
    const enc = new TextEncoder(), partes = [], pos = []; let tam = 0;
    const por = (x) => { const b = typeof x === "string" ? enc.encode(x) : x; partes.push(b); tam += b.length; };
    const obj = (n, corpo, fluxo) => { pos[n] = tam; por(`${n} 0 obj\n`); if (fluxo) { por(`<< ${corpo} /Length ${fluxo.length} >>\nstream\n`); por(fluxo); por("\nendstream"); } else por(corpo); por("\nendobj\n"); };
    const hex = (t) => "<FEFF" + [...String(t)].flatMap((c) => c.split("")).map((c) => c.charCodeAt(0).toString(16).padStart(4, "0")).join("") + ">"; // texto em UTF-16
    por("%PDF-1.4\n"); por(new Uint8Array([37, 226, 227, 207, 211, 10]));
    const imgs = [...this.imgs.values()], P0 = 6 + imgs.length, np = this.pags.length, d = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 14);
    obj(1, "<< /Type /Catalog /Pages 2 0 R /Lang (pt-BR) >>");
    obj(2, `<< /Type /Pages /Count ${np} /Kids [${this.pags.map((_, i) => `${P0 + i * 2} 0 R`).join(" ")}] >>`);
    for (const [n, f] of [[3, "Helvetica"], [4, "Helvetica-Bold"]]) obj(n, `<< /Type /Font /Subtype /Type1 /BaseFont /${f} /Encoding /WinAnsiEncoding >>`);
    obj(5, `<< /Title ${hex(this.info.titulo)} /Author ${hex(this.info.autor)} /Subject ${hex(this.info.assunto)} /Creator ${hex("Help Floripa")} /Producer ${hex("Help Floripa, uma marca da Uni-lux")} /CreationDate (D:${d}Z) >>`);
    imgs.forEach((f, i) => obj(6 + i, `/Type /XObject /Subtype /Image /Width ${f.w} /Height ${f.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode`, f.dados));
    const res = `/Resources << /Font << /F1 3 0 R /F2 4 0 R >>${imgs.length ? ` /XObject << ${imgs.map((f, i) => `/${f.nome} ${6 + i} 0 R`).join(" ")} >>` : ""} >>`;
    this.pags.forEach((o, i) => { obj(P0 + i * 2, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4.w} ${A4.h}] ${res} /Contents ${P0 + i * 2 + 1} 0 R >>`); obj(P0 + i * 2 + 1, "", enc.encode(o.join("\n"))); });
    const total = P0 + np * 2, x = tam;
    por(`xref\n0 ${total}\n0000000000 65535 f \n${pos.slice(1).map((p) => String(p).padStart(10, "0") + " 00000 n \n").join("")}trailer\n<< /Size ${total} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${x}\n%%EOF\n`);
    return new Blob(partes, { type: "application/pdf" });
  }
}
