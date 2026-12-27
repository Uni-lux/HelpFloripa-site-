# Ícone das Notas (27/12/2026, pedido do dono: no estilo do app, profissional). Rodar da raiz: python3 scripts/arte/gerar-notas-avatar.py
# Folha em traço branco sobre cinza neutro, como os ícones do resto do app; o mesmo arquivo vai para a lista do app (drawable-nodpi/notas_avatar.webp).
from PIL import Image, ImageDraw
import glob, shutil
S = 1024; img = Image.new("RGB", (S, S), (31, 35, 39)); d = ImageDraw.Draw(img); W, L = (242, 244, 245), 42
def linha(pts):
    d.line(pts, fill=W, width=L, joint="curve")
    for x, y in (pts[0], pts[-1]): d.ellipse((x - L / 2, y - L / 2, x + L / 2, y + L / 2), fill=W)
e, t, r, b, q, c = 322, 262, 702, 762, 58, 132  # folha, raio e canto dobrado
d.arc((e - L/2, t - L/2, e + 2*q + L/2, t + 2*q + L/2), 180, 270, fill=W, width=L)
d.arc((e - L/2, b - 2*q - L/2, e + 2*q + L/2, b + L/2), 90, 180, fill=W, width=L)
d.arc((r - 2*q - L/2, b - 2*q - L/2, r + L/2, b + L/2), 0, 90, fill=W, width=L)
linha([(e + q, t), (r - c, t), (r, t + c), (r, b - q)]); linha([(e, t + q), (e, b - q)]); linha([(e + q, b), (r - q, b)])
linha([(e + 108, 520), (r - 108, 520)]); linha([(e + 108, 632), (r - 188, 632)])
img.resize((256, 256), Image.LANCZOS).save("notas-avatar.webp", "WEBP", quality=92, method=6)
for f in glob.glob("app-android/android/app/src/main/res/drawable*/notas_avatar.webp"): shutil.copy("notas-avatar.webp", f)
