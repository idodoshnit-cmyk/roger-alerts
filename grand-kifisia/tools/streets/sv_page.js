// In-page half of tools/streets/verify.js (team:streets). Injected into the running game page; measures the BUILT world, not the map data.
// Class pass: every visible mesh (chunk geometry, landmark meshes) is redrawn top-down with a shader that writes, per pixel,
//   R = atlas tile id (aRect.x*255; 254 = mesh without atlas tiles, e.g. landmark modules), G,B = height above the bilinear terrain terr(x,z) in mm (+32768),
//   and DISCARDS everything more than 0.45 m above the terrain (roofs, balconies, awnings, canopies), so kerbs/sidewalks under them stay measurable.
// Instanced meshes (trees, furniture, cars) and skinned meshes (people) are hidden in the class pass.
window.__SV=(function(){
  const S={};let classMats=null,rt=null,saved=null,ID2N=null,GROUND=null,PAINT=null;
  function idNames(){if(ID2N)return ID2N;ID2N={};for(const k in T)if(typeof T[k]==='number')ID2N[T[k]]=k;if(typeof TM!=='undefined')for(const k in TM)if(typeof TM[k]==='number'&&ID2N[TM[k]]===undefined)ID2N[TM[k]]='M:'+k;
    GROUND=new Set();PAINT=new Set();for(const id in ID2N){const n=ID2N[id];if(/dryG|grass|parkG|soil|gravel|lawn|mud|dirt|meadow|hedge|ground|earth|sand|terrain/i.test(n))GROUND.add(+id);if(/^(M:)?paint$/i.test(n))PAINT.add(+id)}return ID2N}
  function mats(){if(classMats)return classMats;
    const tex=new THREE.DataTexture(new Float32Array(tH),TER.nx,TER.nz,THREE.RedFormat,THREE.FloatType);tex.minFilter=tex.magFilter=THREE.NearestFilter;tex.generateMipmaps=false;tex.needsUpdate=true;
    const vs=`attribute vec4 aRect;uniform float uFixedId;varying float vId;varying vec3 vW;
void main(){vec4 w=modelMatrix*vec4(position,1.0);vW=w.xyz;vId=uFixedId>=0.0?uFixedId:aRect.x*255.0;gl_Position=projectionMatrix*viewMatrix*w;}`;
    const fs=`precision highp float;precision highp int;uniform highp sampler2D uTer;uniform vec4 uTerP;varying float vId;varying vec3 vW;
float th(int i,int j){return texelFetch(uTer,ivec2(i,j),0).r;}
void main(){float fi=(vW.x-uTerP.x)/uTerP.z,fj=(vW.z-uTerP.y)/uTerP.z;int nx=int(uTerP.w+0.5);int nz=${TER.nz};
 int i0=int(clamp(floor(fi),0.0,float(nx-2)));int j0=int(clamp(floor(fj),0.0,float(nz-2)));float a=clamp(fi-float(i0),0.0,1.0),b=clamp(fj-float(j0),0.0,1.0);
 float h=(th(i0,j0)*(1.0-a)+th(i0+1,j0)*a)*(1.0-b)+(th(i0,j0+1)*(1.0-a)+th(i0+1,j0+1)*a)*b;float dh=vW.y-h;if(dh>0.45)discard;
 float v=clamp(floor(dh*1000.0+0.5)+32768.0,0.0,65535.0);float hi=floor(v/256.0);float lo=v-hi*256.0;gl_FragColor=vec4(floor(vId+0.5)/255.0,hi/255.0,lo/255.0,1.0);}`;
    const U=f=>({uTer:{value:tex},uTerP:{value:new THREE.Vector4(TER.x0,TER.z0,TER.step,TER.nx)},uFixedId:{value:f}});
    classMats={rect:new THREE.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms:U(-1),side:THREE.DoubleSide}),norect:new THREE.ShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms:U(254),side:THREE.DoubleSide})};
    return classMats}
  function allVisible(){for(const c of chunks.values()){for(const m of c.meshes)m.visible=true;for(const m of c.detail)m.visible=true}}
  // swap materials for the class pass (and restore)
  function enterClass(){mats();idNames();allVisible();saved={bg:scene.background,fog:scene.fog,list:[]};scene.background=null;scene.fog=null;
    scene.traverse(o=>{if(o.isInstancedMesh||o.isSkinnedMesh||o.isPoints||o.isLine||o.isSprite){if(o.visible){saved.list.push([o,'v',true]);o.visible=false}return}
      if(o.isMesh&&o.material){const m=o.material,mm=Array.isArray(m)?m[0]:m;if(mm&&mm.transparent&&mm.opacity<0.6&&!mm.alphaTest){if(o.visible){saved.list.push([o,'v',true]);o.visible=false}return}
        const cm=o.geometry&&o.geometry.attributes&&o.geometry.attributes.aRect?classMats.rect:classMats.norect;saved.list.push([o,'m',m]);o.material=Array.isArray(m)?m.map(()=>cm):cm}})}
  function leaveClass(){if(!saved)return;for(const [o,k,v] of saved.list){if(k==='v')o.visible=v;else o.material=v}scene.background=saved.bg;scene.fog=saved.fog;saved=null}
  // ortho camera: centre (cx,cz), image "up" = world direction (ux,uz), half extents hw (across), hl (along), pixel size ps
  function cam(cx,cz,ux,uz,hw,hl){const c=new THREE.OrthographicCamera(-hw,hw,hl,-hl,1,700);const y=terr(cx,cz)+300;c.position.set(cx,y,cz);c.up.set(ux,0,uz);c.lookAt(cx,y-10,cz);c.updateMatrixWorld();c.updateProjectionMatrix();return c}
  function classRender(cx,cz,ux,uz,hw,hl,ps){const W=Math.max(8,Math.round(2*hw/ps)),H=Math.max(8,Math.round(2*hl/ps));
    if(!rt||rt.width!==W||rt.height!==H){if(rt)rt.dispose();rt=new THREE.WebGLRenderTarget(W,H,{type:THREE.UnsignedByteType,format:THREE.RGBAFormat,depthBuffer:true,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,generateMipmaps:false})}
    const c=cam(cx,cz,ux,uz,hw,hl);const cc=new THREE.Color();renderer.getClearColor(cc);const ca=renderer.getClearAlpha();const sa=renderer.shadowMap.autoUpdate;renderer.shadowMap.autoUpdate=false;
    renderer.setRenderTarget(rt);renderer.setClearColor(0x000000,0);renderer.clear(true,true,true);renderer.render(scene,c);const buf=new Uint8Array(W*H*4);renderer.readRenderTargetPixels(rt,0,0,W,H,buf);
    renderer.setRenderTarget(null);renderer.setClearColor(cc,ca);renderer.shadowMap.autoUpdate=sa;
    // world -> pixel: right = (-uz, ux), up = (ux, uz); readPixels rows go bottom-up
    const rx=-uz,rz=ux;return{W,H,buf,px:(x,z)=>{const u=(x-cx)*rx+(z-cz)*rz,v=(x-cx)*ux+(z-cz)*uz;return[Math.floor((u+hw)/ps),Math.floor((v+hl)/ps)]}}}
  // pixel class: 0 none, 1 carriageway level (non-ground tile), 2 raised walk level (0.115..0.45 m), 3 ground (grass/soil tiles at road level), 4 paint (road level), 5 landmark mesh at road level
  function cls(R,i,j){if(i<0||j<0||i>=R.W||j>=R.H)return 0;const k=(j*R.W+i)*4,b=R.buf;if(b[k+3]===0)return 0;const id=b[k],dh=((b[k+1]<<8|b[k+2])-32768)/1000;
    if(dh<-0.35)return 0;if(dh>=0.115)return 2;if(PAINT.has(id))return 4;if(GROUND.has(id))return 3;if(id===254)return 5;return 1}
  function dhAt(R,i,j){const k=(j*R.W+i)*4,b=R.buf;return b[k+3]?((b[k+1]<<8|b[k+2])-32768)/1000:null}
  // measure stations of one piece. st = [[x,z,nx,nz,key],…]; returns per station [key, off, w, outL, outR, swL, swR, paintCentre, mapW, lmFrac]
  S.piece=function(P){const R=classRender(P.cx,P.cz,P.ux,P.uz,P.hw,P.hl,P.ps);const step=0.04,lim=P.hw-0.6,out=[];
    for(const s of P.st){const [x,z,nx,nz,key]=s;const at=t=>{const p=R.px(x+nx*t,z+nz*t);return cls(R,p[0],p[1])};
      const isC=c=>c===1||c===4||c===5;let t0=null;for(let d=0;d<=3.5&&t0===null;d+=step){if(isC(at(d)))t0=d;else if(isC(at(-d)))t0=-d}
      let q=null;if(typeof roadProj==='function'){try{q=roadProj(x,z,6,r=>r.ty<=5)}catch(e){}}const mapW=q?q.r.w:null;
      if(t0===null){out.push([key,null,null,at(0),at(0),0,0,0,mapW,0]);continue}
      const walk=dir=>{let t=t0,gap=0,last=t0,lm=0,n=0;while(Math.abs(t)<lim){t+=dir*step;const c=at(t);if(isC(c)){last=t;gap=0;n++;if(c===5)lm++}else{gap+=step;if(gap>0.14)break}}return{e:last+dir*step/2,lm,n}};
      const L=walk(-1),Rr=walk(1);const eL=L.e,eR=Rr.e;const side=(e,dir)=>{const c1=at(e+dir*0.1),c2=at(e+dir*0.3);return c1===2||c2===2?2:(c1||c2)};
      const swW=(e,dir)=>{let t=e+dir*0.05,gap=0,last=e;while(Math.abs(t)<lim){const c=at(t);if(c===2){last=t;gap=0}else{gap+=step;if(gap>0.3)break}t+=dir*step}return Math.abs(last-e)};
      let paintC=0;for(let t=-0.45;t<=0.45;t+=step)if(at(t)===4)paintC++;
      out.push([key,+((eL+eR)/2).toFixed(3),+(eR-eL).toFixed(3),side(eL,-1),side(eR,1),+swW(eL,-1).toFixed(2),+swW(eR,1).toFixed(2),paintC,mapW,+((L.lm+Rr.lm)/Math.max(1,L.n+Rr.n)).toFixed(2)])}
    return out};
  // nearest paint pixel to (x,z) inside a small top-down tile; returns [dist|null, paintFracWithin1m, roadLevelFrac]
  S.paintNear=function(x,z,ux,uz,half){half=half||8;const ps=0.05,R=classRender(x,z,ux,uz,half,half,ps);let best=null,np=0,n1=0,road=0,n=0;const c0=R.px(x,z);
    for(let j=0;j<R.H;j++)for(let i=0;i<R.W;i++){const c=cls(R,i,j);const d=Math.hypot((i+0.5)-(c0[0]+0.5),(j+0.5)-(c0[1]+0.5))*ps;if(d<=1.0){n1++;if(c===4)np++;if(c===1||c===4||c===5)road++}if(c===4&&(best===null||d<best))best=d;n++}
    return[best===null?null:+best.toFixed(2),+(np/Math.max(1,n1)).toFixed(2),+(road/Math.max(1,n1)).toFixed(2)]};
  // histogram of (tile name, height class) in one tile, for calibration
  S.hist=function(x,z,half){const R=classRender(x,z,0,-1,half,half,0.1);const H={};for(let j=0;j<R.H;j++)for(let i=0;i<R.W;i++){const k=(j*R.W+i)*4;if(!R.buf[k+3]){H.none=(H.none||0)+1;continue}const dh=dhAt(R,i,j);const n=(ID2N[R.buf[k]]||R.buf[k])+'@'+(dh<0.115?(dh<-0.35?'deep':'low'):'raised');H[n]=(H[n]||0)+1}return H};
  // normal-material top-down render (north up) to a JPEG with overlays drawn by the caller-supplied list (world coords)
  S.overview=async function(o){const{x0,z0,x1,z1,ps}=o;const W=Math.round((x1-x0)/ps),H=Math.round((z1-z0)/ps);const cx=(x0+x1)/2,cz=(z0+z1)/2;
    allVisible();const hide=[];scene.traverse(q=>{if((q.isInstancedMesh&&!o.props)||q.isSkinnedMesh||q.isSprite){if(q.visible){hide.push(q);q.visible=false}}});const fog=scene.fog;scene.fog=null;
    const pr=renderer.getPixelRatio(),sz=new THREE.Vector2();renderer.getSize(sz);renderer.setPixelRatio(1);renderer.setSize(W,H,false);
    const c=cam(cx,cz,0,-1,(x1-x0)/2,(z1-z0)/2);renderer.setRenderTarget(null);renderer.render(scene,c);const url=renderer.domElement.toDataURL('image/png');
    renderer.setPixelRatio(pr);renderer.setSize(sz.x,sz.y,false);for(const q of hide)q.visible=true;scene.fog=fog;
    const img=new Image();await new Promise((res,rej)=>{img.onload=res;img.onerror=rej;img.src=url});const cv=document.createElement('canvas');cv.width=W;cv.height=H;const g=cv.getContext('2d');g.drawImage(img,0,0);
    const P=(x,z)=>[(x-x0)/ps,(z-z0)/ps];g.lineCap='round';g.lineJoin='round';
    for(const d of o.draw||[]){g.save();g.strokeStyle=d.c||'#f00';g.fillStyle=d.f||d.c||'#f00';g.lineWidth=d.w||2;if(d.dash)g.setLineDash(d.dash);
      if(d.t==='line'){g.beginPath();d.p.forEach((p,i)=>{const q=P(p[0],p[1]);i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])});g.stroke()}
      else if(d.t==='dot'){const q=P(d.p[0],d.p[1]);g.beginPath();g.arc(q[0],q[1],d.r||2,0,6.2832);g.fill()}
      else if(d.t==='ring'){const q=P(d.p[0],d.p[1]);g.beginPath();g.arc(q[0],q[1],Math.max(3,(d.m||1)/ps),0,6.2832);g.stroke()}
      else if(d.t==='box'){const q=P(d.p[0],d.p[1]),s=d.r||4;g.strokeRect(q[0]-s,q[1]-s,2*s,2*s)}
      else if(d.t==='x'){const q=P(d.p[0],d.p[1]),s=d.r||4;g.beginPath();g.moveTo(q[0]-s,q[1]-s);g.lineTo(q[0]+s,q[1]+s);g.moveTo(q[0]+s,q[1]-s);g.lineTo(q[0]-s,q[1]+s);g.stroke()}
      else if(d.t==='text'){const q=d.px?d.p:P(d.p[0],d.p[1]);g.font=(d.size||14)+'px sans-serif';g.lineWidth=3;g.strokeStyle='rgba(0,0,0,0.8)';g.strokeText(d.s,q[0],q[1]);g.fillText(d.s,q[0],q[1])}
      g.restore()}
    return{W,H,data:cv.toDataURL('image/jpeg',0.82).split(',')[1]}};
  S.placed=()=>typeof PLACED!=='undefined'?PLACED:[];
  S.marks=()=>typeof ROADMARKS!=='undefined'?ROADMARKS:null;
  S.roads=()=>ROADS.filter(r=>r.ty<=6).map(r=>({i:r.i,ty:r.ty,name:r.name,ow:r.ow,w:r.w,ps:r.ps.map(p=>[+p[0].toFixed(2),+p[1].toFixed(2)])}));
  S.enter=enterClass;S.leave=leaveClass;S.ids=()=>{idNames();return{ID2N,GROUND:[...GROUND],PAINT:[...PAINT]}};
  return S})();
