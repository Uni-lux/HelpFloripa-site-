// =====================================================
// O que chegou pelo "Compartilhar" de outros apps (app do Android, 22/12/2026). Sem dependências.
// O app copia as fotos, os vídeos e o texto (Recebido.java) e abre compartilhar.html?id=...; a pessoa escolhe Diário, Flash
// ou uma conversa, e a página escolhida (?recebido=ID) lê daqui. Nada é enviado sozinho.
//   infoRecebido(id)            → { texto, itens: [{ nome, mime, tam, mini }], foraTipo, foraTamanho, foraErro } | null
//   lerRecebido(id, { andar })  → { texto, arquivos: [File] } | null   (lê em pedaços: vídeo grande não cabe de uma vez)
//   pegarDaUrl()                → id do ?recebido= (tirado do endereço: recarregar não traz de novo) | ""
// =====================================================
const ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const PEDACO = 3 * 256 * 1024; // múltiplo de 3 (base64 sem sobra): 768 KB
const plugin = () => { try { const c = window.top.Capacitor || window.Capacitor; return c?.isNativePlatform?.() ? c.Plugins?.Recebido || null : null; } catch { return null; } };

export const idRecebido = (v) => (ID.test(String(v || "")) ? String(v) : "");
export function pegarDaUrl() {
  const q = new URLSearchParams(location.search), id = idRecebido(q.get("recebido"));
  if (!q.has("recebido")) return "";
  q.delete("recebido");
  history.replaceState(history.state, "", location.pathname + (q.toString() ? "?" + q : "") + location.hash);
  return id;
}
export async function infoRecebido(id) {
  const p = plugin();
  if (!p || !idRecebido(id)) return null;
  try {
    const r = await p.info({ id });
    return { ...r, texto: String(r.texto || ""), itens: Array.isArray(r.itens) ? r.itens : [] };
  } catch { return null; }
}
export function apagarRecebido(id) { try { plugin()?.apagar({ id })?.catch?.(() => {}); } catch {} }

function bytes(b64) {
  const s = atob(b64), u = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  return u;
}
export async function lerRecebido(id, { andar = null } = {}) {
  const info = await infoRecebido(id);
  if (!info) return null;
  const p = plugin(), total = info.itens.reduce((n, x) => n + x.tam, 0) || 1, arquivos = [];
  let lido = 0;
  for (const [i, it] of info.itens.entries()) {
    const partes = [];
    for (let pos = 0; pos < it.tam;) {
      const u = bytes((await p.ler({ id, i, pos, tam: PEDACO })).dados);
      if (!u.length) throw new Error("O arquivo não pôde ser lido até o fim. Compartilhe de novo.");
      partes.push(u); pos += u.length; lido += u.length;
      andar?.(lido / total);
    }
    arquivos.push(new File(partes, it.nome || (it.mime.startsWith("video/") ? "video.mp4" : it.mime.startsWith("image/") ? "foto.jpg" : "arquivo"), { type: it.mime }));
  }
  apagarRecebido(id); // já está na página: não fica cópia no celular
  return { texto: info.texto, arquivos };
}

// "3 fotos", "1 vídeo", "2 fotos e 1 vídeo", "um link", "um texto" (itens com mime ou arquivos com type).
export function resumoRecebido(itens, texto = "") {
  const eh = (x, t) => String(x.mime || x.type).startsWith(t), v = itens.filter((x) => eh(x, "video/")).length, f = itens.filter((x) => eh(x, "image/")).length, d = itens.length - v - f;
  const p = [d && `${d} ${d === 1 ? "arquivo" : "arquivos"}`, f && `${f} ${f === 1 ? "foto" : "fotos"}`, v && `${v} ${v === 1 ? "vídeo" : "vídeos"}`].filter(Boolean);
  return p.length ? p.join(", ").replace(/, ([^,]*)$/, " e $1") : /^\S*https?:\/\/\S+$/i.test(texto.trim()) ? "um link" : "um texto";
}

// Página que recebe: espera a leitura com um aviso na tela (vídeo grande leva alguns segundos).
export async function receberNaPagina(id, aviso, { abrindo = "Abrindo o que você compartilhou…", sumiu = "O que você compartilhou não está mais aqui. Volte ao outro app e compartilhe de novo.", falhou = "Não deu para abrir o que você compartilhou. Volte ao outro app e compartilhe de novo." } = {}) {
  const cx = document.createElement("div");
  cx.setAttribute("role", "status");
  cx.style.cssText = "position:fixed;z-index:6000;left:50%;bottom:96px;transform:translateX(-50%);padding:11px 18px;border-radius:14px;background:rgba(17,17,17,.96);color:#fff;font:600 14px/1.35 system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.45);white-space:nowrap";
  cx.textContent = abrindo;
  const t = setTimeout(() => document.body.appendChild(cx), 250);
  try {
    const r = await lerRecebido(id, { andar: (f) => { cx.textContent = `${abrindo} ${Math.round(f * 100)}%`; } });
    if (!r) aviso(sumiu);
    return r;
  } catch (e) {
    console.warn("[Compartilhar]", e);
    aviso(falhou);
    return null;
  } finally { clearTimeout(t); cx.remove(); }
}
