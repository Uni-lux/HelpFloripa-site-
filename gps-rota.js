// =====================================================
// Quem anda no mapa (02/01/2027): o carrinho de quem leva, na tela de quem pediu e na de quem dirige.
// Encaixa a posição na rota (gps.js), anda pelas ruas sem parar entre uma leitura e outra, apaga o pedaço já feito,
// calcula quanto falta pela própria rota e refaz o caminho só quando a pessoa sai dele (ou a cada 5 min, pelo trânsito).
// =====================================================
import { criarTrajeto, metrosEntre } from "./gps.js?v=1";
const VALE = 5 * 60000, FORA_MIN = 8000;

// mapa = api do criarMapa (pode faltar) · nome = marcador já criado · buscar(de, alvo) → { pontos, km, min, real }
// ritmo = de quanto em quanto tempo (ms) as posições costumam chegar.
// aoMudar({ real, falta (m), min, rota }) a cada posição ou rota nova.
export function acompanharNaRota({ mapa, nome, buscar, ritmo = 1000, aoMudar = () => {}, aoRota = () => {} }) {
  let chave = "", alvo = null, rota = null, traj = null, s = 0, pos = null, vez = 0, pedindo = false, buscadaEm = 0, espera = FORA_MIN, chegadaEm = 0, cadencia = ritmo, fim = false;
  const estado = () => {
    if (!pos || !alvo) return null;
    if (traj) return { real: true, falta: Math.max(0, traj.total - s), min: rota.min * Math.max(0, traj.total - s) / (traj.total || 1), rota };
    return { real: false, falta: metrosEntre(pos, alvo), min: null, rota };
  };
  async function tracar() {
    if (pedindo || fim || !pos || !alvo) return;
    pedindo = true; buscadaEm = Date.now(); const n = ++vez, de = { ...pos }, para = alvo;
    let r = null; try { r = await buscar(de, para); } catch {}
    if (fim || n !== vez) return; // mudou a etapa no meio: a busca nova cuida
    pedindo = false;
    if (!r?.real || !(r.pontos?.length > 1)) {
      espera = Math.min(60000, espera * 2); // sem serviço de rota: tenta de novo cada vez mais devagar
      if (!traj) { rota = r; mapa?.desenharRota(r?.pontos || [[de.lat, de.lng], [para.lat, para.lng]], { reta: true }); aoMudar(estado()); aoRota(r); }
      return;
    }
    espera = FORA_MIN; rota = r; traj = criarTrajeto(r.pontos); s = traj.casar(pos).s;
    mapa?.desenharRota(traj.restante(s)); aoRota(r); aoMudar(estado());
  }
  return {
    estado,
    // p = { lat, lng, rumo?, vel?, precisao? }; destino e etapa (mudou = rota nova).
    andar(p, destino, etapa) {
      if (fim || !p || !destino) return;
      const k = `${etapa}|${destino.lat},${destino.lng}`, agora = Date.now(), primeira = !pos;
      if (chegadaEm && agora - chegadaEm < 60000) cadencia = cadencia * .5 + Math.max(ritmo * .8, Math.min(7000, agora - chegadaEm)) * .5;
      chegadaEm = agora;
      const ms = primeira ? 0 : Math.max(700, Math.min(7000, cadencia * 1.2)); // chega ao ponto quando vem a próxima leitura: não para no meio
      pos = { lat: p.lat, lng: p.lng, rumo: Number.isFinite(p.rumo) && p.vel > 1 ? p.rumo : null, vel: p.vel || 0, precisao: p.precisao || 15 };
      if (k !== chave) { chave = k; alvo = { lat: destino.lat, lng: destino.lng }; vez++; pedindo = false; rota = null; traj = null; espera = FORA_MIN; buscadaEm = 0; }
      let fora = false;
      if (traj) {
        const c = traj.casar(pos, agora); fora = c.fora;
        if (c.naRota) { const de = s; s = c.s; mapa?.andarNaRota(nome, traj, Math.abs(s - de) > 1500 ? s : de, s, ms); }
        else mapa?.mover(nome, pos, { ms, rumo: Number.isFinite(p.rumo) ? p.rumo : undefined });
      } else mapa?.mover(nome, pos, { ms, rumo: Number.isFinite(p.rumo) ? p.rumo : undefined });
      const passou = agora - buscadaEm;
      if (!traj ? passou > (buscadaEm ? espera : 0) : (fora && passou > espera) || (passou > VALE && traj.total - s > 1000)) tracar();
      aoMudar(estado());
    },
    refazer() { buscadaEm = 0; return tracar(); },
    parar() { fim = true; vez++; }
  };
}
