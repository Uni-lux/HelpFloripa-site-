// =====================================================
// Localização em tempo real no chat (como no WhatsApp).
// locais_vivos/{id} {uid, conv, participantes, lat, lng, precisao, rumo, ate, parado}. Quem compartilha atualiza a
// posição enquanto qualquer página do Help Floripa estiver aberta (o navegador não deixa rodar com tudo fechado);
// só UMA janela atualiza (Web Locks), mesmo com várias abas e os quadros da rede.
// O aparelho guarda quais estão ativos em hf-local-vivo-<uid> [{id, ate}] para continuar ao trocar de página.
// =====================================================
import { vigiarGps, metrosEntre } from "./gps.js?v=1";
export const DURACOES = [[15, "15 minutos"], [60, "1 hora"], [480, "8 horas"]];
const chave = (uid) => `hf-local-vivo-${uid}`;
const ms = (t) => (t?.toMillis ? t.toMillis() : typeof t === "number" ? t : 0);
export function ativosDoAparelho(uid) {
  try { return (JSON.parse(localStorage.getItem(chave(uid)) || "[]") || []).filter((x) => x && x.id && x.ate > Date.now()); } catch { return []; }
}
function guardar(uid, lista) {
  try { if (lista.length) localStorage.setItem(chave(uid), JSON.stringify(lista)); else localStorage.removeItem(chave(uid)); } catch {}
}
export const encerrado = (d, agora = Date.now()) => !d || d.parado === true || ms(d.ate) <= agora;
export function textoRestante(d, agora = Date.now()) {
  const f = ms(d?.ate) - agora;
  if (encerrado(d, agora)) {
    const q = d?.parado ? ms(d.atualizadoEm) : ms(d?.ate);
    return q ? `Encerrado às ${new Date(q).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}` : "Compartilhamento encerrado";
  }
  // O aparelho de quem compartilha parou de mandar (app fechado, sem internet): diz a hora em vez de fingir que está ao vivo.
  const semSinal = Math.floor((agora - ms(d.atualizadoEm)) / 60000);
  if (ms(d.atualizadoEm) && semSinal >= 3) return `Sem sinal há ${semSinal < 60 ? semSinal + " min" : Math.floor(semSinal / 60) + " h"} · mostra o último lugar`;
  const min = Math.ceil(f / 60000);
  const ate = new Date(ms(d.ate)).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
  return min < 60 ? `Ao vivo · termina em ${min} min` : `Ao vivo · até ${ate}`;
}
function lerGps(ms = 12000) {
  return new Promise((ok) => {
    if (!navigator.geolocation) { ok(null); return; }
    navigator.geolocation.getCurrentPosition((p) => ok(p.coords), () => ok(null), { enableHighAccuracy: true, timeout: ms, maximumAge: 10000 });
  });
}
// No app do Android quem manda a posição é um serviço do próprio aparelho (LocalVivoServico): continua com a tela apagada
// e com o app fechado, com uma notificação e o botão "Parar". No navegador (ou no app antigo) é a página, como antes.
export const temLocalNativo = () => !!nativo();
const nativo = () => { try { return (window.top?.Capacitor || window.Capacitor)?.Plugins?.LocalVivo || null; } catch { return null; } };
async function ligarNativo(uid, item) {
  const pl = nativo(); if (!pl) return false;
  try { return (await Promise.race([pl.iniciar({ id: item.id, ate: item.ate, uid }), new Promise((ok) => setTimeout(ok, 6000))]))?.ok === true; } catch { return false; }
}
// O serviço do app parou (celular reiniciado, permissão tirada)? A página volta a mandar a posição. Encerrado pela
// notificação: sai da lista do aparelho.
async function conferirNativo(uid) {
  const lista = ativosDoAparelho(uid);
  if (!lista.some((x) => x.nativo)) return;
  let r = null; try { r = await nativo()?.estado(); } catch {}
  const rodam = new Set(r?.ids || []), parados = new Set(r?.parados || []);
  guardar(uid, ativosDoAparelho(uid).filter((x) => !parados.has(x.id)).map((x) => (x.nativo && !rodam.has(x.id) ? { id: x.id, ate: x.ate } : x)));
}
// Corrida aceita: no app o Android manda a posição de quem leva, também com a tela apagada ou com o Waze na frente.
// false (navegador ou app antigo, que não tem "corrida") = a página manda, com a tela acesa.
export async function ligarCorridaNoApp(uid, id) {
  const pl = nativo(); if (!pl) return false;
  try { return (await Promise.race([pl.corrida({ id, uid, ate: Date.now() + 6 * 3600000 }), new Promise((ok) => setTimeout(ok, 6000))]))?.ok === true; } catch { return false; }
}
export function pararCorridaNoApp(id) { try { nativo()?.pararCorrida?.({ id })?.catch?.(() => {}); } catch {} }
// Online esperando pedido: no app o Android continua com a tela apagada ou o app fechado (presença, escuta e aviso com som).
// null = navegador ou app antigo (a página faz, com a tela acesa). Acaba sozinho em 12 horas.
export async function ligarEsperaNoApp(uid, { veiculo, servicos }) {
  const pl = nativo(); if (!pl) return null;
  try { const r = await Promise.race([pl.esperar({ uid, veiculo, servicos, ate: Date.now() + 12 * 3600000 }), new Promise((ok) => setTimeout(ok, 6000))]); return r?.ok === true ? r : null; } catch { return null; }
}
export function pararEsperaNoApp() { try { nativo()?.pararEspera?.()?.catch?.(() => {}); } catch {} }
export function esperaVista(sim) { try { nativo()?.vista?.({ sim })?.catch?.(() => {}); } catch {} }
// { espera, fimEspera } do app, ou null.
export async function estadoDaEspera() {
  const pl = nativo(); if (!pl) return null;
  try { const r = await Promise.race([pl.estado(), new Promise((ok) => setTimeout(ok, 3000))]); return typeof r?.espera === "boolean" ? r : null; } catch { return null; }
}
const daPagina = (uid) => ativosDoAparelho(uid).filter((x) => !x.nativo);

const pos = (c) => ({ lat: Math.round(c.latitude * 1e5) / 1e5, lng: Math.round(c.longitude * 1e5) / 1e5, precisao: Math.round(c.accuracy || 0), rumo: Number.isFinite(c.heading) ? Math.round(c.heading) : 0 });

// Começa a compartilhar na conversa (minutos: 15, 60 ou 480). Devolve o id do documento.
// `inicial` = posição que a tela já tem ({latitude, longitude, accuracy}); sem ela, pede ao GPS.
export async function compartilharAoVivo(fb, uid, conv, minutos, inicial = null) {
  const ids = String(conv).split("_");
  if (ids.length !== 2 || !ids.includes(uid)) throw new Error("conversa");
  const c = inicial || await lerGps();
  if (!c) throw new Error("gps");
  // Pelo servidor (função "help", ação local, 09/12/2026): confere a conversa, o bloqueio e o tempo. Sem resposta dele,
  // grava direto como antes (só funciona enquanto as regras antigas estão no ar).
  let id = "", ateMs = 0;
  try {
    const { chamarFuncao } = await import("./funcoes.js?v=9");
    const r = await chamarFuncao("help", "local", { conv, minutos: Math.min(480, minutos), lat: c.latitude, lng: c.longitude, precisao: c.accuracy || 0, rumo: Number.isFinite(c.heading) ? c.heading : 0 }, 20000);
    id = r.id; ateMs = r.ate;
  } catch (e) {
    if (!["internal", "unavailable", "deadline-exceeded", "not-found", "unknown", ""].includes(e?.code || "")) throw e;
    const ate = fb.Timestamp.fromMillis(Date.now() + Math.min(480, minutos) * 60000 - 5000);
    const ref = await fb.addDoc(fb.collection(fb.db, "locais_vivos"), {
      uid, conv, participantes: [...ids].sort(), ...pos(c), ate, parado: false, criadoEm: fb.serverTimestamp(), atualizadoEm: fb.serverTimestamp()
    });
    id = ref.id; ateMs = ate.toMillis();
  }
  const item = { id, ate: ateMs };
  if (await ligarNativo(uid, item)) item.nativo = true;
  guardar(uid, [...ativosDoAparelho(uid).filter((x) => x.id !== id), item]);
  continuarCompartilhando(fb, uid);
  return id;
}
export async function pararCompartilhar(fb, uid, id) {
  guardar(uid, ativosDoAparelho(uid).filter((x) => x.id !== id));
  try { nativo()?.parar({ id })?.catch?.(() => {}); } catch {}
  await fb.updateDoc(fb.doc(fb.db, "locais_vivos", id), { parado: true, atualizadoEm: fb.serverTimestamp() });
}

// Mantém a posição atualizada (a cada 10 s andando ou 15 m, e pelo menos a cada 60 s parado).
let rodando = false;
export async function continuarCompartilhando(fb, uid) {
  await conferirNativo(uid);
  if (rodando || !daPagina(uid).length || !navigator.geolocation) return;
  rodando = true;
  const trabalho = () => new Promise((fim) => {
    let ultimo = null, ultimoEm = 0, vigia = null;
    let gravando = false, falta = null;
    const enviar = async (c, forcar) => {
      const lista = daPagina(uid);
      if (!lista.length) { parar(); return; }
      const andou = ultimo ? metrosEntre(ultimo, c) : 999, passou = Date.now() - ultimoEm;
      if (!forcar && (passou < 5000 || (andou < 15 && passou < 55000))) return;
      if (gravando) { falta = c; return; } // sem internet a gravação fica esperando: na volta vai só a posição de agora
      ultimo = c; ultimoEm = Date.now(); gravando = true; falta = null;
      const p = { lat: Math.round(c.lat * 1e5) / 1e5, lng: Math.round(c.lng * 1e5) / 1e5, precisao: Math.round(c.precisao || 0), rumo: Number.isFinite(c.rumo) ? Math.round(c.rumo) : 0 };
      await Promise.all(lista.map(async (x) => {
        try { await fb.updateDoc(fb.doc(fb.db, "locais_vivos", x.id), { ...p, atualizadoEm: fb.serverTimestamp() }); }
        catch (e) { if (e?.code === "permission-denied" || e?.code === "not-found") guardar(uid, ativosDoAparelho(uid).filter((y) => y.id !== x.id)); }
      }));
      gravando = false; if (falta && rodando) enviar(falta, true);
    };
    let sinal = ""; vigia = vigiarGps({ aoMover: (p) => enviar(p, !ultimo), aoSinal: (s) => { sinal = s; } });
    // Parado no lugar: confirma a posição de minuto em minuto. Sem sinal do GPS não confirma nada (quem vê sabe que parou).
    const relogio = setInterval(() => {
      if (!daPagina(uid).length) { parar(); return; }
      const c = vigia.ultima(); if (c && sinal !== "perdido" && Date.now() - ultimoEm > 50000 && Date.now() - c.t < 90000) enviar(c, true);
    }, 15000);
    // Outra aba do site está à vista e espera a vez: a escondida passa para ela (o navegador segura o GPS da escondida).
    const aoEsconder = async () => {
      if (!document.hidden) return;
      const q = await navigator.locks?.query?.().catch(() => null);
      if (document.hidden && q?.pending?.some((l) => l.name === `hf-local-vivo-${uid}`)) { parar(); setTimeout(() => continuarCompartilhando(fb, uid), 1000); }
    };
    document.addEventListener("visibilitychange", aoEsconder);
    function parar() { document.removeEventListener("visibilitychange", aoEsconder); vigia?.parar(); clearInterval(relogio); rodando = false; fim(); }
  });
  if (navigator.locks?.request) navigator.locks.request(`hf-local-vivo-${uid}`, trabalho).catch(() => { rodando = false; });
  else trabalho();
}
// Escuta um compartilhamento (quem recebe e quem envia veem igual). `info.certo` = veio do servidor (a cópia do aparelho
// pode dizer "ao vivo" de algo que já acabou: não é para mostrar como ativo antes de o servidor responder, 23/12/2026).
export function ouvirLocalVivo(fb, id, aoMudar) {
  return fb.onSnapshot(fb.doc(fb.db, "locais_vivos", id), { includeMetadataChanges: true },
    (s) => { if (!s.exists() && s.metadata.fromCache) return; aoMudar(s.exists() ? { id: s.id, ...s.data() } : null, { certo: !s.metadata.fromCache }); },
    () => aoMudar(null, { certo: true }));
}
// Minutos sem receber posição (0 = chegando normalmente).
export const semSinalMin = (d, agora = Date.now()) => { const t = ms(d?.atualizadoEm); const m = t ? Math.floor((agora - t) / 60000) : 0; return m >= 3 ? m : 0; };
