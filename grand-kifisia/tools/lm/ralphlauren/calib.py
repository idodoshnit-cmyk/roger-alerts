# Fit a LEVEL camera with general intrinsics (fx, fy, cx, cy) = an architectural photo with vertical-perspective correction ("shift lens"),
# from model points (local u,y,w of the villa) <-> photo pixels.  python3 calib.py  -> prints params + residuals, writes calib.json
import json, numpy as np, sys
PH = {
 '0934': dict(img=(960,1280), yaw=-np.pi/2, asp=False, hs=0.15, pts=[
   ((8.48,14.77,0.70),(646.1,133.1)), ((8.48,14.17,0.81),(646.1,161.1)), ((2.975,13.44,0.31),(381.0,177.7)),
   ((1.82,1.65,0),(318.9,847.0)), ((4.02,1.65,0),(431.7,847.0)), ((2.92,4.63,0),(374.9,678.1)),
   ((2.3,6.65,0),(346.9,566.2)), ((3.6,6.65,0),(403.7,566.2)),
   ((7.53,1.8,1.5),(647.0,844.4)), ((9.43,1.8,1.5),(724.0,844.4)),
   ((8.18,0.45,1.52),(675.0,918.7)), ((8.78,0.45,1.52),(705.6,918.7)),
   ((0.5,9.8,0.04),(259.4,373.7)), ((11.45,9.05,0.04),(753.7,450.7)),
   ((12.58,9.08,0.75),(819.4,401.7)), ((-0.26,6.05,0.26),(234.9,599.4)),
   ((5.4,0,4.0),(563.0,967.7)) ], extra=[((0.3,0.43,7.27),(218,1040)), ((3.8,0.43,7.27),(500,1048)), ((12.4,0.95,6.2),(935,955)), ((9.2,0.95,7.0),(752,960))]),
 '01': dict(img=(960,1440), asp=False, hs=0.3, pts=[
   ((8.48,14.77,0.70),(481.1,107.4)), ((8.48,14.17,0.81),(481.1,145.9)), ((12.58,9.08,0.75),(779.6,378.5)),
   ((12.12,6.05,0.26),(748.9,779.5)), ((2.3,6.65,0),(202.3,798.2)), ((3.6,6.65,0),(258.3,798.2)),
   ((2.975,13.44,0.31),(208.9,363.2)), ((11.45,9.05,0.04),(710.5,480.6)),
   ((7.0,9.46,0.85),(386.7,516.8)), ((9.96,9.46,0.85),(598.5,491.6)), ((7.0,10.5,0.85),(386.7,436.7)), ((9.96,10.5,0.85),(600.7,403.8)),
   ((11.88,4.75,-1.9),(763.2,900.2)) ]),
 '02': dict(img=(1400,1522), yaw=-np.pi/2, asp=False, hs=0.15, pts=[
   ((8.48,14.77,0.70),(875.4,10.2)), ((8.48,14.17,0.81),(875.4,51.2)), ((2.975,13.44,0.31),(501.9,179.1)),
   ((8.48,11.45,0),(865.1,291.6)), ((2.3,6.65,0),(464.8,680.5)), ((3.6,6.65,0),(547.9,680.5)),
   ((7.53,1.8,1.5),(838,1036)), ((9.43,1.8,1.5),(983,1036)), ((8.48,4.9,1.5),(910.5,778.4)),
   ((8.18,0.45,1.52),(888.5,1134.8)), ((8.78,0.85,1.52),(940.9,1104)),
   ((12.58,9.08,0.75),(1185,351.8)), ((1.82,1.65,0),(431,1032.6)), ((4.02,1.65,0),(586,1032.6)),
   ((0.2,0,4.0),(207.8,1199)), ((5.4,0,4.0),(656,1199)) ]),
 '03': dict(img=(1200,1416), yaw=-np.pi/2, asp=False, hs=0.15, pts=[
   ((8.48,14.77,0.70),(833.1,79.6)), ((8.48,14.17,0.81),(833.1,110.5)), ((2.975,13.44,0.31),(362.4,174.6)),
   ((8.48,11.45,0),(812,323.8)), ((8.48,8.6,0),(813.2,558)), ((2.95,9.0,0),(352.5,535.9)), ((2.97,11.7,0),(353,312.7)),
   ((7.53,1.8,1.5),(812,1114.5)), ((9.43,1.8,1.5),(962.6,1114.5)), ((8.48,4.9,1.5),(887.3,860)),
   ((1.82,1.65,0),(252.3,1122.6)), ((4.02,1.65,0),(440.7,1122.6)),
   ((0.5,9.8,0.04),(150,455.6)), ((11.45,9.05,0.04),(1050.8,532.6)), ((12.58,9.08,0.75),(1139,447.5)),
   ((0.2,0,4.0),(140.6,1290)), ((5.4,0,4.0),(660,1290)) ]),
}
def proj(p, X):
    cu,cy_,cw,yaw,fx,fy,px,py = p
    f = np.array([np.cos(yaw),0,np.sin(yaw)]); r = np.array([-f[2],0,f[0]])
    d = X - np.array([cu,cy_,cw]); xc = d@r; yc = d[:,1]; zc = d@f
    return np.stack([px+fx*xc/zc, py-fy*yc/zc],1)
PRI=dict(h=1.6,hs=0.35,asp=0.03)
def fit(ph):
    pts=[q for q in ph['pts'] if q[0]!=(12.58,9.08,0.75)]+ph.get('extra',[])
    X = np.array([a for a,_ in pts],float); U = np.array([b for _,b in pts],float); W,H = ph['img']
    hs=ph.get('hs',PRI['hs'])
    def res(p):
        r=(proj(p,X)-U).ravel(); ex=[(p[1]-ph.get('h',PRI['h']))/hs*8]
        if 'yaw' in ph: ex.append((p[3]-ph['yaw'])*4000)
        if ph.get('asp',True): ex.append((p[5]/p[4]-1)/PRI['asp']*8)
        return np.concatenate([r,ex])
    best=None; rng=np.random.default_rng(1)
    for trial in range(60):
        p = np.array([rng.uniform(-6,16), rng.uniform(1.2,2.2), rng.uniform(6,30), -np.pi/2+rng.uniform(-0.8,0.8), 1000*rng.uniform(0.5,2), 0, W/2, H/2]); p[5]=p[4]
        lam=1e-2
        for it in range(300):
            r = res(p); J=np.zeros((r.size,8))
            for k in range(8):
                dp=np.zeros(8); h=1e-6*max(1,abs(p[k])); dp[k]=h; J[:,k]=(res(p+dp)-r)/h
            A=J.T@J; g=J.T@r
            try: step=np.linalg.solve(A+lam*np.diag(np.diag(A)+1e-9),-g)
            except Exception: break
            pn=p+step; rn=res(pn)
            if rn@rn<r@r: p=pn; lam*=0.4
            else: lam*=4
            if lam>1e8: break
        e=np.sqrt(((proj(p,X)-U)**2).sum(1));ee=e; zc=((X-p[:3])@np.array([np.cos(p[3]),0,np.sin(p[3])]))
        if (zc>0).all() and p[4]>0 and p[5]>0 and (best is None or e.mean()<best[1].mean()): best=(p,e)
    return best
out={}
for k in (sys.argv[1:] or PH):
    p,e=fit(PH[k]); W,H=PH[k]['img']
    XA=np.array([a for a,_ in PH[k]['pts']],float);UA=np.array([b for _,b in PH[k]['pts']],float);e=np.sqrt(((proj(p,XA)-UA)**2).sum(1))
    print(f"{k}: C=({p[0]:.2f},{p[1]:.2f},{p[2]:.2f}) yaw={np.degrees(p[3]):.1f} fx={p[4]:.0f} fy={p[5]:.0f} fy/fx={p[5]/p[4]:.3f} c=({p[6]:.0f},{p[7]:.0f}) img={W}x{H}  mean err {e.mean():.1f}px max {e.max():.1f}")
    print('   errs:', ' '.join(f"{v:.0f}" for v in e))
    out[k]=dict(C=[round(v,3) for v in p[:3]], yaw=round(float(p[3]),5), fx=round(float(p[4]),1), fy=round(float(p[5]),1), cx=round(float(p[6]),1), cy=round(float(p[7]),1), img=[W,H], err=round(float(e.mean()),1))
json.dump(out,open('/tmp/claude-0/-home-user-roger-alerts/1b3b0d86-8923-5c5e-87ff-3268c67302f8/scratchpad/tools/lm/ralphlauren/calib.json','w'),indent=1)
