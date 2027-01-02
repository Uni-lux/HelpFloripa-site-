// =====================================================
// Entregas e corridas: partes usadas pelas duas telas (quem pede e quem leva).
// =====================================================
import { casca, abrirPorCima } from "./quadro-rede.js?v=7";
import { svgIcone } from "./mapa-vivo.js?v=9";
import { VEICULOS, formatarPlaca, textoStatus, expirada, reais, acertarRelogio } from "./corridas-base.js?v=2";
import { garantirConversa as criarConversa } from "./conversa-acesso.js?v=8";
import { chamarFuncao } from "./funcoes.js?v=9";

export function h(tag, cls, texto) { const e = document.createElement(tag); if (cls) e.className = cls; if (texto != null) e.textContent = texto; return e; }
export function ic(nome, cls = "i") {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("class", cls); s.setAttribute("aria-hidden", "true");
  const u = document.createElementNS("http://www.w3.org/2000/svg", "use"); u.setAttribute("href", "#i-" + nome); s.appendChild(u);
  return s;
}
// Ícones que o desenho do site ainda não tem.
const EXTRAS = {
  telefone: '<path d="M6.6 3.5h2.6l1.4 4-2 1.3a12 12 0 006.6 6.6l1.3-2 4 1.4v2.6a2 2 0 01-2.2 2A17 17 0 014.6 5.7a2 2 0 012-2.2z"/>',
  mira: '<circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="1.6"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3"/>',
  navegar: '<path d="M20.5 3.5L3.5 10.6l7.3 2.6 2.6 7.3z"/>',
  escudo: '<path d="M12 3l7 3v5.5c0 4.3-2.9 7.9-7 9.5-4.1-1.6-7-5.2-7-9.5V6z"/><path d="M9 12l2 2 4-4"/>'
};
export function icExtra(nome) { const s = document.createElement("span"); s.innerHTML = `<svg class="mv-svg" viewBox="0 0 24 24" aria-hidden="true">${EXTRAS[nome] || ""}</svg>`; return s.firstChild; }
export function veicIcone(v) { const s = document.createElement("span"); s.innerHTML = svgIcone(v || "pacote"); return s.firstChild; }
// Sem internet a busca do Firestore não dá erro: vem VAZIA, da cópia do aparelho. Vazio assim não é "não tem".
export const semResposta = (s) => !s || (s.docs.length === 0 && s.metadata.fromCache);
export function vazioRede(texto, denovo) {
  const v = h("div", "ent-vazio sem-rede"); v.appendChild(h("p", null, texto));
  if (denovo) v.appendChild(botao("Tentar de novo", "ent-btn sec", denovo));
  return v;
}
export function botao(texto, cls = "ent-btn", aoClicar) {
  const b = h("button", cls, texto); b.type = "button";
  if (aoClicar) b.addEventListener("click", aoClicar);
  return b;
}
// Linha de ajuste, como no resto do site: nome curto à esquerda, o que está escolhido à direita. Sem explicação embaixo.
export function linha(nome, valor, aoTocar, { icone, perigo, id, sub } = {}) {
  const b = h("button", "ent-linha" + (perigo ? " perigo" : "")); b.type = "button"; if (id) b.id = id;
  if (icone) b.appendChild(typeof icone === "string" ? ic(icone) : icone);
  const t = h("span", "nm"); t.appendChild(h("b", null, nome)); if (sub) t.appendChild(h("small", null, sub));
  b.appendChild(t);
  if (valor) b.appendChild(h("span", "val", valor));
  if (aoTocar) { if (!perigo) { const s = h("i", "seta"); s.setAttribute("aria-hidden", "true"); b.appendChild(s); } b.addEventListener("click", aoTocar); } else b.disabled = true;
  return b;
}
export function grupo(...linhas) { const g = h("div", "ent-linhas"); g.append(...linhas.filter(Boolean)); return g; }
// De onde → para onde, em duas linhas.
export function trajeto(o, d, comSub = false) {
  const t = h("div", "ent-traj");
  for (const [p, c] of [[o, ""], [d, "b"]]) { t.append(h("i", c), h("span", null, [p?.nome, comSub && p?.sub].filter(Boolean).join(" · "))); }
  return t;
}
export const PAGA = { pix: "Pix", dinheiro: "Dinheiro", cartao: "Cartão", presente: "Presente" };
// Barra das etapas (o nome da etapa já é o título da tela; aqui só o andamento).
export function barraEtapas(nomes, agora) {
  const b = h("div", "ent-passos"); b.setAttribute("role", "img"); b.setAttribute("aria-label", `Etapa ${agora + 1} de ${nomes.length}: ${nomes[agora] || ""}`);
  nomes.forEach((n, i) => b.appendChild(h("i", i < agora ? "feito" : i === agora ? "agora" : "")));
  return b;
}
export const ms = (t) => (t?.toMillis ? t.toMillis() : typeof t === "number" ? t : 0);
export const hora = (t) => { const d = ms(t); return d ? new Date(d).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : ""; };
export const dataCurta = (t) => {
  const d = ms(t); if (!d) return "";
  const x = new Date(d), hoje = new Date();
  const mesmoDia = x.toDateString() === hoje.toDateString();
  return mesmoDia ? `Hoje, ${hora(t)}` : x.toLocaleDateString("pt-BR", { day: "2-digit", month: "short" }) + `, ${hora(t)}`;
};
// "Moto · Honda CG preta · ABC-1D23"
export function textoVeiculo(e) {
  if (!e) return "";
  const nome = VEICULOS[e.veiculo]?.nome || "Veículo";
  return [e.modelo ? `${e.modelo}${e.cor ? " " + e.cor.toLowerCase() : ""}` : nome, e.placa ? formatarPlaca(e.placa) : ""].filter(Boolean).join(" · ");
}
export function avatar(alvo, foto, nome) {
  alvo.replaceChildren();
  const ok = /^(https:\/\/(firebasestorage\.googleapis\.com|lh3\.googleusercontent\.com)\/|data:image\/(jpeg|png|webp);base64,)/.test(String(foto || ""));
  if (ok) { const i = document.createElement("img"); i.src = foto; i.alt = ""; i.onerror = () => { alvo.textContent = iniciais(nome); }; alvo.appendChild(i); }
  else alvo.textContent = iniciais(nome);
}
export function iniciais(nome) {
  const p = String(nome || "?").trim().split(/\s+/).filter(Boolean);
  return ((p[0]?.[0] || "?") + (p.length > 1 ? p[p.length - 1][0] : "")).toUpperCase();
}
// Beep curto e vibração (pedido novo, motorista chegou...). Só depois de um toque na página.
let ctxSom = null;
export function avisarSom(tipo = "novo") {
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; // vibrar e tocar só depois de um toque
  try { navigator.vibrate?.(tipo === "novo" ? [120, 60, 120] : [200]); } catch {}
  try {
    ctxSom = ctxSom || new (window.AudioContext || window.webkitAudioContext)();
    const t = ctxSom.currentTime;
    (tipo === "novo" ? [[784, 0], [1046, .12], [1318, .24]] : [[880, 0], [660, .16]]).forEach(([f, a]) => {
      const o = ctxSom.createOscillator(), g = ctxSom.createGain();
      o.frequency.value = f; o.type = "sine";
      g.gain.setValueAtTime(0, t + a); g.gain.linearRampToValueAtTime(.18, t + a + .02); g.gain.exponentialRampToValueAtTime(.001, t + a + .22);
      o.connect(g).connect(ctxSom.destination); o.start(t + a); o.stop(t + a + .25);
    });
  } catch {}
}
// GPS uma vez (com limite de tempo).
export function lerGps(ms = 9000) {
  return new Promise((ok) => {
    if (!navigator.geolocation) { ok(null); return; }
    const fim = setTimeout(() => ok(null), ms + 500);
    navigator.geolocation.getCurrentPosition((p) => { clearTimeout(fim); ok({ lat: p.coords.latitude, lng: p.coords.longitude, precisao: p.coords.accuracy }); },
      () => { clearTimeout(fim); ok(null); }, { enableHighAccuracy: true, timeout: ms, maximumAge: 30000 });
  });
}
// Conversa entre duas pessoas (cria se ainda não existe), como o Mensagens faz.
// servico: id da corrida (texto) ou {tipo: sos|pet|achado|corrida, id} — conversa de serviço vai direto (regras conferem).
// soAbrir: só abre o chat; a solicitação sai com a 1ª mensagem (conversa-acesso.js).
export async function garantirConversa(fb, meu, outro, servico = "", soAbrir = false) {
  const sv = typeof servico === "string" ? (servico ? { tipo: "corrida", id: servico } : null) : servico;
  return (await criarConversa(fb, meu, outro, { soAbrir, ...(sv ? { servico: sv } : {}) })).id; // vira solicitação se a pessoa escolheu assim (conversa-acesso.js)
}
// Ir a outra página do site saindo da rede (entregas é tela cheia, fora dos quadros).
// Na rede: a conversa vai para a aba Mensagens e as páginas abrem por cima; sem isto a rede inteira recarregava.
export function irPara(url) { if (abrirPorCima(url)) return; if (casca()) { location.href = url; return; } try { (window.top || window).location.href = url; } catch { location.href = url; } }
// Folha em tela cheia (busca de endereço, histórico...). Esc e o "voltar" do celular fecham (voltar.js trata [data-fechar]).
export function abrirTela(titulo, { busca = false, placeholder = "" } = {}) {
  document.querySelector(".ent-folha")?.remove();
  const f = h("div", "ent-folha"); f.setAttribute("role", "dialog"); f.setAttribute("aria-modal", "true"); f.setAttribute("aria-label", titulo);
  const topo = h("div", "ent-folha-topo");
  const x = h("button", "ent-redondo"); x.type = "button"; x.dataset.fechar = ""; x.setAttribute("aria-label", "Fechar"); x.appendChild(ic("voltar"));
  topo.appendChild(x);
  let campo = null;
  if (busca) { campo = h("input"); campo.type = "search"; campo.placeholder = placeholder; campo.setAttribute("aria-label", titulo); campo.autocomplete = "off"; campo.enterKeyHint = "search"; topo.appendChild(campo); }
  else topo.appendChild(h("h2", null, titulo));
  const corpo = h("div", "ent-folha-corpo");
  f.append(topo, corpo);
  document.body.appendChild(f);
  let fechada = false, mexeu = false, perguntando = false;
  const fechar = () => { if (fechada) return; fechada = true; f.remove(); f.dispatchEvent(new Event("fechada")); };
  // 17/11/2026: tela com campos que a pessoa mexeu pergunta antes de sair (X, Esc ou o voltar do celular).
  // Quem salvou chama fechar() direto e não é perguntado.
  corpo.addEventListener("input", (e) => { if (e.target.matches?.("input:not([type=search]),textarea")) mexeu = true; });
  corpo.addEventListener("change", (e) => { if (e.target.matches?.("input[type=file],input[type=checkbox]")) mexeu = true; });
  const tentar = async () => {
    if (fechada || perguntando) return;
    if (mexeu && !f.dataset.semPerguntar) {
      perguntando = true;
      let ok = true;
      try { const { confirmarHF } = await import("./confirmar.js?v=33"); ok = await confirmarHF({ titulo: "Sair sem salvar?", texto: "O que você escreveu nesta tela não será guardado.", ok: "Sair sem salvar", cancelar: "Continuar", icone: "alerta" }); } catch {}
      perguntando = false;
      if (!ok) return;
    }
    fechar();
  };
  x.addEventListener("click", tentar);
  f.addEventListener("keydown", (e) => { if (e.key === "Escape" && !document.querySelector(".hf-confirma-fundo")) tentar(); });
  // voltar.js fecha a camada de cima clicando no [data-fechar]; aqui o clique já remove.
  f.fechar = fechar;
  f.marcarMexido = () => { mexeu = true; };
  setTimeout(() => (campo || x).focus({ preventScroll: true }), 50);
  return { folha: f, corpo, campo, fechar };
}

// ---------- endereço exato só para quem faz parte (13/11/2026) ----------
// Enquanto a corrida procura alguém, todos os entregadores ativos perto a veem: no documento vai só a REGIÃO
// (ponto arredondado em 2 casas, uns 500 m, e o bairro). O endereço exato vai em corridas/{id}/privado/rota, que só
// quem pediu, quem recebe, quem paga (presente) e quem aceitou leem (as regras conferem).
const r2 = (v) => Math.round(Number(v) * 100) / 100;
export function aproximar(p) {
  const partes = String(p?.sub || "").split("·").map((s) => s.trim()).filter(Boolean);
  return { lat: r2(p.lat), lng: r2(p.lng), nome: partes[0] ? `Região de ${partes[0]}`.slice(0, 120) : "Região aproximada", sub: partes.slice(1).join(" · ").slice(0, 160) };
}
export const pontoExato = (p) => ({ lat: p.lat, lng: p.lng, nome: String(p.nome || "").slice(0, 120), sub: String(p.sub || "").slice(0, 160) });
export async function lerEnderecos(fb, id, tentativas = 4) {
  for (let i = 1; ; i++) {
    try { const s = await fb.getDoc(fb.doc(fb.db, "corridas", id, "privado", "rota")); return s.exists() ? s.data() : null; }
    catch { if (i >= tentativas) return null; await new Promise((ok) => setTimeout(ok, i * 2500)); } // sem conexão bem na hora: quem leva ficava só com a região
  }
}
// onSnapshot que volta sozinho: depois de um erro o Firestore encerra o ouvinte de vez, e o pedido parava de atualizar.
export function ouvirSempre(fb, alvo, aoMudar, aoErro = () => {}) {
  let parar = null, t = 0, fim = false, erros = 0;
  const ligar = () => { parar = fb.onSnapshot(alvo, (s) => { if (!s.metadata.fromCache) erros = 0; aoMudar(s); }, (e) => { if (fim) return; aoErro(e); t = setTimeout(ligar, Math.min(60000, 3000 * 2 ** erros++)); }); };
  ligar();
  return () => { fim = true; clearTimeout(t); parar?.(); };
}
export const comEnderecos = (c, r) => (c && r?.origem && r?.destino ? { ...c, origem: { ...r.origem }, destino: { ...r.destino }, _exato: true } : c);

// ---------- pedidos pelo servidor (25/11/2026) ----------
// Criar, mudar oferta, aceitar, avançar etapa (PIN), cancelar e avaliar passam pela Cloud Function "corrida"
// (functions/corridas.js confere tudo). Só a posição ao vivo de quem leva é gravada direto no pedido.
// Acerta o relógio pela hora do próprio servidor da página (só entra se o aparelho estiver mais de 1 min errado).
export async function conferirRelogio() {
  try {
    const a = Date.now(), r = await fetch(new URL("app-versoes.json?hora=" + a, location.href), { method: "HEAD", cache: "no-store" });
    const d = Date.parse(r.headers.get("date") || ""); if (!d) return;
    acertarRelogio(d + (Number(r.headers.get("age")) || 0) * 1000 - (a + Date.now()) / 2);
  } catch {}
}
export const semServidor = (e) => ["internal", "unavailable", "deadline-exceeded", "unknown"].includes(e?.code) && !e?.details?.hf; // pode ter dado certo lá e só a resposta se perdeu
export const acaoCorrida = (acao, dados = {}) => chamarFuncao("corrida", acao, dados);

// Um pedido no histórico (quem pede e quem leva).
export function itemPedido(c, aoTocar, extra = "") {
  const b = h(aoTocar ? "button" : "div", "ent-ped"); if (aoTocar) { b.type = "button"; b.addEventListener("click", aoTocar); }
  const tx = h("span", "nm");
  tx.append(h("b", null, c.pacote?.oque || (c.servico === "corrida" ? "Corrida" : "Entrega")),
    h("small", null, [dataCurta(c.criadoEm), extra].filter(Boolean).join(" · ")),
    h("small", null, `${(c.origem?.nome || "").replace(/^Região de /, "")} → ${(c.destino?.nome || "").replace(/^Região de /, "")}`));
  const v = h("span", "vl"); v.append(h("b", null, reais(c.valor)), h("small", c.status === "concluida" || c.status === "cancelada" || expirada(c) ? null : "vivo", textoStatus(c)));
  b.append(veicIcone(c.veiculo || "pacote"), tx, v);
  return b;
}
