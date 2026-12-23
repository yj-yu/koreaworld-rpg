// Run against the local Vite server. Only the first position of each
// itinerary uses teleport. All remaining motion goes through updateWalk.
import {surveyYaw} from '../public/palaces/stops.js';
import {chromium} from 'playwright';
import {routes,gardens,tours,sideTours} from '../src/palace-sites.js';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';

const out = process.argv[3] || 'build/palace-walks';
mkdirSync(out,{recursive:true});
const automatic=process.env.PALACE_GUIDE==='auto';
const guided=automatic||process.env.PALACE_GUIDE==='1';
const errors=[], report={};
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--force_high_performance_gpu']});
try {
  const p=await browser.newPage({viewport:{width:1000,height:620}});
  p.setDefaultTimeout(180000);
  p.on('pageerror',e=>errors.push(e.message));
  p.on('console',m=>{if(m.text().includes('Shader Error'))errors.push(m.text());});
  const site=process.argv[2] || 'http://127.0.0.1:5173/';
  await p.route('https://**/*',r=>new URL(r.request().url()).origin===new URL(site).origin?r.continue():r.abort());
  await p.goto(new URL('?lat=37.57576&lon=126.976818&lang=ko&season=summer&label=palace',site).href,{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.__game&&document.querySelector('#start')?.style.display==='block');
  await p.evaluate(a=>__game.renderer.setPixelRatio(a ? .23 : .45),automatic);
  await p.locator('#start').click();
  await p.waitForFunction(()=>__game.worldFrames>=3&&getComputedStyle(document.getElementById('loading')).display==='none');
  await p.evaluate(()=>[...document.querySelectorAll('button')].find(e=>e.textContent.trim()==='건너뛰기'&&e.offsetWidth)?.click());
  p.on('console',m=>{if(/Survey|Palace details|Error/.test(m.text()))console.log('log',m.text().slice(0,160))});
  p.on('pageerror',e=>console.log('err',e.message));
  const {survey}=await import('../public/palaces/survey.js');
  for(const s of survey.sort((a,b)=>Number(b.h>0)-Number(a.h>0))){
    const code=s.id.slice(-4),id='survey-'+s.id,path=routes[id];
    if(process.argv.length>4&&!process.argv.slice(4).includes(code))continue;
    try{
      console.log('start',code);
      await p.evaluate(async ([path,yaw])=>{
        const g=__game;g.renderer.setPixelRatio(.24);
        await g.teleport(...path[0]);await g.ensureLandmarks();
        g.st.camYaw=yaw;g.st.camPitch=.05;g.tick(6,.08);
      },[path,s.yaw]);
      await p.waitForFunction(id=>__game.scene.getObjectByName(id)?.visible&&document.querySelector('#palace-guide'),id,{timeout:100000});
      const act=async phase=>p.evaluate(([s,id,path,phase])=>{
        const g=__game,st=g.st,P=st.pos,ui=document.querySelector('#palace-guide'),hall=()=>document.querySelector('#royal-hall');
        const walk=([x,z])=>{
          let d=Infinity,stall=0,n=0,travel=0,step=0;
          g.keys.add('KeyW');
          try{while(d>.26&&n++<250&&stall<8){
            const {x:u,y:h,z:v}=P;st.camYaw=Math.atan2(u-x,v-z);g.tick(1,.06);
            const r=Math.hypot(P.x-x,P.z-z);
            stall=r>d-.008?stall+1:0;d=r;step=Math.max(step,Math.abs(P.y-h));travel+=Math.hypot(P.x-u,P.z-v);
          }}finally{g.keys.clear()}
          return [d,travel,step].map(x=>+x.toFixed(2));
        };
        const to=v=>[s.x+Math.sin(s.yaw)*v*s.scale,s.z+Math.cos(s.yaw)*v*s.scale];
        const view=()=>hall()&&!hall().hidden?[hall().dataset.id,hall().dataset.view]:[];
        if(phase===0){
          g.tick(10,.08);
          const mesh=g.scene.getObjectByName(id);let count=0,bad=0;
          mesh.children[0].traverse(o=>{if(o.isMesh){count++;const map=o.material.map;if(!(map?.source?.card||map?.image)?.width)bad++}});
          const site=ui.dataset.site,begin=Math.hypot(P.x-path[0][0],P.z-path[0][1]);
          if(!ui.hidden&&site===id){ui.querySelector('.invite').click();ui.querySelector('.auto').click();}
          let n=0;while(ui.dataset.walking==='true'&&n++<120)g.tick(1,.08);
          let d=Math.hypot(P.x-path[1][0],P.z-path[1][1]);
          const tour=ui.dataset.arrived==='true'&&ui.dataset.stop==='1'&&site===id&&d<.55;
          if(ui.hasAttribute('data-open'))ui.querySelector('.quit').click();
          const manual=d>.55?walk(path[1]):null;
          st.camYaw=s.viewYaw;st.camPitch=-.05;
          return {count,bad,site,tour,begin:+begin.toFixed(1),d:+d.toFixed(2),manual,mode:st.mode};
        }
        if(phase===1){
          const approach=walk(to((s.outer||s.door)+1.45/s.scale));g.tick(2,.06);
          const before=view();
          if(!s.open&&before[0]===id)hall().querySelector('button').click();
          g.tick(14,.06);
          const enter=walk(to(s.door-Math.min(1.25/s.scale,(s.door-s.back)*.48)));
          st.camYaw=s.yaw;st.camPitch=-.1;
          return {approach,before,enter,inside:view()};
        }
        const leave=walk(path[1]);return {leave,after:view()};
      },[{...s,viewYaw:surveyYaw[id]},id,path,phase]);
      const capture=async key=>{
        const f=await p.evaluate(()=>{__game.renderer.setPixelRatio(.88);return __game.worldFrames});
        await p.waitForFunction(f=>__game.worldFrames>=f+2,f);
        await p.waitForTimeout(650);
        await p.screenshot({path:join(out,code+'-'+key+'.jpg'),quality:90,timeout:18000});
        await p.evaluate(()=>__game.renderer.setPixelRatio(.24));
      };
      const r=report[code]=await act(0);
      if(process.env.CAPTURE==='all'||process.env.CAPTURE!=='none'&&['5248','4841','4545','4643','4552'].includes(code))await capture('front');
      if(s.h){
        Object.assign(r,await act(1));
        if(process.env.CAPTURE==='all'||process.env.CAPTURE!=='none'&&['5248','4841','4545','4552'].includes(code))await capture('inside');
        Object.assign(r,await act(2));
      }
      console.log(code,JSON.stringify(r));
    }catch(e){console.log('FAIL',code,e.message.slice(0,180));report[code]={error:e.message}}
    writeFileSync(join(out,'walk.json'),JSON.stringify(report,null,2));
  }
  for(const [code,r] of Object.entries(report)){
    if(r.error||!r.count||r.bad||!r.tour||r.mode!=='walk')errors.push(code+' walk or load');
    if(r.enter&&(r.enter[0]>.5||r.inside[1]!=='inside'||!r.inside[0].endsWith(code)||r.leave[0]>.5||r.after[1]==='inside'))errors.push(code+' entry or exit');
  }
}finally{await browser.close()}
if(errors.length)throw Error(errors.join('\n'));
