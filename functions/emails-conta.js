// =====================================================
// E-mails da conta com a cara do Help Floripa (18/12/2026).
// O Firebase não deixa mais editar os modelos de e-mail deste projeto ("As atualizações de modelos de e-mail não estão
// disponíveis"). Então o servidor gera o link pelo Admin SDK, troca a página do Firebase pela do site
// (conta-acao.html, com o mesmo código) e manda o e-mail por um serviço de envio (Resend), saindo de
// noreply@helpfloripa.com.br, com o texto e a marca do site.
//
// Ações (função emailConta, functions/index.js):
//   senha     { email }        link para criar senha nova. Não precisa estar conectado. Mesma resposta com ou sem conta
//                              (ninguém descobre quem tem conta por aqui).
//   confirmar {}               link de confirmação do e-mail da própria conta (precisa estar conectado).
//   trocar    { novo }         link para trocar o e-mail da conta: vai para o e-mail NOVO e a troca só acontece ao abrir.
//                              Precisa ter entrado com a senha há pouco (o site pede a senha antes).
// Limites: 1 e-mail por endereço a cada 60 s e 6 por dia; 30 por dia por internet (IP). Passo a passo:
// _regras/EMAILS-LEIA-ME.md
// =====================================================
import { HttpsError } from "firebase-functions/v2/https";
import { createHash } from "node:crypto";

export const SITE = "https://helpfloripa.com.br";
export const ESPERA_MS = 60e3, POR_DIA_EMAIL = 6, POR_DIA_IP = 30;
const erro = (codigo, texto) => new HttpsError(codigo, texto);
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;

export function normalizarEmail(e) {
  const x = String(e || "").trim().toLowerCase();
  return x.length <= 254 && EMAIL.test(x) ? x : "";
}
const hash = (t) => createHash("sha256").update("hf-email:" + t).digest("hex").slice(0, 40);
const hojeBR = (agora = Date.now()) => new Date(agora - 3 * 3600e3).toISOString().slice(0, 10);

// "bruno.novo@gmail.com" → "b***o@gmail.com" (o aviso para o e-mail antigo não entrega o endereço novo inteiro).
export function mascararEmail(e) {
  const [u, d] = String(e || "").split("@");
  if (!d) return "";
  return (u.length <= 2 ? u[0] + "*" : u[0] + "***" + u.at(-1)) + "@" + d;
}

// Troca o endereço da página do Firebase (…firebaseapp.com/__/auth/action?…) pela página do site, com o mesmo código.
export function linkDoSite(link, base = SITE) {
  const u = new URL(link);
  const q = new URLSearchParams();
  for (const k of ["mode", "oobCode", "continueUrl", "lang"]) if (u.searchParams.get(k)) q.set(k, u.searchParams.get(k));
  if (!q.get("mode") || !q.get("oobCode")) throw new Error("Link sem código.");
  if (!q.get("lang")) q.set("lang", "pt-BR");
  return `${base}/conta-acao.html?${q}`;
}

// Página para onde o site volta depois (só páginas do próprio site).
export function continuarPara(base, pagina) {
  const p = String(pagina || "");
  return `${base}/${/^[a-z0-9-]+\.html(\?[\w=&%.@+-]*)?$/i.test(p) ? p : "login.html"}`;
}

// ---------- textos ----------
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
function primeiroNome(nome) { const n = String(nome || "").trim().split(/\s+/)[0] || ""; return n.slice(0, 40); }

function moldura({ titulo, ola, paragrafos, botao, link, rodape }) {
  const ps = paragrafos.map((p) => `<p style="font-size:15px;line-height:1.55;margin:0 0 16px;color:#14202a">${p}</p>`).join("");
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(titulo)}</title></head>
<body style="margin:0;padding:0;background:#f1f4f6">
<div style="display:none;max-height:0;overflow:hidden">${esc(titulo)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f4f6;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:16px;font-family:Arial,Helvetica,sans-serif">
<tr><td style="background:#000000;border-radius:16px 16px 0 0;padding:22px 28px">
<span style="font-size:20px;font-weight:bold;letter-spacing:3px;color:#ffffff">HELP <span style="color:#00adee">FLORIPA</span></span>
</td></tr>
<tr><td style="padding:28px">
<p style="font-size:17px;font-weight:bold;margin:0 0 14px;color:#14202a">${esc(ola)}</p>
${ps}
<p style="margin:8px 0 22px"><a href="${esc(link)}" style="display:inline-block;background:#0093cc;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;padding:14px 28px;border-radius:12px">${esc(botao)}</a></p>
<p style="font-size:12px;line-height:1.5;margin:0 0 18px;color:#5b6b76">Se o botão não funcionar, copie e cole no navegador:<br><a href="${esc(link)}" style="color:#0087c2;word-break:break-all">${esc(link)}</a></p>
${rodape.map((r) => `<p style="font-size:13px;line-height:1.5;margin:0 0 8px;color:#5b6b76">${r}</p>`).join("")}
</td></tr>
<tr><td style="border-top:1px solid #e3e8ec;padding:16px 28px;font-size:12px;color:#8c9ca7">Help Floripa · <a href="${SITE}" style="color:#8c9ca7">helpfloripa.com.br</a><br>Este e-mail foi enviado automaticamente. Não responda: para falar com a equipe, use o Suporte no site.</td></tr>
</table></td></tr></table></body></html>`;
}
const CUIDADO = "A equipe do Help Floripa nunca pede a sua senha por mensagem, e-mail ou telefone.";

export function textoEmail(tipo, { nome, email, novo, link }) {
  const n = primeiroNome(nome), ola = n ? `Olá, ${n}!` : "Olá!";
  if (tipo === "senha") {
    const assunto = "Crie uma senha nova no Help Floripa";
    return {
      assunto,
      html: moldura({ titulo: assunto, ola, link, botao: "Criar senha nova",
        paragrafos: [`Recebemos um pedido para criar uma senha nova para a conta <b>${esc(email)}</b>.`, "Toque no botão abaixo. O link vale por 1 hora e só pode ser usado uma vez."],
        rodape: ["Se você não pediu, ignore este e-mail: sua senha continua a mesma e ninguém entra na sua conta sem ela.", CUIDADO] }),
      texto: `${ola}\n\nRecebemos um pedido para criar uma senha nova para a conta ${email}.\nAbra o link (vale por 1 hora):\n${link}\n\nSe você não pediu, ignore este e-mail.\n${CUIDADO}\n\nHelp Floripa · helpfloripa.com.br`
    };
  }
  if (tipo === "confirmar") {
    const assunto = "Confirme seu e-mail no Help Floripa";
    return {
      assunto,
      html: moldura({ titulo: assunto, ola, link, botao: "Confirmar meu e-mail",
        paragrafos: [`Falta só um passo: confirme que <b>${esc(email)}</b> é o seu e-mail.`, "Com o e-mail confirmado você pode mandar mensagens, seguir pessoas, publicar e criar perfis de negócio."],
        rodape: ["Se você não criou uma conta no Help Floripa, ignore este e-mail.", CUIDADO] }),
      texto: `${ola}\n\nConfirme que ${email} é o seu e-mail abrindo o link:\n${link}\n\nSe você não criou uma conta no Help Floripa, ignore este e-mail.\n\nHelp Floripa · helpfloripa.com.br`
    };
  }
  if (tipo === "trocar") {
    const assunto = "Confirme o novo e-mail da sua conta Help Floripa";
    return {
      assunto,
      html: moldura({ titulo: assunto, ola, link, botao: "Confirmar o novo e-mail",
        paragrafos: [`Você pediu para trocar o e-mail da sua conta para <b>${esc(novo)}</b>.`, "A troca só acontece quando você tocar no botão abaixo. Depois, entre com o e-mail novo e a mesma senha."],
        rodape: ["Se você não pediu, ignore este e-mail: nada muda na conta.", CUIDADO] }),
      texto: `${ola}\n\nVocê pediu para trocar o e-mail da sua conta para ${novo}.\nA troca só acontece ao abrir o link:\n${link}\n\nSe você não pediu, ignore este e-mail.\n\nHelp Floripa · helpfloripa.com.br`
    };
  }
  if (tipo === "trocaPedida") {
    const assunto = "Pediram para trocar o e-mail da sua conta Help Floripa";
    const mascara = mascararEmail(novo);
    return {
      assunto,
      html: moldura({ titulo: assunto, ola, link, botao: "Trocar minha senha",
        paragrafos: [`Alguém conectado à sua conta pediu para trocar o e-mail de <b>${esc(email)}</b> para <b>${esc(mascara)}</b>.`,
          "<b>Se foi você</b>, está tudo certo: a troca só acontece quando o link enviado ao e-mail novo for aberto.",
          "<b>Se não foi você</b>, troque sua senha agora pelo botão abaixo e abra um chamado no Suporte. Se a troca acontecer mesmo assim, você ainda vai receber um e-mail para desfazer."],
        rodape: [CUIDADO] }),
      texto: `${ola}\n\nAlguém conectado à sua conta pediu para trocar o e-mail de ${email} para ${mascara}.\nSe foi você, está tudo certo.\nSe NÃO foi você, troque sua senha agora:\n${link}\ne abra um chamado no Suporte do Help Floripa.\n\nHelp Floripa · helpfloripa.com.br`
    };
  }
  throw new Error("tipo");
}

// ---------- envio (Resend) ----------
export async function enviarPorResend({ chave, base = "https://api.resend.com", de, para, assunto, html, texto }) {
  const res = await fetch(`${base}/emails`, {
    method: "POST",
    headers: { Authorization: `Bearer ${chave}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: de, to: [para], subject: assunto, html, text: texto, headers: { "X-Entity-Ref-ID": hash(para + Date.now()) } })
  });
  if (!res.ok) { const t = await res.text().catch(() => ""); const e = new Error(`Resend ${res.status}: ${t.slice(0, 300)}`); e.status = res.status; throw e; }
  return res.json().catch(() => ({}));
}

// ---------- limites ----------
// email_limites/{hash do e-mail} {dia, n, ultimo} e email_limites/ip_{hash} {dia, n}: só o servidor lê e grava.
export async function conferirLimites(db, email, ip, agora = Date.now()) {
  const dia = hojeBR(agora);
  const rE = db.doc(`email_limites/${hash(email)}`), rI = ip ? db.doc(`email_limites/ip_${hash(ip)}`) : null;
  return db.runTransaction(async (t) => {
    const [sE, sI] = await Promise.all([t.get(rE), rI ? t.get(rI) : null]);
    const e = sE.exists && sE.get("dia") === dia ? sE.data() : { dia, n: 0, ultimo: 0 };
    const i = sI?.exists && sI.get("dia") === dia ? sI.data() : { dia, n: 0 };
    if (agora - Number(e.ultimo || 0) < ESPERA_MS) return { ok: false, espera: Math.ceil((ESPERA_MS - (agora - e.ultimo)) / 1000) };
    if (e.n >= POR_DIA_EMAIL || i.n >= POR_DIA_IP) return { ok: false, dia: true };
    const expiraEm = new Date(agora + 2 * 864e5);
    t.set(rE, { dia, n: e.n + 1, ultimo: agora, expiraEm });
    if (rI) t.set(rI, { dia, n: i.n + 1, expiraEm });
    return { ok: true };
  });
}

// ---------- ação ----------
// opc: { auth (Admin Auth), db, enviar(mensagem), base (site), ip, agora }
export async function acaoEmailConta(opc, quem, dados = {}) {
  const { auth, db, enviar, base = SITE, ip = "" } = opc;
  const acao = dados.acao;
  let email, nome = "", novo = "", link;
  const nomeDa = async (uid, user) => user?.displayName || (await db.doc(`usuarios/${uid}`).get().then((s) => s.get("nome")).catch(() => "")) || "";

  if (acao === "senha") {
    email = normalizarEmail(dados.email);
    if (!email) throw erro("invalid-argument", "Digite um e-mail válido.");
    const lim = await conferirLimites(db, email, ip, opc.agora);
    if (!lim.ok) throw erro("resource-exhausted", lim.espera ? `Espere ${lim.espera} s para pedir de novo.` : "Muitos pedidos hoje. Tente amanhã.");
    let user = null;
    try { user = await auth.getUserByEmail(email); } catch (e) { if (e?.code === "auth/user-not-found") return { ok: true }; throw e; }
    if (user.disabled) return { ok: true };
    nome = await nomeDa(user.uid, user);
    link = linkDoSite(await auth.generatePasswordResetLink(email, { url: continuarPara(base, `login.html?email=${encodeURIComponent(email)}`) }), base);
    await enviar({ para: email, ...textoEmail("senha", { nome, email, link }) });
    return { ok: true };
  }

  if (!quem) throw erro("unauthenticated", "Entre na sua conta.");
  const user = await auth.getUser(quem.uid);
  email = normalizarEmail(user.email);
  if (!email) throw erro("failed-precondition", "Sua conta não tem e-mail.");
  nome = await nomeDa(user.uid, user);

  if (acao === "confirmar") {
    if (user.emailVerified) return { ok: true, jaConfirmado: true };
    const lim = await conferirLimites(db, email, ip, opc.agora);
    if (!lim.ok) throw erro("resource-exhausted", lim.espera ? `Espere ${lim.espera} s para pedir de novo.` : "Muitos pedidos hoje. Tente amanhã.");
    link = linkDoSite(await auth.generateEmailVerificationLink(email, { url: continuarPara(base, String(dados.continuar || "index.html")) }), base);
    await enviar({ para: email, ...textoEmail("confirmar", { nome, email, link }) });
    return { ok: true };
  }

  if (acao === "trocar") {
    novo = normalizarEmail(dados.novo);
    if (!novo) throw erro("invalid-argument", "Digite um e-mail válido.");
    if (novo === email) throw erro("invalid-argument", "Esse já é o seu e-mail.");
    // O site pede a senha antes (reautenticar): o login tem que ser de agora há pouco.
    const entrou = Number(quem.token?.auth_time || 0) * 1000;
    if (Date.now() - entrou > 10 * 60e3) throw erro("failed-precondition", "Por segurança, digite sua senha de novo.");
    try { await auth.getUserByEmail(novo); throw erro("already-exists", "Esse e-mail já é de outra conta."); }
    catch (e) { if (e instanceof HttpsError) throw e; if (e?.code !== "auth/user-not-found") throw e; }
    const lim = await conferirLimites(db, novo, ip, opc.agora);
    if (!lim.ok) throw erro("resource-exhausted", lim.espera ? `Espere ${lim.espera} s para pedir de novo.` : "Muitos pedidos hoje. Tente amanhã.");
    link = linkDoSite(await auth.generateVerifyAndChangeEmailLink(email, novo, { url: continuarPara(base, `login.html?email=${encodeURIComponent(novo)}`) }), base);
    await enviar({ para: novo, ...textoEmail("trocar", { nome, novo, link }) });
    // Aviso para o e-mail ATUAL, já no pedido (com o link de senha nova, caso não tenha sido a pessoa).
    // Se falhar, a troca segue: o Firebase ainda manda o aviso com o link de desfazer quando a troca acontecer.
    try {
      const linkSenha = linkDoSite(await auth.generatePasswordResetLink(email, { url: continuarPara(base, `login.html?email=${encodeURIComponent(email)}`) }), base);
      await enviar({ para: email, ...textoEmail("trocaPedida", { nome, email, novo, link: linkSenha }) });
    } catch (e) { console.warn("emailConta: aviso para o e-mail antigo não saiu", e?.message || e); }
    return { ok: true };
  }
  throw erro("invalid-argument", "Ação desconhecida.");
}
