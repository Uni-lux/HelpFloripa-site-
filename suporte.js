// =====================================================
// Ajuda e suporte (suporte.html): chamados da pessoa com a equipe.
// suporte/{id} + suporte/{id}/mensagens. Quem está suspenso também consegue
// abrir chamado (para contestar). A equipe responde pelo painel e também pode abrir
// uma conversa com a pessoa: tudo aparece como "Suporte Help Floripa" (conta oficial).
// - Início (27/12/2026): três abas (Em andamento | Encerrados | Avisos) e o resto no "+" (novo chamado, denunciar, contestar,
//   Central de ajuda). Abre na hora com a última lista guardada no aparelho (hf-sup-lista-<uid>).
// - Novo chamado: assunto em cartões com dica de cada um; prioridade e prazo da resposta (suporte-fila.js: golpe =
//   urgente 2 h, pagamento/contestação/plano Pro = alta 8 h, o resto 24 h); enquanto a pessoa escreve, as respostas da
//   Central de Ajuda que combinam aparecem ("Resolveu" não abre chamado); até 3 chamados em andamento por pessoa.
// - Conversa: etapas (Recebido → Em atendimento → Respondido → Encerrado), balões por dia,
//   ⋯ com Encerrar/Reabrir, Reportar este atendimento e Copiar protocolo; encerrado: nota de 1 a 5
//   (suporte_notas/{chamado}).
// - Reportar atendimento: reportes/atendimento_{chamado}_{uid} (só moderação e donos leem). Com as
//   regras antigas vira um chamado "Denúncia" com o reporte, para não se perder.
// - Denunciar: busca a pessoa e abre a denúncia do perfil (denuncias.js).
// Avisos da equipe (avisos/{id}); ?aviso=ID abre um aviso e ?chamado=ID um chamado
// (links das notificações). Abrir marca como lido (avisos.lidoEm / usuarios.suporteLido).
// =====================================================
import { $, el, icone, toast, erroAmigavel, abrirFolha, fecharFolha, abrirOpcoes, linhaPessoa, fb, eu, dados, iniciarRede } from "./rede.js?v=289";
import { SUPORTE, seloOficial, fotoSuporte, marcarChamadoLido } from "./avisos-equipe.js?v=3";
import { buscarPessoas } from "./pessoas.js?v=11";
import { abrirDenuncia } from "./denuncias.js?v=35";
import { irPagina, ligarQuadro } from "./quadro-rede.js?v=7";
import { ligarDeslizarFlash } from "./deslizar-flash.js?v=32";
import { ligarTelaNativa } from "./tela-nativa.js?v=25";
import { ligarVoltar } from "./voltar.js?v=34";
import { prepararAnexo, blocoAnexo, previaAnexo, aceitos } from "./anexos-suporte.js?v=3";
import { PRIORIDADES, prioridadeDe, prioridadeChamado, textoPrevisao, MAX_ABERTOS } from "./suporte-fila.js?v=2";
import { palavrasDe } from "./busca.js?v=1";
import { lerPlano, nivelPlano } from "./planos-base.js?v=18";
import { chamarFuncao } from "./funcoes.js?v=9";
// O voltar fecha as janelas desta página (também dentro das Mensagens), sem depender da cópia do firebase.js no aparelho.
ligarVoltar(); ligarQuadro(); ligarDeslizarFlash();

const CATS = [
  ["conta", "Minha conta", "Acesso, senha, e-mail", "chave", "#00adee", "Se não consegue entrar, diga o e-mail da conta e o que aparece na tela. Nunca mande a sua senha."],
  ["negocio", "Negócio ou anúncio", "Perfil, cardápio, vitrine", "maleta", "#2fbf71", "Diga qual negócio (nome) e o que você tentou fazer. Se puder, conte em qual página estava."],
  ["golpe", "Golpe ou fraude", "Cobrança suspeita, perfil falso", "alerta", "#e5484d", "Não pague nada adiantado e não saia do chat do Help Floripa. Conte quem, quando e quanto foi pedido."],
  ["denuncia", "Acompanhar denúncia", "Saber o que foi feito", "restringir", "#8b5cf6", "Diga o nome ou @ de quem você denunciou e mais ou menos quando."],
  ["contestacao", "Contestar decisão", "Suspensão, banimento, remoção", "sair", "#ec835a", "Explique por que você acha que a decisão está errada. A equipe revisa o caso e responde por aqui."],
  ["pagamento", "Pagamento", "Cobrança ou plano", "doc", "#fab219", "Diga a data, o valor e a forma de pagamento. Nunca envie dados completos do cartão."],
  ["sugestao", "Sugestão ou elogio", "Ideias para melhorar", "estrela", "#ff8a00", "Conte a sua ideia: o que você gostaria de ver no Help Floripa?"],
  ["outro", "Outro assunto", "Qualquer outra coisa", "ajuda", "#7f8c96", ""]
];
const CAT = Object.fromEntries(CATS.map((c) => [c[0], c]));
// Aberto pelo SOS (alertas.js), não aparece na lista para escolher.
CAT.sos = ["sos", "SOS · pedido de ajuda", "Urgente", "alerta", "#e5484d", ""];
const nomeCat = (k) => CAT[k]?.[1] || "Outro";
const ST = { aberto: "Esperando a equipe", atendimento: "Em atendimento", respondido: "A equipe respondeu", fechado: "Encerrado" };
const MOTIVOS = [["demora", "Demorou demais para responder"], ["grosseria", "Fui tratado com grosseria"], ["nao_resolveu", "Não resolveu o meu problema"], ["errado", "Passou informação errada"], ["dados", "Pediu senha, código ou dados pessoais"], ["outro", "Outro motivo"]];
const ms = (t) => t?.toMillis?.() ?? 0;
const quando = (t) => (ms(t) ? new Date(ms(t)).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) : "");
const hora = (t) => (ms(t) ? new Date(ms(t)).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "");
const relativo = (t) => {
  const s = (Date.now() - ms(t)) / 1000;
  if (!ms(t)) return "";
  if (s < 60) return "agora"; if (s < 3600) return `há ${Math.round(s / 60)} min`; if (s < 86400) return `há ${Math.round(s / 3600)} h`;
  if (s < 7 * 86400) return `há ${Math.round(s / 86400)} d`;
  return new Date(ms(t)).toLocaleDateString("pt-BR", { day: "numeric", month: "short" });
};
// Protocolo curto do chamado (6 letras/números do id).
export const protocolo = (id) => "#" + String(id || "").replace(/[^A-Za-z0-9]/g, "").slice(0, 6).toUpperCase();
// Situação para quem abriu: com alguém da equipe cuidando e sem resposta ainda = "Em atendimento".
const situacao = (c) => (c.status === "aberto" && c.responsavel ? "atendimento" : c.status);
let chamados = [], avisos = [], atual = null, aba = "andamento";
let lidos = {};
const novaResposta = (c) => c.status === "respondido" && c.ultimaDe === "equipe" && ms(c.atualizadoEm) > ms(lidos[c.id]);

// Nome do suporte com o selo de conta oficial.
function nomeOficial(tag = "strong") { const n = el(tag, "sup-oficial-nome", SUPORTE.nome); n.appendChild(seloOficial()); return n; }

// ---------- início ----------
let nivelEu = 0;
async function carregar() {
  lerPlano(fb, eu.uid).then((p) => { nivelEu = nivelPlano(p); pintarPrevisao(); }).catch(() => {});
  const [s, sa] = await Promise.all([
    fb.getDocs(fb.query(fb.collection(fb.db, "suporte"), fb.where("uid", "==", eu.uid), fb.limit(50))).catch(() => null),
    fb.getDocs(fb.query(fb.collection(fb.db, "avisos"), fb.where("uid", "==", eu.uid), fb.limit(30))).catch(() => null)
  ]);
  // Sem resposta do servidor (sem internet): a lista vinha vazia e a página dizia "Você ainda não abriu nenhum chamado".
  if (!s || (s.empty && s.metadata.fromCache)) { if (chamados.length || avisos.length) return; pintarFalha(); return; }
  chamados = s.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) })).sort((a, b) => ms(b.atualizadoEm) - ms(a.atualizadoEm));
  const comAvisos = sa && !(sa.empty && sa.metadata.fromCache);
  if (comAvisos) avisos = sa.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) })).sort((a, b) => ms(b.em) - ms(a.em));
  guardarCopia(comAvisos && !s.metadata.fromCache && !sa.metadata.fromCache); pintarLista();
}
// Cópia da lista neste aparelho (sem as mensagens): a página abre com ela em vez de "Carregando".
const CH_COPIA = () => `hf-sup-lista-${eu.uid}`, DATAS = ["criadoEm", "atualizadoEm", "primeiraRespostaEm", "em", "lidoEm"];
const enxuto = (o, campos) => Object.fromEntries(["id", ...campos].filter((k) => o[k] != null).map((k) => [k, DATAS.includes(k) ? ms(o[k]) : o[k]]));
const comDatas = (o) => { for (const k of DATAS) if (typeof o[k] === "number") { const t = o[k]; o[k] = { toMillis: () => t }; } return o; };
function guardarCopia(doServidor) {
  try { localStorage.setItem(CH_COPIA(), JSON.stringify({ em: doServidor ? Date.now() : 0, c: chamados.map((c) => enxuto(c, ["uid", "assunto", "categoria", "status", "ultimaDe", "responsavel", "atendidoPor", "abertoPor", "prioridade", "criadoEm", "atualizadoEm", "primeiraRespostaEm"])), a: avisos.map((a) => enxuto({ ...a, texto: String(a.texto || "").slice(0, 2000) }, ["titulo", "texto", "tipo", "em", "lidoEm"])) })); } catch {}
}
function lerCopia() {
  try { const g = JSON.parse(localStorage.getItem(CH_COPIA()) || "null"); if (!g) return false; chamados = g.c.map(comDatas); avisos = g.a.map(comDatas);
    // Sem nada na lista: só vale se foi o servidor que respondeu assim, há até 3 dias, e com internet (antes ficava em "Carregando..." toda vez).
    return chamados.length + avisos.length > 0 || (navigator.onLine !== false && g.em > 0 && Math.abs(Date.now() - g.em) < 3 * 864e5); } catch { return false; }
}
function pintarFalha() {
  $("supCarregando").hidden = true;
  const v = vazio("Não deu para carregar", navigator.onLine === false ? "Você está sem internet." : "Confira a sua internet."), b = el("button", null, "Tentar de novo"); b.type = "button";
  b.addEventListener("click", () => { if (!eu) { location.reload(); return; } $("supLista").hidden = true; $("supCarregando").hidden = false; carregar(); });
  v.appendChild(b); $("supLista").replaceChildren(v); $("supLista").hidden = false;
}
function vazio(titulo, texto) { const v = el("div", "sup-vazio"); v.append(el("b", null, titulo), texto); return v; }
addEventListener("online", () => { if (eu && !chamados.length) carregar(); });
// ---------- chamados em andamento (no máximo 3; quem confere de verdade é o servidor, função "suporte") ----------
const contaNoLimite = (c) => c.categoria !== "sos" && !c.abertoPor;
// Abrir, escrever e encerrar/reabrir passam pela função "suporte" (functions/suporte.js), que confere o limite, o número
// de chamados novos do dia e calcula a prioridade. Recusa = erro com o motivo em português.
// (o erro vai sem código: assim o erroAmigavel mostra o texto do servidor, e não "Algo deu errado")
const acaoSuporte = (acao, dados, timeout = 45000) => chamarFuncao("suporte", acao, dados, timeout).catch((e) => { throw new Error(e?.message || "Não foi possível agora."); });
const emAndamento = () => chamados.filter((c) => c.status !== "fechado" && contaNoLimite(c)).length;
const POR_VEZ = 15; let mostra = POR_VEZ;
/** Uma linha da lista: figura, título, uma linha de detalhe, quando e a bolinha do que é novo. */
function linha(cls, figura, titulo, forte, detalhe, quandoTx, nova, aoTocar) {
  const b = el("button", "sup-item" + (nova ? " novo" : "") + cls); b.type = "button";
  const tx = el("span", "txt"), sm = el("small"), lado = el("span", "lado"); if (forte) sm.append(el("em", null, forte), detalhe ? " · " : ""); sm.append(detalhe || ""); tx.append(el("b", null, titulo), sm);
  lado.appendChild(el("span", "quando", quandoTx)); if (nova) { const p = el("span", "sup-ponto"); p.setAttribute("aria-label", "Novo"); lado.appendChild(p); }
  b.append(figura, tx, lado); b.addEventListener("click", aoTocar); return b;
}
const foto = () => { const a = el("span", "sup-av"); a.appendChild(fotoSuporte()); return a; };
const figura = (c) => { if (c.abertoPor) return foto(); const f = el("span", "ic"); f.appendChild(icone((CAT[c.categoria] || CAT.outro)[3], "i")); return f; };
const mes = (t) => { const d = new Date(ms(t)), x = d.toLocaleDateString("pt-BR", d.getFullYear() === new Date().getFullYear() ? { month: "long" } : { month: "long", year: "numeric" }); return x[0].toUpperCase() + x.slice(1); };
let telaApp = null;
function irAba(k) { if (k === aba) return; aba = k; mostra = POR_VEZ; pintarLista(); scrollTo({ top: 0, behavior: "instant" }); telaApp?.ir(0); }
for (const b of $("supAbas").children) b.addEventListener("click", () => irAba(b.dataset.aba));
function pintarLista() {
  const lista = $("supLista"), partes = [], andamento = chamados.filter((c) => c.status !== "fechado"), encerrados = chamados.filter((c) => c.status === "fechado");
  $("supCarregando").hidden = true; lista.hidden = false;
  const novo = { andamento: andamento.some(novaResposta), encerrados: encerrados.some(novaResposta), avisos: avisos.some((a) => a.lidoEm == null) };
  for (const b of $("supAbas").children) { b.setAttribute("aria-selected", String(b.dataset.aba === aba)); b.classList.toggle("tem", novo[b.dataset.aba] && b.dataset.aba !== aba); }
  const itens = aba === "avisos" ? avisos : aba === "encerrados" ? encerrados : andamento;
  if (!itens.length) {
    const v = aba === "avisos" ? vazio("Nenhum aviso", "Quando a equipe mandar um aviso para você, ele aparece aqui.") : aba === "encerrados" ? vazio("Nenhum chamado encerrado", "") : vazio("Nenhum chamado em andamento", "Precisa de ajuda? A equipe responde por aqui.");
    if (aba === "andamento") { const b = el("button", null, "Abrir um chamado"); b.type = "button"; b.addEventListener("click", () => novoChamado()); v.appendChild(b); }
    partes.push(v);
  }
  let doMes = "";
  for (const x of itens.slice(0, mostra)) {
    const t = aba === "avisos" ? x.em : x.atualizadoEm;
    if (aba !== "andamento") { const m = mes(t); if (m !== doMes) { doMes = m; partes.push(el("h3", "sup-mes", m)); } }
    if (aba === "avisos") partes.push(linha(" sup-aviso" + (x.tipo === "grave" ? " grave" : x.tipo === "alerta" ? " alerta" : ""), foto(), x.titulo || "Aviso", x.tipo === "grave" ? "Importante" : "", String(x.texto || "").replace(/\s+/g, " ").slice(0, 120), relativo(x.em), x.lidoEm == null, () => abrirAviso(x)));
    else { const nova = novaResposta(x), st = situacao(x); partes.push(linha("", figura(x), x.assunto, nova ? "Nova resposta" : aba === "encerrados" ? "" : ST[st] || st, aba === "encerrados" ? (x.abertoPor ? "Aberto pela equipe" : nomeCat(x.categoria)) : protocolo(x.id), relativo(x.atualizadoEm), nova, () => abrir(x))); }
  }
  if (itens.length > mostra) { const b = el("button", "sup-mais", "Ver mais"); b.type = "button"; b.addEventListener("click", () => { mostra += POR_VEZ; pintarLista(); }); partes.push(b); }
  lista.replaceChildren(...partes);
}
$("supMais").addEventListener("click", () => abrirOpcoes("Como podemos ajudar?", [
  { rotulo: "Novo chamado", icone: "chat", fn: () => novoChamado() },
  { rotulo: "Denunciar alguém", icone: "alerta", fn: () => abrirDenunciar() },
  { rotulo: "Contestar uma decisão", icone: "restringir", fn: () => novoChamado({ categoria: "contestacao", assunto: $("supAssunto").value || "Contestar uma decisão" }) },
  { rotulo: "Central de ajuda", icone: "ajuda", fn: () => irPagina("ajuda.html") }
]));

// ---------- novo chamado ----------
let catEscolhida = "";
function pintarCats() {
  $("supCatNome").textContent = catEscolhida ? nomeCat(catEscolhida) : "Escolher";
  const dica = CAT[catEscolhida]?.[5]; $("supDica").hidden = !dica; $("supDica").textContent = dica || "";
}
const listarCats = () => abrirOpcoes("Assunto", CATS.map(([v, nome, sub]) => ({ rotulo: nome, sub, marcado: v === catEscolhida, fn: () => escolherCat(v) })));
$("supCatBt").addEventListener("click", listarCats);
function escolherCat(v) { catEscolhida = CAT[v] ? v : ""; pintarCats(); pintarPrevisao(); }
// Prioridade e prazo que a pessoa vê antes de enviar.
function pintarPrevisao() {
  const box = $("supPrevisao"); if (!box) return;
  box.hidden = !catEscolhida; if (!catEscolhida) return;
  box.textContent = `Resposta em até ${PRIORIDADES[prioridadeDe(catEscolhida, nivelEu)].horas} h.`;
}
// ---------- antes de abrir: respostas da Central de Ajuda (ajuda.html) que combinam com o que a pessoa escreve ----------
let artigosP = null;
function artigos() {
  return (artigosP ||= fetch("ajuda.html").then((r) => r.text()).then((html) => {
    const d = new DOMParser().parseFromString(html, "text/html");
    return [...d.querySelectorAll("details")].map((x) => {
      const pergunta = x.querySelector("summary")?.textContent.trim() || "", resp = x.querySelector(".resp");
      return pergunta && resp ? { pergunta, html: resp.innerHTML, palavras: new Set(palavrasDe(pergunta + " " + resp.textContent)) } : null;
    }).filter(Boolean);
  }).catch(() => []));
}
// Palavras parecidas contam (as 5 primeiras letras: "cardapio" e "cardápios").
const raiz = (p) => p.slice(0, 5);
let esperaSug = null;
async function pintarSugestoes() {
  const box = $("supSugestoes"); if (!box) return;
  const minhas = [...new Set(palavrasDe($("supAssunto").value + " " + $("supTexto").value).filter((p) => p.length >= 4).map(raiz))];
  if (minhas.length < 2) { box.hidden = true; return; }
  const lista = (await artigos()).map((a) => {
    const deles = new Set([...a.palavras].map(raiz));
    return { a, n: minhas.filter((p) => deles.has(p)).length };
  }).filter((x) => x.n >= 2).sort((x, y) => y.n - x.n).slice(0, 3);
  if (!lista.length) { box.hidden = true; return; }
  const cab = el("h3", null, "Isso pode resolver agora");
  box.replaceChildren(cab, ...lista.map(({ a }) => {
    const d = el("details"); const sm = el("summary", null, a.pergunta); const r = el("div", "resp"); r.innerHTML = a.html;
    r.querySelectorAll("a").forEach((ln) => { ln.target = "_blank"; ln.rel = "noopener"; });
    const ok = el("button", "sup-resolveu", "Resolveu"); ok.type = "button";
    ok.addEventListener("click", () => {
      try { const k = "hf-sup-resolvidos"; localStorage.setItem(k, String(Number(localStorage.getItem(k) || 0) + 1)); } catch {}
      fecharFolha("folhaNovo"); $("supAssunto").value = ""; $("supTexto").value = ""; box.hidden = true;
      toast("Que bom que resolveu! Se precisar, é só abrir um chamado.");
    });
    d.append(sm, r, ok); return d;
  }));
  box.hidden = false;
}
const agendarSugestoes = () => { clearTimeout(esperaSug); esperaSug = setTimeout(pintarSugestoes, 450); };
$("supAssunto").addEventListener("input", agendarSugestoes);
$("supTexto").addEventListener("input", agendarSugestoes);
function novoChamado({ categoria = catEscolhida, assunto = "", texto = "" } = {}) {
  escolherCat(categoria);
  if (assunto) $("supAssunto").value = assunto.slice(0, 120);
  // Texto pronto (ex.: formulário da página Contato): conta os caracteres e busca respostas da Central.
  if (texto) { $("supTexto").value = texto.slice(0, 2000); $("supTexto").dispatchEvent(new Event("input")); }
  abrirFolha("folhaNovo");
}
$("supTexto").addEventListener("input", () => { const t = $("supTexto"); t.style.height = "auto"; t.style.height = Math.max(150, t.scrollHeight + 2) + "px"; $("supCont").textContent = `${$("supTexto").value.length}/2000`; });
$("supEnviar").addEventListener("click", async () => {
  const assunto = $("supAssunto").value.trim(), texto = $("supTexto").value.trim(), categoria = catEscolhida;
  if (!categoria) { toast("Escolha o assunto."); listarCats(); return; }
  if (assunto.length < 3) { toast("Escreva um resumo do assunto."); $("supAssunto").focus(); return; }
  if (texto.length < 10) { toast("Conte um pouco mais (mínimo de 10 caracteres)."); $("supTexto").focus(); return; }
  // Até 3 chamados em andamento por pessoa (a fila nacional fica justa para todo mundo).
  if (catEscolhida !== "sos" && emAndamento() >= MAX_ABERTOS) { toast(`Você já tem ${MAX_ABERTOS} chamados em andamento. Continue por um deles ou espere a equipe responder.`); return; }
  const b = $("supEnviar"); b.disabled = true;
  try {
    // Chamado, primeira mensagem e anexos vão juntos (o servidor grava tudo ou nada).
    const id = await criarChamado({ assunto, categoria, texto, anexos: anexosNovo });
    anexosNovo = []; pintarAnexosNovo();
    fecharFolha("folhaNovo");
    $("supAssunto").value = ""; $("supTexto").value = ""; $("supTexto").style.height = ""; $("supCont").textContent = "0/2000";
    toast(`Chamado ${protocolo(id)} enviado. A equipe responde por aqui e você recebe um aviso.`);
    aba = "andamento";
    await carregar();
  } catch (e) { toast("Não foi possível enviar: " + erroAmigavel(e)); }
  finally { b.disabled = false; }
});
// ---------- anexos (fotos, vídeos e PDF) ----------
let anexosNovo = [], anexoResp = null;
async function escolherArquivos(input, max, aoPronto) {
  input.accept = aceitos();
  input.onchange = async () => {
    const arqs = [...(input.files || [])].slice(0, max);
    input.value = "";
    for (const f of arqs) {
      try { toast("Preparando o anexo..."); aoPronto(await prepararAnexo(f, `suporte/${eu.uid}`)); toast("Anexo pronto"); }
      catch (e) { toast(e?.message || "Não foi possível usar esse arquivo."); }
    }
  };
  input.click();
}
function pintarAnexosNovo() {
  $("supAnexos").replaceChildren(...anexosNovo.map((a, i) => previaAnexo(a, () => { anexosNovo.splice(i, 1); pintarAnexosNovo(); })));
  $("supAnexar").hidden = anexosNovo.length >= 3;
}
$("supAnexar").addEventListener("click", () => escolherArquivos($("supArquivo"), 3 - anexosNovo.length, (a) => { if (anexosNovo.length < 3) anexosNovo.push(a); pintarAnexosNovo(); }));
function pintarAnexoResp() { $("chAnexoPrevia").replaceChildren(...(anexoResp ? [previaAnexo(anexoResp, () => { anexoResp = null; pintarAnexoResp(); })] : [])); }
$("chAnexar").addEventListener("click", () => escolherArquivos($("chArquivo"), 1, (a) => { anexoResp = a; pintarAnexoResp(); $("chTexto").focus(); }));
// Chamado, primeira mensagem e anexos vão juntos pelo servidor: se algo falhar, nada fica pela metade.
async function criarChamado({ assunto, categoria, texto, anexos = [] }) {
  return (await acaoSuporte("abrir", { assunto, categoria, texto, anexos }, 60000)).id;
}

// ---------- conversa ----------
const ETAPAS = [["recebido", "Recebido"], ["atendimento", "Em atendimento"], ["respondido", "Respondido"], ["fechado", "Encerrado"]];
function pintarEtapas(c) {
  const st = situacao(c);
  const sit = $("chSit"); sit.replaceChildren(el("b", null, ST[st] || st));
  const nivel = st === "fechado" ? 3 : st === "respondido" ? 2 : st === "atendimento" || c.atendidoPor ? 1 : 0;
  $("chEtapas").replaceChildren(...ETAPAS.map(([, nome], i) => { const li = el("li", (i <= nivel ? "feito" : "") + (i === nivel ? " atual" : ""), nome); if (i === nivel) li.setAttribute("aria-current", "step"); return li; }));
}
function pintarCompositor(c) {
  const fechado = c.status === "fechado";
  $("chResponder").hidden = fechado;
  $("chFechadoBox").hidden = !fechado;
}
const respostas = new Map(); // o que a pessoa escreveu e anexou em cada chamado, sem enviar
async function abrir(c) {
  // Cada chamado guarda a sua resposta: antes o texto (e a foto) de um ficava no campo do outro e podia ir para o chamado errado.
  if (atual?.id !== c.id) {
    if (atual) respostas.set(atual.id, { texto: $("chTexto").value, anexo: anexoResp });
    const r = respostas.get(c.id);
    $("chTexto").value = r?.texto || ""; $("chTexto").style.height = ""; anexoResp = r?.anexo || null; pintarAnexoResp();
  }
  atual = c;
  $("tChamado").textContent = c.assunto;
  const esperando = c.status === "aberto" && !c.primeiraRespostaEm && !c.abertoPor;
  $("chMeta").textContent = `${protocolo(c.id)} · ${c.abertoPor ? "Aberto pelo suporte" : nomeCat(c.categoria)} · ${quando(c.criadoEm)}${esperando ? " · " + textoPrevisao(c, nivelEu) : ""}`;
  pintarEtapas(c); pintarCompositor(c);
  $("chNota").replaceChildren();
  const box = $("chMsgs"); box.replaceChildren(el("div", "lista-vazia", "Carregando..."));
  abrirFolha("folhaChamado");
  if (novaResposta(c) || c.ultimaDe === "equipe") { lidos = { ...lidos, [c.id]: { toMillis: () => Date.now() } }; marcarChamadoLido(fb, fb.db, eu.uid, c.id); pintarLista(); }
  const s = await fb.getDocs(fb.query(fb.collection(fb.db, "suporte", c.id, "mensagens"), fb.orderBy("em", "asc"))).catch(() => null);
  if (atual !== c) return;
  if (!s || (s.empty && s.metadata.fromCache)) {
    const v = el("div", "lista-vazia", "Não deu para carregar a conversa. "), b = el("button", "btn", "Tentar de novo"); b.type = "button";
    b.addEventListener("click", () => abrir(c)); v.appendChild(b); box.replaceChildren(v); return;
  }
  const nos = []; let daEquipe = false;
  let dia = "";
  s.docs.forEach((d) => {
    const m = d.data({ serverTimestamps: "estimate" });
    const dd = ms(m.em) ? new Date(ms(m.em)).toLocaleDateString("pt-BR", { weekday: "short", day: "numeric", month: "long" }) : "";
    if (dd && dd !== dia) { dia = dd; daEquipe = false; nos.push(el("div", "sup-dia", dd)); }
    const ax = blocoAnexo(m.anexo);
    if (!m.equipe) { daEquipe = false; const b = el("div", "sup-msg meu" + (ax && !m.texto ? " so-foto" : ""), m.texto || ""); if (ax) b.appendChild(ax); b.appendChild(el("small", null, hora(m.em))); nos.push(b); return; }
    if (!daEquipe) { const n = el("div", "sup-de"); n.appendChild(nomeOficial("span")); nos.push(n); daEquipe = true; }
    const b = el("div", "sup-msg equipe" + (ax && !m.texto ? " so-foto" : ""), m.texto || ""); if (ax) b.appendChild(ax); b.appendChild(el("small", null, hora(m.em))); nos.push(b);
  });
  if (c.status === "aberto" && c.ultimaDe === "usuario") nos.push(el("div", "sup-sistema", c.responsavel ? "Alguém da equipe já está cuidando do seu chamado." : "Recebemos. Você recebe um aviso quando a equipe responder."));
  box.replaceChildren(...nos);
  if (c.status === "fechado" && !c.abertoPor) pintarNota(c);
  requestAnimationFrame(() => { const corpo = box.closest(".folha-corpo"); if (corpo) corpo.scrollTop = corpo.scrollHeight; });
  carregar();
}
// Nota do atendimento (uma vez, depois de encerrado).
const ESTRELA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2l2.7 5.5 6 .9-4.4 4.2 1 6-5.3-2.8-5.3 2.8 1-6-4.4-4.2 6-.9z"/></svg>';
async function pintarNota(c) {
  const alvo = $("chNota");
  const ja = await fb.getDoc(fb.doc(fb.db, "suporte_notas", c.id)).then((s) => (s.exists() ? s.data() : null)).catch(() => null);
  if (atual !== c) return;
  if (ja) { const f = el("div", "sup-nota feita"); f.append(document.createTextNode("Você avaliou este atendimento: "), el("b", null, "★".repeat(ja.nota) + "☆".repeat(5 - ja.nota))); alvo.replaceChildren(f); return; }
  const box = el("div", "sup-nota");
  box.append(el("h3", null, "Como foi o atendimento?"));
  const est = el("div", "sup-estrelas"); est.setAttribute("role", "radiogroup"); est.setAttribute("aria-label", "Nota de 1 a 5");
  let nota = 0;
  const NOMES = ["Muito ruim", "Ruim", "Regular", "Bom", "Excelente"];
  for (let i = 1; i <= 5; i++) {
    const b = el("button"); b.type = "button"; b.innerHTML = ESTRELA; b.setAttribute("aria-label", `${i} - ${NOMES[i - 1]}`); b.setAttribute("role", "radio");
    b.addEventListener("click", () => { nota = i; est.querySelectorAll("button").forEach((x, k) => { x.classList.toggle("on", k < i); x.setAttribute("aria-checked", String(k === i - 1)); }); rot.textContent = NOMES[i - 1]; com.hidden = enviar.hidden = false; enviar.scrollIntoView({ block: "nearest" }); });
    est.appendChild(b);
  }
  const rot = el("p", null, "Toque nas estrelas");
  const com = el("textarea", "sup-txt"); com.maxLength = 500; com.rows = 3; com.placeholder = "Quer contar mais? (opcional)"; com.setAttribute("aria-label", "Comentário sobre o atendimento"); com.hidden = true;
  const enviar = el("button", "sup-ok", "Enviar avaliação"); enviar.type = "button"; enviar.hidden = true; // aparecem depois da nota
  enviar.addEventListener("click", async () => {
    enviar.disabled = true;
    try {
      await fb.setDoc(fb.doc(fb.db, "suporte_notas", c.id), { uid: eu.uid, nota, ...(com.value.trim() ? { comentario: com.value.trim().slice(0, 500) } : {}), ...(c.atendidoPor ? { atendidoPor: c.atendidoPor } : {}), criadoEm: fb.serverTimestamp() });
      toast("Obrigado pela avaliação!");
      pintarNota(c);
    } catch (e) {
      enviar.disabled = false;
      toast(e?.code === "permission-denied" ? "A avaliação do atendimento ainda não está disponível. Tente de novo em alguns dias." : "Não foi possível enviar: " + erroAmigavel(e));
    }
  });
  box.append(est, rot, com, enviar);
  alvo.replaceChildren(box);
}
// O campo cresce com o texto.
$("chTexto").addEventListener("input", () => { const t = $("chTexto"); t.style.height = "auto"; t.style.height = Math.min(140, t.scrollHeight) + "px"; });
$("chTexto").addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) { e.preventDefault(); $("chEnviar").click(); } });
$("chEnviar").addEventListener("click", async () => {
  const texto = $("chTexto").value.trim();
  if ((!texto && !anexoResp) || !atual) return;
  const b = $("chEnviar"), c = atual, anexo = anexoResp; b.disabled = true;
  try {
    // Mensagem e "aberto" juntos, pelo servidor (num chamado encerrado, reabre se couber no limite).
    await acaoSuporte("mensagem", { id: c.id, texto, ...(anexo ? { anexo } : {}) });
    respostas.delete(c.id); Object.assign(c, { status: "aberto", ultimaDe: "usuario" });
    if (atual?.id !== c.id) return; // já está em outro chamado: não limpa o que ela escreve lá
    anexoResp = null; pintarAnexoResp();
    $("chTexto").value = ""; $("chTexto").style.height = "";
    await abrir(c);
  } catch (e) { toast("Não foi possível enviar: " + erroAmigavel(e)); }
  finally { b.disabled = false; }
});
async function mudarStatus(novo) {
  if (!atual) return;
  // Reabrir conta de novo no limite de 3 chamados em andamento (SOS fora).
  const reabrindo = novo !== "fechado" && atual.status === "fechado" && atual.categoria !== "sos";
  if (reabrindo && emAndamento() >= MAX_ABERTOS) { toast(`Você já tem ${MAX_ABERTOS} chamados em andamento. Encerre um deles para reabrir este.`); return; }
  const c = atual;
  try {
    await acaoSuporte("status", { id: c.id, status: novo });
    c.status = novo; toast(novo === "fechado" ? "Chamado encerrado" : "Chamado reaberto");
    if (atual?.id === c.id) await abrir(c); else carregar();
  } catch (e) { toast("Não foi possível: " + erroAmigavel(e)); }
}
$("chFechar").addEventListener("click", () => mudarStatus(atual?.status === "fechado" ? "aberto" : "fechado"));
$("chReabrir").addEventListener("click", () => mudarStatus("aberto"));
$("chMais").addEventListener("click", () => {
  if (!atual) return;
  const c = atual;
  abrirOpcoes(`Chamado ${protocolo(c.id)}`, [
    c.status === "fechado" ? { rotulo: "Reabrir chamado", icone: "chat", fn: () => mudarStatus("aberto") }
      : { rotulo: "Encerrar chamado", icone: "check", fn: () => mudarStatus("fechado") },
    { rotulo: "Copiar protocolo", icone: "doc", fn: () => navigator.clipboard?.writeText(protocolo(c.id)).then(() => toast("Protocolo copiado"), () => toast(protocolo(c.id))) },
    { rotulo: "Reportar este atendimento", icone: "alerta", perigo: true, fn: () => abrirReportar(c) }
  ]);
});

// ---------- reportar atendimento ----------
let motivoRep = "";
function abrirReportar(c) {
  motivoRep = "";
  $("repDetalhe").value = "";
  $("repMotivos").replaceChildren(...MOTIVOS.map(([v, nome]) => {
    const b = el("button", "sup-motivo", nome); b.type = "button"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", "false");
    b.addEventListener("click", () => { motivoRep = v; $("repMotivos").querySelectorAll(".sup-motivo").forEach((x) => x.setAttribute("aria-checked", String(x === b))); });
    return b;
  }));
  $("repEnviar").onclick = () => enviarReporte(c);
  abrirFolha("folhaReportar");
}
async function enviarReporte(c) {
  if (!motivoRep) { toast("Escolha o que aconteceu."); return; }
  const detalhe = $("repDetalhe").value.trim().slice(0, 1000);
  const b = $("repEnviar"); b.disabled = true;
  try {
    const id = `atendimento_${c.id}_${eu.uid}`;
    await fb.setDoc(fb.doc(fb.db, "reportes", id), {
      tipo: "atendimento", chamadoId: c.id, assunto: String(c.assunto || "").slice(0, 120), autorId: eu.uid,
      ...(c.atendidoPor || c.responsavel ? { alvoId: c.atendidoPor || c.responsavel } : {}),
      motivo: motivoRep, ...(detalhe ? { detalhe } : {}), status: "novo", criadoEm: fb.serverTimestamp()
    });
    fecharFolha("folhaReportar");
    toast("Reporte enviado para a moderação. Obrigado por avisar.");
  } catch (e) {
    if (e?.code !== "permission-denied") { toast("Não foi possível enviar: " + erroAmigavel(e)); b.disabled = false; return; }
    // Regras antigas: o reporte vai como chamado de denúncia (a equipe vê e encaminha).
    try {
      const nome = MOTIVOS.find((m) => m[0] === motivoRep)?.[1] || "Outro motivo";
      await criarChamado({ categoria: "denuncia", assunto: `Reporte do atendimento ${protocolo(c.id)}`, texto: `Reporte do atendimento do chamado ${protocolo(c.id)} ("${c.assunto}").\nMotivo: ${nome}.${detalhe ? "\n\n" + detalhe : ""}` });
      fecharFolha("folhaReportar");
      toast("Reporte enviado. Obrigado por avisar.");
      carregar();
    } catch (e2) { toast("Não foi possível enviar: " + erroAmigavel(e2)); }
  } finally { b.disabled = false; }
}

// ---------- denunciar alguém ----------
let tempoDen = 0;
function abrirDenunciar() { $("denBusca").value = ""; $("denLista").replaceChildren(); abrirFolha("folhaDenunciar"); setTimeout(() => $("denBusca").focus(), 80); }
$("denBusca").addEventListener("input", () => {
  clearTimeout(tempoDen);
  tempoDen = setTimeout(async () => {
    const t = $("denBusca").value.trim();
    if (t.length < 2) { $("denLista").replaceChildren(); return; }
    const achados = (await buscarPessoas(fb, t, { limite: 15 })).filter((p) => p.uid !== eu.uid);
    if ($("denBusca").value.trim() !== t) return;
    $("denLista").replaceChildren(...(achados.length ? achados.slice(0, 15).map((p) => linhaPessoa({
      uid: p.uid, nome: p.nome, foto: p.fotoPerfil, sub: p.nickname ? "@" + p.nickname : "", semSeguir: true,
      acoes: [{ rotulo: "Denunciar", classe: "perigo", fn: () => denunciar(p) }],
      aoClicar: () => denunciar(p)
    })) : [el("div", "lista-vazia", "Ninguém encontrado. Tente o @usuário.")]));
  }, 300);
});
function denunciar(p) {
  fecharFolha("folhaDenunciar");
  abrirDenuncia({ fb, eu, tipo: "perfil", alvoId: p.uid, itemId: p.uid, nomeAlvo: p.nome || "este perfil" });
}

// Aviso da equipe: abre o texto inteiro e marca como lido.
function abrirAviso(a) {
  $("avTitulo").textContent = a.titulo || "Aviso da equipe";
  $("avData").textContent = `${a.tipo === "grave" ? "Aviso importante · " : a.tipo === "alerta" ? "Alerta · " : ""}${quando(a.em)}`;
  $("avTexto").textContent = a.texto || "";
  $("folhaAviso").dataset.tipo = a.tipo || "info";
  $("avResponder").onclick = () => {
    fecharFolha("folhaAviso");
    novoChamado({ categoria: a.tipo === "info" || !a.tipo ? "outro" : "contestacao", assunto: `Sobre o aviso: ${a.titulo || "aviso da equipe"}`.slice(0, 120) });
  };
  abrirFolha("folhaAviso");
  if (a.lidoEm == null) {
    a.lidoEm = { toMillis: () => Date.now() };
    fb.updateDoc(fb.doc(fb.db, "avisos", a.id), { lidoEm: fb.serverTimestamp() }).then(carregar).catch((e) => console.warn("[Suporte] Aviso não marcado como lido:", e?.code || e));
  }
}

(async function iniciar() {
  pintarCats();
  try { await iniciarRede(); } catch (e) { toast(erroAmigavel(e)); pintarFalha(); return; } // antes ficava em "Carregando..." para sempre
  telaApp = ligarTelaNativa({ nome: "suporte", topo: () => [document.querySelector("header.topo"), $("supAbas")], pronta: () => !$("supLista").hidden, atualizar: carregar, menuDaPagina: (t, ops, nota) => abrirOpcoes(t, ops, nota),
    blocos: () => [...$("supLista").children], flut: () => [$("supMais")] });
  window.__hfTelaPronta = true;
  lidos = dados.suporteLido || {};
  if (lerCopia()) pintarLista(); // a última lista aparece já; a do servidor entra em seguida
  const q = new URLSearchParams(location.search);
  const cat = q.get("categoria");
  const qAssunto = q.get("assunto") || "", qTexto = q.get("texto") || "";
  if ((cat && CAT[cat]) || qAssunto || qTexto || q.get("novo")) novoChamado({ categoria: CAT[cat] ? cat : undefined, assunto: qAssunto || (cat === "contestacao" ? "Contestar suspensão ou banimento" : ""), texto: qTexto });
  await carregar();
  // Veio de uma notificação: abre direto o chamado ou o aviso.
  const idCh = q.get("chamado"), idAv = q.get("aviso");
  if (idCh) {
    let c = chamados.find((x) => x.id === idCh);
    if (!c) { const s = await fb.getDoc(fb.doc(fb.db, "suporte", idCh)).catch(() => null); if (s?.exists()) c = { id: s.id, ...s.data() }; }
    if (c) abrir(c); else toast("Esse chamado não foi encontrado.");
  } else if (idAv) {
    let a = avisos.find((x) => x.id === idAv);
    if (!a) { const s = await fb.getDoc(fb.doc(fb.db, "avisos", idAv)).catch(() => null); if (s?.exists()) a = { id: s.id, ...s.data() }; }
    if (a) abrirAviso(a); else toast("Esse aviso não foi encontrado.");
  }
})();
