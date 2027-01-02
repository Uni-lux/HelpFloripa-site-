// =====================================================
// Mapas: qual serviço usar (o único lugar que decide).
// Desenho do mapa e rotas: Mapbox, com volta automática para o OpenStreetMap/OSRM quando ele recusa ou a cota acaba.
// Busca de endereço: sempre o Nominatim (perto.js, rede.js, mapa-vivo.js) — a busca grátis do Mapbox proíbe guardar o
// resultado, e nós guardamos o ponto.
// O token pk. é público por natureza (aparece no navegador). NUNCA coloque aqui um token secreto (sk.).
// Sem token (vazio): tudo no OpenStreetMap/OSRM, como antes.
// Antes de cadastrar um cartão no Mapbox: ler _regras/MAPBOX-LEIA-ME.md (trocar por um token restrito ao domínio).
// =====================================================
export const MAPA = {
  mapboxToken: "pk.eyJ1IjoidW5pLWx1eCIsImEiOiJjbXlkcmFrOXUxMGUzMnhwMTVuN2diN3FyIn0.tQjwN8TZwtp1MxLGVJL75Q",
  estiloEscuro: "mapbox/dark-v11",
  estiloClaro: "mapbox/streets-v12"
};
// Só no endereço de verdade: teste e cópia local não gastam a cota (o teste liga com HF_MAPBOX_TESTE).
const noAr = /^(www\.)?helpfloripa\.com\.br$/.test(location.hostname) || (location.hostname === "127.0.0.1" && globalThis.HF_MAPBOX_TESTE === true);
// Cada serviço tem a sua cota: "mapa" (desenho) e "rotas". Recusou = fica fora por 30 minutos nesta sessão.
const PAUSA = 30 * 60000, pausa = { mapa: 0, rotas: 0 };
const chave = (s) => `hf-mapbox-pausa-${s}`;
export function usaMapbox(servico = "mapa") {
  if (!noAr || !/^pk\./.test(MAPA.mapboxToken || "")) return false;
  let ate = pausa[servico]; try { ate = Math.max(ate, Number(sessionStorage.getItem(chave(servico))) || 0); } catch {}
  const agora = Date.now();
  return agora >= ate || ate > agora + PAUSA; // (relógio do aparelho voltou: não fica preso)
}
export function pausarMapbox(servico) {
  pausa[servico] = Date.now() + PAUSA;
  try { sessionStorage.setItem(chave(servico), String(pausa[servico])); } catch {}
}
export const mapaEscuro = () => document.documentElement.dataset.theme === "dark";
// Quadrados de 512 px: cada um conta na cota, e assim são 4 vezes menos.
export const azulejoMapbox = (z, x, y) => `https://api.mapbox.com/styles/v1/${mapaEscuro() ? MAPA.estiloEscuro : MAPA.estiloClaro}/tiles/512/${z}/${x}/${y}@2x?access_token=${encodeURIComponent(MAPA.mapboxToken)}`;

// ---------- mapa parado (cartão do chat e lugar do Flash) ----------
// No app o cartão do chat é desenhado pelo Android, que só aceita imagens do OpenStreetMap (MsgMidia.enderecoOk).
const noApp = () => { try { return !!window.top.Capacitor?.isNativePlatform?.(); } catch { return false; } };
// Enche "meio" com os quadrados em volta do ponto (até rx/ry px do centro) e escreve o crédito em "cred".
export function encherMapaParado(meio, cred, la, lo, z, rx, ry) {
  la = Math.max(-85, Math.min(85, Number(la) || 0)); lo = Math.max(-180, Math.min(180, Number(lo) || 0)); // no polo (ou longe demais) a conta não tem fim e a página travava
  const mundo = 2 ** z * 256, rad = (la * Math.PI) / 180;
  const px = ((lo + 180) / 360) * mundo, py = ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * mundo;
  const montar = (mapbox) => {
    const t = mapbox ? 512 : 256, n = mundo / t, zt = mapbox ? z - 1 : z, imgs = [];
    for (let tx = Math.floor((px - rx) / t); tx <= Math.floor((px + rx) / t); tx++) {
      for (let ty = Math.max(0, Math.floor((py - ry) / t)); ty <= Math.min(n - 1, Math.floor((py + ry) / t)); ty++) {
        const img = document.createElement("img"); img.alt = ""; img.loading = "lazy"; img.decoding = "async"; img.draggable = false;
        img.onerror = () => {
          if (!mapbox || navigator.onLine === false) { img.remove(); return; } // sem internet: fica o fundo desenhado
          if (img.parentNode !== meio) return; // outro quadrado já trocou o mapa
          pausarMapbox("mapa"); montar(false);
        };
        const x = ((tx % n) + n) % n;
        img.src = mapbox ? azulejoMapbox(zt, x, ty) : `https://tile.openstreetmap.org/${zt}/${x}/${ty}.png`;
        img.style.cssText = `left:${tx * t - px}px;top:${ty * t - py}px;width:${t}px;height:${t}px`;
        imgs.push(img);
      }
    }
    meio.replaceChildren(...imgs);
    cred.textContent = mapbox ? "© Mapbox © OpenStreetMap" : "© OpenStreetMap";
    cred.parentNode?.querySelector(".mapbox-marca")?.remove();
    if (mapbox) { const m = document.createElement("img"); m.className = "mapbox-marca"; m.src = "mapa/mapbox-logo.svg"; m.alt = "Mapbox"; m.draggable = false; m.style.cssText = "position:absolute;left:6px;bottom:4px;width:66px;height:auto"; cred.before(m); }
  };
  montar(usaMapbox("mapa") && !noApp());
}
