// =====================================================
// Painel: números de toda a plataforma sem baixar as contas. O servidor conta (função resumoPainel) e aqui chega o resumo
// pronto de cada lugar. Sem a função publicada, conta neste aparelho com o mesmo código (resumo-base.js), em páginas.
// Também: percorrer() lê uma coleção inteira em páginas (planilhas), sem teto e sem guardar tudo na memória.
// =====================================================
import { C, D } from "./admin-base.js?v=70";
import { chamarFuncao } from "./funcoes.js?v=9";
import { montarResumo, cidadesNovas, somaDias, diaBR } from "./resumo-base.js?v=1";
import { nivelPlano, PLANOS } from "./planos-base.js?v=18";
export { somaDias, diaBR };

// Leitura longa: uma queda de conexão no meio não pode perder tudo. Espera e tenta de novo (3 vezes).
export async function lerFirme(consulta) {
  for (let i = 0; ; i++) try { return await C.fb.getDocsFromServer(consulta); }
  catch (e) { if (e.code !== "unavailable" || i === 2) throw e.code === "unavailable" ? Object.assign(new Error("Sem conexão com o servidor. Tente de novo."), { code: e.code, hf: true }) : e; await new Promise((r) => setTimeout(r, 2000 * (i + 1))); }
}
// Uma coleção inteira, página por página, em ordem de id. de/ate: só os ids entre os dois.
export async function* percorrer(col, { tam = 500, de = "", ate = "" } = {}) {
  const { fb } = C; let ultimo = null;
  for (;;) {
    const f = [fb.orderBy(fb.documentId())]; if (ultimo) f.push(fb.startAfter(ultimo)); else if (de) f.push(fb.startAt(de)); if (ate) f.push(fb.endAt(ate));
    const s = await lerFirme(fb.query(fb.collection(fb.db, col), ...f, fb.limit(tam)));
    yield s.docs.map((d) => ({ ...d.data(), id: d.id }));
    if (s.size < tam) return; ultimo = s.docs.at(-1);
  }
}

const VALE = 5 * 6e4, MUITAS = 20000;
let cache = new Map(), aqui = null, contando = null, local = null;
export const definirLocal = (fn) => { local = fn; };
export const esquecerResumo = () => { cache = new Map(); aqui = null; };
// A função ainda não foi publicada (ou a internet caiu no meio): não é uma recusa do servidor.
const semFuncao = (e) => !e.details?.hf && !["permission-denied", "unauthenticated", "failed-precondition"].includes(e.code);

async function contarAqui(andamento, forcar) {
  if (aqui && Date.now() - aqui.em < 10 * VALE) return aqui;
  if (!forcar && (D.contPessoas.total || 0) > MUITAS) { const e = new Error("Falta publicar a função resumoPainel no servidor para contar tantas contas."); e.muitas = true; throw e; }
  contando ||= montarResumo(async function* (col) {
    try { for await (const l of percorrer(col)) yield* l; }
    catch (e) { if (e.code !== "permission-denied") throw e; } // o papel não vê esta coleção: fica sem esses números
  }, { nivelPlano, PLANOS, bairros: true, local, andamento }).then((r) => (aqui = r)).finally(() => { contando = null; });
  return contando;
}
// Resumo de um lugar: { x, em, aqui }. lugar: "br" | "uf_SC" | "cid_Cidade/UF" | "bai_Cidade/UF|Bairro".
export async function lerResumo(lugar, { andamento, forcar } = {}) {
  const c = cache.get(lugar); if (c && Date.now() - c.lido < VALE) return c;
  let r;
  if (!aqui) try {
    if (lugar.startsWith("bai_")) { const [cid, bairro] = lugar.slice(4).split("|"), [, cidade, uf] = cid.match(/^(.*)\/([A-Z]{2})$/) || []; r = await chamarFuncao("resumoPainel", "bairro", { uf, cidade, bairro }, 120000); }
    else r = await chamarFuncao("resumoPainel", "ver", { lugar }, 540000);
  } catch (e) { if (!semFuncao(e)) throw e; }
  if (!r) { const t = await contarAqui(andamento, forcar); r = { x: t.lugares.get(lugar), em: t.em, aqui: true }; }
  if (!r.x) throw new Error("Ainda não há números deste lugar.");
  r.lido = Date.now(); cache.set(lugar, r); return r;
}
export async function lerCidadesNovas(de, ate) {
  if (aqui) return cidadesNovas(aqui.lugares, de, ate);
  return (await chamarFuncao("resumoPainel", "cidadesNovas", { de, ate }, 60000)).lista;
}
// Contar de novo agora. O servidor segura em 10 min entre uma contagem e outra.
export async function atualizarResumo(andamento) {
  if (aqui) { esquecerResumo(); await contarAqui(andamento, true); return { feito: true }; }
  const r = await chamarFuncao("resumoPainel", "atualizar", {}, 540000); if (r.feito) esquecerResumo(); return r;
}

// ---------- períodos em dias de Brasília ----------
// p: 7 | 30 | 90 | 365 (contando hoje) ou { de, ate } em ms. aDe/aAte: o período anterior do mesmo tamanho.
const maisDias = (d, n) => new Date(Date.parse(d + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
export function periodo(p) {
  const custom = p && typeof p === "object", ate = custom ? diaBR(p.ate) : diaBR(Date.now()), de = custom ? diaBR(p.de) : maisDias(ate, 1 - p);
  const dias = Math.round((Date.parse(ate) - Date.parse(de)) / 864e5) + 1, br = (d) => d.split("-").reverse().join("/");
  return { de, ate, dias, aDe: maisDias(de, -dias), aAte: maisDias(de, -1), mensal: dias > 92, texto: `${br(de)} a ${br(ate)}`, rotulo: custom ? `${br(de)} a ${br(ate)}` : p >= 365 ? "últimos 12 meses" : `últimos ${p} dias` };
}
// Pontos do gráfico: um por dia ou, em períodos longos, um por mês.
export function serieDe(m, de, ate, mensal) {
  if (!mensal) { const l = []; for (let d = de; d <= ate; d = maisDias(d, 1)) l.push({ rotulo: `${d.slice(8)}/${d.slice(5, 7)}`, valor: m?.[d] || 0 }); return l; }
  const l = []; let k = de.slice(0, 7);
  while (k <= ate.slice(0, 7)) {
    const [a, mm] = k.split("-").map(Number);
    l.push({ rotulo: new Date(a, mm - 1, 15).toLocaleDateString("pt-BR", { month: "short", year: "2-digit" }).replace(". de ", "/").replace(".", ""), valor: somaDias(m, k + "-01" > de ? k + "-01" : de, k + "-31" < ate ? k + "-31" : ate) });
    k = mm === 12 ? `${a + 1}-01` : `${a}-${String(mm + 1).padStart(2, "0")}`;
  }
  return l;
}
