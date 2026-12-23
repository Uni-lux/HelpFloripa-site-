#!/usr/bin/env python3
"""Ícones das telas nativas do app = os MESMOS desenhos do mensagens.html (<symbol id="i-...">), em app-android/.../IconesMsg.java.
Mudou um ícone no mensagens.html: rodar de novo (python3 scripts/arte/gerar-icones-app.py)."""
import pathlib, re
R = pathlib.Path(__file__).resolve().parents[2]
h = (R / "mensagens.html").read_text()
at = lambda t, k, d=None: (m.group(1) if (m := re.search(rf'\b{k}="([^"]*)"', t)) else d)
def separar(d):
    """O leitor de desenhos do Android não entende as marcas do arco coladas ("a2 2 0 012-2"): tudo vai separado."""
    r = []
    for c, resto in re.findall(r"([a-zA-Z])([^a-zA-Z]*)", d):
        n, i = [], 0
        while True:
            m = re.compile(r"[\s,]*").match(resto, i); i = m.end()
            if i >= len(resto): break
            m = re.compile(r"[01]" if c in "aA" and len(n) % 7 in (3, 4) else r"[-+]?(?:\d+\.?\d*|\.\d+)").match(resto, i)
            n.append(m.group(0)); i = m.end()
        r.append(c + " ".join(n))
    return "".join(r)
def caminho(tag, a):
    n = lambda k, d=0: float(at(a, k, d))
    f = lambda v: f"{v:.3f}".rstrip("0").rstrip(".")
    if tag == "path": return separar(at(a, "d"))
    if tag == "circle":
        x, y, r = n("cx"), n("cy"), n("r")
        return f"M{f(x-r)} {f(y)}a{f(r)} {f(r)} 0 1 0 {f(2*r)} 0a{f(r)} {f(r)} 0 1 0 {f(-2*r)} 0z"
    x, y, w, al, r = n("x"), n("y"), n("width"), n("height"), n("rx")
    a_ = f"a{f(r)} {f(r)} 0 0 1"
    return (f"M{f(x+r)} {f(y)}h{f(w-2*r)}{a_} {f(r)} {f(r)}v{f(al-2*r)}{a_} {f(-r)} {f(r)}h{f(-(w-2*r))}{a_} {f(-r)} {f(-r)}v{f(-(al-2*r))}{a_} {f(r)} {f(-r)}z")
linhas = []
for m in re.finditer(r'<symbol id="i-([\w-]+)"[^>]*>(.*?)</symbol>', h, re.S):
    partes = []
    for tag, a in re.findall(r"<(path|circle|rect)\b([^>]*?)/?>", m.group(2)):
        cheio = 'fill="currentColor"' in a or "fill:currentColor" in a
        so = 'stroke="none"' in a or "stroke:none" in a
        marca = "#" if so else "+" if cheio else "!" if 'stroke="#fff"' in a else ""
        partes.append(marca + caminho(tag, a))
    linhas.append(f'        por("{m.group(1)}", "{"|".join(partes)}");')
# setas das chamadas (setaChamada no mensagens-app.js)
linhas += ['        por("seta-saiu", "M7 17L17 7M9 7h8v8");', '        por("seta-entrou", "M17 7L7 17M15 17H7V9");']
(R / "app-android/android/app/src/main/java/br/com/helpfloripa/app/IconesMsg.java").write_text('''package br.com.helpfloripa.app;

import java.util.HashMap;
import java.util.Map;

/** GERADO por scripts/arte/gerar-icones-app.py a partir do mensagens.html: não editar à mão.
 *  Partes separadas por "|". Começo: # cheio sem traço · + cheio com traço · ! traço branco (o "check" do selo). */
final class IconesMsg {
    private IconesMsg() {}
    static final Map<String, String> TODOS = new HashMap<>();
    private static void por(String n, String d) { TODOS.put(n, d); }
    static {
''' + "\n".join(linhas) + "\n    }\n}\n")
print(len(linhas), "ícones")
