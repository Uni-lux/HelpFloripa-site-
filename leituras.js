// =====================================================
// Leituras com validade
// O Firestore já guarda no aparelho o que foi baixado. Aqui anotamos QUANDO cada
// coisa veio do servidor: dentro da validade, a página lê a cópia do aparelho
// (sem custo de leitura); depois disso, busca de novo no servidor.
// Se a cópia não existir (outro aparelho, aba anônima, cache limpo), vai ao servidor.
// =====================================================
const CHAVE = "hf-validade";
const MAX_ITENS = 1500;
let marcas = null;

function lerMarcas() {
  if (marcas) return marcas;
  try { marcas = JSON.parse(localStorage.getItem(CHAVE) || "{}") || {}; } catch { marcas = {}; }
  return marcas;
}
let gravando = 0;
function gravar() {
  clearTimeout(gravando);
  gravando = setTimeout(() => {
    const m = lerMarcas(), agora = Date.now();
    // Joga fora o que passou de 3 dias (a cópia "velha" de docsComValidade vale até lá) e mantém a lista curta.
    let lista = Object.entries(m).filter(([, v]) => agora - (v.em ?? v) < 3 * 86400000);
    if (lista.length > MAX_ITENS) lista = lista.sort((a, b) => (b[1].em ?? b[1]) - (a[1].em ?? a[1])).slice(0, MAX_ITENS);
    marcas = Object.fromEntries(lista);
    try { localStorage.setItem(CHAVE, JSON.stringify(marcas)); } catch {}
  }, 300);
}
// "Puxar para atualizar" (puxar-atualizar.js): por alguns segundos tudo vai ao servidor, mesmo dentro da validade.
let renovarAte = 0;
export function buscarDeNovo(ms = 12000) { renovarAte = Date.now() + ms; }
const valido = (m, validade) => m && Date.now() > renovarAte && Date.now() - (m.em ?? m) < validade;

export function esquecer(chave) { const m = lerMarcas(); if (chave in m) { delete m[chave]; gravar(); } }

// Um documento. caminho: ["colecao", "id"].
// velho (ms): passou da validade mas a cópia é mais nova que isso → devolve a cópia e atualiza no servidor por trás.
export async function docComValidade(fbx, caminho, validade, { velho = 0 } = {}) {
  const ref = fbx.doc(fbx.db, ...caminho);
  const chave = "d:" + caminho.join("/"), m = lerMarcas()[chave];
  const doServidor = async () => {
    const s = await fbx.getDoc(ref);
    if (!s.metadata?.fromCache) { lerMarcas()[chave] = Date.now(); gravar(); }
    return s;
  };
  if (valido(m, validade) && fbx.getDocFromCache) {
    try { return await fbx.getDocFromCache(ref); } catch {} // não está no aparelho: vai ao servidor
  } else if (velho && valido(m, velho) && fbx.getDocFromCache) {
    try { const s = await fbx.getDocFromCache(ref); doServidor().catch(() => {}); return s; } catch {}
  }
  return doServidor();
}

// Vários documentos da mesma coleção pelo id, de 30 em 30 numa consulta só (em vez de 1 leitura solta por id).
// Dentro da validade usa a cópia do aparelho; o que não existe fica anotado (não busca de novo na validade).
// Devolve Map id -> dados (ou null). Se a consulta falhar, cai na leitura de um por um.
// velho (ms): passou da validade mas a cópia é mais nova que isso → usa a cópia agora e atualiza no servidor por trás.
export async function docsPorIds(fbx, colecao, ids, validade, { velho = 0, aoAtualizar } = {}) {
  const r = new Map(), m = lerMarcas(), falta = [], atrasados = [];
  await Promise.all([...new Set(ids)].filter(Boolean).map(async (id) => {
    const marca = m["d:" + colecao + "/" + id];
    const ok = valido(marca, validade), quase = !ok && velho && valido(marca, velho);
    if (ok || quase) {
      if (marca.nada) { r.set(id, null); if (quase) atrasados.push(id); return; }
      if (fbx.getDocFromCache) { try { const s = await fbx.getDocFromCache(fbx.doc(fbx.db, colecao, id)); r.set(id, s.exists() ? s.data() : null); if (quase) atrasados.push(id); return; } catch {} }
    }
    falta.push(id);
  }));
  if (atrasados.length) docsPorIds(fbx, colecao, atrasados, 0).then((n) => aoAtualizar?.(n)).catch(() => {}); // aoAtualizar(Map): a versão do servidor
  const lotes = Array.from({ length: Math.ceil(falta.length / 30) }, (_, k) => falta.slice(k * 30, k * 30 + 30));
  await Promise.all(lotes.map(async (lote) => {
    try {
      const s = await fbx.getDocs(fbx.query(fbx.collection(fbx.db, colecao), fbx.where(fbx.documentId(), "in", lote)));
      // lerMarcas() de novo: outra gravação pode ter trocado o objeto enquanto a consulta ia ao servidor.
      const achou = new Set(), mm = lerMarcas();
      // Sem internet a resposta vem da cópia do aparelho: mostra o que tem, mas não anota nada (o que faltou pode existir).
      const daCopia = !!s.metadata?.fromCache;
      s.docs.forEach((d) => { achou.add(d.id); r.set(d.id, d.data()); if (!daCopia) mm["d:" + colecao + "/" + d.id] = Date.now(); });
      lote.filter((id) => !achou.has(id)).forEach((id) => { r.set(id, null); if (!daCopia) mm["d:" + colecao + "/" + id] = { em: Date.now(), nada: 1 }; });
    } catch {
      await Promise.all(lote.map(async (id) => { try { const s = await docComValidade(fbx, [colecao, id], validade); r.set(id, s.exists() ? s.data() : null); } catch { r.set(id, null); } }));
    }
  }));
  gravar();
  return r;
}

// A cópia vazia de uma consulta que o SERVIDOR respondeu vazia há pouco (marca n = 0) vale como resposta: sai com
// metadata.fromCache = false. Antes as vitrines e as Reclamações sem nada diziam "Não deu para carregar" ao reabrir, com a
// internet boa (02/01/2027). Aparelho sem internet: continua fromCache, e a página não diz "nenhum".
const confirmada = (s) => (s.size || navigator.onLine === false ? s : Object.create(s, { metadata: { value: { fromCache: false, hasPendingWrites: false } } }));

// Uma consulta. chave: nome curto e único para ela.
// velho (ms): passou da validade mas a cópia tem menos que isso → devolve a cópia NA HORA e busca o servidor por trás
// (como os apps grandes: abre com o que já tinha e atualiza depois); aoAtualizar(snap) recebe a versão do servidor.
// "Puxar para atualizar" (buscarDeNovo) continua indo ao servidor antes.
export async function docsComValidade(fbx, chave, q, validade, { velho = 0, aoAtualizar, aoFalhar } = {}) {
  const k = "q:" + chave, m = lerMarcas()[k];
  const doServidor = async () => {
    const s = await fbx.getDocs(q);
    if (!s.metadata?.fromCache) { lerMarcas()[k] = { em: Date.now(), n: s.size }; gravar(); }
    return s;
  };
  const daCopia = async () => {
    const s = await fbx.getDocsFromCache(q);
    return s.size >= (m.n || 0) ? s : null; // faltou algo no aparelho: melhor buscar de novo
  };
  if (valido(m, validade) && fbx.getDocsFromCache) {
    try { const s = await daCopia(); if (s) return m.n === 0 ? confirmada(s) : s; } catch {}
  } else if (velho && valido(m, velho) && fbx.getDocsFromCache) {
    try {
      const s = await daCopia();
      if (s) { doServidor().then((n) => aoAtualizar?.(n), (e) => aoFalhar?.(e)); return s; }
    } catch {}
  }
  return doServidor();
}

// Para páginas que abrem com a cópia (como os apps grandes): `ler` tem o mesmo jeito do docsComValidade, mas passou da
// validade usa a cópia (até `velho`) e busca o servidor por trás. `pronto` resolve quando TODAS as buscas por trás
// terminaram (true se alguma cópia velha foi usada): aí a página relê com o docsComValidade normal (agora da cópia nova,
// sem gastar leitura) e redesenha.
export function leitorRapido(velho = 3 * 864e5) {
  let pend = 0, usou = false, fim;
  const pronto = new Promise((ok) => { fim = ok; });
  const acabou = () => { if (--pend <= 0) fim(true); };
  const ler = (fbx, chave, q, validade, op = {}) => {
    const k = "q:" + chave, m = lerMarcas()[k];
    const vaiVelha = !valido(m, validade) && valido(m, velho);
    if (vaiVelha) { pend++; usou = true; }
    return docsComValidade(fbx, chave, q, validade, { ...op, velho, aoAtualizar: (s) => { op.aoAtualizar?.(s); if (vaiVelha) acabou(); }, aoFalhar: () => { if (vaiVelha) acabou(); } })
      .then((s) => { if (vaiVelha && !s.metadata?.fromCache) acabou(); return s; }, (e) => { if (vaiVelha) acabou(); throw e; });
  };
  return { ler, pronto, terminar: () => { if (!usou) fim(false); } };
}
