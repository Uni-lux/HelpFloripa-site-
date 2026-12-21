// =====================================================
// Funções do servidor (Cloud Functions, precisam do plano Blaze). Passo a passo: _regras/SERVIDOR-LEIA-ME.md
// FUNCOES_LIGADAS = true depois do deploy das funções (o Claude muda quando o dono avisar):
//  - "Responde rápido" passa a usar SÓ o tempo calculado no servidor (perfis_publicos.respostaServ) e o Mensagens
//    para de gravar o tempo pelo aparelho (perfis_publicos.atendimento.resposta, que dava para forjar).
// O Diário (ranking do servidor) e a conferência dos pedidos ligam sozinhos quando os dados aparecem.
// =====================================================
export const FUNCOES_LIGADAS = true;

// Tempo de resposta de um perfil público: o do servidor (se tem) ou, com as funções desligadas, o do aparelho.
// Devolve { media (min), n, servidor: true|false } ou null (menos de 3 respostas).
export function respostaDoPerfil(pf) {
  const s = pf?.respostaServ;
  if (s && Number(s.n) >= 3 && Number.isFinite(Number(s.media))) return { media: Number(s.media), n: Number(s.n), servidor: true };
  if (FUNCOES_LIGADAS) return null;
  const r = pf?.atendimento?.resposta;
  return r && Number(r.n) >= 3 && Number.isFinite(Number(r.media)) ? { media: Number(r.media), n: Number(r.n), servidor: false } : null;
}

// Notificações com o app fechado (Etapa B, _regras/PUSH-LEIA-ME.md): chave pública "Web Push" do Firebase
// (Configurações do projeto › Cloud Messaging › Certificados push da Web › Gerar par de chaves). É pública (pode ficar
// no site). Gerada pelo dono em 15/12/2026; posta no site em 19/12/2026. Vazia = o site não oferece as notificações com o app fechado.
export const PUSH_VAPID = "BPXyzpLl7um0Nsax3x9r5Eu70mqF-h4cuoXNS6NCVG8aFTvlwqB2HuKlRSEefV4fktdb_UafiZRp6wu9y7_zzIU";
export const REGIAO_FUNCOES = "southamerica-east1";

// Ligações pelo servidor TURN (Etapa C, _regras/TURN-LEIA-ME.md): true depois do deploy da função credenciaisTurn e dos
// segredos do Cloudflare. Desligado = as ligações usam só a conexão direta (como hoje).
export const TURN_LIGADO = false;

// E-mails da conta pelo Help Floripa (18/12/2026, _regras/EMAILS-LEIA-ME.md): true depois que o dono criar a conta no
// Resend, verificar o domínio, guardar o segredo RESEND_API_KEY e publicar a função emailConta. Desligado = os e-mails
// padrão do Firebase (como hoje). Ligado e o servidor fora do ar = cai nos do Firebase também.
export const EMAILS_PROPRIOS = true;

// Ligações nativas do app do Android (LigacaoNativa.java, 21/12/2026): true = no app, a ligação vai pelo motor do próprio
// celular. false = tudo pelo site, como antes (o app sai do Firebase nativo na próxima página aberta). Chave para
// desligar sem precisar de app novo, se algo der errado num celular.
export const LIGACAO_NATIVA = true;
