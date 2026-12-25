// =====================================================
// Botão "Como chegar" / "Ver no mapa" que abre o caminho DENTRO do site (percurso.js), nas Vitrines, no Explorar, no Flash e
// no Help (23/12/2026, pedido do dono: o mesmo modelo do chat). O link do Google Maps continua no botão: vale para abrir em
// outra aba e se a tela daqui não puder abrir.
//   comoChegar(a, { lat, lng, nome, sub, soVer, toast })            → ponto conhecido
//   comoChegar(a, { endereco: "Rua X, 10, Bairro, Cidade", geo, perto, nome, sub, toast })
//     → procura o endereço; `geo` = ponto guardado (aproximado) e `perto` = centro da cidade, para conferir o achado e de reserva
// =====================================================
import { confirmarHF } from "./confirmar.js?v=22";
const num = (v) => (v == null || v === "" ? NaN : Number(v));
const ponto = (p) => { const lat = num(p?.lat), lng = num(p?.lng); return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 85 && Math.abs(lng) <= 180 ? { lat, lng } : null; };
const achados = new Map(); // endereço → ponto (enquanto a página está aberta)

async function achar({ endereco, geo, perto }) {
  const g = ponto(geo);
  if (achados.has(endereco)) return achados.get(endereco);
  const { buscarEndereco, metrosEntre } = await import("./mapa-vivo.js?v=4");
  const c = g || ponto(typeof perto === "function" ? await Promise.resolve(perto()).catch(() => null) : perto);
  const l = await Promise.race([buscarEndereco(endereco, c || undefined).catch(() => []), new Promise((ok) => setTimeout(() => ok([]), 8000))]);
  // Rua com o mesmo nome em outra cidade: só vale perto do ponto guardado (3 km) ou da cidade do negócio (60 km).
  const r = l.map(ponto).find((p) => p && (!c || metrosEntre(p, c) <= (g ? 3000 : 60000)));
  const x = r ? { ...r } : g ? { ...g, aprox: true } : null;
  if (r) achados.set(endereco, x);
  return x;
}

let abrindo = false;
export function comoChegar(a, op) {
  a.addEventListener("click", async (e) => {
    if (e.button || e.ctrlKey || e.metaKey || e.shiftKey) return; // outra aba: o link de sempre
    e.preventDefault(); e.stopPropagation();
    if (abrindo) return; abrindo = true;
    const toast = op.toast || (() => {});
    try {
      let p = ponto(op);
      if (!p) {
        toast("Procurando o endereço no mapa…");
        p = await achar(op);
        if (!p) {
          if (await confirmarHF({ titulo: "Não achamos este endereço no mapa", texto: navigator.onLine === false ? "Você está sem internet. Tente de novo quando a conexão voltar." : `${op.endereco}. Quer procurar no Google Maps?`, ok: "Abrir o Google Maps", cancelar: "Agora não", icone: "info", cor: "normal" })) window.open(a.href, "_blank", "noopener");
          return;
        }
      }
      const { abrirPercurso } = await import("./percurso.js?v=2");
      document.querySelectorAll(".toast, .vt-toast, .ent-toast").forEach((t) => { if (/^Procurando o endereço/.test(t.textContent)) t.remove(); }); // já achou
      const sub = [op.sub, p.aprox && "ponto aproximado"].filter(Boolean).join(" · ");
      abrirPercurso({ destino: { lat: p.lat, lng: p.lng, nome: String(op.nome || "Destino").slice(0, 200), sub: sub.slice(0, 200) }, soVer: !!op.soVer, toast });
    } catch (x) { console.error(x); toast("Não foi possível abrir o mapa agora."); }
    finally { abrindo = false; }
  });
  return a;
}
