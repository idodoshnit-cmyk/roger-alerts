'use strict';
/* Grand Kifisia — time of day: sun and moon, sky dome, haze, lights, exposure, environment map, street-lamp light map.
   The sun follows the real path for Kifisia (38.07°N) on a mid-August day in local summer time: sunrise ≈ 06:44, solar noon ≈ 13:29,
   sunset ≈ 20:14. Everything else (sky colours, light colours, fog, exposure, lamps) is keyed on the sun's elevation. See docs/MATERIALS.md. */
let tod=16.5,todRate=1/60;// game hours per real second (1 game minute per second)
const sunV=new THREE.Vector3(0.3,0.8,0.5),moonV=new THREE.Vector3(0.40,0.62,0.68).normalize(),lightV=new THREE.Vector3();
const SKY={nearN:0,lat:38.074*Math.PI/180,decl:14*Math.PI/180,noon:13.48,elev:45,night:0,lamps:false,envElev:-99,envNight:-9,envT:0,indoorExposure:0.7,wet:Math.min(1,Math.max(0,+((/[?&]wet=([\d.]+)/.exec(location.search)||[])[1]||0))),farN:0,farX:1e9,farZ:1e9,farL:new THREE.Vector3()};
function sunDir(h,out){const H=(h-SKY.noon)*Math.PI/12,sl=Math.sin(SKY.lat),cl=Math.cos(SKY.lat);const sinE=clamp(sl*Math.sin(SKY.decl)+cl*Math.cos(SKY.decl)*Math.cos(H),-1,1),cE=Math.sqrt(1-sinE*sinE);
  const As=Math.atan2(Math.sin(H),Math.cos(H)*sl-Math.tan(SKY.decl)*cl);out.set(-Math.sin(As)*cE,sinE,Math.cos(As)*cE);return Math.asin(sinE)*180/Math.PI}
/* keyframes over the sun's elevation in degrees */
const KE=[-18,-8,-3,0,4,10,25,60];
const KEY={
  zen:[[.014,.018,.040],[.030,.050,.125],[.075,.14,.32],[.13,.24,.50],[.19,.34,.62],[.25,.41,.70],[.25,.43,.76],[.22,.42,.78]],          // display colours of the dome
  hor:[[.082,.068,.074],[.115,.12,.19],[.30,.34,.48],[.56,.58,.66],[.72,.74,.78],[.78,.80,.83],[.74,.83,.92],[.71,.82,.94]],
  horSun:[[.082,.068,.074],[.40,.22,.15],[.98,.50,.22],[1.0,.64,.30],[1.0,.80,.52],[1.0,.90,.72],[.90,.92,.94],[.84,.89,.96]],
  glow:[0,.8,1,1,.9,.6,.25,.1],
  cloud:[[.06,.065,.09],[.13,.13,.2],[.55,.36,.36],[.95,.66,.5],[1,.86,.72],[1,.96,.9],[1,1,1],[1,1,1]],
  sunI:[0,0,0,.40,1.0,1.6,2.35,2.6],sunC:[[1,.5,.22],[1,.5,.22],[1,.5,.22],[1,.46,.20],[1,.52,.26],[1,.62,.36],[1,.82,.60],[1,.96,.88]],     // lights (linear)
  hemiI:[.055,.085,.30,.58,.76,.88,1.08,1.16],hemiS:[[.20,.28,.60],[.24,.32,.66],[.42,.44,.72],[.66,.58,.72],[.74,.68,.80],[.72,.76,.94],[.70,.81,1],[.69,.80,1]],
  hemiG:[[.17,.13,.10],[.18,.14,.11],[.3,.24,.2],[.5,.38,.28],[.55,.44,.33],[.52,.46,.38],[.5,.46,.40],[.5,.46,.40]],
  expo:[.80,.80,.80,.74,.70,.64,.55,.52],disc:[0,0,0,.9,1,1,1,1]};
const _k3=[0,0,0];
function kf(e,a){if(e<=KE[0])return a[0];for(let i=1;i<KE.length;i++)if(e<=KE[i]){const t=(e-KE[i-1])/(KE[i]-KE[i-1]);return a[i-1]+(a[i]-a[i-1])*t}return a[a.length-1]}
function kf3(e,a,out){let i=1;if(e<=KE[0]){out[0]=a[0][0];out[1]=a[0][1];out[2]=a[0][2];return out}while(i<KE.length-1&&e>KE[i])i++;const t=clamp((e-KE[i-1])/(KE[i]-KE[i-1]),0,1),p=a[i-1],q=a[i];out[0]=p[0]+(q[0]-p[0])*t;out[1]=p[1]+(q[1]-p[1])*t;out[2]=p[2]+(q[2]-p[2])*t;return out}

/* ---------- sky dome: writes display colour directly; its horizon is exactly the fog colour so that distance fades into the sky ---------- */
const SKYU={uZen:{value:new THREE.Vector3()},uHor:{value:new THREE.Vector3()},uHorSun:{value:new THREE.Vector3()},uSunDir:{value:new THREE.Vector3(0,1,0)},uSunCol:{value:new THREE.Vector3(1,.9,.7)},uMoonDir:{value:moonV.clone()},uCloud:{value:new THREE.Vector3(1,1,1)},
  uGlow:{value:0},uStars:{value:0},uTime:{value:0},uSunVis:{value:1},uLin:{value:0},uMoon:{value:0},uCloudAmt:{value:0},
  uCloudTex:{value:null},uCT:{value:0},uCloudRot:{value:0},uCov:{value:0.72}};
const SKY_VS=`varying vec3 vDir;void main(){vDir=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.0);gl_Position=p.xyww;}`;
const SKY_FS=`precision highp float;
uniform vec3 uZen,uHor,uHorSun,uSunDir,uSunCol,uMoonDir,uCloud;uniform float uGlow,uStars,uTime,uSunVis,uLin,uMoon,uCloudAmt,uCT,uCloudRot,uCov;uniform sampler2D uCloudTex;varying vec3 vDir;
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1.0,0.0)),f.x),mix(h21(i+vec2(0.0,1.0)),h21(i+vec2(1.0,1.0)),f.x),f.y);}
float fbm(vec2 p){float a=0.5,s=0.0;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+vec2(17.1,9.2);a*=0.5;}return s;}
void main(){
 vec3 d=normalize(vDir);float h=d.y;
 float sg=max(dot(normalize(d.xz+vec2(1e-5)),normalize(uSunDir.xz+vec2(1e-5))),0.0);sg=sg*sg*sg*uGlow;
 vec3 hor=mix(uHor,uHorSun,sg);float hc=clamp(h,0.0,1.0);
 vec3 col=mix(uHor,uZen,pow(hc,0.45));
 float g1=sg*exp(-hc*8.0),g2=sg*(exp(-hc*3.0)-exp(-hc*8.0));
 col=mix(col,uHorSun,g1);col=mix(col,uHorSun*vec3(1.0,1.12,1.25)+vec3(0.0,0.03,0.08),g2*0.55);
 float sd=max(dot(d,uSunDir),0.0);
 col+=uSunCol*(pow(sd,6.0)*0.10+pow(sd,48.0)*0.20+pow(sd,700.0)*0.55)*uSunVis;
 if(h>0.0){
  float dens;vec3 cc;
  if(uCT>0.5){
   /* photographic clouds (tex/sky0.jpg, fisheye: R density, G shade 0 base..1 sun-lit top), turned with the game sun's azimuth (SKY.cloudOff) */
   float el=asin(clamp(h,0.0,1.0)),r=1.0-el*0.63661977,a=atan(d.x,-d.z)-uCloudRot;
   vec3 t=texture2D(uCloudTex,vec2(0.5+0.5*r*sin(a),0.5+0.5*r*cos(a))).rgb;
   /* coverage: a low-frequency mask over the dome removes whole groups of clouds (uCov 1 = the photo as it is) */
   float gm=vn(vec2(sin(a)*2.2+3.0,cos(a)*2.2+el*2.5))*0.7+vn(vec2(sin(a)*5.3,cos(a)*5.3+el*6.0)+7.0)*0.3;
   float dm=t.r*smoothstep(0.92-uCov-0.10,0.92-uCov+0.10,gm);
   /* no cloud on the sun disc (there are no cloud shadows on the ground, so a covered sun over a sunlit street would look wrong): ragged clear zone of ~4-9 deg */
   float sa=acos(clamp(sd,-1.0,1.0))*57.2958,sr=3.0+3.0*vn(vec2(sin(a),cos(a))*6.0+vec2(el*9.0,11.0));dm*=mix(1.0,smoothstep(sr*0.3,sr*1.3,sa),uSunVis);
   dens=dm*smoothstep(0.004,0.06,h)*0.96;
   vec3 base=uCloud*mix(vec3(0.60),hor*0.74,0.35);
   cc=mix(base,uCloud,clamp(t.g*1.08,0.0,1.0));
   cc+=uSunCol*uSunVis*(pow(sd,7.0)*(1.0-dm)*0.55+pow(sd,22.0)*0.25);/* silver lining: thin cloud edges round the sun */
   cc+=vec3(0.050,0.034,0.020)*uMoon*(1.0-0.5*hc);/* city glow on the cloud bases at night */
   cc=mix(cc,hor,smoothstep(0.30,0.0,h)*0.55);/* far clouds fade into the haze */
  }else{
   vec2 cp=d.xz/(h+0.16);
   float c=fbm(cp*1.25+uTime*vec2(0.004,0.0015));float c2=fbm(cp*3.3-uTime*vec2(0.003,0.002)+c*1.7);
   dens=smoothstep(0.50,0.80,c*0.62+c2*0.38+uCloudAmt)*smoothstep(0.015,0.20,h)*0.78;
   cc=mix(uCloud,hor,0.22)+uSunCol*pow(sd,10.0)*0.22*uSunVis;
  }
  if(uStars>0.01){vec2 sp=vec2(atan(d.z,d.x)*40.0,asin(clamp(h,-1.0,1.0))*64.0);vec2 ip=floor(sp),fp=fract(sp)-0.5;float r=h21(ip);
   float st=step(0.962,r)*smoothstep(0.15,0.0,length(fp+(vec2(h21(ip+3.1),h21(ip+7.7))-0.5)*0.6))*(0.35+0.65*h21(ip+1.7));
   col+=vec3(0.85,0.92,1.0)*st*uStars*smoothstep(0.03,0.30,h);}
  float md=max(dot(d,uMoonDir),0.0);col+=vec3(0.96,0.95,0.86)*(smoothstep(0.99962,0.99978,md)+pow(md,260.0)*0.10)*uMoon;
  col=mix(col,cc,dens);
 }
 col=mix(col,vec3(1.0,0.97,0.86),smoothstep(0.99972,0.99990,sd)*uSunVis);
 // far ridges of Mt Penteli (east) and Mt Parnitha (north-west) in the haze
 float az=atan(d.x,-d.z);
 float ridge=0.012+max(0.0,0.098*exp(-pow((az-1.50)/0.55,2.0))+0.085*exp(-pow((az+0.75)/0.70,2.0))+0.010*sin(az*9.0+1.0)+0.005*sin(az*23.0)+0.003*sin(az*57.0+2.0));
 float mm=smoothstep(ridge+0.0025,ridge-0.0025,h);
 col=mix(col,mix(hor*vec3(0.52,0.60,0.74),hor,0.30+0.55*smoothstep(ridge,0.0,h)),mm);
 if(h<0.0)col=hor;
 if(uLin>0.0)col=pow(col,vec3(2.2))*uLin;
 gl_FragColor=vec4(col,1.0);
}`;
const skyMat=new THREE.ShaderMaterial({uniforms:SKYU,vertexShader:SKY_VS,fragmentShader:SKY_FS,side:THREE.BackSide,depthWrite:false,fog:false,toneMapped:false});
const skyDome=new THREE.Mesh(new THREE.BoxGeometry(2,2,2),skyMat);skyDome.frustumCulled=false;skyDome.renderOrder=900;skyDome.matrixAutoUpdate=false;scene.add(skyDome);
/* photographic cloud layer: tex/sky0.jpg = tools/tex/skyclouds.py run on Poly Haven kloofendal_48d_partly_cloudy_puresky (CC0); the procedural clouds stay as the fallback.
   Coverage 0..1: SETTINGS.clouds, else URL ?clouds=, else SKY.cov (0.55 = scattered fair-weather cumulus). */
/* the cloud map turns with the sun's azimuth; cloudOff puts the sun on the clearest meridian of the photo (51 deg from the photo's own sun: mean cloud
   density along it 0.12 vs 0.43 on the photo-sun meridian), so the sun is seldom behind a cloud; a small ragged clear zone handles the rest */
SKY.cloudOff=0.89;
SKY.cov=(()=>{const m=/[?&]clouds=([\d.]+)/.exec(typeof location!=='undefined'?location.search:'');return m?+m[1]:0.55})();
/* GPU memory: two channels (RG8: density, shade) = 11 MB with mips at 2048² (desktop), 2.8 MB at 1024² (phones and the low preset: tex/sky0m.jpg) */
try{const big=!(typeof MOBILE!=='undefined'&&MOBILE)&&Q!==QP.low;new THREE.TextureLoader().load(big?'tex/sky0.jpg':'tex/sky0m.jpg',t=>{if(THREE.RGFormat!==undefined&&renderer.capabilities.isWebGL2)t.format=THREE.RGFormat;t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.anisotropy=4;t.needsUpdate=true;
  SKYU.uCloudTex.value=t;SKYU.uCT.value=1;if(ENV.tex)skyEnv(true)},undefined,()=>{SKYU.uCT.value=0})}catch(e){}

/* ---------- environment map for reflective materials (cars): the same dome rendered into a PMREM, refreshed as the light changes ---------- */
const ENV={tex:null,rt:null,pm:null,scene:null,mats:[],u:null,ground:null};
function useEnv(mat){if(ENV.mats.indexOf(mat)<0)ENV.mats.push(mat);if(ENV.tex){mat.envMap=ENV.tex;mat.needsUpdate=true}return mat}
function skyEnv(force){if(!ENV.pm){ENV.pm=new THREE.PMREMGenerator(renderer);ENV.scene=new THREE.Scene();ENV.u={};for(const k in SKYU)ENV.u[k]=SKYU[k];ENV.u=Object.assign({},ENV.u,{uLin:{value:0.9}});
    const m=new THREE.ShaderMaterial({uniforms:ENV.u,vertexShader:SKY_VS,fragmentShader:SKY_FS,side:THREE.BackSide,depthWrite:false,fog:false,toneMapped:false});const d=new THREE.Mesh(skyDome.geometry,m);d.frustumCulled=false;d.renderOrder=900;ENV.scene.add(d);
    ENV.ground=new THREE.Mesh(new THREE.CircleGeometry(60,24),new THREE.MeshBasicMaterial({color:0x222222}));ENV.ground.rotation.x=-Math.PI/2;ENV.ground.position.y=-1.2;ENV.scene.add(ENV.ground)}
  else if(!force&&ENV.tex)return ENV.tex;
  const day=clamp((SKY.elev+4)/14,0,1);ENV.ground.material.color.setRGB(0.02+0.16*day,0.02+0.155*day,0.022+0.15*day);
  const old=ENV.rt;ENV.rt=ENV.pm.fromScene(ENV.scene,0.015,0.1,200);ENV.tex=ENV.rt.texture;for(const m of ENV.mats)m.envMap=ENV.tex;if(old)old.dispose();SKY.envElev=SKY.elev;SKY.envNight=SKY.night;return ENV.tex}

/* ---------- street-lamp light map: top-down texture of lamp light (R = warm street lamps, G = white light: shop windows, floodlights) and
   terrain height (B), sampled by the world material so that every lit surface near a lamp is really lit at night ---------- */
/* addLight(x, z, radiusM, kind, strength) — register a light for the night light map while the world is being built (or later: the map is rebuilt, ~0.1 s).
   kind 0 = warm street lamp, 1 = white light (shop windows, floodlights, kiosks). If nobody registers kind-0 lights the lamps of MAP.lamps are used. */
const LIGHTS=[];function addLight(x,z,r,kind,a){LIGHTS.push([x,z,r||12,kind?1:0,a===undefined?0.85:a]);SKY.lamps=false}
function buildLampMap(){const [bx0,bz0,bx1,bz1]=BOUNDS,res=1.5,w=Math.ceil((bx1-bx0)/res),h=Math.ceil((bz1-bz0)/res);const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});
  g.fillStyle='#000';g.fillRect(0,0,w,h);g.globalCompositeOperation='lighter';
  const blob=(x,z,r,ch,a)=>{const px=(x-bx0)/res,py=(z-bz0)/res,pr=r/res,col=ch?'0,255,0':'255,0,0';const gr=g.createRadialGradient(px,py,0,px,py,pr);gr.addColorStop(0,`rgba(${col},${a})`);gr.addColorStop(0.22,`rgba(${col},${a*0.6})`);gr.addColorStop(0.5,`rgba(${col},${a*0.2})`);gr.addColorStop(0.8,`rgba(${col},${a*0.05})`);gr.addColorStop(1,`rgba(${col},0)`);g.fillStyle=gr;g.fillRect(px-pr,py-pr,pr*2,pr*2)};
  for(const l of LIGHTS)blob(l[0],l[1],l[2],l[3],l[4]);
  if(!LIGHTS.some(l=>l[3]===0))for(const l of MAP.lamps){const x=l[0]/10,z=l[1]/10;if(l[2]===2){const yaw=l[3]+(l[4]>0?Math.PI:0);blob(x+Math.sin(yaw)*1.7,z+Math.cos(yaw)*1.7,17,0,0.8)}else blob(x,z,l[2]===0?12:11,0,0.85)}
  if(typeof EXTRA!=='undefined'&&EXTRA.lamp2)for(const e of EXTRA.lamp2)blob(e[0],e[1],24,1,0.8);
  if(typeof SHOPFRONTS!=='undefined')for(const s of SHOPFRONTS){const d=5.5,ax=(s.a[0]-bx0)/res,az=(s.a[1]-bz0)/res,cx=(s.c[0]-bx0)/res,cz=(s.c[1]-bz0)/res,nx=s.nx*d/res,nz=s.nz*d/res;const gr=g.createLinearGradient(ax,az,ax+nx,az+nz);gr.addColorStop(0,'rgba(0,255,0,.5)');gr.addColorStop(0.4,'rgba(0,255,0,.2)');gr.addColorStop(1,'rgba(0,255,0,0)');g.fillStyle=gr;g.beginPath();g.moveTo(ax,az);g.lineTo(cx,cz);g.lineTo(cx+nx,cz+nz);g.lineTo(ax+nx,az+nz);g.fill()}
  const im=g.getImageData(0,0,w,h),d=im.data;let h0=1e9,h1=-1e9;for(let i=0;i<tH.length;i++){if(tH[i]<h0)h0=tH[i];if(tH[i]>h1)h1=tH[i]}const hr=Math.max(1,h1-h0);
  for(let j=0,p=0;j<h;j++){const z=bz0+(j+0.5)*res;for(let i=0;i<w;i++,p+=4){d[p+2]=Math.round(clamp((terr(bx0+(i+0.5)*res,z)-h0)/hr,0,1)*255);d[p+3]=255;if(i===0||j===0||i===w-1||j===h-1)d[p]=d[p+1]=0}}// black border: nothing outside the map (interior cells) is lit by street lamps
  const t=new THREE.DataTexture(new Uint8Array(d.buffer),w,h,THREE.RGBAFormat);t.minFilter=t.magFilter=THREE.LinearFilter;t.generateMipmaps=false;t.needsUpdate=true;
  if(U.lamp.value)U.lamp.value.dispose();U.lamp.value=t;U.lampR.value.set(bx0,bz0,1/(w*res),1/(h*res));U.lampH.value.set(h0,hr);SKY.lamps=true}

/* ---------- per-frame update ---------- */
function worldBuilt(){for(const c of chunks.values())return c.o===null;return false}
const _lr=new THREE.Vector3(),_lu=new THREE.Vector3(),_lp=new THREE.Vector3(),_cf=new THREE.Vector3(),_UP=new THREE.Vector3(0,1,0);
/* aim a shadow-casting light at (cx,cy,cz); the centre is snapped to shadow-map texels in light space */
function placeShadow(light,half,size,cx,cy,cz){const ts=2*half/size;_lr.crossVectors(_UP,lightV).normalize();_lu.crossVectors(lightV,_lr);_lp.set(cx,cy,cz);const a=Math.round(_lp.dot(_lr)/ts)*ts,b=Math.round(_lp.dot(_lu)/ts)*ts,c=_lp.dot(lightV);
  _lp.set(_lr.x*a+_lu.x*b+lightV.x*c,_lr.y*a+_lu.y*b+lightV.y*c,_lr.z*a+_lu.z*b+lightV.z*c);light.position.set(_lp.x+lightV.x*200,_lp.y+lightV.y*200,_lp.z+lightV.z*200);light.target.position.copy(_lp);light.target.updateMatrixWorld();light.updateMatrixWorld()}
function updateSky(dt){tod=(tod+dt*todRate+24)%24;const e=SKY.elev=sunDir(tod,sunV);U.time.value+=dt;SKYU.uTime.value+=dt;
  if(!SKY.lamps&&MAP&&TER&&worldBuilt())buildLampMap();
  // dome
  SKYU.uZen.value.fromArray(kf3(e,KEY.zen,_k3));const hc=kf3(e,KEY.hor,_k3);SKYU.uHor.value.fromArray(hc);scene.fog.color.setRGB(hc[0],hc[1],hc[2]);
  const hs=kf3(e,KEY.horSun,_k3),gl=kf(e,KEY.glow);SKYU.uHorSun.value.fromArray(hs);SKYU.uGlow.value=gl;U.fogSun.value.set(hs[0],hs[1],hs[2],gl);
  const hl=Math.hypot(sunV.x,sunV.z)||1;U.sunXZ.value.set(sunV.x/hl,sunV.z/hl);
  {const f=0.5*gl*clamp(1-e/16,0,1)*clamp((e+9)/7,0,1);U.glowC.value.setRGB(Math.pow(hs[0],2.2)*f,Math.pow(hs[1],2.2)*f,Math.pow(hs[2],2.2)*f);// warm light from the bright horizon around a low sun
   const wt=U.time.value;U.wind.value.z=0.05+0.035*Math.sin(wt*0.07)+0.02*Math.sin(wt*0.23+1.3)}SKYU.uSunDir.value.copy(sunV);
  const sc=kf3(e,KEY.sunC,_k3);SKYU.uSunCol.value.set(sc[0],sc[1]*0.95+0.05,sc[2]*0.9+0.1);SKYU.uSunVis.value=kf(e,KEY.disc);
  SKYU.uCloudRot.value=Math.atan2(sunV.x,-sunV.z)+SKY.cloudOff+0.12*Math.sin(SKYU.uTime.value*0.005);SKYU.uCov.value=SETTINGS.clouds!=null?+SETTINGS.clouds:SKY.cov;
  const night=SKY.night=clamp((2-e)/7,0,1);const deep=clamp((-4-e)/8,0,1);SKYU.uStars.value=deep*0.6;SKYU.uMoon.value=deep;SKYU.uCloud.value.fromArray(kf3(e,KEY.cloud,_k3));
  // lights: the one directional light is the sun by day and the moon at night
  const sI=kf(e,KEY.sunI),mI=0.085*deep;/* moonlight (the photographic tone curve keeps dark values ~3x brighter than the old ACES fit, so night ambient and moon are lower) */
  if(sI>0.001||mI<=0){lightV.copy(sunV);if(lightV.y<0.035){lightV.y=0.035;lightV.normalize()}sun.intensity=sI;sun.color.setRGB(sc[0],sc[1],sc[2])}else{lightV.copy(moonV);sun.intensity=mI;sun.color.setRGB(0.50,0.62,1.0)}
  const hsC=kf3(e,KEY.hemiS,_k3);hemi.color.setRGB(hsC[0],hsC[1],hsC[2]);const hg=kf3(e,KEY.hemiG,_k3);hemi.groundColor.setRGB(hg[0],hg[1],hg[2]);hemi.intensity=kf(e,KEY.hemiI);amb.intensity=0.07;
  /* wet ground after rain: SETTINGS.wet (0..1) wins over SKY.wet (URL ?wet=1); never indoors */
  if(U.wet)U.wet.value=player.interior?0:Math.min(1,Math.max(0,SETTINGS.wet!=null?+SETTINGS.wet||0:SKY.wet));
  renderer.toneMappingExposure=(player.interior?SKY.indoorExposure:kf(e,KEY.expo))+10*(SKY.tmV|0);/* SKY.tmV: tone-curve A/B variant (00_core.js), 0 = the photographic curve */
  // night switches: window glow, lamp heads, lamp light on the ground
  U.night.value=night;U.lampC.value.setRGB(1.55,1.02,0.52);U.shopC.value.setRGB(1.0,0.90,0.74);if(poolMesh)poolMesh.material.opacity=night*0.22;
  // sky colours seen in reflections (linear)
  const z=SKYU.uZen.value,k=1.45;U.skyZ.value.setRGB(Math.pow(z.x,2.2)*k,Math.pow(z.y,2.2)*k,Math.pow(z.z,2.2)*k);U.skyH.value.setRGB(Math.pow(hc[0],2.2)*k,Math.pow(hc[1],2.2)*k,Math.pow(hc[2],2.2)*k);
  const gd=0.012+0.11*clamp((e+4)/14,0,1);U.skyG.value.setRGB(gd,gd*0.96,gd*0.9);
  // shadow boxes: a tight one around what the camera looks at (every frame) and a wide one (every few frames), both snapped to their shadow-map texels so shadows do not crawl
  if(Q.sh){const p=player.car||player,gy=(TER?terr(p.x,p.z):0)+3;camera.getWorldDirection(_cf);const fl=Math.hypot(_cf.x,_cf.z)||1,fx=_cf.x/fl,fz=_cf.z/fl,cx=camera.position.x,cz=camera.position.z;
    /* near cascade: re-placed and re-rendered every Q.shEvery frames (phones: every 2nd frame halves the shadow pass; the box is centred ahead of
       the camera, so a box one frame old still covers the view — placement and rendering always happen together) */
    const n=Q.shN||55,ev=Q.shEvery||1;sun.shadow.autoUpdate=false;if(--SKY.nearN<=0||ev<=1){placeShadow(sun,n,Q.sh,cx+fx*n*0.62,gy,cz+fz*n*0.62);sun.shadow.needsUpdate=true;SKY.nearN=ev}
    if(Q.sh2&&sun2.visible){const f=Q.shF||125,tx=cx+fx*f*0.5,tz=cz+fz*f*0.5;if(--SKY.farN<=0||Math.hypot(tx-SKY.farX,tz-SKY.farZ)>f*0.14||SKY.farL.dot(lightV)<0.99985){placeShadow(sun2,f,Q.sh2,tx,gy,tz);sun2.shadow.needsUpdate=true;SKY.farN=8;SKY.farX=tx;SKY.farZ=tz;SKY.farL.copy(lightV)}}}
  else{const p=player.car||player;sun.position.set(p.x+lightV.x*200,lightV.y*200,p.z+lightV.z*200);sun.target.position.set(p.x,0,p.z);sun.target.updateMatrixWorld()}
  // refresh the reflection environment when the light has changed enough
  if(ENV.pm&&dt>0){SKY.envT-=dt;const thr=(e>-10&&e<14)?1.2:4;if(SKY.envT<=0&&(Math.abs(e-SKY.envElev)>thr||Math.abs(night-SKY.envNight)>0.1)){skyEnv(true);SKY.envT=Q===QP.low?12:4}}
  updateHF(dt);updateGrass();autoQuality(dt)}

/* ============================== HEIGHT-FIELD AMBIENT OCCLUSION ==============================
   A top-down orthographic height map of the static world around the camera (R = highest solid surface, G = highest foliage or instanced prop/trunk: soft cover, metres above HF.base),
   re-rendered when the camera has moved. The world material (10_atlas.js, GK_AO) samples it to darken indirect light: contact shadows at the foot of
   walls and kerbs, darker narrow streets, shade under trees, darker crown interiors. Static world = meshes using the world materials (MAT.atlas/cut/leaf)
   or flagged object.userData.gkStatic = true (landmark modules may set this on their own meshes). Moving things (cars, people, the train) are excluded. */
const HF={rt:null,cam:null,mat:null,size:0,half:0,x:1e9,z:1e9,t:0,ok:true,base:0,k:0,tag:0};
const HF_VS=`attribute vec4 aRect;uniform sampler2D uGL;varying float vY;varying float vK;void main(){vec4 p=vec4(position,1.0);vK=texelFetch(uGL,ivec2(int(aRect.x*255.0+0.5),0),0).r*255.0;
#ifdef USE_INSTANCING
p=instanceMatrix*p;
#endif
vec4 w=modelMatrix*p;vY=w.y;gl_Position=projectionMatrix*viewMatrix*w;}`;
/* B = top of a lawn-photo surface, A = top of a dry-grass surface (else -1000): 3-D grass grows where B (or A) is the top solid surface.
   Non-lawn surfaces enter R 2 cm higher than they are, so a road/path laid 1-2 cm above a lawn polygon (or level with it) always wins: no grass on asphalt. */
const HF_FS=`precision highp float;uniform float uBase,uLeaf;varying float vY;varying float vK;void main(){float h=vY-uBase;gl_FragColor=uLeaf>0.5?vec4(-1000.0,h,-1000.0,-1000.0):vec4(h+(vK>0.5?0.0:0.02),-1000.0,abs(vK-1.0)<0.5?h:-1000.0,abs(vK-2.0)<0.5?h:-1000.0);}`;
function hfTag(){const train=typeof TRAIN!=='undefined'&&TRAIN.cars?TRAIN.cars:[];
  scene.traverse(o=>{if(!(o.isMesh)||o.isSkinnedMesh||o.userData.gkHF!==undefined&&o.userData.gkHF===HF.tag)return;o.userData.gkHF=HF.tag;o.layers.disable(2);o.layers.disable(3);
    const m=o.material;if(!m||Array.isArray(m))return;if(train.indexOf(o)>=0)return;
    if(m===MAT.leaf||(o.isInstancedMesh&&m.defines&&m.defines.GK_WORLD!==undefined))o.layers.enable(3);/* foliage and instanced props/trunks = soft cover (G) */
    else if((m.defines&&m.defines.GK_WORLD!==undefined&&!m.transparent)||o.userData.gkStatic)o.layers.enable(2)})}
function hfSetup(){const big=Q.ao>1,size=big?1024:512,half=big?128:80;if(HF.rt&&HF.size===size)return;if(HF.rt)HF.rt.dispose();
  HF.size=size;HF.half=half;HF.rt=new THREE.WebGLRenderTarget(size,size,{type:THREE.HalfFloatType,format:THREE.RGBAFormat,depthBuffer:false,stencilBuffer:false,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter});
  HF.cam=new THREE.OrthographicCamera(-half,half,half,-half,1,3000);HF.cam.up.set(0,0,-1);
  if(!HF.mat){HF.mat=new THREE.ShaderMaterial({uniforms:{uBase:{value:0},uLeaf:{value:0},uGL:{value:typeof grassLut!=='undefined'?grassLut:null}},vertexShader:HF_VS,fragmentShader:HF_FS,side:THREE.DoubleSide,depthTest:false,depthWrite:false,fog:false,toneMapped:false,
    blending:THREE.CustomBlending,blendEquation:THREE.MaxEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor});HF.mat.defaultAttributeValues={color:[1,1,1],uv:[0,0],uv2:[0,0],aRect:[0,0,0,0]}}
  U.hf.value=HF.rt.texture;HF.x=1e9;U.hfK.value.y=Math.log2(12/(2*half/size))}
const _hfC=new THREE.Color(),_hfI={};
function hfRender(cx,cz){const r=renderer,ts=2*HF.half/HF.size;cx=Math.round(cx/ts)*ts;cz=Math.round(cz/ts)*ts;HF.x=cx;HF.z=cz;HF.base=TER?terr(cx,cz):0;
  if(++HF.tag>1e6)HF.tag=1;hfTag();
  const info=r.info.render;_hfI.c=info.calls;_hfI.t=info.triangles;_hfI.p=info.points;_hfI.l=info.lines;
  const prev=r.getRenderTarget(),au=r.shadowMap.autoUpdate,ac=r.autoClear,ca=r.getClearAlpha();r.getClearColor(_hfC);
  HF.cam.position.set(cx,HF.base+1500,cz);HF.cam.lookAt(cx,HF.base,cz);HF.cam.updateMatrixWorld();
  r.shadowMap.autoUpdate=false;r.autoClear=false;scene.overrideMaterial=HF.mat;const bg=scene.background;scene.background=null;HF.mat.uniforms.uBase.value=HF.base;
  r.setRenderTarget(HF.rt);{const pm=r.getContextAttributes().premultipliedAlpha!==false,v=pm?1:-1000;r.setClearColor(_hfC.setRGB(v,v,v),-1000)}/* all four channels = -1000 (three premultiplies rgb by alpha) */r.clear(true,false,false);
  HF.cam.layers.set(2);HF.mat.uniforms.uLeaf.value=0;r.render(scene,HF.cam);
  HF.cam.layers.set(3);HF.mat.uniforms.uLeaf.value=1;r.render(scene,HF.cam);
  if(HF.ok===true){const gl=r.getContext();r.setRenderTarget(HF.rt);if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE){HF.ok=false;console.warn('height-field AO unavailable (no float render targets)')}else HF.ok=1}
  scene.overrideMaterial=null;scene.background=bg;r.setRenderTarget(prev);r.setClearColor(_hfC.setRGB(0,0,0),ca);r.autoClear=ac;r.shadowMap.autoUpdate=au;
  _hfC.copy(scene.fog?scene.fog.color:_hfC);info.calls=_hfI.c;info.triangles=_hfI.t;info.points=_hfI.p;info.lines=_hfI.l;
  U.hfR.value.set(cx-HF.half,cz+HF.half,1/(2*HF.half),HF.base);U.hfK.value.x=HF.ok&&!HF.off?1:0}
const _hfD=new THREE.Vector3();
function updateHF(dt){if(!Q.ao||!HF.ok||!MAT.atlas||!worldBuilt()||player.interior){return}
  if(!HF.rt)hfSetup();HF.t-=dt;camera.getWorldDirection(_hfD);const fl=Math.hypot(_hfD.x,_hfD.z)||1,p=camera.position,tx=p.x+_hfD.x/fl*HF.half*0.3,tz=p.z+_hfD.z/fl*HF.half*0.3;
  const d=Math.hypot(tx-HF.x,tz-HF.z);if(d>HF.half*0.3||(HF.t<=0&&d>2)||HF.t<-6){hfRender(tx,tz);HF.t=2.5}}
/* ============================== SCREEN-SPACE AMBIENT OCCLUSION (Q.ssao, desktop High) ==============================
   Small-scale contact shadow the height field cannot see: where a wall meets a wall, under benches, cars, bollards, kerbs, around people's feet, in window
   reveals. Every frame, right before the main render (scene.onBeforeRender), the opaque scene is drawn once more at about half the screen resolution with
   one override material that writes view-space normals + depth (foliage cards, cut-outs, transparent things, the sky, 3-D grass are skipped). An
   Alchemy-style AO pass (12 spiral samples, radius SAO.R = 1.1 m, strength SAO.K) and a depth-aware blur produce R = AO, G = view depth; the world material reads it with a
   depth-aware 4-tap upsample and darkens INDIRECT light only (sky light, bounce) — sunlit surfaces keep their direct light, as in reality. */
const SAO={rt:null,ao:null,ao2:null,w:0,h:0,nmat:null,m:{},busy:false,ok:true,hide:[],calls:0,debug:false,R:1.1,K:2.0};
function saoSetup(){const s=renderer.getDrawingBufferSize(BL.v0),k=Math.min(0.5,560/Math.max(1,s.y)),w=Math.max(8,Math.round(s.x*k)),h=Math.max(8,Math.round(s.y*k));
  if(SAO.rt&&SAO.w===w&&SAO.h===h)return;SAO.w=w;SAO.h=h;for(const k2 of['rt','ao','ao2'])if(SAO[k2]){if(SAO[k2].depthTexture)SAO[k2].depthTexture.dispose();SAO[k2].dispose()}
  SAO.rt=new THREE.WebGLRenderTarget(w,h,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,generateMipmaps:false,stencilBuffer:false});
  SAO.rt.depthTexture=new THREE.DepthTexture(w,h,THREE.UnsignedIntType);
  const rt2=()=>new THREE.WebGLRenderTarget(w,h,{type:THREE.HalfFloatType,format:THREE.RGBAFormat,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,generateMipmaps:false,depthBuffer:false,stencilBuffer:false});
  SAO.ao=rt2();SAO.ao2=rt2();U.ssao.value=SAO.ao.texture;
  if(!SAO.nmat){SAO.nmat=new THREE.MeshNormalMaterial({side:THREE.DoubleSide});
    const fs=`uniform sampler2D tN,tD;uniform vec4 uP;uniform vec2 uNF;uniform vec3 uK;uniform vec2 uTx;
      float lz(float d){return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x));}
      vec3 vp(vec2 uv,float z){return vec3((uv.x*2.0-1.0)*z*uP.x,(uv.y*2.0-1.0)*z*uP.y,-z);}`;
    SAO.m.ao=blMat(fs+`void main(){float d=texture2D(tD,vUv).r;if(d>=0.99999){gl_FragColor=vec4(1.0,1e4,0.0,1.0);return;}
      float z=lz(d);vec3 P=vp(vUv,z);vec3 N=normalize(texture2D(tN,vUv).xyz*2.0-1.0);
      float rad=uK.x*uP.z/z;/* sample radius in v units */float ang=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)*6.2832;float ao=0.0;
      if(rad*uP.w>1.5){for(int i=0;i<12;i++){float t=(float(i)+0.5)/12.0;float a=ang+t*18.85;vec2 o=vec2(cos(a)/uTx.x,sin(a))*rad*t;/* x scaled by 1/aspect */
        vec2 su=vUv+o;float sd=texture2D(tD,su).r;vec3 S=vp(su,lz(sd));vec3 v=S-P;float vl=length(v)+1e-4;
        ao+=max(0.0,dot(v,N)/vl-0.12)*(1.0-smoothstep(uK.x*0.7,uK.x*2.0,vl));}}
      ao=max(0.0,1.0-ao*uK.y/12.0);gl_FragColor=vec4(ao,z,0.0,1.0);}`,{tN:{value:null},tD:{value:null},uP:{value:new THREE.Vector4()},uNF:{value:new THREE.Vector2()},uK:{value:new THREE.Vector3()},uTx:{value:new THREE.Vector2()}});
    /* depth-aware blur (separable, 7 taps): keeps G (depth) of the centre */
    SAO.m.blur=blMat(`uniform sampler2D tSrc;uniform vec2 uDir;void main(){vec4 c=texture2D(tSrc,vUv);float s=c.r,w=1.0;
      for(int i=-3;i<=3;i++){if(i==0)continue;vec4 t=texture2D(tSrc,vUv+uDir*float(i));float k=exp(-float(i*i)*0.12)/(1.0+abs(t.g-c.g)/max(c.g,0.1)*60.0);s+=t.r*k;w+=k;}
      gl_FragColor=vec4(s/w,c.g,0.0,1.0);}`,{tSrc:{value:null},uDir:{value:new THREE.Vector2()}})}}
function saoHidden(o){if(!(o.isMesh||o.isPoints||o.isLine||o.isSprite))return false;if(!o.isMesh||o===skyDome||o===GRASS.mesh)return true;const m=o.material;if(!m)return true;if(Array.isArray(m))return false;
  return m.transparent||m.alphaTest>0||m.alphaToCoverage||m===MAT.cut||m===MAT.leaf||m.isShaderMaterial||m.depthWrite===false||m.colorWrite===false||m.visible===false||m.side===THREE.BackSide||(m.defines&&m.defines.GK_CUT!==undefined)}
function saoRender(){const r=renderer;if(!SAO.ok||!Q.ssao||SETTINGS.ssao===false||!MAT.atlas||!worldBuilt()){U.ssaoR.value.w=0;return}
  try{SAO.busy=true;if(!BL.scene)blSetup();saoSetup();const info=r.info.render,c0=info.calls;
    const prev=r.getRenderTarget(),au=r.shadowMap.autoUpdate,ac=r.autoClear,bg=scene.background,fog=scene.fog;r.getClearColor(_hfC);const ca=r.getClearAlpha();
    const H=SAO.hide;H.length=0;scene.traverseVisible(o=>{if(saoHidden(o)){o.visible=false;H.push(o)}});
    r.shadowMap.autoUpdate=false;r.autoClear=true;scene.overrideMaterial=SAO.nmat;scene.background=null;r.setClearColor(_hfC.setRGB(0.5,0.5,1.0),1);
    r.setRenderTarget(SAO.rt);r.render(scene,camera);
    for(const o of H)o.visible=true;H.length=0;scene.overrideMaterial=null;scene.background=bg;scene.fog=fog;SAO.calls=r.info.render.calls;
    const pm=camera.projectionMatrix.elements,u=SAO.m.ao.uniforms;u.tN.value=SAO.rt.texture;u.tD.value=SAO.rt.depthTexture;
    u.uP.value.set(1/pm[0],1/pm[5],pm[5]*0.5,SAO.h);/* x: 1/P00, y: 1/P11, z: P11/2 (metres → v units at depth 1 m), w: buffer height in px */
    u.uTx.value.set(SAO.w/SAO.h,SAO.h);u.uNF.value.set(camera.near,camera.far);u.uK.value.set(SAO.R,SAO.K,0);
    blPass(SAO.m.ao,SAO.ao);
    const b=SAO.m.blur.uniforms;b.tSrc.value=SAO.ao.texture;b.uDir.value.set(1/SAO.w,0);blPass(SAO.m.blur,SAO.ao2);b.tSrc.value=SAO.ao2.texture;b.uDir.value.set(0,1/SAO.h);blPass(SAO.m.blur,SAO.ao);
    r.setRenderTarget(prev);r.setClearColor(_hfC.setRGB(0,0,0),ca);r.autoClear=ac;r.shadowMap.autoUpdate=au;
    const s=r.getDrawingBufferSize(BL.v0);U.ssaoR.value.set(1/s.x,1/s.y,1,SAO.debug?2:1)}
  catch(e){SAO.ok=false;U.ssaoR.value.w=0;console.warn('SSAO disabled',e);if(typeof fxQuality==='function')fxQuality()}finally{SAO.busy=false}}
{const ob=scene.onBeforeRender;scene.onBeforeRender=function(r,s,c,rt){if(ob)ob.apply(this,arguments);if(c===camera&&!rt&&!SAO.busy)saoRender()}}
/* fxQuality() — called by applyQuality(): world-material defines and effect buffers follow the preset */
function fxQuality(){if(!MAT.atlas)return;for(const k of['atlas','cut','leaf']){const m=MAT[k];if(!m)continue;const a=Q.ao>0&&HF.ok!==false,a2=a&&Q.ao>1;
    const so=!!Q.ssao&&SAO.ok&&SETTINGS.ssao!==false;
    if(('GK_AO' in m.defines)!==a||('GK_AO2' in m.defines)!==a2||('GK_SSAO' in m.defines)!==so){delete m.defines.GK_AO;delete m.defines.GK_AO2;delete m.defines.GK_SSAO;if(a)m.defines.GK_AO='';if(a2)m.defines.GK_AO2='';if(so)m.defines.GK_SSAO='';m.needsUpdate=true}}
  if(Q.ao>0&&HF.rt&&HF.size!==(Q.ao>1?1024:512))hfSetup();if(!Q.ao)U.hfK.value.x=0}

/* ============================== BLOOM + VIGNETTE ==============================
   postFX() runs right after the scene is drawn to the canvas (90_main.js frame()). The finished frame is copied to a texture, its bright parts are
   extracted at 1/4 resolution, blurred at 1/4 and 1/8, and added back on top together with a soft vignette in one blended full-screen pass.
   Thresholds follow the light: by day only the sun's glare, glints and the brightest sky bloom; at night lamps, lit windows and signs glow. Q.bloom = 0 turns it off. */
const BL={grade:[0.93,0.35,1.03],/* measured 2026-12-05 (work/mats/shots/g1_*V0/V1): photos of Kifisia have p5 0.06-0.09 and RMS contrast 0.19-0.26, the game had p5 0.14-0.22, RMS 0.13-0.17 = flat; this S-curve + 3 % gain gives +15 % contrast; saturation .93 keeps colours where they were */fx:[0,0],fb:null,a:null,b:null,c:null,d:null,w:0,h:0,scene:null,cam:null,quad:null,m:{},v0:new THREE.Vector2(),thr:0.9,k:0.3,vig:0.22,ok:true,info:{}};
const BL_VS=`varying vec2 vUv;void main(){vUv=position.xy*0.5+0.5;gl_Position=vec4(position.xy,0.0,1.0);}`;
function blMat(fs,u,blend){const m=new THREE.ShaderMaterial({uniforms:u,vertexShader:BL_VS,fragmentShader:'precision highp float;varying vec2 vUv;'+fs,depthTest:false,depthWrite:false,fog:false,toneMapped:false});
  if(blend){m.blending=THREE.CustomBlending;m.blendEquation=THREE.AddEquation;m.blendSrc=THREE.OneFactor;m.blendDst=THREE.SrcAlphaFactor;m.transparent=true}else m.blending=THREE.NoBlending;return m}
function blSetup(){const s=renderer.getDrawingBufferSize(BL.v0),w=Math.max(4,s.x|0),h=Math.max(4,s.y|0);if(BL.fb&&BL.w===w&&BL.h===h)return;BL.w=w;BL.h=h;
  for(const k of['fb','a','b','c','d'])if(BL[k])BL[k].dispose();
  BL.fb=new THREE.FramebufferTexture(w,h,THREE.RGBAFormat);BL.fb.minFilter=BL.fb.magFilter=THREE.LinearFilter;BL.fb.generateMipmaps=false;
  const rt=(d)=>new THREE.WebGLRenderTarget(Math.max(2,Math.ceil(w/d)),Math.max(2,Math.ceil(h/d)),{depthBuffer:false,stencilBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:false});
  BL.a=rt(4);BL.b=rt(4);BL.c=rt(8);BL.d=rt(8);
  if(!BL.scene){BL.scene=new THREE.Scene();BL.cam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
    BL.quad=new THREE.Mesh(g,null);BL.quad.frustumCulled=false;BL.scene.add(BL.quad);
    BL.m.bright=blMat(`uniform sampler2D tSrc;uniform vec2 uTx;uniform vec2 uThr;void main(){
      vec3 c=0.25*(texture2D(tSrc,vUv+uTx*vec2(-1.0,-1.0)).rgb+texture2D(tSrc,vUv+uTx*vec2(1.0,-1.0)).rgb+texture2D(tSrc,vUv+uTx*vec2(-1.0,1.0)).rgb+texture2D(tSrc,vUv+uTx*vec2(1.0,1.0)).rgb);
      float l=max(c.r,max(c.g,c.b));float s=clamp((l-uThr.x)/max(1.0-uThr.x,0.01),0.0,1.0);gl_FragColor=vec4(c*s*s,1.0);}`,{tSrc:{value:null},uTx:{value:new THREE.Vector2()},uThr:{value:new THREE.Vector2()}});
    BL.m.blur=blMat(`uniform sampler2D tSrc;uniform vec2 uDir;void main(){
      vec3 c=texture2D(tSrc,vUv).rgb*0.2270;c+=(texture2D(tSrc,vUv+uDir*1.3846).rgb+texture2D(tSrc,vUv-uDir*1.3846).rgb)*0.3162;c+=(texture2D(tSrc,vUv+uDir*3.2308).rgb+texture2D(tSrc,vUv-uDir*3.2308).rgb)*0.0703;
      gl_FragColor=vec4(c,1.0);}`,{tSrc:{value:null},uDir:{value:new THREE.Vector2()}});
    /* composite: frame (already tone-mapped, display colour) through a small colour grade (BL.grade: saturation, contrast S-curve, gain; S eased at night),
       plus bloom, times vignette — one full-screen pass, no blending */
    BL.m.comp=blMat(`uniform sampler2D tA,tC,tF;uniform float uK,uVig;uniform vec2 uAsp;uniform vec3 uGr;uniform vec4 uFx;uniform float uSeed;void main(){
      vec3 c=texture2D(tF,vUv).rgb;
      if(uFx.x>0.0){vec3 n=texture2D(tF,vUv+vec2(uFx.z,0.0)).rgb+texture2D(tF,vUv-vec2(uFx.z,0.0)).rgb+texture2D(tF,vUv+vec2(0.0,uFx.w)).rgb+texture2D(tF,vUv-vec2(0.0,uFx.w)).rgb;c=clamp(c+(c-n*0.25)*uFx.x,0.0,1.0);}float l=dot(c,vec3(0.2126,0.7152,0.0722));c=clamp(mix(vec3(l),c,uGr.x),0.0,1.0);c=mix(c,c*c*(3.0-2.0*c),uGr.y)*uGr.z;
      vec3 b=texture2D(tA,vUv).rgb*0.55+texture2D(tC,vUv).rgb*0.85;vec2 p=(vUv-0.5)*uAsp;float v=1.0-uVig*smoothstep(0.25,0.95,dot(p,p)*1.6);
      c=(c+b*uK)*v;if(uFx.y>0.0){vec2 q=fract(gl_FragCoord.xy*vec2(0.1031,0.1030)+uSeed);q+=dot(q,q.yx+33.33);c+=(fract((q.x+q.y)*q.x)-0.5)*uFx.y;}
      gl_FragColor=vec4(c,1.0);}`,{uFx:{value:new THREE.Vector4()},uSeed:{value:0},tA:{value:null},tC:{value:null},tF:{value:null},uK:{value:0.3},uVig:{value:0.2},uAsp:{value:new THREE.Vector2(1,1)},uGr:{value:new THREE.Vector3(1,0,1)}})}}
function blPass(m,target){BL.quad.material=m;renderer.setRenderTarget(target);renderer.render(BL.scene,BL.cam)}
function postFX(){if(!Q.bloom||!BL.ok)return;const r=renderer;
  try{blSetup();const info=r.info.render,I=BL.info;I.c=info.calls;I.t=info.triangles;I.p=info.points;I.l=info.lines;const ac=r.autoClear;r.autoClear=false;
    r.copyFramebufferToTexture(BL.v0.set(0,0),BL.fb);
    const n=SKY.night,thr=player.interior?0.88:lerp(0.93,0.62,n),k=player.interior?0.22:lerp(0.28,0.75,n);
    const mb=BL.m.bright.uniforms;mb.tSrc.value=BL.fb;mb.uTx.value.set(1/BL.w,1/BL.h);mb.uThr.value.set(thr,0);blPass(BL.m.bright,BL.a);
    const u=BL.m.blur.uniforms,aw=BL.a.width,ah=BL.a.height,cw=BL.c.width,ch=BL.c.height;
    u.tSrc.value=BL.a.texture;u.uDir.value.set(1/aw,0);blPass(BL.m.blur,BL.b);u.tSrc.value=BL.b.texture;u.uDir.value.set(0,1/ah);blPass(BL.m.blur,BL.a);
    u.tSrc.value=BL.a.texture;u.uDir.value.set(1.5/cw,0);blPass(BL.m.blur,BL.d);u.tSrc.value=BL.d.texture;u.uDir.value.set(0,1.5/ch);blPass(BL.m.blur,BL.c);
    u.tSrc.value=BL.c.texture;u.uDir.value.set(2.5/cw,0);blPass(BL.m.blur,BL.d);u.tSrc.value=BL.d.texture;u.uDir.value.set(0,2.5/ch);blPass(BL.m.blur,BL.c);
    const mc=BL.m.comp.uniforms;mc.tF.value=BL.fb;{const g=BL.grade,n=player.interior?0.4:SKY.night;mc.uGr.value.set(g[0],g[1]*(1-0.6*n),g[2])}/* the S-curve eases off at night so dark streets stay readable */mc.uFx.value.set(BL.fx[0],BL.fx[1],1/BL.w,1/BL.h);mc.uSeed.value=(mc.uSeed.value+0.6180339)%1;mc.tA.value=BL.a.texture;mc.tC.value=BL.c.texture;mc.uK.value=k;mc.uVig.value=BL.vig;mc.uAsp.value.set(Math.min(1,BL.w/BL.h),Math.min(1,BL.h/BL.w));blPass(BL.m.comp,null);
    r.autoClear=ac;info.calls=I.c;info.triangles=I.t;info.points=I.p;info.lines=I.l}
  catch(e){BL.ok=false;console.warn('bloom disabled',e)}}

/* ---------- automatic quality ("auto" setting): after 90_main.js has lowered the resolution to Q.prMin, if the frame rate still stays well below Q.fpsLo
   for 6 s, drop one effect at a time (not under automation: the CPU-rendered test harness would always trip it) — bloom, then ambient occlusion, then High → Medium → Low — and give back resolution. Never steps up by itself. ---------- */
const AUTOQ={t:0,cool:12};
function autoQuality(dt){if(dt===undefined)return autoQ();/* called without dt (88_menu.js qAuto): the preset name 'auto' resolves to */
  if(SETTINGS.q!=='auto'||navigator.webdriver||typeof fpsV==='undefined'||typeof running==='undefined'||!running||!(dt>0))return;AUTOQ.cool-=dt;
  if(pixelRatio<=(Q.prMin||0.6)+0.01&&fpsV<(Q.fpsLo||30)-4)AUTOQ.t+=dt;else AUTOQ.t=Math.max(0,AUTOQ.t-dt*0.5);
  if(AUTOQ.t<6||AUTOQ.cool>0)return;AUTOQ.t=0;AUTOQ.cool=10;
  if(Q.bloom)Q.bloom=0;else if(Q.ao)Q.ao=0;else if(Q===QP.high){QP.medium.bloom=QP.medium.ao=0;Q=QP.medium}else if(Q===QP.medium)Q=QP.low;else return;
  pixelRatio=Math.min(window.devicePixelRatio||1,Q.pr);applyQuality();console.warn('auto quality stepped down: bloom '+Q.bloom+' ao '+Q.ao+' preset '+(Q===QP.high?'high':Q===QP.medium?'medium':'low'))}

/* ============================== 3-D GRASS ==============================
   Real grass blades on every lawn near the camera, in ONE instanced draw call with no per-blade CPU work. A grid of tufts follows the camera
   (centred a little ahead of it); the vertex shader reads the height field (82_sky.js HF: B = top of a lawn-photo surface, A = dry grass) and
   plants each tuft on the lawn, or collapses it when the top surface there is pavement, a road, a bench or a hedge. Blade colour = the lawn photo's
   mean colour with the same sun-dried patches as the ground shader, darker at the root; wind from U.wind; lamp light at night from the lamp map.
   Medium: 72x72 tufts of 4 blades (~12 m); high: 120x120 tufts of 6 blades (~15 m). Off on low (no height field). GRASS.off = true hides it. */
const GRASS={mesh:null,mat:null,n:0,step:0,bl:0,off:false};
const GRASS_VS=`
uniform sampler2D uHF;uniform vec4 uHFR;uniform vec4 uGO;uniform vec4 uGC;uniform vec3 uWind;uniform float uTime;uniform float uNight;
uniform highp sampler2DArray uArr;uniform float uNoiseL;uniform vec3 uGcol;uniform vec3 uDcol;uniform float uHFS;
uniform sampler2D uLamp;uniform vec4 uLampR;uniform vec3 uLampC;uniform vec3 uShopC;
attribute vec4 aB;attribute float aI;varying vec3 vGc;varying vec3 vGl;
float gkH1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}`;
const GRASS_BEGIN=`
float gN=uGO.w;vec2 gI=vec2(mod(aI,gN),floor(aI/gN+0.001));vec2 gCell=floor(uGO.xy/uGO.z+0.5)+gI;
float gr1=gkH1(gCell),gr2=gkH1(gCell+17.31),gr3=gkH1(gCell*1.37+5.17);
vec2 gc=(gCell+vec2(gr1,gr2))*uGO.z;
vec2 gUv=vec2((gc.x-uHFR.x)*uHFR.z,(uHFR.y-gc.y)*uHFR.z);
float gKind=0.0,gY=0.0;vec4 gHf=vec4(-1000.0);
if(gUv.x>0.01&&gUv.y>0.01&&gUv.x<0.99&&gUv.y<0.99){gHf=texelFetch(uHF,ivec2(gUv*uHFS),0);
 if(gHf.r>-500.0){if(gHf.b>gHf.r-0.012){gKind=1.0;gY=gHf.b;}else if(gHf.a>gHf.r-0.012){gKind=2.0;gY=gHf.a;}}}
float gD=length(gc-uGC.xy);float gFade=1.0-smoothstep(uGC.z*0.55,uGC.z,gD);
float gP=textureLod(uArr,vec3(gc*0.027+vec2(0.31,0.17),uNoiseL),2.0).g*0.65+textureLod(uArr,vec3(gc*0.11,uNoiseL),2.0).r*0.35;
float gDry=smoothstep(0.52,0.74,gP);
float gH=gKind>1.5?(0.20+0.22*gr3):(0.085+0.07*gr3)*(1.0-0.35*gDry);
gH*=gFade*step(0.5,gKind)*step(gr3*0.55,gFade);
float gA=gr1*6.2832+aB.y;vec2 gDir=vec2(cos(gA),sin(gA));
float gTr=gr2*6.2832;mat2 gRot=mat2(cos(gTr),sin(gTr),-sin(gTr),cos(gTr));vec2 gBase=gc+gRot*position.xz;
float gT=position.y;float gW=(gKind>1.5?0.016:0.011)*(0.75+0.5*aB.w)*(1.0+gD*0.04);
float gGust=0.6+0.4*sin(uTime*2.3+dot(gc,vec2(0.37,0.29))*2.0)+0.25*sin(uTime*5.1+gr1*6.0);
vec2 gBend=gDir*aB.z*gH*0.55*gT*gT+uWind.xy*(uWind.z*9.0*gGust)*gH*gT*gT;
vec2 gSide=vec2(-gDir.y,gDir.x)*aB.x*gW*(1.0-gT);
vec3 transformed=vec3(gBase.x+gSide.x+gBend.x,uHFR.w+gY-0.015+gT*gH*aB.w,gBase.y+gSide.y+gBend.y);
vec3 gBaseC=gKind>1.5?uDcol:uGcol;float gL=dot(gBaseC,vec3(0.299,0.587,0.114));
if(gKind<1.5)gBaseC=mix(gBaseC*(1.0-0.18*smoothstep(0.42,0.2,gP)),vec3(0.80,0.68,0.42)*gL*1.55,gDry*0.62);
vGc=gBaseC*(0.82+0.36*gr2)*mix(0.42,1.18,gT)*(gHf.g>gY+0.8?0.8:1.0);
vec3 gLm=textureLod(uLamp,(vec2(transformed.x,transformed.z)-uLampR.xy)*uLampR.zw,0.0).rgb;vGl=(uLampC*gLm.r+uShopC*gLm.g)*uNight*0.8;`;
function grassParams(){return Q.ao>1?{n:120,step:0.25,bl:6}:{n:72,step:0.33,bl:4}}
function grassGeom(bl){const pos=[],ab=[];let sd=7;const rnd=()=>{sd=(sd*16807)%2147483647;return sd/2147483647};
  for(let b=0;b<bl;b++){const a=b/bl*6.2832+rnd()*0.8,r=0.03+rnd()*0.09,bx=Math.cos(a)*r,bz=Math.sin(a)*r,ang=rnd()*6.2832,lean=0.3+rnd()*0.7,hr=0.65+rnd()*0.55;
    pos.push(bx,0,bz, bx,0,bz, bx,1,bz);ab.push(-1,ang,lean,hr, 1,ang,lean,hr, 0,ang,lean,hr)}
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('aB',new THREE.Float32BufferAttribute(ab,4));
  g.setAttribute('normal',new THREE.Float32BufferAttribute(new Array(pos.length).fill(0).map((v,i)=>i%3===1?1:0),3));return g}
function grassBuild(){const P=grassParams();if(GRASS.mesh){scene.remove(GRASS.mesh);GRASS.mesh.geometry.dispose()}
  if(!GRASS.mat){const m=GRASS.mat=new THREE.MeshLambertMaterial({color:0xffffff,side:THREE.DoubleSide});
    const u=GRASS.u={uGO:{value:new THREE.Vector4()},uGC:{value:new THREE.Vector4()},uGcol:{value:new THREE.Color(0.20,0.30,0.10)},uDcol:{value:new THREE.Color(0.45,0.38,0.22)},uHFS:{value:512}};
    m.onBeforeCompile=sh=>{Object.assign(sh.uniforms,u,{uHF:U.hf,uHFR:U.hfR,uWind:U.wind,uTime:U.time,uNight:U.night,uArr:{value:arrTex},uNoiseL:U.noiseL,uLamp:U.lamp,uLampR:U.lampR,uLampC:U.lampC,uShopC:U.shopC});
      // the blade is placed where three computes the normal (beginnormal_vertex comes before begin_vertex in r147), so the normal can follow the blade
      sh.vertexShader=sh.vertexShader.replace('#include <common>','#include <common>\n'+GRASS_VS).replace('#include <begin_vertex>','')
        .replace('#include <beginnormal_vertex>',GRASS_BEGIN+'\nvec3 objectNormal=normalize(vec3(gDir.x*0.45,1.0,gDir.y*0.45));');
      sh.fragmentShader=sh.fragmentShader.replace('#include <common>','#include <common>\n#undef DOUBLE_SIDED\nvarying vec3 vGc;varying vec3 vGl;')
        .replace('vec4 diffuseColor = vec4( diffuse, opacity );','vec4 diffuseColor = vec4( diffuse*vGc, opacity );')
        .replace('#include <aomap_fragment>','#include <aomap_fragment>\nreflectedLight.indirectDiffuse+=vGl*diffuseColor.rgb;')};
    m.customProgramCacheKey=()=>'gkGrass1'}
  const geo=grassGeom(P.bl),ids=new Float32Array(P.n*P.n);for(let i=0;i<ids.length;i++)ids[i]=i;geo.setAttribute('aI',new THREE.InstancedBufferAttribute(ids,1));
  const mesh=GRASS.mesh=new THREE.Mesh(geo,GRASS.mat);mesh.geometry.instanceCount=P.n*P.n;mesh.frustumCulled=false;mesh.receiveShadow=true;mesh.castShadow=false;mesh.matrixAutoUpdate=false;
  mesh.userData.gkHF=-1;GRASS.n=P.n;GRASS.step=P.step;GRASS.bl=P.bl;scene.add(mesh);grassColours()}
function grassColours(){if(!GRASS.u||typeof TEX==='undefined'||!TEX.avg)return;const lin=c=>new THREE.Color().setRGB(c[0],c[1],c[2]).convertSRGBToLinear();
  const g=TILE[T.grass]&&TEX.avg[TILE[T.grass].photo],d=T.dryG!==undefined&&TILE[T.dryG]&&TEX.avg[TILE[T.dryG].photo];
  if(g)GRASS.u.uGcol.value.copy(lin(g)).multiplyScalar(1.05);if(d)GRASS.u.uDcol.value.copy(lin(d))}
const _grD=new THREE.Vector3();
function updateGrass(){const on=!GRASS.off&&Q.ao>0&&HF.ok===1&&HF.rt&&U.hfK.value.x>0&&!player.interior;
  if(!on){if(GRASS.mesh)GRASS.mesh.visible=false;return}
  const P=grassParams();if(!GRASS.mesh||GRASS.n!==P.n)grassBuild();const m=GRASS.mesh;m.visible=true;
  camera.getWorldDirection(_grD);const fl=Math.hypot(_grD.x,_grD.z)||1,p=camera.position,half=GRASS.n*GRASS.step*0.5,
    cx=p.x+_grD.x/fl*half*0.5,cz=p.z+_grD.z/fl*half*0.5;
  GRASS.u.uGO.value.set(cx-half,cz-half,GRASS.step,GRASS.n);GRASS.u.uGC.value.set(p.x,p.z,half*0.98,0);GRASS.u.uHFS.value=HF.size}

/* ============================== BENCHMARK ==============================
   Open the game as index.html#bench (or call gkBench() in the console) and press Play: after 4 s the camera visits the seven checklist
   viewpoints of MASTER_CHECKLIST C1 (spawn chase view + junction, Kassaveti, Starbucks courtyard, Platanos, station, Alsos), 2 s warm-up + 6 s of
   measurement each, with the player standing just behind the camera (so people and traffic spawn as in play). A panel then shows, per view,
   the average and the 5th-percentile frame rate, the pixel ratio the auto-resolution loop settled on, draw calls and triangles; the same table is
   in window.__bench and in the console. The preset is whatever the player chose ("auto" = High on desktops, Medium on phones). */
const BENCH_VIEWS=[// [name, cam x, height above ground, z, look-at x, height, z]  (same numbers as work/mats/tmp/viewsV1.json)
  ['spawn'],['junction',113,1.7,38,94,4,61],['kassaveti',90,1.7,57.5,20,3,51.5],['starbucks',159.0,1.7,70.0,166.0,3.5,37.5]/* commander 2026-12-05 08:05: the photographed pavilion b427 */,
  ['platanos',-52.0,1.7,51.2,-70.2,2,38.8],['station',-355.2,1.7,-87.25,-375,2,-100.8],['alsos',-266.2,1.7,-53.9,-282.7,2,-65.2]];
const BENCH={on:false,i:-1,t:0,dts:[],res:[],p0:null,auto:typeof location!=='undefined'&&/bench/.test(location.hash),wait:4};
function gkBench(){if(BENCH.on)return;BENCH.on=true;BENCH.i=-1;BENCH.res=[];BENCH.p0={x:player.x,y:player.y,z:player.z};benchNext();
  const f=()=>{if(!BENCH.on)return;const now=performance.now();if(BENCH.last){const dt=(now-BENCH.last)/1000;BENCH.t+=dt;if(BENCH.t>2)BENCH.dts.push(dt)}BENCH.last=now;
    if(BENCH.t>=8){const d=BENCH.dts.slice().sort((a,b)=>a-b),n=d.length,sum=d.reduce((a,b)=>a+b,0),ri=renderer.info.render;
      BENCH.res.push({view:BENCH_VIEWS[BENCH.i][0],fps:+(n/sum).toFixed(1),p5:+(1/d[Math.min(n-1,Math.floor(n*0.95))]).toFixed(1),pr:+pixelRatio.toFixed(2),draws:ri.calls,ktris:Math.round(ri.triangles/1000)});benchNext()}
    requestAnimationFrame(f)};requestAnimationFrame(f)}
function benchNext(){BENCH.i++;BENCH.t=0;BENCH.dts=[];BENCH.last=0;const v=BENCH_VIEWS[BENCH.i];
  if(!v){BENCH.on=false;freeCam=null;Object.assign(player,BENCH.p0);CAMS.ok=false;benchShow();return}
  if(v.length<2){freeCam=null;Object.assign(player,BENCH.p0);CAMS.ok=false;return}
  const [,x,h,z,tx,th,tz]=v,dx=tx-x,dz=tz-z,l=Math.hypot(dx,dz)||1;player.x=x-dx/l*3;player.z=z-dz/l*3;player.y=groundY(player.x,player.z);
  freeCam=()=>{camera.position.set(x,terr(x,z)+h,z);camera.lookAt(tx,terr(tx,tz)+th,tz)}}
function benchShow(){const r=BENCH.res,q=SETTINGS.q==='auto'?'auto ('+autoQ()+')':SETTINGS.q;window.__bench={preset:q,screen:innerWidth+'x'+innerHeight+' @'+(window.devicePixelRatio||1),views:r};
  console.log('[bench]',JSON.stringify(window.__bench));const d=document.createElement('div');
  d.style.cssText='position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:99999;background:rgba(10,12,16,.92);color:#fff;font:13px/1.5 system-ui,sans-serif;padding:14px 18px;border-radius:12px;max-width:94vw';
  d.innerHTML='<b>Benchmark</b> · preset '+q+' · '+window.__bench.screen+'<table style="border-spacing:10px 0">'+'<tr><th align=left>view<th>fps<th>5% low<th>res<th>draws<th>k tris'+r.map(o=>`<tr><td>${o.view}<td align=right>${o.fps}<td align=right>${o.p5}<td align=right>${o.pr}x<td align=right>${o.draws}<td align=right>${o.ktris}`).join('')+'</table><div style="opacity:.7">tap to close</div>';
  d.onclick=()=>d.remove();document.body.appendChild(d)}
(function benchAuto(){if(!BENCH.auto)return;const iv=setInterval(()=>{if(typeof running!=='undefined'&&running&&worldBuilt()){BENCH.wait-=0.5;if(BENCH.wait<=0){clearInterval(iv);gkBench()}}},500)})();
