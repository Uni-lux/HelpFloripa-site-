// =====================================================
// Entrar (login.html)
// =====================================================
import { $, destinoSeguro, mensagemErro, aviso, firebasePronto } from "./acesso.js?v=10";
import { chamarFuncao } from "./funcoes.js?v=9";

// O campo aceita e-mail, @usuário ou celular. Com "@" no meio e ponto depois = e-mail (entra direto no Firebase);
// o resto vai para o servidor (functions/entrar.js), que acha a conta e confere a senha sem mostrar o e-mail a ninguém.
const ehEmail = (t) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(t);

const destino = destinoSeguro("index.html");
// Vindo de "Senha nova salva" (conta-acao.html) ou de outro link: o e-mail já vem preenchido.
const emailPedido = new URLSearchParams(location.search).get("email");
if (emailPedido && /^[^\s@]{1,64}@[^\s@]{1,190}$/.test(emailPedido)) { $("email").value = emailPedido; queueMicrotask(() => $("senha").focus()); }
// Vindo de outra página (redirect): sem aviso extra, o título já diz o que fazer (pedido do dono, 15/12/2026).
// O link de cadastro leva o mesmo destino.
if (destino !== "index.html") $("linkCadastro").href = `cadastre-se.html?continuar=${encodeURIComponent(destino)}`;

(async function iniciar() {
  let auth;
  try { ({ auth } = await firebasePronto()); } catch (e) { aviso("avisoLogin", e.message, "erro"); return; }
  const A = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js");

  // Já conectado: mostra quem é e oferece continuar.
  const parar = A.onAuthStateChanged(auth, (u) => {
    parar();
    if (!u) return;
    $("jaConectado").hidden = false;
    $("jaNome").textContent = u.displayName || u.email || "sua conta";
    $("formLogin").hidden = true;
    $("continuar").href = destino;
  });
  $("trocarConta").addEventListener("click", async () => {
    await A.signOut(auth).catch(() => {});
    $("jaConectado").hidden = true;
    $("formLogin").hidden = false;
    $("email").focus();
  });

  $("formLogin").addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = $("email").value.trim(), senha = $("senha").value;
    if (!email || !senha) { aviso("avisoLogin", "Preencha o e-mail, @usuário ou celular e a senha.", "erro"); return; }
    const b = $("entrar");
    b.disabled = true; b.textContent = "Entrando...";
    aviso("avisoLogin", "");
    try {
      let cred;
      if (ehEmail(email)) cred = await A.signInWithEmailAndPassword(auth, email, senha);
      else {
        let r;
        try { r = await chamarFuncao("entrar", "entrar", { id: email, senha }, 20000); }
        // chamarFuncao já troca o erro cru (rede, servidor fora) por "Sem conexão com o servidor"; o resto vem em português.
        catch (e2) { const x = new Error(e2.message); x.texto = e2.message || "Não foi possível entrar agora. Tente de novo."; x.code = "hf"; throw x; }
        if (!r?.token) throw Object.assign(new Error("sem token"), { code: "auth/internal-error" });
        cred = await A.signInWithCustomToken(auth, r.token);
      }
      // Confere de novo se a conta está desativada ou com exclusão pedida (portão em firebase.js).
      try { sessionStorage.removeItem("hf-conta-ok-" + cred.user.uid); } catch {}
      // E-mail ainda não confirmado: só entra depois de confirmar (firebase.js também barra nas outras páginas).
      const semConfirmar = !cred.user.emailVerified && (cred.user.providerData || []).some((x) => x.providerId === "password");
      // Troca o login no histórico: com ele lá, o voltar do navegador caía no login, que devolvia para a mesma página.
      location.replace(semConfirmar ? `verificar-email.html?continuar=${encodeURIComponent(destino)}` : destino);
    } catch (err) {
      console.error("[Login]", err);
      const texto = err.texto || mensagemErro(err.code);
      aviso("avisoLogin", ehEmail(email) || err.texto ? texto : texto.replace("E-mail ou senha", "Usuário, celular ou senha"), "erro");
      b.disabled = false; b.textContent = "Entrar";
    }
  });

  // "Esqueceu a senha?" vai para a página própria, já com o e-mail digitado.
  const linkSenha = () => { const e = $("email").value.trim(); $("esqueci").href = "recuperar-senha.html" + (ehEmail(e) ? "?email=" + encodeURIComponent(e) : ""); };
  $("email").addEventListener("input", linkSenha); linkSenha();
})();
