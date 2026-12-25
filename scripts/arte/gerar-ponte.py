#!/usr/bin/env python3
"""Gera todas as logos do Help Floripa a partir da ponte INTEIRA (15/12/2026, pedido do dono: pontas do tabuleiro
completas e afiladas, "picudas e estilosas", sem o quadrado em volta).

Fonte: scripts/arte/fonte/ponte-estrutura.png e ponte-ondas.png (máscaras brancas com transparência, 1150x603: separadas da versão que o dono mandou em 15/12/2026).
Gera (rodar da raiz do repositório: python3 scripts/arte/gerar-ponte.py; precisa de Pillow, numpy e fonttools+brotli):
  - logo-ponte-estrutura.webp, logo-ponte-ondas.webp, logo-ponte-marca.webp (máscaras usadas no CSS)
  - icone-192/512.png, icone-maskable-192/512.png, apple-touch-icon.png, android-chrome-*.png, favicon-*.png, favicon.ico
  - logo-app.png e logo-app-96.webp (painel), logo-horizontal.png (tela sem internet, também no app)
  - compartilhar.png (prévia ao compartilhar o link / Google)
  - app Android: mipmap-*/ic_launcher*.png e drawable-nodpi/abertura_ponte.png, abertura_ondas.png
"""
import io
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from fontTools.ttLib import TTFont

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
F = lambda *p: os.path.join(RAIZ, *p)
EST = Image.open(F("scripts", "arte", "fonte", "ponte-estrutura.png")).convert("RGBA")
OND = Image.open(F("scripts", "arte", "fonte", "ponte-ondas.png")).convert("RGBA")
CIANO = (0, 173, 238)
APP_RES = F("app-android", "android", "app", "src", "main", "res")


def marca_abertura():
    """Ícone da abertura do Android 12+ (288 dp, ponte com 160 dp no meio): claro e escuro. O mesmo tamanho da Abertura.java."""
    for pasta, cor in (("drawable-nodpi", (11, 27, 42)), ("drawable-night-nodpi", (255, 255, 255))):
        lado, larg = 1152, 640
        alt = round(larg * EST.height / EST.width)
        q = Image.new("RGBA", (lado, lado), (0, 0, 0, 0))
        grad = Image.new("RGBA", (larg, alt))
        for x in range(larg):
            k = x / larg
            grad.paste(tuple(round(a + (b - a) * k) for a, b in zip((0, 173, 238), (0, 135, 194))) + (255,), (x, 0, x + 1, alt))
        for m, tinta in ((EST, Image.new("RGBA", (larg, alt), cor + (255,))), (OND, grad)):
            t = tinta.copy(); t.putalpha(m.resize((larg, alt), Image.LANCZOS).getchannel("A"))
            q.alpha_composite(t, ((lado - larg) // 2, (lado - alt) // 2))
        os.makedirs(os.path.join(APP_RES, pasta), exist_ok=True)
        q.save(os.path.join(APP_RES, pasta, "abertura_marca.png"), optimize=True)


def fonte(peso, tam):
    tt = TTFont(F(f"fonte-marca-sora-{peso}.woff2"))
    tt.flavor = None
    b = io.BytesIO()
    tt.save(b)
    b.seek(0)
    return ImageFont.truetype(b, tam)


def degrade_v(w, h, cima, baixo):
    t = np.linspace(0, 1, h)[:, None, None]
    a = np.array(cima, float)[None, None, :]
    z = np.array(baixo, float)[None, None, :]
    return Image.fromarray(np.repeat((a + (z - a) * t), w, 1).astype(np.uint8), "RGB")


def ponte(largura, estrutura=(255, 255, 255), brilho=True):
    """Ponte colorida (RGBA) na largura pedida: estrutura sólida, ondas em degradê ciano e um brilho suave."""
    h = round(largura * EST.height / EST.width)
    e = EST.resize((largura, h), Image.LANCZOS).getchannel("A")
    o = OND.resize((largura, h), Image.LANCZOS).getchannel("A")
    out = Image.new("RGBA", (largura, h), (0, 0, 0, 0))
    out.paste(Image.new("RGB", (largura, h), estrutura), (0, 0), e)
    out.paste(degrade_v(largura, h, (70, 212, 255), (0, 112, 214)), (0, 0), o)
    if not brilho:
        return out
    pad = max(4, largura // 8)
    base = Image.new("RGBA", (largura + 2 * pad, h + 2 * pad), (0, 0, 0, 0))
    halo = Image.new("RGBA", base.size, (0, 0, 0, 0))
    halo.paste(Image.new("RGB", (largura, h), (0, 150, 230)), (pad, pad), o)
    halo = halo.filter(ImageFilter.GaussianBlur(largura / 22))
    halo.putalpha(halo.getchannel("A").point(lambda v: int(v * 0.75)))
    base.alpha_composite(halo)
    base.alpha_composite(out, (pad, pad))
    return base.crop((pad, pad, pad + largura, pad + h))


def fundo(tam, forte=1.0):
    """Preto com um brilho azul escuro vindo de baixo, como os ícones de antes."""
    y, x = np.mgrid[0:tam, 0:tam] / tam
    d = np.sqrt(((x - .5) / .75) ** 2 + ((y - .78) / .62) ** 2)
    k = np.clip(1 - d, 0, 1) ** 1.6 * forte
    cor = np.stack([0 * k, 52 * k, 92 * k], -1)
    return Image.fromarray(cor.astype(np.uint8), "RGB").convert("RGBA")


def icone(tam, frac, brilho=True, sobe=0.02):
    im = fundo(tam) if brilho else Image.new("RGBA", (tam, tam), (0, 0, 0, 255))
    p = ponte(round(tam * frac), brilho=brilho and tam >= 64)
    im.alpha_composite(p, ((tam - p.width) // 2, round((tam - p.height) / 2 - tam * sobe)))
    return im.convert("RGB")


def mascara(alpha, nome):
    w, h = alpha.size
    m = Image.new("RGBA", (w, h), (255, 255, 255, 0))
    m.putalpha(alpha)
    m.save(F(nome), "WEBP", lossless=True)


def nome_e_frase(d, x, y, tam, centro=False, largura=0):
    """HELP FLORIPA (Sora 700, FLORIPA em ciano) e a frase embaixo; devolve a largura usada."""
    f1, f2 = fonte(700, tam), fonte(600, round(tam * .3))
    help_, flo = "HELP ", "FLORIPA"
    lh, lf = d.textlength(help_, f1), d.textlength(flo, f1)
    frase = "TUDO QUE VOCÊ PRECISA EM UM SÓ LUGAR"
    lfr = d.textlength(frase, f2)
    total = max(lh + lf, lfr)
    x0 = x + (largura - (lh + lf)) / 2 if centro else x
    d.text((x0, y), help_, font=f1, fill=(255, 255, 255))
    d.text((x0 + lh, y), flo, font=f1, fill=CIANO)
    xf = x + (largura - lfr) / 2 if centro else x
    d.text((xf, y + tam * 1.22), frase, font=f2, fill=(160, 178, 190))
    return total


def main():
    # 1) Máscaras do site (CSS: acesso.css, mensagens.css, rede.css).
    a_est, a_ond = EST.getchannel("A"), OND.getchannel("A")
    mascara(a_est, "logo-ponte-estrutura.webp")
    mascara(a_ond, "logo-ponte-ondas.webp")
    mascara(Image.fromarray(np.maximum(np.asarray(a_est), np.asarray(a_ond))), "logo-ponte-marca.webp")

    # 2) Ícones do site.
    icone(512, .84).save(F("icone-512.png"))
    icone(192, .84).save(F("icone-192.png"))
    icone(512, .66).save(F("icone-maskable-512.png"))
    icone(192, .66).save(F("icone-maskable-192.png"))
    icone(180, .80).save(F("apple-touch-icon.png"))
    icone(192, .84).save(F("android-chrome-192x192.png"))
    icone(512, .84).save(F("android-chrome-512x512-1.png"))
    for t in (48, 96, 192):   # bolinha do Google: cabem no círculo
        icone(t, .70).save(F(f"favicon-{t}x{t}.png"))
    icone(32, .92, brilho=False, sobe=0).save(F("favicon-32x32.png"))
    icone(16, .96, brilho=False, sobe=0).save(F("favicon-16x16-1.png"))
    ico = [icone(t, .92 if t < 48 else .84, brilho=t >= 48, sobe=0 if t < 48 else .02) for t in (16, 32, 48)]
    ico[2].save(F("favicon.ico"), sizes=[(16, 16), (32, 32), (48, 48)], append_images=ico[:2])

    # 3) Logo do painel (quadrado escuro arredondado, ponte em cima e o nome embaixo).
    for tam, nome in ((192, "logo-app.png"), (96, "logo-app-96.webp")):
        im = fundo(tam, .8)
        p = ponte(round(tam * .8))
        im.alpha_composite(p, ((tam - p.width) // 2, round(tam * .1)))
        d = ImageDraw.Draw(im)
        f = fonte(700, round(tam * .17))
        for i, (txt, cor) in enumerate((("HELP", (255, 255, 255)), ("FLORIPA", CIANO))):
            d.text(((tam - d.textlength(txt, f)) / 2, tam * (.58 + .19 * i)), txt, font=f, fill=cor)
        m = Image.new("L", (tam, tam), 0)
        ImageDraw.Draw(m).rounded_rectangle((0, 0, tam - 1, tam - 1), radius=tam * .2, fill=255)
        im.putalpha(m)
        im.save(F(nome), **({"lossless": True} if nome.endswith(".webp") else {}))

    # 4) Logo deitada (tela sem internet).
    im = Image.new("RGBA", (672, 297), (0, 0, 0, 255))
    p = ponte(270)
    im.alpha_composite(p, (22, (297 - p.height) // 2))
    d = ImageDraw.Draw(im)
    f1, f2 = fonte(700, 70), fonte(600, 17)
    d.text((318, 52), "HELP", font=f1, fill=(255, 255, 255))
    d.text((318, 128), "FLORIPA", font=f1, fill=CIANO)
    d.text((320, 218), "TUDO QUE VOCÊ PRECISA", font=f2, fill=(160, 178, 190))
    d.text((320, 242), "EM UM SÓ LUGAR", font=f2, fill=(160, 178, 190))
    im.convert("RGB").save(F("logo-horizontal.png"))
    im.convert("RGB").save(F("app-android", "www", "logo-horizontal.png"))

    # 5) Prévia ao compartilhar (1200x630).
    im = Image.new("RGBA", (1200, 630), (0, 0, 0, 255))
    g = fundo(1200, 1.0).resize((1200, 630))
    im.alpha_composite(g)
    p = ponte(380)
    d = ImageDraw.Draw(im)
    f1 = fonte(700, 96)
    larg_nome = d.textlength("HELP FLORIPA", f1)
    x0 = (1200 - (380 + 50 + larg_nome)) / 2
    im.alpha_composite(p, (round(x0), 150))
    nome_e_frase(d, x0 + 430, 168, 96)
    f3 = fonte(600, 34)
    linha = "Freelances · Delivery · Lojas · Imóveis · Saúde"
    d.text(((1200 - d.textlength(linha, f3)) / 2, 445), linha, font=f3, fill=(234, 240, 243))
    f4 = fonte(600, 26)
    d.text(((1200 - d.textlength("helpfloripa.com.br", f4)) / 2, 510), "helpfloripa.com.br", font=f4, fill=CIANO)
    d.rectangle((0, 622, 1200, 630), fill=CIANO)
    im.convert("RGB").save(F("compartilhar.png"))

    # 6) App Android: ícone na tela inicial e a ponte da abertura.
    for pasta, t in (("mdpi", 48), ("hdpi", 72), ("xhdpi", 96), ("xxhdpi", 144), ("xxxhdpi", 192)):
        icone(t, .84).save(os.path.join(APP_RES, f"mipmap-{pasta}", "ic_launcher.png"))
        r = icone(t, .74)
        m = Image.new("L", (t, t), 0)
        ImageDraw.Draw(m).ellipse((0, 0, t - 1, t - 1), fill=255)
        r = r.convert("RGBA")
        r.putalpha(m)
        r.save(os.path.join(APP_RES, f"mipmap-{pasta}", "ic_launcher_round.png"))
        tf = round(t * 108 / 48)
        icone(tf, .58).save(os.path.join(APP_RES, f"mipmap-{pasta}", "ic_launcher_foreground.png"))
    EST.save(os.path.join(APP_RES, "drawable-nodpi", "abertura_ponte.png"))
    OND.save(os.path.join(APP_RES, "drawable-nodpi", "abertura_ondas.png"))
    marca_abertura()
    print("pronto")


if __name__ == "__main__":
    main()
