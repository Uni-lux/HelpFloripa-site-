// =====================================================
// Painel — Membros da equipe (28/12/2026): quem é da equipe, o desempenho de cada um, as notas que o atendimento recebeu e
// as reclamações sobre a equipe. Só junta o que o painel já guarda (nada inventado).
// Quem vê o quê: dono = tudo; moderação = tudo menos dos donos e o que é sobre ela mesma; suporte e comercial = os próprios
// números (dos outros, só nome, função e situação). O servidor (função moderacao) também não deixa decidir sobre si mesmo.
// =====================================================
import { C, D, h, ms, DIA, agora, data, dataHora, relativo, avatar, toast, modal, opcoes, pode, PAPEIS, DESC_PAPEIS, nomeEquipe, fnMod, abrirFicha, paginar, fluxoAviso, MOTIVOS_DEN } from "./admin-base.js?v=69";
import { STATUS } from "./equipe-canais.js?v=3";

export const MOTIVOS_REP = { demora: "Demora", grosseria: "Grosseria", nao_resolveu: "Não resolveu", errado: "Informação errada", dados: "Uso indevido de dados", ofensa: "Ofensa", ameaca: "Ameaça", golpe: "Golpe", spam: "Spam", outro: "Outro" };
const membro = (uid) => D.admins.find((a) => a.id === uid), papelDe = (a) => (PAPEIS[a?.papel] ? a.papel : "suporte");
const num = (v) => Number(v).toLocaleString("pt-BR"), pl = (n, um, mais) => `${num(n)} ${n === 1 ? um : mais}`;
const nota = (l) => (l.length ? (l.reduce((a, n) => a + n.nota, 0) / l.length).toFixed(1).replace(".", ",") : null);
const horas = (t) => (t < 36e5 ? `${Math.max(1, Math.round(t / 6e4))} min` : `${(t / 36e5).toFixed(1).replace(".", ",").replace(",0", "")} h`);
// O que eu posso ver desta pessoa: "tudo" ou "basico".
export const possoVer = (uid) => { if (pode("dono") || uid === C.eu.uid) return true; return pode("moderar") && papelDe(membro(uid)) !== "dono"; };

const notasDe = (uid) => D.notasSuporte.filter((n) => n.atendidoPor === uid && n.nota >= 1).sort((a, b) => ms(b.criadoEm) - ms(a.criadoEm));
// Reclamações sobre alguém da equipe: do atendimento (reportes) e denúncias contra a conta dela. Quem é da moderação não vê
// as que são sobre ela mesma: um dono cuida.
export function reclamacoesDe(uid = null) {
  if (!pode("moderar")) return [];
  const l = [...D.reportes.filter((r) => r.tipo === "atendimento").map((r) => ({ tipo: "reporte", id: r.id, x: r, uid: r.alvoId || null, em: r.criadoEm, motivo: MOTIVOS_REP[r.motivo] || r.motivo, texto: r.detalhe, status: r.status, titulo: r.assunto })),
    ...D.denuncias.filter((d) => membro(d.alvoId)).map((d) => ({ tipo: "denuncia", id: d.id, x: d, uid: d.alvoId, em: d.criadoEm, motivo: MOTIVOS_DEN[d.motivo] || d.motivo, texto: d.detalhe || d.trecho, status: { nova: "novo", resolvida: "resolvido", descartada: "descartado" }[d.status] || d.status }))];
  return l.filter((r) => (!uid || r.uid === uid) && (pode("dono") || !r.uid || (r.uid !== C.eu.uid && possoVer(r.uid)))).sort((a, b) => ms(b.em) - ms(a.em));
}
export const reclamacoesNovas = () => reclamacoesDe().filter((r) => r.status === "novo").length;
const ST_REC = { novo: "Nova", em_analise: "Em análise", resolvido: "Resolvida", descartado: "Descartada" };

// Números de uma pessoa nos últimos 30 dias.
function desempenho(uid, dias = 30) {
  const de = agora() - dias * DIA, no = (t) => ms(t) > de, s = D.suporte.filter((x) => x.atendidoPor === uid);
  const prim = s.filter((x) => no(x.criadoEm) && ms(x.primeiraRespostaEm) > ms(x.criadoEm)), nt = notasDe(uid).filter((n) => no(n.criadoEm));
  return {
    atendidos: s.filter((x) => no(x.atualizadoEm)).length, encerrados: s.filter((x) => x.status === "fechado" && no(x.atualizadoEm)).length,
    abertos: D.suporte.filter((x) => x.responsavel === uid && x.status !== "fechado").length,
    resposta: prim.length ? prim.reduce((a, x) => a + ms(x.primeiraRespostaEm) - ms(x.criadoEm), 0) / prim.length : 0, notas: nt,
    denuncias: D.denuncias.filter((d) => d.analisadaPor === uid && no(d.analisadaEm)).length, selos: D.verificacoes.filter((v) => v.analisadaPor === uid && no(v.analisadaEm)).length,
    tarefas: C.tarefas.filter((t) => t.responsavel === uid && t.status === "feito" && no(t.concluidaEm)).length, tarefasAbertas: C.tarefas.filter((t) => t.responsavel === uid && t.status !== "feito").length
  };
}

function linha(k, v, { sub = "", ir = null, cls = "" } = {}) {
  const d = h(ir ? "button" : "div", "ad-fl" + (cls ? " " + cls : "")); if (ir) { d.type = "button"; d.addEventListener("click", ir); }
  const e = h("span", "k", k); if (sub) e.append(h("small", null, sub)); d.append(e, h("span", "v", v == null ? "" : String(v))); return d;
}
const estrelas = (n) => "★".repeat(n) + "☆".repeat(5 - n);
function cartaoNota(n, comNome) {
  const c = D.suporte.find((s) => s.id === n.id), a = h("article"); a.append(h("time", null, data(n.criadoEm)), h("b", null, `${estrelas(n.nota)}${comNome ? " · " + nomeEquipe(n.atendidoPor) : ""}`));
  if (n.comentario) a.append(h("p", "todo", n.comentario)); a.append(h("small", null, c ? `Chamado: ${c.assunto}` : "Chamado antigo"));
  if (c) { a.classList.add("clicavel"); a.addEventListener("click", () => { fecharGaveta(); C.abrirChamado?.(c); }); } return a;
}
function cartaoRec(r, comNome, aoMudar) {
  const a = h("article", "clicavel"); a.tabIndex = 0;
  a.append(h("time", null, data(r.em)), h("b", null, `${r.motivo}${comNome ? ` · ${r.uid ? nomeEquipe(r.uid) : "sem atendente"}` : ""}`)); if (r.texto) a.append(h("p", "todo", r.texto));
  a.append(h("small", r.status === "novo" ? "aten" : null, `${ST_REC[r.status] || r.status}${r.titulo ? " · " + r.titulo : ""}${r.x.analisadaPor ? " · por " + nomeEquipe(r.x.analisadaPor) : ""}`));
  const abrir = () => tratar(r, aoMudar); a.addEventListener("click", abrir); a.addEventListener("keydown", (e) => { if (e.key === "Enter") abrir(); }); return a;
}
// O que fazer com uma reclamação sobre a equipe.
function tratar(r, aoMudar) {
  const ch = D.suporte.find((s) => s.id === r.x.chamadoId), aberta = ["novo", "em_analise"].includes(r.status);
  const mudar = async (status, extra = {}) => {
    try {
      if (r.tipo === "reporte") await fnMod("reporte", { id: r.id, status, ...extra }); else await fnMod("denuncia", { id: r.id, status: { em_analise: "em_analise", resolvido: "resolvida", descartado: "descartada" }[status], ...extra });
      Object.assign(r.x, { status: r.tipo === "reporte" ? status : { em_analise: "em_analise", resolvido: "resolvida", descartado: "descartada" }[status], analisadaPor: C.eu.uid, analisadaEm: { toMillis: () => Date.now() } }); toast("Reclamação atualizada"); C.contadores(); aoMudar?.();
    } catch (e) { toast(e?.message || "Não foi possível agora."); }
  };
  const comNota = async (status, titulo, rotulo) => { const v = await modal({ titulo, campos: [{ nome: "nota", rotulo, tipo: "textarea", max: 1000, obrigatorio: true }], botao: "Salvar" }); if (v) await mudar(status, { nota: v.nota }); };
  opcoes(r.motivo, [
    ...(ch ? [["Ver a conversa do chamado", () => { fecharGaveta(); C.abrirChamado?.(ch); }]] : []),
    ...(r.tipo === "denuncia" ? [["Abrir em Denúncias", () => { fecharGaveta(); C.irPara("denuncias"); }]] : []),
    ...(r.status === "novo" ? [["Começar a analisar", () => mudar("em_analise")]] : []),
    ...(aberta ? [["Resolver", () => comNota("resolvido", "Resolver a reclamação", "O que foi feito?")], ["Descartar", () => comNota("descartado", "Descartar a reclamação", "Por quê?")]] : []),
    ...(r.uid && r.uid !== C.eu.uid ? [["Falar com a pessoa da equipe", () => conversar(r.uid)]] : [])
  ]);
}
const fecharGaveta = () => { document.querySelector(".ad-gaveta-fundo")?.click(); };
function conversar(uid) { C.conversaAberta = [C.eu.uid, uid].sort().join("_"); C.modoChatEquipe = "individual"; fecharGaveta(); C.irPara("equipe"); setTimeout(() => document.querySelector(".eq-chat")?.classList.add("aberta"), 60); }

// Ficha de uma pessoa da equipe.
export function abrirMembro(uid) {
  const a = membro(uid); if (!a) return; const tudo = possoVer(uid), pp = papelDe(a), st = C.statusDe?.(uid), nome = a.nome || nomeEquipe(uid);
  fecharGaveta(); const fundo = h("div", "ad-gaveta-fundo"), g = h("aside", "ad-gaveta"); g.setAttribute("role", "dialog"); g.setAttribute("aria-modal", "true"); g.setAttribute("aria-label", nome);
  const topo = h("div", "ad-gaveta-topo"), x = h("button", "ad-icone"); x.type = "button"; x.setAttribute("aria-label", "Fechar"); x.innerHTML = '<svg class="i s"><use href="#i-fechar"/></svg>'; topo.append(h("h2", null, "Membro da equipe"), x);
  const corpo = h("div", "ad-gaveta-corpo"); g.append(topo, corpo); document.body.append(fundo, g);
  const tecla = (e) => { if (e.key === "Escape" && !document.querySelector(".ad-modal-fundo")) fechar(); }, fechar = () => { fundo.remove(); g.remove(); document.removeEventListener("keydown", tecla); };
  x.addEventListener("click", fechar); fundo.addEventListener("click", fechar); document.addEventListener("keydown", tecla);
  const cab = h("div", "ad-ficha-cab"), tx = h("div"); tx.append(h("h3", null, nome), h("p", null, PAPEIS[pp]), h("p", null, st ? STATUS[st].nome : C.presenca.get(uid)?.em ? `Visto no painel ${relativo(C.presenca.get(uid).em)}` : "Ainda não abriu o painel"));
  cab.append(avatar({ ...(D.pessoas.get(uid) || {}), nome }, true), tx); corpo.append(cab);
  const ac = h("div", "ad-acoes"), bt = (t, cls, fn) => { const b = h("button", "ad-bt " + cls, t); b.type = "button"; b.addEventListener("click", fn); ac.append(b); };
  if (uid !== C.eu.uid) bt("Conversar", "pri", () => conversar(uid)); if (tudo) bt("Conta da pessoa", "", () => abrirFicha(uid));
  if (pode("dono") && uid !== C.eu.uid) bt("Enviar aviso", "", () => fluxoAviso(uid)); if (ac.children.length) corpo.append(ac);
  const abas = h("div", "ad-chips ad-filtros ad-ficha-abas"), pag = h("div"); 
  const grupo = (t) => { const b = h("section", "ad-fg"); if (t) b.append(h("h3", null, t)); pag.append(b); return b; };
  const vazio = (t) => h("p", "ad-fnota", t);
  const PAGS = {
    desempenho() {
      const d = desempenho(uid), g1 = grupo("Últimos 30 dias"), n = nota(d.notas);
      if (d.atendidos || ["suporte", "dono", "moderacao"].includes(pp)) g1.append(linha("Chamados atendidos", num(d.atendidos)), linha("Chamados encerrados", num(d.encerrados)), linha("1ª resposta em média", d.resposta ? horas(d.resposta) : "sem dados"), linha("Nota do atendimento", n ? `${n} ★` : "sem notas", { sub: d.notas.length ? pl(d.notas.length, "avaliação", "avaliações") : "" }));
      if (["dono", "moderacao"].includes(pp)) g1.append(linha("Denúncias decididas", num(d.denuncias)), linha("Pedidos de selo decididos", num(d.selos)));
      g1.append(linha("Tarefas concluídas", num(d.tarefas)));
      const g2 = grupo("Agora"); g2.append(linha("Chamados com a pessoa", num(d.abertos)), linha("Tarefas para fazer", num(d.tarefasAbertas)));
      const g3 = grupo("Função"); g3.append(vazio(DESC_PAPEIS[pp]));
    },
    avaliacoes() {
      const l = notasDe(uid), g1 = grupo(); if (!l.length) { g1.append(vazio("Ainda sem avaliações. A pessoa dá a nota quando o chamado é encerrado.")); return; }
      g1.append(linha("Nota geral", `${nota(l)} ★`, { sub: pl(l.length, "avaliação", "avaliações") })); for (let i = 5; i; i--) { const q = l.filter((x2) => x2.nota === i).length, e = linha(estrelas(i), num(q)); e.style.setProperty("--p", q / l.length); e.classList.add("barra"); g1.append(e); }
      const f = h("div", "ad-ft"); f.append(...l.slice(0, 40).map((n) => cartaoNota(n))); g1.append(f);
    },
    reclamacoes() { const l = reclamacoesDe(uid), g1 = grupo(), f = h("div", "ad-ft"); f.append(...(l.length ? l.map((r) => cartaoRec(r, false, () => abrir("reclamacoes"))) : [vazio("Nenhuma reclamação sobre esta pessoa.")])); g1.append(f); },
    atividade() {
      const l = D.log.filter((x2) => x2.por === uid), g1 = grupo(); if (!l.length) { g1.append(vazio("Nenhuma ação entre as últimas 300 do painel.")); return; }
      const f = h("div", "ad-ft"); f.append(...l.slice(0, 25).map((x2) => { const e = h("article"); e.append(h("time", null, dataHora(x2.em)), h("b", null, C.nomeAcao?.(x2.acao) || x2.acao)); if (x2.detalhe) e.append(h("small", null, String(x2.detalhe).slice(0, 140))); return e; })); g1.append(f, linha("Ver o dia inteiro no Registro", "›", { ir: () => { fechar(); C.irPara("registro"); } }));
    }
  };
  const nomes = { desempenho: "Desempenho", avaliacoes: "Avaliações", ...(pode("moderar") && uid !== C.eu.uid || pode("dono") ? { reclamacoes: "Reclamações" } : {}), ...(pode("dono") ? { atividade: "Atividade" } : {}) };
  function abrir(k) { abas.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.k === k))); pag.replaceChildren(); PAGS[k](); }
  if (!tudo) { corpo.append(pag); grupo("Função").append(vazio(DESC_PAPEIS[pp])); return; }
  Object.entries(nomes).forEach(([k, t]) => { const b = h("button", "ad-chip", t); b.type = "button"; b.dataset.k = k; b.addEventListener("click", () => abrir(k)); abas.append(b); }); corpo.append(abas, pag); abrir("desempenho");
}

// ---------- seção ----------
let aba = "membros";
export function membros(el) {
  const cab = h("div", "ad-cab"), t = h("div"); t.append(h("h1", null, "Membros")); cab.append(t); const add = h("button", "ad-bt", "Como adicionar"); add.type = "button"; add.addEventListener("click", () => C.infoEquipe?.()); if (pode("dono")) cab.append(add); el.append(cab);
  const veTudo = pode("moderar"), todas = D.notasSuporte.filter((n) => n.nota >= 1 && n.atendidoPor && membro(n.atendidoPor) && possoVer(n.atendidoPor)).sort((a, b) => ms(b.criadoEm) - ms(a.criadoEm)), novas = reclamacoesNovas();
  const fil = h("div", "ad-chips ad-filtros"), corpo = h("div");
  [["membros", `Equipe (${D.admins.length})`], ["avaliacoes", veTudo ? "Avaliações" : "Minhas avaliações"], ...(veTudo ? [["reclamacoes", `Reclamações${novas ? ` (${novas})` : ""}`]] : [])].forEach(([k, r]) => { const b = h("button", "ad-chip", r); b.type = "button"; b.dataset.k = k; b.addEventListener("click", () => { aba = k; pintar(); }); fil.append(b); });
  el.append(fil, corpo); if (!veTudo && aba === "reclamacoes") aba = "membros";
  function pintar() {
    fil.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.k === aba))); corpo.replaceChildren();
    if (aba === "membros") {
      const ordem = { dono: 0, moderacao: 1, suporte: 2, comercial: 3 };
      const l = [...D.admins].sort((a, b) => ordem[papelDe(a)] - ordem[papelDe(b)] || String(a.nome || "").localeCompare(String(b.nome || ""))), cx = h("div", "ad-mb");
      l.forEach((a) => {
        const st = C.statusDe?.(a.id), b = h("button", "ad-mb-l"); b.type = "button"; const av = avatar({ ...(D.pessoas.get(a.id) || {}), nome: a.nome || nomeEquipe(a.id) }); av.classList.add("com-ponto"); if (st) av.append(h("i", "ad-ponto " + STATUS[st].cls));
        const tx = h("span", "tx"); tx.append(h("b", null, (a.nome || nomeEquipe(a.id)) + (a.id === C.eu.uid ? " (você)" : "")), h("small", null, `${PAPEIS[papelDe(a)]} · ${st ? STATUS[st].nome.toLowerCase() : C.presenca.get(a.id)?.em ? relativo(C.presenca.get(a.id).em) : "nunca entrou"}`)); b.append(av, tx);
        if (possoVer(a.id)) { const n = nota(notasDe(a.id)), ab = D.suporte.filter((x) => x.responsavel === a.id && x.status !== "fechado").length, rc = reclamacoesDe(a.id).filter((r) => r.status === "novo").length, v = h("span", "v"); if (n) v.append(h("b", null, `${n} ★`)); v.append(h("small", rc ? "aten" : null, rc ? pl(rc, "reclamação", "reclamações") : ab ? pl(ab, "chamado", "chamados") : "livre")); b.append(v); }
        b.addEventListener("click", () => abrirMembro(a.id)); cx.append(b);
      });
      corpo.append(cx); return;
    }
    const l = aba === "avaliacoes" ? todas : reclamacoesDe(), f = h("div", "ad-ft"), vazio = aba === "avaliacoes" ? "Ainda sem avaliações do atendimento." : "Nenhuma reclamação sobre a equipe.";
    if (aba === "avaliacoes" && l.length) corpo.append(linha("Nota média", `${nota(l)} ★`, { sub: pl(l.length, "avaliação", "avaliações") }));
    const pg = paginar({ por: 15, itens: l, desenhar: (p) => f.replaceChildren(...(p?.length ? p.map((i) => (aba === "avaliacoes" ? cartaoNota(i, veTudo) : cartaoRec(i, true, pintar))) : [h("p", "ad-fnota", vazio)])) }); corpo.append(f, pg.nav); pg.ir(0);
  }
  pintar();
}
