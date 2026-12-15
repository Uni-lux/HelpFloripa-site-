// Sons curtos do site (mensagem nova, aviso da equipe, pedido de corrida) — 16/12/2026.
// Antes cada página criava um AudioContext e o deixava ABERTO para sempre. No Android, um canal de som aberto junto com
// uma ligação faz o sistema misturar "som de mídia" com "som de chamada" e a voz da outra pessoa fica mais baixa
// (relato do dono: o áudio da ligação diminuía depois de desligar e ligar de novo). Agora cada som abre o canal, toca e
// FECHA logo depois, e nada toca durante uma ligação (em qualquer janela do site).
export function emLigacao() {
  try { if (window.__hfEmChamada) return true; } catch {}
  try { const c = window.top.__hfLig; return !!(c && c.emChamada && !c.emChamada.closed && c.emChamada.__hfEmChamada); } catch { return false; }
}

// notas: [[frequência, atraso em s], ...]; volume de 0 a 1 (pico de cada nota); dur: duração de cada nota em s.
export function bip(notas, { volume = 0.12, dur = 0.2, tipo = "sine", linear = false } = {}) {
  if (emLigacao()) return;
  if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; // o navegador só deixa tocar depois de um toque
  let ctx;
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
  try {
    const t = ctx.currentTime;
    let fim = 0;
    notas.forEach(([f, a]) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = tipo; o.frequency.value = f;
      if (linear) { g.gain.setValueAtTime(0, t + a); g.gain.linearRampToValueAtTime(volume, t + a + 0.02); }
      else { g.gain.setValueAtTime(0.0001, t + a); g.gain.exponentialRampToValueAtTime(volume, t + a + 0.02); }
      g.gain.exponentialRampToValueAtTime(0.0001, t + a + dur - 0.02);
      o.connect(g).connect(ctx.destination); o.start(t + a); o.stop(t + a + dur);
      fim = Math.max(fim, a + dur);
    });
    setTimeout(() => { try { ctx.close(); } catch {} }, Math.ceil(fim * 1000) + 250);
  } catch { try { ctx.close(); } catch {} }
}
