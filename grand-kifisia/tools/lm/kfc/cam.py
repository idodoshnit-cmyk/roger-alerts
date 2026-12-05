# shared: solved camera for Commons 4102 + terrain sampler + projection / back-projection helpers
import sys,json,io,contextlib,numpy as np
sys.path.insert(0,'/tmp/claude-0/-home-user-roger-alerts/1b3b0d86-8923-5c5e-87ff-3268c67302f8/scratchpad/tools/lm/kfc')
_a=sys.argv;sys.argv=['x','[]']
with contextlib.redirect_stdout(io.StringIO()):
  import pnp
sys.argv=_a
R='/tmp/claude-0/-home-user-roger-alerts/1b3b0d86-8923-5c5e-87ff-3268c67302f8/scratchpad/'
M=json.load(open(R+'gk3/kifisia_map.json'))
T=M['terrain']
def terr(x,z):
  gx=(x-T['x0'])/T['step'];gz=(z-T['z0'])/T['step'];i=int(np.floor(gx));j=int(np.floor(gz));fx=gx-i;fz=gz-j;nx=T['nx']
  h=lambda a,b:T['h'][b*nx+a]/100
  return (h(i,j)*(1-fx)*(1-fz)+h(i+1,j)*fx*(1-fz)+h(i,j+1)*(1-fx)*fz+h(i+1,j+1)*fx*fz)
def solve(extra=None,F=2414):
  if extra:
    X=list(pnp.X)+[e[0] for e in extra];Y=list(pnp.Y)+[e[1] for e in extra];pnp.X=np.array(X,float);pnp.Y=np.array(Y,float)
  c=pnp.A-pnp.v*130+pnp.u*20;q0=np.array([c[0],117,c[1],np.arctan2(pnp.v[0],pnp.v[1]),-0.6,0.0,F]);q=pnp.solve(q0,F);q[6]=F;return q
def proj(q,pts):return pnp.proj(q,np.array(pts,float))
def basis(q):
  yaw,pit,rol,F=q[3],q[4],q[5],q[6];f=np.array([np.sin(yaw)*np.cos(pit),np.sin(pit),np.cos(yaw)*np.cos(pit)]);r=np.cross(f,[0,1,0]);r/=np.linalg.norm(r);up=np.cross(r,f)
  cr,sr=np.cos(rol),np.sin(rol);return f,cr*r+sr*up,-sr*r+cr*up
def ray(q,px,py):
  f,r,u=basis(q);d=(px-1920)*r-(py-1440)*u+q[6]*f;return q[:3],d/np.linalg.norm(d)
def hitY(q,px,py,y):
  C,d=ray(q,px,py);t=(y-C[1])/d[1];return C+d*t
def hitGround(q,px,py,dy=0.0):
  C,d=ray(q,px,py);t=0
  for _ in range(30):
    p=C+d*t;g=terr(p[0],p[2])+dy;t+= (p[1]-g)/(-d[1])*0.9
  p=C+d*t;return p
