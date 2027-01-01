# Leva as funções do nível geral para dentro das partes ("match") que as usam, sem mudar o que as regras fazem.
# Por quê (01/01/2027): o Firebase recusou a publicação com "too complex to compile. Reduce the number of functions declared in the same scope (at
# service or database level), or move helper functions into the match blocks that use them". Eram 74 no nível geral (71 na versão de antes).
# Função usada por até MAX partes: uma cópia em cada uma. Sem uso: sai. As outras ficam onde estão.
# Uso: python3 descer-funcoes.py arquivo.rules [MAX=3]   (reescreve o arquivo; falha se passar de TETO no nível geral)
import re, sys
arq, MAX, TETO = sys.argv[1], int(sys.argv[2]) if len(sys.argv) > 2 else 3, 40
s = open(arq, encoding="utf-8").read()
TOK = re.compile(r"""//[^\n]*|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|[A-Za-z_]\w*|.""", re.S)
CURINGA = re.compile(r"\{\w+(=\*\*)?\}")
CHAMA = re.compile(r"""//[^\n]*|'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|(?<![\w.])([A-Za-z_]\w*)\s*\(""")
chamadas = lambda t: {m.group(1) for m in CHAMA.finditer(t) if m.group(1)}
cab = re.search(r"match /databases/\{\w+\}/documents\s*\{", s).end()

itens, nivel, ini, i = [], 0, None, cab   # (tipo, início, onde abre o corpo, fim)
while True:
    m = TOK.match(s, i); t, a, i = m.group(0), m.start(), m.end()
    if nivel == 0 and ini is None:
        if t in ("match", "function"): ini, tipo, abre = a, t, None
        elif t == "}": break
        else: assert t.isspace() or t.startswith("//"), t
        continue
    if t == "{":
        c = CURINGA.match(s, a)
        if c and s[a - 1] == "/": i = c.end(); continue
        if nivel == 0: abre = i
        nivel += 1
    elif t == "}":
        nivel -= 1
        if nivel == 0: itens.append((tipo, ini, abre, i)); ini = None
fn = {re.match(r"function\s+(\w+)", s[a:f]).group(1): (a, b, f) for t, a, b, f in itens if t == "function"}
partes = [(a, b, f) for t, a, b, f in itens if t == "match"]
assert len(fn) == sum(t == "function" for t, *_ in itens), "duas funções com o mesmo nome no nível geral"
usa = {n: chamadas(s[b:f]) & set(fn) for n, (a, b, f) in fn.items()}
def tudo(z):
    r, p = set(), list(z)
    while p:
        n = p.pop()
        if n not in r: r.add(n); p += usa[n]
    return r
onde = {n: [] for n in fn}
for k, (a, b, f) in enumerate(partes):
    for n in tudo(chamadas(s[b:f]) & set(fn)): onde[n].append(k)
# Quem é chamada por uma função que fica no nível geral também fica.
desce = {n for n in fn if len(onde[n]) <= MAX}
while True:
    fora = {n for n in desce if any(n in usa[x] for x in fn if x not in desce)}
    if not fora: break
    desce -= fora
entra = {}
for n in desce:
    for k in onde[n]: entra.setdefault(k, []).append(n)
ordem = list(fn)
for k, ns in entra.items():
    a, b, f = partes[k]; locais = set(re.findall(r"function\s+(\w+)", s[b:f]))
    for n in ns:  # nada de nome que já exista lá dentro, nem de chamada que passaria a valer outra função
        assert n not in locais and not (chamadas(s[fn[n][1]:fn[n][2]]) & locais), (n, s[a:b])
        # variável do caminho ({id}) com o mesmo nome de algo que a função usa sem declarar
        corpo, livres = s[fn[n][0]:fn[n][2]], set(re.findall(r"\{(\w+)", s[a:b]))
        decl = set(re.findall(r"let\s+(\w+)", corpo)) | {p.strip() for p in re.search(r"\(([^)]*)\)", corpo).group(1).split(",")}
        soltas = {x for x in re.findall(r"(?<![\w.'/])([A-Za-z_]\w*)\b(?!\s*\()", re.sub(r"""'(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*\"""", "''", corpo))}
        assert not (livres & soltas - decl), (n, livres & soltas - decl)
trocas = [(fn[n][0], fn[n][2], "") for n in desce]
for k, ns in entra.items():
    trocas.append((partes[k][1], partes[k][1], "\n" + "\n".join(s[fn[n][0]:fn[n][2]] for n in sorted(ns, key=ordem.index))))
for a, f, novo in sorted(trocas, reverse=True): s = s[:a] + novo + s[f:]
s = re.sub(r"\n{2,}", "\n", s)
open(arq, "w", encoding="utf-8").write(s)
fica = len(fn) - len(desce)
print(f"nível geral: {len(fn)} → {fica} funções · {sum(len(v) for v in entra.values())} cópias nas partes · {len(s.encode())} bytes")
if fica > TETO: sys.exit(f"ERRO: mais de {TETO} funções no nível geral: o Firebase pode recusar. Declare dentro do match que usa.")
