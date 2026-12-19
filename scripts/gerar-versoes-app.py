# Índice de versões do app (19/12/2026): app-versoes.json, na raiz do site.
# O service worker (sw.js) baixa este arquivo pequeno de tempos em tempos (com "If-None-Match": sem mudança, o servidor
# responde 304 e nada desce). Para cada página, código sem ?v= e imagem, guarda um resumo (SHA-256, 12 letras) do
# conteúdo: o aparelho só baixa o que mudou de resumo. Os arquivos com ?v= no endereço continuam como antes (mudou o
# arquivo, muda o ?v=) e descem a partir das páginas que os usam.
# Roda sozinho no fim do _testes/versoes.py (sempre antes do commit). Uso direto: python3 scripts/gerar-versoes-app.py
import hashlib, json, os, re, glob
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
# Páginas que não vale guardar: redirecionamentos, a tela sem internet (já vai na instalação), o painel da equipe (só a
# equipe usa: guardado quando aberto), verificação do Google, link do e-mail e páginas antigas.
FORA = {"404.html", "offline.html", "admin.html", "link.html", "conta-acao.html", "cadastrar_usuarios.html"}
MAX_IMG = 300 * 1024
def resumo(caminho):
    with open(caminho, "rb") as f: return hashlib.sha256(f.read()).hexdigest()[:12]
paginas = {p: resumo(p) for p in sorted(glob.glob("*.html")) if p not in FORA and not p.startswith("google")}
site = sorted(glob.glob("*.html") + glob.glob("*.js") + glob.glob("*.css") + glob.glob("*.webmanifest"))
textos = {f: open(f, encoding="utf-8", errors="ignore").read() for f in site}
# código sem ?v= (firebase.js, auth-guard.js): o aparelho confere pelo resumo.
sem_v = set()
for f, t in textos.items():
    if not f.endswith(".html"): continue
    for m in re.finditer(r'<(?:script|link)[^>]+(?:src|href)="(?:\./)?([\w.-]+\.(?:js|css))"', t): sem_v.add(m.group(1))
arquivos = {a: resumo(a) for a in sorted(sem_v) if os.path.isfile(a)}
# imagens e letras usadas pelo site (como aparecem no endereço, com o ?v= quando tem), até 300 KB cada.
imagens = {}
for f, t in textos.items():
    for m in re.finditer(r'["\'(]\.?/?((?:[\w-]+/)?[\w.-]+\.(?:png|webp|svg|jpe?g|woff2|ico))(\?v=\d+)?["\')]', t):
        p = m.group(1)
        if p.startswith(("_", "scripts/", "corretor/", "app-android/")) or not os.path.isfile(p) or os.path.getsize(p) > MAX_IMG: continue
        imagens[p + (m.group(2) or "")] = resumo(p)
dados = {"paginas": paginas, "arquivos": arquivos, "imagens": dict(sorted(imagens.items()))}
dados = {"v": hashlib.sha256(json.dumps(dados, sort_keys=True).encode()).hexdigest()[:12], **dados}
novo = json.dumps(dados, ensure_ascii=False, separators=(",", ":"))
antes = open("app-versoes.json", encoding="utf-8").read() if os.path.isfile("app-versoes.json") else ""
if novo != antes:
    open("app-versoes.json", "w", encoding="utf-8").write(novo)
    print(f"app-versoes.json: {len(paginas)} páginas, {len(arquivos)} sem ?v, {len(imagens)} imagens · versão {dados['v']}")
