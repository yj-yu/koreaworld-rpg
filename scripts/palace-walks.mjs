// Run against the local Vite server. Only the first position of each
// itinerary uses teleport. All remaining motion goes through updateWalk.
import {chromium} from 'playwright';
import {routes,gardens,tours,sideTours} from '../src/palace-sites.js';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';

const out = process.argv[3] || 'build/palace-walks';
mkdirSync(out,{recursive:true});
const automatic=process.env.PALACE_GUIDE==='auto';
const guided=automatic||process.env.PALACE_GUIDE==='1';
// Explicit walking check from Honghwamun along both ends of the south
// gallery and back to Myeongjeongjeon, without teleporting within the court.
const galleryWalk='changgyeong-south';
if(!guided&&process.argv.slice(4).includes(galleryWalk)){
  const court=routes.changgyeonggung, approach=routes['survey-15114526'];
  routes[galleryWalk]=[...court.slice(0,4),[1537,-1364],...approach,
    [1557,-1335],approach[1],[1521,-1333],approach[0],[1537,-1364],...court.slice(4)];
}
const errors=[], report={};
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--use-angle=swiftshader']});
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
  // Additional entrance views run separately from the route start.
  if(process.env.PALACE_COUNTERS==='1'){
    const offices=JSON.parse((await import('node:fs')).readFileSync(new URL('../src/palace-entrances.json',import.meta.url),'utf8'));
    for(const id of ['gyeongbokgung','changdeokgung','gyeonghuigung']){
      const [x0,z0]=routes[id][0];
      const {office:[x,z,a,,d]}=offices[id];
      const f=d/2+(id==='changdeokgung'?3.4:id==='gyeonghuigung'?3.8:5.8);
      const offset=id==='changdeokgung'?-5:0;
      const q=[x0+x+Math.sin(a)*f+Math.cos(a)*offset,z0+z+Math.cos(a)*f-Math.sin(a)*offset];
      await p.evaluate(async ([q,a,id])=>{
        const g=__game;
        await g.teleport(...q);await g.ensureLandmarks();await g.settleScene(4000);
        g.st.camYaw=a;g.st.camPitch=.08;g.tick(12,.08);
        if(!g.scene.getObjectByName('palace-entry-'+id)?.visible)throw Error('missing frontage '+id);
        [...document.querySelectorAll('#ui-coach button')].find(b=>b.textContent.trim()==='건너뛰기')?.click();
        g.renderer.setPixelRatio(.83);
      },[q,a,id]);
      const t=await p.evaluate(()=>__game.worldFrames);
      await p.waitForFunction(t=>__game.worldFrames>t,t);
      await p.screenshot({path:join(out,id+'-office.jpg'),quality:92});
      await p.evaluate(()=>__game.renderer.setPixelRatio(.23));
    }
  }
  for(const [id,points] of Object.entries(routes).sort(([a],[b])=>Number(a in sideTours)-Number(b in sideTours))){
    if(!automatic && id in gardens && process.argv.length<=4)continue;
    if(process.argv.length>4&&!process.argv.slice(4).includes(id))continue;
    report[id]=[];
    const capture=async label=>{
      const frame=await p.evaluate(automatic=>{
        const g=__game;
        g.renderer.setPixelRatio(.86);
        if(!automatic)g.st.camPitch=.02;
        g.tick(2);
        return g.worldFrames;
      },automatic);
      await p.waitForFunction(f=>__game.worldFrames>f,frame);
      await p.screenshot({path:join(out,id+'-'+label+'.jpg'),quality:91});
      await p.evaluate(a=>__game.renderer.setPixelRatio(a ? .23 : .45),automatic);
    };
    const offset=await p.evaluate(async ([[x,z],[u,v]])=>{
      const g=__game;
      await g.teleport(x,z);
      await g.ensureLandmarks();
      await g.settleScene(5000);
      g.st.camYaw=Math.atan2(x-u,z-v);
      return Math.hypot(x-g.st.pos.x,z-g.st.pos.z);
    },points);
    console.log(id,'spawn offset',offset);
    if(offset>2)errors.push(id+' spawn offset '+offset);
    if(id.startsWith('survey-'))await p.waitForFunction(id=>__game.scene.getObjectByName(id)?.visible,id);
    const tour=guided && (tours[id] || sideTours[id]);
    if(automatic){
      const result=await p.evaluate(([id,points,stops])=>{
        const g=__game,st=g.st,P=st.pos,ui=document.querySelector('#palace-guide');
        g.tick(12,.08);
        if(!ui||ui.hidden||ui.dataset.site!==id)return {error:'no invitation '+ui?.dataset.site};
        const press=selector=>ui.querySelector(selector).click();
        press('.invite');
        const visits=[];
        for(let j=0;j<stops.length;j++){
          const [x,z]=points[stops[j][0]];
          let steps=0,travel=0,maxStep=0;
          if(j){
            press('.auto');
            while(ui.dataset.walking==='true'&&steps<2500){
              const {x:u,y:h,z:v}=P;
              g.tick(1,.1);steps++;
              travel+=Math.hypot(P.x-u,P.z-v);maxStep=Math.max(maxStep,Math.abs(h-P.y));
            }
          }
          const d=Math.hypot(P.x-x,P.z-z);
          const info={steps,travel,maxStep,d,x:P.x,y:P.y,z:P.z,mode:st.mode,title:ui.querySelector('.line strong').textContent};
          visits.push(info);
          if(ui.hidden||+ui.dataset.stop!==j||ui.dataset.arrived!=='true'||d>.51||st.mode!=='walk')
            return {visits,error:'missed stop '+j,ui:{...ui.dataset}};
        }
        return {visits};
      },[id,points,tour[2]]);
      report[id]=result.visits;
      console.log(id,JSON.stringify(result));
      if(result.error)errors.push(id+' '+result.error);
      if(result.error||tours[id]&&process.env.PALACE_FAST!=='1')await capture(result.error?'blocked':'complete');
      await p.evaluate(()=>{
        const el=document.querySelector('#palace-guide');
        if(el&&!el.hidden)el.querySelector('.quit').click();
      });
      writeFileSync(join(out,'walks.json'),JSON.stringify({report,errors},null,2));
      continue;
    }
    if(tour){
      await p.waitForFunction(id=>document.querySelector('#palace-guide:not([hidden])')?.dataset.site===id,id,{timeout:65000});
      await capture('invite');
      await p.locator('#palace-guide .invite').click({timeout:60000});
      await capture('intro');
      await p.locator('#palace-guide .go').click({timeout:60000});
    }else if(id==='gyeonghuigung')await capture('entry');
    const front=id==='gyeonghuigung'?9:points.length-1;
    for(let i=1;i<points.length;i++){
      const result=await p.evaluate(([x,z])=>{
        const g=__game,s=g.st,P=s.pos;
        const distance=()=>Math.hypot(x-P.x,z-P.z);
        let steps=0,stuck=0,d=distance(),travel=0,maxStep=0;
        g.keys.add('KeyW');
        g.keys.add('ShiftLeft');
        try{
          while(d>.48&&steps<1400&&stuck<12){
            const {x:u,y:h,z:v}=P;
            s.camYaw=Math.atan2(u-x,v-z);
            g.tick(1,.05);
            steps++;
            travel+=Math.hypot(P.x-u,P.z-v);
            maxStep=Math.max(maxStep,Math.abs(h-P.y));
            const next=distance();
            stuck=next>d-.012?stuck+1:0;
            d=next;
          }
        }finally{g.keys.clear();}
        return {steps,travel,maxStep,d,x:P.x,y:P.y,z:P.z,mode:s.mode};
      },points[i]);
      console.log(id,i,JSON.stringify(result));
      report[id].push(result);
      if(!(result.d<=.5&&Number.isFinite(result.y)&&result.mode==='walk')){
        errors.push(id+' failed at '+i);
        await capture('blocked');
        break;
      }
      if(id===galleryWalk&&i===4){
        await p.waitForFunction(()=>__game.scene.getObjectByName('survey-15114526')?.visible);
        await p.evaluate(()=>{__game.st.camYaw=Math.PI;});
        await capture('from-court');
      }
      if(id===galleryWalk&&[5,7,9].includes(i))await capture('gallery-'+i);
      if(tour){
        const stop=tour[2].findIndex(s=>s[0]===i);
        const ui=await p.evaluate(()=>({...document.querySelector('#palace-guide').dataset}));
        console.log('guide',id,i,ui);
        if(stop>=0 && (+ui.stop!==stop||ui.arrived!=='true'))errors.push(id+' guide missed '+i);
        if(i===1)await capture('direction');
        if(i===points.length-1 && ui.arrived==='true'){
          await capture('complete');
          await p.locator('#palace-guide .go').click({timeout:60000});
        }
        continue;
      }
      if(id==='gyeonghuigung'&&i===5)await capture('inner');
      if(id in gardens){
        if(i===front)await capture('path');
        continue;
      }
      if(i===front-1)await capture('court');
      if(i===front)await capture('hall');
      if(i>front&&i===points.length-1)await capture('rear');
    }
    writeFileSync(join(out,'walks.json'),JSON.stringify({report,errors},null,2));
  }
} finally {await browser.close();}
if(errors.length)throw new Error(errors.join('\n'));
