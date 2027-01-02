// =====================================================
// Reels: vídeos curtos do Diário em tela cheia, deslizando para cima (como no Instagram).
// - Abre pelo ícone de vídeo do filtro do Diário (feed.js) e pelo link feed.html?reels=1.
// - Fonte: os vídeos já lidos no Diário + os mais recentes do servidor (diario.mediaTipo == "video").
// - Cada vídeo: toca sozinho quando aparece (sem som até a pessoa ligar), toque = pausa, toque duplo = curtir,
//   curtir, comentar, salvar, republicar, compartilhar e enviar (as mesmas do Diário), autor com Seguir e legenda.
// - Publicação de vídeo precisa do Storage (firebase.js USAR_STORAGE): sem ele não existem vídeos novos.
// =====================================================
import { ligarPuxar } from "./puxar-atualizar.js?v=32";
import {
  el, icone, ms, pintarAvatar, obterPerfil, barraInteracao, botaoSeguir, comMencoes, marcarVista, definirOrigem, origemAtual, pessoasEmPilha,
  coracaoNaFoto, abrirOpcoes, alternarSilenciar, silenciado, compartilharPublicacao, abrirQuemCurtiu, bloquear, ganchos, eu, fb, toast, urlSegura, escondido, tempoRelativo, paraData, meusSeguindo, storageFns, protegerSe
} from "./rede.js?v=290";
import { partesDoTexto } from "./texto-pub.js?v=3";

let aberto = null;
let somLigado = false;
const ehVideo = (p) => p?.mediaTipo === "video" && !!urlSegura(p.mediaUrl);

async function videosRecentes(oculto) {
  const col = fb.collection(fb.db, "diario");
  let s;
  try { s = await fb.getDocs(fb.query(col, fb.where("mediaTipo", "==", "video"), fb.orderBy("criadoEm", "desc"), fb.limit(30))); }
  catch { s = await fb.getDocs(fb.query(col, fb.where("mediaTipo", "==", "video"), fb.limit(60))).catch(() => ({ docs: [] })); }
  return s.docs.map((d) => ({ id: d.id, ...d.data({ serverTimestamps: "estimate" }) })).filter((p) => ehVideo(p) && !escondido(p.autorId) && !oculto(p));
}

// lista = publicações já lidas no Diário; oculto(p) = a mesma regra do Diário (silenciado, agendada, fora do público...).
export async function abrirReels({ lista = [], oculto = () => false, comecarEm = null, aoNovo = null } = {}) {
  if (aberto) return;
  const caixa = el("div", "reels"); caixa.setAttribute("role", "dialog"); caixa.setAttribute("aria-label", "Vídeos");
  const topo = el("div", "reels-topo");
  const voltar = el("button", "reels-btn"); voltar.type = "button"; voltar.setAttribute("aria-label", "Voltar ao Diário"); voltar.appendChild(icone("voltar", "i"));
  const tit = el("strong", "reels-tit"); tit.textContent = "Vídeos";
  const som = el("button", "reels-btn"); som.type = "button";
  const pintarSom = () => { som.replaceChildren(icone(somLigado ? "som" : "mudo", "i")); som.setAttribute("aria-label", somLigado ? "Desligar o som" : "Ligar o som"); };
  pintarSom();
  topo.append(voltar, tit, som);
  const trilho = el("div", "reels-lista");
  caixa.append(topo, trilho);
  document.body.appendChild(caixa);
  document.body.classList.add("travado");
  const origemAntes = origemAtual;
  definirOrigem("principais");
  history.pushState({ ...(history.state || {}), hfReels: true, hfBase: false, hfGuarda: false }, "", location.href);
  const fechar = (doHistorico = false) => {
    if (!aberto) return;
    aberto.io?.disconnect(); aberto.soltarPuxar?.();
    caixa.querySelectorAll("video").forEach((v) => v.pause());
    caixa.remove();
    if (!document.querySelector(".visor-exp, .story-visor")) document.body.classList.remove("travado");
    definirOrigem(origemAntes);
    removeEventListener("popstate", aoVoltar); document.removeEventListener("keydown", tecla);
    aberto = null;
    if (!doHistorico && history.state?.hfReels) history.back();
  };
  const aoVoltar = () => { if (!history.state?.hfReels) fechar(true); };
  const tecla = (e) => { if (e.key === "Escape" && !document.querySelector(".folha.aberta:not(.eh-pagina)")) fechar(); };
  addEventListener("popstate", aoVoltar); document.addEventListener("keydown", tecla);
  voltar.addEventListener("click", () => fechar());
  som.addEventListener("click", () => { somLigado = !somLigado; pintarSom(); trilho.querySelectorAll("video").forEach((v) => { v.muted = !somLigado; }); });
  aberto = { el: caixa, fechar };

  // Lê os vídeos (os já lidos + os mais novos do servidor) e monta a lista. Puxar o primeiro vídeo para baixo (como nos
  // Reels do Instagram) lê de novo e mostra os que chegaram.
  async function encher(novos = false) {
    if (!novos) trilho.appendChild(el("div", "reels-carregando", "Carregando..."));
    const ja = new Map(lista.filter((p) => ehVideo(p) && !oculto(p)).map((p) => [p.id, p]));
    (await videosRecentes(oculto).catch(() => [])).forEach((p) => { if (!ja.has(p.id)) ja.set(p.id, p); });
    if (!aberto) return;
    // Os mais novos primeiro; o pedido (comecarEm) no topo (só na primeira vez).
    const videos = [...ja.values()].sort((a, b) => ms(b.agendadoPara || b.criadoEm) - ms(a.agendadoPara || a.criadoEm));
    if (comecarEm && !novos) { const k = videos.findIndex((p) => p.id === comecarEm); if (k > 0) videos.unshift(videos.splice(k, 1)[0]); }
    aberto.io?.disconnect();
    trilho.querySelectorAll("video").forEach((v) => v.pause());
    trilho.replaceChildren();
    trilho.scrollTop = 0;
    if (!videos.length) {
      const v = el("div", "reels-vazio");
      v.append(icone("reels", "i"), el("strong", null, "Nenhum vídeo ainda"));
      if (storageFns && aoNovo) { const b = el("button", "btn pri", "Publicar um vídeo"); b.type = "button"; b.addEventListener("click", () => { fechar(); aoNovo(); }); v.appendChild(b); }
      trilho.appendChild(v);
      return;
    }
    videos.forEach((p) => trilho.appendChild(reel(p)));
    // Toca o que está na tela (70%) e pausa os outros; 1 s na tela conta como vista.
    aberto.io = new IntersectionObserver((es) => es.forEach((e) => {
      const r = e.target, v = r.querySelector("video");
      if (e.isIntersecting && e.intersectionRatio >= 0.7) {
        v.muted = !somLigado; v.preload = "auto";
        v.play().catch(() => { v.muted = true; v.play().catch(() => {}); });
        r._t = setTimeout(() => marcarVista(r._post), 1000);
        const prox = r.nextElementSibling?.querySelector("video"); if (prox) prox.preload = "auto";
      } else { v.pause(); clearTimeout(r._t); }
    }), { root: trilho, threshold: [0, 0.7] });
    trilho.querySelectorAll(".reel").forEach((r) => aberto.io.observe(r));
  }
  const soltarPuxar = ligarPuxar({ area: caixa, rolagem: trilho, conteudo: trilho, indicadorEm: caixa, escuro: true,
    campos: "input, textarea, button, a, [data-sem-puxar]", ativo: () => !document.querySelector(".folha.aberta:not(.eh-pagina)"),
    topo: () => topo.getBoundingClientRect().bottom, aoAtualizar: () => encher(true) });
  aberto.soltarPuxar = soltarPuxar;
  await encher();
}

function reel(post) {
  const r = el("section", "reel"); r._post = post;
  const v = document.createElement("video");
  v.src = urlSegura(post.mediaUrl); v.loop = true; v.playsInline = true; v.muted = true; v.preload = "metadata";
  v.setAttribute("aria-label", post.texto ? post.texto.slice(0, 80) : "Vídeo");
  const pausa = el("span", "reel-pausa"); pausa.appendChild(icone("play", "i"));
  const sombra = el("div", "reel-sombra");
  r.append(v, sombra, pausa);
  v.setAttribute("controlslist", "nodownload");
  protegerSe(post.autorId, r, [r]); // quem protege o conteúdo: marca d'água com o seu @ (protecao.js)
  const barra = barraInteracao(post);
  // Toque = pausa/continua; toque duplo = curtir (como no Diário).
  let ult = 0, tSimples = null;
  v.addEventListener("click", () => {
    const agora = Date.now();
    if (agora - ult < 300) { clearTimeout(tSimples); ult = 0; if (barra.curtir) coracaoNaFoto(r, () => barra.curtir.curtir()); return; }
    ult = agora;
    tSimples = setTimeout(() => { if (v.paused) { v.play().catch(() => {}); r.classList.remove("parado"); } else { v.pause(); r.classList.add("parado"); } }, 300);
  });
  // Vídeo deitado aparece inteiro (cortar para encher a tela escondia os lados).
  v.addEventListener("loadedmetadata", () => r.classList.toggle("deitado", v.videoWidth > v.videoHeight * .8));
  // Autor (nome, local e hora) e legenda embaixo; as ações numa coluna à direita.
  const info = el("div", "reel-info");
  const quem = el("div", "reel-quem");
  const av = el("button", "avatar"); av.type = "button"; av.setAttribute("aria-label", "Ver perfil");
  pintarAvatar(av, post.fotoPerfil, post.nome);
  const curto = (n) => String(n || "Usuário").trim().split(/\s+/).filter((x, i, a) => i === 0 || i === a.length - 1).join(" ");
  const tx = el("span", "reel-tx"), nome = el("button", "reel-nome", curto(post.nome)); nome.type = "button"; nome.title = post.nome || "";
  tx.append(nome, el("small", "reel-meta", [post.local?.nome, tempoRelativo(paraData(post.agendadoPara || post.criadoEm))].filter(Boolean).join(" · ")));
  const verPerfil = () => ganchos.abrirPerfil(post.autorId);
  av.addEventListener("click", verPerfil); nome.addEventListener("click", verPerfil);
  quem.append(av, tx);
  if (post.autorId !== eu.uid && !meusSeguindo.has(post.autorId)) quem.appendChild(botaoSeguir(post.autorId));
  obterPerfil(post.autorId).then((pp) => { if (pp.nome) { nome.textContent = curto(pp.nome); nome.title = pp.nome; } if (pp.fotoPerfil) pintarAvatar(av, pp.fotoPerfil, pp.nome); }).catch(() => {});
  info.appendChild(quem);
  // Legenda em 1 linha com "mais" ao lado; aberta mostra tudo, com o título e as #hashtags separadas embaixo.
  const { corpo, tags } = partesDoTexto(post.texto || "");
  if (corpo || tags.length || post.titulo) {
    const lg = el("div", "reel-lg"), t = el("p", "reel-legenda");
    if (post.titulo) t.append(el("b", null, post.titulo), corpo ? " " : "");
    if (corpo) t.appendChild(comMencoes(el("span"), corpo));
    const mais = el("button", "reel-mais", "mais"); mais.type = "button";
    const linha = el("div", "reel-tags"); tags.forEach((g) => { const a = el("a", null, "#" + g); a.href = `feed.html?tag=${encodeURIComponent(g.toLowerCase())}`; linha.appendChild(a); });
    const pintar = () => { const ab = lg.classList.contains("aberta"); mais.textContent = ab ? "menos" : "mais"; mais.setAttribute("aria-expanded", String(ab)); mais.hidden = !ab && !tags.length && t.scrollWidth <= t.clientWidth + 2; };
    const alternar = (e) => { if (e.target.closest("a") || mais.hidden) return; r.classList.toggle("lendo", lg.classList.toggle("aberta")); pintar(); };
    lg.append(t, ...(tags.length ? [linha] : []), mais); lg.addEventListener("click", alternar);
    requestAnimationFrame(pintar);
    info.appendChild(lg);
  }
  // Pessoas marcadas: fotinhas empilhadas (até 3 e +N).
  if (Array.isArray(post.marcados) && post.marcados.length) info.appendChild(pessoasEmPilha(post.marcados, { classe: "reel-marcados escuro", aoAbrir: () => v.pause(), aoFechar: () => { if (!r.classList.contains("parado") && aberto) v.play().catch(() => {}); } }));
  // Barra de progresso do vídeo (fina, embaixo).
  const prog = el("div", "reel-prog"); const enche = el("i"); prog.appendChild(enche);
  v.addEventListener("timeupdate", () => { if (v.duration) enche.style.width = (v.currentTime / v.duration) * 100 + "%"; });
  r.appendChild(prog);
  barra.classList.add("reel-lado");
  // Na coluna ficam curtir, comentar, republicar, enviar e salvar; o resto no "⋯".
  barra.querySelector(".acao.compartilhar")?.remove();
  const bMais = el("button", "acao mais"); bMais.type = "button"; bMais.setAttribute("aria-label", "Opções do vídeo");
  const ic = el("span", "ic"); ic.appendChild(icone("pontos", "i s")); bMais.appendChild(ic);
  const meu = post.autorId === eu.uid, primeiro = () => nome.textContent.split(" ")[0];
  // Some da lista (silenciada ou bloqueada): os vídeos dela saem e o próximo aparece.
  const tirarDela = () => r.parentElement?.querySelectorAll(".reel").forEach((x) => { if (x._post.autorId === post.autorId) { x.querySelector("video")?.pause(); x.remove(); } });
  bMais.addEventListener("click", () => abrirOpcoes("Vídeo", [
    { rotulo: "Compartilhar", icone: "compartilhar", fn: () => compartilharPublicacao(post) },
    { rotulo: "Ver perfil", icone: "pessoa", fn: verPerfil },
    meu && { rotulo: "Quem curtiu", icone: "curtir", fn: () => abrirQuemCurtiu(post) },
    meu && { rotulo: "Estatísticas", icone: "graf", fn: () => import("./estatisticas-post.js?v=256").then((m) => m.abrirEstatisticas(post)) },
    !meu && { rotulo: `Silenciar ${primeiro()}`, icone: "restringir", fn: async () => { await alternarSilenciar(post.autorId, nome.textContent); if (silenciado(post.autorId)) tirarDela(); } },
    !meu && { rotulo: "Denunciar", icone: "alerta", perigo: true, fn: async () => {
      const { abrirDenuncia } = await import("./denuncias.js?v=35");
      abrirDenuncia({ fb, eu, tipo: "publicacao", alvoId: post.autorId, itemId: post.id, trecho: (post.texto || "").slice(0, 290), nomeAlvo: nome.textContent, aoBloquear: async () => { if (await bloquear(post.autorId, nome.textContent)) tirarDela(); } });
    } }
  ]));
  barra.querySelector(".acoes-post").appendChild(bMais);
  r.append(info, barra);
  return r;
}
