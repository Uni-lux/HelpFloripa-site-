// Segurar uma publicação da grade = prévia grande dela, com Abrir, Salvar, Compartilhar e Copiar link (Perfil e Explorar).
// Saiu do usuarios-app.js em 27/12/2026: um desenho só para as duas telas.
import { el, icone, pintarAvatar, tempoRelativo, paraData, toast, idsSalvos, alternarSalvo, protegerSe } from "./rede.js?v=273";
import { corpoDaPublicacao } from "./corpo-post.js?v=17";

export function segurarTile(tile, fn) {
  tile._hfSegurar = fn; // tela do app
  let tempo = null, x0 = 0, y0 = 0;
  const parar = () => { clearTimeout(tempo); tempo = null; tile.classList.remove("segurando"); };
  tile.addEventListener("pointerdown", (e) => {
    if (e.button || e.target.closest(".sv-marca")) return;
    x0 = e.clientX; y0 = e.clientY; tile.classList.add("segurando");
    tempo = setTimeout(() => { tempo = null; tile.classList.remove("segurando"); tile._segurou = true; setTimeout(() => { tile._segurou = false; }, 700); navigator.vibrate?.(12); fn(); }, 430);
  });
  tile.addEventListener("pointermove", (e) => { if (tempo && Math.hypot(e.clientX - x0, e.clientY - y0) > 10) parar(); });
  ["pointerup", "pointercancel", "pointerleave"].forEach((t) => tile.addEventListener(t, () => { if (tempo) parar(); }));
  tile.addEventListener("contextmenu", (e) => e.preventDefault());
  tile.addEventListener("click", (e) => { if (tile._segurou) { tile._segurou = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
}
export const linkPub = (id) => `${location.origin}${location.pathname.replace(/[^/]*$/, "")}feed.html?post=${encodeURIComponent(id)}`;
export async function compartilharPub(post, nome) {
  const url = linkPub(post.id);
  try { if (navigator.share) { await navigator.share({ title: `Publicação de ${nome || "Help Floripa"}`, url }); return; } } catch (e) { if (e?.name === "AbortError") return; }
  try { await navigator.clipboard.writeText(url); toast("Link da publicação copiado"); } catch { toast("Não foi possível copiar."); }
}
export function quemPublicou(post, autor) {
  return post._marcacao || !autor ? { uid: post.autorId, nome: post.nome, foto: post.fotoPerfil } : { uid: autor.uid || post.autorId, nome: autor.nome || post.nome, foto: autor.fotoPerfil || post.fotoPerfil };
}
// Conteúdo da publicação (mídia, texto ou modelo de enquete/caixa) para a prévia.
export function abrirPreviaPub(post, { autor, abrir }) {
  document.querySelector(".pp-previa")?.remove();
  const q = quemPublicou(post, autor);
  const tela = el("div", "pp-previa"); tela.setAttribute("role", "dialog"); tela.setAttribute("aria-modal", "true"); tela.setAttribute("aria-label", "Prévia da publicação");
  const cartao = el("div", "ppv-cartao");
  const cab = el("div", "ppv-cab");
  const av = el("div", "avatar"); pintarAvatar(av, q.foto, q.nome);
  const tx = el("div", "ppv-quem"); tx.append(el("strong", null, q.nome || "Usuário"), el("small", null, tempoRelativo(paraData(post.criadoEm))));
  const bX = el("button", "ppv-x"); bX.type = "button"; bX.dataset.fechar = ""; bX.setAttribute("aria-label", "Fechar"); bX.appendChild(icone("fechar", "i s"));
  cab.append(av, tx, bX);
  // O mesmo desenho da publicação (corpo-post.js), sem a barra; o vídeo toca sozinho, sem som.
  const corpoP = el("div", "post-card ppv-corpo");
  corpoDaPublicacao(corpoP, post, { observar: { observe: (v) => { v.preload = "auto"; v.play().catch(() => {}); } } });
  protegerSe(q.uid, cartao, () => [corpoP._midia, corpoP._video, corpoP._casada?.querySelector("img")?.parentElement].filter(Boolean));
  cartao.append(cab, corpoP);
  const fechar = () => { tela.classList.add("saindo"); document.removeEventListener("keydown", tecla, true); setTimeout(() => tela.remove(), 180); };
  const tecla = (e) => { if (e.key === "Escape") { e.stopImmediatePropagation(); fechar(); } };
  const salvo = () => idsSalvos().includes(post.id);
  const acoes = el("div", "ppv-acoes");
  const acao = (ic, rot, fn) => { const b = el("button", "ppv-acao"); b.type = "button"; b.append(icone(ic, "i s"), el("span", null, rot)); b.addEventListener("click", fn); acoes.appendChild(b); return b; };
  acao("olho", "Abrir", () => { fechar(); abrir(); });
  const bSalvar = acao("salvo", salvo() ? "Salvo" : "Salvar", async () => { await alternarSalvo(post); bSalvar.lastChild.textContent = salvo() ? "Salvo" : "Salvar"; bSalvar.classList.toggle("on", salvo()); });
  bSalvar.classList.toggle("on", salvo());
  acao("compartilhar", "Compartilhar", () => compartilharPub(post, q.nome));
  acao("link", "Copiar link", async () => { try { await navigator.clipboard.writeText(linkPub(post.id)); toast("Link da publicação copiado"); } catch { toast("Não foi possível copiar."); } });
  tela.append(cartao, acoes);
  bX.addEventListener("click", fechar);
  tela.addEventListener("click", (e) => { if (e.target === tela) fechar(); });
  document.addEventListener("keydown", tecla, true); // antes da folha de trás: Esc fecha só a prévia
  document.body.appendChild(tela);
}
