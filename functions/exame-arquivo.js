// =====================================================
// Exame de documentos (22/12/2026): PDF, Word, Excel, PowerPoint e texto enviados nas conversas. Sem dependências de fora.
// NÃO é um antivírus: não reconhece vírus pelo nome. Recusa o que um documento usa para atacar (programa, macro, script,
// arquivo escondido, ligação automática com outro site) e tudo o que não dá para abrir e conferir por dentro.
// Só entra o que está na lista; na dúvida, recusa.
//   examinar(bytes, nome) → { ok: true, tipo } | { ok: false, motivo, grave }
//     grave = tem algo ativo ou disfarçado (conta como tentativa); sem grave = só não deu para conferir.
// =====================================================
import { inflateSync, inflateRawSync, constants } from "node:zlib";

export const MAX_DOC = 20 * 1024 * 1024;
export const TIPOS_DOC = {
  pdf: { mime: "application/pdf", nome: "PDF" },
  docx: { mime: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", nome: "Word", raiz: "word/document.xml", principal: "wordprocessingml.document.main+xml" },
  xlsx: { mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", nome: "Excel", raiz: "xl/workbook.xml", principal: "spreadsheetml.sheet.main+xml" },
  pptx: { mime: "application/vnd.openxmlformats-officedocument.presentationml.presentation", nome: "PowerPoint", raiz: "ppt/presentation.xml", principal: "presentationml.presentation.main+xml" },
  txt: { mime: "text/plain; charset=utf-8", nome: "Texto" }
};
export const extensao = (nome) => (/\.([a-z0-9]{1,8})\s*$/i.exec(String(nome || ""))?.[1] || "").toLowerCase();

const MAX_ABERTO = 250 * 1024 * 1024;  // soma do que sai das partes comprimidas (contra "bomba")
const MAX_PARTE = 80 * 1024 * 1024;
const bom = (tipo) => ({ ok: true, tipo });
const mau = (motivo, grave = false) => ({ ok: false, motivo, grave });
const SEM_CONFERIR = "Não deu para conferir este arquivo por dentro.";
class Recusa extends Error { constructor(motivo, grave = false) { super(motivo); this.grave = grave; } }

export function examinar(b, nome) {
  const ext = extensao(nome);
  if (!TIPOS_DOC[ext]) return mau("Este tipo de arquivo não é aceito.");
  if (!b?.length) return mau("O arquivo está vazio.");
  if (b.length > MAX_DOC) return mau("O arquivo passa de 20 MB.");
  try {
    if (ext === "pdf") examinarPdf(b);
    else if (ext === "txt") examinarTexto(b);
    else examinarOffice(b, ext, { aberto: 0 }, 0);
    return bom(ext);
  } catch (e) {
    if (e instanceof Recusa) return mau(e.message, e.grave);
    return mau(SEM_CONFERIR); // estrutura quebrada: na dúvida, não passa
  }
}

// ---------- texto ----------
function examinarTexto(b) {
  if (assinaturaDePrograma(b)) throw new Recusa("O conteúdo não é um texto.", true);
  if (b.includes(0)) throw new Recusa("O conteúdo não é um texto simples.");
}
function assinaturaDePrograma(b) {
  const h = b.subarray(0, 4).toString("latin1");
  return h.startsWith("MZ") || h === "\x7fELF" || h.startsWith("PK") || h === "Rar!" || h.startsWith("7z") || h === "\xca\xfe\xba\xbe" || h === "\xcf\xfa\xed\xfe" || h === "\xd0\xcf\x11\xe0" || h === "dex\n";
}

// ---------- PDF ----------
// Nomes que fazem o PDF agir sozinho, levar arquivos escondidos ou mandar dados para fora. Um nome pode vir disfarçado com
// código (/J#61vaScript): é decodificado antes. São procurados no arquivo inteiro e em todas as partes comprimidas.
const PDF_ATIVO = [
  ["JavaScript", "tem um programa (JavaScript) dentro"],
  ["Launch", "tenta abrir um programa no aparelho"],
  ["EmbeddedFile", "leva outro arquivo escondido dentro"],
  ["EmbeddedFiles", "leva outro arquivo escondido dentro"],
  ["GoToE", "leva outro arquivo escondido dentro"],
  ["GoToR", "tenta abrir outro arquivo"],
  ["RichMedia", "tem conteúdo que roda sozinho"],
  ["Rendition", "tem conteúdo que roda sozinho"],
  ["SubmitForm", "manda o que for digitado para outro site"],
  ["ImportData", "tenta ler arquivos do aparelho"],
  ["XFA", "tem um formulário com programas dentro"]
];
const MAX_TEMPO = 25000; // arquivo montado para prender o servidor
const reAtivo = new RegExp(`/(${PDF_ATIVO.map(([n]) => n).join("|")})(?=[\\s()<>\\[\\]{}/%]|$)`);
const semDisfarce = (t) => (t.includes("#") ? t.replace(/#([0-9a-fA-F]{2})/g, (_, h) => String.fromCharCode(parseInt(h, 16))) : t);
function procurarAtivo(bruto) {
  const t = semDisfarce(bruto), m = reAtivo.exec(t);
  if (m) throw new Recusa(`Este PDF ${PDF_ATIVO.find(([n]) => n === m[1])[1]}.`, true);
  if (/\/URI\s*\(\s*(file|javascript|data|vbscript|intent|content):/i.test(t)) throw new Recusa("Este PDF tem um link que abre um arquivo ou programa.", true);
  if (/\/OpenAction\s*<<[^>]{0,300}\/S\s*\/URI\b/.test(t)) throw new Recusa("Este PDF abre outro site sozinho.", true);
}
function abrirParte(dados, limite) {
  // Z_SYNC_FLUSH: aceita parte cortada no fim (comum em PDF) e lê o que der.
  return inflateSync(dados, { finishFlush: constants.Z_SYNC_FLUSH, maxOutputLength: Math.max(1, limite) });
}
export function examinarPdf(b) {
  if (b.subarray(0, 5).toString("latin1") !== "%PDF-") throw new Recusa("O conteúdo não é um PDF de verdade.", assinaturaDePrograma(b));
  const t = b.toString("latin1");
  if (!t.slice(-4096).includes("%%EOF")) throw new Recusa("O PDF está incompleto ou tem algo grudado no fim.");
  procurarAtivo(t);
  const claro = semDisfarce(t), cifrado = /\/Encrypt(?=[\s<\d])/.test(claro), comeco = Date.now();
  let aberto = 0, partes = 0, comObjetos = 0, fim = -1;
  const re = /stream(\r\n|\n|\r)/g;
  for (let m; (m = re.exec(t));) {
    if (t.slice(m.index - 3, m.index) === "end") continue;
    if (++partes > 60000 || Date.now() - comeco > MAX_TEMPO) throw new Recusa(SEM_CONFERIR);
    // O dicionário que descreve a parte vem logo antes.
    const antes = t.slice(Math.max(0, m.index - 65536), m.index), dic = semDisfarce(antes.slice(Math.max(0, antes.lastIndexOf("obj"))));
    // Parte que guarda outros objetos do PDF: se não der para abrir, algo pode estar escondido ali.
    const objetos = /\/ObjStm\b/.test(dic) || (/\/First\b/.test(dic) && /\/N\b/.test(dic));
    if (objetos) comObjetos++;
    if (objetos && cifrado) throw new Recusa("O PDF está protegido e não dá para conferir por dentro. Salve uma cópia sem senha (Imprimir → Salvar como PDF) e envie a cópia.");
    if (objetos && /\/Predictor\s+(?!1\b)\d/.test(dic)) throw new Recusa(SEM_CONFERIR);
    const ini = m.index + m[0].length;
    if (fim < ini) { fim = t.indexOf("endstream", ini); if (fim < 0) fim = b.length; }
    const dados = b.subarray(ini, fim);
    let dentro = null;
    try { dentro = abrirParte(dados, Math.min(MAX_PARTE, MAX_ABERTO - aberto)); }
    catch (e) {
      if (e?.code === "ERR_BUFFER_TOO_LARGE") throw new Recusa("O arquivo cresce demais ao abrir (feito para travar o aparelho).", true);
      if (objetos && /\/Filter\b/.test(dic)) throw new Recusa(SEM_CONFERIR);
    }
    if (dentro) { aberto += dentro.length; procurarAtivo(dentro.toString("latin1")); }
    re.lastIndex = ini; // e não depois do "endstream": uma parte de mentira não esconde a seguinte
  }
  // Toda parte que diz guardar objetos tem que ter sido encontrada e aberta (descrição longe demais ou escondida = não passa).
  if ((claro.match(/\/ObjStm\b/g) || []).length > comObjetos) throw new Recusa(SEM_CONFERIR);
}

// ---------- Word, Excel e PowerPoint (.docx, .xlsx, .pptx: um ZIP com XML dentro) ----------
const u16 = (b, i) => b.readUInt16LE(i), u32 = (b, i) => b.readUInt32LE(i);
const cresce = () => new Recusa("O arquivo cresce demais ao abrir (feito para travar o aparelho).", true);
function abrirZip(b, soma) {
  if (b.length < 22 || u32(b, 0) !== 0x04034b50) throw new Recusa("O conteúdo não é um documento de verdade.", assinaturaDePrograma(b) && b.subarray(0, 2).toString() !== "PK");
  // Fim do índice: exatamente no fim do arquivo (nada grudado depois).
  let e = b.length - 22;
  while (e >= 0 && e > b.length - 22 - 65536 && !(u32(b, e) === 0x06054b50 && e + 22 + u16(b, e + 20) === b.length)) e--;
  if (e < 0 || u32(b, e) !== 0x06054b50) throw new Recusa(SEM_CONFERIR);
  const n = u16(b, e + 10);
  if (n !== u16(b, e + 8) || n === 0xffff || n > 5000) throw new Recusa(SEM_CONFERIR);
  const partes = new Map(), nomes = new Set();
  let p = u32(b, e + 16);
  for (let i = 0; i < n; i++) {
    if (p + 46 > b.length || u32(b, p) !== 0x02014b50) throw new Recusa(SEM_CONFERIR);
    const flags = u16(b, p + 8), metodo = u16(b, p + 10), comp = u32(b, p + 20), real = u32(b, p + 24);
    const ln = u16(b, p + 28), lx = u16(b, p + 30), lc = u16(b, p + 32), local = u32(b, p + 42);
    const bruto = b.subarray(p + 46, p + 46 + ln), nome = bruto.toString("utf8");
    p += 46 + ln + lx + lc;
    if (flags & 1) throw new Recusa("O documento tem senha e não dá para conferir. Tire a senha e envie de novo.");
    // O nome e o jeito de guardar têm que ser os mesmos no índice e na parte (senão cada programa abre uma coisa).
    if (local + 30 > b.length || u32(b, local) !== 0x04034b50 || u16(b, local + 8) !== metodo || !b.subarray(local + 30, local + 30 + u16(b, local + 26)).equals(bruto)) throw new Recusa(SEM_CONFERIR, true);
    const chave = nome.toLowerCase();
    if (nomes.has(chave) || /(^|\/)\.\.(\/|$)|\\|^\/|[\0-\x1f]/.test(nome)) throw new Recusa(SEM_CONFERIR, true);
    nomes.add(chave);
    if (nome.endsWith("/")) continue;
    const ini = local + 30 + u16(b, local + 26) + u16(b, local + 28);
    if (ini + comp > b.length || ![0, 8].includes(metodo)) throw new Recusa(SEM_CONFERIR);
    soma.aberto += real;
    if (real > MAX_PARTE || soma.aberto > MAX_ABERTO) throw cresce();
    partes.set(chave, { nome, ler: () => {
      const d = b.subarray(ini, ini + comp);
      if (metodo === 0) return d;
      let r;
      try { r = inflateRawSync(d, { maxOutputLength: Math.max(1, real) }); } catch (x) { if (x?.code === "ERR_BUFFER_TOO_LARGE") throw cresce(); throw x; }
      if (r.length !== real) throw new Recusa(SEM_CONFERIR);
      return r;
    } });
  }
  return partes;
}
// O que pode existir dentro de um documento comum. Fora disto = recusado (programa, macro, controle ActiveX, objeto OLE...).
const PARTE_BOA = /\.(xml|rels|vml|png|jpe?g|gif|bmp|tiff?|webp|svg|emf|wmf|wdp|jxr|hdp|fntdata|odttf|ttf|otf|mp4|m4v|m4a|mp3|wav|xlsx|docx|pptx)$/;
const IMPRESSORA = /(^|\/)printersettings\d*\.bin$/;
const xmlTexto = (d) => {
  let t = d.toString("utf8");
  if (d[0] === 0xff && d[1] === 0xfe) t = d.toString("utf16le");
  else if (d[0] === 0xfe && d[1] === 0xff) throw new Recusa(SEM_CONFERIR);
  if (/encoding\s*=\s*["'](?!utf-?(8|16)["'])/i.test(t.slice(0, 200)) && !/encoding\s*=\s*["'](us-ascii|iso-8859-1|windows-1252)["']/i.test(t.slice(0, 200))) throw new Recusa(SEM_CONFERIR);
  if (/<!(DOCTYPE|ENTITY)/i.test(t)) throw new Recusa("O documento tem uma ligação escondida com outro lugar.", true);
  // Letras escritas em código (&#74;) voltam ao normal antes de procurar.
  return t.replace(/&#(x[0-9a-f]{1,6}|\d{1,7});/gi, (_, v) => { const c = /^x/i.test(v) ? parseInt(v.slice(1), 16) : Number(v); return c > 0 && c < 0x110000 ? String.fromCodePoint(c) : ""; });
};
function examinarOffice(b, ext, soma, nivel) {
  const T = TIPOS_DOC[ext], partes = abrirZip(b, soma);
  if (!partes.has("[content_types].xml") || !partes.has(T.raiz)) throw new Recusa(`O conteúdo não é um arquivo do ${T.nome} de verdade.`, true);
  for (const chave of partes.keys()) {
    if (/vbaproject|vbadata|macrosheets?\/|activex|ctrlprops|xlmacro/.test(chave)) throw new Recusa("O documento tem macros (programas dentro dele).", true);
    if (/(^|\/)externallinks?\//.test(chave)) throw new Recusa("A planilha busca dados em outro arquivo. Salve uma cópia só com os valores e envie a cópia.");
    if (IMPRESSORA.test(chave)) continue;
    if (!PARTE_BOA.test(chave)) throw new Recusa("O documento leva outro arquivo escondido dentro.", true);
  }
  const tipos = xmlTexto(partes.get("[content_types].xml").ler());
  if (/macroenabled|vbaproject|activex|oleobject|intlmacrosheet/i.test(tipos)) throw new Recusa("O documento tem macros (programas dentro dele).", true);
  if (!tipos.includes(T.principal)) throw new Recusa(`O conteúdo não é um arquivo do ${T.nome} de verdade.`, true);
  for (const [chave, parte] of partes) {
    if (/\.(xlsx|docx|pptx)$/.test(chave)) {
      // Dados de um gráfico: são um documento dentro do documento, examinado do mesmo jeito.
      if (nivel >= 1) throw new Recusa("O documento leva outros arquivos escondidos dentro.", true);
      examinarOffice(parte.ler(), chave.slice(-4), soma, nivel + 1);
      continue;
    }
    if (!/\.(xml|rels|vml|svg)$/.test(chave)) {
      if (!IMPRESSORA.test(chave) && assinaturaDePrograma(parte.ler())) throw new Recusa("O documento leva um programa disfarçado de imagem.", true);
      continue;
    }
    const x = xmlTexto(parte.ler());
    if (chave.endsWith(".rels")) {
      for (const r of x.match(/<(?:\w+:)?Relationship\b[^>]*>/gi) || []) {
        if (/oleobject|activex|vbaproject|attachedtoolbars/i.test(r)) throw new Recusa("O documento tem um objeto que pode rodar programas.", true);
        if (!/TargetMode\s*=\s*["']\s*External/i.test(r)) continue;
        const alvo = /\bTarget\s*=\s*["']([^"']*)/i.exec(r)?.[1].trim() || "";
        // Link comum (a pessoa toca para abrir) pode; o que é buscado sozinho ao abrir o documento, não.
        if (!/\/hyperlink["']/i.test(r)) throw new Recusa("O documento busca algo em outro site ao ser aberto.", true);
        if (alvo && !/^(https?:|mailto:|tel:|#)/i.test(alvo)) throw new Recusa("O documento tem um link que abre um arquivo ou programa.", true);
      }
      continue;
    }
    if (/<script\b|\bon(load|click|error)\s*=|javascript:|vbscript:/i.test(x) && /\.(svg|vml)$/.test(chave)) throw new Recusa("O documento tem um programa dentro de uma imagem.", true);
    // Comandos do Word e do Excel que chamam outros programas (DDE). As letras podem vir separadas em vários pedaços.
    if (ext === "docx") {
      const cmd = [...x.matchAll(/<w:instrText\b[^>]*>([^<]*)<|w:instr\s*=\s*"([^"]*)"/gi)].map((m) => m[1] ?? m[2]).join("");
      if (/\bDDE(AUTO)?\b/i.test(cmd) || /DDEAUTO/i.test(cmd.replace(/[\s"]/g, ""))) throw new Recusa("O documento tenta abrir um programa no aparelho.", true);
      if (/INCLUDE(PICTURE|TEXT)\s+"?\s*(\\\\|file:|https?:)/i.test(cmd)) throw new Recusa("O documento busca algo em outro site ao ser aberto.", true);
    }
    if (ext === "xlsx") {
      if (/<(?:\w+:)?(ddeLink|oleLink|oleObject)\b/i.test(x)) throw new Recusa("A planilha tenta abrir um programa no aparelho.", true);
      for (const [, f] of x.matchAll(/<(?:\w+:)?f\b[^>]*>([^<]*)</gi)) if (/^\s*[+=-]*\s*(cmd|msexcel|powershell|mshta|rundll32)\s*\|/i.test(f) || /\b(WEBSERVICE|CALL|REGISTER(\.ID)?|EXEC)\s*\(/i.test(f)) throw new Recusa("A planilha tem uma fórmula que chama outros programas ou sites.", true);
    }
    if (ext === "pptx" && /ppaction:\/\/(program|macro|ole)/i.test(x)) throw new Recusa("A apresentação tenta abrir um programa no aparelho.", true);
  }
}

// PDF do suporte e dos comprovantes: só barra o que tem algo ativo dentro (o protegido por senha continua passando).
// Devolve o motivo, ou "" se pode.
export function pdfPerigoso(b) { const r = examinar(b, "a.pdf"); return !r.ok && r.grave ? r.motivo : ""; }
export const dataPdfPerigoso = (url) => (/^data:application\/pdf;base64,/.test(String(url || "")) ? pdfPerigoso(Buffer.from(url.slice(28), "base64")) : "");
