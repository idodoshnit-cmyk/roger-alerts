// Grand Kifisia — street verification (team:streets). MASTER_CHECKLIST A1 + A4.
// Boots the game headless, MEASURES the built world from top-down orthographic renders (see sv_page.js) and compares it with an
// independent reference taken straight from OpenStreetMap (tools/streets/osm_ref.json, made by osm_ref.py from kif.osm) and the
// street research (gk3/data/streets.json). Writes results.json + one overlay image per street and appends the logged passes to docs/STREETS_VERIFY.md.
// Usage: [GK_DIR=work/<id>/gk3] node tools/streets/verify.js [--only Κασσαβέτη,Λεβίδου] [--core] [--label text] [--nodoc]
// Checks per street (each = one logged pass):
//   CENTRE  game carriageway centre vs OSM centreline (median and 90th percentile |offset|, tolerance 0.5 m)
//   WIDTH   game kerb-to-kerb width vs reference width (streets.json segment/street carriagewayM; tolerance 0.5 m)
//   KERB    share of cross-sections with a raised kerb/sidewalk on each side (OSM sidewalk tags / map sidewalks expected)
//   SIDEWALK measured sidewalk width per side (informative, vs streets.json / map)
//   CROSSING every OSM crossing node on the street: zebra paint within 1 m (marked crossings) / none expected (unmarked)
//   ONEWAY  one-way streets: direction arrows painted and pointing along the OSM way direction
//   FURNITURE OSM street furniture within 25 m of the street placed in the game within 1 m (PLACED registry)
const {launch,ROOT}=require('../harness.js');const fs=require('fs'),path=require('path');
const argv=process.argv.slice(2);const arg=(k,d)=>{const i=argv.indexOf(k);return i>=0?argv[i+1]:d};
const MINN=3;const GAME=process.env.GK_DIR||path.join(ROOT,'gk3');const ONLY=arg('--only',null);const CORE=argv.includes('--core');const LABEL=arg('--label','');const NODOC=argv.includes('--nodoc');
const REF=JSON.parse(fs.readFileSync(path.join(__dirname,'osm_ref.json'),'utf8'));
const SJ=JSON.parse(fs.readFileSync(path.join(GAME,'data/streets.json'),'utf8'));const MAP=JSON.parse(fs.readFileSync(path.join(GAME,'kifisia_map.json'),'utf8'));
const DOC=path.join(ROOT,'docs/STREETS_VERIFY.md');
const runN=(()=>{let n=0;try{const t=fs.readFileSync(DOC,'utf8');const m=[...t.matchAll(/^## Run (\d+)/gm)];if(m.length)n=+m[m.length-1][1]}catch(e){}return n+1})();
const IMGDIR=path.join(ROOT,'docs/img/streets_verify/run'+runN);const OUTDIR=path.join(ROOT,'work/streets/verify/run'+runN);fs.mkdirSync(IMGDIR,{recursive:true});fs.mkdirSync(OUTDIR,{recursive:true});
const TOL=0.5,STEP=2,PS=0.08;
const CORE_ST=['Κασσαβέτη','Λεβίδου','Κυριαζή','Κολοκοτρώνη','Αργυροπούλου','Κηφισίας','Πλατεία Πλατάνου','Παναγίτσας','Παπαδιαμάντη','Αγίου Δημητρίου','Όθωνος','Δηληγιάννη','Γεωργίου Δροσίνη','Αδριανού','Χαριλάου Τρικούπη','Κύπρου','Φιλαδελφέως','Αρτέμιδος','Ξενίας','Μιλτιάδου'];
const CAR={primary:0,primary_link:0,secondary:1,secondary_link:1,tertiary:2,tertiary_link:2,residential:3,unclassified:3,living_street:4,service:5};
// ---------- geometry helpers ----------
const unp=a=>{const o=[];for(let i=0;i<a.length;i+=2)o.push([a[i]/10,a[i+1]/10]);return o};
const focus=(Array.isArray(MAP.focus[0])?MAP.focus:[MAP.focus]).map(unp);
const pip=(x,z,ring)=>{let c=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
const inFocus=(x,z)=>focus.some(r=>pip(x,z,r));
const segDist=(p,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],L2=dx*dx+dz*dz||1;let u=((p[0]-a[0])*dx+(p[1]-a[1])*dz)/L2;u=Math.max(0,Math.min(1,u));return Math.hypot(p[0]-a[0]-u*dx,p[1]-a[1]-u*dz)};
const polyDist=(p,ps)=>{let d=1e9;for(let i=0;i<ps.length-1;i++)d=Math.min(d,segDist(p,ps[i],ps[i+1]));return d};
const q=(a,f)=>{if(!a.length)return null;const s=[...a].sort((x,y)=>x-y);return s[Math.min(s.length-1,Math.floor(f*(s.length-1)+0.5))]};
const f2=v=>v==null?'–':(+v).toFixed(2);
// ---------- reference widths (research) ----------
const segByWay={},stByName={};
for(const s of SJ.streets){stByName[s.name]=s;for(const g of s.segments||[])for(const id of g.osmWays||[])segByWay['w'+id]={w:g.carriagewayM,conf:g.confidence||s.confidence||'',src:'streets.json '+g.id,swN:g.sidewalkNorthM,swS:g.sidewalkSouthM}}
const confKind=c=>/photo|measured|survey|aerial/i.test(c||'')?(/inferred/i.test(c)?'photo+inferred':'photo'):'inferred';
function refWidth(w){const g=segByWay[w.id];if(g&&g.w)return{w:g.w,src:g.src,conf:confKind(g.conf)};const s=stByName[w.name];if(s&&s.carriagewayM)return{w:s.carriagewayM,src:'streets.json '+(s.nameLatin||s.name),conf:confKind(s.confidence)};
  const ln=+w.tags.lanes;if(ln)return{w:ln*3.0,src:'OSM lanes='+ln+' x 3.0 m',conf:'estimate'};return{w:null,src:'none',conf:'none'}}
// ---------- streets, stations, junctions ----------
const ways=REF.ways.filter(w=>w.hw in CAR&&w.name&&w.pts.some(p=>inFocus(p[0],p[1]))&&!(w.tags.tunnel)&&!(w.tags.area==='yes'));
const allCar=REF.ways.filter(w=>w.hw in CAR);
const deg={},npos={};for(const w of allCar){w.nodes.forEach((n,i)=>{deg[n]=(deg[n]||0)+((i===0||i===w.nodes.length-1)?1:2);(npos[n]=npos[n]||{p:w.pts[i],ws:[]}).ws.push(w)})}
const JN=Object.keys(deg).filter(n=>deg[n]>=3).map(n=>{const ws=npos[n].ws;let hw=0;for(const w of ws){const r=refWidth(w);hw=Math.max(hw,(r.w||6)/2)}return{n,p:npos[n].p,r:hw+5}});
const streets={};for(const w of ways){if(ONLY&&!ONLY.split(',').includes(w.name))continue;if(CORE&&!CORE_ST.includes(w.name))continue;(streets[w.name]=streets[w.name]||{name:w.name,nameEn:w.nameEn||'',ways:[]}).ways.push(w)}
// latin names from streets.json / map
for(const n in streets){const s=stByName[n];if(s&&s.nameLatin)streets[n].latin=s.nameLatin;else{const i=MAP.names.indexOf(n);streets[n].latin=(MAP.names_latin&&MAP.names_latin[i])||streets[n].nameEn||n}}
let pieces=[],stations={};const SKIPADJ={};
for(const st of Object.values(streets))for(const w of st.ways){w.ref=refWidth(w);const ps=w.pts,cum=[0];for(let i=1;i<ps.length;i++)cum.push(cum[i-1]+Math.hypot(ps[i][0]-ps[i-1][0],ps[i][1]-ps[i-1][1]));const LT=cum[cum.length-1];
  let cur=[];const flush=()=>{if(cur.length)pieces.push(mkPiece(w,cur));cur=[]};let i=0;
  for(let s=1;s<LT;s+=STEP){while(i<ps.length-2&&cum[i+1]<s)i++;const a=ps[i],b=ps[i+1],L=(cum[i+1]-cum[i])||1;const tx=(b[0]-a[0])/L,tz=(b[1]-a[1])/L,u=s-cum[i];const x=a[0]+tx*u,z=a[1]+tz*u;const key=w.id+':'+s.toFixed(1);
    const ok=inFocus(x,z)&&!JN.some(j=>Math.hypot(j.p[0]-x,j.p[1]-z)<j.r)&&s>3&&s<LT-3;
    // a parallel OSM carriageway closer than the two half-widths + 0.5 m (dual-carriageway merge, slip road beside the street; from run 7 — runs 4–6 used own half-width + 3 m):
    // the two asphalt strips touch, kerb-to-kerb there spans both, so the section is skipped
    const adj=ok&&allCar.some(o=>{if(o===w||o.tags.area==='yes')return false;if(o.ref===undefined){try{o.ref=refWidth(o)}catch(e){o.ref={}}}const hw=Math.max((w.ref.w||6)/2+3,(w.ref.w||6)/2+((o.ref&&o.ref.w)||6)/2+0.5);for(let k=0;k<o.pts.length-1;k++){const a=o.pts[k],b=o.pts[k+1];if(segDist([x,z],a,b)<hw){const l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;if(Math.abs(((b[0]-a[0])*tx+(b[1]-a[1])*tz)/l)>0.8)return true}}return false});
    if(adj)SKIPADJ[w.name]=(SKIPADJ[w.name]||0)+1;
    if(!ok||adj){flush();continue}stations[key]={w:w.id,name:w.name,s,x,z,nx:-tz,nz:tx,tx,tz};cur.push(key);if(cur.length>=15)flush()}
  flush()}
function mkPiece(w,keys){const S=keys.map(k=>stations[k]);let cx=0,cz=0;for(const s of S){cx+=s.x;cz+=s.z}cx/=S.length;cz/=S.length;let ux=S[S.length-1].x-S[0].x,uz=S[S.length-1].z-S[0].z;let L=Math.hypot(ux,uz);if(L<0.5){ux=S[0].tx;uz=S[0].tz;L=1}ux/=L;uz/=L;
  let hl=0,hw=0;for(const s of S){hl=Math.max(hl,Math.abs((s.x-cx)*ux+(s.z-cz)*uz));hw=Math.max(hw,Math.abs((s.x-cx)*-uz+(s.z-cz)*ux))}const rw=Math.max(w.ref.w||6,7);
  return{w:w.id,cx:+cx.toFixed(2),cz:+cz.toFixed(2),ux,uz,hl:hl+2.5,hw:hw+rw/2+9,ps:PS,st:S.map((s,i)=>[+s.x.toFixed(3),+s.z.toFixed(3),s.nx,s.nz,keys[i]])}}
// OSM crossings and furniture grouped per street
const wayById={};for(const w of REF.ways)wayById[w.id]=w;
const FURN=['bench','basket','recycle','bus','kiosk','fountain','water','lamp','tree','bike_parking','telephone','post_box','vending','signal','stop','giveway','charging','taxi','toilets','artwork','memorial','clock','info','atm','barrier_gate','barrier_bollard','play','subway_entrance','bike_rental','manhole','flagpole','shelter'];
const ALIAS={tree:['tree','street_tree','real_tree','garden_tree'],lamp:['lamp','street_lamp'],bench:['bench','seat'],basket:['basket','bin','waste_basket'],recycle:['recycle','recycling','bin'],bus:['bus','bus_stop'],signal:['signal','traffic_signal','traffic_light'],
  stop:['stop','stop_sign'],giveway:['giveway','give_way'],water:['water','drinking_water','fountain'],bike_parking:['bike_parking','bicycle_parking'],barrier_gate:['gate','barrier'],barrier_bollard:['bollard'],play:['play','playground'],telephone:['telephone','phone'],
  vending:['vending','vending_machine'],artwork:['artwork','statue'],memorial:['memorial','plaque'],info:['info','board'],taxi:['taxi','taxi_stand'],charging:['charging','charging_station'],subway_entrance:['subway_entrance','station_entrance','station'],shelter:['shelter','bus']};
function nearestStreet(x,z,maxd){let best=null,bd=maxd;for(const st of Object.values(streets))for(const w of st.ways){const d=polyDist([x,z],w.pts);if(d<bd){bd=d;best=st.name}}return best}
const crossings=[];for(const c of REF.nodes.crossing||[]){const [x,z,id,t,onw]=c;if(!inFocus(x,z))continue;const cw=(onw||[]).map(i=>wayById[i]).filter(w=>w&&w.hw in CAR);if(!cw.length)continue;const w=cw.find(w=>streets[w.name])||cw[0];
  if(!streets[w.name])continue;const k=w.nodes.indexOf(id);const a=w.pts[Math.max(0,k-1)],b=w.pts[Math.min(w.pts.length-1,k+1)];let ux=b[0]-a[0],uz=b[1]-a[1];const L=Math.hypot(ux,uz)||1;ux/=L;uz/=L;
  const marked=t.crossing==='unmarked'||t['crossing:markings']==='no'?false:(t.crossing||t['crossing:markings']?true:null);crossings.push({id,x,z,ux,uz,street:w.name,tags:t,marked})}
// A2: raw EU-DEM 25 m samples (elev.json, fetched from opentopodata eudem25m) inside the focus, for the runtime terrain check
const DEM=[];try{const E=JSON.parse(fs.readFileSync(path.join(ROOT,'elev.json'),'utf8'));for(let r=0;r<E.nr;r++)for(let c=0;c<E.nc;c++){const hh=E.h[r*E.nc+c];if(hh==null)continue;const lat=E.lat0+r*E.step/E.kz,lon=E.lon0+c*E.step/E.kx;const x=(lon-23.8125)*87716,z=-(lat-38.0727)*110998;if(inFocus(x,z))DEM.push([x,z,hh])}}catch(e){}
const furn=[];for(const k of FURN)for(const f of REF.nodes[k]||[]){const [x,z,id,t]=f;if(!inFocus(x,z))continue;furn.push({k,x,z,id,t,street:nearestStreet(x,z,25)||'(squares, parks, off-street)'})}
console.log('streets',Object.keys(streets).length,'ways',ways.length,'pieces',pieces.length,'stations',Object.keys(stations).length,'junctions',JN.length,'crossings',crossings.length,'furniture',furn.length,'skipped beside parallel carriageways',JSON.stringify(SKIPADJ));
// ---------- browser ----------
if(arg('--doc-from',null)){const r=JSON.parse(fs.readFileSync(arg('--doc-from'),'utf8'));setTimeout(()=>{writeDoc(r);process.exit(0)},0)}else
if(process.env.DRY){const wl={};for(const w of ways)wl[w.name]=(wl[w.name]||0)+1;console.log(JSON.stringify(Object.keys(streets).map(n=>[n,streets[n].latin,streets[n].ways.length,streets[n].ways.map(w=>w.ref.w+'/'+w.ref.conf).join(',')])));process.exit(0)}
(async()=>{const T0=Date.now();const h=await launch({width:900,height:420});let res={};
 try{const s=await h.waitReady();console.log('ready',s.toFixed(1));
  await h.page.evaluate(()=>{try{window.__gk.setTod(12.5)}catch(e){}});await h.page.waitForTimeout(1500);
  // photo matches (normal game render, perspective camera at the photo's viewpoint) before the frame loop is stopped
  const MATCH=JSON.parse(fs.readFileSync(path.join(__dirname,'matches.json'),'utf8'));const matchOut=[];
  if(!argv.includes('--nomatch')){await h.page.setViewportSize({width:960,height:720});await h.page.waitForTimeout(1200);
    await h.page.evaluate(()=>{const cv=window.__gk.renderer.domElement;for(const el of document.body.querySelectorAll('*'))if(el!==cv&&!el.contains(cv)&&el.style)el.style.visibility='hidden';cv.style.visibility='visible'});
    for(const m of MATCH){try{await h.page.evaluate(()=>{const c=window.__gk.camera;c.fov=50;c.updateProjectionMatrix()});await h.view({cam:m.cam,tod:13,wait:1500});
      // the distance pools (props, trees, chunks) follow the camera on a 0.35 s tick that can lag under load: refresh them for this camera before the shot
      await h.page.evaluate(()=>{const c=window.__gk.camera.position;try{if(typeof updatePropLOD==='function')updatePropLOD(c.x,c.z,true);if(typeof updateTreeLOD==='function')updateTreeLOD(c.x,c.z,true);if(typeof updateChunkVis==='function')updateChunkVis(c.x,c.z)}catch(e){}});await h.page.waitForTimeout(2500);
      const f=path.join(OUTDIR,'match_'+m.ref+'_game.png');await h.page.screenshot({path:f,timeout:240000});matchOut.push({ref:m.ref,title:m.title,pos:m.pos,game:f})}catch(e){console.log('match fail',m.ref,e.message.split('\n')[0])}}
    await h.page.setViewportSize({width:900,height:420});await h.page.waitForTimeout(800)}
  if(process.env.EVAL){try{console.log('eval:',JSON.stringify(await h.page.evaluate(process.env.EVAL)))}catch(e){console.log('eval fail',e.message.split('\n')[0])}}
  await h.page.evaluate(()=>{window.requestAnimationFrame=()=>0});await h.page.waitForTimeout(500);
  await h.page.addScriptTag({content:fs.readFileSync(path.join(__dirname,'sv_page.js'),'utf8')});
  const ids=await h.page.evaluate(()=>__SV.ids());fs.writeFileSync(path.join(OUTDIR,'tiles.json'),JSON.stringify(ids));console.log('ground ids',ids.GROUND.map(i=>ids.ID2N[i]).join(','),'paint',ids.PAINT.map(i=>ids.ID2N[i]).join(','));
  const marks=await h.page.evaluate(()=>__SV.marks());const PL=await h.page.evaluate(()=>__SV.placed());const GR=await h.page.evaluate(()=>__SV.roads());
  await h.page.evaluate(()=>__SV.enter());
  const hist=await h.page.evaluate(()=>__SV.hist(80,52,20));fs.writeFileSync(path.join(OUTDIR,'hist_junction.json'),JSON.stringify(hist));
  const meas={};for(let i=0;i<pieces.length;i+=25){const B=pieces.slice(i,i+25);const r=await h.page.evaluate(B=>B.map(P=>__SV.piece(P)),B);for(const a of r)for(const m of a)meas[m[0]]=m;if(i%100===0)console.log('pieces',i,'/',pieces.length,((Date.now()-T0)/1000).toFixed(0)+'s')}
  const xr=await h.page.evaluate(C=>C.map(c=>__SV.paintNear(c.x,c.z,c.ux,c.uz,8)),crossings);crossings.forEach((c,i)=>c.m=xr[i]);
  await h.page.evaluate(()=>__SV.leave());
  // ---------- evaluate per street ----------
  const out=[];const placedBy={};for(const p of PL)(placedBy[p[0]]=placedBy[p[0]]||[]).push(p);
  for(const st of Object.values(streets)){const S=[];for(const k in stations)if(stations[k].name===st.name&&meas[k])S.push([stations[k],meas[k]]);
    const W=st.ways;const refs=[...new Set(W.map(w=>w.ref.w+' m ('+w.ref.src+', '+w.ref.conf+')'))];
    const got=S.filter(a=>a[1][2]!=null);const offs=got.map(a=>Math.abs(a[1][1])),wid=got.map(a=>a[1][2]);
    const wByWay={};for(const a of got)(wByWay[a[0].w]=wByWay[a[0].w]||[]).push(a[1][2]);
    const devs=[];for(const w of W){const m=wByWay[w.id];if(!m||!m.length||!w.ref.w)continue;devs.push({w:w.id,n:m.length,game:q(m,0.5),ref:w.ref.w,src:w.ref.src,conf:w.ref.conf,dev:+(q(m,0.5)-w.ref.w).toFixed(2),mapW:q(S.filter(a=>a[0].w===w.id&&a[1][8]!=null).map(a=>a[1][8]),0.5)})}
    const kL=got.filter(a=>a[1][3]===2).length,kR=got.filter(a=>a[1][4]===2).length;
    const swL=got.map(a=>a[1][5]).filter(v=>v>0.2),swR=got.map(a=>a[1][6]).filter(v=>v>0.2);
    const miss=S.length-got.length;
    const C={name:st.name,latin:st.latin,ways:W.map(w=>w.id),stations:S.length,measured:got.length,missing:miss,
      centre:{med:q(offs,0.5),p90:q(offs,0.9),max:offs.length?Math.max(...offs):null},width:{med:q(wid,0.5),p10:q(wid,0.1),p90:q(wid,0.9),perWay:devs,refs},
      kerb:{left:got.length?kL/got.length:null,right:got.length?kR/got.length:null},sidewalk:{left:q(swL,0.5),right:q(swR,0.5)},lmShare:got.length?q(got.map(a=>a[1][9]),0.5):null};
    // checks
    C.checks=[];const add=(check,game,ref,pass,note)=>C.checks.push({check,game,ref,pass,note:note||''});
    const sk=SKIPADJ[st.name]?SKIPADJ[st.name]+' sections beside a parallel carriageway skipped':'';
    // fewer than MINN measured sections (a way of 10-20 m between two junction zones) is a junction mouth, not a street: reported, not judged (from run 6)
    if(got.length)add('CENTRE','median '+f2(C.centre.med)+' m, p90 '+f2(C.centre.p90)+' m ('+got.length+' sections)','OSM centreline (kif.osm), tol 0.5 m',got.length<MINN?null:C.centre.p90<=TOL,[got.length<MINN?'only '+got.length+' section(s) outside the junction zones: not judged':'',miss?miss+' sections without carriageway found':'',sk].filter(Boolean).join('; '));
    else add('CENTRE','no carriageway measured ('+S.length+' sections)','OSM centreline',S.length?false:null,S.length?'not built / not measurable':'no cross-section outside the junction zones inside the focus (too short to measure)');
    if(devs.length){const jd=devs.filter(d=>d.n>=MINN),few=devs.filter(d=>d.n<MINN),bad=jd.filter(d=>Math.abs(d.dev)>TOL);add('WIDTH',devs.map(d=>d.w+': '+f2(d.game)+(d.n<MINN?' (n='+d.n+')':'')).join('; '),devs.map(d=>f2(d.ref)+' ('+d.conf+')').filter((v,i,a)=>a.indexOf(v)===i).join('; ')+', tol 0.5 m',jd.length?bad.length===0:null,
      bad.map(d=>d.w+' '+(d.dev>0?'+':'')+d.dev+' m'+(d.mapW!=null&&Math.abs(d.mapW-d.game)<0.35?' (= map width '+d.mapW+' m)':'')).concat(few.length?[few.map(d=>d.w).join(', ')+': fewer than '+MINN+' sections (junction mouth), not judged']:[]).join('; '))}
    else add('WIDTH',got.length?'median '+f2(C.width.med):'–','no reference width',null,'no research/OSM width');
    if(got.length){// expectation per side: OSM sidewalk tags of the way win; else research (streets.json sidewalk.widthM > 0 -> both sides); Levidou's first block is a flush shared surface
      const exp=w=>{const t=w.tags,v=t['sidewalk:both']||t.sidewalk;let L=null,R=null;if(v==='both'||v==='separate'||v==='yes'){L=R=true}else if(v==='no'||v==='none'){L=R=false}else if(v==='left'){L=true;R=false}else if(v==='right'){L=false;R=true}
        if(t['sidewalk:left'])L=!/^(no|none)$/.test(t['sidewalk:left']);if(t['sidewalk:right'])R=!/^(no|none)$/.test(t['sidewalk:right']);
        if(L===null||R===null){const sr=stByName[w.name];const res=sr&&sr.sidewalk&&sr.sidewalk.widthM>0;if(L===null)L=res?true:null;if(R===null)R=res?true:null}return[L,R,v||t['sidewalk:left']||t['sidewalk:right']?'OSM':'research']};
      let okN=0,badN=0,unk=0;const why={};for(const a of got){const w=W.find(w=>w.id===a[0].w);const [eL,eR,src]=exp(w);const shared=st.name==='Λεβίδου'&&w.id==='w108224868';
        for(const [e,k] of [[eL,a[1][3]],[eR,a[1][4]]]){if(e===null||shared){unk++;continue}const has=k===2;if(has===e)okN++;else{badN++;why[(e?'missing kerb':'unexpected kerb')+' ('+src+')']=(why[(e?'missing kerb':'unexpected kerb')+' ('+src+')']||0)+1}}}
      const frac=okN/Math.max(1,okN+badN);C.kerb.match=frac;
      add('KERB','kerb present: left '+Math.round(C.kerb.left*100)+'%, right '+Math.round(C.kerb.right*100)+'% of sections; matches expectation in '+Math.round(frac*100)+'% of '+(okN+badN)+' section-sides',
        'raised kerb + sidewalk where OSM sidewalk tags (else research sidewalk width) say so, ≥ 80 %',okN+badN?frac>=0.8:null,Object.entries(why).map(e=>e[0]+': '+e[1]).join('; ')+(unk?(Object.keys(why).length?'; ':'')+unk+' section-sides without expectation'+(st.name==='Λεβίδου'?' (incl. the flush shared-surface block)':''):''))}
    if(got.length){const sr=stByName[st.name];const rs=sr&&sr.sidewalk&&sr.sidewalk.widthM;add('SIDEWALK','left '+f2(C.sidewalk.left)+' m, right '+f2(C.sidewalk.right)+' m (median)',rs?rs+' m (streets.json, '+confKind(sr.confidence)+')':'–',null,'informative')}
    const XS=crossings.filter(c=>c.street===st.name);for(const c of XS){const d=c.m[0];const want=c.marked;const pass=want===false?(d===null||d>1.5||c.m[1]<0.05):(d!=null&&d<=1.0);
      add('CROSSING '+c.id,d==null?'no paint within 8 m':'paint '+f2(d)+' m from node ('+Math.round(c.m[1]*100)+'% within 1 m)',(want===false?'unmarked':'marked')+' ('+(c.tags.crossing||'?')+(c.tags['crossing:markings']?'/'+c.tags['crossing:markings']:'')+'), tol 1 m',pass,want===null?'OSM marking unknown (assumed marked)':'')}
    if(W.some(w=>w.tags.oneway==='yes'||w.tags.oneway==='-1')){if(!marks)add('ONEWAY','ROADMARKS log not available','arrows along OSM direction',null,'needs 20_ground ROADMARKS');else{
      const A=marks.filter(m=>(m.k==='arrow'||m.k==='sign_oneway')&&m.name===st.name),nA=A.filter(m=>m.k==='arrow').length,nS=A.length-nA,nN=marks.filter(m=>m.k==='sign_noentry'&&m.name===st.name).length;let ok=0,bad=0;for(const m of A){let best=null,bd=6;for(const w of W){for(let i=0;i<w.pts.length-1;i++){const d=segDist([m.x,m.z],w.pts[i],w.pts[i+1]);if(d<bd){bd=d;const a=w.pts[i],b=w.pts[i+1];best=[b[0]-a[0],b[1]-a[1],w.tags.oneway==='-1'?-1:1]}}}if(!best)continue;const dot=(Math.sin(m.yaw)*best[0]+Math.cos(m.yaw)*best[1])*best[2];if(dot>0)ok++;else bad++}
      add('ONEWAY',nA+' painted arrows + '+nS+' one-way plates ('+ok+' along the OSM direction, '+bad+' against) + '+nN+' no-entry signs','arrows / one-way plates along the OSM oneway direction',A.length>0&&bad===0,A.length?'':'no arrows or one-way plates')}}
    const FS=furn.filter(f=>f.street===st.name);if(FS.length){let ok=0;const missL=[];for(const f of FS){const ks=ALIAS[f.k]||[f.k];let bd=1e9;for(const k of ks)for(const p of placedBy[k]||[]){const d=Math.hypot(p[1]-f.x,p[2]-f.z);if(d<bd)bd=d}f.d=bd;if(bd<=1.0)ok++;else missL.push(f.k+' '+f.id+(bd<50?' ('+bd.toFixed(1)+' m)':' (not placed)'))}
      add('FURNITURE',ok+'/'+FS.length+' within 1 m','every OSM furniture node of the street',ok===FS.length,missL.slice(0,8).join('; ')+(missL.length>8?' …':''))}
    out.push(C)}
  // A2 terrain: runtime terr() + MAP.base vs the raw DEM samples
  if(DEM.length){const e=await h.page.evaluate(D=>{const M=window.__gk.MAP();return D.map(d=>terr(d[0],d[1])+M.base-d[2])},DEM);const a=e.map(Math.abs);
    out.push({name:'(terrain)',latin:'Terrain (A2)',checks:[{check:'TERRAIN',game:'runtime terr() vs '+a.length+' EU-DEM samples in the focus: median '+f2(q(a,0.5))+' m, p90 '+f2(q(a,0.9))+' m, max '+f2(Math.max(...a))+' m',ref:'EU-DEM 25 m (elev.json), tol 0.5 m',pass:Math.max(...a)<=0.5,note:'the DEM itself is ±2–4 m vs reality (MAP_DATA.md); kerbs/steps are modelled on top'}]})}
  // off-street furniture as one group
  {const FS=furn.filter(f=>f.street==='(squares, parks, off-street)');if(FS.length){let ok=0;const missL=[];for(const f of FS){const ks=ALIAS[f.k]||[f.k];let bd=1e9;for(const k of ks)for(const p of placedBy[k]||[]){const d=Math.hypot(p[1]-f.x,p[2]-f.z);if(d<bd)bd=d}f.d=bd;if(bd<=1.0)ok++;else missL.push(f.k+' '+f.id+(bd<50?' ('+bd.toFixed(1)+' m)':' (not placed)'))}
    out.push({name:'(squares, parks, off-street)',latin:'Furniture off the streets',checks:[{check:'FURNITURE',game:ok+'/'+FS.length+' within 1 m',ref:'every OSM furniture node in the focus not within 25 m of a named street',pass:ok===FS.length,note:missL.slice(0,10).join('; ')}]})}}
  // ---------- overview images ----------
  for(const C of out){const st=streets[C.name];if(!st)continue;let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;for(const w of st.ways)for(const p of w.pts){if(!inFocus(p[0],p[1]))continue;x0=Math.min(x0,p[0]);z0=Math.min(z0,p[1]);x1=Math.max(x1,p[0]);z1=Math.max(z1,p[1])}
    if(x0>x1)continue;x0-=16;z0-=16;x1+=16;z1+=16;const ps=Math.max(0.1,Math.max(x1-x0,z1-z0)/1500);const draw=[];
    for(const w of st.ways){draw.push({t:'line',p:w.pts,c:'rgba(255,40,40,0.95)',w:2});if(w.ref.w){for(const sd of[-1,1]){const off=[];for(let i=0;i<w.pts.length;i++){const a=w.pts[Math.max(0,i-1)],b=w.pts[Math.min(w.pts.length-1,i+1)];const L=Math.hypot(b[0]-a[0],b[1]-a[1])||1;off.push([w.pts[i][0]-(b[1]-a[1])/L*sd*w.ref.w/2,w.pts[i][1]+(b[0]-a[0])/L*sd*w.ref.w/2])}draw.push({t:'line',p:off,c:'rgba(255,220,0,0.9)',w:1,dash:[6,4]})}}}
    for(const k in stations){const s=stations[k];if(s.name!==C.name)continue;const m=meas[k];if(!m||m[2]==null){draw.push({t:'x',p:[s.x,s.z],c:'#ff00ff',r:3,w:1.5});continue}const w=st.ways.find(w=>w.id===s.w);const good=Math.abs(m[1])<=TOL&&(!w.ref.w||Math.abs(m[2]-w.ref.w)<=TOL);
      const eL=m[1]-m[2]/2,eR=m[1]+m[2]/2;for(const e of[eL,eR])draw.push({t:'dot',p:[s.x+s.nx*e,s.z+s.nz*e],c:good?'#00e676':'#ff9100',f:good?'#00e676':'#ff9100',r:ps<0.3?2.2:1.6})}
    for(const c of crossings.filter(c=>c.street===C.name)){const ok=c.marked===false?(c.m[0]===null||c.m[0]>1.5):(c.m[0]!=null&&c.m[0]<=1);draw.push({t:'ring',p:[c.x,c.z],m:1.0,c:ok?'#00e5ff':'#ff1744',w:2})}
    for(const f of furn.filter(f=>f.street===C.name))draw.push({t:f.d<=1?'box':'x',p:[f.x,f.z],c:f.d<=1?'#2979ff':'#ff1744',r:4,w:1.5});
    const fails=C.checks.filter(c=>c.pass===false).length;draw.push({t:'text',px:1,p:[8,20],s:C.latin+' ('+C.name+') — run '+runN+' — '+C.checks.filter(c=>c.pass).length+' pass / '+fails+' fail',size:16,c:'#fff',f:'#fff'});
    draw.push({t:'text',px:1,p:[8,40],s:'red: OSM centreline · yellow dashed: reference kerb lines · dots: measured kerb edges (green ok / orange off) · rings: OSM crossings · squares/x: OSM furniture placed/missing',size:12,c:'#fff',f:'#fff'});
    const r=await h.page.evaluate(o=>__SV.overview(o),{x0,z0,x1,z1,ps,draw});const fn=(C.latin||C.name).replace(/[^A-Za-z0-9]+/g,'_')+'.jpg';fs.writeFileSync(path.join(IMGDIR,fn),Buffer.from(r.data,'base64'));C.img='docs/img/streets_verify/run'+runN+'/'+fn;C.imgPs=ps}
  res={matches:matchOut,run:runN,label:LABEL,game:path.relative(ROOT,GAME),date:new Date().toISOString(),errors:[...new Set(h.errors)].slice(0,20),streets:out,crossings,furniture:furn.map(f=>({k:f.k,id:f.id,x:f.x,z:f.z,street:f.street,d:f.d})),marks:marks?marks.length:null,secs:(Date.now()-T0)/1000};
  fs.writeFileSync(path.join(OUTDIR,'results.json'),JSON.stringify(res,null,1));fs.writeFileSync(path.join(OUTDIR,'stations.json'),JSON.stringify({stations,meas}));
  console.log('done',res.secs.toFixed(0)+'s',h.errors.length?'ERRORS:\n'+res.errors.join('\n'):'no errors');
 }catch(e){console.log('FAILED',e.stack||e.message);console.log([...new Set(h.errors)].slice(0,20).join('\n'))}finally{await h.close()}
 if(res.matches&&res.matches.length){for(const m of res.matches){if(!fs.existsSync(path.join(ROOT,'ref',m.ref+'.jpg')))continue;const out=path.join(IMGDIR,'match_'+m.ref+'.jpg');const r=require('child_process').spawnSync('python3',[path.join(__dirname,'compose.py'),path.join(ROOT,'ref',m.ref+'.jpg'),m.game,out,m.ref+' (Wikimedia Commons, see ref/list.json)','game run '+runN+': '+m.title+' — '+m.pos]);if(r.status===0)m.img='docs/img/streets_verify/run'+runN+'/match_'+m.ref+'.jpg';else console.log('compose fail',String(r.stderr).slice(0,300))}
   fs.writeFileSync(path.join(OUTDIR,'results.json'),JSON.stringify(res,null,1))}
 if(res.streets&&!NODOC)writeDoc(res)})();
// ---------- docs/STREETS_VERIFY.md ----------
function writeDoc(res){let head='';if(!fs.existsSync(DOC))head=fs.readFileSync(path.join(__dirname,'VERIFY_HEADER.md'),'utf8');
  let n=0;try{const t=fs.readFileSync(DOC,'utf8');const m=[...t.matchAll(/^\| (\d+) \|/gm)];if(m.length)n=+m[m.length-1][1]}catch(e){}
  const rows=[];let P=0,F=0,I=0;for(const C of res.streets)for(const c of C.checks){n++;const r=c.pass===true?'PASS':c.pass===false?'FAIL':'info';if(c.pass===true)P++;else if(c.pass===false)F++;else I++;
    rows.push('| '+n+' | '+(C.latin||C.name)+' | '+c.check+' | '+String(c.game).replace(/\|/g,'/')+' | '+String(c.ref).replace(/\|/g,'/')+' | **'+r+'** | '+String(c.note||'').replace(/\|/g,'/')+' | '+(C.img?'['+path.basename(C.img)+']('+C.img.replace(/^docs\//,'')+')':'')+' |')}
  const s=[head,'','## Run '+res.run+' — '+res.date.slice(0,16).replace('T',' ')+' UTC'+(res.label?' — '+res.label:''),'',
    'Game: `'+res.game+'` · '+res.streets.length+' street groups · '+(P+F+I)+' logged passes: **'+P+' PASS, '+F+' FAIL**, '+I+' informative · console errors: '+(res.errors.length?res.errors.length:'none')+' · '+res.secs.toFixed(0)+' s · images: `docs/img/streets_verify/run'+res.run+'/`','',
    '| # | street | check | game (measured) | reference | result | note | overlay |','|---|---|---|---|---|---|---|---|',...rows,'',...((res.matches||[]).filter(m=>m.img).length?['Photo matches (real photo | game from the same viewpoint, eye height 1.6 m):','',...res.matches.filter(m=>m.img).map(m=>'- '+m.ref+' '+m.title+': ['+path.basename(m.img)+']('+m.img.replace(/^docs\//,'')+')'),'']:[])].join('\n');
  fs.appendFileSync(DOC,s);console.log('doc: +'+rows.length+' passes ('+P+' pass, '+F+' fail)')}
