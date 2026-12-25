// =====================================================
// Envio em segundo plano (16/12/2026, "como no TikTok"): depois de tocar em Publicar/Compartilhar, a tela volta para a
// rede na hora e uma barrinha no alto mostra o andamento ("Publicando… 26%"), sem atrapalhar. A pessoa continua
// rolando, abrindo perfis e trocando de aba (na rede as abas ficam carregadas, então o envio segue). Deu erro: a barra
// mostra o motivo com "Tentar de novo". Sem dependências.
// =====================================================
const CSS = `
.hf-envios{position:fixed;left:10px;right:10px;top:calc(var(--sat, env(safe-area-inset-top, 0px)) + 62px);z-index:3990;display:flex;flex-direction:column;gap:8px;pointer-events:none;max-width:560px;margin:0 auto}
.hf-envio{pointer-events:auto;display:flex;align-items:center;gap:10px;padding:8px 10px 10px;border-radius:14px;background:rgba(18,20,22,.94);color:#fff;
  border:1px solid rgba(255,255,255,.14);box-shadow:0 10px 30px rgba(0,0,0,.35);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);position:relative;overflow:hidden;
  animation:hfEnvioEntra .25s ease-out;font:500 13.5px/1.3 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
:root[data-theme=light] .hf-envio{background:rgba(255,255,255,.96);color:#0c1217;border-color:rgba(0,0,0,.1);box-shadow:0 10px 30px rgba(0,0,0,.14)}
@keyframes hfEnvioEntra{from{opacity:0;transform:translateY(-8px)}}
.hf-envio .ev-mini{width:34px;height:44px;border-radius:7px;flex:0 0 auto;background:#2a3036 center/cover no-repeat;position:relative}
.hf-envio .ev-mini b{position:absolute;right:-5px;bottom:-5px;min-width:18px;height:18px;border-radius:9px;background:#00adee;color:#fff;font-size:11px;display:grid;place-items:center;padding:0 4px}
.hf-envio .ev-txt{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px}
.hf-envio .ev-txt strong{font-weight:650;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hf-envio .ev-txt small{opacity:.72;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.hf-envio .ev-pct{font-variant-numeric:tabular-nums;font-weight:700;font-size:13px;color:#00adee}
.hf-envio .ev-barra{position:absolute;left:0;right:0;bottom:0;height:3px;background:rgba(127,127,127,.25)}
.hf-envio .ev-barra i{display:block;height:100%;width:0;background:linear-gradient(90deg,#00adee,#4fd2ff);transition:width .3s ease}
.hf-envio .ev-bt{border:0;border-radius:999px;padding:7px 12px;font:600 12.5px system-ui,sans-serif;cursor:pointer;background:#00adee;color:#fff;white-space:nowrap}
.hf-envio .ev-bt.sec{background:rgba(127,127,127,.2);color:inherit}
.hf-envio.erro{flex-wrap:wrap}.hf-envio.erro .ev-txt{flex:1 1 calc(100% - 50px)}.hf-envio.erro .ev-txt small{white-space:normal}.hf-envio.erro .ev-bt{flex:1}
.hf-envio.erro .ev-barra i{background:#e5484d}
.hf-envio.erro .ev-pct{color:#e5484d}
.hf-envio.ok .ev-pct{color:#2fbf71}
.hf-envio.ok .ev-barra i{background:#2fbf71}
`;
let caixa = null;
const ativos = new Set();
function lugar() {
  if (caixa?.isConnected) return caixa;
  if (!document.getElementById("hf-envio-css")) { const st = document.createElement("style"); st.id = "hf-envio-css"; st.textContent = CSS; document.head.appendChild(st); }
  caixa = document.createElement("div"); caixa.className = "hf-envios"; caixa.setAttribute("aria-live", "polite");
  document.body.appendChild(caixa);
  return caixa;
}
const el = (t, c, txt) => { const e = document.createElement(t); if (c) e.className = c; if (txt != null) e.textContent = txt; return e; };
// Sair da página no meio do envio: o navegador pergunta (o envio pararia).
addEventListener("beforeunload", (e) => { if (ativos.size) { e.preventDefault(); e.returnValue = ""; } });
export const enviando = () => ativos.size > 0;

// No app do Android o andamento aparece também numa notificação (24/12/2026, pedido do dono), e o envio segue com o app no fundo.
const doApp = () => { try { const n = window.top.Capacitor?.Plugins?.HFNotif; return n?.envio ? n : null; } catch { return null; } };
let vezAvisos = 0;
/** Só acompanha, sem barrinha (o chat mostra o andamento na própria mensagem). → { andar(0–1, "3 de 10"), fim(certo, "Não foi enviado") } */
export function acompanharEnvio({ titulo, url = "" }) {
  const marca = {}, id = `e${Date.now().toString(36)}${++vezAvisos}`; ativos.add(marca);
  let em = 0, ult = -1;
  const manda = (o) => { try { doApp()?.envio({ id, titulo, url, ...o })?.catch?.(() => {}); } catch {} };
  manda({ estado: "andando", p: 0, texto: "" });
  return {
    andar(f, texto = "") { const p = Math.round(Math.max(0, Math.min(1, f)) * 100); if (p === ult || Date.now() - em < 700) return; ult = p; em = Date.now(); manda({ estado: "andando", p, texto }); },
    fim(certo, falha = "Não foi enviado") { ativos.delete(marca); manda({ estado: certo ? "ok" : "erro", titulo: certo ? titulo : falha, texto: certo ? "" : "Toque para tentar de novo" }); }
  };
}

// Começa um envio. `trabalho(andar)` faz o serviço e chama andar(fração 0–1, "texto"); devolve o que publicou.
// Opções: titulo, miniatura (link/data: de uma foto), numero (quantos itens), aoTerminar(resultado), sucesso (texto).
export function enviarEmSegundoPlano(trabalho, { titulo = "Publicando", miniatura = "", numero = 0, aoTerminar = null, sucesso = "Publicado!",
  dica = "Pode continuar usando a rede", noAr = "Já está no ar", falha = "Não foi possível publicar" } = {}) {
  const item = el("div", "hf-envio"); item.setAttribute("role", "status");
  const mini = el("span", "ev-mini"); if (miniatura) mini.style.backgroundImage = `url("${String(miniatura).replace(/"/g, "%22")}")`;
  if (numero > 1) mini.appendChild(el("b", null, String(numero)));
  const txt = el("span", "ev-txt"), forte = el("strong", null, titulo + "…"), sub = el("small", null, dica);
  txt.append(forte, sub);
  const pct = el("span", "ev-pct", "0%");
  const barra = el("span", "ev-barra"), fio = el("i"); barra.appendChild(fio);
  item.append(mini, txt, pct, barra);
  lugar().appendChild(item);
  const marca = {}; ativos.add(marca);
  let ultimo = 0, fora = null;
  const andar = (f, texto) => {
    const v = Math.max(ultimo, Math.min(0.99, Number(f) || 0)); ultimo = v;
    pct.textContent = Math.round(v * 100) + "%"; fio.style.width = (v * 100).toFixed(1) + "%"; fora?.andar(v, texto || "");
    if (texto) sub.textContent = texto;
  };
  const rodar = async () => {
    item.classList.remove("erro"); item.querySelectorAll(".ev-bt").forEach((b) => b.remove()); pct.hidden = false;
    forte.textContent = titulo + "…"; sub.textContent = dica; ativos.add(marca); fora = acompanharEnvio({ titulo });
    try {
      const r = await trabalho(andar);
      ativos.delete(marca); fora.fim(true);
      ultimo = 1; pct.textContent = "✓"; fio.style.width = "100%"; item.classList.add("ok");
      forte.textContent = sucesso; sub.textContent = noAr;
      try { aoTerminar?.(r); } catch (e) { console.warn(e); }
      setTimeout(() => { item.style.transition = "opacity .3s"; item.style.opacity = "0"; setTimeout(() => item.remove(), 320); }, 2200);
    } catch (e) {
      ativos.delete(marca); fora.fim(false, falha);
      console.warn(e);
      item.classList.add("erro"); pct.hidden = true;
      forte.textContent = falha; sub.textContent = String(e?.message || "Tente de novo").slice(0, 140);
      const tentar = el("button", "ev-bt", "Tentar de novo"); tentar.type = "button";
      const fechar = el("button", "ev-bt sec", "Descartar"); fechar.type = "button";
      tentar.addEventListener("click", rodar);
      fechar.addEventListener("click", () => item.remove());
      item.insertBefore(tentar, barra); item.insertBefore(fechar, barra);
    }
  };
  rodar();
  return item;
}
