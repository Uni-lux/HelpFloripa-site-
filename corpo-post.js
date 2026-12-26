// =====================================================
// O corpo de uma publicação (título, marcados, foto/vídeo, enquete, perguntas, texto e hashtags), igual em TODO lugar: no Diário, na tela da
// publicação, na lista do perfil e na prévia ao segurar (26/12/2026, prints do dono: no perfil saía outro desenho, com a foto cortada).
//   corpoDaPublicacao(c, post, { barra, observar, coberto, verVideos, aoPerfil })
//     c = cartão (classe post-card) que recebe as peças · barra = barraInteracao (o toque duplo curte) · observar = IntersectionObserver que toca o
//     vídeo à vista · coberto() = o app está desenhando por cima · verVideos(id) = abrir na tela de Vídeos · aoPerfil = ao abrir alguém marcado
//     preguica = lista comprida: vídeo sem capa só começa a baixar quando quem chamou mudar o preload
//   No cartão ficam: _midia, _video, _casada, _texto (toque duplo, proteção).
// =====================================================
import { el, icone, urlSegura, fotosDoPost, carrosselFotos, coracaoNaFoto, pessoasEmPilha, blocoCasado, blocoEnquete, blocoCaixa, comMencoes } from "./rede.js?v=257";
import { capaDe } from "./video-arquivo.js?v=7";
import { limparTexto } from "./anti-trava.js?v=1";
import { partesDoTexto, rodapeHashtags } from "./texto-pub.js?v=3";
import { layoutDe, blocoFotos, abrirVisorFotos, tomDestaque } from "./pub-modelos.js?v=2";

export function corpoDaPublicacao(c, post, { barra = null, observar = null, coberto = null, verVideos = null, aoPerfil, preguica = false } = {}) {
  const url = urlSegura(post.mediaUrl);
  // Título em cima (opcional, até 90 letras), logo abaixo de quem publicou.
  if (post.titulo) c.appendChild(el("h3", "post-titulo", limparTexto(post.titulo)));
  // Pessoas marcadas: fotinhas empilhadas + "com Ana e mais 2" (vale para todos os tipos de publicação).
  if (Array.isArray(post.marcados) && post.marcados.length) c.appendChild(pessoasEmPilha(post.marcados, { classe: "post-com", aoPerfil }));
  const layout = layoutDe(post);
  // Descrição + #hashtags (sempre no fim, em etiquetas). Publicações antigas com hashtags no meio também ficam assim.
  const { corpo, tags } = partesDoTexto(post.texto);
  // Texto com imagem casada: um cartão só (em cima, ao lado ou com o texto por cima da imagem).
  const casada = post.estilo === "casada" && url && post.mediaTipo !== "video";
  if (casada) { c._casada = blocoCasado(corpo, url, { layout, verMais: true }); c.appendChild(c._casada); }
  const fotos = casada ? [] : fotosDoPost(post);
  if (casada) { /* já desenhado acima */ }
  else if (fotos.length && post.mediaTipo !== "video") {
    // A foto aparece no recorte escolhido ao publicar (4:5, 1:1 ou 16:9), sem cortar de novo. Fotos antigas
    // fora dessas medidas ficam entre 4:5 e 1,91:1. Toque duplo: curtir. Modelos: grade, mosaico,
    // baralho, pizza e polaroid (pub-modelos.js); tocar numa foto deles abre em tela cheia.
    const alt = post.titulo || (post.texto ? post.texto.slice(0, 80) : "Publicação");
    const modelo = blocoFotos(fotos, { layout, alt, titulo: post.titulo, aoToqueDuplo: () => toqueDuplo(c._midia, barra), abrirFoto: (i) => abrirVisorFotos(fotos, i, carrosselFotos) });
    const m = el("div", "post-midia-f" + (fotos.length > 1 ? " varias" : "") + (modelo ? " modelo mod-" + layout : ""));
    c._midia = m;
    if (modelo) m.appendChild(modelo);
    else {
      const car = carrosselFotos(fotos, { alt, aoToqueDuplo: () => toqueDuplo(m, barra) });
      const img = car.querySelector("img"); img.loading = "lazy";
      img.addEventListener("load", () => { const p = img.naturalWidth / Math.max(1, img.naturalHeight); m.style.setProperty("--prop", String(Math.min(1.91, Math.max(0.8, p)))); m.classList.toggle("alta", p < 0.8); }, { once: true });
      m.appendChild(car);
    }
    m.title = "Toque duas vezes para curtir"; m._hfDuplo = () => toqueDuplo(m, barra);
    c.appendChild(m);
  } else if (url) {
    const m = el("div", "post-midia-f" + (layout && layout !== "normal" ? " vd-" + layout : ""));
    const v = document.createElement("video"); v.src = url; v.muted = true; v.loop = true; v.playsInline = true; v.preload = preguica || capaDe(url) ? "none" : "metadata"; // com capa, o vídeo só baixa quando toca
    const som = el("button", "video-som"); som.type = "button"; som.setAttribute("aria-label", "Ligar o som"); som.appendChild(icone("mudo", "i s"));
    som.addEventListener("click", (e) => { e.stopPropagation(); v.muted = !v.muted; som.replaceChildren(icone(v.muted ? "mudo" : "som", "i s")); som.setAttribute("aria-label", v.muted ? "Ligar o som" : "Desligar o som"); if (v.paused && !coberto?.()) v.play().catch(() => {}); });
    // Abrir nos Reels (tela cheia), como no Instagram.
    if (verVideos) { const ir = el("button", "video-reels"); ir.type = "button"; ir.setAttribute("aria-label", "Abrir em Vídeos"); ir.appendChild(icone("reels", "i s"));
    ir.addEventListener("click", (e) => { e.stopPropagation(); v.pause(); verVideos(post.id); });
    m.appendChild(ir); }
    v.addEventListener("click", () => (v.paused ? v.play() : v.pause()));
    v._hfToca = true; m._hfDuplo = () => toqueDuplo(m, barra);
    m.classList.add("video"); m.append(v, som); observar?.observe(v);
    c._video = m;
    c.appendChild(m);
  }
  const enq = blocoEnquete(post);
  if (enq) { if (layout === "cartoes" || layout === "duelo") enq.classList.add("enq-" + layout); c.appendChild(enq); }
  const cx = blocoCaixa(post);
  if (cx) c.appendChild(cx);
  if (corpo && !casada) {
    // Só texto (sem foto, enquete ou caixa de perguntas): citação, simples ou destaque (cartão colorido).
    const soTexto = !url && !post.enquete?.pergunta && !post.caixa?.pergunta;
    let estilo = soTexto ? (post.layout ? layout : (corpo.length <= 500 ? "citacao" : "simples")) : "";
    if (estilo === "destaque" && corpo.length > 320) estilo = "citacao";
    const t = descricaoPost(corpo, "post-texto" + (soTexto ? " so-texto" : "") + (estilo && estilo !== "simples" ? " " + estilo : "") + (estilo === "simples" ? " simples" : ""), estilo === "citacao" ? 7 : estilo === "destaque" ? 8 : 4);
    if (estilo === "destaque") { const [a, b] = tomDestaque(post.id); t.style.setProperty("--d1", a); t.style.setProperty("--d2", b); t.classList.toggle("menor", corpo.length > 140); }
    c.appendChild(t);
    // Sem foto/vídeo (texto, enquete ou caixa), o texto também aceita o toque duplo (o coração da barra acende).
    if (!url) c._texto = t;
  }
  if (tags.length) c.appendChild(rodapeHashtags(tags));
  // Publicação só de texto: toque duplo no texto curte (como na foto).
  if (c._texto) { toqueDuploEm(c._texto, () => toqueDuplo(c._texto, barra, true)); c._texto._hfDuplo = () => toqueDuplo(c._texto, barra, true); }
  if (c._casada) { toqueDuploEm(c._casada, () => toqueDuplo(c._casada, barra)); c._casada._hfDuplo = () => toqueDuplo(c._casada, barra); }
  return c;
}
// Descrição com "ver mais / ver menos": só aparece se o texto passar das linhas (medido depois de desenhar).
function descricaoPost(texto, classe, linhas = 4) {
  const p = el("div", classe);
  const sp = comMencoes(el("span", "pt-c"), texto);
  p.style.setProperty("--linhas", linhas);
  p.appendChild(sp);
  const longo = texto.length > 180 || texto.split("\n").length > linhas;
  if (!longo) return p;
  p.classList.add("curto");
  const vm = el("button", "ver-mais", "ver mais"); vm.type = "button"; vm.setAttribute("aria-expanded", "false");
  vm.addEventListener("click", (e) => {
    e.stopPropagation();
    const abrir = p.classList.contains("curto");
    p.classList.toggle("curto", !abrir); vm.textContent = abrir ? "ver menos" : "ver mais"; vm.setAttribute("aria-expanded", String(abrir));
    if (!abrir) p.closest(".post-card")?.scrollIntoView?.({ block: "nearest" });
  });
  p.appendChild(vm);
  // Cabe inteiro? Some o botão. Só mede com a publicação À VISTA: escondida (aba da rede escondida, lista montada antes de
  // aparecer) a altura é 0, tudo parecia caber e o "ver mais" sumia de textos longos (10/11/2026).
  const conferir = () => {
    if (!p.isConnected || !sp.clientHeight) return false;
    if (p.classList.contains("curto") && sp.scrollHeight <= sp.clientHeight + 2) { p.classList.remove("curto"); vm.remove(); }
    return true;
  };
  if (typeof ResizeObserver === "function") { const ro = new ResizeObserver(() => { if (conferir()) ro.disconnect(); }); ro.observe(sp); }
  else requestAnimationFrame(() => { if (!conferir()) setTimeout(conferir, 400); });
  return p;
}
// Dois toques rápidos no elemento (links e "ver mais" continuam funcionando com um toque).
function toqueDuploEm(alvo, fn) {
  let ultimo = 0;
  alvo.addEventListener("click", (e) => {
    if (e.target.closest("a, button, .enquete")) return;
    const agora = Date.now();
    if (agora - ultimo < 320) { ultimo = 0; window.getSelection?.()?.removeAllRanges?.(); fn(); return; }
    ultimo = agora;
  });
}
// Toque duplo: curte na hora (nunca tira). Na publicação só de texto (simples) só o coração da barra pula.
export async function toqueDuplo(m, barra, simples = false) {
  if (!barra?.curtir) return;
  if (simples) { barra.curtir.pular(); await barra.curtir.curtir(); return; }
  await coracaoNaFoto(m, () => barra.curtir.curtir());
}
