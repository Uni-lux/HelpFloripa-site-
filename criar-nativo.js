// =====================================================
// Começo nativo de uma publicação ou de um flash (app do Android, 23/12/2026; CriarPlugin.java). O "+" do Diário e o "Seu
// flash" abrem a galeria ou a câmera DO APP, com a barra Publicação · Flash · Texto · Enquete. O que a pessoa escolheu volta
// para o mesmo formulário e o mesmo criador do site. No navegador e no app antigo: criarPronto() = false, tudo como antes.
//   criarNativo({ modo: "diario"|"flash", camera, video, rascunhos, aviso })
//     → null (desistiu) | { modo, arquivos: [File] }   modo: diario | flash | texto | enquete | flashtexto | rascunhos | site
//       "site" = o app não pôde (sem permissão, sem câmera): seguir pelo caminho do site; `pedido` diz qual (diario|flash).
// =====================================================
import { receberNaPagina } from "./recebido.js?v=3";
const plugin = () => {
  try {
    const c = window.top.Capacitor || window.Capacitor;
    if (!c?.isNativePlatform?.() || (c.isPluginAvailable && !c.isPluginAvailable("Criar"))) return null;
    return c.Plugins?.Recebido ? c.Plugins.Criar || null : null;
  } catch { return null; }
};
export const criarPronto = () => !!plugin();
// O app deixa a foto na tela desde a câmera até o editor dele aparecer (EsperaFlash.java); sem editor do app, quem tira é a página.
export const esperaPronta = () => { try { plugin()?.pronto?.()?.catch?.(() => {}); } catch {} };
const MODOS = ["diario", "flash", "texto", "enquete", "flashtexto", "rascunhos", "site"];
let aberto = false;
export async function criarNativo({ modo = "diario", camera = false, video = true, rascunhos = 0, aviso = () => {} } = {}) {
  const p = plugin();
  if (!p) return { modo: "site", pedido: modo, arquivos: [] };
  if (aberto) return null; // dois toques no "+"
  aberto = true;
  try {
    let r;
    try { r = await p.abrir({ modo, camera, video, rascunhos }); }
    catch (e) { if (String(e?.code || e?.message) === "aberto") return null; console.warn("[Criar]", e); return { modo: "site", pedido: modo, arquivos: [] }; }
    if (!r || r.cancelado) return null;
    if (r.erro) { aviso(r.erro === "tamanho" ? "O arquivo é grande demais (vídeos até 200 MB)." : "Não deu para abrir o que você escolheu. Tente de novo."); return null; }
    if (!MODOS.includes(r.modo)) return null;
    if (!r.id) return { modo: r.modo, pedido: r.pedido === "flash" ? "flash" : "diario", arquivos: [] };
    const x = await receberNaPagina(r.id, aviso, { abrindo: "Abrindo…", sumiu: "O que você escolheu não está mais aqui. Escolha de novo.", falhou: "Não deu para abrir o que você escolheu. Escolha de novo." });
    if (!x?.arquivos.length) { esperaPronta(); return null; }
    if (r.fora) aviso(r.fora === 1 ? "1 arquivo não pôde ser aberto e ficou de fora." : `${r.fora} arquivos não puderam ser abertos e ficaram de fora.`);
    return { modo: r.modo === "flash" ? "flash" : "diario", arquivos: x.arquivos };
  } finally { aberto = false; }
}
