// =====================================================
// Limite diário (anti-spam): mensagens, publicações, comentários, propostas de parceria, flashes, anúncios da Comunidade e
// respostas em caixas de perguntas.
// ritmo/{uid} = janela de 24 h a partir da primeira ação, com um contador por tipo.
// Cada envio grava o item e soma 1 no contador NA MESMA operação; as regras do
// Firestore recusam o item sem essa soma ou acima do limite.
// ultimoItem (22/12/2026): QUAL item foi contado (mensagem = "conversa/id", o resto = id): cada
// item precisa da sua soma. Versões antigas do site, sem o campo, valem até a data escrita em firestore.rules (ritmoOk).
// =====================================================
export const LIMITES = { msg: 500, pub: 20, com: 200, parc: 3, flash: 50, sup: 5, anu: 10, cx: 50 };
const NOMES = { msg: "mensagens", pub: "publicações", com: "comentários", parc: "propostas de parceria", flash: "flashes", sup: "chamados no suporte", anu: "anúncios novos na Comunidade", cx: "respostas em caixas de perguntas" };
const DIA = 86400000;
// Onde fica o item de cada tipo: o 1º que entra no lote nessa coleção é o contado.
const ITEM = { msg: /^conversas\/([^/]+)\/mensagens\/([^/]+)$/, pub: /^diario\/([^/]+)$/, com: /^comentarios\/([^/]+)$/, parc: /^parcerias\/([^/]+)$/, flash: /^stories\/([^/]+)$/, anu: /^comunidade\/([^/]+)$/, cx: /^caixa_respostas\/([^/]+)$/ };
let semItem = false; // as regras do ar ainda não conhecem ultimoItem (site publicado antes delas)
const ZERO = { msg: 0, pub: 0, com: 0, parc: 0, flash: 0, sup: 0, anu: 0, cx: 0 };
let estado = null; // { uid, inicio (ms), msg, pub, com, parc, flash, sup, anu, cx }

async function ler(fb, uid) {
  try {
    const s = await fb.getDoc(fb.doc(fb.db, "ritmo", uid));
    const d = s.exists() ? s.data() : {};
    estado = { uid, inicio: d.inicio?.toMillis?.() ?? 0, ...Object.fromEntries(Object.keys(ZERO).map((k) => [k, d[k] || 0])) };
  } catch { estado = { uid, inicio: 0, ...ZERO }; }
}

export class LimiteDiario extends Error {
  constructor(tipo) { super(`Você chegou ao limite de ${LIMITES[tipo]} ${NOMES[tipo]} por dia. Tente de novo mais tarde.`); this.code = "limite-diario"; }
}

// Lê o contador antes da primeira ação (a 1ª mensagem não espera essa leitura para aparecer).
export async function prepararRitmo(fb, uid) { if (!estado || estado.uid !== uid) await ler(fb, uid); }

// escrever(lote) põe no lote a gravação do item (lote.set(ref, dados)) e devolve o que quiser.
export async function comRitmo(fb, uid, tipo, escrever) {
  // Internet ruim: não espera essa leitura para sempre (a mensagem demorava ~10 s para aparecer). Sem ela, tenta como
  // janela nova; se as regras recusarem, relê e tenta do outro jeito (abaixo).
  if (!estado || estado.uid !== uid) await Promise.race([ler(fb, uid), new Promise((r) => setTimeout(r, 2500))]);
  if (!estado || estado.uid !== uid) estado = { uid, inicio: 0, ...ZERO };
  const ref = fb.doc(fb.db, "ritmo", uid);
  let nova = !estado.inicio || Date.now() - estado.inicio >= DIA;
  let comItem = !semItem, trocouJanela = false;
  for (let tentativa = 0; tentativa < 3; tentativa++) {
    if (!nova && estado[tipo] >= LIMITES[tipo]) throw new LimiteDiario(tipo);
    const lote = fb.writeBatch(fb.db);
    let item = "", refItem = null;
    const por = lote.set.bind(lote);
    lote.set = (r, ...resto) => { const m = !item && ITEM[tipo]?.exec(r?.path || ""); if (m) { item = m.slice(1).join("/"); refItem = r; } return por(r, ...resto); };
    const resultado = escrever(lote);
    const qual = comItem && item ? { ultimoItem: item, itemEm: fb.serverTimestamp() } : {};
    // "flash", "sup", "anu" e "cx" só vão quando são essa ação (as regras de antes não conhecem os campos e recusariam as outras ações).
    if (nova) lote.set(ref, { inicio: fb.serverTimestamp(), msg: tipo === "msg" ? 1 : 0, pub: tipo === "pub" ? 1 : 0, com: tipo === "com" ? 1 : 0, parc: tipo === "parc" ? 1 : 0, ...(["flash", "sup", "anu", "cx"].includes(tipo) ? { [tipo]: 1 } : {}), ultimaEm: fb.serverTimestamp(), ultimoTipo: tipo, ...qual });
    else lote.set(ref, { [tipo]: fb.increment(1), ultimaEm: fb.serverTimestamp(), ultimoTipo: tipo, ...qual }, { merge: true });
    try {
      await lote.commit();
      if (nova) estado = { uid, inicio: Date.now(), ...ZERO };
      estado[tipo]++;
      if (!comItem) semItem = true;
      return resultado;
    } catch (e) {
      if (e?.code !== "permission-denied") throw e;
      // Internet que cai logo depois de o banco gravar: o Firebase manda a mesma gravação de novo e, como o item já existe, ela volta
      // "recusada". Antes isso virava outra tentativa com outro id e a mensagem saía DUAS vezes (24/12/2026).
      const jaFoi = refItem && fb.getDocFromServer ? await Promise.race([fb.getDocFromServer(refItem).then((s) => s.exists(), () => false), new Promise((r) => setTimeout(() => r(false), 4000))]) : false;
      if (jaFoi) { await ler(fb, uid); return resultado; }
      if (tentativa > 1) throw e;
      // O relógio do aparelho ou outra aba pode ter mudado a janela: relê e tenta com a janela certa. Se ela já estava
      // certa, as regras podem ser as de antes (sem ultimoItem); por último, a outra janela.
      await ler(fb, uid);
      const novaLida = !estado.inicio || Date.now() - estado.inicio >= DIA;
      if (novaLida !== nova) { nova = novaLida; trocouJanela = true; }
      else if (comItem) comItem = false;
      else if (!trocouJanela) { nova = !nova; trocouJanela = true; }
      else throw e;
    }
  }
}

// Tipos novos (anu e cx): se as regras no ar ainda não conhecem o contador, grava sozinho, como antes. Depois da data do ritmoOk
// as regras recusam essa segunda tentativa.
export async function comRitmoNovo(fb, uid, tipo, escrever) {
  try { return await comRitmo(fb, uid, tipo, escrever); }
  catch (e) {
    if (e?.code !== "permission-denied") throw e;
    const lote = fb.writeBatch(fb.db), r = escrever(lote);
    await lote.commit();
    return r;
  }
}
