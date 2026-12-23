// Mensagens desenhado pelo app do Android (MensagensPlugin.java / MsgLista.java, 23/12/2026), visto pela casca da rede.
// A tela do app fica POR CIMA do quadro do Mensagens e acima da barra de baixo, que continua a da página: um modelo só, seja
// tocando, deslizando ou voltando. Aqui se decide quando ela aparece: aba Mensagens, com o quadro na lista (sem conversa, painel ou
// janela aberta). Conversa, Configurações, Notas e Suporte abrem na página, como sempre, e a tela volta quando elas fecham.
// Sem o app novo, sem a conta pronta no app ou com a chave desligada: nada muda (a lista da página).
import { camadaAberta } from "./deslizar-flash.js?v=15";

// "teste" = só quem é da equipe e liga a chave em Configurações do Mensagens → Escrita e atalhos; true = todo mundo no app;
// false = a lista da página, como antes. Vale sem app novo.
const MSGS_NATIVA = "teste";

const CHAVE = "hf-msgs-nativa";
const cap = () => { try { return window.top.Capacitor?.isNativePlatform?.() ? window.top.Capacitor.Plugins?.MensagensNativas || null : null; } catch { return null; } };
export const temMsgsNativa = () => !!cap() && MSGS_NATIVA !== false;
/** Em teste, só quem é da equipe vê a chave (Configurações do Mensagens → Escrita e atalhos). */
export const podeTestarNativa = (uid) => { if (!temMsgsNativa() || MSGS_NATIVA !== "teste") return false; try { return !!JSON.parse(localStorage.getItem("hf-equipe-" + uid) || "null")?.eh; } catch { return false; } };
export const nativaLigada = () => { if (!temMsgsNativa()) return false; if (MSGS_NATIVA === true) return true; try { return localStorage.getItem(CHAVE) === "1"; } catch { return false; } };
export const ligarNativa = (sim) => { try { if (sim) localStorage.setItem(CHAVE, "1"); else localStorage.removeItem(CHAVE); } catch {} };

/** Na casca. op: { quadro() → iframe do Mensagens (ou undefined), naAba(), livre() (nada da casca por cima), escuro(), comecar, mover, terminar } */
export function ligarMsgsNativa(op) {
  const P = cap();
  let pronta = false, visivel = false, arrastando = false, uidPronto = "", temaPronto = null, preparando = null, falhouEm = 0, observado = null;
  const w = () => { try { const j = op.quadro()?.contentWindow; return j && /mensagens\.html$/.test(j.location.pathname) ? j : null; } catch { return null; } };
  const pagina = () => { try { return w()?.__hfEstadoNativa?.() || null; } catch { return null; } };
  const quer = () => !!P && nativaLigada();

  async function preparar() {
    if (!quer() || preparando) return preparando;
    const j = w(), uid = j?.firebaseAuth?.currentUser?.uid;
    if (!uid || !j.__hfNativaPronta || Date.now() - falhouEm < 60000) return;
    const escuro = op.escuro();
    if (pronta && uidPronto === uid && temaPronto === escuro) return;
    preparando = (async () => {
      try {
        if (!(await j.__hfNativaPronta())) throw new Error("conta");
        const r = await P.preparar({ uid, escuro, base: alturaBarra(), pagina: pagina() || undefined });
        if (!r?.ok) throw new Error("tela");
        pronta = true; uidPronto = uid; temaPronto = escuro; mudou();
      } catch (e) { falhouEm = Date.now(); if (uidPronto !== uid) pronta = false; }
      finally { preparando = null; }
      conferir();
    })();
    return preparando;
  }
  // O quadro está na lista, sem nada aberto por cima?
  const listaLivre = () => { try { const j = w(); return !!j?.__hfMsgLivre?.(); } catch { return false; } };
  const alturaBarra = () => { try { const j = w(), b = j.document.getElementById("barraRede"); const r = b?.getBoundingClientRect(); return r?.height && innerHeight ? r.height / innerHeight : 0; } catch { return 0; } };
  function conferir() {
    if (!P) return;
    if (!quer()) { if (pronta) { pronta = false; visivel = false; P.desligar().catch(() => {}); } return; }
    if (arrastando) return;
    if (op.naAba()) observar();
    const sim = pronta && op.naAba() && op.livre() && !camadaAberta() && listaLivre();
    if (sim === visivel) { if (!pronta) preparar(); return; }
    visivel = sim;
    if (sim) { mudou(); try { w().__hfMsgBarra?.(); } catch {} P.mostrar({ base: alturaBarra() }).catch(() => { visivel = false; pronta = false; }); } else P.esconder().catch(() => {});
  }
  // Conversa, painel ou janela abrindo/fechando dentro do quadro (ou uma janela da casca).
  const olho = new MutationObserver(() => conferir());
  olho.observe(document.body, { childList: true });
  function observar() {
    const j = w(); if (!j || observado === j.document || !j.document.body) return;
    observado = j.document;
    new j.MutationObserver(() => conferir()).observe(j.document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "hidden", "open"] });
  }
  addEventListener("resize", () => { if (visivel) P.mostrar({ base: alturaBarra() }).catch(() => {}); });

  // O que só a página sabe (rascunhos, Notas, suporte, etiquetas): vai junto quando muda.
  let ultimo = "", marcado = 0;
  function mudou() {
    if (!pronta || marcado) return;
    marcado = setTimeout(() => {
      marcado = 0;
      const p = pagina(), t = JSON.stringify(p);
      if (!pronta || !p || t === ultimo) return;
      ultimo = t; P.estado({ pagina: p }).catch(() => { ultimo = ""; });
    }, 150);
  }

  // Pedidos da tela do app.
  let vezArrasto = false;
  window.__hfMsgNativa = (o) => {
    if (!o || typeof o !== "object") return;
    if (o.acao === "arrastoComecou") { vezArrasto = op.comecar(o.lado) === true; return; }
    if (o.acao === "arrasto") { if (vezArrasto) op.mover((Number(o.p) || 0) * innerWidth); return; }
    if (o.acao === "arrastoFim") { if (vezArrasto) op.terminar(o.vai === true, Number(o.v) || 0); vezArrasto = false; return; }
    if (o.conversa != null && !/^[A-Za-z0-9_-]{1,160}$/.test(String(o.conversa))) return;
    try { w()?.__hfDaNativa?.(o); } catch (e) { console.warn("[Mensagens do app]", e); }
    conferir();
  };
  // No deslize a tela anda junto com o quadro do Mensagens. f = posição em larguras; null = acabou.
  function lado(f) {
    if (!pronta || !window.HFNativo?.msgLado) return;
    if (f === null) { if (arrastando) { arrastando = false; visivel = null; conferir(); } return; } // null = diz de novo à tela onde ela fica
    if (!arrastando) { if (!op.livre() || !listaLivre()) return; arrastando = true; mudou(); }
    window.HFNativo.msgLado(f);
  }
  addEventListener("storage", (e) => { if (e.key === CHAVE || e.key === "hf-chat-config") setTimeout(() => { falhouEm = 0; if (quer()) preparar(); conferir(); }, 60); });
  matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", () => setTimeout(preparar, 60));
  return { conferir, preparar, mudou, lado, topo: () => { if (visivel) P.topo().catch(() => {}); return visivel; }, filtrar: (f) => { if (pronta) P.filtrar({ filtro: f }).catch(() => {}); }, visivel: () => visivel };
}
