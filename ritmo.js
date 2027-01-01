// =====================================================
// Limite diário (anti-spam): mensagens, publicações, comentários, propostas de parceria, flashes, anúncios da Comunidade e
// respostas em caixas de perguntas. Curtidas, salvar, republicar e denúncias contam em outro documento, ritmo_rede/{uid} (01/01/2027).
// ritmo/{uid} = janela de 24 h a partir da primeira ação, com um contador por tipo.
// Cada envio grava o item e soma 1 no contador NA MESMA operação; as regras do
// Firestore recusam o item sem essa soma ou acima do limite.
// ultimoItem (22/12/2026): QUAL item foi contado (mensagem = "conversa/id", o resto = id): cada
// item precisa da sua soma. Versões antigas do site, sem o campo, valem até a data escrita em firestore.rules (ritmoOk).
// =====================================================
export const LIMITES = { msg: 500, pub: 20, com: 200, parc: 3, flash: 50, sup: 5, anu: 10, cx: 50, est: 1000, salv: 300, rep: 100, den: 30 };
const NOMES = { msg: "mensagens", pub: "publicações", com: "comentários", parc: "propostas de parceria", flash: "flashes", sup: "chamados no suporte", anu: "anúncios novos na Comunidade", cx: "respostas em caixas de perguntas", est: "curtidas", salv: "publicações salvas", rep: "republicações", den: "denúncias" };
const DIA = 86400000;
// Onde fica o item de cada tipo: o 1º que entra no lote nessa coleção é o contado.
const ITEM = { msg: /^conversas\/([^/]+)\/mensagens\/([^/]+)$/, pub: /^diario\/([^/]+)$/, com: /^comentarios\/([^/]+)$/, parc: /^parcerias\/([^/]+)$/, flash: /^stories\/([^/]+)$/, anu: /^comunidade\/([^/]+)$/, cx: /^caixa_respostas\/([^/]+)$/,
  est: /^curtidas(?:_comentarios)?\/([^/]+)$/, salv: /^salvamentos\/([^/]+)$/, rep: /^republicacoes\/([^/]+)$/, den: /^denuncias\/([^/]+)$/ };
let semItem = false; // as regras do ar ainda não conhecem ultimoItem (site publicado antes delas)
const ZERO = { msg: 0, pub: 0, com: 0, parc: 0, flash: 0, sup: 0, anu: 0, cx: 0 };
const ZERO_REDE = { est: 0, salv: 0, rep: 0, den: 0 };
const ondeConta = (tipo) => (tipo in ZERO_REDE ? "ritmo_rede" : "ritmo"), zeroDe = (col) => (col === "ritmo" ? ZERO : ZERO_REDE);
const estados = {}; // por documento: { uid, inicio (ms), e um número por tipo }

async function ler(fb, uid, col) {
  const zero = zeroDe(col);
  try {
    const s = await fb.getDoc(fb.doc(fb.db, col, uid));
    const d = s.exists() ? s.data() : {};
    estados[col] = { uid, inicio: d.inicio?.toMillis?.() ?? 0, ...Object.fromEntries(Object.keys(zero).map((k) => [k, d[k] || 0])) };
  } catch { estados[col] = { uid, inicio: 0, ...zero }; }
}

export class LimiteDiario extends Error {
  constructor(tipo) { super(`Você chegou ao limite de ${LIMITES[tipo].toLocaleString("pt-BR")} ${NOMES[tipo]} por dia. Tente de novo mais tarde.`); this.code = "limite-diario"; }
}

// Lê o contador antes da primeira ação (a 1ª mensagem não espera essa leitura para aparecer).
export async function prepararRitmo(fb, uid) { if (estados.ritmo?.uid !== uid) await ler(fb, uid, "ritmo"); }

// escrever(lote) põe no lote a gravação do item (lote.set(ref, dados)) e devolve o que quiser.
// existe: o item já está no banco e só muda (trocar a nota): ele existir não prova que esta gravação entrou.
export async function comRitmo(fb, uid, tipo, escrever, { existe = false } = {}) {
  const col = ondeConta(tipo), daRede = col !== "ritmo";
  // Internet ruim: não espera essa leitura para sempre (a mensagem demorava ~10 s para aparecer). Sem ela, tenta como
  // janela nova; se as regras recusarem, relê e tenta do outro jeito (abaixo).
  if (estados[col]?.uid !== uid) await Promise.race([ler(fb, uid, col), new Promise((r) => setTimeout(r, 2500))]);
  if (estados[col]?.uid !== uid) estados[col] = { uid, inicio: 0, ...zeroDe(col) };
  const ref = fb.doc(fb.db, col, uid), vencida = () => !estados[col].inicio || Date.now() - estados[col].inicio >= DIA;
  let nova = vencida();
  let comItem = daRede || !semItem, trocouJanela = false;
  for (let tentativa = 0; tentativa < 3; tentativa++) {
    if (!nova && estados[col][tipo] >= LIMITES[tipo]) throw new LimiteDiario(tipo);
    const lote = fb.writeBatch(fb.db);
    let item = "", refItem = null;
    const por = lote.set.bind(lote);
    lote.set = (r, ...resto) => { const m = !item && ITEM[tipo]?.exec(r?.path || ""); if (m) { item = m.slice(1).join("/"); refItem = r; } return por(r, ...resto); };
    const resultado = escrever(lote);
    const qual = comItem && item ? { ultimoItem: item, itemEm: fb.serverTimestamp() } : {};
    // "flash", "sup", "anu" e "cx" só vão quando são essa ação (as regras de antes não conhecem os campos e recusariam as outras ações).
    if (nova && daRede) lote.set(ref, { inicio: fb.serverTimestamp(), [tipo]: 1, ultimaEm: fb.serverTimestamp(), ultimoTipo: tipo, ...qual });
    else if (nova) lote.set(ref, { inicio: fb.serverTimestamp(), msg: tipo === "msg" ? 1 : 0, pub: tipo === "pub" ? 1 : 0, com: tipo === "com" ? 1 : 0, parc: tipo === "parc" ? 1 : 0, ...(["flash", "sup", "anu", "cx"].includes(tipo) ? { [tipo]: 1 } : {}), ultimaEm: fb.serverTimestamp(), ultimoTipo: tipo, ...qual });
    else lote.set(ref, { [tipo]: fb.increment(1), ultimaEm: fb.serverTimestamp(), ultimoTipo: tipo, ...qual }, { merge: true });
    try {
      await lote.commit();
      if (nova) estados[col] = { uid, inicio: Date.now(), ...zeroDe(col) };
      estados[col][tipo]++;
      if (!comItem) semItem = true;
      return resultado;
    } catch (e) {
      if (e?.code !== "permission-denied") throw e;
      // Internet que cai logo depois de o banco gravar: o Firebase manda a mesma gravação de novo e, como o item já existe, ela volta
      // "recusada". Antes isso virava outra tentativa com outro id e a mensagem saía DUAS vezes (24/12/2026).
      const jaFoi = !existe && refItem && fb.getDocFromServer ? await Promise.race([fb.getDocFromServer(refItem).then((s) => s.exists(), () => false), new Promise((r) => setTimeout(() => r(false), 4000))]) : false;
      if (jaFoi) { await ler(fb, uid, col); return resultado; }
      if (tentativa > 1) throw e;
      // O relógio do aparelho ou outra aba pode ter mudado a janela: relê e tenta com a janela certa. Se ela já estava
      // certa, as regras podem ser as de antes (sem ultimoItem); por último, a outra janela.
      await ler(fb, uid, col);
      const novaLida = vencida();
      if (novaLida !== nova) { nova = novaLida; trocouJanela = true; }
      else if (comItem && !daRede) comItem = false;
      else if (!trocouJanela) { nova = !nova; trocouJanela = true; }
      else throw e;
    }
  }
}

// Tipos novos: se as regras no ar ainda não conhecem o contador, grava sozinho, como antes. Depois da data escrita nas regras, elas
// recusam essa segunda tentativa. Quando é esse o caso nos da rede, o aparelho lembra por 1 hora: curtir não espera o erro toda vez.
const SEM_REDE_CONTA = "hf-ritmo-rede-sem";
const semContaRede = () => { try { return Date.now() - Number(localStorage.getItem(SEM_REDE_CONTA) || 0) < 3600000; } catch { return false; } };
const marcarSemConta = (sim) => { try { if (sim) localStorage.setItem(SEM_REDE_CONTA, String(Date.now())); else localStorage.removeItem(SEM_REDE_CONTA); } catch {} };
export async function comRitmoNovo(fb, uid, tipo, escrever, op) {
  const daRede = ondeConta(tipo) !== "ritmo";
  const sozinho = async () => { const lote = fb.writeBatch(fb.db), r = escrever(lote); await lote.commit(); return r; };
  if (daRede && semContaRede()) { try { return await sozinho(); } catch (e) { if (e?.code !== "permission-denied") throw e; marcarSemConta(false); } }
  try { return await comRitmo(fb, uid, tipo, escrever, op); }
  catch (e) {
    if (e?.code !== "permission-denied") throw e;
    const r = await sozinho();
    if (daRede) marcarSemConta(true);
    return r;
  }
}
// Só confere (o que é gravado sem esperar o contador): passou do limite, LimiteDiario. Sem conseguir ler, deixa passar.
export async function cabeNoDia(fb, uid, tipo) {
  const col = ondeConta(tipo);
  if (estados[col]?.uid !== uid) await Promise.race([ler(fb, uid, col), new Promise((r) => setTimeout(r, 1500))]);
  const e = estados[col];
  if (e?.uid === uid && e.inicio && Date.now() - e.inicio < DIA && e[tipo] >= LIMITES[tipo]) throw new LimiteDiario(tipo);
}
