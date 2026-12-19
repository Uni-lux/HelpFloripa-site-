// =====================================================
// Confirmar e-mail (verificar-email.html)
// Dois jeitos de chegar aqui:
// 1) Pelo link do e-mail (?mode=verifyEmail&oobCode=...): a pessoa toca em
//    "Confirmar meu e-mail" (evita que leitores de e-mail usem o link sozinhos).
// 2) Depois do cadastro: a página confere sozinha a cada 4 segundos.
// =====================================================
import { $, destinoSeguro, aviso, firebasePronto, provedorEmail } from "./acesso.js?v=7";

const destino = destinoSeguro("index.html");
const p = new URLSearchParams(location.search);
const oob = p.get("mode") === "verifyEmail" ? p.get("oobCode") : null;
// Sem "continuar sem confirmar": só entra na plataforma quem confirmou o e-mail (firebase.js manda para cá).
// Reenviar: o Firebase limita os envios seguidos; a espera fica guardada no aparelho (recarregar não zera).
const CH_ESPERA = "hf-reenvio-ate";

(async function iniciar() {
  let auth;
  try { ({ auth } = await firebasePronto()); } catch (e) { aviso("avisoVerif", e.message, "erro"); return; }
  const A = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js");

  if (oob) {
    $("modoEspera").hidden = true;
    $("modoLink").hidden = false;
    A.checkActionCode(auth, oob).then((info) => {
      if (info?.data?.email) $("linkEmail").textContent = info.data.email;
    }).catch(() => {
      $("titulo").textContent = "Link expirado";
      $("textoLink").textContent = "Este link já foi usado ou expirou. Entre na sua conta para receber um novo.";
      $("confirmarLink").hidden = true;
      $("irLogin").hidden = false;
    });
    $("confirmarLink").addEventListener("click", async () => {
      const b = $("confirmarLink");
      b.disabled = true; b.textContent = "Confirmando...";
      try {
        await A.applyActionCode(auth, oob);
        await auth.currentUser?.reload().catch(() => {});
        await auth.currentUser?.getIdToken(true).catch(() => {});
        $("titulo").textContent = "E-mail confirmado!";
        $("iconeVerif").classList.add("feito");
        $("textoLink").textContent = "Tudo certo. Agora você pode conversar, publicar, avaliar e anunciar.";
        b.hidden = true;
        aviso("avisoVerif", "Redirecionando...", "ok");
        setTimeout(() => { location.href = destino; }, 1600);
      } catch (err) {
        console.error(err);
        aviso("avisoVerif", err?.code === "auth/invalid-action-code" ? "Este link já foi usado ou expirou. Entre na sua conta para receber um novo." : "Não foi possível confirmar agora. Tente de novo.", "erro");
        b.disabled = false; b.textContent = "Confirmar meu e-mail";
      }
    });
    return;
  }

  let usuario = null, intervalo = null;
  A.onAuthStateChanged(auth, (u) => {
    if (!u) { if (window.__hfIrLogin) window.__hfIrLogin(); else location.href = "login.html"; return; }
    usuario = u;
    $("emailUsuario").textContent = u.email || "";
    const prov = provedorEmail(u.email), ab = $("abrirEmail");
    ab.hidden = !prov;
    if (prov) { ab.href = prov.url; ab.textContent = `Abrir o ${prov.nome}`; }
    if (u.emailVerified) return concluido();
    clearInterval(intervalo);
    intervalo = setInterval(conferir, 4000);
  });
  async function conferir() {
    if (!usuario) return false;
    try { await A.reload(usuario); } catch {}
    if (usuario.emailVerified) { clearInterval(intervalo); concluido(); return true; }
    return false;
  }
  function concluido() {
    // Atualiza o login para as regras do banco já enxergarem o e-mail confirmado.
    usuario?.getIdToken(true).catch(() => {});
    $("titulo").textContent = "E-mail confirmado!";
    $("iconeVerif").classList.add("feito"); $("esperando").hidden = true;
    aviso("avisoVerif", "Tudo certo. Redirecionando...", "ok");
    setTimeout(() => { location.href = destino; }, 1400);
  }
  $("jaConfirmei").addEventListener("click", async () => {
    const b = $("jaConfirmei");
    b.disabled = true; b.classList.add("carregando");
    if (!(await conferir())) aviso("avisoVerif", "Ainda não encontramos a confirmação. Abra o link do e-mail (veja também o spam) e tente de novo.", "erro");
    b.disabled = false; b.classList.remove("carregando");
  });
  // Contagem no botão ("Reenviar em 0:42") até poder pedir de novo.
  let tEspera = null;
  function esperar(seg) {
    const b = $("reenviar");
    const ate = Date.now() + seg * 1000;
    try { localStorage.setItem(CH_ESPERA, String(ate)); } catch {}
    clearInterval(tEspera);
    const pintar = () => {
      const s = Math.ceil((ate - Date.now()) / 1000);
      if (s <= 0) { clearInterval(tEspera); b.disabled = false; b.textContent = "Reenviar e-mail"; return; }
      b.disabled = true; b.innerHTML = ""; b.append("Reenviar em ", Object.assign(document.createElement("span"), { className: "tempo", textContent: `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` }));
    };
    pintar(); tEspera = setInterval(pintar, 1000);
  }
  try { const ate = Number(localStorage.getItem(CH_ESPERA) || 0); if (ate > Date.now()) esperar(Math.ceil((ate - Date.now()) / 1000)); } catch {}
  $("reenviar").addEventListener("click", async () => {
    const b = $("reenviar");
    if (!usuario || b.disabled) return;
    b.disabled = true;
    try {
      const { emailDaConta } = await import("./funcoes.js?v=7");
      const r = await emailDaConta("confirmar", { continuar: new URLSearchParams(location.search).get("continuar") || "index.html" }, () => A.sendEmailVerification(usuario));
      if (r?.jaConfirmado) { location.reload(); return; }
      aviso("avisoVerif", "E-mail reenviado! Veja sua caixa de entrada, o spam e a aba Promoções.", "ok");
      esperar(60);
    } catch (err) {
      if (err?.code === "auth/too-many-requests" && err.texto) {
        const seg = /Espere (\d+) (s|min)/.exec(err.texto);
        aviso("avisoVerif", `${err.texto} O último link enviado continua valendo: procure na caixa de entrada e no spam.`, "erro");
        esperar(seg ? +seg[1] * (seg[2] === "min" ? 60 : 1) : 5 * 60);
      } else if (err?.code === "auth/too-many-requests") {
        aviso("avisoVerif", "Você pediu vários e-mails seguidos e o envio ficou travado por alguns minutos. O último link enviado continua valendo: procure na caixa de entrada e no spam.", "erro");
        esperar(5 * 60);
      } else {
        aviso("avisoVerif", "Não foi possível reenviar agora. Tente em instantes.", "erro");
        b.disabled = false;
      }
    }
  });
  $("sairConta").addEventListener("click", async () => {
    await A.signOut(auth).catch(() => {});
    location.href = "login.html";
  });
})();
