// =====================================================
// Planos dos perfis profissionais: Plus, Pro e Premium (não existe plano Grátis).
// - Primeira assinatura: a pessoa paga o período e ganha mais 30 dias grátis (DIAS_BONUS), em qualquer plano; o dono do
//   site soma os dias ao confirmar o Pix. Testes grátis antigos (planos/{uid} com teste: true) continuam valendo até o fim.
// - Pagamento por Pix (manual): a pessoa escolhe o plano e o período, o pedido fica em planos_pedidos/{id}
//   e aparece o Pix (copia e cola + QR Code). O dono do site confere o pagamento no painel e ativa: planos/{uid}
//   { plano: "plus" | "pro" | "premium", ate } — vale para todos os negócios da conta e vence sozinho na data.
// - Quem não consegue pagar agora (baixa renda) pede uma condição especial; parceria ou negociação (valor, prazo,
//   troca) é aberta a qualquer pessoa — a gente aceita negociar:
//   planos_negociacoes/{uid} (uma por pessoa); só os donos do site leem e negociam.
// - Preços, benefícios e a chave Pix ficam aqui em cima (mudar o ?v= de quem importa ao editar).
// Sem dependência do rede.js.
// =====================================================

// Preços, nível, selo e leitura do plano ficam no planos-base.js (as páginas que só mostram o selo não baixam este arquivo).
import { PIX, PAGAMENTO, PLANOS, ORDEM_PLANOS, PRECO_MIN, PERIODOS, descontoDe, valorPeriodo, DIAS_TESTE, DIAS_BONUS, BENEFICIOS, DESTAQUES_PLANO, nivelPlano, ehPago, ehPro, nomePlano, emTeste, diasRestantes, textoFalta, reais, creditoDias, lerPlano, esquecerPlano, seloPlano, seloPro, emTolerancia, fimComTolerancia, NOMES_PERFIL, TIPOS_PERFIL, LIMITES_GRATIS, BAIXA_RENDA, precoBaixaRenda } from "./planos-base.js?v=18";
export { PIX, PAGAMENTO, PLANOS, ORDEM_PLANOS, PRECO_MIN, PERIODOS, descontoDe, valorPeriodo, DIAS_TESTE, DIAS_BONUS, BENEFICIOS, nivelPlano, ehPago, ehPro, nomePlano, emTeste, diasRestantes, textoFalta, reais, creditoDias, lerPlano, esquecerPlano, seloPlano, seloPro, emTolerancia, fimComTolerancia, negocioPausado, NOMES_PERFIL, TIPOS_PERFIL, perfisDoPlano, mostraSelo } from "./planos-base.js?v=18";
import { codigoPix as codigoPixBase } from "./pix.js?v=3";
import { chamarFuncao } from "./funcoes.js?v=9";
// Pedidos e negociações passam pelo servidor (função "planos"): o preço e as datas são conferidos lá.
const acaoPlanos = (acao, dados) => chamarFuncao("planos", acao, dados);
const ms = (t) => t?.toMillis?.() ?? (t?.seconds ? t.seconds * 1000 : typeof t === "number" ? t : 0);
const DIA = 864e5;

// ---------- Pix "copia e cola" (BR Code do Banco Central, EMV com CRC16): pix.js, com a chave do Help Floripa ----------
export const codigoPix = ({ chave = PIX.chave, nome = PIX.nome, cidade = PIX.cidade, valor, txid = "***" } = {}) => codigoPixBase({ chave, nome, cidade, valor, txid });
// QR Code desenhado em SVG (gerador MIT carregado só aqui).
async function qrSvg(texto) {
  const { default: qrcode } = await import("./qrcode-gerador.js?v=1");
  const q = qrcode(0, "M"); q.addData(texto); q.make();
  const n = q.getModuleCount(), m = 4, t = n + m * 2;
  let d = "";
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + m} ${y + m}h1v1h-1z`;
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg"); svg.setAttribute("viewBox", `0 0 ${t} ${t}`); svg.setAttribute("class", "pl-qr"); svg.setAttribute("role", "img"); svg.setAttribute("aria-label", "QR Code do Pix");
  const fundo = document.createElementNS(ns, "rect"); fundo.setAttribute("width", t); fundo.setAttribute("height", t); fundo.setAttribute("fill", "#fff");
  const p = document.createElementNS(ns, "path"); p.setAttribute("d", d); p.setAttribute("fill", "#0f1b22");
  svg.append(fundo, p);
  return svg;
}

// ---------- pagamento automático (Mercado Pago, pelas Cloud Functions) ----------
// pagarPlano({ pedidoId, metodo: "pix" | "cartao", cartao? }) → { status, qr?, expira?, motivo?, conferir? }.
// Quem cuida para um pedido não ser cobrado duas vezes é o servidor (functions/pagamentos.js, pagar).
let funcoes = null;
async function chamarPagamento(dados) {
  funcoes ||= import("https://www.gstatic.com/firebasejs/10.12.2/firebase-functions.js").then((m) => {
    const f = m.getFunctions(window.firebaseApp, PAGAMENTO.regiao);
    if (window.__hfFuncoesEmulador) m.connectFunctionsEmulator(f, "127.0.0.1", window.__hfFuncoesEmulador); // só nos testes
    return { m, f };
  });
  const { m, f } = await funcoes;
  return (await m.httpsCallable(f, "pagarPlano", { timeout: 70000 })(dados)).data;
}
// Formulário de cartão do próprio Mercado Pago (o número do cartão vai direto para eles; o site só recebe um token).
let sdkMp = null;
function carregarSdkMp() {
  sdkMp ||= new Promise((ok, falha) => {
    if (window.MercadoPago) { ok(window.MercadoPago); return; }
    const sc = document.createElement("script"); sc.src = "https://sdk.mercadopago.com/js/v2"; sc.async = true;
    const t = setTimeout(() => falha(new Error("tempo")), 20000);
    sc.onload = () => { clearTimeout(t); window.MercadoPago ? ok(window.MercadoPago) : falha(new Error("sem SDK")); };
    sc.onerror = () => { clearTimeout(t); falha(new Error("SDK bloqueado")); };
    document.head.appendChild(sc);
  }).catch((e) => { sdkMp = null; throw e; });
  return sdkMp;
}
async function ouvirPedido(fb, id, aoMudar) {
  const { onSnapshot } = await import("https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js");
  return onSnapshot(fb.doc(fb.db, "planos_pedidos", id), (s) => s.exists() && aoMudar(s.data()), () => {});
}
const horaData = (t) => new Date(t).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

// ---------- tela dos planos (gaveta) ----------
const CSS = `
.pl-fundo { position: fixed; inset: 0; z-index: 5600; display: flex; align-items: flex-end; justify-content: center; background: rgba(0, 0, 0, .6); --l: var(--line, #22313a); --m: var(--muted, #8fa0ab); --a: var(--accent, #00adee); --p: var(--panel, #10181d); --p2: var(--panel-2, #162128); --v: #16a34a; }
:root[data-theme="dark"] .pl-fundo { --v: #2fbf71; }
.pl-caixa { width: min(560px, 100%); height: 94vh; overflow-y: auto; overscroll-behavior: contain; background: var(--p); color: var(--text, #eef3f5); border-radius: 20px 20px 0 0; padding: 0 16px; box-sizing: border-box; display: flex; flex-direction: column; }
.pl-corpo { flex: 1; display: flex; flex-direction: column; }
@media (min-width: 700px) { .pl-fundo { align-items: center; } .pl-caixa { border-radius: 20px; height: auto; max-height: 92vh; } }
.pl-topo { position: sticky; top: 0; z-index: 2; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 10px 0; background: var(--p); }
.pl-topo strong { font-size: 18px; font-weight: 750; }
.pl-x { width: 44px; height: 44px; margin-right: -10px; border: 0; border-radius: 50%; background: none; color: inherit; font-size: 26px; cursor: pointer; }
.pl-sec, .pl-passo h4 { margin: 22px 2px 8px; font-size: 13px; font-weight: 700; color: var(--m); }
/* opções em linhas: bolinha, nome e detalhe, preço */
.pl-lista { border: 1px solid color-mix(in srgb, var(--l) 70%, transparent); border-radius: 16px; overflow: hidden; background: var(--p2); }
.pl-op { display: grid; grid-template-columns: 20px minmax(0, 1fr) auto; align-items: center; gap: 2px 12px; width: 100%; min-height: 58px; padding: 10px 14px; border: 0; border-radius: 0; background: none; color: inherit; font: inherit; text-align: left; cursor: pointer; }
.pl-op + .pl-op { box-shadow: inset 0 1px 0 color-mix(in srgb, var(--l) 60%, transparent); }
.pl-bola { width: 20px; height: 20px; box-sizing: border-box; border-radius: 50%; border: 2px solid var(--m); }
.pl-op.on .pl-bola { border: 6px solid var(--a); }
.pl-op-tx { display: grid; gap: 2px; min-width: 0; }
.pl-op b { font-size: 15.5px; font-weight: 700; }
.pl-op em { margin-left: 8px; font-style: normal; font-size: 12.5px; font-weight: 650; color: var(--v); }
.pl-op small { font-size: 12.5px; line-height: 1.35; color: var(--m); }
.pl-op-pr { display: grid; justify-items: end; line-height: 1.3; }
.pl-op-pr strong { font-size: 15.5px; font-weight: 750; white-space: nowrap; } .pl-op-pr s { font-size: 12.5px; color: var(--m); }
.pl-libera { grid-column: 2 / -1; list-style: none; margin: 6px 0 4px; padding: 0; display: none; gap: 5px; font-size: 13.5px; line-height: 1.35; }
.pl-op.on .pl-libera { display: grid; }
.pl-libera li { display: flex; gap: 8px; } .pl-libera li::before { content: "✓"; flex: none; color: var(--v); font-weight: 800; }
.pl-bonus { margin: 4px 2px 0; color: var(--v); font-size: 14px; font-weight: 650; }
/* comparar: fechado, a tabela fica dentro */
.pl-comparar { margin-top: 10px; } .pl-comparar > summary { display: flex; align-items: center; justify-content: space-between; min-height: 48px; padding: 0 2px; list-style: none; font-size: 14.5px; font-weight: 650; cursor: pointer; }
.pl-comparar > summary::-webkit-details-marker { display: none; }
.pl-comparar > summary::after { content: ""; width: 7px; height: 7px; margin: -4px 4px 0 0; border: solid var(--m); border-width: 0 1.8px 1.8px 0; transform: rotate(45deg); } .pl-comparar[open] > summary::after { transform: rotate(225deg); }
.pl-lin { display: grid; grid-template-columns: minmax(0, 1fr) repeat(4, 50px); align-items: center; gap: 3px; padding: 9px 0; font-size: 13px; }
.pl-lin + .pl-lin { border-top: 1px solid color-mix(in srgb, var(--l) 60%, transparent); }
.pl-lin.cab { font-size: 11px; font-weight: 700; color: var(--m); }
.pl-lin span:nth-child(n+2) { text-align: center; } .pl-lin > span:first-child { overflow-wrap: anywhere; }
.pl-tabela .sel { font-weight: 800; color: var(--text, #eef3f5); } .pl-tabela .pl-lin span:nth-child(n+2):not(.sel) { color: var(--m); }
.pl-tabela .pl-txt { font-size: 12px; line-height: 1.2; } .pl-tabela .pl-sim.sel { color: var(--v); }
.pl-validade { margin: 14px 2px 0; display: grid; gap: 2px; font-size: 13.5px; line-height: 1.45; color: var(--m); } .pl-validade b { color: var(--text, #eef3f5); font-size: 15px; font-weight: 650; }
.pl-economia, .pl-credito { margin: 8px 2px 0; font-size: 13.5px; line-height: 1.45; color: var(--v); } .pl-credito { color: var(--m); }
.pl-nota { margin: 10px 2px 0; font-size: 13px; line-height: 1.45; color: var(--m); } .pl-nota a { color: var(--a); font-weight: 650; }
.pl-btn { display: flex; align-items: center; justify-content: center; gap: 8px; width: 100%; box-sizing: border-box; min-height: 50px; margin-top: 12px; border: 0; border-radius: 14px; background: var(--a); color: var(--accent-ink, #fff); font: inherit; font-size: 15.5px; font-weight: 750; text-decoration: none; cursor: pointer; }
.pl-btn.sec { background: none; border: 1px solid var(--l); color: inherit; } .pl-btn:disabled { opacity: .6; cursor: default; }
/* a ação principal fica sempre à vista, embaixo */
.pl-pe { position: sticky; bottom: 0; z-index: 2; margin: auto -16px 0; padding: 10px 16px calc(14px + var(--sab, env(safe-area-inset-bottom, 0px))); background: var(--p); border-top: 1px solid color-mix(in srgb, var(--l) 60%, transparent); }
.pl-pe .pl-btn { margin: 0; } .pl-antes-pe { height: 20px; flex: none; }
.pl-status { padding: 6px 2px 4px; } .pl-status .lin { display: flex; align-items: center; gap: 12px; } .pl-status .lin > div { flex: 1; min-width: 0; }
.pl-status b { display: block; font-size: 15.5px; } .pl-status small { color: var(--m); font-size: 13px; } .pl-status .dias { flex: none; font-size: 13.5px; font-weight: 650; color: var(--v); }
.pl-status.perto .dias, .pl-status.perto b { color: #d97706; } .pl-status.vencido b { color: var(--danger, #ef4444); }
/* outras condições */
.pl-atalho { grid-template-columns: minmax(0, 1fr) auto; } .pl-atalho .pl-bola { display: none; } .pl-atalho::after { content: "›"; color: var(--m); font-size: 22px; line-height: 1; }
.pl-volta { align-self: flex-start; min-height: 44px; padding: 0 2px; border: 0; background: none; color: var(--a); font: inherit; font-size: 14.5px; font-weight: 650; cursor: pointer; }
.pl-form { flex: 1; display: flex; flex-direction: column; } .pl-form h3 { margin: 0 2px 12px; font-size: 19px; font-weight: 750; } .pl-form > p { margin: 10px 2px 0; font-size: 13px; line-height: 1.45; color: var(--m); }
.pl-passo[hidden] { display: none; } .pl-passo-sub { display: block; margin: -4px 2px 8px; font-size: 13px; line-height: 1.45; color: var(--m); }
.pl-form label:not(.pl-decl) { display: grid; gap: 6px; margin-top: 12px; font-size: 13.5px; font-weight: 650; } .pl-form label[hidden] { display: none; } .pl-form label small { font-weight: 500; color: var(--m); }
.pl-form input, .pl-form textarea { width: 100%; box-sizing: border-box; padding: 12px 14px; border-radius: 12px; border: 1px solid var(--l); background: var(--p2); color: inherit; font: inherit; font-size: 16px; } .pl-form textarea { min-height: 110px; resize: vertical; }
.pl-doc.extra { display: none; } .pl-docs.todos .pl-doc.extra { display: grid; } .pl-doc small { display: none; } .pl-doc.on small { display: block; }
.pl-mais-docs { min-height: 44px; padding: 0 2px; border: 0; background: none; color: var(--a); font: inherit; font-size: 14px; font-weight: 650; cursor: pointer; } .pl-mais-docs[hidden] { display: none; }
.pl-decl { display: flex; align-items: flex-start; gap: 10px; margin-top: 14px; font-size: 13.5px; line-height: 1.45; cursor: pointer; } .pl-form .pl-decl input { width: 20px; height: 20px; flex: none; margin: 0; padding: 0; accent-color: var(--a); }
.pl-neg { display: grid; gap: 8px; } .pl-neg > b { font-size: 17px; } .pl-neg .pl-nota { margin: 0; } .pl-neg .st { font-size: 13.5px; font-weight: 650; color: #d97706; } .pl-neg .st.ok { color: var(--v); } .pl-neg .st.nao { color: var(--danger, #ef4444); }
.pl-neg q { font-size: 14px; color: var(--m); white-space: pre-wrap; } .pl-neg .resp { padding: 12px 14px; border-radius: 12px; background: var(--p2); font-size: 14px; line-height: 1.5; white-space: pre-wrap; } .pl-resp-neg { font-size: 13.5px; color: var(--m); } .pl-resp-neg i { display: none; }
/* pagamento */
.pl-pix { display: grid; justify-items: center; gap: 10px; padding: 4px 0 8px; text-align: center; } .pl-pix > small { color: var(--m); font-size: 13px; } .pl-pix b.valor { font-size: 28px; font-weight: 800; }
.pl-qr { width: 200px; height: 200px; border-radius: 12px; }
.pl-codigo { width: 100%; box-sizing: border-box; padding: 10px 12px; border-radius: 12px; background: var(--p2); font: 12px ui-monospace, SFMono-Regular, Menlo, monospace; word-break: break-all; text-align: left; max-height: 62px; overflow: auto; }
.pl-passos { margin: 6px 0 0; padding-left: 20px; text-align: left; font-size: 13.5px; line-height: 1.5; color: var(--m); } .pl-passos li + li { margin-top: 6px; }
.pl-abas { display: grid; grid-template-columns: 1fr 1.6fr; width: 100%; border-bottom: 1px solid var(--l); } .pl-aba { min-height: 46px; border: 0; border-bottom: 2px solid transparent; background: none; color: var(--m); font: inherit; font-size: 14px; font-weight: 700; cursor: pointer; } .pl-aba.on { border-color: var(--a); color: inherit; }
.pl-area { display: grid; justify-items: center; gap: 10px; width: 100%; } .pl-cartao { width: 100%; text-align: left; }
.pl-espera { display: flex; align-items: center; gap: 10px; width: 100%; font-size: 13.5px; font-weight: 650; text-align: left; }
.pl-gira { flex: none; width: 16px; height: 16px; border-radius: 50%; border: 2px solid var(--l); border-top-color: var(--a); animation: pl-gira .8s linear infinite; } @keyframes pl-gira { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) { .pl-gira { animation: none; } }
.pl-erro { color: #d97706; font-weight: 650; } .pl-aprovado p { margin: 0; font-size: 14.5px; line-height: 1.5; }
.pl-ok-ic { width: 56px; height: 56px; border-radius: 50%; display: grid; place-items: center; background: #2fbf71; color: #fff; font-size: 30px; font-weight: 900; }
`;
let cssPronto = false;
function css() { if (cssPronto) return; cssPronto = true; const s = document.createElement("style"); s.textContent = CSS; document.head.appendChild(s); }
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
async function copiar(t, toast) { try { await navigator.clipboard.writeText(t); toast?.("Código Pix copiado. Cole no app do seu banco."); } catch { toast?.("Copie o código manualmente."); } }

// Uma opção numa linha: bolinha · nome (etiqueta) e detalhe · preço. A escolhida mostra mais embaixo (`mais`).
function opcao(classe, { nome, tag = "", sub = "", preco = "", de = "", por = "", mais = null }) {
  const b = el("button", "pl-op " + classe); b.type = "button"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", "false");
  const tx = el("span", "pl-op-tx"), t = el("b", null, nome); if (tag) t.appendChild(el("em", null, tag)); tx.appendChild(t); if (sub) tx.appendChild(el("small", null, sub));
  b.append(el("i", "pl-bola"), tx);
  if (preco || de) { const p = el("span", "pl-op-pr"); if (de) p.appendChild(el("s", null, de)); p.appendChild(el("strong", "total", preco)); if (por) p.appendChild(el("small", "mes", por)); b.appendChild(p); }
  if (mais) b.appendChild(mais);
  return b;
}
const marcar = (b, on) => { b.classList.toggle("on", on); b.setAttribute("aria-checked", String(on)); };
const lista = (classe, rotulo) => { const d = el("div", "pl-lista" + (classe ? " " + classe : "")); d.setAttribute("role", "radiogroup"); d.setAttribute("aria-label", rotulo); return d; };

// Pedido em aberto da pessoa (o último pendente).
export async function pedidoAberto(fb, uid) {
  try {
    const s = await fb.getDocs(fb.query(fb.collection(fb.db, "planos_pedidos"), fb.where("uid", "==", uid), fb.limit(20)));
    return s.docs.map((d) => ({ id: d.id, ...d.data() })).filter((p) => p.status === "pendente").sort((a, b) => ms(b.criadoEm) - ms(a.criadoEm))[0] || null;
  } catch { return null; }
}
// Pedido de condição especial ou parceria da pessoa (planos_negociacoes/{uid}).
export const TIPOS_NEG = { apoio: "Condição especial", parceria: "Parceria ou negociação" };
// Documentos que costumam provar baixa renda (a pessoa escolhe um; "depois" = manda pelo Suporte).
export const DOCS_RENDA = [
  ["cadunico", "Folha resumo do CadÚnico", "Cadastro Único com o seu NIS (app Meu CadÚnico ou no CRAS)"],
  ["bolsa", "Bolsa Família", "Extrato ou tela do app Bolsa Família ou Caixa Tem"],
  ["bpc", "BPC/LOAS", "Carta de concessão ou extrato do benefício no Meu INSS"],
  ["cnis", "Carteira de trabalho ou CNIS", "CTPS Digital ou extrato do Meu INSS com a renda (ou sem vínculo)"],
  ["renda", "Comprovante de renda", "Holerite, extrato ou recibo de até 2 salários mínimos"],
  ["desemprego", "Seguro-desemprego", "Comprovante das parcelas ou do pedido"],
  ["tarifa", "Conta de luz com Tarifa Social", "Conta de energia com o desconto da Tarifa Social"],
  ["mei", "Declaração anual do MEI", "DASN-SIMEI com o faturamento do ano"],
  ["isento", "Isento do Imposto de Renda", "Consulta na Receita mostrando que você não declarou"]
];
// Pedidos antigos podiam escolher "mando depois"; agora o comprovante vai junto, sempre.
export const nomeDocRenda = (k) => DOCS_RENDA.find((d) => d[0] === k)?.[1] || (k === "depois" ? "Ia mandar depois (pedido antigo)" : "");
// Condição especial (baixa renda comprovada): 50% de desconto em qualquer plano, com tudo o que o plano oferece.
export { BAIXA_RENDA, precoBaixaRenda };
export const STATUS_NEG = { novo: "Recebido · em análise", em_conversa: "Em conversa com a equipe", aguardando_pagamento: "Aprovado · falta pagar", aprovado: "Aprovado", recusado: "Não aprovado", cancelado: "Cancelado" };
export async function lerNegociacao(fb, uid) {
  try { const s = await fb.getDoc(fb.doc(fb.db, "planos_negociacoes", uid)); return s.exists() ? { id: s.id, ...s.data() } : null; } catch { return null; }
}
// Telefone com DDD formatado enquanto digita (tira o +55 colado de outro lugar).
export function formatarTelefone(v) {
  const d = String(v || "").replace(/\D/g, "").replace(/^55(?=\d{10,11}$)/, "").slice(0, 11);
  if (!d) return "";
  return d.length <= 2 ? `(${d}` : d.length <= 6 ? `(${d.slice(0, 2)}) ${d.slice(2)}` : d.length <= 10 ? `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}` : `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}
const negAberta = (n) => n && (n.status === "novo" || n.status === "em_conversa");
// Negociação aprovada com valor: o plano só liga depois que a pessoa paga o valor combinado.
export const negPagar = (n) => !!n && n.status === "aguardando_pagamento" && Number(n.valorAcordado) > 0;
// Primeira assinatura: quem nunca pagou um plano paga o período e ganha mais 30 dias grátis (o dono do site soma os
// dias ao confirmar o Pix). Sem leitura possível (regras ainda não publicadas), mostra a oferta: quem decide é o painel.
// Mesma conta do painel e do pagamento automático: já teve pedido pago ou negociação aprovada = não é a primeira (antes,
// um plano encerrado pela equipe voltava a mostrar o bônus que depois não era dado).
export async function primeiraAssinatura(fb, uid) {
  try {
    const [s, pagos, n] = await Promise.all([
      fb.getDoc(fb.doc(fb.db, "planos", uid)),
      fb.getDocs(fb.query(fb.collection(fb.db, "planos_pedidos"), fb.where("uid", "==", uid), fb.where("status", "==", "pago"), fb.limit(1))),
      fb.getDoc(fb.doc(fb.db, "planos_negociacoes", uid)).catch(() => null)
    ]);
    if (s.exists() && (s.data().pedidoId || s.data().negociacaoId)) return false;
    if (!pagos.empty) return false;
    return !(n?.exists?.() && n.data().status === "aprovado");
  } catch { return true; }
}
export const testeDisponivel = primeiraAssinatura; // nome antigo (Meus negócios)
const nMesesTxt = (m) => `${m} ${m === 1 ? "mês" : "meses"}`;
const duracaoTxt = (n) => (n.dias && n.dias % 30 ? `${n.dias} dias` : nMesesTxt(n.meses || Math.round((n.dias || 30) / 30) || 1));
const dataLonga = (t) => new Date(ms(t)).toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" });

// Cartão "Seu plano X · faltam N dias" (barra do tempo que sobra; laranja na última semana).
export function cartaoStatus(plano) {
  css();
  const nv = nivelPlano(plano), d = diasRestantes(plano), k = plano?.plano;
  const venceuHa = Math.floor((Date.now() - ms(plano?.ate)) / DIA);
  if (!nv && !(PLANOS[k] && ms(plano?.ate) && venceuHa <= 30)) return null;
  const c = el("div", "pl-status" + (!nv ? " vencido" : d <= 7 ? " perto" : ""));
  const t = el("div");
  const venceu = nv && emTolerancia(plano), l = el("div", "lin");
  if (venceu) { c.classList.add("perto"); t.append(el("b", null, `Seu plano ${nomePlano(k)} venceu`), el("small", null, `Renove até ${dataLonga(fimComTolerancia(plano))} para não perder nada.`)); }
  else if (nv) t.append(el("b", null, plano.teste ? `Teste grátis do ${nomePlano(k)}` : `Plano ${nomePlano(k)} ativo`), el("small", null, `${plano.teste ? "Termina" : "Vence"} em ${dataLonga(plano.ate)}`));
  else t.append(el("b", null, plano.teste ? `Seu teste grátis do ${nomePlano(k)} terminou` : `Seu plano ${nomePlano(k)} venceu`), el("small", null, `Em ${dataLonga(plano.ate)}. Sem plano, só um perfil fica no ar.`));
  l.appendChild(t); if (nv && !venceu) l.appendChild(el("span", "dias", textoFalta(d)));
  c.appendChild(l);
  return c;
}

// Abre a gaveta dos planos. op = { fb, eu, dados, toast, aoMudar, plano? (já escolhido) }
export async function abrirPlanos(op) {
  css();
  const { fb, eu, toast = () => {} } = op;
  document.querySelector(".pl-fundo")?.remove();
  const fundo = el("div", "pl-fundo"); fundo.setAttribute("role", "dialog"); fundo.setAttribute("aria-modal", "true"); fundo.setAttribute("aria-label", "Planos");
  const cx = el("div", "pl-caixa");
  const topo = el("div", "pl-topo"); const x = el("button", "pl-x", "×"); x.type = "button"; x.dataset.fechar = ""; x.setAttribute("aria-label", "Fechar");
  topo.append(el("strong", null, "Planos para negócios"), x);
  const corpo = el("div", "pl-corpo");
  cx.append(topo, corpo); fundo.appendChild(cx); document.body.appendChild(fundo);
  let pararEscuta = null, brick = null;
  const limparPagamento = () => { try { pararEscuta?.(); } catch {} pararEscuta = null; try { brick?.unmount?.(); } catch {} brick = null; };
  const fechar = () => { limparPagamento(); fundo.remove(); document.removeEventListener("keydown", tecla); };
  const tecla = (e) => { if (e.key === "Escape") fechar(); };
  document.addEventListener("keydown", tecla);
  fundo.addEventListener("click", (e) => { if (e.target === fundo) fechar(); });
  x.addEventListener("click", fechar);
  corpo.appendChild(el("p", "pl-nota", "Carregando..."));
  let [plano, pedido, neg, primeira] = await Promise.all([lerPlano(fb, eu.uid), pedidoAberto(fb, eu.uid), lerNegociacao(fb, eu.uid), primeiraAssinatura(fb, eu.uid)]);
  if (pedido) { mostrarPix(pedido); return; }
  if (op.negociar || (negPagar(neg) && !op.plano)) { mostrarNegociacao(op.negociar || neg.tipo); return; }
  pintarEscolha();

  // Botão da ação principal, sempre à vista embaixo.
  function rodape(b) { const p = el("div", "pl-pe"); p.appendChild(b); return p; }

  // A escolha: planos em linhas (a tocada mostra o que libera), a comparação fechada, o período e o pagamento embaixo (27/12/2026).
  function pintarEscolha() {
    corpo.replaceChildren(); cx.scrollTop = 0;
    const st = cartaoStatus(plano); if (st) corpo.appendChild(st);
    if (primeira) corpo.appendChild(el("p", "pl-bonus", `+${DIAS_BONUS} dias grátis na primeira assinatura`));
    const atual = nivelPlano(plano) ? plano.plano : "";
    let escolhido = PLANOS[op.plano] ? op.plano : atual || "pro", meses = 1;

    corpo.appendChild(el("div", "pl-sec", "Plano · vale para todos os seus negócios"));
    const cards = lista("pl-cards", "Plano");
    ORDEM_PLANOS.forEach((k) => {
      const P = PLANOS[k], libera = el("ul", "pl-libera");
      libera.append(...DESTAQUES_PLANO[k].map((t) => el("li", null, t)));
      const b = opcao("pl-card", { nome: P.nome, tag: k === atual ? (plano.teste ? "Em teste" : "Seu plano") : k === "pro" ? "Recomendado" : "", preco: reais(P.preco), por: "por mês", mais: libera });
      b.dataset.plano = k;
      b.addEventListener("click", () => { escolhido = k; pintarSel(); });
      cards.appendChild(b);
    });
    corpo.appendChild(cards);

    const comp = el("details", "pl-comparar"); comp.appendChild(el("summary", null, "Comparar os planos"));
    const tab = el("div", "pl-tabela"), COLS = ["gratis", ...ORDEM_PLANOS];
    const cab = el("div", "pl-lin cab"); cab.append(el("span"), ...COLS.map((k) => { const c = el("span", null, PLANOS[k]?.nome || "Grátis"); c.dataset.col = k; return c; })); tab.appendChild(cab);
    BENEFICIOS.forEach(([nome, ...tem]) => {
      const l = el("div", "pl-lin"); l.appendChild(el("span", null, nome));
      tem.forEach((v, i) => { const c = el("span", typeof v === "string" ? "pl-txt" : v ? "pl-sim" : "pl-nao", typeof v === "string" ? v : v ? "✓" : "—"); c.dataset.col = COLS[i]; l.appendChild(c); });
      tab.appendChild(l);
    });
    const ordem = el("p", "pl-nota", "Destaque: 1 a cada 5 cartões das vitrines é de quem tem plano. Os outros seguem a relevância, igual para todos, com o bônus do plano. ");
    const lk = el("a", null, "Como ordenamos os resultados"); lk.href = "como-ordenamos.html"; lk.target = "_blank"; lk.rel = "noopener"; ordem.appendChild(lk);
    comp.append(tab, ordem); corpo.appendChild(comp);

    corpo.appendChild(el("div", "pl-sec", "Período"));
    const per = lista("pl-periodos", "Período");
    PERIODOS.forEach(([m, rot, d]) => {
      const b = opcao("pl-per", { nome: rot, tag: d ? `-${Math.round(d * 100)}%` : "", sub: " ", preco: " " }); b.dataset.m = m;
      b.querySelector(".pl-op-tx small").className = "mes"; if (d) b.querySelector(".pl-op-pr").appendChild(el("s"));
      b.addEventListener("click", () => { meses = m; pintarSel(); });
      per.appendChild(b);
    });
    corpo.appendChild(per);
    // Até quando vale (a mesma conta do painel: renovar soma ao que falta; trocar usa os dias de crédito).
    const validade = el("div", "pl-validade"), credito = el("p", "pl-credito"), economia = el("p", "pl-economia");
    corpo.append(validade, economia, credito, el("p", "pl-nota", "Sem fidelidade: vale pelo período pago e não renova sozinho."));
    const btn = el("button", "pl-btn"); btn.type = "button";
    function pintarSel() {
      const P = PLANOS[escolhido], eco = Math.round((P.preco * meses - valorPeriodo(escolhido, meses)) * 100) / 100;
      cards.querySelectorAll(".pl-card").forEach((b) => marcar(b, b.dataset.plano === escolhido));
      tab.querySelectorAll("[data-col]").forEach((c) => c.classList.toggle("sel", c.dataset.col === escolhido));
      per.querySelectorAll(".pl-per").forEach((b) => {
        const m = Number(b.dataset.m), v = valorPeriodo(escolhido, m);
        marcar(b, m === meses);
        b.querySelector(".total").textContent = reais(v);
        if (b.querySelector("s")) b.querySelector("s").textContent = reais(P.preco * m);
        b.querySelector(".mes").textContent = `${reais(v / m)} por mês`;
      });
      economia.textContent = eco ? `Você economiza ${reais(eco)}.` : ""; economia.hidden = !eco;
      const mesmo = !!nivelPlano(plano) && plano.plano === escolhido && !plano.teste;
      const inicio = mesmo ? Math.max(Date.now(), ms(plano.ate)) : Date.now() + creditoDias(plano, escolhido) * DIA;
      const fim = new Date(inicio + (meses * 30 + (primeira ? DIAS_BONUS : 0)) * DIA), pago = meses === 1 ? "1 mês pago" : `${meses} meses pagos`;
      validade.replaceChildren(el("b", null, `${P.nome} até ${fim.toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" })}`),
        el("span", null, primeira ? `${pago} + ${DIAS_BONUS} dias grátis` : mesmo ? `${pago}, somados ao que ainda falta` : `${pago}, a partir da confirmação`));
      btn.textContent = PAGAMENTO.automatico ? `Pagar ${reais(valorPeriodo(escolhido, meses))} · Pix ou cartão` : `Pagar ${reais(valorPeriodo(escolhido, meses))} com Pix`;
      const cr = creditoDias(plano, escolhido);
      credito.hidden = !atual || escolhido === atual || !cr;
      credito.textContent = credito.hidden ? "" : plano?.teste ? `Você ainda tem ${cr} ${cr === 1 ? "dia" : "dias"} de teste grátis: os meses pagos contam depois.` : `Os ${diasRestantes(plano)} dias que sobram do ${nomePlano(atual)} viram ${cr} ${cr === 1 ? "dia" : "dias"} a mais no ${P.nome}.`;
    }
    pintarSel();
    btn.addEventListener("click", async () => {
      btn.disabled = true;
      try {
        const r = await acaoPlanos("pedido", { plano: escolhido, meses });
        op.aoMudar?.();
        mostrarPix({ id: r.id, ...r.pedido, criadoEm: null });
      } catch (e) {
        btn.disabled = false;
        toast(e?.message || "Não foi possível criar o pedido agora.");
      }
    });

    // Baixa renda, parceria ou outra proposta; com um pedido em andamento, a situação dele.
    const aj = el("div", "pl-ajuda"), ls = lista("", "Outras condições"); ls.removeAttribute("role");
    const ir = (k, nome, sub) => { const b = opcao(`pl-tipo ${k} pl-atalho`, { nome, sub }); b.removeAttribute("role"); b.removeAttribute("aria-checked"); b.dataset.t = k; b.addEventListener("click", () => mostrarNegociacao(k)); return b; };
    if (negPagar(neg)) ls.append(ir(neg.tipo, "Seu pedido foi aprovado", `Plano ${nomePlano(neg.planoConcedido)} por ${reais(neg.valorAcordado)}. Toque para pagar`));
    else if (negAberta(neg)) ls.append(ir(neg.tipo, "Seu pedido está com a equipe", STATUS_NEG[neg.status]));
    else ls.append(ir("apoio", "Baixa renda", `${Math.round(BAIXA_RENDA.desconto * 100)}% de desconto · Plus por ${reais(precoBaixaRenda("plus"))}`), ir("parceria", "Parceria ou negociação", "Outro valor, prazo ou troca"));
    aj.append(el("div", "pl-sec", "Não dá para pagar agora?"), ls);
    corpo.append(aj, el("div", "pl-antes-pe"), rodape(btn));
  }

  function botaoVoltar() {
    const v = el("button", "pl-volta"); v.type = "button"; v.textContent = "‹ Planos"; v.addEventListener("click", pintarEscolha);
    return v;
  }


  // Formulário (ou situação do pedido já enviado) de condição especial / parceria.
  function mostrarNegociacao(tipoIni) {
    corpo.replaceChildren(botaoVoltar()); cx.scrollTop = 0;
    if (neg && (negAberta(neg) || negPagar(neg) || ((neg.status === "aprovado" || neg.status === "recusado") && Date.now() - ms(neg.decididoEm) < 30 * DIA && !op._novoPedido))) {
      const c = el("div", "pl-neg");
      const stc = neg.status === "aprovado" || negPagar(neg) ? "st ok" : neg.status === "recusado" ? "st nao" : "st";
      c.append(el("span", stc, STATUS_NEG[neg.status] || neg.status), el("b", null, `${TIPOS_NEG[neg.tipo] || "Pedido"} · plano ${nomePlano(neg.plano)}`),
        el("small", "pl-nota", `Enviado em ${ms(neg.criadoEm) ? dataLonga(neg.criadoEm) : "agora"}${neg.valorProposto ? ` · você propôs ${reais(neg.valorProposto)} por mês` : ""}`));
      if (neg.perfisPedidos || neg.mesesPedidos) c.appendChild(el("small", "pl-nota", [neg.perfisPedidos && (neg.perfisPedidos >= TIPOS_PERFIL.length ? "Todos os perfis no ar" : `${neg.perfisPedidos} ${neg.perfisPedidos === 1 ? "perfil" : "perfis"} no ar`), neg.mesesPedidos && `por ${nMesesTxt(neg.mesesPedidos)}`].filter(Boolean).join(" ")));
      c.appendChild(el("q", null, neg.mensagem || ""));
      // Quem da equipe cuida do pedido (só o primeiro nome).
      if (neg.responsavelNome && negAberta(neg)) { const r = el("div", "pl-resp-neg"); const pn = String(neg.responsavelNome).trim().split(/\s+/)[0]; r.append(el("i", null, pn.charAt(0).toUpperCase()), el("span", null, `${pn}, da equipe Help Floripa, está cuidando do seu pedido.`)); c.appendChild(r); }
      if (neg.tipo === "apoio" && neg.comprovanteTipo) c.appendChild(el("small", "pl-nota", `Comprovante: ${nomeDocRenda(neg.comprovanteTipo)}${neg.comprovante ? " · documento anexado" : ""}`));
      if (neg.status === "aprovado") c.appendChild(el("div", "resp", `Plano ${nomePlano(neg.planoConcedido || neg.plano)} por ${duracaoTxt(neg)}${neg.valorAcordado ? ` · ${reais(neg.valorAcordado)} combinado` : " · sem custo"}${Array.isArray(neg.tipos) && neg.tipos.length ? ` · no ar: ${neg.tipos.map((t) => NOMES_PERFIL[t] || t).join(", ")}` : ""}.${neg.resposta ? "\n" + neg.resposta : ""}`));
      else if (negPagar(neg)) c.appendChild(el("div", "resp", `Aprovado: plano ${nomePlano(neg.planoConcedido)} por ${duracaoTxt(neg)}, ${reais(neg.valorAcordado)} no total${Array.isArray(neg.tipos) && neg.tipos.length ? ` · no ar: ${neg.tipos.map((t) => NOMES_PERFIL[t] || t).join(", ")}` : ""}. O plano liga assim que o pagamento for confirmado, e o tempo começa a contar a partir daí.${neg.resposta ? "\n" + neg.resposta : ""}`));
      else if (neg.resposta) c.appendChild(el("div", "resp", neg.resposta));
      corpo.appendChild(c);
      if (negPagar(neg)) {
        const pagar = el("button", "pl-btn"); pagar.type = "button"; pagar.textContent = PAGAMENTO.automatico ? `Pagar ${reais(neg.valorAcordado)} · Pix ou cartão` : `Pagar ${reais(neg.valorAcordado)} com Pix`;
        pagar.addEventListener("click", async () => {
          pagar.disabled = true;
          try {
            const r = await acaoPlanos("pedido", { negociacao: true });
            op.aoMudar?.();
            mostrarPix({ id: r.id, ...r.pedido, criadoEm: null });
          } catch (e) {
            pagar.disabled = false;
            toast(e?.message || "Não foi possível criar a cobrança agora.");
          }
        });
        corpo.appendChild(pagar);
      }
      const sup = el("a", "pl-btn sec"); sup.href = "suporte.html"; sup.textContent = "Falar com a equipe pelo Suporte"; corpo.appendChild(sup);
      if (negAberta(neg) || negPagar(neg)) {
        const can = el("button", "pl-btn sec"); can.type = "button"; can.textContent = negPagar(neg) ? "Não quero mais esta condição" : "Cancelar o pedido";
        can.addEventListener("click", async () => {
          can.disabled = true;
          try { await acaoPlanos("cancelarNegociacao"); neg = { ...neg, status: "cancelado", comprovante: null }; toast("Pedido cancelado"); pintarEscolha(); }
          catch (e) { can.disabled = false; toast(e?.message || "Não foi possível cancelar agora."); }
        });
        corpo.appendChild(can);
      } else {
        const novo = el("button", "pl-btn"); novo.type = "button"; novo.textContent = "Fazer um novo pedido";
        novo.addEventListener("click", () => { op._novoPedido = true; mostrarNegociacao(neg.tipo); });
        corpo.appendChild(novo);
      }
      return;
    }
    let tipo = TIPOS_NEG[tipoIni] ? tipoIni : "apoio", planoQ = "pro";
    const f = el("form", "pl-form"); f.noValidate = true;
    const tit = el("h3"), intro = el("p");
    const tipos = lista("pl-tipos", "Tipo de pedido");
    [["apoio", "Baixa renda", "50% de desconto em qualquer plano"], ["parceria", "Parceria ou negociação", "Outro valor, prazo, troca ou parceria"]].forEach(([k, rot, sub]) => {
      const b = opcao("pl-tipo " + k, { nome: rot, sub }); b.dataset.t = k;
      b.addEventListener("click", () => { tipo = k; pintarTipo(); }); tipos.appendChild(b);
    });
    const passo = (titulo, sub) => { const w = el("section", "pl-passo"); w.appendChild(el("h4", null, titulo)); if (sub) w.appendChild(el("small", "pl-passo-sub", sub)); return w; };
    // Os planos; na baixa renda com o preço cheio riscado e o de 50%.
    const cards = lista("pl-planos-neg", "Plano");
    const pintarCards = () => {
      const ap = tipo === "apoio";
      cards.replaceChildren(...ORDEM_PLANOS.map((k) => {
        const P = PLANOS[k], b = opcao("pl-pn", { nome: P.nome, preco: reais(ap ? precoBaixaRenda(k) : P.preco), de: ap ? reais(P.preco) : "", por: "por mês" }); b.dataset.p = k; marcar(b, k === planoQ);
        b.addEventListener("click", () => { planoQ = k; pintarCards(); });
        return b;
      }));
      pintarPeriodos();
    };
    // Baixa renda: por quanto tempo (o preço do mês já tem os 50%; não soma com o desconto dos períodos).
    let mesesQ = 1;
    const periodos = lista("pl-per-neg", "Por quanto tempo");
    const pintarPeriodos = () => {
      periodos.replaceChildren(...PERIODOS.map(([m, nome]) => {
        const b = opcao("pl-per", { nome, preco: reais(Math.round(precoBaixaRenda(planoQ) * m * 100) / 100), de: reais(PLANOS[planoQ].preco * m) }); b.dataset.m = String(m); marcar(b, m === mesesQ);
        b.addEventListener("click", () => { mesesQ = m; pintarPeriodos(); });
        return b;
      }));
    };
    const tempoBox = passo("Por quanto tempo"); tempoBox.classList.add("pl-tempo"); tempoBox.appendChild(periodos);
    const pPlano = passo("Plano");
    pPlano.append(cards);
    const lv = el("label"); const lvTxt = el("span"); const valor = el("input"); valor.type = "text"; valor.inputMode = "decimal"; valor.placeholder = "Ex.: 25,00"; valor.maxLength = 8; valor.id = "plNegValor";
    lv.append(lvTxt, valor);
    const lm = el("label"); const lmTxt = el("span"); const msg = el("textarea"); msg.maxLength = 1500; msg.id = "plNegMsg";
    lm.append(lmTxt, msg);
    const lc = el("label"); const lcTxt = el("span"); lcTxt.append(document.createTextNode("WhatsApp ou telefone para contato "), el("small", null, "(opcional)"));
    const contato = el("input"); contato.type = "tel"; contato.inputMode = "tel"; contato.autocomplete = "tel"; contato.maxLength = 15; contato.placeholder = "(48) 99999-9999"; contato.id = "plNegContato";
    // Mesmo formato do WhatsApp de Meus negócios: (DD) 9999-9999 ou (DD) 99999-9999 enquanto digita.
    contato.addEventListener("input", () => { contato.value = formatarTelefone(contato.value); });
    lc.append(lcTxt, contato);
    const pConta = el("section", "pl-passo"), pContaTit = el("h4"); pConta.append(pContaTit, lv, lm, lc); // o título muda com o tipo
    const enviar = el("button", "pl-btn pl-enviar"); enviar.type = "submit";
    const nota = el("p", "pl-nota", "A resposta chega nas notificações e pelo Suporte.");
    // Prova de baixa renda (só na condição especial): qual documento, o arquivo e a declaração.
    const prova = passo("Documento que comprova", "Só os responsáveis veem, e ele é apagado depois da análise.");
    prova.classList.add("pl-prova");
    let docEscolhido = "", anexo = null;
    const docs = lista("pl-docs", "Documento que comprova a baixa renda");
    // Mostra os 4 mais usados; o resto abre em "Ver outros documentos".
    DOCS_RENDA.forEach(([k, rot, dica], i) => {
      const b = opcao("pl-doc" + (i >= 4 ? " extra" : ""), { nome: rot, sub: dica }); b.dataset.doc = k;
      b.addEventListener("click", async () => {
        if (k === docEscolhido) return;
        // O arquivo anexado é do documento escolhido antes: trocar o tipo tira o arquivo (senão o painel mostraria
        // um nome de documento e um arquivo de outro).
        if (anexo) {
          const { confirmarHF } = await import("./confirmar.js?v=32");
          const atual = nomeDocRenda(anexo.doc || docEscolhido);
          const ok = await confirmarHF({ titulo: "Trocar o documento?", texto: "O arquivo que você anexou sai. Depois é só anexar o novo.", troca: { de: atual, para: rot, rotDe: "Atual", rotPara: "Novo" }, ok: "Trocar documento", cancelar: `Manter ${atual}`, cor: "normal", icone: "alerta" });
          if (!ok) return;
          anexo = null; previa.replaceChildren();
        }
        docEscolhido = k; pintarDoc();
      });
      docs.appendChild(b);
    });
    const extras = DOCS_RENDA.length - 4;
    const maisDocs = el("button", "pl-mais-docs", `Ver outros documentos (${extras})`); maisDocs.type = "button";
    maisDocs.addEventListener("click", () => { docs.classList.add("todos"); maisDocs.hidden = true; });
    const arq = el("input"); arq.type = "file"; arq.accept = "image/*,application/pdf"; arq.hidden = true; arq.id = "plNegArquivo";
    const btArq = el("button", "pl-btn sec pl-anexar"); btArq.type = "button"; btArq.textContent = "Anexar foto ou PDF do documento";
    const previa = el("div");
    btArq.addEventListener("click", () => arq.click());
    arq.addEventListener("change", async () => {
      const a = arq.files?.[0]; arq.value = ""; if (!a) return;
      btArq.disabled = true; btArq.textContent = "Preparando o documento...";
      try {
        const { prepararAnexo, previaAnexo } = await import("./anexos-suporte.js?v=3");
        const x = await prepararAnexo(a, `negociacoes/${eu.uid}`);
        if (x.tipo === "video") throw new Error("Envie uma foto ou um PDF do documento.");
        anexo = { ...x, doc: docEscolhido }; previa.replaceChildren(previaAnexo(x, () => { anexo = null; previa.replaceChildren(); pintarDoc(); }));
      } catch (e) { toast(e?.message || "Não foi possível usar esse arquivo."); }
      btArq.disabled = false; pintarDoc();
    });
    const decl = el("label", "pl-decl"); const ck = el("input"); ck.type = "checkbox"; ck.id = "plNegDecl";
    decl.append(ck, el("span", null, "Declaro que as informações são verdadeiras e sei que a equipe pode pedir outro documento para confirmar."));
    prova.append(docs, maisDocs, btArq, previa, arq, decl);
    function pintarDoc() {
      docs.querySelectorAll(".pl-doc").forEach((b) => { const on = b.dataset.doc === docEscolhido; marcar(b, on); if (on && b.classList.contains("extra")) { docs.classList.add("todos"); maisDocs.hidden = true; } });
      btArq.hidden = !docEscolhido || !!anexo;
      btArq.textContent = `Anexar foto ou PDF: ${nomeDocRenda(docEscolhido) || "documento"}`;
    }
    pintarDoc();
    f.append(tit, tipos, intro, pPlano, tempoBox, prova, pConta, nota, rodape(enviar));
    corpo.appendChild(f);
    function pintarTipo() {
      tipos.querySelectorAll(".pl-tipo").forEach((b) => marcar(b, b.dataset.t === tipo));
      const ap = tipo === "apoio";
      f.dataset.tipo = tipo;
      prova.hidden = !ap; lv.hidden = ap; tempoBox.hidden = !ap;
      tit.textContent = "Pedir uma condição";
      intro.textContent = `${ap ? "" : "A gente aceita negociar. "}Sem plano, seu negócio já fica no ar de graça: 1 perfil, até ${LIMITES_GRATIS.itens} itens e ${LIMITES_GRATIS.fotos} foto.`;
      pContaTit.textContent = ap ? "Sua situação" : "Sua proposta";
      lvTxt.replaceChildren(document.createTextNode("Valor que você propõe por mês "), el("small", null, "(opcional)"));
      lmTxt.replaceChildren(document.createTextNode(ap ? "Conte um pouco" : "O que você propõe"), el("small", null, " (pelo menos 20 letras)"));
      msg.placeholder = ap ? "Ex.: Sou autônoma, faço doces em casa e recebo o Bolsa Família. A renda caiu este mês..." : "Ex.: Consigo pagar R$ 30 por mês no Pro se for o ano todo. Ou posso divulgar o Help Floripa na minha loja em troca do plano...";
      enviar.textContent = ap ? "Enviar pedido" : "Enviar proposta";
      pintarCards();
    }
    pintarTipo();
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const texto = msg.value.trim();
      if (tipo === "apoio") {
        if (!docEscolhido) { toast("Escolha o documento que comprova a baixa renda."); docs.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
        if (!anexo || anexo.doc !== docEscolhido) { toast("Anexe a foto ou o PDF do documento que comprova a renda."); btArq.focus(); return; }
        if (!ck.checked) { toast("Confirme a declaração para enviar."); ck.focus(); return; }
      }
      if (texto.length < 20) { toast("Conte um pouco mais (pelo menos 20 letras)."); msg.focus(); return; }
      const digitos = contato.value.replace(/\D/g, "");
      if (digitos && (digitos.length < 10 || digitos.length > 11)) { toast("Confira o telefone: DDD + número, como (48) 99999-9999."); contato.focus(); return; }
      const v = Number(String(valor.value).replace(/[^\d,.]/g, "").replace(/\.(?=\d{3}\b)/g, "").replace(",", ".")) || 0;
      if (v < 0 || v > 1000) { toast("Confira o valor."); valor.focus(); return; }
      enviar.disabled = true;
      const dados = { tipo, plano: planoQ, valorProposto: Math.round(v * 100) / 100, contato: contato.value.trim().slice(0, 40), mensagem: texto.slice(0, 1500),
        ...(tipo === "apoio" ? { mesesPedidos: mesesQ, comprovanteTipo: docEscolhido, declaracao: true, ...(anexo ? { comprovante: { tipo: anexo.tipo, url: anexo.url, nome: String(anexo.nome || "").slice(0, 120) } } : {}) } : {}) };
      try {
        const r = await acaoPlanos("negociacao", dados);
        neg = { id: eu.uid, ...r.negociacao, criadoEm: { toMillis: () => Date.now() } }; op._novoPedido = false;
        toast("Pedido enviado. A equipe vai responder pelas notificações e pelo Suporte.");
        op.aoMudar?.();
        mostrarNegociacao(tipo);
      } catch (err) {
        enviar.disabled = false;
        toast(err?.message || "Não foi possível enviar agora.");
      }
    });
  }

  // Pedido normal: preço da tabela. Pedido de negociação: o valor combinado (as regras conferem com a negociação).
  function valorDoPedido(p) { return p.negociacaoId ? Number(p.valor) || 0 : valorPeriodo(p.plano, p.meses); }
  function cabecalhoPedido(p) {
    const ped = `Pedido #${String(p.id).slice(-6).toUpperCase()} · Plano ${nomePlano(p.plano)}`;
    if (p.negociacaoId) return `${ped} · ${TIPOS_NEG[neg?.tipo] || "Condição combinada"} · ${neg?.status === "aguardando_pagamento" ? duracaoTxt(neg) : nMesesTxt(p.meses)}`;
    return `${ped} · ${p.meses} ${p.meses === 1 ? "mês" : "meses"}${descontoDe(p.meses) ? ` com ${Math.round(descontoDe(p.meses) * 100)}% de desconto` : ""}`;
  }
  // Com o pagamento automático ligado: abas Pix | Cartão; o plano liga sozinho quando o Mercado Pago aprova.
  function mostrarPix(p) {
    limparPagamento();
    if (!PAGAMENTO.automatico) return mostrarPixManual(p);
    corpo.replaceChildren();
    const box = el("div", "pl-pix pl-pagar");
    box.append(el("small", null, cabecalhoPedido(p)), el("b", "valor", reais(valorDoPedido(p))));
    if (primeira && !p.negociacaoId) box.append(el("p", "pl-nota pl-bonus-pix", `Primeira assinatura: assim que o pagamento for aprovado, você ganha mais ${DIAS_BONUS} dias grátis.`));
    const abas = el("div", "pl-abas"); abas.setAttribute("role", "tablist");
    const area = el("div", "pl-area");
    const aba = (k, nome) => { const b = el("button", "pl-aba", nome); b.type = "button"; b.dataset.k = k; b.setAttribute("role", "tab"); b.addEventListener("click", () => escolher(k)); abas.appendChild(b); return b; };
    aba("pix", "Pix"); aba("cartao", "Cartão de crédito ou débito");
    box.append(abas, area);
    corpo.appendChild(box);
    const seguro = el("p", "pl-nota pl-seguro", "Pagamento processado pelo Mercado Pago. O Help Floripa não vê nem guarda os dados do seu cartão.");
    const cancelar = el("button", "pl-btn sec"); cancelar.type = "button"; cancelar.textContent = "Cancelar este pedido";
    cancelar.addEventListener("click", async () => {
      cancelar.disabled = true;
      try { limparPagamento(); await acaoPlanos("cancelarPedido", { id: p.id }); op.aoMudar?.(); plano = await lerPlano(fb, eu.uid); pintarEscolha(); toast("Pedido cancelado"); }
      catch (e) { cancelar.disabled = false; toast(e?.message || "Não foi possível cancelar agora."); }
    });
    corpo.append(seguro, cancelar);
    let ativo = "", acabou = false;
    ouvirPedido(fb, p.id, (d) => { if (d.status === "pago" && !acabou) aprovado(d.metodo); }).then((u) => { if (acabou || !box.isConnected) u(); else pararEscuta = u; });
    async function aprovado(metodo) {
      if (acabou) return; acabou = true;
      limparPagamento();
      esquecerPlano(eu.uid);
      plano = await lerPlano(fb, eu.uid).catch(() => null);
      op.aoMudar?.();
      corpo.replaceChildren();
      const ok = el("div", "pl-pix pl-aprovado");
      const ic = el("div", "pl-ok-ic", "✓");
      ok.append(ic, el("b", "valor", "Pagamento aprovado!"), el("p", null, `Seu plano ${nomePlano(p.plano)} está ativo${plano?.ate ? ` até ${new Date(ms(plano.ate)).toLocaleDateString("pt-BR")}` : ""}${Array.isArray(plano?.tipos) && plano.tipos.length ? ` para: ${plano.tipos.map((t) => NOMES_PERFIL[t] || t).join(", ")}` : ", para todos os seus negócios"}.${metodo === "cartao" ? " O valor aparece na fatura como HELPFLORIPA." : ""}`));
      const fim = el("button", "pl-btn"); fim.type = "button"; fim.textContent = "Concluir"; fim.addEventListener("click", fechar);
      corpo.append(ok, fim);
    }
    // O dinheiro entrou, mas não pôde ligar o plano (pedido encerrado no meio, valor diferente): os donos resolvem.
    function emConferencia() {
      if (acabou) return; acabou = true;
      limparPagamento(); op.aoMudar?.();
      area.replaceChildren(el("p", "pl-nota pl-erro", "Recebemos o seu pagamento, mas este pedido precisa de conferência. Não pague de novo: a equipe já foi avisada e resolve com você. Dúvidas? Fale pelo Suporte."));
      cancelar.remove();
    }
    function escolher(k) {
      if (ativo === k || acabou) return; ativo = k;
      abas.querySelectorAll(".pl-aba").forEach((b) => { const on = b.dataset.k === k; b.classList.toggle("on", on); b.setAttribute("aria-selected", String(on)); });
      try { brick?.unmount?.(); } catch {} brick = null;
      area.replaceChildren(el("p", "pl-nota", k === "pix" ? "Gerando o QR Code..." : "Carregando o pagamento com cartão..."));
      (k === "pix" ? abaPix : abaCartao)().catch((e) => console.warn("[Pagamento]", e));
    }
    async function abaPix() {
      let r;
      try { r = await chamarPagamento({ pedidoId: p.id, metodo: "pix" }); }
      catch (e) {
        if (ativo !== "pix") return;
        if (e?.code === "functions/failed-precondition") { area.replaceChildren(el("p", "pl-nota pl-erro", e.message)); return; }
        // Servidor fora do ar: fica o Pix conferido pela equipe.
        area.replaceChildren(el("p", "pl-nota pl-erro", "O Pix automático está indisponível agora. Pague pelo Pix abaixo: a equipe confirma e ativa o plano."));
        const cod = codigoPix({ valor: valorDoPedido(p), txid: p.txid });
        if (cod) { area.appendChild(await qrSvg(cod).catch(() => el("span"))); area.appendChild(el("div", "pl-codigo", cod)); const bc = el("button", "pl-btn"); bc.type = "button"; bc.textContent = "Copiar código Pix"; bc.addEventListener("click", () => copiar(cod, toast)); area.appendChild(bc); }
        return;
      }
      if (ativo !== "pix" || acabou) return;
      if (r.conferir) { emConferencia(); return; }
      if (r.status === "approved") { aprovado("pix"); return; }
      area.replaceChildren();
      area.appendChild(await qrSvg(r.qr).catch(() => el("span")));
      const bc = el("button", "pl-btn"); bc.type = "button"; bc.textContent = "Copiar código Pix"; bc.addEventListener("click", () => copiar(r.qr, toast));
      const espera = el("div", "pl-espera"); espera.append(el("span", "pl-gira"), el("span", null, "Esperando o pagamento. O plano liga sozinho assim que o Pix cair."));
      const ol = el("ol", "pl-passos");
      ["Abra o app do seu banco e escolha Pix → Pix Copia e Cola (ou leia o QR Code).", "Confira o valor e pague. Como o Help Floripa é MEI, o banco mostra o nome do responsável pela empresa.", "Pronto: em poucos segundos esta tela muda e o selo aparece em Meus negócios."].forEach((t) => ol.appendChild(el("li", null, t)));
      area.append(el("div", "pl-codigo", r.qr), bc, espera, ol, el("p", "pl-nota", `Este QR Code vale até ${horaData(r.expira)}.`));
    }
    async function abaCartao() {
      let MP;
      try { MP = await carregarSdkMp(); }
      catch { if (ativo === "cartao") area.replaceChildren(el("p", "pl-nota pl-erro", "Não foi possível carregar o pagamento com cartão (confira a internet ou desligue o bloqueador de anúncios). Você pode pagar com Pix.")); return; }
      if (ativo !== "cartao" || acabou) return;
      const id = "plCartao" + Date.now().toString(36);
      const caixa = el("div", "pl-cartao"); caixa.id = id;
      const msg = el("p", "pl-nota pl-erro"); msg.hidden = true;
      area.replaceChildren(caixa, msg);
      const valor = valorDoPedido(p); // na condição especial, o valor combinado
      const escuro = (() => { const m = getComputedStyle(cx).backgroundColor.match(/\d+/g); return !m || (Number(m[0]) + Number(m[1]) + Number(m[2])) / 3 < 128; })();
      const mp = new MP(PAGAMENTO.publicKey, { locale: "pt-BR" });
      brick = await mp.bricks().create("cardPayment", id, {
        initialization: { amount: valor, payer: { email: eu.email || "" } },
        customization: { visual: { style: { theme: escuro ? "dark" : "default", customVariables: { baseColor: "#00ADEE" } }, texts: { formSubmit: `Pagar ${reais(valor)}` } }, paymentMethods: { maxInstallments: 1 } },
        callbacks: {
          onReady: () => {},
          onError: (e) => console.warn("[Cartão]", e),
          onSubmit: (dados) => new Promise((ok, falha) => {
            msg.hidden = true;
            chamarPagamento({ pedidoId: p.id, metodo: "cartao", cartao: dados }).then((r) => {
              if (r.conferir) { ok(); emConferencia(); return; }
              if (r.status === "approved") { ok(); aprovado("cartao"); return; }
              if (r.status === "in_process" || r.status === "pending") { ok(); area.replaceChildren(el("p", "pl-nota", "Pagamento em análise pelo Mercado Pago. Assim que for aprovado, o plano liga sozinho e você recebe um aviso.")); return; }
              falha(); msg.textContent = r.motivo || "O pagamento não foi aprovado."; msg.hidden = false;
            }, (e) => { falha(); msg.textContent = e?.code === "functions/failed-precondition" || e?.code === "functions/invalid-argument" ? e.message : "Não foi possível pagar agora. Tente de novo ou use o Pix."; msg.hidden = false; });
          })
        }
      });
    }
    escolher("pix");
  }

  async function mostrarPixManual(p) {
    corpo.replaceChildren();
    const box = el("div", "pl-pix");
    box.append(el("small", null, cabecalhoPedido(p)), el("b", "valor", reais(valorDoPedido(p))));
    if (primeira && !p.negociacaoId) box.append(el("p", "pl-nota pl-bonus-pix", `Primeira assinatura: quando o pagamento for confirmado, você ganha mais ${DIAS_BONUS} dias grátis.`));
    const cod = codigoPix({ valor: valorDoPedido(p), txid: p.txid });
    if (cod) {
      box.appendChild(await qrSvg(cod).catch(() => el("span")));
      const c = el("div", "pl-codigo", cod); box.appendChild(c);
      const bc = el("button", "pl-btn"); bc.type = "button"; bc.textContent = "Copiar código Pix"; bc.addEventListener("click", () => copiar(cod, toast));
      box.appendChild(bc);
      const ol = el("ol", "pl-passos");
      ["No app do seu banco, escolha Pix Copia e Cola (ou leia o QR Code).", "Confira o valor e o CNPJ do recebedor (61.935.934/0001-00). Como a Help Floripa é MEI, o banco mostra o nome do responsável: é normal.", `A equipe confirma e ativa o ${nomePlano(p.plano)}, normalmente em até 1 dia útil.`].forEach((t) => ol.appendChild(el("li", null, t)));
      box.appendChild(ol);
    } else {
      box.appendChild(el("p", "pl-nota", `Recebemos o seu pedido. A equipe vai mandar a chave Pix pelo Suporte (aparece nas suas Mensagens) e ativa o ${nomePlano(p.plano)} assim que o pagamento chegar.`));
    }
    corpo.appendChild(box);
    const sup = el("a", "pl-btn sec"); sup.href = "suporte.html"; sup.textContent = "Enviar o comprovante pelo Suporte";
    const cancelar = el("button", "pl-btn sec"); cancelar.type = "button"; cancelar.textContent = "Cancelar este pedido";
    cancelar.addEventListener("click", async () => {
      cancelar.disabled = true;
      try { await acaoPlanos("cancelarPedido", { id: p.id }); op.aoMudar?.(); plano = await lerPlano(fb, eu.uid); pintarEscolha(); toast("Pedido cancelado"); }
      catch (e) { cancelar.disabled = false; toast(e?.message || "Não foi possível cancelar agora."); }
    });
    corpo.append(sup, cancelar);
  }
}
