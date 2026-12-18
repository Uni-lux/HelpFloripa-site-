// Resend de mentira para os testes dos e-mails da conta (porta 5097; o emulador das Functions aponta para cá pelo
// functions/.env.local RESEND_API). Guarda o que foi "enviado". Rotas do teste: GET /__emails, POST /__limpar,
// POST /__falhar (o próximo envio dá erro 500).
import http from "node:http";
let emails = [], falhar = 0;
const json = (res, st, d) => { res.writeHead(st, { "Content-Type": "application/json" }); res.end(JSON.stringify(d)); };
http.createServer((req, res) => {
  let corpo = "";
  req.on("data", (c) => (corpo += c));
  req.on("end", () => {
    const url = new URL(req.url, "http://x");
    if (url.pathname === "/__emails") return json(res, 200, emails);
    if (url.pathname === "/__limpar") { emails = []; return json(res, 200, {}); }
    if (url.pathname === "/__falhar") { falhar = +(url.searchParams.get("status") || 500); return json(res, 200, {}); } // ?status=429
    if (req.headers.authorization !== "Bearer re_teste") return json(res, 401, { message: "API key is invalid" });
    if (url.pathname === "/emails" && req.method === "POST") {
      if (falhar) { const st = falhar; falhar = 0; return json(res, st, { message: "falha de teste" }); }
      const d = JSON.parse(corpo || "{}");
      emails.push({ ...d, em: Date.now() });
      return json(res, 200, { id: "email_" + emails.length });
    }
    json(res, 404, { message: "not found" });
  });
}).listen(5097, "127.0.0.1", () => console.log("Resend de mentira em http://127.0.0.1:5097"));
