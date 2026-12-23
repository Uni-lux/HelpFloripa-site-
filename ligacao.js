// Página da ligação (ligacao.html?atender=ID&conversa=C): aberta pelo "Atender" da notificação/tela de chamada do app.
// Atende sozinha (chamadas.js atenderPorId + ?atender) e, quando a chamada acaba, vai para a conversa (como no WhatsApp,
// que volta para o chat depois da ligação). Sem dependências além do firebase.js (que já carregou nesta página).
const q = new URLSearchParams(location.search);
const ID = /^[A-Za-z0-9_-]{1,128}$/.test(q.get("atender") || "") ? q.get("atender") : "";
const CONV = /^[A-Za-z0-9_-]{1,200}$/.test(q.get("conversa") || "") ? q.get("conversa") : "";
const $ = (id) => document.getElementById(id);
let saiu = false;
function irConversa(ms = 0) {
  if (saiu) return; saiu = true;
  setTimeout(() => location.replace(CONV ? `mensagens.html?conversa=${encodeURIComponent(CONV)}` : "mensagens.html"), ms);
}
function terminou(titulo, texto) {
  $("lgTitulo").textContent = titulo; $("lgTexto").textContent = texto || "";
  document.querySelector(".lg-anel").style.animationPlayState = "paused";
  $("lgIr").hidden = false; $("lgIr").onclick = () => irConversa();
  irConversa(2200);
}
addEventListener("hf:chamada-fim", () => irConversa(400));

// Espera o login do firebase.js (window.firebaseAuth) e o usuário.
const esperarAuth = () => new Promise((ok) => {
  const t0 = Date.now();
  const ver = () => (window.firebaseAuth && window.firebaseDb ? ok(window.firebaseAuth) : Date.now() - t0 > 15000 ? ok(null) : setTimeout(ver, 50));
  ver();
});
(async () => {
  if (!ID) return terminou("Chamada não encontrada", "Abrindo a conversa…");
  const auth = await esperarAuth();
  if (!auth) return terminou("Sem conexão", "Não foi possível abrir a chamada.");
  const { onAuthStateChanged } = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js");
  const u = await new Promise((ok) => { const p = onAuthStateChanged(auth, (x) => { p(); ok(x); }); });
  if (!u) { location.replace("login.html?continuar=" + encodeURIComponent("mensagens.html" + (CONV ? "?conversa=" + CONV : ""))); return; }
  const m = await import("./chamadas.js?v=39");
  let r = "erro";
  for (let i = 0; i < 3 && r === "erro"; i++) { r = await m.atenderPorId(ID); if (r === "erro") await new Promise((ok) => setTimeout(ok, 1200)); }
  if (r === "terminou") terminou("A chamada já terminou", "Abrindo a conversa…");
  else if (r === "atendida") terminou("Chamada atendida em outro aparelho", "Abrindo a conversa…");
  else if (r === "erro") terminou("Não foi possível atender", "Abrindo a conversa…");
})();
