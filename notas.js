// =====================================================
// Notas (notas.html, 12/11/2026, pedido do dono): anotações pessoais, ideias e estratégias. Só a própria pessoa vê.
// - Pastas (Pessoal, Ideias, Estratégias, Trabalho + as que a pessoa criar), fixar, cores, arquivo e lixeira (30 dias).
// - Texto com marcações simples: "[ ] tarefa" / "[x] feita" (caixinhas que se marcam tocando, também no cartão),
//   "• item", "# Título", "**negrito**", "---" (divisor) e #etiquetas. Enter continua a lista sozinho.
// - Prazo (com aviso de atrasada/hoje/amanhã) e sugestão de prazo quando o texto fala "amanhã", "sexta", "14/11"...
// - Modelos prontos (estratégia, plano da semana, reunião, metas, ideia de negócio, compras), corretor de texto,
//   busca sem acento, ordenar, duplicar, copiar, exportar .txt e compartilhar.
// Guardadas NO APARELHO na hora (localStorage hf-notas-<uid>, funciona sem internet) e copiadas para a conta em
// notas/{uid}/itens/{id} (regra própria: só o dono). Sem a regra publicada, ficam só no aparelho e a página avisa.
// =====================================================
import { ligarQuadro } from "./quadro-rede.js?v=6";
import { ligarDeslizarFlash } from "./deslizar-flash.js?v=30";
import { ligarTelaNativa } from "./tela-nativa.js?v=22";
import { $, toast, fb, eu, iniciarRede } from "./rede.js?v=277";
import { confirmarHF } from "./confirmar.js?v=31";
import { ACEITA_DOCS, cartaoDoc, linkDocOk } from "./documentos.js?v=1";
import { apagarAnexos, enviarPendentes as subirAnexos, lerPendente, MAX_ANEXOS, novoIdAnexo, prepararAnexo } from "./notas-anexos.js?v=1";
import { pegarDaUrl, receberNaPagina } from "./recebido.js?v=3";
import { midiaSegura } from "./seguranca.js?v=8";
import { criarPlayerAudio } from "./audio-ondas.js?v=8";

const PASTAS_PADRAO = ["Pessoal", "Ideias", "Estratégias", "Trabalho"];
const CORES = [["", "Padrão"], ["azul", "Azul"], ["verde", "Verde"], ["amarelo", "Amarelo"], ["laranja", "Laranja"], ["rosa", "Rosa"], ["roxo", "Roxo"]];
const ORDENS = [["em", "Recentes"], ["criadoEm", "Criadas"], ["prazo", "Prazo"], ["az", "A–Z"]];
const DIAS_LIXEIRA = 30;
const MAX_TEXTO = 20000, MAX_COMENT = 100;
const MODELOS = [
  ["estrategia", "Estratégia", "Objetivo, ações, prazos e como medir", "Estratégia: ", "# Objetivo\nO que quero alcançar e até quando.\n\n# Situação de hoje\n• Pontos fortes:\n• O que falta:\n\n# Ações\n[ ] \n[ ] \n[ ] \n\n# Como vou medir\n• \n\n# Riscos e plano B\n• "],
  ["semana", "Plano da semana", "Tarefas de segunda a domingo", "Semana", "# Prioridades\n[ ] \n[ ] \n[ ] \n\n# Segunda\n[ ] \n# Terça\n[ ] \n# Quarta\n[ ] \n# Quinta\n[ ] \n# Sexta\n[ ] \n# Fim de semana\n[ ] "],
  ["reuniao", "Reunião", "Pauta, decisões e próximos passos", "Reunião", "Data: {data}\nCom: \n\n# Pauta\n• \n\n# Decisões\n• \n\n# Próximos passos\n[ ] \n[ ] "],
  ["metas", "Metas do mês", "Metas com tarefas e progresso", "Metas de {mes}", "# Metas\n[ ] \n[ ] \n[ ] \n\n# Hábitos\n[ ] \n\n# Como foi\n"],
  ["negocio", "Ideia de negócio", "Cliente, oferta, preço e divulgação", "Ideia: ", "# Para quem é\n\n# Problema que resolve\n\n# O que vou oferecer\n• \n\n# Preço e custos\n• Preço:\n• Custos:\n\n# Como divulgar\n[ ] Perfil no Help Floripa\n[ ] Instagram\n[ ] Indicações\n\n# Primeiros passos\n[ ] "],
  ["compras", "Lista de compras", "Itens para marcar no mercado", "Compras", "[ ] \n[ ] \n[ ] "]
];

const IC_MODELO = { estrategia: "estrela", semana: "data", reuniao: "balao", metas: "ok", negocio: "varinha", compras: "tarefa" };
let visao = "notas", visual = "lista", mes = null, diaSel = "", verFeitas = false; // visão (Notas | Tarefas | Agenda)
const selecao = new Set(); let selecionando = false;
let notas = [], pastas = [...PASTAS_PADRAO], apagadas = [], semNuvem = false;
let tela = null; // a tela do app, quando há
let filtro = "todas", ordem = "em", busca = "";
// Dentro do Mensagens a conta já é conhecida: as notas do aparelho aparecem sem esperar esta página conferir a conta de novo.
const uidPai = (() => {
  if (window.parent === window) return "";
  try { for (const w of [window.parent, ...Array.from(window.parent.frames)]) { if (w === window) continue; try { const u = w.firebaseAuth?.currentUser?.uid; if (u) return u; } catch {} } } catch {}
  return "";
})();
const chave = () => `hf-notas-${eu?.uid || uidPai}`;
const agora = () => Date.now();
const semAcento = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const novoId = () => agora().toString(36) + Math.random().toString(36).slice(2, 8);

// ---------- Ícones (traço, sem emoji) ----------
const IC = {
  mais: '<path d="M12 5v14M5 12h14"/>', voltar: '<path d="M15 5l-7 7 7 7"/>', pin: '<path d="M9 4h6l-1 6 3 3v1H7v-1l3-3z"/><path d="M12 14v6"/>',
  cor: '<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 0 0 16 3 3 0 0 0 0-6 2 2 0 0 1 0-4h4a4 4 0 0 0 4-4"/>', menu: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
  tarefa: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 12.5l2.5 2.5 4.5-5"/>', lista: '<path d="M9 7h11M9 12h11M9 17h11"/><circle cx="4.5" cy="7" r="1"/><circle cx="4.5" cy="12" r="1"/><circle cx="4.5" cy="17" r="1"/>',
  titulo: '<path d="M5 5v14M15 5v14M5 12h10M19 19v-6l-2 1"/>', negrito: '<path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z"/>', divisor: '<path d="M4 12h16"/><path d="M8 7h8M8 17h8" opacity=".4"/>',
  data: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>', varinha: '<path d="M4 20l11-11M13 7l2-2 4 4-2 2"/><path d="M8 3v3M6.5 4.5h3M19 13v3M17.5 14.5h3"/>',
  modelo: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><path d="M16.5 13v7M13 16.5h7"/>',
  pasta: '<path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>', arquivo: '<rect x="3.5" y="4.5" width="17" height="5" rx="1.5"/><path d="M5.5 9.5v8a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-8M10 13.5h4"/>',
  lixo: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/>', copiar: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  enviar: '<path d="M12 15V4M8 8l4-4 4 4"/><path d="M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"/>', baixar: '<path d="M12 4v11M8 11l4 4 4-4"/><path d="M5 19h14"/>',
  duplicar: '<rect x="8" y="8" width="12" height="12" rx="2.5"/><path d="M14 11v6M11 14h6"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
  restaurar: '<path d="M4 12a8 8 0 1 0 2.5-5.8"/><path d="M4 4v4h4"/>', ok: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', fechar: '<path d="M6 6l12 12M18 6L6 18"/>',
  ordenar: '<path d="M7 5v14M4 16l3 3 3-3M17 19V5M14 8l3-3 3 3"/>', nuvem: '<path d="M7 18h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 18z"/>',
  cadeado: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', estrela: '<path d="M12 4l2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z"/>',
  lupa: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>', desfazer: '<path d="M8 5L4 9l4 4"/><path d="M4 9h9.5a5.5 5.5 0 0 1 0 11H9"/>', refazer: '<path d="M16 5l4 4-4 4"/><path d="M20 9h-9.5a5.5 5.5 0 0 0 0 11H15"/>',
  grade: '<rect x="4" y="4" width="7" height="9" rx="2"/><rect x="13" y="4" width="7" height="6" rx="2"/><rect x="4" y="15" width="7" height="5" rx="2"/><rect x="13" y="12" width="7" height="8" rx="2"/>',
  relogio: '<circle cx="12" cy="12" r="8"/><path d="M12 7.5V12l3 2"/>', numeros: '<path d="M10 7h10M10 12h10M10 17h10M4 5.5l1.5-1V9M4 14.5c1.5-1 2.5 0 1.5 1.200L4 17.5h2.300"/>', seta: '<path d="M9 5l7 7-7 7"/>',
  clipe: '<path d="M20.500 11.500l-8.400 8.400a5.400 5.400 0 0 1-7.600-7.600l8.400-8.400a3.600 3.600 0 0 1 5.100 5.100l-8.400 8.400a1.800 1.800 0 0 1-2.500-2.500l7.700-7.700"/>', foto: '<rect x="3.500" y="4.500" width="17" height="15" rx="3"/><path d="M4 16l4.500-4.500 4 4 2.500-2.500 5 5"/>',
  camera: '<path d="M4 8.500a2 2 0 0 1 2-2h2l1.500-2h5l1.500 2h2a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><circle cx="12" cy="12.500" r="3.300"/>', mic: '<rect x="9" y="3.500" width="6" height="11" rx="3"/><path d="M5.500 11.500a6.500 6.500 0 0 0 13 0M12 18v3"/>',
  balao: '<path d="M5.500 5h13a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H11l-4.500 3.500V17h-1a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z"/>', pausa: '<path d="M9 6v12M15 6v12"/>',
  nota: '<path d="M6 3.5h9l4 4V19a1.5 1.5 0 0 1-1.5 1.5h-11A1.5 1.5 0 0 1 5 19V5a1.5 1.5 0 0 1 1-1.5z"/><path d="M14.5 3.5V8H19M8.5 12h7M8.5 15.5h5"/>'
};
const ic = (k, cls = "") => `<svg class="nt-i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${IC[k] || ""}</svg>`;

const VISTO = '<svg class="nt-visto" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 12.500l4 4 8-9"/></svg>';

// ---------- Datas ----------
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const hojeIso = () => iso(new Date());
const deIso = (s) => { const [a, m, d] = String(s).split("-").map(Number); return new Date(a, m - 1, d); };
const DIAS = ["dom.", "seg.", "ter.", "qua.", "qui.", "sex.", "sáb."];
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];
function infoPrazo(p) {
  if (!p) return null;
  const dif = Math.round((deIso(p) - deIso(hojeIso())) / 864e5), d = deIso(p);
  const curto = `${DIAS[d.getDay()]} ${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
  if (dif < 0) return { tx: `Atrasada · ${curto}`, cls: "atrasada", dif };
  if (dif === 0) return { tx: "Hoje", cls: "hoje", dif };
  if (dif === 1) return { tx: "Amanhã", cls: "logo", dif };
  if (dif < 7) return { tx: curto, cls: "logo", dif };
  return { tx: curto, cls: "", dif };
}
function haQuanto(ms) {
  const s = (agora() - ms) / 1000;
  if (s < 60) return "agora";
  if (s < 3600) return `há ${Math.floor(s / 60)} min`;
  if (s < 86400) return `há ${Math.floor(s / 3600)} h`;
  const d = new Date(ms); if (s < 6 * 86400) return DIAS[d.getDay()];
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
}
// Sugestão de prazo pelo texto ("amanhã", "sexta", "14/11", "dia 20").
export function prazoNoTexto(texto) {
  const t = semAcento(texto), h = deIso(hojeIso());
  const somar = (n) => { const d = new Date(h); d.setDate(d.getDate() + n); return iso(d); };
  let m = t.match(/\b(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?\b/);
  if (m) {
    const dia = +m[1], mes = +m[2]; let ano = m[3] ? +m[3] : h.getFullYear(); if (ano < 100) ano += 2000;
    if (dia >= 1 && dia <= 31 && mes >= 1 && mes <= 12) { const d = new Date(ano, mes - 1, dia); if (!m[3] && d < h) d.setFullYear(ano + 1); return iso(d); }
  }
  if (/\bdepois de amanha\b/.test(t)) return somar(2);
  if (/\bamanha\b/.test(t)) return somar(1);
  if (/\bhoje\b/.test(t)) return somar(0);
  const nomes = ["domingo", "segunda", "terca", "quarta", "quinta", "sexta", "sabado"];
  const k = nomes.findIndex((n) => new RegExp(`\\b${n}(-feira)?\\b`).test(t));
  if (k >= 0) { let n = (k - h.getDay() + 7) % 7; if (n === 0) n = 7; return somar(n); }
  m = t.match(/\bdia (\d{1,2})\b/);
  if (m && +m[1] >= 1 && +m[1] <= 31) { const d = new Date(h.getFullYear(), h.getMonth(), +m[1]); if (d < h) d.setMonth(d.getMonth() + 1); return iso(d); }
  if (/\bproxima semana\b|\bsemana que vem\b/.test(t)) return somar(7);
  return "";
}

// ---------- Texto: tarefas, etiquetas, título ----------
const RE_TAREFA = /^(\s*)\[( |x|X)\]\s?/;
export function tarefas(texto) {
  let total = 0, feitas = 0;
  for (const l of String(texto || "").split("\n")) { const m = l.match(RE_TAREFA); if (m && l.replace(RE_TAREFA, "").trim()) { total++; if (m[2] !== " ") feitas++; } }
  return { total, feitas, abertas: total - feitas };
}
const etiquetas = (texto) => [...new Set([...String(texto || "").matchAll(/(?:^|\s)#([\p{L}\p{N}_]{2,30})/gu)].map((m) => m[1]))].slice(0, 6);
const tituloDe = (n) => n.titulo?.trim() || String(n.texto || "").split("\n").map((l) => l.replace(RE_TAREFA, "").replace(/^#+\s*|^[•\-*]\s+/, "").trim()).find(Boolean) || resumoAnexos(n) || (n.comentarios?.[0]?.t || "").split("\n")[0].slice(0, 80) || "Nota sem título";
const NOME_ANEXO = { imagem: ["Foto", "fotos"], audio: ["Áudio", "áudios"], arquivo: ["Arquivo", "arquivos"] };
// "Foto", "3 fotos", "contrato.pdf": o título de uma nota que só tem anexos.
function resumoAnexos(n) {
  const l = n.anexos || []; if (!l.length) return "";
  if (l.length === 1) return l[0].tipo === "arquivo" ? l[0].nome : NOME_ANEXO[l[0].tipo]?.[0] || "Anexo";
  return l.every((a) => a.tipo === l[0].tipo) && NOME_ANEXO[l[0].tipo] ? `${l.length} ${NOME_ANEXO[l[0].tipo][1]}` : `${l.length} anexos`;
}
function inline(s) {
  return esc(s).replace(/\*\*([^*]+)\*\*/g, "<b>$1</b>").replace(/(^|\s)#([\p{L}\p{N}_]{2,30})/gu, '$1<span class="nt-tag">#$2</span>')
    .replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');
}
// Texto → HTML (cartão e modo "Ver"). As caixinhas levam data-linha para marcar tocando.
// desloc = em que linha da nota este pedaço começa (o cartão mostra a nota sem a linha que virou título).
function desenharTexto(texto, maxLinhas = 0, desloc = 0) {
  const linhas = String(texto || "").split("\n");
  const out = []; let n = 0;
  linhas.forEach((l, i) => {
    if (maxLinhas && n >= maxLinhas) return;
    const t = l.trim();
    if (!t) { if (out.length && out[out.length - 1] !== '<div class="nt-esp"></div>') out.push('<div class="nt-esp"></div>'); return; }
    n++;
    const m = l.match(RE_TAREFA);
    if (m) { const feita = m[2] !== " "; out.push(`<label class="nt-chk${feita ? " feita" : ""}" data-linha="${i + desloc}"><input type="checkbox"${feita ? " checked" : ""} data-linha="${i + desloc}" aria-label="Marcar tarefa">${VISTO}<span>${inline(l.replace(RE_TAREFA, "")) || "&nbsp;"}</span></label>`); return; }
    if (/^#{1,3}\s/.test(t)) { out.push(`<h4>${inline(t.replace(/^#+\s*/, ""))}</h4>`); return; }
    if (/^(-{3,}|_{3,})$/.test(t)) { out.push("<hr>"); return; }
    if (/^[•\-*]\s+/.test(t)) { out.push(`<div class="nt-bul">${inline(t.replace(/^[•\-*]\s+/, ""))}</div>`); return; }
    if (/^\d+[.)]\s+/.test(t)) { out.push(`<div class="nt-num"><b>${t.match(/^\d+/)[0]}.</b> ${inline(t.replace(/^\d+[.)]\s+/, ""))}</div>`); return; }
    out.push(`<p>${inline(l)}</p>`);
  });
  if (maxLinhas && linhas.filter((l) => l.trim()).length > maxLinhas) out.push('<div class="nt-mais">…</div>');
  return out.join("");
}
function alternarTarefa(texto, linha) {
  const ls = String(texto).split("\n");
  if (!ls[linha]) return texto;
  ls[linha] = ls[linha].replace(RE_TAREFA, (m, esp, x) => `${esp}[${x === " " ? "x" : " "}] `);
  return ls.join("\n");
}

// ---------- Guardar (aparelho + conta) ----------
function lerLocal() {
  try {
    const g = JSON.parse(localStorage.getItem(chave()) || "null");
    if (g) { notas = g.notas || []; pastas = g.pastas?.length ? g.pastas : [...PASTAS_PADRAO]; apagadas = g.apagadas || []; ordem = g.ordem || "em"; visual = g.visual2 === "grade" ? "grade" : "lista"; }
  } catch {}
}
function gravarLocal() {
  try { localStorage.setItem(chave(), JSON.stringify({ notas, pastas, apagadas, ordem, visual, visual2: visual })); }
  catch { toast("O aparelho está sem espaço para guardar as notas."); }
}
const refNota = (id) => fb.doc(fb.db, "notas", eu.uid, "itens", id);
const paraNuvem = (n) => ({ titulo: String(n.titulo || "").slice(0, 120), texto: String(n.texto || "").slice(0, MAX_TEXTO), cor: n.cor || "", pasta: (n.pasta || "").slice(0, 40), fixada: !!n.fixada, arquivada: !!n.arquivada, lixeira: n.lixeira || 0, prazo: n.prazo || "", criadoEm: n.criadoEm || n.em, em: n.em , ...(n.anexos?.some((a) => !a.pend) ? { anexos: n.anexos.filter((a) => !a.pend).map(({ pend, erro, ...a }) => a) } : {}), ...(n.comentarios?.length ? { comentarios: n.comentarios } : {}) });
const semExtras = ({ anexos, comentarios, ...n }) => n;
const pendentes = new Map(); let tNuvem = 0;
function enviarDepois(n) {
  pendentes.set(n.id, n); clearTimeout(tNuvem);
  tNuvem = setTimeout(enviarPendentes, 700);
}
async function enviarPendentes() {
  if (semNuvem || !eu?.uid) return; // sem a conta ainda: o sincronizar() envia
  const lista = [...pendentes.values()]; pendentes.clear();
  for (const n of lista) {
    const em = n.em;
    try {
      const d = paraNuvem(n);
      try { await fb.setDoc(refNota(n.id), d); delete n.faltou; }
      catch (e) {
        // Regras ainda sem anexos e comentários: a nota vai sem eles, que ficam no aparelho até a atualização das regras.
        if (e?.code !== "permission-denied" || (!d.anexos && !d.comentarios)) throw e;
        await fb.setDoc(refNota(n.id), semExtras(d)); n.faltou = true;
      }
      n.nuvem = em;
    } catch (e) { if (e?.code === "permission-denied") { marcarSemNuvem(); return; } pendentes.set(n.id, n); }
  }
  for (const id of [...apagadas]) {
    try { await fb.deleteDoc(refNota(id)); apagadas = apagadas.filter((x) => x !== id); }
    catch (e) { if (e?.code === "permission-denied") { marcarSemNuvem(); return; } }
  }
  gravarLocal();
}
function marcarSemNuvem() {
  semNuvem = true;
  const a = $("ntAviso"); if (!a) return;
  a.hidden = false;
  a.innerHTML = `${ic("cadeado")}<span><b>Guardadas neste aparelho.</b> A cópia na conta liga sozinha com a próxima atualização.</span>`;
}
async function sincronizar() {
  try {
    const s = await fb.getDocs(fb.collection(fb.db, "notas", eu.uid, "itens"));
    const nuvem = new Map(s.docs.map((d) => [d.id, { id: d.id, ...d.data() }]));
    const locais = new Map(notas.map((n) => [n.id, n]));
    for (const [id, nv] of nuvem) {
      if (apagadas.includes(id)) continue;
      const l = locais.get(id);
      if (!l || (nv.em || 0) > (l.em || 0)) {
        // Os anexos que ainda não subiram só existem aqui: continuam na nota.
        const esperando = (l?.anexos || []).filter((a) => a.pend && !(nv.anexos || []).some((x) => x.id === a.id));
        locais.set(id, { ...nv, nuvem: nv.em, ...(esperando.length ? { anexos: [...(nv.anexos || []), ...esperando] } : {}) });
      }
    }
    // Já esteve na conta, não está mais e não mudou aqui depois: foi apagada em outro aparelho. Antes este aparelho mandava a nota de volta.
    // Só com a resposta do servidor (sem internet a lista vem vazia).
    if (!s.metadata.fromCache) for (const [id, n] of locais) if (!nuvem.has(id) && n.nuvem && (n.em || 0) <= n.nuvem) locais.delete(id);
    for (const n of locais.values()) if (!nuvem.has(n.id) || n.faltou || (n.em || 0) > (nuvem.get(n.id).em || 0)) pendentes.set(n.id, n);
    notas = [...locais.values()];
    gravarLocal(); pintar();
    await enviarPendentes();
  } catch (e) {
    if (e?.code === "permission-denied") marcarSemNuvem();
  }
  subirOsAnexos(); apagarAnexos(eu.uid).catch(() => {});
}
// ---------- Anexos ----------
const editorAberto = { id: "", mudou: null }; // a nota aberta no editor é uma cópia: também precisa saber
function mudarAnexo(notaId, id, d) {
  const trocar = (l) => (l || []).map((a) => { if (a.id !== id) return a; const x = { ...a, ...d }; for (const k of Object.keys(x)) if (x[k] === undefined) delete x[k]; return x; });
  const n = notas.find((x) => x.id === notaId);
  if (n) { n.anexos = trocar(n.anexos); if (d.url) salvar(n, { silencioso: true }); else gravarLocal(); }
  if (editorAberto.id === notaId) editorAberto.mudou?.(trocar);
  else if (visao === "notas" && !selecionando) pintar();
}
const andamento = new Map(); // id → texto ("Enviando… 40%")
function subirOsAnexos() {
  if (!eu?.uid) return Promise.resolve();
  const mostrar = (id, tx) => { if (tx) andamento.set(id, tx); else andamento.delete(id); document.querySelectorAll(`[data-anexo="${id}"] .nt-an-st`).forEach((e) => { e.textContent = tx || "Esperando a internet"; }); };
  return subirAnexos(eu.uid, {
    existe: (nota, id) => !!notas.find((n) => n.id === nota)?.anexos?.some((a) => a.id === id),
    aoAndar: (id, f, t) => mostrar(id, f < 0.86 ? `Enviando… ${Math.round((f / 0.85) * 100)}%` : t),
    pronto: async (nota, id, r) => { andamento.delete(id); mudarAnexo(nota, id, { url: r.url, nome: r.nome, tam: r.tam, pend: undefined, erro: undefined }); clearTimeout(tNuvem); await enviarPendentes(); },
    recusado: (nota, id, motivo) => { andamento.delete(id); mudarAnexo(nota, id, { erro: motivo }); toast(motivo); },
    parou: (id, motivo) => mostrar(id, navigator.onLine === false ? "" : motivo)
  }).catch((e) => console.warn("[Notas] anexos:", e));
}
// Apagar o arquivo no servidor só se nenhuma outra nota usa o mesmo (nota duplicada).
function soltarAnexos(lista) {
  const ids = (lista || []).map((a) => a.id).filter((id) => !notas.some((n) => n.anexos?.some((a) => a.id === id)));
  if (ids.length && eu?.uid) apagarAnexos(eu.uid, ids).catch(() => {});
}
function verFoto(url, nome) {
  const f = document.createElement("div"); f.className = "foto-grande nt-verfoto"; f.dataset.semDeslizar = ""; f.setAttribute("role", "dialog"); f.setAttribute("aria-modal", "true"); f.setAttribute("aria-label", "Foto");
  f.innerHTML = `<button type="button" class="nt-ib" data-fechar aria-label="Fechar">${ic("fechar")}</button><img alt="${esc(nome || "Foto")}">`;
  f.querySelector("img").src = url;
  const fim = () => { f.remove(); removeEventListener("keydown", tecla, true); }, tecla = (e) => { if (e.key === "Escape") { e.stopPropagation(); fim(); } };
  f.addEventListener("click", fim); addEventListener("keydown", tecla, true); document.body.appendChild(f); f.querySelector("button").focus();
}
// Endereço para mostrar: o do servidor ou, enquanto não subiu, a cópia deste aparelho.
const locaisUrl = new Map();
async function urlDoAnexo(a) {
  if (a.url) return midiaSegura(a.url).split("#")[0];
  if (!locaisUrl.has(a.id)) { const p = await lerPendente(eu?.uid || uidPai, a.id); if (!p) return ""; locaisUrl.set(a.id, URL.createObjectURL(p.blob)); }
  return locaisUrl.get(a.id);
}
function blocoAnexo(a, aoTirar) {
  const d = document.createElement("div"); d.className = `nt-an nt-an-${a.tipo}`; d.dataset.anexo = a.id;
  if (a.tipo === "imagem") {
    const b = document.createElement("button"); b.type = "button"; b.className = "nt-an-foto"; b.setAttribute("aria-label", "Ver a foto");
    const im = document.createElement("img"); im.alt = ""; im.loading = "lazy"; b.appendChild(im);
    urlDoAnexo(a).then((u) => { if (u) { im.src = u; b.addEventListener("click", () => verFoto(u, a.nome)); } });
    d.appendChild(b);
  } else if (a.tipo === "audio") d.appendChild(criarPlayerAudio({ chave: "nt:" + a.id, fonte: () => urlDoAnexo(a), duracao: a.dur || 0, aoErro: () => toast("Não foi possível tocar o áudio.") }));
  else {
    const c = cartaoDoc({ nome: a.nome, url: a.url || `#t=${a.tam || 0}`, aviso: toast });
    if (!linkDocOk(a.url)) c.disabled = true;
    d.appendChild(c);
  }
  if (a.pend) { const s = document.createElement("small"); s.className = "nt-an-st" + (a.erro ? " ruim" : ""); s.textContent = a.erro || andamento.get(a.id) || (navigator.onLine === false ? "Esperando a internet" : "Enviando…"); d.appendChild(s); }
  if (aoTirar) { const x = document.createElement("button"); x.type = "button"; x.className = "nt-an-x"; x.setAttribute("aria-label", `Tirar ${a.tipo === "imagem" ? "a foto" : a.tipo === "audio" ? "o áudio" : a.nome}`); x.innerHTML = ic("fechar"); x.addEventListener("click", aoTirar); d.appendChild(x); }
  return d;
}
// Escolher o que anexar. Devolve [{ arq, dur }].
function escolherArquivos(tipo) {
  if (tipo === "audio") return gravarAudio();
  return new Promise((ok) => {
    const i = document.createElement("input"); i.type = "file"; i.hidden = true;
    if (tipo === "camera") { i.accept = "image/*"; i.capture = "environment"; }
    else if (tipo === "foto") { i.accept = "image/*"; i.multiple = true; i.dataset.max = "10"; }
    else { i.accept = ACEITA_DOCS + ",audio/*"; i.multiple = true; i.setAttribute("data-arquivos", ""); }
    document.body.appendChild(i);
    const fim = (l) => { i.remove(); ok(l); };
    i.addEventListener("change", () => fim([...i.files].map((arq) => ({ arq })))); i.addEventListener("cancel", () => fim([]));
    i.click();
  });
}
const OPCOES_ANEXO = [["foto", "Foto", "foto", "Da galeria"], ["camera", "Tirar foto", "camera"], ["audio", "Gravar áudio", "mic"], ["arquivo", "Arquivo", "clipe", "PDF, Word, Excel, PowerPoint, texto ou áudio"]];
// Gravador de áudio: grava, pausa e continua; até 10 minutos.
const MAX_AUDIO_MS = 10 * 60000;
async function gravarAudio() {
  const { gravarNativo } = await import("./gravador-nativo.js?v=1");
  let g = null, stream = null, estado = () => {};
  try {
    g = await gravarNativo({ limiteMs: MAX_AUDIO_MS, aoPausar: () => estado() });
    if (!g) {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      try { g = new MediaRecorder(stream, { audioBitsPerSecond: 32000 }); } catch { g = new MediaRecorder(stream); }
    }
  } catch (e) {
    stream?.getTracks().forEach((t) => t.stop());
    toast(e?.code === "ligacao" ? "Termine a ligação para gravar." : /NotAllowed|permissao/.test(`${e?.name}${e?.code}`) ? "Libere o microfone para gravar." : "Não foi possível usar o microfone.");
    return [];
  }
  return new Promise((ok) => {
    const f = document.createElement("div"); f.className = "nt-folha-fundo nt-grava"; f.dataset.semDeslizar = "";
    f.innerHTML = `<div class="nt-folha" role="dialog" aria-modal="true" aria-label="Gravar áudio"><header><b>Gravando áudio</b></header><p class="nt-g-tempo" role="timer">0:00</p>
      <div class="nt-g-bts"><button type="button" class="nt-ib" data-fechar aria-label="Descartar">${ic("lixo")}</button><button type="button" class="nt-ib" data-g="pausa" aria-label="Pausar">${ic("pausa")}</button><button type="button" class="nt-g-ok" data-g="ok">Guardar</button></div></div>`;
    const partes = []; let total = 0, desde = Date.now(), guardar = false, acabou = false;
    const ms = () => total + (g.state === "recording" ? Date.now() - desde : 0);
    let antes = "recording";
    estado = () => {
      if (g.state !== antes) { if (antes === "recording") total += Date.now() - desde; else desde = Date.now(); antes = g.state; }
      const p = g.state === "paused", b = f.querySelector('[data-g="pausa"]'), s = Math.floor(ms() / 1000);
      f.querySelector(".nt-g-tempo").textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
      f.querySelector("header b").textContent = p ? "Gravação pausada" : "Gravando áudio"; f.classList.toggle("pausado", p);
      if (b.dataset.p !== String(p)) { b.dataset.p = String(p); b.innerHTML = ic(p ? "mic" : "pausa"); b.setAttribute("aria-label", p ? "Continuar gravando" : "Pausar"); }
      if (ms() >= MAX_AUDIO_MS && !acabou) { toast("O áudio chegou a 10 minutos."); parar(true); }
    };
    const relogio = setInterval(estado, 250);
    const parar = (sim) => { if (acabou) return; acabou = true; estado(); guardar = sim; clearInterval(relogio); try { if (!sim && g.descartar) g.descartar(); else g.stop(); } catch { sair(); } };
    const sair = () => {
      stream?.getTracks().forEach((t) => t.stop()); clearInterval(relogio); f.remove(); removeEventListener("pagehide", fora);
      const tipo = String(g.mimeType || partes[0]?.type || "audio/webm").split(";")[0], b = new Blob(partes, { type: tipo });
      if (!guardar || !b.size) { ok([]); return; }
      const d = new Date(), nome = `Áudio ${String(d.getDate()).padStart(2, "0")}-${String(d.getMonth() + 1).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}h${String(d.getMinutes()).padStart(2, "0")}`;
      ok([{ arq: new File([b], nome + (tipo.includes("mp4") ? ".m4a" : tipo.includes("ogg") ? ".ogg" : ".webm"), { type: tipo }), dur: total / 1000 }]);
    };
    const fora = () => parar(false);
    g.ondataavailable = (e) => { if (e.data?.size) partes.push(e.data); };
    g.onstop = () => { if (!acabou) { acabou = true; guardar = true; } sair(); }; // o microfone sumiu no meio: o que gravou fica
    f.querySelector('[data-g="pausa"]').addEventListener("click", () => { if (g.state === "paused") g.resume(); else g.pause(); estado(); });
    f.querySelector('[data-g="ok"]').addEventListener("click", () => parar(true));
    f.querySelector("[data-fechar]").addEventListener("click", async () => { if (ms() > 4000) { if (g.state === "recording") { g.pause(); estado(); } if (!(await confirmarHF({ titulo: "Descartar a gravação?", texto: "O áudio não será guardado.", ok: "Descartar", icone: "lixo" }))) return; } parar(false); });
    // Voltar do celular / Esc: o mesmo que a lixeira (pergunta se já gravou um pouco).
    f.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); f.querySelector("[data-fechar]").click(); } });
    addEventListener("pagehide", fora, { once: true });
    if (g.state === "inactive") try { g.start(1000); } catch { sair(); return; }
    document.body.appendChild(f); f.querySelector('[data-g="ok"]').focus();
  });
}
function limparLixeira() {
  const limite = agora() - DIAS_LIXEIRA * 864e5;
  const velhas = notas.filter((n) => n.lixeira && n.lixeira < limite);
  if (!velhas.length) return;
  notas = notas.filter((n) => !velhas.includes(n)); apagadas.push(...velhas.map((n) => n.id)); gravarLocal();
  soltarAnexos(velhas.flatMap((n) => n.anexos || []));
}
function salvar(n, { silencioso = false } = {}) {
  if (!n.criadoEm) n.criadoEm = n.em || agora(); // a data de criação não muda depois (regra)
  n.em = agora();
  const i = notas.findIndex((x) => x.id === n.id);
  if (i < 0) notas.unshift(n); else notas[i] = n;
  gravarLocal(); enviarDepois(n);
  if (!silencioso) pintar();
}
function apagarDeVez(n) { notas = notas.filter((x) => x.id !== n.id); pendentes.delete(n.id); apagadas.push(n.id); gravarLocal(); soltarAnexos(n.anexos); clearTimeout(tNuvem); tNuvem = setTimeout(enviarPendentes, 300); pintar(); }

// ---------- Lista ----------
function filtrados() {
  const b = semAcento(busca.trim());
  let l = notas.filter((n) => {
    if (filtro === "lixeira") return !!n.lixeira;
    if (n.lixeira) return false;
    if (filtro === "arquivo") return !!n.arquivada;
    if (n.arquivada && filtro !== "todas") return false;
    if (n.arquivada) return false;
    if (filtro === "fixadas") return n.fixada;
    if (filtro === "tarefas") return tarefas(n.texto).abertas > 0;
    if (filtro === "prazo") return !!n.prazo;
    if (filtro.startsWith("p:")) return (n.pasta || "") === filtro.slice(2);
    return true;
  });
  if (b) l = l.filter((n) => semAcento([n.titulo, n.texto, n.pasta, ...(n.anexos || []).map((a) => a.nome), ...(n.comentarios || []).map((c) => c.t)].join(" ")).includes(b));
  const por = {
    em: (a, c) => c.em - a.em, criadoEm: (a, c) => (c.criadoEm || 0) - (a.criadoEm || 0), az: (a, c) => tituloDe(a).localeCompare(tituloDe(c), "pt-BR"),
    prazo: (a, c) => (a.prazo || "9999") .localeCompare(c.prazo || "9999") || c.em - a.em
  }[ordem] || ((a, c) => c.em - a.em);
  l.sort(por);
  if (filtro !== "lixeira" && filtro !== "arquivo" && ordem !== "prazo") l.sort((a, c) => (c.fixada ? 1 : 0) - (a.fixada ? 1 : 0));
  return l;
}
function pintarFiltros() {
  const vivas = notas.filter((n) => !n.lixeira && !n.arquivada), f = $("ntFiltros"), da = (p) => vivas.some((n) => n.pasta === p);
  const itens = [
    ...(vivas.some((n) => n.fixada) || filtro === "fixadas" ? [["fixadas", "Fixadas"]] : []),
    ...[...new Set([...pastas, ...vivas.map((n) => n.pasta).filter(Boolean)])].filter((p) => da(p) || filtro === "p:" + p).map((p) => ["p:" + p, p]),
    ...(filtro === "arquivo" ? [["arquivo", "Arquivo"]] : []), ...(filtro === "lixeira" ? [["lixeira", "Lixeira"]] : [])
  ];
  f.hidden = visao !== "notas" || !itens.length;
  f.innerHTML = [["todas", "Todas"], ...itens].map(([k, nome]) => `<button type="button" role="tab" class="nt-chip" data-f="${esc(k)}" aria-selected="${filtro === k}">${esc(nome)}</button>`).join("");
  f.querySelectorAll("[data-f]").forEach((b) => b.addEventListener("click", () => { filtro = b.dataset.f; pintar(); }));
  const on = f.querySelector('[aria-selected="true"]'); if (on && !f.hidden) f.scrollLeft = Math.max(0, on.offsetLeft - 60);
}
// ---------- Tarefas de todas as notas ----------
// Cada tarefa vale o dia escrito nela ("pagar a luz 14/11"); sem dia, o prazo da nota.
// "1/2 kg", "1/2 de queijo" e "24/7" não são datas.
const RE_DIA = /(?<![\d/,.])(?!24\/7\b)(?!(?:1\/[234]|3\/4)\s+de\b)\d{1,2}\/\d{1,2}(?:\/\d{2,4})?(?![\d/])(?!\s*(?:kg|g|gr|l|ml|m|cm|litros?|quilos?|x[ií]caras?|copos?|colher(?:es)?|d[uú]zias?|metros?)\b)/i;
function diaDaLinha(l, n) {
  const m = l.match(RE_DIA); if (!m) return n.prazo || "";
  const [d, mm, a] = m[0].split("/").map(Number);
  if (d < 1 || d > 31 || mm < 1 || mm > 12) return n.prazo || "";
  // sem o ano: o mais perto de quando a nota foi escrita (uma tarefa vencida não pula para o ano que vem)
  const base = new Date(n.criadoEm || n.em || agora());
  if (a) return iso(new Date(a < 100 ? a + 2000 : a, mm - 1, d));
  const x = new Date(base.getFullYear(), mm - 1, d); if (base - x > 180 * 864e5) x.setFullYear(x.getFullYear() + 1);
  return iso(x);
}
function todasTarefas() {
  const out = [];
  for (const n of notas) {
    if (n.lixeira || n.arquivada) continue;
    String(n.texto || "").split("\n").forEach((l, i) => {
      const m = l.match(RE_TAREFA), tx = m && l.replace(RE_TAREFA, "").trim();
      if (tx) out.push({ n, linha: i, tx, feita: m[2] !== " ", dia: diaDaLinha(l, n) });
    });
  }
  return out;
}
// O que precisa de atenção agora: até 3 tarefas para resolver ali mesmo. Nada vencendo = não aparece.
function pintarPainel() {
  const p = $("ntPainel"), h = hojeIso(), abertas = todasTarefas().filter((t) => !t.feita && t.dia && t.dia <= h).sort((a, b) => a.dia.localeCompare(b.dia));
  const semTarefa = notas.filter((n) => !n.lixeira && !n.arquivada && n.prazo && n.prazo <= h && !tarefas(n.texto).total); // nota com prazo e sem caixinhas
  const total = abertas.length + semTarefa.length; p.hidden = visao !== "notas" || filtro !== "todas" || !!busca || !total; p.replaceChildren(); if (p.hidden) return;
  const atras = abertas.filter((t) => t.dia < h).length + semTarefa.filter((n) => n.prazo < h).length, hj = total - atras;
  p.innerHTML = `<button type="button" class="nt-as-topo"><b>${[hj ? `${hj} para hoje` : "", atras ? `${atras} ${atras === 1 ? "atrasada" : "atrasadas"}` : ""].filter(Boolean).join(" · ")}</b>${ic("seta")}</button>`;
  p.firstChild.addEventListener("click", () => irVisao("tarefas"));
  abertas.slice(0, 3).forEach((t) => p.appendChild(linhaTarefa(t, true)));
}
function linhaTarefa(t, curta) {
  const d = document.createElement("div"); d.className = "nt-tl" + (t.feita ? " feita" : "");
  const pz = infoPrazo(t.dia);
  d.innerHTML = `<label class="nt-chk"><input type="checkbox" ${t.feita ? "checked" : ""} aria-label="Marcar: ${esc(t.tx)}">${VISTO}</label>
    <button type="button" class="nt-tl-tx"><span>${inline(t.tx)}</span><small>${pz && !t.feita ? `<i class="${pz.cls}">${esc(pz.tx)}</i>` : ""}${curta && pz ? "" : esc(tituloDe(t.n))}</small></button>`;
  d.querySelector("input").addEventListener("change", () => {
    const n = notas.find((x) => x.id === t.n.id); if (!n) return;
    n.texto = alternarTarefa(n.texto, t.linha); d.classList.toggle("feita");
    // Fica riscada um instante (dá para desmarcar se foi sem querer) antes de sair da lista.
    salvar(n, { silencioso: true }); clearTimeout(linhaTarefa.t); linhaTarefa.t = setTimeout(pintar, 700);
  });
  d.querySelector(".nt-tl-tx").addEventListener("click", (e) => { if (e.target.closest("a")) return; const n = notas.find((x) => x.id === t.n.id); if (n) abrirEditor(n); });
  return d;
}
function pintarTarefas(g) {
  const b = semAcento(busca.trim()), h = hojeIso(), sem = (() => { const d = deIso(h); d.setDate(d.getDate() + 7); return iso(d); })();
  const todas = todasTarefas().filter((t) => !b || semAcento(t.tx + " " + tituloDe(t.n)).includes(b));
  const abertas = todas.filter((t) => !t.feita).sort((x, y) => (x.dia || "9999").localeCompare(y.dia || "9999") || y.n.em - x.n.em), feitas = todas.filter((t) => t.feita);
  if (!todas.length) { g.innerHTML = `<div class="nt-vazio"><p><b>${b ? `Nada encontrado para “${esc(busca)}”.` : "Nenhuma tarefa ainda"}</b><br>${b ? "" : "As tarefas de todas as suas notas aparecem aqui."}</p></div>`; return; }
  const grupos = [["Atrasadas", (t) => t.dia && t.dia < h, "ruim"], ["Hoje", (t) => t.dia === h, "hoje"], ["Próximos 7 dias", (t) => t.dia > h && t.dia <= sem], ["Mais adiante", (t) => t.dia > sem], ["Sem data", (t) => !t.dia]];
  for (const [nome, f, cls = ""] of grupos) {
    const l = abertas.filter(f); if (!l.length) continue;
    const s = document.createElement("section"); s.className = "nt-tg"; s.innerHTML = `<h2 class="nt-secao ${cls}">${nome} <b>${l.length}</b></h2>`;
    l.forEach((t) => s.appendChild(linhaTarefa(t))); g.appendChild(s);
  }
  if (!abertas.length) { const v = document.createElement("div"); v.className = "nt-vazio"; v.innerHTML = `<p><b>Tudo feito.</b><br>Nenhuma tarefa pendente.</p>`; g.appendChild(v); }
  if (feitas.length) {
    const bt = document.createElement("button"); bt.type = "button"; bt.className = "nt-lnk nt-feitas"; bt.setAttribute("aria-expanded", String(verFeitas)); bt.textContent = `${verFeitas ? "Esconder" : "Mostrar"} ${feitas.length} ${feitas.length === 1 ? "concluída" : "concluídas"}`;
    bt.addEventListener("click", () => { verFeitas = !verFeitas; pintar(); }); g.appendChild(bt);
    if (verFeitas) { const s = document.createElement("section"); s.className = "nt-tg"; feitas.slice(0, 200).forEach((t) => s.appendChild(linhaTarefa(t))); g.appendChild(s); }
  }
}
// ---------- Agenda: o mês com o que vence em cada dia ----------
function pintarAgenda(g) {
  const h = hojeIso(); diaSel ||= h;
  mes ||= new Date(deIso(diaSel).getFullYear(), deIso(diaSel).getMonth(), 1);
  const vivas = notas.filter((n) => !n.lixeira && !n.arquivada), tfs = todasTarefas(), dias = new Map();
  const somar = (d, k) => { const o = dias.get(d) || { a: 0, f: 0 }; o[k]++; dias.set(d, o); };
  tfs.forEach((t) => t.dia && somar(t.dia, t.feita ? "f" : "a"));
  vivas.forEach((n) => n.prazo && !tarefas(n.texto).total && somar(n.prazo, "a"));
  const cal = document.createElement("div"); cal.className = "nt-cal";
  cal.innerHTML = `<header><button type="button" class="nt-ib" data-m="-1" aria-label="Mês anterior">${ic("voltar")}</button><b>${MESES[mes.getMonth()]} ${mes.getFullYear()}</b><button type="button" class="nt-ib" data-m="1" aria-label="Próximo mês">${ic("seta")}</button></header>
    <div class="nt-cal-g" role="grid">${["D", "S", "T", "Q", "Q", "S", "S"].map((x) => `<span>${x}</span>`).join("")}</div>`;
  const gr = cal.querySelector(".nt-cal-g"), ult = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate();
  for (let i = 0; i < mes.getDay(); i++) gr.appendChild(document.createElement("span"));
  for (let d = 1; d <= ult; d++) {
    const k = iso(new Date(mes.getFullYear(), mes.getMonth(), d)), o = dias.get(k), b = document.createElement("button");
    b.type = "button"; b.dataset.dia = k; b.className = `${k === h ? "hoje " : ""}${k === diaSel ? "on " : ""}${o?.a ? (k < h ? "atraso" : "tem") : o?.f ? "feito" : ""}`;
    b.textContent = d; b.setAttribute("aria-label", `${d} de ${MESES[mes.getMonth()]}${o?.a ? `, ${o.a} para fazer` : ""}`); b.setAttribute("aria-pressed", String(k === diaSel));
    b.addEventListener("click", () => { diaSel = k; pintar(); }); gr.appendChild(b);
  }
  cal.querySelectorAll("[data-m]").forEach((b) => b.addEventListener("click", () => { mes = new Date(mes.getFullYear(), mes.getMonth() + +b.dataset.m, 1); pintar(); }));
  g.appendChild(cal);
  const d = deIso(diaSel), s = document.createElement("section"); s.className = "nt-tg";
  s.innerHTML = `<h2 class="nt-secao">${diaSel === h ? "Hoje" : `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`}</h2>`;
  const doDia = tfs.filter((t) => t.dia === diaSel), nts = vivas.filter((n) => n.prazo === diaSel && !tarefas(n.texto).total);
  doDia.sort((a, b) => a.feita - b.feita).forEach((t) => s.appendChild(linhaTarefa(t)));
  if (nts.length) { const c = document.createElement("div"); c.className = "nt-colunas"; nts.forEach((n) => c.appendChild(cartao(n))); s.appendChild(c); }
  if (!doDia.length && !nts.length) s.insertAdjacentHTML("beforeend", '<p class="nt-nada">Nada marcado neste dia.</p>');
  g.appendChild(s);
}
function irVisao(v) { if (selecionando) sairSelecao(false); visao = v; if (v !== "notas") filtro = "todas"; pintar(); scrollTo({ top: 0 }); }

// ---------- Selecionar várias ----------
// Os cartões mudam de tamanho quando a seleção começa: o toque que a começou, ao soltar, caía em outra nota e marcava ela também.
let engolir = 0;
addEventListener("pointerup", () => { if (engolir) engolir = agora() + 350; }, true);
addEventListener("pointercancel", () => { if (engolir) engolir = agora() + 350; }, true);
addEventListener("click", (e) => { const sim = agora() < engolir; engolir = 0; if (sim) { e.preventDefault(); e.stopPropagation(); } }, true);
function sairSelecao(repintar = true) { selecionando = false; selecao.clear(); if (repintar) pintar(); else pintarSelecao(); }
function pintarSelecao() {
  let b = $("ntSel");
  if (!selecionando) { b?.remove(); return; }
  if (!b) {
    b = document.createElement("div"); b.id = "ntSel"; b.className = "nt-selbar"; b.setAttribute("role", "toolbar"); b.setAttribute("aria-label", "Notas selecionadas");
    b.innerHTML = `<button type="button" class="nt-ib" data-s="fechar" aria-label="Sair da seleção">${ic("fechar")}</button><b></b>${[["pin", "Fixar", "pin"], ["pasta", "Mover para uma pasta", "pasta"], ["cor", "Cor", "cor"], ["arquivar", "Arquivar", "arquivo"], ["lixeira", "Mover para a lixeira", "lixo"]].map(([k, n, i]) => `<button type="button" class="nt-ib" data-s="${k}" aria-label="${n}" title="${n}">${ic(i)}</button>`).join("")}`;
    b.addEventListener("click", (e) => { const k = e.target.closest("[data-s]")?.dataset.s; if (k) acaoSelecao(k); });
    b.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); sairSelecao(); } });
    document.body.appendChild(b);
  }
  b.querySelector("b").textContent = selecao.size;
  b.querySelectorAll("[data-s]").forEach((x) => { if (x.dataset.s !== "fechar") x.disabled = !selecao.size; });
}
async function acaoSelecao(k) {
  if (k === "fechar") { sairSelecao(); return; }
  const l = notas.filter((n) => selecao.has(n.id)); if (!l.length) return;
  const antes = l.map((n) => ({ ...n })), quantas = l.length === 1 ? "1 nota" : l.length + " notas";
  let aviso = "";
  if (k === "pin") { const fixar = l.some((n) => !n.fixada); l.forEach((n) => { n.fixada = fixar; }); aviso = `${quantas} ${fixar ? "no topo" : "fora do topo"}.`; }
  else if (k === "pasta") { const p = await escolherPasta(null, false); if (p === null) return; l.forEach((n) => { n.pasta = p; }); aviso = p ? `${quantas} em “${p}”.` : `${quantas} sem pasta.`; }
  else if (k === "cor") { const c = await escolherCor(); if (c === null) return; l.forEach((n) => { n.cor = c; }); aviso = "Cor mudada."; }
  else if (k === "arquivar") { const por = l.some((n) => !n.arquivada); l.forEach((n) => { n.arquivada = por; }); aviso = por ? `${quantas} no arquivo.` : `${quantas} de volta.`; }
  else if (k === "lixeira") { l.forEach((n) => { n.lixeira = agora(); }); aviso = `${quantas} na lixeira.`; }
  l.forEach((n) => salvar(n, { silencioso: true }));
  sairSelecao();
  avisoDesfazer(aviso, () => { antes.forEach((n) => salvar(n, { silencioso: true })); pintar(); });
}
const escolherCor = (atual = null) => folha("Cor da nota", CORES.map(([k, nome]) => [k, nome, `<span class="nt-bola cor-${k || "padrao"}"></span>`, "", atual === k ? "on" : ""]));

// No cartão: as primeiras fotos, os arquivos e áudios em uma linha e quantos comentários.
function extras(n) {
  const l = n.anexos || [], fotos = l.filter((a) => a.tipo === "imagem"), audios = l.filter((a) => a.tipo === "audio").length, docs = l.filter((a) => a.tipo === "arquivo"), c = (n.comentarios || []).length;
  const itens = [docs.length === 1 ? ["clipe", docs[0].nome] : docs.length ? ["clipe", `${docs.length} arquivos`] : null, audios ? ["mic", audios === 1 ? "Áudio" : `${audios} áudios`] : null, c ? ["balao", `${c} ${c === 1 ? "comentário" : "comentários"}`] : null].filter(Boolean);
  return (fotos.length ? `<div class="nt-fotos f${Math.min(3, fotos.length)}">${fotos.slice(0, 3).map((a, i) => `<span data-foto="${esc(a.id)}">${i === 2 && fotos.length > 3 ? `<b>+${fotos.length - 3}</b>` : ""}</span>`).join("")}</div>` : "")
    + (itens.length ? `<div class="nt-extras">${itens.map(([i, t]) => `<span>${ic(i)}<em>${esc(t)}</em></span>`).join("")}</div>` : "");
}
function cartao(n) {
  const a = document.createElement("article");
  a.className = `nt-card${n.cor ? " cor-" + n.cor : ""}${n.fixada ? " fixada" : ""}`; a.dataset.id = n.id; a.tabIndex = 0;
  a.setAttribute("role", "button"); a.setAttribute("aria-label", "Abrir nota: " + tituloDe(n));
  const tf = tarefas(n.texto), pz = infoPrazo(n.prazo), tags = etiquetas(n.texto);
  const linhasTx = String(n.texto || "").split("\n");
  const pula = n.titulo?.trim() ? 0 : linhasTx.findIndex((l) => l.replace(RE_TAREFA, "").replace(/^#+\s*|^[•\-*]\s+/, "").trim()) + 1; // a linha do título (tituloDe)
  const corpoTx = linhasTx.slice(pula).join("\n");
  if (!corpoTx.trim() && !resumoAnexos(n)) a.classList.add("so-titulo"); // nota de uma frase: ela inteira, sem a linha de baixo
  a.innerHTML = `${n.fixada ? `<span class="nt-pin" aria-label="Fixada">${ic("pin")}</span>` : ""}
    <h3>${esc(tituloDe(n))}</h3>
    <p class="nt-1l">${esc(corpoTx.split("\n").map((l) => l.replace(RE_TAREFA, "").replace(/^#+\s*|^[•\-*]\s+/, "").replace(/\*\*/g, "").trim()).filter(Boolean).slice(0, 3).join(" · ") || resumoAnexos(n) || "")}</p>
    <div class="nt-prev">${desenharTexto(corpoTx, 8, pula)}</div>
    ${extras(n)}
    ${tf.total ? `<div class="nt-prog" aria-label="${tf.feitas} de ${tf.total} tarefas feitas"><span class="nt-trilho"><i style="width:${Math.round((tf.feitas / tf.total) * 100)}%"></i></span><span>${tf.feitas}/${tf.total}</span></div>` : ""}
    <footer>${pz ? `<span class="nt-prazo ${pz.cls}">${ic("data")}${esc(pz.tx)}</span>` : ""}${n.pasta ? `<span class="nt-pasta">${esc(n.pasta)}</span>` : ""}${tags.slice(0, 2).map((t) => `<span class="nt-tag">#${esc(t)}</span>`).join("")}<time>${n.lixeira ? "na lixeira" : haQuanto(n.em)}</time></footer>`;
  a.querySelectorAll("[data-foto]").forEach((e) => { const x = n.anexos.find((y) => y.id === e.dataset.foto); urlDoAnexo(x).then((u) => { if (u) e.style.backgroundImage = `url("${u}")`; }); });
  if (selecionando) { a.classList.add("escolher"); a.classList.toggle("marcada", selecao.has(n.id)); a.setAttribute("aria-pressed", String(selecao.has(n.id))); }
  // Segurar uma nota começa a seleção (como nas conversas)
  let ts = 0, x0 = 0, y0 = 0;
  const alternar = () => { if (selecao.has(n.id)) selecao.delete(n.id); else selecao.add(n.id); if (!selecao.size) { sairSelecao(); return; } a.classList.toggle("marcada", selecao.has(n.id)); a.setAttribute("aria-pressed", String(selecao.has(n.id))); pintarSelecao(); };
  a.addEventListener("pointerdown", (e) => { x0 = e.clientX; y0 = e.clientY; clearTimeout(ts); if (n.lixeira || visao !== "notas" || selecionando) return;
    ts = setTimeout(() => { navigator.vibrate?.(12); selecionando = true; selecao.add(n.id); document.querySelectorAll(".nt-card").forEach((c) => c.classList.add("escolher")); a.classList.add("marcada"); engolir = agora() + 60000; pintarSelecao(); }, 480); });
  if (!n.lixeira) a._hfSegurar = () => { if (selecionando || visao !== "notas") return; selecionando = true; selecao.add(n.id); pintar(); };
  a.addEventListener("pointermove", (e) => { if (Math.hypot(e.clientX - x0, e.clientY - y0) > 10) clearTimeout(ts); });
  ["pointerup", "pointercancel", "pointerleave"].forEach((ev) => a.addEventListener(ev, () => clearTimeout(ts)));
  a.addEventListener("contextmenu", (e) => { if (e.pointerType === "touch" || engolir) e.preventDefault(); });
  a.addEventListener("click", (e) => {
    if (selecionando) { e.preventDefault(); e.stopPropagation(); alternar(); }
  }, true);
  a.addEventListener("click", (e) => {
    const chk = e.target.closest("input[data-linha]");
    if (chk) { e.stopPropagation(); if (n.lixeira) return; n.texto = alternarTarefa(n.texto, +chk.dataset.linha); salvar(n); return; }
    // Tocar no texto da tarefa marca a caixinha (o navegador manda outro toque para ela). Antes abria a nota junto, e fechar desfazia a marca.
    if (e.target.closest("a") || e.target.closest("label.nt-chk")) return;
    abrirEditor(n);
  });
  a.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target === a) { if (selecionando) alternar(); else abrirEditor(n); } });
  return a;
}
function pintar() {
  document.querySelectorAll(".nt-visoes [data-visao]").forEach((b) => { b.setAttribute("aria-selected", String(b.dataset.visao === visao)); });
  const nAbertas = todasTarefas().filter((t) => !t.feita).length, bt = document.querySelector('.nt-visoes [data-visao="tarefas"] b'); if (bt) { bt.textContent = nAbertas || ""; bt.hidden = !nAbertas; }
  $("ntPagina").dataset.visao = visao;
  const dica = visao === "tarefas" ? "Adicione uma tarefa" : visao === "agenda" ? "Anote para este dia" : "Escreva uma nota"; $("ntRapida").placeholder = dica; $("ntRapida").setAttribute("aria-label", dica);
  pintarFiltros(); pintarPainel(); pintarSelecao();
  if (visao !== "notas") { const g = $("ntGrade"); g.replaceChildren(); if (visao === "tarefas") pintarTarefas(g); else pintarAgenda(g); return; }
  const g = $("ntGrade"), l = filtrados();
  const vivas = notas.filter((n) => !n.lixeira && !n.arquivada);
  g.classList.toggle("em-lista", visual === "lista");
  g.replaceChildren();
  if (!l.length) {
    const v = document.createElement("div"); v.className = "nt-vazio";
    if (busca) v.innerHTML = `<p><b>Nada encontrado para “${esc(busca)}”.</b></p>`;
    else if (filtro === "lixeira") v.innerHTML = `<p><b>A lixeira está vazia.</b><br>Notas apagadas ficam aqui por ${DIAS_LIXEIRA} dias.</p>`;
    else if (filtro === "arquivo") v.innerHTML = `<p><b>Nada arquivado.</b><br>Arquive o que não precisa ver todo dia.</p>`;
    else {
      v.innerHTML = `<p><b>${filtro === "todas" ? "Nenhuma nota ainda" : "Nenhuma nota aqui"}</b><br>Só você vê o que escreve aqui.</p>`;
      g.append(v); return;
      const h = document.createElement("h3"), m = document.createElement("div"); h.textContent = "Começar por um modelo"; m.className = "cfgv-grupo";
      MODELOS.forEach(([k, nome]) => { const b = document.createElement("button"); b.type = "button"; b.className = "cfgv-ir nt-mm"; b.innerHTML = `<span class="ic">${ic(IC_MODELO[k])}</span><span class="txt"><b>${esc(nome)}</b></span>${ic("seta", "seta")}`; b.addEventListener("click", () => abrirEditor(null, { modelo: k })); m.appendChild(b); });
      g.append(h, m); return;
    }
    g.appendChild(v); return;
  }
  if (filtro === "lixeira") {
    const top = document.createElement("div"); top.className = "nt-lixo-topo";
    top.innerHTML = `<span>Apagadas há mais de ${DIAS_LIXEIRA} dias somem sozinhas.</span><button type="button" class="nt-lnk">Esvaziar lixeira</button>`;
    top.querySelector("button").addEventListener("click", async () => {
      if (!(await confirmarHF({ titulo: "Esvaziar a lixeira?", texto: `${l.length} ${l.length === 1 ? "nota será apagada" : "notas serão apagadas"} de vez. Não dá para desfazer.`, ok: "Esvaziar", icone: "lixo" }))) return;
      l.forEach((n) => { notas = notas.filter((x) => x.id !== n.id); apagadas.push(n.id); }); gravarLocal(); soltarAnexos(l.flatMap((n) => n.anexos || [])); enviarPendentes(); pintar(); toast("Lixeira esvaziada.");
    });
    g.appendChild(top);
  }
  const fix = l.filter((n) => n.fixada && filtro !== "lixeira" && filtro !== "arquivo" && ordem !== "prazo"), resto = l.filter((n) => !fix.includes(n));
  const bloco = (titulo, itens) => {
    if (!itens.length) return;
    if (titulo) { const h = document.createElement("h2"); h.className = "nt-secao"; h.textContent = titulo; g.appendChild(h); }
    const col = document.createElement("div"); col.className = "nt-colunas"; itens.forEach((n) => col.appendChild(cartao(n))); g.appendChild(col);
  };
  if (fix.length && resto.length) { bloco("Fixadas", fix); bloco("Outras", resto); } else bloco("", l);
}

// ---------- Folha de opções (menus) ----------
// O menu do app busca o desenho do ícone num <symbol> da página.
function simbolo(k) {
  const id = "nt-" + k; if (document.getElementById("i-" + id) || !IC[k]) return id;
  let s = $("ntSimbolos"); if (!s) { s = document.createElementNS("http://www.w3.org/2000/svg", "svg"); s.id = "ntSimbolos"; s.setAttribute("aria-hidden", "true"); s.style.cssText = "position:absolute;width:0;height:0"; document.documentElement.appendChild(s); }
  s.insertAdjacentHTML("beforeend", `<symbol id="i-${id}" viewBox="0 0 24 24">${IC[k]}</symbol>`); return id;
}
function folha(titulo, itens, { sub = "" } = {}) {
  const app = window.__hfTelaApp;
  if (app?.cobre()) return new Promise((ok) => {
    const um = itens.some((x) => x && x[4] === "on"); // uma escolha entre várias: bolinha no lugar do ícone
    app.menu(titulo, itens.filter(Boolean).map(([k, nome, icone, extra = "", cls = ""]) => ({ rotulo: nome, sub: extra, perigo: cls === "perigo", ...(um ? { marcado: cls === "on" } : { icone: icone?.startsWith("<") ? "" : simbolo(icone || "ok") }), gesto: ["foto", "camera", "audio", "arquivo"].includes(k), fn: () => ok(k) })), sub);
  });
  return new Promise((ok) => {
    const f = document.createElement("div"); f.className = "nt-folha-fundo"; f.dataset.semDeslizar = "";
    f.innerHTML = `<div class="nt-folha" role="dialog" aria-modal="true" aria-label="${esc(titulo)}"><div class="nt-folha-alca"></div><header><b>${esc(titulo)}</b>${sub ? `<small>${esc(sub)}</small>` : ""}<button type="button" class="nt-x" data-fechar aria-label="Fechar">${ic("fechar")}</button></header><div class="nt-folha-lista"></div></div>`;
    const lista = f.querySelector(".nt-folha-lista");
    const fim = (v) => { f.remove(); removeEventListener("keydown", esc_, true); ok(v); };
    const esc_ = (e) => { if (e.key === "Escape") { e.stopPropagation(); fim(null); } };
    addEventListener("keydown", esc_, true);
    itens.filter(Boolean).forEach(([k, nome, icone, extra = "", cls = ""]) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "nt-op " + cls;
      b.innerHTML = `${icone?.startsWith("<") ? icone : ic(icone || "ok")}<span><b>${esc(nome)}</b>${extra ? `<small>${esc(extra)}</small>` : ""}</span>`;
      b.addEventListener("click", () => fim(k)); lista.appendChild(b);
    });
    f.addEventListener("click", (e) => { if (e.target === f) fim(null); });
    f.querySelector("[data-fechar]").addEventListener("click", () => fim(null));
    document.body.appendChild(f);
    f.querySelector(".nt-op")?.focus({ preventScroll: true });
  });
}
async function perguntarTexto(titulo, valor = "", { max = 40, placeholder = "", linhas = 0 } = {}) {
  return new Promise((ok) => {
    const f = document.createElement("div"); f.className = "nt-folha-fundo"; f.dataset.semDeslizar = "";
    f.innerHTML = `<form class="nt-folha"><div class="nt-folha-alca"></div><header><b>${esc(titulo)}</b><button type="button" class="nt-x" data-fechar aria-label="Fechar">${ic("fechar")}</button></header>${linhas ? `<textarea class="nt-campo" rows="${linhas}" maxlength="${max}" placeholder="${esc(placeholder)}">${esc(valor)}</textarea>` : `<input class="nt-campo" maxlength="${max}" placeholder="${esc(placeholder)}" value="${esc(valor)}">`}<div class="nt-folha-pe"><button type="button" class="nt-sec" data-fechar>Cancelar</button><button class="nt-pri">Salvar</button></div></form>`;
    const fim = (v) => { f.remove(); ok(v); };
    f.querySelectorAll("[data-fechar]").forEach((b) => b.addEventListener("click", () => fim(null)));
    f.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); fim(null); } });
    f.addEventListener("click", (e) => { if (e.target === f) fim(null); });
    f.querySelector("form").addEventListener("submit", (e) => { e.preventDefault(); fim(f.querySelector(".nt-campo").value.trim() || null); });
    document.body.appendChild(f);
    setTimeout(() => f.querySelector(".nt-campo").focus(), 60);
  });
}
async function novaPasta(abrir = true) {
  const nome = await perguntarTexto("Nova pasta", "", { placeholder: "Ex.: Faculdade, Viagem, Clientes" });
  if (!nome) return null;
  if (!pastas.some((p) => semAcento(p) === semAcento(nome))) pastas.push(nome);
  gravarLocal(); if (abrir) { filtro = "p:" + nome; pintar(); } return nome;
}
async function escolherPasta(atual, abrirPasta = true) {
  const k = await folha("Mover para a pasta", [["", "Sem pasta", "fechar", "", atual ? "" : "on"], ...pastas.map((p) => [p, p, "pasta", "", p === atual ? "on" : ""]), ["__nova", "Nova pasta", "mais"]]);
  if (k === null) return null;
  if (k === "__nova") return await novaPasta(abrirPasta);
  return k;
}

async function mexerPastas() {
  const p = await folha("Pastas", [...pastas.map((x) => [x, x, "pasta", `${notas.filter((n) => n.pasta === x && !n.lixeira).length} notas`]), ["__nova", "Nova pasta", "mais"]], { sub: "Toque para renomear ou apagar" });
  if (!p) return; if (p === "__nova") { novaPasta(); return; }
  const k = await folha(p, [["nome", "Renomear", "titulo"], ["apagar", "Apagar a pasta", "lixo", "As notas dela continuam, sem pasta", "perigo"]]);
  if (k === "nome") {
    const novo = await perguntarTexto("Renomear a pasta", p); if (!novo || novo === p) return;
    if (pastas.some((x) => x !== p && semAcento(x) === semAcento(novo))) { toast("Já existe uma pasta com esse nome."); return; }
    pastas = pastas.map((x) => (x === p ? novo : x)); notas.filter((n) => n.pasta === p).forEach((n) => { n.pasta = novo; salvar(n, { silencioso: true }); }); if (filtro === "p:" + p) filtro = "p:" + novo;
  } else if (k === "apagar") {
    pastas = pastas.filter((x) => x !== p); notas.filter((n) => n.pasta === p).forEach((n) => { n.pasta = ""; salvar(n, { silencioso: true }); }); if (filtro === "p:" + p) filtro = "todas";
  } else return;
  gravarLocal(); pintar();
}
const textoExtras = (n) => (n.comentarios?.length ? `\n\nComentários:\n${n.comentarios.map((c) => `- ${new Date(c.em).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}: ${c.t}`).join("\n")}` : "") + (n.anexos?.length ? `\n\nAnexos: ${n.anexos.map((a) => a.nome).join(", ")}` : "");
function baixarTudo() {
  const l = notas.filter((n) => !n.lixeira).sort((a, b) => b.em - a.em); if (!l.length) { toast("Nenhuma nota para baixar."); return; }
  baixarTexto(l.map((n) => `${tituloDe(n)}\n${[n.pasta, n.prazo ? "prazo " + deIso(n.prazo).toLocaleDateString("pt-BR") : "", n.arquivada ? "arquivada" : ""].filter(Boolean).join(" · ")}\n\n${n.texto || ""}${textoExtras(n)}`.trim()).join("\n\n==============================\n\n"), "Minhas notas " + hojeIso());
}
function baixarTexto(texto, nome) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob(["\ufeff" + texto], { type: "text/plain;charset=utf-8" }));
  a.download = (nome.replace(/[\\/:*?"<>|]+/g, "").slice(0, 60) || "nota") + ".txt"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
// ---------- Versões anteriores (neste aparelho): como a nota estava antes de cada vez que foi aberta e mudada ----------
const chaveVer = () => chave() + "-versoes", MAX_VER = 6;
function lerVersoes(id) { try { return (JSON.parse(localStorage.getItem(chaveVer()) || "{}")[id] || []); } catch { return []; } }
function guardarVersao(n) {
  if (!String(n.texto || "").trim() && !n.titulo) return;
  try {
    const t = JSON.parse(localStorage.getItem(chaveVer()) || "{}"), l = t[n.id] || [];
    if (l[0]?.x === n.texto && l[0]?.t === n.titulo) return;
    t[n.id] = [{ t: n.titulo || "", x: n.texto || "", em: n.em || agora() }, ...l].slice(0, MAX_VER);
    for (const id of Object.keys(t)) if (!notas.some((x) => x.id === id)) delete t[id];
    let j = JSON.stringify(t);
    while (j.length > 900000) { const maior = Object.keys(t).sort((a, b) => JSON.stringify(t[b]).length - JSON.stringify(t[a]).length)[0]; t[maior].pop(); if (!t[maior].length) delete t[maior]; j = JSON.stringify(t); }
    localStorage.setItem(chaveVer(), j);
  } catch {}
}
// "Organizar": o que o assistente faz com o texto (regras simples, no aparelho; nada é enviado para fora).
export const ORGANIZAR = {
  tarefas: (t) => t.split("\n").map((l) => (!l.trim() || RE_TAREFA.test(l) || /^\s*(#+\s|-{3,}|_{3,})/.test(l) ? l : l.replace(/^(\s*)(?:[•\-*]\s+|\d+[.)]\s+)?/, "$1[ ] "))).join("\n"),
  topicos: (t) => t.split("\n").map((l) => (!l.trim() || /^\s*(#+\s|-{3,}|_{3,})/.test(l) ? l : l.replace(RE_TAREFA, "$1").replace(/^(\s*)(?:[•\-*]\s+|\d+[.)]\s+)?/, "$1• "))).join("\n"),
  numeros: (t) => { let i = 0; return t.split("\n").map((l) => (/^\s*#+\s/.test(l) ? (i = 0, l) : !l.trim() ? l : l.replace(RE_TAREFA, "$1").replace(/^(\s*)(?:[•\-*]\s+|\d+[.)]\s+)?/, (m, e) => `${e}${++i}. `))).join("\n"); },
  // cada bloco de linhas (entre títulos e linhas vazias) em ordem alfabética
  az: (t) => { const out = []; let b = []; const solta = () => { out.push(...b.sort((x, y) => semAcento(x.replace(RE_TAREFA, "").replace(/^[\s•\-*]+/, "")).localeCompare(semAcento(y.replace(RE_TAREFA, "").replace(/^[\s•\-*]+/, ""))))); b = []; }; for (const l of t.split("\n")) { if (!l.trim() || /^\s*(#+\s|-{3,}|_{3,})/.test(l)) { solta(); out.push(l); } else b.push(l); } solta(); return out.join("\n"); },
  desmarcar: (t) => t.split("\n").map((l) => l.replace(RE_TAREFA, "$1[ ] ")).join("\n"),
  repetidas: (t) => { const v = new Set(); return t.split("\n").filter((l) => { const k = semAcento(l.replace(RE_TAREFA, "").replace(/^[\s•\-*]+/, "")).trim(); if (!k || /^#/.test(l.trim())) return true; if (v.has(k)) return false; v.add(k); return true; }).join("\n"); }
};

function concluidasNoFim(t) {
  const out = []; let b = [];
  const solta = () => { out.push(...b.filter((l) => l.match(RE_TAREFA)[2] === " "), ...b.filter((l) => l.match(RE_TAREFA)[2] !== " ")); b = []; };
  for (const l of t.split("\n")) { if (RE_TAREFA.test(l)) b.push(l); else { solta(); out.push(l); } }
  solta(); return out.join("\n");
}
const semConcluidas = (t) => t.split("\n").filter((l) => { const m = l.match(RE_TAREFA); return !m || m[2] === " "; }).join("\n");

// ---------- Editor ----------
function abrirEditor(nota, { modelo = "", prazo = "", anexo = "", lista = false } = {}) {
  const md = MODELOS.find(([k]) => k === modelo);
  const hoje = new Date();
  const preencher = (s) => s.replace("{data}", hoje.toLocaleDateString("pt-BR")).replace("{mes}", MESES[hoje.getMonth()]);
  const n = nota ? { ...nota } : { id: novoId(), titulo: md ? preencher(md[3]) : "", texto: md ? preencher(md[4]) : lista ? "[ ] " : "", cor: "", pasta: filtro.startsWith("p:") ? filtro.slice(2) : (md && ["estrategia", "negocio"].includes(md[0]) ? "Estratégias" : ""), fixada: filtro === "fixadas", arquivada: false, lixeira: 0, prazo, criadoEm: agora(), em: agora() };
  let fechada = false, existe = !!nota, verModo = !!(nota && tarefas(nota.texto).total && !nota.lixeira), tSalvar = 0;
  const naLixeira = !!n.lixeira;
  const ed = document.createElement("div"); ed.className = `nt-ed${n.cor ? " cor-" + n.cor : ""}`; ed.dataset.semDeslizar = ""; ed.dataset.semPuxar = "";
  ed.setAttribute("role", "dialog"); ed.setAttribute("aria-modal", "true"); ed.setAttribute("aria-label", "Nota");
  ed.innerHTML = `<header class="nt-ed-topo">
      <button type="button" class="nt-ib" data-fechar aria-label="Voltar">${ic("voltar")}</button>
      <span class="nt-status" id="ntStatus">${existe ? "Salva" : "Nova nota"}</span>
      ${naLixeira ? "" : `<button type="button" class="nt-ib" id="edDesfazer" aria-label="Desfazer" title="Desfazer" disabled>${ic("desfazer")}</button><button type="button" class="nt-ib" id="edRefazer" aria-label="Refazer" title="Refazer" disabled>${ic("refazer")}</button>`}
      <button type="button" class="nt-ib${n.fixada ? " on" : ""}" id="edPin" aria-label="Fixar" aria-pressed="${!!n.fixada}">${ic("pin")}</button>
      <button type="button" class="nt-ib" id="edMais" aria-label="Mais opções">${ic("menu")}</button>
    </header>
    <div class="nt-ed-corpo">
      ${naLixeira ? `<div class="nt-ed-lixo">${ic("lixo")}<span>Esta nota está na lixeira.</span><button type="button" class="nt-lnk" id="edRestaurar">Restaurar</button></div>` : ""}
      <input class="nt-ed-titulo" id="edTitulo" maxlength="120" placeholder="Título" value="${esc(n.titulo)}" ${naLixeira ? "readonly" : ""}>
      <div class="nt-ed-meta">
        <button type="button" class="nt-meta" id="edPasta">${ic("pasta")}<span>${esc(n.pasta || "Sem pasta")}</span></button>
        <button type="button" class="nt-meta" id="edPrazo">${ic("data")}<span>Prazo</span></button>
        <button type="button" class="nt-meta nt-sug" id="edSug" hidden>${ic("estrela")}<span></span></button>
        <span class="nt-ed-modo" role="group" aria-label="Modo"><button type="button" data-m="editar">Editar</button><button type="button" data-m="ver">Ver</button></span>
      </div>
      <textarea class="nt-ed-texto" id="edTexto" maxlength="${MAX_TEXTO}" placeholder="Escreva aqui... Use [ ] para tarefas" ${naLixeira ? "readonly" : ""}>${esc(n.texto)}</textarea>
      <div class="nt-ed-ver" id="edVer" hidden></div>
      <div class="nt-anexos" id="edAnexos" hidden></div>
      <section class="nt-com" id="edComent" aria-label="Comentários" hidden></section>
      <p class="nt-ed-info" id="edInfo"></p>
    </div>
    <div class="nt-ed-barra" role="toolbar" aria-label="Ferramentas" ${naLixeira ? "hidden" : ""}>
      <button type="button" data-t="anexar" aria-label="Anexar foto, áudio ou arquivo">${ic("clipe")}<span>Anexar</span></button>
      <button type="button" data-t="comentar" aria-label="Comentar">${ic("balao")}<span>Comentar</span></button>
      <button type="button" data-t="tarefa" aria-label="Tarefa">${ic("tarefa")}<span>Tarefa</span></button>
      <button type="button" data-t="lista" aria-label="Lista">${ic("lista")}<span>Lista</span></button>
      <button type="button" data-t="titulo" aria-label="Título">${ic("titulo")}<span>Título</span></button>
      <button type="button" data-t="negrito" aria-label="Negrito">${ic("negrito")}<span>Negrito</span></button>
      <button type="button" data-t="organizar" aria-label="Organizar o texto">${ic("estrela")}<span>Organizar</span></button>
      <button type="button" data-t="corrigir" aria-label="Corrigir texto">${ic("varinha")}<span>Corrigir</span></button>
      <button type="button" data-t="modelo" aria-label="Modelos">${ic("modelo")}<span>Modelos</span></button>
      <button type="button" data-t="data" aria-label="Data e hora de agora">${ic("data")}<span>Data</span></button>
      <button type="button" data-t="divisor" aria-label="Divisor">${ic("divisor")}<span>Divisor</span></button>
    </div>`;
  document.body.appendChild(ed);
  document.documentElement.classList.add("nt-travado");
  const tit = ed.querySelector("#edTitulo"), tx = ed.querySelector("#edTexto"), ver = ed.querySelector("#edVer");
  const status = (s) => { const el = ed.querySelector("#ntStatus"); if (el) el.textContent = s; };
  const crescer = () => { tx.style.height = "auto"; tx.style.height = Math.max(tx.scrollHeight, n.anexos?.length ? 64 : 220) + "px"; };
  const temAlgo = () => tit.value.trim() || tx.value.trim() || n.anexos?.length || n.comentarios?.length;
  const pintarMeta = () => {
    const pz = infoPrazo(n.prazo);
    const bp = ed.querySelector("#edPrazo"); bp.className = `nt-meta${pz ? " tem " + pz.cls : ""}`; bp.querySelector("span").textContent = pz ? pz.tx : "Prazo";
    ed.querySelector("#edPasta span").textContent = n.pasta || "Sem pasta";
    const sug = n.prazo ? "" : prazoNoTexto(`${tit.value}\n${tx.value}`);
    const bs = ed.querySelector("#edSug"); bs.hidden = !sug || naLixeira; if (sug) { bs.dataset.p = sug; bs.querySelector("span").textContent = "Prazo: " + infoPrazo(sug).tx; }
    const tf = tarefas(tx.value), palavras = tx.value.trim() ? tx.value.trim().split(/\s+/).length : 0;
    ed.querySelector("#edInfo").textContent = [palavras ? `${palavras} ${palavras === 1 ? "palavra" : "palavras"}` : "", tf.total ? `${tf.feitas} de ${tf.total} tarefas feitas` : "", existe ? `editada ${haQuanto(n.em)}` : ""].filter(Boolean).join(" · ");
    ed.querySelectorAll(".nt-ed-modo button").forEach((b) => b.classList.toggle("on", (b.dataset.m === "ver") === verModo));
  };
  const pintarVer = () => {
    tx.hidden = verModo; ver.hidden = !verModo;
    if (verModo) { ver.innerHTML = desenharTexto(tx.value) || '<p class="nt-ed-vazio">Nada escrito ainda.</p>'; }
    else crescer();
    pintarMeta();
  };
  // Anexos
  const cxA = ed.querySelector("#edAnexos"), cxC = ed.querySelector("#edComent");
  const pintarAnexos = () => {
    const l = n.anexos || []; cxA.hidden = !l.length; if (!verModo) crescer();
    // O que não mudou fica como está: refazer pararia um áudio tocando.
    const antes = new Map([...cxA.querySelectorAll("[data-anexo]")].map((e) => [e.dataset.anexo + e._ver, e]));
    cxA.replaceChildren(...[...l].sort((a, b) => (b.tipo === "imagem") - (a.tipo === "imagem")).map((a) => {
      const v = `${!!a.pend}|${a.erro || ""}|${a.url || ""}`, ja = antes.get(a.id + v); if (ja) return ja;
      const e = blocoAnexo(a, naLixeira ? null : async () => {
        if (!a.erro && !(await confirmarHF({ titulo: a.tipo === "imagem" ? "Tirar esta foto?" : a.tipo === "audio" ? "Tirar este áudio?" : "Tirar este arquivo?", texto: "Ele sai da nota e é apagado da sua conta. Não dá para desfazer.", ok: "Tirar", icone: "lixo" }))) return;
        n.anexos = (n.anexos || []).filter((x) => x.id !== a.id); pintarAnexos(); gravar(true); soltarAnexos([a]);
      });
      e._ver = v; return e;
    }));
  };
  const anexar = async (tipo) => {
    const vagas = MAX_ANEXOS - (n.anexos?.length || 0);
    if (vagas <= 0) { toast(`Cada nota guarda até ${MAX_ANEXOS} anexos.`); return; }
    const l = await escolherArquivos(tipo); if (!l.length || fechada) return;
    if (l.length > vagas) toast(`Entraram ${vagas}: cada nota guarda até ${MAX_ANEXOS} anexos.`);
    for (const { arq, dur } of l.slice(0, vagas)) {
      try { n.anexos = [...(n.anexos || []), await prepararAnexo(eu?.uid || uidPai, n.id, arq, { dur })]; pintarAnexos(); gravar(true); }
      catch (e) { toast(e.message); }
    }
    cxA.lastElementChild?.scrollIntoView({ block: "nearest" });
    subirOsAnexos();
  };
  // Comentários: observações com data, separadas do texto da nota
  const horaCom = (t) => { const d = new Date(t); return `${iso(d) === hojeIso() ? "Hoje" : `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}${d.getFullYear() !== new Date().getFullYear() ? "/" + d.getFullYear() : ""}`} às ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
  let comAberto = false;
  const pintarComentarios = () => {
    const l = n.comentarios || []; cxC.hidden = !l.length && !comAberto;
    const rasc = cxC.querySelector("textarea")?.value || "", foco = document.activeElement === cxC.querySelector("textarea");
    cxC.innerHTML = `<h4>Comentários</h4>${l.map((c) => `<article data-c="${esc(c.id)}"><p>${inline(c.t).replace(/\n/g, "<br>")}</p><small>${esc(horaCom(c.em))}${c.ed ? " · editado" : ""}</small>${naLixeira ? "" : `<button type="button" class="nt-ib" aria-label="Opções do comentário">${ic("menu")}</button>`}</article>`).join("")}
      ${naLixeira ? "" : `<form><textarea rows="1" maxlength="1000" placeholder="Escreva um comentário…" aria-label="Escreva um comentário"></textarea><button type="submit" aria-label="Comentar">${ic("ok")}</button></form>`}`;
    const t = cxC.querySelector("textarea"); if (!t) return;
    const cresce = () => { t.style.height = "auto"; if (t.scrollHeight) t.style.height = Math.min(t.scrollHeight, 140) + "px"; cxC.querySelector("[type=submit]").disabled = !t.value.trim(); };
    t.value = rasc; t.addEventListener("input", cresce); cresce(); if (foco) t.focus();
    cxC.querySelector("form").addEventListener("submit", (e) => {
      e.preventDefault(); const v = t.value.trim(); if (!v) return;
      if ((n.comentarios || []).length >= MAX_COMENT) { toast(`Cada nota guarda até ${MAX_COMENT} comentários.`); return; }
      n.comentarios = [...(n.comentarios || []), { id: novoIdAnexo(), t: v.slice(0, 1000), em: agora() }]; t.value = ""; gravar(true); pintarComentarios(); cxC.querySelector("textarea").focus();
    });
    cxC.querySelectorAll("article button").forEach((b) => b.addEventListener("click", async () => {
      const id = b.closest("article").dataset.c, c = n.comentarios.find((x) => x.id === id); if (!c) return;
      const k = await folha("Comentário", [["editar", "Editar", "titulo"], ["copiar", "Copiar", "copiar"], ["apagar", "Apagar", "lixo", "", "perigo"]]);
      if (k === "copiar") { try { await navigator.clipboard.writeText(c.t); toast("Comentário copiado."); } catch { toast("Não foi possível copiar."); } }
      else if (k === "editar") { const v = await perguntarTexto("Editar comentário", c.t, { max: 1000, linhas: 4 }); if (!v || v === c.t) return; n.comentarios = n.comentarios.map((x) => (x.id === id ? { ...x, t: v, ed: true } : x)); gravar(true); pintarComentarios(); }
      else if (k === "apagar") { const antes = n.comentarios; n.comentarios = antes.filter((x) => x.id !== id); gravar(true); pintarComentarios(); avisoDesfazer("Comentário apagado.", () => { if (fechada) return; n.comentarios = antes; gravar(true); pintarComentarios(); }); }
    }));
  };
  editorAberto.id = n.id;
  editorAberto.mudou = (trocar) => { n.anexos = trocar(n.anexos); salvo = existe ? retrato() : ""; pintarAnexos(); };
  const retrato = () => JSON.stringify([tit.value, tx.value, n.cor, n.pasta, !!n.fixada, !!n.arquivada, n.prazo, n.lixeira || 0, n.anexos || [], n.comentarios || []]);
  let salvo = existe ? retrato() : "";
  const gravar = (agoraMesmo = false) => {
    clearTimeout(tSalvar);
    const fazer = () => {
      if (!temAlgo() && !existe) return;
      // Nada mudou: só abrir e fechar não põe a nota no topo como "editada agora" (nem passa por cima da versão de outro aparelho).
      if (existe && retrato() === salvo) { status("Salva"); return; }
      salvo = retrato();
      n.titulo = tit.value.slice(0, 120); n.texto = tx.value.slice(0, MAX_TEXTO);
      salvar(n, { silencioso: true }); existe = true; status("Salva"); pintarMeta();
    };
    if (agoraMesmo) fazer(); else { status("Salvando..."); tSalvar = setTimeout(fazer, 450); }
  };
  // Desfazer e refazer: um passo por pausa na digitação ou por ferramenta usada (o desfazer do celular não conhece as ferramentas).
  const passos = [{ t: tit.value, x: tx.value, c: tx.value.length }]; let passo = 0, tPasso = 0;
  const pintarPassos = () => { const d = ed.querySelector("#edDesfazer"), r = ed.querySelector("#edRefazer"); if (d) { d.disabled = passo === 0 && !tPasso; r.disabled = passo >= passos.length - 1; } };
  const marcarPasso = () => {
    clearTimeout(tPasso); tPasso = 0;
    if (passos[passo].t !== tit.value || passos[passo].x !== tx.value) { passos.splice(passo + 1); passos.push({ t: tit.value, x: tx.value, c: tx.selectionEnd }); if (passos.length > 120) passos.shift(); passo = passos.length - 1; }
    pintarPassos();
  };
  const irPasso = (d) => {
    marcarPasso(); const novo = passo + d; if (!passos[novo]) return;
    passo = novo; const p = passos[passo]; tit.value = p.t; tx.value = p.x; try { tx.setSelectionRange(p.c, p.c); } catch {}
    crescer(); gravar(); if (verModo) pintarVer(); else pintarMeta(); pintarPassos();
  };
  ed.querySelector("#edDesfazer")?.addEventListener("click", () => irPasso(-1)); ed.querySelector("#edRefazer")?.addEventListener("click", () => irPasso(1));
  let versaoFeita = !existe; const original = { ...n };
  const mudou = () => {
    if (naLixeira) return;
    if (!versaoFeita) { versaoFeita = true; guardarVersao(original); }
    crescer(); gravar(); pintarMeta(); clearTimeout(tPasso); tPasso = setTimeout(marcarPasso, 500); pintarPassos();
  };
  // Uma ferramenta que troca o texto todo: antes e depois viram passos separados.
  const trocarTexto = (novo) => { marcarPasso(); tx.value = novo; mudou(); marcarPasso(); if (verModo) pintarVer(); };
  tit.addEventListener("input", mudou); tx.addEventListener("input", mudou);
  tit.addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); tx.focus(); } });
  // Enter continua a lista: "[ ] " / "• " / "- " / "1. "
  tx.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" || e.shiftKey || e.isComposing) return;
    const ini = tx.selectionStart, antes = tx.value.slice(0, ini), linha = antes.slice(antes.lastIndexOf("\n") + 1);
    const m = linha.match(/^(\s*)(\[[ xX]\]\s|[•\-*]\s|(\d+)[.)]\s)/);
    if (!m) return;
    e.preventDefault();
    if (!linha.slice(m[0].length).trim()) { // linha vazia da lista: sai da lista
      tx.setRangeText("", ini - linha.length, ini, "end");
    } else {
      let pref = m[2]; if (/^\[/.test(pref)) pref = "[ ] "; if (m[3]) pref = `${+m[3] + 1}. `;
      tx.setRangeText("\n" + m[1] + pref, ini, tx.selectionEnd, "end");
    }
    mudou();
  });
  ver.addEventListener("click", (e) => {
    const chk = e.target.closest("input[data-linha]"); if (!chk || naLixeira) return;
    trocarTexto(alternarTarefa(tx.value, +chk.dataset.linha)); gravar(true);
  });
  ed.querySelectorAll(".nt-ed-modo button").forEach((b) => b.addEventListener("click", () => { verModo = b.dataset.m === "ver"; pintarVer(); }));
  // Ferramentas
  const linhaAtual = () => { const ini = tx.selectionStart; const a = tx.value.lastIndexOf("\n", ini - 1) + 1; let f = tx.value.indexOf("\n", ini); if (f < 0) f = tx.value.length; return [a, f]; };
  const prefixar = (pref, re) => {
    if (verModo) { verModo = false; pintarVer(); }
    const [a, f] = linhaAtual(); const l = tx.value.slice(a, f);
    const nova = re.test(l) ? l.replace(re, "") : pref + l.replace(/^(\[[ xX]\]\s?|[•\-*]\s+|#+\s*)/, "");
    tx.setRangeText(nova, a, f, "end"); tx.focus(); mudou();
  };
  ed.querySelector(".nt-ed-barra").addEventListener("pointerdown", (e) => { if (e.target.closest("button") && document.activeElement === tx) e.preventDefault(); }); // não fecha o teclado
  ed.querySelectorAll("[data-t]").forEach((b) => b.addEventListener("click", async () => {
    const t = b.dataset.t;
    if (t === "anexar") { const k = await folha("Anexar", OPCOES_ANEXO); if (k) anexar(k); return; }
    if (t === "comentar") { comAberto = true; pintarComentarios(); const c = cxC.querySelector("textarea"); c?.focus(); cxC.scrollIntoView({ block: "end" }); return; }
    if (t === "tarefa") prefixar("[ ] ", /^\[[ xX]\]\s?/);
    else if (t === "lista") prefixar("• ", /^[•\-*]\s+/);
    else if (t === "titulo") prefixar("# ", /^#+\s*/);
    else if (t === "divisor") { if (verModo) { verModo = false; pintarVer(); } const [, f] = linhaAtual(); tx.setRangeText("\n---\n", f, f, "end"); tx.focus(); mudou(); }
    else if (t === "data") { if (verModo) { verModo = false; pintarVer(); } const d = new Date(); tx.setRangeText(`${d.toLocaleDateString("pt-BR")} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")} `, tx.selectionStart, tx.selectionEnd, "end"); tx.focus(); mudou(); }
    else if (t === "negrito") {
      if (verModo) { verModo = false; pintarVer(); }
      const a = tx.selectionStart, f = tx.selectionEnd, sel = tx.value.slice(a, f);
      if (sel) tx.setRangeText(`**${sel}**`, a, f, "end"); else { tx.setRangeText("****", a, f, "end"); tx.selectionStart = tx.selectionEnd = a + 2; }
      tx.focus(); mudou();
    } else if (t === "corrigir") {
      if (!tx.value.trim()) { toast("Escreva alguma coisa primeiro."); return; }
      const { revisarTexto } = await import("./corretor-tela.js?v=15");
      const novo = await revisarTexto(tx.value, { modo: "pub", titulo: "Corrigir a nota" });
      if (novo !== null && novo !== tx.value) { trocarTexto(novo); toast("Texto corrigido."); }
    } else if (t === "organizar") {
      if (!tx.value.trim()) { toast("Escreva alguma coisa primeiro."); return; }
      const a = tx.selectionStart, f = tx.selectionEnd, soParte = !verModo && f > a, tf2 = tarefas(tx.value);
      const k = await folha("Organizar", [["tarefas", "Transformar em tarefas", "tarefa", "Cada linha ganha uma caixinha"], ["topicos", "Transformar em tópicos", "lista"], ["numeros", "Numerar as linhas", "numeros"], ["az", "Ordem alfabética", "ordenar", "Dentro de cada parte da nota"], ["repetidas", "Tirar linhas repetidas", "copiar"],
        tf2.feitas ? ["fim", "Concluídas para o fim", "ok"] : null, tf2.feitas ? ["desmarcar", "Desmarcar todas", "restaurar", "Para usar a lista de novo"] : null, tf2.feitas ? ["limpar", "Tirar as concluídas", "lixo"] : null], { sub: soParte ? "Só no trecho selecionado" : "" });
      if (!k) return;
      const fazer = k === "fim" ? concluidasNoFim : k === "limpar" ? semConcluidas : ORGANIZAR[k];
      // Trecho selecionado: aumenta até pegar as linhas inteiras
      const ini = soParte ? tx.value.lastIndexOf("\n", a - 1) + 1 : 0, fimL = soParte ? tx.value.indexOf("\n", f) : -1, ate = fimL < 0 ? tx.value.length : fimL;
      const novo = tx.value.slice(0, ini) + fazer(tx.value.slice(ini, ate)) + tx.value.slice(ate);
      if (novo === tx.value) { toast("Já está organizado assim."); return; }
      trocarTexto(novo.slice(0, MAX_TEXTO)); avisoDesfazer("Texto organizado.", () => irPasso(-1));
    } else if (t === "modelo") {
      const k = await folha("Usar um modelo", MODELOS.map(([k, nome, desc]) => [k, nome, "modelo", desc]), { sub: "Entra no fim da nota" });
      const md2 = MODELOS.find(([x]) => x === k); if (!md2) return;
      marcarPasso();
      if (!tit.value.trim()) tit.value = preencher(md2[3]);
      tx.value = (tx.value.trim() ? tx.value.replace(/\s+$/, "") + "\n\n" : "") + preencher(md2[4]);
      if (verModo) { verModo = false; } mudou(); pintarVer();
    }
  }));
  // Topo e metadados
  ed.querySelector("#edPin").addEventListener("click", (e) => { n.fixada = !n.fixada; e.currentTarget.classList.toggle("on", n.fixada); e.currentTarget.setAttribute("aria-pressed", n.fixada); if (temAlgo()) gravar(true); toast(n.fixada ? "Nota fixada no topo." : "Nota desafixada."); });
  ed.querySelector("#edPasta").addEventListener("click", async () => { const p = await escolherPasta(n.pasta); if (p === null) return; n.pasta = p; pintarMeta(); if (temAlgo()) gravar(true); });
  ed.querySelector("#edPrazo").addEventListener("click", async () => {
    const h = deIso(hojeIso()); const mais = (d) => { const x = new Date(h); x.setDate(x.getDate() + d); return iso(x); };
    const sex = (5 - h.getDay() + 7) % 7 || 7;
    const k = await folha("Prazo", [["hoje", "Hoje", "data", infoPrazo(mais(0)).tx], ["amanha", "Amanhã", "data", infoPrazo(mais(1)).tx], ["sexta", "Sexta-feira", "data", infoPrazo(mais(sex)).tx], ["semana", "Daqui a uma semana", "data", infoPrazo(mais(7)).tx], ["escolher", "Escolher a data", "data"], n.prazo ? ["tirar", "Tirar o prazo", "fechar"] : null]);
    if (k === null) return;
    if (k === "escolher") {
      const inp = document.createElement("input"); inp.type = "date"; inp.value = n.prazo || hojeIso(); inp.className = "nt-data-oculta"; ed.appendChild(inp);
      inp.addEventListener("change", () => { if (inp.value) { n.prazo = inp.value; pintarMeta(); if (temAlgo()) gravar(true); } inp.remove(); });
      try { inp.showPicker ? inp.showPicker() : inp.click(); } catch { inp.click(); }
      return;
    }
    n.prazo = { hoje: mais(0), amanha: mais(1), sexta: mais(sex), semana: mais(7), tirar: "" }[k] ?? n.prazo;
    pintarMeta(); if (temAlgo()) gravar(true);
  });
  ed.querySelector("#edSug").addEventListener("click", (e) => { n.prazo = e.currentTarget.dataset.p; pintarMeta(); if (temAlgo()) gravar(true); toast("Prazo definido: " + infoPrazo(n.prazo).tx); });
  ed.querySelector("#edRestaurar")?.addEventListener("click", () => { n.lixeira = 0; salvar(n); fechar(); toast("Nota restaurada."); });
  ed.querySelector("#edMais").addEventListener("click", async () => {
    const tf = tarefas(tx.value);
    const k = await folha("Opções da nota", naLixeira ? [["restaurar", "Restaurar", "restaurar"], ["apagar", "Apagar de vez", "lixo", "Não dá para desfazer", "perigo"]] : [
      ["cor", "Cor da nota", "cor", CORES.find(([c]) => c === (n.cor || ""))?.[1] || ""], lerVersoes(n.id).length ? ["versoes", "Versões anteriores", "relogio", "Como a nota estava antes de você mudar"] : null,
      ["duplicar", "Duplicar", "duplicar"], ["copiar", "Copiar o texto", "copiar"], ["compartilhar", "Compartilhar", "enviar"], ["baixar", "Baixar como arquivo (.txt)", "baixar"],
      [n.arquivada ? "desarquivar" : "arquivar", n.arquivada ? "Tirar do arquivo" : "Arquivar", "arquivo"], ["lixeira", "Mover para a lixeira", "lixo", `Fica ${DIAS_LIXEIRA} dias lá`, "perigo"]
    ]);
    if (!k) return;
    const textoTodo = () => `${tit.value.trim() ? tit.value.trim() + "\n\n" : ""}${tx.value}${textoExtras(n)}`;
    if (k === "duplicar") { gravar(true); const c = { ...n, id: novoId(), titulo: (tit.value || tituloDe(n)) + " (cópia)", texto: tx.value, criadoEm: agora(), fixada: false }; salvar(c); fechar(); abrirEditor(c); toast("Nota duplicada."); }
    else if (k === "copiar") { try { await navigator.clipboard.writeText(textoTodo()); toast("Texto copiado."); } catch { toast("Não foi possível copiar."); } }
    else if (k === "compartilhar") { try { if (navigator.share) await navigator.share({ title: tit.value || "Nota", text: textoTodo() }); else { await navigator.clipboard.writeText(textoTodo()); toast("Texto copiado para colar onde quiser."); } } catch {} }
    else if (k === "baixar") baixarTexto(textoTodo(), tituloDe({ ...n, titulo: tit.value, texto: tx.value }));
    else if (k === "cor") { const c = await escolherCor(n.cor || ""); if (c === null) return; n.cor = c; ed.className = `nt-ed${c ? " cor-" + c : ""}`; if (temAlgo()) gravar(true); }
    else if (k === "versoes") {
      const l = lerVersoes(n.id);
      const v = await folha("Versões anteriores", l.map((x, i) => [String(i), new Date(x.em).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }), "relogio", (x.t || x.x).replace(/\s+/g, " ").slice(0, 80)]), { sub: "Guardadas neste aparelho" });
      const x = l[+v]; if (v === null || !x) return;
      guardarVersao({ ...n, titulo: tit.value, texto: tx.value, em: agora() }); marcarPasso(); tit.value = x.t; trocarTexto(x.x);
      avisoDesfazer("Versão de " + haQuanto(x.em) + " de volta.", () => irPasso(-1));
    }
    else if (k === "arquivar" || k === "desarquivar") { n.arquivada = k === "arquivar"; gravar(true); fechar(); toast(n.arquivada ? "Nota arquivada." : "Nota de volta às notas."); }
    else if (k === "lixeira") { gravar(true); if (!existe) { fechar(); return; } n.lixeira = agora(); salvar(n); fechar(); avisoDesfazer("Nota na lixeira.", () => { n.lixeira = 0; salvar(n); }); }
    else if (k === "restaurar") { n.lixeira = 0; salvar(n); fechar(); toast("Nota restaurada."); }
    else if (k === "apagar") { if (!(await confirmarHF({ titulo: "Apagar de vez?", texto: "A nota some deste aparelho e da sua conta. Não dá para desfazer.", ok: "Apagar", icone: "lixo" }))) return; apagarDeVez(n); fechar(); toast("Nota apagada."); }
  });
  function fechar() {
    if (fechada) return; fechada = true; if (editorAberto.id === n.id) { editorAberto.id = ""; editorAberto.mudou = null; }
    if (!naLixeira && (temAlgo() || existe)) gravar(true);
    ed.remove(); document.documentElement.classList.remove("nt-travado"); removeEventListener("keydown", teclas, true);
    pintar();
  }
  ed.querySelector("[data-fechar]").addEventListener("click", fechar);
  const teclas = (e) => {
    if (e.key === "Escape" && !document.querySelector(".nt-folha-fundo, .cr-fundo, .nt-verfoto, .hf-confirma-fundo")) { e.stopPropagation(); fechar(); }
    const ctrl = e.ctrlKey || e.metaKey, tecla = e.key.toLowerCase();
    if (ctrl && tecla === "s") { e.preventDefault(); gravar(true); }
    if (ctrl && (tecla === "z" || tecla === "y") && !naLixeira && !document.querySelector(".cr-fundo")) { e.preventDefault(); irPasso(tecla === "y" || e.shiftKey ? 1 : -1); }
  };
  addEventListener("keydown", teclas, true);
  addEventListener("pagehide", () => { if (!fechada) gravar(true); }, { once: true });
  pintarVer(); pintarAnexos(); pintarComentarios();
  if (anexo) { setTimeout(() => anexar(anexo), 60); return; }
  if (!nota && !md) setTimeout(() => tit.focus(), 80);
  else if (md || lista) setTimeout(() => { tx.focus(); const p = tx.value.indexOf("[ ] ") >= 0 ? tx.value.indexOf("[ ] ") + 4 : tx.value.length; tx.setSelectionRange(p, p); }, 80);
}

// Na visão Tarefas, o que se escreve vai direto para a nota "Minhas tarefas" (uma tarefa por linha).
function novaTarefa(texto) {
  let mt = notas.find((x) => !x.lixeira && !x.arquivada && x.titulo === "Minhas tarefas");
  const novas = texto.split("\n").filter((l) => l.trim()).map((l) => (RE_TAREFA.test(l) ? l : "[ ] " + l.trim())).join("\n");
  if (!mt || (mt.texto.length + novas.length > MAX_TEXTO - 10)) mt = { id: novoId(), titulo: "Minhas tarefas", texto: "", cor: "", pasta: "", fixada: false, arquivada: false, lixeira: 0, prazo: "", criadoEm: agora() };
  mt.texto = novas + (mt.texto ? "\n" + mt.texto : ""); salvar(mt);
}

function avisoDesfazer(texto, desfazer) {
  if (window.__hfTelaApp?.cobre()) { window.__hfTelaApp.aviso(texto, desfazer, "Desfazer"); return; }
  document.querySelectorAll(".nt-snack").forEach((x) => x.remove());
  const s = document.createElement("div"); s.className = "nt-snack"; s.setAttribute("role", "status");
  s.innerHTML = `<span>${esc(texto)}</span><button type="button">Desfazer</button>`;
  s.querySelector("button").addEventListener("click", () => { desfazer(); s.remove(); });
  document.body.appendChild(s); setTimeout(() => s.remove(), 6000);
}

// ---------- Início ----------
(async () => {
  const mostrar = () => { lerLocal(); limparLixeira(); pintar(); };
  if (uidPai) { mostrar(); ligarPagina(); }
  try { await iniciarRede(); }
  catch (e) {
    // Sem internet a conta já é conhecida (login guardado no aparelho): as notas abrem do aparelho do mesmo jeito.
    if (!eu?.uid) { if (!uidPai) $("ntGrade").innerHTML = `<p class="nt-vazio">${esc(navigator.onLine === false ? "Sem internet. Abra as Notas uma vez com internet neste aparelho." : (e.message || "Entre na sua conta."))}</p>`; return; }
  }
  if (!uidPai) { mostrar(); ligarPagina(); }
  else if (eu.uid !== uidPai) { notas = []; pastas = [...PASTAS_PADRAO]; apagadas = []; mostrar(); }
  // Sem internet tudo funciona no aparelho; quando a conexão volta, junta com a cópia da conta e envia o que mudou.
  addEventListener("online", () => sincronizar());
  if (navigator.onLine !== false) await sincronizar();
})();
// Veio do "Compartilhar" de outro app: vira uma nota nova, aberta para a pessoa ver e completar.
async function receberCompartilhado(id) {
  const r = await receberNaPagina(id, toast); if (!r) return;
  for (let i = 0; i < 100 && !(eu?.uid || uidPai); i++) await new Promise((ok) => setTimeout(ok, 100));
  const uid = eu?.uid || uidPai; if (!uid) { toast("Entre na sua conta."); return; }
  const n = { id: novoId(), titulo: "", texto: String(r.texto || "").slice(0, MAX_TEXTO), cor: "", pasta: "", fixada: false, arquivada: false, lixeira: 0, prazo: "", criadoEm: agora(), anexos: [] };
  const motivos = new Set();
  for (const arq of r.arquivos) try { n.anexos.push(await prepararAnexo(uid, n.id, arq)); } catch (e) { motivos.add(e.message); }
  if (motivos.size) toast([...motivos][0]);
  if (!n.texto.trim() && !n.anexos.length) return;
  salvar(n); abrirEditor(n); subirOsAnexos();
}
// ---------- Escrever rápido (a barra de baixo) ----------
// Digita e envia: a nota já está salva e o campo fica pronto para a próxima. Nas Tarefas vira tarefa; na Agenda, vale para o dia escolhido.
function ligarEscrita() {
  const f = $("ntComp"), t = $("ntRapida"), env = $("ntRapidaEnviar"), rasc = () => chave() + "-rascunho";
  const nova = () => ({ id: novoId(), titulo: "", texto: "", cor: "", pasta: filtro.startsWith("p:") ? filtro.slice(2) : "", fixada: false, arquivada: false, lixeira: 0, prazo: visao === "agenda" ? diaSel || hojeIso() : "", criadoEm: agora() });
  const ajustar = () => {
    const tem = !!t.value.trim(); f.classList.toggle("tem", tem); env.setAttribute("aria-label", tem ? "Salvar" : "Gravar um áudio");
    t.style.height = "auto"; t.style.height = Math.min(150, t.scrollHeight) + "px";
    try { if (t.value) localStorage.setItem(rasc(), t.value); else localStorage.removeItem(rasc()); } catch {}
  };
  const enviar = () => {
    const x = t.value.trim(); if (!x) return;
    if (visao === "tarefas") novaTarefa(x); else { if (["lixeira", "arquivo", "fixadas"].includes(filtro)) filtro = "todas"; salvar({ ...nova(), texto: x }); }
    t.value = ""; ajustar(); if (visao !== "agenda") scrollTo({ top: 0 });
  };
  // Com a tela desenhada pelo app, o campo de lá é só o desenho: o toque traz este por cima dela, já com o teclado.
  const parar = () => { if (!f.classList.contains("digitando")) return; f.classList.remove("digitando"); t.blur(); tela?.mudou(); };
  t.addEventListener("click", () => { if (!window.__hfTelaApp?.cobre()) return; f.classList.add("digitando"); t.focus(); });
  t._hfGesto = true; env._hfGesto = true;
  f.addEventListener("focusout", (e) => { if (!f.contains(e.relatedTarget)) setTimeout(() => { if (!f.contains(document.activeElement)) parar(); }, 60); });
  f.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); if (f.classList.contains("digitando")) parar(); else t.blur(); } });
  let alto = innerHeight; addEventListener("resize", () => { if (innerHeight - alto > 120) parar(); alto = innerHeight; }); // o teclado fechou
  document.addEventListener("pointerdown", (e) => { if (!f.contains(e.target)) parar(); });
  t.addEventListener("input", ajustar);
  t.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey && !e.isComposing && (e.ctrlKey || e.metaKey || matchMedia("(hover: hover) and (pointer: fine)").matches)) { e.preventDefault(); enviar(); } });
  env.addEventListener("pointerdown", (e) => { if (f.classList.contains("tem")) e.preventDefault(); }); // o teclado continua aberto
  env.addEventListener("click", () => { if (t.value.trim()) enviar(); else abrirEditor(null, { anexo: "audio" }); });
  f.addEventListener("submit", (e) => { e.preventDefault(); enviar(); });
  $("ntNova").addEventListener("click", async () => {
    parar(); const prazo = visao === "agenda" ? diaSel || hojeIso() : "";
    const k = await folha("Adicionar", [["nota", "Nota completa", "nota"], ["lista", "Lista de tarefas", "tarefa"], ["foto", "Foto da galeria", "foto"], ["camera", "Tirar foto", "camera"], ["arquivo", "Arquivo", "clipe"], ["modelo", "Usar um modelo", "modelo"]]);
    if (k === "modelo") { const m = await folha("Modelos", MODELOS.map(([x, nome]) => [x, nome, IC_MODELO[x]])); if (m) abrirEditor(null, { modelo: m, prazo }); }
    else if (k === "lista") abrirEditor(null, { lista: true, prazo }); else if (k === "nota") abrirEditor(null, { prazo }); else if (k) abrirEditor(null, { anexo: k, prazo });
  });
  try { t.value = localStorage.getItem(rasc()) || ""; } catch {} ajustar();
}
function ligarPagina() {
  ligarQuadro(); ligarDeslizarFlash();
  ligarEscrita();
  const cx = $("ntProcurar"), procurar = (sim) => { cx.hidden = !sim; document.body.classList.toggle("nt-procurando", sim); if (sim) { if (visao === "agenda") irVisao("notas"); $("ntBusca").focus(); } else if (busca || $("ntBusca").value) { busca = ""; $("ntBusca").value = ""; pintar(); } tela?.mudou(); };
  $("ntLupa").addEventListener("click", () => procurar(true));
  cx.querySelector("[data-fechar]").addEventListener("click", () => procurar(false));
  cx.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.preventDefault(); procurar(false); } });
  if (document.documentElement.classList.contains("embutido")) $("ntCab").querySelector("[data-voltar]").addEventListener("click", (e) => { e.preventDefault(); e.stopImmediatePropagation(); try { window.parent.__hfFecharNotas?.(); } catch {} }, true);
  // Desenhada pelo app (27/12/2026, pedido do dono): o topo, as visões e as notas. O editor e a pesquisa, onde se escreve, são da página.
  tela = ligarTelaNativa({
    nome: "notas", topo: () => (selecionando && $("ntSel")) || $("ntCab"), pronta: () => cx.hidden && !!$("ntGrade").children.length, atualizar: () => sincronizar(), some: false,
    blocos: () => { const g = $("ntGrade"), l = [...document.querySelectorAll("#ntPagina > :not(#ntGrade)")]; for (const x of g.children) { if (x.matches(".nt-colunas") && visual === "lista") l.push(...x.children); else l.push(x); } return l; },
    flut: () => [$("ntComp")]
  });
  window.__hfTelaPronta = true;
  let tBusca = 0;
  $("ntBusca").addEventListener("input", (e) => { clearTimeout(tBusca); tBusca = setTimeout(() => { busca = e.target.value; pintar(); }, 120); });
  document.querySelectorAll(".nt-visoes [data-visao]").forEach((b) => b.addEventListener("click", () => irVisao(b.dataset.visao)));
  $("ntMenu").addEventListener("click", async () => {
    const conta = (f) => { const q = notas.filter(f).length; return q ? String(q) : ""; };
    const k = await folha("Notas", [["selecionar", "Selecionar várias", "tarefa"], ["visual", visual === "lista" ? "Ver em grade" : "Ver em lista", visual === "lista" ? "grade" : "lista"], ["ordem", "Ordenar", "ordenar", ORDENS.find(([x]) => x === ordem)?.[1]], ["pastas", "Pastas", "pasta"],
      ["arquivo", "Arquivo", "arquivo", conta((n) => n.arquivada && !n.lixeira)], ["lixeira", "Lixeira", "lixo", conta((n) => n.lixeira)], ["baixar", "Baixar todas (.txt)", "baixar"]]);
    if (k === "selecionar") { visao = "notas"; selecionando = true; pintar(); }
    else if (k === "visual") { visual = visual === "lista" ? "grade" : "lista"; visao = "notas"; gravarLocal(); pintar(); }
    else if (k === "ordem") { const o = await folha("Ordenar por", ORDENS.map(([x, nome]) => [x, nome, "ordenar", "", ordem === x ? "on" : ""])); if (o) { ordem = o; visao = "notas"; gravarLocal(); pintar(); } }
    else if (k === "pastas") mexerPastas();
    else if (k === "arquivo" || k === "lixeira") { visao = "notas"; filtro = k; pintar(); scrollTo({ top: 0 }); }
    else if (k === "baixar") baixarTudo();
  });
  const p = new URLSearchParams(location.search);
  if (["tarefas", "agenda"].includes(p.get("ver"))) irVisao(p.get("ver"));
  const rec = p.has("recebido") ? pegarDaUrl() : "";
  if (rec) receberCompartilhado(rec);
  else if (p.get("nova") !== null) abrirEditor(null, { modelo: p.get("modelo") || "" });
  else if (p.get("id")) { const n = notas.find((x) => x.id === p.get("id")); if (n) abrirEditor(n); }
  // Outra aba mudou as notas: lê de novo
  // Virou o dia com a página aberta: "Hoje" e "Atrasadas" mudam.
  let dia = hojeIso(); document.addEventListener("visibilitychange", () => { if (!document.hidden && dia !== hojeIso()) { dia = hojeIso(); if (!document.querySelector(".nt-ed")) pintar(); } });
  addEventListener("storage", (e) => {
    if (e.key !== chave()) return;
    if (!document.querySelector(".nt-ed")) { lerLocal(); pintar(); subirOsAnexos(); return; }
    // Com uma nota aberta: só junta as que nasceram fora ("Guardar nas Notas" das Mensagens); senão a próxima gravação daqui as apagava.
    try { const g = JSON.parse(e.newValue || "null"); for (const x of g?.notas || []) if (!notas.some((n) => n.id === x.id) && !apagadas.includes(x.id)) { notas.unshift(x); enviarDepois(x); } } catch {}
  });
}
