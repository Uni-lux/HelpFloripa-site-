// =====================================================
// Entregas e corridas — tela de quem pede (entregas.html)
// Entrega (a encomenda vai sozinha) ou corrida (a pessoa vai junto): A → B no mapa, veículo, oferta de valor
// (sugestão pelo tamanho da rota; quem pede decide), quem leva (qualquer pessoa perto ou um entregador que
// a pessoa já conhece), procurar com raio que cresce sozinho, acompanhar ao vivo (o GPS de quem leva move o
// carrinho e, depois da coleta, a encomenda vai junto), PIN, cancelar, avaliar e histórico.
// Parâmetros: ?modo=entrega|corrida, ?id=PEDIDO (acompanhar), ?para=UID (quem recebe, do Mensagens),
// ?conversa=ID, ?entregador=UID (chamar uma pessoa específica).
// =====================================================
import { copiarTexto } from "./copiar.js?v=1";
import { $, toast, abrirOpcoes, erroAmigavel, fb, eu, dados, iniciarRede, mandarMensagem } from "./rede.js?v=291";
import { confirmarHF } from "./confirmar.js?v=33";
import { ligar } from "./chamadas.js?v=49";
import { criarMapa, buscarRota, buscarEndereco, enderecoDoPonto } from "./mapa-vivo.js?v=9";
import {
  SERVICOS, VEICULOS, MODALIDADES, TAMANHOS, PAGAMENTOS, ATIVAS, NOMES_ETAPA, ELOGIOS, MOTIVOS_CANCELAR, RAIOS, VALOR_MIN, VALOR_MAX,
  modalidadesDe, modalidadesDoVeiculo, textoStatus, passo, pinEm, expirada, procuraDesde, agoraCerta, faixaValor, valorSugerido, minutosAte, distanciaKm, kmPelaRua,
  geohash, vizinhos, gerarPin, noBrasil, reais, textoKm, textoMin, formatarPlaca
} from "./corridas-base.js?v=2";
import { h, ic, icExtra, veicIcone, botao, ms, hora, textoVeiculo, avatar, avisarSom, lerGps, garantirConversa, irPara, abrirTela, semResposta, vazioRede, aproximar, linha, grupo, trajeto, barraEtapas, itemPedido, PAGA, pontoExato, lerEnderecos, comEnderecos, acaoCorrida, conferirRelogio, semServidor, ouvirSempre } from "./entregas-comum.js?v=56";
import { anotarVazia, eraVazia } from "./rapido.js?v=2";
import { acompanharNaRota } from "./gps-rota.js?v=1";
import { EM_BREVE, pararComEmBreve } from "./em-breve.js?v=4";
if (EM_BREVE.corridas) await pararComEmBreve("Entregas e corridas", "Pedir corrida e enviar entregas pelo Help Floripa chega na próxima atualização.");

const params = new URLSearchParams(location.search);
const S = {
  servico: params.get("modo") === "corrida" ? "corrida" : "entrega",
  origem: null, destino: null, rota: null,
  mod: "", tamanho: "P", oque: "", contato: { nome: "", telefone: "", obs: "" },
  pagamento: "pix", valor: 0, valorMexido: false,
  para: null, dest: null, conversaId: params.get("conversa") || "", presente: null,
  minha: null, perto: []
};
let M = null, vista = "", atual = null, pararPedido = null, pinPedido = "", notaEnt = null, fotoEnt = "", seguidor = null, posDe = "", recebidaEm = 0, seguindo = "", distEnq = 0, enviando = false;
const painel = () => $("painel");

// ---------- início ----------
(async () => {
  try { await iniciarRede(); }
  catch (e) { painel().replaceChildren(h("p", "ent-sub", e.message || "Entre na sua conta.")); return; }
  // O pedido em andamento é procurado enquanto o mapa se monta (antes um esperava o outro).
  const emAndamento = params.get("id") ? null : fb.getDocs(fb.query(fb.collection(fb.db, "corridas"), fb.where("clienteId", "==", eu.uid), fb.where("status", "in", ["procurando", ...ATIVAS]), fb.limit(3))).catch(() => null);
  try { M = await criarMapa($("mapa")); }
  catch { $("mapa").classList.add("sem-mapa"); }
  ligarTopo();
  medirPainel();
  const relogioCerto = conferirRelogio();
  // Onde a pessoa está (para começar a coleta ali e mostrar quem está perto).
  lerGps().then(async (p) => {
    if (!p || !noBrasil(p)) return;
    S.minha = p;
    M?.marcar("eu", "eu", p);
    if (vista === "pedir") origemPelaMinha();
  });
  if (params.get("id")) { acompanhar(params.get("id")); return; }
  // Pedido em andamento: abre direto nele (como nos apps de corrida).
  // Há pouco não havia nenhum: a tela de pedir já abre e a conferência termina por trás.
  const kv = "corrida-" + eu.uid;
  const achar = emAndamento.then(async (s) => {
    if (!s) return null;
    if (!s.metadata.fromCache) anotarVazia(kv, !s.docs.length);
    if (!s.docs.length) return null;
    await Promise.race([relogioCerto, new Promise((r) => setTimeout(r, 2500))]);
    const abertos = s.docs.map((d) => ({ id: d.id, ...d.data() })), vivo = abertos.find((c) => ATIVAS.includes(c.status)) || abertos.find((c) => !expirada(c));
    // Venceram sem ninguém aceitar: encerra, senão contavam no limite de pedidos abertos.
    if (!s.metadata.fromCache) abertos.filter((c) => expirada(c)).forEach((c) => acaoCorrida("cancelar", { id: c.id, motivo: "Ninguém aceitou a tempo" }).catch(() => {}));
    return vivo || null;
  }).catch(() => null);
  let cedo = null; // chegou antes de a tela de pedir abrir
  const ir = (vivo) => { toast("Você tem um pedido em andamento"); acompanhar(vivo.id); };
  if (navigator.onLine !== false && eraVazia(kv, 10 * 60000)) achar.then((vivo) => { if (vivo && vista === "pedir") ir(vivo); else cedo = vivo; });
  else { const vivo = await achar; if (vivo) { ir(vivo); return; } }
  await prepararParametros();
  if (cedo) { ir(cedo); return; }
  mostrarPedir();
})();

async function prepararParametros() {
  const para = params.get("para"), ent = params.get("entregador"), pres = params.get("presente");
  // Corrida ou entrega de presente: quem deu paga (direto para quem leva), até o valor do presente.
  if (pres) {
    try {
      const d = await fb.getDoc(fb.doc(fb.db, "presentes", pres));
      const p = d.exists() ? { id: d.id, ...d.data() } : null;
      if (p && p.para === eu.uid && p.status === "aceito" && (p.tipo === "corrida" || p.tipo === "entrega")) {
        S.presente = p; S.servico = p.tipo; S.pagamento = "presente";
        S.mod = p.tipo === "corrida" ? "corrida_carro" : "entrega_moto";
      } else if (p) toast(p.status === "usado" ? "Esse presente já foi usado." : "Esse presente não pode ser usado aqui.");
    } catch { toast("Não foi possível ler o presente."); }
  }
  if (para && para !== eu.uid) {
    try {
      // As regras só aceitam como destinatário quem já conversa com você (conversa aceita, sem bloqueio).
      const idConv = [eu.uid, para].sort().join("_");
      const [p, c] = await Promise.all([fb.getDoc(fb.doc(fb.db, "perfis_publicos", para)), fb.getDoc(fb.doc(fb.db, "conversas", idConv)).catch(() => null)]);
      const pd = c?.exists() ? c.data().pedido : null;
      if (c && (!c.exists() || (pd && pd.status !== "aceito"))) toast("Para enviar para essa pessoa, ela precisa aceitar a sua conversa primeiro.");
      else if (p.exists()) { S.dest = { uid: para, nome: p.data().nome || "", foto: p.data().fotoPerfil || "" }; S.contato.nome = S.dest.nome; }
    } catch {}
  }
  if (ent && ent !== eu.uid) await escolherEntregadorPorUid(ent, true);
}

function ligarTopo() {
  $("btVoltar").addEventListener("click", () => {
    if (history.length > 1 && document.referrer && new URL(document.referrer).origin === location.origin && !/\/(login|cadastre-se|conta|verificar-email)\.html/.test(document.referrer)) history.back();
    else irPara("index.html");
  });
  $("btHistorico").addEventListener("click", abrirHistorico);
  $("btMinhaPos").addEventListener("click", async () => {
    const p = S.minha || await lerGps();
    if (vista === "acompanhar" && ATIVAS.includes(atual?.status) && atual.pos) { M?.prender(); seguindo = ""; enquadrarLeva(); return; } // acompanhando: volta para quem leva
    if (!p) { toast("Ative a localização do aparelho para usar o mapa."); return; }
    S.minha = p; M?.marcar("eu", "eu", p); M?.irPara(p, 16);
  });
}
// O botão "minha localização" fica sempre acima do painel.
function medirPainel() {
  const p = painel();
  const medir = () => document.documentElement.style.setProperty("--painel-h", p.offsetHeight + "px");
  if ("ResizeObserver" in window) new ResizeObserver(medir).observe(p);
  medir();
}
function topo(titulo, sub = "", online = true) {
  $("tituloTopo").textContent = titulo;
  $("subTopo").textContent = sub;
  $("pontoTopo").classList.toggle("off", !online);
}

// =====================================================
// PEDIR
// =====================================================
// Sem coleta escolhida: começa onde a pessoa está (com o nome da rua quando chegar).
async function origemPelaMinha() {
  const p = S.minha;
  if (!p || S.origem) return;
  S.origem = { lat: p.lat, lng: p.lng, nome: "Minha localização", sub: "" };
  M?.irPara(p, 16);
  pintar(); aoMudarRota(); vigiarPerto(true);
  const e = await enderecoDoPonto(p);
  if (e && S.origem && S.origem.lat === p.lat && S.origem.nome === "Minha localização") { S.origem = { ...S.origem, nome: e.nome || "Minha localização", sub: e.sub || "" }; if (vista === "pedir") pintar(); }
}
function mostrarPedir() {
  vista = "pedir";
  pararPedido?.(); pararPedido = null;
  M?.tirarRadar();
  topo(SERVICOS[S.servico].acao);
  if (!S.mod || MODALIDADES[S.mod]?.servico !== S.servico) S.mod = S.servico === "corrida" ? "corrida_carro" : "entrega_moto";
  pintar();
  aoMudarRota();
  vigiarPerto();
  origemPelaMinha();
}

function pintar() {
  if (vista !== "pedir") return;
  const p = painel();
  p.classList.remove("baixo");
  const frag = document.createDocumentFragment();
  // Entrega | Corrida
  const abas = h("div", "ent-abas"); abas.setAttribute("role", "tablist");
  for (const [k, nome, v] of [["entrega", "Entrega", "pacote"], ["corrida", "Corrida", "carro"]]) {
    const b = h("button"); b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(S.servico === k)); b.dataset.servico = k;
    b.append(veicIcone(v), document.createTextNode(nome));
    if (S.presente && S.presente.tipo !== k) b.disabled = true;
    b.addEventListener("click", () => {
      if (S.servico === k || S.presente) return;
      S.servico = k; S.mod = k === "corrida" ? "corrida_carro" : "entrega_moto"; S.valorMexido = false;
      if (S.para && !modalidadesDoVeiculo(S.para.veiculo, [k]).length) { toast(`${S.para.nome} não faz ${k === "corrida" ? "corridas" : "entregas"}. Vamos procurar qualquer pessoa perto.`); S.para = null; }
      else if (S.para) S.mod = modalidadesDoVeiculo(S.para.veiculo, [k])[0];
      topo(SERVICOS[k].acao);
      pintar(); aoMudarRota(); vigiarPerto(true);
    });
    abas.appendChild(b);
  }
  frag.appendChild(abas);
  // A → B
  const rota = h("div", "ent-rota");
  rota.append(linhaEndereco("origem", "a", S.servico === "corrida" ? "Partida" : "Coleta", S.origem, "De onde sai?"),
    linhaEndereco("destino", "b", S.servico === "corrida" ? "Destino" : "Entrega", S.destino, S.servico === "corrida" ? "Para onde vamos?" : "Para onde vai?"));
  frag.appendChild(rota);
  if (S.presente) {
    const n = h("div", "ent-nota"); n.dataset.presente = "";
    n.append(ic("estrela"), h("span", null, `Presente de ${S.presente.deNome || "alguém"}: até ${reais(S.presente.valor)}. ${(S.presente.deNome || "Quem deu").split(" ")[0]} paga direto para quem levar e acompanha no mapa.`));
    frag.appendChild(n);
  }
  if (S.dest) {
    const n = h("div", "ent-nota"); n.append(ic("pessoa"), h("span", null, `Para ${S.dest.nome}: ${S.dest.nome.split(" ")[0]} acompanha a entrega pelo Mensagens e recebe o PIN.`));
    frag.appendChild(n);
  }
  if (!S.origem || !S.destino) {
    frag.appendChild(grupo(linhaQuem()));
    p.replaceChildren(frag);
    return;
  }
  if (S.rota) frag.appendChild(h("p", "ent-sub", `${textoKm(S.rota.km)}${S.rota.real ? "" : " (aproximado)"} · cerca de ${textoMin(S.rota.min)}`));
  const ops = h("div", "ent-ops"); ops.setAttribute("role", "radiogroup"); ops.setAttribute("aria-label", S.servico === "corrida" ? "Como você vai" : "Como vai a encomenda");
  for (const m of modalidadesDe(S.servico)) ops.appendChild(opcaoModalidade(m));
  frag.appendChild(ops);
  if (S.servico === "entrega") {
    const i = h("input", "ent-oque"); i.id = "entOque"; i.type = "text"; i.maxLength = 80; i.value = S.oque; i.placeholder = "O que vai? Ex.: documentos, bolo"; i.setAttribute("aria-label", "O que vai"); i.enterKeyHint = "done";
    i.addEventListener("input", () => { S.oque = i.value; atualizarBotao(); });
    i.addEventListener("keydown", (e) => { if (e.key === "Enter") i.blur(); });
    frag.appendChild(i);
  }
  frag.appendChild(grupo(
    S.servico === "entrega" && linha("Tamanho", TAMANHOS[S.tamanho].nome, escolherTamanho, { id: "btTamanho" }),
    linha(S.servico === "corrida" ? "Recado para o motorista" : S.dest ? "Instruções" : "Quem recebe", resumoContato(), abrirContato, { id: "btContato" }),
    linhaQuem(),
    S.presente ? linha("Pagamento", `Presente · pago por ${(S.presente.deNome || "quem deu").split(" ")[0]}`)
      : linha("Pagamento", S.pagamento === "pix" ? "Pix direto" : PAGA[S.pagamento], escolherPagamento, { id: "btPagamento" })));
  const pe = h("div", "ent-pe");
  pe.appendChild(blocoOferta());
  const btn = botao("", "ent-btn", criarPedido); btn.id = "btPedir";
  pe.appendChild(btn);
  frag.appendChild(pe);
  p.replaceChildren(frag);
  atualizarBotao();
}

function linhaEndereco(qual, letra, rotulo, ponto, vazio) {
  const b = h("button", "ent-end"); b.type = "button"; b.dataset.end = qual;
  const l = h("span", "letra" + (letra === "b" ? " b" : ""), letra.toUpperCase());
  const t = h("span");
  t.append(h("small", null, rotulo), h("b", ponto ? null : "vazio", ponto ? ponto.nome : vazio));
  if (ponto?.sub) t.appendChild(h("i", null, ponto.sub));
  b.append(l, t);
  b.addEventListener("click", () => abrirEndereco(qual));
  return b;
}
function resumoContato() {
  const c = S.contato;
  if (S.servico === "corrida" || S.dest) return c.obs.trim() ? c.obs.trim() : "Opcional";
  return c.nome.trim() || c.telefone.trim() || (c.obs.trim() ? "Com instruções" : "Opcional");
}
function escolherTamanho() {
  abrirOpcoes("Tamanho", Object.entries(TAMANHOS).map(([k, t]) => ({ rotulo: t.nome, sub: t.desc, marcado: S.tamanho === k, fn: () => {
    S.tamanho = k;
    // Tamanho que não cabe no veículo: troca para um que cabe.
    if (!MODALIDADES[S.mod].tamanhos.includes(k)) { const novo = modalidadesDe("entrega").find((m) => m.tamanhos.includes(k) && (!S.para || m.veiculo === S.para.veiculo)); if (novo) { S.mod = novo.k; S.valorMexido = false; recalcularValor(); } else if (S.para) toast(`${t.nome} não cabe no veículo de ${S.para.nome}.`); }
    pintar();
  } })));
}
function escolherPagamento() {
  abrirOpcoes("Pagamento", Object.entries(PAGAMENTOS).map(([k, nome]) => ({ rotulo: nome, marcado: S.pagamento === k, fn: () => { S.pagamento = k; pintar(); } })),
    `Você paga direto para quem leva, quando ${S.servico === "corrida" ? "a viagem termina" : "a encomenda é entregue"}. O Help Floripa só conecta vocês.`);
}
function abrirContato() {
  const corrida = S.servico === "corrida", novo = { ...S.contato };
  const { corpo, fechar } = abrirTela(corrida ? "Recado para o motorista" : S.dest ? "Instruções" : "Quem recebe");
  if (!corrida && !S.dest) corpo.append(campo("Nome", "text", novo.nome, (v) => (novo.nome = v), 80), campo("Telefone", "tel", novo.telefone, (v) => (novo.telefone = v), 20));
  corpo.appendChild(campo(corrida ? "Recado" : "Instruções (apto, portaria, ponto de referência)", "textarea", novo.obs, (v) => (novo.obs = v), 300));
  corpo.appendChild(botao("Salvar", "ent-btn", () => { S.contato = novo; fechar(); pintar(); }));
}
function campo(rotulo, tipo, valor, aoMudar, max) {
  const l = h("label", "ent-campo");
  l.appendChild(h("span", null, rotulo));
  const i = tipo === "textarea" ? h("textarea") : h("input");
  if (tipo !== "textarea") i.type = tipo;
  if (tipo === "tel") { i.inputMode = "tel"; i.autocomplete = "tel"; }
  i.value = valor || ""; i.maxLength = max;
  i.addEventListener("input", () => aoMudar(i.value));
  l.appendChild(i);
  return l;
}
function veiculoDe(mod) { return MODALIDADES[mod]?.veiculo || "carro"; }
function minutosDe(mod) {
  if (!S.rota) return 0;
  const v = veiculoDe(mod);
  if (!S.rota.real) return minutosAte(S.rota.km, v);
  return v === "bike" ? S.rota.km / 14 * 60 : v === "moto" ? S.rota.min * .85 : v === "utilitario" ? S.rota.min * 1.1 : S.rota.min;
}
// Quem está online perto, por veículo: quantos e quanto tempo o mais perto leva até a coleta.
function pertoDe(veiculo) {
  const l = S.perto.filter((x) => x.veiculo === veiculo && (!S.origem || distanciaKm(x, S.origem) <= 15));
  if (!l.length || !S.origem) return { n: l.length, min: 0 };
  const km = Math.min(...l.map((x) => kmPelaRua(x, S.origem)));
  return { n: l.length, min: minutosAte(km, veiculo) + 1 };
}
function opcaoModalidade(m) {
  const b = h("button", "ent-op"); b.type = "button"; b.setAttribute("role", "radio"); b.dataset.mod = m.k;
  b.setAttribute("aria-checked", String(S.mod === m.k));
  const km = S.rota?.km || 0;
  const cabe = S.servico !== "entrega" || m.tamanhos.includes(S.tamanho);
  const longe = km > m.maxKm;
  const doPara = !S.para || S.para.veiculo === m.veiculo;
  b.disabled = !cabe || longe || !doPara;
  const icb = h("span", "ic"); icb.appendChild(veicIcone(m.veiculo));
  const tx = h("span");
  tx.append(h("b", null, m.nome));
  const pt = pertoDe(m.veiculo);
  const sub = h("small");
  if (!doPara) sub.textContent = `${S.para.nome.split(" ")[0]} não usa ${VEICULOS[m.veiculo].nome.toLowerCase()}`;
  else if (longe) sub.textContent = `Até ${m.maxKm} km`;
  else if (!cabe) sub.textContent = `Não cabe: ${TAMANHOS[S.tamanho].nome.toLowerCase()}`;
  else if (!S.para && pt.n) sub.append(h("span", "perto", `${pt.n} perto`), document.createTextNode(` · chega em ~${pt.min} min`));
  else if (S.mod === m.k) sub.textContent = m.desc;
  if (sub.textContent) tx.appendChild(sub);
  const preco = h("span", "preco");
  if (S.rota) { preco.textContent = reais(valorSugerido(m.k, km, minutosDe(m.k))); preco.appendChild(h("small", null, textoMin(minutosDe(m.k)))); }
  b.append(icb, tx, preco);
  b.addEventListener("click", () => { S.mod = m.k; S.valorMexido = false; recalcularValor(); pintar(); aoMudarRota(true); });
  return b;
}
const valorTeto = () => (S.presente ? Math.min(VALOR_MAX, Number(S.presente.valor) || 0) : VALOR_MAX);
function recalcularValor() {
  if (!S.rota) return;
  if (!S.valorMexido) S.valor = valorSugerido(S.mod, S.rota.km, minutosDe(S.mod));
  S.valor = Math.min(S.valor, valorTeto());
}
function blocoOferta() {
  recalcularValor();
  const of = h("div", "ent-oferta");
  const menos = h("button", null, "−"); menos.type = "button"; menos.setAttribute("aria-label", "Diminuir R$ 1");
  const mais = h("button", null, "+"); mais.type = "button"; mais.setAttribute("aria-label", "Aumentar R$ 1");
  const meio = h("div", "valor");
  const inp = h("input"); inp.inputMode = "decimal"; inp.id = "entValor"; inp.setAttribute("aria-label", "Valor oferecido em reais");
  const dica = h("small");
  meio.append(inp, dica);
  of.append(menos, meio, mais);
  const faixa = () => faixaValor(S.mod, S.rota?.km || 0, minutosDe(S.mod));
  const mostrar = () => {
    if (!S.rota) { inp.value = "…"; dica.textContent = "Calculando o valor"; atualizarBotao(); return; }
    inp.value = reais(S.valor);
    const f = faixa();
    const baixo = S.valor < f.baixo;
    dica.className = baixo ? "baixo" : "";
    dica.textContent = baixo ? `Sugerido ${reais(f.sugerido)}: pode demorar` : `Sua oferta · sugerido ${reais(f.sugerido)}`;
    if (S.presente) dica.textContent += ` · presente até ${reais(valorTeto())}`;
    atualizarBotao();
  };
  const mudar = (v) => {
    if (v > valorTeto() && S.presente) toast(`O presente cobre até ${reais(valorTeto())}.`);
    S.valor = Math.min(valorTeto(), Math.max(VALOR_MIN, Math.round(v * 2) / 2)); S.valorMexido = true; mostrar();
  };
  menos.addEventListener("click", () => mudar(S.valor - 1));
  mais.addEventListener("click", () => mudar(S.valor + 1));
  inp.addEventListener("focus", () => { inp.value = String(S.valor).replace(".", ","); inp.select(); });
  inp.addEventListener("blur", () => { const v = Number(String(inp.value).replace(/[^\d,.]/g, "").replace(/\.(?=\d{3})/g, "").replace(",", ".")); if (Number.isFinite(v) && v > 0) mudar(v); else mostrar(); });
  inp.addEventListener("keydown", (e) => { if (e.key === "Enter") inp.blur(); });
  mostrar();
  return of;
}
function linhaQuem() {
  const nome = S.para?.nome.split(" ")[0];
  return linha(S.servico === "corrida" ? "Quem leva você" : "Quem leva", S.para ? S.para.nome : "Qualquer um perto", abrirEscolherQuem, { id: "btQuem", sub: S.para ? `Só ${nome} recebe o pedido` : "" });
}
function atualizarBotao() {
  const b = $("btPedir"); if (!b) return;
  const falta = !S.origem ? "Escolha de onde sai" : !S.destino ? "Escolha o destino" : (S.servico === "entrega" && S.oque.trim().length < 2) ? "Diga o que vai" : !S.rota ? "Calculando..." : ""; // antes da rota o valor ainda era R$ 0,00
  b.disabled = !!falta || enviando;
  b.textContent = enviando ? "Pedindo..." : falta || `${SERVICOS[S.servico].acao} · ${reais(S.valor)}`;
}

// ---------- rota no mapa ----------
let geracaoRota = 0;
async function aoMudarRota(soVeiculo = false) {
  // Sem o mapa (não carregou), a conta do caminho e do valor continua: dá para pedir do mesmo jeito.
  M?.marcar("origem", "origem", S.origem);
  M?.marcar("destino", "destino", S.destino);
  if (!S.origem || !S.destino) {
    S.rota = null; geracaoRota++; M?.tirarRota();
    if (S.origem) M?.irPara(S.origem, 15);
    return;
  }
  if (soVeiculo && S.rota) return;
  const g = ++geracaoRota; S.rota = null; atualizarBotao();
  const r = await buscarRota(S.origem, S.destino, veiculoDe(S.mod));
  if (g !== geracaoRota || vista !== "pedir") return;
  S.rota = r;
  M?.desenharRota(r.pontos);
  M?.enquadrar([S.origem, S.destino], { baixo: innerWidth >= 900 ? 0 : painel().offsetHeight });
  // Bike tem limite de distância: troca sozinho se passar.
  if (r.km > MODALIDADES[S.mod].maxKm && !S.para) { const outro = modalidadesDe(S.servico).find((m) => r.km <= m.maxKm && (S.servico !== "entrega" || m.tamanhos.includes(S.tamanho))); if (outro) S.mod = outro.k; }
  if (r.km > 400) toast("Distância muito grande para uma entrega ou corrida.");
  recalcularValor();
  pintar();
}

// ---------- quem está online perto ----------
let timerPerto = 0;
function vigiarPerto(agora = false) {
  clearInterval(timerPerto);
  const ler = async () => {
    if (!["pedir", "procurando"].includes(vista)) return;
    const base = S.origem || S.minha;
    if (!base) return;
    try {
      const q = fb.query(fb.collection(fb.db, "entregadores_online"), fb.where("geo4", "in", vizinhos(base.lat, base.lng, 4)), fb.limit(80));
      const s = await fb.getDocs(q);
      const limite = agoraCerta() - 3 * 60000;
      S.perto = s.docs.map((d) => d.data()).filter((x) => x.uid !== eu.uid && !x.ocupado && ms(x.em) > limite && (x.servicos || []).includes(S.servico));
    } catch { S.perto = []; }
    desenharPerto();
    if (vista === "pedir") document.querySelectorAll(".ent-op").forEach((b) => b.replaceWith(opcaoModalidade({ k: b.dataset.mod, ...MODALIDADES[b.dataset.mod] })));
  };
  if (agora || !S.perto.length) ler();
  timerPerto = setInterval(ler, 30000);
}
function desenharPerto() {
  if (!M) return;
  const nomes = [];
  S.perto.filter((x) => vista !== "pedir" || !S.para || x.uid === S.para.uid).slice(0, 25).forEach((x) => {
    const n = "livre_" + x.uid; nomes.push(n);
    if (M.posicao(n)) M.mover(n, x, { ms: 2500 });
    else M.marcar(n, "veiculo", x, { veiculo: x.veiculo, classe: "livre" });
  });
  M.nomes().filter((n) => n.startsWith("livre_") && !nomes.includes(n)).forEach((n) => M.tirar(n));
}

// ---------- escolher endereço ----------
const chaveLocais = () => `hf-ent-locais-${eu.uid}`;
function locaisRecentes() { try { return JSON.parse(localStorage.getItem(chaveLocais()) || "[]"); } catch { return []; } }
function guardarLocal(p) {
  if (!p || p.nome === "Minha localização") return;
  const l = locaisRecentes().filter((x) => Math.abs(x.lat - p.lat) > 1e-4 || Math.abs(x.lng - p.lng) > 1e-4);
  l.unshift({ lat: p.lat, lng: p.lng, nome: p.nome, sub: p.sub || "" });
  try { localStorage.setItem(chaveLocais(), JSON.stringify(l.slice(0, 8))); } catch {}
}
function abrirEndereco(qual) {
  const rotulo = qual === "origem" ? (S.servico === "corrida" ? "Partida" : "Onde buscar") : (S.servico === "corrida" ? "Para onde?" : "Onde entregar");
  const { corpo, campo, fechar } = abrirTela(rotulo, { busca: true, placeholder: qual === "origem" ? "Buscar endereço de coleta" : "Buscar rua, número, lugar..." });
  const escolher = (p) => { S[qual] = { lat: p.lat, lng: p.lng, nome: String(p.nome || "Ponto no mapa").slice(0, 120), sub: String(p.sub || "").slice(0, 160) }; guardarLocal(S[qual]); fechar(); S.valorMexido = false; pintar(); aoMudarRota(); vigiarPerto(true); };
  const item = (icone, titulo, sub, fn, extra) => {
    const b = h("button", "ent-res"); b.type = "button";
    const i = h("span", "ic"); i.appendChild(icone);
    const t = h("span"); t.append(h("b", null, titulo)); if (sub) t.appendChild(h("small", null, sub));
    b.append(i, t); if (extra) b.dataset.res = extra;
    b.addEventListener("click", fn);
    return b;
  };
  const fixos = h("div");
  fixos.appendChild(item(icExtra("mira"), "Usar minha localização", "", async () => {
    const p = await lerGps(); if (!p || !noBrasil(p)) { toast("Não foi possível pegar sua localização. Ative o GPS ou busque o endereço."); return; }
    S.minha = p; M?.marcar("eu", "eu", p);
    const e = await enderecoDoPonto(p);
    escolher({ ...p, nome: e?.nome || "Minha localização", sub: e?.sub || "" });
  }));
  fixos.appendChild(item(ic("local"), "Escolher no mapa", "", () => { fechar(); escolherNoMapa(qual); }));
  const rec = locaisRecentes();
  const lista = h("div");
  const mostrarRecentes = () => {
    lista.replaceChildren();
    if (rec.length) { lista.appendChild(h("h3", null, "Recentes")); rec.forEach((p) => lista.appendChild(item(ic("relogio"), p.nome, p.sub, () => escolher(p)))); }
  };
  mostrarRecentes();
  corpo.append(fixos, lista);
  let t = 0, g = 0;
  campo.addEventListener("input", () => {
    clearTimeout(t);
    const q = campo.value.trim();
    if (q.length < 3) { mostrarRecentes(); return; }
    t = setTimeout(async () => {
      const minha = ++g;
      lista.replaceChildren(h("p", "ent-vazio", "Buscando..."));
      const r = await buscarEndereco(q, S.minha || S.origem || M?.centro());
      if (minha !== g) return;
      lista.replaceChildren();
      const ok = r.filter(noBrasil);
      if (!ok.length) { lista.appendChild(h("p", "ent-vazio", "Nada encontrado. Tente com o número e o bairro, ou escolha no mapa.")); return; }
      ok.forEach((p, i) => lista.appendChild(item(ic("local"), p.nome, p.sub, () => escolher(p), String(i))));
    }, 450);
  });
}
function escolherNoMapa(qual) {
  if (!M) { toast("Mapa indisponível."); return; }
  const antes = vista; vista = "mapa";
  $("alvoMapa").hidden = false;
  const p = painel(); p.classList.add("baixo");
  const tx = h("b", null, "Mova o mapa até o ponto");
  const sub = h("small", "ent-sub", "");
  const ok = botao(qual === "origem" ? "Confirmar ponto de saída" : "Confirmar destino", "ent-btn", async () => {
    const c = M.centro();
    if (!noBrasil(c)) { toast("Escolha um ponto no Brasil."); return; }
    terminar();
    const e = await enderecoDoPonto(c);
    S[qual] = { lat: c.lat, lng: c.lng, nome: String(e?.nome || "Ponto no mapa").slice(0, 120), sub: String(e?.sub || "").slice(0, 160) };
    guardarLocal(S[qual]); S.valorMexido = false;
    pintar(); aoMudarRota(); vigiarPerto(true);
  });
  const cancelar = botao("Cancelar", "ent-btn sec", () => { terminar(); pintar(); });
  const caixa = h("div"); caixa.append(tx, h("br"), sub, ok, cancelar);
  p.replaceChildren(caixa);
  if (S[qual]) M.irPara(S[qual], 17); else if (S.minha) M.irPara(S.minha, 17);
  let t = 0;
  const aoMover = () => { clearTimeout(t); sub.textContent = "..."; t = setTimeout(async () => { const e = await enderecoDoPonto(M.centro()); sub.textContent = e ? [e.nome, e.sub].filter(Boolean).join(" · ") : ""; }, 600); };
  M.map.on("moveend", aoMover); aoMover();
  function terminar() { M.map.off("moveend", aoMover); $("alvoMapa").hidden = true; p.classList.remove("baixo"); vista = antes; }
}

// ---------- quem leva: qualquer pessoa ou um entregador conhecido ----------
async function lerEntregador(uid) {
  const [e, p] = await Promise.all([fb.getDoc(fb.doc(fb.db, "entregadores", uid)), fb.getDoc(fb.doc(fb.db, "perfis_publicos", uid)).catch(() => null)]);
  const pub = p?.exists() ? p.data() : {};
  return { cadastro: e.exists() ? e.data() : null, nome: pub.nome || e.data()?.nome || "Entregador", foto: pub.fotoPerfil || "", nick: pub.nickname || "" };
}
async function escolherEntregadorPorUid(uid, calado = false) {
  try {
    const r = await lerEntregador(uid);
    if (!r.cadastro || r.cadastro.status !== "ativo") { if (!calado) toast(`${r.nome} não está atendendo pelo Help Floripa agora.`); return false; }
    const servicos = r.cadastro.servicos || [];
    if (!servicos.includes(S.servico)) { if (servicos.length) { S.servico = servicos[0]; } else return false; }
    const mods = modalidadesDoVeiculo(r.cadastro.veiculo, [S.servico]);
    if (!mods.length) { if (!calado) toast(`${r.nome} não faz ${S.servico === "corrida" ? "corridas" : "entregas"}.`); return false; }
    S.para = { uid, nome: r.nome, foto: r.foto, veiculo: r.cadastro.veiculo, modelo: r.cadastro.modelo || "", cor: r.cadastro.cor || "", placa: r.cadastro.placa || "" };
    S.mod = mods.includes(S.mod) ? S.mod : mods[0];
    if (S.servico === "entrega" && !MODALIDADES[S.mod].tamanhos.includes(S.tamanho)) S.tamanho = MODALIDADES[S.mod].tamanhos[0];
    S.valorMexido = false;
    return true;
  } catch { if (!calado) toast("Não foi possível ler o cadastro."); return false; }
}
function linkConvite() {
  const nick = dados.nickname ? `?convite=${encodeURIComponent(dados.nickname)}` : "";
  return `https://helpfloripa.com.br/entregador.html${nick}`;
}
function textoConvite(nome) {
  return `${nome ? nome.split(" ")[0] + ", q" : "Q"}uero te chamar para ${S.servico === "corrida" ? "corridas" : "entregas"} pelo Help Floripa. Faça seu cadastro de entregador (é rápido) e eu te chamo direto pelo app: ${linkConvite()}`;
}
function blocoConvidar(nome) {
  const box = h("div");
  if (nome) box.appendChild(h("p", "ent-sub", `${nome} ainda não é entregador no Help Floripa.`));
  const w = linha("Convidar pelo WhatsApp", "", () => window.open(`https://wa.me/?text=${encodeURIComponent(textoConvite(nome))}`, "_blank", "noopener"), { icone: "whats" });
  const c = linha("Enviar convite", "", async () => {
    const t = textoConvite(nome);
    try { if (navigator.share) { await navigator.share({ title: "Help Floripa", text: t }); return; } } catch (e) { if (e?.name === "AbortError") return; }
    toast(await copiarTexto(t) ? "Convite copiado" : "Não foi possível copiar. Use o WhatsApp.");
  }, { icone: "compartilhar" });
  box.appendChild(grupo(w, c));
  return box;
}
async function abrirEscolherQuem() {
  const quem = SERVICOS[S.servico].quem;
  const { corpo, campo, fechar } = abrirTela(`Escolher ${quem}`, { busca: true, placeholder: `@ do ${quem} no Help Floripa` });
  const pessoa = (icone, titulo, sub, fn, ativo) => {
    const b = h("button", "ent-res"); b.type = "button";
    const i = h("span", "ic"); i.appendChild(icone);
    const t = h("span"); t.append(h("b", null, titulo)); if (sub) t.appendChild(h("small", null, sub));
    b.append(i, t); if (ativo) b.setAttribute("aria-current", "true");
    b.addEventListener("click", fn);
    return b;
  };
  const res = h("div"), fixos = h("div");
  fixos.appendChild(pessoa(ic("lupa"), `Qualquer ${quem} perto`, "O primeiro que aceitar leva", () => { S.para = null; fechar(); pintar(); vigiarPerto(true); }, !S.para));
  corpo.append(res, fixos);
  // Favoritos e quem já levou para a pessoa.
  const conhecidos = h("div"); corpo.appendChild(conhecidos);
  corpo.appendChild(h("h3", null, "Seu entregador não está aqui?"));
  corpo.appendChild(blocoConvidar(""));
  (async () => {
    const ids = new Set((Array.isArray(dados.entregadoresFavoritos) ? dados.entregadoresFavoritos : []).slice(0, 20));
    try {
      const s = await fb.getDocs(fb.query(fb.collection(fb.db, "corridas"), fb.where("clienteId", "==", eu.uid), fb.where("status", "==", "concluida"), fb.limit(40)));
      s.docs.forEach((d) => d.data().entregadorId && ids.add(d.data().entregadorId));
    } catch {}
    if (!ids.size) return;
    conhecidos.appendChild(h("h3", null, "Seus entregadores"));
    for (const uid of [...ids].slice(0, 15)) {
      try {
        const r = await lerEntregador(uid);
        if (!r.cadastro) continue;
        const fav = (dados.entregadoresFavoritos || []).includes(uid);
        const av = h("span", "avatar"); av.style.cssText = "width:38px;height:38px;border-radius:50%;overflow:hidden;display:grid;place-items:center"; avatar(av, r.foto, r.nome);
        const b = pessoa(av, r.nome, `${fav ? "Favorito · " : ""}${textoVeiculo(r.cadastro)}${r.cadastro.status !== "ativo" ? " · pausado" : ""}`, async () => {
          if (await escolherEntregadorPorUid(uid)) { fechar(); pintar(); aoMudarRota(true); vigiarPerto(true); }
        }, S.para?.uid === uid);
        b.querySelector(".ic").replaceWith(av);
        conhecidos.appendChild(b);
      } catch {}
    }
  })();
  let t = 0;
  campo.addEventListener("input", () => {
    clearTimeout(t);
    const nick = campo.value.trim().replace(/^@/, "").toLowerCase();
    if (nick.length < 3) { res.replaceChildren(); return; }
    t = setTimeout(async () => {
      res.replaceChildren(h("p", "ent-vazio", "Procurando..."));
      try {
        const n = await fb.getDoc(fb.doc(fb.db, "nicknames", nick));
        const uid = n.exists() ? n.data().uid : "";
        if (!uid) { res.replaceChildren(h("p", "ent-vazio", `Ninguém com o @${nick} no Help Floripa.`)); return; }
        if (uid === eu.uid) { res.replaceChildren(h("p", "ent-vazio", "Esse é você.")); return; }
        const r = await lerEntregador(uid);
        res.replaceChildren();
        if (!r.cadastro) { res.appendChild(blocoConvidar(r.nome)); return; }
        const av = h("span", "avatar"); av.style.cssText = "width:38px;height:38px;border-radius:50%;overflow:hidden;display:grid;place-items:center"; avatar(av, r.foto, r.nome);
        const b = pessoa(av, r.nome, `@${nick} · ${textoVeiculo(r.cadastro)}${r.cadastro.status !== "ativo" ? " · pausado agora" : ""}`, async () => {
          if (await escolherEntregadorPorUid(uid)) { fechar(); pintar(); aoMudarRota(true); vigiarPerto(true); }
        });
        b.querySelector(".ic").replaceWith(av); b.dataset.achado = uid;
        res.appendChild(b);
      } catch (e) { res.replaceChildren(h("p", "ent-vazio", "Não foi possível procurar: " + erroAmigavel(e))); }
    }, 450);
  });
}

// ---------- criar o pedido ----------
async function criarPedido() {
  if (enviando) return;
  const m = MODALIDADES[S.mod];
  if (!S.origem || !S.destino || !m) return;
  if (distanciaKm(S.origem, S.destino) < 0.05) { toast("A saída e o destino estão no mesmo lugar."); return; }
  if (S.rota && S.rota.km > m.maxKm) { toast(`${m.nome}: até ${m.maxKm} km. Escolha outro veículo.`); return; }
  if (S.servico === "entrega" && S.oque.trim().length < 2) { toast("Diga o que vai na entrega."); $("entOque")?.focus(); return; }
  if (S.para && S.para.uid === eu.uid) { S.para = null; }
  enviando = true; atualizarBotao();
  // O nome da rua ainda não tinha chegado: quem leva leria "Minha localização" como endereço.
  for (const k of ["origem", "destino"]) if (S[k].nome === "Minha localização") {
    const fim = await Promise.race([enderecoDoPonto(S[k]).catch(() => null), new Promise((r) => setTimeout(() => r(null), 5000))]);
    S[k] = { ...S[k], nome: fim?.nome || "Ponto marcado no mapa", sub: fim?.sub || S[k].sub || "" };
  }
  const desde = agoraCerta();
  const km = Math.round((S.rota?.km || kmPelaRua(S.origem, S.destino)) * 10) / 10;
  const min = Math.round(minutosDe(S.mod) || minutosAte(km, m.veiculo));
  // O servidor confere tudo, gera o PIN e grava o pedido (só a região à vista; endereço exato em privado/rota).
  const ref = { id: "" };
  try {
    const r = await acaoCorrida("criar", {
      modalidade: S.mod, origem: pontoExato(S.origem), destino: pontoExato(S.destino),
      km: Math.min(400, km), min: Math.min(900, min), valor: S.valor, pagamento: S.pagamento,
      pacote: S.servico === "entrega" ? { tamanho: S.tamanho, oque: S.oque.trim().slice(0, 80) } : null,
      paraId: S.para?.uid || "", destinatarioId: S.dest?.uid || "",
      presenteId: S.presente?.id || "",
      contato: { nome: S.contato.nome.trim().slice(0, 80), telefone: S.contato.telefone.trim().slice(0, 20), obs: S.contato.obs.trim().slice(0, 300) }
    });
    ref.id = r.id;
  } catch (e) {
    // Sem resposta: o pedido pode ter entrado. Confere antes de deixar pedir outro igual.
    if (semServidor(e)) ref.id = await pedidoRecente(desde);
    if (!ref.id) { enviando = false; atualizarBotao(); toast("Não foi possível pedir: " + e.message); return; }
  }
  enviando = false;
  // Avisos pelo Mensagens: quem recebe acompanha; o entregador escolhido vê o chamado mesmo se estiver fora do painel.
  const cartao = { tipo: "entrega", id: ref.id, servico: S.servico, titulo: S.servico === "corrida" ? "Corrida" : `Entrega: ${S.oque.trim().slice(0, 60)}`, de: S.origem.nome.slice(0, 80), para: S.destino.nome.slice(0, 80) };
  const sv = { servico: { tipo: "corrida", id: ref.id } }; // conversa do serviço: vai direto (as regras conferem a corrida)
  if (S.dest) mandarMensagem(S.dest.uid, { tipoArquivo: "cartao", cartao: { ...cartao, papel: "destinatario" } }, "Entrega a caminho de você", sv).catch(() => {});
  if (S.presente) mandarMensagem(S.presente.de, { tipoArquivo: "cartao", cartao: { ...cartao, papel: "pagador", valor: S.valor } }, `Usou o seu presente: ${S.servico === "corrida" ? "corrida" : "entrega"}`, sv).catch(() => {});
  // Quem foi chamado ainda não aceitou: no cartão só a região (o endereço exato aparece depois de aceitar).
  if (S.para) mandarMensagem(S.para.uid, { tipoArquivo: "cartao", cartao: { ...cartao, de: aproximar(S.origem).nome, para: aproximar(S.destino).nome, papel: "entregador", valor: S.valor } }, S.servico === "corrida" ? "Chamado de corrida para você" : "Chamado de entrega para você", sv).catch(() => {});
  S.presente = null; // usado: o próximo pedido não pode contar com ele
  acompanhar(ref.id);
}
async function pedidoRecente(desde) {
  try {
    const s = await fb.getDocs(fb.query(fb.collection(fb.db, "corridas"), fb.where("clienteId", "==", eu.uid), fb.where("status", "in", ["procurando", ...ATIVAS]), fb.limit(10)));
    return s.docs.find((d) => d.data().modalidade === S.mod && ms(d.data().criadoEm) > desde - 60000)?.id || "";
  } catch { return ""; }
}

// =====================================================
// ACOMPANHAR
// =====================================================
let ultimoStatus = "", timerRaio = 0, timerSinal = 0, papel = "", enderecosPedido = null;
function acompanhar(id) {
  anotarVazia("corrida-" + eu.uid, false); // a próxima abertura espera o servidor e vai direto para o pedido
  vista = "acompanhar";
  clearInterval(timerPerto); timerPerto = 0;
  M?.tirarTodosMenos(["eu"]); M?.tirarRota(); M?.tirarRadar();
  try { history.replaceState(history.state, "", `entregas.html?id=${encodeURIComponent(id)}`); } catch {}
  pararPedido?.();
  ultimoStatus = ""; pinPedido = ""; notaEnt = null; fotoEnt = ""; pararSeguir(); atual = null; enderecosPedido = null;
  painel().replaceChildren(h("p", "ent-sub", "Carregando o pedido..."));
  pararPedido = ouvirSempre(fb, fb.doc(fb.db, "corridas", id), (snap) => {
    if (!snap.exists()) { painel().replaceChildren(h("p", "ent-vazio", "Pedido não encontrado."), botao("Fazer um pedido", "ent-btn", () => novoPedido())); return; }
    const antes = atual;
    atual = comEnderecos({ id: snap.id, ...snap.data() }, enderecosPedido);
    papel = atual.clienteId === eu.uid ? "cliente" : atual.destinatarioId === eu.uid ? "destinatario" : atual.entregadorId === eu.uid ? "entregador" : atual.pagadorId === eu.uid ? "pagador" : "outro";
    if (papel === "entregador") { irPara("entregador.html"); return; }
    // Endereço exato (privado/rota): quem pediu, quem recebe e quem paga.
    if (!enderecosPedido && ["cliente", "destinatario", "pagador"].includes(papel)) lerEnderecos(fb, id).then((r) => { if (!r || atual?.id !== id) return; enderecosPedido = r; atual = comEnderecos(atual, r); if (M) M._enquadrado = false; desenharPedido(); });
    if (!pinPedido && (papel === "cliente" || papel === "destinatario")) fb.getDoc(fb.doc(fb.db, "corridas", id, "privado", "pin")).then((p) => { if (!p.data()?.pin || atual?.id !== id || pinPedido) return; pinPedido = p.data().pin; desenharPedido(); }).catch(() => {});
    if (atual.entregadorId && atual.entregadorId !== antes?.entregadorId) lerQuemLeva(atual.entregadorId);
    if (ultimoStatus && ultimoStatus !== atual.status) {
      avisarSom("status");
      // Quem ia levar desistiu: some o carrinho dele e a tela volta a procurar.
      const desistiu = atual.status === "procurando";
      if (desistiu) { pararSeguir(); M?.tirar("leva"); notaEnt = null; fotoEnt = ""; if (M) M._enquadrado = false; }
      toast(desistiu ? `${(antes?.entregador?.nome || "Quem ia levar").split(" ")[0]} não pode mais levar. Procurando outra pessoa.` : textoStatus(atual));
    }
    ultimoStatus = atual.status;
    // Só a posição mudou: anda o carrinho sem redesenhar a tela (redesenhar a cada 4 s comia os toques).
    const semPos = ({ pos, atualizadoEm, ...r }) => JSON.stringify(r);
    if (antes && ATIVAS.includes(atual.status) && $("entEta") && semPos(antes) === semPos(atual)) { moverLeva(); return; }
    desenharPedido();
  }, (e) => { if (atual && e?.code !== "permission-denied") return; painel().replaceChildren(h("p", "ent-vazio", e?.code === "permission-denied" ? "Você não tem acesso a este pedido." : "Sem conexão. Tentando de novo...")); });
  clearInterval(timerRaio);
  timerRaio = setInterval(() => { if (atual?.status === "procurando") { crescerRaio(); desenharPedido(); } }, 15000);
  clearInterval(timerSinal); timerSinal = setInterval(() => { if (ATIVAS.includes(atual?.status)) { pintarSinal(); atualizarEta(); } }, 5000);
}
async function lerQuemLeva(uid) {
  try {
    const [n, p] = await Promise.all([fb.getDoc(fb.doc(fb.db, "entregadores_notas", uid)).catch(() => null), fb.getDoc(fb.doc(fb.db, "perfis_publicos", uid)).catch(() => null)]);
    notaEnt = n?.exists() ? n.data() : null;
    fotoEnt = p?.exists() ? p.data().fotoPerfil || "" : "";
    if (atual?.entregadorId === uid) desenharPedido();
  } catch {}
}
// Ninguém aceitou: o raio cresce sozinho (5 → 10 → 20 → 40 km).
async function crescerRaio() {
  if (papel !== "cliente" || !atual || atual.status !== "procurando" || atual.paraId) return;
  const seg = (agoraCerta() - procuraDesde(atual)) / 1000;
  const alvo = seg > 240 ? 40 : seg > 150 ? 20 : seg > 60 ? 10 : 5;
  if (alvo > (atual.raioKm || 5)) { try { await acaoCorrida("raio", { id: atual.id, raioKm: alvo }); } catch {} }
}

function desenharPedido() {
  if (vista !== "acompanhar" || !atual) return;
  const c = atual;
  M?.marcar("origem", "origem", c.origem);
  M?.marcar("destino", "destino", c.destino);
  if (c.status === "procurando") return expirada(c) ? telaExpirada() : telaProcurando();
  if (ATIVAS.includes(c.status)) return telaAndamento();
  if (c.status === "concluida") return telaConcluida();
  return telaCancelada();
}

function resumoPedido(c) {
  const r = h("div", "ent-resumo");
  r.appendChild(trajeto(c.origem, c.destino));
  const l = h("div", "lin");
  l.append(h("span", null, [c.pacote?.oque, c.pacote && TAMANHOS[c.pacote.tamanho]?.nome, MODALIDADES[c.modalidade]?.nome, textoKm(c.km || 0)].filter(Boolean).join(" · ")),
    h("b", null, `${reais(c.valor)} · ${PAGA[c.pagamento] || "Cartão"}`));
  r.appendChild(l);
  if (c.pagamento === "presente") r.appendChild(h("span", null, "É um presente: paga quem deu."));
  return r;
}

function telaProcurando() {
  const c = atual, p = painel();
  topo(textoStatus(c), "", true);
  M?.tirarRota();
  M?.radar(c.origem, c.paraId ? 0.4 : (c.raioKm || 5));
  if (!M?._enquadrado) { M?.enquadrar([c.origem, c.destino], { baixo: innerWidth >= 900 ? 0 : 360 }); if (M) M._enquadrado = true; }
  if (vista === "acompanhar" && !timerPerto) vigiarPertoProcurando();
  const seg = Math.max(0, Math.floor((agoraCerta() - procuraDesde(c)) / 1000));
  const box = h("div", "ent-busca");
  const radar = h("div", "radar"); radar.appendChild(veicIcone(c.veiculo));
  box.append(radar, h("h2", null, c.paraId ? "Chamando seu entregador" : textoStatus(c)));
  box.appendChild(h("p", null, c.paraId ? "Só quem você escolheu recebe este pedido." : `Até ${c.raioKm || 5} km${seg < 60 ? "" : ` · há ${Math.floor(seg / 60)} min`}`));
  const frag = document.createDocumentFragment();
  frag.appendChild(box);
  if (papel === "cliente") {
    if (seg > 75 && !c.paraId && !c.presenteId) box.appendChild(h("p", "dica", "Está demorando? Uma oferta maior costuma ajudar."));
    const ac = h("div", "ent-mais");
    // No presente o valor não muda (quem paga é outra pessoa); no máximo, não há o que aumentar.
    for (const add of c.presenteId || c.valor >= VALOR_MAX ? [] : [2, 5]) {
      const b = h("button", null, `+ ${reais(add)}`); b.type = "button"; b.dataset.mais = String(add); b.setAttribute("aria-label", `Aumentar a oferta para ${reais(c.valor + add)}`);
      b.addEventListener("click", async () => {
        if (ac.dataset.indo) return; ac.dataset.indo = "1";
        try { await acaoCorrida("oferta", { id: c.id, valor: Math.min(VALOR_MAX, c.valor + add) }); toast("Oferta aumentada"); }
        catch (e) { toast("Não foi possível: " + e.message); }
        delete ac.dataset.indo;
      });
      ac.appendChild(b);
    }
    if (ac.childElementCount) frag.appendChild(ac);
  }
  if (papel === "destinatario") frag.appendChild(h("p", "ent-sub", `${c.clienteNome || "Alguém"} está enviando algo para você.`));
  frag.appendChild(resumoPedido(c));
  if (papel === "cliente") frag.appendChild(grupo(linha("Cancelar pedido", "", () => cancelar(), { perigo: true })));
  p.replaceChildren(frag);
}
function vigiarPertoProcurando() {
  clearInterval(timerPerto);
  const ler = async () => {
    if (atual?.status !== "procurando") { M?.nomes().filter((n) => n.startsWith("livre_")).forEach((n) => M.tirar(n)); return; }
    try {
      const s = await fb.getDocs(fb.query(fb.collection(fb.db, "entregadores_online"), fb.where("geo4", "in", vizinhos(atual.origem.lat, atual.origem.lng, 4)), fb.limit(80)));
      const limite = agoraCerta() - 3 * 60000;
      S.perto = s.docs.map((d) => d.data()).filter((x) => x.uid !== eu.uid && !x.ocupado && ms(x.em) > limite && x.veiculo === atual.veiculo && (!atual.paraId || x.uid === atual.paraId));
      desenharPerto();
    } catch {}
  };
  ler(); timerPerto = setInterval(ler, 30000);
}

function telaExpirada() {
  const c = atual, p = painel();
  topo("Ninguém aceitou", "", false);
  M?.tirarRadar();
  const box = h("div", "ent-fim");
  const i = h("div", "ok"); i.classList.add("neutro"); i.appendChild(ic("relogio"));
  box.append(i, h("h2", null, "Ninguém aceitou a tempo"), h("p", "ent-sub", c.presenteId ? "Tente de novo ou chame alguém que você conhece." : "Tente de novo com uma oferta maior ou chame alguém que você conhece."));
  const frag = document.createDocumentFragment();
  frag.append(box, resumoPedido(c));
  if (papel === "cliente") {
    frag.appendChild(botao("Pedir de novo", "ent-btn", async () => { await cancelarSilencioso("Ninguém aceitou a tempo"); pedirDeNovo(c, true); }));
    frag.appendChild(botao("Fechar pedido", "ent-texto", async () => { await cancelarSilencioso("Ninguém aceitou a tempo"); novoPedido(); }));
  }
  p.replaceChildren(frag);
}
async function cancelarSilencioso(motivo) {
  try { await acaoCorrida("cancelar", { id: atual.id, motivo }); } catch {}
}

// Andamento: o carrinho (ou a encomenda) anda no mapa com o GPS de quem leva.
function telaAndamento() {
  const c = atual, p = painel();
  clearInterval(timerPerto); timerPerto = 0;
  M?.tirarRadar(); M?.nomes().filter((n) => n.startsWith("livre_")).forEach((n) => M.tirar(n));
  const e = c.entregador || {};
  const corrida = c.servico === "corrida";
  moverLeva();
  topo(textoStatus(c), "", true);
  const frag = document.createDocumentFragment();
  const eta = h("div", "ent-eta");
  eta.append(h("h2", null, textoStatus(c)));
  const forte = h("strong"); forte.id = "entEta"; eta.appendChild(forte);
  frag.appendChild(eta);
  const sub = h("p", "ent-sub"); sub.id = "entEtaSub"; frag.appendChild(sub);
  frag.appendChild(barraEtapas(NOMES_ETAPA[corrida ? "corrida" : "entrega"], passo(c.status)));
  // Quem leva
  const mot = h("div", "ent-motorista");
  const av = h("div", "avatar"); avatar(av, fotoEnt, e.nome);
  const tx = h("div");
  tx.append(h("b", null, e.nome || "Entregador"));
  const nota = notaEnt?.n ? `★ ${(notaEnt.soma / notaEnt.n).toFixed(1).replace(".", ",")} (${notaEnt.n})` : "Novo por aqui";
  const sm = h("small"); sm.append(h("span", notaEnt?.n ? "ent-estrela" : null, nota)); tx.appendChild(sm);
  tx.appendChild(h("small", null, [e.modelo || VEICULOS[e.veiculo]?.nome, e.cor?.toLowerCase()].filter(Boolean).join(" · ")));
  mot.append(av, tx);
  if (e.placa) mot.appendChild(h("span", "ent-placa", formatarPlaca(e.placa)));
  frag.appendChild(mot);
  // PIN
  if (pinPedido && ((corrida && c.status !== "em_rota") || (!corrida))) {
    const pin = h("div", "ent-pin");
    const t = h("div");
    t.append(h("b", null, corrida ? "PIN para embarcar" : "PIN da entrega"),
      h("small", null, corrida ? "Confira a placa e diga ao entrar." : papel === "destinatario" ? "Diga ao entregador quando receber." : "Quem recebe diz ao entregador."));
    const n = h("strong", null, pinPedido); n.id = "entPin";
    pin.append(t, n);
    frag.appendChild(pin);
    if (!corrida && papel === "cliente" && !c.destinatarioId) {
      const b = botao("Enviar", "ent-mini", async () => {
        const t2 = `Sua encomenda (${c.pacote?.oque || "pedido"}) está a caminho pelo Help Floripa. Quando o entregador ${e.nome ? "(" + e.nome.split(" ")[0] + ") " : ""}chegar, passe este código: ${pinPedido}`;
        try { if (navigator.share) { await navigator.share({ text: t2 }); return; } } catch { return; }
        navigator.clipboard?.writeText(t2).then(() => toast("Mensagem copiada"), () => toast(t2));
      });
      b.setAttribute("aria-label", "Enviar o PIN para quem recebe");
      pin.appendChild(b);
    }
  }
  const gps = h("div", "ent-gps"); gps.id = "entGps"; gps.hidden = true; frag.appendChild(gps);
  // Ações
  const ac = h("div", "ent-acoes");
  const acao = (icone, nome, fn, cls = "") => { const b = h("button", "ent-acao " + cls); b.type = "button"; b.append(["telefone", "escudo"].includes(icone) ? icExtra(icone) : ic(icone), document.createTextNode(nome)); b.addEventListener("click", fn); ac.appendChild(b); return b; };
  acao("chat", "Mensagem", () => abrirConversa(c.entregadorId, c.id));
  acao("telefone", "Ligar", () => ligarPara(c.entregadorId, e.nome, c.id));
  acao("escudo", "Segurança", () => abrirSeguranca(c));
  frag.appendChild(ac);
  frag.appendChild(resumoPedido(c));
  if (papel === "cliente" && c.status !== "em_rota") frag.appendChild(grupo(linha("Cancelar pedido", "", () => cancelar(), { perigo: true })));
  p.replaceChildren(frag);
  atualizarEta(); pintarSinal();
  // Só agora o painel tem a altura certa: o mapa reenquadra para quem leva não ficar atrás dele (e confere depois da animação).
  enquadrarLeva(); setTimeout(enquadrarLeva, 700);
}
// Quem leva no mapa: o marcador anda pela rota até a coleta (antes de coletar) ou até a entrega (depois).
function pararSeguir() { seguidor?.parar(); seguidor = null; posDe = ""; recebidaEm = 0; seguindo = ""; distEnq = 0; }
const proximoAlvo = (c) => (c.status === "em_rota" ? c.destino : c.origem);
function moverLeva() {
  const c = atual; if (!c) return;
  if (!c.pos) {
    if (M && seguindo !== "esperando") { M.desenharRota([[c.origem.lat, c.origem.lng], [c.destino.lat, c.destino.lng]], { reta: true }); seguindo = "esperando"; }
    pintarSinal(); return;
  }
  const rotulo = c.status === "em_rota" && c.servico !== "corrida" ? "Encomenda" : "";
  if (M && (!M.posicao("leva") || M._rotulo !== rotulo)) { const onde = M.posicao("leva") || c.pos; M.tirar("leva"); M.marcar("leva", "veiculo", onde, { veiculo: c.veiculo, rumo: c.pos.rumo || 0, rotulo }); M._rotulo = rotulo; }
  const quando = ms(c.pos.em), nova = `${c.pos.lat},${c.pos.lng},${quando}`;
  if (nova !== posDe) { recebidaEm = posDe ? Date.now() : Math.min(Date.now(), quando ? quando - (agoraCerta() - Date.now()) : Date.now()); posDe = nova; }
  seguidor ||= acompanharNaRota({ mapa: M, nome: "leva", ritmo: 4500, buscar: (de, para) => buscarRota(de, para, atual?.veiculo), aoMudar: () => atualizarEta(), aoRota: () => enquadrarLeva() });
  seguidor.andar(c.pos, proximoAlvo(c), c.status === "em_rota" ? "entrega" : "coleta");
  enquadrarLeva(); pintarSinal();
}
// A câmera mostra quem leva e o próximo ponto; aproxima conforme chega. Se a pessoa mexeu no mapa, não puxa de volta.
function enquadrarLeva() {
  const c = atual; if (!M || !c?.pos || vista !== "acompanhar" || !ATIVAS.includes(c.status)) return;
  const alvo = proximoAlvo(c), baixo = innerWidth >= 900 ? 0 : painel().offsetHeight, d = distanciaKm(c.pos, alvo), etapa = c.status === "em_rota" ? "entrega" : "coleta";
  const aqui = M.posicao("leva") || c.pos;
  if (seguindo === etapa && (M.solto || (M.aVista([aqui, alvo], { baixo }) && d > distEnq * .5))) return;
  if (seguindo !== etapa) M.prender();
  seguindo = etapa; distEnq = d; M.enquadrar([aqui, c.pos, alvo], { baixo });
}
// Sem posição nova: diz há quanto tempo em vez de fingir que está ao vivo.
function pintarSinal() {
  const el = $("entGps"), c = atual; if (!el || !c) return;
  const seg = c.pos ? Math.round((Date.now() - recebidaEm) / 1000) : 0, nome = (c.entregador?.nome || "quem leva").split(" ")[0];
  const t = navigator.onLine === false ? "Você está sem internet: a posição pode estar atrasada." : !c.pos ? "Esperando a localização de quem leva..." : seg > 45 ? `Sem sinal do GPS de ${nome} há ${seg < 90 ? `${seg} s` : `${Math.round(seg / 60)} min`}: mostra o último lugar.` : "";
  if (el.textContent !== t) el.textContent = t; el.hidden = !t;
}
function atualizarEta() {
  const c = atual; if (!c || !ATIVAS.includes(c.status)) return;
  const forte = $("entEta"), sub = $("entEtaSub"); if (!forte) return;
  const por = (a, b) => { if (forte.textContent !== a) forte.textContent = a; if (sub.textContent !== b) sub.textContent = b; };
  if (c.status === "chegou") return por("Chegou", c.servico === "corrida" ? "Seu motorista está no local de partida." : "O entregador está no local da coleta.");
  if (!c.pos) return por("", "");
  const e = seguidor?.estado(), min = e?.real ? e.min : minutosAte(kmPelaRua(c.pos, proximoAlvo(c)), c.veiculo);
  if (e?.real && e.falta < 80) return por("Chegando", c.status === "em_rota" ? (c.servico === "corrida" ? "Está no destino." : "Está no local da entrega.") : "Está quase aí.");
  const m = Math.max(1, Math.round(min)), chegada = new Date(Date.now() + m * 60000).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  por(`${m} min`, c.status === "em_rota" ? `${c.servico === "corrida" ? "Chegada ao destino" : "Entrega prevista"} às ${chegada}` : `${c.servico === "corrida" ? "Chega para te buscar" : "Chega na coleta"} às ${chegada}`);
}

function telaConcluida() {
  const c = atual, p = painel();
  topo(textoStatus(c), "", false);
  pararSeguir(); M?.tirarRota();
  if (c.pos) { M?.tirar("leva"); if (c.servico !== "corrida") M?.marcar("leva", "pacote", c.destino); }
  const e = c.entregador || {};
  const box = h("div", "ent-fim");
  const i = h("div", "ok"); i.appendChild(ic("check")); box.appendChild(i);
  box.appendChild(h("h2", null, c.servico === "corrida" ? "Você chegou!" : papel === "destinatario" ? "Encomenda entregue" : "Entregue!"));
  const dur = ms(c.concluidaEm) && ms(c.aceitaEm) ? Math.round((ms(c.concluidaEm) - ms(c.aceitaEm)) / 60000) : 0;
  box.appendChild(h("p", "ent-sub", `${hora(c.concluidaEm)}${dur ? ` · levou ${textoMin(dur)}` : ""} · ${reais(c.valor)} · ${PAGA[c.pagamento] || ""}`));
  const frag = document.createDocumentFragment();
  frag.appendChild(box);
  if (papel === "cliente" && !c.avaliacao) frag.appendChild(blocoAvaliar(c));
  else if (c.avaliacao) frag.appendChild(h("p", "ent-sub", `Sua avaliação: ${c.avaliacao.nota} de 5 estrelas`));
  if (papel === "pagador") frag.appendChild(h("p", "ent-sub", `Você deu esta ${c.servico} de presente: pague ${reais(c.valor)} direto para ${(e.nome || "quem levou").split(" ")[0]}.`));
  if (papel === "cliente" && c.entregadorId) {
    const fav = (dados.entregadoresFavoritos || []).includes(c.entregadorId);
    const q = (e.nome || "").split(" ")[0] || "entregador";
    const b = linha(fav ? `${q} está nos seus favoritos` : `Salvar ${q} nos favoritos`, "", fav ? null : async () => {
      try {
        await fb.setDoc(fb.doc(fb.db, "usuarios", eu.uid), { entregadoresFavoritos: fb.arrayUnion(c.entregadorId) }, { merge: true });
        dados.entregadoresFavoritos = [...(dados.entregadoresFavoritos || []), c.entregadorId];
        toast("Salvo: da próxima vez você chama direto");
        telaConcluida();
      } catch (er) { toast("Não foi possível salvar: " + erroAmigavel(er)); }
    }, { icone: "estrela" });
    frag.append(resumoPedido(c), grupo(linha(`Dar uma gorjeta para ${q}`, "", () => irPara(`presentes.html?gorjeta=${encodeURIComponent(c.id)}`), { icone: "presente" }), b));
  } else frag.appendChild(resumoPedido(c));
  if (papel === "cliente") {
    frag.appendChild(botao("Pedir de novo", "ent-btn", () => pedirDeNovo(c)));
    frag.appendChild(botao("Novo pedido", "ent-texto", () => novoPedido()));
  }
  p.replaceChildren(frag);
}
let avalia = { id: "" };
function blocoAvaliar(c) {
  // A tela se redesenha quando chega o nome ou a foto: o que já foi marcado fica.
  if (avalia.id !== c.id) avalia = { id: c.id, nota: 0, elogios: new Set(), texto: "" };
  const a = avalia, box = h("div", "ent-avaliar");
  box.appendChild(h("b", null, `Como foi com ${(c.entregador?.nome || "quem levou").split(" ")[0]}?`));
  const est = h("div", "ent-estrelas"), resto = h("div"); resto.hidden = !a.nota;
  const pintarEst = () => est.querySelectorAll("button").forEach((x, k) => x.classList.toggle("on", k < a.nota));
  for (let i = 1; i <= 5; i++) {
    const b = h("button"); b.type = "button"; b.setAttribute("aria-label", `${i} estrela${i > 1 ? "s" : ""}`); b.dataset.nota = String(i);
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z"/></svg>';
    b.addEventListener("click", () => { a.nota = i; pintarEst(); resto.hidden = false; });
    est.appendChild(b);
  }
  pintarEst();
  const chips = h("div", "ent-chips");
  ELOGIOS[c.servico === "corrida" ? "corrida" : "entrega"].forEach((t) => {
    const b = h("button", "ent-chip", t); b.type = "button"; b.setAttribute("aria-pressed", String(a.elogios.has(t)));
    b.addEventListener("click", () => { if (a.elogios.has(t)) a.elogios.delete(t); else a.elogios.add(t); b.setAttribute("aria-pressed", String(a.elogios.has(t))); });
    chips.appendChild(b);
  });
  const enviar = botao("Enviar avaliação", "ent-btn", async () => {
    if (!a.nota) return;
    enviar.disabled = true; enviar.textContent = "Enviando...";
    try {
      await acaoCorrida("avaliar", { id: c.id, nota: a.nota, elogios: [...a.elogios].slice(0, 5), texto: a.texto.trim().slice(0, 300) });
      toast("Obrigado pela avaliação!");
    } catch (e) { enviar.disabled = false; enviar.textContent = "Enviar avaliação"; toast("Não foi possível enviar: " + e.message); }
  });
  resto.append(chips, campo("Comentário (opcional)", "textarea", a.texto, (v) => (a.texto = v), 300), enviar);
  box.append(est, resto);
  return box;
}
function telaCancelada() {
  const c = atual, p = painel();
  topo("Pedido cancelado", "", false);
  pararSeguir(); M?.tirarRota(); M?.tirarRadar(); M?.tirar("leva");
  const box = h("div", "ent-fim");
  const i = h("div", "ok"); i.classList.add("neutro"); i.appendChild(ic("fechar"));
  box.append(i, h("h2", null, "Pedido cancelado"), h("p", "ent-sub", `${c.canceladaPor === "entregador" ? "Cancelado por quem ia levar" : "Cancelado"}${c.motivo ? ": " + c.motivo : ""}.`));
  const frag = document.createDocumentFragment();
  frag.append(box, resumoPedido(c));
  if (papel === "cliente") frag.append(botao("Pedir de novo", "ent-btn", () => pedirDeNovo(c)), botao("Novo pedido", "ent-texto", () => novoPedido()));
  p.replaceChildren(frag);
}

function cancelar() {
  const c = atual;
  const { corpo, fechar } = abrirTela("Cancelar pedido");
  corpo.appendChild(h("p", "ent-sub", c.status === "chegou" ? `${(c.entregador?.nome || "Quem leva").split(" ")[0]} já chegou. Se cancelar, avise pelo chat.` : "Por que você quer cancelar?"));
  let motivo = "";
  const chips = h("div", "ent-escolhas");
  MOTIVOS_CANCELAR.forEach((m) => {
    const b = h("button", "ent-escolha", m); b.type = "button"; b.setAttribute("aria-pressed", "false");
    b.addEventListener("click", () => { motivo = m; chips.querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); ok.disabled = false; });
    chips.appendChild(b);
  });
  corpo.appendChild(chips);
  const ok = botao("Cancelar o pedido", "ent-btn perigo", async () => {
    ok.disabled = true;
    try {
      await acaoCorrida("cancelar", { id: c.id, motivo });
      fechar();
    } catch (e) { ok.disabled = false; toast("Não foi possível cancelar: " + e.message); }
  });
  ok.disabled = true;
  corpo.append(ok);
}
function abrirSeguranca(c) {
  const { corpo } = abrirTela("Segurança");
  const e = c.entregador || {};
  const txt = `${c.servico === "corrida" ? "Estou numa corrida" : "Tenho uma entrega"} pelo Help Floripa com ${e.nome || "?"}${e.placa ? ` (placa ${formatarPlaca(e.placa)}, ${[e.modelo, e.cor].filter(Boolean).join(" ")})` : ""}, de ${c.origem?.nome || "?"} para ${c.destino?.nome || "?"}.`;
  corpo.appendChild(h("p", "ent-sub", "Confira o nome, a foto e a placa antes de entrar ou entregar algo."));
  const item = (icone, titulo, sub, fn) => { const b = h("button", "ent-res"); b.type = "button"; const i = h("span", "ic"); i.appendChild(ic(icone)); const t = h("span"); t.append(h("b", null, titulo)); if (sub) t.append(h("small", null, sub)); b.append(i, t); b.addEventListener("click", fn); corpo.appendChild(b); };
  item("compartilhar", "Compartilhar com alguém", "Quem está levando, a placa e o trajeto", async () => {
    try { if (navigator.share) { await navigator.share({ text: txt }); return; } } catch { return; }
    navigator.clipboard?.writeText(txt).then(() => toast("Copiado"), () => toast(txt));
  });
  item("alerta", "Ligar para a polícia (190)", "", () => { location.href = "tel:190"; });
  item("ajuda", "Central de Segurança", "", () => irPara("seguranca.html"));
}
async function abrirConversa(uid, corridaId = "") {
  if (!uid) return;
  try {
    const id = await garantirConversa(fb, eu.uid, uid, corridaId, true);
    const m = await import("./chat-gaveta.js?v=6");
    m.abrirChat(`mensagens.html?conversa=${encodeURIComponent(id)}`);
  } catch (e) { toast("Não foi possível abrir a conversa: " + erroAmigavel(e)); }
}
async function ligarPara(uid, nome, corridaId = "") {
  if (!uid) return;
  try {
    const conv = await garantirConversa(fb, eu.uid, uid, corridaId);
    ligar({ para: uid, nome: nome || "", foto: fotoEnt || "", conv, tipo: "audio" }).then((r) => { if (r.status === "erro") toast(r.erro); });
  } catch (e) { toast("Não foi possível ligar: " + erroAmigavel(e)); }
}

async function pedirDeNovo(c0, aumentar = false) {
  // Pedir de novo com o endereço exato (o documento só guarda a região).
  const [r, ct] = await Promise.all([c0._exato ? null : lerEnderecos(fb, c0.id, 2), fb.getDoc(fb.doc(fb.db, "corridas", c0.id, "privado", "contato")).then((x) => x.data(), () => null)]);
  const c = r ? comEnderecos(c0, r) : c0;
  if (!c._exato) { toast("Não deu para ler o endereço agora. Tente de novo."); return; }
  if (ct) S.contato = { nome: ct.nome || "", telefone: ct.telefone || "", obs: ct.obs || "" };
  // Era um presente: se ele voltou a valer, usa de novo; se não, paga direto.
  S.presente = null;
  if (c.presenteId) try { const p = await fb.getDoc(fb.doc(fb.db, "presentes", c.presenteId)); if (p.data()?.status === "aceito" && p.data().para === eu.uid) S.presente = { id: p.id, ...p.data() }; } catch {}
  S.dest = null;
  if (c.destinatarioId) try { const p = await fb.getDoc(fb.doc(fb.db, "perfis_publicos", c.destinatarioId)); if (p.exists()) S.dest = { uid: c.destinatarioId, nome: p.data().nome || "", foto: p.data().fotoPerfil || "" }; } catch {}
  pararPedido?.(); pararPedido = null; clearInterval(timerRaio);
  S.servico = c.servico; S.mod = c.modalidade;
  S.origem = { ...c.origem }; S.destino = { ...c.destino };
  S.valor = aumentar ? Math.min(valorTeto(), Math.round(c.valor * 1.15 * 2) / 2) : c.valor; S.valorMexido = true;
  S.pagamento = S.presente ? "presente" : PAGAMENTOS[c.pagamento] ? c.pagamento : "pix";
  if (c.pacote) { S.tamanho = c.pacote.tamanho; S.oque = c.pacote.oque; }
  S.para = null; S.rota = null; atual = null;
  M?.tirar("leva"); if (M) { M._enquadrado = false; pararSeguir(); }
  try { history.replaceState(history.state, "", "entregas.html"); } catch {}
  mostrarPedir();
}
function novoPedido() {
  pararPedido?.(); pararPedido = null; clearInterval(timerRaio);
  S.destino = null; S.rota = null; S.oque = ""; S.valorMexido = false; S.para = null; atual = null;
  S.presente = null; S.dest = null; S.contato = { nome: "", telefone: "", obs: "" }; if (S.pagamento === "presente") S.pagamento = "pix"; // nada do pedido anterior vaza para o novo
  if (S.minha) S.origem = null; // origemPelaMinha põe o lugar de agora, com o nome da rua
  M?.tirar("leva"); if (M) { M._enquadrado = false; pararSeguir(); }
  try { history.replaceState(history.state, "", "entregas.html"); } catch {}
  mostrarPedir();
}

// ---------- histórico ----------
async function abrirHistorico() {
  const { corpo, fechar } = abrirTela("Seus pedidos");
  corpo.appendChild(h("p", "ent-vazio", "Carregando..."));
  let falhou = false;
  const ler = async (campoUid) => {
    const col = fb.collection(fb.db, "corridas");
    try { const s = await fb.getDocs(fb.query(col, fb.where(campoUid, "==", eu.uid), fb.orderBy("criadoEm", "desc"), fb.limit(30))); if (semResposta(s)) falhou = true; return s.docs; }
    catch { try { return (await fb.getDocs(fb.query(col, fb.where(campoUid, "==", eu.uid), fb.limit(60)))).docs; } catch { return []; } }
  };
  const [meus, paraMim] = await Promise.all([ler("clienteId"), ler("destinatarioId")]);
  const lista = [...meus, ...paraMim].map((d) => ({ id: d.id, ...d.data() }))
    .filter((c, i, a) => a.findIndex((x) => x.id === c.id) === i)
    .sort((a, b) => ms(b.criadoEm) - ms(a.criadoEm));
  corpo.replaceChildren();
  if (vista !== "pedir") corpo.appendChild(grupo(linha("Novo pedido", "", () => { fechar(); novoPedido(); }, { icone: "mais" })));
  if (!lista.length && falhou) { corpo.appendChild(vazioRede("Sem conexão: não deu para carregar os seus pedidos.", () => { fechar(); abrirHistorico(); })); return; }
  if (!lista.length) { corpo.appendChild(h("p", "ent-vazio", "Você ainda não fez entregas nem corridas.")); return; }
  const l = h("div", "ent-hist");
  lista.forEach((c) => l.appendChild(itemPedido(c, () => { fechar(); acompanhar(c.id); }, c.destinatarioId === eu.uid ? "para você" : "")));
  corpo.appendChild(l);
}
