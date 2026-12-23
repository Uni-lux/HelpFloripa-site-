// Limite de ligações sem resposta (23/12/2026). Sem dependências: só a conta; quem lê e grava é o index.js.
// servidor_ligacoes/{quemLiga} {
//   recentes: [{ id, para, em (ms), x? }]  as da última hora (x = passou do limite: não toca nem avisa)
//   travas: { uid: Timestamp }             para esta pessoa, só depois desta hora
//   ate: Timestamp | null                  para qualquer pessoa, só depois desta hora
// }
// As regras do Firestore recusam a chamada enquanto a trava vale. Ligação atendida não conta: quem está conversando e
// liga de novo porque a internet caiu não é barrado.
export const LIMITE_LIGACAO = { mesma: 12, mesmaMs: 15 * 60000, total: 40, totalMs: 60 * 60000, guardar: 80 };

const recentesDe = (d, agora) => (Array.isArray(d?.recentes) ? d.recentes : [])
  .filter((r) => r && typeof r.id === "string" && Number(r.em) > agora - LIMITE_LIGACAO.totalMs);

// Soma uma chamada. `d` = o documento de agora ({} se não existe); travas e ate em ms.
// Devolve { mudou, excesso, recentes, travas, ate }. A mesma chamada de novo não soma outra vez.
export function somarLigacao(d, { id, para }, agora) {
  const recentes = recentesDe(d, agora);
  const travas = Object.fromEntries(Object.entries(d?.travas || {}).filter(([, v]) => v > agora));
  let ate = d?.ate > agora ? d.ate : null;
  const ja = recentes.find((r) => r.id === id);
  if (ja) return { mudou: false, excesso: !!ja.x, recentes, travas, ate };
  const valem = recentes.filter((r) => !r.x);
  const mesma = valem.filter((r) => r.para === para && r.em > agora - LIMITE_LIGACAO.mesmaMs).length;
  const excesso = !!travas[para] || !!ate || mesma >= LIMITE_LIGACAO.mesma || valem.length >= LIMITE_LIGACAO.total;
  recentes.push(excesso ? { id, para, em: agora, x: true } : { id, para, em: agora });
  if (!excesso) {
    // Esta ainda toca; a próxima é que espera.
    if (mesma + 1 >= LIMITE_LIGACAO.mesma) travas[para] = agora + LIMITE_LIGACAO.mesmaMs;
    if (valem.length + 1 >= LIMITE_LIGACAO.total) ate = agora + LIMITE_LIGACAO.totalMs;
  }
  return { mudou: true, excesso, recentes: recentes.slice(-LIMITE_LIGACAO.guardar), travas, ate };
}

// A pessoa atendeu: as tentativas para ela deixam de contar e a espera para ela acaba.
export function atendeuLigacao(d, para, agora) {
  const antes = recentesDe(d, agora), recentes = antes.filter((r) => r.para !== para);
  const travas = Object.fromEntries(Object.entries(d?.travas || {}).filter(([u, v]) => u !== para && v > agora));
  const ate = d?.ate > agora ? d.ate : null;
  return { mudou: recentes.length !== antes.length || !!d?.travas?.[para], recentes, travas, ate };
}
