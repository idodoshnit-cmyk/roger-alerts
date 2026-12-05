const {launch}=require('./harness');
(async()=>{const h=await launch({width:900,height:420});try{await h.waitReady();
const r=await h.page.evaluate(()=>new Promise(res=>{const t=[];let n=0;const f=()=>{t.push(performance.now());if(++n<6)requestAnimationFrame(f);else res(t.map((v,i)=>i?Math.round(v-t[i-1]):0))};requestAnimationFrame(f)}));console.log('rAF gaps ms',JSON.stringify(r));
const t0=Date.now();await h.page.click('#play',{timeout:120000});console.log('click took',Date.now()-t0,'ms');
}catch(e){console.log('ERR',e.message.slice(0,200))}finally{await h.close()}})();
