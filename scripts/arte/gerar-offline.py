#!/usr/bin/env python3
"""Gera a tela "Você está sem internet" (16/12/2026), a MESMA no site e no app.

- offline.html: o service worker mostra quando a página pedida nunca foi baixada (sem internet).
- app-android/www/index.html: o app mostra quando nem o site guardado abre (1ª vez sem internet).

Tudo vai DENTRO do arquivo (ponte, ondas e a letra Sora em data:), então a tela e a animação funcionam sem internet
nenhuma. A animação é a mesma da abertura do app (letras subindo, ponte e ondas surgindo da esquerda para a direita e
um brilho passando), desenhada quadro a quadro por requestAnimationFrame: funciona também com as animações do celular
desligadas. Rodar da raiz do repositório:  python3 scripts/arte/gerar-offline.py
"""
import base64, pathlib

RAIZ = pathlib.Path(__file__).resolve().parents[2]
b64 = lambda p: base64.b64encode((RAIZ / p).read_bytes()).decode()
PONTE = "data:image/webp;base64," + b64("logo-ponte-estrutura.webp")
ONDAS = "data:image/webp;base64," + b64("logo-ponte-ondas.webp")
SORA = "data:font/woff2;base64," + b64("fonte-marca-sora-700.woff2")

HTML = """<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <meta name="robots" content="noindex" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <meta name="theme-color" content="#000000" media="(prefers-color-scheme: dark)" />
  <meta name="theme-color" content="#ffffff" media="(prefers-color-scheme: light)" />
  <link rel="icon" href="data:," />
  <title>Sem internet · Help Floripa</title>
  <!-- Gerado por scripts/arte/gerar-offline.py: não editar à mão (a mesma tela vai para o app). -->
  <style>
    @font-face { font-family: "HF Sora"; src: url(__SORA__) format("woff2"); font-weight: 700; font-display: block; }
    :root { color-scheme: dark; --bg: #000; --tx: #fff; --mut: #9fb1bd; --linha: rgba(255,255,255,.12); --cartao: #0e1113; --ponte: #fff; }
    @media (prefers-color-scheme: light) {
      :root { color-scheme: light; --bg: #fff; --tx: #0b1b2a; --mut: #52606b; --linha: rgba(11,27,42,.12); --cartao: #f4f6f8; --ponte: #0b1b2a; }
    }
    * { box-sizing: border-box; }
    html, body { margin: 0; min-height: 100%; background: var(--bg); color: var(--tx); }
    body { min-height: 100vh; min-height: 100dvh; display: grid; place-items: center; padding: max(24px, env(safe-area-inset-top)) 22px max(24px, env(safe-area-inset-bottom));
      font: 16px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, sans-serif; text-align: center; -webkit-tap-highlight-color: transparent;
      background: radial-gradient(70% 45% at 50% 22%, rgba(0, 173, 238, .16), transparent 70%), var(--bg); }
    main { width: 100%; max-width: 380px; display: grid; justify-items: center; gap: 0; }
    /* Marca: o nome em cima da ponte, como na abertura do app */
    .marca { position: relative; width: min(300px, 78vw); display: grid; justify-items: center; margin-bottom: 26px; }
    .nome { font: 700 clamp(26px, 8.4vw, 34px)/1 "HF Sora", system-ui, sans-serif; letter-spacing: .08em; white-space: nowrap; margin-bottom: 14px; }
    .nome span { display: inline-block; opacity: 0; will-change: transform, opacity; }
    .nome .az { color: #00adee; }
    .nome .esp { width: .38em; }
    .arte { position: relative; width: 100%; aspect-ratio: 1150 / 603; }
    .camada { position: absolute; inset: 0; }
    .camada > i { position: absolute; inset: 0; display: block; -webkit-mask-size: contain; mask-size: contain; -webkit-mask-repeat: no-repeat; mask-repeat: no-repeat;
      -webkit-mask-position: center; mask-position: center; overflow: hidden; }
    .ponte > i { background: var(--ponte); -webkit-mask-image: url(__PONTE__); mask-image: url(__PONTE__); }
    .ondas > i { background: linear-gradient(90deg, #1e88e5, #00adee 55%, #36c6ff); -webkit-mask-image: url(__ONDAS__); mask-image: url(__ONDAS__); }
    .camada b { position: absolute; top: -10%; bottom: -10%; width: 26%; left: -30%; transform: skewX(-18deg);
      background: linear-gradient(90deg, transparent, rgba(255,255,255,.95), transparent); opacity: 0; }
    .ondas b { background: linear-gradient(90deg, transparent, rgba(255,255,255,.75), transparent); }
    @media (prefers-color-scheme: light) { .ponte b { background: linear-gradient(90deg, transparent, rgba(0,173,238,.95), transparent); } }
    .brilho { position: absolute; left: 50%; top: 58%; width: 120%; height: 70%; transform: translate(-50%, -50%); pointer-events: none;
      background: radial-gradient(closest-side, rgba(0,173,238,.28), transparent); opacity: 0; filter: blur(6px); }
    .conteudo { opacity: 0; transform: translateY(10px); display: grid; justify-items: center; gap: 12px; width: 100%; }
    h1 { margin: 0; font-size: 23px; line-height: 1.25; letter-spacing: -.01em; }
    p { margin: 0; color: var(--mut); font-size: 15px; }
    .estado { display: inline-flex; align-items: center; gap: 8px; padding: 6px 12px; border-radius: 999px; border: 1px solid var(--linha);
      font-size: 12.5px; font-weight: 600; color: var(--mut); }
    .estado i { width: 8px; height: 8px; border-radius: 50%; background: #ff9f0a; box-shadow: 0 0 0 0 rgba(255,159,10,.6); }
    .estado.volta i { background: #22c55e; }
    .acoes { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; margin-top: 6px; width: 100%; }
    button { min-height: 48px; padding: 0 24px; border: 0; border-radius: 999px; background: #00adee; color: #001a24; font: inherit; font-weight: 800; cursor: pointer; flex: 1 1 140px; max-width: 220px; }
    button:active { background: #0087c2; }
    button.sec { background: transparent; color: var(--tx); border: 1px solid var(--linha); }
    button[hidden] { display: none; }
    #guardadas { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; width: 100%; margin-top: 14px; text-align: left; }
    #guardadas[hidden] { display: none; }
    #guardadas h2 { grid-column: 1 / -1; margin: 0 0 2px; font-size: 12px; font-weight: 700; color: var(--mut); text-transform: uppercase; letter-spacing: .08em; text-align: center; }
    #guardadas a { display: flex; align-items: center; justify-content: space-between; gap: 6px; min-height: 46px; padding: 0 12px 0 14px; border-radius: 14px;
      background: var(--cartao); border: 1px solid var(--linha); color: var(--tx); text-decoration: none; font-weight: 600; font-size: 14.5px; }
    #guardadas a::after { content: "›"; color: var(--mut); font-size: 20px; line-height: 1; }
    #guardadas a:active { border-color: #00adee; }
  </style>
</head>
<body>
  <main>
    <div class="marca" aria-label="Help Floripa" role="img">
      <div class="brilho" id="brilho"></div>
      <div class="nome" aria-hidden="true" id="nome"></div>
      <div class="arte" aria-hidden="true">
        <div class="camada ondas" id="ondas"><i><b></b></i></div>
        <div class="camada ponte" id="ponte"><i><b></b></i></div>
      </div>
    </div>
    <div class="conteudo" id="conteudo">
      <span class="estado" id="estado"><i></i><span>Sem conexão</span></span>
      <h1>Você está sem internet</h1>
      <p id="txt">Confira o Wi-Fi ou os dados móveis. Assim que a conexão voltar, a página abre sozinha.</p>
      <div class="acoes">
        <button type="button" class="sec" id="voltar" hidden>Voltar</button>
        <button type="button" onclick="location.reload()">Tentar de novo</button>
      </div>
      <nav id="guardadas" hidden aria-label="Páginas guardadas no aparelho"><h2>Abrem sem internet</h2></nav>
    </div>
  </main>
  <script>
  (function () {
    // ---------- animação (a mesma da abertura do app), quadro a quadro: anda também com as animações desligadas ----------
    var nome = document.getElementById("nome");
    "HELP FLORIPA".split("").forEach(function (c, i) {
      var s = document.createElement("span");
      if (c === " ") { s.className = "esp"; s.textContent = "\\u00a0"; } else { s.textContent = c; if (i > 4) s.className = "az"; }
      nome.appendChild(s);
    });
    var letras = [].slice.call(nome.children);
    var ponte = document.querySelector("#ponte > i"), ondas = document.querySelector("#ondas > i");
    var luzP = ponte.querySelector("b"), luzO = ondas.querySelector("b");
    var brilho = document.getElementById("brilho"), conteudo = document.getElementById("conteudo");
    var suave = function (x) { x = Math.max(0, Math.min(1, x)); return 1 - Math.pow(1 - x, 3); };
    // revela da esquerda para a direita, com a borda esfumaçada e levemente ondulada (como uma onda passando)
    function revelar(el, p, t) {
      var f = -20 + p * 140, w = Math.sin(t / 260) * 3;
      var g = "linear-gradient(" + (96 + w) + "deg, #000 " + (f - 14) + "%, rgba(0,0,0,.55) " + (f - 4) + "%, transparent " + (f + 6) + "%)";
      el.parentNode.style.webkitMaskImage = g; el.parentNode.style.maskImage = g;
    }
    var t0 = 0, fim = false;
    function quadro(agora) {
      if (!t0) t0 = agora;
      var t = agora - t0;
      letras.forEach(function (s, i) { var k = suave((t - i * 85) / 520); s.style.opacity = k; s.style.transform = "translateY(" + (1 - k) * 18 + "px)"; });
      revelar(ponte, suave((t - 300) / 1800), t);
      revelar(ondas, suave((t - 900) / 1600), t);
      brilho.style.opacity = (suave((t - 600) / 1400) * (0.75 + 0.25 * Math.sin(t / 900))).toFixed(3);
      var kc = suave((t - 1300) / 700);
      conteudo.style.opacity = kc; conteudo.style.transform = "translateY(" + (1 - kc) * 10 + "px)";
      // brilho passando pela ponte e pelas ondas a cada 3,4 s, depois que tudo apareceu
      var ciclo = ((t - 2600) % 3400 + 3400) % 3400, x = t > 2600 ? ciclo / 1300 : -1;
      [luzP, luzO].forEach(function (b, j) {
        var xx = x - j * 0.08;
        if (xx < 0 || xx > 1) { b.style.opacity = 0; return; }
        b.style.opacity = Math.sin(xx * Math.PI) * 0.9; b.style.left = (-30 + xx * 140) + "%";
      });
      if (!fim) requestAnimationFrame(quadro);
    }
    requestAnimationFrame(quadro);
    document.addEventListener("visibilitychange", function () { if (!document.hidden && fim) { fim = false; requestAnimationFrame(quadro); } else if (document.hidden) fim = true; });

    // ---------- páginas já guardadas no aparelho e a volta da internet ----------
    var voltar = document.getElementById("voltar");
    if (history.length > 1) {
      voltar.hidden = false; voltar.onclick = function () { history.back(); };
    }
    var NOMES = { "index.html": "Início", "rede.html": "Diário", "mensagens.html": "Mensagens", "usuarios.html": "Perfil",
      "mural.html": "Comunidade", "notificacoes.html": "Notificações", "negocios.html": "Meus negócios", "alertas.html": "Help e alertas",
      "servicos.html": "Freelances", "delivery.html": "Delivery", "shopping.html": "Shopping", "imoveis.html": "Imóveis",
      "saude.html": "Saúde", "automotivo.html": "Automotivo", "configuracoes.html": "Configurações", "ajuda.html": "Ajuda" };
    var ORDEM = Object.keys(NOMES);
    try {
      if ("caches" in window) caches.open("hf-pag-1").then(function (c) { return c.keys(); }).then(function (ks) {
        var achou = {};
        ks.forEach(function (k) { var n = new URL(k.url).pathname.split("/").pop() || "index.html"; if (NOMES[n]) achou[n] = 1; });
        var lista = ORDEM.filter(function (n) { return achou[n]; }).slice(0, 8);
        if (!lista.length) return;
        var nav = document.getElementById("guardadas");
        lista.forEach(function (n) { var a = document.createElement("a"); a.href = n; a.textContent = NOMES[n]; nav.appendChild(a); });
        nav.hidden = false;
        document.getElementById("txt").textContent = "Esta tela ainda não foi baixada neste aparelho. As de baixo já estão guardadas e abrem sem internet.";
      }).catch(function () {});
    } catch (e) {}
    function voltou() {
      var e = document.getElementById("estado"); e.classList.add("volta"); e.lastChild.textContent = "Conectado · abrindo…";
      setTimeout(function () { var b = document.querySelector("button[onclick]"); if (b) b.click(); }, 600);
    }
    addEventListener("online", voltou);
  })();
  </script>
</body>
</html>
"""

saida = HTML.replace("__SORA__", SORA).replace("__PONTE__", PONTE).replace("__ONDAS__", ONDAS)
for destino in ["offline.html", "app-android/www/index.html"]:
    (RAIZ / destino).write_text(saida, encoding="utf-8")
    print("gerado", destino, len(saida.encode()), "bytes")
