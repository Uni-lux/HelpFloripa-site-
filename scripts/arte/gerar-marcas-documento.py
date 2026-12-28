#!/usr/bin/env python3
"""Marcas dos documentos baixados no painel (PDF e Excel), em fundo branco: Help Floripa (ponte + nome) e Uni-lux, a dona da
marca (o quadradinho com o U e a estrela). Gera doc-marca.jpg e doc-unilux.jpg (JPEG: entra direto no PDF)
e unilux-claro/escuro.webp (assinatura "Uma empresa" nas páginas).
Rodar da raiz: python3 scripts/arte/gerar-marcas-documento.py (Pillow)."""
import math, os
from PIL import Image, ImageDraw, ImageFilter, ImageFont
R = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
F = lambda *p: os.path.join(R, *p)
SORA = lambda t: ImageFont.truetype(F("app-android/android/app/src/main/res/font/marca_sora.ttf"), t)
TINTA, CIANO = (11, 27, 42), (0, 135, 194)
S = 2

def marca():
    alt = 120 * S; est, ond = (Image.open(F("scripts/arte/fonte", n)).convert("RGBA") for n in ("ponte-estrutura.png", "ponte-ondas.png"))
    larg = round(alt * est.width / est.height); im = Image.new("RGB", (larg + 520 * S, alt + 16 * S), "white")
    for m, cor in ((est, TINTA), (ond, CIANO)):
        im.paste(Image.new("RGB", (larg, alt), cor), (0, 8 * S), m.resize((larg, alt), Image.LANCZOS).getchannel("A"))
    d = ImageDraw.Draw(im); f = SORA(58 * S); x = larg + 26 * S; y = im.height // 2
    d.text((x, y), "HELP", font=f, fill=TINTA, anchor="lm"); x += d.textlength("HELP ", font=f)
    d.text((x, y), "FLORIPA", font=f, fill=CIANO, anchor="lm"); x += d.textlength("FLORIPA", font=f)
    im.crop((0, 0, int(x) + 4 * S, im.height)).save(F("doc-marca.jpg"), quality=92, optimize=True)

def unilux(tinta=(17, 20, 24), nome="doc-unilux.jpg"):
    """A marca da Uni-lux como ela é (print do dono, 28/12/2026): quadradinho escuro com o U em degradê e a estrela branca
    acesa; "Uni" na cor do texto e "-lux" em laranja. Letra Inter ExtraBold (fonts-inter)."""
    k = 2; L = 340 * k; mist = lambda a, b, u: tuple(round(p + (q - p) * u) for p, q in zip(a, b))
    amar, lar, verm = (255, 208, 106), (255, 159, 28), (255, 106, 61)
    grad = lambda t: mist(amar, lar, t * 2) if t < .5 else mist(lar, verm, t * 2 - 1)
    cx = Image.new("RGB", (L, L), (18, 16, 12)); g = Image.new("RGB", (L, L)); px = g.load()
    for yy in range(L):
        for xx in range(L): px[xx, yy] = grad(max(0, min(1, ((xx / k - 84) + (yy / k - 100)) / 344)))
    m = Image.new("L", (L, L), 0); d = ImageDraw.Draw(m); r = 17
    pts = [(101, 117), (101, 186)] + [(170 - 69 * math.cos(math.radians(a)), 186 + 69 * math.sin(math.radians(a))) for a in range(0, 181, 2)] + [(239, 117)]
    for a, b in zip(pts, pts[1:]):
        for i in range(41): x, y = a[0] + (b[0] - a[0]) * i / 40, a[1] + (b[1] - a[1]) * i / 40; d.ellipse([(x - r) * k, (y - r) * k, (x + r) * k, (y + r) * k], fill=255)
    cx.paste(g, (0, 0), m)
    luz = Image.new("L", (L, L), 0); ImageDraw.Draw(luz).ellipse([(170 - 40) * k, (90 - 40) * k, (170 + 40) * k, (90 + 40) * k], fill=130); luz = luz.filter(ImageFilter.GaussianBlur(20 * k)); cx.paste(Image.new("RGB", (L, L), (255, 246, 220)), (0, 0), luz)
    ImageDraw.Draw(cx).polygon([((170 + (36 if i % 2 == 0 else 11) * math.sin(math.radians(i * 45))) * k, (90 - (36 if i % 2 == 0 else 11) * math.cos(math.radians(i * 45))) * k) for i in range(8)], fill=(255, 248, 226))
    f = ImageFont.truetype("/usr/share/fonts/opentype/inter/Inter-ExtraBold.otf", 180 * k); im = Image.new("RGBA", (1300 * k, L), (0, 0, 0, 0))
    canto = Image.new("L", (L, L), 0); ImageDraw.Draw(canto).rounded_rectangle([0, 0, L - 1, L - 1], 88 * k, fill=255); im.paste(cx, (0, 0), canto)
    x, base = 430 * k, 236 * k; d = ImageDraw.Draw(im); lar_t = f.getlength("-lux") - 14 * k; x0 = None
    for c in "Uni-lux":
        if c == "-": x0 = x
        if x0 is None: d.text((x, base), c, font=f, fill=tinta, anchor="ls")
        else:
            t = Image.new("L", im.size, 0); ImageDraw.Draw(t).text((x, base), c, font=f, fill=255, anchor="ls")
            faixa = Image.new("RGB", im.size, "white"); fd = ImageDraw.Draw(faixa)
            for xx in range(int(x0), int(x0 + lar_t) + 40): fd.line([(xx, 0), (xx, L)], fill=mist((255, 159, 28), (255, 106, 61), min(1, (xx - x0) / lar_t)))
            im.paste(faixa, (0, 0), t)
        x += f.getlength(c) - 3.5 * k
    im = im.crop((0, 0, int(x) + 10 * k, L)); alt = 240 if nome.endswith("jpg") else 88; im = im.resize((round(im.width * alt / L), alt), Image.LANCZOS)
    if nome.endswith("jpg"): fundo = Image.new("RGB", im.size, "white"); fundo.paste(im, (0, 0), im); fundo.save(F(nome), quality=93, optimize=True)
    else: im.save(F(nome), lossless=True)

marca(); unilux()
unilux(nome="unilux-claro.webp"); unilux((243, 245, 246), "unilux-escuro.webp")  # nas páginas: tema claro e escuro
for n in ("doc-marca.jpg", "doc-unilux.jpg", "unilux-claro.webp", "unilux-escuro.webp"): i = Image.open(F(n)); print(n, i.size, os.path.getsize(F(n)))
