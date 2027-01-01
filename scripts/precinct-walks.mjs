// node scripts/precinct-walks.mjs http://127.0.0.1:5173/ [output] [jongmyo|munmyo]
// Each walk starts outside the front gate on a fresh page. The only movement
// input after spawn is W with the camera pointed down the next leg.
import {SEOUL_ORIGIN} from '../src/districts.js';
import {paths} from './lib/precinct-paths.mjs';
import {chromium} from 'playwright';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';

const out = process.argv[3] || 'build/precinct-walks';
mkdirSync(out,{recursive:true});
const errors=[], report={};
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--force_high_performance_gpu']});
try {
  for(const [id,points] of Object.entries(paths)){
    if(process.argv[4]&&process.argv[4]!==id)continue;
    const [sx,sz]=points[0],lat=SEOUL_ORIGIN.lat-sz/SEOUL_ORIGIN.kz,lon=SEOUL_ORIGIN.lon+sx/SEOUL_ORIGIN.kx;
    const p=await browser.newPage({viewport:{width:1000,height:620}});
    p.setDefaultTimeout(300000);
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.text().includes('Shader Error'))errors.push(m.text());});
    const site=process.argv[2] || 'http://127.0.0.1:5173/';
    await p.route('https://**/*',r=>new URL(r.request().url()).origin===new URL(site).origin?r.continue():r.abort());
    await p.goto(new URL('?lat='+lat+'&lon='+lon+'&lang=ko&season=summer&label=palace',site).href,{waitUntil:'domcontentloaded'});
    await p.waitForFunction(()=>window.__game&&document.querySelector('#start')?.style.display==='block');
    await p.evaluate(()=>__game.renderer.setPixelRatio(.25));
    await p.locator('#start').click();
    await p.waitForFunction(()=>__game.worldFrames>=3&&getComputedStyle(document.getElementById('loading')).display==='none');
    await p.evaluate(()=>[...document.querySelectorAll('button')].find(e=>e.textContent.trim()==='건너뛰기'&&e.offsetWidth)?.click());
    await p.evaluate(async()=>{
      const g=__game;
      await g.ensureLandmarks();
      await g.settleScene(3000);
      window.initialSpawn=g.st.tpFrom;
    });
    report[id]=[];
    for(const [i,[x,z,code]] of points.entries()){
      const res=await p.evaluate(([x,z])=>{
        const g=__game,P=g.st.pos,st=g.st;
        let d=Math.hypot(x-P.x,z-P.z),n=0,stall=0,travel=0,step=0,stride=0;
        g.keys.add('KeyW');
        try{while(d>.16&&n++<1000&&stall<22){
          const {x:u,y:h,z:v}=P;st.camYaw=Math.atan2(u-x,v-z);g.tick(1,.055);
          let r=Math.hypot(x-P.x,z-P.z);stall=r>d-.004?stall+1:0;d=r;
          stride=Math.max(stride,Math.hypot(u-P.x,v-P.z));
          step=Math.max(step,Math.abs(h-P.y));travel+=Math.hypot(u-P.x,v-P.z);
        }}finally{g.keys.clear()}
        return {x:P.x,y:P.y,z:P.z,d,step,stride,travel,mode:st.mode,
          spawn:st.tpFrom===window.initialSpawn&&st.tpFrom?.[3]==='spawn'};
      },[x,z]);
      report[id].push({i,code,...res});
      console.log(id,i,JSON.stringify(res,(k,v)=>typeof v==='number'?+v.toFixed(3):v));
      const failed=!res.spawn||res.d>.45||res.stride>.5||res.step>.5||res.mode!=='walk';
      if(code!==undefined||failed){
        if(code>0&&!failed)await p.waitForFunction(n=>__game.scene.getObjectByName('survey-151145'+n)?.visible,code,{timeout:60000});
        await p.evaluate(()=>[...document.querySelectorAll('button')].find(e=>e.textContent.trim()==='건너뛰기'&&e.offsetWidth)?.click());
        const f=await p.evaluate(code=>{
          const g=__game,P=g.st.pos,q=code>0?g.scene.getObjectByName('survey-151145'+code)?.position:code===0?{x:1410,z:-932}:null;
          if(q)g.st.camYaw=Math.atan2(P.x-q.x,P.z-q.z);
          g.st.camPitch=-.07;g.renderer.setPixelRatio(.85);return g.worldFrames
        },code);
        await p.waitForFunction(f=>__game.worldFrames>=f+4,f);
        await p.screenshot({path:join(out,id+'-'+i+'.jpg')});
        await p.evaluate(()=>__game.renderer.setPixelRatio(.25));
      }
      if(failed)throw new Error(id+' failed at waypoint '+i);
    }
    await p.close();
  }
  if(!Object.keys(report).length)throw new Error('Unknown precinct');
  if(errors.length)throw new Error(errors.join('\n'));
} finally {
  writeFileSync(join(out,'report.json'),JSON.stringify(report,null,2));
  await browser.close();
}
