# Ícone das Notas (22/12/2026, pedido do dono: "como uma ferramenta profissional"). Rodar da raiz: python3 scripts/arte/gerar-notas-avatar.py
# Bloco branco com a lista e o visto em ciano, sobre azul-noite; o brilho de quatro pontas é o assistente. Cabe no círculo e no quadrado.
from PIL import Image, ImageDraw, ImageFilter
import math
S = 1024
img = Image.new("RGB", (S, S)); px = img.load()
for y in range(S):
    for x in range(S):
        t = (x * .35 + y) / (1.35 * S); a, b = (22, 58, 84), (7, 20, 32)
        px[x, y] = tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))
img = img.convert("RGBA")
L, T, R, B, C = 296, 226, 716, 798, 116  # bloco e canto dobrado
sh = Image.new("RGBA", (S, S), (0, 0, 0, 0)); ImageDraw.Draw(sh).rounded_rectangle((L, T + 26, R, B + 26), 58, fill=(0, 0, 0, 150))
img = Image.alpha_composite(img, sh.filter(ImageFilter.GaussianBlur(26)))
f = Image.new("L", (S, S), 0); d = ImageDraw.Draw(f); d.rounded_rectangle((L, T, R, B), 58, fill=255); d.polygon([(R - C, T - 2), (R + 2, T - 2), (R + 2, T + C)], fill=0)
img.paste(Image.new("RGBA", (S, S), (246, 250, 252, 255)), (0, 0), f)
d = ImageDraw.Draw(img)
d.rounded_rectangle((R - C, T, R - C + 30, T + C), 14, fill=(186, 214, 228, 255)); d.polygon([(R - C, T), (R, T + C), (R - C + 26, T + C), (R - C, T + C - 26)], fill=(186, 214, 228, 255))
CI, AZ, CZ = (0, 173, 238, 255), (18, 48, 68, 255), (178, 198, 210, 255)
def visto(y):
    d.ellipse((L + 56, y, L + 128, y + 72), fill=CI)
    p = [(L + 76, y + 37), (L + 88, y + 50), (L + 110, y + 25)]; d.line(p, fill=(255, 255, 255, 255), width=12, joint="curve")
    for q in (p[0], p[2]): d.ellipse((q[0] - 6, q[1] - 6, q[0] + 6, q[1] + 6), fill=(255, 255, 255, 255))
visto(376); d.rounded_rectangle((L + 160, 398, R - 56, 426), 14, fill=CZ)
visto(496); d.rounded_rectangle((L + 160, 518, R - 110, 546), 14, fill=CZ)
d.ellipse((L + 56, 616, L + 128, 688), outline=CZ, width=11); d.rounded_rectangle((L + 160, 638, R - 76, 666), 14, fill=AZ)
def brilho(cx, cy, r, cor):
    pts = []
    for i in range(720):
        a = i * math.pi / 360; c, s_ = math.cos(a), math.sin(a)
        pts.append((cx + r * abs(c) ** 3 * (1 if c >= 0 else -1), cy + r * abs(s_) ** 3 * (1 if s_ >= 0 else -1)))
    d.polygon(pts, fill=cor)
brilho(742, 262, 112, CI); brilho(826, 376, 50, (143, 220, 247, 255))
img.resize((256, 256), Image.LANCZOS).convert("RGB").save("notas-avatar.webp", "WEBP", quality=90, method=6)
