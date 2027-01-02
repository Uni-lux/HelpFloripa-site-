// =====================================================
// GPS do Help Floripa (02/01/2027): uma leitura só para corridas, "Como chegar", localização ao vivo e Help.
//  - criarFiltro: joga fora leitura velha, repetida, imprecisa ou impossível (salto), suaviza o tremido e segura o ponto parado.
//  - vigiarGps: lê sem parar, percebe quando o aparelho emudece, religa sozinho e avisa a tela (bom, fraco, perdido).
//  - criarTrajeto: encaixa a posição na rota sabendo por onde já passou (ruas de ida e volta não confundem) e diz se saiu dela.
// Nada aqui inventa posição: sem leitura boa, a última fica e a tela diz há quanto tempo.
// =====================================================
const RAD = Math.PI / 180;
export function metrosEntre(a, b) {
  const x = Math.sin((b.lat - a.lat) * RAD / 2) ** 2 + Math.cos(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.sin((b.lng - a.lng) * RAD / 2) ** 2;
  return 12742000 * Math.asin(Math.min(1, Math.sqrt(x)));
}
export function rumoEntre(a, b) {
  const y = Math.sin((b.lng - a.lng) * RAD) * Math.cos(b.lat * RAD);
  const x = Math.cos(a.lat * RAD) * Math.sin(b.lat * RAD) - Math.sin(a.lat * RAD) * Math.cos(b.lat * RAD) * Math.cos((b.lng - a.lng) * RAD);
  return ((Math.atan2(y, x) / RAD) + 360) % 360;
}
// Diferença entre dois rumos pelo lado mais curto (-180 a 180): de 350° para 10° são 20°, não uma volta inteira.
export const giro = (de, para) => ((para - de + 540) % 360 + 360) % 360 - 180;

// ---------- filtro ----------
const VEL_MAX = 60; // m/s (216 km/h): acima disso não é um veículo na rua
export function criarFiltro() {
  let ult = null, suspeitas = [], ancora = null, centro = null, foraDoRaio = 0, desvio = null, duvidaHora = false, velhas = 0, ultVelha = -Infinity;
  const aceitar = (n, vel, rumo, extra = {}) => { ult = { lat: n.lat, lng: n.lng, precisao: n.precisao, t: n.t, vel, rumo, variancia: n.precisao ** 2, ...extra }; suspeitas = []; return { ...ult }; };
  return {
    ultima: () => (ult ? { ...ult } : null),
    emDuvida: () => duvidaHora || suspeitas.length > 0, // recusou um salto (ou a hora) e espera a confirmação
    zerar() { ult = ancora = centro = null; suspeitas = []; foraDoRaio = 0; },
    // c = coords do navegador; t = hora da leitura. Devolve { lat, lng, precisao, vel, rumo, t, parado } ou null (ignorada).
    entrar(c, t, agora = Date.now()) {
      const lat = Number(c?.latitude), lng = Number(c?.longitude);
      if (c?.latitude == null || !Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180 || (lat === 0 && lng === 0)) return null;
      const acc = Number(c.accuracy), precisao = Math.max(3, Number.isFinite(acc) && acc > 0 ? acc : 50);
      // A hora da leitura vem do satélite e a de agora, do relógio do aparelho, que pode estar minutos errado. O desvio entre os
      // dois é o menor atraso já visto; "velha" é a que passa muito dele. Uma só não decide: a 1ª espera outra confirmar.
      if (!Number.isFinite(t)) t = agora - (desvio ?? 0);
      const atraso = agora - t;
      if (desvio == null ? Math.abs(atraso) > 30000 : atraso - desvio > 30000) {
        if (desvio == null) { desvio = atraso; duvidaHora = true; return null; }
        if (t > ultVelha) velhas++; ultVelha = t;
        if (velhas < 3) return null; // leitura guardada de antes
        desvio = atraso; // três diferentes com o mesmo atraso: foi o relógio do aparelho que mudou
      }
      duvidaHora = false; velhas = 0; ultVelha = -Infinity; desvio = Math.min(desvio ?? atraso, atraso); t += desvio;
      const gpsVel = Number.isFinite(c.speed) && c.speed >= 0 ? c.speed : null, gpsRumo = Number.isFinite(c.heading) && c.heading >= 0 ? c.heading % 360 : null;
      const n = { lat, lng, precisao, t };
      if (!ult) { ancora = centro = n; return aceitar(n, gpsVel || 0, gpsVel > 1.5 ? gpsRumo : null, { parado: !(gpsVel > .8) }); }
      const dt = (t - ult.t) / 1000;
      if (dt <= 0) return null; // repetida ou fora de ordem
      // A posição da antena ou do Wi-Fi não passa na frente de um GPS bom de agora.
      if (precisao > Math.max(50, ult.precisao * 3) && dt < 15) return null;
      // Num túnel só sobra a antena (centenas de metros de erro): melhor ficar no último lugar e avisar do que passear pelo bairro.
      if (precisao > Math.max(150, ult.precisao * 2) && dt < 120) return null;
      const d = metrosEntre(ult, n);
      // Salto impossível: só vale se as próximas leituras confirmarem o lugar novo (saiu de um túnel, trocou de antena).
      const vmax = dt <= 6 ? Math.min(VEL_MAX, Math.max(25, Math.max(ult.vel || 0, gpsVel || 0) + 15)) : VEL_MAX;
      if (d > vmax * dt + precisao + Math.min(ult.precisao, 60)) {
        const s = suspeitas.at(-1);
        if (s && metrosEntre(s, n) > VEL_MAX * Math.max(.5, (t - s.t) / 1000) + precisao + s.precisao) suspeitas = [];
        suspeitas.push(n);
        if (suspeitas.length < 3) return null;
        ancora = centro = n; return aceitar(n, gpsVel || 0, gpsRumo ?? ult.rumo, { parado: false, salto: true });
      }
      // Parado: o GPS treme alguns metros em volta. Sem sair de um círculo por 8 s, está parado; e só volta a andar com a
      // velocidade do aparelho, duas leituras seguidas fora do círculo ou uma bem longe.
      const raio = Math.max(6, Math.min(25, precisao * (ult.parado ? 1 : .7))), dc = metrosEntre(centro, n), andando = gpsVel != null && gpsVel >= 1;
      let parado = false;
      if (ult.parado) { foraDoRaio = dc >= raio ? foraDoRaio + 1 : 0; parado = !andando && foraDoRaio < 2 && dc < raio * 2; }
      else if (dc < raio && !andando) parado = t - centro.t >= 8000;
      if (!parado && (dc >= raio || andando)) { centro = n; foraDoRaio = 0; }
      if (parado) {
        if (!ult.parado) centro = { lat: ult.lat, lng: ult.lng, t: centro.t };
        const melhor = precisao < ult.precisao * .6; // leitura bem mais precisa corrige o lugar
        if (melhor) centro = { ...n, t: centro.t };
        return aceitar({ lat: melhor ? lat : ult.lat, lng: melhor ? lng : ult.lng, precisao: Math.min(precisao, ult.precisao * 1.05), t }, 0, ult.rumo, { parado: true });
      }
      // Filtro de Kalman simples: quanto mais rápido e mais preciso, mais a leitura nova manda.
      const vel = gpsVel ?? (ult.vel ? ult.vel * .5 + d / dt * .5 : d / dt);
      const incerto = ult.variancia + dt * Math.max(3, vel) ** 2, k = incerto / (incerto + precisao ** 2);
      const p = { lat: ult.lat + (lat - ult.lat) * k, lng: ult.lng + (lng - ult.lng) * k, precisao, t };
      let rumo = ult.rumo;
      if (gpsRumo != null && gpsVel >= 1.5) { rumo = gpsRumo; ancora = p; }
      else if (!ancora || metrosEntre(ancora, p) >= Math.max(8, Math.min(30, precisao * .6))) { if (ancora) rumo = rumoEntre(ancora, p); ancora = p; }
      const r = aceitar(p, Math.min(VEL_MAX, vel), rumo, { parado: false });
      ult.variancia = (1 - k) * incerto;
      return r;
    }
  };
}

// ---------- leitura contínua ----------
// aoMover(pos) a cada leitura boa · aoSinal("bom" | "fraco" | "perdido") quando muda · aoErro(erro) sem permissão ou sem nenhuma leitura.
export function vigiarGps({ aoMover, aoSinal = () => {}, aoErro = () => {}, silencioMs = 20000 }) {
  const geo = navigator.geolocation, filtro = criarFiltro();
  let id = null, fim = false, ouviu = Date.now(), sinal = "", negado = false, conferindo = false, permissao = null, pergunta = 0, aceitaEm = 0, lidas = 0;
  const dizer = (s) => { if (s !== sinal && !fim) { sinal = s; aoSinal(s); } };
  const chegou = (p) => {
    if (fim) return;
    ouviu = Date.now(); negado = false;
    const r = filtro.entrar(p.coords, p.timestamp);
    if (r) { aceitaEm = Date.now(); aoMover(r); }
    else if (filtro.emDuvida()) {
      clearTimeout(pergunta); pergunta = setTimeout(conferir, 1000);
      // Sem nenhuma outra resposta (parado, o aparelho pode não mandar mais nada): vale a única que existe.
      if (!filtro.ultima()) { const n = ++lidas; setTimeout(() => { if (!fim && n === lidas && !filtro.ultima()) chegou(p); }, 3000); }
    } // pergunta de novo já, para confirmar ou descartar
    const u = filtro.ultima(); // lê, mas nada presta há um tempo: também é sinal fraco
    dizer(!u || u.precisao > 100 || Date.now() - aceitaEm > silencioMs ? "fraco" : "bom");
  };
  const falhou = (e) => {
    if (fim) return;
    if (e?.code === 1) { negado = true; dizer("perdido"); aoErro(e); return; }
    if (!filtro.ultima()) aoErro(e); else if (Date.now() - ouviu > silencioMs) dizer("perdido");
  };
  const ligar = () => {
    if (fim || !geo) return;
    if (id != null) geo.clearWatch(id);
    id = geo.watchPosition(chegou, falhou, { enableHighAccuracy: true, maximumAge: 1000, timeout: 20000 });
  };
  // Parado, alguns aparelhos não mandam nada: silêncio não é defeito. Pergunta na hora; sem resposta, avisa e religa.
  const conferir = () => {
    if (fim || negado || conferindo || document.hidden) return;
    conferindo = true;
    geo.getCurrentPosition((p) => { conferindo = false; chegou(p); }, (e) => { conferindo = false; falhou(e); if (!fim && e?.code !== 1) { dizer("perdido"); ligar(); } }, { enableHighAccuracy: true, maximumAge: 0, timeout: 12000 });
  };
  const relogio = setInterval(() => { if (Date.now() - ouviu > silencioMs) conferir(); }, 5000);
  // Voltou para a tela: o navegador e o app suspendem o GPS com ela escondida.
  const voltou = () => { if (!document.hidden && !fim && !negado) { conferindo = false; ligar(); conferir(); } };
  const liberou = () => { if (permissao?.state === "granted" && negado) { negado = false; ligar(); } };
  if (!geo) { clearInterval(relogio); setTimeout(() => !fim && aoErro({ code: 0 })); }
  else {
    ligar(); document.addEventListener("visibilitychange", voltou);
    navigator.permissions?.query?.({ name: "geolocation" }).then((p) => { if (fim) return; permissao = p; p.addEventListener?.("change", liberou); }).catch(() => {});
  }
  return {
    ultima: () => filtro.ultima(),
    parar() { if (fim) return; fim = true; clearInterval(relogio); clearTimeout(pergunta); document.removeEventListener("visibilitychange", voltou); permissao?.removeEventListener?.("change", liberou); if (id != null) geo.clearWatch(id); id = null; }
  };
}

// ---------- posição na rota ----------
// pontos = [[lat, lng]...]. Cada `casar(p)` devolve { m: metros fora da linha, s: metros já andados, falta, ponto, rumo, fora }.
// "fora" só vira true depois de 3 leituras seguidas e 5 s longe da linha: um tremido não refaz a rota.
export function criarTrajeto(pontos) {
  const o = { lat: pontos[0][0], lng: pontos[0][1] }, kx = 111320 * Math.cos(o.lat * RAD), ky = 110574;
  const xy = pontos.map(([lat, lng]) => [(lng - o.lng) * kx, (lat - o.lat) * ky]), ac = [0];
  for (let i = 1; i < xy.length; i++) ac.push(ac[i - 1] + Math.hypot(xy[i][0] - xy[i - 1][0], xy[i][1] - xy[i - 1][1]));
  const total = ac.at(-1);
  let atual = null, antes = null, longe = 0, longeDesde = 0;
  const em = (s) => { // ponto, trecho e rumo a "s" metros do começo
    s = Math.max(0, Math.min(total, s));
    let a = 0, b = ac.length - 1; while (b - a > 1) { const m = (a + b) >> 1; if (ac[m] <= s) a = m; else b = m; }
    const c = ac[a + 1] - ac[a] || 1, t = (s - ac[a]) / c, x = xy[a][0] + (xy[a + 1][0] - xy[a][0]) * t, y = xy[a][1] + (xy[a + 1][1] - xy[a][1]) * t;
    return { lat: o.lat + y / ky, lng: o.lng + x / kx, i: a, rumo: (Math.atan2(xy[a + 1][0] - xy[a][0], xy[a + 1][1] - xy[a][1]) / RAD + 360) % 360 };
  };
  const procurar = (p, comMemoria) => {
    const x = (p.lng - o.lng) * kx, y = (p.lat - o.lat) * ky, andou = antes ? metrosEntre(antes, p) : 0;
    let melhor = null;
    for (let i = 0; i < xy.length - 1; i++) {
      const dx = xy[i + 1][0] - xy[i][0], dy = xy[i + 1][1] - xy[i][1], l2 = dx * dx + dy * dy; if (!l2) continue;
      const t = Math.max(0, Math.min(1, ((x - xy[i][0]) * dx + (y - xy[i][1]) * dy) / l2)), m = Math.hypot(xy[i][0] + dx * t - x, xy[i][1] + dy * t - y), s = ac[i] + Math.sqrt(l2) * t;
      let custo = m;
      if (comMemoria && atual) {
        const volta = atual.s - 25 - s, adiante = s - atual.s - (andou * 1.6 + 60);
        if (volta > 0) custo += Math.min(80, volta * .5); // a rota não anda para trás
        if (adiante > 0) custo += Math.min(80, adiante * .15); // nem pula um pedaço
        custo += Math.min(30, Math.abs(s - atual.s - andou) * .08); // na dúvida, o lugar que combina com o quanto andou
      }
      if (comMemoria && !atual) custo += Math.min(30, s * .01); // começou agora: ida e volta que acaba onde começa
      if (p.rumo != null && p.vel > 2 && Math.abs(giro(Math.atan2(dx, dy) / RAD, p.rumo)) > 110) custo += 40; // a outra mão da mesma rua
      if (!melhor || custo < melhor.custo) melhor = { custo, m, s };
    }
    return melhor || { m: Infinity, s: 0 };
  };
  return {
    total, em, pontos,
    onde: () => atual,
    // Onde fica um ponto da própria rota (as viradas), sem mexer na memória de quem anda.
    de: (p) => procurar({ lat: p.lat, lng: p.lng }, false).s,
    restante: (s) => { const e = em(s); return [[e.lat, e.lng], ...pontos.slice(e.i + 1)]; },
    casar(p, agora = Date.now()) {
      const r = procurar(p, true), limite = 30 + Math.min(40, p.precisao || 0);
      if (r.m > limite) { longe++; longeDesde ||= agora; } else { longe = 0; longeDesde = 0; }
      const e = em(r.s);
      antes = { lat: p.lat, lng: p.lng };
      const res = { m: r.m, s: r.s, falta: total - r.s, ponto: { lat: e.lat, lng: e.lng }, i: e.i, rumo: e.rumo, naRota: r.m <= limite, fora: longe >= 3 && agora - longeDesde >= 5000 };
      if (res.naRota) atual = { s: r.s };
      return res;
    }
  };
}
