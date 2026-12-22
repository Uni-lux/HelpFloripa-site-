// =====================================================
// Entrar e cadastros: utilidades comuns
// - destinoSeguro(): para onde ir depois de entrar (só páginas do site).
// - Mostrar/ocultar senha em todo campo .senha.
// - Mensagens de erro do Firebase em português.
// =====================================================
export const $ = (id) => document.getElementById(id);

// Só páginas locais conhecidas (evita "open redirect" para sites externos).
const PAGINAS = ["index.html", "notas.html", "servicos.html", "delivery.html", "shopping.html", "imoveis.html", "saude.html", "automotivo.html", "comunidade.html", "usuarios.html", "feed.html",
  "notificacoes.html", "configuracoes.html", "negocios.html", "mensagens.html", "social.html", "reclamacoes.html", "conta.html", "suporte.html", "compartilhar.html"];
export function destinoSeguro(padrao = "index.html") {
  const pedido = new URLSearchParams(location.search).get("redirect") || new URLSearchParams(location.search).get("continuar");
  if (!pedido) return padrao;
  const m = /^([a-z_-]+\.html)(\?[\w=&%.@-]*)?$/i.exec(pedido);
  return m && PAGINAS.includes(m[1].toLowerCase()) ? pedido : padrao;
}

export function mensagemErro(codigo) {
  return {
    "auth/invalid-credential": "E-mail ou senha incorretos.",
    "auth/wrong-password": "E-mail ou senha incorretos.",
    "auth/user-not-found": "E-mail ou senha incorretos.",
    "auth/invalid-email": "Digite um e-mail válido.",
    "auth/too-many-requests": "Muitas tentativas. Espere alguns minutos e tente de novo.",
    "auth/network-request-failed": "Sem conexão com a internet. Verifique e tente de novo.",
    "auth/email-already-in-use": "Este e-mail já tem uma conta. Entre ou use outro e-mail.",
    "auth/weak-password": "Senha fraca. Use pelo menos 8 caracteres, com maiúscula, minúscula, número e símbolo.",
    "auth/user-disabled": "Esta conta foi desativada. Fale com o suporte.",
    "auth/operation-not-allowed": "Esse tipo de login não está ativo. Fale com o suporte."
  }[codigo] || "Não foi possível concluir agora. Tente de novo.";
}

export function aviso(alvo, texto, tipo = "info") {
  const el = typeof alvo === "string" ? $(alvo) : alvo;
  if (!el) return;
  el.hidden = !texto;
  el.className = "aviso " + tipo;
  el.textContent = texto || "";
}

const OLHO = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-6.5 10-6.5S22 12 22 12s-3.5 6.5-10 6.5S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const OLHO_X = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3l18 18M10.6 5.6c.5-.1.9-.1 1.4-.1 6.5 0 10 6.5 10 6.5s-.9 1.7-2.7 3.4M6.6 6.6C4 8.2 2 12 2 12s3.5 6.5 10 6.5c1.6 0 3-.4 4.2-1M9.9 10.1a3 3 0 004.2 4.2"/></svg>';
document.querySelectorAll(".senha").forEach((box) => {
  const input = box.querySelector("input");
  const b = document.createElement("button");
  b.type = "button"; b.className = "olho"; b.setAttribute("aria-label", "Mostrar senha"); b.setAttribute("aria-pressed", "false");
  b.innerHTML = OLHO;
  b.addEventListener("click", () => {
    const mostrar = input.type === "password";
    input.type = mostrar ? "text" : "password";
    b.innerHTML = mostrar ? OLHO_X : OLHO;
    b.setAttribute("aria-pressed", String(mostrar));
    b.setAttribute("aria-label", mostrar ? "Ocultar senha" : "Mostrar senha");
  });
  box.appendChild(b);
});

// Espera o firebase.js preparar a conexão.
export async function firebasePronto() {
  for (let i = 0; i < 100 && (!window.firebaseAuth || !window.firebaseDb); i++) await new Promise((r) => setTimeout(r, 50));
  if (!window.firebaseAuth) throw new Error("Não foi possível conectar. Verifique sua internet e recarregue a página.");
  return { auth: window.firebaseAuth, db: window.firebaseDb };
}

// Ano do rodapé sempre o de agora.
document.querySelectorAll("[data-ano]").forEach((e) => { e.textContent = String(new Date().getFullYear()); });

// ===== Termos e Privacidade numa janela só com o documento (15/12/2026) =====
// Nas páginas de entrar/criar conta, tocar em "Termos" ou "Privacidade" abre o documento por cima,
// em tela cheia e sem o menu do site (modo leitura). O que a pessoa preencheu continua lá.
// O "voltar" do celular fecha a janela.
(function ligarDocumentos() {
  if (window.__hfDocsLigado) return; window.__hfDocsLigado = true;
  const st = document.createElement("style");
  st.textContent = `
.doc-folha { position: fixed; inset: 0; z-index: 9800; display: grid; background: var(--bg, #000); animation: docSobe .28s cubic-bezier(.2,.8,.2,1); }
.doc-folha iframe { width: 100%; height: 100%; border: 0; background: var(--bg, #000); }
.doc-folha.saindo { animation: docDesce .22s ease-in forwards; }
@keyframes docSobe { from { transform: translateY(24px); opacity: 0; } }
@keyframes docDesce { to { transform: translateY(24px); opacity: 0; } }
@media (prefers-reduced-motion: reduce) { .doc-folha, .doc-folha.saindo { animation: none; } }`;
  document.head.append(st);
  let folha = null;
  const fechar = (porHistorico) => {
    if (!folha) return;
    const f = folha; folha = null;
    f.classList.add("saindo"); setTimeout(() => f.remove(), 230);
    document.documentElement.style.overflow = "";
    if (!porHistorico && history.state?.hfDoc) history.back();
  };
  const abrir = (pagina) => {
    if (folha) return;
    folha = document.createElement("div");
    folha.className = "doc-folha"; folha.setAttribute("role", "dialog"); folha.setAttribute("aria-modal", "true");
    const fr = document.createElement("iframe");
    fr.src = pagina + "?leitura=1"; fr.title = pagina.startsWith("termos") ? "Termos de Uso" : "Política de Privacidade";
    folha.append(fr); document.body.append(folha);
    document.documentElement.style.overflow = "hidden";
    history.pushState({ ...(history.state || {}), hfDoc: 1 }, "");
  };
  document.addEventListener("click", (e) => {
    const a = e.target.closest?.("a[href]");
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const m = /^(termos|privacidade)\.html(#.*)?$/.exec(a.getAttribute("href") || "");
    if (!m) return;
    e.preventDefault();
    abrir(m[1] + ".html");
  });
  addEventListener("popstate", () => { if (folha && !history.state?.hfDoc) fechar(true); });
  addEventListener("message", (e) => { if (e.origin === location.origin && e.data?.hfDoc === "fechar") fechar(false); });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && folha) fechar(false); });
})();

// Botão "Abrir o Gmail/Outlook..." pelo domínio do e-mail (como nas grandes plataformas).
// Provedores de e-mail mais usados no Brasil: nome, página no navegador e o aplicativo no Android (pacote) e no
// iPhone (endereço do app). Qualquer outro e-mail também funciona: o botão abre o aplicativo de e-mail do celular.
const PROVEDORES = [
  { re: /^(gmail|googlemail)\.com$/, nome: "Gmail", url: "https://mail.google.com/mail/u/0/#inbox", android: "com.google.android.gm", ios: "googlegmail://" },
  { re: /^(hotmail|outlook|live|msn)\.(com|com\.br)$/, nome: "Outlook", url: "https://outlook.live.com/mail/", android: "com.microsoft.office.outlook", ios: "ms-outlook://" },
  { re: /^(yahoo|ymail)\.(com|com\.br)$/, nome: "Yahoo Mail", url: "https://mail.yahoo.com/", android: "com.yahoo.mobile.client.android.mail", ios: "ymail://" },
  { re: /^(icloud|me|mac)\.com$/, nome: "iCloud Mail", url: "https://www.icloud.com/mail", ios: "message://" },
  { re: /^uol\.com\.br$/, nome: "UOL Mail", url: "https://email.uol.com.br/" },
  { re: /^bol\.com\.br$/, nome: "BOL Mail", url: "https://email.bol.uol.com.br/" },
  { re: /^terra\.com\.br$/, nome: "Terra Mail", url: "https://mail.terra.com.br/" },
];
export function provedorEmail(email) {
  const d = String(email || "").split("@")[1]?.toLowerCase() || "";
  const p = PROVEDORES.find((x) => x.re.test(d));
  return p ? { nome: p.nome, url: p.url, android: p.android || "", ios: p.ios || "" } : null;
}
const ehAndroid = () => /Android/i.test(navigator.userAgent);
const ehIOS = () => /iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
// Abre o e-mail no APLICATIVO do celular (antes abria a página do Gmail no navegador, 20/12/2026).
// Android: endereço "intent:" com o pacote do app; sem o app instalado, o Chrome abre a página (browser_fallback_url).
// E-mail de outro provedor: abre o aplicativo de e-mail padrão do celular (categoria APP_EMAIL).
// iPhone: endereço do app (googlegmail://...); se em 1,5 s a página continua à vista, abre a página no navegador.
// Computador: a página do provedor numa aba nova; provedor desconhecido = botão escondido.
export function ligarAbrirEmail(a, email) {
  if (!a) return;
  const p = provedorEmail(email);
  a.onclick = null;
  a.target = "_blank"; a.rel = "noopener";
  if (ehAndroid()) {
    const volta = p?.url ? `S.browser_fallback_url=${encodeURIComponent(p.url)};` : "";
    a.href = p?.android
      ? `intent:#Intent;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;package=${p.android};${volta}end`
      : `intent:#Intent;action=android.intent.action.MAIN;category=android.intent.category.APP_EMAIL;${volta}end`;
    a.removeAttribute("target");
    a.textContent = p?.android ? `Abrir o ${p.nome}` : "Abrir meu e-mail";
    a.hidden = false;
    return;
  }
  if (ehIOS()) {
    const app = p?.ios || (p ? "" : "message://");
    if (!app && !p) { a.hidden = true; return; }
    a.href = p?.url || app;
    a.textContent = p ? `Abrir o ${p.nome}` : "Abrir o Mail";
    a.hidden = false;
    if (app) a.onclick = (e) => {
      e.preventDefault();
      let saiu = false;
      const marcar = () => { if (document.hidden) saiu = true; };
      document.addEventListener("visibilitychange", marcar, { once: true });
      location.href = app;
      setTimeout(() => { if (!saiu && !document.hidden && p?.url) window.open(p.url, "_blank", "noopener"); }, 1500);
    };
    return;
  }
  a.hidden = !p;
  if (p) { a.href = p.url; a.textContent = `Abrir o ${p.nome}`; }
}
