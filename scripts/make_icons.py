from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter
import math

out = Path(r"E:\Projects\ChristmasGift-WangJing\site\assets")
out.mkdir(parents=True, exist_ok=True)
S = 1024
img = Image.new("RGBA", (S, S), (0,0,0,0))
d = ImageDraw.Draw(img)
# Rounded background with vertical gradient
mask = Image.new("L", (S,S), 0)
md = ImageDraw.Draw(mask)
md.rounded_rectangle((32,32,S-32,S-32), radius=220, fill=255)
bg = Image.new("RGBA", (S,S))
px = bg.load()
for y in range(S):
    for x in range(S):
        t = min(1, max(0, (x*0.35+y*0.65)/S))
        r = int(16*(1-t)+3*t); g = int(86*(1-t)+24*t); b = int(73*(1-t)+21*t)
        px[x,y] = (r,g,b,255)
img.alpha_composite(Image.composite(bg, Image.new("RGBA",(S,S),(0,0,0,0)), mask))
d = ImageDraw.Draw(img)

def star(cx, cy, outer, inner, color, points=5, rot=-math.pi/2):
    pts=[]
    for i in range(points*2):
        rr = outer if i%2==0 else inner
        a = rot + i*math.pi/points
        pts.append((cx+math.cos(a)*rr, cy+math.sin(a)*rr))
    d.polygon(pts, fill=color)

# glow
glow = Image.new("RGBA",(S,S),(0,0,0,0)); gd=ImageDraw.Draw(glow)
star(512, 215, 135, 62, (255,220,125,190), rot=-math.pi/2)
glow = glow.filter(ImageFilter.GaussianBlur(42)); img.alpha_composite(glow)
# tree tiers
d.polygon([(512,305),(782,675),(650,648),(512,676),(374,648),(242,675)], fill=(14,91,72,255))
d.polygon([(512,350),(718,620),(620,598),(512,626),(404,598),(306,620)], fill=(24,122,93,255))
d.polygon([(512,400),(648,584),(574,565),(512,590),(450,565),(376,584)], fill=(39,153,115,255))
# snow highlight
d.arc((270,635,754,705), 5, 175, fill=(225,250,240,235), width=18)
# baubles
for x,y,r,c in [(382,600,34,(224,68,86,255)),(646,600,34,(246,204,112,255)),(442,542,27,(246,204,112,255)),(586,540,27,(224,68,86,255)),(512,490,24,(255,246,215,255))]:
    d.ellipse((x-r,y-r,x+r,y+r), fill=c)
    d.ellipse((x-r*.45,y-r*.55,x-r*.05,y-r*.15), fill=(255,255,255,105))
# star
star(512, 215, 118, 55, (255,232,157,255))
star(512, 215, 80, 37, (255,249,214,190))
# ground
d.ellipse((190,798,834,920), fill=(4,27,25,255))
d.ellipse((260,815,764,875), fill=(248,220,153,240))
# tiny sparkles
for cx,cy,r in [(225,300,16),(800,350,13),(180,520,10),(845,560,12),(260,180,9)]:
    star(cx,cy,r,r*.28,(255,244,207,220), points=4, rot=0)

img.save(out/"icon-512.png")
img.resize((192,192), Image.Resampling.LANCZOS).save(out/"icon-192.png")
img.resize((180,180), Image.Resampling.LANCZOS).save(out/"apple-touch-icon.png")
print("icons written")
