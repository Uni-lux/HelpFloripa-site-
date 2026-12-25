// Mensagens desenhado pelo app do Android (MensagensPlugin.java / MsgLista.java, 23/12/2026), visto pela casca da rede.
// A tela do app fica POR CIMA do quadro do Mensagens e acima da barra de baixo, que continua a da página: um modelo só, seja
// tocando, deslizando ou voltando. Aqui se decide quando ela aparece: aba Mensagens, com o quadro na lista (sem conversa, painel ou
// janela aberta) ou numa conversa (conversa-nativa.js). Configurações, Notas, Suporte e as gavetas abrem na página, e a tela volta depois.
// Sem o app novo, sem a conta pronta no app ou com a chave desligada: nada muda (a lista da página).
import { camadaAberta } from "./deslizar-flash.js?v=15";

// 25/12/2026: ligado para todo mundo, com o sim do dono. "teste" = só quem é da equipe e liga a chave em Configurações do Mensagens → Escrita e atalhos; true = todo mundo no app;
// false = a lista da página, como antes. Vale sem app novo.
const MSGS_NATIVA = true;

const CHAVE = "hf-msgs-nativa";
const cap = () => { try { return window.top.Capacitor?.isNativePlatform?.() ? window.top.Capacitor.Plugins?.MensagensNativas || null : null; } catch { return null; } };
export const temMsgsNativa = () => !!cap() && MSGS_NATIVA !== false;
/** Em teste, só quem é da equipe vê a chave (Configurações do Mensagens → Escrita e atalhos). */
export const podeTestarNativa = (uid) => { if (!temMsgsNativa() || MSGS_NATIVA !== "teste") return false; try { return !!JSON.parse(localStorage.getItem("hf-equipe-" + uid) || "null")?.eh; } catch { return false; } };
export const nativaLigada = () => { if (!temMsgsNativa()) return false; try { const v = localStorage.getItem(CHAVE); return MSGS_NATIVA === true ? v !== "0" : v === "1"; } catch { return MSGS_NATIVA === true; } };
export const ligarNativa = (sim) => { try { if (sim) localStorage.setItem(CHAVE, "1"); else localStorage.removeItem(CHAVE); } catch {} };

/** Na casca. op: { quadro() → iframe do Mensagens (ou undefined), naAba(), livre() (nada da casca por cima), escuro(), comecar, mover, terminar } */
export function ligarMsgsNativa(op) {
  const P = cap();
  // visivel: "" | "lista" | "c:ID" (o que o app desenha agora). previsto: o app já trocou de tela no toque, a página ainda vai chegar lá.
  let pronta = false, visivel = "", convApp = false, previsto = null, arrastando = false, uidPronto = "", temaPronto = null, preparando = null, falhouEm = 0, observado = null;
  // 25/12/2026 (relato do dono: "carrega um e depois o outro por cima"): a tela do app entra com a conta da última vez, sem esperar a página do
  // Mensagens carregar. O app confere a conta dele (recusa "conta" se for outra). O que a pessoa tocar antes fica guardado em `pendente`.
  let pendente = null, tentouCedo = false, vigia = 0, coberto = null;
  const guardado = (k, v) => { try { if (v === undefined) return localStorage.getItem(k) || ""; localStorage.setItem(k, v); } catch {} return ""; };
  const w = () => { try { const j = op.quadro()?.contentWindow; return j && /mensagens\.html$/.test(j.location.pathname) ? j : null; } catch { return null; } };
  const pagina = () => { try { return w()?.__hfEstadoNativa?.() || null; } catch { return null; } };
  const quer = () => !!P && nativaLigada();

  // O quadro do Mensagens ainda está carregando a página dele? (outra página no quadro ou uma conversa pelo endereço: não)
  const chegando = () => {
    try {
      const q = op.quadro(); if (!q) return true;
      const j = q.contentWindow, l = j.location; if (l.href === "about:blank") return /mensagens\.html$/.test(q.getAttribute("src") || "");
      if (!/mensagens\.html$/.test(l.pathname) || l.search) return false;
      return j.__hfMsgPronta ? !j.__hfMsgPronta() : !j.__hfMsgModo;
    } catch { return false; }
  };
  async function cedo(uid, escuro) {
    tentouCedo = true;
    try {
      const r = await P.preparar({ uid, escuro, base: alturaBarra() });
      if (r?.ok) { convApp = r.conversa === true; pronta = true; uidPronto = uid; temaPronto = escuro; }
    } catch {} finally { preparando = null; }
    conferir();
  }
  async function preparar() {
    if (!quer() || preparando) return preparando;
    const j = w(), uid = j?.firebaseAuth?.currentUser?.uid, escuro = op.escuro();
    if (!uid && !tentouCedo && !pronta && chegando()) { const u = guardado("hf-msgs-uid"); if (u) return (preparando = cedo(u, escuro)); }
    if (!uid || !j.__hfNativaPronta || Date.now() - falhouEm < 60000) return;
    guardado("hf-msgs-uid", uid);
    if (pronta && uidPronto === uid && temaPronto === escuro) return;
    preparando = (async () => {
      try {
        if (!(await j.__hfNativaPronta())) throw new Error("conta");
        const r = await P.preparar({ uid, escuro, base: alturaBarra(), pagina: pagina() || undefined });
        if (!r?.ok) throw new Error("tela");
        convApp = r.conversa === true; // app com a conversa (um app mais antigo só tem a lista)
        pronta = true; if (convApp) j.__hfConversaApp?.({ acao: "tudo", conv: String(j.__hfMsgModo?.() || "").slice(2) }); uidPronto = uid; temaPronto = escuro; mudou();
      } catch (e) { falhouEm = Date.now(); if (uidPronto !== uid) pronta = false; }
      finally { preparando = null; }
      conferir();
    })();
    return preparando;
  }
  // O quadro está na lista, sem nada aberto por cima?
  const modo = () => { try { if (chegando()) return pendente?.acao === "conversa" && convApp ? "c:" + pendente.conversa : "lista"; const m = w()?.__hfMsgModo?.() ?? (listaLivre() ? "lista" : ""); return m.startsWith("c:") && !convApp ? "" : m; } catch { return ""; } };
  const listaLivre = () => { try { const j = w(); return !!j?.__hfMsgLivre?.(); } catch { return false; } };
  const alturaBarra = () => { try { const j = w(), b = j.document.getElementById("barraRede"); const r = b?.getBoundingClientRect(); if (r?.height && innerHeight) { const x = r.height / innerHeight; if (visivel === "lista" || !visivel) guardado("hf-msgs-base", String(x)); return x; } } catch {} return Math.min(.3, Number(guardado("hf-msgs-base")) || 0); };
  // Com a tela do app por cima, a página não precisa desenhar a dela (era a "outra lista" que aparecia na troca, e pesava no celular).
  function cobrir(sim) { try { const j = w(), d = j?.document.documentElement || null; if (coberto && coberto !== d) coberto = null; if (d && (sim || coberto)) d.classList.toggle("app-cobre", sim); coberto = sim ? d : null; } catch {} }
  // A página acabou de chegar: recebe o que a pessoa já tocou.
  function vigiar() {
    if (vigia || !quer()) return;
    let n = 0;
    vigia = setInterval(() => {
      if (chegando() && ++n < 600) return;
      clearInterval(vigia); vigia = 0;
      if (chegando()) return;
      let o = pendente; pendente = null;
      if (o?.acao === "ligar" && Date.now() - o.em > 8000) o = null; // ligação não sai atrasada
      if (o) { if (o.acao === "conversa" && convApp) prever("c:" + o.conversa); try { w()?.__hfDaNativa?.(o); } catch (e) { console.warn("[Mensagens do app]", e); } }
      if (visivel === "lista") P.mostrar({ base: alturaBarra(), conversa: "" }).catch(() => {});
      mudou(); preparar(); conferir();
    }, 120);
  }
  function conferir() {
    if (!P) return;
    if (!quer()) { if (pronta) { pronta = convApp = false; visivel = ""; cobrir(false); P.desligar().catch(() => {}); } return; }
    if (arrastando) return;
    if (op.naAba()) observar();
    const sim = pronta && op.naAba() && op.livre() && !camadaAberta() ? modo() : "";
    if (previsto) {
      if (sim === previsto.m || Date.now() > previsto.ate) previsto = null;
      else if (sim === "lista" || sim.startsWith("c:")) return; // a página ainda está trocando: a tela do app já está no lugar certo
    }
    if (sim && chegando()) vigiar();
    if (sim === visivel) { if (!pronta) preparar(); cobrir(!!sim); return; }
    visivel = sim; cobrir(!!sim);
    if (sim) { mudou(); if (sim === "lista") try { w().__hfMsgBarra?.(); } catch {} P.mostrar({ base: sim === "lista" ? alturaBarra() : 0, conversa: sim.slice(2) && sim !== "lista" ? sim.slice(2) : "" }).catch(() => { visivel = ""; pronta = false; cobrir(false); }); } else P.esconder().catch(() => {});
  }
  const prever = (m) => { previsto = { m, ate: Date.now() + 5000 }; visivel = m; setTimeout(conferir, 5100); };
  // Conversa, painel ou janela abrindo/fechando dentro do quadro (ou uma janela da casca).
  const olho = new MutationObserver(() => conferir());
  olho.observe(document.body, { childList: true });
  function observar() {
    const j = w(); if (!j || observado === j.document || !j.document.body) return;
    observado = j.document;
    new j.MutationObserver(() => conferir()).observe(j.document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "hidden", "open"] });
  }
  addEventListener("resize", () => { if (visivel === "lista") P.mostrar({ base: alturaBarra(), conversa: "" }).catch(() => {}); });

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
    if (chegando()) { // a página ainda está carregando: o app já mostrou, a página acompanha depois
      if (o.acao === "naConversa") { if (o.c?.acao === "voltar") { pendente = null; visivel = o.lista ? "lista" : visivel; } }
      else { pendente = { ...o, em: Date.now() }; if (o.acao === "conversa" && convApp && o.jaAberta) visivel = "c:" + o.conversa; if (o.deFora) op.ir?.("mensagens"); }
      vigiar(); return;
    }
    if (o.acao === "naConversa") { // da conversa do app
      if (o.c?.acao === "voltar" && o.lista) prever("lista"); // o app já mostrou a lista
      try { w()?.__hfConversaApp?.(o.c); } catch (e) { console.warn("[Conversa do app]", e); }
      return;
    }
    if (o.deFora) op.ir?.("mensagens");
    if (o.acao === "conversa" && convApp && o.jaAberta) prever("c:" + o.conversa);
    try { w()?.__hfDaNativa?.(o); } catch (e) { console.warn("[Mensagens do app]", e); }
    conferir();
  };
  // No deslize a tela anda junto com o quadro do Mensagens. f = posição em larguras; null = acabou.
  function lado(f) {
    if (!pronta || !window.HFNativo?.msgLado) return;
    if (f === null) { if (arrastando) { arrastando = false; visivel = "?"; conferir(); } return; } // null = diz de novo à tela onde ela fica
    if (!arrastando) { if (!op.livre() || !listaLivre()) return; arrastando = true; mudou(); }
    window.HFNativo.msgLado(f);
  }
  addEventListener("storage", (e) => { if (e.key === CHAVE || e.key === "hf-chat-config") setTimeout(() => { falhouEm = 0; if (quer()) preparar(); conferir(); }, 60); });
  if (op.naAba()) setTimeout(preparar, 0); // abrindo já em Mensagens
  matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", () => setTimeout(preparar, 60));
  return { conferir, preparar, mudou, lado, ligada: quer, chegando, topo: () => { if (visivel === "lista") P.topo().catch(() => {}); return !!visivel; }, filtrar: (f) => { if (pronta) P.filtrar({ filtro: f }).catch(() => {}); }, visivel: () => visivel,
    // Para a conversa (conversa-nativa.js, no quadro do Mensagens).
    app: { cobre: () => pronta && convApp && !!visivel, conversaLigada: () => pronta && convApp, conversaAMostra: (id) => pronta && convApp && visivel === "c:" + id, conversa: (o) => { if (pronta && convApp) P.conversa({ m: o }).catch(() => {}); }, midia: (o) => P.midia(o) } };
}
