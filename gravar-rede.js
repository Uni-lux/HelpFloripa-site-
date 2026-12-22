// Gravar direto no banco sem prender a tela (22/12/2026, sem dependências).
// Sem internet o Firestore não dá erro: a gravação fica numa fila e a promessa só termina quando a conexão volta. O botão
// ficava em "Salvando..." para sempre, e quem fechava e fazia de novo mandava duas vezes.
//   await gravarNaRede(() => fb.setDoc(ref, dados), toast)
// Sem internet: nem começa, lança um erro com .semRede e a mensagem pronta (o formulário continua como estava).
// Internet lenta: avisa aos 8 s e continua esperando.
export const SEM_REDE = "Sem internet. O que você preencheu continua aqui: toque de novo quando a conexão voltar.";
export async function gravarNaRede(fazer, avisar) {
  if (navigator.onLine === false) throw Object.assign(new Error(SEM_REDE), { semRede: true, amigavel: true, code: "sem-rede" });
  const lenta = setTimeout(() => avisar?.("A internet está lenta. Ainda tentando..."), 8000);
  try { return await fazer(); } finally { clearTimeout(lenta); }
}
