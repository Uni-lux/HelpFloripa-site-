// Chamar uma Cloud Function "por ação" (corrida, roubos): { acao, ...dados } → resposta. Sem dependências.
// Erro do servidor com texto em português vira Error(mensagem) com .code; sem conexão vira "Sem conexão com o servidor".
let fns = null;
export async function chamarFuncao(nome, acao, dados = {}, timeout = 30000) {
  fns ||= import("https://www.gstatic.com/firebasejs/10.12.2/firebase-functions.js")
    .then((m) => {
      const f = m.getFunctions(window.firebaseApp, "southamerica-east1");
      if (window.__hfFuncoesEmulador) m.connectFunctionsEmulator(f, "127.0.0.1", window.__hfFuncoesEmulador); // só nos testes
      return { m, f };
    });
  const { m, f } = await fns;
  try { return (await m.httpsCallable(f, nome, { timeout })({ acao, ...dados })).data; }
  catch (e) {
    const codigo = String(e?.code || "").replace(/^functions\//, "");
    // Mensagem crua do SDK (o próprio código, "Failed to fetch"...) = rede ou servidor fora; texto em português passa.
    const crua = !e?.message || /^(internal|unavailable|deadline[-_ ]exceeded|not[-_ ]found|failed to fetch|network ?error.*|load failed)$/i.test(String(e.message).trim());
    const x = new Error(["internal", "unavailable", "deadline-exceeded", "not-found"].includes(codigo) && crua ? "Sem conexão com o servidor. Tente de novo." : (e?.message || "Não foi possível agora."));
    x.code = codigo; x.servidor = true; x.details = e?.details; throw x;
  }
}
export const acaoRoubos = (acao, dados) => chamarFuncao("roubos", acao, dados);
// Perfil público e @ (functions/perfil.js): só os campos enviados mudam.
export const salvarPerfil = (dados) => chamarFuncao("perfil", "salvar", dados);
// Perfis de negócio e anúncios de imóveis (functions/negocios.js): salvar, parcial, principal, anuncio, anuncioParcial.
export const acaoNegocios = (acao, dados) => chamarFuncao("negocios", acao, dados, 60000);

// E-mails da conta (functions/emails-conta.js): senha | confirmar | trocar. `reserva` = o jeito do Firebase (usado com a
// chave EMAILS_PROPRIOS desligada ou se o servidor não responder). Erros viram os códigos do Firebase Auth para as
// páginas mostrarem os mesmos avisos de sempre.
export async function emailDaConta(acao, dados, reserva) {
  const { EMAILS_PROPRIOS } = await import("./servidor.js?v=6");
  // Nos testes, window.__hfEmailsProprios liga ou desliga (nav.mjs desliga; t-emails-conta liga).
  if (!(window.__hfEmailsProprios ?? EMAILS_PROPRIOS)) return reserva();
  try { return await chamarFuncao("emailConta", acao, dados); }
  catch (e) {
    const mapa = { "resource-exhausted": "auth/too-many-requests", "invalid-argument": "auth/invalid-email", "already-exists": "auth/email-already-in-use", "failed-precondition": "auth/requires-recent-login", "unauthenticated": "auth/requires-recent-login" };
    // Só os avisos de propósito da função (details.hf); servidor cheio, App Check ou rede = e-mail do Firebase.
    if (mapa[e.code] && e.details?.hf) { const x = new Error(e.message); x.code = mapa[e.code]; x.texto = e.message; throw x; }
    console.warn("[E-mail] servidor sem resposta, usando o do Firebase:", e.code || e.message);
    return reserva();
  }
}
