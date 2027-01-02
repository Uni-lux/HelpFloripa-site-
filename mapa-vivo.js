// =====================================================
// Mapa ao vivo (entregas e corridas): mapa que arrasta e dá zoom, marcadores que andam suaves, rota desenhada,
// busca de endereço e rota pela rua. Usa o Leaflet (mapa/leaflet.js, BSD-2) e o serviço de mapa de mapa-config.js
// (Mapbox no desenho e nas rotas, com volta para OpenStreetMap/OSRM; busca de endereço sempre no Nominatim).
// =====================================================
import { MAPA, usaMapbox, pausarMapbox, mapaEscuro as escuro, azulejoMapbox } from "./mapa-config.js?v=2";

import { metrosEntre, rumoEntre, giro } from "./gps.js?v=1";
export { metrosEntre, rumoEntre };

let carregando = null;
export function carregarLeaflet() {
  if (window.L?.map) return Promise.resolve(window.L);
  if (carregando) return carregando;
  carregando = new Promise((ok, erro) => {
    if (!document.querySelector('link[data-leaflet]')) {
      for (const href of ["mapa/leaflet.css?v=1", "mapa/mapa-vivo.css?v=3"]) {
        const l = document.createElement("link"); l.rel = "stylesheet"; l.href = href; l.dataset.leaflet = "";
        document.head.appendChild(l);
      }
    }
    const s = document.createElement("script"); s.src = "mapa/leaflet.js?v=1"; s.async = true;
    s.onload = () => (window.L?.map ? ok(window.L) : erro(new Error("mapa")));
    s.onerror = () => { carregando = null; erro(new Error("Não foi possível carregar o mapa.")); };
    document.head.appendChild(s);
  });
  return carregando;
}

// ---------- desenhos dos marcadores ----------
const SVG = {
  moto: '<path d="M5 17.5a2.5 2.5 0 105 0 2.5 2.5 0 00-5 0zM14 17.5a2.5 2.5 0 105 0 2.5 2.5 0 00-5 0z"/><path d="M10 17.5h4l2-5h-4l-1.5-3H8M16 12.5l-1.5-4H17"/>',
  carro: '<path d="M5 16V12l1.8-4.2A2 2 0 018.6 6.5h6.8a2 2 0 011.8 1.3L19 12v4"/><rect x="3.5" y="11.5" width="17" height="5" rx="1.6"/><circle cx="7.5" cy="16.8" r="1.5"/><circle cx="16.5" cy="16.8" r="1.5"/>',
  bike: '<circle cx="6" cy="16" r="3.2"/><circle cx="18" cy="16" r="3.2"/><path d="M6 16l4-7h5l3 7M10 9l-1.5-2.5H7M12.5 16l2.5-7"/>',
  utilitario: '<path d="M3 7h11v9H3zM14 10h4l3 3v3h-7z"/><circle cx="7" cy="17" r="1.7"/><circle cx="17" cy="17" r="1.7"/>',
  pacote: '<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9z"/><path d="M4 7.5l8 4.5 8-4.5M12 12v9"/>',
  pessoa: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20a7 7 0 0114 0"/>'
};
export const svgIcone = (n, cls = "mv-svg") => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true">${SVG[n] || SVG.pacote}</svg>`;

function icone(L, tipo, extra = {}) {
  let html = "", tam = [36, 36], ancora = [18, 18];
  if (tipo === "origem" || tipo === "destino") {
    html = `<span class="mv-pino ${tipo}"><b>${tipo === "origem" ? "A" : "B"}</b></span>`;
    tam = [34, 44]; ancora = [17, 42];
  } else if (tipo === "eu") {
    html = '<span class="mv-eu"><i></i></span>'; tam = [22, 22]; ancora = [11, 11];
  } else if (tipo === "veiculo") {
    html = `<span class="mv-veic ${extra.classe || ""}" style="--rumo:${extra.rumo || 0}deg">${svgIcone(extra.veiculo || "carro")}${extra.rotulo ? `<em>${extra.rotulo}</em>` : ""}</span>`;
    tam = [40, 40]; ancora = [20, 20];
  } else if (tipo === "pacote") {
    html = `<span class="mv-veic pacote">${svgIcone("pacote")}</span>`;
  }
  return L.divIcon({ html, className: "mv-icone", iconSize: tam, iconAnchor: ancora });
}

const CRED_OSM = '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';
function camadaDeAzulejos(L, mapbox) {
  if (mapbox) {
    return L.tileLayer(azulejoMapbox("{z}", "{x}", "{y}"), {
      tileSize: 512, zoomOffset: -1, minZoom: 1, maxZoom: 20,
      attribution: `© <a href="https://www.mapbox.com/about/maps/" target="_blank" rel="noopener">Mapbox</a> ${CRED_OSM} <a href="https://www.mapbox.com/contribute/" target="_blank" rel="noopener">Melhorar este mapa</a>`
    });
  }
  return L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, className: "mv-osm", attribution: CRED_OSM });
}
// A marca do Mapbox no canto é exigida por eles quando o mapa é deles.
function marcaMapbox(L) {
  const c = L.control({ position: "bottomleft" });
  c.onAdd = () => { const a = L.DomUtil.create("a", "mv-mapbox"); a.href = "https://www.mapbox.com/"; a.target = "_blank"; a.rel = "noopener"; a.setAttribute("aria-label", "Mapbox"); const i = document.createElement("img"); i.src = "mapa/mapbox-logo.svg"; i.alt = ""; i.draggable = false; a.appendChild(i); return a; };
  return c;
}

// Cria o mapa num elemento. Devolve um objeto com as ações que as telas usam.
export async function criarMapa(alvo, { centro = { lat: -27.5954, lng: -48.548 }, zoom = 14 } = {}) {
  const L = await carregarLeaflet();
  alvo.classList.add("mv-mapa");
  const map = L.map(alvo, { zoomControl: false, attributionControl: true, center: [centro.lat, centro.lng], zoom, tap: true });
  map.attributionControl.setPrefix(false);
  let azulejos = null, marca = null;
  const porAzulejos = () => {
    const mapbox = usaMapbox("mapa");
    if (azulejos) map.removeLayer(azulejos);
    if (marca) { marca.remove(); marca = null; }
    const camada = azulejos = camadaDeAzulejos(L, mapbox);
    if (mapbox) {
      marca = marcaMapbox(L).addTo(map);
      // O Mapbox recusou (cota, chave) ou está fora: 3 quadrados seguidos com erro, com internet, e o mapa volta ao OpenStreetMap.
      let erros = 0;
      camada.on("tileload", () => { erros = 0; });
      camada.on("tileerror", () => {
        if (azulejos !== camada || navigator.onLine === false || ++erros < 3) return;
        pausarMapbox("mapa"); setTimeout(() => { if (azulejos === camada && map._loaded) porAzulejos(); }, 0);
      });
    }
    camada.addTo(map);
  };
  porAzulejos();
  // Tema trocado: no Mapbox troca o estilo; no OpenStreetMap o CSS escurece os azulejos.
  const obs = new MutationObserver(() => { if (marca) porAzulejos(); });
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  const marcas = new Map();
  let rota = null, rotaFundo = null, solto = false;
  map.on("dragstart", () => { solto = true; });
  alvo.addEventListener("wheel", () => { solto = true; }, { passive: true });
  alvo.addEventListener("touchstart", (e) => { if (e.touches.length > 1) solto = true; }, { passive: true });

  let ro = null;
  const api = {
    L, map,
    // Marcador com nome (cria ou move).
    marcar(nome, tipo, pos, extra = {}) {
      if (!pos) { api.tirar(nome); return null; }
      let m = marcas.get(nome);
      if (m && m._tipo === tipo) { m.setLatLng([pos.lat, pos.lng]); if (tipo === "veiculo") api.girar(nome, extra.rumo); return m; }
      api.tirar(nome);
      m = L.marker([pos.lat, pos.lng], { icon: icone(L, tipo, extra), keyboard: false, zIndexOffset: tipo === "veiculo" ? 600 : tipo === "eu" ? 400 : 500 }).addTo(map);
      m._tipo = tipo; m._pos = { ...pos };
      marcas.set(nome, m);
      return m;
    },
    tirar(nome) { const m = marcas.get(nome); if (m) { m._anim && cancelAnimationFrame(m._anim); map.removeLayer(m); marcas.delete(nome); } },
    tirarTodosMenos(nomes) { [...marcas.keys()].forEach((k) => { if (!nomes.includes(k)) api.tirar(k); }); },
    nomes: () => [...marcas.keys()],
    girar(nome, rumo) {
      const el = marcas.get(nome)?.getElement()?.querySelector(".mv-veic");
      if (!el || !Number.isFinite(rumo)) return;
      const de = parseFloat(el.style.getPropertyValue("--rumo")) || 0;
      el.style.setProperty("--rumo", `${Math.round(de + giro(de, rumo))}deg`); // pelo lado mais curto
    },
    // Anda até a posição nova em `ms` (o GPS chega aos saltos; aqui o carrinho desliza).
    mover(nome, pos, { ms = 1800, rumo } = {}) {
      const m = marcas.get(nome);
      if (!m || !pos) return;
      const de = m.getLatLng(), para = L.latLng(pos.lat, pos.lng);
      if (Number.isFinite(rumo)) api.girar(nome, rumo);
      else if (de.distanceTo(para) > 3) api.girar(nome, rumoEntre({ lat: de.lat, lng: de.lng }, pos));
      if (m._anim) cancelAnimationFrame(m._anim);
      const t0 = performance.now(), reduzido = matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduzido || document.hidden || !(ms > 0) || de.distanceTo(para) > 3000) { m.setLatLng(para); return; }
      const passo = (t) => {
        const k = Math.min(1, (t - t0) / ms), x = k; // passo igual o tempo todo: as leituras se emendam sem parar e andar
        m.setLatLng([de.lat + (para.lat - de.lat) * x, de.lng + (para.lng - de.lng) * x]);
        if (k < 1) m._anim = requestAnimationFrame(passo); else m._anim = null;
      };
      m._anim = requestAnimationFrame(passo);
    },
    // Anda pela rota de `de` a `ate` (metros desde o começo, gps.js), virando com a rua e apagando o pedaço já feito.
    andarNaRota(nome, traj, de, ate, ms) {
      const m = marcas.get(nome); if (!m) return;
      if (m._anim) { cancelAnimationFrame(m._anim); m._anim = null; if (m._traj === traj && Number.isFinite(m._s)) de = m._s; } // ainda vinha andando: continua de onde está
      m._traj = traj;
      const por = (s, linha) => { const e = traj.em(s); m._s = s; m.setLatLng([e.lat, e.lng]); if (ate > de + 1 || linha === 2) api.girar(nome, e.rumo); if (linha) api.encurtarRota(traj.restante(s)); };
      if (!(ms > 0) || document.hidden || matchMedia("(prefers-reduced-motion: reduce)").matches) { por(ate, 1); return; }
      const t0 = performance.now(); let linhaEm = 0;
      const passo = (t) => {
        const k = Math.max(0, Math.min(1, (t - t0) / ms)), linha = k === 1 || t - linhaEm > 120; if (linha) linhaEm = t;
        por(de + (ate - de) * k, linha);
        m._anim = k < 1 ? requestAnimationFrame(passo) : null;
      };
      m._anim = requestAnimationFrame(passo);
    },
    encurtarRota(pontos) { if (pontos.length > 1) { rotaFundo?.setLatLngs(pontos); rota?.setLatLngs(pontos); } },
    posicao(nome) { const p = marcas.get(nome)?.getLatLng(); return p ? { lat: p.lat, lng: p.lng } : null; },
    // Linha da rota (com uma borda por baixo, como nos apps de mapa).
    desenharRota(pontos, { cor, reta = false } = {}) {
      api.tirarRota();
      if (!Array.isArray(pontos) || pontos.length < 2) return;
      if (!reta) rotaFundo = L.polyline(pontos, { color: escuro() ? "#001a24" : "#ffffff", weight: 9, opacity: .9, lineCap: "round", interactive: false }).addTo(map);
      rota = L.polyline(pontos, { color: cor || "#00adee", weight: 5, opacity: 1, lineCap: "round", interactive: false, className: "mv-rota", ...(reta ? { dashArray: "2 11" } : {}) }).addTo(map);
    },
    tirarRota() { if (rota) map.removeLayer(rota); if (rotaFundo) map.removeLayer(rotaFundo); rota = rotaFundo = null; },
    // Enquadra os pontos deixando espaço para o painel de baixo.
    enquadrar(pontos, { baixo = 0, cima = 70, zoomMax = 16 } = {}) {
      const ok = pontos.filter(Boolean).map((p) => [p.lat, p.lng]);
      if (!ok.length) return;
      if (ok.length === 1) { map.setView(ok[0], Math.min(zoomMax, 16), { animate: true }); return; }
      map.fitBounds(L.latLngBounds(ok), { paddingTopLeft: [document.body.classList.contains("ent") && innerWidth >= 900 ? 460 : 40, cima], paddingBottomRight: [40, baixo + 30], maxZoom: zoomMax, animate: true });
    },
    // A pessoa mexeu no mapa: as telas param de puxar a câmera até ela tocar em "minha posição".
    get solto() { return solto; }, prender() { solto = false; },
    // Os pontos estão à vista (fora do painel de baixo e das beiradas)?
    aVista(pontos, { baixo = 0 } = {}) {
      const t = map.getSize(); return pontos.filter(Boolean).every((p) => { const q = map.latLngToContainerPoint([p.lat, p.lng]); return q.x > 30 && q.x < t.x - 30 && q.y > 60 && q.y < t.y - baixo - 20; });
    },
    centro: () => { const c = map.getCenter(); return { lat: c.lat, lng: c.lng }; },
    irPara(pos, zoom) { if (pos) map.setView([pos.lat, pos.lng], zoom || map.getZoom(), { animate: true }); },
    // Raio de busca (círculo que pulsa enquanto procura).
    radar(pos, km) {
      api.tirarRadar();
      if (!pos) return;
      api._radar = L.circle([pos.lat, pos.lng], { radius: km * 1000, color: "#00adee", weight: 1.5, fillColor: "#00adee", fillOpacity: .07, className: "mv-radar", interactive: false }).addTo(map);
    },
    tirarRadar() { if (api._radar) map.removeLayer(api._radar); api._radar = null; },
    ajustar() { map.invalidateSize(); },
    destruir() {
      obs.disconnect(); ro?.disconnect();
      map._animatingZoom = false; // fechou no meio da animação: o fim dela procurava um mapa que não existe mais (erro)
      try { map.stop(); } catch {}
      map.remove();
    }
  };
  // O mapa muda de tamanho quando o painel de baixo sobe/desce.
  if ("ResizeObserver" in window) { ro = new ResizeObserver(() => map.invalidateSize()); ro.observe(alvo); }
  return api;
}


// ---------- serviços de mapa (com limite de tempo e guardados por um tempo) ----------
async function buscarJson(url, ms = 7000) {
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), ms);
  try { const r = await fetch(url, { signal: ctrl.signal }); if (!r.ok) throw Object.assign(new Error("http " + r.status), { status: r.status }); return await r.json(); }
  finally { clearTimeout(t); }
}
// Chave recusada ou cota acabada: as próximas rotas vão direto para o serviço grátis. Erro de um pedido só (422, tempo) não desliga.
const recusou = (url, e) => { if (url.startsWith("https://api.mapbox.com/") && [401, 403, 429].includes(e?.status)) pausarMapbox("rotas"); };
const cacheRotas = new Map();
// Rota pela rua: { pontos: [[lat,lng]...], km, min, real } — sem o serviço, linha reta × 1,3 (real: false).
export async function buscarRota(a, b, veiculo = "carro") {
  const chave = `${a.lat.toFixed(4)},${a.lng.toFixed(4)}>${b.lat.toFixed(4)},${b.lng.toFixed(4)}:${veiculo}`;
  if (cacheRotas.has(chave)) return cacheRotas.get(chave);
  let res = null, doMapbox = false;
  const urls = [`https://router.project-osrm.org/route/v1/driving/${a.lng},${a.lat};${b.lng},${b.lat}?overview=full&geometries=geojson`];
  if (usaMapbox("rotas")) urls.unshift(`https://api.mapbox.com/directions/v5/mapbox/${veiculo === "bike" ? "cycling" : "driving-traffic"}/${a.lng},${a.lat};${b.lng},${b.lat}?geometries=geojson&overview=full&access_token=${encodeURIComponent(MAPA.mapboxToken)}`);
  for (const u of urls) {
    try {
      const r = (await buscarJson(u))?.routes?.[0];
      if (!r) continue;
      res = { pontos: r.geometry.coordinates.map(([lo, la]) => [la, lo]), km: r.distance / 1000, min: r.duration / 60, real: true };
      doMapbox = u.startsWith("https://api.mapbox.com/"); break;
    } catch (e) { recusou(u, e); }
  }
  if (!res) {
    const { distanciaKm } = await import("./corridas-base.js?v=1");
    const km = distanciaKm(a, b) * 1.3;
    res = { pontos: [[a.lat, a.lng], [b.lat, b.lng]], km, min: km / 24 * 60, real: false };
  } else {
    // Moto e bike andam diferente do carro no trânsito.
    if (veiculo === "moto") res.min *= .85;
    if (veiculo === "bike" && !doMapbox) res.min = res.km / 14 * 60;
    if (cacheRotas.size > 60) cacheRotas.clear();
    cacheRotas.set(chave, res);
  }
  return res;
}

// ---------- Percurso com o passo a passo (Como chegar do chat, 23/12/2026) ----------
// { pontos, km, min, real, passos: [{ texto, m, lat, lng, virar }] }. Modos: carro | moto | pe | bike.
// Primeiro o Mapbox; sem ele, carro no OSRM e, se falhar (e para a pé e bicicleta), o servidor do FOSSGIS (OpenStreetMap).
const RUMO_OSRM = { left: "à esquerda", right: "à direita", "slight left": "levemente à esquerda", "slight right": "levemente à direita", "sharp left": "bem à esquerda", "sharp right": "bem à direita", straight: "em frente", uturn: "retorno" };
export function textoDoPasso(p) {
  const m = p?.maneuver || {}, rua = String(p?.name || p?.ref || "").slice(0, 80), mod = m.modifier || "", r = RUMO_OSRM[mod] || "em frente";
  const em = rua ? ` na ${rua}` : "", por = rua ? ` pela ${rua}` : "";
  if (m.type === "depart") return rua ? `Comece pela ${rua}` : "Comece o caminho";
  if (m.type === "arrive") return "Você chegou";
  if (["roundabout", "rotary"].includes(m.type)) return `Na rotatória, pegue a ${m.exit ? m.exit + "ª" : "próxima"} saída${rua ? ` para a ${rua}` : ""}`;
  if (["exit roundabout", "exit rotary"].includes(m.type)) return `Saia da rotatória${em}`;
  if (mod === "uturn") return `Faça o retorno${em}`;
  if (m.type === "merge") return `Entre na via${rua ? `: ${rua}` : ""}`;
  if (m.type === "on ramp") return `Pegue o acesso ${mod && mod !== "straight" ? r : "em frente"}${rua ? ` para a ${rua}` : ""}`;
  if (m.type === "off ramp") return `Pegue a saída ${mod && mod !== "straight" ? r : "em frente"}${rua ? ` para a ${rua}` : ""}`;
  if (m.type === "fork") return `Mantenha-se ${r}${em}`;
  if (mod === "straight" || !mod || (m.type === "new name" && /slight/.test(mod))) return `Siga em frente${por}`;
  return `${/slight/.test(mod) ? "Siga" : "Vire"} ${r}${em}`;
}
const cachePerc = new Map();
export async function buscarPercurso(a, b, modo = "carro") {
  const chave = `${a.lat.toFixed(4)},${a.lng.toFixed(4)}>${b.lat.toFixed(4)},${b.lng.toFixed(4)}:${modo}`;
  if (cachePerc.has(chave)) return cachePerc.get(chave);
  const trecho = `${a.lng},${a.lat};${b.lng},${b.lat}?overview=full&geometries=geojson&steps=true`;
  const gratis = modo === "pe" ? [`https://routing.openstreetmap.de/routed-foot/route/v1/driving/${trecho}`]
    : modo === "bike" ? [`https://routing.openstreetmap.de/routed-bike/route/v1/driving/${trecho}`]
    : [`https://router.project-osrm.org/route/v1/driving/${trecho}`, `https://routing.openstreetmap.de/routed-car/route/v1/driving/${trecho}`];
  const urls = usaMapbox("rotas")
    ? [`https://api.mapbox.com/directions/v5/mapbox/${modo === "pe" ? "walking" : modo === "bike" ? "cycling" : "driving-traffic"}/${trecho}&language=pt-BR&access_token=${encodeURIComponent(MAPA.mapboxToken)}`, ...gratis]
    : gratis;
  for (const u of urls) {
    try {
      const j = await buscarJson(u, 8000), r = j?.routes?.[0], c = r?.geometry?.coordinates;
      if (!Array.isArray(c) || c.length < 2 || !Number.isFinite(r.distance)) continue;
      const passos = (r.legs || []).flatMap((l) => l.steps || []).map((s) => ({
        texto: s.maneuver?.instruction ? String(s.maneuver.instruction).slice(0, 160) : textoDoPasso(s), m: Number(s.distance) || 0,
        lat: Number(s.maneuver?.location?.[1]), lng: Number(s.maneuver?.location?.[0]), virar: s.maneuver?.type === "arrive" ? "fim" : /left/.test(s.maneuver?.modifier || "") ? "esq" : /right/.test(s.maneuver?.modifier || "") ? "dir" : "reto"
      })).filter((s) => Number.isFinite(s.lat) && Number.isFinite(s.lng));
      const res = { pontos: c.map(([lo, la]) => [la, lo]), km: r.distance / 1000, min: r.duration / 60 * (modo === "moto" ? .85 : 1), real: true, passos };
      if (cachePerc.size > 40) cachePerc.clear();
      cachePerc.set(chave, res);
      return res;
    } catch (e) { recusou(u, e); /* tenta o próximo */ }
  }
  const km = metrosEntre(a, b) / 1000;
  return { pontos: [[a.lat, a.lng], [b.lat, b.lng]], km, min: 0, real: false, passos: [] };
}

// Busca de endereço: [{ nome, sub, lat, lng }]. `perto` dá preferência ao que está perto da pessoa.
export async function buscarEndereco(texto, perto) {
  const q = String(texto || "").trim();
  if (q.length < 3) return [];
  try {
    const vb = perto ? `&viewbox=${perto.lng - .4},${perto.lat + .3},${perto.lng + .4},${perto.lat - .3}` : "";
    const j = await buscarJson(`https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6&countrycodes=br&accept-language=pt-BR${vb}&q=${encodeURIComponent(q)}`);
    return (j || []).map((r) => {
      const a = r.address || {};
      const rua = [a.road || a.pedestrian || r.name, a.house_number].filter(Boolean).join(", ");
      return { nome: rua || r.name || String(r.display_name || "").split(",")[0], sub: [a.suburb || a.neighbourhood, a.city || a.town || a.village, a.state].filter(Boolean).join(" · "), lat: Number(r.lat), lng: Number(r.lon) };
    }).filter((r) => Number.isFinite(r.lat));
  } catch { return []; }
}
// Endereço de um ponto (para "minha localização" e "escolher no mapa").
export async function enderecoDoPonto(p) {
  try {
    const j = await buscarJson(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${p.lat}&lon=${p.lng}&zoom=18&addressdetails=1&accept-language=pt-BR`, 6000);
    const a = j?.address || {};
    const rua = [a.road || a.pedestrian || a.footway, a.house_number].filter(Boolean).join(", ");
    return { nome: rua || String(j?.display_name || "").split(",")[0] || "Ponto no mapa", sub: [a.suburb || a.neighbourhood, a.city || a.town || a.village].filter(Boolean).join(" · ") };
  } catch { return null; }
}
// Abrir a navegação no app de mapas do celular.
export const linkNavegar = (p, app = "google") => app === "waze"
  ? `https://waze.com/ul?ll=${p.lat},${p.lng}&navigate=yes`
  : `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}&travelmode=driving`;
