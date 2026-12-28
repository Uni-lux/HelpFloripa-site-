// =====================================================
// Arquivos (PDF, Word, Excel, PowerPoint e texto) nas conversas, nas Notas e no painel (22/12/2026). Sem dependências.
// O arquivo vai para a função "arquivos" do servidor, que examina e só então devolve um link. Aqui: conferir a escolha, enviar
// com andamento, o cartão do arquivo e baixar. Nada abre dentro do site: o arquivo sempre baixa.
// =====================================================
import { comecarDownload, salvarArquivo } from "./baixando.js?v=1";
const OF = "application/vnd.openxmlformats-officedocument.";
const DOCS = {
  pdf: ["PDF", "#d93a3f", "application/pdf"], docx: ["Word", "#2b6fd0", OF + "wordprocessingml.document"], xlsx: ["Excel", "#1c8a54", OF + "spreadsheetml.sheet"],
  pptx: ["PowerPoint", "#cf5a24", OF + "presentationml.presentation"], txt: ["Texto", "#5f6b76", "text/plain"]
};
export const MAX_DOC = 20 * 1024 * 1024;
export const ACEITA_DOCS = Object.entries(DOCS).map(([e, d]) => `.${e},${d[2]}`).join(",");
export const TIPOS_TEXTO = "PDF, Word, Excel, PowerPoint ou texto";
export const extensao = (nome) => (/\.([a-z0-9]{1,8})\s*$/i.exec(String(nome || ""))?.[1] || "").toLowerCase();
const tamanhoTexto = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1).replace(".", ",")} MB` : b ? `${Math.max(1, Math.round(b / 1024))} KB` : "");
// Foto, vídeo e áudio não entram aqui. Alguns celulares entregam o arquivo sem a extensão no nome: vale o tipo.
export function comoDocumento(arq) {
  if (/^(image|video|audio)\//.test(arq?.type || "")) return null;
  if (DOCS[extensao(arq?.name)]) return arq;
  const e = Object.keys(DOCS).find((k) => DOCS[k][2] === arq?.type);
  return e && e !== "txt" ? new File([arq], `${arq.name || "arquivo"}.${e}`, { type: arq.type }) : null;
}
// Por que não dá para enviar ("" = pode). Só o básico, para avisar na hora: quem decide é o servidor.
export async function problemaDoc(arq) {
  const e = extensao(arq.name);
  if (!DOCS[e]) return ["doc", "xls", "ppt"].includes(e) ? "Este formato antigo do Office não é aceito, porque pode levar programas escondidos. Salve como .docx, .xlsx, .pptx ou PDF."
    : /^(docm|xlsm|pptm|dotm|xlsb)$/.test(e) ? "Arquivos com macros não são aceitos. Salve sem macros ou em PDF." : /^(zip|rar|7z|tar|gz)$/.test(e) ? "Arquivos compactados não são aceitos. Envie os documentos um a um."
    : `Este tipo de arquivo não é aceito. Envie ${TIPOS_TEXTO}.`;
  if (!arq.size) return "O arquivo está vazio.";
  if (arq.size > MAX_DOC) return "O arquivo deve ter até 20 MB.";
  const i = new Uint8Array(await arq.slice(0, 5).arrayBuffer()), ini = String.fromCharCode(...i);
  if (e === "pdf" ? ini !== "%PDF-" : e !== "txt" && !ini.startsWith("PK\x03\x04")) return `Este arquivo não é um ${DOCS[e][0]} de verdade, ou está com senha.`;
  return "";
}

const emBase64 = (blob) => new Promise((ok, erro) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] || ""); r.onerror = () => erro(new Error("Não deu para ler o arquivo. Escolha de novo.")); r.readAsDataURL(blob); });
// Envia para o exame. dados: { id, destino: "chat"|"nota", conversaId? }. aoAndar(0–1, texto). Devolve { url, nome, tam, tipo }.
// Erro com .definitivo = o servidor recusou o arquivo (repetir não adianta).
export async function enviarArquivo(arq, dados, aoAndar = () => {}) {
  const u = window.firebaseAuth?.currentUser;
  if (!u) throw new Error("Entre na sua conta.");
  if (navigator.onLine === false) throw new Error("Sem internet. O arquivo espera aqui para tentar de novo.");
  const [token, prova, b64] = await Promise.all([u.getIdToken(), provaDoSite(), emBase64(arq)]);
  const corpo = new Blob([JSON.stringify({ data: { acao: "enviar", ...dados, nome: arq.name || "arquivo", b64: "" } }).replace(/"b64":""\}\}$/, '"b64":"'), b64, '"}}'], { type: "application/json" });
  const em = window.__hfFuncoesEmulador;
  return new Promise((ok, erro) => {
    const x = new XMLHttpRequest();
    x.open("POST", em ? `http://127.0.0.1:${em}/demo-hf/southamerica-east1/arquivos` : "https://southamerica-east1-helpfloripa-61e0d.cloudfunctions.net/arquivos");
    x.setRequestHeader("Authorization", "Bearer " + token);
    if (prova) x.setRequestHeader("X-Firebase-AppCheck", prova);
    // Sem um limite fixo (20 MB no 3G demoram): desiste só se ficar parado.
    let t = 0; const vivo = (s) => { clearTimeout(t); t = setTimeout(() => x.abort(), s * 1000); };
    x.upload.onprogress = (e) => { vivo(45); if (e.lengthComputable) aoAndar((e.loaded / e.total) * 0.85, "Enviando…"); };
    x.upload.onload = () => { vivo(130); aoAndar(0.88, "Conferindo se é seguro…"); };
    x.onerror = x.onabort = () => { clearTimeout(t); erro(new Error("A conexão caiu. Tente de novo.")); };
    x.onload = () => {
      clearTimeout(t);
      let r = null; try { r = JSON.parse(x.responseText); } catch {}
      if (x.status === 200 && r?.result?.url) { ok(r.result); return; }
      const hf = !!r?.error?.details?.hf, e = new Error(hf ? r.error.message : "Não foi possível enviar agora. Tente de novo.");
      e.definitivo = hf && ["FAILED_PRECONDITION", "INVALID_ARGUMENT", "PERMISSION_DENIED"].includes(r.error.status);
      erro(e);
    };
    vivo(45); x.send(corpo);
  });
}
async function provaDoSite() {
  if (!window.firebaseAppCheck) return "";
  try {
    const { getToken } = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-app-check.js");
    return (await Promise.race([getToken(window.firebaseAppCheck, false), new Promise((r) => setTimeout(() => r({ token: "" }), 6000))])).token || "";
  } catch { return ""; }
}

// Só o que o servidor guardou depois do exame (a mensagem pode ter vindo de um app modificado).
export const linkDocOk = (u) => /^https:\/\/firebasestorage\.googleapis\.com\/v0\/b\/helpfloripa-61e0d\.firebasestorage\.app\/o\/documentos%2F[^/?#]+\?alt=media&token=[\w-]+(#t=\d+)?$/.test(String(u || ""));
export function infoDoc(nome, url) {
  const d = DOCS[extensao(nome)] || ["Arquivo", "#5f6b76"];
  return { rotulo: d[0], cor: d[1], tam: tamanhoTexto(Number(/#t=(\d+)$/.exec(String(url || ""))?.[1]) || 0) };
}
// Baixa e salva com o nome certo (no app vai para Downloads, app-nativo.js).
export async function baixarDoc(url, nome) {
  if (!linkDocOk(url)) throw new Error("Este arquivo não foi conferido pelo Help Floripa e não pode ser aberto.");
  const aviso = comecarDownload(nome, "Baixando…");
  try { await trazerDoc(url, nome, aviso); } catch (e) { aviso.sair(); throw e; }
}
async function trazerDoc(url, nome, aviso) {
  let r;
  try { r = await fetch(url.split("#")[0]); } catch { throw new Error("Sem conexão. Tente de novo."); }
  if (!r.ok) throw new Error(r.status === 404 || r.status === 403 ? "Este arquivo não está mais disponível." : "Não deu para baixar agora. Tente de novo.");
  const ext = extensao(nome), blob = new Blob([await r.arrayBuffer()], { type: DOCS[ext]?.[2] || "application/octet-stream" });
  salvarArquivo(blob, DOCS[ext] ? nome : "arquivo.bin", aviso);
}

const CSS = `
.hf-doc{display:flex;align-items:center;gap:11px;width:100%;box-sizing:border-box;min-height:56px;padding:7px 10px 7px 8px;border:0;border-radius:13px;background:color-mix(in srgb,currentColor 8%,transparent);color:inherit;font:inherit;text-align:left;cursor:pointer}
.hf-doc:disabled{cursor:default}
.hf-doc .dc-ic{flex:none;width:36px;height:44px;border-radius:4px 11px 5px 5px;background:var(--dc,#5f6b76);color:#fff;display:flex;align-items:flex-end;justify-content:center;padding-bottom:6px;box-sizing:border-box;font-size:10.5px;font-weight:800;letter-spacing:.01em}
.hf-doc .dc-tx{flex:1;min-width:0}
.hf-doc b{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;font-size:14px;font-weight:650;line-height:1.28;overflow-wrap:anywhere}
.hf-doc small{display:block;margin-top:2px;font-size:12px;opacity:.75}
.hf-doc svg{flex:none;width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;opacity:.8}
.hf-doc.baixando svg{animation:hfDocDesce .7s ease-in-out infinite alternate}
@keyframes hfDocDesce{to{transform:translateY(3px)}}
`;
function css() { if (document.getElementById("hf-doc-css")) return; const s = document.createElement("style"); s.id = "hf-doc-css"; s.textContent = CSS; document.head.appendChild(s); }
// Cartão do arquivo: tocar baixa. antes() = pergunta antes (devolve false para desistir). aviso(texto) mostra o que houve.
export function cartaoDoc({ nome, url, antes = null, aviso = () => {} }) {
  css();
  const i = infoDoc(nome, url), ext = extensao(nome), b = document.createElement("button");
  b.type = "button"; b.className = "hf-doc"; b.style.setProperty("--dc", i.cor);
  const ic = document.createElement("span"); ic.className = "dc-ic"; ic.textContent = ext === "pptx" ? "PPT" : ext === "docx" ? "DOC" : ext === "xlsx" ? "XLS" : (ext || "?").toUpperCase().slice(0, 4); ic.setAttribute("aria-hidden", "true");
  const tx = document.createElement("span"); tx.className = "dc-tx";
  const n = document.createElement("b"); n.textContent = nome || "Arquivo"; n.title = nome || "";
  const s = document.createElement("small"), sub = [i.rotulo, i.tam].filter(Boolean).join(" · "); s.textContent = sub;
  tx.append(n, s); b.append(ic, tx);
  b.insertAdjacentHTML("beforeend", '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4v11M7.5 11l4.5 4.500 4.500-4.500M5 20h14"/></svg>');
  b.setAttribute("aria-label", `Baixar ${nome || "arquivo"}, ${sub}`);
  let indo = false;
  b._baixar = async () => {
    if (indo) return; indo = true;
    try {
      if (antes && !(await antes())) return;
      b.classList.add("baixando"); s.textContent = "Baixando…";
      await baixarDoc(url, nome);
    } catch (e) { aviso(e.message || "Não deu para baixar agora."); }
    finally { indo = false; b.classList.remove("baixando"); s.textContent = sub; }
  };
  b.addEventListener("click", (e) => { e.stopPropagation(); b._baixar(); });
  return b;
}
