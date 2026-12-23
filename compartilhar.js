// =====================================================
// Compartilhar (compartilhar.html?id=...): a pessoa veio de outro app (Galeria, navegador, YouTube...) pelo "Compartilhar" do
// Android e escolhe onde colocar: uma conversa, o Diário ou o Flash. Só mostra e encaminha; quem recebe é a página
// escolhida (?recebido=ID, recebido.js), com tudo pronto para a pessoa conferir e enviar.
// =====================================================
import { infoRecebido, apagarRecebido, idRecebido, resumoRecebido } from "./recebido.js?v=3";
import { cartaoOp, grupoOps } from "./cartoes-op.js?v=2";
import { lerLista } from "./cache-msgs.js?v=6";
import { arquivadaPara } from "./mensagens-novas.js?v=4";

const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; };
const corpo = document.getElementById("cpCorpo");
const id = idRecebido(new URLSearchParams(location.search).get("id"));
const ms = (t) => t?.toMillis?.() || 0;
const MB = 1024 * 1024, MAX_CHAT = 200 * MB;
const FOTO = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="3"/><path d="M4 16l4.5-4.5 4 4 2.5-2.5 5 5"/></svg>';
const DOC = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="M6.5 3.500h7.500l4.500 4.500V19a1.500 1.500 0 0 1-1.500 1.500H6.500A1.500 1.500 0 0 1 5 19V5a1.500 1.500 0 0 1 1.500-1.500z"/><path d="M14 3.500V8h4.500M8.500 12.500h7M8.500 16h5"/></svg>';
const PLAY = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>';

let indo = false;
// A escolha toma o lugar desta página: o "voltar" não passa por aqui de novo.
const ir = (url) => { if (indo) return; indo = true; location.replace(url); };
document.getElementById("cpFechar").addEventListener("click", () => {
  if (indo) return;
  apagarRecebido(id);
  if (history.length > 1) history.back(); else ir("index.html");
});

function vazio(titulo, texto) {
  const v = el("div", "cp-vazio"), a = el("a", null, "Ir para o Início");
  a.href = "index.html";
  v.append(el("strong", null, titulo), texto, document.createElement("br"), a);
  corpo.replaceChildren(v);
}

// Conversas recentes: a última lista guardada no aparelho pelo Mensagens (nenhuma leitura no servidor).
class Hora { constructor(s, n) { this.t = s * 1000 + n / 1e6; } toMillis() { return this.t; } } // o que a lista guardada precisa do Firebase
function recentes(uid) {
  const g = lerLista("msgs", uid, Hora);
  const fora = new Set([...(g?.restritos || []), ...(g?.meus || []), ...(g?.deles || [])]);
  return (g?.itens || []).filter((c) => c?.id && c.nome && c.outroId !== uid && !c.pedido && !fora.has(c.outroId)
    && !arquivadaPara(c.dados, uid) && !(ms(c.dados?.ocultaPara?.[uid]) && ms(c.dados?.atualizadoEm) <= ms(c.dados.ocultaPara[uid]))).slice(0, 10);
}
function pessoa(c, aoTocar) {
  const b = el("button", "cp-pessoa"); b.type = "button"; b.setAttribute("aria-label", `Enviar para ${c.nome}`);
  const f = el("span", "cp-foto");
  if (/^https:\/\/[^"\\\s]+$/.test(c.foto || "")) f.style.backgroundImage = `url("${c.foto}")`; else f.textContent = [...c.nome.trim()][0]?.toUpperCase() || "?";
  b.append(f, el("span", null, c.nome.trim().split(/\s+/)[0]));
  b.addEventListener("click", aoTocar);
  return b;
}

async function abrir(uid) {
  const r = id ? await infoRecebido(id) : null;
  if (!r || (!r.itens.length && !r.texto)) {
    vazio("Nada para compartilhar", "Abra a foto, o arquivo ou o link no outro aplicativo, toque em Compartilhar e escolha Help Floripa.");
    return;
  }
  const videos = r.itens.filter((x) => String(x.mime).startsWith("video/")), fotos = r.itens.filter((x) => String(x.mime).startsWith("image/")).length, docs = r.itens.length - videos.length - fotos;
  corpo.replaceChildren();
  if (r.itens.length) {
    const faixa = el("div", "cp-previa"); faixa.setAttribute("role", "img"); faixa.setAttribute("aria-label", resumoRecebido(r.itens));
    r.itens.forEach((x) => {
      const video = String(x.mime).startsWith("video/"), tem = /^data:image\/jpeg;base64,[\w+/=]+$/.test(x.mini || "");
      const m = el("div", "cp-mini" + (video ? " video" : "") + (tem ? " tem" : ""));
      if (tem) m.style.backgroundImage = `url("${x.mini}")`;
      if (video || !tem) m.innerHTML = video ? PLAY : String(x.mime).startsWith("image/") ? FOTO : DOC;
      if (!video && !String(x.mime).startsWith("image/")) { m.classList.add("doc"); m.appendChild(el("span", null, String(x.nome || "Arquivo").replace(/[\p{C}]/gu, ""))); }
      faixa.appendChild(m);
    });
    corpo.appendChild(faixa);
  }
  if (r.texto) corpo.appendChild(el("p", "cp-texto", r.texto));
  const fora = (r.foraTipo || 0) + (r.foraTamanho || 0) + (r.foraErro || 0);
  if (fora) corpo.appendChild(el("p", "cp-aviso", `${fora === 1 ? "1 arquivo ficou" : `${fora} arquivos ficaram`} de fora. Dá para compartilhar até 10 por vez: fotos, vídeos de até 200 MB e arquivos PDF, Word, Excel, PowerPoint ou texto de até 20 MB.`));

  // Mensagens: vídeo de até 200 MB (o mesmo limite do chat).
  const grande = videos.some((x) => x.tam > MAX_CHAT);
  const q = `recebido=${id}`;
  const lista = grande ? [] : recentes(uid);
  if (lista.length) {
    corpo.appendChild(el("h2", "cp-tit", "Conversas recentes"));
    const f = el("div", "cp-pessoas");
    lista.forEach((c) => f.appendChild(pessoa(c, () => ir(`mensagens.html?conversa=${encodeURIComponent(c.id)}&${q}`))));
    corpo.appendChild(f);
  }
  corpo.appendChild(el("h2", "cp-tit", "Onde você quer colocar?"));
  const msg = cartaoOp({ nome: "Enviar em uma conversa", icone: "pessoas", desc: grande ? "Nas mensagens, vídeos de até 200 MB" : "Escolha com quem, confira e envie", aoTocar: () => ir(`mensagens.html?${q}`) });
  msg.disabled = grande;
  const diario = cartaoOp({ nome: "Publicar no Diário", icone: "livro", aoTocar: () => ir(`feed.html?${q}`),
    desc: fotos > 4 ? "Entram as 4 primeiras fotos" : fotos && videos.length ? "Entram só as fotos" : videos.length > 1 ? "Entra só o primeiro vídeo" : r.itens.length ? "Com legenda, local e hashtags" : "Uma publicação de texto para você completar" });
  // Arquivos vão só para conversas e Notas (o Diário e o Flash são de foto e vídeo).
  const notas = cartaoOp({ nome: "Guardar nas Notas", icone: "documento", aoTocar: () => ir(`notas.html?${q}`), desc: videos.length ? "Só você vê. Vídeos não entram" : "Só você vê" });
  notas.disabled = !!r.itens.length && videos.length === r.itens.length;
  const ops = docs ? [msg, notas] : [msg, notas, diario];
  if (r.itens.length && !docs) ops.push(cartaoOp({ nome: "Novo flash", icone: "foto", aoTocar: () => ir(`feed.html?novoFlash=1&${q}`),
    desc: fotos && videos.length ? "Entram só as fotos, uma em cada flash" : fotos > 1 ? "Cada foto vira um flash" : videos.length > 1 ? "Entra só o primeiro vídeo" : "Some em 24 horas" }));
  corpo.appendChild(grupoOps(ops, { colunas: 1, rotulo: "Onde colocar", unico: false }));
}

for (let i = 0; i < 100 && !window.firebaseAuth; i++) await new Promise((ok) => setTimeout(ok, 50));
if (window.firebaseAuth) {
  const { onAuthStateChanged } = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js");
  let feito = false;
  onAuthStateChanged(window.firebaseAuth, (u) => { if (u && !feito) { feito = true; abrir(u.uid).catch((e) => { console.error(e); vazio("Não deu para abrir", "Volte ao outro aplicativo e compartilhe de novo."); }); } });
}
