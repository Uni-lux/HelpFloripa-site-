// =====================================================
// Painel do entregador / motorista (entregador.html)
// Cadastro (conta verificada, veículo, placa, CNH e declarações), ficar online (GPS), pedidos perto com som
// (os chamados direto para a pessoa vêm primeiro), aceitar (só um aceita: transação), rota até a coleta e até a
// entrega, navegar no Google Maps/Waze, etapas com PIN, desistir, ganhos do dia e avaliação de quem pediu.
// A posição vai para o pedido a cada poucos segundos: é ela que move o carrinho no mapa de quem pediu.
// Parâmetros: ?convite=NICK (quem convidou), ?pedido=ID (abrir um chamado vindo do Mensagens).
// =====================================================
import { anotarVazia, eraVazia } from "./rapido.js?v=2";
import { $, toast, abrirOpcoes, erroAmigavel, fb, eu, dados, iniciarRede } from "./rede.js?v=291";
import { confirmarHF } from "./confirmar.js?v=33";
import { ligar } from "./chamadas.js?v=49";
import { criarMapa, buscarRota, linkNavegar } from "./mapa-vivo.js?v=9";
import {
  SERVICOS, VEICULOS, MODALIDADES, TAMANHOS, ATIVAS, NOMES_ETAPA, CNH,
  textoStatus, passo, expirada, agoraCerta, distanciaKm, kmPelaRua, minutosAte, geohash, vizinhos, noBrasil, reais, textoKm, textoMin,
  normalizarPlaca, placaOk, formatarPlaca, cnhServe, fazCorrida, notaPedido
} from "./corridas-base.js?v=2";
import { h, ic, icExtra, veicIcone, botao, ms, dataCurta, textoVeiculo, linha, grupo, trajeto, barraEtapas, itemPedido, PAGA, avisarSom, garantirConversa, irPara, abrirTela, semResposta, vazioRede, lerEnderecos, comEnderecos, acaoCorrida, conferirRelogio, semServidor, ouvirSempre } from "./entregas-comum.js?v=56";
import { vigiarGps } from "./gps.js?v=1";
import { acompanharNaRota } from "./gps-rota.js?v=1";
import { ligarCorridaNoApp, pararCorridaNoApp, ligarEsperaNoApp, pararEsperaNoApp, esperaVista, estadoDaEspera } from "./local-vivo.js?v=14";
import { EM_BREVE, pararComEmBreve } from "./em-breve.js?v=4";
if (EM_BREVE.corridas) await pararComEmBreve("Seja entregador", "Pedir corrida e enviar entregas pelo Help Floripa chega na próxima atualização.");

const params = new URLSearchParams(location.search);
let M = null, cad = null, online = false, pos = null, vigia = null, trava = null;
let pedidos = new Map(), vistos = new Set(), pararLista = [], pararAtivo = null, trabalho = null, celulaAtual = "", enderecosJob = null;
let ultimaOnline = 0, ultimaPosOnline = null, ultimaPos = 0, ultimaPosEnviada = null, seguidor = null, enviandoPos = false, faltaEnviar = false, posNoServidor = 0, minhaPos = "", sinalGps = "", noApp = "", esperaNoApp = false; // esperaNoApp: o Android mantém o "online" com a tela apagada
const painel = () => $("painel");

(async () => {
  try { await iniciarRede(); }
  catch (e) { painel().replaceChildren(h("p", "ent-sub", e.message || "Entre na sua conta.")); return; }
  const cadastro = lerCadastro(), relogio = Promise.race([conferirRelogio(), new Promise((r) => setTimeout(r, 2500))]); // junto com o mapa
  try { M = await criarMapa($("mapa")); } catch { $("mapa").classList.add("sem-mapa"); }
  $("btVoltar").addEventListener("click", () => { if (history.length > 1 && document.referrer && new URL(document.referrer).origin === location.origin && !/\/(login|cadastre-se|conta|verificar-email)\.html/.test(document.referrer)) history.back(); else irPara("index.html"); });
  $("btMinhaPos").addEventListener("click", () => { if (pos) { M?.prender(); M?.irPara(pos, 16); } else pedirGps(); });
  const p = painel(); if ("ResizeObserver" in window) new ResizeObserver(() => document.documentElement.style.setProperty("--painel-h", p.offsetHeight + "px")).observe(p);
  const kv = "entregador-" + eu.uid;
  // Há pouco não era entregador: o cadastro já abre; se agora for, o painel entra no lugar.
  const supos = navigator.onLine !== false && eraVazia(kv, 3 * 864e5);
  if (supos) telaCadastro();
  await cadastro;
  if (supos && !cad && !cadFalhou) return;
  // Sem resposta não quer dizer "não é entregador": antes abria o cadastro a quem já tinha.
  if (cadFalhou) { p.replaceChildren(vazioRede("Sem conexão: não deu para abrir o seu painel.", () => location.reload())); return; }
  if (cad) await relogio;
  if (!cad) { telaCadastro(); return; }
  ouvirTrabalho();
  ouvirDiretos();
  telaPainel();
  retomarEspera();
  addEventListener("pagehide", () => { esperaVista(false); if (online && !trabalho && !esperaNoApp) fb.deleteDoc(fb.doc(fb.db, "entregadores_online", eu.uid)).catch(() => {}); });
})();

let cadFalhou = false;
async function lerCadastro() {
  try { const s = await fb.getDoc(fb.doc(fb.db, "entregadores", eu.uid)); cad = s.exists() ? s.data() : null; cadFalhou = false; if (!s.metadata.fromCache) anotarVazia("entregador-" + eu.uid, !cad); }
  catch { cad = null; cadFalhou = true; }
}
function topo(t, sub = "", on = online) { $("tituloTopo").textContent = t; $("subTopo").textContent = sub; $("pontoTopo").classList.toggle("off", !on); }

// =====================================================
// CADASTRO
// =====================================================
async function telaCadastro(editar = false) {
  const tela = editar ? abrirTela("Meu cadastro") : null, p = tela ? tela.corpo : painel(), frag = document.createDocumentFragment();
  if (!editar) {
    topo("Seja entregador", "", false);
    const convite = String(params.get("convite") || "").replace(/[^a-z0-9._]/gi, "").slice(0, 30);
    frag.append(h("h2", null, "Faça entregas e corridas"), h("p", "ent-sub", `${convite ? `@${convite} te convidou. ` : ""}Fique online quando quiser, veja o valor e a distância antes de aceitar e receba direto de quem pediu.`));
  }
  // Conta verificada (selo) é obrigatória para levar pessoas e encomendas.
  if (!dados.verificado && !cad) {
    const n = h("div", "ent-nota alerta"); n.append(ic("alerta"), h("span", null, "Para levar pessoas e encomendas, sua conta precisa ser verificada (documento com foto e selfie)."));
    frag.append(n, botao("Verificar minha conta", "ent-btn", async () => { const m = await import("./verificacao.js?v=248"); m.abrirVerificacao({ aoMudar: () => location.reload() }); }));
    frag.appendChild(botao("Pedir uma entrega", "ent-texto", () => irPara("entregas.html")));
    p.replaceChildren(frag);
    return;
  }
  const f = { servicos: new Set(cad?.servicos || ["entrega"]), veiculo: cad?.veiculo || "moto", modelo: cad?.modelo || "", cor: cad?.cor || "", placa: cad?.placa || "", cnh: cad?.cnh || "", declaracoes: { ...(cad?.declaracoes || {}) } };
  const form = h("div");
  const desenhar = () => {
    form.replaceChildren();
    form.appendChild(h("h3", null, "O que você faz"));
    const sv = h("div", "ent-chips");
    for (const [k, nome] of [["entrega", "Entregas"], ["corrida", "Corridas"]]) {
      const b = h("button", "ent-chip", nome); b.type = "button"; b.dataset.servico = k; b.setAttribute("aria-pressed", String(f.servicos.has(k)));
      b.disabled = k === "corrida" && !fazCorrida(f.veiculo);
      b.addEventListener("click", () => { if (f.servicos.has(k) && f.servicos.size > 1) f.servicos.delete(k); else f.servicos.add(k); desenhar(); });
      sv.appendChild(b);
    }
    form.appendChild(sv);
    form.appendChild(h("h3", null, "Seu veículo"));
    const vs = h("div", "ent-veics"); vs.setAttribute("role", "radiogroup"); vs.setAttribute("aria-label", "Seu veículo");
    for (const [k, v] of Object.entries(VEICULOS)) {
      const b = h("button"); b.type = "button"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String(f.veiculo === k)); b.dataset.veiculo = k;
      b.append(veicIcone(k), h("span", null, k === "bike" ? "Bike" : v.nome));
      b.addEventListener("click", () => { f.veiculo = k; if (!fazCorrida(k)) { f.servicos.delete("corrida"); f.servicos.add("entrega"); } desenhar(); });
      vs.appendChild(b);
    }
    form.appendChild(vs);
    if (!fazCorrida(f.veiculo)) form.appendChild(h("p", "ent-sub", f.veiculo === "bike" ? "Só entregas pequenas, sem placa." : "Fretes e volumes grandes, sem passageiros."));
    if (f.veiculo !== "bike") {
      const d = h("div", "ent-duplo");
      d.append(campo("Modelo", f.modelo, (v) => (f.modelo = v), 40, "egModelo"), campo("Cor", f.cor, (v) => (f.cor = v), 20, "egCor"));
      form.appendChild(d);
      const d2 = h("div", "ent-duplo");
      const pl = campo("Placa", f.placa ? formatarPlaca(f.placa) : "", (v) => (f.placa = normalizarPlaca(v)), 8, "egPlaca");
      pl.querySelector("input").style.textTransform = "uppercase"; pl.querySelector("input").autocapitalize = "characters";
      const cnhL = h("label", "ent-campo"); cnhL.appendChild(h("span", null, "CNH"));
      const sel = h("select"); sel.id = "egCnh";
      sel.appendChild(new Option("Escolha", ""));
      CNH.forEach((c) => sel.appendChild(new Option(c, c, false, f.cnh === c)));
      sel.addEventListener("change", () => (f.cnh = sel.value));
      cnhL.appendChild(sel);
      d2.append(pl, cnhL);
      form.appendChild(d2);
    } else {
      form.appendChild(campo("Modelo e cor da bike (opcional)", f.modelo, (v) => (f.modelo = v), 40, "egModelo"));
    }
    form.appendChild(h("h3", null, "Declarações"));
    const decl = [
      ["maior", "Tenho 18 anos ou mais."],
      ["documentos", f.veiculo === "bike" ? "Estou em condições de pedalar com segurança e uso equipamentos de proteção." : `Tenho CNH válida para ${VEICULOS[f.veiculo].nome.toLowerCase()} e o veículo está com a documentação em dia.${f.servicos.has("corrida") ? " Para corridas, minha CNH tem a observação EAR (exerce atividade remunerada)." : ""}`],
      ["autonomo", "Trabalho por conta própria: o Help Floripa só conecta quem pede e quem leva, sem vínculo de emprego. Sigo as leis de trânsito e as Diretrizes da Comunidade."]
    ];
    decl.forEach(([k, t]) => {
      const l = h("label", "ent-check"); const i = h("input"); i.type = "checkbox"; i.checked = !!f.declaracoes[k]; i.dataset.decl = k;
      i.addEventListener("change", () => (f.declaracoes[k] = i.checked));
      l.append(i, h("span", null, t)); form.appendChild(l);
    });
    const salvar = botao(editar ? "Salvar" : "Ativar meu cadastro", "ent-btn", () => gravarCadastro(f, salvar, tela));
    salvar.id = "egSalvar";
    form.appendChild(salvar);
    if (editar) {
      form.appendChild(grupo(linha("Apagar meu cadastro de entregador", "", () => confirmarHF({ titulo: "Apagar o cadastro?", texto: "Você deixa de receber pedidos. Pode se cadastrar de novo quando quiser.", ok: "Apagar", icone: "lixo", aoConfirmar: async () => { await ficarOffline(); await fb.deleteDoc(fb.doc(fb.db, "entregadores", eu.uid)); cad = null; tela.fechar(); telaCadastro(); } }), { perigo: true })));
    }
  };
  desenhar();
  frag.appendChild(form);
  p.replaceChildren(frag);
}
function campo(rotulo, valor, aoMudar, max, id) {
  const l = h("label", "ent-campo"); l.appendChild(h("span", null, rotulo));
  const i = h("input"); i.type = "text"; i.value = valor || ""; i.maxLength = max; if (id) i.id = id;
  i.addEventListener("input", () => aoMudar(i.value));
  l.appendChild(i); return l;
}
async function gravarCadastro(f, botaoSalvar, tela = null) {
  const bike = f.veiculo === "bike";
  if (!bike && f.modelo.trim().length < 2) { toast("Diga o modelo do veículo."); return; }
  if (!bike && !placaOk(f.placa)) { toast("Placa inválida. Use o formato ABC1D23 ou ABC1234."); $("egPlaca")?.focus(); return; }
  if (!bike && !cnhServe(f.cnh, f.veiculo)) { toast(`A categoria da CNH não serve para ${VEICULOS[f.veiculo].nome.toLowerCase()}.`); return; }
  if (!f.declaracoes.maior || !f.declaracoes.documentos || !f.declaracoes.autonomo) { toast("Marque as três declarações para continuar."); return; }
  botaoSalvar.disabled = true;
  try {
    // O servidor confere tudo (conta verificada, placa, CNH, declarações) e grava o cadastro.
    await acaoCorrida("cadastro", { veiculo: f.veiculo, servicos: [...f.servicos], modelo: f.modelo, cor: f.cor, placa: f.placa, cnh: f.cnh, declaracoes: f.declaracoes });
    await lerCadastro();
    toast(cad ? "Cadastro salvo" : "Pronto!");
    tela?.fechar();
    ouvirTrabalho(); ouvirDiretos(); telaPainel();
    if (online) { await ligarEspera(); manterTela(); enviarPresenca(true); } // mudou o veículo ou os serviços
  } catch (e) {
    botaoSalvar.disabled = false;
    toast(e?.message || "Não foi possível salvar agora.");
  }
}

// =====================================================
// PAINEL (online/offline e pedidos perto)
// =====================================================
async function telaPainel() {
  if (trabalho) return telaTrabalho();
  topo(online ? "Online" : "Offline", online ? "recebendo pedidos" : "", online);
  const p = painel(), frag = document.createDocumentFragment();
  if (cad.status === "suspenso") {
    const n = h("div", "ent-nota alerta"); n.append(ic("alerta"), h("span", null, `Seu cadastro de entregador está suspenso pela equipe${cad.suspensoMotivo ? ": " + cad.suspensoMotivo : "."} Fale com o suporte para saber mais.`));
    frag.append(n, botao("Falar com o suporte", "ent-btn", () => irPara("suporte.html")));
    p.replaceChildren(frag); return;
  }
  const box = h("div", "eg-online");
  const tx = h("span");
  tx.append(h("b", null, online ? "Você está online" : "Você está offline"), h("small", null, online ? (esperaNoApp ? "Pode apagar a tela" : "Deixe esta tela aberta") : `${textoVeiculo(cad)} · ${cad.servicos.map((s) => SERVICOS[s].nome.toLowerCase() + "s").join(" e ")}`));
  const chave = h("button", "eg-chave"); chave.type = "button"; chave.id = "egOnline"; chave.setAttribute("role", "switch"); chave.setAttribute("aria-checked", String(online)); chave.setAttribute("aria-label", "Ficar online");
  chave.addEventListener("click", () => (online ? ficarOffline() : ficarOnline()));
  box.append(tx, chave);
  frag.appendChild(box);
  const nums = h("div", "eg-numeros"); nums.id = "egNumeros";
  frag.appendChild(nums);
  pintarGanhos(nums);
  const lista = h("div", "ent-lista"); lista.id = "egPedidos";
  frag.appendChild(lista);
  frag.appendChild(grupo(
    linha("Histórico", "", abrirHistorico, { icone: "relogio" }),
    linha("Meu cadastro", VEICULOS[cad.veiculo]?.nome || "", () => telaCadastro(true), { icone: "config" }),
    linha("Divulgar meu @", "", divulgar, { icone: "compartilhar" }),
    linha("Pedir uma entrega", "", () => irPara("entregas.html"), { icone: veicIcone("pacote") })));
  p.replaceChildren(frag);
  pintarPedidos();
}
async function pintarGanhos(alvo) {
  try {
    const [s, n] = await Promise.all([
      fb.getDocs(fb.query(fb.collection(fb.db, "corridas"), fb.where("entregadorId", "==", eu.uid), fb.where("status", "==", "concluida"), fb.limit(200))),
      fb.getDoc(fb.doc(fb.db, "entregadores_notas", eu.uid)).catch(() => null)
    ]);
    if (semResposta(s)) { alvo.replaceChildren(); return; } // sem internet: não mostrar "R$ 0,00 hoje"
    const hoje = new Date(); hoje.setHours(0, 0, 0, 0);
    const deHoje = s.docs.map((d) => d.data()).filter((c) => ms(c.concluidaEm) >= hoje.getTime());
    const nota = n?.exists() && n.data().n ? (n.data().soma / n.data().n).toFixed(1).replace(".", ",") : "—";
    alvo.replaceChildren();
    [[reais(deHoje.reduce((t, c) => t + (Number(c.valor) || 0), 0)), "Hoje"], [String(deHoje.length), deHoje.length === 1 ? "Pedido hoje" : "Pedidos hoje"], [nota === "—" ? "—" : `★ ${nota}`, n?.data()?.n === 1 ? "1 avaliação" : `${n?.data()?.n || 0} avaliações`]]
      .forEach(([b, sm]) => { const d = h("div"); d.append(h("b", null, b), h("small", null, sm)); alvo.appendChild(d); });
  } catch { alvo.replaceChildren(); }
}

async function ficarOnline() {
  if (cad.status !== "ativo") {
    try { await acaoCorrida("situacao", { status: "ativo" }); cad.status = "ativo"; } catch (e) { toast(e?.message || "Não foi possível agora."); return; }
  }
  const ok = await pedirGps();
  if (!ok) { toast("Para ficar online, permita a localização do aparelho."); return; }
  online = true;
  await ligarEspera(true);
  if (!online) return;
  manterTela();
  avisarSom("status");
  await enviarPresenca(true);
  ouvirPedidos();
  telaPainel();
}
// No app, passa a espera para o Android. Sem isso (navegador, app antigo), a página segue com a tela acesa.
async function ligarEspera(avisar = false) {
  const r = await ligarEsperaNoApp(eu.uid, { veiculo: cad.veiculo, servicos: cad.servicos });
  if (!online) { if (r) pararEsperaNoApp(); return; } // desligou enquanto o app respondia
  esperaNoApp = !!r;
  if (esperaNoApp) esperaVista(!document.hidden);
  if (avisar && r?.avisos === false) toast("Ative as notificações do Help Floripa no celular para ouvir os pedidos com a tela apagada.");
}
// Abriu a página (pelo aviso de um pedido, por exemplo) com o app já online: continua de onde estava.
async function retomarEspera() {
  const e = await estadoDaEspera();
  const pedido = String(params.get("pedido") || "").replace(/[^A-Za-z0-9]/g, "").slice(0, 40);
  if (!e?.espera || online || cad?.status !== "ativo") return;
  online = esperaNoApp = true; esperaVista(!document.hidden);
  telaPainel();
  if (!(await pedirGps()) || !online) return;
  ouvirPedidos();
  if (!pedido) return;
  for (let i = 0; i < 16; i++) { // a lista chega em instantes
    const el = document.querySelector(`[data-pedido="${pedido}"]`);
    if (el) { el.scrollIntoView({ block: "center" }); return; }
    if (trabalho) return;
    await new Promise((ok) => setTimeout(ok, 500));
  }
  if (!trabalho) toast("Este pedido não está mais disponível.");
}
// O app pode ter encerrado por conta própria: botão da notificação, 12 horas ou cadastro recusado. Se só caiu, religa.
async function conferirEspera() {
  if (!online || !esperaNoApp || document.hidden) return;
  const e = await estadoDaEspera();
  if (!e || e.espera || !online) return;
  esperaNoApp = false;
  if (e.fimEspera) { await ficarOffline(); return; }
  await ligarEspera(); manterTela();
}
setInterval(conferirEspera, 20000);
// Tela acesa: só quando é a página que mantém o "online", ou com um pedido em andamento.
async function manterTela() {
  const quer = online && (!esperaNoApp || !!trabalho);
  if (!quer) { const t = trava; trava = null; try { await t?.release(); } catch {} return; }
  if ((trava && !trava.released) || document.hidden) return;
  try { trava = await navigator.wakeLock?.request("screen"); } catch {}
}
async function ficarOffline() {
  online = false;
  if (esperaNoApp) pararEsperaNoApp(); esperaNoApp = false;
  pararLista.forEach((f) => f()); pararLista = []; celulaAtual = "";
  for (const [k, c] of pedidos) if (c._fonte === "perto") pedidos.delete(k);
  try { await trava?.release(); } catch {} trava = null;
  if (!trabalho) desligarGps();
  try { await fb.deleteDoc(fb.doc(fb.db, "entregadores_online", eu.uid)); } catch {}
  M?.nomes().filter((n) => n.startsWith("ped_")).forEach((n) => M.tirar(n));
  if (!trabalho) telaPainel();
}
document.addEventListener("visibilitychange", async () => {
  esperaVista(!document.hidden);
  if (!online) return;
  if (document.hidden) { if (esperaNoApp) { pararLista.forEach((f) => f()); pararLista = []; celulaAtual = ""; } return; } // o app escuta: não ler tudo em dobro
  manterTela();
  await conferirEspera();
  if (online && !pararLista.length) ouvirPedidos();
});

// GPS contínuo: posição na tela, presença online e (com pedido) a posição ao vivo no pedido.
function desligarGps() { vigia?.parar(); vigia = null; sinalGps = ""; }
let esperandoGps = [];
function pedirGps() {
  return new Promise((ok) => {
    if (vigia && pos) { ok(true); return; }
    esperandoGps.push(ok);
    const responder = (sim) => { const l = esperandoGps; esperandoGps = []; l.forEach((f) => f(sim)); };
    vigia?.parar();
    vigia = vigiarGps({
      aoMover(p) {
        if (!noBrasil(p)) { responder(false); return; }
        const primeiro = !pos; pos = p;
        if (M) {
          if (!M.posicao("eu")) M.marcar("eu", "veiculo", pos, { veiculo: cad?.veiculo || "moto", rumo: pos.rumo || 0 });
          else if (!trabalho) M.mover("eu", pos, { ms: 1000, rumo: pos.rumo ?? undefined });
          if (primeiro) M.irPara(pos, 15);
        }
        responder(true); aoMover();
      },
      aoSinal(s) { sinalGps = s; pintarSinal(); },
      aoErro(e) { if (!pos || e?.code === 1) responder(false); if (e?.code === 1) { if (!trabalho) desligarGps(); sinalGps = "negado"; pintarSinal(); } } // com pedido, continua de ouvido: liberou, volta sozinho
    });
  });
}
// Quem dirige precisa saber que o sinal caiu: quem pediu para de ver o carrinho andar.
function pintarSinal() {
  const el = $("egGps"); if (!el) return;
  const t = sinalGps === "negado" ? "A localização está desligada. Permita nas configurações do aparelho." : sinalGps === "perdido" ? "Sem sinal do GPS. Procurando de novo..." : sinalGps === "fraco" ? "Sinal do GPS fraco: a posição pode ficar imprecisa." : "";
  if (el.textContent !== t) el.textContent = t; el.hidden = !t;
}
function aoMover() {
  if (online) {
    enviarPresenca();
    const cel = geohash(pos.lat, pos.lng, 4);
    if (cel !== celulaAtual && !(document.hidden && esperaNoApp)) ouvirPedidos();
    if (!trabalho) pintarPedidos();
  }
  if (trabalho) { enviarPosicao(); desenharTrabalhoNoMapa(); }
}
// Presença: a cada 30 s ou 150 m (posição arredondada, ~100 m).
async function enviarPresenca(forcar = false) {
  if (!pos || !online || esperaNoApp) return; // no app, o Android manda
  const agora = Date.now();
  if (!forcar && agora - ultimaOnline < 30000 && ultimaPosOnline && distanciaKm(ultimaPosOnline, pos) < 0.15) return;
  ultimaOnline = agora; ultimaPosOnline = { ...pos };
  const lat = Math.round(pos.lat * 1000) / 1000, lng = Math.round(pos.lng * 1000) / 1000;
  try {
    await fb.setDoc(fb.doc(fb.db, "entregadores_online", eu.uid), { uid: eu.uid, lat, lng, geo4: geohash(lat, lng, 4), geo5: geohash(lat, lng, 5), veiculo: cad.veiculo, servicos: cad.servicos, ocupado: !!trabalho, em: fb.serverTimestamp() });
  } catch {}
}
setInterval(() => { if (online) enviarPresenca(true); }, 60000);

// Chamados direto para a pessoa (clientes que já conhecem ela): chegam mesmo offline (o cartão também vai pelo Mensagens).
let pararDireto = null, avisouErro = false;
// Refaz a parte da lista que veio desta busca (depois de uma queda, o que saiu no meio tempo não avisa que saiu).
function trocarFonte(s, fonte) {
  for (const [k, c] of pedidos) if (c._fonte === fonte) pedidos.delete(k);
  for (const d of s.docs) pedidos.set(d.id, { id: d.id, ...d.data(), _fonte: fonte });
}
function ouvirDiretos() {
  pararDireto?.();
  pararDireto = ouvirSempre(fb, fb.query(fb.collection(fb.db, "corridas"), fb.where("status", "==", "procurando"), fb.where("paraId", "==", eu.uid), fb.limit(20)), (s) => {
    trocarFonte(s, "direto");
    pintarPedidos(true);
  }, erroLista);
}
function erroLista(e) {
  if (avisouErro) return; avisouErro = true;
  console.warn("[Entregas]", e?.code || e);
  toast(e?.code === "failed-precondition" ? "A lista de pedidos ainda está sendo preparada pela equipe. Tente de novo em alguns minutos." : "Não foi possível ler os pedidos agora.");
}
// Pedidos perto: os públicos da região (célula geohash ~40 km e as vizinhas) e os chamados direto para a pessoa.
function ouvirPedidos() {
  if (!pos) return;
  pararLista.forEach((f) => f()); pararLista = [];
  celulaAtual = geohash(pos.lat, pos.lng, 4);
  const col = fb.collection(fb.db, "corridas");
  const aoChegar = (fonte) => (s) => {
    trocarFonte(s, fonte);
    pintarPedidos(true);
  };
  // Ao trocar de região, os públicos de antes saem (os diretos ficam).
  for (const [k, c] of pedidos) if (c._fonte === "perto") pedidos.delete(k);
  pararLista.push(ouvirSempre(fb, fb.query(col, fb.where("status", "==", "procurando"), fb.where("paraId", "==", ""), fb.where("geo4", "in", vizinhos(pos.lat, pos.lng, 4)), fb.limit(60)), aoChegar("perto"), erroLista));
}
function pedidosValidos() {
  return [...pedidos.values()].filter((c) => c.status === "procurando" && !expirada(c) && c.clienteId !== eu.uid && !desisti.has(c.id)
    && (online || c.paraId === eu.uid)
    && c.veiculo === cad.veiculo && cad.servicos.includes(c.servico)
    && (c.paraId === eu.uid || !pos || distanciaKm(pos, c.origem) <= (c.raioKm || 5)))
    .sort((a, b) => notaPedido(b, pos, eu.uid) - notaPedido(a, pos, eu.uid));
}
let aceitando = "", listaVista = ""; const desisti = new Set();
function pintarPedidos(chegou = false) {
  if (trabalho) return; // levando alguém: sem som, aviso nem pino de outros pedidos (a tela de espera refaz tudo ao voltar)
  const lista = $("egPedidos");
  const validos = cad?.status === "suspenso" ? [] : pedidosValidos();
  // Som só para pedido novo.
  const novos = validos.filter((c) => !vistos.has(c.id));
  novos.forEach((c) => vistos.add(c.id));
  if (chegou && novos.length && !(document.hidden && esperaNoApp) && (online || novos.some((c) => c.paraId === eu.uid))) { avisarSom("novo"); toast(novos.some((c) => c.paraId === eu.uid) ? "Chamado direto para você!" : "Pedido novo perto de você"); }
  // Mapa: pino da coleta de cada pedido.
  if (M) {
    const nomes = validos.slice(0, 20).map((c) => "ped_" + c.id);
    M.nomes().filter((n) => n.startsWith("ped_") && !nomes.includes(n)).forEach((n) => M.tirar(n));
    validos.slice(0, 20).forEach((c) => M.marcar("ped_" + c.id, "origem", c.origem));
  }
  if (!lista) return;
  topo(online ? "Online" : "Offline", online ? `${validos.length} ${validos.length === 1 ? "pedido" : "pedidos"} perto` : "", online);
  // O GPS chama isto a cada segundo: só refaz se entrou, saiu ou mudou um pedido, senão o cartão trocava debaixo do dedo.
  // Andando, troca apenas os textos de distância.
  const agoraVista = JSON.stringify([online, aceitando, !!pos, validos.map((c) => [c.id, c.valor])]);
  if (lista.childElementCount && agoraVista === listaVista) {
    for (const c of validos) { const b = lista.querySelector(`[data-pedido="${c.id}"]`), t = b && textosDoPedido(c); if (!t) continue; [["[data-preco]", t[0]], ["[data-ate]", t[1]]].forEach(([q, x]) => { const e = b.querySelector(q); if (e.textContent !== x) e.textContent = x; }); }
    return;
  }
  listaVista = agoraVista;
  lista.replaceChildren();
  if (!online) { validos.forEach((c) => lista.appendChild(cartaoPedido(c))); lista.appendChild(h("p", "ent-vazio", "Fique online para ver os pedidos perto.")); return; }
  if (!validos.length) { lista.appendChild(h("p", "ent-vazio", "Nenhum pedido perto agora. Quando chegar, toca um som.")); return; }
  validos.forEach((c) => lista.appendChild(cartaoPedido(c)));
}
// [pagamento e valor por km, o que é e a que distância]
function textosDoPedido(c) {
  const ate = pos ? kmPelaRua(pos, c.origem) : 0;
  return [`${c.pagamento === "presente" ? "Presente (paga quem deu)" : PAGA[c.pagamento] || "Cartão"} · ${reais((c.valor || 0) / Math.max(1, (c.km || 0) + ate))}/km`,
    [c.servico === "corrida" ? "Corrida" : c.pacote ? `${c.pacote.oque} (${TAMANHOS[c.pacote.tamanho]?.nome.toLowerCase() || ""})` : "Entrega", pos && `${textoKm(ate)} até você chegar (~${minutosAte(ate, cad.veiculo)} min)`, `${textoKm(c.km || 0)} de viagem`].filter(Boolean).join(" · ")];
}
function cartaoPedido(c) {
  const b = h("div", "ent-item" + (c.paraId === eu.uid ? " direto" : "")); b.dataset.pedido = c.id;
  const [preco, ate] = textosDoPedido(c), pr = h("small", null, preco), lg = h("small", null, ate); pr.dataset.preco = ""; lg.dataset.ate = "";
  const direto = c.paraId === eu.uid;
  if (direto) b.appendChild(h("span", "ent-etq ciano", `${(c.clienteNome || "Um cliente").split(" ")[0]} chamou você`));
  const lin = h("div", "lin");
  lin.append(h("span", "valor", reais(c.valor)), pr);
  b.append(lin, trajeto(c.origem, c.destino, true), lg);
  const ac = botao(aceitando === c.id ? "Aceitando..." : "Aceitar", "ent-btn ok", () => aceitar(c)); ac.dataset.aceitar = c.id; ac.disabled = !!aceitando;
  b.appendChild(ac);
  b.addEventListener("click", (e) => { if (!e.target.closest("button")) M?.enquadrar([pos, c.origem, c.destino], { baixo: innerWidth >= 900 ? 0 : painel().offsetHeight }); });
  return b;
}
// Só um aceita: o servidor (função "corrida") confere numa transação que o pedido ainda está procurando.
async function aceitar(c) {
  if (aceitando || trabalho) return; // um de cada vez
  const marcar = (id) => { aceitando = id; pintarPedidos(); };
  marcar(c.id);
  // Sem o GPS ligado quem pediu não veria ninguém chegando (ficou offline, o GPS desligou e a posição antiga sobrou).
  if ((!pos || !vigia) && !(await pedirGps())) { marcar(""); toast("Para aceitar, permita a localização: quem pediu acompanha você no mapa."); return; }
  try {
    await acaoCorrida("aceitar", { id: c.id });
    avisarSom("status");
    toast("Pedido aceito! Siga para " + (c.servico === "corrida" ? "o passageiro" : "a coleta") + ".");
    pedidos.delete(c.id);
    setTimeout(() => marcar(""), trabalho ? 0 : 4000); // até a tela do pedido abrir, não dá para tocar em outro
    return;
  } catch (e) {
    // Só some da lista o que não dá mais para pegar; sem conexão, o pedido continua ali para tentar de novo.
    if (!semServidor(e) && /aceitou antes|venceu|outra pessoa|não atende|próprio|não encontrado/i.test(e?.message || "")) pedidos.delete(c.id);
    if (!trabalho) toast(/aceitou antes/.test(e?.message || "") ? "Outra pessoa aceitou antes." : "Não foi possível aceitar: " + e.message);
    if (!trabalho && !online) desligarGps();
  }
  marcar("");
}

// =====================================================
// TRABALHO (pedido aceito)
// =====================================================
let contatoJob = null, notaCliente = null;
function ouvirTrabalho() {
  pararAtivo?.();
  pararAtivo = ouvirSempre(fb, fb.query(fb.collection(fb.db, "corridas"), fb.where("entregadorId", "==", eu.uid), fb.where("status", "in", ATIVAS), fb.limit(3)), async (s) => {
    const antes = trabalho;
    const lista = s.docs.map((d) => ({ id: d.id, ...d.data() }));
    // Depois de aceitar, o endereço exato (privado/rota) troca a região aproximada.
    // Mais de um (dois aparelhos na mesma conta): fica no que já está na tela; senão, no mais antigo.
    const este = lista.find((c) => c.id === antes?.id) || lista.sort((a, b) => ms(a.aceitaEm) - ms(b.aceitaEm))[0];
    trabalho = este ? comEnderecos(este, enderecosJob?.id === este.id ? enderecosJob.r : null) : null;
    if (antes && antes.id !== trabalho?.id) document.querySelectorAll(".ent-folha[data-pin]").forEach((f) => f.fechar()); // o PIN era de outro pedido
    if (trabalho && (!antes || antes.id !== trabalho.id)) {
      contatoJob = null; soltarSeguidor(); notaCliente = null;
      const idJob = trabalho.id;
      lerEnderecos(fb, idJob).then((r) => { if (!r) return; enderecosJob = { id: idJob, r }; if (trabalho?.id === idJob) { trabalho = comEnderecos(trabalho, r); telaTrabalho(); } });
      fb.getDoc(fb.doc(fb.db, "corridas", trabalho.id, "privado", "contato")).then((x) => { contatoJob = x.data() || null; if (trabalho) telaTrabalho(); }).catch(() => {});
      M?.nomes().filter((n) => n.startsWith("ped_")).forEach((n) => M.tirar(n));
      if (!$("egAvancar")) telaTrabalho(); // antes do GPS: a pergunta da localização não segura a tela
      if (!pos || !vigia) await pedirGps();
      manterTela();
      enviarPresenca(true);
      enviarPosicao(true);
      // No app, o próprio Android continua mandando a posição com a tela apagada ou no Waze. Sem isso, a página manda.
      await passarAoApp();
      if (trabalho?.id !== idJob) return;
    }
    if (!trabalho && antes) {
      // Terminou (ou quem pediu cancelou).
      soltarSeguidor(); M?.tirarRota(); M?.tirar("origem"); M?.tirar("destino"); M?.prender();
      pararCorridaNoApp(antes.id); noApp = "";
      if (!online) desligarGps();
      manterTela();
      enviarPresenca(true);
      try {
        const fim = await fb.getDoc(fb.doc(fb.db, "corridas", antes.id));
        const f = fim.data();
        if (f?.status === "cancelada" && f.canceladaPor !== "entregador") { avisarSom("status"); toast(`${f.canceladaPor === "cliente" ? "Quem pediu cancelou" : "Pedido cancelado"}${f.motivo ? ": " + f.motivo : ""}.`); }
        if (f?.status === "concluida") { telaFim({ id: antes.id, ...f }); return; }
      } catch {}
      telaPainel();
      return;
    }
    // Só a posição (que nós mesmos mandamos) mudou: não redesenha, para não comer o toque nem fechar o PIN.
    // Posição que não foi esta página que mandou = o app está mandando (a nossa volta por aqui também e não conta).
    if (trabalho?.pos && ms(trabalho.pos.em) !== ms(antes?.pos?.em) && `${trabalho.pos.lat},${trabalho.pos.lng}` !== minhaPos) posNoServidor = Date.now();
    const semPos = ({ pos: _, atualizadoEm, ...r }) => JSON.stringify(r);
    if (trabalho && antes?.id === trabalho.id && $("egAvancar") && semPos(antes) === semPos(trabalho)) return;
    if (trabalho) telaTrabalho();
  }, () => {});
}
async function passarAoApp() {
  const id = trabalho?.id; if (!id || !eu) return;
  const sim = await ligarCorridaNoApp(eu.uid, id);
  if (trabalho?.id !== id) { pararCorridaNoApp(id); return; } // acabou enquanto o app respondia
  noApp = sim ? id : "";
}
// O Android só deixa começar com o app na tela (e pode ter encerrado o serviço): confere a cada volta.
document.addEventListener("visibilitychange", () => { if (!document.hidden && trabalho) passarAoApp(); });
// Posição ao vivo no pedido: a cada ~4 s andando (10 m ou mais) e a cada 20 s parado. Uma gravação por vez: sem internet a
// do Firebase fica esperando, e quando volta vai logo a posição de agora (não uma fila de lugares antigos).
async function enviarPosicao(forcar = false) {
  if (!trabalho || !pos) return;
  if (noApp === trabalho.id && Date.now() - posNoServidor < 25000) return; // o app está mandando; se ele parar, a página assume
  if (enviandoPos) { faltaEnviar = true; return; }
  const agora = Date.now();
  if (agora - pos.t > 60000 || sinalGps === "perdido") return; // posição velha não sai como se fosse de agora
  const andou = ultimaPosEnviada ? distanciaKm(ultimaPosEnviada, pos) * 1000 : 999;
  if (!forcar && (agora - ultimaPos < 4000 || (andou < 10 && agora - ultimaPos < 20000))) return;
  ultimaPos = agora; ultimaPosEnviada = { ...pos }; enviandoPos = true; faltaEnviar = false;
  const p = { lat: Math.round(pos.lat * 1e5) / 1e5, lng: Math.round(pos.lng * 1e5) / 1e5, rumo: Number.isFinite(pos.rumo) ? Math.round(pos.rumo) : 0, vel: Number.isFinite(pos.vel) ? Math.round(pos.vel * 10) / 10 : 0, em: fb.serverTimestamp() };
  minhaPos = `${p.lat},${p.lng}`;
  try { await fb.updateDoc(fb.doc(fb.db, "corridas", trabalho.id), { pos: p }); } catch {}
  enviandoPos = false;
  if (faltaEnviar && Date.now() - agora > 4000) enviarPosicao(true); // demorou (sem internet): manda a de agora
}
setInterval(() => { if (trabalho) enviarPosicao(); }, 5000);

function proximoPonto() { return trabalho.status === "em_rota" ? trabalho.destino : trabalho.origem; }
function soltarSeguidor() { seguidor?.parar(); seguidor = null; etapaVista = ""; }
let etapaVista = "";
function desenharTrabalhoNoMapa() {
  if (!trabalho) return;
  M?.marcar("origem", "origem", trabalho.origem);
  M?.marcar("destino", "destino", trabalho.destino);
  const alvo = proximoPonto(), etapa = trabalho.status === "em_rota" ? "entrega" : "coleta";
  if (!pos) { M?.desenharRota([[trabalho.origem.lat, trabalho.origem.lng], [trabalho.destino.lat, trabalho.destino.lng]], { reta: true }); return; }
  if (M && !M.posicao("eu")) M.marcar("eu", "veiculo", pos, { veiculo: cad?.veiculo || "moto", rumo: pos.rumo || 0 });
  seguidor ||= acompanharNaRota({ mapa: M, nome: "eu", buscar: (de, para) => buscarRota(de, para, trabalho?.veiculo), aoMudar: () => atualizarEtaJob() });
  seguidor.andar(pos, alvo, etapa);
  enquadrarEu(etapa, alvo);
}
function enquadrarEu(etapa = trabalho?.status === "em_rota" ? "entrega" : "coleta", alvo = trabalho && proximoPonto()) {
  if (!M || !pos || !alvo) return;
  const baixo = innerWidth >= 900 ? 0 : painel().offsetHeight;
  if (etapaVista !== etapa) { etapaVista = etapa; M.prender(); M.enquadrar([pos, alvo], { baixo }); }
  else if (!M.solto && !M.aVista([pos], { baixo })) M.enquadrar([pos, alvo], { baixo }); // não perde o carro de vista
}
function atualizarEtaJob() {
  const el = $("egEta"); if (!el || !trabalho) return;
  if (!pos) { el.textContent = ""; return; }
  const e = seguidor?.estado(), km = e?.real ? e.falta / 1000 : kmPelaRua(pos, proximoPonto()), min = e?.real ? Math.max(1, Math.round(e.min)) : minutosAte(km, trabalho.veiculo);
  const t = e?.real && e.falta < 60 ? "Você chegou" : `${textoKm(km)} · ~${min} min`; if (el.textContent !== t) el.textContent = t;
}
function telaTrabalho() {
  const c = trabalho; if (!c) return telaPainel();
  const corrida = c.servico === "corrida";
  topo(textoStatus(c), reais(c.valor), true);
  desenharTrabalhoNoMapa();
  const p = painel(), frag = document.createDocumentFragment();
  const alvo = proximoPonto();
  const cab = h("div", "ent-eta");
  cab.append(h("h2", null, c.status === "em_rota" ? (corrida ? "Leve até o destino" : "Leve até a entrega") : c.status === "chegou" ? (corrida ? "Esperando o passageiro" : "Pegue a encomenda") : (corrida ? "Busque o passageiro" : "Vá até a coleta")));
  const eta = h("strong"); eta.id = "egEta"; cab.appendChild(eta);
  frag.appendChild(cab);
  const gps = h("div", "ent-gps"); gps.id = "egGps"; gps.hidden = true; frag.appendChild(gps);
  frag.appendChild(barraEtapas(NOMES_ETAPA[corrida ? "corrida" : "entrega"], passo(c.status)));
  // Para onde ir agora
  const para = h("p", "ent-alvo-nome"); para.append(h("b", null, alvo.nome || ""), h("small", null, alvo.sub || "")); frag.appendChild(para);
  const nav = h("div", "ent-acoes");
  const acao = (icone, nome, fn) => { const b = h("button", "ent-acao"); b.type = "button"; b.append(["telefone", "navegar"].includes(icone) ? icExtra(icone) : ic(icone), document.createTextNode(nome)); b.addEventListener("click", fn); nav.appendChild(b); };
  const abrirEm = (qual) => { const a = h("a"); a.href = linkNavegar(alvo, qual); a.target = "_blank"; a.rel = "noopener"; a.click(); };
  acao("navegar", "Navegar", () => abrirOpcoes("Abrir a rota", [{ icone: "local", rotulo: "Google Maps", fn: () => abrirEm("google") }, { icone: "local", rotulo: "Waze", fn: () => abrirEm("waze") }]));
  acao("chat", "Mensagem", () => conversar(c.clienteId, c.id));
  acao("telefone", "Ligar", () => ligarPara(c.clienteId, c.clienteNome, c.id));
  frag.appendChild(nav);
  // Detalhes
  const r = h("div", "ent-resumo");
  r.appendChild(trajeto(c.origem, c.destino, true));
  const l1 = h("div", "lin");
  l1.append(h("span", null, [c.pacote && `${c.pacote.oque} (${TAMANHOS[c.pacote.tamanho]?.nome.toLowerCase() || ""})`, textoKm(c.km || 0)].filter(Boolean).join(" · ")), h("b", null, `${reais(c.valor)} · ${PAGA[c.pagamento] || "Cartão"}`));
  r.appendChild(l1);
  if (c.pagamento === "presente") r.appendChild(h("span", null, "É um presente: paga quem deu."));
  if (contatoJob?.obs) r.appendChild(h("p", "ent-recado", contatoJob.obs));
  frag.appendChild(r);
  const esperou = agoraCerta() - ms(c.chegouEm), tel = contatoJob?.telefone ? contatoJob.telefone.replace(/[^\d+]/g, "") : "";
  frag.appendChild(grupo(
    linha(corrida ? "Passageiro" : "Quem pediu", c.clienteNome || ""),
    !corrida && contatoJob?.nome && !tel && linha("Quem recebe", contatoJob.nome),
    tel && linha(`Ligar para ${contatoJob.nome || "quem recebe"}`, contatoJob.telefone, () => { location.href = "tel:" + tel; }),
    c.pagadorId && linha("Falar com quem paga", "", () => conversar(c.pagadorId, c.id)),
    c.status === "chegou" && linha(corrida ? "Passageiro não apareceu" : "Ninguém entregou a encomenda", esperou > 5 * 60000 ? "" : `daqui a ${Math.max(1, Math.ceil(5 - esperou / 60000))} min`, esperou > 5 * 60000 ? () => naoApareceu() : null),
    c.status !== "em_rota" && linha("Desistir deste pedido", "", desistir, { perigo: true })));
  // Botão da etapa: sempre à vista
  const prox = c.status === "aceita" ? [corrida ? "Cheguei no embarque" : "Cheguei na coleta", () => avancar("chegou")]
    : c.status === "chegou" ? [corrida ? "Iniciar viagem (PIN)" : "Peguei a encomenda", () => (corrida ? pedirPin("em_rota") : avancar("em_rota"))]
    : [corrida ? "Finalizar viagem" : "Finalizar entrega (PIN)", () => (corrida ? avancar("concluida") : pedirPin("concluida"))];
  const bt = botao(prox[0], "ent-btn ok", prox[1]); bt.id = "egAvancar";
  const pe = h("div", "ent-pe"); pe.appendChild(bt); frag.appendChild(pe);
  p.replaceChildren(frag);
  atualizarEtaJob(); pintarSinal();
  enquadrarEu(); setTimeout(enquadrarEu, 700); // só agora o painel tem a altura certa
}
// Esperando no local: a contagem dos 5 minutos anda e a opção de cancelar aparece sozinha.
setInterval(() => { if (trabalho?.status === "chegou" && !document.hidden && agoraCerta() - ms(trabalho.chegouEm) < 7 * 60000) telaTrabalho(); }, 30000);
async function avancar(status, pin = "") {
  const c = trabalho; if (!c) return;
  const bt = $("egAvancar"); if (bt) bt.disabled = true;
  const campo = status === "chegou" ? "chegouEm" : status === "em_rota" ? "coletadoEm" : "concluidaEm";
  try {
    enviarPosicao(true); // sem esperar: sem internet ela não termina e prendia o botão
    await acaoCorrida("etapa", { id: c.id, para: status, pin });
    avisarSom("status");
    return true;
  } catch (e) {
    if (bt) bt.disabled = false;
    toast(pin && /PIN/.test(e?.message || "") ? e.message : "Não foi possível: " + e.message);
    return false;
  }
}
function pedirPin(status) {
  const corrida = trabalho.servico === "corrida";
  const { folha, corpo, fechar } = abrirTela(corrida ? "PIN do passageiro" : "PIN da entrega");
  folha.dataset.pin = ""; folha.dataset.semPerguntar = "1";
  corpo.appendChild(h("p", "ent-sub", corrida ? "Peça ao passageiro o código de 4 números que aparece no app dele." : "Peça o código de 4 números a quem recebe."));
  const l = h("label", "ent-campo"); l.appendChild(h("span", null, "Código"));
  const i = h("input"); i.inputMode = "numeric"; i.maxLength = 4; i.className = "eg-pin-campo"; i.id = "egPin"; i.autocomplete = "one-time-code";
  l.appendChild(i); corpo.appendChild(l);
  const ok = botao("Confirmar", "ent-btn ok", async () => {
    const v = i.value.replace(/\D/g, "");
    if (v.length !== 4) { toast("O código tem 4 números."); return; }
    ok.disabled = true;
    if (await avancar(status, v)) fechar(); else { ok.disabled = false; i.select(); }
  });
  i.addEventListener("input", () => { i.value = i.value.replace(/\D/g, "").slice(0, 4); });
  i.addEventListener("keydown", (e) => { if (e.key === "Enter") ok.click(); });
  corpo.appendChild(ok);
  setTimeout(() => i.focus(), 80);
}
function desistir() {
  confirmarHF({
    titulo: "Desistir deste pedido?", texto: "O pedido volta a procurar outra pessoa. Desistir muitas vezes pode tirar você dos próximos pedidos.", ok: "Desistir", icone: "alerta",
    aoConfirmar: async () => {
      const c = trabalho; if (!c) return;
      try { await acaoCorrida("desistir", { id: c.id }); desisti.add(c.id); pedidos.delete(c.id); } catch (e) { toast("Não foi possível: " + e.message); }
    }
  });
}
function naoApareceu() {
  const corrida = trabalho.servico === "corrida";
  confirmarHF({
    titulo: corrida ? "Passageiro não apareceu?" : "Ninguém entregou a encomenda?", texto: "O pedido será cancelado. Combine pelo chat se houver algum valor pela espera.", ok: "Cancelar pedido", icone: "alerta",
    aoConfirmar: async () => {
      const c = trabalho; if (!c) return;
      try { await acaoCorrida("cancelar", { id: c.id, motivo: corrida ? "Passageiro não apareceu" : "Encomenda não foi entregue na coleta" }); } catch (e) { toast("Não foi possível: " + e.message); }
    }
  });
}
function telaFim(c) {
  topo("Concluído", reais(c.valor), online);
  M?.tirarRota(); M?.tirar("origem"); M?.tirar("destino");
  const p = painel(), frag = document.createDocumentFragment();
  const box = h("div", "ent-fim"); const i = h("div", "ok"); i.appendChild(ic("check"));
  box.append(i, h("h2", null, c.servico === "corrida" ? "Viagem concluída" : "Entrega concluída"), h("p", "ent-sub", c.pagamento === "presente" ? `Foi um presente: receba ${reais(c.valor)} de quem deu o presente.` : `Receba ${reais(c.valor)} (${c.pagamento === "pix" ? "Pix" : c.pagamento === "dinheiro" ? "dinheiro" : "cartão"}) de ${(c.clienteNome || "quem pediu").split(" ")[0]}.`));
  frag.appendChild(box);
  if (!c.avaliacaoEntregador) {
    frag.appendChild(h("h3", null, `Como foi com ${(c.clienteNome || "quem pediu").split(" ")[0]}?`));
    const est = h("div", "ent-estrelas");
    for (let n = 1; n <= 5; n++) {
      const b = h("button"); b.type = "button"; b.setAttribute("aria-label", `${n} estrela${n > 1 ? "s" : ""}`);
      b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z"/></svg>';
      b.addEventListener("click", async () => {
        est.querySelectorAll("button").forEach((x, k) => x.classList.toggle("on", k < n));
        est.querySelectorAll("button").forEach((x) => (x.disabled = true));
        try { await acaoCorrida("avaliarCliente", { id: c.id, nota: n }); toast("Obrigado!"); } catch (e) { est.querySelectorAll("button").forEach((x) => (x.disabled = false)); toast("Não foi possível: " + e.message); }
      });
      est.appendChild(b);
    }
    frag.appendChild(est);
  }
  if (c.pagadorId) frag.appendChild(botao("Falar com quem paga", "ent-texto", () => conversar(c.pagadorId, c.id)));
  frag.appendChild(botao(online ? "Voltar aos pedidos" : "Voltar", "ent-btn", () => telaPainel()));
  p.replaceChildren(frag);
}

async function conversar(uid, corridaId = "") {
  try { const id = await garantirConversa(fb, eu.uid, uid, corridaId, true); const m = await import("./chat-gaveta.js?v=6"); m.abrirChat(`mensagens.html?conversa=${encodeURIComponent(id)}`); }
  catch (e) { toast("Não foi possível abrir a conversa: " + erroAmigavel(e)); }
}
async function ligarPara(uid, nome, corridaId = "") {
  try { const conv = await garantirConversa(fb, eu.uid, uid, corridaId); ligar({ para: uid, nome: nome || "", foto: "", conv, tipo: "audio" }).then((r) => { if (r.status === "erro") toast(r.erro); }); }
  catch (e) { toast("Não foi possível ligar: " + erroAmigavel(e)); }
}
async function divulgar() {
  const nick = dados.nickname ? "@" + dados.nickname : "";
  const t = `Agora faço ${cad.servicos.map((s) => SERVICOS[s].nome.toLowerCase() + "s").join(" e ")} pelo Help Floripa${cad.veiculo ? ` (${VEICULOS[cad.veiculo].nome.toLowerCase()})` : ""}. Me chame direto pelo app: em Entregas e corridas, toque em "Quem leva" e procure ${nick || "meu nome"}. https://helpfloripa.com.br/entregas.html`;
  try { if (navigator.share) { await navigator.share({ text: t }); return; } } catch { return; }
  navigator.clipboard?.writeText(t).then(() => toast("Texto copiado"), () => toast(t));
}
async function abrirHistorico() {
  const { corpo } = abrirTela("Histórico");
  corpo.appendChild(h("p", "ent-vazio", "Carregando..."));
  let docs = [], falhou = false;
  try { const s = await fb.getDocs(fb.query(fb.collection(fb.db, "corridas"), fb.where("entregadorId", "==", eu.uid), fb.orderBy("criadoEm", "desc"), fb.limit(40))); falhou = semResposta(s); docs = s.docs; }
  catch { try { docs = (await fb.getDocs(fb.query(fb.collection(fb.db, "corridas"), fb.where("entregadorId", "==", eu.uid), fb.limit(80)))).docs; } catch {} }
  const lista = docs.map((d) => ({ id: d.id, ...d.data() })).sort((a, b) => ms(b.criadoEm) - ms(a.criadoEm));
  corpo.replaceChildren();
  if (!lista.length && falhou) { corpo.appendChild(vazioRede("Sem conexão: não deu para carregar os seus pedidos.")); return; }
  if (!lista.length) { corpo.appendChild(h("p", "ent-vazio", "Você ainda não levou nenhum pedido.")); return; }
  const total = lista.filter((c) => c.status === "concluida").reduce((t, c) => t + (Number(c.valor) || 0), 0);
  corpo.appendChild(h("p", "ent-sub", `${lista.filter((c) => c.status === "concluida").length} concluídos · ${reais(total)} combinados no total`));
  const l = h("div", "ent-hist");
  lista.forEach((c) => l.appendChild(itemPedido(c, null, c.avaliacao ? `★ ${c.avaliacao.nota}` : "")));
  corpo.appendChild(l);
}
