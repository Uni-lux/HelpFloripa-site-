# Foto de perfil das Notas (19/12/2026). Rodar da raiz do site: python3 scripts/arte/gerar-notas-avatar.py
from PIL import Image, ImageDraw, ImageFilter
S=1024
img=Image.new("RGBA",(S,S))
# fundo: degradê diagonal azul profundo -> ciano
g=Image.new("RGBA",(S,S))
px=g.load()
import math
for y in range(S):
    for x in range(S):
        t=(x+y)/(2*S)
        a=(6,40,58); b=(0,173,238)
        px[x,y]=tuple(int(a[i]+(b[i]-a[i])*t) for i in range(3))+(255,)
img=g
# brilho
glow=Image.new("RGBA",(S,S),(0,0,0,0)); d=ImageDraw.Draw(glow)
d.ellipse((S*0.45,-S*0.25,S*1.3,S*0.6),fill=(255,255,255,70)); glow=glow.filter(ImageFilter.GaussianBlur(90))
img=Image.alpha_composite(img,glow)
# sombra do caderno
sh=Image.new("RGBA",(S,S),(0,0,0,0)); d=ImageDraw.Draw(sh)
L,T,R,B=300,230,724,820
d.rounded_rectangle((L+14,T+30,R+14,B+30),60,fill=(0,20,35,140)); sh=sh.filter(ImageFilter.GaussianBlur(28))
img=Image.alpha_composite(img,sh)
d=ImageDraw.Draw(img)
# folha
d.rounded_rectangle((L,T,R,B),60,fill=(250,252,253,255))
# faixa de cima (espiral)
d.rounded_rectangle((L,T,R,T+110),60,fill=(214,240,251,255)); d.rectangle((L,T+60,R,T+110),fill=(214,240,251,255))
for i in range(5):
    cx=L+82+i*65
    d.ellipse((cx-17,T-32,cx+17,T+40),outline=(9,74,99,255),width=14)
# linhas: tarefa feita, tarefas
c=(9,74,99,255)
def caixa(y,feito):
    x=L+60
    if feito:
        d.rounded_rectangle((x,y,x+62,y+62),16,fill=(0,173,238,255))
        d.line([(x+14,y+33),(x+27,y+46),(x+49,y+18)],fill=(255,255,255,255),width=11,joint="curve")
    else:
        d.rounded_rectangle((x,y,x+62,y+62),16,outline=(150,190,205,255),width=8)
caixa(T+170,True); d.rounded_rectangle((L+150,T+190,R-60,T+214),12,fill=(160,190,200,255))
caixa(T+290,True); d.rounded_rectangle((L+150,T+310,R-110,T+334),12,fill=(160,190,200,255))
caixa(T+410,False); d.rounded_rectangle((L+150,T+430,R-70,T+454),12,fill=c)
d.rounded_rectangle((L+60,T+520,R-170,T+544),12,fill=(190,212,220,255))
# lápis
pen=Image.new("RGBA",(S,S),(0,0,0,0)); p=ImageDraw.Draw(pen)
pw=70; x0=S//2-pw//2
p.rectangle((x0,300,x0+pw,700),fill=(255,196,0,255))
p.rectangle((x0,300,x0+pw//3,700),fill=(255,214,70,255))
p.rectangle((x0,250,x0+pw,300),fill=(200,205,210,255))
p.rounded_rectangle((x0,190,x0+pw,262),22,fill=(255,105,120,255))
p.polygon([(x0,700),(x0+pw,700),(x0+pw//2,800)],fill=(245,215,170,255))
p.polygon([(x0+pw//2-12,776),(x0+pw//2+12,776),(x0+pw//2,800)],fill=(40,40,40,255))
pen=pen.rotate(-38,center=(S//2,S//2),resample=Image.BICUBIC).transform((S,S),Image.AFFINE,(1,0,-150,0,1,-60))
psh=pen.split()[3].filter(ImageFilter.GaussianBlur(12)); shadow=Image.new("RGBA",(S,S),(0,20,35,0)); shadow.putalpha(psh.point(lambda v:int(v*0.5)))
shadow=shadow.transform((S,S),Image.AFFINE,(1,0,-10,0,1,-14))
img=Image.alpha_composite(img,shadow); img=Image.alpha_composite(img,pen)
out=img.resize((256,256),Image.LANCZOS).convert("RGB")
out.save("notas-avatar.webp","WEBP",quality=88,method=6)
img.resize((512,512),Image.LANCZOS).convert("RGB").save("/tmp/notas-avatar-previa.png")
