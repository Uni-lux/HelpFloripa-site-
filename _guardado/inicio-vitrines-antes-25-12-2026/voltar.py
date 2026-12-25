# Põe de volta o desenho ANTIGO (até 25/12/2026) do Início e das vitrines, só na(s) página(s) pedida(s).
# Uso, na raiz do repositório:  python3 _guardado/inicio-vitrines-antes-25-12-2026/voltar.py index servicos ...
# Só troca o HTML: o código, as correções e a abertura rápida de hoje continuam. Os ?v= saem com os números de hoje.
import re, sys, os
AQUI = os.path.dirname(os.path.abspath(__file__)); RAIZ = os.path.join(AQUI, "..", "..")
TODAS = ["index", "servicos", "delivery", "shopping", "imoveis", "saude", "automotivo"]
pedidas = sys.argv[1:]
if not pedidas or any(p not in TODAS for p in pedidas): sys.exit("Diga as páginas: " + " ".join(TODAS))
PAT = re.compile(r'([\w.-]+\.(?:js|css|png|webp|svg|ico))(\?(?:tipo=\w+&(?:amp;)?)?v=)(\d+)')
for p in pedidas:
    arq = os.path.join(RAIZ, p + ".html")
    hoje = {m[1] + m[2]: m[3] for m in PAT.finditer(open(arq, encoding="utf-8").read())}
    velho = open(os.path.join(AQUI, "paginas", p + ".html"), encoding="utf-8").read()
    faltou = sorted({m[1] for m in PAT.finditer(velho) if m[1] + m[2] not in hoje})
    # A nota 4,8 de exemplo era inventada: não volta.
    velho = re.sub(r'\n[ \t]*<div class="exemplo-nota".*?\n([ \t]*)</div>(?=\n[ \t]*</(?:div|section)>)', "", velho, flags=re.S)
    novo = PAT.sub(lambda m: m[1] + m[2] + hoje.get(m[1] + m[2], m[3]), velho)
    open(arq, "w", encoding="utf-8").write(novo)
    print(p + ".html voltou ao desenho antigo.", ("Conferir o ?v= de: " + ", ".join(faltou)) if faltou else "", "ATENÇÃO: sobrou exemplo-nota" if "exemplo-nota" in novo else "")
print("Agora: python3 _testes/versoes.py, abrir as páginas e rodar os testes das vitrines.")
