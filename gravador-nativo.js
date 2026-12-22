// =====================================================
// Mensagem de voz pelo gravador do próprio celular (22/12/2026), só no app do Android (plugin "Gravador", GravadorPlugin.java):
// travada, continua gravando com a tela apagada ou em outro app, a música de fora para e uma ligação pausa a gravação.
// Tem a mesma "cara" do MediaRecorder do navegador (state, pause, resume, stop, onstop, ondataavailable), para o
// mensagens-app.js usar um ou outro sem saber qual é. Sem dependências.
// =====================================================
const plugin = () => { try { const C = window.top?.Capacitor || window.Capacitor; return C?.isNativePlatform?.() ? C.Plugins?.Gravador || null : null; } catch { return null; } };
export const temGravadorNativo = () => !!plugin();

function emBlob(r) {
  const cru = atob(r.dados), b = new Uint8Array(cru.length);
  for (let i = 0; i < cru.length; i++) b[i] = cru.charCodeAt(i);
  return new Blob([b], { type: r.tipo || "audio/mp4" });
}

// Começa a gravar. Devolve o gravador; null = este app não consegue (a página grava, como antes); erro com
// code "permissao" ou "ligacao" = não dá para gravar agora de jeito nenhum.
export async function gravarNativo({ limiteMs, aoPausar }) {
  const pl = plugin();
  if (!pl) return null;
  const g = { nativo: true, state: "recording", mimeType: "audio/mp4", nivel: 0, ondataavailable: null, onstop: null };
  const escutas = [];
  const soltar = () => escutas.forEach((e) => { try { e?.remove?.(); } catch {} });
  try {
    escutas.push(await pl.addListener("nivel", (d) => { g.nivel = Number(d?.n) || 0; }));
    escutas.push(await pl.addListener("pausou", (d) => { if (g.state !== "recording") return; g.state = "paused"; g.nivel = 0; aoPausar?.(Number(d?.ms) || 0, d?.motivo || ""); }));
    await pl.iniciar({ limiteMs });
  } catch (e) {
    soltar();
    if (e?.code === "permissao" || e?.code === "ligacao") throw e;
    return null;
  }
  let fila = Promise.resolve(); // pausa, continuação e fim na ordem em que a pessoa tocou
  const depois = (f) => (fila = fila.then(f, f));
  const acabar = (blob) => { soltar(); if (blob) g.ondataavailable?.({ data: blob }); g.onstop?.(); };
  g.fundo = () => { depois(() => pl.fundo().catch(() => {})); };
  g.requestData = () => {};
  g.pause = () => { g.state = "paused"; g.nivel = 0; depois(() => pl.pausar().catch(() => {})); };
  g.resume = () => {
    g.state = "recording";
    depois(() => pl.continuar().catch(() => { g.state = "paused"; aoPausar?.(0, "falhou"); }));
  };
  g.previa = async () => { await fila; return emBlob(await pl.previa()); };
  g.stop = () => { g.state = "inactive"; depois(() => pl.parar()).then((r) => acabar(emBlob(r)), () => acabar(null)); };
  g.descartar = () => { g.state = "inactive"; depois(() => pl.cancelar().catch(() => {})).then(() => acabar(null)); };
  return g;
}
