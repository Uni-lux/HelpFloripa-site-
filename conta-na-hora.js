// =====================================================
// Abrir já com a conta guardada no aparelho (25/12/2026, prints do dono: tela preta ao abrir o app e demora do Início
// para a rede social). Sem dependências: recebe as funções do Firebase Auth.
//
// Em TODA página (e em cada aba da rede) o Firebase só liberava a conta depois de duas idas à internet:
//   1. baixar a parte de "entrar com Google/Facebook" (só no celular), que o site não usa;
//   2. perguntar ao Google se a conta ainda existe (accounts:lookup), mesmo com a pessoa já dentro.
// Agora a 1ª não é carregada e a 2ª é feita por trás, alguns segundos depois. Isto não afrouxa nada: quem protege os dados
// são as regras e o token, conferidos pelo servidor a cada leitura. Conta apagada, bloqueada ou com a senha trocada em
// outro aparelho sai assim que a conferência responde.
// =====================================================
const DA_CONTA = /\/(accounts:lookup|token)(\?|$)/;
const DO_GOOGLE = /(identitytoolkit|securetoken)\.googleapis\.com/;

export function contaNaHora({ initializeAuth, getAuth, indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence }, app) {
  const original = window.fetch;
  let abrindo = true, adiou = false;
  // Só durante a abertura, uma vez só, e só para essas duas perguntas: responde "sem conexão", e o Firebase segue com a conta guardada,
  // exatamente como já faz quando o aparelho está sem internet.
  const normal = () => { abrindo = false; if (window.fetch === rapido) window.fetch = original; };
  const rapido = function (alvo, op) {
    const url = String(alvo?.url || alvo || "");
    // A pessoa está entrando ou criando a conta agora: daqui em diante, tudo pela internet, sem atalho.
    if (abrindo && DO_GOOGLE.test(url) && !DA_CONTA.test(url)) normal();
    if (abrindo && DO_GOOGLE.test(url) && DA_CONTA.test(url)) { adiou = true; normal(); return Promise.reject(new TypeError("conta-na-hora: conferida logo depois")); }
    return original.call(window, alvo, op);
  };
  window.fetch = rapido;
  let auth;
  // Sem o popupRedirectResolver (Google/Facebook). A conta fica nos mesmos lugares de antes: ninguém precisa entrar de novo.
  try { auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence, browserSessionPersistence] }); }
  catch (e) { console.warn("[Conta]", e?.message || e); auth = getAuth(app); }
  auth.authStateReady().catch(() => {}).then(() => {
    normal();
    if (!adiou || !auth.currentUser) return;
    const conferir = () => auth.currentUser?.reload().catch((e) => {
      // Sem internet não quer dizer nada; conta que não vale mais = sai (a proteção das páginas leva para o login).
      if (/user-(token-expired|disabled|not-found)|invalid-user-token/.test(e?.code || "")) auth.signOut().catch(() => {});
    });
    setTimeout(conferir, 2500);
  });
  return auth;
}
