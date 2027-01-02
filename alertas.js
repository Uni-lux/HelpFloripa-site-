// =====================================================
// SOS e alertas (alertas.html)
// SOS: pede ajuda ao seu Social (cartão no Mensagens) e a quem está perto; quem aceita aparece para todos ("Fulano já
// está ajudando"), sem duas pessoas indo à toa. Pets: RG do pet, perdido, encontrado e cruzamento de semelhança com
// aviso automático. Roubos e furtos: ocorrência (anônima se quiser), pistas anônimas e consulta de IMEI/placa/série.
// Veículos (18/11/2026): carro/moto com a placa guardada só com o dono, roubado → ocorrência + busca de anúncios.
// Perdidos (18/11/2026): a aba "pets" tem Pets | Pessoas (?quem=pessoas); desaparecidos/{id} com boletim e conferência.
// 27/12/2026: no estilo do app (e desenhada por ele): abas em texto, listas em linhas, só aparece a seção que tem algo e o botão principal fixo embaixo.
// Parâmetros: ?aba=sos|pets|roubos|veiculos, ?sos=novo|ID, ?pet=ID, ?achado=ID, ?ocorrencia=ID, ?consultar=X, #config.
// =====================================================
import { sosPerto } from "./sos-perto.js?v=59";
import { vigiarGps, metrosEntre } from "./gps.js?v=1";
import { gravarNaRede } from "./gravar-rede.js?v=1";
import { $, toast, erroAmigavel, fb, eu, dados, iniciarRede, mandarMensagem, montarBarraRede, escondido, abrirOpcoes } from "./rede.js?v=290";
import { confirmarHF } from "./confirmar.js?v=33";
import { comoChegar } from "./como-chegar.js?v=20";
import { minhaPosicao } from "./perto.js?v=3";
import {
  TIPOS_SOS, EMERGENCIAS, STATUS_SOS, sosVivo, TIPOS_OCORRENCIA, OBJETOS, normalizarId, identificadorOk, DICAS_OCORRENCIA,
  ESPECIES, CORES_PET, PORTES, PORTES_ESPECIE, nomePorte, STATUS_PET, rgPet, semelhanca, textoSemelhanca, AVISO_AUTOMATICO, MOSTRAR_A_PARTIR,
  distKm, geohash, vizinhos, RAIOS_ALERTA
} from "./alertas-base.js?v=3";
import { h, ic, icExtra, botao, ms, dataCurta, lerGps, garantirConversa, abrirTela as telaBase, avisarSom, semResposta, vazioRede, linha, grupo } from "./entregas-comum.js?v=55";
import { iconeEl, iconeSos, iconeEspecie } from "./icones-hf.js?v=4";
import { ligarTelaNativa } from "./tela-nativa.js?v=25";
import { irPagina } from "./quadro-rede.js?v=7";
import { abrirCadastroPet } from "./pet-cadastro.js?v=34";
import { TIPOS_VEICULO, STATUS_VEICULO, MARCAS, CORES_VEICULO, normalizarPlaca, placaOk, placaMercosul, placaAntiga, formasPlaca, formatarPlaca, hashPlaca, imeiOk, semelhancaVeiculo, textoSemelhancaVeiculo, PARECIDO_A_PARTIR, nomeVeiculo } from "./veiculos-base.js?v=1";
import { lerHelp, avisadosDe, textoHelp, textoTudoBem, blocoAvisarFora, resumoHelp, TIPOS_RAPIDO, abrirConfigHelp } from "./help-rede.js?v=31";
import { EM_BREVE } from "./em-breve.js?v=4";
import { anotarVazia, eraVazia } from "./rapido.js?v=2";
import { acaoRoubos, chamarFuncao } from "./funcoes.js?v=9";

// SOS em etapas (12/11/2026): 1) o Social na hora; 2) se ninguém do Social aceitar em ESCALAR_MIN minutos (ou na hora,
// se a pessoa não tem Social), quem está perto E a equipe de segurança do Help Floripa (chamado URGENTE no suporte).
const ESCALAR_MIN = 3;

const params = new URLSearchParams(location.search);
let aba = ["sos", "pets", "roubos", "veiculos"].includes(params.get("aba")) ? params.get("aba") : "sos";
// Roubos e Veículos guardados para a próxima atualização (em-breve.js): as abas somem e o link antigo cai no Help.
if (EM_BREVE.roubos && (aba === "roubos" || aba === "veiculos")) aba = "sos";
if (EM_BREVE.roubos) document.querySelectorAll('[data-aba="roubos"], [data-aba="veiculos"]').forEach((b) => b.remove());
let pos = null, buscandoPos = true, cfg = { raio: 10, sosArea: true, petsArea: true, roubosArea: true };
const paradas = [];
let secs = [], telaApp = null;
const corpo = () => $("alCorpo");
const abrirTela = (t) => { const r = telaBase(t); r.folha.classList.add("pr-folha", "ent", "al-folha"); return r; };
const km = (x) => (x == null ? "" : x < 1 ? `${Math.round(x * 1000)} m` : `${x.toFixed(x < 10 ? 1 : 0).replace(".", ",")} km`);

// Os telefones de emergência e o botão SOS respondem na hora (antes de a conta terminar de carregar).
let avisarPronto; const pronto = new Promise((r) => (avisarPronto = r));
pintarEmergencias($("alEmerg"));
// Help (17/11/2026, antigo SOS): tocar = escolher o que está acontecendo; SEGURAR 1,2 s = Help rápido (rede pronta, 5 s para cancelar).
(() => {
  const b = $("alSos"); let t = null, segurou = false;
  const parar = () => { clearTimeout(t); t = null; b.classList.remove("segurando"); };
  b.addEventListener("pointerdown", () => { segurou = false; b.classList.add("segurando"); t = setTimeout(async () => { t = null; segurou = true; b.classList.remove("segurando"); navigator.vibrate?.([30, 40, 30]); await pronto; if (lerHelp(dados).rapido) helpRapido(); else { toast("O Help rápido está desligado na sua Rede de Help."); pedirSos(); } }, 1200); });
  ["pointerup", "pointerleave", "pointercancel"].forEach((k) => b.addEventListener(k, () => { if (t) parar(); }));
  b.addEventListener("contextmenu", (e) => e.preventDefault());
  b._hfSegurar = async () => { await pronto; if (lerHelp(dados).rapido) helpRapido(); else pedirSos(); }; // no app
  b.addEventListener("click", async () => { if (segurou) { segurou = false; return; } b.classList.add("carregando"); await pronto; b.classList.remove("carregando"); pedirSos(); });
})();
$("alConfig").addEventListener("click", async () => { await pronto; abrirConfig(); });
document.querySelectorAll("#alAbas [data-aba]").forEach((b) => b.addEventListener("click", async () => { if (aba === b.dataset.aba) return; aba = b.dataset.aba; history.replaceState(history.state, "", `alertas.html?aba=${aba}`); document.querySelectorAll("#alAbas [data-aba]").forEach((x) => x.setAttribute("aria-selected", String(x === b))); $("alTopo").hidden = aba !== "sos"; await pronto; pintarAba(); }));
$("alTopo").hidden = aba !== "sos"; document.querySelectorAll("#alAbas [data-aba]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.aba === aba)));
(async () => {
  try { await iniciarRede(); }
  catch (e) { corpo().replaceChildren(h("p", "ent-vazio", e.message || "Entre na sua conta.")); return; }
  try { montarBarraRede(""); } catch {}
  cfg = { ...cfg, ...(dados.alertas || {}) };
  avisarPronto();
  let pintou = false;
  telaApp = ligarTelaNativa({ nome: "help", topo: () => [document.querySelector("header.topo"), $("alAbas")], pronta: () => pintou, blocos: () => [...($("alTopo").hidden ? [] : $("alTopo").children), ...corpo().children].filter((x) => !x.hidden), atualizar: () => pintarAba(), menuDaPagina: abrirOpcoes });
  // Posição: a guardada (cidade do perfil ou o último GPS) já desenha; o GPS acerta em seguida.
  // Nenhuma das duas chegou logo: a aba aparece assim mesmo (o GPS podia segurar a página vazia por até 9 s) e o "por perto" entra depois.
  const mostrar = () => { pintou = true; pintarAba(); window.__hfTelaPronta = true; };
  const cedo = setTimeout(mostrar, 300), guardada = minhaPosicao(dados).catch(() => null);
  pos = await Promise.race([guardada, new Promise((r) => setTimeout(() => r(null), 2500))]);
  const gps = lerGps(6000);
  if (!pos) pos = await Promise.race([gps, guardada.then((g) => g || gps)]); // a guardada ainda pode chegar antes do GPS
  clearTimeout(cedo); buscandoPos = false;
  if (pos || !pintou) mostrar(); else fimDaLista();
  gps.then((g) => { if (!g) return; const mudou = !pos || distKm(pos, g) > 0.3; pos = g; if (mudou) pintarAba(); });
  if (location.hash === "#config") abrirConfig();
  const sos = params.get("sos");
  if (sos === "novo") pedirSos(); else if (sos === "rapido") helpRapido(); else if (sos === "rede") abrirRede(); else if (sos) abrirSos(sos);
  if (params.get("pet")) abrirRg(params.get("pet"));
  if (params.get("achado")) abrirAchado(params.get("achado"));
  if (params.get("desaparecido") && !EM_BREVE.desaparecidos) abrirPessoa(params.get("desaparecido"));
  if (params.get("ocorrencia") && !EM_BREVE.roubos) abrirOcorrencia(params.get("ocorrencia"));
  if (params.get("consultar") && !EM_BREVE.roubos) consultar(params.get("consultar"));
})();

function pintarEmergencias(alvo) {
  alvo.replaceChildren();
  // Toque = liga (link tel:). Nomes curtos para caber numa linha.
  const CURTO = { "Direitos humanos": "Direitos" };
  EMERGENCIAS.forEach(([n, nome]) => { const a = h("a", "al-tel"); a.href = `tel:${n}`; a.setAttribute("aria-label", `Ligar ${n}, ${nome}`); a.title = `Ligar ${n} (${nome})`; a.append(h("b", null, n), h("small", null, CURTO[nome] || nome)); alvo.appendChild(a); });
}
function pararTudo() { while (paradas.length) { try { paradas.pop()(); } catch {} } }
function pintarAba() {
  pararTudo();
  document.querySelectorAll("#alAbas [data-aba]").forEach((b) => b.setAttribute("aria-selected", String(b.dataset.aba === aba)));
  $("alTopo").hidden = aba !== "sos"; // o botão HELP e os telefones: só na aba Help
  corpo().replaceChildren(); secs = [];
  if (aba === "sos") abaSos(); else if (aba === "pets") abaPets(); else if (aba === "veiculos") abaVeiculos(); else abaRoubos();
  fimDaLista();
  telaApp?.ir(0);
}
const perto = () => (pos ? vizinhos(pos.lat, pos.lng, 4) : null);
function vazio(t) { return h("p", "ent-vazio", t); }
window.addEventListener("online", () => setTimeout(() => { if (corpo()?.querySelector(".sem-rede")) pintarAba(); }, 1500));
// ---------- listas da aba ----------
// Cada seção só aparece quando tem algo. Embaixo delas, UMA linha diz o resto: carregando, sem conexão (nunca "nenhum" sem
// a resposta do servidor), falta a localização ou não há nada.
const VAZIOS = { sos: "Ninguém pedindo ajuda por perto.", pets: "Nenhum pet perdido por perto.", pessoas: "Nenhum desaparecido por perto.", roubos: "Nenhum alerta por perto.", veiculos: "Nenhum veículo cadastrado." };
const FALHOU = { veiculos: "Sem conexão: não deu para carregar os seus veículos." };
function secao(titulo) {
  const el = h("section", "al-sec"), lista = h("div", "al-lista"); el.hidden = true; el.append(h("h2", "pr-sec", titulo), lista); corpo().appendChild(el);
  const o = { el, lista, est: "espera" }; secs.push(o); return o;
}
function por(o, itens, s = null, falhou = false) {
  if (itens.length) { o.est = "cheia"; o.lista.replaceChildren(...itens); }
  else if (falhou || (s && semResposta(s))) { if (o.est !== "cheia") o.est = "falha"; }
  else o.est = "vazia";
  o.el.hidden = o.est !== "cheia"; fimDaLista();
}
function fimDaLista() {
  let f = $("alFim"); if (!f) { f = h("div"); f.id = "alFim"; } corpo().appendChild(f);
  const tem = (e) => secs.some((x) => x.est === e), k = aba === "pets" ? quem : aba, m = [];
  if (tem("falha")) m.push(vazioRede(FALHOU[k] || "Sem conexão: não deu para carregar.", pintarAba));
  else if (tem("espera") || (!pos && buscandoPos && !tem("cheia") && aba !== "veiculos")) m.push(h("p", "ent-vazio", "Carregando..."));
  else if (!tem("cheia") && (pos || k === "veiculos")) m.push(h("p", "ent-vazio al-nada", VAZIOS[k]));
  if (!pos && !buscandoPos && aba !== "veiculos") {
    const v = h("div", "al-semlugar"); v.appendChild(h("p", null, "Ative a localização para ver o que há por perto."));
    v.appendChild(botao("Usar minha localização", "ent-mini", async () => { pos = await lerGps(9000) || await minhaPosicao(dados).catch(() => null); if (pos) pintarAba(); else toast("Permita a localização nas configurações do celular."); })); m.push(v);
  }
  f.replaceChildren(...m);
}
// Lista ao vivo. A vazia que ainda é da cópia do aparelho espera o servidor antes de dizer que não carregou.
// nome + prazo: o servidor respondeu "vazia" há pouco (rapido.js) → já abre assim e confere por trás.
const HA_POUCO = 10 * 60000, DIA = 864e5, SEM_NADA = { docs: [], empty: true, metadata: { fromCache: false }, docChanges: () => [] };
const aqui = () => (pos ? geohash(pos.lat, pos.lng, 4) : "");
function ouvir(q, aoChegar, aoErro, nome, prazo = DIA) {
  let t = 0, foi = false;
  const k = nome && `help-${nome}-${eu.uid}`;
  if (k && navigator.onLine !== false && eraVazia(k, prazo)) aoChegar(SEM_NADA);
  const parar = fb.onSnapshot(q, { includeMetadataChanges: true }, (s) => {
    clearTimeout(t);
    if (semResposta(s)) { if (!foi) t = setTimeout(() => aoChegar(s), navigator.onLine === false ? 0 : 5000); return; }
    if (foi && !s.docChanges().length) return;
    if (k && !s.metadata.fromCache) anotarVazia(k, !s.docs.length);
    foi = true; aoChegar(s);
  }, aoErro);
  paradas.push(() => { clearTimeout(t); parar(); });
}
const itensDe = (s) => s.docs.map((d) => ({ id: d.id, ...d.data() }));
const porData = (campo) => (a, b) => ms(b[campo]) - ms(a[campo]);
// Um item da lista: figura (ícone ou foto), nome, detalhe e, à direita, a situação.
function item(dado, id, { fig, nome, sub = "", msg = "", st = "", cor = "", aoTocar }) {
  const b = h("button", "pr-linha al-item"); b.type = "button"; b.dataset[dado] = id;
  const tx = h("span", "pr-tx"); tx.append(h("b", null, nome)); if (sub) tx.appendChild(h("small", null, sub)); if (msg) tx.appendChild(h("small", "pr-msg", msg));
  b.append(typeof fig === "string" ? iconeEl(fig, { tam: 22, fundo: true }) : fig, tx);
  if (st) b.appendChild(h("span", "pr-st " + cor, st));
  b.addEventListener("click", aoTocar);
  return b;
}
const juntar = (...x) => x.filter(Boolean).join(" · ");
const longe = (a) => (pos && Number.isFinite(a?.lat) ? km(distKm(pos, a)) : "");
// ---------- peças das folhas ----------
function pe(c, ...x) { const d = h("div", "ent-pe"); d.append(...x); c.appendChild(d); return d; }
const tit = (c, t) => c.appendChild(h("h3", null, t));
// Escolha de uma opção só: com ícone (quadradinhos) ou só texto (pílulas).
function escolha(itens, { dado, atual = "", icones = false, rotulo = "", aoTocar }) {
  const g = h("div", icones ? "pr-tipos al-grade" : "ent-chips"); g.setAttribute("role", "group"); if (rotulo) g.setAttribute("aria-label", rotulo);
  for (const [k, nome, icone] of itens) {
    const b = h("button", icones ? "pr-tipo" : "ent-chip"); b.type = "button"; b.dataset[dado] = k; b.setAttribute("aria-pressed", String(k === atual));
    if (icones) b.appendChild(iconeEl(icone, { tam: 24 })); b.appendChild(h("span", null, nome));
    b.addEventListener("click", () => { g.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); aoTocar(k); });
    g.appendChild(b);
  }
  return g;
}
// Linha com chave liga/desliga.
function chave(nome, ligada, aoMudar, { id = "", sub = "" } = {}) {
  const l = h("label", "ent-linha al-chave"), i = h("input"); i.type = "checkbox"; i.checked = ligada; if (id) i.id = id; i.setAttribute("role", "switch");
  const n = h("span", "nm"); n.appendChild(h("b", null, nome)); if (sub) n.appendChild(h("small", null, sub));
  i.addEventListener("change", () => aoMudar(i.checked)); l.append(n, i, h("i", "al-ch")); return l;
}
const valor = (l, t) => { l.querySelector(".val").textContent = t; };
// Botão redondo com o nome embaixo.
function redondo(icone, nome, fn) { const b = h(fn ? "button" : "a", "ent-acao"); if (fn) { b.type = "button"; b.addEventListener("click", fn); } b.append(icone === "navegar" ? icExtra(icone) : ic(icone), document.createTextNode(nome)); return b; }
async function perfil(uid) { try { const p = await fb.getDoc(fb.doc(fb.db, "perfis_publicos", uid)); return p.exists() ? p.data() : {}; } catch { return {}; } }

// =====================================================
// SOS
// =====================================================
function abaSos() {
  const rede = linha("Rede de Help", " ", () => abrirRede(() => pintarRede())); rede.id = "alRede"; corpo().appendChild(grupo(rede));
  let nSocial = 0; const pintarRede = () => valor(rede, resumoHelp(lerHelp(dados), nSocial));
  nSocial = socialGuardado().length; if (localStorage.getItem("hf-help-social-" + eu.uid)) pintarRede(); // o número de antes já aparece
  socialDaRede().then((l) => { nSocial = l.length; pintarRede(); });
  const meus = secao("Seu pedido"), doSocial = secao("Do seu Social"), col = fb.collection(fb.db, "sos");
  const listar = (o, q, nome) => {
    let vistos = null;
    ouvir(q, (s) => {
      const l = itensDe(s).filter((x) => sosVivo(x)).sort(porData("criadoEm"));
      if (vistos && l.some((x) => !vistos.has(x.id) && x.uid !== eu.uid)) avisarSom("novo");
      vistos = new Set(l.map((x) => x.id));
      l.filter((x) => x.uid === eu.uid).forEach((x) => { if (precisaEscalar(x)) escalarSos(x, "auto"); else if (x.status === "aberto" && !x.publico && x.escalarMin > 0) setTimeout(() => { if (precisaEscalar(x)) escalarSos(x, "auto"); }, fimSocial(x) - Date.now() + 500); });
      por(o, l.map(linhaSos), s);
    }, () => por(o, [], null, true), nome, HA_POUCO);
  };
  listar(meus, fb.query(col, fb.where("uid", "==", eu.uid), fb.limit(10)), "sos-meu");
  listar(doSocial, fb.query(col, fb.where("avisados", "array-contains", eu.uid), fb.limit(20)), "sos-social");
  if (cfg.sosArea && perto()) listarPerto(secao("Perto de você"));
}
// "Perto de você" pelo servidor (23/12/2026, função "help" ação "perto"): ele confere bloqueio e suspensão. Relê de 20 em 20 s com
// a tela à mostra e ao voltar para ela. Falhou de vez em quando = fica a última lista, sem dizer que não há ninguém.
const PERTO_MS = 20000;
function listarPerto(area) {
  area.lista.id = "alPerto";
  let vistos = null, parado = false, lendo = false, rel = 0;
  const pintar = (itens) => {
    if (vistos && itens.some((x) => !vistos.has(x.id))) avisarSom("novo");
    vistos = new Set(itens.map((x) => x.id)); if (!itens.length) area.lista.replaceChildren();
    por(area, itens.map(linhaSos));
  };
  const k = `help-sos-perto-${aqui()}-${cfg.raio}-${eu.uid}`;
  if (navigator.onLine !== false && eraVazia(k, HA_POUCO)) por(area, []); // `vistos` fica nulo: se a leitura falhar, diz que não carregou
  const ler = async () => {
    clearTimeout(rel);
    if (parado || lendo) return;
    if (document.hidden) return; // o visibilitychange chama de novo
    lendo = true;
    try { const itens = await sosPerto(pos, cfg.raio); anotarVazia(k, !itens.length); if (!parado) pintar(itens); }
    catch (e) { if (!parado && !vistos) { if (e?.motivo) toast(e.message); por(area, [], null, true); } }
    finally { lendo = false; if (!parado) rel = setTimeout(ler, PERTO_MS); }
  };
  const voltou = () => { if (!document.hidden) ler(); };
  document.addEventListener("visibilitychange", voltou);
  paradas.push(() => { parado = true; clearTimeout(rel); document.removeEventListener("visibilitychange", voltou); });
  ler();
}
function linhaSos(s) {
  const meu = s.uid === eu.uid, t = TIPOS_SOS[s.tipo] || TIPOS_SOS.outro;
  return item("sos", s.id, { fig: iconeSos(s.tipo)[0], nome: t[0], sub: juntar(meu ? "" : s.nome || "Alguém", meu ? "" : s.km != null ? km(s.km) : longe(s), dataCurta(s.criadoEm)), msg: s.texto,
    st: s.status === "atendido" ? `${(s.ajudanteNome || "Alguém").split(" ")[0]} está ajudando` : meu ? "Esperando" : "", cor: s.status === "atendido" ? "" : "vermelho", aoTocar: () => abrirSos(s.id) });
}
const NOME_SOS = { saude: "Saúde", acidente: "Acidente", seguranca: "Em perigo", violencia: "Violência", perdido: "Perdido", carro: "Carro", outro: "Outra ajuda" };
const QUANDO_PERTO = { depois: `Em ${ESCALAR_MIN} min, se preciso`, agora: "Na hora", nao: "Não avisar" };
async function pedirSos() {
  const H = lerHelp(dados);
  const { corpo: c, fechar } = abrirTela("Pedir Help");
  const tels = h("div", "al-tels"); pintarEmergencias(tels);
  c.append(tels, h("p", "al-nota", "Em perigo, ligue primeiro: o Help avisa pessoas, não chama a polícia nem o SAMU."));
  let tipo = "";
  tit(c, "O que está acontecendo");
  c.appendChild(escolha(Object.keys(TIPOS_SOS).map((k) => [k, NOME_SOS[k], iconeSos(k)[0]]), { dado: "tipo", icones: true, rotulo: "O que está acontecendo", aoTocar: (k) => { tipo = k; atualizar(); } }));
  const area = h("textarea", "pr-campo"); area.maxLength = 300; area.id = "alSosTexto"; area.rows = 2; area.placeholder = "Conte rápido (opcional)"; area.setAttribute("aria-label", "Detalhes"); c.appendChild(area);
  // Quem é avisado, em etapas: Social na hora → quem está perto + equipe de segurança se ninguém do Social aceitar.
  tit(c, "Quem é avisado");
  let avisados = [], perto = H.perto, equipe = H.equipe, escolheu = false, carregouSocial = false, doMeuSocial = [];
  const daRede = () => abrirRede(() => { Object.assign(H, lerHelp(dados)); avisados = avisadosDe(H, doMeuSocial); pintarQuem(); });
  const lSocial = linha("Seu Social", " ", daRede, { id: "alQuemSocial" });
  const lPerto = linha("Quem está perto", " ", () => abrirOpcoes("Avisar quem está perto", (avisados.length ? ["depois", "agora", "nao"] : ["agora", "nao"]).map((k) => ({ rotulo: k === "depois" ? `Se ninguém do Social ajudar em ${ESCALAR_MIN} min` : QUANDO_PERTO[k], marcado: perto === k, fn: () => { perto = k; escolheu = true; pintarQuem(); } })), `Quem está até ${cfg.raio} km vê o tipo de ajuda e onde você está.`), { id: "alQuemPerto" });
  const lEquipe = chave("Equipe do Help Floripa", equipe, (v) => { equipe = v; }, { id: "alSosEquipe" });
  const lFora = linha("Fora do app", " ", daRede, { id: "alQuemFora" });
  const quemG = grupo(lSocial, lPerto, lEquipe, lFora); quemG.id = "alQuem"; c.appendChild(quemG);
  const pintarQuem = () => {
    const temSocial = avisados.length > 0, n = H.contatos.length;
    if (!escolheu) perto = temSocial || !carregouSocial ? H.perto : H.perto === "nao" ? "nao" : "agora";
    if (!temSocial && carregouSocial && perto === "depois") perto = "agora";
    valor(lSocial, !carregouSocial ? "..." : temSocial ? `${avisados.length} ${avisados.length === 1 ? "pessoa" : "pessoas"}` : "Ninguém"); valor(lPerto, QUANDO_PERTO[perto]); lPerto.dataset.v = perto;
    valor(lFora, n ? `${n} ${n === 1 ? "contato" : "contatos"}` : "Adicionar");
  };
  pintarQuem();
  (async () => { doMeuSocial = await socialDaRede(); avisados = avisadosDe(H, doMeuSocial); carregouSocial = true; pintarQuem(); })();
  const enviar = botao("Escolha o que está acontecendo", "ent-btn al-btn-sos", async () => {
    enviar.disabled = true; enviar.textContent = "Pegando sua localização...";
    const p = await lerGps(10000);
    if (!p) { enviar.disabled = false; atualizar(); toast("Precisamos da sua localização para o Help. Ative o GPS e permita no navegador."); return; }
    enviar.textContent = "Enviando...";
    try {
      const id = await enviarHelp({ tipo, texto: area.value.trim(), avisados, perto, equipe, p });
      fechar(); toast("Help enviado. Fique onde está se for seguro."); abrirSos(id);
    } catch (e) {
      if (e?.code === "sem-rede") { fechar(); helpSemRede({ id: e.sosId, tipo, texto: area.value.trim(), avisados, perto, equipe, p }); return; }
      enviar.disabled = false; atualizar(); toast(e?.code === "permission-denied" ? "Não foi possível enviar. Ligue 190, 192 ou 193 se for emergência." : "Não foi possível enviar: " + erroAmigavel(e)); }
  });
  enviar.id = "alSosEnviar";
  const atualizar = () => { enviar.disabled = !tipo; enviar.textContent = tipo ? "Enviar Help agora" : "Escolha o que está acontecendo"; };
  atualizar();
  pe(c, enviar);
}
// Envia o Help pelo servidor (função "help", 09/12/2026): ele grava o pedido, confere que os avisados são do Social e
// abre o chamado urgente da equipe quando for a hora. Depois o site avisa o Social no Mensagens.
// Servidor sem resposta (sem conexão com ele): grava direto, como antes (num Help, não enviar é pior que enviar duas vezes).
const SEM_SERVIDOR = ["internal", "unavailable", "deadline-exceeded", "not-found", "unknown", ""];
// Sem internet = erro "sem-rede" (com o id, para repetir sem duplicar): quem chama abre a tela "O Help ainda não saiu".
async function enviarHelp({ id = "", tipo, texto = "", avisados, perto, equipe, p }) {
  // O id sai antes: se a conexão cair e o envio for repetido, o servidor não duplica e conferimos se já chegou.
  const ref = id ? fb.doc(fb.db, "sos", id) : fb.doc(fb.collection(fb.db, "sos"));
  const semRede = () => Object.assign(new Error("Sem conexão com a internet."), { code: "sem-rede", sosId: ref.id });
  if (navigator.onLine === false) throw semRede();
  // true/false = o servidor respondeu; sem resposta = "sem-rede" (gravar assim ficaria numa fila, preso em "Enviando...").
  const chegou = () => comPrazo(fb.getDoc(ref), 8000).then((d) => { if (d.metadata.fromCache && !d.exists()) throw semRede(); return d.exists() && d.data().uid === eu.uid; })
    .catch((e) => { if (["sem-rede", "unavailable"].includes(e?.code) || /offline/i.test(e?.message || "")) throw semRede(); return false; });
  let enviados = avisados;
  const lenta = setTimeout(() => toast("A internet está lenta. Se for grave, ligue 190, 192 ou 193."), 8000);
  try {
    const r = await chamarFuncao("help", "enviar", { id: ref.id, tipo, texto: String(texto || "").slice(0, 300), lat: p.lat, lng: p.lng, precisao: p.precisao || 0, avisados, perto, equipe }, 25000);
    enviados = r.avisados || [];
  } catch (e) {
    if (!SEM_SERVIDOR.includes(e?.code || "")) throw e;
    if (!(await chegou())) {
      try { await comPrazo(enviarHelpDireto({ ref, chegou, tipo, texto, avisados, perto, equipe, p }), 15000); }
      catch (e2) { if (["sem-rede", "unavailable"].includes(e2?.code)) throw semRede(); throw e2; }
    }
  } finally { clearTimeout(lenta); }
  // Social: cartão no Mensagens de cada pessoa (chega também como notificação com o app fechado quando o push estiver ligado).
  enviados.forEach((u) => mandarMensagem(u, { tipoArquivo: "cartao", cartao: { tipo: "sos", id: ref.id, sosTipo: tipo, nome: String(dados.nome || "").slice(0, 80) } }, `Help: ${TIPOS_SOS[tipo][0]}`).catch(() => {}));
  enviadosAgora.add(ref.id);
  return ref.id;
}
// Sem internet no Help: diz na hora que NÃO saiu, põe à mão o que funciona sem internet (ligar e SMS com o mapa) e fica
// tentando sozinho até sair ou a pessoa desistir.
function helpSemRede(pedido) {
  const { corpo: c, fechar, folha } = abrirTela("Help");
  let tentando = false, acabou = false;
  const H = lerHelp(dados);
  const aviso = h("div", "al-resultado vermelho"); aviso.id = "alSemRede"; aviso.setAttribute("role", "alert");
  aviso.append(iconeEl("alerta", { tam: 24 }), h("div"));
  aviso.lastChild.append(h("b", null, "O Help ainda não saiu"), h("small", null, "Você está sem internet. Ligue ou mande SMS agora: isso funciona. Com esta tela aberta, o Help sai sozinho quando a conexão voltar."));
  const tels = h("div", "al-tels"); pintarEmergencias(tels);
  const estado = h("p", "al-nota"); estado.setAttribute("role", "status");
  const tentar = async (naMao) => {
    if (tentando || acabou) return; tentando = true; bt.disabled = true; bt.textContent = "Tentando enviar...";
    try {
      if (!pedido.avisados.length) pedido.avisados = avisadosDe(H, await socialDaRede());
      const id = await enviarHelp(pedido);
      if (acabou) { abrirSos(id); return; }
      parar(); fechar(); toast("Help enviado."); abrirSos(id); return;
    } catch (e) {
      if (e?.sosId) pedido.id = e.sosId;
      if (e?.code !== "sem-rede") { estado.textContent = "Não foi possível enviar: " + erroAmigavel(e); clearInterval(rel); }
      else if (naMao) estado.textContent = "Ainda sem conexão. Ligue 190, 192 ou 193.";
    }
    tentando = false; bt.disabled = false; bt.textContent = "Tentar enviar agora";
  };
  const bt = botao("Tentar enviar agora", "ent-btn", () => tentar(true)); bt.id = "alTentarHelp";
  const voltou = () => setTimeout(() => tentar(false), 800);
  const rel = setInterval(() => tentar(false), 15000);
  const parar = () => { acabou = true; clearInterval(rel); window.removeEventListener("online", voltou); obs.disconnect(); };
  const obs = new MutationObserver(() => { if (!folha.isConnected) parar(); }); obs.observe(document.body, { childList: true });
  window.addEventListener("online", voltou);
  const fora = blocoAvisarFora({ ...H, whats: false, sms: true }, textoHelp({ nome: dados.nome, tipo: TIPOS_SOS[pedido.tipo]?.[0], msg: pedido.texto, lat: pedido.p.lat, lng: pedido.p.lng, precisao: Math.round(pedido.p.precisao || 0), ficha: H.ficha }), { titulo: "Avisar agora, sem internet" });
  c.append(aviso, tels, ...(fora ? [fora] : []), estado); pe(c, bt);
}
// Jeito antigo (só enquanto as regras novas não estão publicadas e o servidor não responde).
async function enviarHelpDireto({ ref, chegou, tipo, texto, avisados, perto, equipe, p }) {
  const temSocial = avisados.length > 0;
  const publico = perto === "agora" || (perto === "depois" && !temSocial);
  const base = {
    uid: eu.uid, nome: String(dados.nome || "").slice(0, 80), tipo, texto: String(texto || "").slice(0, 300),
    lat: Math.round(p.lat * 1e5) / 1e5, lng: Math.round(p.lng * 1e5) / 1e5, precisao: Math.round(p.precisao || 0), geo4: geohash(p.lat, p.lng, 4),
    publico, avisados, status: "aberto", ajudanteId: "", criadoEm: fb.serverTimestamp(), atualizadoEm: fb.serverTimestamp()
  };
  let antigo = false;
  try { await fb.setDoc(ref, { ...base, equipe, escalarMin: perto === "depois" && temSocial ? ESCALAR_MIN : 0 }); }
  catch (e) {
    if (!(await chegou())) {
      if (e?.code !== "permission-denied") throw e;
      try { await fb.setDoc(ref, { ...base, publico: perto !== "nao" }); } catch (e2) { if (!(await chegou())) throw e2; }
      antigo = true;
    }
  }
  if (equipe && (publico || perto === "nao" || antigo)) chamadoSos({ id: ref.id, ...base, criadoEm: null }, temSocial ? "" : "Sem ninguém no Social: equipe avisada na hora.").catch(() => {});
}
const enviadosAgora = new Set();
// Quem está no seu Social. Sem resposta do servidor em 6 s vale a última lista lida neste aparelho (o servidor confere cada
// pessoa na hora de avisar): antes, com internet ruim, a lista vinha vazia e o Help saía sem avisar ninguém do Social.
async function socialDaRede() {
  const chave = "hf-help-social-" + eu.uid;
  try {
    const s = await comPrazo(fb.getDocs(fb.query(fb.collection(fb.db, "vinculos"), fb.where("participantes", "array-contains", eu.uid), fb.where("status", "==", "aceito"), fb.limit(30))), 6000);
    const l = [...new Set(s.docs.map((d) => (d.data().participantes || []).find((u) => u !== eu.uid)).filter(Boolean))];
    if (!s.metadata.fromCache) { try { localStorage.setItem(chave, JSON.stringify(l)); } catch {} return l; }
    if (l.length) return l;
  } catch {}
  return socialGuardado();
}
function socialGuardado() { try { return (JSON.parse(localStorage.getItem("hf-help-social-" + eu.uid) || "[]") || []).filter((u) => typeof u === "string"); } catch { return []; } }
const comPrazo = (p, t) => Promise.race([p, new Promise((_, nao) => setTimeout(() => nao(Object.assign(new Error("Sem conexão"), { code: "sem-rede" })), t))]);
// Rede de Help (help-rede.js) aberta daqui: lê o Social com nome e foto.
async function abrirRede(aoSalvar) {
  const uids = await socialDaRede();
  const social = (await Promise.all(uids.map(async (u) => { const p = await perfil(u); return { uid: u, nome: p.nome || "Usuário", foto: p.fotoPerfil || "", papel: "" }; })));
  abrirConfigHelp({ fb, uid: eu.uid, dados, social, toast, aoSalvar });
}
// Help rápido: 5 s para cancelar e envia com a Rede de Help (tipo e recado prontos). O GPS já é lido durante a contagem.
let rapidoAberto = false;
function helpRapido() {
  if (rapidoAberto) return; rapidoAberto = true;
  const H = lerHelp(dados);
  const tela = h("div", "al-rapido"); tela.setAttribute("role", "alertdialog"); tela.setAttribute("aria-modal", "true"); tela.dataset.semVoltar = "";
  const n = h("b", "al-rapido-n", "5");
  const anel = h("div", "al-rapido-anel"); anel.appendChild(n);
  const tit = h("strong", null, "Enviando Help");
  const sub = h("small", null, `${TIPOS_RAPIDO[H.tipoRapido]} · para a sua rede`);
  const cancelar = h("button", "al-rapido-cancelar", "Cancelar"); cancelar.type = "button"; cancelar.id = "alRapidoCancelar";
  const agora = h("button", "al-rapido-agora", "Enviar agora"); agora.type = "button"; agora.id = "alRapidoAgora";
  tela.append(anel, tit, sub, agora, cancelar);
  document.body.appendChild(tela);
  const gps = lerGps(12000);
  const uidsP = socialDaRede();
  let falta = 5, fim = false;
  const sair = () => { fim = true; clearInterval(rel); tela.remove(); rapidoAberto = false; };
  const rel = setInterval(() => { falta--; n.textContent = String(Math.max(0, falta)); navigator.vibrate?.(40); if (falta <= 0) disparar(); }, 1000);
  cancelar.addEventListener("click", () => { sair(); toast("Help cancelado"); });
  agora.addEventListener("click", () => disparar());
  async function disparar() {
    if (fim) return; fim = true; clearInterval(rel);
    tit.textContent = "Pegando sua localização..."; n.textContent = ""; agora.remove(); cancelar.disabled = true;
    const p = await gps;
    if (!p) { sair(); toast("Precisamos da sua localização. Ligue 190 se for emergência."); pedirSos(); return; }
    tit.textContent = "Enviando...";
    let avisados = [], perto = H.perto;
    try {
      avisados = avisadosDe(H, await uidsP);
      perto = avisados.length ? H.perto : H.perto === "nao" ? "nao" : "agora";
      const id = await enviarHelp({ tipo: H.tipoRapido, texto: H.msg, avisados, perto, equipe: H.equipe, p });
      sair(); toast("Help enviado."); abrirSos(id);
    } catch (e) { console.warn("[Help]", e); sair(); if (e?.code === "sem-rede") { helpSemRede({ id: e.sosId, tipo: H.tipoRapido, texto: H.msg, avisados, perto, equipe: H.equipe, p }); return; } toast(e?.code === "permission-denied" ? "O Help ainda está sendo liberado. Ligue 190/192/193." : "Não foi possível enviar: " + erroAmigavel(e)); }
  }
}
async function abrirSos(id) {
  const { corpo: c, fechar, folha } = abrirTela("Help");
  let foraBox = null, bemBox = null;
  let mapa = null, vigia = null, ultimaPos = 0, ultimoPonto = null, relogio = 0, ultimo = null;
  relogio = setInterval(() => { if (!ultimo) return; info.querySelectorAll("[data-falta]").forEach((el) => { el.textContent = faltaTexto(ultimo); }); if (ultimo.uid === eu.uid && precisaEscalar(ultimo)) escalarSos(ultimo, "auto"); }, 1000);
  const mapaEl = h("div", "al-mapa");
  const info = h("div", "al-info");
  c.append(mapaEl, info);
  try { const mv = await import("./mapa-vivo.js?v=8"); mapa = await mv.criarMapa(mapaEl, { zoom: 16 }); } catch { mapaEl.remove(); }
  const parar = fb.onSnapshot(fb.doc(fb.db, "sos", id), (snap) => {
    if (!snap.exists()) { info.replaceChildren(vazio("Pedido não encontrado.")); return; }
    const s = { id, ...snap.data() };
    ultimo = s;
    const dono = s.uid === eu.uid, ajudo = s.ajudanteId === eu.uid, vivo = sosVivo(s);
    if (mapa) { if (mapa.posicao("sos")) mapa.mover("sos", s); else { mapa.marcar("sos", "destino", s); mapa.irPara(s, 16); } if (pos && !dono) mapa.marcar("eu", "eu", pos); }
    const t = TIPOS_SOS[s.tipo] || TIPOS_SOS.outro, st = STATUS_SOS[s.status] || ["", ""], nome1 = (n, r) => String(n || r).split(" ")[0];
    const situ = s.status === "atendido" ? [ajudo ? "Você está indo ajudar" : `${nome1(s.ajudanteNome, "Alguém")} já está ajudando`, "verde"] : !vivo && ["aberto", "atendido"].includes(s.status) ? ["Expirou: já se passaram 3 horas", ""] : st;
    const cab = cabeca(iconeSos(s.tipo)[0], t[0], juntar(dono ? "" : s.nome || "Alguém", dono ? "" : longe(s), dataCurta(s.criadoEm)), situ); cab.querySelector(".al-situ").id = "alSosEstado";
    const frag = [cab]; if (s.texto) frag.push(h("p", "al-sos-txt", s.texto));
    let principal = null;
    if (dono && vivo) {
      principal = [botao("Já estou bem", "ent-btn", () => mudar("encerrar", { status: "resolvido" }, "Que bom! Pedido encerrado.")),
        botao("Cancelar o pedido", "ent-texto", async () => { if (await confirmarHF({ titulo: "Cancelar o Help?", texto: "Quem foi avisado vê que o pedido foi cancelado.", ok: "Cancelar o Help", cancelar: "Voltar", icone: "alerta" })) mudar("encerrar", { status: "cancelado" }, "Pedido cancelado"); })];
      if (s.ajudanteId) frag.push(grupo(linha(`Conversar com ${nome1(s.ajudanteNome, "quem ajuda")}`, "", () => conversar(s.ajudanteId, { tipo: "sos", id: s.id }))));
      // Rede de Help: contatos de fora do app (1 toque cada), feito uma vez para não perder o "enviado" a cada atualização.
      if (!foraBox) foraBox = blocoAvisarFora(lerHelp(dados), textoHelp({ nome: dados.nome, tipo: t[0], msg: s.texto, lat: s.lat, lng: s.lng, precisao: s.precisao, id: s.id, ficha: lerHelp(dados).ficha }), { titulo: enviadosAgora.has(s.id) ? "Agora avise quem está fora do app" : "Quem está fora do app" }) || h("span");
      frag.push(foraBox);
      // Atualiza a posição de quem pediu enquanto esta tela estiver aberta.
      vigia ||= vigiarGps({ aoMover: (p) => {
        // Andando, a cada 8 s (quem vai ajudar precisa do lugar de agora); parado, a cada 20 s no máximo e só se mudou.
        const passou = Date.now() - ultimaPos, andou = ultimoPonto ? metrosEntre(ultimoPonto, p) : 999;
        if (passou < 8000 || (andou < 10 && passou < 60000)) return;
        ultimaPos = Date.now(); ultimoPonto = p;
        fb.updateDoc(fb.doc(fb.db, "sos", id), { lat: Math.round(p.lat * 1e5) / 1e5, lng: Math.round(p.lng * 1e5) / 1e5, precisao: Math.round(p.precisao || 0), geo4: geohash(p.lat, p.lng, 4), atualizadoEm: fb.serverTimestamp() }).catch(() => {});
      } });
    } else if (dono && s.status === "resolvido") {
      if (!bemBox) bemBox = blocoAvisarFora(lerHelp(dados), textoTudoBem(String(dados.nome || "").split(" ")[0]), { ligar: false, titulo: "Avisar que está tudo bem" }) || h("span");
      frag.push(bemBox);
    } else if (!dono && vivo) {
      const rota = redondo("navegar", "Como chegar"); rota.href = `https://www.google.com/maps/dir/?api=1&destination=${s.lat},${s.lng}`; rota.target = "_blank"; rota.rel = "noopener";
      comoChegar(rota, { lat: s.lat, lng: s.lng, nome: `Até ${nome1(s.nome, "a pessoa")}`, sub: "Pedido de Help", toast });
      const r = h("div", "al-redondos"); r.append(rota, redondo("chat", "Conversar", () => conversar(s.uid, { tipo: "sos", id: s.id }))); frag.push(r);
      if (s.status === "aberto") { principal = [botao("Vou ajudar", "ent-btn", () => aceitar(s))]; principal[0].id = "alVouAjudar"; }
      else if (ajudo) principal = [botao("Resolvido", "ent-btn", () => mudar("encerrar", { status: "resolvido" }, "Obrigado por ajudar!")), botao("Não vou conseguir ir", "ent-texto", () => mudar("desistir", {}, "Pedido liberado para outra pessoa"))];
    }
    if (dono || podeVerEtapas(s)) frag.push(etapasSos(s, dono));
    const tels = h("div", "al-tels"); pintarEmergencias(tels); frag.push(tels);
    if (principal) { const d = h("div", "ent-pe"); d.append(...principal); frag.push(d); }
    info.replaceChildren(...frag);
    // Pelo servidor (função "help"): encerrar (resolvido/cancelado) e "não vou conseguir ir".
    async function mudar(acao, dadosA, ok) {
      try { await chamarFuncao("help", acao, { id, ...dadosA }); toast(ok); }
      catch (e) { toast("Não foi possível: " + (e?.message || erroAmigavel(e))); }
    }
  }, () => info.replaceChildren(vazio("Você não tem acesso a este pedido.")));
  folha.addEventListener("fechada", () => { parar(); clearInterval(relogio); vigia?.parar(); try { mapa?.destruir(); } catch {} });
}
// ---------- Etapas do SOS (Social → perto + equipe) ----------
const fimSocial = (s) => (ms(s.criadoEm) || Date.now()) + (s.escalarMin || 0) * 60000;
const precisaEscalar = (s) => sosVivo(s) && s.status === "aberto" && !s.publico && (s.escalarMin || 0) > 0 && Date.now() >= fimSocial(s);
const podeVerEtapas = (s) => (s.avisados || []).includes(eu.uid);
function faltaTexto(s) {
  if (s.publico || !(s.escalarMin > 0)) return "";
  const f = Math.max(0, fimSocial(s) - Date.now()), m = Math.floor(f / 60000), seg = Math.floor((f % 60000) / 1000);
  return s.status !== "aberto" ? "" : f > 0 ? `em ${m}:${String(seg).padStart(2, "0")}` : "agora";
}
function etapasSos(s, dono) {
  const ol = h("ol", "al-etapas vivo");
  const passo = (titulo, texto, estado, extra) => {
    const li = h("li", "al-et " + estado), d = h("div"); d.append(h("b", null, titulo), typeof texto === "string" ? h("small", null, texto) : texto); if (extra) d.appendChild(extra); li.append(h("i"), d); ol.appendChild(li);
  };
  const nS = (s.avisados || []).length, ajudou = s.status === "atendido";
  passo("Seu Social", nS ? `${nS} ${nS === 1 ? "pessoa avisada" : "pessoas avisadas"}` : "Sem ninguém no Social", nS ? "feito" : "off");
  if (s.publico) passo("Pessoas perto", s.escaladoEm ? `Avisadas: ninguém do Social aceitou em ${s.escalarMin || ESCALAR_MIN} min` : "Avisadas na hora", "feito");
  else if ((s.escalarMin || 0) > 0 && s.status === "aberto") {
    const quando = h("span", "al-falta", faltaTexto(s)); quando.dataset.falta = "";
    const tx = h("small"); tx.append("Se ninguém do Social aceitar, avisamos ", quando);
    passo("Pessoas perto", tx, "espera", dono ? botao("Avisar agora", "ent-mini al-btn-escalar", () => escalarSos(s, "manual")) : null);
  } else passo("Pessoas perto", ajudou ? "Não precisou" : "Não avisadas", "off");
  passo("Equipe do Help Floripa", ...(s.suporteId ? [`Avisada como urgente · chamado #${s.suporteId.slice(0, 6).toUpperCase()}`, "feito"]
    : s.equipe === false ? ["Você escolheu não avisar", "off"] : s.equipe === undefined ? ["Não avisada", "off"]
    : s.publico || (s.escalarMin || 0) === 0 ? ["Avisando como urgente...", "espera"] : ajudou ? ["Não precisou", "off"] : ["Avisada junto com quem está perto", "espera"]));
  return ol;
}
const escalando = new Set();
// Avisa quem está perto (publico) e abre o chamado urgente da equipe, pelo servidor (função "help", ação escalar).
async function escalarSos(s, como) {
  if (escalando.has(s.id) || s.publico || !sosVivo(s)) return;
  escalando.add(s.id);
  try {
    await chamarFuncao("help", "escalar", { id: s.id, manual: como === "manual" }, 25000);
    toast(como === "manual" ? "Pessoas perto avisadas." : "Ninguém do Social respondeu: avisamos quem está perto e a equipe.");
  } catch (e) { escalando.delete(s.id); if (como === "manual") toast("Não foi possível: " + (e?.message || erroAmigavel(e))); }
}
// Chamado URGENTE no suporte (fila Segurança, prazo de 10 min). gravarNoSos: guarda o número no pedido.
async function chamadoSos(s, motivo = "", gravarNoSos = true) {
  const t = TIPOS_SOS[s.tipo]?.[0] || "Pedido de ajuda";
  const texto = [
    "PEDIDO DE AJUDA (HELP) · URGENTE",
    `O que está acontecendo: ${t}`,
    s.texto ? `Detalhes: “${s.texto}”` : "",
    `Onde: https://www.google.com/maps?q=${s.lat},${s.lng}${s.precisao ? ` (precisão de ${s.precisao} m)` : ""}`,
    `Social avisado: ${(s.avisados || []).length} ${(s.avisados || []).length === 1 ? "pessoa" : "pessoas"}.`,
    motivo,
    `Acompanhar ao vivo: https://helpfloripa.com.br/alertas.html?sos=${s.id}`
  ].filter(Boolean).join("\n");
  // Pelo servidor (função "suporte"): o Help entra sempre urgente e não conta no limite de chamados.
  const { id } = await chamarFuncao("suporte", "abrir", { categoria: "sos", assunto: `Help: ${t}`.slice(0, 120), texto: texto.slice(0, 2000) }, 30000);
  const ref = { id };
  if (gravarNoSos) await fb.updateDoc(fb.doc(fb.db, "sos", s.id), { suporteId: ref.id, atualizadoEm: fb.serverTimestamp() }).catch(() => {});
  return ref.id;
}

// Só uma pessoa aceita: o servidor (função "help") confere numa transação que ainda ninguém pegou.
async function aceitar(s) {
  try {
    await chamarFuncao("help", "aceitar", { id: s.id });
    mandarMensagem(s.uid, { tipoArquivo: "cartao", cartao: { tipo: "sos", id: s.id, sosTipo: s.tipo, nome: s.nome || "", acao: "ajudando" } }, "Help: estou indo ajudar", { servico: { tipo: "sos", id: s.id } }).catch(() => {});
    toast("Obrigado! A pessoa e os outros veem que você está indo.");
  } catch (e) { toast(e?.message || "Não foi possível: " + erroAmigavel(e)); }
}
async function conversar(uid, servico = null) {
  try { const id = await garantirConversa(fb, eu.uid, uid, servico, true); const m = await import("./chat-gaveta.js?v=6"); m.abrirChat(`mensagens.html?conversa=${encodeURIComponent(id)}`); }
  catch (e) { toast("Não foi possível abrir a conversa: " + erroAmigavel(e)); }
}

// =====================================================
// PERDIDOS (18/11/2026): pets e pessoas na mesma aba. Pets: o MESMO formulário do Social (pet-cadastro.js) para o RG e
// para "Encontrei um animal". Pessoas: aviso de desaparecimento com boletim de ocorrência, conferido pela equipe antes
// de aparecer (evita alguém usar o site para achar quem fugiu de uma situação de violência), pistas "Vi esta pessoa"
// (anônimas se quiser) e o que fazer quando encontra alguém perdido.
// =====================================================
let quem = params.get("quem") === "pessoas" && !EM_BREVE.desaparecidos ? "pessoas" : "pets";
function abaPets() {
  if (!EM_BREVE.desaparecidos) {
    const seg = escolha([["pets", "Pets"], ["pessoas", "Pessoas"]], { dado: "quem", atual: quem, rotulo: "O que está perdido", aoTocar: (k) => { if (quem === k) return; quem = k; history.replaceState(history.state, "", `alertas.html?aba=pets${k === "pessoas" ? "&quem=pessoas" : ""}`); pintarAba(); } });
    seg.classList.add("al-seg"); corpo().appendChild(seg);
  }
  if (quem === "pessoas") return abaPessoas();
  corpo().appendChild(grupo(acao("Cadastrar meu pet", "pet", "pata", () => editarPet(null)), acao("Encontrei um animal", "achei", "lupa", achei)));
  const meus = secao("Seus pets"), col = fb.collection(fb.db, "pets"), lig = perto();
  ouvir(fb.query(col, fb.where("donoId", "==", eu.uid), fb.limit(20)), (s) => por(meus, itensDe(s).map((p) => linhaPet(p, true)), s), () => por(meus, [], null, true), "pets");
  if (!cfg.petsArea || !lig) return;
  const perdidos = secao("Perdidos por perto"), encontrados = secao("Encontrados por perto");
  ouvir(fb.query(col, fb.where("visivel", "==", true), fb.where("status", "==", "perdido"), fb.where("geo4", "in", lig), fb.limit(40)), (s) => por(perdidos, itensDe(s).filter((p) => p.donoId !== eu.uid && !escondido(p.donoId)).map((p) => linhaPet(p, false)), s), () => por(perdidos, [], null, true), "perdidos-" + aqui());
  ouvir(fb.query(fb.collection(fb.db, "pets_achados"), fb.where("status", "==", "ativo"), fb.where("geo4", "in", lig), fb.limit(40)), (s) => por(encontrados, itensDe(s).filter((a) => !escondido(a.autorId)).sort(porData("criadoEm")).map(linhaAchado), s), () => por(encontrados, [], null, true), "encontrados-" + aqui());
}
// Ação no alto da aba: ícone, nome e seta.
function acao(nome, dado, icone, fn) { const l = linha(nome, "", fn, { icone: iconeEl(icone, { tam: 22 }) }); l.dataset.acao = dado; return l; }
const fotoValida = (u) => /^(data:image\/(jpeg|png|webp);base64,|https:\/\/firebasestorage\.googleapis\.com\/)/.test(String(u || ""));
function fotoOuEmoji(foto, especie, icone = "") {
  const f = h("span", "al-foto");
  if (fotoValida(foto)) { const i = document.createElement("img"); i.src = foto; i.alt = ""; f.appendChild(i); }
  else { f.classList.add("sem-foto"); f.appendChild(iconeEl(icone || iconeEspecie(especie)[0], { tam: 24 })); }
  return f;
}
function linhaPet(p, meu) {
  const st = STATUS_PET[p.status] || STATUS_PET.casa, sumiu = p.status === "perdido";
  return item("pet", p.id, { fig: fotoOuEmoji(p.foto, p.especie), nome: p.nome || "Pet", sub: juntar(ESPECIES[p.especie]?.[0], p.raca, (p.cores || []).join(" e ")),
    msg: sumiu ? juntar(p.perdidoLocal?.nome, longe(p.perdidoLocal), dataCurta(p.perdidoEm)) : "", st: meu && sumiu ? st[0] : "", cor: "vermelho", aoTocar: () => (meu ? opcoesMeuPet(p) : abrirRg(p.id)) });
}
function linhaAchado(a) {
  return item("achado", a.id, { fig: fotoOuEmoji(a.foto, a.especie), nome: ESPECIES[a.especie]?.[0] || "Animal", sub: juntar(a.raca, (a.cores || []).join(" e "), nomePorte(a.especie, a.porte)), msg: juntar(a.local?.nome, longe(a.local), dataCurta(a.quando || a.criadoEm)), aoTocar: () => abrirAchado(a.id) });
}
// Foto reduzida para caber no documento (sem Storage): JPEG até ~250 KB.
function reduzirFoto(arquivo) {
  return new Promise((ok, erro) => {
    const img = new Image(), url = URL.createObjectURL(arquivo);
    img.onload = () => {
      let lado = 640, q = 0.8, r = "";
      for (let i = 0; i < 6; i++) {
        const k = Math.min(1, lado / Math.max(img.width, img.height));
        const cv = document.createElement("canvas"); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
        cv.getContext("2d").drawImage(img, 0, 0, cv.width, cv.height);
        r = cv.toDataURL("image/jpeg", q);
        if (r.length <= 250000) break;
        lado *= 0.8; q -= 0.08;
      }
      URL.revokeObjectURL(url); ok(r);
    };
    img.onerror = () => { URL.revokeObjectURL(url); erro(new Error("foto")); };
    img.src = url;
  });
}
// Cadastro do pet: o mesmo formulário do Social (pet-cadastro.js).
function editarPet(p) {
  abrirCadastroPet({ fb, uid: eu.uid, dados, pet: p || null, pos, toast });
}
// ---------- Pessoas desaparecidas ----------
const CONDICOES = { crianca: "Criança ou adolescente", idoso: "Pessoa idosa", demencia: "Alzheimer ou confusão", deficiencia: "Deficiência ou autismo", adulto: "Adulto", outro: "Outra situação" };
const PARENTESCOS_DESAP = { pais: "Pai ou mãe", filho: "Filho ou filha", conjuge: "Cônjuge", irmao: "Irmão ou irmã", parente: "Outro parente", responsavel: "Responsável legal", amigo: "Amigo ou vizinho" };
const STATUS_DESAP = { analise: ["Em análise", "amarelo"], ativo: ["Procurando", "vermelho"], encontrado: ["Encontrado", "verde"], removido: ["Encerrado", "cinza"] };
const idadeTxt = (d) => (Number.isInteger(d.idade) ? `${d.idade} ${d.idade === 1 ? "ano" : "anos"}` : "");
function abaPessoas() {
  corpo().appendChild(grupo(acao("Registrar desaparecimento", "desaparecido", "pessoa", registrarPessoa), acao("Encontrei alguém perdido", "acheiPessoa", "lupa", acheiPessoa)));
  const meus = secao("Seus avisos"), col = fb.collection(fb.db, "desaparecidos"), lig = perto();
  ouvir(fb.query(col, fb.where("autorId", "==", eu.uid), fb.limit(10)), (s) => por(meus, itensDe(s).map((d) => linhaPessoa(d, true)), s), () => por(meus, [], null, true), "pessoas");
  if (!lig) return;
  const area = secao("Desaparecidos por perto");
  ouvir(fb.query(col, fb.where("status", "==", "ativo"), fb.where("geo4", "in", lig), fb.limit(40)), (s) => por(area, itensDe(s).filter((d) => d.autorId !== eu.uid).sort(porData("quando")).map((d) => linhaPessoa(d, false)), s), () => por(area, [], null, true), "pessoas-perto-" + aqui());
}
function linhaPessoa(d, meu) {
  const st = STATUS_DESAP[d.status] || STATUS_DESAP.ativo;
  return item("desaparecido", d.id, { fig: fotoOuEmoji(d.foto, "", "pessoa"), nome: d.nome || "Pessoa", sub: juntar(idadeTxt(d), CONDICOES[d.condicao]), msg: juntar(d.visto, longe(d), dataCurta(d.quando)), st: meu ? st[0] : "", cor: st[1], aoTocar: () => abrirPessoa(d.id) });
}
function registrarPessoa() {
  const { corpo: c, fechar, folha } = abrirTela("Registrar desaparecimento");
  const st = { condicao: "", parentesco: "", sexo: "", foto: "" };
  c.appendChild(h("p", "al-nota", "Não existe prazo de 24 h: registre na polícia agora. A equipe confere o boletim antes de publicar."));
  const fotoBox = h("div", "al-pfoto");
  const prev = h("label", "al-pfoto-prev"); prev.setAttribute("aria-label", "Foto recente da pessoa"); const inp = h("input"); inp.type = "file"; inp.accept = "image/*"; inp.id = "alDesFoto";
  const pintarFoto = () => { prev.replaceChildren(st.foto ? fotoOuEmoji(st.foto, "", "pessoa") : ic("camera"), inp); };
  inp.addEventListener("change", async () => { const f = inp.files?.[0]; inp.value = ""; if (!f) return; try { st.foto = await reduzirFoto(f); pintarFoto(); folha.marcarMexido?.(); } catch { toast("Não foi possível usar essa foto."); } });
  pintarFoto();
  const nome = campo("Nome completo", "alDesNome"), idade = campo("Idade", "alDesIdade", { max: 3, modo: "numeric" });
  const campos = h("div"); campos.append(nome.el, idade.el); fotoBox.append(prev, campos); c.appendChild(fotoBox);
  tit(c, "Situação");
  c.appendChild(escolha(Object.entries(CONDICOES), { dado: "condicao", rotulo: "Situação", aoTocar: (k) => { st.condicao = k; folha.marcarMexido?.(); } }));
  const desc = campo("Como ela é", "alDesDesc", { max: 500, linhas: 3, ph: "Altura, cabelo, roupa que usava..." }), sin = campo("Sinais (opcional)", "alDesSinais", { max: 300, ph: "Cicatriz, tatuagem, óculos..." });
  c.append(desc.el, sin.el);
  const visto = campo("Onde foi vista", "alDesVisto", { max: 120, ph: "Rua, bairro ou referência" }), quando = campoQuando("alDes", 365); c.append(visto.el, quando.el);
  tit(c, "Você é");
  c.appendChild(escolha(Object.entries(PARENTESCOS_DESAP), { dado: "parentesco", rotulo: "Você é", aoTocar: (k) => { st.parentesco = k; folha.marcarMexido?.(); } }));
  const bo = campo("Número do boletim de ocorrência", "alDesBo", { max: 40 }); c.appendChild(bo.el);
  const lc = h("label", "ent-check"); const ck = h("input"); ck.type = "checkbox"; ck.id = "alDesDeclaro";
  lc.append(ck, h("span", null, "Sou parente ou responsável e o desaparecimento foi registrado na polícia. Aviso falso leva a banimento e pode ser crime.")); c.appendChild(lc);
  const ok = botao("Enviar para conferência", "ent-btn", async () => {
    const n = nome.i.value.trim(), ida = idade.i.value.trim() === "" ? null : Number(idade.i.value);
    if (n.length < 3) { toast("Escreva o nome da pessoa."); nome.i.focus(); return; }
    if (ida !== null && !(Number.isInteger(ida) && ida >= 0 && ida <= 120)) { toast("Confira a idade."); idade.i.focus(); return; }
    if (!st.condicao) { toast("Escolha a situação da pessoa."); return; }
    if (desc.i.value.trim().length < 10) { toast("Descreva a pessoa com pelo menos 10 letras."); desc.i.focus(); return; }
    if (!st.parentesco) { toast("Diga quem você é para a pessoa."); return; }
    const nbo = bo.i.value.trim().replace(/\s+/g, "");
    if (!/^[A-Za-z0-9./-]{4,40}$/.test(nbo)) { toast("Informe o número do boletim de ocorrência."); bo.i.focus(); return; }
    if (!ck.checked) { toast("Marque a declaração para continuar."); return; }
    ok.disabled = true;
    const g = await lerGps(8000) || pos;
    if (!g) { ok.disabled = false; toast("Ative a localização para marcar a região."); return; }
    try {
      // O servidor confere tudo, grava o aviso "em análise" e abre o chamado urgente para a equipe conferir o boletim.
      await acaoRoubos("desaparecido", {
        nome: n, idade: ida, condicao: st.condicao, parentesco: st.parentesco, descricao: desc.i.value.trim().slice(0, 500),
        sinais: sin.i.value.trim().slice(0, 300), visto: visto.i.value.trim().slice(0, 120), bo: nbo, declaro: true,
        quando: quando.ler(), lat: g.lat, lng: g.lng, ...(st.foto ? { foto: st.foto } : {})
      });
      fechar(); toast("Enviado. A equipe confere o boletim e publica o aviso.");
      if (aba === "pets") pintarAba();
    } catch (e) { ok.disabled = false; toast(e?.message || "Não foi possível agora."); }
  });
  ok.id = "alDesOk"; pe(c, ok);
}
// Campo com o nome em cima.
function campo(nome, id, { max = 80, modo = "text", ph = "", val = "", linhas = 0, lista = "" } = {}) {
  const el = h("label", "ent-campo"), i = h(linhas ? "textarea" : "input"); i.id = id; i.maxLength = max; i.value = val || ""; i.placeholder = ph; i.autocomplete = "off"; if (linhas) i.rows = linhas; else i.inputMode = modo; if (lista) i.setAttribute("list", lista);
  el.append(h("span", null, nome), i); return { el, i };
}
// Dia e hora (o campos.js abre o calendário e o relógio do site).
function campoQuando(id, dias) {
  const dois = (n) => String(n).padStart(2, "0"), hoje = new Date(), dia = (d) => `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
  const d = campo("Dia", id + "Dia"), t = campo("Hora", id + "Hora"), el = h("div", "ent-duplo"); d.i.type = "date"; t.i.type = "time"; el.append(d.el, t.el);
  d.i.value = d.i.max = dia(hoje); d.i.min = dia(new Date(Date.now() - dias * 864e5)); t.i.value = `${dois(hoje.getHours())}:${dois(hoje.getMinutes())}`;
  return { el, ler: () => Math.min(Date.now() - 1000, new Date(`${d.i.value}T${t.i.value || "12:00"}`).getTime() || Date.now() - 1000) };
}
async function abrirPessoa(id) {
  const { corpo: c, fechar } = abrirTela("Desaparecido");
  try {
    const s = await fb.getDoc(fb.doc(fb.db, "desaparecidos", id));
    if (!s.exists()) { c.appendChild(vazio("Aviso não encontrado.")); return; }
    const d = { id, ...s.data() }, meu = d.autorId === eu.uid, st = STATUS_DESAP[d.status] || STATUS_DESAP.ativo;
    c.append(cabeca(fotoOuEmoji(d.foto, "", "pessoa"), d.nome, juntar(idadeTxt(d), CONDICOES[d.condicao]), st),
      dadosEm([["Visto por último", juntar(d.visto, dataCurta(d.quando))], ["Como é", d.descricao], ["Sinais", d.sinais], ["Região", [d.cidade, d.uf].filter(Boolean).join("/")]]));
    if (meu) {
      if (d.status === "analise") c.appendChild(h("p", "al-nota", "A equipe está conferindo o boletim. Depois disso o aviso aparece para quem está perto."));
      tit(c, "Pistas");
      const lp = h("div"); c.appendChild(lp);
      if (["analise", "ativo"].includes(d.status)) pe(c, botao(`${d.nome.split(" ")[0]} foi encontrado(a)`, "ent-btn", async () => {
        try { await acaoRoubos("statusDesap", { id, status: "encontrado" }); toast("Que alívio! Aviso encerrado."); fechar(); pintarAba(); } catch (e) { toast(e?.message || "Não foi possível agora."); }
      }));
      await pintarPistas(lp, "desaparecidos", id);
      return;
    }
    if (d.status === "ativo") {
      c.appendChild(h("p", "al-nota", "Não aborde a pessoa à força. Se ela estiver em perigo, ligue 190."));
      const bt = botao("Vi esta pessoa", "ent-btn", () => pistaPessoa(d)); bt.id = "alDesVi"; pe(c, bt);
    }
  } catch { c.appendChild(vazio("Não deu para carregar.")); }
}
// As pistas que chegaram (desaparecido ou ocorrência).
async function pintarPistas(alvo, colecao, id) {
  alvo.replaceChildren(vazio("Carregando..."));
  try {
    const s = await fb.getDocs(fb.query(fb.collection(fb.db, colecao, id, "pistas"), fb.limit(50)));
    if (semResposta(s)) { alvo.replaceChildren(vazioRede("Sem conexão: não deu para carregar.", () => pintarPistas(alvo, colecao, id))); return; }
    const l = s.docs.map((x) => x.data()).sort(porData("criadoEm"));
    alvo.replaceChildren(...(l.length ? l.map((p) => {
      const b = h("div", "al-pista"); b.append(h("p", null, p.texto), h("small", null, juntar(p.anonimo ? (/^Alerta automático/.test(p.texto) ? "Alerta automático" : "Pista anônima") : p.nome || "Alguém", dataCurta(p.criadoEm))));
      if (Number.isFinite(p.lat)) { const a = h("a", "pr-trocar", "Ver no mapa"); a.href = `https://www.google.com/maps?q=${p.lat},${p.lng}`; a.target = "_blank"; a.rel = "noopener"; comoChegar(a, { lat: p.lat, lng: p.lng, nome: "Onde viram", sub: "ponto aproximado", soVer: true, toast }); b.appendChild(a); }
      if (!p.anonimo && p.uid && colecao === "ocorrencias") b.appendChild(botao("Conversar", "pr-trocar", () => conversar(p.uid)));
      return b;
    }) : [h("p", "al-nota", "Nenhuma pista ainda.")]));
  } catch { alvo.replaceChildren(vazio("Não foi possível ler as pistas.")); }
}
// Alto de um item aberto: foto ou ícone, nome, detalhe e a situação.
function cabeca(fig, nome, sub, st = null) {
  const b = h("div", "al-cab"), t = h("div"); t.append(h("b", null, nome)); if (sub) t.appendChild(h("small", null, sub)); if (st) t.appendChild(h("span", "al-situ " + st[1], st[0]));
  b.append(typeof fig === "string" ? iconeEl(fig, { tam: 28, fundo: true }) : fig, t); return b;
}
function dadosEm(linhas) { const d = h("dl", "al-dl"); linhas.forEach(([a, b]) => { if (b) d.append(h("dt", null, a), h("dd", null, b)); }); return d; }
function pistaPessoa(d) {
  const { corpo: c, fechar } = abrirTela(`Vi ${d.nome.split(" ")[0]}`);
  const t = campo("O que você viu", "alDesPista", { max: 400, linhas: 4, ph: "Onde, quando e como ela estava" });
  let anonimo = true, lugar = true;
  c.append(t.el, grupo(chave("Mandar onde estou", true, (v) => (lugar = v), { id: "alDesPistaLocal", sub: "Ponto aproximado, cerca de 100 m" }), chave("Sem o meu nome", true, (v) => (anonimo = v), { id: "alDesPistaAnonima", sub: "Só a equipe sabe quem mandou" })));
  const ok = botao("Enviar pista à família", "ent-btn", async () => {
    if (t.i.value.trim().length < 3) { toast("Escreva o que você viu."); return; }
    ok.disabled = true;
    const g = lugar ? await lerGps(8000) || pos : null;
    try {
      await acaoRoubos("pistaDesap", { id: d.id, texto: t.i.value.trim().slice(0, 400), anonimo, ...(g ? { lat: g.lat, lng: g.lng } : {}) });
      toast("Pista enviada. Obrigado!"); fechar();
    } catch (e) { ok.disabled = false; toast(e?.message || "Não foi possível agora."); }
  });
  ok.id = "alDesPistaOk"; pe(c, ok);
}
function acheiPessoa() {
  const { corpo: c } = abrirTela("Encontrei alguém perdido");
  const ul = h("ol", "al-passos");
  ["Fique com a pessoa num lugar público. Não leve para casa.", "Ligue 190. Se ela precisar de atendimento, 192.", "Não publique a foto dela.", "Veja se ela está nos avisos abaixo."].forEach((x) => ul.appendChild(h("li", null, x)));
  c.appendChild(ul);
  tit(c, "Desaparecidos por perto");
  const l = h("div"); c.appendChild(l);
  const tel = h("a", "ent-btn al-btn-sos", "Ligar 190"); tel.href = "tel:190"; pe(c, tel);
  if (!perto()) { l.appendChild(h("p", "al-nota", "Ative a localização para ver os avisos por perto.")); return; }
  fb.getDocs(fb.query(fb.collection(fb.db, "desaparecidos"), fb.where("status", "==", "ativo"), fb.where("geo4", "in", perto()), fb.limit(40)))
    .then((s) => { const lista = itensDe(s); l.replaceChildren(...(lista.length ? lista.map((d) => linhaPessoa(d, false)) : [h("p", "al-nota", semResposta(s) ? "Sem conexão: não deu para procurar." : "Nenhum aviso por perto.")])); })
    .catch(() => l.replaceChildren(h("p", "al-nota", "Não deu para procurar agora.")));
}
function opcoesMeuPet(p) {
  const { corpo: c, fechar } = abrirTela(p.nome || "Pet"), sumiu = p.status === "perdido";
  c.appendChild(cartaoRg(p));
  c.appendChild(grupo(sumiu ? linha("Ver encontrados parecidos", "", () => procurarAchados(p, false)) : linha(`${p.nome} sumiu`, "", () => marcarPerdido(p, fechar), { id: "alSumiu" }), linha("Editar", "", () => { fechar(); editarPet(p); }),
    linha("Apagar o cadastro", "", () => confirmarHF({ titulo: "Apagar o RG do pet?", ok: "Apagar", icone: "lixo", aoConfirmar: async () => { await fb.deleteDoc(fb.doc(fb.db, "pets", p.id)); fechar(); } }), { perigo: true })));
  if (sumiu) pe(c, botao(`${p.nome} voltou para casa`, "ent-btn", async () => { try { await fb.updateDoc(fb.doc(fb.db, "pets", p.id), { status: "casa", atualizadoEm: fb.serverTimestamp() }); toast("Que alegria!"); fechar(); } catch (e) { toast("Não foi possível: " + erroAmigavel(e)); } }));
}
function cartaoRg(p) {
  const card = h("div", "al-rg"), cab = h("div", "al-rg-cab"), meu = p.donoId === eu.uid; cab.append(h("b", null, "RG do pet"), h("small", null, rgPet(p.id)));
  const meio = h("div", "al-rg-meio"), nm = h("div"); nm.append(h("b", null, p.nome || "Pet"), h("small", null, juntar(ESPECIES[p.especie]?.[0], p.raca)), h("small", null, `Tutor: ${(p.donoNome || "").split(" ")[0]}`)); meio.append(fotoOuEmoji(p.foto, p.especie), nm);
  card.append(cab, meio, dadosEm([["Sexo", p.sexo === "m" ? "Macho" : p.sexo === "f" ? "Fêmea" : ""], ["Porte", nomePorte(p.especie, p.porte)], ["Cores", (p.cores || []).join(", ")], ["Sinais", p.sinais], ["Microchip", p.microchip]]));
  if (!meu) return card; // o QR é para a coleira: só no seu
  const qr = h("div", "al-rg-qr"); card.appendChild(qr);
  import("./qr.js?v=2").then(async (m) => { const svg = await m.qrSvg(`https://helpfloripa.com.br/alertas.html?pet=${p.id}`, "QR do RG do pet"); if (svg) { qr.innerHTML = ""; qr.appendChild(typeof svg === "string" ? Object.assign(document.createElement("div"), { innerHTML: svg }).firstChild : svg); } }).catch(() => {});
  return card;
}
async function marcarPerdido(p, fecharAntes) {
  const { corpo: c, fechar } = abrirTela(`${p.nome} sumiu`);
  const onde = campo("Onde foi visto por último", "alPerdidoOnde", { max: 120, ph: "Rua, bairro ou referência" });
  c.append(onde.el, h("p", "al-nota", "Quem está por perto vê o aviso. O ponto no mapa é a sua localização de agora."));
  const ok = botao("Avisar que está perdido", "ent-btn", async () => {
    ok.disabled = true;
    const g = await lerGps(8000) || pos;
    if (!g) { ok.disabled = false; toast("Ative a localização para marcar onde ele sumiu."); return; }
    const local = { lat: Math.round(g.lat * 1e4) / 1e4, lng: Math.round(g.lng * 1e4) / 1e4, nome: onde.i.value.trim().slice(0, 120) };
    try {
      await gravarNaRede(() => fb.updateDoc(fb.doc(fb.db, "pets", p.id), { status: "perdido", perdidoEm: fb.serverTimestamp(), perdidoLocal: local, geo4: geohash(g.lat, g.lng, 4), visivel: true, atualizadoEm: fb.serverTimestamp() }), toast);
      fechar(); fecharAntes?.(); toast("Aviso publicado. Procurando animais encontrados parecidos...");
      procurarAchados({ ...p, status: "perdido", perdidoEm: Date.now(), perdidoLocal: local, geo4: geohash(g.lat, g.lng, 4) }, true);
    } catch (e) { ok.disabled = false; toast("Não foi possível: " + erroAmigavel(e)); }
  });
  ok.id = "alPerdidoOk"; pe(c, ok);
}
// Dono procurando: animais encontrados perto (e com o mesmo microchip), ordenados pela semelhança.
async function procurarAchados(p, avisar) {
  const { corpo: c } = abrirTela(`Parecidos com ${p.nome}`);
  c.appendChild(vazio("Procurando..."));
  const col = fb.collection(fb.db, "pets_achados");
  const consultas = [];
  if (p.geo4 || p.perdidoLocal) { const base = p.perdidoLocal || pos; if (base) consultas.push(fb.query(col, fb.where("status", "==", "ativo"), fb.where("geo4", "in", vizinhos(base.lat, base.lng, 4)), fb.limit(60))); }
  if (p.microchip) consultas.push(fb.query(col, fb.where("status", "==", "ativo"), fb.where("microchip", "==", p.microchip), fb.limit(10)));
  const docs = new Map();
  for (const q of consultas) { try { (await fb.getDocs(q)).docs.forEach((d) => docs.set(d.id, { id: d.id, ...d.data() })); } catch {} }
  const lista = [...docs.values()].filter((a) => a.status === "ativo").map((a) => ({ a, n: semelhanca(p, a) })).filter((x) => x.n >= MOSTRAR_A_PARTIR).sort((x, y) => y.n - x.n);
  c.replaceChildren();
  if (!lista.length) { c.appendChild(vazio("Nenhum animal parecido ainda. Quando alguém publicar um, avisamos no Mensagens.")); return; }
  for (const { a, n } of lista.slice(0, 20)) {
    const li = linhaAchado(a); li.appendChild(h("span", "pr-st", `${n}%`)); li.title = textoSemelhanca(n);
    c.appendChild(li);
    if (avisar && n >= AVISO_AUTOMATICO && a.autorId !== eu.uid) avisarPar(a.autorId, { acao: "dono", petId: p.id, achadoId: a.id, nota: n, nome: p.nome }, `Pet: pode ser o pet de ${(dados.nome || "alguém").split(" ")[0]}`);
  }
}
const avisados = new Set();
function avisarPar(uid, cartao, resumo) {
  const k = `${uid}:${cartao.achadoId}:${cartao.petId}`;
  if (avisados.has(k) || !uid || uid === eu.uid) return;
  avisados.add(k);
  // conversa do pet: com quem achou (achado) ou com o tutor do pet perdido (pet) vai direto; as regras conferem
  const servico = cartao.acao === "dono" ? { tipo: "achado", id: cartao.achadoId } : { tipo: "pet", id: cartao.petId };
  mandarMensagem(uid, { tipoArquivo: "cartao", cartao: { tipo: "pet", ...cartao } }, resumo, { servico }).catch(() => {});
}
function achei() {
  abrirCadastroPet({ fb, uid: eu.uid, dados, pos, toast, modo: "achado", aoEnviar: async (v) => {
    const g = await lerGps(8000) || pos;
    if (!g) { toast("Ative a localização para marcar onde encontrou."); return false; }
    const { onde, ...resto } = v;
    const local = { lat: Math.round(g.lat * 1e4) / 1e4, lng: Math.round(g.lng * 1e4) / 1e4, nome: onde || "" };
    try {
      const ref = await gravarNaRede(() => fb.addDoc(fb.collection(fb.db, "pets_achados"), { ...resto, autorId: eu.uid, autorNome: String(dados.nome || "").slice(0, 80), local, geo4: geohash(g.lat, g.lng, 4), quando: fb.serverTimestamp(), status: "ativo", criadoEm: fb.serverTimestamp(), atualizadoEm: fb.serverTimestamp() }), toast);
      toast("Publicado! Procurando o tutor...");
      procurarTutores({ id: ref.id, ...resto, local, geo4: geohash(g.lat, g.lng, 4), quando: Date.now() });
      return true;
    } catch (e) { toast(e?.code === "permission-denied" ? "Esta função ainda está sendo liberada." : "Não foi possível: " + erroAmigavel(e)); return false; }
  } });
}
// Quem achou: pets perdidos perto (e com o mesmo microchip, mesmo em casa), ordenados pela semelhança; avisa os mais parecidos.
async function procurarTutores(a) {
  const { corpo: c } = abrirTela("Possíveis tutores");
  c.appendChild(vazio("Procurando..."));
  const col = fb.collection(fb.db, "pets");
  const consultas = [fb.query(col, fb.where("visivel", "==", true), fb.where("status", "==", "perdido"), fb.where("geo4", "in", vizinhos(a.local.lat, a.local.lng, 4)), fb.limit(60))];
  if (a.microchip) consultas.push(fb.query(col, fb.where("visivel", "==", true), fb.where("microchip", "==", a.microchip), fb.limit(5)));
  const docs = new Map();
  for (const q of consultas) { try { (await fb.getDocs(q)).docs.forEach((d) => docs.set(d.id, { id: d.id, ...d.data() })); } catch {} }
  const lista = [...docs.values()].filter((p) => p.donoId !== eu.uid).map((p) => ({ p, n: semelhanca(p, a) })).filter((x) => x.n >= MOSTRAR_A_PARTIR).sort((x, y) => y.n - x.n);
  c.replaceChildren();
  if (!lista.length) { c.appendChild(vazio("Nenhum pet perdido parecido ainda. Seu aviso fica publicado para o tutor achar.")); return; }
  c.appendChild(h("p", "al-nota", "Já avisamos os tutores dos mais parecidos, no Mensagens."));
  for (const { p, n } of lista.slice(0, 20)) {
    const li = linhaPet(p, false); li.appendChild(h("span", "pr-st", `${n}%`)); li.title = textoSemelhanca(n);
    c.appendChild(li);
    const card = { acao: "achado", petId: p.id, achadoId: a.id, nota: n, nome: p.nome };
    if (n >= AVISO_AUTOMATICO) avisarPar(p.donoId, card, `Pet: encontraram um animal parecido com ${p.nome}`);
    else c.appendChild(botao(`Avisar o tutor de ${p.nome}`, "ent-mini", (e) => { avisarPar(p.donoId, card, `Pet: encontraram um animal parecido com ${p.nome}`); e.currentTarget.disabled = true; toast("Tutor avisado"); }));
  }
}
async function abrirRg(id) {
  const { corpo: c } = abrirTela("Pet");
  try {
    const d = await fb.getDoc(fb.doc(fb.db, "pets", id));
    if (!d.exists()) { c.appendChild(vazio("Pet não encontrado.")); return; }
    const p = { id, ...d.data() }, sumiu = p.status === "perdido";
    if (sumiu) c.appendChild(h("p", "al-situ vermelho", juntar("Perdido", p.perdidoLocal?.nome, dataCurta(p.perdidoEm))));
    c.appendChild(cartaoRg(p));
    if (p.donoId !== eu.uid) pe(c, botao(sumiu ? `Vi ${p.nome}! Avisar o tutor` : `Falar com o tutor de ${p.nome}`, "ent-btn", async () => {
      await mandarMensagem(p.donoId, { tipoArquivo: "cartao", cartao: { tipo: "pet", acao: "vi", petId: p.id, nome: p.nome } }, `Pet: vi o seu pet, ${p.nome}`, { servico: { tipo: "pet", id: p.id } }).catch(() => {});
      conversar(p.donoId, { tipo: "pet", id: p.id });
    }));
  } catch { c.appendChild(vazio("Você não tem acesso a este pet.")); }
}
async function abrirAchado(id) {
  const { corpo: c, fechar } = abrirTela("Animal encontrado");
  try {
    const d = await fb.getDoc(fb.doc(fb.db, "pets_achados", id));
    if (!d.exists()) { c.appendChild(vazio("Aviso não encontrado.")); return; }
    const a = { id, ...d.data() };
    c.append(cabeca(fotoOuEmoji(a.foto, a.especie), ESPECIES[a.especie]?.[0] || "Animal", juntar(a.raca, (a.cores || []).join(" e "), nomePorte(a.especie, a.porte)), a.status !== "ativo" ? ["Já voltou para casa", "verde"] : null),
      dadosEm([["Encontrado em", juntar(a.local?.nome, longe(a.local), dataCurta(a.quando || a.criadoEm))], ["Sinais", a.sinais], ["Microchip", a.microchip]]));
    if (a.autorId === eu.uid) {
      if (a.status !== "ativo") return;
      c.appendChild(grupo(linha("Procurar o tutor de novo", "", () => procurarTutores(a))));
      pe(c, botao("Já devolvi ao tutor", "ent-btn", async () => { try { await fb.updateDoc(fb.doc(fb.db, "pets_achados", id), { status: "devolvido", atualizadoEm: fb.serverTimestamp() }); toast("Obrigado!"); fechar(); } catch (e) { toast("Não foi possível: " + erroAmigavel(e)); } }));
      return;
    }
    // Meus pets parecidos com este.
    const s = await fb.getDocs(fb.query(fb.collection(fb.db, "pets"), fb.where("donoId", "==", eu.uid), fb.limit(20))).catch(() => null);
    const meus = (s?.docs || []).map((x) => ({ id: x.id, ...x.data() })).map((p) => ({ p, n: semelhanca(p, a) })).sort((x, y) => y.n - x.n);
    if (meus[0]?.n >= MOSTRAR_A_PARTIR) c.appendChild(h("p", "al-situ verde", `${textoSemelhanca(meus[0].n)} com ${meus[0].p.nome} (${meus[0].n}%)`));
    pe(c, botao("É o meu! Falar com quem encontrou", "ent-btn", async () => {
      if (meus[0]) await mandarMensagem(a.autorId, { tipoArquivo: "cartao", cartao: { tipo: "pet", acao: "dono", petId: meus[0].p.id, achadoId: a.id, nota: meus[0].n, nome: meus[0].p.nome } }, "Pet: acho que é o meu pet", { servico: { tipo: "achado", id: a.id } }).catch(() => {});
      conversar(a.autorId, { tipo: "achado", id: a.id });
    }));
  } catch { c.appendChild(vazio("Não deu para carregar.")); }
}

// =====================================================
// ROUBOS E FURTOS (18/11/2026: cartões no padrão do site, identificação conferida — IMEI pela soma, placa no padrão
// antigo ou Mercosul —, ocorrência repetida avisada e, para carro/moto, a busca de anúncios com a mesma placa)
// =====================================================
const TIPO_OC = { roubo: ["Roubo", "Com ameaça ou violência"], furto: ["Furto", "Levaram sem ninguém ver"], golpe: ["Golpe", "Pix, venda falsa, link"], suspeita: ["Suspeita", "Algo estranho na rua"] };
const OBJ_IC = { celular: "celular", bike: "bicicleta", carro: "carro", moto: "moto", notebook: "notebook", documento: "documento", pet: "pata", outro: "caixa" };
const NOME_OBJ = { celular: "Celular", bike: "Bicicleta", carro: "Carro", moto: "Moto", notebook: "Notebook", documento: "Documentos", pet: "Animal", outro: "Outro" };
const ehVeiculo = (o) => o === "carro" || o === "moto";
const PAGINA_VENDA = { lojinha: "shopping.html", automotivo: "automotivo.html" };
const linkVenda = (a) => `${PAGINA_VENDA[a.tipoNegocio] || "shopping.html"}?negocio=${encodeURIComponent(a.negocioId)}&de=alerta`;

function abaRoubos() {
  corpo().appendChild(grupo(acao("Registrar ocorrência", "registrar", "sirene", () => registrarOcorrencia()), acao("Consultar antes de comprar", "consultar", "lupa", () => consultar(""))));
  const minhas = secao("Suas ocorrências"), col = fb.collection(fb.db, "ocorrencias"), lig = perto();
  (async () => {
    const ids = new Set(Array.isArray(dados.minhasOcorrencias) ? dados.minhasOcorrencias : []), l = []; let s0 = null;
    try { (s0 = await fb.getDocs(fb.query(col, fb.where("autorId", "==", eu.uid), fb.limit(20)))).docs.forEach((d) => { ids.delete(d.id); l.push({ id: d.id, ...d.data() }); }); } catch {}
    await Promise.all([...ids].slice(0, 20).map(async (id) => { try { const d = await fb.getDoc(fb.doc(fb.db, "ocorrencias", id)); if (d.exists()) l.push({ id, ...d.data() }); } catch {} }));
    por(minhas, l.sort(porData("criadoEm")).map((o) => linhaOcorrencia(o, true)), s0, !s0);
  })();
  if (!cfg.roubosArea || !lig) return;
  const area = secao("Por perto, nos últimos 30 dias");
  ouvir(fb.query(col, fb.where("status", "==", "ativo"), fb.where("geo4", "in", lig), fb.limit(60)), (s) => {
    const minha = new Set(dados.minhasOcorrencias || []);
    por(area, itensDe(s).filter((o) => o.autorId !== eu.uid && !minha.has(o.id) && Date.now() - ms(o.quando) < 30 * 864e5 && (distKm(pos, o) ?? 0) <= Math.max(cfg.raio, 5)).sort(porData("quando")).map((o) => linhaOcorrencia(o, false)), s);
  }, () => por(area, [], null, true));
}
const nomeOcorrencia = (o) => `${TIPOS_OCORRENCIA[o.tipo] || "Ocorrência"}: ${ehVeiculo(o.objeto) && o.veiculo?.modelo ? [o.veiculo.marca, o.veiculo.modelo].filter(Boolean).join(" ") : (OBJETOS[o.objeto]?.[0] || "objeto").toLowerCase()}`;
const situOcorrencia = (o) => (o.status === "ativo" ? ["Ativa", "vermelho"] : o.status === "recuperado" ? ["Recuperado", "verde"] : ["Encerrada", ""]);
function linhaOcorrencia(o, minha) {
  const st = situOcorrencia(o);
  return item("ocorrencia", o.id, { fig: OBJ_IC[o.objeto] || "caixa", nome: nomeOcorrencia(o), sub: juntar(o.bairro || o.cidade, longe(o), dataCurta(o.quando)), msg: o.descricao, st: minha ? st[0] : "", cor: st[1], aoTocar: () => abrirOcorrencia(o.id) });
}
// Campo de identificação que se ajusta ao objeto: IMEI conferido pela soma, placa no padrão antigo ou Mercosul.
function campoIdentificacao(objeto, inicial = "") {
  const l = h("label", "ent-campo"); const sp = h("span"); const i = h("input"); i.id = "alOcId"; i.maxLength = 40; i.autocomplete = "off"; i.value = inicial;
  const dica = h("small", "al-valida");
  l.append(sp, i, dica);
  const conf = { celular: ["IMEI (15 números)", "Disque *#06# no celular ou veja na caixa e na nota fiscal.", "numeric", "000000000000000"], bike: ["Número do quadro", "Fica gravado embaixo do pedivela, perto dos pedais.", "text", "Ex.: WTU123A4567"], carro: ["Placa", "Padrão antigo (ABC-1234) ou Mercosul (ABC1D23).", "text", "ABC1D23"], moto: ["Placa", "Padrão antigo (ABC-1234) ou Mercosul (ABC1D23).", "text", "ABC1D23"], notebook: ["Número de série", "Fica na etiqueta embaixo do aparelho ou nas configurações.", "text", "Número de série"], outro: ["Número de série (se tiver)", "Ajuda a recuperar e a evitar a revenda.", "text", "Número de série"] }[objeto];
  l.hidden = !conf;
  if (!conf) return { el: l, valor: () => "", ok: () => true };
  sp.textContent = conf[0]; i.inputMode = conf[2]; i.placeholder = conf[3];
  if (ehVeiculo(objeto)) { i.maxLength = 8; i.style.textTransform = "uppercase"; }
  const validar = () => {
    const v = i.value.trim();
    if (!v) { dica.textContent = conf[1]; dica.className = "al-valida"; return true; }
    let ok = true, msg = "";
    if (objeto === "celular") { ok = imeiOk(v); msg = ok ? "IMEI conferido." : /^\d{15}$/.test(v.replace(/\D/g, "")) ? "Esse IMEI não confere: algum número foi digitado errado." : `Faltam números (${v.replace(/\D/g, "").length} de 15).`; }
    else if (ehVeiculo(objeto)) { ok = placaOk(v); msg = ok ? `Placa ${formatarPlaca(v)}${placaAntiga(v) && normalizarPlaca(v) !== placaAntiga(v) ? ` (antiga: ${formatarPlaca(placaAntiga(v))})` : placaAntiga(v) ? ` (Mercosul: ${placaMercosul(v)})` : ""}.` : "Confira a placa: 3 letras, 1 número, 1 letra ou número e 2 números."; }
    else { ok = normalizarId(v).length >= 4; msg = ok ? "" : "Número muito curto."; }
    dica.textContent = msg || conf[1]; dica.className = "al-valida " + (ok ? "ok" : "erro");
    return ok;
  };
  i.addEventListener("input", () => { if (objeto === "celular") i.value = i.value.replace(/\D/g, "").slice(0, 15); validar(); });
  validar();
  return { el: l, input: i, valor: () => (ehVeiculo(objeto) ? placaMercosul(i.value) : objeto === "celular" ? i.value.replace(/\D/g, "") : normalizarId(i.value)), ok: validar };
}
function camposVeiculo(v = {}) {
  const el = h("div", "ent-duplo al-vei-campos"), moto = v.tipo === "moto";
  const dl = (id, itens) => { if (document.getElementById(id)) return; const d = h("datalist"); d.id = id; itens.forEach((x) => { const o = h("option"); o.value = x; d.appendChild(o); }); document.body.appendChild(d); };
  dl("alMarcasCarro", MARCAS.carro); dl("alMarcasMoto", MARCAS.moto); dl("alCoresVei", CORES_VEICULO);
  const r = { marca: campo("Marca", "alVeiMarca", { val: v.marca, max: 30, lista: moto ? "alMarcasMoto" : "alMarcasCarro" }), modelo: campo("Modelo", "alVeiModelo", { val: v.modelo, max: 40 }), ano: campo("Ano", "alVeiAno", { val: v.ano, max: 4, modo: "numeric" }), cor: campo("Cor", "alVeiCor", { val: v.cor, max: 20, lista: "alCoresVei" }) };
  el.append(...Object.values(r).map((x) => x.el)); const t = (k) => r[k].i.value.trim();
  return { el, ler: () => ({ marca: t("marca").slice(0, 30), modelo: t("modelo").slice(0, 40), ano: /^\d{4}$/.test(t("ano")) ? t("ano") : "", cor: t("cor").slice(0, 20) }), tipo: (k) => { r.marca.i.setAttribute("list", k === "moto" ? "alMarcasMoto" : "alMarcasCarro"); } };
}
function registrarOcorrencia(pre = {}) {
  const { corpo: c, fechar, folha } = abrirTela("Registrar ocorrência");
  const st = { tipo: pre.tipo || "furto", objeto: pre.objeto || "celular", anonimo: true, veiculoDoc: pre.veiculo || null };
  tit(c, "O que aconteceu");
  const oque = h("p", "al-nota"), pintarOque = () => { oque.textContent = TIPO_OC[st.tipo][1] + "."; };
  c.append(escolha(Object.entries(TIPO_OC).map(([k, [n]]) => [k, n]), { dado: "tipo", atual: st.tipo, rotulo: "O que aconteceu", aoTocar: (k) => { st.tipo = k; pintarOque(); folha.marcarMexido?.(); } }), oque); pintarOque();
  tit(c, "O que foi levado");
  c.appendChild(escolha(Object.keys(OBJETOS).map((k) => [k, NOME_OBJ[k], OBJ_IC[k]]), { dado: "objeto", icones: true, atual: st.objeto, rotulo: "O que foi levado", aoTocar: (k) => { if (st.objeto !== k) st.veiculoDoc = null; st.objeto = k; pintarId(); folha.marcarMexido?.(); } }));
  const caixaId = h("div", "al-id"); c.appendChild(caixaId);
  let idAtual = null, veiAtual = null, vez = 0;
  const pintarId = async () => {
    const o = st.objeto, v = ++vez, partes = [];
    const meus = ehVeiculo(o) ? (await lerMeusVeiculos().catch(() => [])).filter((x) => x.tipo === o) : [];
    if (v !== vez) return; // trocou de objeto enquanto lia os veículos
    if (o === "pet") partes.push(h("p", "al-nota", "Se é o seu pet, marque como perdido: ele é comparado com os animais encontrados por perto."), botao("Ir para Pets", "ent-mini", () => { fechar(); aba = "pets"; quem = "pets"; pintarAba(); }));
    if (o === "documento") partes.push(h("p", "al-nota", "Não coloque o número dos documentos. Bloqueie os cartões no app do banco."));
    if (meus.length) partes.push(escolha(meus.map((x) => [x.id, `${nomeVeiculo(x)} · ${formatarPlaca(x.placa)}`]), { dado: "veiculo", atual: st.veiculoDoc?.id || "", rotulo: "Seus veículos", aoTocar: (k) => { st.veiculoDoc = meus.find((x) => x.id === k); pintarId(); } }));
    idAtual = campoIdentificacao(o, st.veiculoDoc ? formatarPlaca(st.veiculoDoc.placa) : ""); partes.push(idAtual.el);
    veiAtual = ehVeiculo(o) ? camposVeiculo(st.veiculoDoc || { tipo: o }) : null; if (veiAtual) partes.push(veiAtual.el);
    caixaId.replaceChildren(...partes);
  };
  pintarId();
  const desc = campo("Como foi", "alOcDesc", { max: 500, linhas: 3, ph: "O que houve, marca, cor... Sem dados pessoais" }), bairro = campo("Bairro", "alOcBairro", { max: 60, val: dados.bairro }), quando = campoQuando("alOc", 60);
  c.append(desc.el, bairro.el, quando.el, grupo(chave("Sem o meu nome", true, (v) => (st.anonimo = v), { id: "alOcAnonimo", sub: "Só a moderação sabe quem registrou" })), h("p", "al-nota", "O ponto no mapa é aproximado. Registre também o boletim na polícia."));
  const ok = botao("Registrar ocorrência", "ent-btn", async () => {
    const d = desc.i.value.trim();
    if (idAtual && !idAtual.ok()) { toast(st.objeto === "celular" ? "Confira o IMEI: 15 números (*#06# no celular)." : "Confira a placa (ABC-1234 ou ABC1D23)."); idAtual.input?.focus(); return; }
    if (!idAtual) return;
    const ident = idAtual.valor();
    if (ehVeiculo(st.objeto) && !ident) { toast("Para carro ou moto, a placa é obrigatória: é por ela que o Help Floripa procura o veículo."); idAtual.input?.focus(); return; }
    if (d.length < 10) { toast("Descreva com pelo menos 10 letras."); desc.i.focus(); return; }
    ok.disabled = true;
    // Já existe ocorrência ativa com o mesmo número? (outra pessoa já registrou, ou é repetida)
    if (ident) {
      try {
        const formas = ehVeiculo(st.objeto) ? formasPlaca(ident) : [ident];
        const s = await fb.getDocs(fb.query(fb.collection(fb.db, "ocorrencias"), fb.where("status", "==", "ativo"), fb.where("identificador", "in", formas), fb.limit(3)));
        const ja = s.docs.find((x) => !(dados.minhasOcorrencias || []).includes(x.id) && x.data().autorId !== eu.uid);
        const minhaJa = s.docs.find((x) => (dados.minhasOcorrencias || []).includes(x.id) || x.data().autorId === eu.uid);
        if (minhaJa) { ok.disabled = false; toast("Você já tem uma ocorrência ativa com esse número."); abrirOcorrencia(minhaJa.id); return; }
        if (ja && !(await confirmarHF({ titulo: "Já existe um alerta com esse número", texto: `Alguém registrou ${TIPOS_OCORRENCIA[ja.data().tipo]?.toLowerCase() || "uma ocorrência"} com esse número em ${new Date(ms(ja.data().quando)).toLocaleDateString("pt-BR")}. Se é o mesmo caso, mande uma pista em vez de registrar de novo.`, ok: "Registrar mesmo assim", cancelar: "Voltar", icone: "alerta", cor: "normal" }))) { ok.disabled = false; return; }
      } catch {}
    }
    const g = await lerGps(8000) || pos;
    if (!g) { ok.disabled = false; toast("Ative a localização para marcar a região."); return; }
    const vei = veiAtual?.ler(), em = quando.ler();
    try {
      // O servidor confere tudo, guarda a autoria (anônima) e marca o veículo cadastrado como roubado.
      const r = await acaoRoubos("ocorrencia", {
        anonimo: st.anonimo, tipo: st.tipo, objeto: st.objeto, identificador: ident, descricao: d.slice(0, 500), quando: em,
        lat: g.lat, lng: g.lng, bairro: bairro.i.value.trim().slice(0, 60),
        ...(vei && (vei.marca || vei.modelo || vei.ano || vei.cor) ? { veiculo: vei } : {}),
        ...(st.veiculoDoc && !st.veiculoDoc._guardado ? { veiculoId: st.veiculoDoc.id } : {})
      });
      dados.minhasOcorrencias = [...(dados.minhasOcorrencias || []), r.id];
      meusVeiculosCache = null;
      if (st.veiculoDoc?._guardado) await marcarVeiculo(st.veiculoDoc, { status: "roubado", ocorrenciaId: r.id, roubadoEm: Date.now() }).catch(() => {});
      fechar(); toast("Ocorrência registrada");
      dicas(st.objeto, ehVeiculo(st.objeto) ? { tipo: st.objeto, placa: ident, ...(vei || {}), uf: dados.uf, cidade: dados.cidade, quando: fb.Timestamp.fromMillis(em) } : null);
      if (aba === "roubos" || aba === "veiculos") pintarAba();
    } catch (e) { ok.disabled = false; toast(e.message || "Não foi possível agora."); }
  });
  ok.id = "alOcOk"; pe(c, ok);
}
function dicas(objeto, veiculo = null) {
  const { corpo: c } = abrirTela("O que fazer agora");
  const ul = h("ol", "al-passos"); (DICAS_OCORRENCIA[objeto] || DICAS_OCORRENCIA.outro).forEach((t) => ul.appendChild(h("li", null, t)));
  if (veiculo) { tit(c, "Anúncios no Help Floripa"); const r = h("div"); c.appendChild(r); buscarEm(r, veiculo); tit(c, "Próximos passos"); }
  c.append(ul, h("p", "al-nota", "As pistas chegam na ocorrência. Quando recuperar, marque lá."));
}
// Procura anúncios do veículo e mostra ali mesmo.
function buscarEm(alvo, v) { alvo.replaceChildren(vazio("Procurando...")); procurarAnuncios(v).then((res) => alvo.replaceChildren(blocoAnuncios(res, v))); }
async function abrirOcorrencia(id) {
  const { corpo: c, fechar } = abrirTela("Ocorrência");
  try {
    const d = await fb.getDoc(fb.doc(fb.db, "ocorrencias", id));
    if (!d.exists()) { c.appendChild(vazio("Ocorrência não encontrada.")); return; }
    const o = { id, ...d.data() }, minha = o.autorId === eu.uid || (dados.minhasOcorrencias || []).includes(id), v = o.veiculo;
    c.append(cabeca(OBJ_IC[o.objeto] || "caixa", nomeOcorrencia(o), juntar(o.bairro, o.cidade, longe(o)), situOcorrencia(o)),
      dadosEm([["Quando", dataCurta(o.quando)], [ehVeiculo(o.objeto) ? "Placa" : o.objeto === "celular" ? "IMEI" : "Número", o.identificador && (ehVeiculo(o.objeto) ? formatarPlaca(o.identificador) : o.identificador)], ["Veículo", v && juntar(v.marca, v.modelo, v.ano, v.cor)], ["Como foi", o.descricao]]));
    if (minha) {
      const vei = ehVeiculo(o.objeto) && o.identificador && o.status === "ativo" ? h("div") : null, lp = h("div");
      if (vei) { tit(c, "Anúncios no Help Floripa"); c.appendChild(vei); }
      tit(c, "Pistas"); c.appendChild(lp);
      if (o.status === "ativo") pe(c, botao("Recuperei", "ent-btn", async () => {
        try {
          await acaoRoubos("status", { id, status: "recuperado" }); // o servidor tira o veículo ligado do "roubado"
          meusVeiculosCache = null; toast("Que bom! Alerta encerrado."); fechar(); if (aba === "roubos" || aba === "veiculos") pintarAba();
        } catch (e) { toast(e.message || "Não foi possível agora."); }
      }));
      if (vei) buscarEm(vei, { tipo: o.objeto, placa: o.identificador, ...(v || {}), uf: o.uf, cidade: o.cidade, quando: o.quando });
      await pintarPistas(lp, "ocorrencias", id);
      return;
    }
    if (o.status === "ativo") pe(c, botao("Tenho uma pista", "ent-btn", () => mandarPista(id)));
  } catch { c.appendChild(vazio("Não deu para carregar.")); }
}
function mandarPista(id, textoPronto = "") {
  const { corpo: c, fechar } = abrirTela("Mandar uma pista");
  const t = campo("O que você viu", "alPista", { max: 400, linhas: 4, ph: "Onde e quando", val: textoPronto }); let anonimo = true;
  c.append(t.el, grupo(chave("Sem o meu nome", true, (v) => (anonimo = v), { id: "alPistaAnonima" })), h("p", "al-nota", "Não se arrisque. Em flagrante, ligue 190."));
  const ok = botao("Enviar pista", "ent-btn", async () => {
    if (t.i.value.trim().length < 3) { toast("Escreva a pista."); return; }
    ok.disabled = true;
    try { await gravarPista(id, t.i.value.trim(), anonimo); toast("Pista enviada. Obrigado!"); fechar(); }
    catch (e) { ok.disabled = false; toast(e.message || "Não foi possível agora."); }
  });
  ok.id = "alPistaOk"; pe(c, ok);
}
async function gravarPista(id, texto, anonimo) {
  return acaoRoubos("pista", { id, texto: texto.slice(0, 400), anonimo });
}
// Consulta antes de comprar usado: escolhe o que é, o campo se ajusta e confere o número (IMEI pela soma, placa nos
// dois padrões). Para carro/moto mostra também se está anunciado no Help Floripa.
const TIPOS_CONSULTA = { celular: ["Celular", "celular"], veiculo: ["Carro ou moto", "carro"], bike: ["Bicicleta", "bicicleta"], outro: ["Outro", "notebook"] };
const chaveConsultas = () => `hf-consultas-${eu?.uid || ""}`;
function lerConsultas() { try { return JSON.parse(localStorage.getItem(chaveConsultas()) || "[]"); } catch { return []; } }
function guardarConsulta(tipo, numero, achou) { try { const l = lerConsultas().filter((x) => x.n !== numero); l.unshift({ t: tipo, n: numero, a: achou ? 1 : 0, em: Date.now() }); localStorage.setItem(chaveConsultas(), JSON.stringify(l.slice(0, 6))); } catch {} }
async function consultar(inicial, tipoIni = "") {
  const { corpo: c, folha } = abrirTela("Consultar antes de comprar"); folha.dataset.semPerguntar = "";
  let tipo = tipoIni || (inicial ? (placaOk(inicial) ? "veiculo" : /^\d{15}$/.test(String(inicial).replace(/\D/g, "")) ? "celular" : "outro") : "celular");
  const g = h("div"), caixa = h("div"), res = h("div", "al-res"), rec = h("div", "al-recentes"); res.setAttribute("role", "status");
  const pintarTipos = () => g.replaceChildren(escolha(Object.entries(TIPOS_CONSULTA).map(([k, [n, i]]) => [k, n, i]), { dado: "consulta", icones: true, atual: tipo, rotulo: "O que você vai comprar", aoTocar: (k) => { tipo = k; pintarCampo(); res.replaceChildren(); } }));
  let cp = null;
  const pintarCampo = (val = "") => { cp = campoIdentificacao(tipo === "veiculo" ? "carro" : tipo === "outro" ? "notebook" : tipo, val); cp.input.id = "alConsulta"; cp.input.enterKeyHint = "search"; cp.input.addEventListener("keydown", (e) => { if (e.key === "Enter") bt.click(); }); caixa.replaceChildren(cp.el); };
  const bt = botao("Consultar", "ent-btn", async () => {
    if (!cp.ok()) { toast(tipo === "celular" ? "Confira o IMEI (15 números)." : tipo === "veiculo" ? "Confira a placa." : "Confira o número."); return; }
    const x = cp.valor();
    if (x.length < 4) { toast("Digite o número completo."); return; }
    res.replaceChildren(vazio("Consultando..."));
    try {
      const formas = tipo === "veiculo" ? formasPlaca(x) : [x];
      const s = await fb.getDocs(fb.query(fb.collection(fb.db, "ocorrencias"), fb.where("status", "==", "ativo"), fb.where("identificador", "in", formas), fb.limit(5)));
      // Sem o servidor não dá para dizer "nada consta": a pessoa compraria um aparelho roubado achando que conferiu.
      if (semResposta(s)) { res.replaceChildren(vazioRede("Sem conexão: a consulta NÃO foi feita. Não compre antes de conferir.", () => bt.click())); return; }
      const partes = [];
      if (!s.docs.length) partes.push(resultado("verde", "check", "Nenhuma ocorrência com esse número", tipo === "celular" ? "Peça a nota fiscal e confira o IMEI no aparelho (*#06#)." : tipo === "veiculo" ? "Confira o documento, a placa e o chassi e faça a vistoria antes de pagar." : "Peça a nota fiscal e desconfie de preço muito baixo."));
      else {
        const o = { id: s.docs[0].id, ...s.docs[0].data() };
        partes.push(resultado("vermelho", "alerta", `Atenção: consta ${TIPOS_OCORRENCIA[o.tipo]?.toLowerCase() || "ocorrência"}. Não compre.`, juntar(new Date(ms(o.quando)).toLocaleDateString("pt-BR"), o.bairro, o.cidade)),
          grupo(linha("Mandar pista anônima", "", () => mandarPista(o.id, `Este número foi oferecido à venda${dados.cidade ? " em " + dados.cidade : ""}.`))));
        // Quem registrou fica sabendo que alguém consultou (pista anônima automática, 1 vez por sessão).
        const k = `hf-consulta-${o.id}`;
        try { if (!sessionStorage.getItem(k)) { sessionStorage.setItem(k, "1"); acaoRoubos("pista", { id: o.id, auto: "consulta" }).catch(() => {}); } } catch {}
      }
      if (tipo === "veiculo") {
        try {
          const v = await fb.getDocs(fb.query(fb.collection(fb.db, "veiculos_venda"), fb.where("placaHash", "==", await hashPlaca(x)), fb.limit(5)));
          v.docs.forEach((d) => { const a = d.data(); partes.push(linhaAnuncio(a, "Anunciado no Help Floripa", juntar(a.item || nomeVeiculo(a), a.cidade))); });
        } catch {}
      }
      res.replaceChildren(...partes);
      guardarConsulta(tipo, x, s.docs.length > 0);
      pintarRecentes();
    } catch (e) { res.replaceChildren(vazio("Não foi possível consultar: " + erroAmigavel(e))); }
  });
  bt.id = "alConsultar";
  c.append(g, caixa, res, rec); pe(c, bt);
  const pintarRecentes = () => {
    const l = lerConsultas(); rec.replaceChildren(); if (!l.length) return;
    tit(rec, "Consultas recentes");
    rec.appendChild(grupo(...l.map((q) => linha(q.t === "veiculo" ? formatarPlaca(q.n) : q.n, q.a ? "Tinha alerta" : "Sem alerta", () => { tipo = q.t; pintarTipos(); pintarCampo(q.t === "veiculo" ? formatarPlaca(q.n) : q.n); bt.click(); }))));
  };
  pintarTipos(); pintarCampo(inicial || ""); pintarRecentes();
  if (inicial) bt.click();
}
function resultado(cor, icone, nome, sub) { const b = h("div", "al-resultado " + cor), t = h("div"); t.append(h("b", null, nome), h("small", null, sub)); b.append(iconeEl(icone, { tam: 24 }), t); return b; }
function linhaAnuncio(a, nome, sub, st = "") { const l = h("a", "pr-linha al-anuncio"), t = h("span", "pr-tx"); l.href = linkVenda(a); if (a.id) l.dataset.venda = a.id; t.append(h("b", null, nome), h("small", null, sub)); l.append(iconeEl(a.tipo === "moto" ? "moto" : "carro", { tam: 22, fundo: true }), t); if (st) l.appendChild(h("span", "pr-st", st)); return l; }

// =====================================================
// VEÍCULOS (18/11/2026): o carro/moto da pessoa com a placa guardada só com ela. Roubado → ocorrência + busca de
// anúncios com a mesma placa (veiculos_venda, pelo hash) e parecidos (marca, modelo, cor, ano, lugar).
// Sem as regras novas publicadas, o cadastro fica na conta (usuarios.veiculosGuardados) e passa sozinho depois.
// =====================================================
let meusVeiculosCache = null;
async function lerMeusVeiculos(forcar = false) {
  if (meusVeiculosCache && !forcar) return meusVeiculosCache;
  const guardados = Object.entries(dados.veiculosGuardados || {}).map(([id, v]) => ({ id, ...v, _guardado: true }));
  let l = [];
  try {
    const sv = await fb.getDocs(fb.query(fb.collection(fb.db, "veiculos"), fb.where("donoId", "==", eu.uid), fb.limit(20)));
    if (semResposta(sv)) { const x = [...guardados]; x.semRede = !x.length; return x; } // sem guardar na memória: a próxima leitura tenta de novo
    l = sv.docs.map((d) => ({ id: d.id, ...d.data() }));
    // As regras já aceitam: passa o que estava guardado na conta para a coleção.
    for (const g of guardados) {
      if (l.some((x) => x.id === g.id)) continue;
      try { const r = await acaoRoubos("veiculo", { id: g.id, tipo: g.tipo, placa: g.placa, marca: g.marca, modelo: g.modelo, ano: g.ano, cor: g.cor, apelido: g.apelido }); l.push({ ...g, id: r.id, _guardado: false }); }
      catch { l.push(g); }
    }
    if (guardados.length && guardados.every((g) => l.some((x) => x.id === g.id && !x._guardado))) { fb.setDoc(fb.doc(fb.db, "usuarios", eu.uid), { veiculosGuardados: fb.deleteField() }, { merge: true }).catch(() => {}); dados.veiculosGuardados = {}; }
  } catch { l = guardados; }
  meusVeiculosCache = l.sort((a, b) => ms(b.criadoEm) - ms(a.criadoEm));
  return meusVeiculosCache;
}
async function marcarVeiculo(v, mudancas) {
  meusVeiculosCache = null;
  if (v._guardado) {
    const novo = { ...(dados.veiculosGuardados || {}) }; const { _guardado, id, ...resto } = v;
    Object.entries(mudancas).forEach(([k, x]) => { resto[k] = x && typeof x === "object" && !x.toMillis ? Date.now() : x; });
    novo[v.id] = resto; dados.veiculosGuardados = novo;
    return fb.setDoc(fb.doc(fb.db, "usuarios", eu.uid), { veiculosGuardados: novo }, { merge: true });
  }
  // Os da coleção só o servidor muda (ocorrência e "recuperado" pela função "roubos").
}
async function procurarAnuncios(v) {
  const out = { iguais: [], parecidos: [], erro: false };
  try {
    const hash = v.placaHash || (v.placa ? await hashPlaca(v.placa) : "");
    const col = fb.collection(fb.db, "veiculos_venda");
    if (hash) {
      const si = await fb.getDocs(fb.query(col, fb.where("placaHash", "==", hash), fb.limit(10)));
      if (semResposta(si)) { out.erro = out.semRede = true; return out; }
      out.iguais = si.docs.map((d) => ({ id: d.id, ...d.data() }));
    }
    const filtros = [fb.where("tipo", "==", v.tipo === "moto" ? "moto" : "carro")];
    if (/^[A-Z]{2}$/.test(v.uf || "")) filtros.push(fb.where("uf", "==", v.uf));
    const outros = (await fb.getDocs(fb.query(col, ...filtros, fb.limit(150)))).docs.map((d) => ({ id: d.id, ...d.data() }));
    out.parecidos = outros.filter((a) => a.placaHash !== hash && a.donoId !== eu.uid).map((a) => ({ ...a, _nota: semelhancaVeiculo({ ...v, placaHash: hash }, a) }))
      .filter((a) => a._nota >= PARECIDO_A_PARTIR).sort((a, b) => b._nota - a._nota).slice(0, 8);
  } catch { out.erro = true; }
  return out;
}
function blocoAnuncios(res, v) {
  const w = h("div", "al-anuncios");
  if (res.erro) { w.appendChild(h("p", "al-nota", res.semRede ? "Sem conexão: a busca de anúncios não foi feita. Abra de novo quando a internet voltar." : "Não deu para procurar anúncios agora. A sua ocorrência já está valendo.")); return w; }
  if (res.iguais.length) {
    w.appendChild(resultado("vermelho", "alerta", `${res.iguais.length === 1 ? "Um anúncio" : res.iguais.length + " anúncios"} com a MESMA placa`, "Não vá sozinho ao encontro. Avise a polícia (190) e a nossa equipe."));
    res.iguais.forEach((a) => w.appendChild(linhaAnuncio(a, a.item || nomeVeiculo(a), juntar(a.cor, a.cidade, a.uf))));
    const placa = v?.placa || v?.identificador || "";
    w.appendChild(grupo(linha("Avisar a equipe de segurança", "", () => irPagina(`suporte.html?categoria=golpe&assunto=${encodeURIComponent("Veículo roubado anunciado no Help Floripa")}&texto=${encodeURIComponent(`Meu veículo (${[v?.marca, v?.modelo].filter(Boolean).join(" ") || "carro/moto"}${placa ? ", placa " + formatarPlaca(placa) : ""}) foi roubado e aparece anunciado no Help Floripa: ${res.iguais.map((a) => new URL(linkVenda(a), location.href).href).join(" ")}`)}`))));
  } else w.appendChild(h("p", "al-nota", "Nenhum anúncio com essa placa. Se alguém tentar anunciar, você recebe uma pista."));
  if (res.parecidos.length) {
    tit(w, "Parecidos à venda");
    res.parecidos.forEach((a) => w.appendChild(linhaAnuncio(a, a.item || nomeVeiculo(a), juntar(a.ano, a.cor, a.cidade), textoSemelhancaVeiculo(a._nota))));
  }
  return w;
}
async function abaVeiculos() {
  corpo().appendChild(grupo(acao("Cadastrar carro ou moto", "veiculo", "carro", () => editarVeiculo(null)), acao("Consultar uma placa", "consultarPlaca", "lupa", () => consultar("", "veiculo"))));
  const sec = secao("Seus veículos"); sec.lista.id = "alVeiculos";
  let falhou = false; const veis = await lerMeusVeiculos(true).catch(() => { falhou = true; return []; });
  if (aba !== "veiculos" || !sec.el.isConnected) return;
  por(sec, veis.map(linhaVeiculo), null, falhou || veis.semRede);
  // Cada veículo roubado é procurado de novo sempre que a aba abre.
  for (const v of veis.filter((x) => x.status === "roubado")) {
    const res = await procurarAnuncios(v);
    if (aba !== "veiculos" || !sec.el.isConnected) return;
    if (!res.iguais.length && !res.parecidos.length) continue;
    por(secao(`Procurando: ${nomeVeiculo(v)}`), [blocoAnuncios(res, v)]);
  }
}
function linhaVeiculo(v) {
  const st = STATUS_VEICULO[v.status] || STATUS_VEICULO.ok;
  return item("veiculo", v.id, { fig: v.tipo === "moto" ? "moto" : "carro", nome: v.apelido || nomeVeiculo(v), sub: juntar(formatarPlaca(v.placa), v.cor, v.apelido ? nomeVeiculo(v) : ""), st: v.status === "roubado" ? "Roubado" : v.status === "recuperado" ? st[0] : "", cor: v.status === "roubado" ? "vermelho" : "", aoTocar: () => abrirVeiculo(v) });
}
function abrirVeiculo(v) {
  const { corpo: c, fechar } = abrirTela(v.apelido || nomeVeiculo(v)), roubado = v.status === "roubado", st = STATUS_VEICULO[v.status] || STATUS_VEICULO.ok;
  c.append(cabeca(v.tipo === "moto" ? "moto" : "carro", nomeVeiculo(v), juntar(v.cor, TIPOS_VEICULO[v.tipo]?.[0]), roubado || v.status === "recuperado" ? st : null), h("div", "al-placa", formatarPlaca(v.placa)));
  const onde = h("div");
  c.appendChild(grupo(
    roubado && linha("Procurar anúncios", "", () => { buscarEm(onde, v); onde.scrollIntoView({ block: "nearest" }); }, { id: "alProcurarVei" }),
    roubado && v.ocorrenciaId && linha("Ocorrência e pistas", "", () => abrirOcorrencia(v.ocorrenciaId)),
    linha("Editar", "", () => { fechar(); editarVeiculo(v); }),
    linha("Remover", "", async () => {
      if (!(await confirmarHF({ titulo: "Remover este veículo?", texto: "Ele sai da sua lista. Ocorrências já registradas continuam valendo.", ok: "Remover", icone: "lixo" }))) return;
      try {
        meusVeiculosCache = null;
        if (v._guardado) { const novo = { ...(dados.veiculosGuardados || {}) }; delete novo[v.id]; dados.veiculosGuardados = novo; await fb.setDoc(fb.doc(fb.db, "usuarios", eu.uid), { veiculosGuardados: novo }, { merge: true }); }
        else await fb.deleteDoc(fb.doc(fb.db, "veiculos", v.id));
        toast("Veículo removido"); fechar(); pintarAba();
      } catch (e) { toast("Não foi possível: " + erroAmigavel(e)); }
    }, { perigo: true })), onde);
  let bt;
  if (roubado) bt = botao("Recuperei", "ent-btn", async () => {
    try {
      if (v.ocorrenciaId && !v._guardado) await acaoRoubos("status", { id: v.ocorrenciaId, status: "recuperado" });
      else await marcarVeiculo(v, { status: "recuperado" });
      meusVeiculosCache = null; toast("Que bom! Alerta encerrado."); fechar(); pintarAba();
    } catch (e) { toast(e.message || "Não foi possível agora."); }
  });
  else { bt = botao("Fui roubado ou furtado", "ent-btn al-btn-sos", () => { fechar(); registrarOcorrencia({ objeto: v.tipo, veiculo: v, tipo: "roubo" }); }); bt.dataset.acao = "roubado"; }
  pe(c, bt);
}
function editarVeiculo(v) {
  const { corpo: c, fechar, folha } = abrirTela(v ? "Editar veículo" : "Cadastrar veículo");
  let tipo = v?.tipo || "carro";
  const campoPlaca = campoIdentificacao("carro", v ? formatarPlaca(v.placa) : ""); campoPlaca.input.id = "alVeiPlaca";
  const campos = camposVeiculo(v || { tipo }), ap = campo("Apelido (opcional)", "alVeiApelido", { max: 30, val: v?.apelido });
  c.append(escolha(Object.entries(TIPOS_VEICULO).map(([k, [n]]) => [k, n, k]), { dado: "tipoVeiculo", icones: true, atual: tipo, rotulo: "Tipo", aoTocar: (k) => { tipo = k; campos.tipo(k); folha.marcarMexido?.(); } }),
    campoPlaca.el, campos.el, ap.el, h("p", "al-nota", "Só você e a equipe de segurança veem a placa."));
  const ok = botao(v ? "Salvar" : "Cadastrar", "ent-btn", async () => {
    if (!placaOk(campoPlaca.input.value)) { toast("Confira a placa (ABC-1234 ou ABC1D23)."); campoPlaca.input.focus(); return; }
    const placa = placaMercosul(campoPlaca.input.value), x = campos.ler();
    if (!x.marca || !x.modelo) { toast("Informe a marca e o modelo."); return; }
    ok.disabled = true;
    try {
      meusVeiculosCache = null;
      // O servidor calcula o código da placa e diz se ela tem alerta de outra pessoa.
      const r = await acaoRoubos("veiculo", { ...(v ? { id: v.id } : {}), tipo, placa, ...x, apelido: ap.i.value.trim().slice(0, 30) });
      if (v?._guardado) { const novo = { ...(dados.veiculosGuardados || {}) }; delete novo[v.id]; dados.veiculosGuardados = novo; fb.setDoc(fb.doc(fb.db, "usuarios", eu.uid), { veiculosGuardados: novo }, { merge: true }).catch(() => {}); }
      if (r.alerta) await confirmarHF({ titulo: "Esta placa tem alerta de roubo ou furto", texto: "Alguém registrou uma ocorrência ativa com esta placa. Se você comprou este veículo há pouco tempo, procure a polícia com o documento de compra. O cadastro foi salvo.", ok: "Entendi", soOk: true, icone: "alerta", cor: "normal" });
      toast(v ? "Veículo salvo" : "Veículo cadastrado"); fechar(); aba = "veiculos"; pintarAba();
    } catch (e) { ok.disabled = false; toast(e.message || "Não foi possível salvar agora."); }
  });
  ok.id = "alVeiSalvar"; pe(c, ok);
}

// =====================================================
// CONFIGURAÇÕES
// =====================================================
function abrirConfig() {
  const { corpo: c, folha } = abrirTela("Configurações"); folha.dataset.semPerguntar = "";
  let antes = JSON.stringify(cfg);
  // Cada escolha vale na hora; se não der para guardar, volta como estava.
  const guardar = async () => {
    try { await gravarNaRede(() => fb.setDoc(fb.doc(fb.db, "usuarios", eu.uid), { alertas: { ...cfg } }, { merge: true }), toast); dados.alertas = { ...cfg }; antes = JSON.stringify(cfg); }
    catch (e) { cfg = JSON.parse(antes); pintar(); toast(e?.semRede ? e.message : "Não foi possível salvar: " + erroAmigavel(e)); }
  };
  const pintar = () => {
    const rede = linha("Rede de Help", " ", () => abrirRede(() => pintar())); rede.id = "alAbrirRede"; socialDaRede().then((l) => valor(rede, resumoHelp(lerHelp(dados), l.length)));
    const raio = linha("Distância", `${cfg.raio} km`, () => abrirOpcoes("Distância", RAIOS_ALERTA.map((r) => ({ rotulo: `${r} km`, marcado: cfg.raio === r, fn: () => { cfg.raio = r; pintar(); return guardar(); } })), "Vale para tudo o que aparece por perto.")); raio.id = "alRaio";
    const ch = (k, nome) => { const l = chave(nome, cfg[k] !== false, (v) => { cfg[k] = v; guardar(); }); l.querySelector("input").dataset.cfg = k; return l; };
    const g = h("div"); g.append(grupo(rede, raio)); tit(g, "Mostrar por perto"); g.appendChild(grupo(ch("sosArea", "Pedidos de ajuda"), ch("petsArea", "Pets perdidos e encontrados"), !EM_BREVE.roubos && ch("roubosArea", "Roubos, furtos e golpes")));
    c.replaceChildren(g, h("p", "al-nota", "Quem é do seu Social chega sempre, pelo Mensagens."));
  };
  pintar();
  folha.addEventListener("fechada", pintarAba);
}
