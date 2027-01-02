// Serve o site na porta 5057 com a CSP real de cada página, só liberando o emulador (127.0.0.1).
import http from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize } from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
const SITE = fileURLToPath(new URL("..", import.meta.url)).replace(/\/$/, "");
const TIPOS = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".png": "image/png", ".webp": "image/webp", ".ico": "image/x-icon", ".svg": "image/svg+xml", ".json": "application/json", ".xml": "application/xml", ".txt": "text/plain" };
const trocarCsp = (corpo) => corpo.toString("utf8").replace(/(<meta http-equiv="Content-Security-Policy" content=")([^"]*)"/, (_, a, c) => a + c.replace("connect-src", "connect-src http://127.0.0.1:8085 http://127.0.0.1:8086 http://127.0.0.1:5001 http://127.0.0.1:9099 http://127.0.0.1:9199").replace("img-src", "img-src http://127.0.0.1:9199").replace("media-src", "media-src http://127.0.0.1:9199").replace(/;\s*upgrade-insecure-requests/, "") + '"');
http.createServer(async (req, res) => {
  try {
    let p = decodeURIComponent(new URL(req.url, "http://x").pathname).replace(/^\/+/, "") || "index.html";
    const f = normalize(join(SITE, p));
    if (!f.startsWith(SITE)) throw new Error("fora");
    // Como o GitHub Pages: endereço que não existe devolve o 404.html (com status 404). É ele que abre os links curtos /@nome.
    let corpo, status = 200, arq = f;
    if (!extname(f) && !p.startsWith("@")) try { await readFile(f + ".html"); arq = f + ".html"; } catch {} // GitHub Pages: /ajuda abre ajuda.html
    try { corpo = await readFile(arq); } catch { arq = join(SITE, "404.html"); corpo = await readFile(arq); status = 404; }
    // Índice de versões do app (app-versoes.json): aqui o HTML sai com o CSP trocado, então o resumo das páginas é
    // refeito do HTML como ele sai daqui. Com ETag e "no-cache", como no GitHub Pages (sem mudança = 304).
    if (p === "app-versoes.json") {
      const d = JSON.parse(corpo.toString("utf8"));
      for (const pg of Object.keys(d.paginas || {})) d.paginas[pg] = createHash("sha256").update(trocarCsp(await readFile(join(SITE, pg)))).digest("hex").slice(0, 12);
      d.v = createHash("sha256").update(JSON.stringify(d.paginas) + JSON.stringify(d.arquivos) + JSON.stringify(d.imagens)).digest("hex").slice(0, 12);
      const txt = JSON.stringify(d), etag = '"' + d.v + '"';
      if (req.headers["if-none-match"] === etag) { res.writeHead(304, { etag, "cache-control": "no-cache" }); return res.end(); }
      res.writeHead(200, { "content-type": "application/json", etag, "cache-control": "no-cache" });
      return res.end(txt);
    }
    if (extname(arq) === ".html") corpo = trocarCsp(corpo);
    res.writeHead(status, { "content-type": TIPOS[extname(arq)] || "application/octet-stream", "cache-control": "no-store" });
    res.end(corpo);
  } catch { res.writeHead(404); res.end("404"); }
}).listen(5057, "127.0.0.1");
