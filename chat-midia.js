// Contas da conversa que valem na página e no app do Android (24/12/2026): o que vira álbum, "Visto há…", a hora em que cada mensagem
// foi vista e o resumo do registro de chamadas. Sem dependências e sem tela.
const MIN = 60000;

/**
 * Fotos e vídeos (ou arquivos) seguidos da mesma pessoa viram um grupo só. A 1ª pode ter legenda e resposta; as outras não.
 * Devolve { cabeca: Map(id da 1ª → [mensagens]), de: Map(id → id da 1ª) }.
 */
export function agrupar(lista, { ms, ehFigurinha, mostra, maximo = 30 }) {
  const cabeca = new Map(), de = new Map();
  const classe = (m) => (m.apagada || ehFigurinha(m) || !mostra(m) ? "" : m.tipoArquivo === "imagem" || m.tipoArquivo === "video" ? "midia" : m.tipoArquivo === "arquivo" ? "doc" : "");
  const dia = (t) => new Date(t).toDateString();
  let g = null, tipo = "";
  const fechar = () => { if (g && g.length > 1) { cabeca.set(g[0].id, g); g.forEach((m) => de.set(m.id, g[0].id)); } g = null; };
  for (const m of lista) {
    const c = classe(m), ult = g?.at(-1);
    const segue = g && c === tipo && c && ult.remetenteId === m.remetenteId && !m.texto && !m.resposta && !m.editadaEm && g.length < maximo
      && ms(m.criadoEm) - ms(ult.criadoEm) < 5 * MIN && dia(ms(m.criadoEm)) === dia(ms(ult.criadoEm));
    if (segue) { g.push(m); continue; }
    fechar();
    if (c) { g = [m]; tipo = c; }
  }
  fechar();
  return { cabeca, de };
}

const hora = (t) => new Date(t).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
/** "agora", "há 5 min", "há 2 h", "ontem às 21:40", "seg. às 10:00", "12/12 às 10:00" */
export function haQuanto(t, agora = Date.now()) {
  const m = Math.floor((agora - t) / MIN);
  if (m < 1) return "agora";
  if (m < 60) return `há ${m} min`;
  const d = new Date(t), h = new Date(agora);
  if (d.toDateString() === h.toDateString()) return `há ${Math.floor(m / 60)} h`;
  h.setDate(h.getDate() - 1);
  if (d.toDateString() === h.toDateString()) return `ontem às ${hora(t)}`;
  if (agora - t < 6 * 86400000) return `${["dom.", "seg.", "ter.", "qua.", "qui.", "sex.", "sáb."][d.getDay()]} às ${hora(t)}`;
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")} às ${hora(t)}`;
}

// ---------- quando cada mensagem foi vista ----------
// O banco guarda só a ÚLTIMA leitura da conversa. Cada mudança que chega aqui é anotada neste aparelho: assim dá para dizer a hora de
// cada mensagem, e não a da última vez que a pessoa abriu a conversa.
const CHAVE = (uid) => "hf-leituras-" + uid;
const ler = (uid) => { try { return JSON.parse(localStorage.getItem(CHAVE(uid)) || "{}") || {}; } catch { return {}; } };
export function anotarLeitura(uid, conv, lidoEm, agora = Date.now()) {
  if (!uid || !conv || !lidoEm) return;
  const t = ler(uid), l = t[conv] || [];
  if (l.length && Math.abs(l.at(-1)[0] - lidoEm) < 1000) return;
  if (l.length && l.at(-1)[0] > lidoEm) return;
  l.push([lidoEm, Math.abs(agora - lidoEm) < 2 * MIN ? 1 : 0]); // 1 = vi acontecer; 0 = a pessoa leu com esta página fechada
  t[conv] = l.slice(-60);
  const ids = Object.keys(t);
  if (ids.length > 60) ids.sort((a, b) => t[a].at(-1)[0] - t[b].at(-1)[0]).slice(0, ids.length - 60).forEach((k) => delete t[k]);
  try { localStorage.setItem(CHAVE(uid), JSON.stringify(t)); } catch {}
}
/** { em, exata } ou null. exata = false: foi vista ATÉ aquela hora (pode ter sido antes). */
export function vistaEm(uid, conv, criada, lidoEm) {
  if (!lidoEm || lidoEm < criada) return null;
  const l = ler(uid)[conv] || [], i = l.findIndex((x) => x[0] >= criada);
  if (i < 0) return { em: lidoEm, exata: false };
  // Exata quando vi chegar, ou quando a leitura de antes (anotada) é anterior à mensagem e esta foi vista ao vivo.
  return { em: l[i][0], exata: l[i][1] === 1 };
}

// ---------- registro de chamadas ----------
/** Tentativas seguidas iguais (mesmo tipo, lado e resultado, sem conversa) viram uma linha só: "Cancelada (3)". */
export function juntarTentativas(l, sit) {
  const r = [];
  for (const c of l) {
    const s = sit(c), u = r.at(-1);
    if (u && !s.falou && !u.s.falou && u.c.tipo === c.tipo && u.s.saiu === s.saiu && u.s.estado === s.estado) { u.n++; u.ate = c; } else r.push({ c, s, n: 1, ate: c });
  }
  return r;
}
