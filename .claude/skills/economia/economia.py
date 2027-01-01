#!/usr/bin/env python3
"""Ferramenta da skill "economia": achar só o necessário e conferir se nada quebrou. Sem dependências, só Python 3.

  economia.py medir                          quanto as notas gastam em cada conversa
  economia.py buscar "palavra" [--area X]    só os trechos do histórico que falam daquilo (--max N trechos, --inteiro)
  economia.py onde [arquivo ...]             de que área é o arquivo e quais testes rodar (sem nomes: o que mudou no git)
  economia.py varrer [--tudo | arquivo ...]  procura coisa quebrada (sem nada: só o que mudou no git)
  economia.py iniciar                        cria a estrutura num projeto novo (nunca escreve por cima)

Termina com código 1 quando acha problema (menos "buscar" e "onde").
"""
import fnmatch, json, os, re, shutil, subprocess, sys, tempfile, unicodedata
from urllib.parse import unquote

AQUI = os.path.dirname(os.path.abspath(__file__))
LIMITE_NOTAS = 20_000       # bytes do CLAUDE.md: é lido inteiro em toda conversa
LIMITE_CARTAO = 6_000       # bytes de cada cartão de área: lido quando se mexe nela
FORA = {"node_modules", ".git", "build", "dist", "vendor", ".gradle", "saida", "__pycache__", ".next", "coverage"}


IGNORAR = ".claude/varredura-ignorar.txt"  # um padrão por linha (código de terceiros, arquivo guardado...); # comenta


def git(*a):
    r = subprocess.run(["git", "-c", "core.quotepath=off", *a], capture_output=True, text=True)
    return r.stdout if r.returncode == 0 else ""


def raiz():
    return git("rev-parse", "--show-toplevel").strip() or os.getcwd()


def ler(p):
    with open(p, encoding="utf-8", errors="replace") as f:
        return f.read()


def simples(t):
    return "".join(c for c in unicodedata.normalize("NFD", t.lower()) if not unicodedata.combining(c))


def tokens(b):
    return round(b / 3.3)  # estimativa para português; não é a conta exata


def ignorado(n):
    if not os.path.isfile(IGNORAR): return False
    return any(fnmatch.fnmatch(n, l.strip()) for l in ler(IGNORAR).split("\n") if l.strip() and not l.startswith("#"))


def notas_principais():
    return next((p for p in (".claude/CLAUDE.md", "CLAUDE.md", "AGENTS.md") if os.path.isfile(p)), None)


def mudados():
    """O que mudou desde o ramo principal, somado ao que ainda não foi commitado."""
    base = ""
    for b in ("origin/HEAD", "origin/main", "origin/master", "main", "master"):
        base = git("merge-base", "HEAD", b).strip()
        if base: break
    nomes = set(git("diff", "--name-only", base or "HEAD").split("\n")) | set(git("ls-files", "-o", "--exclude-standard").split("\n"))
    return sorted(n for n in nomes if n and os.path.isfile(n) and not FORA & set(n.split("/")))


def todos():
    nomes = [n for n in git("ls-files", "-co", "--exclude-standard").split("\n") if n]
    return sorted(n for n in nomes if os.path.isfile(n) and not FORA & set(n.split("/")))


def cartoes():
    """{area: {arquivos, testes}} lidos das linhas 'Arquivos:' e 'Testes:' de .claude/areas/*.md"""
    d = ".claude/areas"
    fora = {}
    for n in sorted(os.listdir(d)) if os.path.isdir(d) else []:
        if not n.endswith(".md"): continue
        campos = {"arquivos": [], "testes": []}
        for l in ler(f"{d}/{n}").split("\n"):
            m = re.match(r"(Arquivos|Testes):\s*(.+)", l)
            if m: campos[m.group(1).lower()] += m.group(2).replace("`", "").split()
        fora[n[:-3]] = campos
    return fora


# ---------- medir
def medir():
    ruim = []
    p = notas_principais()
    print("Lido em TODA conversa:")
    if p:
        b = os.path.getsize(p); print(f"  {p}: {b / 1000:.1f} KB, cerca de {tokens(b)} tokens")
        if b > LIMITE_NOTAS: ruim.append(f"{p} passou de {LIMITE_NOTAS // 1000} KB: leve detalhes para a área ou o histórico")
    else: print("  sem arquivo de notas")
    desc = 0
    for d in (".claude/agents", ".claude/skills"):
        for r, _, fs in os.walk(d):
            for f in fs:
                if f.endswith(".md") and (d.endswith("agents") or f == "SKILL.md"):
                    m = re.search(r"^description:\s*(.+)$", ler(f"{r}/{f}"), re.M); desc += len((m.group(1) if m else "").encode())
    print(f"  descrições de agentes e skills: cerca de {tokens(desc)} tokens")
    print("Lido só quando precisa:")
    for d in (".claude/areas", ".claude/historico"):
        fs = [f"{d}/{n}" for n in sorted(os.listdir(d)) if n.endswith(".md")] if os.path.isdir(d) else []
        print(f"  {d}: {len(fs)} arquivos, {sum(map(os.path.getsize, fs)) / 1000:.0f} KB")
        if d.endswith("areas"):
            ruim += [f"{f} passou de {LIMITE_CARTAO // 1000} KB" for f in fs if os.path.getsize(f) > LIMITE_CARTAO]
    for r in ruim: print("  ✘", r)
    return 1 if ruim else 0


# ---------- buscar
def partir(texto, er):
    atual, fora = [], []
    for l in texto.split("\n"):
        if re.match(er, l) and atual: fora.append("\n".join(atual)); atual = []
        atual.append(l)
    return fora + ["\n".join(atual)]


def trechos(texto):
    """Cada item da lista ou título começa um trecho; só item muito grande é partido nos subtítulos em negrito."""
    fora = []
    for t in partir(texto, r"#+ |- |\d+\. |\*\*"):
        fora += partir(t, r"  \*\*[^*]{6,}:\*\*") if len(t) > 3000 else [t]
    return [t for t in fora if t.strip() and not t.startswith("<!--")]


def buscar(args):
    area, maximo, inteiro, termos = None, 3, False, []
    i = 0
    while i < len(args):
        if args[i] in ("--area", "--max"):
            if i + 1 >= len(args): print(f"Falta o valor de {args[i]}"); return 2
            if args[i] == "--area": area = args[i + 1]
            elif args[i + 1].isdigit(): maximo = int(args[i + 1])
            else: print("--max precisa de um número"); return 2
            i += 1
        elif args[i] == "--inteiro": inteiro = True
        else: termos += simples(args[i]).split()
        i += 1
    if not termos: print('Diga o que procurar: buscar "palavra"'); return 2
    achados, ordem = [], 0
    for d in (".claude/areas", ".claude/historico"):
        for n in sorted(os.listdir(d)) if os.path.isdir(d) else []:
            if not n.endswith(".md") or (area and n != f"{area}.md"): continue
            for t in trechos(ler(f"{d}/{n}")):
                ordem += 1; s = simples(t)
                if all(x in s for x in termos):
                    titulo = (re.match(r"\W*\*\*(.+?)\*\*", s, re.S) or [0, s[:160]])[1]
                    achados.append((sum(x in titulo for x in termos), ordem, f"{d.split('/')[-1]}/{n}", t))
    if not achados: print("Nada encontrado. Tente uma palavra mais curta ou tire o --area."); return 0
    achados.sort(key=lambda a: (-a[0], -a[1]))  # título que bate primeiro; empate: o mais novo
    for _, _, onde, t in achados[:maximo]:
        corte = len(t) if inteiro else 1500
        print(f"== {onde}\n{t[:corte].strip()}{' […] (--inteiro mostra tudo)' if len(t) > corte else ''}\n")
    resto = achados[maximo:]
    if resto:
        print(f"Mais {len(resto)} trechos (só os títulos, no máximo 12):")
        for _, _, onde, t in resto[:12]: print(f"  {onde}: {re.sub(r'[*`#]|\s+', ' ', t)[:90].strip()}")
    return 0


# ---------- onde
def areas_de(arquivo, mapa):
    return [a for a, c in mapa.items() if any(fnmatch.fnmatch(arquivo, p) for p in c["arquivos"])]


def onde(args):
    mapa = cartoes(); nomes = args or mudados(); usadas = {}
    for n in nomes:
        for a in areas_de(n, mapa) or ["(sem área)"]: usadas.setdefault(a, []).append(n)
    if not nomes: print("Nada mudou.")
    for a, ns in usadas.items():
        print(f"{a}: {', '.join(ns[:8])}{f' e mais {len(ns) - 8}' if len(ns) > 8 else ''}")
        if a in mapa: print(f"   leia .claude/areas/{a}.md\n   testes: {' '.join(mapa[a]['testes']) or '(nenhum anotado)'}")
    return 0


# ---------- varrer
SEGREDOS = [(r"-----BEGIN (?:RSA |EC )?PRIVATE KEY-----\s*\\?n?\s*[A-Za-z0-9+/=]{20}", "chave privada"), (r"\bAKIA[0-9A-Z]{16}\b", "chave da AWS"),
            (r"\bgh[pousr]_[A-Za-z0-9]{36}\b", "token do GitHub"), (r"\bsk-(?:ant-)?[A-Za-z0-9_-]{32,}\b", "chave de API"),
            (r"\bAPP_USR-\d{10,}-\d{6}-[0-9a-f]{32}-\d+\b", "token do Mercado Pago"), (r"\bsk_live_[A-Za-z0-9]{20,}\b", "chave da Stripe")]
TEXTO = (".js", ".mjs", ".cjs", ".ts", ".tsx", ".jsx", ".html", ".css", ".json", ".webmanifest", ".md", ".py", ".sh", ".yml", ".yaml", ".rules", ".java", ".kt", ".xml", ".txt", ".env")


def sintaxe(nome, t):
    """Erro de sintaxe ou None. O JavaScript é conferido como módulo quando usa import/export (o node sozinho deixa passar)."""
    if nome.endswith((".json", ".webmanifest")):
        if os.path.basename(nome).startswith(("tsconfig", "jsconfig")): return None  # aceitam comentário
        try: json.loads(t)
        except ValueError as e: return f"JSON inválido: {e}"
    elif nome.endswith((".js", ".mjs", ".cjs")) and shutil.which("node"):
        modulo = nome.endswith(".mjs") or (not nome.endswith(".cjs") and re.search(r"^\s*(?:import\b[^(\n]*['\"{*]|export\b)", t, re.M))
        ext = ".mjs" if modulo else ".cjs"
        with tempfile.NamedTemporaryFile("w", suffix=ext, delete=False, encoding="utf-8") as f: f.write(t)
        try:
            r = subprocess.run(["node", "--check", f.name], capture_output=True, text=True)
            if r.returncode:
                linha = re.search(re.escape(f.name) + r":(\d+)", r.stderr); erro = re.search(r"^\w*Error:.*", r.stderr, re.M)
                return f"linha {linha.group(1) if linha else '?'}: {erro.group(0) if erro else 'erro de sintaxe'}"
        finally: os.unlink(f.name)
    elif nome.endswith(".py"):
        try: compile(t, nome, "exec")
        except SyntaxError as e: return f"linha {e.lineno}: {e.msg}"
    elif nome.endswith(".sh") and shutil.which("bash"):
        r = subprocess.run(["bash", "-n", nome], capture_output=True, text=True)
        if r.returncode: return r.stderr.strip().split("\n")[0]
    return None


def sem_comentario(t, html):
    if html: return re.sub(r"<!--.*?-->", "", t, flags=re.S)
    return re.sub(r"/\*.*?\*/", lambda m: "\n" * m.group(0).count("\n"), re.sub(r"(?m)^\s*//.*$", "", t), flags=re.S)


def faltando(nome, t):
    """Arquivos locais citados que não existem."""
    if nome.endswith((".js", ".mjs", ".cjs")):
        alvos = re.findall(r"""(?:^|[;\n}])\s*(?:import|export)\b[^'"`;()]*?['"](\.{1,2}/[^'"]+)['"]|\bimport\(\s*['"](\.{1,2}/[^'"]+)['"]\s*\)""", sem_comentario(t, False))
        alvos = [a or b for a, b in alvos]
    elif nome.endswith(".html"):
        limpo = re.sub(r"(?s)(<script\b[^>]*>).*?</script>", r"\1</script>", sem_comentario(t, True))
        alvos = re.findall(r"""<(?:script|img|link|iframe|source)\b[^>]*?\s(?:src|href)=["']([^"']+)["']""", limpo) + re.findall(r"""<a\b[^>]*?\shref=["']([^"'#]+\.html)[^"']*["']""", limpo)
    elif nome.endswith(".css"):
        alvos = re.findall(r"""url\(\s*['"]?([^'")]+)['"]?\s*\)""", sem_comentario(t, False))
    else: return []
    fora = []
    for a in alvos:
        if re.match(r"(?:[a-z][a-z0-9+.-]*:|//|#|\$|\{)", a, re.I) or "${" in a or "{{" in a: continue
        limpo = unquote(re.split(r"[?#]", a)[0])
        if not limpo or limpo.endswith("/"): continue
        alvo = limpo.lstrip("/") if limpo.startswith("/") else os.path.normpath(os.path.join(os.path.dirname(nome), limpo))
        if any(os.path.exists(alvo + e) for e in ("", ".js", ".mjs", ".ts", ".tsx", ".jsx", "/index.js", "/index.html", ".html")): continue
        # JavaScript copiado para outra pasta na hora de publicar, ou rodado dentro da página por um teste
        if nome.endswith((".js", ".mjs", ".cjs")) and os.path.exists(re.sub(r"^(?:\.{1,2}/)+", "", limpo)): continue
        fora.append(limpo)
    return sorted(set(fora))


def conferir_notas():
    """Notas, áreas e agentes batem com o projeto?"""
    ruim, mapa, nomes = [], cartoes(), todos()
    for a, c in mapa.items():
        for p in c["arquivos"]:
            if not any(fnmatch.fnmatch(n, p) for n in nomes): ruim.append((f".claude/areas/{a}.md", f"cita arquivo que não existe: {p}"))
        for t in c["testes"]:
            if not any(os.path.splitext(os.path.basename(n))[0] == os.path.splitext(os.path.basename(t))[0] for n in nomes): ruim.append((f".claude/areas/{a}.md", f"cita teste que não existe: {t}"))
    d = ".claude/agents"
    for n in sorted(os.listdir(d)) if os.path.isdir(d) else []:
        if not n.endswith(".md"): continue
        t = ler(f"{d}/{n}"); m = re.match(r"---\n(.*?)\n---\n", t, re.S)
        if not m: ruim.append((f"{d}/{n}", "sem o cabeçalho (---)")); continue
        nome = re.search(r"^name:\s*(\S+)", m.group(1), re.M)
        if not nome or nome.group(1) != n[:-3]: ruim.append((f"{d}/{n}", "o name: não é igual ao nome do arquivo"))
        if not re.search(r"^description:\s*\S", m.group(1), re.M): ruim.append((f"{d}/{n}", "sem description:"))
        for cit in re.findall(r"\.claude/areas/[\w-]+\.md", t):
            if not os.path.isfile(cit): ruim.append((f"{d}/{n}", f"cita {cit}, que não existe"))
    p = notas_principais()
    if p:
        t = ler(p)
        for cit in sorted(set(re.findall(r"`((?:\.claude|_?\w+)/[\w./-]+\.\w+)`", t))):
            if os.path.isdir(cit.split("/")[0]) and not os.path.exists(cit): ruim.append((p, f"cita {cit}, que não existe"))
        if os.path.getsize(p) > LIMITE_NOTAS: ruim.append((p, f"passou de {LIMITE_NOTAS // 1000} KB"))
    return ruim


def varrer(args):
    tudo = "--tudo" in args; dados = [a for a in args if not a.startswith("--")]
    nao_existe = [a for a in dados if not os.path.isfile(a)]
    nomes = [a for a in dados if os.path.isfile(a)] or ([] if dados else todos() if tudo else mudados())
    ruim = [(a, "arquivo não encontrado") for a in nao_existe]; lidos = 0
    for n in nomes:
        if ignorado(n) and not dados: continue
        if not n.endswith(TEXTO) and os.path.basename(n) != ".env": continue
        if os.path.getsize(n) > 5_000_000: continue
        t = ler(n); lidos += 1
        if re.search(r"^(?:<{7} |>{7} )", t, re.M): ruim.append((n, "sobra de conflito do git (<<<<<<<)"))
        for er, o_que in SEGREDOS:
            if re.search(er, t): ruim.append((n, f"parece ter {o_que}: NÃO publicar"))
        e = sintaxe(n, t)
        if e: ruim.append((n, e))
        for f in faltando(n, t): ruim.append((n, f"aponta para arquivo que não existe: {f}"))
    # Arquivo apagado ou renomeado: quem ainda aponta para ele?
    if not tudo and not dados:
        base = git("merge-base", "HEAD", "origin/main").strip() or "HEAD"
        sumiram = {os.path.basename(x) for x in git("diff", "--name-only", "--diff-filter=DR", "--no-renames", base).split("\n") if x}
        if sumiram:
            for n in todos():
                if n not in nomes and n.endswith((".js", ".mjs", ".html", ".css")):
                    for f in faltando(n, ler(n)):
                        if os.path.basename(f) in sumiram: ruim.append((n, f"ainda aponta para o arquivo apagado: {f}"))
    ruim += conferir_notas()
    for n, o in ruim: print(f"  ✘ {n}: {o}")
    print(f"{lidos} arquivos conferidos, {len(ruim)} problema(s).")
    return 1 if ruim else 0


# ---------- iniciar
def iniciar():
    m = f"{AQUI}/modelos"
    criar = {"CLAUDE.md": f"{m}/CLAUDE.md", ".claude/areas/exemplo.md": f"{m}/area.md", ".claude/agents/exemplo.md": f"{m}/agente.md", ".claude/historico/exemplo.md": f"{m}/historico.md"}
    if notas_principais(): del criar["CLAUDE.md"]; print(f"{notas_principais()} já existe: não mexi nele.")
    for d, o in criar.items():
        pasta = os.path.dirname(d)
        if os.path.exists(d) or (pasta and os.path.isdir(pasta) and os.listdir(pasta)): print(f"  já existe, não mexi: {pasta or d}"); continue
        if pasta: os.makedirs(pasta, exist_ok=True)
        shutil.copyfile(o, d); print("  criado:", d)
    return 0


if __name__ == "__main__":
    os.chdir(raiz())
    acao, args = (sys.argv[1:2] or [""])[0], sys.argv[2:]
    acoes = {"medir": medir, "buscar": lambda: buscar(args), "onde": lambda: onde(args), "varrer": lambda: varrer(args), "iniciar": iniciar}
    if acao not in acoes: print(__doc__); sys.exit(2)
    sys.exit(acoes[acao]())
