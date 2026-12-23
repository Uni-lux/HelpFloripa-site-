// =====================================================
// O que o WebView do app do Android não faz sozinho (14/12/2026, pedido do dono: "app profissional e completo").
// Só age dentro do app novo (plugin HFApp, HFAppPlugin.java); no navegador e no app antigo não muda nada.
//  - Baixar: links com `download` (planilhas, "Baixar meus dados", QR, "Salvar foto", notas .txt) não faziam nada no
//    app. Agora o arquivo vai para Downloads (fotos e vídeos para a Galeria, pasta "Help Floripa").
//  - Escolher fotos: avisa o seletor do Android quantas cabem.
//  - Compartilhar: o WebView não tem navigator.share; aqui ele passa a abrir o "Compartilhar" do Android, com arquivos.
// Vale em cada janela (também nos quadros da rede.html), usando o Capacitor da janela de cima.
// Ligado pelo sem-menu-imagem.js.
// =====================================================
const topo = (() => { try { return window.top; } catch { return window; } })();
const cap = (() => { try { return topo.Capacitor; } catch { return null; } })();
const app = (() => {
  try {
    if (!cap?.isNativePlatform?.()) return null;
    const ok = cap.isPluginAvailable ? cap.isPluginAvailable("HFApp") : !!cap.Plugins?.HFApp;
    return ok ? cap.Plugins.HFApp : null;
  } catch { return null; }
})();

// Avisinho na tela (sem depender do resto do site).
function aviso(txt) {
  const d = document.createElement("div");
  d.textContent = txt;
  d.setAttribute("role", "status");
  d.style.cssText = "position:fixed;z-index:9999;left:50%;bottom:96px;transform:translateX(-50%);max-width:min(440px,calc(100vw - 32px));"
    + "padding:10px 16px;border-radius:14px;background:rgba(20,24,28,.94);color:#fff;font:600 14px/1.35 system-ui,sans-serif;text-align:center;box-shadow:0 8px 24px rgba(0,0,0,.35)";
  document.body.appendChild(d);
  setTimeout(() => d.remove(), 2600);
}

const blobs = new Map();
const paraBase64 = (blob) => new Promise((ok, erro) => {
  const r = new FileReader();
  r.onload = () => ok(String(r.result).split(",")[1] || "");
  r.onerror = () => erro(r.error);
  r.readAsDataURL(blob);
});
const MIMES = { xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", pdf: "application/pdf", json: "application/json",
  txt: "text/plain", html: "text/html", csv: "text/csv", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", mp4: "video/mp4", webm: "video/webm" };
const mimeDoNome = (n) => MIMES[String(n).split(".").pop().toLowerCase()] || "application/octet-stream";

// href (blob:, data: ou do próprio site) → { mime, dados (base64) }.
async function lerArquivo(href, nome) {
  if (href.startsWith("data:")) {
    const m = href.match(/^data:([^;,]*)(;base64)?,(.*)$/s);
    if (!m) throw new Error("data");
    const dados = m[2] ? m[3] : btoa(unescape(encodeURIComponent(decodeURIComponent(m[3]))));
    return { mime: m[1] || mimeDoNome(nome), dados };
  }
  let blob = blobs.get(href);
  if (!blob) blob = await (await fetch(href)).blob();
  return { mime: blob.type || mimeDoNome(nome), dados: await paraBase64(blob) };
}

export async function baixarNoApp(href, nome, reserva) {
  try {
    const { mime, dados } = await lerArquivo(href, nome);
    const r = await app.baixar({ nome: nome || "arquivo", mime, dados });
    if (r?.onde === "galeria") aviso("Salvo na Galeria (pasta Help Floripa)");
    else if (r?.onde === "downloads") aviso(`“${nome}” salvo em Downloads`);
  } catch {
    // Arquivo de outro endereço que a página não consegue ler: abre no navegador do celular, que baixa.
    if (reserva && /^https?:/i.test(href)) { reserva(); return; }
    aviso("Não deu para salvar o arquivo.");
  }
}

if (app && !window.__hfAppNativo) {
  window.__hfAppNativo = true;
  // Guarda os blobs criados aqui: o link blob: não pode ser lido de volta por fetch (a CSP das páginas bloqueia).
  const criar = URL.createObjectURL.bind(URL), revogar = URL.revokeObjectURL.bind(URL);
  URL.createObjectURL = (obj) => { const u = criar(obj); if (obj instanceof Blob) blobs.set(u, obj); return u; };
  // O site revoga logo depois do clique: espera o app terminar de ler.
  URL.revokeObjectURL = (u) => { setTimeout(() => { blobs.delete(u); revogar(u); }, 60000); };

  const ehDownload = (a) => a && a.hasAttribute?.("download") && a.href && !/^javascript:/i.test(a.href);
  const nomeDe = (a) => a.getAttribute("download") || decodeURIComponent(a.href.split(/[?#]/)[0].split("/").pop() || "arquivo");
  // Links criados no código e clicados com a.click() (a maioria): nem sempre estão na página.
  const clicar = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    if (ehDownload(this)) { const a = this; baixarNoApp(a.href, nomeDe(a), () => { a.removeAttribute("download"); a.target = "_blank"; clicar.call(a); }); return; }
    return clicar.call(this);
  };
  document.addEventListener("click", (e) => {
    const a = e.target?.closest?.("a[download]");
    if (!ehDownload(a) || e.defaultPrevented) return;
    e.preventDefault();
    baixarNoApp(a.href, nomeDe(a), () => { a.removeAttribute("download"); a.target = "_blank"; clicar.call(a); });
  }, true);

  // Escolher fotos e vídeos (22/12/2026, EscolhaMidia.java): o seletor do Android precisa saber ANTES quantas cabem
  // (data-max no campo) e se é para abrir o gerenciador de arquivos (data-arquivos). App antigo: não tem o aviso.
  const avisarEscolha = (inp) => {
    try {
      const n = window.HFNativo || topo.HFNativo;
      if (typeof n?.escolha === "function") n.escolha(Math.max(0, Math.trunc(+inp.dataset.max) || 0), inp.hasAttribute("data-arquivos"));
      // Câmera do app (23/12/2026): a da frente nos campos de selfie e o tamanho máximo do vídeo (data-max-mb).
      if (inp.hasAttribute("capture") && typeof n?.camera === "function") n.camera(inp.getAttribute("capture") === "user", Math.max(0, Math.trunc(+inp.dataset.maxMb) || 0));
    } catch {}
  };
  // O aviso entra por último na fila do próprio campo: o site acerta o data-max no clique dele.
  const prepararEscolha = (inp) => inp.addEventListener("click", () => avisarEscolha(inp), { once: true });
  const ehArquivo = (x) => x instanceof HTMLInputElement && x.type === "file";
  document.addEventListener("click", (e) => { if (ehArquivo(e.target)) prepararEscolha(e.target); }, true);
  // Campos criados no código e nunca postos na página (Flash): o clique não passa pelo documento.
  const clicarCampo = HTMLInputElement.prototype.click;
  HTMLInputElement.prototype.click = function () {
    if (ehArquivo(this) && !this.isConnected) prepararEscolha(this);
    return clicarCampo.call(this);
  };

  // navigator.share / canShare pelo "Compartilhar" do Android.
  const compartilhar = async (d = {}) => {
    const arquivos = [];
    for (const f of d.files || []) arquivos.push({ nome: f.name || "arquivo", mime: f.type || mimeDoNome(f.name || ""), dados: await paraBase64(f) });
    const texto = [d.text, d.url].filter(Boolean).join(d.text && d.url ? "\n" : "");
    await app.compartilhar({ titulo: d.title || "Compartilhar", texto, arquivos });
  };
  try {
    Object.defineProperty(navigator, "share", { configurable: true, value: compartilhar });
    Object.defineProperty(navigator, "canShare", { configurable: true, value: () => true });
  } catch {}
}
export {};
