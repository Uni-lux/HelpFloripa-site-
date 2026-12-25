// =====================================================
// Notificações com o app fechado (Etapa B, Firebase Cloud Messaging). Aqui só a CONTA (sem Firebase): o texto de cada
// aviso, a preferência da pessoa e o limite para não encher o celular. O envio fica em index.js.
// Tokens do aparelho: usuarios/{uid}.pushTokens [{t, em, app}] (até 5, o próprio site grava; push.js).
// Preferências: usuarios/{uid}.pushPref {ligado, mensagens, chamadas, seguidores, publicacoes, social, avisos} (false desliga).
// =====================================================

export const CATEGORIAS = ["mensagens", "chamadas", "seguidores", "publicacoes", "social", "avisos"];

// A pessoa quer este tipo? Sem preferência gravada = quer tudo (depois de ligar as notificações no aparelho).
export function quer(pref, categoria) {
  if (pref && pref.ligado === false) return false;
  return !pref || pref[categoria] !== false;
}

// Limite: o mesmo assunto (chave) no máximo 1 vez a cada `janela` ms (estrelas na mesma publicação, por exemplo).
// estado = { chave: ms do último }. Devolve { pode, estado (novo, só com as chaves das últimas 24 h) }.
export function limite(estado, chave, agora, janela) {
  const e = {};
  Object.entries(estado || {}).forEach(([k, v]) => { if (agora - Number(v) < 864e5) e[k] = Number(v); });
  if (e[chave] && agora - e[chave] < janela) return { pode: false, estado: e };
  e[chave] = agora;
  return { pode: true, estado: e };
}

const corta = (t, n) => { const s = String(t || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1) + "…" : s; };

// Resumo da mensagem do chat (texto, foto, áudio, cartão).
export function resumoMensagem(m) {
  if (m?.apagada) return "";
  if (m?.texto) return corta(m.texto, 140);
  if (m?.nomeArquivo === "figurinha.webp") return "Figurinha";
  if (m?.tipoArquivo === "imagem") return "📷 Foto";
  if (m?.tipoArquivo === "video") return "🎬 Vídeo";
  if (m?.tipoArquivo === "audio") return "🎤 Mensagem de voz";
  if (m?.tipoArquivo === "arquivo") return "📎 Arquivo";
  const c = m?.cartao;
  if (c?.pedido) return "🛍️ Novo pedido" + (c.titulo ? ": " + corta(String(c.titulo).replace(/^Pedido · /, ""), 60) : "");
  if (c?.tipo === "chamada") return "";
  if (c?.tipo === "flash") return "⚡ Respondeu ao seu flash";
  if (c?.tipo === "publicacao") return "Enviou uma publicação";
  if (c?.tipo === "local" || c?.tipo === "endereco") return "📍 Localização";
  if (c?.tipo === "pix") return "Cartão de Pix";
  const NOMES = { local_vivo: "📍 Localização em tempo real", sos: "🆘 Pedido de Help", pet: "🐾 Aviso sobre um pet", presente: "🎁 Presente", entrega: "📦 Entrega", caixa: "💬 Caixa de perguntas" };
  if (NOMES[c?.tipo]) return NOMES[c.tipo];
  if (m?.tipoArquivo === "avaliacao") return "⭐ Pedido de avaliação";
  if (c?.status) return "🛍️ Seu pedido mudou de situação";
  if (c?.titulo) return corta(c.titulo, 100);
  return "Nova mensagem";
}

// Monta o aviso: { titulo, texto, url, tag, categoria, urgente? }. Devolve null quando não deve avisar.
export function montarAviso(tipo, x) {
  const nome = corta(x.nome || "Alguém", 40);
  switch (tipo) {
    case "mensagem": {
      const texto = resumoMensagem(x.mensagem);
      if (!texto) return null;
      return { categoria: "mensagens", titulo: nome, texto, url: `mensagens.html?conversa=${encodeURIComponent(x.conversa)}`, tag: "conv-" + x.conversa };
    }
    // Reagiram a uma mensagem minha (23/12/2026): antes a reação só aparecia abrindo a conversa.
    case "reacao": {
      const t = resumoMensagem(x.mensagem);
      return { categoria: "mensagens", titulo: nome, texto: corta(`Reagiu com ${x.emoji} à sua mensagem${t ? `: ${t}` : ""}`, 140), url: `mensagens.html?conversa=${encodeURIComponent(x.conversa)}`, tag: "reac-" + x.msgId };
    }
    case "chamada":
      return { categoria: "chamadas", titulo: x.modo === "video" ? "Chamada de vídeo" : "Ligação de voz", texto: `${nome} está ligando para você`, url: `mensagens.html?conversa=${encodeURIComponent(x.conversa)}`, tag: "chamada-" + x.id, urgente: true, ttl: 45 };
    case "chamada_perdida":
      return { categoria: "chamadas", titulo: "Ligação perdida", texto: `${nome} tentou ${x.modo === "video" ? "uma chamada de vídeo" : "ligar"} para você`, url: `mensagens.html?conversa=${encodeURIComponent(x.conversa)}`, tag: "chamada-" + x.id };
    case "seguidor":
      return { categoria: "seguidores", titulo: "Novo seguidor", texto: `${nome} começou a seguir você`, url: `usuarios.html?perfil=${encodeURIComponent(x.uid)}`, tag: "seguidores" };
    case "curtida":
      return { categoria: "publicacoes", titulo: "Estrelas na sua publicação", texto: `${nome} deu ${x.nota} ${x.nota === 1 ? "estrela" : "estrelas"} na sua publicação`, url: `feed.html?post=${encodeURIComponent(x.postId)}`, tag: "estrelas-" + x.postId };
    case "comentario":
      return { categoria: "publicacoes", titulo: `${nome} comentou`, texto: corta(x.texto, 140) || "Comentou na sua publicação", url: `feed.html?post=${encodeURIComponent(x.postId)}`, tag: "coment-" + x.postId };
    case "resposta":
      return { categoria: "publicacoes", titulo: `${nome} respondeu`, texto: corta(x.texto, 140) || "Respondeu seu comentário", url: `feed.html?post=${encodeURIComponent(x.postId)}`, tag: "resp-" + x.postId };
    case "marcacao":
      return { categoria: "publicacoes", titulo: "Você foi marcado", texto: `${nome} marcou você numa publicação`, url: `feed.html?post=${encodeURIComponent(x.postId)}`, tag: "marc-" + x.postId };
    case "social":
      return { categoria: "social", titulo: "Pedido no social", texto: `${nome} quer adicionar você no social`, url: "notificacoes.html", tag: "social" };
    case "aviso":
      return { categoria: "avisos", titulo: "Help Floripa", texto: corta(x.titulo || x.texto, 140) || "Você tem um aviso da equipe", url: `suporte.html?aviso=${encodeURIComponent(x.id)}`, tag: "aviso-" + x.id, urgente: true };
    case "suporte":
      return { categoria: "avisos", titulo: "Suporte Help Floripa", texto: corta(x.texto, 140) || "A equipe respondeu seu chamado", url: `suporte.html?chamado=${encodeURIComponent(x.id)}`, tag: "suporte-" + x.id };
    // A ligação parou de tocar (atendida em outro aparelho, recusada, cancelada): só para o app do Android tirar a
    // notificação que está tocando. Não conta no número do ícone e não aparece nada.
    case "chamada_fim":
      return { categoria: "chamadas", titulo: "", texto: "", url: "", tag: "chamada-" + x.id, silencioso: true, forcar: true };
    case "teste":
      return { categoria: "avisos", titulo: "Help Floripa", texto: "As notificações estão funcionando neste aparelho. ✓", url: "configuracoes.html", tag: "teste", forcar: true };
    default: return null;
  }
}

// Janela do limite por tipo (ms): estrelas e seguidores juntam; mensagens e ligações sempre avisam.
export const JANELA = { curtida: 10 * 60000, seguidor: 5 * 60000, comentario: 60000, resposta: 60000, marcacao: 60000, social: 60000, reacao: 20000 };

// Corpo para o FCM: só "data" (o sw.js do site desenha a notificação). Tudo em texto, como o FCM pede.
// Campos extras das notificações com foto e ações (20/12/2026): tipo, foto (só https), quem mandou, a conversa, a
// mensagem/ligação, a assinatura (tk, notif-acao.js) e o endereço da função das ações. Tudo em texto (FCM).
export function extras(aviso) {
  const x = {};
  for (const k of ["tipo", "nome", "foto", "de", "conversa", "msg", "chamada", "modo", "tk", "acaoUrl", "u", "status"]) if (aviso[k] != null && aviso[k] !== "") x[k] = String(aviso[k]).slice(0, 600);
  if (x.foto && !/^https:\/\//.test(x.foto)) delete x.foto;
  return x;
}
export function corpoFcm(tokens, aviso) {
  const data = { titulo: aviso.titulo, texto: aviso.texto, url: aviso.url, tag: aviso.tag || "", categoria: aviso.categoria, urgente: aviso.urgente ? "1" : "", ...(aviso.badge ? { badge: String(aviso.badge) } : {}), ...extras(aviso) };
  return {
    tokens,
    data,
    webpush: { headers: { TTL: String(aviso.ttl || 86400), Urgency: aviso.urgente || aviso.categoria === "mensagens" ? "high" : "normal" } }
  };
}

// Corpo para o APP DO ANDROID (Capacitor, tokens com tipo "android"): com "notification", o próprio Android mostra a
// notificação com o app fechado (o app não tem sw.js). Canal por categoria (o app cria os canais: mensagens, chamadas,
// geral); a url vai em "data" e o app abre a página ao tocar (firebase.js ouve pushNotificationActionPerformed).
export const CANAL_ANDROID = { mensagens: "mensagens", chamadas: "chamadas" };
export function corpoAndroid(tokens, aviso) {
  const data = { titulo: aviso.titulo, texto: aviso.texto, url: aviso.url, tag: aviso.tag || "", categoria: aviso.categoria, urgente: aviso.urgente ? "1" : "", ...(aviso.badge ? { badge: String(aviso.badge) } : {}) };
  return {
    tokens,
    data,
    notification: { title: aviso.titulo, body: aviso.texto },
    android: {
      priority: aviso.urgente || aviso.categoria === "mensagens" || aviso.categoria === "chamadas" ? "high" : "normal",
      ttl: (aviso.ttl || 86400) * 1000,
      notification: {
        channelId: CANAL_ANDROID[aviso.categoria] || "geral",
        ...(aviso.tag ? { tag: aviso.tag } : {}),
        icon: "ic_stat_hf",
        color: "#00ADEE",
        defaultSound: true,
        // Número no ícone do app (o Android mostra onde o celular deixa), como no WhatsApp e no Instagram.
        ...(aviso.badge ? { notificationCount: aviso.badge } : {})
      }
    }
  };
}

// App do Android NOVO (nativo >= 2, Notificador.java): mensagem só com "data" e prioridade alta. O próprio app desenha a
// notificação no modelo dos apps grandes (foto de quem mandou, conversa em bolhas, Responder/Curtir/Marcar como lida,
// ligação tocando em tela cheia com Atender/Recusar) e avisa o servidor que chegou (✓✓ entregue).
export function corpoAndroidNativo(tokens, aviso) {
  const data = { hf: "2", titulo: aviso.titulo, texto: aviso.texto, url: aviso.url || "", tag: aviso.tag || "", categoria: aviso.categoria, ...(aviso.badge ? { badge: String(aviso.badge) } : {}), ...extras(aviso) };
  return { tokens, data, android: { priority: "high", ttl: (aviso.ttl || 86400) * 1000 } };
}

// Separa os aparelhos: app do Android (antigo × novo) × navegador. Entradas antigas sem tipo = navegador.
export function separarTokens(lista) {
  const web = [], android = [], nativo = [];
  for (const x of (lista || []).slice(0, 5)) {
    if (!x || typeof x.t !== "string" || x.t.length <= 20) continue;
    if (x.tipo === "android") (Number(x.nativo) >= 2 ? nativo : android).push(x.t);
    else web.push(x.t);
  }
  return { web, android, nativo };
}

// Tokens que o FCM disse que não valem mais (o aparelho desinstalou, tirou a permissão...).
export const TOKEN_MORTO = /registration-token-not-registered|invalid-registration-token|invalid-argument/;

// Contam no número do ícone: tudo menos a ligação tocando (some sozinha) e o teste das Configurações.
export const NAO_CONTA = new Set(["chamada", "teste", "chamada_fim"]);
