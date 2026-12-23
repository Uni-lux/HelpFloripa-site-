// =====================================================
// Ações direto na notificação, com o app/site FECHADO (20/12/2026, pedido do dono: "no modelo dos outros apps, com
// foto, responder, curtir"). A notificação leva uma assinatura (tk) feita aqui com uma chave que só o servidor conhece
// (servidor_config/notif, criada sozinha na 1ª vez; as regras não deixam ninguém ler). Quem toca em
//   Responder · Curtir · Marcar como lida (mensagem) ou Recusar (ligação)
// manda {acao, u, c, m, tk} para a função notifAcao (onRequest). Sem a assinatura certa nada acontece: ninguém consegue
// responder, curtir ou recusar no lugar de outra pessoa só sabendo os ids.
// "entregue": o aparelho recebeu a notificação (✓✓ cinza para quem mandou, também com o app fechado).
// Curtir e responder também contam como lida (como no WhatsApp).
// Aqui só a CONTA (assinar/conferir/validar); o acesso ao banco fica no index.js.
// =====================================================
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const DIAS_MSG = 30;            // a assinatura de uma mensagem vale 30 dias (a notificação pode ficar esquecida)
export const MIN_CHAMADA = 3;          // a de uma ligação, 3 minutos (ela toca no máximo 45 s)
export const MAX_RESPOSTA = 2000;
export const ACOES = new Set(["entregue", "lida", "curtir", "responder", "recusar"]);
export const REACAO = "❤️";
// Quem reagiu AGORA (ou trocou o emoji) na mensagem de outra pessoa: { uid, emoji } ou null (tirou a reação, editou, apagou).
export function reacaoNova(antes, depois) {
  if (!depois || depois.apagada) return null;
  const a = antes?.reacoes || {}, d = depois.reacoes || {};
  for (const [uid, emoji] of Object.entries(d)) if (uid !== depois.remetenteId && typeof emoji === "string" && emoji && emoji.length <= 16 && a[uid] !== emoji) return { uid, emoji };
  return null;
}

export const novaChave = () => randomBytes(32).toString("hex");

const b64 = (buf) => buf.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const sig = (chave, partes) => b64(createHmac("sha256", chave).update(partes.join("|")).digest()).slice(0, 32);

// tk = "<validade em base 36>.<assinatura>"; tipo "m" (mensagem: c = conversa, m = mensagem) ou "c" (ligação: c = id).
export function assinar(chave, tipo, u, c, m, agora = Date.now()) {
  const ate = (agora + (tipo === "c" ? MIN_CHAMADA * 60000 : DIAS_MSG * 864e5)).toString(36);
  return ate + "." + sig(chave, [tipo, u, c, m || "", ate]);
}
export function conferir(chave, tipo, u, c, m, tk, agora = Date.now()) {
  if (typeof tk !== "string" || tk.length > 64) return false;
  const [ate, s] = tk.split(".");
  if (!ate || !s || !/^[0-9a-z]{1,12}$/.test(ate)) return false;
  if (parseInt(ate, 36) < agora) return false;
  const certo = Buffer.from(sig(chave, [tipo, u, c, m || "", ate]));
  const veio = Buffer.from(s);
  return certo.length === veio.length && timingSafeEqual(certo, veio);
}

const ID = /^[A-Za-z0-9_-]{1,128}$/;
// O que veio no pedido está no formato certo? Devolve { ok, erro, pedido }.
export function validarPedido(b) {
  if (!b || typeof b !== "object") return { ok: false, erro: "formato" };
  const acao = String(b.acao || "");
  if (!ACOES.has(acao)) return { ok: false, erro: "acao" };
  const u = String(b.u || ""), c = String(b.c || ""), m = String(b.m || "");
  if (!ID.test(u) || !ID.test(c) || (m && !ID.test(m))) return { ok: false, erro: "ids" };
  if (acao !== "recusar" && acao !== "entregue" && acao !== "lida" && !m) return { ok: false, erro: "ids" };
  let texto = "";
  if (acao === "responder") {
    texto = String(b.texto ?? "").replace(/\r\n?/g, "\n").trim();
    if (!texto) return { ok: false, erro: "vazio" };
    if (texto.length > MAX_RESPOSTA) texto = texto.slice(0, MAX_RESPOSTA);
  }
  return { ok: true, pedido: { acao, u, c, m, tk: String(b.tk || ""), texto } };
}

// Endereço da função que recebe as ações (vai dentro da notificação).
export const urlAcao = (projeto, regiao, emulador) => emulador
  ? `http://127.0.0.1:5001/${projeto}/${regiao}/notifAcao`
  : `https://${regiao}-${projeto}.cloudfunctions.net/notifAcao`;

// CORS: o service worker do site chama de helpfloripa.com.br (o app do Android chama sem origem).
export function origemOk(o) {
  return !o || /^https:\/\/(www\.)?helpfloripa\.com\.br$/.test(o) || /^https:\/\/uni-lux\.github\.io$/.test(o) || /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(o);
}
