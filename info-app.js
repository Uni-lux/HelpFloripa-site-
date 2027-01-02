// Páginas institucionais no app do Android (01/01/2027, pedido do dono): Ajuda, Segurança, Sobre, Termos, Privacidade, Contato, Diretrizes, Como ordenamos,
// Para clientes, Para profissionais e Parcerias. O app desenha a própria página com as peças dele (tela-nativa.js). Vem antes do firebase.js na página: o
// texto não espera por ele. Escrever (busca da Ajuda, formulário de Parcerias) é com a página: a tela do app dá licença enquanto o campo está em uso.
import { ligarTelaNativa } from "./tela-nativa.js?v=25";

const CAMPO = "input:not([type=checkbox]):not([type=hidden]), textarea, select";
const escrevendo = () => !!document.activeElement?.matches?.(CAMPO);
// Blocos pequenos: só o que mudou vai de novo para o app.
const abrir = (x) => (x.matches(".doc, .doc-texto, #faqLista, .faq-grupo, .faq") ? [...x.children].flatMap(abrir) : [x]);
const t = ligarTelaNativa({
  nome: location.pathname.split("/").pop().replace(/\.html$/, ""), segue: true, topo: () => document.querySelector("header.leitura-topo"), pronta: () => !escrevendo(),
  blocos: () => [...document.querySelector("main").children].flatMap(abrir).filter((x) => !x.hidden && x.localName !== "script")
});
window.__hfTelaPronta = true;
if (t) {
  // (endereço estranho, como #%, não trava) Link para um ponto da página (#unilux, #p-..., índice dos Termos): o app vai junto. Sem ponto, começa do alto.
  const irAoPonto = () => { let id = location.hash.slice(1); try { id = decodeURIComponent(id); } catch {} const d = id && document.getElementById(id); if (d) d.scrollIntoView({ behavior: "instant", block: d.localName === "details" ? "center" : "start" }); t.ir(scrollY); };
  document.addEventListener("click", (e) => { if (e.target.closest?.('a[href^="#"]')) setTimeout(irAoPonto, 60); });
  addEventListener("hashchange", () => setTimeout(irAoPonto, 60));
  irAoPonto(); if (location.hash) addEventListener("load", irAoPonto, { once: true });
  for (const c of document.querySelectorAll(CAMPO)) {
    c.style.cursor = "pointer"; c._hfGesto = true; // o teclado só sobe com um toque de verdade na página
    c.addEventListener("click", () => { if (document.activeElement !== c) c.focus(); });
    c.addEventListener("focus", () => t.mudou(0)); c.addEventListener("blur", () => setTimeout(() => t.mudou(0), 60));
    c.form?.addEventListener("submit", () => document.activeElement?.blur?.());
  }
}
