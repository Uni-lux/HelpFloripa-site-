# Garante que todo arquivo .js/.css alterado (em relação ao HEAD) tenha o ?v= aumentado
# exatamente uma vez em todos os lugares que o importam. Repete até estabilizar (cascata).
import re, subprocess, glob, os, functools
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
BASE = os.environ.get("BASE", "HEAD") # juntou o main: BASE=origin/main, para o ?v= passar do que já está no ar
@functools.lru_cache(None) # o HEAD não muda no meio: sem isto eram milhares de chamadas ao git (mais de 1 minuto)
def head(f):
    try: return subprocess.run(["git", "show", f"{BASE}:{f}"], capture_output=True, text=True, check=True).stdout
    except subprocess.CalledProcessError: return None
arquivos = glob.glob("*.js") + glob.glob("*.html") + glob.glob("*.css")
while True:
    mudados = [f for f in arquivos if f.endswith((".js", ".css")) and head(f) != open(f, encoding="utf-8").read()]
    feito = False
    for alvo in mudados:
        pat = re.compile(r'((?<![\w.-])(?:\./)?' + re.escape(alvo) + r')\?v=(\d+)')
        for f in arquivos:
            atual = open(f, encoding="utf-8").read(); antes = head(f) or ""
            v_antes = {m.group(2) for m in pat.finditer(antes)}
            def troca(m):
                v = int(m.group(2))
                return f"{m.group(1)}?v={v + 1}" if m.group(2) in v_antes and str(v + 1) not in v_antes else m.group(0)
            if not v_antes: continue
            # só aumenta se ainda está igual ao do HEAD
            novo = pat.sub(lambda m: troca(m) if m.group(2) in v_antes else m.group(0), atual)
            if novo != atual:
                open(f, "w", encoding="utf-8").write(novo); feito = True; print(f"{f}: {alvo} {sorted(v_antes)} -> +1")
    if not feito: break
# <link rel="modulepreload">: sempre com a versão que os .js importam (senão o navegador baixa o arquivo duas vezes).
for f in glob.glob("*.html"):
    t = open(f, encoding="utf-8").read()
    if 'rel="modulepreload"' not in t: continue
    todos_js = "\n".join(open(j, encoding="utf-8").read() for j in glob.glob("*.js"))
    def certo(m):
        v = re.search(r'["\']\./' + re.escape(m.group(2)) + r'\?v=(\d+)', todos_js)
        return f"{m.group(1)}{m.group(2)}?v={v.group(1)}" if v else m.group(0)
    n = re.sub(r'(rel="modulepreload" href=")([\w.-]+\.js)\?v=\d+', certo, t)
    if n != t: open(f, "w", encoding="utf-8").write(n); print(f"{f}: modulepreload acertado")
# sem ?v (importação direta) também é avisado
for alvo in mudados:
    for f in arquivos:
        if re.search(r'["\'](?:\./)?' + re.escape(alvo) + r'["\']', open(f, encoding="utf-8").read()): print("SEM ?v:", f, "->", alvo)
print("alterados:", mudados)
# Conferência final: quem importa o mesmo arquivo usa o mesmo ?v= (arquivo novo, fora do HEAD,
# não entra na troca acima; versões diferentes carregam DUAS cópias do módulo no navegador).
usos = {}
for f in arquivos:
    for m in re.finditer(r'["\'](?:\./)?([\w.-]+\.(?:js|css))\?v=(\d+)["\']', open(f, encoding="utf-8").read()):
        usos.setdefault(m.group(1), {}).setdefault(m.group(2), []).append(f)
erro = False
for alvo, vs in sorted(usos.items()):
    if len(vs) > 1: erro = True; print("VERSÕES DIFERENTES:", alvo, {v: sorted(set(l)) for v, l in vs.items()})
if erro: raise SystemExit(1)
# Índice de versões do app (app-versoes.json): o aparelho baixa só o que mudou. Refeito a cada rodada, no fim.
subprocess.run(["python3", "scripts/gerar-versoes-app.py"], check=True)
