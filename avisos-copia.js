// O que o painel do sino (painel-avisos.js) e a página de Notificações (notificacoes.js) têm em comum além da lista: a frase de cada aviso, a cópia da
// última lista no aparelho (as duas abrem com ela na hora) e as miniaturas das publicações, lidas de uma vez só. 27/12/2026.
import { TEXTO_RECLAMACAO } from "./avisos-reclamacoes.js?v=18";
import { TEXTO_EQUIPE } from "./avisos-equipe.js?v=3";
import { textoPlano } from "./planos-base.js?v=17";
import { textoFlash } from "./flash-avisos.js?v=4";
import { resumoResultado } from "./enquetes.js?v=7";
import { fotoSegura } from "./seguranca.js?v=8";
import { capaDe } from "./video-arquivo.js?v=7";

const VINCULOS = { duo: "Duo", namoro: "Namorado(a)", casamento: "Cônjuge", melhor_amigo: "Melhor amigo(a)", amigo: "Amigo(a)", irmao: "Irmão(ã)", pai_mae: "Pai/Mãe", filho: "Filho(a)", primo: "Primo(a)", tio: "Tio(a)", sobrinho: "Sobrinho(a)", avo: "Avô/Avó", neto: "Neto(a)", parceiro: "Parceiro(a) de trabalho" };

export function textoAviso(i) {
  switch (i.tipo) {
    case "seguidor": return "começou a seguir você";
    case "social": { const v = (VINCULOS[i.tipoParaMim] || "vínculo").toLowerCase(); return i.pendente ? `quer adicionar você como ${v}` : i.aceitoPorMim ? `agora está no seu social: ${v}` : `aceitou seu pedido: ${v}`; }
    case "curtida": return "curtiu a sua publicação";
    case "comentario": return "comentou na sua publicação";
    case "resposta": return "respondeu seu comentário";
    case "marcacao": return "marcou você numa publicação";
    case "republicacao": return "republicou a sua publicação";
    case "flash": return textoFlash(i);
    case "enquete": return i.souAutor ? "terminou" : "· terminou a enquete em que você votou";
    case "aviso": case "suporte": return TEXTO_EQUIPE(i);
    case "plano": return textoPlano(i);
    default: return TEXTO_RECLAMACAO[i.tipo]?.(i) || "";
  }
}
/** A linha de baixo da enquete: “Praia ou serra?” · Praia 67% (8 votos) */
export function detalheEnquete(i) {
  if (!Array.isArray(i.opcoes) || !Array.isArray(i.contas)) return "";
  const r = resumoResultado(i.opcoes, i.contas), fim = !r.total ? "sem votos" : `${r.vencedoras.length > 1 ? "empate" : i.opcoes[r.vencedoras[0]]} ${r.pct}% (${r.total} ${r.total === 1 ? "voto" : "votos"})`;
  return `“${i.pergunta}” · ${fim}`;
}

// ---------- cópia da última lista no aparelho ----------
// Fotos em data: grandes ficam fora (o localStorage é pequeno); a lista busca as atuais em lote.
const chave = (uid) => "hf-sino-lista-" + uid, leve = (u) => (typeof u === "string" && u.startsWith("data:") && u.length > 6000 ? "" : u);
export function guardarCopia(uid, { visto = 0, prefs = {}, itens }) {
  try {
    const l = itens.slice(0, 120).map(({ grupo, ...x }) => ({ ...x, ...(x.foto ? { foto: leve(x.foto) } : {}), ...(x.mini ? { mini: { ...x.mini, foto: leve(x.mini.foto) } } : {}) }));
    let t = JSON.stringify({ em: Date.now(), visto, prefs, itens: l });
    if (t.length > 400000) t = JSON.stringify({ em: Date.now(), visto, prefs, itens: l.map((x) => ({ ...x, foto: x.foto?.startsWith?.("data:") ? "" : x.foto, mini: x.mini ? { ...x.mini, foto: "" } : x.mini })) });
    localStorage.setItem(chave(uid), t);
  } catch {}
}
export function lerCopia(uid) {
  try {
    const c = JSON.parse(localStorage.getItem(chave(uid)) || "null");
    return c && Array.isArray(c.itens) && Date.now() - c.em < 7 * 864e5 ? { visto: c.visto || 0, prefs: c.prefs || {}, itens: c.itens } : null;
  } catch { return null; }
}

// ---------- miniaturas ----------
/** (postId) → Promise<{ foto, texto } | null>. As pedidas no mesmo instante vão juntas (antes era uma ida ao servidor por linha). */
export function criarMiniaturas(fs, db, aoChegar = () => {}) {
  const feitas = new Map(); let fila = [], marcado = 0;
  const mini = (p) => { const v = p.mediaTipo === "video", u = v ? capaDe(p.mediaUrl) : p.mediaUrl || p.midias?.[0]; return { foto: u ? fotoSegura(u) : "", texto: p.texto || p.titulo || p.enquete?.pergunta || p.caixa?.pergunta || (v ? "Vídeo" : "") }; };
  async function buscar() {
    marcado = 0; const l = fila; fila = [];
    for (let k = 0; k < l.length; k += 30) {
      const parte = l.slice(k, k + 30);
      fs.getDocs(fs.query(fs.collection(db, "diario"), fs.where(fs.documentId(), "in", parte.map((x) => x.id)))).then((s) => {
        const m = new Map(s.docs.map((d) => [d.id, mini(d.data())])); parte.forEach((x) => x.ok(m.get(x.id) || null)); aoChegar();
      }).catch(() => parte.forEach((x) => { feitas.delete(x.id); x.ok(null); }));
    }
  }
  return (id) => { if (!feitas.has(id)) feitas.set(id, new Promise((ok) => { fila.push({ id, ok }); marcado ||= setTimeout(buscar, 0); })); return feitas.get(id); };
}
