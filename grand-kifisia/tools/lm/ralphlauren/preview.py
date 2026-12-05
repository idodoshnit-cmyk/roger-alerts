# python3 preview.py name.tris.json photo.jpg out.jpg [H]  -> flat-shaded painter's-algorithm render of the villa model in the photo camera:
# panels: photo | model | 50% overlay (model edges in magenta over the photo)
import json, sys, math
from PIL import Image, ImageDraw
D=json.load(open(sys.argv[1])); W,H=D['img']; ph=Image.open(sys.argv[2]).convert('RGB').resize((W,H)); outH=int(sys.argv[4]) if len(sys.argv)>4 else 700
BASE={'rlStone':(214,186,150),'rlQuoin':(222,198,162),'marble_m':(236,233,227),'marbleW_m':(238,235,229),'plaster_m':(238,234,226),'plasterC_m':(200,120,80),
 'ashlar_m':(215,195,165),'tiles_m':(176,88,62),'wood_m':(236,233,226),'metal_m':(60,60,62),'flatroof_m':(150,148,140),'brickw_m':(176,100,74),'hedge_m':(72,98,52),'hedge':(72,98,52),
 'leaves':(84,112,62),'white':(255,255,255),'rlCase':(110,120,126),'rlShop':(226,210,186),'rlDoor':(52,62,72),'rlAwn':(43,58,102),'rlBal':(240,236,228),'rlRail':(243,241,236),
 'rlFrieze':(232,229,222),'rlIron':(25,25,25),'rlPlaque':(230,228,222),'rlBoards':(40,40,40),'glassR':(185,205,215),'rail':(30,30,30),'sbFlags':(130,126,118),'soil_m':(90,70,55),'bark_m':(90,70,50)}
CUT={'rlRail','rlIron','rlBal','leaves','rail','glassR'}
L=(0.35,0.75,0.56); n=math.sqrt(sum(a*a for a in L)); L=tuple(a/n for a in L)
im=Image.new('RGB',(W,H),(150,185,225)); dr=ImageDraw.Draw(im); ov=ph.copy(); do=ImageDraw.Draw(ov)
for pts,z,tile,uv,col,nrm,cut in sorted(D['tris'],key=lambda t:-t[1]):
    b=BASE.get(tile,(200,0,200)); c=[min(1,max(0,v))**(1/2.2) for v in col]
    if tile in('rlStone','rlQuoin','rlShop','rlCase','rlAwn','rlFrieze','rlDoor','rlBal','rlRail','rlIron','rlPlaque','rlBoards'): c=[1,1,1] if max(col)>0.7 else c
    k=0.5+0.55*max(0,nrm[0]*L[0]+nrm[1]*L[1]+nrm[2]*L[2])
    rgb=tuple(int(min(255,b[i]*c[i]*k)) for i in range(3)); P=[tuple(p) for p in pts]
    if tile in CUT: dr.line(P+[P[0]],fill=rgb,width=1)
    else: dr.polygon(P,fill=rgb)
    do.line(P+[P[0]],fill=(255,0,255),width=1)
ov=Image.blend(ph,ov,0.55)
s=outH/H; pan=[x.resize((int(W*s),outH),Image.LANCZOS) for x in (ph,im,ov)]
o=Image.new('RGB',(sum(p.width for p in pan)+12,outH),'white'); x=0
for p in pan: o.paste(p,(x,0)); x+=p.width+6
o.save(sys.argv[3],quality=88); print(sys.argv[3],o.size)
