// =====================================================
// Como chegar, dentro do Help Floripa (23/12/2026): mapa com o caminho desenhado, tempo, distância, passo a passo e
// "Acompanhar" (o ponto anda com a pessoa e o caminho se refaz se ela sair dele). Não abre o app de GPS; quem quiser
// a navegação com voz tem o atalho para o Google Maps ou o Waze no fim da lista.
// abrirPercurso({ destino: { lat, lng, nome, sub }, soVer, toast }) → { moverDestino(p), fechar }.
// A partida é a localização do aparelho (só com a permissão) ou um endereço digitado. A posição só vai para o serviço
// de rotas (mapa-vivo.js) para desenhar o caminho; nada é gravado.
// =====================================================
import { criarMapa, buscarPercurso, buscarEndereco, metrosEntre, linkNavegar } from "./mapa-vivo.js?v=9";
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
const TR = {
  voltar: '<path d="m15 5-7 7 7 7"/>', carro: '<path d="M5 16v2M19 16v2M4 16h16v-4l-2-5H6l-2 5z"/><path d="M4 12h16"/><circle cx="7.5" cy="14" r=".6"/><circle cx="16.5" cy="14" r=".6"/>',
  moto: '<circle cx="5.5" cy="16.5" r="3"/><circle cx="18.5" cy="16.5" r="3"/><path d="M8.5 16.5h5l3-6h-3.5M9 11h4l1.5 3M15 6.5h2.5l1 4"/>',
  pe: '<circle cx="13" cy="4.5" r="1.8"/><path d="m10 21 2-6-2-3 1-4 3 2 3 1M12 15l3 3 1 3M8 12l1-3 2-1"/>',
  bike: '<circle cx="5.5" cy="16.5" r="3.5"/><circle cx="18.5" cy="16.5" r="3.5"/><path d="M5.5 16.5 9 9h6l3.5 7.5M9 9l4 7.5L15 9M8 6.5h2.5M14 6h2"/>',
  esq: '<path d="M18 20v-7a3 3 0 0 0-3-3H6"/><path d="m10 6-4 4 4 4"/>', dir: '<path d="M6 20v-7a3 3 0 0 1 3-3h9"/><path d="m14 6 4 4-4 4"/>', reto: '<path d="M12 21V4M6 10l6-6 6 6"/>',
  fim: '<path d="M6 21V4h11l-2.5 4L17 12H6"/>', alvo: '<circle cx="12" cy="12" r="6"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>', seta: '<path d="m6 9 6 6 6-6"/>', ir: '<path d="M4 11 20 4l-7 16-2.5-6.5z"/>', lupa: '<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>'
};
const ic = (n, c = "pcr-i") => { const s = el("span", c); s.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${TR[n]}</svg>`; return s; };
import { vigiarGps, criarTrajeto } from "./gps.js?v=1";
const MODOS = [["carro", "Carro"], ["moto", "Moto"], ["pe", "A pé"], ["bike", "Bicicleta"]];
export const textoMetros = (m) => (m < 1000 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(m < 10000 ? 1 : 0).replace(".", ",")} km`);
export const textoMin = (min) => { const m = Math.max(1, Math.round(min)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${String(m % 60).padStart(2, "0")} min` : ""}`; };
const valido = (p) => !!p && Number.isFinite(p.lat) && Number.isFinite(p.lng) && Math.abs(p.lat) <= 85 && Math.abs(p.lng) <= 180;

const CSS = `
.pcr-tela { position: fixed; inset: 0; z-index: 9050; display: flex; flex-direction: column; background: var(--bg, #000); color: var(--text, #fff); }
.pcr-tela [hidden] { display: none !important; }
.pcr-i svg { width: 22px; height: 22px; display: block; }
.pcr-topo { display: flex; align-items: center; gap: 6px; padding: calc(6px + var(--sat, env(safe-area-inset-top, 0px))) 10px 6px 4px; background: var(--panel, #0f161b); border-bottom: 1px solid var(--line, #213038); }
.pcr-topo > div { flex: 1; min-width: 0; display: grid; }
.pcr-topo b { font-size: 16.5px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pcr-topo small { font-size: 12.5px; color: var(--muted, #8ea0ab); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pcr-bt { width: 44px; height: 44px; flex: none; border: 0; border-radius: 50%; background: none; color: inherit; display: grid; place-items: center; cursor: pointer; touch-action: manipulation; }
.pcr-bt:active { background: var(--panel-2, #151f25); }
.pcr-mapa-box { position: relative; flex: 1; min-height: 160px; }
.pcr-mapa { position: absolute; inset: 0; background: var(--panel-2, #151f25); }
.pcr-mapa.pcr-sem::after { content: "O mapa não carregou. O caminho continua embaixo."; position: absolute; inset: 0; display: grid; place-items: center; padding: 24px; text-align: center; color: var(--muted, #8ea0ab); }
.pcr-centro { position: absolute; z-index: 1100; right: 12px; bottom: 12px; width: 46px; height: 46px; border: 0; border-radius: 50%; display: grid; place-items: center; background: #fff; color: #10212b; box-shadow: 0 4px 14px rgba(0,0,0,.35); cursor: pointer; }
.pcr-agora { position: absolute; z-index: 1100; left: 10px; right: 10px; top: 10px; display: flex; align-items: center; gap: 12px; padding: 12px 14px; border-radius: 16px; background: #0b7cb3; color: #fff; box-shadow: 0 6px 20px rgba(0,0,0,.35); }
.pcr-agora .pcr-i svg { width: 32px; height: 32px; }
.pcr-agora div { min-width: 0; display: grid; }
.pcr-agora b { font-size: 16px; line-height: 1.25; }
.pcr-agora small { font-size: 13px; opacity: .9; }
.pcr-pe { background: var(--panel, #0f161b); border-top: 1px solid var(--line, #213038); padding: 10px 14px calc(12px + var(--sab, env(safe-area-inset-bottom, 0px))); max-height: 62%; overflow: auto; overscroll-behavior: contain; }
.pcr-modos { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; margin-bottom: 10px; }
.pcr-modos button { min-height: 44px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 1px; border: 1px solid transparent; border-radius: 12px; background: var(--panel-2, #151f25); color: var(--muted, #8ea0ab); font: inherit; font-size: 11.5px; font-weight: 700; cursor: pointer; }
.pcr-modos button[aria-pressed="true"] { color: var(--accent, #00adee); border-color: currentColor; }
.pcr-de { width: 100%; display: flex; align-items: center; gap: 9px; min-height: 42px; padding: 0 12px; margin-bottom: 10px; border: 1px solid var(--line, #213038); border-radius: 12px; background: none; color: inherit; font: inherit; font-size: 14px; text-align: left; cursor: pointer; }
.pcr-de::before { content: ""; width: 10px; height: 10px; flex: none; border-radius: 50%; background: #2563ff; border: 2px solid #fff; box-shadow: 0 0 0 1px #2563ff; }
.pcr-de span:first-of-type { flex: 1; min-width: 0; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.pcr-de em { font-style: normal; font-weight: 700; font-size: 12.5px; color: var(--accent, #00adee); }
.pcr-busca { display: grid; gap: 6px; margin-bottom: 10px; }
.pcr-busca input { width: 100%; min-height: 44px; padding: 0 12px; border-radius: 12px; border: 1px solid var(--line, #213038); background: var(--input, #121b21); color: inherit; font: inherit; font-size: 16px; }
.pcr-busca button { display: grid; gap: 1px; width: 100%; padding: 9px 4px; border: 0; border-bottom: 1px solid var(--line, #213038); background: none; color: inherit; font: inherit; font-size: 14.5px; text-align: left; cursor: pointer; }
.pcr-busca button small { color: var(--muted, #8ea0ab); font-size: 12.5px; }
.pcr-resumo { display: flex; align-items: baseline; flex-wrap: wrap; gap: 2px 10px; }
.pcr-resumo b { font-size: 24px; letter-spacing: -.01em; }
.pcr-resumo span { color: var(--muted, #8ea0ab); font-size: 14.5px; }
.pcr-nota { margin: 4px 0 0; color: var(--muted, #8ea0ab); font-size: 13.5px; line-height: 1.45; }
.pcr-acoes { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 12px; }
.pcr-acoes button { min-height: 46px; display: flex; align-items: center; justify-content: center; gap: 8px; border-radius: 13px; border: 1px solid var(--line, #213038); background: none; color: inherit; font: inherit; font-size: 14.5px; font-weight: 700; cursor: pointer; }
.pcr-acoes button.pri { border: 0; background: var(--accent-strong, #0087c2); color: #fff; }
.pcr-acoes button:only-child, .pcr-acoes .todo { grid-column: 1 / -1; }
.pcr-acoes .pcr-i svg { width: 18px; height: 18px; }
.pcr-passos { list-style: none; margin: 12px 0 0; padding: 0; }
.pcr-passos li { display: flex; align-items: flex-start; gap: 12px; padding: 10px 0; border-top: 1px solid var(--line, #213038); font-size: 14.5px; line-height: 1.35; }
.pcr-passos li small { display: block; color: var(--muted, #8ea0ab); font-size: 12.5px; }
.pcr-passos .pcr-i { color: var(--muted, #8ea0ab); }
.pcr-fora { display: flex; flex-wrap: wrap; gap: 4px 14px; margin-top: 12px; font-size: 13px; color: var(--muted, #8ea0ab); }
.pcr-fora a { color: var(--accent, #00adee); font-weight: 700; padding: 4px 0; }
@media (min-width: 900px) { .pcr-pe { max-width: 720px; width: 100%; margin: 0 auto; border-radius: 16px 16px 0 0; } }
`;
function estilo() { if (!document.getElementById("pcrCss")) { const s = el("style"); s.id = "pcrCss"; s.textContent = CSS; document.head.appendChild(s); } }

export function abrirPercurso({ destino, soVer = false, toast = () => {}, aoFechar } = {}) {
  estilo();
  document.querySelector(".pcr-tela")?._fechar?.();
  let alvo = { ...destino }, eu = null, de = null, modo = "carro", rota = null, mapa = null, vigia = null, vez = 0, pedindo = false;
  let acompanhando = false, sinal = "", espera = 8000, ultimaBusca = 0, trava = null, chegou = false, semGps = "", ultimoAlvo = { ...destino };
  try { const m = localStorage.getItem("hf-percurso-modo"); if (MODOS.some(([k]) => k === m)) modo = m; } catch {}

  const tela = el("div", "pcr-tela"); tela.setAttribute("role", "dialog"); tela.setAttribute("aria-modal", "true"); tela.setAttribute("aria-label", "Como chegar"); tela.dataset.semDeslizar = ""; tela.dataset.semPuxar = ""; tela.tabIndex = -1;
  const topo = el("div", "pcr-topo"), bVoltar = el("button", "pcr-bt"); bVoltar.type = "button"; bVoltar.dataset.fechar = ""; bVoltar.setAttribute("aria-label", "Voltar"); bVoltar.append(ic("voltar"));
  const nomes = el("div"), tit = el("b"), sub = el("small"); nomes.append(tit, sub); topo.append(bVoltar, nomes);
  const caixa = el("div", "pcr-mapa-box"), mapaEl = el("div", "pcr-mapa");
  const agora = el("div", "pcr-agora"); agora.hidden = true; agora.setAttribute("aria-live", "polite");
  const centro = el("button", "pcr-centro"); centro.type = "button"; centro.setAttribute("aria-label", "Ver o caminho todo"); centro.append(ic("alvo"));
  caixa.append(mapaEl, agora, centro);
  const pe = el("div", "pcr-pe"); tela.append(topo, caixa, pe);
  document.body.appendChild(tela); tela.focus({ preventScroll: true });
  const titulo = () => { tit.textContent = alvo.nome || "Destino"; sub.textContent = alvo.sub || ""; sub.hidden = !alvo.sub; };
  titulo();

  // ----- painel de baixo -----
  const modos = el("div", "pcr-modos");
  MODOS.forEach(([k, n]) => { const b = el("button"); b.type = "button"; b.dataset.modo = k; b.append(ic(k), document.createTextNode(n)); b.addEventListener("click", () => { if (modo === k) return; modo = k; try { localStorage.setItem("hf-percurso-modo", k); } catch {} pintarModos(); tracar(true); }); modos.append(b); });
  const pintarModos = () => modos.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.modo === modo)));
  const deBt = el("button", "pcr-de"); deBt.type = "button"; const deTx = el("span"), deMudar = el("em", null, "Mudar"); deBt.append(deTx, deMudar);
  const busca = el("div", "pcr-busca"); busca.hidden = true;
  const campo = el("input"); campo.type = "search"; campo.placeholder = "Sair de qual endereço?"; campo.setAttribute("aria-label", "Endereço de partida"); const achados = el("div"); busca.append(campo, achados);
  const resumo = el("div", "pcr-resumo"), nota = el("p", "pcr-nota"), acoes = el("div", "pcr-acoes"), passos = el("ol", "pcr-passos"), fora = el("div", "pcr-fora");
  passos.hidden = true;
  pe.append(modos, deBt, busca, resumo, nota, acoes, passos, fora);
  const botao = (rot, icone, cls, fn) => { const b = el("button", cls); b.type = "button"; if (icone) b.append(ic(icone)); b.append(document.createTextNode(rot)); b.addEventListener("click", fn); acoes.append(b); return b; };
  let tela0 = "";
  const textosDaRota = () => {
    const min = rota.minAgora ?? rota.min, m = rota.mAgora ?? rota.km * 1000;
    return [textoMin(min), `${textoMetros(m)} · chega às ${new Date(Date.now() + min * 60000).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`];
  };
  function pintar(estado) {
    // A cada leitura do GPS só os números mudam: refazer os botões de segundo em segundo comia o toque.
    const igual = !estado && rota?.real ? [modo, acompanhando, passos.hidden, !!de, !!eu, acompanhando && sinal, rota.passos.length > 0, alvo.lat, alvo.lng].join("|") : "";
    if (igual && igual === tela0 && resumo.children.length === 2) { const [a, b] = textosDaRota(); if (resumo.children[0].textContent !== a) resumo.children[0].textContent = a; if (resumo.children[1].textContent !== b) resumo.children[1].textContent = b; return; }
    tela0 = igual;
    [modos, deBt, resumo].forEach((x) => { x.hidden = estado === "ver"; });
    if (estado === "ver") busca.hidden = true;
    deTx.textContent = de ? de.nome : eu ? "Minha localização" : semGps ? "Escolha de onde você sai" : "Procurando a sua localização…";
    acoes.replaceChildren(); resumo.replaceChildren(); nota.textContent = ""; nota.hidden = true;
    const dizer = (t) => { nota.textContent = t; nota.hidden = false; };
    if (estado === "ver") botao("Como chegar", "ir", "pri", comecar);
    else if (estado === "semgps") {
      dizer(semGps);
      botao("Usar minha localização", "alvo", "pri", ligarGps); botao("Digitar o endereço", "lupa", "", abrirBusca);
    } else if (estado === "lendo") { resumo.append(el("span", null, eu || de ? "Traçando o caminho…" : "Procurando a sua localização…")); }
    else if (estado === "chegou") { resumo.append(el("b", null, "Você chegou")); botao("Concluir", "fim", "pri", fechar); }
    else if (rota?.real) {
      const [t1, t2] = textosDaRota(); resumo.append(el("b", null, t1), el("span", null, t2));
      if (acompanhando && sinal !== "bom" && sinal) dizer(sinal === "perdido" ? "Sem sinal do GPS. Procurando de novo…" : "Sinal do GPS fraco: a posição pode ficar imprecisa.");
      if (!de && eu) botao(acompanhando ? "Parar" : "Acompanhar", "ir", acompanhando ? "" : "pri", () => acompanhar(!acompanhando));
      if (rota.passos.length) botao(passos.hidden ? "Passo a passo" : "Fechar a lista", "seta", "", () => { passos.hidden = !passos.hidden; pintar(); if (!passos.hidden) passos.scrollIntoView({ block: "nearest" }); });
    } else if (rota) {
      resumo.append(el("b", null, textoMetros(rota.km * 1000)), el("span", null, "em linha reta"));
      dizer(navigator.onLine === false ? "Sem internet para traçar o caminho pelas ruas." : "Não deu para traçar o caminho pelas ruas agora.");
      botao("Tentar de novo", "ir", "pri todo", () => tracar(true));
    }
    const temDest = estado !== "ver" && estado !== "chegou";
    fora.hidden = !temDest;
    if (temDest && !fora.childNodes.length) {
      fora.append(el("span", null, "Navegação com voz:"));
      [["google", "Google Maps"], ["waze", "Waze"]].forEach(([k, n]) => { const a = el("a", null, n); a.dataset.app = k; a.target = "_blank"; a.rel = "noopener"; fora.append(a); });
    }
    fora.querySelectorAll("a").forEach((a) => { a.href = linkNavegar(alvo, a.dataset.app); });
  }
  function pintarPassos() {
    passos.replaceChildren(...(rota?.passos || []).map((p) => { const li = el("li"), d = el("div", null, p.texto); if (p.m >= 5) d.append(el("small", null, textoMetros(p.m))); li.append(ic(p.virar), d); return li; }));
    if (!rota?.passos?.length) passos.hidden = true;
  }

  // ----- caminho -----
  const partida = () => de || eu;
  function enquadrar() { if (!mapa) return; const p = partida(); mapa.enquadrar(rota?.pontos?.length ? [...rota.pontos.map(([lat, lng]) => ({ lat, lng })), alvo] : [p, alvo], { cima: 60, baixo: 10, zoomMax: 17 }); }
  async function tracar(mostrarTudo) {
    const a = partida(), n = ++vez;
    if (!a) { pintar(semGps ? "semgps" : "lendo"); return; }
    ultimaBusca = Date.now(); ultimoAlvo = { ...alvo }; pedindo = true;
    if (!rota || mostrarTudo) { rota = null; pintar("lendo"); }
    const r = await buscarPercurso(a, alvo, modo);
    if (n !== vez || !tela.isConnected) return; // trocou de modo ou de partida no meio
    pedindo = false;
    // Acompanhando e a internet falhou: continua com o caminho que já tinha.
    if (!r.real && rota?.real && !mostrarTudo) { espera = Math.min(60000, espera * 2); return; }
    espera = 8000; rota = { ...r }; pintarPassos();
    if (r.real) { // onde fica cada virada, somando os trechos (pela posição, a ida e a volta na mesma rua se confundiam)
      rota.traj = criarTrajeto(r.pontos); const soma = r.passos.reduce((t, x) => t + x.m, 0) || 1; let a = 0;
      rota.passos.forEach((x) => { x.s = a / soma * rota.traj.total; a += x.m; });
    }
    mapa?.desenharRota(r.pontos, { reta: !r.real });
    if (mapa && de) mapa.marcar("de", "origem", de); else mapa?.tirar("de");
    andar();
    if (mostrarTudo && !acompanhando) enquadrar();
  }
  // Cada leitura do GPS: quanto falta, qual é a próxima virada e se saiu do caminho.
  function andar() {
    if (chegou) return;
    if (!rota) return;
    if (!rota.real || de || !eu) { pintar(); return; }
    const t = rota.traj, antesS = t.onde()?.s ?? 0, l = t.casar(eu);
    const k = l.falta / (t.total || 1); rota.mAgora = rota.km * 1000 * k; rota.minAgora = rota.min * k;
    if (acompanhando) {
      if (metrosEntre(eu, alvo) < Math.max(30, Math.min(60, eu.precisao || 0)) || (l.falta < 25 && l.naRota)) { chegou = true; acompanhar(false); agora.hidden = true; pintar("chegou"); return; }
      if (l.naRota) mapa?.andarNaRota("eu", t, antesS, l.s, 1000); else mapa?.mover("eu", eu, { ms: 1000 });
      // Próxima virada: a primeira que ainda está à frente.
      const prox = rota.passos.find((x, i) => i > 0 && x.s > l.s + 5) || rota.passos.at(-1);
      if (prox) {
        const ate = Math.max(0, prox.s - l.s);
        agora.replaceChildren(ic(prox.virar), el("div")); agora.lastChild.append(el("b", null, prox.virar === "fim" ? "Chegando ao destino" : prox.texto), el("small", null, ate < 15 ? "Agora" : `Em ${textoMetros(ate)}`)); agora.hidden = false;
      }
      // Saiu do caminho de verdade: refaz a partir de onde está.
      if (l.fora && !pedindo && Date.now() - ultimaBusca > espera) tracar(false);
    }
    pintar();
  }

  // ----- localização -----
  function ligarGps() {
    semGps = ""; if (de) { de = null; mapa?.tirar("de"); rota = null; }
    if (!navigator.geolocation) { semGps = "Este aparelho não informa a localização. Digite de onde você sai."; pintar("semgps"); return; }
    vigia?.parar();
    if (!eu) pintar("lendo"); else tracar(true);
    vigia = vigiarGps({
      aoMover(novo) {
        if (!tela.isConnected) return;
        const primeira = !eu; eu = novo; semGps = "";
        if (mapa) {
          if (!mapa.posicao("eu")) mapa.marcar("eu", "eu", eu); else if (!acompanhando || !rota?.real || de) mapa.mover("eu", eu, { ms: 1000 });
          if (acompanhando && !mapa.solto) mapa.irPara(eu, Math.max(16, mapa.map.getZoom()));
        }
        if (de) return;
        if (primeira) tracar(true); else andar();
      },
      aoSinal(s) { sinal = s; if (tela.isConnected && acompanhando && !chegou) pintar(); },
      aoErro(e) {
        if (eu || de || !tela.isConnected) return;
        semGps = e?.code === 1 ? "Permita a localização para traçar o caminho de onde você está, ou digite de onde você sai." : "Não deu para achar a sua localização agora. Tente de novo ou digite de onde você sai.";
        pintar("semgps");
      }
    });
  }
  function comecar() { soVer = false; pintar("lendo"); ligarGps(); }
  async function acompanhar(sim) {
    acompanhando = sim; mapa?.prender(); if (!sim) { agora.hidden = true; if (rota?.real) mapa?.desenharRota(rota.pontos); }
    passos.hidden = true;
    centro.setAttribute("aria-label", sim ? "Voltar para onde estou" : "Ver o caminho todo");
    if (sim) { chegou = false; if (eu) mapa?.irPara(eu, 17); try { trava = await navigator.wakeLock?.request("screen"); if (!acompanhando) { trava?.release?.(); trava = null; } } catch {} }
    else { try { trava?.release?.(); } catch {} trava = null; if (!chegou) enquadrar(); }
    if (!chegou) andar();
  }
  const telaDeVolta = async () => { if (!document.hidden && acompanhando) { try { trava = await navigator.wakeLock?.request("screen"); } catch {} } };
  document.addEventListener("visibilitychange", telaDeVolta);
  centro.addEventListener("click", () => { mapa?.prender(); if (acompanhando && eu) mapa?.irPara(eu, 17); else enquadrar(); });

  // ----- outro ponto de partida -----
  let tm = 0, vezB = 0;
  function abrirBusca() { busca.hidden = false; achados.replaceChildren(); campo.value = ""; campo.focus({ preventScroll: true }); if (eu && de) sugerirEu(); }
  const sugerirEu = () => { const b = el("button", null, "Minha localização"); b.type = "button"; b.addEventListener("click", () => { busca.hidden = true; tela.focus({ preventScroll: true }); ligarGps(); }); achados.replaceChildren(b); };
  deBt.addEventListener("click", () => { if (busca.hidden) abrirBusca(); else busca.hidden = true; });
  campo.addEventListener("input", () => {
    clearTimeout(tm); const q = campo.value.trim(), n = ++vezB;
    if (q.length < 3) { achados.replaceChildren(); if (de) sugerirEu(); return; }
    tm = setTimeout(async () => {
      const r = await buscarEndereco(q, alvo).catch(() => []);
      if (n !== vezB || !tela.isConnected) return;
      achados.replaceChildren(...(r.length ? r.slice(0, 5).map((p) => { const b = el("button", null, p.nome); b.type = "button"; if (p.sub) b.append(el("small", null, p.sub)); b.addEventListener("click", () => { de = { lat: p.lat, lng: p.lng, nome: p.nome }; semGps = ""; busca.hidden = true; tela.focus({ preventScroll: true }); if (acompanhando) acompanhar(false); chegou = false; tracar(true); }); return b; }) : [el("p", "pcr-nota", navigator.onLine === false ? "Sem internet para buscar." : "Nada encontrado. Tente a rua e a cidade.")]));
    }, 450);
  });

  function fechar() {
    if (!tela.isConnected) return;
    vigia?.parar();
    try { trava?.release?.(); } catch {}
    document.removeEventListener("visibilitychange", telaDeVolta); clearTimeout(tm);
    acompanhando = false; tela.remove(); try { mapa?.destruir(); } catch {} aoFechar?.();
  }
  tela._fechar = fechar;
  bVoltar.addEventListener("click", fechar);
  tela.addEventListener("keydown", (e) => { if (e.key === "Escape") { e.stopPropagation(); fechar(); } });

  pintarModos();
  if (soVer) pintar("ver"); else comecar();
  criarMapa(mapaEl, { centro: alvo, zoom: 16 }).then((m) => {
    if (!tela.isConnected) { try { m.destruir(); } catch {} return; }
    mapa = m; m.marcar("alvo", "destino", alvo);
    if (eu) m.marcar("eu", "eu", eu);
    if (rota) { m.desenharRota(rota.pontos, { reta: !rota.real }); enquadrar(); }
  }).catch(() => mapaEl.classList.add("pcr-sem"));
  return {
    fechar,
    // Quem compartilha ao vivo está andando: o alvo anda junto e o caminho se refaz (≥ 80 m, no máximo a cada 20 s).
    moverDestino(p, texto) {
      if (!tela.isConnected || !valido(p)) return;
      alvo = { ...alvo, lat: p.lat, lng: p.lng, ...(texto != null ? { sub: texto } : {}) }; titulo();
      if (mapa) mapa.mover("alvo", alvo, { ms: 1500 });
      if (!soVer && partida() && !pedindo && !chegou && metrosEntre(ultimoAlvo, alvo) > 80 && Date.now() - ultimaBusca > 20000) tracar(false);
    }
  };
}
