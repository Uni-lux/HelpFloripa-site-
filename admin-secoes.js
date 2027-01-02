// =====================================================
// Painel do administrador — seções
// =====================================================
import { valorBR } from "./valor-br.js?v=1"; // vírgula ou ponto nos centavos
import { confirmarHF } from "./confirmar.js?v=33";
import { cartaoComunicado } from "./comunicados.js?v=3";
import { linha, linhaComparada, barras, cartao, destaque, num, baixarCSV } from "./graficos.js?v=10";
import { baixarDocumento, conferirDocumento } from "./admin-documentos.js?v=4";
import { buscarPessoas } from "./pessoas.js?v=12";
import { montarChat, postarNaConversa, idPar } from "./admin-chat.js?v=121";
import { CANAIS, canalDaFila, STATUS } from "./equipe-canais.js?v=3";
import { verConteudoDenuncia } from "./admin-denuncia.js?v=73";
import { prepararAnexo, blocoAnexo, previaAnexo, aceitos } from "./anexos-suporte.js?v=3";
import { FILAS, filaDe, PRIORIDADES as PRIO_SUP, prioridadeChamado, situacaoPrazo, ordemFila } from "./suporte-fila.js?v=2";
import { resolverCidade, textoCidade, NOME_UF } from "./endereco.js?v=1";
import { PLANOS, ORDEM_PLANOS, DIAS_BONUS, nivelPlano, nomePlano, diasRestantes, creditoDias, descontoDe, valorPeriodo, nomeDocRenda, TIPOS_NEG as TIPOS_NEG_PL, NOMES_PERFIL, TIPOS_PERFIL, perfisDoPlano, mostraSelo, BAIXA_RENDA, precoBaixaRenda } from "./planos.js?v=74";
import {
  C, D, h, ms, DIA, agora, data, dataHora, relativo, idade, nomeCidade, avatar, pessoaCel, selo, toast, modal, estado, ativoHa,
  TIPOS_NEG, MOTIVOS_DEN, MOTIVOS_QX, registrar, enviarAviso, fluxoAviso, fluxoSancao, tirarSancao, definirSelo, abrirFicha,
  PAPEIS, DESC_PAPEIS, pode, semPermissao, nomeEquipe, vendoAgora, marcarItem, seloResp, confirmarItem, controlesResp, espera,
  PRIORIDADES, editarTarefa, moverTarefa, negociosDe, carregarPessoas, guardarPessoas, abrirConversaSuporte, banirPrograma, seloEmail,
  esconderItem, mostrarItem, fnMod, limparContasApagadas, paginar, lerNotas, opcoes as abrirMenu, dobra, botaoMais
} from "./admin-base.js?v=72";
import { percorrer as lerTudo, lerResumo, lerCidadesNovas, atualizarResumo, definirLocal, periodo, serieDe, somaDias } from "./admin-resumo.js?v=4";
import { TOLERANCIA_DIAS } from "./planos-base.js?v=18";
import { novaReceita } from "./resumo-base.js?v=1";
import { planilhaUsuarios, planilhaNegocios, planilhaDenuncias, planilhaReclamacoes } from "./admin-exportar.js?v=5";
import { completarGuardados } from "./guardar.js?v=1";
import { chamarFuncao } from "./funcoes.js?v=9";

// Sem explicação embaixo do título: o que a tela faz se vê nela (o resto está na Ajuda da equipe).
// Lista já lida: só uma página de cartões na tela (15). Volta na mesma página quando a lista é redesenhada.
const paginaDe = new WeakMap();
const quemFalta = (l) => [...new Set(l.flatMap((x) => [x.uid, x.alvoId, x.autorId, x.p?.uid]))].filter((u) => typeof u === "string" && /^[A-Za-z0-9]{20,40}$/.test(u) && !D.pessoas.has(u));
function emPaginas(lista, l, item, vazio, por = 15) {
  const antes = paginaDe.get(lista) || 0, corpo = h("div", "ad-lista");
  // Quem aparece nesta página e ainda não foi lido: busca e desenha de novo com o nome e a foto.
  let vez = 0; const pintar = (x) => corpo.replaceChildren(...(x.length ? x.map(item) : [h("div", "ad-vazio", vazio)]));
  const desenhar = (x) => { const minha = ++vez, quem = quemFalta(x); pintar(x); if (quem.length) carregarPessoas(quem).then(() => { if (minha === vez && quem.some((u) => D.pessoas.has(u))) pintar(x); }).catch(() => {}); };
  const pg = paginar({ por, itens: l, desenhar, total: () => l.length });
  lista.replaceChildren(corpo, pg.nav); pg.ir(Math.min(antes, Math.max(0, Math.ceil(l.length / por) - 1)));
  pg.nav.addEventListener("click", () => paginaDe.set(lista, Math.max(0, Math.round((parseInt(pg.nav.querySelector("span").textContent.replace(/\D.*$/, ""), 10) - 1) / por) || 0)));
}
const cab = (titulo, sub, extra) => { const c = h("div", "ad-cab"); const t = h("div"); t.append(h("h1", null, titulo)); if (sub) t.append(h("p", null, sub)); c.appendChild(t); if (extra) c.appendChild(extra); return c; };
const bloco = (titulo, sub) => { const b = h("section", "ad-bloco"); const t = h("div", "ad-bloco-topo"); const tt = h("div"); tt.append(h("h3", null, titulo)); if (sub) tt.append(h("p", null, sub)); t.appendChild(tt); b.appendChild(t); b.topo = t; return b; };
// menu: no celular os filtros viram um botão "Todos ▾" (a folha aperta o filtro de verdade).
function chips(opcoes, atual, aoMudar, menu = "") {
  const w = h("div", "ad-filtros");
  opcoes.forEach(([v, t]) => { const b = h("button", "ad-chip", t); b.type = "button"; b.setAttribute("aria-pressed", String(v === atual)); b.addEventListener("click", () => { w.querySelectorAll(".ad-chip").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); aoMudar(v); }); w.appendChild(b); });
  if (!menu) return w;
  const fora = h("div", "ad-filtro-menu"), bt = h("button", "ad-filtro-bt"); bt.type = "button"; bt.setAttribute("aria-label", menu);
  const pintar = () => { bt.textContent = w.querySelector('.ad-chip[aria-pressed="true"]')?.textContent || opcoes[0][1]; };
  w.addEventListener("click", pintar); bt.addEventListener("click", () => abrirMenu(menu, [...w.children].map((c) => [c.textContent, () => c.click(), { marcado: c.getAttribute("aria-pressed") === "true" }])));
  fora.append(w, bt); pintar(); return fora;
}
const btn = (t, cls, fn) => { const b = h("button", "ad-bt " + (cls || ""), t); b.type = "button"; b.addEventListener("click", async (e) => { e.stopPropagation(); b.disabled = true; try { await fn(b); } catch (err) { console.error(err); toast(err?.hf ? err.message : "Não foi possível: " + (err.code || err.message)); } finally { b.disabled = false; } }); return b; };
// Planos: tudo passa pela função "planos" do servidor (confere o papel, grava o registro e o aviso). Erro com texto do servidor.
const fnPlanos = async (acao, dados) => { try { const r = await chamarFuncao("planos", acao, dados); try { C.contadores(); } catch {} return r; } catch (e) { e.hf = true; throw e; } };
const pessoa = (uid) => D.pessoas.get(uid) || { uid, nome: "" }; // ainda não lida: quem chama usa o nome guardado no item ou o ID
// Contas que existem (as já apagadas só aparecem pelo nome em denúncias e chamados antigos).
const pessoas = () => [...D.pessoas.values()].filter((p) => !p.removido);

// Local de cada conta no padrão novo (estado + cidade do IBGE). Contas antigas com a cidade em
// texto ("Florianópolis", "Florianópolis/SC") são reconhecidas pela mesma conversão do site,
// então aparecem juntas. Calculado uma vez por texto diferente.
const locaisTexto = new Map();
function localDe(p) {
  if (p.uf && p.cidadeIbge) return { uf: p.uf, cidade: p.cidade, cidadeIbge: Number(p.cidadeIbge) };
  const t = String(p.cidade || p.cidadeNome || "").trim();
  if (!t) return null;
  const r = locaisTexto.get(t);
  return r === undefined ? null : r || { uf: "", cidade: nomeCidade(t), cidadeIbge: null };
}
definirLocal(async (p) => {
  const t = String(p.cidade || p.cidadeNome || "").trim();
  if (!(p.uf && p.cidadeIbge) && t && !locaisTexto.has(t)) locaisTexto.set(t, await resolverCidade(t).catch(() => null) || false);
  return localDe(p);
});
const contarPor = (lista, chave) => { const m = new Map(); lista.forEach((x) => { const k = chave(x); if (k == null || k === "") return; m.set(k, (m.get(k) || 0) + 1); }); return [...m.entries()].sort((a, b) => b[1] - a[1]); };
const acumulada = (serie, base) => { let t = base; return serie.map((p) => ({ rotulo: p.rotulo, valor: (t += p.valor) })); };
const noPeriodo = (t, dias, desloc = 0) => { const v = ms(t); return v > agora() - (dias + desloc) * DIA && v <= agora() - desloc * DIA; };

// ---------- período (7 / 30 / 90 / 365 / personalizado): as contas estão em admin-resumo.js ----------
// Linha de botões: 7 / 30 / 90 / 12 meses / Personalizado (abre duas datas).
function seletorPeriodo(atual, aoMudar) {
  const w = h("div", "ad-periodo");
  const opcoes = [[7, "7 dias"], [30, "30 dias"], [90, "90 dias"], [365, "12 meses"], ["custom", "Personalizado"]];
  const ehCustom = atual && typeof atual === "object";
  const chip = (v, t) => { const b = h("button", "ad-chip", t); b.type = "button"; const sel = v === "custom" ? ehCustom : !ehCustom && atual === v; b.setAttribute("aria-pressed", String(sel)); return b; };
  const linhaChips = h("div", "ad-filtros");
  const caixa = h("div", "ad-periodo-datas"); caixa.hidden = !ehCustom;
  const hoje = new Date().toISOString().slice(0, 10);
  const di = h("input"); di.type = "date"; di.max = hoje; di.value = ehCustom ? new Date(atual.de).toISOString().slice(0, 10) : new Date(agora() - 30 * DIA).toISOString().slice(0, 10);
  const df = h("input"); df.type = "date"; df.max = hoje; df.value = ehCustom ? new Date(atual.ate).toISOString().slice(0, 10) : hoje;
  const ap = h("button", "ad-bt pri", "Aplicar"); ap.type = "button";
  caixa.append(rotuloData("De", di), rotuloData("até", df), ap);
  ap.addEventListener("click", () => { if (!di.value || !df.value) return toast("Escolha as duas datas."); const de = new Date(di.value + "T00:00:00").getTime(), ate = new Date(df.value + "T23:59:59").getTime(); if (ate < de) return toast("A data final é antes da inicial."); aoMudar({ de, ate }); });
  opcoes.forEach(([v, t]) => { const b = chip(v, t); b.addEventListener("click", () => { if (v === "custom") { caixa.hidden = !caixa.hidden; linhaChips.querySelectorAll(".ad-chip").forEach((x) => x.setAttribute("aria-pressed", String(x === b && caixa.hidden === false))); } else aoMudar(v); }); linhaChips.appendChild(b); });
  w.append(linhaChips, caixa);
  return w;
}
function rotuloData(txt, input) { const l = h("label", "ad-data"); l.append(h("span", null, txt), input); return l; }

// ======================================================= VISÃO GERAL
// O que ainda não chegou na 1ª visita: linhas cinza no lugar (nunca "0" nem "Tudo em dia" antes da hora).
export function linhasEspera(n) { const e = h("div", "ad-esq-l"); e.setAttribute("role", "status"); e.setAttribute("aria-label", "Carregando"); for (let i = 0; i < n; i++) e.append(h("i", "ad-esq")); return e; }
function numero(o, chegou = !C.espera?.totais) {
  if (chegou && o.valor != null) return destaque(o);
  const c = destaque({ rotulo: o.rotulo, valor: 0, formato: () => (chegou ? "—" : "") }); // "—": o servidor não respondeu
  if (!chegou) c.querySelector("strong").append(h("i", "ad-esq")); return c;
}
export function visao(el) {
  // Totais contados no servidor (o painel não lê todas as contas ao abrir).
  const cp = D.contPessoas, n = (v) => v ?? 0;
  const novos7 = n(cp.novos7), novos7a = n(cp.novos7a), novos30 = n(cp.novos30), novos30a = n(cp.novos30a);
  const kp = h("div", "ad-kpis");
  kp.append(
    numero({ rotulo: "Usuários", valor: cp.total, dica: `${num(n(cp.verificados))} verificados` }),
    numero({ rotulo: "Novos (7 dias)", valor: cp.novos7, antes: novos7a }),
    numero({ rotulo: "Novos (30 dias)", valor: cp.novos30, antes: novos30a }),
    numero({ rotulo: "Ativos hoje", valor: cp.ativos1, dica: "abriram o Help Floripa nas últimas 24 h" }),
    numero({ rotulo: "Ativos (7 dias)", valor: cp.ativos7, dica: `${cp.total ? Math.round((n(cp.ativos7) / cp.total) * 100) : 0}% da base` }),
    numero({ rotulo: "Ativos (30 dias)", valor: cp.ativos30 }),
    numero({ rotulo: "Negócios", valor: D.contNeg.total, dica: `${D.contNeg.anuncios ?? 0} anúncios de imóvel` }),
    numero({ rotulo: "Publicações", valor: D.contagens.diario, dica: `${D.contagens.diario7 ?? 0} nos últimos 7 dias` })
  );
  const hora = new Date().getHours(); const saud = hora < 12 ? "Bom dia" : hora < 18 ? "Boa tarde" : "Boa noite";
  const at = h("section", "ad-bloco ad-espera-bl");
  el.append(cab("Visão geral", `${saud}, ${C.nome.split(" ")[0] || "equipe"}`), at, ...(C.espera?.listas ? [] : [minhaFila()]), kp);

  const g = h("div", "ad-grade");
  // precisa de atenção
  at.append(h("h3", null, "Esperando a equipe"));
  if (C.espera?.listas) at.append(linhasEspera(3));
  const lista = h("div", "ad-atencao");
  const semResp = D.queixas.filter((q) => q.status === "aberta" && !q.resposta && ms(q.abertaEm) < agora() - 7 * DIA).length;
  [[D.denuncias.filter((d) => d.status === "nova").length, "Denúncias novas", "denuncias"],
   [D.suporte.filter((s) => s.status === "aberto").length, "Chamados do suporte", "suporte"],
   [D.reportes.filter((r) => r.status === "novo").length, "Reportes do suporte", "denuncias:reportes"],
   [D.pendVerif.length, "Pedidos de verificação", "verificacoes"],
   [semResp, "Reclamações sem resposta há +7 dias", "reclamacoes"],
   [D.parcerias.filter((p) => p.status === "novo").length, "Propostas de parceria", "parcerias"],
   [D.exclusoes.size, "Exclusões de conta agendadas", "usuarios:exclusao"]
  ].filter(([n]) => n).forEach(([n, t, sec]) => { const b = h("button", "ad-linha"); b.type = "button"; b.append(h("span", null, t), h("b", null, num(n))); b.addEventListener("click", () => C.irPara(sec)); lista.appendChild(b); });
  if (!lista.childElementCount) lista.append(h("p", "ad-nada", "Tudo em dia."));
  if (!C.espera?.listas) at.appendChild(lista);
  if (C.espera?.totais) { el.append(linhasEspera(4)); return; } // gráficos: só com os números
  // crescimento
  const s30 = D.serie30;
  g.appendChild(cartao({ titulo: "Novos usuários por dia", sub: "Últimos 30 dias", cabecalho: ["Dia", "Novos usuários"], linhas: s30.map((p) => [p.rotulo, p.valor]), desenhar: (a) => linha(a, { pontos: s30 }), nomeArquivo: "novos-usuarios-30d" }));
  // negócios por tipo
  const porTipo = Object.entries(TIPOS_NEG).map(([k, rot], i) => ({ rotulo: rot, valor: D.contNeg[k] ?? 0, cor: `var(--viz-${i + 1})` }));
  g.appendChild(cartao({ titulo: "Perfis de negócio por tipo", sub: `${D.contNeg.total ?? 0} no total`, cabecalho: ["Tipo", "Perfis"], linhas: porTipo.map((x) => [x.rotulo, x.valor]), desenhar: (a) => barras(a, { itens: porTipo }), nomeArquivo: "negocios-por-tipo" }));
  // confiança
  const conf = bloco("Confiança da plataforma");
  const mk = h("div", "ad-kpis"); mk.style.marginBottom = "0";
  const tot = D.mediaNeg?.total || 0, soma = D.mediaNeg?.soma || 0;
  mk.append(
    numero({ rotulo: "Nota média dos negócios", valor: tot ? soma / tot : 0, formato: (v) => (v ? v.toFixed(2).replace(".", ",") + "★" : "—"), dica: D.mediaNeg?.amostra ? "amostra de 1.000 negócios" : `${num(tot)} avaliações` }, !C.espera?.listas),
    numero({ rotulo: "Reclamações abertas", valor: D.queixas.filter((q) => q.status === "aberta").length, alerta: semResp > 0, dica: `${semResp} sem resposta no prazo` }, !C.espera?.listas),
    numero({ rotulo: "Contas suspensas/banidas", valor: [...D.sancoes.values()].filter((s) => s.tipo === "banimento" || ms(s.ate) > agora()).length }, !C.espera?.listas)
  );
  conf.appendChild(mk); g.appendChild(conf);
  el.appendChild(g);
  if (pode("moderar")) el.appendChild(dobra("App Check: aparelhos sem a prova do Help Floripa", blocoAppCheck));
}

// App Check: quantos aparelhos de verdade NÃO conseguiram a prova do site (cada um avisa 1 vez por sessão; função
// appCheckFalha). Serve para decidir quando ligar o "Exigir" sem trancar ninguém do lado de fora.
const NOMES_FALHA_AC = { "recaptcha-error": "reCAPTCHA bloqueado ou não carregou", "fetch-network-error": "Rede caiu ao pedir a prova", "fetch-status-error": "Google recusou a prova", throttled: "Muitas tentativas seguidas", tempo: "Demorou mais de 20 s", "sem-token": "Prova vazia", "initial-throttle": "Muitas tentativas seguidas", "use-before-activation": "Versão antiga no aparelho" };
function blocoAppCheck() {
  const b = h("div");
  const corpo = h("div", "ad-ac"); corpo.append(h("div", "ad-vazio mini", "Carregando..."));
  b.appendChild(corpo);
  chamarFuncao("appCheckFalha", "ver").then(({ dias = [] }) => {
    corpo.replaceChildren();
    const s7 = dias.slice(0, 7), soma = (l, k) => l.reduce((a, d) => a + (d[k] || 0), 0);
    const t7 = soma(s7, "total"), ant = soma(dias.slice(7), "total");
    const kp = h("div", "ad-kpis"); kp.style.marginBottom = "12px";
    kp.append(
      destaque({ rotulo: "Falhas (7 dias)", valor: t7, antes: ant, alerta: t7 > 0, dica: `hoje: ${num(dias[0]?.total || 0)}` }),
      destaque({ rotulo: "Com conta entrada", valor: soma(s7, "comConta"), dica: `${num(soma(s7, "semConta"))} sem conta` }),
      destaque({ rotulo: "No app instalado", valor: soma(s7, "app") })
    );
    corpo.appendChild(kp);
    const junta = (k) => { const m = new Map(); s7.forEach((d) => Object.entries(d[k] || {}).forEach(([x, n]) => m.set(x, (m.get(x) || 0) + n))); return [...m].sort((a, z) => z[1] - a[1]); };
    const motivos = junta("motivos"), paginas = junta("paginas");
    if (!t7) corpo.appendChild(h("p", "meta", "Nenhum aparelho falhou nos últimos 7 dias. Bom sinal para ligar o Exigir (veja _regras/APPCHECK-LEIA-ME.md)."));
    else {
      const lista = (titulo, itens, nome) => { const w = h("div"); w.append(h("strong", null, titulo)); const ul = h("ul", "ad-ac-lista"); itens.slice(0, 6).forEach(([k, n]) => ul.append(h("li", null, `${nome(k)} · ${num(n)}`))); w.appendChild(ul); return w; };
      const duas = h("div", "ad-grade"); duas.append(lista("Por motivo", motivos, (k) => NOMES_FALHA_AC[k] || k), lista("Por página", paginas, (k) => k)); corpo.appendChild(duas);
    }
    const serie = [...dias].reverse().map((d) => ({ rotulo: d.dia.slice(8, 10) + "/" + d.dia.slice(5, 7), valor: d.total }));
    corpo.appendChild(cartao({ titulo: "Falhas por dia", sub: "Últimos 14 dias", cabecalho: ["Dia", "Falhas"], linhas: serie.map((p) => [p.rotulo, p.valor]), desenhar: (a) => linha(a, { pontos: serie }), nomeArquivo: "app-check-falhas" }));
  }).catch((e) => { corpo.replaceChildren(h("div", "ad-vazio mini", /not-found|internal|conexão/i.test((e?.code || "") + (e?.message || "")) ? "Falta publicar a função appCheckFalha no servidor." : "Não deu para carregar: " + (e?.message || ""))); });
  return b;
}

// Minha fila: o que está com você (tarefas, denúncias, chamados, propostas) e o que ninguém pegou.
function minhaFila() {
  const b = bloco("Com você");
  b.classList.add("ad-fila");
  const lista = h("div", "ad-fila-lista");
  const pintar = () => {
    if (!b.isConnected && lista.childElementCount) { C.aoMudarTarefas = null; return; }
    const eu = C.eu.uid;
    const itens = [];
    C.tarefas.filter((t) => t.status !== "feito" && t.responsavel === eu).sort((a, b2) => (ms(a.prazo) || 9e15) - (ms(b2.prazo) || 9e15)).forEach((t) => itens.push({ tipo: "Tarefa", t: t.titulo, sub: `${PRIORIDADES[t.prioridade] || ""}${ms(t.prazo) ? " · prazo " + data(t.prazo) : ""}`, alerta: ms(t.prazo) && ms(t.prazo) < agora(), ir: "tarefas" }));
    if (pode("moderar")) D.denuncias.filter((d) => d.responsavel === eu && ["nova", "em_analise"].includes(d.status)).forEach((d) => itens.push({ tipo: "Denúncia", t: `${MOTIVOS_DEN[d.motivo] || d.motivo} · ${pessoa(d.alvoId).nome || ""}`, sub: relativo(d.criadoEm), ir: "denuncias:minhas" }));
    D.suporte.filter((x) => x.responsavel === eu && x.status === "aberto").forEach((x) => itens.push({ tipo: "Chamado", t: x.assunto, sub: relativo(x.atualizadoEm), alerta: ms(x.atualizadoEm) < agora() - DIA, ir: "suporte:minhas" }));
    if (pode("dono")) (D.planosNeg || []).filter((x) => x.responsavel === eu && ["novo", "em_conversa"].includes(x.status)).forEach((x) => itens.push({ tipo: "Negociação", t: `${TIPOS_NEG_PL[x.tipo] || "Pedido"} · ${pessoa(x.uid || x.id).nome || x.nome || ""}`, sub: relativo(x.criadoEm), ir: "planos" }));
    if (pode("comercial")) D.parcerias.filter((x) => x.responsavel === eu && !["fechado", "recusado"].includes(x.status || "novo")).forEach((x) => itens.push({ tipo: "Proposta", t: x.empresa || x.nome, sub: x.status || "novo", ir: "parcerias" }));
    const livres = [pode("moderar") && [D.denuncias.filter((d) => d.status === "nova" && !d.responsavel).length, "denúncias sem responsável", "denuncias:livres"],
      [D.suporte.filter((x) => x.status === "aberto" && !x.responsavel).length, "chamados sem responsável", "suporte:livres"],
      [C.tarefas.filter((t) => t.status !== "feito" && !t.responsavel).length, "tarefas sem responsável", "tarefas"]].filter((x) => x && x[0]);
    lista.replaceChildren();
    if (!itens.length) lista.appendChild(h("div", "ad-vazio mini", "Nada com você agora"));
    itens.slice(0, 8).forEach((x) => { const bt = h("button", "ad-fila-item" + (x.alerta ? " atrasado" : "")); bt.type = "button"; bt.append(h("strong", null, x.t), h("small", null, [x.tipo, x.sub].filter(Boolean).join(" · "))); bt.addEventListener("click", () => C.irPara(x.ir)); lista.appendChild(bt); });
    if (itens.length > 8) lista.appendChild(h("div", "meta", `+ ${itens.length - 8} itens`));
    if (livres.length) { const l = h("div", "ad-fila-livres"); livres.forEach(([n, t, ir]) => { const a = h("button", "ad-chip", `${n} ${t}`); a.type = "button"; a.addEventListener("click", () => C.irPara(ir)); l.appendChild(a); }); lista.appendChild(l); }
  };
  const nova = btn("Nova tarefa", "", async () => { await editarTarefa(); });
  b.topo.appendChild(nova);
  b.appendChild(lista); C.aoMudarTarefas = pintar; pintar();
  return b;
}

// ======================================================= USUÁRIOS
// Em páginas de 25 (paginar, admin-base.js), lidas do servidor quando a pessoa avança. Filtros e busca feitos no servidor (o painel não lê todas as contas).
let filtroUsuarios = "todos", ordemUsuarios = "recentes";
const POR_PAG_USU = 25;
export function usuarios(el, termo = "") {
  if (termo) filtroUsuarios = "todos";
  const { fb } = C;
  const cp = D.contPessoas;
  const busca = h("input"); busca.type = "search"; busca.placeholder = "Buscar por nome, @, e-mail, telefone ou ID"; busca.value = termo;
  Object.assign(busca.style, { width: "min(420px,100%)", height: "40px", borderRadius: "12px", border: "1px solid var(--line)", background: "var(--input)", padding: "0 12px" });
  // A planilha lê todas as contas em páginas, só ao baixar, com o filtro da tela.
  const exportar = btn("Baixar Excel", "", (b) => planilhaUsuarios(b, filtroUsuarios, filtroUsuarios === "todos" ? "todos" : chipAtual()));
  const chipAtual = () => (filtros.querySelector('.ad-chip[aria-pressed="true"]')?.textContent || "").replace(/ \([\d.]+\)$/, "");
  const topoAcoes = h("div", "ad-acoes"); topoAcoes.classList.add("com-busca"); topoAcoes.append(busca, exportar);
  if (pode("dono")) topoAcoes.append(btn("Contas apagadas", "", (b) => limparContasApagadas(b)));
  el.append(cab("Usuários", "", topoAcoes));
  const qtd = (v) => (v != null ? ` (${num(v)})` : "");
  const sancoesAtivas = [...D.sancoes.values()].filter((x) => x.tipo === "banimento" || ms(x.ate) > agora());
  const filtros = chips([["todos", "Todos" + qtd(cp.total)], ["novos", "Novos (7 dias)" + qtd(cp.novos7)], ["ativos", "Ativos (7 dias)" + qtd(cp.ativos7)], ["inativos", "Sumidos (+30 dias)"], ["negocio", "Com negócio"], ["plano", `Com plano (${num(D.contagens.planos ?? [...D.planos.values()].filter((x) => nivelPlano(x)).length)})`], ["verificados", "Verificados" + qtd(cp.verificados)], ...(pode("moderar") ? [["semEmail", "E-mail não confirmado"]] : []), ["desativado", "Desativados"], ["exclusao", "Exclusão agendada" + qtd(D.exclusoes.size)], ["sancao", "Suspensos/banidos" + qtd(sancoesAtivas.length)]], filtroUsuarios, (v) => { filtroUsuarios = v; busca.value = ""; recomecar(); }, "Quem mostrar");
  const ordem = chips([["recentes", "Mais recentes"], ["acesso", "Último acesso"], ["nome", "Nome A–Z"]], ordemUsuarios, (v) => { ordemUsuarios = v; recomecar(); }, "Ordenar");
  ordem.hidden = filtroUsuarios !== "todos"; // os outros filtros já vêm na ordem que faz sentido
  const linhaF = h("div", "ad-linha-f"); linhaF.append(filtros, ordem);
  const tab = h("div", "ad-tabela em-linhas tb-usu"); const info = h("p"); info.style.color = "var(--muted)";
  const pg = paginar({ por: POR_PAG_USU, desenhar, total: () => (busca.value.trim() ? null : { todos: cp.total, novos: cp.novos7, ativos: cp.ativos7, verificados: cp.verificados }[filtroUsuarios] ?? null) });
  el.append(linhaF, info, tab, pg.nav);
  const pub = fb.collection(fb.db, "perfis_publicos");
  const dias = (n) => fb.Timestamp.fromMillis(Date.now() - n * DIA);
  let cursor = null, pedido = 0, completou = false, lidos = 0, ultimoDono = "";
  // Filtro que vira consulta no servidor (ou null quando a lista vem de outro lugar).
  function consulta() {
    const depois = cursor ? [fb.startAfter(cursor)] : [], lim = fb.limit(POR_PAG_USU);
    switch (filtroUsuarios) {
      case "todos": return fb.query(pub, ordemUsuarios === "nome" ? fb.orderBy("nome") : fb.orderBy(ordemUsuarios === "acesso" ? "ultimoAcesso" : "criadoEm", "desc"), ...depois, lim);
      case "novos": return fb.query(pub, fb.where("criadoEm", ">=", dias(7)), fb.orderBy("criadoEm", "desc"), ...depois, lim);
      case "ativos": return fb.query(pub, fb.where("ultimoAcesso", ">=", dias(7)), fb.orderBy("ultimoAcesso", "desc"), ...depois, lim);
      case "inativos": return fb.query(pub, fb.where("ultimoAcesso", "<", dias(30)), fb.orderBy("ultimoAcesso", "desc"), ...depois, lim);
      case "verificados": return fb.query(pub, fb.where("verificado", "==", true), ...depois, lim);
      case "desativado": return fb.query(pub, fb.where("desativadaAte", ">", fb.Timestamp.now()), fb.orderBy("desativadaAte", "desc"), ...depois, lim);
      default: return null;
    }
  }
  async function idsFixos() {
    if (filtroUsuarios === "plano") return [...D.planos.values()].filter((x) => nivelPlano(x)).sort((a, b) => ms(a.ate) - ms(b.ate)).map((x) => x.uid || x.id);
    if (filtroUsuarios === "exclusao") return [...D.exclusoes.keys()];
    if (filtroUsuarios === "sancao") return sancoesAtivas.map((x) => x.id);
    return [];
  }
  async function pagina() {
    const q = consulta();
    if (!q) {
      if (filtroUsuarios === "negocio") { // donos, na ordem do id: quem tem vários perfis vem junto e aparece uma vez
      const donos = []; let fim = false;
      while (!fim && donos.length < POR_PAG_USU) { const s = await fb.getDocs(fb.query(fb.collection(fb.db, "negocios"), fb.orderBy("donoId"), ...(cursor ? [fb.startAfter(cursor)] : []), fb.limit(60))); cursor = s.docs.at(-1) || cursor; fim = s.size < 60; s.docs.forEach((d) => { const u = d.data().donoId; if (u && u !== ultimoDono) { ultimoDono = u; donos.push(u); } }); }
      await carregarPessoas(donos); return { itens: donos.map(pessoa), fim };
    }
    // Quem entrou e não confirmou o e-mail (usuarios.emailConfirmado == false) e quem tem plano, quando são muitos.
    const aos = filtroUsuarios === "semEmail" ? ["usuarios", fb.where("emailConfirmado", "==", false)] : filtroUsuarios === "plano" && D.parcial?.planos ? ["planos", fb.where("ate", ">", dias(TOLERANCIA_DIAS)), fb.orderBy("ate")] : null;
    if (aos) {
      const s = await fb.getDocs(fb.query(fb.collection(fb.db, aos[0]), ...aos.slice(1), ...(cursor ? [fb.startAfter(cursor)] : []), fb.limit(POR_PAG_USU))); cursor = s.docs.at(-1) || cursor;
      const l = s.docs.filter((d) => aos[0] !== "planos" || nivelPlano(d.data())).map((d) => d.id); await carregarPessoas(l); return { itens: l.map(pessoa), fim: s.size < POR_PAG_USU };
    }
    const ids = await idsFixos();
      const fatia = ids.slice(lidos, lidos + POR_PAG_USU); lidos += fatia.length;
      await carregarPessoas(fatia);
      return { itens: fatia.map(pessoa), fim: lidos >= ids.length };
    }
    const snap = await fb.getDocs(q);
    cursor = snap.docs.at(-1) || cursor;
    const itens = await guardarPessoas(snap.docs), fim = snap.size < POR_PAG_USU;
    // A consulta ordenada deixa de fora quem não tem o campo da ordem (conta sem data de cadastro, ou que nunca
    // registrou acesso): no fim da lista, completa com essas contas, para o "Todos" bater com o total.
    if (fim && filtroUsuarios === "todos" && !completou) {
      completou = true;
      const ja = new Set([...pg.itens, ...itens].map((p) => p.uid));
      const resto = await fb.getDocs(fb.query(pub, fb.limit(2000))).then((x) => x.docs.filter((d) => !ja.has(d.id))).catch(() => []);
      const extras = (await guardarPessoas(resto)).sort((a, b) => String(a.nome || "").localeCompare(String(b.nome || "")));
      return { itens: [...itens, ...extras], fim: true };
    }
    return { itens, fim };
  }
  function recomecar() { pedido++; cursor = null; completou = false; lidos = 0; ultimoDono = ""; ordem.hidden = filtroUsuarios !== "todos"; info.textContent = ""; return pg.recomecar({ ler: pagina }); }
  // Busca no servidor: começo do @ e do nome, qualquer palavra do nome, e-mail, telefone e ID exatos.
  async function buscar(t) {
    const meu = ++pedido;
    info.textContent = "Buscando...";
    const minus = t.toLowerCase().replace(/^@/, "");
    const titulo = minus.replace(/(^|\s)\S/g, (x) => x.toUpperCase());
    const ler = (q) => fb.getDocs(q).then((sn) => sn.docs).catch(() => []);
    const prefixo = (campo, v) => ler(fb.query(pub, fb.orderBy(campo), fb.startAt(v), fb.endAt(v + ""), fb.limit(25)));
    const palavra = minus.normalize("NFD").replace(/[̀-ͯ]/g, "").split(/[^a-z0-9]+/).filter((x) => x.length >= 2)[0];
    const digitos = t.replace(/\D/g, "");
    const usu = fb.collection(fb.db, "usuarios");
    const [porPub, porConta, porId] = await Promise.all([
      Promise.all([prefixo("nickname", minus.replace(/\s+/g, "")), ...[...new Set([t, minus, titulo])].map((v) => prefixo("nome", v)),
        palavra ? ler(fb.query(pub, fb.where("busca", "array-contains", palavra), fb.limit(25))) : []]).then((g) => g.flat()),
      pode("moderar") ? Promise.all([
        t.includes("@") ? ler(fb.query(usu, fb.where("email", "in", [...new Set([t, minus])]), fb.limit(10))) : [],
        digitos.length >= 8 ? ler(fb.query(usu, fb.where("telefone", "in", [...new Set([t, digitos])]), fb.limit(10))) : []
      ]).then((g) => g.flat().map((d) => d.id)) : [],
      /^[A-Za-z0-9]{6,}$/.test(t) ? fb.getDoc(fb.doc(pub, t)).then((d) => (d.exists() ? [d] : [])).catch(() => []) : []
    ]);
    const unicos = new Map(); [...porPub, ...porId].forEach((d) => unicos.set(d.id, d));
    await guardarPessoas([...unicos.values()]);
    await carregarPessoas(porConta);
    if (meu !== pedido) return;
    const l = ordenar([...new Set([...unicos.keys(), ...porConta])].map(pessoa)); ordem.hidden = true;
    pg.recomecar({ ler: null, itens: l });
    info.textContent = `${num(l.length)} ${l.length === 1 ? "resultado" : "resultados"} para "${t}"`;
  }
  function ordenar(l) {
    return [...l].sort(ordemUsuarios === "nome" ? (a, b) => String(a.nome || "").localeCompare(String(b.nome || "")) : ordemUsuarios === "acesso" ? (a, b) => ms(b.ultimoAcesso) - ms(a.ultimoAcesso) : (a, b) => ms(b.criadoEm) - ms(a.criadoEm));
  }
  // Uma página na tela (null = carregando).
  function desenhar(l) {
    if (!l) { tab.replaceChildren(h("div", "ad-vazio", "Carregando...")); return; }
    if (!l.length) { tab.replaceChildren(h("div", "ad-vazio", "Ninguém encontrado com esses filtros.")); return; }
    const t = document.createElement("table");
    const th = h("tr"); ["Pessoa", "E-mail", "Cidade", "Plano", "Cadastro", "Último acesso", "Situação"].forEach((x) => th.appendChild(h("th", null, x)));
    const thead = h("thead"); thead.appendChild(th); const tb = h("tbody");
    l.forEach((p) => {
      const st = estado(p), pl = D.planos.get(p.uid), temPl = nivelPlano(pl), nPl = temPl ? nomePlano(pl.plano) : "", cid = nomeCidade(p.cidade);
      const tr = h("tr", "clicavel" + (st.k === "ativo" ? " ok" : "")); tr.tabIndex = 0;
      const c1 = h("td"), cel = pessoaCel(p, [p.nickname ? "@" + p.nickname : "", cid].filter(Boolean).join(" · ") || undefined); c1.appendChild(cel);
      if (nPl) cel.querySelector("strong").append(h("span", "ad-pl", nPl));
      const c7 = h("td"); c7.appendChild(selo(st.t, st.c));
      // A célula continua sendo célula de tabela (com display: flex nela as linhas desalinhavam): o bloco vai dentro.
      const cE = h("td"); const bE = h("div", "ad-email-cel"); bE.append(h("span", null, p.email || "—")); const se = seloEmail(p); if (se) bE.append(se); cE.appendChild(bE);
      tr.append(c1, cE, h("td", null, cid || "—"), h("td", null, nPl || "—"), h("td", null, data(p.criadoEm)), h("td", null, relativo(p.ultimoAcesso)), c7);
      const abrir = () => abrirFicha(p.uid);
      tr.addEventListener("click", abrir); tr.addEventListener("keydown", (e) => { if (e.key === "Enter") abrir(); });
      tb.appendChild(tr);
    });
    t.append(thead, tb); tab.replaceChildren(t);
  }
  let tempo; busca.addEventListener("input", () => {
    clearTimeout(tempo);
    tempo = setTimeout(() => { const t = busca.value.trim(); if (t.length >= 2) buscar(t); else if (!t) recomecar(); }, 400);
  });
  if (termo.trim().length >= 2) buscar(termo.trim()); else recomecar();
  if (termo) busca.focus();
}

// ======================================================= DENÚNCIAS
let filtroDen = "nova";
export function denuncias(el) {
  if (filtroDen === "reportes") return reportesSuporte(el);
  const porAlvo = contarPor(D.denuncias, (d) => d.alvoId);
  el.appendChild(cab("Denúncias", ""));
  const graficos = () => { const g = h("div", "ad-grade");
  const top = porAlvo.slice(0, 8).map(([uid, n]) => ({ rotulo: pessoa(uid).nome || uid, valor: n }));
  g.appendChild(cartao({ titulo: "Mais denunciados", sub: "Reincidência é sinal de alerta", cabecalho: ["Pessoa", "Denúncias"], linhas: top.map((x) => [x.rotulo, x.valor]), desenhar: (a) => barras(a, { itens: top, horizontal: true, cor: "var(--viz-2)" }), nomeArquivo: "mais-denunciados" }));
  const mot = contarPor(D.denuncias, (d) => MOTIVOS_DEN[d.motivo] || d.motivo).map(([rotulo, valor]) => ({ rotulo, valor }));
  g.appendChild(cartao({ titulo: "Denúncias por motivo", cabecalho: ["Motivo", "Denúncias"], linhas: mot.map((x) => [x.rotulo, x.valor]), desenhar: (a) => barras(a, { itens: mot, horizontal: true }), nomeArquivo: "denuncias-por-motivo" })); return g; };
  if (pode("moderar")) {
    const nRep = D.reportes.filter((r) => r.status === "novo").length;
    const ir = h("button", "ad-bt" + (nRep ? " pri" : ""), `Reportes do suporte${nRep ? ` (${nRep} novos)` : ""}`); ir.type = "button";
    ir.style.marginBottom = "12px";
    ir.addEventListener("click", () => { filtroDen = "reportes"; C.irPara("denuncias"); });
    el.appendChild(ir);
  }
  const fil = chips([["nova", `Novas (${D.denuncias.filter((d) => d.status === "nova").length})`], ["em_analise", "Em análise"], ["minhas", "Comigo"], ["livres", "Sem responsável"], ["resolvida", "Resolvidas"], ["descartada", "Descartadas"], ["todas", "Todas"]], filtroDen, (v) => { filtroDen = v; pintar(); });
  if (!pode("moderar")) el.appendChild(h("div", "ad-aviso-papel", `Seu papel (${PAPEIS[C.papel]}) pode ver as denúncias, mas quem age é a moderação.`));
  const lista = h("div", "ad-lista"); el.append(fil, lista, dobra("Gráficos", graficos));
  const contAlvo = new Map(porAlvo);
  function pintar() {
    const aberta = (d) => d.status === "nova" || d.status === "em_analise";
    const l = D.denuncias.filter((d) => filtroDen === "todas" || (filtroDen === "minhas" ? d.responsavel === C.eu.uid && aberta(d) : filtroDen === "livres" ? !d.responsavel && aberta(d) : d.status === filtroDen)).sort((a, b) => ms(b.criadoEm) - ms(a.criadoEm));
    emPaginas(lista, l, item, "Nenhuma denúncia aqui.");
  }
  function item(d) {
    const c = h("article", "ad-item"); c.dataset.item = `denuncia:${d.id}`;
    const top = h("div", "cab");
    top.append(selo(MOTIVOS_DEN[d.motivo] || d.motivo, d.motivo === "golpe" || d.motivo === "menor" ? "critico" : "serio"), selo({ perfil: "Perfil", publicacao: "Publicação", comentario: "Comentário", mensagem: "Mensagem", negocio: "Negócio" }[d.tipo] || d.tipo, "neutro"));
    if ((contAlvo.get(d.alvoId) || 0) >= 3) top.append(selo(`${contAlvo.get(d.alvoId)} denúncias contra`, "critico"));
    if (d.status === "nova" || d.status === "em_analise") top.append(seloResp(d), espera(d.criadoEm, 24));
    top.append(h("span", "quando", dataHora(d.criadoEm)));
    const alvo = pessoa(d.alvoId), autor = pessoa(d.autorId);
    const quem = h("div", "meta");
    const a1 = h("a", null, alvo.nome || d.alvoId); a1.href = "#"; a1.addEventListener("click", (e) => { e.preventDefault(); abrirFicha(d.alvoId); });
    const a2 = h("a", null, autor.nome || d.autorId); a2.href = "#"; a2.addEventListener("click", (e) => { e.preventDefault(); abrirFicha(d.autorId); });
    quem.append("Denunciado: ", a1, " · por ", a2);
    c.append(top, quem);
    if (d.trecho) c.appendChild(h("div", "trecho", d.trecho));
    if (d.detalhe) c.appendChild(h("div", "meta", `Relato: ${d.detalhe}`));
    if (d.status !== "nova") c.appendChild(h("div", "meta", `${d.status === "resolvida" ? "Resolvida" : d.status === "descartada" ? "Descartada" : "Em análise"}${d.acao ? " · ação: " + d.acao : ""}${d.nota ? " · " + d.nota : ""} · ${dataHora(d.analisadaEm)}`));
    const ac = h("div", "ad-acoes");
    const item = `denuncia:${d.id}`;
    const nomeItem = `Denúncia: ${MOTIVOS_DEN[d.motivo] || d.motivo} · ${alvo.nome || ""}`;
    ac.append(btn("Ver conteúdo", "", () => { marcarItem(item, nomeItem); return verConteudo(d); }));
    const mod = pode("moderar");
    if (mod && d.status === "nova") ac.append(btn("Em análise", "", async () => { if (!(await confirmarItem(d, item))) return; marcarItem(item, nomeItem); await atualizar(d, { status: "em_analise", ...(d.responsavel ? {} : { responsavel: C.eu.uid }) }); }));
    if (mod && d.status !== "resolvida" && d.status !== "descartada") {
      ac.append(btn("Descartar", "", async () => { if (!(await confirmarItem(d, item))) return; marcarItem(item, nomeItem); const v = await modal({ titulo: "Descartar denúncia", campos: [{ nome: "nota", rotulo: "Por quê? (só a equipe vê)", tipo: "textarea" }], botao: "Descartar" }); if (v) await atualizar(d, { status: "descartada", acao: "nenhuma", nota: v.nota }); }));
      ac.append(btn("Resolver com ação", "pri", async () => { if (!(await confirmarItem(d, item))) return; marcarItem(item, nomeItem); return resolver(d); }));
    }
    c.appendChild(ac);
    if (d.status === "nova" || d.status === "em_analise") c.appendChild(controlesResp("denuncias", d, { permitido: mod, aoMudar: pintar, gravar: async (uid) => (await fnMod("responsavelDenuncia", { id: d.id, responsavel: uid })).responsavelNome }));
    return c;
  }
  // Pelo servidor (função moderacao): confere o papel e grava o registro de ações.
  async function atualizar(d, campos) {
    const { acao, ...resto } = campos; // "acao" é o nome da ação da função: vai como acaoTomada
    const r = await fnMod("denuncia", { id: d.id, ...resto, ...(acao ? { acaoTomada: acao } : {}) });
    Object.assign(d, campos, campos.responsavel ? { responsavelNome: r.responsavelNome } : {}, { analisadaEm: { toMillis: () => agora() } });
    marcarItem(null);
    toast("Denúncia atualizada"); pintar();
  }
  async function resolver(d) {
    const v = await modal({ titulo: "Resolver denúncia", texto: "Escolha o que fazer. Tudo fica no registro de ações.", campos: [
      { nome: "acao", rotulo: "Ação", tipo: "select", valor: d.tipo === "comunidade" && d.motivo === "venda" ? "programa" : "aviso", opcoes: [["aviso", "Enviar aviso à pessoa"], ["remover", "Remover o conteúdo (publicação/comentário) ou esconder o negócio/anúncio"], ...(d.tipo === "comunidade" || d.tipo === "negocio" ? [["programa", "Esconder e banir do programa (Comunidade ou o tipo do negócio)"]] : []), ["suspensao", "Suspender a conta"], ["banimento", "Banir a conta"], ["nenhuma", "Nenhuma (só marcar como resolvida)"]] },
      { nome: "nota", rotulo: "Anotação interna", tipo: "textarea" }
    ], botao: "Continuar" });
    if (!v) return;
    const { fb } = C;
    if (v.acao === "aviso" && !(await fluxoAviso(d.alvoId))) return;
    if ((v.acao === "suspensao" || v.acao === "banimento") && !(await fluxoSancao(d.alvoId, v.acao))) return;
    if (v.acao === "programa" && !(await banirPrograma(d.alvoId, d.tipo === "comunidade" ? "comunidade" : String(d.itemId).split("_").pop(), d.tipo === "comunidade" && d.motivo === "venda" ? "Venda ou cobrança na Comunidade, o que é proibido." : ""))) return;
    if (v.acao === "remover") {
      if (d.tipo === "publicacao") { await fb.deleteDoc(fb.doc(fb.db, "diario", d.itemId)); fb.deleteDoc(fb.doc(fb.db, "guardados", "diario_" + d.itemId)).catch(() => {}); D.posts = D.posts.filter((x) => x.id !== d.itemId); }
      else if (d.tipo === "comentario") await fb.deleteDoc(fb.doc(fb.db, "comentarios", d.itemId));
      else if (d.tipo === "negocio") { await esconderItem("negocios", d.itemId); const n = D.negocios.find((x) => x.id === d.itemId); if (n) n.ocultoAte = { toMillis: () => new Date("2999-12-31").getTime() }; }
      else if (d.tipo === "comunidade") await esconderItem("comunidade", d.itemId);
      else { toast("Perfis e mensagens não são removidos: use aviso, suspensão ou banimento."); return; }
      await registrar("remover_conteudo", d.alvoId, `${d.tipo} ${d.itemId}`);
    }
    await atualizar(d, { status: "resolvida", acao: v.acao, nota: v.nota });
  }
  // Conteúdo como apareceu (mensagem com as de antes e depois, foto, áudio, cartões).
  const verConteudo = (d) => verConteudoDenuncia(d);
  pintar();
}

// ======================================================= RECLAMAÇÕES
export function reclamacoes(el) {
  const q = D.queixas;
  const abertas = q.filter((x) => x.status === "aberta"), semResp = abertas.filter((x) => !x.resposta && ms(x.abertaEm) < agora() - 7 * DIA);
  const resp = q.filter((x) => x.respondidaEm && x.abertaEm);
  const tempoMedio = resp.length ? resp.reduce((a, x) => a + (ms(x.respondidaEm) - ms(x.abertaEm)), 0) / resp.length / DIA : 0;
  const ver = h("a", "ad-bt", "Abrir página de Reclamações"); ver.href = "reclamacoes.html"; ver.target = "_blank";
  el.appendChild(cab("Reclamações", "", ver));
  const kp = h("div", "ad-kpis");
  kp.append(destaque({ rotulo: "Total", valor: D.contagens.queixas ?? q.length, dica: D.parcial?.queixas ? `os outros números são das ${num(q.length)} mais recentes` : "" }), destaque({ rotulo: "Abertas", valor: abertas.length }), destaque({ rotulo: "Sem resposta (+7 dias)", valor: semResp.length, alerta: semResp.length > 0 }),
    destaque({ rotulo: "Resolvidas", valor: q.filter((x) => x.status === "resolvida").length }), destaque({ rotulo: "Tempo médio de resposta", valor: tempoMedio, formato: (v) => (v ? `${v.toFixed(1).replace(".", ",")} dias` : "—") }),
    destaque({ rotulo: "Taxa de resposta", valor: q.length ? q.filter((x) => x.resposta).length / q.length : 0, formato: (v) => `${Math.round(v * 100)}%` }));
  el.appendChild(kp);
  const graficos = () => { const g = h("div", "ad-grade");
  const porNeg = contarPor(q, (x) => x.negocioId).slice(0, 8).map(([id, n]) => ({ rotulo: D.negocios.find((x) => x.id === id)?.nome || q.find((x) => x.negocioId === id)?.negocioNome || id, valor: n }));
  g.appendChild(cartao({ titulo: "Negócios com mais reclamações", cabecalho: ["Negócio", "Reclamações"], linhas: porNeg.map((x) => [x.rotulo, x.valor]), desenhar: (a) => barras(a, { itens: porNeg, horizontal: true, cor: "var(--viz-2)" }), nomeArquivo: "negocios-mais-reclamados" }));
  const mot = contarPor(q, (x) => MOTIVOS_QX[x.motivo] || x.motivo).map(([rotulo, valor]) => ({ rotulo, valor }));
  g.appendChild(cartao({ titulo: "Reclamações por motivo", cabecalho: ["Motivo", "Reclamações"], linhas: mot.map((x) => [x.rotulo, x.valor]), desenhar: (a) => barras(a, { itens: mot, horizontal: true }), nomeArquivo: "reclamacoes-por-motivo" })); return g; };
  const tab = h("div", "ad-tabela em-linhas tb-rec"); const t = document.createElement("table");
  const th = h("tr"); ["Aberta em", "Cliente", "Negócio", "Motivo", "Situação", "Relato", ""].forEach((x) => th.appendChild(h("th", null, x)));
  const thead = h("thead"); thead.appendChild(th); const tb = h("tbody");
  // Cobranças já feitas (de qualquer pessoa da equipe), lidas do registro de ações.
  const cobradas = new Map(), pintores = [];
  lerCobrancas().then((m) => { m.forEach((v, k) => cobradas.set(k, v)); pintores.forEach((f) => f()); });
  const linhaDe = (x) => {
    const tr = h("tr", "clicavel");
    const atras = x.status === "aberta" && !x.resposta && ms(x.abertaEm) < agora() - 7 * DIA;
    const st = h("td"); st.appendChild(selo(x.status === "resolvida" ? "Resolvida" : atras ? "Sem resposta" : x.resposta ? "Respondida" : "Aguardando", x.status === "resolvida" ? "bom" : atras ? "critico" : x.resposta ? "info" : "atencao"));
    const acao = h("td");
    if (x.status === "aberta" && !x.resposta) {
      // A cobrança fica guardada no registro de ações (admin_log): sair e voltar mostra quem cobrou e quando.
      const b = btn("Cobrar resposta", "mini", async () => {
        const ult = cobradas.get(x.id);
        if (ult && !(await confirmarHF({ titulo: "Cobrar de novo?", texto: `${ult.porNome || nomeEquipe(ult.por) || "Alguém da equipe"} já cobrou ${relativo(ult.em)}. O negócio recebe outro aviso.`, ok: "Cobrar de novo", icone: "alerta", cor: "normal" }))) return;
        await enviarAviso(x.alvoId, { titulo: "Você tem uma reclamação sem resposta", texto: `Um cliente abriu uma reclamação sobre "${x.negocioNome || "seu negócio"}" em ${data(x.abertaEm)} e ainda não teve resposta.\n\nResponda pela página Reclamações. Reclamações sem resposta pesam na confiança do seu perfil.`, tipo: "alerta" });
        await registrar("cobrar_reclamacao", x.alvoId, `queixa:${x.id} ${x.negocioNome || ""}`);
        cobradas.set(x.id, { por: C.eu.uid, porNome: C.nome, em: { toMillis: () => Date.now() } });
        pintarCobranca(); toast("Negócio avisado");
      });
      const info = h("small", "ad-cobrado");
      const pintarCobranca = () => {
        const ult = cobradas.get(x.id);
        b.textContent = ult ? "Cobrar de novo" : "Cobrar resposta";
        info.textContent = ult ? `Cobrado ${relativo(ult.em)} · ${ult.porNome || nomeEquipe(ult.por) || "equipe"}` : "";
        info.hidden = !ult;
      };
      pintores.push(pintarCobranca); pintarCobranca();
      const w = h("div", "ad-cobrar"); w.append(b, info); acao.appendChild(w);
    }
    tr.append(h("td", null, data(x.abertaEm)), h("td", null, pessoa(x.autorId).nome || x.autorNome || "—"), h("td", null, x.negocioNome || x.negocioId), h("td", null, MOTIVOS_QX[x.motivo] || x.motivo), st, h("td", null, String(x.texto || "").slice(0, 80)), acao);
    tr.addEventListener("click", (e) => { if (!e.target.closest("button")) abrirFicha(x.alvoId); });
    return tr;
  };
  t.append(thead, tb); tab.appendChild(q.length ? t : h("div", "ad-vazio", "Nenhuma reclamação ainda"));
  const pg = paginar({ por: 25, itens: [...q].sort((a, b) => ms(b.abertaEm) - ms(a.abertaEm)), desenhar: (l) => {
    const pintar = () => tb.replaceChildren(...l.map(linhaDe)), falta = quemFalta(l); pintar(); if (falta.length) carregarPessoas(falta).then(() => pg.itens.includes(l[0]) && tb.isConnected && pintar()).catch(() => {});
  } });
  el.append(tab, pg.nav, dobra("Gráficos", graficos)); pg.ir(0);
}

// ======================================================= SANÇÕES
// Texto comprido em duas linhas; se foi cortado, um "ver mais" abre inteiro.
function textoLongo(txt) {
  const w = h("div", "ad-longo"), t = h("p", null, txt), b = h("button", null, "ver mais"); b.type = "button"; b.hidden = true;
  b.addEventListener("click", (e) => { e.stopPropagation(); b.textContent = w.classList.toggle("aberto") ? "ver menos" : "ver mais"; });
  new ResizeObserver(() => { if (!w.classList.contains("aberto")) b.hidden = t.scrollHeight <= t.clientHeight + 2; }).observe(t);
  w.append(t, b); return w;
}
export function sancoes(el) {
  el.appendChild(cab("Suspensões e banimentos", ""));
  const ativos = [...D.sancoes.entries()].filter(([, s]) => s.tipo === "banimento" || ms(s.ate) > agora());
  const lista = h("div", "ad-lista");
  emPaginas(lista, ativos.map(([uid, s]) => ({ uid, s })), ({ uid, s }) => {
    const c = h("article", "ad-item"); const top = h("div", "cab"); top.append(pessoaCel(pessoa(uid)), selo(s.tipo === "banimento" ? "Banida" : `Suspensa até ${data(s.ate)}`, s.tipo === "banimento" ? "critico" : "serio"));
    c.append(top, h("div", "meta", `Desde ${dataHora(s.em)}`), textoLongo(s.motivo || "Sem motivo anotado"));
    const ac = h("div", "ad-acoes"); ac.append(btn("Ver ficha", "", () => abrirFicha(uid))); if (pode("moderar")) ac.append(btn("Remover sanção", "pri", async () => { if (!(await confirmarHF({ titulo: "Remover a restrição?", texto: "A conta volta a usar o Help Floripa normalmente.", ok: "Remover", icone: "escudo", cor: "normal" }))) return; await tirarSancao(uid); toast("Sanção removida"); await C.recarregar(false); C.irPara("sancoes"); }));
    c.appendChild(ac); return c;
  }, "Nenhuma conta suspensa ou banida agora.");
  el.appendChild(lista);
  const hist = [...D.sancoes.entries()].flatMap(([uid, s]) => (s.historico || []).map((x) => ({ uid, ...x }))).sort((a, b) => Date.parse(b.em) - Date.parse(a.em));
  if (hist.length) {
    const b = bloco("Histórico", hist.length === 1 ? "1 registro" : `${hist.length} registros`); b.style.marginTop = "14px";
    const l = h("div", "ad-hs-lista"), dia = (t) => new Date(t).toLocaleDateString("pt-BR");
    // Uma linha por acontecimento: quem, quando, o que foi, por quem; o motivo em duas linhas (tocar abre inteiro).
    emPaginas(l, hist, (x) => {
      const p = pessoa(x.uid), it = h("article", "ad-hs"), alto = h("div", "alto"), tirada = x.tipo === "removida";
      const nome = h(p.removido ? "strong" : "button", "nm", p.nome || x.uid); if (!p.removido) { nome.type = "button"; nome.addEventListener("click", () => abrirFicha(x.uid)); }
      alto.append(nome, h("time", null, dia(x.em)));
      const que = tirada ? "Punição retirada" : x.tipo === "banimento" ? "Banida" : `Suspensa${x.ate ? ` até ${dia(x.ate)}` : ""}`, q = h("div", "que"); q.append(h("b", tirada ? "bom" : x.tipo === "banimento" ? "critico" : "", que), x.por ? ` · por ${x.por}` : "");
      it.append(alto, q); if (x.motivo && !(tirada && /^Sanção removida/.test(x.motivo))) it.append(textoLongo(x.motivo)); return it;
    }, "", 20);
    b.appendChild(l); el.appendChild(b);
  }
}

// ======================================================= NEGÓCIOS
// Paginado: lê 50 por vez do servidor (não carrega todos os negócios ao abrir o painel).
let filtroNeg = "todos", nomesCat = null;
const POR_PAGINA = 50;
export function negocios(el) {
  const cn = D.contNeg;
  const busca = h("input"); busca.type = "search"; busca.placeholder = "Buscar por nome do negócio, dono, @ ou ID";
  Object.assign(busca.style, { width: "min(420px,100%)", height: "40px", borderRadius: "12px", border: "1px solid var(--line)", background: "var(--input)", padding: "0 12px" });
  el.appendChild(cab("Negócios e anúncios", "", busca));
  const rot = (k, t) => (cn[k] != null ? `${t} (${num(cn[k])})` : t);
  const fil = chips([["todos", rot("total", "Todos")], ...Object.entries(TIPOS_NEG).map(([k, t]) => [k, rot(k, t)]), ["escondidos", "Escondidos"], ["mal", "Nota abaixo de 3"]], filtroNeg, (v) => { filtroNeg = v; recomecar(); }, "Quais mostrar");
  const tab = h("div", "ad-tabela em-linhas tb-neg");
  const info = h("p"); info.style.color = "var(--muted)";
  const mais = h("div", "ad-acoes"); mais.style.justifyContent = "center"; mais.style.marginTop = "12px";
  el.append(fil, info, tab, mais);
  const queixasPor = new Map(contarPor(D.queixas, (x) => x.negocioId));
  let lista = [], cursor = null, acabou = false, pedido = 0, baixas = null;
  const { fb } = C;
  const neg = fb.collection(fb.db, "negocios");
  const doc = (d) => ({ id: d.id, ...d.data() });
  // "Hambúrguer", "Limpeza": os nomes das categorias são os da vitrine (chegam depois, sem segurar a lista).
  const nomeArea = (n) => { const t = n.categoria === "outros" && n.categoriaPersonalizada ? n.categoriaPersonalizada : nomesCat?.[n.tipo]?.[n.categoria] || n.categoria || "", r = String(t); return r && r[0].toUpperCase() + r.slice(1); };
  if (!nomesCat) import("./vitrine.js?v=190").then((m) => { nomesCat = m.CATEGORIAS; if (tab.isConnected && lista.length) pintar(true); }).catch(() => {});
  // Uma página do filtro atual. Sem o índice (tipo + atualizadoEm) criado ainda, busca sem ordenar.
  async function pagina() {
    if (filtroNeg === "mal") {
      if (!baixas) { baixas = []; for await (const l of lerTudo("notas", { de: "neg_", ate: "neg_\uf8ff" })) l.forEach((r) => { if (r.total && r.soma / r.total < 3) baixas.push(r.id.slice(4)); }); }
      const ids = baixas; // só os negócios com média abaixo de 3
      const fatia = ids.slice(lista.length, lista.length + POR_PAGINA);
      const docs = (await Promise.all(fatia.map((id) => fb.getDoc(fb.doc(fb.db, "negocios", id)).catch(() => null)))).filter((s) => s?.exists());
      return { itens: docs.map(doc), fim: lista.length + fatia.length >= ids.length };
    }
    const depois = cursor ? [fb.startAfter(cursor)] : [];
    let q;
    if (filtroNeg === "escondidos") q = fb.query(neg, fb.where("ocultoAte", ">", fb.Timestamp.now()), fb.orderBy("ocultoAte", "desc"), ...depois, fb.limit(POR_PAGINA));
    else if (filtroNeg === "todos") q = fb.query(neg, fb.orderBy("atualizadoEm", "desc"), ...depois, fb.limit(POR_PAGINA));
    else q = fb.query(neg, fb.where("tipo", "==", filtroNeg), fb.orderBy("atualizadoEm", "desc"), ...depois, fb.limit(POR_PAGINA));
    let snap;
    try { snap = await fb.getDocs(q); }
    catch (e) {
      if (e?.code !== "failed-precondition" || filtroNeg === "escondidos") throw e;
      snap = await fb.getDocs(fb.query(neg, fb.where("tipo", "==", filtroNeg), ...depois, fb.limit(POR_PAGINA)));
    }
    cursor = snap.docs.at(-1) || cursor;
    return { itens: await completarGuardados(fb, "negocios", snap.docs.map(doc)), fim: snap.size < POR_PAGINA };
  }
  async function carregarMais() {
    const meu = ++pedido;
    mais.replaceChildren(h("span", null, "Carregando..."));
    try {
      const r = await pagina();
      if (meu !== pedido) return;
      await Promise.all([carregarPessoas(r.itens.map((n) => n.donoId)), lerNotas(r.itens.map((n) => n.id))]); // donos e notas desta página
      if (meu !== pedido) return;
      lista.push(...r.itens); acabou = r.fim;
    } catch (e) {
      if (meu !== pedido) return;
      console.warn("Negócios:", e); acabou = true;
      toast("Não foi possível carregar os negócios: " + (e.code || e.message));
    }
    pintar();
  }
  function recomecar() { busca.value = ""; lista = []; cursor = null; acabou = false; tab.replaceChildren(); carregarMais(); }
  // Busca no servidor: começo do nome (como digitado e com iniciais maiúsculas), donos com esse nome/@ e o ID exato.
  async function buscar(t) {
    const meu = ++pedido;
    mais.replaceChildren(h("span", null, "Buscando..."));
    const titulo = t.toLowerCase().replace(/(^|\s)\S/g, (x) => x.toUpperCase());
    const variantes = [...new Set([t, titulo, t[0].toUpperCase() + t.slice(1)])];
    const tl = t.toLowerCase().replace(/^@/, "");
    const donos = (await buscarPessoas(fb, t, { limite: 30 }).catch(() => [])).map((x) => x.uid).slice(0, 30);
    const ler = (q) => fb.getDocs(q).then((sn) => sn.docs).catch(() => []);
    const grupos = await Promise.all([
      ...variantes.map((v) => ler(fb.query(neg, fb.where("nome", ">=", v), fb.where("nome", "<=", v + "\uf8ff"), fb.limit(25)))),
      donos.length ? ler(fb.query(neg, fb.where("donoId", "in", donos), fb.limit(60))) : [],
      /^[\w-]{6,}$/.test(t) ? fb.getDoc(fb.doc(fb.db, "negocios", t)).then((d) => (d.exists() ? [d] : [])).catch(() => []) : []
    ]);
    if (meu !== pedido) return;
    const vistos = new Set();
    lista = grupos.flat().filter((d) => !vistos.has(d.id) && vistos.add(d.id)).map(doc).sort((a, b) => ms(b.atualizadoEm) - ms(a.atualizadoEm));
    await Promise.all([carregarPessoas(lista.map((n) => n.donoId)), lerNotas(lista.map((n) => n.id))]);
    if (meu !== pedido) return;
    acabou = true;
    pintar();
    info.textContent = `${num(lista.length)} ${lista.length === 1 ? "resultado" : "resultados"} para "${t}".`; info.hidden = false;
  }
  let tempoBusca;
  busca.addEventListener("input", () => {
    clearTimeout(tempoBusca);
    tempoBusca = setTimeout(() => {
      const t = busca.value.trim();
      if (t.length >= 2) buscar(t);
      else if (!t) { lista = []; cursor = null; acabou = false; carregarMais(); }
    }, 400);
  });
  function pintar(soLinhas = false) {
    const total = filtroNeg === "todos" ? cn.total : TIPOS_NEG[filtroNeg] ? cn[filtroNeg] : null;
    if (!soLinhas) info.textContent = lista.length && !(acabou && total === lista.length) ? `Mostrando ${num(lista.length)}${total != null ? ` de ${num(total)}` : ""}.` : ""; info.hidden = !info.textContent;
    const t = document.createElement("table");
    const th = h("tr"); ["Negócio", "Tipo", "Dono", "Cidade", "Nota", "Reclamações", "Atualizado", ""].forEach((x) => th.appendChild(h("th", null, x)));
    const thead = h("thead"); thead.appendChild(th); const tb = h("tbody");
    lista.forEach((n) => {
      const r = D.notas.get("neg_" + n.id); const esc = ms(n.ocultoAte) > agora();
      const tr = h("tr");
      const c0 = h("td"); const cel = pessoaCel({ nome: n.nome, fotoPerfil: n.foto }, nomeArea(n)), so = h("span", "so-cel", `${TIPOS_NEG[n.tipo] || n.tipo}${nomeArea(n) ? " · " : ""}`); cel.querySelector("small").prepend(so); c0.appendChild(cel); if (esc) c0.appendChild(selo("Escondido", "neutro"));
      const dono = h("td"); const a = h("a", null, pessoa(n.donoId).nome || n.donoId); a.href = "#"; a.addEventListener("click", (e) => { e.preventDefault(); abrirFicha(n.donoId); }); dono.appendChild(a);
      const ac = h("td"); const w = h("div", "ad-acoes"); w.style.flexWrap = "nowrap";
      const link = h("a", "ad-bt", "Ver"); link.href = `${n.tipo === "imoveis" ? "imoveis.html" : ({ servicos: "servicos.html", delivery: "delivery.html", lojinha: "shopping.html", saude: "saude.html", automotivo: "automotivo.html" }[n.tipo])}?negocio=${encodeURIComponent(n.id)}`; link.target = "_blank";
      w.append(link); if (pode("moderar")) w.append(btn(esc ? "Mostrar" : "Esconder", esc ? "" : "perigo", async () => {
        if (!esc && !(await confirmarHF({ titulo: "Esconder da vitrine?", texto: `"${n.nome}" deixa de aparecer para todos até ser mostrado de novo.`, ok: "Esconder", icone: "olhoOff" }))) return;
        if (esc) await mostrarItem("negocios", n.id); else await esconderItem("negocios", n.id);
        n.ocultoAte = esc ? null : { toMillis: () => new Date("2999-12-31").getTime() };
        const m = D.negocios.find((x) => x.id === n.id); if (m) m.ocultoAte = n.ocultoAte;
        await registrar(esc ? "mostrar_negocio" : "esconder_negocio", n.donoId, n.id); toast(esc ? "Negócio visível de novo" : "Negócio escondido"); pintar();
      }));
      ac.appendChild(w);
      tr.append(c0, h("td", null, TIPOS_NEG[n.tipo] || n.tipo), dono, h("td", null, nomeCidade(n.cidade) || "—"), h("td", null, r?.total ? `${(r.soma / r.total).toFixed(1).replace(".", ",")}★ (${r.total})` : "—"), h("td", null, String(queixasPor.get(n.id) || 0)), h("td", null, data(n.atualizadoEm)), ac);
      tb.appendChild(tr);
    });
    t.append(thead, tb); tab.replaceChildren(lista.length ? t : h("div", "ad-vazio", "Nenhum negócio com esse filtro."));
    mais.replaceChildren();
    if (!acabou) mais.appendChild(btn("Carregar mais", "", carregarMais));
  }
  recomecar();
}

// ======================================================= REPORTES DO SUPORTE
// reportes/{atendimento|usuario}_{chamado}_{uid}: só a moderação e os donos veem (quem atendeu, não).
export const protocolo = (id) => "#" + String(id || "").replace(/[^A-Za-z0-9]/g, "").slice(0, 6).toUpperCase();
const MOTIVOS_REP = { demora: "Demorou para responder", grosseria: "Grosseria", nao_resolveu: "Não resolveu", errado: "Informação errada", dados: "Pediu senha ou dados pessoais",
  ofensa: "Ofendeu a equipe", ameaca: "Ameaça", golpe: "Tentativa de golpe", spam: "Spam / abuso do suporte", outro: "Outro" };
let filtroRep = "novo";
const notaTxt = (v) => (v == null ? "—" : `${v.toFixed(1).replace(".", ",")} ★`);
function reportesSuporte(el) {
  const volta = h("button", "ad-bt", "← Denúncias"); volta.type = "button"; volta.addEventListener("click", () => { filtroDen = "nova"; C.irPara("denuncias"); });
  el.appendChild(cab("Reportes do suporte", "", volta));
  if (!pode("moderar")) { el.appendChild(h("div", "ad-aviso-papel", "Só a moderação e os donos veem os reportes do suporte.")); return; }
  const kp = h("div", "ad-kpis");
  const notas = D.notasSuporte.filter((n) => n.nota >= 1);
  const media = notas.length ? notas.reduce((a, n) => a + n.nota, 0) / notas.length : 0;
  kp.append(
    destaque({ rotulo: "Reportes novos", valor: D.reportes.filter((r) => r.status === "novo").length }),
    destaque({ rotulo: "Sobre atendimentos", valor: D.reportes.filter((r) => r.tipo === "atendimento").length }),
    destaque({ rotulo: "Pessoas reportadas pela equipe", valor: D.reportes.filter((r) => r.tipo === "usuario").length }),
    destaque({ rotulo: "Nota média do atendimento", valor: notas.length ? media : null, formato: notaTxt, dica: `${notas.length} ${notas.length === 1 ? "avaliação" : "avaliações"}` })
  );
  el.appendChild(kp);
  const fil = chips([["novo", `Novos (${D.reportes.filter((r) => r.status === "novo").length})`], ["em_analise", "Em análise"], ["resolvido", "Resolvidos"], ["descartado", "Descartados"], ["todos", "Todos"]], filtroRep, (v) => { filtroRep = v; pintar(); });
  fil.style.marginBottom = "12px";
  const lista = h("div", "ad-lista"); el.append(fil, lista);
  function pintar() {
    const l = D.reportes.filter((r) => filtroRep === "todos" || r.status === filtroRep).sort((a, b) => ms(b.criadoEm) - ms(a.criadoEm));
    emPaginas(lista, l, item, "Nenhum reporte aqui.");
  }
  const link = (uid, nome) => { const a = h("a", null, nome || pessoa(uid).nome || uid); a.href = "#"; a.addEventListener("click", (e) => { e.preventDefault(); abrirFicha(uid); }); return a; };
  function item(r) {
    const c = h("article", "ad-item");
    const top = h("div", "cab");
    top.append(selo(r.tipo === "atendimento" ? "Atendimento reportado" : "Pessoa reportada pela equipe", r.tipo === "atendimento" ? "atencao" : "serio"),
      selo(MOTIVOS_REP[r.motivo] || r.motivo, ["dados", "ameaca", "golpe", "grosseria"].includes(r.motivo) ? "critico" : "neutro"),
      selo(protocolo(r.chamadoId), "info"));
    if (r.status === "novo") top.append(espera(r.criadoEm, 24));
    top.append(h("span", "quando", dataHora(r.criadoEm)));
    const quem = h("div", "meta");
    if (r.tipo === "atendimento") quem.append("Reportado por ", link(r.autorId), r.alvoId ? " · atendente: " : " · ainda sem atendente", ...(r.alvoId ? [h("b", null, nomeEquipe(r.alvoId))] : []));
    else quem.append("Pessoa: ", link(r.alvoId, r.alvoNome), " · reportada por ", h("b", null, nomeEquipe(r.autorId)));
    c.append(top, h("strong", null, r.assunto || "Chamado"), quem);
    if (r.detalhe) c.appendChild(h("div", "trecho", r.detalhe));
    if (r.status !== "novo") c.appendChild(h("div", "meta", `${{ em_analise: "Em análise", resolvido: "Resolvido", descartado: "Descartado" }[r.status] || r.status}${r.analisadaPor ? " por " + nomeEquipe(r.analisadaPor) : ""}${r.nota ? " · " + r.nota : ""}`));
    const ac = h("div", "ad-acoes");
    const ch = D.suporte.find((x) => x.id === r.chamadoId);
    if (ch) ac.append(btn("Ver conversa", "", () => abrirChamadoSuporte?.(ch)));
    if (r.status === "novo") ac.append(btn("Em análise", "", () => atualizarRep(r, { status: "em_analise" })));
    if (r.status === "novo" || r.status === "em_analise") {
      ac.append(btn("Descartar", "", async () => { const v = await modal({ titulo: "Descartar reporte", campos: [{ nome: "nota", rotulo: "Por quê? (só a moderação vê)", tipo: "textarea" }], botao: "Descartar" }); if (v) await atualizarRep(r, { status: "descartado", nota: v.nota }); }));
      ac.append(btn("Resolver", "pri", async () => { const v = await modal({ titulo: "Resolver reporte", campos: [{ nome: "nota", rotulo: "O que foi feito? (só a moderação vê)", tipo: "textarea" }], botao: "Resolver" }); if (v) await atualizarRep(r, { status: "resolvido", nota: v.nota }); }));
    }
    c.appendChild(ac);
    return c;
  }
  async function atualizarRep(r, mud) {
    await fnMod("reporte", { id: r.id, ...mud });
    Object.assign(r, mud, { analisadaPor: C.eu.uid, analisadaEm: { toMillis: () => Date.now() } });
    toast("Reporte atualizado"); pintar();
  }
  pintar();
}
let abrirChamadoSuporte = null; // ligado pela seção Suporte (abrir a conversa a partir de um reporte)
// Abrir um chamado de qualquer lugar do painel (cartão "#PROTOCOLO" no chat da equipe).
C.abrirChamado = (s) => { C.irPara("suporte:todos"); setTimeout(() => abrirChamadoSuporte?.(s), 60); };

// "Cobrar resposta" das reclamações: a última cobrança de cada uma (admin_log, acao cobrar_reclamacao).
let cobrancasP = null;
function lerCobrancas() {
  const { fb } = C;
  return (cobrancasP ||= fb.getDocs(fb.query(fb.collection(fb.db, "admin_log"), fb.where("acao", "==", "cobrar_reclamacao"), fb.limit(2000))).then((s) => {
    const m = new Map();
    s.docs.forEach((d) => { const x = d.data(); const id = (String(x.detalhe || "").match(/^queixa:([\w-]+)/) || [])[1]; if (id && (!m.has(id) || ms(x.em) > ms(m.get(id).em))) m.set(id, x); });
    return m;
  }).catch((e) => { cobrancasP = null; console.warn("Cobranças:", e.code || e); return new Map(); }));
}

// ======================================================= SUPORTE
let filtroSup = "aberto";
let filaSup = "todas";
export function suporte(el) {
  el.appendChild(cab("Suporte", ""));
  const notaDe = (id) => D.notasSuporte.find((n) => n.id === id);
  const notas = D.notasSuporte.filter((n) => n.nota >= 1);
  const nivelDe = (s) => nivelPlano(D.planos.get(s.uid));
  const abertos = D.suporte.filter((s) => s.status === "aberto");
  const atrasados = abertos.filter((s) => situacaoPrazo(s, nivelDe(s))?.atrasado);
  const urgentes = abertos.filter((s) => prioridadeChamado(s, nivelDe(s)) === "urgente");
  // Tempo da 1ª resposta (últimos 30 dias, chamados que já têm a hora gravada).
  const comPrim = D.suporte.filter((s) => s.primeiraRespostaEm && ms(s.criadoEm) > agora() - 30 * DIA);
  const mediaH = comPrim.length ? comPrim.reduce((a, s) => a + Math.max(0, ms(s.primeiraRespostaEm) - ms(s.criadoEm)), 0) / comPrim.length / 3600e3 : null;
  const meuPapel = D.admins.find((a) => a.id === C.eu.uid)?.papel || "suporte";
  const escMeu = (s) => s.status !== "fechado" && ((s.escalonadoPara === "donos" && meuPapel === "dono") || (s.escalonadoPara === "moderacao" && (meuPapel === "moderacao" || meuPapel === "dono")));
  const kp = h("div", "ad-kpis");
  kp.append(
    destaque({ rotulo: "Na fila", valor: abertos.filter((s) => !s.responsavel).length, dica: `${abertos.length} esperando a equipe` }),
    destaque({ rotulo: "Prazo estourado", valor: atrasados.length, dica: atrasados.length ? "responda estes primeiro" : "tudo no prazo" }),
    destaque({ rotulo: "Urgentes (golpe)", valor: urgentes.length, dica: "prazo de 2 h" }),
    destaque({ rotulo: "1ª resposta (média)", valor: mediaH, formato: (v) => (v == null ? "—" : v < 1 ? `${Math.round(v * 60)} min` : `${v.toFixed(1).replace(".", ",")} h`), dica: `${comPrim.length} chamados em 30 dias` }),
    destaque({ rotulo: "Comigo", valor: D.suporte.filter((s) => s.responsavel === C.eu.uid && s.status !== "fechado").length }),
    destaque({ rotulo: "Nota do atendimento", valor: notas.length ? notas.reduce((a, n) => a + n.nota, 0) / notas.length : null, formato: notaTxt, dica: `${notas.length} ${notas.length === 1 ? "avaliação" : "avaliações"}` })
  );
  el.appendChild(kp);
  // "Pegar o próximo": o chamado mais urgente da fila (do setor escolhido) vai para você, travado numa transação.
  const proximo = h("div", "ad-sup-proximo");
  const btProx = btn("Pegar o próximo da fila", "pri", () => pegarProximo());
  // Quem está disponível agora (no painel e não em pausa ou fora do turno) para atender cada fila.
  const disp = D.admins.filter((a) => (C.statusDe ? C.statusDe(a.id) : C.online(a.id) && "disponivel") === "disponivel");
  const meuSt = STATUS[C.meuStatus] || STATUS.disponivel;
  const linhaDisp = h("small", "ad-sup-disp");
  linhaDisp.append(h("i", "ad-ponto " + meuSt.cls), document.createTextNode(`Você: ${meuSt.nome} · ${disp.length} ${disp.length === 1 ? "pessoa disponível" : "pessoas disponíveis"} agora`));
  // Filas (setores) com quantos esperam em cada uma.
  const filas = chips([["todas", `Todas as filas (${abertos.length})`], ...Object.entries(FILAS).map(([k, f]) => [k, `${f.nome} (${abertos.filter((s) => filaDe(s.categoria) === k).length})`])], filaSup, (v) => { filaSup = v; pintar(); }, "Fila");
  proximo.append(btProx, filas, linhaDisp);
  el.appendChild(proximo);
  const fil = chips([["aberto", `Esperando (${abertos.length})`], ["minhas", "Comigo"], ["livres", "Sem responsável"], ["atrasados", `Prazo estourado (${atrasados.length})`], ["escalados", `Escalados para mim (${D.suporte.filter(escMeu).length})`], ["respondido", "Respondidos"], ["fechado", "Fechados"], ["todos", "Todos"]], filtroSup, (v) => { filtroSup = v; pintar(); });
  fil.style.marginBottom = "12px";
  // Ritmo da equipe hoje: quantos cada atendente respondeu e quantos estão com ele.
  const hoje0 = new Date(new Date(agora() - 3 * 3600e3).toISOString().slice(0, 10) + "T00:00:00-03:00").getTime();
  const ritmo = h("details", "ad-sup-ritmo");
  const linhas = D.admins.map((a) => [a.id, D.suporte.filter((s) => s.atendidoPor === a.id && ms(s.atualizadoEm) >= hoje0).length, D.suporte.filter((s) => s.responsavel === a.id && s.status !== "fechado").length]).sort((x, y) => y[1] - x[1]);
  ritmo.append(h("summary", null, "Atendimento da equipe hoje"), ...linhas.map(([u, r, c]) => { const l = h("div", "ad-sup-ritmo-l"); l.append(avatar({ ...pessoa(u), nome: nomeEquipe(u) }), h("span", null, nomeEquipe(u)), h("b", null, `${r} respondidos`), h("small", null, `${c} com ${nomeEquipe(u).split(" ")[0]}`)); return l; }));
  const lista = h("div", "ad-lista"); el.append(fil, lista, ritmo);
  const CAT = { sos: "SOS urgente", conta: "Conta", pagamento: "Pagamento", golpe: "Golpe", denuncia: "Denúncia", contestacao: "Contestação", negocio: "Negócio", sugestao: "Sugestão", outro: "Outro" };
  const COR_PRIO = { urgente: "critico", alta: "atencao", normal: "neutro" };
  function pintar() {
    const abertoOu = (s) => s.status !== "fechado";
    const naFila = (s) => filaSup === "todas" || filaDe(s.categoria) === filaSup;
    const l = D.suporte.filter((s) => naFila(s) && (filtroSup === "todos" || (filtroSup === "minhas" ? s.responsavel === C.eu.uid && abertoOu(s) : filtroSup === "livres" ? !s.responsavel && abertoOu(s)
      : filtroSup === "atrasados" ? situacaoPrazo(s, nivelDe(s))?.atrasado : filtroSup === "escalados" ? escMeu(s) : s.status === filtroSup)))
      .sort((a, b) => (filtroSup === "fechado" || filtroSup === "todos" ? ms(b.atualizadoEm) - ms(a.atualizadoEm) : ordemFila(a, b, nivelDe)));
    emPaginas(lista, l, (s) => {
      const c = h("article", "ad-item clicavel"); c.dataset.item = `suporte:${s.id}`; c.tabIndex = 0;
      const top = h("div", "cab"); const pr = prioridadeChamado(s, nivelDe(s)), pz = situacaoPrazo(s, nivelDe(s));
      top.append(selo(PRIO_SUP[pr].nome, COR_PRIO[pr]), selo(FILAS[filaDe(s.categoria)].nome, "neutro so-pc"), selo(CAT[s.categoria] || s.categoria, s.categoria === "sos" ? "critico" : s.categoria === "contestacao" || s.categoria === "golpe" ? "serio" : "neutro"), selo(s.status === "aberto" ? "Esperando a equipe" : s.status === "respondido" ? "Respondido" : "Fechado", s.status === "aberto" ? "atencao" : s.status === "respondido" ? "info" : "neutro"));
      if (pz) top.append(selo(pz.texto, pz.atrasado ? "critico" : pz.perto ? "atencao" : "neutro"));
      if (s.escalonadoPara) top.append(selo(`Escalado: ${s.escalonadoPara === "donos" ? "donos" : "moderação"}`, "serio"));
      if (proSup(s)) top.append(selo("PRO · prioridade", "info"));
      if (s.abertoPor) top.append(selo(`Aberto pela equipe (${nomeEquipe(s.abertoPor)})`, "info"));
      if (s.status !== "fechado") top.append(seloResp(s));
      if (s.status === "aberto" && s.ultimaDe === "usuario" && s.atendidoPor) top.append(selo("Nova mensagem da pessoa", "info"));
      const nt = notaDe(s.id); if (nt) top.append(selo(`${"★".repeat(nt.nota)} ${nt.nota}/5`, nt.nota <= 2 ? "critico" : "bom"));
      top.append(selo(protocolo(s.id), "neutro"));
      top.append(h("span", "quando", relativo(s.atualizadoEm)));
      c.append(top, h("strong", null, s.assunto), h("div", "meta", `${pessoa(s.uid).nome || s.nome || s.uid} · aberto em ${dataHora(s.criadoEm)}`));
      if (s.status !== "fechado") c.appendChild(controlesResp("suporte", s, { aoMudar: pintar }));
      c.addEventListener("click", (e) => { if (!e.target.closest("button,select,a")) abrirChamado(s); });
      c.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target === c) abrirChamado(s); });
      return c;
    }, "Nenhum chamado aqui.");
  }
  // Pega o próximo: busca os que esperam AGORA no servidor e tenta travar um por um (transação: se outra pessoa
  // pegou no mesmo segundo, passa para o seguinte).
  async function pegarProximo() {
    const { fb } = C;
    btProx.disabled = true;
    // Quem pega da fila está atendendo: volta para "Disponível" se estava em pausa ou fora do turno.
    if (C.meuStatus && C.meuStatus !== "disponivel") { C.mudarStatus?.("disponivel"); toast("Sua situação voltou para Disponível"); }
    try {
      const vivos = await fb.getDocs(fb.query(fb.collection(fb.db, "suporte"), fb.where("status", "==", "aberto"), fb.limit(500))).then((x) => x.docs.map((d) => ({ id: d.id, ...d.data() }))).catch(() => abertos);
      vivos.forEach((v) => { const i = D.suporte.findIndex((x) => x.id === v.id); if (i >= 0) Object.assign(D.suporte[i], v); else D.suporte.push(v); });
      const cands = D.suporte.filter((x) => x.status === "aberto" && !x.responsavel && (filaSup === "todas" || filaDe(x.categoria) === filaSup)).sort((a, b) => ordemFila(a, b, nivelDe));
      for (const s of cands.slice(0, 15)) {
        const ref = fb.doc(fb.db, "suporte", s.id);
        const ok = await fb.runTransaction(fb.db, async (tx) => {
          const d = await tx.get(ref);
          if (!d.exists() || d.data().responsavel || d.data().status !== "aberto") return false;
          tx.update(ref, { responsavel: C.eu.uid, responsavelNome: nomeEquipe(C.eu.uid), assumidoEm: fb.serverTimestamp() });
          return true;
        }).catch(() => false);
        if (!ok) continue;
        Object.assign(s, { responsavel: C.eu.uid, responsavelNome: nomeEquipe(C.eu.uid), assumidoEm: { toMillis: () => agora() } });
        registrar("suporte_pegar", s.uid, s.assunto, `suporte:${s.id}`).catch(() => {});
        pintar(); abrirChamado(s);
        return;
      }
      toast(filaSup === "todas" ? "Fila vazia: nenhum chamado esperando sem responsável." : `Nada esperando na fila ${FILAS[filaSup].nome}.`);
    } finally { btProx.disabled = false; }
  }
  // A equipe reporta a pessoa do chamado para a moderação (ofensas, ameaça, golpe...).
  async function reportarPessoa(s) {
    const v = await modal({ titulo: "Reportar à moderação", texto: "A moderação e os donos recebem o reporte com a conversa deste chamado.", campos: [
      { nome: "motivo", rotulo: "O que aconteceu", tipo: "select", opcoes: [["ofensa", "Ofendeu a equipe"], ["ameaca", "Ameaça"], ["golpe", "Tentativa de golpe"], ["spam", "Spam / abuso do suporte"], ["outro", "Outro"]] },
      { nome: "detalhe", rotulo: "Detalhes (opcional)", tipo: "textarea" }], botao: "Enviar reporte", perigo: true });
    if (!v) return;
    const { fb } = C;
    try {
      await fb.setDoc(fb.doc(fb.db, "reportes", `usuario_${s.id}_${C.eu.uid}`), { tipo: "usuario", chamadoId: s.id, assunto: String(s.assunto || "").slice(0, 120), autorId: C.eu.uid, alvoId: s.uid,
        alvoNome: String(pessoa(s.uid).nome || s.nome || "").slice(0, 80), motivo: v.motivo, ...(String(v.detalhe || "").trim() ? { detalhe: String(v.detalhe).trim().slice(0, 1000) } : {}), status: "novo", criadoEm: fb.serverTimestamp() });
      await registrar("reporte_novo", s.uid, `${protocolo(s.id)} ${MOTIVOS_REP[v.motivo] || v.motivo}`);
      toast("Reporte enviado para a moderação");
    } catch (e) { toast(e?.code === "permission-denied" ? "Os reportes ainda não estão liberados (falta publicar as regras)." : "Não foi possível reportar: " + (e.code || e.message)); }
  }
  const PRONTAS = [
    ["", "Respostas prontas…"],
    ["Olá! Recebemos seu chamado e já estamos verificando. Respondemos por aqui assim que tivermos novidades.", "Recebido, estamos verificando"],
    ["Olá! Já resolvemos. Pode tentar de novo? Se ainda der problema, responda aqui que continuamos.", "Resolvido, pode testar"],
    ["Olá! Para ajudar, preciso de mais detalhes: o que você estava fazendo, em qual página e, se possível, um print da tela.", "Pedir mais detalhes"],
    ["Olá! Analisamos sua contestação. A decisão foi mantida porque a conta descumpriu os Termos de Uso. Obrigado pela compreensão.", "Contestação negada"],
    ["Olá! Analisamos sua contestação e removemos a restrição da sua conta. Obrigado pela paciência.", "Contestação aceita"],
    ["Olá! Para a sua segurança, combine pagamentos e entregas sempre pelo chat do Help Floripa e desconfie de pedidos de pagamento adiantado.", "Dica de segurança"],
    ["Olá! Vamos encerrar este chamado. Se precisar de algo mais, é só abrir um novo. Obrigado!", "Encerrar"]
  ];
  abrirChamadoSuporte = (s) => abrirChamado(s);
  async function abrirChamado(s) {
    const { fb } = C;
    const item = `suporte:${s.id}`;
    if (!(await confirmarItem(s, item))) return;
    marcarItem(item, `Chamado: ${s.assunto}`);
    const fundo = h("div", "ad-modal-fundo"), cx = h("div", "ad-modal"); cx.style.width = "min(620px,100%)";
    const topoCh = h("div", "cab"); topoCh.append(seloResp(s)); const vendo = vendoAgora(item); if (vendo.length) topoCh.append(selo(`${vendo.join(", ")} também está aqui`, "atencao"));
    topoCh.prepend(selo(protocolo(s.id), "neutro"));
    { const nv = nivelPlano(D.planos.get(s.uid)), pr = prioridadeChamado(s, nv), pz = situacaoPrazo(s, nv);
      topoCh.append(selo(`Prioridade ${PRIO_SUP[pr].nome.toLowerCase()}`, pr === "urgente" ? "critico" : pr === "alta" ? "atencao" : "neutro"), selo(FILAS[filaDe(s.categoria)].nome, "neutro"));
      if (pz) topoCh.append(selo(pz.texto, pz.atrasado ? "critico" : "neutro"));
      if (s.escalonadoPara) topoCh.append(selo(`Escalado: ${s.escalonadoPara === "donos" ? "donos" : "moderação"}`, "serio")); }
    const nt = notaDe(s.id); if (nt) topoCh.append(selo(`Nota ${nt.nota}/5${nt.comentario ? " · " + nt.comentario.slice(0, 60) : ""}`, nt.nota <= 2 ? "critico" : "bom"));
    cx.append(topoCh, h("h3", null, s.assunto), h("p", null, `${pessoa(s.uid).nome || s.nome || s.uid}${s.email ? " · " + s.email : ""} · ${CAT[s.categoria] || s.categoria} · aberto em ${dataHora(s.criadoEm)}`));
    const chat = h("div", "ad-chat"); chat.appendChild(h("div", "ad-vazio", "Carregando..."));
    const txt = document.createElement("textarea"); txt.maxLength = 2000; txt.placeholder = "Escreva a resposta da equipe..."; Object.assign(txt.style, { width: "100%", minHeight: "90px", padding: "10px 12px", borderRadius: "10px", border: "1px solid var(--line)", background: "var(--input)" });
    const pr = document.createElement("select"); pr.className = "ad-sel-mini"; pr.setAttribute("aria-label", "Inserir resposta pronta");
    PRONTAS.forEach(([v, t]) => pr.appendChild(new Option(t, v)));
    // Respostas prontas da equipe (suporte_respostas), primeiro as do assunto deste chamado.
    const daEquipe = (D.respostasSup || []).slice().sort((a, b) => (b.categoria === s.categoria) - (a.categoria === s.categoria));
    if (daEquipe.length) { const g = document.createElement("optgroup"); g.label = "Da equipe"; daEquipe.forEach((r) => g.appendChild(new Option(r.titulo, r.texto))); pr.appendChild(g); }
    pr.addEventListener("change", () => { if (pr.value) { const nome = (pessoa(s.uid).nome || s.nome || "").split(" ")[0]; txt.value = (txt.value ? txt.value + "\n\n" : "") + (nome ? pr.value.replace(/^Olá!/, `Olá, ${nome}!`) : pr.value); pr.value = ""; txt.focus(); } });
    // Anexo da resposta (foto, vídeo com Storage ou PDF): um por mensagem.
    let anexo = null;
    const boxAnexo = h("div", "ad-anexo-previa");
    const inArq = document.createElement("input"); inArq.type = "file"; inArq.hidden = true;
    const pintarAnexo = () => boxAnexo.replaceChildren(...(anexo ? [previaAnexo(anexo, () => { anexo = null; pintarAnexo(); })] : []));
    const btAnexo = btn("Anexar foto ou PDF", "mini", () => { inArq.accept = aceitos(); inArq.click(); });
    inArq.addEventListener("change", async () => {
      const f = inArq.files?.[0]; inArq.value = ""; if (!f) return;
      try { toast("Preparando o anexo..."); anexo = await prepararAnexo(f, `suporte/equipe_${C.eu.uid}`); pintarAnexo(); }
      catch (e) { toast(e?.message || "Não foi possível usar esse arquivo."); }
    });
    const msgEquipe = (t) => ({ autorId: C.eu.uid, equipe: true, texto: t, ...(anexo ? { anexo } : {}), em: fb.serverTimestamp() });
    // Atualiza o chamado e grava a hora da 1ª resposta da equipe (métrica). Sem as regras novas, grava sem ela.
    const atualizarChamado = async (campos) => {
      const ref = fb.doc(fb.db, "suporte", s.id), prim = !s.primeiraRespostaEm && campos.ultimaDe === "equipe" && !s.abertoPor;
      try { await fb.updateDoc(ref, { ...campos, ...(prim ? { primeiraRespostaEm: fb.serverTimestamp() } : {}) }); if (prim) s.primeiraRespostaEm = { toMillis: () => agora() }; }
      catch (e) { if (!prim || e?.code !== "permission-denied") throw e; await fb.updateDoc(ref, campos); }
    };
    // Transferir de setor / trocar prioridade e escalar (regras novas; sem elas, avisa).
    // Transferir e escalar avisam o canal do setor no chat da equipe (com o cartão do chamado).
    const avisarCanal = (campos) => {
      const quem = nomeEquipe(C.eu.uid).split(" ")[0], tit = `${protocolo(s.id)} · ${String(s.assunto || "").slice(0, 80)}`;
      if (campos.categoria) return postarNaConversa(canalDaFila(filaDe(campos.categoria)), `↪ ${quem} transferiu para este setor (prioridade ${PRIO_SUP[campos.prioridade]?.nome.toLowerCase() || "normal"}): ${tit}`);
      if (campos.escalonadoPara === "moderacao") return postarNaConversa("moderacao", `⬆ ${quem} escalou para a moderação: ${tit}`);
      if (campos.escalonadoPara === "donos") {
        const donos = D.admins.filter((a) => a.papel === "dono" && a.id !== C.eu.uid);
        return postarNaConversa("equipe", `⬆ ${quem} escalou para os donos ${donos.map((a) => "@" + (a.nome || nomeEquipe(a.id)).split(" ")[0]).join(" ")}: ${tit}`, donos.map((a) => a.id));
      }
    };
    const mexerFila = async (campos, oQue) => {
      try { await fb.updateDoc(fb.doc(fb.db, "suporte", s.id), campos); Object.assign(s, campos); await registrar("suporte_fila", s.uid, `${protocolo(s.id)} · ${oQue}`, `suporte:${s.id}`); avisarCanal(campos); toast(oQue); fechar(); pintar(); }
      catch (e) { toast(e?.code === "permission-denied" ? "Transferir e escalar começam a funcionar quando as regras novas forem publicadas." : "Não foi possível: " + (e.code || e.message)); }
    };
    const transferir = async () => {
      const v = await modal({ titulo: "Transferir o chamado", texto: "Muda o setor (assunto) e a prioridade. O prazo passa a contar pela nova prioridade.", campos: [
        { nome: "categoria", rotulo: "Setor / assunto", tipo: "select", valor: s.categoria, opcoes: Object.entries(CAT).map(([k, n]) => [k, `${n} · fila ${FILAS[filaDe(k)].nome}`]) },
        { nome: "prioridade", rotulo: "Prioridade", tipo: "select", valor: prioridadeChamado(s, nivelPlano(D.planos.get(s.uid))), opcoes: Object.entries(PRIO_SUP).map(([k, p]) => [k, `${p.nome} (resposta em até ${p.horas} h)`]) }], botao: "Transferir" });
      if (v) mexerFila({ categoria: v.categoria, prioridade: v.prioridade }, `Transferido para ${CAT[v.categoria]} (${PRIO_SUP[v.prioridade].nome.toLowerCase()})`);
    };
    const escalar = async () => {
      const v = await modal({ titulo: "Escalar o chamado", texto: "Para casos que você não pode resolver: a moderação (contas, conteúdo, golpes) ou os donos (pagamentos, planos, exceções) veem em \"Escalados para mim\".", campos: [
        { nome: "para", rotulo: "Para quem", tipo: "select", valor: s.escalonadoPara || "moderacao", opcoes: [["moderacao", "Moderação"], ["donos", "Donos do Help Floripa"], ["", "Tirar o escalonamento"]] }], botao: "Escalar" });
      if (v) mexerFila({ escalonadoPara: v.para }, v.para ? `Escalado para ${v.para === "donos" ? "os donos" : "a moderação"}` : "Escalonamento retirado");
    };
    // Mandar o chamado (como cartão) para um canal ou para alguém da equipe.
    const enviarParaEquipe = async () => {
      const papelEu = D.admins.find((a) => a.id === C.eu.uid)?.papel || "suporte";
      const destinos = [["equipe", "# Geral (toda a equipe)"], ...CANAIS.filter((c) => !c.soDonos || papelEu === "dono").map((c) => [c.id, `# ${c.nome}`]),
        ...D.admins.filter((a) => a.id !== C.eu.uid).map((a) => { const st = C.statusDe?.(a.id); return [idPar(C.eu.uid, a.id), `${a.nome || nomeEquipe(a.id)}${st ? " · " + STATUS[st].nome.toLowerCase() : ""}`]; })];
      const v = await modal({ titulo: "Enviar para a equipe", texto: "O chamado vai como cartão no chat (quem tocar abre direto).", campos: [
        { nome: "para", rotulo: "Para", tipo: "select", valor: canalDaFila(filaDe(s.categoria)), opcoes: destinos },
        { nome: "nota", rotulo: "Mensagem (opcional)", tipo: "textarea", max: 500, dica: "Ex.: Pode olhar este? A pessoa mandou o comprovante." }], botao: "Enviar" });
      if (!v) return;
      const ok = await postarNaConversa(v.para, `${v.nota ? v.nota + " " : ""}${protocolo(s.id)} · ${String(s.assunto || "").slice(0, 80)}`);
      toast(ok ? "Chamado enviado no chat da equipe" : "Não foi possível enviar. Os canais por setor precisam das regras novas; use o Geral ou uma conversa individual.");
    };
    const salvarPronta = async () => {
      const t = txt.value.trim(); if (t.length < 2) { toast("Escreva a resposta no campo e depois salve."); return; }
      const v = await modal({ titulo: "Salvar como resposta pronta", texto: "Fica disponível para toda a equipe em \"Respostas prontas\".", campos: [{ nome: "titulo", rotulo: "Nome da resposta", max: 60, obrigatorio: true, valor: t.slice(0, 40) }], botao: "Salvar" });
      if (!v) return;
      try {
        const dados = { titulo: v.titulo.trim().slice(0, 60), texto: t.slice(0, 2000), categoria: s.categoria, autorId: C.eu.uid, autorNome: nomeEquipe(C.eu.uid), em: fb.serverTimestamp() };
        const ref = await fb.addDoc(fb.collection(fb.db, "suporte_respostas"), dados);
        (D.respostasSup ||= []).push({ id: ref.id, ...dados }); toast("Resposta pronta salva para a equipe");
      } catch (e) { toast(e?.code === "permission-denied" ? "As respostas da equipe começam a funcionar quando as regras novas forem publicadas." : "Não foi possível salvar."); }
    };
    const ac = h("div", "ad-acoes");
    const fechar = () => { fundo.remove(); marcarItem(null); };
    ac.append(btn("Ver ficha", "", () => { fechar(); abrirFicha(s.uid); }), btn(s.status === "fechado" ? "Reabrir" : "Fechar chamado", "", async () => {
      const novo = s.status === "fechado" ? "aberto" : "fechado";
      await fb.updateDoc(fb.doc(fb.db, "suporte", s.id), { status: novo, atualizadoEm: fb.serverTimestamp(), ultimaDe: "equipe", atendidoPor: C.eu.uid });
      s.status = novo; await registrar("suporte_" + novo, s.uid, s.assunto, `suporte:${s.id}`); toast("Chamado atualizado"); fechar(); pintar();
    }), btn("Reportar à moderação", "perigo", () => reportarPessoa(s)), btn("Sair", "", fechar), btn("Responder e encerrar", "", async () => {
      const t = txt.value.trim(); if (!t && !anexo) { toast("Escreva a resposta."); return; }
      await fb.addDoc(fb.collection(fb.db, "suporte", s.id, "mensagens"), msgEquipe(t));
      await atualizarChamado({ status: "fechado", atualizadoEm: fb.serverTimestamp(), ultimaDe: "equipe", atendidoPor: C.eu.uid });
      s.status = "fechado"; await registrar("suporte_resposta", s.uid, s.assunto, `suporte:${s.id}`); await registrar("suporte_fechado", s.uid, s.assunto, `suporte:${s.id}`); toast("Resposta enviada e chamado encerrado"); fechar(); pintar();
    }), btn("Responder", "pri", async () => {
      const t = txt.value.trim(); if (!t && !anexo) { toast("Escreva a resposta."); return; }
      await fb.addDoc(fb.collection(fb.db, "suporte", s.id, "mensagens"), msgEquipe(t));
      const assumir = !s.responsavel ? { responsavel: C.eu.uid, responsavelNome: nomeEquipe(C.eu.uid), assumidoEm: fb.serverTimestamp() } : {};
      await atualizarChamado({ status: "respondido", atualizadoEm: fb.serverTimestamp(), ultimaDe: "equipe", atendidoPor: C.eu.uid, ...assumir });
      if (assumir.responsavel) Object.assign(s, { responsavel: C.eu.uid, responsavelNome: assumir.responsavelNome });
      // A pessoa é avisada pelas Notificações, pelo sino e por Mensagens (Suporte Help Floripa).
      s.status = "respondido"; await registrar("suporte_resposta", s.uid, s.assunto, `suporte:${s.id}`); toast("Resposta enviada"); fechar(); pintar();
    }));
    const linhaAnexo = h("div", "ad-anexo-linha"); linhaAnexo.append(btAnexo, inArq, btn("Salvar como resposta pronta", "", salvarPronta));
    const fila = h("div", "ad-acoes ad-sup-fila-acoes"); fila.append(btn("Transferir / prioridade", "", transferir), btn("Escalar", "", escalar), btn("Enviar para a equipe", "", enviarParaEquipe));
    // Notas internas: só a equipe vê (a pessoa do chamado nunca vê).
    const notasBox = h("details", "ad-sup-notas"); notasBox.appendChild(h("summary", null, "Notas internas (só a equipe vê)"));
    const notasLista = h("div", "ad-sup-notas-l"), notaTxt = document.createElement("textarea"); notaTxt.maxLength = 1000; notaTxt.placeholder = "Ex.: Já pedi o comprovante; golpe parecido com a denúncia #ABC123...";
    const pintarNotas = (l) => notasLista.replaceChildren(...(l.length ? l.map((n) => { const d = h("div", "ad-sup-nota"); d.append(h("b", null, n.nome || nomeEquipe(n.autorId)), h("span", null, n.texto), h("small", null, dataHora(n.em))); return d; }) : [h("div", "ad-vazio", "Nenhuma nota ainda.")]));
    notasBox.append(notasLista, notaTxt, btn("Salvar nota", "", async () => {
      const t = notaTxt.value.trim(); if (!t) return;
      try { await fb.addDoc(fb.collection(fb.db, "suporte", s.id, "notas"), { autorId: C.eu.uid, nome: nomeEquipe(C.eu.uid), texto: t.slice(0, 1000), em: fb.serverTimestamp() }); notaTxt.value = ""; carregarNotas(); }
      catch (e) { toast(e?.code === "permission-denied" ? "As notas internas começam a funcionar quando as regras novas forem publicadas." : "Não foi possível salvar a nota."); }
    }));
    const carregarNotas = () => fb.getDocs(fb.query(fb.collection(fb.db, "suporte", s.id, "notas"), fb.orderBy("em", "asc"))).then((x) => { pintarNotas(x.docs.map((d) => d.data({ serverTimestamps: "estimate" }))); if (x.size) { notasBox.open = true; notasBox.querySelector("summary").textContent = `Notas internas (${x.size}) · só a equipe vê`; } }).catch(() => pintarNotas([]));
    carregarNotas();
    // À vista: a conversa, a resposta e os dois jeitos de responder. O resto fica no ⋯ (no alto, ao lado do fechar).
    const [bFicha, bStatus, bRep, bSair, bEnc, bResp] = ac.children, bPronta = linhaAnexo.lastElementChild; bSair.classList.add("no-mais");
    const x = h("button", "ad-icone ad-ch-x"); x.type = "button"; x.setAttribute("aria-label", "Fechar"); x.innerHTML = '<svg class="i s"><use href="#i-fechar"/></svg>'; x.addEventListener("click", fechar);
    const alto = h("div", "ad-ch-alto"); alto.append(cx.querySelector("h3"), botaoMais([bFicha, ...fila.children, bPronta, bStatus, bRep]), x); cx.prepend(alto);
    linhaAnexo.prepend(pr);
    cx.append(chat, notasBox, fila, txt, boxAnexo, linhaAnexo, ac); fundo.appendChild(cx); document.body.appendChild(fundo);
    fundo.addEventListener("click", (e) => { if (e.target === fundo) fechar(); });
    const msgs = await fb.getDocs(fb.query(fb.collection(fb.db, "suporte", s.id, "mensagens"), fb.orderBy("em", "asc"))).catch(() => ({ docs: [] }));
    chat.replaceChildren(...msgs.docs.map((d) => { const m = d.data(); const b = h("div", "ad-msg" + (m.equipe ? " equipe" : ""), m.texto || ""); const ax = blocoAnexo(m.anexo); if (ax) b.appendChild(ax); b.appendChild(h("small", null, `${m.equipe ? `Suporte Help Floripa (${nomeEquipe(m.autorId)})` : pessoa(s.uid).nome || "Usuário"} · ${dataHora(m.em)}`)); return b; }));
    if (!msgs.docs.length) chat.appendChild(h("div", "ad-vazio", "Sem mensagens."));
    chat.scrollTop = chat.scrollHeight;
  }
  pintar();
}

// Atendimento prioritário (planos Pro e Premium): os chamados de quem tem o plano ativo sobem na fila.
const proSup = (s) => (nivelPlano(D.planos.get(s.uid)) >= 2 ? 1 : 0);
// ======================================================= PLANOS (Plus, Pro e Premium · Pix manual) — só donos
let filtroPlanos = "pendente";
const reaisPl = (v) => Number(v || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const nMeses = (m) => `${m} ${Number(m) === 1 ? "mês" : "meses"}`;
const nomeMes = (k) => { const [a, m] = k.split("-").map(Number); return new Date(a, m - 1, 15).toLocaleDateString("pt-BR", { month: "short", year: "2-digit" }).replace(".", ""); };
// Dinheiro: com tudo lido, soma aqui (na hora em que um pagamento é confirmado); passou do que o painel lê ao abrir, o
// servidor soma (painel_resumo). Um pagamento por linha: só os últimos, na tela.
function receitaDaqui() {
  const r = novaReceita({ nivelPlano, PLANOS });
  D.planosPedidos.forEach(r.pedido); D.planosNeg.forEach((n) => r.negociacao({ ...n, uid: n.uid || n.id })); D.planos.forEach(r.plano);
  return r.fim();
}
const ultimosPagamentos = () => [
  ...D.planosPedidos.filter((p) => p.status === "pago").map((p) => ({ em: p.decididoEm, valor: Number(p.valor) || 0, plano: p.plano || "pro", uid: p.uid, origem: p.negociacaoId ? "Negociação" : "" })),
  ...D.planosNeg.filter((n) => n.status === "aprovado" && Number(n.valorAcordado) > 0 && !n.pedidoId).map((n) => ({ em: n.decididoEm, valor: Number(n.valorAcordado) || 0, plano: n.planoConcedido || n.plano, uid: n.uid || n.id, origem: "Negociação" }))
].filter((e) => ms(e.em)).sort((a, b) => ms(b.em) - ms(a.em)).slice(0, 30);
export function planos(el) {
  if (!pode("dono")) { el.appendChild(h("div", "ad-vazio", "Só os donos do Help Floripa veem os planos e a receita.")); return; }
  // Muitos pedidos: os totais vêm do servidor.
  if (["planos_pedidos", "planos_negociacoes", "planos"].some((n) => D.parcial?.[n])) comResumo(el, ["br"], (r) => desenharPlanos(el, r.x.rec || receitaDaqui()));
  else desenharPlanos(el, receitaDaqui());
}
function desenharPlanos(el, rec) {
  el.appendChild(cab("Planos e receita", ""));
  const pedidos = [...D.planosPedidos].sort((a, b) => ms(b.criadoEm) - ms(a.criadoEm));
  const pend = pedidos.filter((p) => p.status === "pendente").sort((a, b) => ms(a.criadoEm) - ms(b.criadoEm));
  const negs = [...D.planosNeg].sort((a, b) => ms(b.criadoEm) - ms(a.criadoEm));
  const negAbertas = negs.filter((n) => n.status === "novo" || n.status === "em_conversa" || n.status === "aguardando_pagamento");
  const ativos = [...D.planos.entries()].filter(([, p]) => nivelPlano(p) > 0).map(([uid, p]) => ({ uid, ...p })).sort((a, b) => ms(a.ate) - ms(b.ate));
  const P30 = periodo(30), recebido = somaDias(rec.d, P30.de, P30.ate) / 100, nAtivos = Object.values(rec.ativos).reduce((a, b) => a + b, 0);
  // Dinheiro que caiu e não ligou plano (functions/pagamentos.js, anotarOcorrencia): devolver ou acertar com a pessoa.
  const ocorrencias = pedidos.flatMap((p) => Object.entries(p.ocorrencias || {}).map(([id, o]) => ({ p, id, ...o }))).sort((a, b) => ms(b.em) - ms(a.em));
  const ocAbertas = ocorrencias.filter((o) => o.situacao === "aberta");
  if (!ocorrencias.length && filtroPlanos === "resolver") filtroPlanos = "pendente";
  const kp = h("div", "ad-kpis");
  if (ocAbertas.length) kp.append(destaque({ rotulo: "Pagamentos a resolver", valor: ocAbertas.length, alerta: true, dica: reaisPl(ocAbertas.reduce((t, o) => t + (Number(o.valor) || 0), 0)) }));
  kp.append(destaque({ rotulo: "Esperando o Pix", valor: pend.length, alerta: pend.some((p) => ms(p.criadoEm) < agora() - 2 * DIA) }),
    destaque({ rotulo: "Negociações abertas", valor: negAbertas.length, alerta: negAbertas.some((n) => n.status === "novo" && ms(n.criadoEm) < agora() - 3 * DIA) }),
    destaque({ rotulo: "Planos ativos", valor: nAtivos, dica: ORDEM_PLANOS.map((k) => `${num(rec.ativos[k] || 0)} ${PLANOS[k].nome}`).join(" · ") + (rec.teste ? ` · ${num(rec.teste)} em teste grátis` : "") }),
    destaque({ rotulo: "Recebido em 30 dias", valor: Math.round(recebido), formato: () => reaisPl(recebido) }),
    destaque({ rotulo: "Vencem em 7 dias", valor: rec.vencem }));
  el.appendChild(kp);
  const fil = chips([...(ocorrencias.length ? [["resolver", `A resolver (${ocAbertas.length})`]] : []), ["pendente", `Esperando (${pend.length})`], ["negociacoes", `Negociações (${negAbertas.length})`], ["ativos", `Ativos (${num(nAtivos)})`], ["historico", "Histórico"], ["receita", "Receita"]], filtroPlanos, (v) => { filtroPlanos = v; pintar(); });
  fil.style.marginBottom = "12px";
  const lista = h("div", "ad-lista"); el.append(fil, lista);
  function pintar() {
    const { fb } = C, ped = fb.collection(fb.db, "planos_pedidos");
    if (filtroPlanos === "pendente") emPaginas(lista, pend, cartaoPedido, "Nenhum pedido esperando o pagamento.");
    else if (filtroPlanos === "resolver") emPaginas(lista, [...ocAbertas, ...ocorrencias.filter((o) => o.situacao !== "aberta")], cartaoOcorrencia, "Nada para resolver.");
    else if (filtroPlanos === "negociacoes") emPaginas(lista, [...negAbertas, ...negs.filter((n) => !negAbertas.includes(n))], cartaoNeg, "Nenhum pedido de condição especial, parceria ou negociação.");
    else if (filtroPlanos === "receita") lista.replaceChildren(receita());
    // Muitos: a página vem do servidor quando a pessoa avança.
    else if (filtroPlanos === "ativos") { if (D.parcial?.planos) doServidor((dep) => fb.query(fb.collection(fb.db, "planos"), fb.where("ate", ">", fb.Timestamp.fromMillis(agora() - TOLERANCIA_DIAS * DIA)), fb.orderBy("ate"), ...dep, fb.limit(30)), (p) => nivelPlano(p), (p) => cartaoAtivo({ uid: p.id, ...p })); else emPaginas(lista, ativos, cartaoAtivo, "Nenhum negócio com plano pago ativo."); }
    else if (D.parcial?.planos_pedidos) doServidor((dep) => fb.query(ped, fb.orderBy("criadoEm", "desc"), ...dep, fb.limit(30)), (p) => p.status !== "pendente", cartaoPedido);
    else emPaginas(lista, pedidos.filter((p) => p.status !== "pendente"), cartaoPedido, "Nada por aqui ainda.");
  }
  function doServidor(consulta, serve, cartaoDe) {
    let cursor = null; const corpo = h("div", "ad-lista"), { fb } = C;
    const pg = paginar({ por: 15, desenhar: (l) => corpo.replaceChildren(...(!l ? [h("div", "ad-vazio", "Carregando…")] : l.length ? l.map(cartaoDe) : [h("div", "ad-vazio", "Nada por aqui ainda.")])),
      ler: async () => { const s2 = await fb.getDocs(consulta(cursor ? [fb.startAfter(cursor)] : [])); cursor = s2.docs.at(-1) || cursor; const itens = s2.docs.map((d) => ({ id: d.id, ...d.data() })).filter(serve); await carregarPessoas(itens.map((p) => p.uid || p.id)); return { itens, fim: s2.size < 30 }; } });
    lista.replaceChildren(corpo, pg.nav); pg.ir(0);
  }
  const ST = { pendente: ["Esperando o Pix", "atencao"], pago: ["Pago e ativado", "bom"], recusado: ["Recusado", "serio"], cancelado: ["Cancelado pela pessoa", "neutro"] };
  const MOTIVO_OC = {
    encerrado: ["Pago depois de cancelado ou recusado", "O pedido já estava encerrado quando o dinheiro caiu: o plano não foi ligado. Devolva o valor no Mercado Pago."],
    duplicado: ["Pago duas vezes", "Este pedido já tinha sido pago por outro pagamento. Devolva este valor no Mercado Pago."],
    manual: ["Conferir: pedido confirmado à mão", "Este pagamento caiu num pedido que a equipe já tinha confirmado no painel. Veja no extrato se é o mesmo pagamento ou se veio em dobro."],
    valor: ["Valor diferente do pedido", "O valor pago não é o do pedido: o plano não foi ligado. Devolva ou acerte com a pessoa."],
    negociacao: ["A condição especial mudou", "A negociação não esperava mais este pagamento: o plano não foi ligado. Devolva ou acerte com a pessoa."],
    estorno: ["Pagamento devolvido ou contestado", "O pagamento que ligou o plano voltou para a pessoa. O plano continua ativo: decida se encerra (aba Ativos)."]
  };
  function cartaoOcorrencia(o) {
    const c = h("article", "ad-item"), aberta = o.situacao === "aberta", [tit, expl] = MOTIVO_OC[o.motivo] || ["Pagamento para conferir", ""];
    c.dataset.item = `ocorrencia:${o.id}`;
    const top = h("div", "cab"); top.append(pessoaCel({ ...pessoa(o.p.uid), nome: pessoa(o.p.uid).nome || o.p.nome }, o.p.email || ""),
      selo(...(aberta ? ["A resolver", "serio"] : o.situacao === "devolvida" ? ["Devolvido", "bom"] : ["Conferido", "neutro"])), h("span", "quando", relativo(o.em)));
    c.append(top, h("strong", null, `${tit} · ${reaisPl(o.valor)}`), h("div", "meta", `Pagamento ${o.id} no Mercado Pago · ${o.meio === "pix" ? "Pix" : "cartão"} · pedido #${String(o.p.id).slice(-6).toUpperCase()} (${nomePlano(o.p.plano)}, ${ST[o.p.status]?.[0] || o.p.status}) · ${dataHora(o.em)}`));
    if (aberta && expl) c.appendChild(h("div", "ad-vf-alerta", expl));
    if (!aberta) c.appendChild(h("div", "meta", `Resolvido${o.resolvidaEm ? " · " + dataHora(o.resolvidaEm) : ""}${o.resolvidaPor ? " · " + nomeEquipe(o.resolvidaPor) : ""}${o.obs ? " · " + o.obs : ""}`));
    const ac = h("div", "ad-acoes");
    if (aberta) ac.append(...(o.motivo === "estorno" ? [] : [btn("Já devolvi o dinheiro", "pri", () => resolverOc(o, "devolvida"))]), btn("Resolver de outro jeito", "", () => resolverOc(o, "conferida")));
    ac.appendChild(btn("Ver ficha", "", () => abrirFicha(o.p.uid)));
    c.appendChild(ac);
    return c;
  }
  async function resolverOc(o, situacao) {
    const dev = situacao === "devolvida";
    const v = await modal({ titulo: dev ? "O dinheiro já foi devolvido?" : "Como foi resolvido?", texto: dev ? `Confirme só depois de devolver ${reaisPl(o.valor)} no Mercado Pago (pagamento ${o.id}). A pessoa recebe um aviso da devolução.` : "Só a equipe vê esta anotação.",
      campos: [{ nome: "obs", rotulo: dev ? "Recado para a pessoa (opcional)" : "O que foi feito", tipo: "textarea", max: 300, obrigatorio: !dev }], botao: dev ? "Já devolvi" : "Marcar como resolvido" });
    if (!v) return;
    const obs = String(v.obs || "").trim().slice(0, 300);
    await fnPlanos("resolverOcorrencia", { id: o.p.id, pagamento: o.id, situacao, obs });
    Object.assign(o.p.ocorrencias[o.id], { situacao, obs, resolvidaPor: C.eu.uid, resolvidaEm: { toMillis: () => agora() } });
    toast("Pagamento resolvido"); C.irPara("planos");
  }
  const faltaTxt = (p) => { const f = diasRestantes(p); return f <= 0 ? "vence hoje" : `falta${f === 1 ? "" : "m"} ${f} ${f === 1 ? "dia" : "dias"}`; };
  function cartaoPedido(p) {
    const c = h("article", "ad-item"); c.dataset.item = `plano:${p.id}`;
    const top = h("div", "cab"); top.append(pessoaCel({ ...pessoa(p.uid), nome: pessoa(p.uid).nome || p.nome }, p.email || ""));
    top.append(selo(...(ST[p.status] || [p.status, ""])), h("span", "quando", relativo(p.criadoEm)));
    c.appendChild(top);
    const negP = negDoPedido(p);
    c.append(h("strong", null, p.negociacaoId ? `${nomePlano(p.plano || "pro")} · ${negP ? duracaoNeg(negP) : nMeses(p.meses)} · ${reaisPl(p.valor)} · ${TIPOS_NEG_PL[negP?.tipo] || "negociação"} aprovada` : `${nomePlano(p.plano || "pro")} · ${nMeses(p.meses)} · ${reaisPl(p.valor)}${descontoDe(p.meses) ? ` (${Math.round(descontoDe(p.meses) * 100)}% de desconto)` : ""}`),
      h("div", "meta", `Pedido #${String(p.id).slice(-6).toUpperCase()} · código no Pix: ${p.txid || "—"} · ${dataHora(p.criadoEm)}`));
    const atual = D.planos.get(p.uid);
    const erroValor = p.status === "pendente" ? valorErrado(p) : "";
    if (erroValor) c.appendChild(h("div", "ad-vf-alerta", erroValor));
    if (p.status === "pendente" && !p.negociacaoId && primeiraPaga(p.uid, p.id)) c.appendChild(h("div", "meta", `Primeira assinatura: ao confirmar, ganha mais ${DIAS_BONUS} dias grátis.`));
    if (nivelPlano(atual)) {
      const cr = creditoDias(atual, p.plano || "pro");
      c.appendChild(h("div", "meta", atual.plano === (p.plano || "pro") ? `Já tem o ${nomePlano(atual.plano)} até ${data(atual.ate)} (${faltaTxt(atual)}): os meses somam a partir dessa data.` : `Troca do ${nomePlano(atual.plano)} (${faltaTxt(atual)}) pelo ${nomePlano(p.plano)}: começa hoje${cr ? ` + ${cr} dias de crédito` : ""}.`));
    }
    if (p.status !== "pendente") c.appendChild(h("div", "meta", `${ST[p.status]?.[0] || p.status}${p.decididoEm ? " · " + dataHora(p.decididoEm) : ""}${p.decididoPor ? " · " + nomeEquipe(p.decididoPor) : ""}${p.metodo ? ` · ${p.metodo === "pix" ? "Pix" : "cartão"}` : ""}${p.motivo ? " · " + p.motivo : ""}`));
    const ac = h("div", "ad-acoes");
    if (p.status === "pendente") ac.append(btn("Confirmar pagamento e ativar", "pri", () => ativar(p)), btn("Recusar", "perigo", () => recusar(p)));
    ac.appendChild(btn("Ver ficha", "", () => abrirFicha(p.uid)));
    c.appendChild(ac);
    return c;
  }
  function cartaoAtivo(p) {
    const c = h("article", "ad-item");
    const top = h("div", "cab"); top.append(pessoaCel(pessoa(p.uid), "")); top.append(selo(nomePlano(p.plano).toUpperCase(), "info"));
    if (p.teste) top.append(selo("TESTE GRÁTIS", "atencao"));
    const falta = diasRestantes(p);
    top.append(h("span", "quando", falta <= 7 ? faltaTxt(p) : `até ${data(p.ate)}`));
    c.append(top, h("div", "meta", `${faltaTxt(p).replace(/^./, (l) => l.toUpperCase())} · vence em ${data(p.ate)}${p.negociacaoId ? " · por negociação" : ""}${p.teste ? " · teste grátis de 30 dias" : ""}${perfisDoPlano(p) ? ` · no ar: ${perfisDoPlano(p).map((t) => NOMES_PERFIL[t] || t).join(", ")}` : ""}${p.semSelo ? " · selo escondido" : ""}`),
      h("div", "meta", `Ativado ${p.ativadoEm ? dataHora(p.ativadoEm) : ""}${p.ativadoPor ? " · " + nomeEquipe(p.ativadoPor) : ""}`));
    const ac = h("div", "ad-acoes");
    ac.append(btn("Ajustar tempo, perfis e selo", "", () => ajustarPlano(p)), btn("Encerrar o plano agora", "perigo", () => encerrar(p)), btn("Ver ficha", "", () => abrirFicha(p.uid)));
    c.appendChild(ac);
    return c;
  }
  // Primeira assinatura paga: +30 dias grátis (DIAS_BONUS). Vale para quem nunca teve um pedido pago nem uma negociação aprovada.
  const primeiraPaga = (uid, idPedido) => !D.planosPedidos.some((x) => x.uid === uid && x.status === "pago" && x.id !== idPedido)
    && !D.planosNeg.some((x) => x.uid === uid && x.status === "aprovado") && !D.planos.get(uid)?.pedidoId && !D.planos.get(uid)?.negociacaoId;
  // Pedido da negociação aprovada (o pagamento do valor combinado).
  const negDoPedido = (p) => (p.negociacaoId ? D.planosNeg.find((n) => n.id === p.negociacaoId) || null : null);
  // Valor do pedido diferente do esperado (tabela de preços ou valor combinado): avisa antes de ativar.
  function valorErrado(p) {
    if (p.negociacaoId) {
      const n = negDoPedido(p);
      if (!n) return "Negociação deste pedido não encontrada: confira antes de ativar.";
      if (n.status !== "aguardando_pagamento") return `A negociação não está mais esperando o pagamento (${ST_NEG[n.status]?.[0] || n.status}).`;
      if (Math.abs(Number(n.valorAcordado) - Number(p.valor)) > 0.009 || n.planoConcedido !== p.plano) return `Valor ou plano diferente do combinado (${nomePlano(n.planoConcedido)} por ${reaisPl(n.valorAcordado)}).`;
      return "";
    }
    const certo = valorPeriodo(p.plano || "pro", p.meses);
    return Math.abs(certo - Number(p.valor)) > 0.009 ? `Atenção: o valor do pedido (${reaisPl(p.valor)}) é diferente da tabela (${reaisPl(certo)} no ${nomePlano(p.plano)} por ${nMeses(p.meses)}). Só ative se recebeu o valor da tabela.` : "";
  }
  async function ativar(p) {
    if (p.negociacaoId) return ativarNegociada(p);
    const k = p.plano || "pro", bonus = primeiraPaga(p.uid, p.id) ? DIAS_BONUS : 0;
    const erroValor = valorErrado(p);
    if (!(await confirmarHF({ titulo: "Confirmar o pagamento?", texto: `${erroValor ? erroValor + "\n\n" : ""}Ative só depois de ver ${reaisPl(p.valor)} no extrato (código ${p.txid}). O ${nomePlano(k)} fica ativo por ${nMeses(p.meses)}${bonus ? ` + ${bonus} dias grátis (primeira assinatura)` : ""}.`, ok: `Ativar o ${nomePlano(k)}`, cor: erroValor ? undefined : "normal", icone: erroValor ? "alerta" : "check" }))) return;
    // O servidor calcula a data final (bônus da primeira assinatura, crédito da troca), grava o registro e avisa a pessoa.
    const r = await fnPlanos("ativar", { id: p.id });
    Object.assign(p, { status: "pago", decididoPor: C.eu.uid, decididoEm: { toMillis: () => agora() } });
    D.planos.set(p.uid, { plano: k, ate: { toMillis: () => r.ate }, meses: p.meses, pedidoId: p.id, ativadoEm: { toMillis: () => agora() }, ativadoPor: C.eu.uid });
    toast(`${nomePlano(k)} ativado${r.bonus ? ` (+${r.bonus} dias grátis)` : ""}`); C.irPara("planos");
  }
  // Pagamento da negociação: liga o plano com o que foi combinado (plano, dias, perfis, selo); o tempo conta de agora.
  async function ativarNegociada(p) {
    const n = negDoPedido(p), erro = valorErrado(p);
    if (erro) { await confirmarHF({ titulo: "Não dá para ativar este pedido", texto: `${erro} Recuse o pedido ou confira a negociação.`, soOk: true, icone: "alerta" }); return; }
    const k = p.plano;
    if (!(await confirmarHF({ titulo: "Confirmar o pagamento?", texto: `Ative só depois de ver ${reaisPl(p.valor)} no extrato (código ${p.txid}). O ${nomePlano(k)} fica ativo por ${duracaoNeg(n)}, como combinado.`, ok: `Ativar o ${nomePlano(k)}`, cor: "normal", icone: "check" }))) return;
    const r = await fnPlanos("ativar", { id: p.id });
    Object.assign(p, { status: "pago", decididoPor: C.eu.uid, decididoEm: { toMillis: () => agora() } });
    Object.assign(n, { status: "aprovado", pedidoId: p.id, decididoPor: C.eu.uid, decididoEm: { toMillis: () => agora() } });
    const tipos = Array.isArray(n.tipos) && n.tipos.length ? n.tipos : null;
    D.planos.set(p.uid, { plano: k, ate: { toMillis: () => r.ate }, meses: Number(n.meses) || p.meses, pedidoId: p.id, negociacaoId: n.id, ...(tipos ? { tipos } : {}), ...(n.semSelo ? { semSelo: true } : {}), ativadoEm: { toMillis: () => agora() } });
    toast(`${nomePlano(k)} ativado`); C.irPara("planos");
  }
  async function recusar(p) {
    const v = await modal({ titulo: "Recusar o pedido?", texto: "A pessoa recebe um aviso com o motivo.", campos: [{ nome: "motivo", rotulo: "Motivo", valor: "Pagamento não encontrado", max: 300, obrigatorio: true }], botao: "Recusar pedido", perigo: true });
    if (!v) return;
    const motivo = v.motivo.slice(0, 300);
    await fnPlanos("recusarPedido", { id: p.id, motivo });
    Object.assign(p, { status: "recusado", motivo, decididoPor: C.eu.uid, decididoEm: { toMillis: () => agora() } });
    toast("Pedido recusado"); C.irPara("planos");
  }
  async function encerrar(p) {
    if (!(await confirmarHF({ titulo: `Encerrar o ${nomePlano(p.plano)} agora?`, texto: "O selo e o destaque saem na hora. Use em caso de estorno ou erro.", ok: "Encerrar", icone: "alerta" }))) return;
    await fnPlanos("encerrar", { uid: p.uid });
    const origem = {}; ["pedidoId", "negociacaoId"].forEach((k) => { if (p[k]) origem[k] = p[k]; });
    D.planos.set(p.uid, { plano: "gratis", ate: { toMillis: () => agora() }, ...origem });
    toast("Plano encerrado"); C.irPara("planos");
  }

  // ---------- condição especial (baixa renda) e parcerias pelos planos ----------
  const ST_NEG = { novo: ["Novo", "atencao"], em_conversa: ["Em conversa", "info"], aguardando_pagamento: ["Aprovado · esperando o pagamento", "atencao"], aprovado: ["Aprovado", "bom"], recusado: ["Não aprovado", "serio"], cancelado: ["Cancelado pela pessoa", "neutro"] };
  const negAbertaAd = (n) => n.status === "novo" || n.status === "em_conversa";
  // Só os donos do site cuidam dos planos: é para eles que a negociação pode ser passada.
  const donosSite = () => { const l = D.admins.filter((a) => a.papel === "dono"); return l.length ? l : D.admins; };
  const nPerfis = (k) => (k >= TIPOS_PERFIL.length ? "todos os perfis" : `${k} ${k === 1 ? "perfil" : "perfis"}`);
  const duracaoNeg = (n) => (n.dias && n.dias % 30 ? `${n.dias} dias` : nMeses(n.meses || Math.round((n.dias || 30) / 30) || 1));
  function cartaoNeg(n) {
    const uid = n.uid || n.id;
    const c = h("article", "ad-item ad-neg"); c.dataset.item = `negociacao:${n.id}`;
    const top = h("div", "cab"); top.append(pessoaCel({ ...pessoa(uid), nome: pessoa(uid).nome || n.nome }, n.email || ""));
    top.append(selo(...(ST_NEG[n.status] || [n.status, ""])));
    if (negAbertaAd(n)) top.append(seloResp(n));
    top.append(h("span", "quando", relativo(n.criadoEm)));
    c.appendChild(top);
    c.append(h("strong", null, n.tipo === "apoio" ? `Baixa renda (${Math.round(BAIXA_RENDA.desconto * 100)}% off) · ${nomePlano(n.plano)} por ${reaisPl(precoBaixaRenda(n.plano))}/mês, em vez de ${reaisPl(PLANOS[n.plano]?.preco)}` : `${TIPOS_NEG_PL[n.tipo] || "Pedido"} · quer o ${nomePlano(n.plano)} (${reaisPl(PLANOS[n.plano]?.preco)}/mês)`),
      h("div", "meta", [n.tipo === "apoio" ? "" : n.valorProposto ? `Propõe ${reaisPl(n.valorProposto)} por mês` : "Sem valor proposto", n.contato ? `Contato: ${n.contato}` : "", dataHora(n.criadoEm)].filter(Boolean).join(" · ")));
    // O que a pessoa precisa: perfis no ar, tempo e os perfis que ela já tem.
    const pede = h("div", "ad-neg-pede");
    if (n.perfisPedidos) pede.appendChild(h("span", null, `Precisa de ${nPerfis(n.perfisPedidos)} no ar`));
    if (n.mesesPedidos) pede.appendChild(h("span", null, `Por ${nMeses(n.mesesPedidos)}`));
    c.appendChild(pede); pede.hidden = !pede.childNodes.length;
    negociosDe(uid).then(({ negocios: l }) => { if (l.length) { pede.appendChild(h("span", null, `Tem: ${l.map((x) => NOMES_PERFIL[x.tipo] || x.tipo).join(", ")}`)); pede.hidden = false; } });
    const q = h("q", "ad-neg-msg", n.mensagem || ""); c.appendChild(q);
    // Prova de baixa renda: qual documento, a declaração e o anexo (apagado quando a decisão é tomada).
    if (n.tipo === "apoio") {
      const pv = h("div", "ad-neg-prova");
      pv.append(h("b", null, `Comprovante: ${nomeDocRenda(n.comprovanteTipo) || "não informado"}`), h("small", null, n.declaracao ? "Declarou que as informações são verdadeiras." : "Sem a declaração (pedido antigo)."));
      const ax = n.comprovante && blocoAnexo(n.comprovante);
      if (ax) pv.appendChild(ax);
      else pv.appendChild(h("small", null, n.status === "aprovado" || n.status === "recusado" ? "O documento foi apagado depois da decisão." : n.comprovanteTipo === "depois" ? "Vai mandar o documento pelo suporte: use \"Conversar pelo suporte\"." : "Nenhum documento anexado."));
      c.appendChild(pv);
    }
    const atual = D.planos.get(uid); if (nivelPlano(atual)) c.appendChild(h("div", "meta", `Hoje tem o ${nomePlano(atual.plano)} (${faltaTxt(atual)}).`));
    if (n.status === "aprovado" || n.status === "aguardando_pagamento") c.appendChild(h("div", "meta", `${n.status === "aprovado" ? `Aprovado${n.pedidoId ? " e pago" : ""}` : "Aprovado, esperando o pagamento"}: ${nomePlano(n.planoConcedido)} por ${duracaoNeg(n)} · ${n.valorAcordado ? reaisPl(n.valorAcordado) + " combinado" : "sem custo"}${Array.isArray(n.tipos) && n.tipos.length ? ` · no ar: ${n.tipos.map((t) => NOMES_PERFIL[t] || t).join(", ")}` : " · todos os perfis"}${n.semSelo ? " · selo escondido" : ""}${n.decididoPor ? " · " + nomeEquipe(n.decididoPor) : ""} · ${dataHora(n.decididoEm)}`));
    if (!negAbertaAd(n) && n.responsavel) c.appendChild(h("div", "meta", `Responsável: ${n.responsavelNome || nomeEquipe(n.responsavel)}`));
    if (n.resposta) c.appendChild(h("div", "meta", `Resposta: ${n.resposta}`));
    if (negAbertaAd(n)) c.appendChild(controlesResp("planos_negociacoes", n, { permitido: pode("dono"), membros: donosSite(), aoMudar: () => C.irPara("planos"), gravar: async (uid) => (await fnPlanos("responsavel", { uid: n.uid || n.id, responsavel: uid || null })).responsavelNome }));
    const ac = h("div", "ad-acoes");
    if (negAbertaAd(n)) {
      ac.append(btn("Aprovar e dar o plano", "pri", () => aprovarNeg(n)));
      if (n.status === "novo") ac.append(btn("Marcar em conversa", "", () => mudarNeg(n, { status: "em_conversa" }, "negociacao_conversa", "Em conversa")));
      ac.append(btn("Não aprovar", "perigo", () => recusarNeg(n)));
    }
    if (n.status === "aguardando_pagamento") {
      const ped = D.planosPedidos.find((p) => p.negociacaoId === n.id && p.status === "pendente");
      if (ped) ac.append(btn("Ver o pedido de pagamento", "pri", () => { filtroPlanos = "pendente"; C.irPara("planos"); }));
      else c.appendChild(h("div", "meta", "A pessoa ainda não gerou o Pix (aparece em Esperando quando ela tocar em Pagar)."));
      ac.append(btn("Cancelar a cobrança", "perigo", () => cancelarCobranca(n)));
    }
    ac.append(btn("Conversar pelo suporte", "", async () => { if (await abrirConversaSuporte(uid) && n.status === "novo") await mudarNeg(n, { status: "em_conversa" }, "negociacao_conversa", "Conversa aberta pelo suporte"); }), btn("Ver ficha", "", () => abrirFicha(uid)));
    c.appendChild(ac);
    return c;
  }
  // Só "em conversa" passa por aqui (aprovar e recusar têm ações próprias no servidor).
  async function mudarNeg(n, campos, acao, detalhe) {
    await fnPlanos("negConversa", { uid: n.uid || n.id, detalhe });
    Object.assign(n, { status: "em_conversa", decididoPor: C.eu.uid, decididoEm: { toMillis: () => agora() } });
    toast("Pedido atualizado"); C.irPara("planos");
  }
  // Tempo do plano: dias prontos ou uma data escolhida (fim do dia, horário de Brasília).
  const DURACOES = [["7", "7 dias"], ["15", "15 dias"], ["30", "1 mês"], ["60", "2 meses"], ["90", "3 meses"], ["180", "6 meses"], ["365", "12 meses"], ["data", "Até uma data…"]];
  const fimDaData = (iso) => Date.parse(`${iso}T23:59:59-03:00`);
  const isoDe = (t) => new Date(t - 3 * 3600e3).toISOString().slice(0, 10);
  // Campos comuns da aprovação e do ajuste: perfis no ar e selo.
  async function camposPerfisSelo(uid, tiposAtuais, semSelo) {
    const tem = new Set((await negociosDe(uid)).negocios.map((x) => x.tipo));
    return [
      { nome: "tipos", rotulo: "Perfis que ficam no ar", tipo: "multi", valor: tiposAtuais || TIPOS_PERFIL, opcoes: TIPOS_PERFIL.map((t) => [t, `${NOMES_PERFIL[t]}${tem.has(t) ? " ✓" : ""}`]), ajuda: "✓ = a pessoa já tem esse perfil. Todos marcados = todos no ar. O perfil principal dela fica sempre no ar; os desmarcados ficam pausados (nada é apagado)." },
      { nome: "selo", rotulo: "Selo do plano", tipo: "select", valor: semSelo ? "esconder" : "mostrar", opcoes: [["mostrar", "Mostrar o selo (PLUS, PRO, PREMIUM)"], ["esconder", "Esconder o selo (só os benefícios)"]] }
    ];
  }
  // Lista de perfis para gravar: todos marcados = sem lista (vale para todos, até os que a pessoa criar depois).
  const tiposEscolhidos = (l) => (Array.isArray(l) && l.length && l.length < TIPOS_PERFIL.length ? TIPOS_PERFIL.filter((t) => l.includes(t)) : null);
  async function aprovarNeg(n) {
    const uid = n.uid || n.id;
    const doms = donosSite();
    const sugestao = String(Math.min(365, (n.mesesPedidos || 1) * 30));
    const ap = n.tipo === "apoio";
    const v = await modal({ titulo: "Aprovar o pedido", texto: `Com valor: ${pessoa(uid).nome || n.nome || "a pessoa"} recebe um aviso para pagar pelo Pix, e o plano só liga quando você confirmar o pagamento (o tempo conta a partir daí). Valor 0 = sem custo (cortesia ou parceria): o plano liga na hora.`, campos: [
      { nome: "plano", rotulo: "Plano", tipo: "select", valor: n.plano, opcoes: ORDEM_PLANOS.map((k) => [k, `${PLANOS[k].nome} (${reaisPl(PLANOS[k].preco)}/mês)`]) },
      { nome: "duracao", rotulo: "Por quanto tempo", tipo: "select", valor: DURACOES.some(([k]) => k === sugestao) ? sugestao : "30", opcoes: DURACOES, ajuda: n.mesesPedidos ? `A pessoa pediu ${nMeses(n.mesesPedidos)}.` : "" },
      { nome: "data", rotulo: "Vale até", tipo: "date", valor: isoDe(agora() + 30 * DIA), seCampo: ["duracao", "data"] },
      ...(await camposPerfisSelo(uid, null, false)),
      { nome: "valor", rotulo: "Valor combinado no total (R$)", valor: ap ? String(Math.round(precoBaixaRenda(n.plano) * (n.mesesPedidos || 1) * 100) / 100).replace(".", ",") : n.valorProposto ? String(n.valorProposto).replace(".", ",") : "0", max: 10, dica: "0 = sem custo", ajuda: ap ? `Baixa renda: ${Math.round(BAIXA_RENDA.desconto * 100)}% de desconto, ${reaisPl(precoBaixaRenda(n.plano))} por mês no ${nomePlano(n.plano)} (Plus ${reaisPl(precoBaixaRenda("plus"))} · Pro ${reaisPl(precoBaixaRenda("pro"))} · Premium ${reaisPl(precoBaixaRenda("premium"))}). Valor do total = preço do mês × meses. Confira o comprovante antes.` : "" },
      { nome: "responsavel", rotulo: "Responsável por esta pessoa", tipo: "select", valor: n.responsavel || C.eu.uid, opcoes: doms.map((a) => [a.id, a.id === C.eu.uid ? `Eu (${a.nome || "você"})` : a.nome || nomeEquipe(a.id)]), ajuda: "Quem acompanha o plano e responde a pessoa." },
      { nome: "resposta", rotulo: "Mensagem para a pessoa", tipo: "textarea", max: 600, valor: n.tipo === "parceria" ? "Topamos a sua proposta. Que bom ter você com o Help Floripa!" : "Entendemos a sua situação e liberamos uma condição especial para você." }
    ], botao: "Aprovar" });
    if (!v) return;
    const valor = String(v.valor ?? "").trim() ? valorBR(v.valor) : 0; // texto que não é valor não vira "de graça"
    if (!PLANOS[v.plano] || !(valor >= 0 && valor <= 5000)) { toast("Confira o plano e o valor."); return; }
    if (!v.tipos.length) { toast("Marque pelo menos um perfil."); return; }
    let quando;
    if (v.duracao === "data") {
      const ateMs = fimDaData(v.data);
      if (!(ateMs > agora() + 3600e3) || ateMs > agora() + 730 * DIA) { toast("Escolha uma data entre amanhã e daqui a 2 anos."); return; }
      quando = { ate: ateMs };
    } else quando = { dias: Number(v.duracao) };
    const tipos = tiposEscolhidos(v.tipos), semSelo = v.selo === "esconder";
    const resp = doms.find((a) => a.id === v.responsavel) ? v.responsavel : C.eu.uid;
    // O servidor calcula a data final (somando ao plano atual), decide se cobra (valor > 0) ou liga na hora, grava o
    // registro e manda o aviso.
    const r = await fnPlanos("aprovarNeg", { uid, plano: v.plano, ...quando, tipos, semSelo, valor, responsavel: resp, resposta: v.resposta.slice(0, 600) });
    Object.assign(n, { status: r.cobrar ? "aguardando_pagamento" : "aprovado", planoConcedido: v.plano, meses: r.meses, valorAcordado: valor, resposta: v.resposta.slice(0, 600), dias: r.dias, ...(tipos ? { tipos } : {}), semSelo, responsavel: resp, responsavelNome: r.responsavelNome, decididoPor: C.eu.uid, decididoEm: { toMillis: () => agora() } }); delete n.comprovante;
    if (!r.cobrar) D.planos.set(uid, { plano: v.plano, ate: { toMillis: () => r.ate }, meses: r.meses, negociacaoId: n.id, dias: r.dias, ...(tipos ? { tipos } : {}), ...(semSelo ? { semSelo: true } : {}), ativadoEm: { toMillis: () => agora() } });
    toast(r.cobrar ? "Aprovado. O plano liga quando você confirmar o pagamento." : "Plano liberado"); C.irPara("planos");
  }
  // Plano ativo: mudar o prazo, os perfis no ar e o selo (sem apagar de onde ele veio).
  async function ajustarPlano(p) {
    const fimAtual = ms(p.ate);
    const v = await modal({ titulo: `Ajustar o ${nomePlano(p.plano)}`, texto: `${pessoa(p.uid).nome || "A pessoa"} · vale até ${data(p.ate)}.`, campos: [
      { nome: "prazo", rotulo: "Prazo", tipo: "select", valor: "manter", opcoes: [["manter", `Manter até ${data(p.ate)}`], ["7", "+7 dias"], ["15", "+15 dias"], ["30", "+1 mês"], ["90", "+3 meses"], ["data", "Até uma data…"]] },
      { nome: "data", rotulo: "Vale até", tipo: "date", valor: isoDe(Math.max(fimAtual, agora() + DIA)), seCampo: ["prazo", "data"] },
      ...(await camposPerfisSelo(p.uid, perfisDoPlano(p), !!p.semSelo))
    ], botao: "Salvar" });
    if (!v) return;
    if (!v.tipos.length) { toast("Marque pelo menos um perfil."); return; }
    let ateMs = fimAtual;
    if (v.prazo === "data") { ateMs = fimDaData(v.data); if (!(ateMs > agora() + 3600e3) || ateMs > agora() + 730 * DIA) { toast("Escolha uma data entre amanhã e daqui a 2 anos."); return; } }
    else if (v.prazo !== "manter") ateMs = Math.max(fimAtual, agora()) + Number(v.prazo) * DIA;
    const tipos = tiposEscolhidos(v.tipos), semSelo = v.selo === "esconder";
    await fnPlanos("ajustar", { uid: p.uid, ate: ateMs, tipos, semSelo });
    const novo = { plano: p.plano, ate: { toMillis: () => ateMs }, ativadoEm: { toMillis: () => agora() }, ativadoPor: C.eu.uid };
    ["pedidoId", "negociacaoId", "meses", "teste", "dias"].forEach((k) => { if (p[k] != null) novo[k] = p[k]; });
    if (tipos) novo.tipos = tipos;
    if (semSelo) novo.semSelo = true;
    D.planos.set(p.uid, novo);
    toast("Plano ajustado"); C.irPara("planos");
  }
  async function cancelarCobranca(n) {
    const v = await modal({ titulo: "Cancelar a cobrança?", texto: "A condição aprovada deixa de valer e a pessoa recebe um aviso. Se ela já gerou o Pix, recuse também o pedido em Esperando.", campos: [{ nome: "resposta", rotulo: "Mensagem para a pessoa", tipo: "textarea", max: 600, obrigatorio: true, valor: "Como o pagamento não chegou, a condição especial foi cancelada. Você pode pedir de novo quando quiser." }], botao: "Cancelar a cobrança", perigo: true });
    if (!v) return;
    await recusarNoServidor(n, v.resposta);
  }
  async function recusarNeg(n) {
    const v = await modal({ titulo: "Não aprovar o pedido?", texto: "A pessoa recebe um aviso com a sua resposta e pode pedir de novo depois.", campos: [{ nome: "resposta", rotulo: "Resposta", tipo: "textarea", max: 600, obrigatorio: true, valor: "Agora não conseguimos oferecer essa condição, mas você pode assinar um dos planos quando puder e pedir de novo mais para frente." }], botao: "Não aprovar", perigo: true });
    if (!v) return;
    await recusarNoServidor(n, v.resposta);
  }
  async function recusarNoServidor(n, resposta) {
    await fnPlanos("recusarNeg", { uid: n.uid || n.id, resposta: resposta.slice(0, 600) });
    Object.assign(n, { status: "recusado", resposta: resposta.slice(0, 600), decididoPor: C.eu.uid, decididoEm: { toMillis: () => agora() } }); delete n.comprovante;
    toast("Pedido atualizado"); C.irPara("planos");
  }

  // ---------- receita (só donos) ----------
  function receita() {
    const w = h("div", "ad-receita");
    const meses = [], m0 = new Date(agora() - 3 * 3600e3); m0.setUTCDate(1);
    for (let i = 11; i >= 0; i--) { const m = new Date(m0); m.setUTCMonth(m.getUTCMonth() - i); meses.push(m.toISOString().slice(0, 7)); }
    const noMes = (k) => somaDias(rec.d, k + "-01", k + "-31") / 100, P12 = periodo(365);
    const esteMes = noMes(meses[11]), passado = noMes(meses[10]), ano = somaDias(rec.d, P12.de, P12.ate) / 100, total = somaDias(rec.d, "", "9") / 100, recorrente = rec.recorrente / 100;
    const kp = h("div", "ad-kpis");
    const f = (v) => () => reaisPl(v);
    kp.append(destaque({ rotulo: "Este mês", valor: Math.round(esteMes), formato: f(esteMes), antes: null, dica: `mês passado: ${reaisPl(passado)}` }),
      destaque({ rotulo: "Últimos 12 meses", valor: Math.round(ano), formato: f(ano) }),
      destaque({ rotulo: "Total recebido", valor: Math.round(total), formato: f(total), dica: `${num(rec.n)} pagamentos · ${num(rec.pagantes)} ${rec.pagantes === 1 ? "conta" : "contas"}` }),
      destaque({ rotulo: "Receita recorrente (mês)", valor: Math.round(recorrente), formato: f(recorrente), dica: "planos ativos pelo preço de tabela" }),
      destaque({ rotulo: "Ticket médio", valor: rec.n ? Math.round(total / rec.n) : 0, formato: f(rec.n ? total / rec.n : 0) }));
    const baixarRec = btnBaixar("receita", () => { const t = nMesesRec(); return { capa: { titulo: "Receita", descricao: "Pix e cartão confirmados e valores combinados nas negociações", periodo: `últimos 12 meses (${P12.texto})`, filtro: "Todos os planos",
      indicadores: [["Este mês (R$)", esteMes, passado, 1], ["Últimos 12 meses (R$)", ano, ""], ["Total recebido (R$)", total, ""], ["Receita recorrente por mês (R$)", recorrente, ""], ["Pagamentos", rec.n, ""], ["Contas que já pagaram", rec.pagantes, ""], ["Ticket médio (R$)", rec.n ? Math.round(total / rec.n * 100) / 100 : 0, ""], ["Planos ativos", nAtivos, ""], ["Vencem em 7 dias", rec.vencem, ""]] },
      abas: [{ nome: "Receita por mês", titulo: "Receita por mês", cabecalho: ["Mês", "Recebido (R$)", "Pagamentos"], linhas: t, grafico: null }, { nome: "Por mês", titulo: "Recebido em cada mês", cabecalho: ["Mês", "Recebido (R$)"], linhas: porMes.map((p) => [p.rotulo, p.valor]), grafico: { tipo: "coluna" } }, { nome: "Receita por plano", titulo: "Receita por plano", sub: "Desde o começo", cabecalho: ["Plano", "Recebido (R$)"], linhas: porPlano.map((p) => [p.rotulo, p.valor]), grafico: { tipo: "barra" } },
        { nome: "Assinantes por plano", titulo: "Assinantes por plano", sub: "Planos ativos hoje", cabecalho: ["Plano", "Contas"], linhas: ORDEM_PLANOS.map((k) => [PLANOS[k].nome, rec.ativos[k] || 0]), grafico: { tipo: "barra" } }] }; });
    const nMesesRec = () => meses.map((k, i) => [porMes[i].rotulo, porMes[i].valor, somaDias(rec.nd, k + "-01", k + "-31")]);
    const acR = h("div", "ad-acoes"); acR.append(baixarRec); w.append(acR, kp);
    const porMes = meses.map((k) => ({ rotulo: nomeMes(k), valor: noMes(k) }));
    const g = h("div", "ad-grade");
    g.appendChild(cartao({ titulo: "Receita por mês", sub: "Pix confirmados + valores combinados nas negociações", largo: true, cabecalho: ["Mês", "Recebido (R$)"], linhas: porMes.map((p) => [p.rotulo, p.valor]), nomeArquivo: "receita-por-mes", desenhar: (el) => barras(el, { itens: porMes, formato: (v) => reaisPl(v) }) }));
    const porPlano = ORDEM_PLANOS.map((k) => ({ rotulo: PLANOS[k].nome, valor: (rec.plano[k] || 0) / 100 }));
    g.appendChild(cartao({ titulo: "Receita por plano", sub: "Desde o começo", cabecalho: ["Plano", "Recebido (R$)"], linhas: porPlano.map((p) => [p.rotulo, p.valor]), grafico: "barra", nomeArquivo: "receita-por-plano", desenhar: (el) => barras(el, { itens: porPlano, horizontal: true, formato: (v) => reaisPl(v) }) }));
    const ult = ultimosPagamentos();
    const bl = bloco("Últimos pagamentos", `${ult.length} mais recentes`);
    bl.appendChild(ult.length ? h("div", "ad-pags") : h("div", "ad-vazio", "Nenhum pagamento ainda."));
    const pagos = () => bl.lastChild.replaceChildren(...ult.map((e) => { const l = h("div", "ad-pag"); l.append(h("span", null, `${pessoa(e.uid).nome || "Conta"} · ${nomePlano(e.plano)}${e.origem === "Negociação" ? " · negociado" : ""}`), h("b", null, reaisPl(e.valor)), h("small", null, dataHora(e.em))); return l; }));
    if (ult.length) { pagos(); const falta = quemFalta(ult); if (falta.length) carregarPessoas(falta).then(pagos).catch(() => {}); }
    g.appendChild(bl);
    w.appendChild(g);
    return w;
  }
  pintar();
}

// ======================================================= PARCERIAS
export function parcerias(el) {
  el.appendChild(cab("Sócios e parcerias", ""));
  const TIPO = { socio: "Sócio", investidor: "Investidor", parceiro: "Parceiro", anunciante: "Anunciante", imprensa: "Imprensa", outro: "Outro" };
  const COLS = [["novo", "Novas"], ["em_conversa", "Em conversa"], ["proposta", "Proposta enviada"], ["fechado", "Fechadas"], ["recusado", "Recusadas"]];
  const k = h("div", "ad-kanban");
  COLS.forEach(([st, rot]) => {
    const itens = D.parcerias.filter((p) => (p.status || "novo") === st).sort((a, b) => ms(b.criadoEm) - ms(a.criadoEm));
    const col = h("div", "ad-coluna"); const t = h("h4"); t.append(h("span", null, rot), h("span", null, String(itens.length))); col.appendChild(t);
    itens.forEach((p) => {
      const c = h("article", "ad-item"); c.dataset.item = `parceria:${p.id}`;
      c.append(h("div", "cab"), h("strong", null, p.empresa ? `${p.empresa} · ${p.nome}` : p.nome), h("div", "meta", `${TIPO[p.tipo] || p.tipo} · ${data(p.criadoEm)}${p.cidade ? " · " + p.cidade : ""}`), h("div", "trecho", String(p.mensagem || "").length > 160 ? String(p.mensagem).slice(0, 160) + "…" : p.mensagem), h("div", "meta", "Toque para ver tudo"));
      c.querySelector(".cab").append(selo(TIPO[p.tipo] || p.tipo, "info"));
      if (!["fechado", "recusado"].includes(p.status || "novo")) c.querySelector(".cab").append(seloResp(p));
      if (p.notas) c.appendChild(h("div", "meta", `Notas: ${p.notas}`));
      const ac = h("div", "ad-acoes");
      if (p.email) { const a = h("a", "ad-bt", "E-mail"); a.href = `mailto:${p.email}?subject=Help Floripa — ${encodeURIComponent(TIPO[p.tipo] || "Parceria")}`; ac.appendChild(a); }
      const tel = String(p.telefone || "").replace(/\D/g, ""); if (tel.length >= 10) { const w = h("a", "ad-bt", "WhatsApp"); w.href = `https://wa.me/${tel.length <= 11 ? "55" + tel : tel}`; w.target = "_blank"; ac.appendChild(w); }
      if (pode("comercial")) ac.appendChild(btn("Atualizar", "pri", () => atualizarProposta(p)));
      c.appendChild(ac);
      if (!["fechado", "recusado"].includes(p.status || "novo")) c.appendChild(controlesResp("parcerias", p, { permitido: pode("comercial"), aoMudar: () => C.irPara("parcerias") }));
      col.appendChild(c);
      c.classList.add("clicavel"); c.tabIndex = 0; c.setAttribute("role", "button"); c.setAttribute("aria-label", `Abrir proposta de ${p.nome}`);
      c.addEventListener("click", (e) => { if (!e.target.closest("a,button")) abrirProposta(p); });
      c.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target === c) abrirProposta(p); });
    });
    if (!itens.length) col.appendChild(h("div", "meta", "—"));
    k.appendChild(col);
  });
  el.appendChild(k);

  async function atualizarProposta(p) {
    if (!pode("comercial")) { semPermissao(); return; }
    if (!(await confirmarItem(p, `parceria:${p.id}`))) return;
    const v = await modal({ titulo: "Atualizar proposta", campos: [{ nome: "status", rotulo: "Etapa", tipo: "select", opcoes: COLS, valor: p.status || "novo" }, { nome: "notas", rotulo: "Notas internas", tipo: "textarea", valor: p.notas || "", max: 3000 }], botao: "Salvar" });
    if (!v) return;
    const { fb } = C;
    const dono = p.responsavel ? {} : { responsavel: C.eu.uid, responsavelNome: nomeEquipe(C.eu.uid), assumidoEm: fb.serverTimestamp() };
    await fb.updateDoc(fb.doc(fb.db, "parcerias", p.id), { status: v.status, notas: v.notas, atualizadoEm: fb.serverTimestamp(), ...dono });
    Object.assign(p, v, dono.responsavel ? { responsavel: C.eu.uid, responsavelNome: dono.responsavelNome } : {}, { atualizadoEm: { toMillis: () => agora() } }); await registrar("parceria", p.email || p.nome, `${v.status}`); toast("Proposta atualizada"); C.irPara("parcerias");
  }

  function abrirProposta(p) {
    marcarItem(`parceria:${p.id}`, `Proposta: ${p.empresa || p.nome}`);
    const fundo = h("div", "ad-modal-fundo"), cx = h("div", "ad-modal ad-proposta"); cx.setAttribute("role", "dialog"); cx.setAttribute("aria-modal", "true");
    const fechar = () => { fundo.remove(); document.removeEventListener("keydown", tecla); marcarItem(null); };
    const tecla = (e) => { if (e.key === "Escape") fechar(); };
    document.addEventListener("keydown", tecla);
    fundo.addEventListener("click", (e) => { if (e.target === fundo) fechar(); });
    const etapa = Object.fromEntries(COLS)[p.status || "novo"];
    const topo = h("div", "cab"); topo.append(selo(TIPO[p.tipo] || p.tipo, "info"), selo(etapa, p.status === "fechado" ? "bom" : p.status === "recusado" ? "neutro" : "atencao"), seloResp(p));
    const vendoP = vendoAgora(`parceria:${p.id}`); if (vendoP.length) topo.append(selo(`${vendoP.join(", ")} também está aqui`, "atencao"));
    cx.append(topo, h("h3", null, p.empresa ? `${p.empresa}` : p.nome), h("p", null, `${p.empresa ? p.nome + " · " : ""}enviada em ${dataHora(p.criadoEm)}`));
    const dl = h("dl", "ad-dados");
    const par = (k, v, link) => { if (!v) return; const d = h("div"); d.append(h("dt", null, k)); const dd = h("dd"); if (link) { const a = h("a", null, v); a.href = link; if (/^https?:/.test(link)) { a.target = "_blank"; a.rel = "noopener noreferrer"; } dd.appendChild(a); } else dd.textContent = v; d.appendChild(dd); dl.appendChild(d); };
    const tel = String(p.telefone || "").replace(/\D/g, "");
    const site = String(p.site || "").trim();
    const linkSite = /^https?:\/\//i.test(site) ? site : /^@[\w.]+$/.test(site) ? `https://instagram.com/${site.slice(1)}` : /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(site) ? `https://${site}` : "";
    par("Nome", p.nome); par("Empresa", p.empresa); par("E-mail", p.email, p.email ? `mailto:${p.email}` : "");
    par("WhatsApp / telefone", p.telefone, tel.length >= 10 ? `https://wa.me/${tel.length <= 11 ? "55" + tel : tel}` : "");
    par("Cidade", p.cidade); par("Site ou Instagram", site, linkSite); par("Tipo", TIPO[p.tipo] || p.tipo);
    if (p.uid) par("Conta no Help Floripa", pessoa(p.uid).nome || p.uid);
    par("Responsável", p.responsavel ? (p.responsavelNome || nomeEquipe(p.responsavel)) : "");
    par("Atualizada", p.atualizadoEm ? dataHora(p.atualizadoEm) : "");
    const msg = h("div", "ad-proposta-msg", p.mensagem || "");
    cx.append(h("h4", null, "Proposta"), msg, dl);
    if (p.notas) cx.append(h("h4", null, "Notas internas"), h("div", "ad-proposta-msg", p.notas));
    const ac = h("div", "ad-acoes");
    if (p.uid) ac.append(btn("Ver ficha", "", () => { fechar(); abrirFicha(p.uid); }));
    if (p.email) { const a = h("a", "ad-bt", "E-mail"); a.href = `mailto:${p.email}?subject=Help Floripa — ${encodeURIComponent(TIPO[p.tipo] || "Parceria")}`; ac.appendChild(a); }
    if (tel.length >= 10) { const w = h("a", "ad-bt", "WhatsApp"); w.href = `https://wa.me/${tel.length <= 11 ? "55" + tel : tel}`; w.target = "_blank"; w.rel = "noopener"; ac.appendChild(w); }
    if (pode("comercial")) ac.append(btn("Apagar", "perigo", async () => { if (!(await confirmarHF({ titulo: "Apagar esta proposta?", texto: "Não dá para desfazer.", ok: "Apagar", icone: "lixo" }))) return; const { fb } = C; await fb.deleteDoc(fb.doc(fb.db, "parcerias", p.id)); D.parcerias = D.parcerias.filter((x) => x !== p); await registrar("parceria_apagar", p.email || p.nome, p.empresa || ""); toast("Proposta apagada"); fechar(); C.irPara("parcerias"); }));
    ac.append(btn("Fechar", "", fechar));
    if (pode("comercial")) ac.append(btn("Mudar etapa / notas", "pri", async () => { fechar(); await atualizarProposta(p); }));
    cx.appendChild(ac); fundo.appendChild(cx); document.body.appendChild(fundo);
    cx.querySelector(".ad-acoes .ad-bt.pri")?.focus();
  }
}

// ======================================================= VERIFICAÇÕES
// Pedidos do selo: tipo de perfil, nome no documento x nome no perfil, foto do documento, links, motivo e o
// histórico da conta. Aprovar ou recusar (com motivo) apaga a foto do documento e avisa a pessoa.
const TIPOS_VERIF = { pessoa: "Pessoa", profissional: "Profissional", negocio: "Negócio ou marca", publica: "Figura pública", organizacao: "Organização" };
const DOCS_VERIF = { rg: "RG", cnh: "CNH", passaporte: "Passaporte", rne: "RNE / CRNM", cnpj: "Cartão CNPJ" };
const MOTIVOS_RECUSA = [
  ["doc", "O documento está ilegível, cortado ou com reflexo. Envie uma foto nítida da frente inteira."],
  ["nome", "O nome do documento não confere com o nome do perfil."],
  ["perfil", "O perfil está incompleto ou não representa uma pessoa ou negócio real."],
  ["imitacao", "O perfil parece se passar por outra pessoa ou marca."],
  ["idade", "A verificação é só para maiores de 18 anos, pela data de nascimento do documento. Você poderá pedir de novo quando completar 18 anos."],
  ["criterio", "No momento o perfil não atende aos critérios de verificação. Você pode pedir de novo em 30 dias."],
  ["outro", ""]
];
let filtroVerif = "pendente";
const semAcentoV = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
// Para anunciar a conta precisa ser verificada. Quem já anunciava sem verificar tem até PRAZO_VERIF_NEG; depois a equipe
// tira esses perfis do ar (guardados com o motivo sem_verif), e eles voltam sozinhos quando o pedido é aprovado (servidor).
const PRAZO_VERIF_NEG = new Date("2026-11-30T23:59:00-03:00");
const blocoSemVerificacao = (el) => el.appendChild(dobra("Anunciantes sem verificação", () => {
  const b = h("div", "ad-sem-verif"), tx = h("p", null, "Conferindo os anúncios no ar…"); b.append(tx);
  (async () => {
    // Percorre os anúncios em páginas; guarda só os ids de quem não tem o selo.
    const negs = [], ans = [], donos = new Set(), selo = new Map(), { fb } = C; let vistos = 0;
    for (const [col, l] of [["negocios", negs], ["anuncios", ans]]) for await (const pag of lerTudo(col)) {
      const no = pag.filter((x) => x.guardado !== true && !(ms(x.ocultoAte) > agora())), faltam = [...new Set(no.map((x) => x.donoId))].filter((u) => u && !selo.has(u));
      await Promise.all(Array.from({ length: Math.ceil(faltam.length / 30) }, (_, i) => fb.getDocs(fb.query(fb.collection(fb.db, "perfis_publicos"), fb.where(fb.documentId(), "in", faltam.slice(i * 30, i * 30 + 30)))).then((r) => r.docs.forEach((d) => selo.set(d.id, d.get("verificado") === true)))));
      no.filter((x) => !selo.get(x.donoId)).forEach((x) => { l.push({ id: x.id }); donos.add(x.donoId); });
      vistos += pag.length; tx.textContent = `Conferindo os anúncios no ar… ${num(vistos)}`;
    }
    b.replaceChildren(
      h("p", null, donos.size ? `${donos.size} conta(s): ${negs.length} perfil(is) de negócio e ${ans.length} anúncio(s). Prazo: ${PRAZO_VERIF_NEG.toLocaleDateString("pt-BR")}. Voltam sozinhos quando a verificação for aprovada.` : "Todos os anunciantes no ar têm a conta verificada."));
    if (!donos.size || !pode("moderar")) return;
    const bt = h("button", "ad-bt perigo", agora() < PRAZO_VERIF_NEG.getTime() ? "Tirar do ar agora (antes do prazo)" : "Tirar do ar os perfis sem verificação"); bt.type = "button";
    bt.addEventListener("click", async () => {
      if (!(await confirmarHF({ titulo: `Tirar do ar ${negs.length + ans.length} item(ns)?`, texto: `Perfis e anúncios de ${donos.size} conta(s) sem verificação saem das vitrines. Cada pessoa recebe um aviso para verificar a conta; ao ser aprovada, tudo volta sozinho.`, ok: "Tirar do ar", icone: "olhoOff" }))) return;
      bt.disabled = true;
      let feitos = 0;
      for (const n of negs) { try { await esconderItem("negocios", n.id, "sem_verif"); feitos++; } catch {} }
      for (const a of ans) { try { await esconderItem("anuncios", a.id, "sem_verif"); feitos++; } catch {} }
      for (const uid of donos) await enviarAviso(uid, { titulo: "Seus anúncios saíram do ar: verifique sua conta", texto: "Para anunciar no Help Floripa, a conta precisa ser verificada (selo azul). Peça a verificação em Configurações › Verificação do perfil. Assim que for aprovada, seus perfis e anúncios voltam sozinhos. Nada foi apagado.", tipo: "alerta" }).catch(() => {});
      await registrar("tirar_negocios_sem_verificacao", "", `${feitos} item(ns) de ${donos.size} conta(s)`);
      toast(`${feitos} item(ns) fora do ar`); C.irPara("verificacoes");
    });
    b.appendChild(bt);
  })().catch((e) => { console.warn("Sem verificação:", e); tx.textContent = "Não foi possível carregar os anunciantes."; });
  return b;
}));
export function verificacoes(el) {
  el.appendChild(cab("Verificações", ""));
  const pedidoDe = (uid) => D.verificacoes.find((v) => v.id === uid) || (pessoa(uid).verificacaoPedido ? { id: uid, ...pessoa(uid).verificacaoPedido } : null);
  const pendentes = D.pendVerif.map((u) => ({ p: pessoa(u), v: pedidoDe(u) })).filter((x) => !x.p.verificado).sort((a, b) => ms(a.v?.criadoEm || a.p.solicitacaoVerificacaoEm) - ms(b.v?.criadoEm || b.p.solicitacaoVerificacaoEm));
  const decididas = (st) => D.verificacoes.filter((v) => v.status === st).sort((a, b) => ms(b.analisadaEm) - ms(a.analisadaEm));
  const kp = h("div", "ad-kpis");
  const aprov = decididas("aprovada"), recus = decididas("recusada");
  kp.append(destaque({ rotulo: "Esperando análise", valor: pendentes.length, alerta: pendentes.some((x) => ms(x.v?.criadoEm || x.p.solicitacaoVerificacaoEm) < agora() - 3 * DIA) }),
    destaque({ rotulo: "Aprovadas", valor: aprov.length }), destaque({ rotulo: "Não aprovadas", valor: recus.length }),
    destaque({ rotulo: "Taxa de aprovação", valor: aprov.length + recus.length ? Math.round(100 * aprov.length / (aprov.length + recus.length)) : 0, formato: (v) => (aprov.length + recus.length ? v + "%" : "—") }));
  const fil = chips([["pendente", `Esperando (${pendentes.length})`], ["aprovada", `Aprovadas (${aprov.length})`], ["recusada", `Não aprovadas (${recus.length})`]], filtroVerif, (v) => { filtroVerif = v; pintar(); });
  const lista = h("div", "ad-lista"); el.append(fil, lista); blocoSemVerificacao(el); el.append(dobra("Números", () => kp));
  function pintar() {
    if (filtroVerif === "pendente") lista.replaceChildren(...(pendentes.length ? pendentes.map(({ p, v }) => cartaoPedido(p, v)) : [h("div", "ad-vazio", "Nenhum pedido de verificação esperando.")]));
    else { const l = decididas(filtroVerif); lista.replaceChildren(...(l.length ? l.map((v) => cartaoDecidido(v)) : [h("div", "ad-vazio", "Nada por aqui ainda.")])); }
  }
  function linhaConf(ok, texto) { const d = h("div", "ad-vf-conf " + (ok === true ? "ok" : ok === false ? "nao" : "")); d.append(h("span", "ic", ok === true ? "✓" : ok === false ? "!" : "·"), h("span", null, texto)); return d; }
  function cartaoPedido(p, v) {
    const c = h("article", "ad-item ad-vf"); c.dataset.item = `verificacao:${p.uid}`;
    const top = h("div", "cab"); top.append(pessoaCel(p, p.nickname ? "@" + p.nickname : ""));
    if (v?.categoria) top.append(selo(TIPOS_VERIF[v.categoria] || v.categoria, "info"));
    top.append(h("span", "quando", `pediu ${relativo(v?.criadoEm || p.solicitacaoVerificacaoEm)}`));
    c.appendChild(top);
    const corpo = h("div", "ad-vf-corpo");
    // documento
    const doc = h("div", "ad-vf-doc");
    if (v?.documento) {
      const im = document.createElement("img"); im.src = v.documento; im.alt = "Documento enviado"; im.loading = "lazy";
      im.addEventListener("click", () => { const f = h("div", "ad-modal-fundo ad-vf-zoom"); const g = document.createElement("img"); g.src = v.documento; g.alt = "Documento"; f.appendChild(g); f.addEventListener("click", () => f.remove()); document.body.appendChild(f); });
      doc.append(im, h("small", null, `${DOCS_VERIF[v.documentoTipo] || "Documento"} · toque para ampliar`));
      // Selfie segurando o documento: o rosto tem que ser o mesmo da foto do documento.
      if (v.selfie) {
        const sf = document.createElement("img"); sf.src = v.selfie; sf.alt = "Selfie com o documento"; sf.loading = "lazy"; sf.className = "ad-vf-selfie";
        sf.addEventListener("click", () => { const f = h("div", "ad-modal-fundo ad-vf-zoom"); const g = document.createElement("img"); g.src = v.selfie; g.alt = "Selfie"; f.appendChild(g); f.addEventListener("click", () => f.remove()); document.body.appendChild(f); });
        doc.append(sf, h("small", null, "Selfie com o documento · o rosto é o mesmo do documento?"));
      } else doc.append(h("small", "ad-vf-semselfie", "Sem selfie (pedido feito antes da selfie ser pedida)"));
    } else doc.append(h("div", "ad-vf-semdoc", v ? "Sem foto do documento (pedido feito antes das regras novas)" : "Pedido antigo, sem formulário"), h("small", null, "Peça o documento pelo suporte, se precisar"));
    // conferências
    const conf = h("div", "ad-vf-confs");
    const nomePerfil = p.nome || v?.conhecidoComo || "";
    if (v?.nomeLegal) {
      const iguais = semAcentoV(v.nomeLegal).split(" ").filter((x) => x.length > 2).some((x) => semAcentoV(nomePerfil).includes(x));
      conf.append(linhaConf(iguais, `Nome no documento: ${v.nomeLegal}`), linhaConf(null, `Nome no perfil: ${nomePerfil || "—"}`));
    }
    // idade: só maiores de 18 (a data do cadastro a pessoa pode mudar; vale a do documento)
    const anos = idade(p.dataNascimento), menor = anos != null && anos < 18;
    conf.append(linhaConf(anos == null ? null : !menor, anos == null ? "Sem data de nascimento no cadastro: confira a idade no documento"
      : `Nascimento no cadastro: ${new Date(p.dataNascimento + "T00:00:00").toLocaleDateString("pt-BR")} (${anos} anos${menor ? " · menor de idade" : ""}). Confira no documento`));
    const dias = ms(p.criadoEm) ? Math.floor((agora() - ms(p.criadoEm)) / DIA) : null;
    conf.append(linhaConf(dias == null ? null : dias >= 7, `Conta desde ${data(p.criadoEm)}${dias != null ? ` (${dias} dias)` : ""}`));
    const den = D.denuncias.filter((d) => d.alvoId === p.uid);
    conf.append(linhaConf(!den.length, den.length ? `${den.length} denúncia(s) contra (${den.filter((d) => d.status === "resolvida").length} confirmadas)` : "Nenhuma denúncia contra"));
    const sanc = D.sancoes.get?.(p.uid); conf.append(linhaConf(!sanc, sanc ? `Já teve ${sanc.tipo === "banimento" ? "banimento" : "suspensão"}` : "Nunca foi suspensa"));
    const outros = v?.nomeLegal ? D.verificacoes.filter((x) => x.id !== p.uid && semAcentoV(x.nomeLegal) === semAcentoV(v.nomeLegal)) : [];
    if (v?.nomeLegal) conf.append(linhaConf(!outros.length, outros.length ? `Mesmo nome no documento em outra(s) conta(s): ${outros.map((x) => pessoa(x.id).nome || x.id).join(", ")} (possível conta duplicada)` : "Nome do documento não aparece em outra conta"));
    negociosDe(p.uid).then(({ negocios: negs }) => { if (negs.length) conf.append(linhaConf(null, `${negs.length} negócio(s): ${negs.map((n) => n.nome).slice(0, 3).join(", ")}`)); });
    conf.append(linhaConf(!!p.fotoPerfil, p.fotoPerfil ? "Tem foto de perfil" : "Sem foto de perfil"));
    if (v?.links?.length) { const ls = h("div", "ad-vf-links"); v.links.forEach((l) => { const a = h("a", null, l.replace(/^https?:\/\//, "").slice(0, 60)); a.href = l; a.target = "_blank"; a.rel = "noopener noreferrer"; ls.appendChild(a); }); conf.appendChild(ls); }
    if (v?.motivo) conf.appendChild(h("div", "trecho", v.motivo));
    corpo.append(doc, conf);
    c.appendChild(corpo);
    const ac = h("div", "ad-acoes");
    ac.append(btn("Ver ficha", "", () => abrirFicha(p.uid)));
    if (pode("moderar")) {
      const apr = btn("Aprovar", "pri", () => aprovar(p, v));
      // Pedido antigo (sem formulário nem documento): as regras só deixam o dono aprovar.
      const antigo = !(v && D.verificacoes.includes(v)), soDono = antigo && C.papel !== "dono";
      if (menor) { apr.disabled = true; apr.title = "Menores de 18 anos não podem ser verificados"; }
      else if (soDono) { apr.disabled = true; apr.title = "Pedido sem documento: só o dono do Help Floripa pode aprovar"; c.appendChild(h("div", "ad-vf-nota", "Pedido sem documento: só o dono do Help Floripa pode aprovar. Peça à pessoa que envie o pedido de novo pelo Help Floripa, com o documento.")); }
      ac.append(btn("Recusar", "perigo", () => recusar(p, v, menor ? "idade" : "")), apr);
    }
    c.appendChild(ac);
    if (menor) c.insertBefore(h("div", "ad-vf-alerta", `Menor de idade (${anos} anos): a verificação é só para maiores de 18. Recuse com o motivo "idade".`), corpo);
    return c;
  }
  function cartaoDecidido(v) {
    const p = pessoa(v.id);
    const c = h("article", "ad-item");
    const top = h("div", "cab"); top.append(pessoaCel(p, p.nickname ? "@" + p.nickname : ""), selo(v.status === "aprovada" ? "Aprovada" : "Não aprovada", v.status === "aprovada" ? "bom" : "critico"));
    if (v.categoria) top.append(selo(TIPOS_VERIF[v.categoria] || v.categoria, "info"));
    top.append(h("span", "quando", dataHora(v.analisadaEm)));
    c.append(top, h("div", "meta", `${v.nomeLegal ? "Documento: " + v.nomeLegal + " · " : ""}decidido por ${nomeEquipe(v.analisadaPor)}`));
    if (v.motivoRecusa) c.appendChild(h("div", "trecho", v.motivoRecusa));
    const ac = h("div", "ad-acoes"); ac.append(btn("Ver ficha", "", () => abrirFicha(v.id)));
    if (v.status === "aprovada" && pode("moderar") && pessoa(v.id).verificado) ac.append(btn("Tirar o selo", "perigo", async () => {
      if (!(await confirmarHF({ titulo: "Tirar o selo?", texto: "O perfil deixa de aparecer como verificado.", ok: "Tirar o selo", icone: "olhoOff" }))) return;
      await definirSelo(v.id, false); toast("Selo retirado"); pintar();
    }));
    c.appendChild(ac);
    return c;
  }
  // A decisão vai pelo servidor (função verificacao): grava o pedido apagando a foto do documento e a selfie, dá ou tira
  // o selo, devolve os negócios que saíram do ar por falta de verificação, registra e avisa a pessoa numa vez só.
  async function decidir(p, v, aprovar, motivo = "", idade = false) {
    try { await chamarFuncao("verificacao", "decidir", { uid: p.uid, aprovar, motivo: motivo.slice(0, 500), idade }, 120000); }
    catch (e) { console.warn("Verificação:", e.code || e); toast(e.message || "Não foi possível gravar a decisão."); return false; }
    if (v) { Object.assign(v, { status: aprovar ? "aprovada" : "recusada", analisadaPor: C.eu.uid, analisadaEm: { toMillis: () => Date.now() }, motivoRecusa: aprovar ? "" : motivo }); delete v.documento; delete v.selfie; }
    const ps = D.pessoas.get(p.uid); if (ps) { ps.verificado = aprovar; ps.solicitacaoVerificacao = false; delete ps.verificacaoPedido; }
    D.pendVerif = D.pendVerif.filter((x) => x !== p.uid);
    try { C.contadores(); } catch {}
    return true;
  }
  async function aprovar(p, v) {
    if (!(await confirmItemV(p))) return;
    if (!(await decidir(p, v, true))) return;
    toast("Perfil verificado"); C.irPara("verificacoes");
  }
  async function confirmItemV(p) { return confirmarItem(null, `verificacao:${p.uid}`); }
  async function recusar(p, v, sugerido = "") {
    const r = await modal({ titulo: "Não aprovar a verificação", texto: "A pessoa recebe o motivo e pode pedir de novo em 30 dias.", campos: [
      { nome: "pronto", rotulo: "Motivo", tipo: "select", opcoes: MOTIVOS_RECUSA.map(([k, t]) => [k, k === "outro" ? "Outro (escrever)" : t.slice(0, 70) + (t.length > 70 ? "…" : "")]), valor: sugerido || "doc" },
      { nome: "texto", rotulo: "Mensagem para a pessoa (opcional: completa ou troca o motivo)", tipo: "textarea" }], botao: "Não aprovar", perigo: true });
    if (!r) return;
    const base = (MOTIVOS_RECUSA.find((m) => m[0] === r.pronto) || [])[1] || "";
    const motivo = [base, String(r.texto || "").trim()].filter(Boolean).join(" ") || "O perfil não atende aos critérios de verificação no momento.";
    if (!(await decidir(p, v, false, motivo, r.pronto === "idade"))) return;
    toast("Pedido não aprovado"); C.irPara("verificacoes");
  }
  pintar();
}

// ======================================================= ESTATÍSTICAS
let periodoEst = 30, compararEst = false, ufEst = "", cidadeEst = "", bairroEst = "";
// Mostra o andamento enquanto os números não chegam e desenha quando chegam (se a pessoa ainda está na página).
function comResumo(el, lugares, desenhar) {
  const w = h("div", "ad-vazio", "Contando…"); el.appendChild(w); const vez = (el._vezResumo = (el._vezResumo || 0) + 1);
  const pedir = (forcar) => Promise.all(lugares.map((l) => lerResumo(l, { forcar, andamento: (n) => { w.textContent = `Contando… ${num(n)}`; } })))
    .then((r) => { if (w.isConnected && el._vezResumo === vez) { w.remove(); desenhar(...r); } })
    .catch((e) => { console.warn("Resumo:", e); w.replaceChildren(h("p", null, e.message || "Não deu para contar agora."), btn(e.muitas ? "Contar neste aparelho" : "Tentar de novo", "", () => { w.textContent = "Contando…"; return pedir(!!e.muitas); })); });
  pedir(false);
}
// "Atualizado às 14:05" e, para donos e moderação, contar de novo.
const atualizadoEm = (r) => { const t = new Date(r.em), hoje = t.toDateString() === new Date().toDateString(); return `números de ${hoje ? "" : t.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) + ", "}${t.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`; };
const btnAtualizar = (refazer) => (pode("moderar") ? [btn("Atualizar os números", "", async (b) => { b.textContent = "Contando…"; toast("Contando de novo…"); try { const r = await atualizarResumo((n) => { b.textContent = `Contando… ${num(n)}`; }); toast(r.feito ? "Números atualizados" : r.motivo === "rodando" ? "Já está contando. Volte em alguns minutos." : "Já está atualizado."); } finally { b.textContent = "Atualizar os números"; } refazer(); })] : []);
export function estatisticas(el) {
  const cid = cidadeEst && "cid_" + cidadeEst, lugar = bairroEst ? `bai_${cidadeEst}|${bairroEst}` : cid || (ufEst ? "uf_" + ufEst : "br");
  const lugares = [...new Set(["br", ufEst && "uf_" + ufEst, cid, lugar].filter(Boolean))];
  comResumo(el, lugares, (...r) => desenharEstatisticas(el, Object.fromEntries(r.map((x, i) => [lugares[i], x.x])), lugar, r[0]));
}
// Baixar em PDF ou Excel: o mesmo conteúdo, com a marca, quem baixou e o código (admin-documentos.js).
const btnBaixar = (nome, montar) => btn("Baixar", "pri", () => abrirMenu("Baixar", [["PDF", "pdf"], ["Excel", "xlsx"]].map(([rot, f]) => [rot, async () => { try { const { abas, capa } = montar(); await baixarDocumento(f, nome, abas, capa); } catch (e) { console.error(e); toast(e.message || "Não foi possível baixar agora."); } }])));
const porValor = (o) => Object.entries(o || {}).sort((a, b) => b[1] - a[1]);
function desenharEstatisticas(el, R, lugar, geral) {
  const { br } = R, x = R[lugar], P = periodo(periodoEst), { mensal, rotulo } = P, S = br.s;
  const refazer = () => { el.replaceChildren(); estatisticas(el); };
  const topo = h("div", "ad-cab-acoes");
  const cmp = h("button", "ad-bt", compararEst ? "Parar de comparar" : "Comparar com o período anterior"); cmp.type = "button";
  cmp.addEventListener("click", () => { compararEst = !compararEst; refazer(); });
  // Uma linha: lugar, Baixar e ⋯ (comparar, contar de novo); o período embaixo, em abas.
  const barra = h("div", "ad-cab-linha"), extras = [cmp, ...btnAtualizar(refazer)];
  topo.append(barra, seletorPeriodo(periodoEst, (v) => { periodoEst = v; refazer(); }));
  el.appendChild(cab("Estatísticas", `${rotulo[0].toUpperCase() + rotulo.slice(1)}${compararEst ? " · comparando com o período anterior" : ""} · ${atualizadoEm(geral)}`, topo));
  const g = h("div", "ad-grade");
  // Filtro em cascata Estado → Cidade → Bairro.
  const opt = (sel, v, t) => { const o = h("option", null, t); o.value = v; if (v === sel) o.selected = true; return o; };
  const filtro = (nome, todos, atual, itens, aoMudar) => { const sl = h("select", "ad-sel"); sl.setAttribute("aria-label", `Filtrar por ${nome}`); sl.append(opt(atual, "", todos), ...itens.map(([v, n, t]) => opt(atual, v, `${t || v} (${num(n)})`))); sl.addEventListener("change", () => { aoMudar(sl.value); refazer(); }); return sl; };
  const filtros = [filtro("estado", "Todos os estados", ufEst, porValor(br.uf).map(([u, n]) => [u, n, NOME_UF[u] || u]), (v) => { ufEst = v; cidadeEst = bairroEst = ""; })];
  if (ufEst) filtros.push(filtro("cidade", "Todas as cidades", cidadeEst, porValor(R["uf_" + ufEst].cid), (v) => { cidadeEst = v; bairroEst = ""; }));
  if (cidadeEst) filtros.push(filtro("bairro", "Todos os bairros", bairroEst, porValor(R["cid_" + cidadeEst].bai), (v) => { bairroEst = v; }));
  const lug = h("div", "ad-cab-lugar"); lug.append(...filtros); barra.append(lug, btnBaixar("estatisticas", () => ({ abas, capa })), ...extras, botaoMais(extras));
  // Cada cartão também vira uma aba do "Baixar tudo (Excel)"; a capa "Resumo" traz período, filtro e números principais.
  const abas = [];
  const addCartao = (o) => { abas.push({ nome: o.titulo, titulo: o.titulo, sub: o.sub, cabecalho: o.cabecalho, linhas: o.linhas, grafico: { tipo: o.grafico || "coluna", titulo: o.titulo }, total: o.total }); return cartao(o); };
  const noP = (m) => somaDias(m, P.de, P.ate), antesP = (m) => somaDias(m, P.aDe, P.aAte), brasil = ufEst ? " · Brasil todo" : "";
  const negocios = {}; Object.keys(TIPOS_NEG).forEach((t) => Object.entries(S["neg_" + t] || {}).forEach(([d, n]) => { negocios[d] = (negocios[d] || 0) + n; }));
  const capa = {
    titulo: "Estatísticas",
    descricao: "Quem usa o Help Floripa, de onde, e como a plataforma cresce",
    periodo: `${rotulo} (${P.texto})`,
    filtro: ufEst ? [`Estado: ${NOME_UF[ufEst] || ufEst}`, cidadeEst ? `Cidade: ${cidadeEst}` : "", bairroEst ? `Bairro: ${bairroEst}` : ""].filter(Boolean).join(" · ") : "Nenhum (Brasil todo)",
    autor: C.nome || "",
    indicadores: [
      ["Usuários (total)", x.t, ""],
      ["Novos usuários", noP(x.d), antesP(x.d)],
      ["Ativos no período (último acesso)", noP(x.a), antesP(x.a)],
      [`Novos perfis de negócio${brasil}`, noP(negocios), antesP(negocios)],
      [`Publicações no Diário${brasil}`, noP(S.posts), antesP(S.posts)]
    ]
  };
  // Série do período e, para comparar, a mesma do período anterior.
  const serieComp = (m, titulo, cor, sub) => {
    const atual = serieDe(m, P.de, P.ate, mensal);
    if (!compararEst) return addCartao({ titulo, sub, cabecalho: [mensal ? "Mês" : "Dia", "Novos"], linhas: atual.map((p) => [p.rotulo, p.valor]), desenhar: (a) => linha(a, { pontos: atual, cor }), grafico: "linha" });
    const ant = serieDe(m, P.aDe, P.aAte, mensal);
    const series = [{ nome: "Período atual", cor, valores: atual.map((p) => p.valor) }, { nome: "Período anterior", cor: "var(--viz-4)", valores: atual.map((_, i) => ant[i]?.valor ?? 0), tracejada: true }];
    const linhas = atual.map((p, i) => [p.rotulo, p.valor, ant[i]?.valor ?? 0]);
    return addCartao({ titulo, sub, cabecalho: [mensal ? "Mês" : "Dia", "Atual", "Anterior"], linhas, desenhar: (a) => linhaComparada(a, { rotulos: atual.map((p) => p.rotulo), series }), grafico: "linha" });
  };
  const acum = acumulada(serieDe(x.d, P.de, P.ate, mensal), x.sd + somaDias(x.d, "", P.aAte));
  g.appendChild(serieComp(x.d, `Novos usuários por ${mensal ? "mês" : "dia"}`, "var(--viz-1)"));
  g.appendChild(addCartao({ titulo: "Total de usuários", sub: "Crescimento acumulado", cabecalho: [mensal ? "Mês" : "Dia", "Total"], linhas: acum.map((p) => [p.rotulo, p.valor]), desenhar: (a) => linha(a, { pontos: acum, cor: "var(--viz-3)" }), nomeArquivo: "total-usuarios", grafico: "linha", total: false }));
  // atividade
  const atras = (n) => new Date(Date.now() - 3 * 36e5 - n * DIA).toISOString().slice(0, 10);
  const ac = [["Hoje", 0, 0], ["1 a 7 dias", 7, 1], ["8 a 30 dias", 30, 8], ["31 a 90 dias", 90, 31]].map(([rot, a, b]) => ({ rotulo: rot, valor: somaDias(x.a, atras(a), b ? atras(b) : "9") }));
  ac.push({ rotulo: "Mais de 90 dias", valor: somaDias(x.a, "", atras(91)) }, { rotulo: "Sem registro", valor: x.sa });
  g.appendChild(addCartao({ titulo: "Último acesso", sub: "Quem voltou ao Help Floripa e quando (\"sem registro\" inclui quem esconde o online)", cabecalho: ["Último acesso", "Pessoas"], linhas: ac.map((p) => [p.rotulo, p.valor]), desenhar: (a) => barras(a, { itens: ac }), nomeArquivo: "ultimo-acesso" }));
  // idades
  const ids = Object.entries(x.i).map(([i, n]) => [Number(i), n]).sort((a, b) => a[0] - b[0]), comIdade = ids.reduce((t, [, n]) => t + n, 0);
  const fx = [["16–17", 16, 17], ["18–24", 18, 24], ["25–34", 25, 34], ["35–44", 35, 44], ["45–54", 45, 54], ["55–64", 55, 64], ["65+", 65, 200]].map(([rot, a, b]) => ({ rotulo: rot, valor: ids.filter(([i]) => i >= a && i <= b).reduce((t, [, n]) => t + n, 0) }));
  let passou = 0; const mediana = (ids.find(([, n]) => (passou += n) > comIdade / 2) || [0])[0];
  g.appendChild(addCartao({ titulo: "Faixa etária", sub: comIdade ? `Idade média ${(ids.reduce((t, [i, n]) => t + i * n, 0) / comIdade).toFixed(0)} · mediana ${mediana} · ${num(x.si)} sem data` : "Sem datas de nascimento", cabecalho: ["Faixa", "Pessoas"], linhas: fx.map((p) => [p.rotulo, p.valor]), desenhar: (a) => barras(a, { itens: fx }), nomeArquivo: "faixa-etaria" }));
  // regiões: o que cabe dentro do lugar escolhido
  const maiores = (l, n, outros) => { const t = l.slice(0, n).map(([rot, valor]) => ({ rotulo: rot, valor })), r = l.slice(n).reduce((a, [, v]) => a + v, 0); if (r) t.push({ rotulo: outros, valor: r }); return t; };
  if (!ufEst) { const l = porValor(br.uf).map(([u, n]) => [`${NOME_UF[u] || u} (${u})`, n]), t = maiores(l, 9, "Outros"); g.appendChild(addCartao({ titulo: "Estados", sub: br.semUf ? `${num(br.semUf)} sem estado informado` : "Todas as contas com estado", cabecalho: ["Estado", "Pessoas"], linhas: l, desenhar: (a) => barras(a, { itens: t, horizontal: true, cor: "var(--viz-2)" }), nomeArquivo: "estados", grafico: "barra" })); }
  if (!cidadeEst) { const l = porValor(x.cid), t = maiores(l, 9, "Outras"); g.appendChild(addCartao({ titulo: "Cidades", sub: ufEst ? NOME_UF[ufEst] || ufEst : `${num(br.semCid)} sem cidade informada`, cabecalho: ["Cidade", "Pessoas"], linhas: l, desenhar: (a) => barras(a, { itens: t, horizontal: true }), nomeArquivo: "cidades", grafico: "barra" })); }
  if (!bairroEst) { const l = porValor(x.bai), t = maiores(l.slice(0, 10), 10); g.appendChild(addCartao({ titulo: "Bairros", sub: "Só de quem salvou endereço nas configurações", cabecalho: ["Bairro", "Pessoas"], linhas: l, desenhar: (a) => barras(a, { itens: t, horizontal: true, cor: "var(--viz-3)" }), nomeArquivo: "bairros", grafico: "barra" })); }
  // público
  const pub = [{ rotulo: "Só clientes", valor: x.t - x.don }, { rotulo: "Têm negócio", valor: x.don, cor: "var(--viz-2)" }];
  g.appendChild(addCartao({ titulo: "Público", sub: "Clientes x quem anuncia", cabecalho: ["Grupo", "Pessoas"], linhas: pub.map((p) => [p.rotulo, p.valor]), desenhar: (a) => barras(a, { itens: pub }), nomeArquivo: "publico" }));
  const neg = Object.entries(TIPOS_NEG).map(([k2, rot], i) => ({ rotulo: rot, valor: noP(S["neg_" + k2]), cor: `var(--viz-${i + 1})` }));
  g.appendChild(addCartao({ titulo: "Novos negócios no período", sub: brasil && "Brasil todo", cabecalho: ["Tipo", "Novos"], linhas: neg.map((p) => [p.rotulo, p.valor]), desenhar: (a) => barras(a, { itens: neg }), nomeArquivo: "novos-negocios" }));
  // conteúdo
  g.appendChild(serieComp(S.posts, `Publicações no Diário por ${mensal ? "mês" : "dia"}`, "var(--viz-2)", brasil && "Brasil todo"));
  // notas
  const est = [5, 4, 3, 2, 1].map((n) => ({ rotulo: `${n}★`, valor: br.notas[n - 1], cor: n >= 4 ? "var(--viz-3)" : n === 3 ? "var(--viz-4)" : "var(--viz-2)" }));
  g.appendChild(addCartao({ titulo: "Distribuição das notas", sub: "Avaliações de negócios" + brasil, cabecalho: ["Nota", "Avaliações"], linhas: est.map((p) => [p.rotulo, p.valor]), desenhar: (a) => barras(a, { itens: est }), nomeArquivo: "notas" }));
  // privacidade
  const priv = [{ rotulo: "Online visível", valor: x.t - x.oc }, { rotulo: "Online oculto", valor: x.oc, cor: "var(--viz-4)" }];
  g.appendChild(addCartao({ titulo: "Preferência de privacidade", sub: "Quem mostra quando está online", cabecalho: ["Preferência", "Pessoas"], linhas: priv.map((p) => [p.rotulo, p.valor]), desenhar: (a) => barras(a, { itens: priv }), nomeArquivo: "privacidade" }));
  // histórico automático
  if (D.estatisticas.length) {
    const s = [...D.estatisticas].sort((a, b) => a.id.localeCompare(b.id)).map((x) => ({ rotulo: x.id.slice(5).split("-").reverse().join("/"), valor: x.ativos1 || 0 }));
    g.appendChild(addCartao({ titulo: "Ativos por dia (histórico)", sub: "Do relatório automático diário", cabecalho: ["Dia", "Ativos (24 h)"], linhas: s.map((p) => [p.rotulo, p.valor]), desenhar: (a) => linha(a, { pontos: s, cor: "var(--viz-3)" }), largo: true, nomeArquivo: "ativos-historico", grafico: "linha", total: false }));
  }
  el.appendChild(g);
}

// ======================================================= COMUNICADOS
export function comunicados(el) {
  const novo = pode("moderar") ? btn("Novo comunicado", "pri", () => editar(null)) : null;
  el.appendChild(cab("Comunicados", "", novo));
  const lista = h("div", "ad-lista");
  if (!D.comunicados.length) lista.appendChild(h("div", "ad-vazio", "Nenhum comunicado criado."));
  [...D.comunicados].sort((a, b) => ms(b.em) - ms(a.em)).forEach((c) => {
    const it = h("article", "ad-item"); const top = h("div", "cab");
    const vivo = c.ativo && (!c.ate || ms(c.ate) > agora());
    top.append(selo(vivo ? "No ar" : "Fora do ar", vivo ? "bom" : "neutro"), selo({ info: "Informativo", novidade: "Novidade", alerta: "Alerta" }[c.tipo] || c.tipo, "info"), h("span", "quando", dataHora(c.em)));
    // Prévia: do jeito que aparece no início do site.
    const prev = cartaoComunicado(c); prev.style.margin = "4px 0 2px"; prev.style.animation = "none";
    it.append(top, prev);
    if (c.ate) it.appendChild(h("div", "meta", `Sai do ar em ${dataHora(c.ate)}`));
    const ac = h("div", "ad-acoes"); if (pode("moderar")) ac.append(btn("Editar", "", () => editar(c)), btn(c.ativo ? "Tirar do ar" : "Colocar no ar", "", async () => { const { fb } = C; await fb.updateDoc(fb.doc(fb.db, "comunicados", c.id), { ...limpo(c), ativo: !c.ativo, por: C.eu.uid }); c.ativo = !c.ativo; await registrar("comunicado_" + (c.ativo ? "on" : "off"), "", c.titulo); C.irPara("comunicados"); }), btn("Apagar", "perigo", async () => { if (!(await confirmarHF({ titulo: "Apagar este comunicado?", texto: "Ele sai do ar e não dá para desfazer.", ok: "Apagar", icone: "lixo" }))) return; const { fb } = C; await fb.deleteDoc(fb.doc(fb.db, "comunicados", c.id)); D.comunicados = D.comunicados.filter((x) => x !== c); await registrar("comunicado_apagar", "", c.titulo); C.irPara("comunicados"); }));
    it.appendChild(ac); lista.appendChild(it);
  });
  el.appendChild(lista);
  function limpo(c) { const o = { titulo: c.titulo, texto: c.texto || "", tipo: c.tipo, ativo: !!c.ativo, por: C.eu.uid, em: c.em }; if (c.link) o.link = c.link; if (c.ate) o.ate = c.ate; return o; }
  async function editar(c) {
    const v = await modal({ titulo: c ? "Editar comunicado" : "Novo comunicado", campos: [
      { nome: "titulo", rotulo: "Título", max: 120, obrigatorio: true, valor: c?.titulo }, { nome: "texto", rotulo: "Texto", tipo: "textarea", max: 600, valor: c?.texto },
      { nome: "tipo", rotulo: "Tipo", tipo: "select", opcoes: [["novidade", "Novidade"], ["info", "Informativo"], ["alerta", "Alerta (manutenção, golpe circulando...)"]], valor: c?.tipo || "novidade" },
      { nome: "link", rotulo: "Link (opcional)", valor: c?.link || "", dica: "ex.: ajuda.html" },
      { nome: "dias", rotulo: "Ficar no ar por", tipo: "select", opcoes: [...(c?.ate && ms(c.ate) > agora() ? [["manter", `Manter o prazo atual (até ${dataHora(c.ate)})`]] : []), ["0", "Até eu tirar"], ["1", "1 dia"], ["3", "3 dias"], ["7", "7 dias"], ["30", "30 dias"]], valor: c?.ate && ms(c.ate) > agora() ? "manter" : "0" }
    ], botao: "Salvar e colocar no ar" });
    if (!v) return;
    const { fb } = C;
    const dados = { titulo: v.titulo, texto: v.texto, tipo: v.tipo, ativo: true, por: C.eu.uid, em: fb.serverTimestamp() };
    if (v.link && /^[\w./?=&#-]+$/.test(v.link) && !/^\/\//.test(v.link)) dados.link = v.link;
    if (v.dias === "manter") dados.ate = c.ate;
    else if (Number(v.dias)) dados.ate = fb.Timestamp.fromDate(new Date(agora() + Number(v.dias) * DIA));
    if (c) await fb.setDoc(fb.doc(fb.db, "comunicados", c.id), dados); else await fb.addDoc(fb.collection(fb.db, "comunicados"), dados);
    await registrar(c ? "comunicado_editar" : "comunicado_novo", "", v.titulo); toast("Comunicado no ar"); await C.recarregar(false); C.irPara("comunicados");
  }
}

// ======================================================= RELATÓRIOS
let periodoRel = 30;
export function relatorios(el) { comResumo(el, ["br"], (r) => desenharRelatorios(el, r)); }
function desenharRelatorios(el, geral) {
  const br = geral.x, S = br.s, P = periodo(periodoRel), { mensal, rotulo, dias } = P;
  const refazer = () => { el.replaceChildren(); relatorios(el); };
  const topo = h("div", "ad-cab-acoes"); const barra = h("div", "ad-cab-linha"), extras = btnAtualizar(refazer); topo.append(barra, seletorPeriodo(periodoRel, (v) => { periodoRel = v; refazer(); }));
  el.appendChild(cab("Relatórios", `${rotulo[0].toUpperCase() + rotulo.slice(1)} · ${atualizadoEm(geral)}`, topo));
  // Indicadores do período x o período anterior de mesmo tamanho.
  const dois = (m) => [somaDias(m, P.de, P.ate), somaDias(m, P.aDe, P.aAte)], soma2 = (l) => l.reduce((t, [a, b]) => [t[0] + a, t[1] + b], [0, 0]);
  const linhas = [
    ["Usuários no fim do período", br.sd + somaDias(br.d, "", P.ate), br.sd + somaDias(br.d, "", P.aAte)],
    ["Novos usuários", ...dois(br.d)], ["Ativos no período (último acesso)", ...dois(br.a)],
    ["Novos perfis de negócio", ...soma2(Object.keys(TIPOS_NEG).map((t) => dois(S["neg_" + t])))],
    ["Novos anúncios de imóvel", ...dois(S.anuncios)], ["Publicações no Diário", ...dois(S.posts)],
    ["Reclamações abertas", ...dois(S.queixas)], ["Reclamações resolvidas", ...dois(S.queixasRes)],
    ["Denúncias recebidas", ...dois(S.den)], ["Denúncias resolvidas", ...dois(S.denRes)],
    ["Chamados de suporte", ...dois(S.sup)], ["Propostas de parceria", ...dois(S.parc)],
    ["Sanções aplicadas", ...dois(S.sanc)], ["Chamados encerrados", ...dois(S.supFech)]
  ];
  // Tempo médio até a 1ª resposta da equipe, em horas (só entra se houve resposta no período).
  const horas = dois(S.respHoras), quantas = dois(S.respN);
  linhas.push(["1ª resposta média (horas)", ...[0, 1].map((i) => (quantas[i] ? Math.round((horas[i] / quantas[i]) * 10) / 10 : ""))]);
  // Destaques do período (com a seta de comparação).
  const kp = h("div", "ad-kpis");
  const kpi = (rot, i) => { const [, atual, antes] = linhas[i]; kp.appendChild(destaque({ rotulo: rot, valor: atual, antes: typeof antes === "number" ? antes : null })); };
  kpi("Novos usuários", 1); kpi("Novos negócios", 3); kpi("Publicações", 5); kpi("Reclamações abertas", 6); kpi("Chamados", 10); kpi("Propostas", 11);
  el.appendChild(kp);
  // Gráficos do período.
  const g = h("div", "ad-grade");
  // "Baixar tudo": capa "Resumo" com todos os indicadores (e a variação) + uma aba por gráfico.
  const abas = [];
  const capa = {
    titulo: "Relatório da plataforma",
    descricao: "Crescimento, negócios, atendimento e moderação no período",
    periodo: `${rotulo} (${P.texto})`,
    filtro: "Brasil todo",
    autor: C.nome || "",
    indicadores: linhas
  };
  const addCartao = (o) => { abas.push({ nome: o.titulo, titulo: o.titulo, sub: o.sub, cabecalho: o.cabecalho, linhas: o.linhas, grafico: { tipo: o.grafico || "coluna", titulo: o.titulo }, total: o.total }); return cartao(o); };
  const serieU = serieDe(br.d, P.de, P.ate, mensal);
  g.appendChild(addCartao({ titulo: `Novos usuários por ${mensal ? "mês" : "dia"}`, cabecalho: [mensal ? "Mês" : "Dia", "Novos"], linhas: serieU.map((p) => [p.rotulo, p.valor]), desenhar: (a) => linha(a, { pontos: serieU }), nomeArquivo: "novos-usuarios", grafico: "linha" }));
  const negTipo = Object.entries(TIPOS_NEG).map(([k, rot], i) => ({ rotulo: rot, valor: somaDias(S["neg_" + k], P.de, P.ate), cor: `var(--viz-${i + 1})` }));
  g.appendChild(addCartao({ titulo: "Novos negócios por tipo", sub: "No período", cabecalho: ["Tipo", "Novos"], linhas: negTipo.map((x) => [x.rotulo, x.valor]), desenhar: (a) => barras(a, { itens: negTipo }), nomeArquivo: "novos-negocios-periodo" }));
  const mov = [["Reclamações", 6, "var(--viz-2)"], ["Denúncias", 8, "var(--viz-4)"], ["Chamados", 10, "var(--viz-1)"], ["Parcerias", 11, "var(--viz-3)"]].map(([rot, i, cor]) => ({ rotulo: rot, valor: linhas[i][1], cor }));
  g.appendChild(addCartao({ titulo: "Moderação e contato no período", cabecalho: ["Área", "No período"], linhas: mov.map((x) => [x.rotulo, x.valor]), desenhar: (a) => barras(a, { itens: mov }), nomeArquivo: "moderacao-periodo" }));
  el.appendChild(g);
  const deAte = P.texto;
  // Grupos do comparativo: [índice em linhas, nome curto, "bom" quando sobe (1), quando desce (-1) ou neutro (0)]
  const GRUPOS_REL = [["Pessoas", [[0, "Usuários", 1], [1, "Novos", 1], [2, "Ativos", 1]]], ["Negócios e conteúdo", [[3, "Novos perfis de negócio", 1], [4, "Novos imóveis", 1], [5, "Publicações", 1], [11, "Propostas de parceria", 1]]],
    ["Atendimento", [[10, "Chamados recebidos", 0], [13, "Chamados encerrados", 1], [14, "1ª resposta (média)", -1], [6, "Reclamações abertas", -1], [7, "Reclamações resolvidas", 1]]], ["Moderação", [[8, "Denúncias recebidas", -1], [9, "Denúncias resolvidas", 1], [12, "Punições aplicadas", 0]]]];
  const mostra = (i, v) => (v === "" || v == null ? "—" : i === 14 ? `${num(v)} h` : num(v));
  const variacao = (v, ant) => { if (typeof v !== "number" || typeof ant !== "number") return ["", 0]; const d = v - ant; if (!d) return ["igual", 0]; return [ant ? `${d > 0 ? "+" : "−"}${num(Math.round(Math.abs(d / ant) * 100))}%` : `+${num(d)}`, Math.sign(d)]; };
  const comp = bloco("Comparativo", `${deAte}, comparado com ${dias === 1 ? "o dia anterior" : `os ${num(dias)} dias anteriores`}`); comp.classList.add("ad-comp");
  GRUPOS_REL.forEach(([nome, itens]) => {
    const g2 = document.createElement("table"), cp = document.createElement("caption"); cp.textContent = nome; g2.append(cp);
    const hd = h("tr"); ["", "Agora", "Antes", ""].forEach((x) => hd.appendChild(h("th", null, x))); g2.append(hd);
    itens.forEach(([i, rot, bom]) => {
      const [, v, ant] = linhas[i], [tx, dir] = variacao(v, ant);
      const tr = h("tr"); tr.append(h("td", null, rot), h("td", "v", mostra(i, v)), h("td", "a", mostra(i, ant)), h("td", "d" + (dir && bom ? (dir === bom ? " bom" : " ruim") : ""), tx)); g2.append(tr);
    });
    comp.append(g2);
  });
  let cidadesDoc = [];
  lerCidadesNovas(P.de, P.ate).then((topCid) => {
    if (!topCid.length) return;
    cidadesDoc = topCid;
    const g3 = document.createElement("table"), cp = document.createElement("caption"); cp.textContent = "De onde vieram os novos"; g3.append(cp);
    topCid.forEach(([c, n]) => { const tr = h("tr"); tr.append(h("td", null, c), h("td", "v", num(n))); g3.append(tr); }); comp.append(g3);
  }).catch((e) => console.warn("Cidades dos novos:", e));
  const ac = h("div", "ad-acoes");
  const outras = [];
  // O documento é mais completo que a tela: traz também de onde são as pessoas, as publicações, a receita (donos) e o dia a dia.
  capa.destaques = [0, 1, 2, 3].map((i) => linhas[i]);
  capa.grupos = GRUPOS_REL.map(([nome, itens]) => [nome, itens.map(([i, , bom]) => [...linhas[i], bom])]);
  const completo = () => {
    const acum = acumulada(serieU, br.sd + somaDias(br.d, "", P.aAte)), pub = serieDe(S.posts, P.de, P.ate, mensal), un = mensal ? "Mês" : "Dia", extra = [];
    const aba = (titulo, sub, cabecalho, l, tipo, o = {}) => ({ nome: titulo, titulo, sub, cabecalho, linhas: l, ...(tipo ? { grafico: { tipo, titulo } } : {}), ...o });
    extra.push(aba("Total de usuários", "Crescimento acumulado", [un, "Total"], acum.map((p) => [p.rotulo, p.valor]), "linha", { total: false }), aba(`Publicações por ${un.toLowerCase()}`, "Diário", [un, "Publicações"], pub.map((p) => [p.rotulo, p.valor]), "linha"),
      aba("Usuários por estado", "", ["Estado", "Pessoas"], porValor(br.uf).map(([u, n]) => [`${NOME_UF[u] || u} (${u})`, n]), "barra"), aba("Usuários por cidade", "", ["Cidade", "Pessoas"], porValor(br.cid), "barra"));
    if (cidadesDoc.length) extra.push(aba("De onde vieram os novos", "Cidades com mais contas novas no período", ["Cidade", "Novos"], cidadesDoc, "barra"));
    if (br.rec) { const m = serieDe(br.rec.d, P.de, P.ate, mensal); extra.push(aba("Receita no período", "Pagamentos confirmados. Visível só para os donos", [un, "Recebido (R$)"], m.map((p) => [p.rotulo, p.valor / 100]), mensal ? "coluna" : "linha")); }
    const dd = D.estatisticas.filter((x) => x.id >= P.de && x.id <= P.ate).sort((a, b) => a.id.localeCompare(b.id)).slice(-31);
    if (dd.length) extra.push(aba("Dia a dia", "Um retrato por dia", ["Dia", ...COL_DIA.map(([, r]) => r)], dd.map((d) => [d.id.split("-").reverse().join("/"), ...COL_DIA.map(([k]) => d[k] ?? "")]), "", { total: false }));
    return { abas: [...abas, ...extra], capa: { ...capa, indicadores: linhas } };
  };
  barra.append(btnBaixar("relatorio", completo), ...extras, ...(extras.length ? [botaoMais(extras)] : [])); ac.append(btn("Conferir documento", "", () => conferirDocumento()));
  outras.push(btn("Resumo", "", () => baixarCSV("resumo", ["Indicador", "Período", "Período anterior"], linhas, null, { titulo: "Resumo do período", periodo: capa.periodo })),
    btn("Negócios", "", planilhaNegocios), btn("Denúncias", "", planilhaDenuncias), btn("Reclamações", "", planilhaReclamacoes));
  el.insertBefore(comp, g);
  el.append(ac, dobra("Outras planilhas (Excel)", () => { const w = h("div", "ad-acoes"); w.append(...outras); return w; }));
  el.appendChild(historicoDiario());
}

// Um retrato por dia (tarefa diária do GitHub, estatisticas/{AAAA-MM-DD}). No celular ficam as colunas principais; tocar no
// dia mostra tudo. O dia é texto: passar por num() dava "NaN".
const COL_DIA = [["usuarios", "Usuários"], ["novos", "Novos"], ["ativos1", "Ativos"], ["negocios", "Negócios"], ["ativos7", "Ativos (7 dias)"], ["publicacoes", "Publicações"], ["denunciasNovas", "Denúncias novas"], ["reclamacoesAbertas", "Reclamações abertas"]];
const TUDO_DIA = [["usuarios", "Usuários"], ["novos", "Novos no dia"], ["novos7", "Novos em 7 dias"], ["ativos1", "Ativos no dia"], ["ativos7", "Ativos em 7 dias"], ["ativos30", "Ativos em 30 dias"], ["negocios", "Negócios"], ["anuncios", "Imóveis anunciados"], ["publicacoes", "Publicações"], ["publicacoesDia", "Publicações no dia"], ["conversas", "Conversas"], ["avaliacoes", "Avaliações"], ["denunciasNovas", "Denúncias novas"], ["reclamacoesAbertas", "Reclamações abertas"], ["chamadosAbertos", "Chamados abertos"], ["exclusoesAgendadas", "Exclusões agendadas"]];
function historicoDiario() {
  const dias = [...D.estatisticas].filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x.id)).sort((a, b) => b.id.localeCompare(a.id));
  const b = bloco("Dia a dia", dias.length ? "" : "Ainda não há dias guardados. Um retrato entra sozinho por dia."); b.classList.add("ad-dias");
  if (!dias.length) return b;
  const dt = (id) => new Date(id + "T12:00:00"), curto = (id) => dt(id).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }), v = (x) => (x == null ? "—" : num(x));
  if (dias.length > 1) { const serie = dias.slice(0, 60).reverse().map((d) => ({ rotulo: curto(d.id), valor: d.ativos1 || 0 })); b.appendChild(cartao({ titulo: "Pessoas ativas por dia", cabecalho: ["Dia", "Ativos"], linhas: serie.map((p) => [p.rotulo, p.valor]), desenhar: (a) => linha(a, { pontos: serie }), nomeArquivo: "ativos-por-dia" })); }
  const t = document.createElement("table"), hr = h("tr"); hr.append(h("th", null, "Dia"), ...COL_DIA.map(([, r], i) => h("th", i > 3 ? "so-pc" : "", r))); t.append(hr);
  const abrir = (d) => {
    const fundo = h("div", "ad-modal-fundo"), cx = h("div", "ad-modal"); cx.setAttribute("role", "dialog"); cx.setAttribute("aria-modal", "true");
    const nome = dt(d.id).toLocaleDateString("pt-BR", { weekday: "long", day: "numeric", month: "long" }); cx.setAttribute("aria-label", nome); cx.append(h("h3", null, nome[0].toUpperCase() + nome.slice(1)));
    const tb = h("div", "ad-comp"), tt = document.createElement("table"); const ant = dias[dias.indexOf(d) + 1];
    TUDO_DIA.filter(([k]) => d[k] != null).forEach(([k, r]) => { const tr = h("tr"), dif = ant?.[k] != null ? d[k] - ant[k] : 0; tr.append(h("td", null, r), h("td", "v", v(d[k])), h("td", "d", dif ? `${dif > 0 ? "+" : "−"}${num(Math.abs(dif))}` : "")); tt.append(tr); });
    tb.append(tt); const ac = h("div", "ad-acoes"); ac.append(btn("Fechar", "", () => fundo.remove())); cx.append(tb, ac); fundo.append(cx);
    fundo.addEventListener("click", (e) => { if (e.target === fundo) fundo.remove(); }); fundo.addEventListener("keydown", (e) => { if (e.key === "Escape") fundo.remove(); }); document.body.append(fundo); ac.firstChild.focus({ preventScroll: true });
  };
  let quantos = 14; const mais = btn("Ver mais dias", "", () => { quantos += 30; pintar(); });
  function pintar() {
    t.querySelectorAll("tr.dia").forEach((x) => x.remove());
    dias.slice(0, quantos).forEach((d) => { const tr = h("tr", "dia clicavel"); tr.tabIndex = 0; const c = h("td"); c.append(h("b", null, curto(d.id)), h("small", null, dt(d.id).toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", ""))); tr.append(c, ...COL_DIA.map(([k], i) => h("td", i > 3 ? "so-pc" : "", v(d[k]))));
      tr.addEventListener("click", () => abrir(d)); tr.addEventListener("keydown", (e) => { if (e.key === "Enter") abrir(d); }); t.append(tr); });
    mais.hidden = quantos >= dias.length;
  }
  pintar();
  const ac = h("div", "ad-acoes"); ac.append(mais, btn("Baixar histórico (Excel)", "", () => baixarCSV("historico-diario", ["Dia", ...TUDO_DIA.map(([, r]) => r)], [...dias].reverse().map((d) => [d.id.split("-").reverse().join("/"), ...TUDO_DIA.map(([k]) => d[k] ?? "")]), { tipo: "linha", titulo: "Histórico diário" })));
  b.append(t, ac); return b;
}

// ======================================================= REGISTRO E EQUIPE
const NOMES_ACAO = { documento: "Baixou documento", arquivo_bloqueado: "Bloqueou um arquivo", aviso: "Enviou aviso", suspender: "Suspendeu", banir: "Baniu", remover_sancao: "Removeu sanção", verificar: "Deu selo", liberar_nick: "Liberou um @", tirar_selo: "Tirou/recusou selo", remover_conteudo: "Removeu conteúdo", esconder_negocio: "Escondeu negócio", mostrar_negocio: "Mostrou negócio", esconder_publicacao: "Escondeu publicação", mostrar_publicacao: "Mostrou publicação", exportar: "Exportou dados", relatorio_pdf: "Gerou relatório", parceria: "Atualizou parceria", parceria_apagar: "Apagou parceria", suporte_resposta: "Respondeu chamado", suporte_pegar: "Pegou chamado da fila", suporte_fila: "Transferiu/escalou chamado", suporte_conversa: "Abriu conversa de suporte", suporte_fechado: "Fechou chamado", suporte_aberto: "Reabriu chamado", reporte_novo: "Reportou pessoa do suporte", cobrar_reclamacao: "Cobrou resposta de reclamação", reporte_em_analise: "Pôs reporte em análise", reporte_resolvido: "Resolveu reporte", reporte_descartado: "Descartou reporte", comunicado_novo: "Criou comunicado", comunicado_editar: "Editou comunicado", comunicado_on: "Pôs comunicado no ar", comunicado_off: "Tirou comunicado do ar", comunicado_apagar: "Apagou comunicado", denuncia_resolvida: "Resolveu denúncia", denuncia_descartada: "Descartou denúncia", denuncia_em_analise: "Pôs denúncia em análise", assumiu: "Assumiu", passou: "Passou para outra pessoa", liberou: "Liberou", tarefa_nova: "Criou tarefa", tarefa_editar: "Editou tarefa", tarefa_a_fazer: "Voltou tarefa", tarefa_fazendo: "Começou tarefa", tarefa_feito: "Concluiu tarefa", tarefa_apagar: "Apagou tarefa", nota_interna: "Escreveu nota interna", entrou: "Entrou no painel", banir_programa: "Baniu de um programa", punir_ma_fe: "Puniu má-fé ao anunciar", tirar_negocios_sem_verificacao: "Tirou do ar negócios sem verificação", plano_ativar: "Ativou plano", plano_recusar: "Recusou pedido de plano", plano_encerrar: "Encerrou plano", negociacao_aprovar: "Aprovou negociação de plano", negociacao_recusar: "Não aprovou negociação de plano", negociacao_conversa: "Negociou plano", plano_ajustar: "Ajustou plano", verificacao_aprovar: "Aprovou verificação", verificacao_recusar: "Recusou verificação", apagar_conta: "Apagou conta", migrar_fotos: "Passou fotos para o Storage", recalcular_estrelas: "Recalculou estrelas", pagamento_ocorrencia: "Pagamento para conferir", pagamento_resolvido: "Resolveu pagamento", arquivo_recusado: "Apagou arquivo falso (servidor)" };
// Alvo do registro em texto de gente: a pessoa (link para a ficha), ou o item que a equipe assumiu/passou
// ("suporte:ID" vira "Chamado #ABC123 · assunto", "denuncias:..." vira "Denúncia · motivo · pessoa"), ou a lista exportada.
const LISTAS_EXPORT = { usuarios: "Lista de usuários", negocios: "Lista de negócios", denuncias: "Lista de denúncias", reclamacoes: "Lista de reclamações" };
// Item da ação: o "ref" gravado, o alvo "colecao:ID", o ID da denúncia no detalhe ou, nos chamados antigos, o chamado
// da pessoa com aquele assunto.
const ID_DEN = /\b(perfil|publicacao|comentario|mensagem|negocio|comunidade)_[A-Za-z0-9-]{6,}_[A-Za-z0-9]{20,40}\b/;
const ACAO_DEN = { nenhuma: "sem ação", aviso: "aviso enviado", remover: "conteúdo removido", suspender: "conta suspensa", banir: "conta banida", esconder: "conteúdo escondido" };
const NOME_ITEM_DEN = { perfil: "perfil", publicacao: "publicação", comentario: "comentário", mensagem: "mensagem", negocio: "negócio", comunidade: "anúncio da Comunidade" };
function refDe(x) {
  if (x.ref) return x.ref;
  if (String(x.alvo || "").includes(":")) return x.alvo;
  const m = String(x.detalhe || "").match(ID_DEN); if (m) return "denuncias:" + m[0];
  const q = String(x.detalhe || "").match(/^queixa:([\w-]+)/); if (q) return "queixas:" + q[1];
  if (/^suporte_/.test(x.acao || "")) { const c = D.suporte.find((s) => s.uid === x.alvo && s.assunto === x.detalhe); if (c) return "suporte:" + c.id; }
  return "";
}
function detalheLegivel(x) {
  let t = String(x.detalhe || "");
  t = t.replace(ID_DEN, (id, tipo) => `Denúncia de ${NOME_ITEM_DEN[tipo] || tipo}`).replace(/^queixa:[\w-]+\s*/, "Reclamação ");
  t = t.replace(/ · (nenhuma|aviso|remover|suspender|banir|esconder)$/, (_, a) => " · " + ACAO_DEN[a]);
  return t.trim();
}
function alvoLegivel(x) {
  const a = String(x.alvo || "");
  if (!a) return { texto: "—" };
  if (D.pessoas.has(a)) return { texto: pessoa(a).nome || "Conta", uid: a };
  const [col, id] = a.includes(":") ? [a.slice(0, a.indexOf(":")), a.slice(a.indexOf(":") + 1)] : ["", ""];
  if (col === "suporte") { const c = D.suporte.find((s) => s.id === id); return { texto: `Chamado ${protocolo(id)}${c ? " · " + c.assunto : ""}`, sub: c ? pessoa(c.uid).nome || c.nome || "" : "", ir: "suporte" }; }
  if (col === "denuncias" || col === "denuncia") { const d = D.denuncias.find((z) => z.id === id); const tipo = (id.split("_")[0] || "").replace(/^\w/, (l) => l.toUpperCase()); return { texto: `Denúncia${tipo ? " de " + tipo.toLowerCase() : ""}${d ? " · " + (MOTIVOS_DEN[d.motivo] || d.motivo) : ""}`, sub: d ? `contra ${pessoa(d.alvoId).nome || "conta"}` : "", ir: "denuncias" }; }
  if (col === "parcerias" || col === "parceria") { const pp = D.parcerias.find((z) => z.id === id); return { texto: `Proposta${pp ? " · " + (pp.empresa || pp.nome) : ""}`, ir: "parcerias" }; }
  if (col === "reportes") return { texto: "Reporte do suporte", ir: "denuncias:reportes" };
  if (/^HF-[2-9A-Z]{4}-[2-9A-Z]{4}$/.test(a)) return { texto: a };
  if (LISTAS_EXPORT[a]) return { texto: LISTAS_EXPORT[a] };
  if (/^[A-Za-z0-9]{20,40}$/.test(a)) return { texto: "Conta não carregada", sub: "ID " + a.slice(0, 6) + "…", uid: a };
  if (/@/.test(a)) return { texto: a };
  return { texto: a.length > 40 ? a.slice(0, 38) + "…" : a };
}
// Detalhes de uma ação do registro: tudo o que foi gravado e o atalho para o que aconteceu (chamado, denúncia, ficha...).
function detalheAcao(x) {
  const fundo = h("div", "ad-modal-fundo"), cx = h("div", "ad-modal ad-acao-det"); cx.setAttribute("role", "dialog"); cx.setAttribute("aria-modal", "true");
  const fechar = () => fundo.remove();
  const ref = refDe(x), [col, id] = ref.includes(":") ? [ref.slice(0, ref.indexOf(":")), ref.slice(ref.indexOf(":") + 1)] : ["", ""];
  const a = alvoLegivel(x);
  cx.append(h("span", "ad-acao-tag", NOMES_ACAO[x.acao] || x.acao), h("h3", null, a.texto !== "—" ? a.texto : (NOMES_ACAO[x.acao] || x.acao)));
  const dl = h("dl", "ad-acao-dl");
  const linha = (rot, val) => { if (!val) return; dl.append(h("dt", null, rot), h("dd", null, val)); };
  linha("Quando", dataHora(x.em) + (ms(x.em) ? ` (${relativo(x.em)})` : ""));
  linha("Quem fez", x.porNome || nomeEquipe(x.por));
  linha("Ação", NOMES_ACAO[x.acao] || x.acao);
  linha("Alvo", [a.texto, a.sub].filter(Boolean).join(" · "));
  linha("Detalhe", detalheLegivel(x));
  cx.appendChild(dl);
  // O que aconteceu no item
  const box = h("div", "ad-acao-item");
  const ac = h("div", "ad-acoes");
  if (col === "suporte") {
    const c = D.suporte.find((z) => z.id === id);
    if (c) {
      box.append(h("b", null, `Chamado ${protocolo(c.id)}`), h("span", null, `${c.assunto} · ${({ aberto: "Esperando a equipe", respondido: "Respondido", fechado: "Fechado" })[c.status] || c.status} · aberto em ${dataHora(c.criadoEm)}`));
      ac.append(btn("Abrir o chamado", "pri", () => { fechar(); C.irPara("suporte:todos"); setTimeout(() => abrirChamadoSuporte?.(c), 60); }));
    } else box.append(h("span", null, "Chamado não encontrado entre os carregados."));
  } else if (col === "denuncias" || col === "denuncia") {
    const d = D.denuncias.find((z) => z.id === id);
    if (d) {
      box.append(h("b", null, `Denúncia de ${NOME_ITEM_DEN[d.tipo] || d.tipo} · ${MOTIVOS_DEN[d.motivo] || d.motivo}`), h("span", null, `contra ${pessoa(d.alvoId).nome || "conta"} · por ${pessoa(d.autorId).nome || "conta"} · ${dataHora(d.criadoEm)}`));
      if (d.trecho) box.appendChild(h("q", null, d.trecho));
      ac.append(btn("Ver o conteúdo denunciado", "pri", () => { fechar(); return verConteudoDenuncia(d); }));
    } else box.append(h("span", null, "Denúncia não encontrada entre as carregadas."));
  } else if (col === "parcerias" || col === "parceria") ac.append(btn("Abrir Sócios e parcerias", "", () => { fechar(); C.irPara("parcerias"); }));
  else if (col === "queixas") ac.append(btn("Abrir Reclamações", "", () => { fechar(); C.irPara("reclamacoes"); }));
  else if (col === "reportes") ac.append(btn("Abrir Reportes do suporte", "", () => { fechar(); C.irPara("denuncias:reportes"); }));
  else if ((col === "planos_pedidos" || col === "planos_negociacoes") && pode("dono")) ac.append(btn("Abrir Planos", "", () => { fechar(); filtroPlanos = col === "planos_pedidos" ? "historico" : "negociacoes"; C.irPara("planos"); }));
  if (box.children.length) cx.appendChild(box);
  if (a.uid) ac.append(btn("Ver ficha da pessoa", "", () => { fechar(); abrirFicha(a.uid); }));
  ac.append(btn("Fechar", "", fechar));
  cx.appendChild(ac);
  fundo.appendChild(cx); document.body.appendChild(fundo);
  fundo.addEventListener("click", (e) => { if (e.target === fundo) fechar(); });
  fundo.addEventListener("keydown", (e) => { if (e.key === "Escape") fechar(); });
  cx.tabIndex = -1; cx.focus();
}
// ======================================================= REGISTRO E HISTÓRICO (só donos)
let abaRegistro = "pessoas", diaHistorico = "", quemRegistro = "";
export function registro(el) {
  if (!pode("dono")) { el.appendChild(h("div", "ad-vazio", "Só os donos do Help Floripa veem o registro de ações.")); return; }
  el.appendChild(cab("Registro e histórico", ""));
  const fil = chips([["pessoas", "Por pessoa (dia)"], ["todas", "Todas as ações"]], abaRegistro, (v) => { abaRegistro = v; pintar(); });
  fil.style.marginBottom = "12px";
  const corpo = h("div"); el.append(fil, corpo);
  const pintar = () => { corpo.replaceChildren(); if (abaRegistro === "todas") todasAcoes(corpo); else historicoPorPessoa(corpo); };
  pintar();
}
// Dia em Brasília (AAAA-MM-DD) e o intervalo em milissegundos.
const hojeBR = () => new Date(agora() - 3 * 3600e3).toISOString().slice(0, 10);
const intervaloDia = (dia) => { const ini = Date.parse(dia + "T00:00:00-03:00"); return [ini, ini + DIA]; };
const somarDia = (dia, n) => new Date(Date.parse(dia + "T12:00:00-03:00") + n * DIA - 3 * 3600e3).toISOString().slice(0, 10);
const horaBR = (t) => new Date(ms(t)).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" });
const cacheDias = new Map();
function lerDia(dia) {
  const [ini, fim] = intervaloDia(dia);
  const c = cacheDias.get(dia); if (c && (dia !== hojeBR() || agora() - c.em < 60000)) return c.p;
  const { fb } = C;
  const p = fb.getDocs(fb.query(fb.collection(fb.db, "admin_log"), fb.where("em", ">=", fb.Timestamp.fromMillis(ini)), fb.where("em", "<", fb.Timestamp.fromMillis(fim)), fb.orderBy("em", "asc"), fb.limit(2000)))
    .then((s) => s.docs.map((d) => ({ id: d.id, ...d.data() })))
    .catch((e) => { cacheDias.delete(dia); throw e; });
  cacheDias.set(dia, { em: agora(), p });
  return p;
}
function historicoPorPessoa(el) {
  if (!diaHistorico) diaHistorico = hojeBR();
  const barra = h("div", "ad-dia");
  const ant = h("button", "ad-bt", "‹"); ant.type = "button"; ant.setAttribute("aria-label", "Dia anterior");
  const prox = h("button", "ad-bt", "›"); prox.type = "button"; prox.setAttribute("aria-label", "Próximo dia");
  const inp = document.createElement("input"); inp.type = "date"; inp.className = "ad-sel"; inp.max = hojeBR(); inp.value = diaHistorico; inp.setAttribute("aria-label", "Escolher o dia");
  const rot = h("strong", "ad-dia-rot");
  const hoje = h("button", "ad-bt", "Hoje"); hoje.type = "button";
  barra.append(ant, rot, prox, inp, hoje);
  const area = h("div"); el.append(barra, area);
  const ir = (d) => { if (!d || d > hojeBR()) return; diaHistorico = d; inp.value = d; carregarDia(); };
  ant.addEventListener("click", () => ir(somarDia(diaHistorico, -1)));
  prox.addEventListener("click", () => ir(somarDia(diaHistorico, 1)));
  hoje.addEventListener("click", () => ir(hojeBR()));
  inp.addEventListener("change", () => ir(inp.value));
  let aberto = null;
  async function carregarDia() {
    const dia = diaHistorico;
    const dt = new Date(dia + "T12:00:00-03:00");
    rot.textContent = dia === hojeBR() ? "Hoje" : dia === somarDia(hojeBR(), -1) ? "Ontem" : dt.toLocaleDateString("pt-BR", { weekday: "short", day: "2-digit", month: "short", timeZone: "America/Sao_Paulo" });
    prox.disabled = dia >= hojeBR();
    area.replaceChildren(h("div", "ad-vazio", "Carregando o histórico do dia..."));
    let log;
    try { log = await lerDia(dia); } catch (e) { area.replaceChildren(h("div", "ad-vazio", "Não foi possível ler o registro: " + (e.code || e.message))); return; }
    if (dia !== diaHistorico) return;
    const quem = [...new Set([...D.admins.map((a) => a.id), ...log.map((x) => x.por)])];
    const porPessoa = new Map(quem.map((u) => [u, log.filter((x) => x.por === u)]));
    quem.sort((a, b) => porPessoa.get(b).length - porPessoa.get(a).length || nomeEquipe(a).localeCompare(nomeEquipe(b)));
    const resumo = h("p", "ad-dia-resumo", `${num(log.length)} ${log.length === 1 ? "ação" : "ações"} da equipe · ${[...porPessoa.values()].filter((l) => l.length).length} de ${quem.length} ${quem.length === 1 ? "pessoa" : "pessoas"} com atividade`);
    const grade = h("div", "ad-hist-grade");
    quem.forEach((uid) => grade.appendChild(cartaoPessoa(uid, porPessoa.get(uid))));
    area.replaceChildren(resumo, grade);
    if (aberto && quem.includes(aberto)) abrirLinha(aberto, porPessoa.get(aberto));
    function cartaoPessoa(uid, l) {
      const adm = D.admins.find((a) => a.id === uid);
      const c = h("button", "ad-hist-pessoa"); c.type = "button"; c.dataset.uid = uid; c.setAttribute("aria-expanded", "false");
      const p = { ...pessoa(uid), nome: nomeEquipe(uid) };
      const on = C.online(uid), pres = C.presenca.get(uid);
      const tt = h("div", "tx");
      tt.append(h("b", null, p.nome), h("small", null, `${adm ? PAPEIS[adm.papel] || "Equipe" : "Fora da equipe"} · ${on ? "online agora" : pres?.em ? "visto " + relativo(pres.em) : "sem sinal"}`));
      const n = h("div", "n"); n.append(h("strong", null, String(l.length)), h("span", null, l.length === 1 ? "ação" : "ações"));
      const top = h("div", "linha"); top.append(avatar(p), tt, n);
      if (on) top.firstChild.classList.add("on");
      c.appendChild(top);
      if (l.length) {
        c.appendChild(h("div", "meta", `${horaBR(l[0].em)} – ${horaBR(l[l.length - 1].em)}`));
        const tipos = contarPor(l, (x) => NOMES_ACAO[x.acao] || x.acao).slice(0, 3);
        const tg = h("div", "tags"); tipos.forEach(([t, q]) => tg.appendChild(h("span", null, `${t}${q > 1 ? " ×" + q : ""}`))); c.appendChild(tg);
      } else c.appendChild(h("div", "meta", "Nenhuma ação registrada neste dia."));
      c.addEventListener("click", () => { aberto = aberto === uid ? null : uid; abrirLinha(aberto, aberto ? l : null); });
      return c;
    }
    function abrirLinha(uid, l) {
      area.querySelector(".ad-hist-linha")?.remove();
      area.querySelectorAll(".ad-hist-pessoa").forEach((b) => { const on = b.dataset.uid === uid; b.classList.toggle("on", on); b.setAttribute("aria-expanded", String(on)); });
      if (!uid) return;
      const box = h("section", "ad-bloco ad-hist-linha");
      const bt = h("div", "ad-bloco-topo"); const tt = h("div"); tt.append(h("h3", null, `${nomeEquipe(uid)} · ${rot.textContent.toLowerCase() === "hoje" ? "hoje" : rot.textContent}`), h("p", null, l.length ? `${l.length} ${l.length === 1 ? "ação" : "ações"}, da primeira à última. Toque para ver os detalhes.` : "Nenhuma ação neste dia."));
      bt.appendChild(tt);
      if (l.length) bt.appendChild(btn("Baixar Excel", "", () => baixarCSV(`historico-${nomeEquipe(uid).split(" ")[0].toLowerCase()}-${dia}`, ["Hora", "Ação", "Alvo", "Detalhe"], l.map((x) => [horaBR(x.em), NOMES_ACAO[x.acao] || x.acao, alvoLegivel(x).texto, detalheLegivel(x)]))));
      bt.appendChild(btn(`Ver tudo de ${nomeEquipe(uid).split(" ")[0]}`, "", () => { quemRegistro = uid; abaRegistro = "todas"; C.irPara("registro"); }));
      box.appendChild(bt);
      const ol = h("ol", "ad-timeline");
      l.forEach((x) => {
        const li = h("li"); li.tabIndex = 0;
        const a = alvoLegivel(x);
        li.append(h("time", null, horaBR(x.em)), h("b", null, NOMES_ACAO[x.acao] || x.acao));
        const sub = [a.texto !== "—" ? a.texto : "", detalheLegivel(x)].filter(Boolean).join(" · ");
        if (sub) li.appendChild(h("span", null, sub));
        li.addEventListener("click", () => detalheAcao(x));
        li.addEventListener("keydown", (e) => { if (e.key === "Enter") detalheAcao(x); });
        ol.appendChild(li);
      });
      if (l.length) box.appendChild(ol);
      const alvo = area.querySelector(`.ad-hist-pessoa[data-uid="${uid}"]`);
      // No celular a linha do tempo abre logo abaixo da pessoa; no computador, embaixo da grade.
      if (matchMedia("(max-width: 700px)").matches && alvo) alvo.after(box); else area.appendChild(box);
      box.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }
  carregarDia();
}
function todasAcoes(el) {
  const excel = btn("Baixar Excel", "", () => { const l = filtrar(); baixarCSV("registro-equipe", ["Quando", "Quem", "Ação", "Alvo", "Detalhe"], l.map((x) => [dataHora(x.em), x.porNome || nomeEquipe(x.por), NOMES_ACAO[x.acao] || x.acao, alvoLegivel(x).texto, detalheLegivel(x)])); });
  const topoT = h("div", "ad-acoes"); topoT.style.margin = "0 0 10px"; topoT.appendChild(excel); el.appendChild(topoT);
  const linhaF = h("div", "ad-acoes"); linhaF.style.marginBottom = "12px";
  const selQuem = document.createElement("select"); selQuem.className = "ad-sel"; selQuem.setAttribute("aria-label", "Filtrar por pessoa da equipe");
  selQuem.append(new Option("Toda a equipe", ""), ...[...new Set(D.log.map((x) => x.por))].map((uid) => new Option(nomeEquipe(uid), uid)));
  const selAcao = document.createElement("select"); selAcao.className = "ad-sel"; selAcao.setAttribute("aria-label", "Filtrar por ação");
  selAcao.append(new Option("Todas as ações", ""), ...[...new Set(D.log.map((x) => x.acao))].sort().map((a) => new Option(NOMES_ACAO[a] || a, a)));
  const busca = document.createElement("input"); busca.type = "search"; busca.className = "ad-sel"; busca.placeholder = "Buscar no detalhe ou alvo"; busca.setAttribute("aria-label", "Buscar no registro");
  linhaF.append(selAcao, busca); el.appendChild(linhaF);
  // Quem é quem: uma fileira com cada pessoa da equipe (foto, nome e quantas ações); tocar filtra só ela.
  selQuem.value = quemRegistro; selQuem.hidden = true;
  const pessoasF = h("div", "ad-reg-pessoas"); pessoasF.setAttribute("role", "tablist"); pessoasF.setAttribute("aria-label", "Ações por pessoa da equipe");
  const pintarPessoas = () => {
    const quem = [...new Set([...D.admins.map((a) => a.id), ...D.log.map((x) => x.por)])].map((u) => [u, D.log.filter((x) => x.por === u).length]).sort((a, b) => b[1] - a[1]);
    const chip = (uid, nome, n, av) => {
      const b = h("button", "ad-reg-pessoa" + (selQuem.value === uid ? " on" : "")); b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(selQuem.value === uid));
      if (av) b.appendChild(av); b.append(h("span", null, nome), h("b", null, num(n)));
      b.addEventListener("click", () => { selQuem.value = quemRegistro = uid; pintarPessoas(); pintar(); });
      return b;
    };
    pessoasF.replaceChildren(chip("", "Toda a equipe", D.log.length), ...quem.map(([u, n]) => chip(u, nomeEquipe(u).split(" ")[0], n, avatar({ ...pessoa(u), nome: nomeEquipe(u) }))));
  };
  el.appendChild(pessoasF); pintarPessoas();
  const info = h("p"); info.style.color = "var(--muted)"; const tab = h("div", "ad-tabela"); el.append(info, tab);
  function filtrar() {
    const t = busca.value.trim().toLowerCase();
    return D.log.filter((x) => (!selQuem.value || x.por === selQuem.value) && (!selAcao.value || x.acao === selAcao.value) && (!t || [x.detalhe, x.alvo, alvoLegivel(x).texto].some((v) => String(v || "").toLowerCase().includes(t))));
  }
  function pintar() {
    const l = filtrar(); info.textContent = `${num(l.length)} ${l.length === 1 ? "ação" : "ações"} (últimas 300 carregadas)`;
    const t = document.createElement("table"); const th = h("tr"); ["Quando", "Quem", "Ação", "Alvo", "Detalhe", ""].forEach((x) => th.appendChild(h("th", null, x))); t.appendChild(th);
    l.forEach((x) => {
      const tr = h("tr"); const alvo = h("td"); alvo.dataset.rot = "Alvo";
      const r = alvoLegivel(x);
      if (r.uid || r.ir) { const ln = h("a", null, r.texto); ln.href = "#"; ln.addEventListener("click", (e) => { e.preventDefault(); if (r.uid) abrirFicha(r.uid); else C.irPara(r.ir); }); alvo.appendChild(ln); }
      else alvo.appendChild(h("span", null, r.texto));
      if (r.sub) alvo.appendChild(h("small", "ad-alvo-sub", r.sub));
      const c1 = h("td", "ad-reg-quando", dataHora(x.em)), c2 = h("td", "ad-reg-quem"), c3 = h("td", "ad-reg-acao", NOMES_ACAO[x.acao] || x.acao), c5 = h("td", "ad-reg-det", detalheLegivel(x));
      tr.classList.add("clicavel"); tr.tabIndex = 0;
      tr.addEventListener("click", (e) => { if (!e.target.closest("a")) detalheAcao(x); });
      tr.addEventListener("keydown", (e) => { if (e.key === "Enter" && e.target === tr) detalheAcao(x); });
      // Quem fez: foto e nome (tocar mostra só as ações dessa pessoa).
      const quemNome = x.porNome || nomeEquipe(x.por), qb = h("a", "ad-reg-quem-lk"); qb.href = "#";
      qb.append(avatar({ ...pessoa(x.por), nome: quemNome }), h("span", null, quemNome));
      qb.addEventListener("click", (e) => { e.preventDefault(); e.stopPropagation(); selQuem.value = quemRegistro = x.por; pintarPessoas(); pintar(); el.scrollIntoView({ behavior: "smooth", block: "start" }); });
      c2.appendChild(qb);
      c1.dataset.rot = "Quando"; c2.dataset.rot = "Quem"; c3.dataset.rot = "Ação"; c5.dataset.rot = "Detalhe";
      const c6 = h("td", "ad-reg-ver"); c6.appendChild(h("span", null, "Ver detalhes ›"));
      tr.append(c1, c2, c3, alvo, c5, c6); t.appendChild(tr);
    });
    tab.classList.add("ad-registro");
    tab.replaceChildren(l.length ? t : h("div", "ad-vazio", "Nenhuma ação com esses filtros."));
  }
  [selQuem, selAcao].forEach((e) => e.addEventListener("change", pintar)); let tempo; busca.addEventListener("input", () => { clearTimeout(tempo); tempo = setTimeout(pintar, 200); });
  pintar();
}
// Nome de uma ação do registro (admin-membros.js).
C.nomeAcao = (a) => NOMES_ACAO[a];
// "Como adicionar alguém à equipe" abre pelo ⓘ do chat (no celular o chat ocupa a tela toda).
C.infoEquipe = () => {
  const fundo = h("div", "ad-modal-fundo"), cx = h("div", "ad-modal"); cx.setAttribute("role", "dialog"); cx.setAttribute("aria-modal", "true");
  cx.append(h("h3", null, "Adicionar alguém à equipe"), h("p", null, "Por segurança, só pelo console do Firebase (ninguém consegue se dar acesso pelo site)."));
  const ol = h("ol"); ol.style.color = "var(--muted)"; ol.style.margin = "0"; ol.style.paddingLeft = "20px";
  ["Abra a ficha da pessoa aqui no painel e copie o ID da conta.", "No Firebase → Firestore Database → coleção admins → Adicionar documento.", "Use o ID copiado como ID do documento e crie o campo nome (texto).", "Crie o campo papel (texto) com dono, moderacao, suporte ou comercial. Só quem tem o papel dono tem acesso total; sem esse campo a pessoa não tem nenhum poder extra.", "Para tirar o acesso, apague o documento."].forEach((x) => ol.appendChild(h("li", null, x)));
  const tp = h("div", "ad-papeis"); Object.entries(PAPEIS).forEach(([k, v]) => { const d = h("div"); d.append(h("b", null, `${v}${k === "dono" ? "" : ` (papel: ${k})`}`), h("span", null, DESC_PAPEIS[k])); tp.appendChild(d); });
  const ac = h("div", "ad-acoes"); const ok = h("button", "ad-bt pri", "Fechar"); ok.type = "button"; ac.appendChild(ok);
  cx.append(ol, tp, ac); fundo.appendChild(cx); document.body.appendChild(fundo);
  const fechar = () => { fundo.remove(); document.removeEventListener("keydown", tecla, true); };
  const tecla = (e) => { if (e.key === "Escape") { e.stopPropagation(); fechar(); } };
  document.addEventListener("keydown", tecla, true);
  ok.addEventListener("click", fechar); fundo.addEventListener("click", (e) => { if (e.target === fundo) fechar(); }); ok.focus();
};
export function equipe(el) {
  el.appendChild(cab("Equipe e chat", ""));
  // O que está esperando em cada canal (números ao vivo do painel): faixa no alto do canal e na lista.
  C.pendenciasCanal = (id) => {
    const canal = CANAIS.find((c) => c.id === id), l = [], pl = (n, um, mais) => `${num(n)} ${n === 1 ? um : mais}`;
    if (canal?.fila) { const n = D.suporte.filter((s) => s.status === "aberto" && filaDe(s.categoria) === canal.fila).length; if (n) l.push([n, pl(n, "chamado esperando", "chamados esperando"), `suporte:aberto@${canal.fila}`]); }
    if (id === "seguranca" && pode("moderar")) { const n = D.denuncias.filter((d) => d.status === "nova").length; if (n) l.push([n, pl(n, "denúncia nova", "denúncias novas"), "denuncias:nova"]); }
    if (id === "moderacao" && pode("moderar") && D.pendVerif.length) l.push([D.pendVerif.length, pl(D.pendVerif.length, "pedido de selo", "pedidos de selo"), "verificacoes"]);
    if (id === "negocios") { const n = D.queixas.filter((q) => q.status === "aberta" && !q.resposta && ms(q.abertaEm) < agora() - 7 * DIA).length; if (n) l.push([n, pl(n, "reclamação sem resposta", "reclamações sem resposta"), "reclamacoes"]); }
    if (id === "pagamentos" && pode("dono")) { const n = (D.planosPedidos || []).filter((p) => p.status === "pendente").length; if (n) l.push([n, pl(n, "plano para conferir", "planos para conferir"), "planos"]); }
    if (id === "comercial" && pode("comercial")) { const n = D.parcerias.filter((p) => (p.status || "novo") === "novo").length; if (n) l.push([n, pl(n, "proposta nova", "propostas novas"), "parcerias"]); }
    return l;
  };
  montarChat(el);
}

// ======================================================= TAREFAS DA EQUIPE
let filtroTar = "todas";
export function tarefas(el) {
  el.appendChild(cab("Tarefas da equipe", "", btn("Nova tarefa", "pri", async () => { await editarTarefa(); })));
  const fil = chips([["todas", "Todas"], ["minhas", "Minhas"], ["livres", "Sem responsável"], ["atrasadas", "Atrasadas"]], filtroTar, (v) => { filtroTar = v; pintar(); });
  fil.style.marginBottom = "12px";
  const k = h("div", "ad-kanban tres"); el.append(fil, k);
  const COLS = [["a_fazer", "A fazer"], ["fazendo", "Fazendo"], ["feito", "Feito"]];
  const ORD = { urgente: 0, alta: 1, normal: 2, baixa: 3 };
  const atrasada = (t) => t.status !== "feito" && ms(t.prazo) && ms(t.prazo) < agora();
  function pintar() {
    if (!el.isConnected) { C.aoMudarTarefas = null; return; }
    const l = C.tarefas.filter((t) => filtroTar === "todas" || (filtroTar === "minhas" ? t.responsavel === C.eu.uid : filtroTar === "livres" ? !t.responsavel : atrasada(t)));
    k.replaceChildren(...COLS.map(([st, rot], i) => {
      const itens = l.filter((t) => t.status === st).sort((a, b) => st === "feito" ? ms(b.concluidaEm || b.atualizadoEm) - ms(a.concluidaEm || a.atualizadoEm) : (ORD[a.prioridade] - ORD[b.prioridade]) || ((ms(a.prazo) || 9e15) - (ms(b.prazo) || 9e15)));
      const col = h("div", "ad-coluna"); const t4 = h("h4"); t4.append(h("span", null, rot), h("span", null, String(itens.length))); col.appendChild(t4);
      (st === "feito" ? itens.slice(0, 30) : itens).forEach((t) => {
        const c = h("article", "ad-item ad-tarefa pr-" + t.prioridade + (atrasada(t) ? " atrasada" : ""));
        const top = h("div", "cab"); top.append(selo(PRIORIDADES[t.prioridade] || t.prioridade, t.prioridade === "urgente" ? "critico" : t.prioridade === "alta" ? "serio" : "neutro"), seloResp(t));
        if (ms(t.prazo)) top.append(selo(`${atrasada(t) ? "Atrasada · " : ""}até ${data(t.prazo)}`, atrasada(t) ? "critico" : "neutro"));
        c.append(top, h("strong", null, t.titulo));
        if (t.descricao) c.appendChild(h("div", "meta", t.descricao.length > 180 ? t.descricao.slice(0, 180) + "…" : t.descricao));
        if (t.ligacao) { const a = h("a", "ad-link", `Sobre: ${t.ligacaoNome || t.ligacao}`); a.href = "#"; a.addEventListener("click", (e) => { e.preventDefault(); const [tipo, id] = t.ligacao.split(":"); if (tipo === "usuario") abrirFicha(id); }); c.appendChild(a); }
        c.appendChild(h("div", "meta", `Criada por ${t.criadoPorNome || nomeEquipe(t.criadoPor)} · ${relativo(t.criadoEm)}${t.status === "feito" && t.concluidaEm ? " · concluída " + relativo(t.concluidaEm) : ""}`));
        const ac = h("div", "ad-acoes");
        if (i > 0) ac.append(btn("← " + COLS[i - 1][1], "mini", () => moverTarefa(t, COLS[i - 1][0])));
        if (i < 2) ac.append(btn(i === 0 ? "Começar →" : "Concluir ✓", "mini pri", () => moverTarefa(t, COLS[i + 1][0])));
        ac.append(btn("Editar", "mini", () => editarTarefa({}, t)));
        if (t.criadoPor === C.eu.uid || C.papel === "dono") ac.append(btn("Apagar", "mini perigo", async () => { if (!(await confirmarHF({ titulo: "Apagar esta tarefa?", texto: "Ela some para toda a equipe.", ok: "Apagar", icone: "lixo" }))) return; const { fb } = C; await fb.deleteDoc(fb.doc(fb.db, "equipe_tarefas", t.id)); await registrar("tarefa_apagar", "", t.titulo); }));
        c.appendChild(ac); col.appendChild(c);
      });
      if (!itens.length) col.appendChild(h("div", "meta", "—"));
      return col;
    }));
  }
  C.aoMudarTarefas = pintar; pintar();
}

// ======================================================= PUBLICAÇÕES (moderação do Diário)
let filtroPub = "recentes";
export function publicacoes(el) {
  const denPorPost = new Map(contarPor(D.denuncias.filter((d) => d.tipo === "publicacao"), (d) => d.itemId));
  el.appendChild(cab("Publicações", ""));
  if (!pode("moderar")) el.appendChild(h("div", "ad-aviso-papel", `Seu papel (${PAPEIS[C.papel]}) pode ver, mas quem esconde ou remove é a moderação.`));
  const busca = document.createElement("input"); busca.type = "search"; busca.className = "ad-sel"; busca.placeholder = "Buscar por autor, @ ou #hashtag"; busca.setAttribute("aria-label", "Buscar publicações");
  const fil = chips([["recentes", "Recentes"], ["denunciadas", `Denunciadas (${denPorPost.size})`], ["escondidas", "Escondidas"]], filtroPub, (v) => { filtroPub = v; busca.value = ""; recomecar(); });
  const linhaF = h("div", "ad-acoes"); linhaF.style.marginBottom = "12px"; linhaF.append(fil, busca);
  // Recalcular o resumo das estrelas (diario_notas) a partir das notas: corrige publicações de antes do
  // resumo e qualquer diferença. Feito pelo servidor (moderacao → recalcularEstrelas), que grava o registro.
  const manut = h("div", "ad-acoes");
  if (pode("moderar")) manut.append(btn("Recalcular curtidas", "mini", async (b) => {
    if (!(await confirmarHF({ titulo: "Recalcular as curtidas?", texto: "Refaz a contagem das curtidas de todas as publicações e a contagem das enquetes dos comentários. Lê todas as curtidas e votos.", ok: "Recalcular", icone: "recarregar", cor: "normal" }))) return;
    b.textContent = "Recalculando…";
    try {
      const r = await fnMod("recalcularEstrelas", {});
      toast(`Curtidas recalculadas: ${r.publicacoes} publicação(ões), ${r.notas} curtida(s). Enquetes de comentários: ${r.enquetesComentarios ?? 0}.`);
    } finally { b.textContent = "Recalcular curtidas"; }
  }));
  // Etapa D: fotos antigas (data:image dentro dos documentos) → Storage, pela função migrarFotos (só os donos).
  if (pode("dono")) manut.append(btn("Passar fotos para o Storage", "mini", (b) => migrarFotosStorage(b)));
  // Itens escondidos do jeito antigo (só ocultoAte, conteúdo no documento): guarda de verdade (guardar.js).
  if (pode("dono")) manut.append(btn("Guardar o que já está escondido", "mini", (b) => guardarEscondidosAntigos(b)));
  el.appendChild(linhaF);
  const escondida = (p) => ms(p.ocultoAte) > agora();
  // 12 por página, e do servidor só vem a página pedida (antes lia até 3.000 publicações de uma vez).
  const POR = 12, { fb } = C, col = fb.collection(fb.db, "diario");
  let cursor = null, lidos = 0, vezP = 0;
  const abrirDocs = async (docs) => { const l = await completarGuardados(fb, "diario", docs.map((d) => ({ id: d.id, ...d.data() }))); await carregarPessoas(l.map((p) => p.autorId)); return l; };
  const porConsulta = (...f) => async () => { const s = await fb.getDocs(fb.query(col, ...f, ...(cursor ? [fb.startAfter(cursor)] : []), fb.limit(POR))); cursor = s.docs.at(-1) || cursor; return { itens: await abrirDocs(s.docs), fim: s.size < POR }; };
  const porIds = (ids) => async () => { const f = ids.slice(lidos, lidos + POR); lidos += f.length; const s = f.length ? await fb.getDocs(fb.query(col, fb.where(fb.documentId(), "in", f))) : { docs: [] }; const l = await abrirDocs(s.docs); return { itens: l.sort((a, b) => f.indexOf(a.id) - f.indexOf(b.id)), fim: lidos >= ids.length }; };
  const lista = h("div", "ad-lista"), pg = paginar({ por: POR, desenhar: (l) => lista.replaceChildren(...(!l ? [h("div", "ad-vazio", "Carregando...")] : l.length ? l.map(cartao1) : [h("div", "ad-vazio", "Nenhuma publicação aqui.")])), total: () => (busca.value.trim() ? null : filtroPub === "recentes" ? D.contagens.diario ?? null : null) });
  el.append(lista, pg.nav); if (manut.childElementCount) el.append(dobra("Manutenção", () => manut));
  async function recomecar() {
    const minha = ++vezP, t = busca.value.trim(); cursor = null; lidos = 0;
    if (t.length < 2) return pg.recomecar({ ler: filtroPub === "denunciadas" ? porIds([...denPorPost.keys()]) : filtroPub === "escondidas" ? porConsulta(fb.where("ocultoAte", ">", fb.Timestamp.now()), fb.orderBy("ocultoAte")) : porConsulta(fb.orderBy("criadoEm", "desc")) });
    if (t.startsWith("#")) return pg.recomecar({ ler: porConsulta(fb.where("tags", "array-contains", t.slice(1).toLowerCase())) });
    const autores = await buscarPessoas(fb, t.replace(/^@/, ""), { limite: 10 }).catch(() => []); if (minha !== vezP) return;
    // As mais novas de cada autor encontrado (índice autorId + criadoEm).
    const l = (await Promise.all(autores.slice(0, 5).map((p) => fb.getDocs(fb.query(col, fb.where("autorId", "==", p.uid || p.id), fb.orderBy("criadoEm", "desc"), fb.limit(24))).then((s) => s.docs).catch(() => [])))).flat();
    const itens = await abrirDocs(l); if (minha === vezP) pg.recomecar({ ler: null, itens: itens.sort((a, b) => ms(b.criadoEm) - ms(a.criadoEm)) });
  }
  const pintar = () => pg.pintar();
  function cartao1(p) {
      const c = h("article", "ad-item"); const top = h("div", "cab");
      const a = h("a", null, pessoa(p.autorId).nome || p.nome || p.autorId); a.href = "#"; a.addEventListener("click", (e) => { e.preventDefault(); abrirFicha(p.autorId); });
      top.append(a); if (denPorPost.get(p.id)) top.append(selo(`${denPorPost.get(p.id)} denúncia(s)`, "critico")); if (escondida(p)) top.append(selo("Escondida", "neutro")); if (p.editadoEm) top.append(selo("Editada", "neutro"));
      top.append(h("span", "quando", dataHora(p.criadoEm)));
      c.append(top);
      if (p.texto) c.appendChild(h("div", "trecho", p.texto.length > 400 ? p.texto.slice(0, 400) + "…" : p.texto));
      if (p.mediaUrl && /^(data:image|https:\/\/firebasestorage)/.test(p.mediaUrl) && p.mediaTipo !== "video") {
        // Todas as fotos da publicação (várias fotos: midias).
        const fotos = (Array.isArray(p.midias) && p.midias.length > 1 ? p.midias : [p.mediaUrl]).filter((u) => /^(data:image|https:\/\/firebasestorage)/.test(String(u)));
        if (fotos.length > 1) c.appendChild(h("div", "meta", `${fotos.length} fotos`));
        fotos.slice(0, 4).forEach((u, i) => { const im = document.createElement("img"); im.src = u; im.alt = fotos.length > 1 ? `Foto ${i + 1} de ${fotos.length}` : "Imagem da publicação"; im.className = "ad-pub-img"; im.loading = "lazy"; c.appendChild(im); });
      }
      else if (p.mediaUrl) c.appendChild(h("div", "meta", p.mediaTipo === "video" ? "(vídeo)" : "(mídia)"));
      const ac = h("div", "ad-acoes");
      const ver = h("a", "ad-bt mini", "Abrir no Help Floripa"); ver.href = `usuarios.html?perfil=${encodeURIComponent(p.autorId)}`; ver.target = "_blank"; ver.textContent = "Ver perfil do autor"; ac.appendChild(ver);
      if (pode("moderar")) {
        ac.append(btn(escondida(p) ? "Mostrar" : "Esconder", "mini", async () => {
          const { fb } = C; const vai = !escondida(p);
          if (vai) await esconderItem("diario", p.id); else await mostrarItem("diario", p.id);
          p.ocultoAte = vai ? { toMillis: () => new Date("2999-12-31").getTime() } : null;
          await registrar(vai ? "esconder_publicacao" : "mostrar_publicacao", p.autorId, String(p.texto || "").slice(0, 120)); toast(vai ? "Publicação escondida" : "Publicação visível de novo"); pintar();
        }), btn("Remover", "mini perigo", async () => {
          if (!(await confirmarHF({ titulo: "Remover esta publicação?", texto: "Ela é apagada de vez. Não dá para desfazer.", ok: "Remover", icone: "lixo" }))) return;
          const { fb } = C; await fb.deleteDoc(fb.doc(fb.db, "diario", p.id)); fb.deleteDoc(fb.doc(fb.db, "guardados", "diario_" + p.id)).catch(() => {});
          pg.tirar(p); await registrar("remover_conteudo", p.autorId, `publicacao ${p.id}: ${String(p.texto || "").slice(0, 100)}`); toast("Publicação removida");
        }), btn("Avisar autor", "mini", () => fluxoAviso(p.autorId)));
      }
      c.appendChild(ac); return c;
  }
  let tempo; busca.addEventListener("input", () => { clearTimeout(tempo); tempo = setTimeout(recomecar, 400); });
  recomecar();
}

// Atalhos com filtro (ex.: irPara("denuncias:minhas")).
export function definirFiltro(sec, f) {
  if (sec === "denuncias") filtroDen = f;
  else if (sec === "suporte") { const [a, fila] = f.split("@"); filtroSup = a; filaSup = fila && FILAS[fila] ? fila : "todas"; }
  else if (sec === "tarefas") filtroTar = f;
  else if (sec === "publicacoes") filtroPub = f;
}

// ---------- Etapa D: passar as fotos antigas para o Storage (Cloud Function migrarFotos) ----------
const COLECOES_FOTOS = [["usuarios", "Contas e perfis"], ["perfis_publicos", "Perfis públicos"], ["negocios", "Negócios"], ["anuncios", "Imóveis"], ["diario", "Diário"], ["stories", "Flash"], ["comunidade", "Comunidade"]];
let fnsMigrar = null;
async function chamarMigrar(dados) {
  fnsMigrar ||= import("https://www.gstatic.com/firebasejs/10.12.2/firebase-functions.js").then((m) => {
    const f = m.getFunctions(window.firebaseApp, "southamerica-east1");
    if (window.__hfFuncoesEmulador) m.connectFunctionsEmulator(f, "127.0.0.1", window.__hfFuncoesEmulador); // só nos testes
    return { m, f };
  });
  const { m, f } = await fnsMigrar;
  return (await m.httpsCallable(f, "migrarFotos", { timeout: 320000 })(dados)).data;
}
async function percorrer(simular, aoAndar) {
  const total = { fotos: 0, bytes: 0, docs: 0, trocados: 0, mudaram: 0, erros: 0, por: {} };
  for (const [col, nome] of COLECOES_FOTOS) {
    let depois = null;
    do {
      const r = await chamarMigrar({ colecao: col, depois, simular, lote: simular ? 60 : 25 });
      total.fotos += r.fotos; total.bytes += r.bytes; total.docs += r.comFotos; total.trocados += r.trocados; total.mudaram += r.mudaram; total.erros += r.erros;
      total.por[nome] = (total.por[nome] || 0) + r.fotos;
      aoAndar(nome, total);
      depois = r.proximo;
    } while (depois);
  }
  return total;
}
const mb = (b) => (b / 1048576).toLocaleString("pt-BR", { maximumFractionDigits: 1 }) + " MB";
// Antes de 13/11/2026, esconder só marcava ocultoAte: o conteúdo continuava no documento e dava para ler numa lista.
// Isto passa cada item ainda escondido para guardados/ (no lugar fica o esqueleto vazio), com o motivo certo:
// equipe (ocultoPelaEquipe), anunciante sem verificação (data-marca), suspensão (sanção ativa do dono) ou conta desativada.
async function guardarEscondidosAntigos(b) {
  const { fb } = C, rotulo = b.textContent;
  const SEMV = new Date("2999-11-30T00:00:00Z").getTime();
  try {
    b.disabled = true; b.textContent = "Procurando…";
    const achados = [];
    for (const col of ["negocios", "anuncios", "diario", "comunidade"]) {
      const s = await fb.getDocs(fb.query(fb.collection(fb.db, col), fb.where("ocultoAte", ">", fb.Timestamp.now()), fb.limit(1000))).catch(() => ({ docs: [] }));
      s.docs.filter((d) => d.data().guardado !== true).forEach((d) => achados.push([col, d]));
    }
    if (!achados.length) { toast("Nada escondido do jeito antigo: tudo já está guardado."); return; }
    if (!(await confirmarHF({ titulo: `Guardar ${achados.length} item(ns) escondido(s)?`, texto: "O conteúdo de cada um vai para a área guardada (só o dono e a equipe leem) e no lugar fica um registro vazio. Nada é apagado: quando for mostrado de novo, volta exatamente como era.", ok: "Guardar", icone: "escudo", cor: "normal" }))) return;
    let feitos = 0, erros = 0;
    for (const [col, d] of achados) {
      const x = d.data(), dono = x.donoId || x.autorId, sanc = D.sancoes.get(dono);
      const sancAtiva = sanc && (sanc.tipo === "banimento" || ms(sanc.ate) > agora());
      const fimMarca = ms(x.ocultoAte);
      const motivo = x.ocultoPelaEquipe === true ? (fimMarca === SEMV ? "sem_verif" : "moderacao") : sancAtiva ? "sancao" : "conta";
      const ate = motivo === "sancao" ? (sanc.tipo === "banimento" ? null : new Date(ms(sanc.ate))) : motivo === "conta" && fimMarca < new Date("2999-01-01").getTime() ? new Date(fimMarca) : null;
      try { await fnMod("esconder", { col, id: d.id, motivo, ate: ate ? ate.getTime() : null }); feitos++; } catch (e) { erros++; console.warn("[Guardar]", col, d.id, e?.code || e); }
      b.textContent = `Guardando… ${feitos}/${achados.length}`;
    }
    await registrar("guardar_escondidos", "", `${feitos} item(ns)${erros ? `, ${erros} erro(s)` : ""}`);
    toast(`Pronto: ${feitos} item(ns) guardado(s)${erros ? `, ${erros} ficaram para depois (aperte de novo)` : ""}.`);
  } catch (e) { toast("Não foi possível: " + (e?.message || e)); }
  finally { b.disabled = false; b.textContent = rotulo; }
}
async function migrarFotosStorage(b) {
  const rotulo = b.textContent;
  try {
    b.textContent = "Contando fotos…";
    const sim = await percorrer(true, (nome, t) => { b.textContent = `Contando… ${nome} (${t.fotos})`; });
    b.textContent = rotulo;
    if (!sim.fotos) { toast("Nenhuma foto antiga dentro dos documentos: tudo já está no Storage."); return; }
    const det = Object.entries(sim.por).filter(([, n]) => n).map(([k, n]) => `${k}: ${n}`).join(" · ");
    if (!(await confirmarHF({ titulo: `Passar até ${num(sim.fotos)} fotos para o Storage?`, texto: `${num(sim.docs)} documentos guardam fotos dentro deles (${mb(sim.bytes)}). ${det}. Cada foto vira um arquivo no Storage e o documento fica só com o link. Pode levar alguns minutos; não feche esta página.`, ok: "Passar agora", icone: "recarregar", cor: "normal" }))) return;
    const fim = await percorrer(false, (nome, t) => { b.textContent = `Passando… ${nome} · ${t.trocados} documentos`; });
    await registrar("migrar_fotos", "", `${fim.fotos} fotos, ${fim.trocados} documentos, ${mb(fim.bytes)}${fim.mudaram ? `, ${fim.mudaram} mudaram no meio` : ""}${fim.erros ? `, ${fim.erros} erros` : ""}`);
    toast(`Pronto: ${num(fim.fotos)} fotos no Storage (${mb(fim.bytes)}), ${num(fim.trocados)} documentos mais leves.${fim.mudaram || fim.erros ? " Alguns ficaram para depois: aperte de novo." : ""}`);
  } catch (e) {
    toast(e?.code === "functions/not-found" || e?.code === "functions/unavailable" || e?.code === "functions/internal" ? "A função ainda não foi publicada (veja _regras/STORAGE-LEIA-ME.md)." : "Não foi possível: " + (e?.message || e?.code));
  } finally { b.textContent = rotulo; }
}
