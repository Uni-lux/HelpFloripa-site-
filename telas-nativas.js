// Telas da rede desenhadas pelo app do Android (TelasPlugin.java / TelaRetrato.java, 25/12/2026), vistas pela casca (rede-app.js): as páginas
// do quadro do Perfil que chamam ligarTelaNativa (o seu Perfil, as Configurações e o Meu diário).
// Mesmo combinado do Mensagens (msgs-nativa.js): a tela do app fica POR CIMA do quadro e acima da barra de baixo, que continua a da página;
// tocar, deslizar e voltar mostram sempre a mesma. O desenho vem da própria página (tela-nativa.js): um modelo só.
// O app guarda a última cópia do seu Perfil: ele abre na hora, e a página assume quando termina de carregar.
import { camadaAberta } from "./deslizar-flash.js?v=32";
import { nativaLigada } from "./msgs-nativa.js?v=22";

// false = o Perfil e as Configurações da página, como antes (vale sem app novo); true = junto com o Mensagens do app.
const PERFIL_NATIVO = true;

// Quadro → páginas dele que o app desenha (página → nome da tela; a 1ª é a da aba).
const QUADROS = {
  perfil: { "usuarios.html": "perfil", "configuracoes.html": "config", "social.html": "social" },
  pagina: { "suporte.html": "suporte", "notas.html": "notas", "configuracoes.html": "config", "social.html": "social", "notificacoes.html": "avisos", "negocios.html": "negocios", "presentes.html": "presentes", "alertas.html": "help", "reclamacoes.html": "reclamacoes", "servicos.html": "servicos", "delivery.html": "delivery", "shopping.html": "shopping", "imoveis.html": "imoveis", "saude.html": "saude", "automotivo.html": "automotivo", /* 01/01/2027 */
    "ajuda.html": "ajuda", "seguranca.html": "seguranca", "sobre.html": "sobre", "termos.html": "termos", "privacidade.html": "privacidade", "contato.html": "contato", "diretrizes.html": "diretrizes", "como-ordenamos.html": "comoordenamos", "clientes.html": "clientes", "profissionais.html": "profissionais", "socios-parcerias.html": "sociosparcerias" }, // 27/12/2026: abertas por cima da aba (rede-app.js abrirPagina); servem para qualquer app com as telas
  mural: { "mural.html": "comunidade" }, // 27/12/2026
  inicio: { "index.html": "inicio" }, // 01/01/2027
  feed: { "feed.html": "diario" }, // e "explorar", no mesmo quadro (27/12/2026). 26/12/2026: precisa do app com TelaRetrato versão 2 (rolagem avisada, dois toques, vídeo)
};
const VERSAO_APP = { perfil: 1, feed: 2, mural: 2, inicio: 2, pagina: 1 };
const GUARDADAS = /^(perfil|diario)$/; // só destas o app guarda uma cópia (TelasPlugin.preparar)
const arq = (l) => l.pathname.split("/").pop();
let naFrente = null; // qual quadro está com a tela do app à vista (o app mostra uma por vez)

const cap = () => { try { return window.top.Capacitor?.isNativePlatform?.() ? window.top.Capacitor.Plugins?.TelasNativas || null : null; } catch { return null; } };

/** op: { id: "perfil" | "feed", quadro() → iframe, naAba(), livre(), escuro(), comecar(lado), mover(dx), terminar(vai, v) } */
export function ligarTelasNativas(op) {
  const TELAS = QUADROS[op.id], PAG = Object.keys(TELAS)[0], NOME = TELAS[PAG], eu = {};
  // Com endereço comprido é outra coisa (o perfil ou o diário de outra pessoa): fica na página. A aba do Meu diário não conta.
  // As de OUTRA pessoa (o perfil e o Meu diário dela) têm nome próprio, e o app não guarda o desenho: seria o da pessoa anterior.
  const OUTRA = /outr[ao]$/, dela = (l) => (op.id === "perfil" && /^\?perfil=[\w-]+$/.test(l.search)) || (op.id === "pagina" && arq(l) === "social.html" && /^\?uid=[\w-]+$/.test(l.search)) || (op.id === "pagina" && arq(l) === "reclamacoes.html" && /[?&](pessoa|negocio|aba)=/.test(l.search));
  const daTela = (l) => !!TELAS[arq(l)] && (dela(l) || (op.id === "pagina" && /^(suporte|notas|notificacoes|negocios|alertas|reclamacoes|servicos|delivery|shopping|imoveis|saude|automotivo|ajuda|seguranca|sobre|termos|privacidade|contato|diretrizes|comoordenamos|clientes|profissionais|socios-parcerias)\.html$/.test(arq(l))) || !l.search || (arq(l) === "social.html" && l.search === "?aba=conexoes") || (op.id === "inicio" && /^\?(origem|q)=/.test(l.search)) || (op.id === "feed" && /^\?aba=(diario|explorar|registros)$/.test(l.search)));
  let P = PERFIL_NATIVO ? cap() : null;
  let versao = 1, vidro = false, saindo = 0;
  const tem = {}; // telas que o app já tem para mostrar
  let pronta = false, chegou = 0, visivel = "", arrastando = false, preparando = null, tentou = false, folgaAte = 0, coberto = null, semDesenho = 0, base = 0, pendente = null, vigia = 0, falhouEm = 0;
  const ligada = () => !!P && nativaLigada();
  const ler = (k) => { try { return localStorage.getItem(k) || ""; } catch { return ""; } }, por = (k, v) => { try { localStorage.setItem(k, v); } catch {} };
  const w = () => { try { const j = op.quadro()?.contentWindow; return j && daTela(j.location) ? j : null; } catch { return null; } };
  const esquecer = () => { largarVidro(); pronta = false; visivel = ""; for (const k of Object.keys(tem)) delete tem[k]; cobrir(false); };
  // O quadro ainda está carregando a página da tela? (outra página nele: não)
  const chegando = () => {
    try {
      const q = op.quadro(); if (!q) return true;
      const j = q.contentWindow, l = j.location; if (l.href === "about:blank") { const s = (q.getAttribute("src") || "").split("?")[0]; return op.id === "pagina" ? daTela(new URL(q.getAttribute("src") || "", location.href)) : s.endsWith(PAG); }
      if (!daTela(l)) return false;
      return j.__hfTelaPronta !== true && !j.document.querySelector("#estadoErro:not([hidden])");
    } catch { return false; }
  };
  // Notas, Suporte, Reclamações e as institucionais não têm a barra de baixo: a tela do app vai até o fim. Fora desta lista, o app guardava o lugar de uma
  // barra que não existe e ficava um vazio preto embaixo (print do dono, 01/01/2027). Página nova sem barra: pôr aqui (t-faixa-baixo.mjs confere).
  const semBarra = () => /^(notas|suporte|reclamacoes|reclamacoesoutra|ajuda|seguranca|sobre|termos|privacidade|contato|diretrizes|comoordenamos|clientes|profissionais|sociosparcerias)$/.test(chegandoEm());
  const alturaBarra = () => { if (op.id === "pagina" && semBarra()) return 0; try { const r = w()?.document.getElementById("barraRede")?.getBoundingClientRect(); if (r?.height && innerHeight) { const x = r.height / innerHeight; por("hf-msgs-base", String(x)); return x; } } catch {} return Math.min(.3, Number(ler("hf-msgs-base")) || 0); };

  function preparar() {
    if (!ligada() || preparando || pronta || Date.now() - falhouEm < 60000) return preparando;
    const uid = w()?.firebaseAuth?.currentUser?.uid || ler("hf-msgs-uid"); if (!uid) return null;
    return (preparando = (async () => {
      try { const r = await P.preparar({ uid, escuro: op.escuro(), base: base = alturaBarra(), tela: NOME }); if (r?.ok && (Number(r.v) || 1) < VERSAO_APP[op.id]) { P = null; return; } if (r?.ok) { versao = Number(r.v) || 1; pronta = true; if (GUARDADAS.test(NOME)) tem[NOME] ||= r.copia === true; } }
      catch { falhouEm = Date.now(); } finally { preparando = null; }
      if (pronta) { try { w()?.__hfTelaTudo?.(); } catch {} }
      conferir();
    })());
  }
  // Que tela a página que está carregando vai mostrar (o quadro novo ainda está vazio: pelo endereço pedido).
  const chegandoEm = () => { try { const q = op.quadro(), j = q.contentWindow.location, l = j.href === "about:blank" ? new URL(q.getAttribute("src") || "", location.href) : j; if (dela(l)) return op.id === "perfil" ? "outro" : arq(l) === "reclamacoes.html" ? "reclamacoesoutra" : "socialoutra"; return op.id === "feed" && /^\?aba=explorar$/.test(l.search) ? "explorar" : TELAS[arq(l)] || ""; } catch { return ""; } };
  const lembra = (u) => !!P && pronta && ligada() && daTela(u) && !dela(u) && !/[?&]q=/.test(u.search) && !!tem[TELAS[arq(u)]];
  // Enquanto a página carrega: a tela dela que o app já tem ou, indo do Perfil para as Configurações, a que estava (sem piscar); por até 9 s.
  const modo = () => {
    try {
      if (chegando()) { chegou ||= Date.now(); const t = chegandoEm() || NOME; return tem[t] && !OUTRA.test(t) ? t : tem[visivel] && Date.now() - chegou < 9000 ? visivel : ""; }
      chegou = 0; const t = w()?.__hfTelaModo?.() || ""; if (!t || tem[t]) { semDesenho = 0; return t; }
      // Pronta, mas o 1º desenho dela ainda vem a caminho: fica a de antes (aparecia a página por um instante).
      semDesenho ||= Date.now(); if (tem[visivel] && Date.now() - semDesenho < 1500) { setTimeout(conferir, 120); return visivel; }
      return "";
    } catch { return ""; }
  };
  // Com a tela do app por cima a página não se desenha (e não recebe toques), mas continua medida e viva por baixo.
  // O estilo vai junto daqui: cada página tem o seu CSS, e a que não tinha a regra (o Meu diário) recebia os toques por baixo.
  const COBRE = "html.app-cobre body>:is(header,main,.topo,.pagina,.toast){opacity:0!important;transition:none!important}html.app-cobre body>:is(header,main,.topo,.pagina,.toast),html.app-cobre body>:is(header,main,.topo,.pagina) *{pointer-events:none!important}html.app-vidro,html.app-vidro body{background:transparent!important}html.app-vidro{color-scheme:normal!important}/* esquema diferente do da casca = o navegador pinta um fundo no quadro */html.app-vidro.app-cobre body>.toast{opacity:1!important}";
  function cobrir(sim) { try { const d = w()?.document.documentElement || null; if (sim && d && !d.querySelector("#hfCobre")) { const e = d.ownerDocument.createElement("style"); e.id = "hfCobre"; e.textContent = COBRE; d.appendChild(e); } if (coberto && coberto !== d) coberto = null; if (d && (sim || coberto)) d.classList.toggle("app-cobre", sim); coberto = sim ? d : null; } catch {} }
  // Troca sem piscar (print do dono, 26/12/2026: abrir o duo dava "uma piscada rápida"): a página só se apaga DEPOIS que a tela do app está à vista, e a
  // tela do app só sai depois que a página voltou a se desenhar. Antes, por um instante, não havia nenhuma das duas.
  let troca = 0, entrando = false;
  const doisQuadros = (fn) => { let foi = false; const vai = () => { if (!foi) { foi = true; fn(); } }; requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(vai, 16))); setTimeout(vai, 160); };
  function conferir() {
    if (!P) return;
    if (!ligada()) { if (pronta) { esquecer(); P.desligar().catch(() => {}); } return; }
    if (arrastando) return;
    const sim = pronta && op.naAba() && op.livre() && !camadaAberta() && Date.now() > folgaAte ? modo() : "";
    if (!pronta) preparar();
    if (sim && chegando()) vigiar();
    // Janela, comentários, duo... abertos na página: a tela do app não sai, fica parada por baixo dela (26/12/2026, vídeo do dono: na troca as letras
    // "pulavam"). Precisa do app com a versão 3 desta peça; nos outros, a troca de antes.
    if (!sim && visivel && versao >= 3 && !entrando && pronta && op.naAba() && op.livre() && !camadaAberta() && Date.now() > folgaAte && camada() === visivel) { abrirVidro(); return; }
    if (vidro) { if (sim && sim === visivel) { fecharVidro(); return; } largarVidro(); }
    if (sim === visivel) { if (!entrando) cobrir(!!sim); return; }
    visivel = sim; const vez = ++troca; entrando = !!sim; if (!sim) cobrir(false);
    if (sim) { try { w()?.__hfMostrarTopo?.(); } catch {} base = alturaBarra(); naFrente = eu; P.mostrar({ tela: sim, base }).then(() => doisQuadros(() => { if (vez === troca) { entrando = false; cobrir(true); } }), () => { entrando = false; esquecer(); }); } else if (naFrente === eu) doisQuadros(() => { if (vez === troca && naFrente === eu) { naFrente = null; P.esconder().catch(() => {}); } });
  }
  const camada = () => { try { return w()?.__hfTelaCamada?.() || ""; } catch { return ""; } };
  // Só a janela se desenha na página; o resto fica transparente e mostra a tela do app, que passa para trás.
  let docVidro = null;
  function transparente(sim) {
    try { if (sim) docVidro = w()?.document.documentElement || null; docVidro?.classList.toggle("app-vidro", sim); if (!sim) docVidro = null; } catch { docVidro = null; }
    document.documentElement.classList.toggle("app-vidro", sim);
    // Numa página aberta por cima da aba (Notas, Suporte...), a aba de baixo aparecia através dela: ao escrever uma nota, atrás vinha a lista do Mensagens
    // (vídeo do dono, 27/12/2026). Só o quadro da janela se desenha.
    const meu = sim ? op.quadro() : null; for (const q of document.querySelectorAll(".hf-quadro")) q.classList.toggle("fora-vidro", !!meu && q !== meu);
  }
  function abrirVidro() {
    clearTimeout(saindo); saindo = 0; if (vidro) return;
    vidro = true; const vez = ++troca; cobrir(true); transparente(true);
    doisQuadros(() => { if (vidro && vez === troca) P.vidro({ sim: true }).catch(() => { versao = 2; largarVidro(); conferir(); }); });
  }
  // A janela ainda está sumindo (animação dela): a tela do app só volta para a frente depois.
  function fecharVidro() {
    if (saindo) return;
    saindo = setTimeout(() => { saindo = 0; if (!vidro || camada()) return; vidro = false; const vez = ++troca; P.vidro({ sim: false }).then(() => { if (mudouTam && visivel && !vidro) P.mostrar({ tela: visivel, base: base = alturaBarra() }).catch(() => {}); mudouTam = false; doisQuadros(() => { if (!vidro && vez === troca) transparente(false); }); }, () => transparente(false)); conferir(); }, 240);
  }
  function largarVidro() { clearTimeout(saindo); saindo = 0; if (!vidro) return; vidro = false; troca++; transparente(false); }
  // A página chegou: assume, e recebe o que a pessoa já tocou na cópia.
  function vigiar() {
    if (vigia) return; let n = 0;
    vigia = setInterval(() => {
      if (visivel && !arrastando) cobrir(true); // um toque enquanto a página nova carrega também não pode acertar nela
      if (chegando() && ++n < 500) return;
      clearInterval(vigia); vigia = 0; const o = pendente; pendente = null;
      try { w()?.__hfTelaTudo?.(); } catch {}
      if (o && Date.now() - o.em < 15000) setTimeout(() => { try { w()?.__hfTelaDoApp?.(o); } catch {} }, 150);
      conferir();
    }, 120);
  }
  // Pedidos da tela do app.
  let vezArrasto = false, telaArrasto = "", solta = 0;
  const doApp = (o) => {
    if (!o || typeof o !== "object") return;
    // O dedo para o lado troca as abas de cima (e, no Diário, abre o Flash) dentro da própria página: a tela do app fica transparente e a página, igual por
    // baixo, faz o gesto dela.
    if (/^arrasto/.test(o.acao)) {
      if (o.acao === "arrastoComecou") { if (visivel !== NOME || chegando()) return; clearTimeout(solta); arrastando = true; cobrir(false); try { w()?.__hfTelaDoApp?.({ acao: "rolou", y: o.y }); } catch {} vezArrasto = op.comecar(o.lado) === true; if (vezArrasto) doisQuadros(() => { if (arrastando) P.transparente({ sim: true }).catch(() => {}); }); /* só depois de a página estar desenhada: aparecia tudo preto */ else { arrastando = false; cobrir(true); } return; }
      if (!vezArrasto) return;
      if (o.acao === "arrasto") op.mover((Number(o.p) || 0) * innerWidth);
      else if (o.acao === "arrastoFim") { vezArrasto = false; op.terminar(o.vai === true, Number(o.v) || 0); const volta = () => { try { if (w()?.document.querySelector(".df-painel.flash")) { solta = setTimeout(volta, 150); return; } } catch {} /* abrindo a câmera: o Diário não volta no meio */ arrastando = false; /* o desenho novo vai antes de a tela voltar */ try { w()?.__hfTelaJa?.(); } catch {} visivel = "?"; conferir(); }; solta = setTimeout(volta, 480); }
      return;
    }
    if (chegando()) { if (o.acao === "puxar") P.receber({ m: { tela: visivel || NOME, puxou: 1 } }).catch(() => {}); else if (/^(toque|segurar)$/.test(o.acao) && o.nome && visivel === (chegandoEm() || NOME)) pendente = { ...o, em: Date.now() }; vigiar(); return; }
    try { w()?.__hfTelaDoApp?.(o); } catch (e) { console.warn("[Telas do app]", e); }
  };
  // No deslize a tela anda junto com o quadro. f = posição em larguras; null = acabou.
  function lado(f) {
    if (!pronta || !window.HFNativo?.telaLado) return;
    if (f === null) { if (arrastando) { arrastando = false; visivel = "?"; conferir(); } return; }
    if (!arrastando) { telaArrasto = op.livre() ? modo() : ""; if (!telaArrasto) return; arrastando = true; naFrente = eu; cobrir(true); }
    window.HFNativo.telaLado(telaArrasto, f);
  }
  // Com uma janela da página por cima (vidro), "mostrar" traria a tela do app para a frente dela: o teclado abria (a página muda de tamanho) e o Diário cobria
  // o formulário de publicar (prints do dono, 26/12/2026). Fica para quando a janela fechar.
  let mudouTam = false;
  addEventListener("resize", () => { if (vidro || saindo) { mudouTam = true; return; } if (visivel && P) P.mostrar({ tela: visivel, base: base = alturaBarra() }).catch(() => {}); });
  addEventListener("storage", (e) => { if (e.key === "hf-msgs-nativa") setTimeout(() => { falhouEm = 0; conferir(); }, 60); });
  new MutationObserver(() => conferir()).observe(document.body, { childList: true });
  // A página de cima fechou. O último desenho dela fica no app: na próxima vez aparece na hora, até o novo chegar.
  const fechou = () => { esquecerJanela(); };
  function esquecerJanela() { largarVidro(); for (const k of Object.keys(tem)) if (OUTRA.test(k)) delete tem[k]; clearInterval(vigia); vigia = 0; pendente = null; chegou = semDesenho = 0; entrando = false; coberto = null; if (visivel) { visivel = ""; const vez = ++troca; if (naFrente === eu) doisQuadros(() => { if (vez === troca && naFrente === eu) { naFrente = null; P?.esconder().catch(() => {}); } }); } } // idem: sumia antes de a aba de baixo aparecer
  return { conferir, preparar, fechou, lembra, lado, visivel: () => visivel, doApp, dono: () => naFrente === eu && !!visivel,
    app: P && {
      ligada: () => ligada() && pronta, v: () => versao, /* 4 = o app anda com a lista entre as abas e cuida do baralho */ andando: () => arrastando || !!document.body.classList.contains("girando"), conferir, cobre: (t) => pronta && !vidro && !!visivel && visivel === t,
      manda: (o) => { if (!pronta) return; P.receber({ m: o }).catch(() => {}); if (o.b && !tem[o.tela]) { tem[o.tela] = true; setTimeout(conferir, 0); } },
      esquecer: (t) => { delete tem[t]; }, // outra pessoa na mesma tela: o desenho que o app tem não vale mais
      folga: (ms) => { folgaAte = Date.now() + ms; conferir(); setTimeout(conferir, ms + 50); }
    } };
}
