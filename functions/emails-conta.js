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
// Limites: por endereço 1 a cada 60 s até o 3º do dia; depois disso o site usa o e-mail do Firebase (o endereço pode ser
// de outra pessoa, e ninguém trava o e-mail de ninguém); 30 por dia por internet (IP); 3 pedidos de troca por conta por dia. Passo a passo:
// _regras/EMAILS-LEIA-ME.md
// =====================================================
import { HttpsError } from "firebase-functions/v2/https";
import { createHash } from "node:crypto";

export const SITE = "https://helpfloripa.com.br";
export const ESPERA_MS = 60e3, ESPERA_LONGA_MS = 15 * 60e3, APOS_N = 3, POR_DIA_EMAIL = 10, POR_DIA_IP = 30, TROCAS_POR_DIA = 3;
// Teto do dia para TODOS os e-mails (o plano grátis do Resend manda 100 por dia). Passou = o site usa o e-mail do
// Firebase (ninguém fica sem o link, e um ataque não esgota o envio de quem precisa de verdade).
export const TETO_DIA_PADRAO = 90;
// Resposta da "senha nova" com tempo mínimo: com ou sem conta demora igual (pelo tempo não dá para saber quem tem conta).
export const TEMPO_MIN_SENHA = 1500;
// Erros "de propósito" levam details.hf: só esses viram aviso na tela; qualquer outro (servidor cheio, App Check,
// erro de rede) faz o site usar o e-mail padrão do Firebase (funcoes.js emailDaConta).
const erro = (codigo, texto) => new HttpsError(codigo, texto, { hf: 1 });
// Só o formato comum (letras, números e . _ % + ' -): vírgula, aspas, < > e espaços ficam de fora (nada de
// "a@b.com,outro@c.com" chegando ao envio). E-mail fora do comum = o site usa o e-mail do Firebase.
const EMAIL = /^[a-z0-9._%+'-]{1,64}@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,24}$/;

export function normalizarEmail(e) {
  const x = String(e || "").trim().toLowerCase();
  return x.length <= 254 && EMAIL.test(x) && !x.includes("..") ? x : "";
}
// Parece e-mail mas foge do formato comum (acento, símbolo raro): deixa o Firebase cuidar.
const pareceEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(e || "").trim()) && String(e).length <= 254;
const hash = (t) => createHash("sha256").update("hf-email:" + t).digest("hex").slice(0, 40);
const hojeBR = (agora = Date.now()) => new Date(agora - 3 * 3600e3).toISOString().slice(0, 10);

// "bruno.novo@gmail.com" → "b***o@gmail.com" (o aviso para o e-mail antigo não entrega o endereço novo inteiro).
export function mascararEmail(e) {
  const [u, d] = String(e || "").split("@");
  if (!d) return "";
  return (u.length <= 2 ? u[0] + "*" : u[0] + "***" + u.at(-1)) + "@" + d;
}

// Troca o endereço da página do Firebase (…firebaseapp.com/__/auth/action?…) pela página do site, com o mesmo código.
export function linkDoSite(link, base = SITE, continuar = "") {
  const u = new URL(link);
  const q = new URLSearchParams();
  for (const k of ["mode", "oobCode", "continueUrl", "lang"]) if (u.searchParams.get(k)) q.set(k, u.searchParams.get(k));
  // Link gerado sem o "voltar para" (domínio fora da lista do Firebase): a página do site volta para cá mesmo assim
  // (conta-acao.js só aceita páginas do próprio site).
  if (!q.get("continueUrl") && continuar) q.set("continueUrl", continuar);
  if (!q.get("mode") || !q.get("oobCode")) throw new Error("Link sem código.");
  if (!q.get("lang")) q.set("lang", "pt-BR");
  return `${base}/conta-acao.html?${q}`;
}

// Gera o link do Firebase com o "voltar para" e, se o domínio não estiver na lista de domínios autorizados do
// Firebase Authentication ("Domain not allowlisted by project"), gera sem ele: o continueUrl vai pelo linkDoSite.
// (19/12/2026: com o domínio fora da lista, todos os e-mails próprios caíam no e-mail padrão do Firebase.)
export function dominioRecusado(e) {
  const t = `${e?.code || ""} ${e?.message || ""}`;
  return /allowlist|unauthorized-continue-uri|invalid-continue-uri|UNAUTHORIZED_DOMAIN/i.test(t);
}
export async function gerarLink(gerar, url) {
  try { return await gerar({ url }); }
  catch (e) {
    if (!dominioRecusado(e)) throw e;
    console.warn("emailConta: domínio fora da lista do Firebase, link sem o voltar-para:", e?.message || e);
    return gerar(undefined);
  }
}

// Página para onde o site volta depois (só páginas do próprio site).
export function continuarPara(base, pagina) {
  const p = String(pagina || "");
  return `${base}/${/^[a-z0-9-]+\.html(\?[\w=&%.@+-]*)?$/i.test(p) ? p : "login.html"}`;
}

// ---------- textos ----------
const esc = (t) => String(t ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
// E-mail escrito no texto sem virar link azul no Gmail (espaço invisível antes do "@" e de cada ponto).
export const semLink = (v) => esc(v).replace(/@/g, "&#8203;@").replace(/\./g, "&#8203;.");
// Só o primeiro nome e só letras: o nome é escrito pela pessoa e o e-mail vai sair do domínio do Help Floripa
// (nada de "www.golpe.com", números ou símbolos no "Olá, ...").
export function primeiroNome(nome) {
  const n = String(nome || "").normalize("NFC").trim().split(/\s+/)[0] || "";
  return /^[\p{L}][\p{L}'’-]{0,24}$/u.test(n) ? n : "";
}

// IP de quem pediu. O X-Forwarded-For chega como "o que o aparelho inventou, ..., IP real[, IP do balanceador do
// Google]": quem acrescenta à direita é o Google, então lê da direita para a esquerda pulando os endereços internos e
// os do balanceador (35.191.0.0/16, 130.211.0.0/22). Assim funciona com e sem balanceador e o que o aparelho
// escreve à esquerda nunca é usado.
function ipInterno(ip) {
  const v4 = ip.replace(/^::ffff:/i, "");
  const m = v4.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (m) {
    const [a, b, c] = [+m[1], +m[2], +m[3]];
    return a === 10 || a === 127 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 169 && b === 254) ||
      (a === 100 && b >= 64 && b <= 127) || (a === 35 && b === 191) || (a === 130 && b === 211 && c <= 3);
  }
  const x = ip.toLowerCase();
  return x === "::1" || x.startsWith("fc") || x.startsWith("fd") || x.startsWith("fe80");
}
export function ipDe(req) {
  const xff = String(req?.headers?.["x-forwarded-for"] || "").split(",").map((x) => x.trim()).filter(Boolean);
  for (let i = xff.length - 1; i >= 0; i--) if (!ipInterno(xff[i])) return xff[i];
  return xff[xff.length - 1] || req?.ip || "";
}

// ---------- e-mail com a cara do site ----------
// Escuro como o site (fundo #000, painel #111, ciano #00ADEE). Tudo em tabelas e estilo na linha (Gmail, Outlook e
// Apple Mail); a logo é uma imagem do site com o nome escrito no "alt" (aplicativos que bloqueiam imagem mostram o texto).
const COR = { fundo: "#000000", painel: "#111111", caixa: "#0a0f12", borda: "#1f2a31", ciano: "#00adee", texto: "#ffffff", suave: "#c3cdd4", apagado: "#7f8f99" };
const FONTE = "font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

// "18/12/2026 às 19:20 (horário de Brasília)"
export function quandoCurto(agora = Date.now()) {
  const f = (o) => new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", ...o }).format(new Date(agora));
  return `${f({ day: "2-digit", month: "2-digit", year: "numeric" })} às ${f({ hour: "2-digit", minute: "2-digit", hour12: false })}`;
}
export function quandoBR(agora = Date.now()) {
  const f = (o) => new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", ...o }).format(new Date(agora));
  return `${f({ day: "2-digit", month: "2-digit", year: "numeric" })} às ${f({ hour: "2-digit", minute: "2-digit", hour12: false })} (horário de Brasília)`;
}

function moldura({ base = SITE, titulo, previa, etiqueta, chamada, ola, paragrafos, detalhes = [], antesDoBotao = [], botao, link, nota, lista, alerta, motivo }) {
  const P = (t) => `<p style="margin:0 0 16px;font-size:15px;line-height:1.65;color:${COR.suave}">${t}</p>`;
  const caixa = (dentro, extra = "") => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 22px"><tr><td bgcolor="${COR.caixa}" style="background:${COR.caixa};border:1px solid ${COR.borda};border-radius:14px;padding:16px 18px;${extra}">${dentro}</td></tr></table>`;
  // Dados do pedido um embaixo do outro (rótulo pequeno em cima, valor embaixo): lado a lado, no celular, o rótulo e o valor
  // quebravam em várias linhas. O e-mail vai com um espaço invisível antes do ponto para o Gmail não pintar de link azul.
  const det = detalhes.length ? caixa(detalhes.map(([r, v, sub], i) =>
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"${i ? ` style="border-top:1px solid ${COR.borda}"` : ""}><tr>
<td style="padding:${i ? "12px" : "0"} 0 ${i < detalhes.length - 1 ? "12px" : "0"}"><p style="margin:0 0 4px;font-size:11px;font-weight:700;letter-spacing:1px;text-transform:uppercase;color:${COR.apagado}">${esc(r)}</p>
<p style="margin:0;font-size:15px;line-height:1.45;color:${COR.texto};font-weight:600;word-break:break-word"><span style="color:${COR.texto};text-decoration:none">${/@/.test(v) ? semLink(v) : esc(v)}</span>${sub ? `<span style="font-weight:400;color:${COR.apagado};font-size:13px"> &middot; ${esc(sub)}</span>` : ""}</p></td></tr></table>`).join(""), "padding:14px 18px;") : "";
  const blocos = (lst) => lst.map((b) => caixa(`<p style="margin:0 0 6px;font-size:14px;font-weight:700;color:${b.cor || COR.texto}">${esc(b.titulo)}</p><p style="margin:0;font-size:14px;line-height:1.6;color:${COR.suave}">${b.texto}</p>`, b.destaque ? `border-left:3px solid ${b.destaque};` : "")).join("");
  const lis = lista ? `<p style="margin:4px 0 12px;font-size:14px;font-weight:700;color:${COR.texto}">${esc(lista.titulo)}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 22px">${lista.itens.map((t, i) => `<tr>
<td width="30" style="vertical-align:top;padding:0 0 10px"><div style="width:22px;height:22px;line-height:22px;border-radius:11px;border:1px solid ${COR.ciano};color:${COR.ciano};font-size:12px;font-weight:700;text-align:center">${lista.numeros ? i + 1 : "&#10003;"}</div></td>
<td style="vertical-align:top;padding:2px 0 10px;font-size:14px;line-height:1.55;color:${COR.suave}">${t}</td></tr>`).join("")}</table>` : "";
  const ano = new Date().getFullYear();
  const rodLink = (t, u) => `<a href="${base}/${u}" style="color:#9aa7b0;text-decoration:none;font-weight:600">${t}</a>`;
  return `<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark"><meta name="supported-color-schemes" content="dark"><title>${esc(titulo)}</title>
<style>:root{color-scheme:dark;supported-color-schemes:dark}body{margin:0;padding:0}a{color:${COR.ciano}}@media (max-width:520px){.hf-pad{padding:26px 20px!important}.hf-h1{font-size:22px!important}}</style></head>
<body bgcolor="${COR.fundo}" style="margin:0;padding:0;background:${COR.fundo}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:${COR.fundo}">${esc(previa)}${"&#8199;&#847; ".repeat(40)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${COR.fundo}" style="background:${COR.fundo}"><tr><td align="center" style="padding:28px 12px 36px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;${FONTE}">
<tr><td align="center" style="padding:0 0 22px"><a href="${base}" style="text-decoration:none"><img src="${base}/email-logo.png" width="180" height="63" alt="HELP FLORIPA" style="display:block;border:0;width:180px;height:auto;color:${COR.texto};font-size:20px;font-weight:700;letter-spacing:3px"></a></td></tr>
<tr><td bgcolor="${COR.painel}" style="background:${COR.painel};border:1px solid ${COR.borda};border-radius:20px;overflow:hidden">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr><td height="3" bgcolor="${COR.ciano}" style="height:3px;line-height:3px;font-size:0;background:${COR.ciano};background-image:linear-gradient(90deg,#0087c2,${COR.ciano},#7fdcff);border-radius:20px 20px 0 0">&nbsp;</td></tr>
<tr><td class="hf-pad" style="padding:32px 32px 30px">
<p style="margin:0 0 10px;font-size:11px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:${COR.ciano}">${esc(etiqueta)}</p>
<h1 class="hf-h1" style="margin:0 0 20px;font-size:25px;line-height:1.3;font-weight:700;color:${COR.texto}">${esc(chamada)}</h1>
<p style="margin:0 0 12px;font-size:16px;font-weight:600;color:${COR.texto}">${esc(ola)}</p>
${paragrafos.map(P).join("")}
${det}${blocos(antesDoBotao)}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 12px"><tr><td align="center" bgcolor="${COR.ciano}" style="border-radius:12px;background:${COR.ciano}">
<a href="${esc(link)}" style="display:block;padding:16px 20px;text-align:center;font-size:16px;font-weight:700;color:#00141d;text-decoration:none;border-radius:12px;${FONTE}">${esc(botao)} &rarr;</a></td></tr></table>
${nota ? `<p style="margin:0 0 24px;font-size:12px;line-height:1.5;color:${COR.apagado};text-align:center">${esc(nota)}</p>` : `<div style="height:12px;line-height:12px;font-size:0">&nbsp;</div>`}
${lis}${alerta ? blocos([alerta]) : ""}
<p style="margin:0;font-size:12px;line-height:1.55;color:${COR.apagado}">O botão não abriu? <a href="${esc(link)}" style="color:${COR.ciano};text-decoration:underline">Toque aqui para abrir pelo link</a>.</p>
</td></tr>
<tr><td style="border-top:1px solid ${COR.borda};padding:18px 32px 22px" class="hf-pad">
<p style="margin:0;font-size:13px;line-height:1.55;color:${COR.suave}"><b style="color:${COR.texto}">A equipe do Help Floripa nunca pede a sua senha</b> por mensagem, e-mail ou telefone. Na dúvida, entre pelo site digitando <b style="color:${COR.texto}">helpfloripa.com.br</b>.</p>
</td></tr></table></td></tr>
<tr><td align="center" style="padding:24px 16px 0;font-size:12px;line-height:1.7;color:${COR.apagado}">
<p style="margin:0 0 16px;white-space:nowrap">${rodLink("Ajuda", "ajuda.html")}<span style="color:#3d4a52">&nbsp;&nbsp;·&nbsp;&nbsp;</span>${rodLink("Segurança", "seguranca.html")}<span style="color:#3d4a52">&nbsp;&nbsp;·&nbsp;&nbsp;</span>${rodLink("Privacidade", "privacidade.html")}<span style="color:#3d4a52">&nbsp;&nbsp;·&nbsp;&nbsp;</span>${rodLink("Termos", "termos.html")}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:420px;margin:0 auto 14px"><tr><td style="border-top:1px solid ${COR.borda};font-size:0;line-height:0;height:1px">&nbsp;</td></tr></table>
<p style="margin:0 0 8px">${motivo}</p>
<p style="margin:0 0 14px">E-mail automático, não responda. Para falar com a equipe, use o ${rodLink("Suporte", "suporte.html")} no site.</p>
<p style="margin:0;color:#56646d">&copy; ${ano} Help Floripa<br>Tudo que você precisa em um só&nbsp;lugar</p>
</td></tr></table></td></tr></table></body></html>`;
}

const DICAS_SENHA = { titulo: "Dicas para uma senha forte", itens: ["Use 8 caracteres ou mais, com letras maiúsculas e minúsculas.", "Misture números e símbolos.", "Não repita a senha de outro site e não use seu nome ou data de nascimento."] };

export function textoEmail(tipo, { nome, email, novo, link, quando = quandoBR(), curto = quando.replace(/ \(horário de Brasília\)$/, ""), base = SITE }) {
  const n = primeiroNome(nome), ola = n ? `Olá, ${n}!` : "Olá!";
  const rodape = (t) => `${ola}\n\n${t}\n\nA equipe do Help Floripa nunca pede a sua senha por mensagem, e-mail ou telefone.\n\nHelp Floripa · helpfloripa.com.br\nE-mail automático, não responda. Para falar com a equipe, use o Suporte no site.`;
  if (tipo === "senha") {
    const assunto = "Crie uma senha nova no Help Floripa";
    return {
      assunto,
      html: moldura({ base, titulo: assunto, previa: "Toque no botão para escolher uma senha nova. O link vale por 1 hora.", etiqueta: "Segurança da conta",
        chamada: "Crie uma senha nova", ola, link, botao: "Criar senha nova", nota: "O link vale por 1 hora e só pode ser usado uma vez.",
        paragrafos: ["Recebemos um pedido para criar uma senha nova para a sua conta. Toque no botão abaixo e escolha uma senha que você ainda não usou."],
        detalhes: [["Conta", email], ["Pedido em", curto, "horário de Brasília"], ["Validade", "1 hora", "uso único"]],
        lista: DICAS_SENHA,
        alerta: { titulo: "Não foi você?", texto: "Pode ignorar este e-mail: sua senha continua a mesma e ninguém entra na sua conta sem ela. Se receber vários destes sem ter pedido, abra um chamado no Suporte.", destaque: COR.ciano },
        motivo: `Você recebeu este e-mail porque pediram uma senha nova para ${semLink(email)} no Help Floripa.` }),
      texto: rodape(`Recebemos um pedido para criar uma senha nova para a conta ${email} (${quando}).\n\nAbra o link para criar a senha nova (vale por 1 hora e só pode ser usado uma vez):\n${link}\n\nNão foi você? Ignore este e-mail: sua senha continua a mesma.`)
    };
  }
  if (tipo === "confirmar") {
    const assunto = "Confirme seu e-mail no Help Floripa";
    return {
      assunto,
      html: moldura({ base, titulo: assunto, previa: "Falta só um passo para começar a usar o Help Floripa.", etiqueta: "Boas-vindas",
        chamada: "Confirme seu e-mail", ola, link, botao: "Confirmar meu e-mail", nota: "Se o link expirar, peça outro na tela de confirmação do site.",
        paragrafos: ["Que bom ter você no Help Floripa! Falta só um passo: confirmar que este e-mail é seu."],
        detalhes: [["E-mail", email], ["Pedido em", curto, "horário de Brasília"]],
        lista: { titulo: "Com o e-mail confirmado, você pode", itens: ["Conversar com profissionais e negócios pelo chat.", "Pedir orçamentos, fazer pedidos e avaliar atendimentos.", "Criar o perfil do seu negócio e anunciar."] },
        alerta: { titulo: "Não criou uma conta?", texto: "Ignore este e-mail. Sem a confirmação, ninguém usa uma conta com este endereço.", destaque: COR.ciano },
        motivo: `Você recebeu este e-mail porque ${semLink(email)} foi usado para criar uma conta no Help Floripa.` }),
      texto: rodape(`Falta só um passo: confirme que ${email} é o seu e-mail abrindo o link:\n${link}\n\nNão criou uma conta no Help Floripa? Ignore este e-mail.`)
    };
  }
  if (tipo === "trocar") {
    const assunto = "Confirme o novo e-mail da sua conta Help Floripa";
    return {
      assunto,
      html: moldura({ base, titulo: assunto, previa: "A troca só acontece quando você confirmar.", etiqueta: "Alteração de e-mail",
        chamada: "Confirme seu novo e-mail", ola, link, botao: "Confirmar o novo e-mail",
        paragrafos: ["Você pediu para que a sua conta passe a usar este endereço. A troca só acontece quando você tocar no botão abaixo."],
        detalhes: [["E-mail novo", novo], ["Pedido em", curto, "horário de Brasília"]],
        lista: { numeros: true, titulo: "Depois de confirmar", itens: ["Entre no Help Floripa com o e-mail novo.", "Sua senha continua a mesma.", "O e-mail antigo recebe um aviso da troca."] },
        alerta: { titulo: "Não foi você?", texto: "Ignore este e-mail: nada muda na conta.", destaque: COR.ciano },
        motivo: `Você recebeu este e-mail porque pediram para trocar o e-mail de uma conta do Help Floripa para ${semLink(novo)}.` }),
      texto: rodape(`Você pediu para trocar o e-mail da sua conta para ${novo} (${quando}).\nA troca só acontece ao abrir o link:\n${link}\n\nDepois, entre com o e-mail novo e a mesma senha.\nNão foi você? Ignore este e-mail.`)
    };
  }
  if (tipo === "trocaPedida") {
    const assunto = "Pediram para trocar o e-mail da sua conta Help Floripa";
    const mascara = mascararEmail(novo);
    return {
      assunto,
      html: moldura({ base, titulo: assunto, previa: "Se não foi você, troque sua senha agora.", etiqueta: "Alerta de segurança",
        chamada: "Pediram para trocar o e-mail da sua conta", ola, link, botao: "Trocar minha senha", nota: "O link vale por 1 hora e só pode ser usado uma vez.",
        paragrafos: ["Alguém conectado à sua conta pediu para trocar o e-mail de acesso. Por segurança, avisamos o e-mail atual."],
        detalhes: [["E-mail atual", email], ["E-mail novo", mascara], ["Pedido em", curto, "horário de Brasília"]],
        antesDoBotao: [
          { titulo: "Foi você?", texto: "Está tudo certo. A troca só acontece quando o link enviado ao e-mail novo for aberto.", destaque: "#2fbf71" },
          { titulo: "Não foi você?", texto: "Troque sua senha agora pelo botão abaixo e abra um chamado no Suporte. Se a troca acontecer mesmo assim, você ainda recebe um e-mail para desfazer.", destaque: "#f5b301", cor: "#ffd166" }
        ],
        motivo: `Você recebeu este e-mail porque é o endereço atual de uma conta do Help Floripa (${semLink(email)}).` }),
      texto: rodape(`Alguém conectado à sua conta pediu para trocar o e-mail de ${email} para ${mascara} (${quando}).\n\nFoi você? Está tudo certo.\nNÃO foi você? Troque sua senha agora:\n${link}\ne abra um chamado no Suporte do Help Floripa.`)
    };
  }
  throw new Error("tipo");
}

// ---------- envio (Resend) ----------
// O Resend aceita poucos envios por segundo (plano grátis: 2/s). A troca manda 2 seguidos: com 429 ou erro do lado
// deles (5xx), tenta de novo até 2 vezes, esperando um pouco mais a cada vez.
export async function enviarPorResend(m, tentativa = 0) {
  try { return await enviarUmaVez(m); }
  catch (e) {
    if (tentativa < 2 && (e.status === 429 || e.status >= 500)) { await new Promise((r) => setTimeout(r, 700 * (tentativa + 1))); return enviarPorResend(m, tentativa + 1); }
    throw e;
  }
}
async function enviarUmaVez({ chave, base = "https://api.resend.com", de, para, assunto, html, texto }) {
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
// email_limites/_dia_{AAAA-MM-DD} {n}: teto do dia (todos os e-mails). uid_{uid} {dia, trocas}: trocas de e-mail por conta.
export async function conferirLimites(db, email, ip, agora = Date.now(), { teto = TETO_DIA_PADRAO, extras = 1, uid = "" } = {}) {
  const dia = hojeBR(agora);
  const rE = db.doc(`email_limites/${hash(email)}`), rI = ip ? db.doc(`email_limites/ip_${hash(ip)}`) : null;
  const rG = db.doc(`email_limites/_dia_${dia}`), rU = uid ? db.doc(`email_limites/uid_${uid}`) : null;
  return db.runTransaction(async (t) => {
    const [sE, sI, sG, sU] = await Promise.all([t.get(rE), rI ? t.get(rI) : null, t.get(rG), rU ? t.get(rU) : null]);
    const e = sE.exists && sE.get("dia") === dia ? sE.data() : { dia, n: 0, ultimo: 0 };
    const i = sI?.exists && sI.get("dia") === dia ? sI.data() : { dia, n: 0 };
    const g = sG.exists ? Number(sG.get("n") || 0) : 0;
    const u = sU?.exists && sU.get("dia") === dia ? sU.data() : { dia, trocas: 0 };
    // Até o 3º do dia, 1 por minuto; depois, 1 a cada 15 min e no máximo 10 por dia NESTE envio. O endereço pode ser
    // de outra pessoa (qualquer um digita o e-mail de alguém na "senha nova"): passou do 3º ou do 10º, em vez de
    // travar o dono, o site manda o e-mail padrão do Firebase (firebase: true), que tem os limites dele.
    const espera = e.n >= APOS_N ? ESPERA_LONGA_MS : ESPERA_MS;
    if (agora - Number(e.ultimo || 0) < espera) return { ok: false, espera: Math.ceil((espera - (agora - e.ultimo)) / 1000), firebase: e.n >= APOS_N };
    if (e.n >= POR_DIA_EMAIL) return { ok: false, dia: true, firebase: true };
    if (i.n >= POR_DIA_IP || (rU && u.trocas >= TROCAS_POR_DIA)) return { ok: false, dia: true };
    if (g + extras > teto) return { ok: false, teto: true };
    const expiraEm = new Date(agora + 2 * 864e5);
    t.set(rE, { dia, n: e.n + 1, ultimo: agora, expiraEm });
    if (rI) t.set(rI, { dia, n: i.n + 1, expiraEm });
    if (rU) t.set(rU, { dia, trocas: u.trocas + 1, expiraEm });
    t.set(rG, { n: g + extras, expiraEm });
    return { ok: true };
  });
}
function barrar(lim) {
  // Teto do dia: "unavailable" faz o site mandar o e-mail do Firebase (funcoes.js emailDaConta).
  // Endereço com muitos pedidos (talvez de outra pessoa): idem, sem marca, para não travar o dono do e-mail.
  // Fica no registro (antes passava calado e parecia defeito: 20/12/2026).
  if (lim.teto || lim.firebase) console.warn("emailConta: limite, vai o e-mail do Firebase:", lim.teto ? "teto do dia" : `mesmo endereço (${lim.espera ? "espera " + lim.espera + " s" : "10 no dia"})`);
  if (lim.teto) throw erro("unavailable", "Envio próprio no limite do dia.");
  if (lim.firebase) throw new HttpsError("unavailable", "Muitos pedidos para este endereço: vai o e-mail do Firebase.");
  const t = lim.espera > 90 ? `${Math.ceil(lim.espera / 60)} min` : `${lim.espera} s`;
  throw erro("resource-exhausted", lim.espera ? `Espere ${t} para pedir de novo.` : "Muitos pedidos hoje. Tente amanhã.");
}
const dormir = (ms) => new Promise((r) => setTimeout(r, Math.max(0, ms)));

// ---------- ação ----------
// opc: { auth (Admin Auth), db, enviar(mensagem), base (site), ip, agora }
export async function acaoEmailConta(opc, quem, dados) {
  if (!dados || typeof dados !== "object") dados = {};
  const { auth, db, enviar, base = SITE, ip = "" } = opc;
  const lim = { teto: opc.teto ?? TETO_DIA_PADRAO };
  const acao = dados.acao;
  let email, nome = "", novo = "", link;
  const nomeDa = async (uid, user) => user?.displayName || (await db.doc(`usuarios/${uid}`).get().then((s) => s.get("nome")).catch(() => "")) || "";

  if (acao === "senha") {
    email = normalizarEmail(dados.email);
    if (!email) {
      if (pareceEmail(dados.email)) throw new HttpsError("unavailable", "E-mail fora do formato comum.");
      throw erro("invalid-argument", "Digite um e-mail válido.");
    }
    const inicio = Date.now(), minimo = opc.tempoMin ?? TEMPO_MIN_SENHA;
    const igualar = () => dormir(minimo + Math.random() * 400 - (Date.now() - inicio));
    const l = await conferirLimites(db, email, ip, opc.agora, lim);
    if (!l.ok) { await igualar(); barrar(l); }
    try {
      let user = null;
      try { user = await auth.getUserByEmail(email); } catch (e) { if (e?.code !== "auth/user-not-found") throw e; }
      if (user && !user.disabled) {
        nome = await nomeDa(user.uid, user);
        const volta = continuarPara(base, `login.html?email=${encodeURIComponent(email)}`);
        link = linkDoSite(await gerarLink((o) => auth.generatePasswordResetLink(email, o), volta), base, volta);
        await enviar({ para: email, ...textoEmail("senha", { nome, email, link, base, quando: quandoBR(opc.agora) }) });
      }
    } catch (e) {
      // Falha no envio também espera o mesmo tempo (o erro rápido entregaria que a conta existe); o site usa o do Firebase.
      await igualar();
      throw e;
    }
    await igualar();
    return { ok: true };
  }

  if (!quem) throw erro("unauthenticated", "Entre na sua conta.");
  const user = await auth.getUser(quem.uid);
  email = normalizarEmail(user.email);
  if (!email) throw new HttpsError("unavailable", "E-mail da conta fora do formato comum."); // o Firebase cuida
  nome = await nomeDa(user.uid, user);

  if (acao === "confirmar") {
    if (user.emailVerified) return { ok: true, jaConfirmado: true };
    const l = await conferirLimites(db, email, ip, opc.agora, lim);
    if (!l.ok) barrar(l);
    const volta = continuarPara(base, String(dados.continuar || "index.html"));
    link = linkDoSite(await gerarLink((o) => auth.generateEmailVerificationLink(email, o), volta), base, volta);
    await enviar({ para: email, ...textoEmail("confirmar", { nome, email, link, base, quando: quandoBR(opc.agora) }) });
    return { ok: true };
  }

  if (acao === "trocar") {
    novo = normalizarEmail(dados.novo);
    if (!novo) {
      if (pareceEmail(dados.novo)) throw new HttpsError("unavailable", "E-mail fora do formato comum.");
      throw erro("invalid-argument", "Digite um e-mail válido.");
    }
    if (novo === email) throw erro("invalid-argument", "Esse já é o seu e-mail.");
    // O site pede a senha antes (reautenticar): o login tem que ser de agora há pouco.
    const entrou = Number(quem.token?.auth_time || 0) * 1000;
    if (Date.now() - entrou > 10 * 60e3) throw erro("failed-precondition", "Por segurança, digite sua senha de novo.");
    // 2 e-mails (o novo e o aviso para o atual) e no máximo 3 pedidos de troca por conta por dia. O limite vem ANTES
    // de olhar se o e-mail já tem conta: senão dava para testar quantos e-mails quisesse ("já é de outra conta").
    const l = await conferirLimites(db, novo, ip, opc.agora, { ...lim, extras: 2, uid: user.uid });
    if (!l.ok) barrar(l);
    try { await auth.getUserByEmail(novo); throw erro("already-exists", "Esse e-mail já é de outra conta."); }
    catch (e) { if (e instanceof HttpsError) throw e; if (e?.code !== "auth/user-not-found") throw e; }
    const volta = continuarPara(base, `login.html?email=${encodeURIComponent(novo)}`);
    link = linkDoSite(await gerarLink((o) => auth.generateVerifyAndChangeEmailLink(email, novo, o), volta), base, volta);
    await enviar({ para: novo, ...textoEmail("trocar", { nome, novo, link, base, quando: quandoBR(opc.agora) }) });
    // Aviso para o e-mail ATUAL, já no pedido (com o link de senha nova, caso não tenha sido a pessoa).
    // Se falhar, a troca segue: o Firebase ainda manda o aviso com o link de desfazer quando a troca acontecer.
    try {
      const voltaS = continuarPara(base, `login.html?email=${encodeURIComponent(email)}`);
      const linkSenha = linkDoSite(await gerarLink((o) => auth.generatePasswordResetLink(email, o), voltaS), base, voltaS);
      await enviar({ para: email, ...textoEmail("trocaPedida", { nome, email, novo, link: linkSenha, base, quando: quandoBR(opc.agora) }) });
    } catch (e) { console.warn("emailConta: aviso para o e-mail antigo não saiu", e?.message || e); }
    return { ok: true };
  }
  throw erro("invalid-argument", "Ação desconhecida.");
}
