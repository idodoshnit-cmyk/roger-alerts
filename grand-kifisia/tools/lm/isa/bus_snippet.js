/* ============================== yellow school minibuses parked on Artemidos (reference photo: two yellow high-roof minibuses at the kerb) ============================== */
/* Built once as one merged BufferGeometry with vertex colours, drawn with the game's car material (carMat) so they shade like the other cars.
   They take the place of the generated parked cars nearest the gate on the parking side of Artemidos (MAP.parked entries are removed before
   90_main.js spawns the parked cars). Shape: generic high-roof van (~6.6 x 2.0 x 2.65 m); brand-free; "ΣΧΟΛΙΚΟ" plates front and rear (inferred). */
function busGeometry(){const L=6.6,W=2.0,parts=[];const col=s=>new THREE.Color(s).convertSRGBToLinear();
  const add=(geo,c,m)=>{const g=geo.index?geo.toNonIndexed():geo;if(m)g.applyMatrix4(m);if(!g.attributes.normal)g.computeVertexNormals();parts.push([g,col(c)])};
  const M=(x,y,z,rx,ry)=>{const m=new THREE.Matrix4();const e=new THREE.Euler(rx||0,ry||0,0);m.makeRotationFromEuler(e);m.setPosition(x,y,z);return m};
  /* side profile in (x = along the van from the rear, y = up); wheel arches notched into the sills */
  const wr=0.37,wx=[1.35,L-1.25],ar=0.46,sill=0.44;
  const sh=new THREE.Shape();sh.moveTo(0.02,sill);
  for(const cx of wx){sh.lineTo(cx-ar,sill);sh.absarc(cx,wr,ar,Math.PI-Math.asin((sill-wr)/ar),Math.asin((sill-wr)/ar),true);}
  sh.lineTo(L-0.02,sill);sh.lineTo(L,0.62);sh.lineTo(L-0.02,1.02);sh.quadraticCurveTo(L-0.12,1.2,L-0.75,1.3);sh.lineTo(L-1.42,2.5);
  sh.quadraticCurveTo(L-1.55,2.64,L-1.85,2.64);sh.lineTo(0.18,2.64);sh.quadraticCurveTo(0,2.64,0,2.46);sh.lineTo(0.02,sill);
  const bev=0.05,body=new THREE.ExtrudeGeometry(sh,{depth:W-2*bev,bevelEnabled:true,bevelThickness:bev,bevelSize:bev,bevelSegments:2,curveSegments:6});
  add(body,'#f2b400',M(0,0,-(W-2*bev)/2));
  /* dark window band along both sides + rear window */
  const wb=new THREE.Shape();wb.moveTo(0.22,1.5);wb.lineTo(L-1.72,1.5);wb.lineTo(L-1.72,2.3);wb.lineTo(0.22,2.3);wb.closePath();
  add(new THREE.ExtrudeGeometry(wb,{depth:W+0.012,bevelEnabled:false}),'#1b2126',M(0,0,-(W+0.012)/2));
  /* cab side windows */
  const cw=new THREE.Shape();cw.moveTo(L-1.6,1.42);cw.lineTo(L-0.9,1.42);cw.lineTo(L-1.47,2.36);cw.lineTo(L-1.6,2.36);cw.closePath();
  add(new THREE.ExtrudeGeometry(cw,{depth:W+0.012,bevelEnabled:false}),'#1b2126',M(0,0,-(W+0.012)/2));
  /* windscreen: thin slab laid on the sloped front */
  {const a=[L-0.78,1.36],b=[L-1.43,2.46],len=Math.hypot(b[0]-a[0],b[1]-a[1]),ang=Math.atan2(b[1]-a[1],b[0]-a[0]);
    const g=new THREE.BoxGeometry(len,0.03,W-0.22);const m=new THREE.Matrix4().makeRotationZ(ang);
    m.setPosition((a[0]+b[0])/2+Math.sin(ang)*0.05,(a[1]+b[1])/2-Math.cos(ang)*0.05,0);add(g,'#20272d',m)}
  /* rear window */
  add(new THREE.BoxGeometry(0.03,0.75,W-0.4),'#1b2126',M(-0.065,1.92,0));
  /* window pillars (yellow) over the band */
  for(let x=1.25;x<L-1.9;x+=1.15)add(new THREE.BoxGeometry(0.1,0.8,W+0.03),'#f2b400',M(x,1.9,0));
  /* black bumpers, sills, mirrors; lights */
  add(new THREE.BoxGeometry(0.22,0.3,W+0.04),'#202224',M(L+0.04,0.58,0));add(new THREE.BoxGeometry(0.2,0.28,W+0.04),'#202224',M(-0.04,0.56,0));
  for(const s of[-1,1]){add(new THREE.BoxGeometry(0.06,0.32,0.2),'#1d1f21',M(L-1.5,1.75,s*(W/2+0.12)));
    add(new THREE.BoxGeometry(0.05,0.16,0.34),'#f6f4ea',M(L+0.065,0.95,s*(W/2-0.3)));add(new THREE.BoxGeometry(0.05,0.16,0.12),'#f08a1c',M(L+0.065,0.95,s*(W/2-0.06)));
    add(new THREE.BoxGeometry(0.05,0.42,0.16),'#b0201a',M(-0.07,1.05,s*(W/2-0.1)))}
  /* grille */
  add(new THREE.BoxGeometry(0.04,0.22,0.9),'#2c2f33',M(L+0.06,0.86,0));
  /* sign boards front (above the windscreen) and rear: yellow with a black edge */
  add(new THREE.BoxGeometry(0.04,0.3,1.2),'#111111',M(L-1.5,2.79,0));add(new THREE.BoxGeometry(0.05,0.26,1.16),'#f6cf1a',M(L-1.48,2.79,0));
  add(new THREE.BoxGeometry(0.04,0.3,1.2),'#111111',M(-0.08,1.3,0));
  /* wheels: tyre + hub */
  for(const x of wx)for(const s of[-1,1]){add(new THREE.CylinderGeometry(wr,wr,0.24,16),'#1a1a1a',M(x,wr,s*(W/2-0.14),Math.PI/2));
    add(new THREE.CylinderGeometry(0.2,0.2,0.02,12),'#9a9da0',M(x,wr,s*(W/2-0.01),Math.PI/2))}
  /* dark chassis filling the space between the wheel arches */
  add(new THREE.BoxGeometry(L-0.6,0.42,W-0.55),'#151617',M(L/2,0.55,0));
  /* merge */
  let n=0;for(const [g] of parts)n+=g.attributes.position.count;const pos=new Float32Array(n*3),nor=new Float32Array(n*3),cl=new Float32Array(n*3);let o=0;
  for(const [g,c] of parts){const P=g.attributes.position.array,N=g.attributes.normal.array,k=g.attributes.position.count;pos.set(P,o*3);nor.set(N,o*3);
    for(let i=0;i<k;i++){cl[(o+i)*3]=c.r;cl[(o+i)*3+1]=c.g;cl[(o+i)*3+2]=c.b}o+=k}
  const out=new THREE.BufferGeometry();out.setAttribute('position',new THREE.BufferAttribute(pos,3));out.setAttribute('normal',new THREE.BufferAttribute(nor,3));out.setAttribute('color',new THREE.BufferAttribute(cl,3));
  out.computeBoundingSphere();out.userData.L=L;out.userData.W=W;return out}
function buildBuses(){if(typeof carMat==='undefined'||!carMat||!MAP.parked||!S.ok)return 0;
  /* parked slots in front of the facade (on the far kerb of Artemidos); pick the two nearest the main gate and an u near the north section (photo) */
  const F=S.F,want=[S.gateU||S.U0+27.2,S.U0+11];const used=[];const slots=[];
  for(const u of want){const t=F.P(u,S.fenceD-6);let bi=-1,bd=9;MAP.parked.forEach((p,i)=>{if(used.indexOf(i)>=0)return;const d=Math.hypot(p[0]/10-t[0],p[1]/10-t[1]);if(d<bd){bd=d;bi=i}});if(bi>=0){used.push(bi);slots.push(MAP.parked[bi])}}
  if(!slots.length)return 0;const geo=busGeometry(),L=geo.userData.L,W=geo.userData.W;
  /* drop every generated parked car that would overlap a bus */
  MAP.parked=MAP.parked.filter(p=>!slots.some(s=>s!==p&&Math.hypot(p[0]/10-s[0]/10,p[1]/10-s[1]/10)<L/2+2.6)&&slots.indexOf(p)<0);
  let n=0;for(const s of slots){const x=s[0]/10,z=s[1]/10,th=s[2]||0,dx=Math.cos(th),dz=Math.sin(th);
    const m=new THREE.Mesh(geo,carMat);const cx=x-dx*L/2,cz=z-dz*L/2;m.position.set(cx,terr(x,z),cz);m.rotation.y=-th;
    /* the geometry's +x is the front: rotate so +x points along (dx,dz) */
    m.castShadow=true;m.receiveShadow=true;m.matrixAutoUpdate=false;m.updateMatrix();scene.add(m);n++;
    const hw=W/2,hl=L/2,px=-dz,pz=dx,c=[x,z];const Cn=(a,b)=>[c[0]+dx*a*hl+px*b*hw,c[1]+dz*a*hl+pz*b*hw];
    const q=[Cn(-1,-1),Cn(1,-1),Cn(1,1),Cn(-1,1)];for(let i=0;i<4;i++){const a=q[i],b=q[(i+1)%4];addSeg(a[0],a[1],b[0],b[1],'p')}}
  ISALM.buses=n;return n}
