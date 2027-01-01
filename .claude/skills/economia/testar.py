#!/usr/bin/env python3
"""Prova a economia.py num projeto de mentira: cada defeito plantado precisa ser achado, e o que está certo não pode acusar."""
import os, subprocess, sys, tempfile
F = os.path.join(os.path.dirname(os.path.abspath(__file__)), "economia.py")
falhas = 0


def sh(*a, d): return subprocess.run(a, cwd=d, capture_output=True, text=True)
def eco(d, *a): r = sh(sys.executable, F, *a, d=d); return r.returncode, r.stdout + r.stderr
def por(d, n, t):
    os.makedirs(os.path.dirname(os.path.join(d, n)) or d, exist_ok=True)
    with open(os.path.join(d, n), "w", encoding="utf-8") as f: f.write(t)
def ver(nome, ok, extra=""):
    global falhas
    print(("  ✔ " if ok else "  ✘ ") + nome + ("" if ok else f"\n{extra}")); falhas += not ok


with tempfile.TemporaryDirectory() as d:
    sh("git", "init", "-q", "-b", "main", d=d); sh("git", "config", "user.email", "t@t", d=d); sh("git", "config", "user.name", "t", d=d)
    por(d, "README.md", "oi\n"); por(d, "b.js", "export const b = 1;\n"); por(d, "c.js", "export const c = 1;\n")
    por(d, "a.js", 'import { b } from "./b.js?v=3";\nimport {\n  c,\n} from "./c.js";\n// import x from "./velho.js"\nconsole.log(b, c, `import y from "./texto.js"`);\n')
    por(d, "index.html", '<!-- <img src="antigo.png"> --><script type="module" src="a.js?v=1"></script><a href="https://x.com/y.html">x</a><img src="data:image/png;base64,xx">\n')
    cod, t = eco(d, "iniciar"); ver("iniciar cria a estrutura", cod == 0 and os.path.isfile(f"{d}/.claude/agents/exemplo.md") and os.path.isfile(f"{d}/CLAUDE.md"), t)
    por(d, "CLAUDE.md", open(f"{d}/CLAUDE.md", encoding="utf-8").read() + "MEU\n")
    eco(d, "iniciar"); ver("iniciar de novo não escreve por cima", open(f"{d}/CLAUDE.md", encoding="utf-8").read().endswith("MEU\n"))
    sh("git", "add", "-A", d=d); sh("git", "commit", "-qm", "1", d=d)
    cod, t = eco(d, "varrer", "--tudo"); ver("projeto certo passa sem alarme falso", cod == 0, t)
    cod, t = eco(d, "medir"); ver("medir passa com notas pequenas", cod == 0, t)

    def plantar(nome, arquivo, conteudo, espera):
        antes = open(f"{d}/{arquivo}", encoding="utf-8").read() if os.path.isfile(f"{d}/{arquivo}") else None
        por(d, arquivo, conteudo); cod, t = eco(d, "varrer"); ver(nome, cod == 1 and espera in t, t)
        os.remove(f"{d}/{arquivo}") if antes is None else por(d, arquivo, antes)
    plantar("aspas quebradas num módulo", "q.js", 'import "./b.js";\nconst a = "x "y" z";\n', "q.js: linha 2")
    plantar("import de arquivo que não existe", "q.js", 'import "./nada.js";\n', "./nada.js")
    plantar("página com imagem que não existe", "q.html", '<img alt="x" src="sumiu.png">', "sumiu.png")
    plantar("JSON quebrado", "q.json", '{"a": 1,}', "JSON inválido")
    plantar("sobra de conflito", "q.md", "<" * 7 + " HEAD\na\n", "conflito")
    plantar("chave privada", "q.txt", "-----BEGIN PRIVATE" + " KEY-----\n" + "A" * 40, "chave privada")
    plantar("Python quebrado", "q.py", "def x(:\n", "linha 1")
    plantar("área que cita arquivo sumido", ".claude/areas/exemplo.md", "Arquivos: nao-tem.js\nTestes:\n", "nao-tem.js")
    plantar("agente sem cabeçalho", ".claude/agents/exemplo.md", "oi\n", "sem o cabeçalho")
    plantar("notas grandes demais", "CLAUDE.md", "x" * 21_000, "passou de 20 KB")
    os.remove(f"{d}/b.js"); cod, t = eco(d, "varrer"); ver("arquivo apagado ainda em uso", cod == 1 and "apagado: ./b.js" in t, t)
    por(d, "b.js", "export const b = 1;\n")

    por(d, ".claude/historico/exemplo.md", "# H\n\n- **Botão azul (2026):** ligação nova.\n  detalhe\n- **Outro:** cita o botão.\n")
    cod, t = eco(d, "buscar", "BOTAO"); ver("buscar ignora acento e maiúscula, e o título vem primeiro", cod == 0 and t.find("Botão azul") < t.find("Outro") and "detalhe" in t, t)
    cod, t = eco(d, "buscar", "botão", "--area"); ver("opção sem valor avisa", cod == 2, t)
    cod, t = eco(d, "onde", "README.md", "b.js"); ver("onde diz a área e o que não tem área", "exemplo: README.md" in t and "(sem área): b.js" in t, t)
    os.makedirs(f"{d}/sub", exist_ok=True); cod, t = eco(f"{d}/sub", "medir"); ver("funciona a partir de uma subpasta", "CLAUDE.md" in t, t)
print("Tudo certo." if not falhas else f"{falhas} falha(s)."); sys.exit(1 if falhas else 0)
