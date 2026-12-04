# project OSM island/roads onto r09 with the research-arch camera (fitcam.py convention)
import sys,json,math,xml.etree.ElementTree as ET
from PIL import Image,ImageDraw
R=sys.argv[1];out=sys.argv[2];cam=[float(v) for v in sys.argv[3].split(',')]
M=json.load(open(R+'/gk3/kifisia_map.json'));T=M['terrain']
def terr(x,z):
    gx=(x-T['x0'])/T['step'];gz=(z-T['z0'])/T['step'];i=max(0,min(T['nx']-2,int(gx)));j=max(0,min(T['nz']-2,int(gz)));fx=min(1,max(0,gx-i));fz=min(1,max(0,gz-j));h=T['h'];n=T['nx']
    return ((h[j*n+i]*(1-fx)+h[j*n+i+1]*fx)*(1-fz)+(h[(j+1)*n+i]*(1-fx)+h[(j+1)*n+i+1]*fx)*fz)/100
W,H=960,720
def proj(p,X):
    cx,ch,cz,yaw,pitch,hfov=p;cy=terr(cx,cz)+ch;f=(W/2)/math.tan(math.radians(hfov/2));ya,pa=math.radians(yaw),math.radians(pitch)
    fwd=(math.sin(ya)*math.cos(pa),math.sin(pa),-math.cos(ya)*math.cos(pa));right=(math.cos(ya),0,math.sin(ya))
    up=(right[1]*fwd[2]-right[2]*fwd[1],right[2]*fwd[0]-right[0]*fwd[2],right[0]*fwd[1]-right[1]*fwd[0])
    if up[1]<0:up=tuple(-u for u in up)
    dx,dy,dz=X[0]-cx,X[1]-cy,X[2]-cz;zc=dx*fwd[0]+dy*fwd[1]+dz*fwd[2]
    if zc<1:return None
    return (W/2+f*(dx*right[0]+dy*right[1]+dz*right[2])/zc,H/2-f*(dx*up[0]+dy*up[1]+dz*up[2])/zc)
P=lambda x,z,y=0:proj(cam,(x,terr(x,z)+y,z))
t=ET.parse(R+'/kif.osm').getroot();N={}
for n in t.iter('node'):N[n.get('id')]=((float(n.get('lon'))-23.8125)*87716,-(float(n.get('lat'))-38.0727)*110998)
im=Image.open(R+'/ref/r09.jpg').convert('RGB');d=ImageDraw.Draw(im)
for w in t.iter('way'):
    tg={x.get('k'):x.get('v') for x in w.findall('tag')};ps=[N[r.get('ref')] for r in w.findall('nd') if r.get('ref') in N]
    if not any(abs(x+60)<80 and abs(z)<90 for x,z in ps):continue
    c=None
    if tg.get('landuse')=='grass' or tg.get('leisure')=='park':c=(0,255,0)
    elif 'highway' in tg:c=(255,60,60) if tg['highway'] in('footway','steps','pedestrian') else (60,160,255)
    elif tg.get('natural')=='tree_row':c=(255,255,0)
    if not c:continue
    q=[P(x,z) for x,z in ps];q=[a for a in q if a]
    if len(q)>1:d.line(q,fill=c,width=2)
for x in range(-100,10,10):
    for z in range(-60,60,10):
        q=P(x,z)
        if q:d.point(q,fill=(255,255,255));
        if q and x%20==0 and z%20==0:d.text(q,f'{x},{z}',fill=(255,255,255))
for x,z,l in [(-61.04,-3.23,'F'),(-68.09,14.2,'T')]:
    q=P(x,z)
    if q:d.ellipse([q[0]-4,q[1]-4,q[0]+4,q[1]+4],outline=(255,0,255),width=2);d.text((q[0]+5,q[1]),l,fill=(255,0,255))
im.save(out)
