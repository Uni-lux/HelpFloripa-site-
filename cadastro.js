// =====================================================
// Criar conta (cadastre-se.html)
// - Uma conta para tudo: contratar, comprar, publicar e anunciar.
// - @usuário reservado na mesma transação que cria o perfil.
// =====================================================
import { $, destinoSeguro, mensagemErro, aviso, firebasePronto } from "./acesso.js?v=10";
import { senhaForte, primeiroProblema, ligarSenhaForte } from "./senha-forte.js?v=2";
import { camposEndereco } from "./endereco.js?v=1";
import { abrirData } from "./campos.js?v=4";
import { salvarPerfil, emailDaConta } from "./funcoes.js?v=9";

const IDADE_MIN = 16;
// Estado e cidade (lista do IBGE): obrigatórios no cadastro.
const local = camposEndereco($("cadLocal"), { campos: ["uf", "cidade"], rotuloCidade: "Sua cidade" });
if (destinoSeguro("") ) $("linkLogin").href = `login.html?redirect=${encodeURIComponent(destinoSeguro(""))}`;

// ---------- telefone ----------
$("telefone").addEventListener("input", () => {
  // Preenchimento automático do celular manda "+55 87 98135-2848": o 55 do país (e o 0 da operadora)
  // saem antes de formatar, senão o 55 tomava o lugar do DDD.
  let d = $("telefone").value.replace(/\D/g, "");
  if (d.length >= 12 && d.startsWith("55")) d = d.slice(2);
  if (d.length >= 11 && d.startsWith("0")) d = d.slice(1);
  d = d.slice(0, 11);
  $("telefone").value = d.length > 10 ? d.replace(/(\d{2})(\d{5})(\d{0,4})/, "($1) $2-$3")
    : d.length > 6 ? d.replace(/(\d{2})(\d{4})(\d{0,4})/, "($1) $2-$3")
    : d.length > 2 ? d.replace(/(\d{2})(\d{0,5})/, "($1) $2") : d ? `(${d}` : "";
});

// ---------- senha forte (lista de requisitos ao vivo) ----------
const nomeCompletoOk = (n) => { const ps = String(n || "").trim().split(/\s+/).filter((p) => /\p{L}{2,}/u.test(p)); return ps.length >= 2; };
const dadosSenha = () => ({ nome: $("nome").value, nick: $("nick").value, email: $("email").value, telefone: $("telefone").value, nascimento: $("nascimento").value });
const regrasSenha = ligarSenhaForte({ campo: $("senha"), lista: $("senhaRegras"), dados: dadosSenha });
["nome", "nick", "email", "telefone", "nascimento"].forEach((id) => $(id).addEventListener("input", () => { if ($("senha").value) regrasSenha.atualizar(); }));

// ---------- data de nascimento ----------
// Dia, Mês e Ano em qualquer ordem, como nas grandes redes; o botão abre o calendário do site. Os dois mudam o mesmo
// campo (#nascimento, escondido). Qualquer data pode ser escolhida: a idade mínima é conferida no "Continuar".
const nasc = $("nascimento"), partesNasc = [$("nascDia"), $("nascMes"), $("nascAno")];
{
  const MESES = ["Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho", "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro"];
  const [dia, mes, ano] = partesNasc, h = new Date(), dois = (n) => String(n).padStart(2, "0");
  const opcao = (s, v, t) => { const o = document.createElement("option"); o.value = v; o.textContent = t; s.appendChild(o); };
  MESES.forEach((m, i) => opcao(mes, dois(i + 1), m));
  for (let a = h.getFullYear(); a >= h.getFullYear() - 110; a--) opcao(ano, String(a), String(a));
  nasc.min = `${h.getFullYear() - 110}-01-01`;
  nasc.max = `${h.getFullYear()}-${dois(h.getMonth() + 1)}-${dois(h.getDate())}`;
  nasc.dataset.comecar = `${h.getFullYear() - 25}-01-01`; // sem data ainda: o calendário abre na escolha do ano
  // Só os dias que o mês tem (sem o ano, fevereiro vai até 29). O dia que deixou de existir volta a "Dia".
  const pintarDias = () => {
    const n = mes.value ? new Date(Number(ano.value) || 2000, Number(mes.value), 0).getDate() : 31, era = dia.value;
    if (dia.options.length === n + 1) return;
    dia.length = 1; for (let d = 1; d <= n; d++) opcao(dia, dois(d), String(d));
    dia.value = Number(era) <= n ? era : "";
  };
  const cor = () => partesNasc.forEach((s) => s.classList.toggle("vazio", !s.value));
  partesNasc.forEach((s) => s.addEventListener("change", () => {
    pintarDias(); cor();
    const v = partesNasc.every((x) => x.value) ? `${ano.value}-${mes.value}-${dia.value}` : "";
    if (nasc.value !== v) { nasc.value = v; nasc.dispatchEvent(new Event("input", { bubbles: true })); }
  }));
  const doCampo = () => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(nasc.value); if (m) { ano.value = m[1]; mes.value = m[2]; pintarDias(); dia.value = m[3]; cor(); } };
  nasc.addEventListener("change", doCampo);
  $("nascCal").addEventListener("click", () => abrirData(nasc));
  pintarDias(); cor();
}
// Onde pôr o foco quando falta a data: a parte vazia.
const focoNasc = () => partesNasc.find((s) => !s.value) || partesNasc[0];
const problemaNasc = () => {
  const i = idade(nasc.value);
  if (!nasc.value) return ["Escolha o dia, o mês e o ano da sua data de nascimento.", focoNasc()];
  if (i === null || i < 0) return ["Informe uma data de nascimento válida.", focoNasc()];
  if (i < IDADE_MIN) return [`Para criar uma conta é preciso ter ${IDADE_MIN} anos ou mais.`, focoNasc()];
  return null;
};
function idade(s) {
  const n = new Date(s + "T00:00:00");
  if (isNaN(n.getTime())) return null;
  const h = new Date();
  let i = h.getFullYear() - n.getFullYear();
  const m = h.getMonth() - n.getMonth();
  if (m < 0 || (m === 0 && h.getDate() < n.getDate())) i--;
  return i;
}

// ---------- gênero em botões (sem a lista do celular) ----------
document.querySelectorAll("[data-genero]").forEach((b) => b.addEventListener("click", () => {
  $("genero").value = b.dataset.genero;
  document.querySelectorAll("[data-genero]").forEach((x) => x.setAttribute("aria-checked", String(x === b)));
}));

// O aviso vermelho some assim que a pessoa mexe para corrigir.
["input", "change"].forEach((ev) => $("formCadastro").addEventListener(ev, () => {
  const a = $("avisoCadastro");
  if (!a.hidden && a.classList.contains("erro")) aviso("avisoCadastro", "");
}));

// ---------- confirmar senha: avisa na hora se são iguais ----------
$("confirmar").addEventListener("input", () => {
  const c = $("confirmar").value, el = $("confirmarStatus");
  if (!c) { el.textContent = ""; el.className = "ajuda"; return; }
  const igual = c === $("senha").value;
  el.textContent = igual ? "As senhas são iguais." : (c.length >= $("senha").value.length ? "As senhas não são iguais." : "");
  el.className = "ajuda " + (igual ? "ok" : "erro");
});

// ---------- passos (15/12/2026, pedido do dono: cadastro no estilo do login, em 3 passos) ----------
let nickLivre = false, nickVerificando = false;
const NOMES_PASSO = ["Sobre você", "Contato e cidade", "Sua senha"];
let passo = 1;
function irPasso(n, { historico = true } = {}) {
  n = Math.max(1, Math.min(3, n));
  const subiu = n > passo;
  passo = n;
  document.querySelectorAll(".cad-passo").forEach((f) => {
    const ativo = Number(f.dataset.passo) === n;
    f.hidden = !ativo;
    f.classList.toggle("entra-dir", ativo && subiu);
    f.classList.toggle("entra-esq", ativo && !subiu);
  });
  document.querySelectorAll(".cad-progresso span").forEach((s, i) => s.classList.toggle("on", i < n));
  $("passoNome").textContent = `Passo ${n} de 3 · ${NOMES_PASSO[n - 1]}`;
  $("voltarPasso").hidden = n === 1;
  $("continuar").hidden = n === 3;
  $("criar").hidden = n !== 3;
  aviso("avisoCadastro", "");
  // Cada passo vira um passo do histórico: o voltar do celular volta um passo (não sai do cadastro).
  if (historico) history.pushState({ ...(history.state || {}), hfCadPasso: n }, "");
  window.scrollTo({ top: 0 });
  const primeiro = document.querySelector(`.cad-passo[data-passo="${n}"] input:not([type=hidden]), .cad-passo[data-passo="${n}"] select`);
  if (primeiro && subiu && matchMedia("(pointer: fine)").matches) primeiro.focus({ preventScroll: true });
}
window.addEventListener("popstate", (e) => {
  const n = e.state?.hfCadPasso || 1;
  if (n !== passo) irPasso(n, { historico: false });
});
history.replaceState({ ...(history.state || {}), hfCadPasso: 1 }, "");

// Confere o passo; devolve [texto, campo] do 1º problema ou null.
function problemaNoPasso(n) {
  const nome = $("nome").value.trim(), nick = $("nick").value.trim().toLowerCase();
  if (n === 1) {
    if (!nomeCompletoOk(nome)) return ["Escreva o seu nome completo (nome e sobrenome).", $("nome")];
    if (/[<>{}\\]/.test(nome)) return ["O nome não pode ter sinais como < > { }.", $("nome")];
    if (nickVerificando) return ["Espere um instante: estamos conferindo o @usuário.", $("nick")];
    if (nick.length < 3 || !nickLivre) return ["Escolha um @usuário válido e disponível.", $("nick")];
    const pn = problemaNasc(); if (pn) return pn;
  }
  if (n === 2) {
    const email = $("email").value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return ["Informe um e-mail válido.", $("email")];
    if ($("telefone").value.replace(/\D/g, "").length < 10) return ["Informe um telefone com DDD.", $("telefone")];
    const erroLocal = local.validar();
    if (erroLocal) return [erroLocal, null];
  }
  return null;
}
const passoDe = (el) => Number(el?.closest?.(".cad-passo")?.dataset.passo || passo);
$("continuar").addEventListener("click", () => {
  const p = problemaNoPasso(passo);
  if (p) { aviso("avisoCadastro", p[0], "erro"); p[1]?.focus(); return; }
  irPasso(passo + 1);
});
$("voltarPasso").addEventListener("click", () => { if (history.state?.hfCadPasso > 1) history.back(); else irPasso(passo - 1); });

// ---------- sair sem terminar ----------
let podeSair = false;
const comecou = () => ["nome", "nick", "email", "telefone", "senha", "confirmar", "nascimento"].some((id) => $(id).value.trim());
$("cancelar").addEventListener("click", (e) => {
  if (passo > 1) { e.preventDefault(); $("voltarPasso").click(); return; }
  if (comecou() && !podeSair) { e.preventDefault(); $("modalSair").hidden = false; $("ficar").focus(); } });
$("ficar").addEventListener("click", () => { $("modalSair").hidden = true; });
$("sair").addEventListener("click", () => { podeSair = true; location.href = "index.html"; });
window.addEventListener("beforeunload", (e) => { if (comecou() && !podeSair) { e.preventDefault(); e.returnValue = ""; } });

(async function iniciar() {
  let auth, db;
  try { ({ auth, db } = await firebasePronto()); } catch (e) { aviso("avisoCadastro", e.message, "erro"); return; }
  const [A, F] = await Promise.all([
    import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js"),
    import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js")
  ]);

  // ---------- @usuário ----------
  const normalizar = (v) => String(v || "").trim().toLowerCase().replace(/\s+/g, "");
  let tempo = null;
  const status = (t, c = "") => { $("nickStatus").textContent = t; $("nickStatus").className = "ajuda " + c; };
  $("nick").addEventListener("input", () => {
    $("nick").value = $("nick").value.replace(/\s+/g, "").replace(/^@/, "");
    const n = normalizar($("nick").value);
    nickLivre = false; nickVerificando = false; clearTimeout(tempo);
    if (n.length < 3) return status("Mínimo de 3 caracteres, sem espaços.");
    if (!/^[a-z0-9._]+$/.test(n)) return status("Use só letras, números, ponto ou underline.", "erro");
    status("Verificando...");
    nickVerificando = true;
    tempo = setTimeout(async () => {
      try {
        const s = await F.getDoc(F.doc(db, "nicknames", n));
        if (normalizar($("nick").value) !== n) return;
        nickVerificando = false;
        if (s.exists()) status(`@${n} já está em uso.`, "erro");
        else { nickLivre = true; status(`@${n} está disponível.`, "ok"); }
      } catch { nickVerificando = false; status("Não foi possível verificar agora. Tente de novo.", "erro"); }
    }, 450);
  });

  // ---------- enviar ----------
  $("formCadastro").addEventListener("submit", async (e) => {
    e.preventDefault();
    // Enter num campo dos passos 1 e 2 = Continuar.
    if (passo < 3) { $("continuar").click(); return; }
    const erro = (t, foco) => { if (foco && passoDe(foco) !== passo) irPasso(passoDe(foco)); aviso("avisoCadastro", t, "erro"); foco?.focus(); };
    for (const n of [1, 2]) { const p = problemaNoPasso(n); if (p) { irPasso(n); aviso("avisoCadastro", p[0], "erro"); p[1]?.focus(); return; } }
    const nome = $("nome").value.trim(), nick = normalizar($("nick").value), email = $("email").value.trim().toLowerCase();
    const telefone = $("telefone").value.trim(), senha = $("senha").value;
    // Nome completo (17/11/2026, pedido dele): pelo menos nome e sobrenome; para os outros aparecem só os dois.
    if (!nomeCompletoOk(nome)) return erro("Escreva o seu nome completo (nome e sobrenome).", $("nome"));
    if (nick.length < 3 || !nickLivre) return erro("Escolha um @usuário válido e disponível.", $("nick"));
    if (!email) return erro("Informe seu e-mail.", $("email"));
    if (telefone.replace(/\D/g, "").length < 10) return erro("Informe um telefone com DDD.", $("telefone"));
    const pn = problemaNasc(); if (pn) return erro(...pn);
    if (!senhaForte(senha, dadosSenha())) { regrasSenha.mostrarFaltas(); return erro(primeiroProblema(senha, dadosSenha()), $("senha")); }
    if (senha !== $("confirmar").value) return erro("As senhas não são iguais.", $("confirmar"));
    const erroLocal = local.validar();
    if (erroLocal) { irPasso(2); return erro(erroLocal); }
    const { uf, cidade, cidadeIbge } = local.ler();
    if (!$("aceite").checked) return erro("Para continuar, aceite os Termos de Uso e a Política de Privacidade.", $("aceite"));

    const b = $("criar");
    b.disabled = true; b.classList.add("carregando"); b.textContent = "Criando sua conta…";
    aviso("avisoCadastro", "");
    const refNick = F.doc(db, "nicknames", nick);
    let user = null;
    try {
      if ((await F.getDoc(refNick)).exists()) throw new Error("nickname-em-uso");
      const cred = await A.createUserWithEmailAndPassword(auth, email, senha);
      user = cred.user;
      await A.updateProfile(user, { displayName: nome });
      // A conta (parte privada) é gravada aqui; o perfil público e a reserva do @ são feitos pelo servidor
      // (functions/perfil.js), que recusa se o @ acabou de ser escolhido por outra pessoa.
      await F.setDoc(F.doc(db, "usuarios", user.uid), {
        uid: user.uid, nome, nickname: nick, dataNascimento: nasc.value, ...(["f", "m", "o"].includes(document.getElementById("genero")?.value) ? { genero: document.getElementById("genero").value } : {}), telefone, email, cidade, uf, cidadeIbge,
        fotoPerfil: "", fotoCapa: "", tipoUsuario: "usuario", aceiteTermos: true, criadoEm: F.serverTimestamp()
      });
      try { await salvarPerfil({ nome, nickname: nick, cidade, uf, cidadeIbge, fotoPerfil: "" }); }
      catch (e2) {
        await F.deleteDoc(F.doc(db, "usuarios", user.uid)).catch(() => {});
        throw e2?.code === "already-exists" ? new Error("nickname-em-uso") : e2;
      }
      podeSair = true;
      // Sem e-mail confirmado não dá para mandar mensagens, seguir, publicar nem anunciar.
      try { await emailDaConta("confirmar", { continuar: destinoSeguro("index.html") }, () => A.sendEmailVerification(user)); } catch (err) { console.warn("E-mail de confirmação não enviado:", err); }
      aviso("avisoCadastro", "Conta criada! Enviamos um link de confirmação para o seu e-mail.", "ok");
      const depois = destinoSeguro("index.html");
      setTimeout(() => { location.href = `verificar-email.html?continuar=${encodeURIComponent(depois)}`; }, 1200);
    } catch (err) {
      console.error("[Cadastro]", err);
      // Texto do servidor só quando é recusa de propósito (functions/perfil.js escreve em português); erro do banco
      // ou inesperado nunca mostra a mensagem crua em inglês.
      const DE_PROPOSITO = ["invalid-argument", "failed-precondition", "already-exists", "permission-denied", "resource-exhausted", "unauthenticated", "out-of-range"];
      const codigo = String(err?.code || "").replace(/^functions\//, "");
      let msg;
      if (err?.message === "nickname-em-uso") msg = `@${nick} acabou de ser escolhido por outra pessoa. Escolha outro.`;
      else if (codigo.startsWith("auth/")) msg = mensagemErro(codigo);
      else if (err?.servidor && (DE_PROPOSITO.includes(codigo) || err?.details?.hf) && err.message) msg = err.message;
      else if (!navigator.onLine) msg = "Sem conexão com a internet. Confira e tente de novo.";
      // Queda da rede no meio e erro interno do servidor chegam iguais ("internal"): um texto que vale para os dois.
      else if (["unavailable", "deadline-exceeded"].includes(codigo) || (err?.servidor && /^Sem conexão/.test(err.message || ""))) msg = "Não deu para falar com o servidor agora. Confira a internet e tente de novo.";
      else msg = "Não foi possível criar a conta agora. Tente de novo em instantes.";
      if (user) {
        try { await A.deleteUser(user); }
        catch { msg = "Sua conta foi criada, mas houve um problema ao salvar seus dados. Fale com o suporte pela página de Contato."; }
      }
      aviso("avisoCadastro", msg, "erro");
      b.disabled = false; b.classList.remove("carregando"); b.textContent = "Criar minha conta";
    }
  });
})();
