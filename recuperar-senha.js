// =====================================================
// Esqueceu a senha? (recuperar-senha.html): manda o link do Firebase para criar uma senha nova.
// Duas telas, como nas grandes plataformas: pedir (e-mail) → "Verifique seu e-mail" (abrir o Gmail,
// reenviar com espera, usar outro e-mail). Por segurança a resposta é sempre a mesma (não conta se o
// e-mail tem conta ou não). Espera de 60 s entre envios (5 min se o Firebase disser "muitos envios").
// =====================================================
import { $, mensagemErro, aviso, firebasePronto, provedorEmail } from "./acesso.js?v=7";

const ESPERA = "hf-senha-ate";
const p = new URLSearchParams(location.search);
if (p.get("email")) $("email").value = p.get("email").slice(0, 120);
if (p.get("continuar")) $("linkEntrar").href = `login.html?continuar=${encodeURIComponent(p.get("continuar"))}`;
let ultimoEmail = "";

const falta = () => { let ate = 0; try { ate = Number(localStorage.getItem(ESPERA) || 0); } catch {} return Math.ceil((ate - Date.now()) / 1000); };
function travar() {
  const f = falta(), b = $("enviar"), r = $("reenviar");
  if (f > 0) {
    b.disabled = true; b.textContent = `Enviar de novo em ${f} s`;
    r.disabled = true; r.textContent = `Reenviar em ${f} s`;
    clearTimeout(travar._t); travar._t = setTimeout(travar, 1000);
  } else {
    b.disabled = false; b.textContent = "Enviar link";
    r.disabled = false; r.textContent = "Reenviar e-mail";
  }
}
travar();

function mostrarEnviado(email) {
  ultimoEmail = email;
  $("etapaPedir").hidden = true; $("etapaEnviado").hidden = false;
  $("emailEnviado").textContent = email;
  const prov = provedorEmail(email), a = $("abrirEmail");
  a.hidden = !prov;
  if (prov) { a.href = prov.url; a.textContent = `Abrir o ${prov.nome}`; }
  $("etapaEnviado").querySelector("h1").focus?.();
}

(async function iniciar() {
  let auth;
  try { ({ auth } = await firebasePronto()); } catch (e) { aviso("avisoSenha", e.message, "erro"); return; }
  const A = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js");
  auth.languageCode = "pt-BR";

  async function enviar(email, botao) {
    const texto = botao.textContent;
    botao.disabled = true; botao.classList.add("carregando");
    try {
      // Depois de criar a senha nova, o link volta para o login já com o e-mail.
      // E-mail do Help Floripa pelo servidor (funcoes.js emailDaConta); desligado ou fora do ar = o do Firebase.
      const { emailDaConta } = await import("./funcoes.js?v=7");
      await emailDaConta("senha", { email }, () => A.sendPasswordResetEmail(auth, email, { url: `${location.origin}/login.html?email=${encodeURIComponent(email)}` }).catch((err) => {
        // Domínio ainda não autorizado para o retorno: manda sem ele (o link funciona igual).
        if (err.code === "auth/unauthorized-continue-uri" || err.code === "auth/invalid-continue-uri") return A.sendPasswordResetEmail(auth, email);
        throw err;
      }));
      try { localStorage.setItem(ESPERA, String(Date.now() + 60000)); } catch {}
      aviso("avisoSenha", "");
      mostrarEnviado(email);
    } catch (err) {
      // E-mail sem conta: a mesma resposta (ninguém descobre quem tem conta aqui).
      if (err.code === "auth/user-not-found") {
        try { localStorage.setItem(ESPERA, String(Date.now() + 60000)); } catch {}
        mostrarEnviado(email);
      }
      else {
        // O servidor do Help Floripa diz quanto esperar ("Espere 45 s", "Espere 15 min"); o do Firebase, não (5 min).
        const seg = /Espere (\d+) (s|min)/.exec(err.texto || "");
        if (err.code === "auth/too-many-requests") try { localStorage.setItem(ESPERA, String(Date.now() + (seg ? +seg[1] * (seg[2] === "min" ? 60e3 : 1e3) : 300000))); } catch {}
        $("etapaPedir").hidden = false; $("etapaEnviado").hidden = true;
        aviso("avisoSenha", err.texto || mensagemErro(err.code), "erro");
      }
    } finally {
      botao.classList.remove("carregando"); botao.textContent = texto; travar();
    }
  }

  $("formSenha").addEventListener("submit", (e) => {
    e.preventDefault();
    const email = $("email").value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { aviso("avisoSenha", "Digite um e-mail válido.", "erro"); $("email").focus(); return; }
    enviar(email, $("enviar"));
  });
  $("reenviar").addEventListener("click", () => { if (ultimoEmail && falta() <= 0) enviar(ultimoEmail, $("reenviar")); });
  $("outroEmail").addEventListener("click", () => {
    $("etapaEnviado").hidden = true; $("etapaPedir").hidden = false;
    $("email").value = ""; $("email").focus();
  });
})();
