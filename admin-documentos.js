// =====================================================
// Painel: tudo o que a equipe baixa sai daqui, em PDF ou Excel, com o mesmo padrão: marca Help Floripa e Uni-lux (a dona da
// marca), quem baixou, quando e um código de autenticação registrado no servidor (função "documentos"). Conferir: pelo código
// (ou o QR Code do PDF) e, escolhendo o arquivo, se ele é o original. Sem a função publicada, o registro fica no registro de
// ações (admin_log), que só aceita o nome de quem está com a conta aberta.
// =====================================================
import { C, h, dataHora, registrar, toast, PAPEIS, pode } from "./admin-base.js?v=72";
import { chamarFuncao } from "./funcoes.js?v=9";
import { gerarXlsxMulti } from "./planilha.js?v=7";
import { relatorioPdf } from "./relatorio-pdf.js?v=1";
import { comecarDownload, salvarArquivo } from "./baixando.js?v=1";
import { definirBaixador } from "./graficos.js?v=10";

const semFuncao = (e) => !e.details?.hf && !["permission-denied", "unauthenticated", "failed-precondition", "resource-exhausted"].includes(e.code);
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const digital = async (blob) => hex(await crypto.subtle.digest("SHA-256", await blob.arrayBuffer()));
const LETRAS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const codigoDaqui = () => { const b = crypto.getRandomValues(new Uint32Array(8)), l = [...b].map((x) => LETRAS[x % LETRAS.length]).join(""); return `HF-${l.slice(0, 4)}-${l.slice(4)}`; };

// As marcas, uma vez só.
let marcas = null;
const lerMarcas = () => (marcas ||= Promise.all([["marca", "doc-marca.jpg", 1359, 272], ["unilux", "doc-unilux.jpg", 754, 240]].map(async ([nome, url, w, hh]) => {
  const r = await fetch(url); if (!r.ok) throw new Error("marca"); return [nome, { nome: nome === "marca" ? "Mk" : "Ul", dados: new Uint8Array(await r.arrayBuffer()), w, h: hh }];
})).then(Object.fromEntries).catch((e) => { marcas = null; throw new Error("Sem conexão para montar o documento. Tente de novo."); }));

async function emitir(info) {
  try { return { ...(await chamarFuncao("documentos", "emitir", info, 30000)), servidor: true }; }
  catch (e) { if (!semFuncao(e)) throw e; }
  const codigo = codigoDaqui(); await registrar("documento", codigo, `${info.titulo} (${info.formato === "pdf" ? "PDF" : "Excel"})${info.periodo ? " · " + info.periodo : ""}`);
  return { codigo, nome: C.nome || "Equipe", papel: PAPEIS[C.papel] || C.papel, em: Date.now() };
}

// formato "pdf" | "xlsx". abas e capa: como em planilha.js. Devolve o código.
export async function baixarDocumento(formato, nome, abas, capa) {
  const aviso = comecarDownload(`${capa.titulo} (${formato === "pdf" ? "PDF" : "Excel"})`);
  try { return await montarDocumento(formato, nome, abas, capa, aviso); } catch (e) { aviso.sair(); throw e; }
}
async function montarDocumento(formato, nome, abas, capa, aviso) {
  const linhas = abas.reduce((t, a) => t + a.linhas.length, 0);
  const [m, r] = await Promise.all([lerMarcas(), emitir({ titulo: capa.titulo, formato, periodo: capa.periodo || "", filtro: capa.filtro || "", linhas })]);
  const doc = { codigo: r.codigo, nome: r.nome, papel: r.papel, quando: new Date(r.em).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }) };
  let blob;
  if (formato === "pdf") {
    const qrg = await import("./qrcode-gerador.js?v=1").then((x) => x.default).catch(() => null); let qr = null;
    if (qrg) { const q = qrg(0, "M"); q.addData(`https://helpfloripa.com.br/admin.html?conferir=${doc.codigo}`); q.make(); qr = { n: q.getModuleCount(), escuro: (l, c) => q.isDark(l, c) }; }
    blob = relatorioPdf(abas, capa, doc, m, qr);
  } else blob = gerarXlsxMulti(abas, { ...capa, doc, marcas: m });
  if (r.servidor) await chamarFuncao("documentos", "fechar", { codigo: doc.codigo, sha: await digital(blob) }).catch((e) => console.warn("Documento sem a impressão digital:", e.message));
  salvarArquivo(blob, `${String(nome).replace(/[\\/:*?"<>|]+/g, "-")}-${doc.codigo}.${formato}`, aviso);
  return doc.codigo;
}
// O "Excel" de cada gráfico e as listas simples do painel.
const bonito = (n) => { const t = String(n).replace(/[-_]+/g, " ").trim(); return t[0].toUpperCase() + t.slice(1); };
definirBaixador((nome, cabecalho, linhas, grafico, capa = {}) => baixarDocumento("xlsx", nome, [{ nome: grafico?.titulo || bonito(nome), titulo: grafico?.titulo || bonito(nome), cabecalho, linhas, grafico }], { titulo: grafico?.titulo || bonito(nome), ...capa })
  .catch((e) => { console.error(e); toast(e.message || "Não foi possível baixar agora."); throw e; }));

// ---------- conferir ----------
export function conferirDocumento(codigo = "") {
  const fundo = h("div", "ad-modal-fundo"), cx = h("form", "ad-modal ad-doc"); cx.setAttribute("role", "dialog"); cx.setAttribute("aria-modal", "true"); cx.setAttribute("aria-label", "Conferir documento");
  const campo = h("input"); campo.placeholder = "HF-XXXX-XXXX"; campo.value = codigo; campo.maxLength = 16; campo.autocapitalize = "characters"; campo.autocomplete = "off"; campo.spellcheck = false; campo.setAttribute("aria-label", "Código do documento");
  const arq = h("input"); arq.type = "file"; arq.accept = ".pdf,.xlsx"; arq.hidden = true;
  const res = h("div", "ad-doc-res"); res.setAttribute("aria-live", "polite");
  const bOk = h("button", "ad-bt pri", "Conferir"), bF = h("button", "ad-bt", "Fechar"), bA = h("button", "ad-bt", "Conferir o arquivo"); bF.type = bA.type = "button"; bA.hidden = true;
  const fechar = () => fundo.remove(); bF.addEventListener("click", fechar); fundo.addEventListener("click", (e) => { if (e.target === fundo) fechar(); }); fundo.addEventListener("keydown", (e) => { if (e.key === "Escape") fechar(); });
  const lin = (k, v) => { if (!v) return ""; const d = h("div", "ad-fl"); d.append(h("span", "k", k), h("span", "v", v)); return d; };
  async function conferir(file) {
    let cod = campo.value.trim().toUpperCase().replace(/\s+/g, ""); if (/^[2-9A-Z]{8}$/.test(cod)) cod = `HF-${cod.slice(0, 4)}-${cod.slice(4)}`; campo.value = cod;
    if (!/^HF-[2-9A-Z]{4}-[2-9A-Z]{4}$/.test(cod)) { res.replaceChildren(h("p", "ad-doc-nao", "O código é no formato HF-XXXX-XXXX.")); return; }
    res.replaceChildren(h("p", null, "Conferindo…")); bOk.disabled = bA.disabled = true;
    try {
      let r; const sha = file ? await digital(file) : "";
      try { r = await chamarFuncao("documentos", "conferir", { codigo: cod, ...(sha ? { sha } : {}) }); } catch (e) { if (!semFuncao(e)) throw e; }
      if ((!r || !r.achou) && pode("dono")) { // emitido antes de a função existir: está no registro de ações
        const { fb } = C, s = await fb.getDocs(fb.query(fb.collection(fb.db, "admin_log"), fb.where("alvo", "==", cod), fb.limit(3))), d = s.docs.map((x) => x.data()).find((x) => x.acao === "documento");
        if (d) r = { achou: true, nome: d.porNome, titulo: d.detalhe, em: d.em?.toMillis?.(), igual: null };
      }
      if (!r) throw new Error("Não deu para conferir agora. Tente de novo.");
      if (!r.achou) { res.replaceChildren(h("p", "ad-doc-nao", "Este código não foi emitido pelo Help Floripa.")); bA.hidden = true; return; }
      const st = r.igual === true ? ["ad-doc-ok", "Arquivo original, sem nenhuma alteração"] : r.igual === false ? ["ad-doc-nao", "Este arquivo NÃO é o original: foi alterado depois de baixado"] : file ? ["ad-doc-nao", "Não há impressão digital deste arquivo para comparar"] : ["ad-doc-ok", "Documento emitido pelo Help Floripa"];
      res.replaceChildren(h("p", ...st), lin("Documento", r.titulo + (r.formato ? ` (${r.formato === "pdf" ? "PDF" : "Excel"})` : "")), lin("Emitido por", [r.nome, r.papel].filter(Boolean).join(" · ")), lin("Emitido em", r.em ? dataHora(r.em) : ""), lin("Período", r.periodo), lin("Filtro", r.filtro)); bA.hidden = false;
    } catch (e) { res.replaceChildren(h("p", "ad-doc-nao", e.message || "Não deu para conferir agora.")); } finally { bOk.disabled = bA.disabled = false; }
  }
  cx.addEventListener("submit", (e) => { e.preventDefault(); conferir(); }); bA.addEventListener("click", () => arq.click()); arq.addEventListener("change", () => { if (arq.files[0]) conferir(arq.files[0]); arq.value = ""; });
  const ac = h("div", "ad-acoes"); ac.append(bF, bA, bOk); cx.append(h("h3", null, "Conferir documento"), h("p", null, "O código está no rodapé de todo PDF e na capa de toda planilha."), campo, arq, res, ac);
  fundo.append(cx); document.body.append(fundo); if (codigo) conferir(); else campo.focus({ preventScroll: true });
}
