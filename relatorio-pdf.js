// =====================================================
// Relatório em PDF do painel, no estilo da casa: preto e branco, um azul só. Recebe as mesmas abas e capa da planilha
// (planilha.js), então os dois saem com os mesmos números. Em toda página: marca Help Floripa, Uni-lux (dona da marca),
// quem emitiu, código de autenticação e a marca d'água. Sem dependências além do pdf.js.
// =====================================================
import { Pdf, A4, larguraTexto, cortar, quebrar } from "./pdf.js?v=1";
const M = 42, L = A4.w - M * 2, FIM = A4.h - 62; // margem, largura útil e onde o texto para (rodapé)
const TINTA = "#111418", CINZA = "#66717a", FIO = "#dde1e4", AZUL = "#0087c2", CORES = [AZUL, "#111418", "#8a97a1", "#4db3dc", "#4a555e"];
const VERDE = "#0c8a3e", VERMELHO = "#c62828";
const num = (v, cas) => Number(v).toLocaleString("pt-BR", cas ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumFractionDigits: 1 });
const valor = (v, titulo = "") => (typeof v === "number" ? (/R\$/.test(titulo) ? "R$ " + num(v, true) : num(v)) : String(v ?? ""));

// doc: { codigo, nome, papel, quando }. marcas: { marca, unilux } (fotos do pdf.js). qr: { n, escuro(l, c) } ou null.
export function relatorioPdf(abas, capa, doc, marcas, qr = null) {
  const pdf = new Pdf({ titulo: capa.titulo, autor: doc.nome, assunto: `${capa.periodo || ""} · código ${doc.codigo}` });
  let y = 0;
  const nova = () => {
    pdf.pagina();
    // Marca d'água, por baixo de tudo: quem baixou e o código.
    const t = `Help Floripa · ${doc.nome} · ${doc.codigo}`, passo = larguraTexto(t, 13) + 50;
    for (let i = 0, py = 60; py < A4.h + 260; py += 118, i++) for (let px = -80 - (i % 2) * passo / 2; px < A4.w; px += passo) pdf.texto(px, py, t, { tam: 13, cor: "#f0f2f3", rot: 24 });
    if (pdf.pags.length > 1) { const m = marcas.marca; pdf.foto(m, M, 30, 15 * m.w / m.h, 15); pdf.texto(A4.w - M, 41, cortar(capa.titulo, 300, 8.5), { tam: 8.5, cor: CINZA, alinha: "d" }); pdf.linha(M, 52, A4.w - M, 52); y = 74; }
  };
  const cabe = (h) => { if (y + h > FIM) nova(); };
  const secao = (t, sub, h = 0) => { cabe(34 + h); pdf.texto(M, y + 10, t, { tam: 12.5, b: true }); y += 16; if (sub) { pdf.texto(M, y + 9, cortar(sub, L, 8.5), { tam: 8.5, cor: CINZA }); y += 13; } y += 8; };
  // Tabela: cols = [{ t, w, d (à direita) }]. O cabeçalho se repete quando muda de página.
  const tabela = (x, cols, linhas, { alt = 17, sozinha = true } = {}) => {
    const W = cols.reduce((s, c) => s + c.w, 0);
    const cab = () => { let cx = x; cols.forEach((c) => { pdf.texto(c.d ? cx + c.w - 4 : cx + 4, y + 9, cortar(c.t, c.w - 8, 7.5, true), { tam: 7.5, b: true, cor: CINZA, alinha: c.d ? "d" : "e" }); cx += c.w; }); y += 14; pdf.linha(x, y, x + W, y, TINTA, 0.9); };
    if (sozinha) cabe(14 + alt * Math.min(3, linhas.length)); cab();
    linhas.forEach((l) => {
      if (sozinha && y + alt > FIM) { nova(); cab(); }
      let cx = x; cols.forEach((c, i) => { const v = l[i], o = v && typeof v === "object" ? v : { t: valor(v, c.t) }; pdf.texto(c.d ? cx + c.w - 4 : cx + 4, y + alt - 5.5, cortar(o.t, c.w - 8, 8.8, o.b), { tam: 8.8, b: o.b, cor: o.cor || TINTA, alinha: c.d ? "d" : "e" }); cx += c.w; });
      y += alt; pdf.linha(x, y, x + W, y);
    });
  };

  // ---------- 1ª página: marcas, título, quem emitiu e o código ----------
  nova();
  { const m = marcas.marca, u = marcas.unilux, uh = 22, uw = uh * u.w / u.h; pdf.foto(m, M, 34, 30 * m.w / m.h, 30); pdf.foto(u, A4.w - M - uw, 38, uw, uh); pdf.texto(A4.w - M - uw - 8, 54, "uma marca da", { tam: 8, cor: CINZA, alinha: "d" }); }
  pdf.ret(M, 78, L, 2.4, TINTA); pdf.ret(M, 78, 64, 2.4, AZUL);
  y = 104; const temQr = qr ? 92 : 0;
  quebrar(capa.titulo, L - temQr, 22, true).forEach((t) => { pdf.texto(M, y + 10, t, { tam: 22, b: true }); y += 26; });
  if (capa.descricao) { quebrar(capa.descricao, L - temQr, 10).forEach((t) => { pdf.texto(M, y + 4, t, { tam: 10, cor: CINZA }); y += 14; }); }
  y += 10; const topoInfo = y;
  [["Período", capa.periodo], ["Filtro", capa.filtro], ["Emitido por", `${doc.nome} · ${doc.papel}`], ["Emitido em", `${doc.quando} (horário de Brasília)`], ["Autenticação", doc.codigo]].filter(([, v]) => v).forEach(([k, v]) => {
    pdf.texto(M, y + 8, k, { tam: 8.5, cor: CINZA }); pdf.texto(M + 74, y + 8, cortar(v, L - 74 - temQr, 9.5, k === "Autenticação"), { tam: 9.5, b: k === "Autenticação" }); y += 15.5;
  });
  if (qr) { const t = 74, k = t / qr.n, x0 = A4.w - M - t, y0 = topoInfo - 2; for (let l = 0; l < qr.n; l++) for (let c = 0, i; c < qr.n; c++) if (qr.escuro(l, c)) { i = c; while (c < qr.n && qr.escuro(l, c)) c++; pdf.ret(x0 + i * k, y0 + l * k, (c - i) * k + 0.15, k + 0.15, TINTA); } pdf.texto(x0 + t / 2, y0 + t + 9, "conferir", { tam: 7, cor: CINZA, alinha: "c" }); y = Math.max(y, y0 + t + 12); }
  pdf.texto(M, y + 10, "Documento registrado no Help Floripa. Para conferir: Painel › Relatórios › Conferir documento, com o código ou o arquivo.", { tam: 8, cor: CINZA });
  y += 34;

  // ---------- números principais ----------
  const ind = (capa.indicadores || []).filter((l) => l && l[0]);
  if (ind.length) {
    const temAntes = ind.some((l) => typeof l[2] === "number");
    // Os quatro primeiros em destaque.
    const des = (capa.destaques || ind.slice(0, 4)).slice(0, 4), w = L / des.length;
    des.forEach(([nome, v], i) => { const x = M + w * i; if (i) pdf.linha(x, y, x, y + 40); quebrar(nome, w - 18, 8).slice(0, 2).forEach((t, k) => pdf.texto(x + (i ? 10 : 0), y + 7 + k * 9.5, t, { tam: 8, cor: CINZA })); const tx = valor(v, nome); pdf.texto(x + (i ? 10 : 0), y + 39, tx, { tam: larguraTexto(tx, 19, true) > w - 14 ? 14 : 19, b: true }); });
    y += 62;
    const grupos = capa.grupos || [["", ind]];
    secao("Números principais", temAntes ? "Comparação com o período anterior, do mesmo tamanho" : "");
    grupos.forEach(([nome, l]) => {
      if (!l.length) return;
      const cols = temAntes ? [{ t: nome || "Indicador", w: L - 270 }, { t: "Período", w: 90, d: 1 }, { t: "Anterior", w: 90, d: 1 }, { t: "Variação", w: 90, d: 1 }] : [{ t: nome || "Indicador", w: L - 130 }, { t: "Valor", w: 130, d: 1 }];
      tabela(M, cols, l.map(([rot, v, a, bom]) => {
        const r = [rot, { t: valor(v, rot) || "–", b: true }]; if (!temAntes) return r;
        const d = typeof v === "number" && typeof a === "number" ? v - a : 0, p = d ? (a ? `${d > 0 ? "+" : "–"}${num(Math.round(Math.abs(d / a) * 100))}%` : "+" + num(d)) : typeof a === "number" ? "igual" : "";
        return [...r, valor(a, rot) || "–", { t: p, cor: !d || !bom ? CINZA : Math.sign(d) === bom ? VERDE : VERMELHO }];
      }));
      y += 12;
    });
    y += 6;
  }

  // ---------- uma seção por aba: gráfico e números ----------
  abas.forEach((a) => {
    const cols = a.cabecalho || [], linhas = a.linhas || [], nums = cols.map((_, c) => c > 0 && linhas.some((l) => typeof l[c] === "number"));
    if (a.grafico && !linhas.some((l) => l.slice(1).some((v) => Number(v)))) { secao(a.titulo || a.nome, a.sub, 20); pdf.texto(M, y + 6, "Sem movimento no período.", { tam: 9, cor: CINZA }); y += 28; return; }
    if (!linhas.length || !a.grafico) {
      secao(a.titulo || a.nome, a.sub, 40); if (!linhas.length) { pdf.texto(M, y + 6, "Sem dados no período.", { tam: 9, cor: CINZA }); y += 26; return; }
      const w1 = nums.some(Boolean) ? L - 80 * (cols.length - 1) : L / cols.length; tabela(M, cols.map((t, i) => ({ t, w: i ? (nums.some(Boolean) ? 80 : L / cols.length) : w1, d: nums[i] })), linhas); y += 20; return;
    }
    const tipo = a.grafico.tipo, muitas = linhas.length > 12, larga = tipo === "linha" || muitas && tipo !== "barra";
    if (larga) { // série no tempo: o gráfico na folha toda (dia a dia completo fica na planilha)
      secao(a.titulo || a.nome, a.sub, 150); const total = nums[1] && a.total !== false ? linhas.reduce((s, l) => s + (Number(l[1]) || 0), 0) : null;
      if (total != null) pdf.texto(A4.w - M, y - 12, `Total: ${valor(total, cols[1])}`, { tam: 9, b: true, alinha: "d" });
      grafico(M, y, L, 128, tipo === "linha" ? "linha" : "coluna", cols, linhas); y += 128 + (cols.length > 2 ? 14 : 0) + 24; return;
    }
    // poucas categorias: gráfico à esquerda, números à direita (as 10 maiores)
    const v = linhas.slice(0, 10), resto = linhas.slice(10), t = resto.length ? [...v, [`Outros (${num(resto.length)})`, ...cols.slice(1).map((_, c) => resto.reduce((s, l) => s + (Number(l[c + 1]) || 0), 0))]] : v;
    const alt = Math.max(112, 14 + t.length * 15 + 4), wg = L * 0.5; secao(a.titulo || a.nome, a.sub, alt);
    grafico(M, y, wg, tipo === "barra" ? v.length * 15 + 14 : alt - 8, tipo === "barra" ? "barra" : "coluna", cols, tipo === "barra" ? v : t); const y0 = y, wt = L - wg - 24, soma = t.reduce((s, l) => s + (Number(l[1]) || 0), 0), pct = cols.length === 2 && soma > 0 && a.total !== false;
    tabela(M + wg + 24, [{ t: cols[0], w: wt - (pct ? 96 : 66 * (cols.length - 1)) }, ...cols.slice(1).map((c) => ({ t: c, w: 66, d: 1 })), ...(pct ? [{ t: "%", w: 30, d: 1 }] : [])], t.map((l) => (pct ? [...l, { t: num(Math.round((Number(l[1]) || 0) / soma * 100)) + "%", cor: CINZA }] : l)), { alt: 15, sozinha: false });
    y = y0 + alt + 18;
  });

  function grafico(x, y0, w, h, tipo, cols, linhas) {
    const S = cols.slice(1).map((_, c) => linhas.map((l) => Number(l[c + 1]) || 0)), max = Math.max(1, ...S.flat()), dinheiro = /R\$/.test(cols[1] || ""), curto = (v) => (v >= 1e6 ? num(v / 1e6) + " mi" : v >= 1e4 ? num(v / 1e3) + " mil" : num(v));
    if (tipo === "barra") {
      const lab = Math.min(w * 0.42, Math.max(...linhas.map((l) => larguraTexto(l[0], 8))) + 8), passo = Math.min(20, h / linhas.length), bar = Math.min(10, passo * 0.6);
      linhas.forEach((l, i) => { const yy = y0 + i * passo, v = S[0][i], bw = (w - lab - 46) * v / max; pdf.texto(x, yy + bar / 2 + 3 + 2, cortar(l[0], lab - 6, 8), { tam: 8 }); pdf.ret(x + lab, yy + 2, Math.max(0.8, bw), bar, AZUL); pdf.texto(x + lab + bw + 5, yy + bar / 2 + 5, curto(v), { tam: 7.5, cor: CINZA }); });
      return;
    }
    // Eixo com números redondos: 1, 2, 2,5 ou 5 vezes 10^n.
    const alvo = max / 4, p10 = 10 ** Math.floor(Math.log10(alvo)), passo = Math.max(dinheiro ? 0 : 1, [1, 2, 2.5, 5, 10].map((k) => k * p10).find((k) => k >= alvo)), topo = Math.ceil(max / passo) * passo;
    const esq = larguraTexto(curto(topo), 7.5) + 8, gx = x + esq, gw = w - esq, gh = h - 16, Y = (v) => y0 + 4 + (gh - 4) * (1 - v / topo);
    for (let v = 0; v <= topo + 1e-9; v += passo) { pdf.linha(gx, Y(v), gx + gw, Y(v), v ? "#e8ebed" : "#9aa4ab", v ? 0.5 : 0.8); pdf.texto(gx - 5, Y(v) + 2.6, curto(v), { tam: 7.5, cor: CINZA, alinha: "d" }); }
    const n = linhas.length, cada = gw / n, maiorRot = Math.max(...linhas.map((l) => larguraTexto(l[0], 7.5))), pulo = tipo === "linha" ? Math.max(1, Math.ceil((maiorRot + 8) / cada)) : 1;
    linhas.forEach((l, i) => { if (i % pulo) return; pdf.texto(gx + cada * (i + 0.5), y0 + h - 3, cortar(l[0], Math.max(cada * pulo - 2, 12), 7.5), { tam: 7.5, cor: CINZA, alinha: "c" }); });
    if (tipo === "linha") S.forEach((s, k) => { const pts = s.map((v, i) => [gx + cada * (i + 0.5), Y(v)]); if (!k && S.length === 1) pdf.caminho([[pts[0][0], Y(0)], ...pts, [pts.at(-1)[0], Y(0)]], { cheio: "#e6f3f9" }); pdf.caminho(pts.length > 1 ? pts : [pts[0], [pts[0][0] + 0.1, pts[0][1]]], { cor: k ? "#8a97a1" : AZUL, larg: k ? 1 : 1.6, traco: k ? 3 : 0 }); });
    else S.forEach((s, k) => s.forEach((v, i) => { const bw = Math.min(26, cada * 0.62 / S.length), bx = gx + cada * (i + 0.5) - bw * S.length / 2 + bw * k; if (v) { pdf.ret(bx, Y(v), bw, Y(0) - Y(v), CORES[k]); if (n <= 12) pdf.texto(bx + bw / 2, Y(v) - 3, curto(v), { tam: 7, cor: CINZA, alinha: "c" }); } }));
    if (S.length > 1) { let lx = gx; cols.slice(1).forEach((c, k) => { pdf.ret(lx, y0 + h + 5, 10, 3, tipo === "linha" && k ? "#8a97a1" : CORES[k]); pdf.texto(lx + 14, y0 + h + 9.5, c, { tam: 8, cor: CINZA }); lx += larguraTexto(c, 8) + 30; }); }
  }

  // Rodapé em todas as páginas, com o total certo.
  const total = pdf.pags.length;
  pdf.pags.forEach((o, i) => { pdf.o = o; pdf.linha(M, A4.h - 44, A4.w - M, A4.h - 44); pdf.texto(M, A4.h - 32, "Help Floripa, uma marca da Uni-lux · CNPJ 61.935.934/0001-00 · helpfloripa.com.br", { tam: 7.5, cor: CINZA }); pdf.texto(M, A4.h - 21, cortar(`Emitido por ${doc.nome} em ${doc.quando} · ${doc.codigo} · Uso interno da equipe`, L - 80, 7.5), { tam: 7.5, cor: CINZA }); pdf.texto(A4.w - M, A4.h - 32, `Página ${i + 1} de ${total}`, { tam: 7.5, b: true, alinha: "d" }); });
  return pdf.gerar();
}
