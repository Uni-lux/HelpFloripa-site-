// =====================================================
// Notificação na tela com o site aberto em segundo plano (aba escondida). Sem dependências.
// No Android o Chrome NÃO aceita `new Notification(...)` ("Illegal constructor"): só pelo service worker
// (registration.showNotification). Antes o erro era engolido e caía num aviso dentro da página, que ninguém via.
// Tocar na notificação abre `url` (o sw.js cuida do notificationclick). Devolve true se a notificação saiu.
// Com o app/site FECHADO quem avisa é o push do servidor (push.js), não isto.
// =====================================================
export async function avisoLocal(titulo, corpo, { url = "notificacoes.html", tag } = {}) {
  try {
    if (!("Notification" in window) || Notification.permission !== "granted") return false;
    // a mesma conversa avisada pela página de Mensagens e pelo sino vira UMA notificação (mesma etiqueta)
    const conv = /conversa=([^&#]+)/.exec(url)?.[1];
    if (conv) tag = `msg-${conv}`;
    const opc = { body: String(corpo || "").slice(0, 180), icon: "android-chrome-192x192.png?v=3", badge: "favicon-96x96.png?v=3", tag: tag || titulo, renotify: !!tag, data: { url } };
    const reg = await navigator.serviceWorker?.getRegistration?.().catch(() => null);
    if (reg?.showNotification) { await reg.showNotification(titulo, opc); return true; }
    const n = new Notification(titulo, opc);
    n.onclick = () => { window.focus(); n.close(); location.href = url; };
    return true;
  } catch { return false; }
}
