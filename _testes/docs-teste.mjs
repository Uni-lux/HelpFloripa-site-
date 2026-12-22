// Documentos pequenos feitos na hora para os testes (PDF e Office), comuns ou com coisas ruins dentro.
import { deflateSync, deflateRawSync } from "node:zlib";
const crc = (b) => { let c = ~0; for (const v of b) { c ^= v; for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1)); } return ~c >>> 0; };
export function zip(arqs) {
  const locais = [], indice = []; let pos = 0;
  for (const [nome, v] of Object.entries(arqs)) {
    const d = Buffer.from(v), c = deflateRawSync(d), n = Buffer.from(nome), k = d.length > 5e6 ? 0 : crc(d);
    const l = Buffer.alloc(30); l.writeUInt32LE(0x04034b50, 0); l.writeUInt16LE(20, 4); l.writeUInt16LE(8, 8); l.writeUInt32LE(k, 14); l.writeUInt32LE(c.length, 18); l.writeUInt32LE(d.length, 22); l.writeUInt16LE(n.length, 26);
    const i = Buffer.alloc(46); i.writeUInt32LE(0x02014b50, 0); i.writeUInt16LE(20, 4); i.writeUInt16LE(20, 6); i.writeUInt16LE(8, 10); i.writeUInt32LE(k, 16); i.writeUInt32LE(c.length, 20); i.writeUInt32LE(d.length, 24); i.writeUInt16LE(n.length, 28); i.writeUInt32LE(pos, 42);
    locais.push(l, n, c); indice.push(i, n); pos += 30 + n.length + c.length;
  }
  const ind = Buffer.concat(indice), f = Buffer.alloc(22), q = Object.keys(arqs).length;
  f.writeUInt32LE(0x06054b50, 0); f.writeUInt16LE(q, 8); f.writeUInt16LE(q, 10); f.writeUInt32LE(ind.length, 12); f.writeUInt32LE(pos, 16);
  return Buffer.concat([...locais, ind, f]);
}
const RAIZ = { docx: ["word/document.xml", "application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"],
  xlsx: ["xl/workbook.xml", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"],
  pptx: ["ppt/presentation.xml", "application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"] };
export function office(ext, mais = {}) {
  const [raiz, tipo] = RAIZ[ext], pasta = raiz.split("/")[0];
  return zip({ "[Content_Types].xml": `<?xml version="1.0" encoding="UTF-8"?><Types><Override PartName="/${raiz}" ContentType="${tipo}"/></Types>`,
    "_rels/.rels": `<Relationships><Relationship Id="r1" Type="x/officeDocument" Target="${raiz}"/></Relationships>`,
    [raiz]: `<?xml version="1.0" encoding="UTF-8"?><a>Olá</a>`,
    [`${pasta}/_rels/${raiz.split("/")[1]}.rels`]: `<Relationships><Relationship Id="r2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="https://helpfloripa.com.br" TargetMode="External"/></Relationships>`,
    [`${pasta}/media/image1.png`]: Buffer.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]), ...mais });
}
export function pdf({ extra = "", comprimido = "", cru = "" } = {}) {
  const z = comprimido ? deflateSync(Buffer.from(comprimido)) : null;
  return Buffer.concat([Buffer.from(`%PDF-1.7\n1 0 obj\n<</Type/Catalog/Pages 2 0 R${extra}>>\nendobj\n2 0 obj\n<</Type/Pages/Kids[]/Count 0>>\nendobj\n`),
    ...(z ? [Buffer.from(`8 0 obj\n<</Type/ObjStm/N 1/First 4/Filter/FlateDecode/Length ${z.length}>>stream\n`), z, Buffer.from("\nendstream\nendobj\n")] : []),
    Buffer.from(cru), Buffer.from("trailer\n<</Root 1 0 R>>\nstartxref\n0\n%%EOF\n")]);
}
