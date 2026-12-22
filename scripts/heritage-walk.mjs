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
const errors=[], report={};
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--force_high_performance_gpu']});
try {
  const p=await browser.newPage({viewport:{width:1000,height:620}});
  p.setDefaultTimeout(180000);
  p.on('response',r=>{if(r.url().includes('models/khs/'))console.log('asset',r.status(),r.url())});
  p.on('console',m=>{if(/KHS|Error|WebGL: INVALID/.test(m.text()))console.log(m.text().slice(0,170))});
  p.on('pageerror',e=>{console.log('pageerror',e.message);errors.push(e.message)});
  p.on('console',m=>{if(m.text().includes('Shader Error'))errors.push(m.text());});
  const site=process.argv[2] || 'http://127.0.0.1:5173/';
  await p.route('https://**/*',r=>new URL(r.request().url()).origin===new URL(site).origin?r.continue():r.abort());
  await p.goto(new URL('?lat=37.57576&lon=126.976818&lang=ko&season=summer&label=palace',site).href,{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.__game&&document.querySelector('#start')?.style.display==='block');
  await p.evaluate(a=>__game.renderer.setPixelRatio(.24),automatic);
  if(process.env.CLEAN)await p.evaluate(()=>__game.cleanShot=true);
  await p.locator('#start').click();await p.evaluate(()=>__game.st.fpsCap=20);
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
      await p.screenshot({path:join(out,id+'-office.jpg'),quality:95});
      await p.evaluate(()=>__game.renderer.setPixelRatio(.23));
    }
  }
  for(const [id,points] of Object.entries(routes).sort(([a],[b])=>Number(a in sideTours)-Number(b in sideTours))){
    if(!automatic && id in gardens && process.argv.length<=4)continue;
    if(process.argv.length>4&&!process.argv.slice(4).includes(id))continue;
    report[id]=[];
    console.log('start',id);
    const capture=async label=>{
      await p.evaluate(()=>__game.settleScene(1800));
      const nearby={
        'gyeongbokgung-complete':['geunjeongmun','geunjeongjeon'],
        'changdeokgung-complete':['injeongjeon'],
        'gyeongbokgung-step2':['heungnyemun'],'deoksugung-entry':['daehanmun','fence','deoksu-bridge'],
        'deoksugung-court':['junghwajeon','junghwamun'],'changdeokgung-step3':['changdeok-bridge'],
        'changdeokgung-step5':['injeongmun'],'changgyeonggung-step1':['okcheongyo'],'changgyeonggung-court':['myeongjeongjeon']
      }[id+'-'+label]||[];
      for(const name of nearby)await p.waitForFunction(name=>__game.scene.getObjectByName('khs-'+name),name,{timeout:100000});
      const target=({gyeongbokgung:'gwanghwamun',changdeokgung:'donhwamun',changgyeonggung:'honghwamun',deoksugung:'daehanmun',seokjojeon:'seokjojeon',gyeonghoeru:'gyeonghoeru'})[id];
      if(target&&label==='entry')await p.waitForFunction(name=>__game.scene.getObjectByName('khs-'+name),target,{timeout:55000}).catch(()=>console.log('pending',target));
      console.log('capture',id,label,await p.evaluate(()=>{const a=[];__game.scene?.traverseVisible(o=>{if(o.name.startsWith('khs-'))a.push(o.name)});return [...new Set(a)]}));
      const materials=await p.evaluate(()=>{
        const names={};
        __game.scene.traverseVisible(o=>{
          if(!o.name.startsWith('khs-'))return;
          const seen=new Set();let normal=0,orm=0,ao=0;
          o.traverse(m=>{
            if(!m.isMesh||!m.geometry.attributes.color||seen.has(m.material))return;
            seen.add(m.material);
            if(m.material.normalMap)normal++;
            if(m.material.roughnessMap)orm++;
            if(m.material.aoMap)ao++;
          });
          if(seen.size)names[o.name]=[seen.size,normal,orm,ao];
        });return names;
      });console.log('maps',JSON.stringify(materials));
      const frame=await p.evaluate(([label,points])=>{
        const g=__game;
        if(g.cleanShot)g.renderer.domElement.style.cssText+=';position:fixed;inset:0;z-index:2147483646;pointer-events:none';
        g.renderer.setPixelRatio(1);
        if(label==='entry')g.st.camYaw=Math.atan2(points[0][0]-points[1][0],points[0][1]-points[1][1]);
        g.st.camPitch=label==='entry'?-.28:-.10;
        for(let n=0;n<4;n++)[...document.querySelectorAll('button')].find(e=>e.textContent.trim()==='건너뛰기'&&e.offsetWidth)?.click();
        g.tick(2);
        return g.worldFrames;
      },[label,points]);
      await p.waitForFunction(f=>__game.worldFrames>f,frame);
      await p.screenshot({path:join(out,id+'-'+label+'.jpg'),quality:95});
      await p.evaluate(a=>__game.renderer.setPixelRatio(.24),automatic);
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
    const tour=guided && (tours[id] || sideTours[id]);
    if(automatic){
      if(id==='seokjojeon'){
        await p.waitForFunction(()=>__game.scene.getObjectByName('grounds-seokjojeon')!==undefined,null,{timeout:120000});
        await p.evaluate(()=>__game.zeroHitch.whenWhole(5000));
      }
      const result=await p.evaluate(async ([id,points,stops])=>{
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
            // Allow streamed meshes to finish before simulating a long leg in one event.
            const required=({gyeongbokgung:[[],['gwanghwamun','heungnyemun'],['geunjeongmun','geunjeongjeon'],['geunjeongjeon']],
              changdeokgung:[[],['donhwamun','changdeok-bridge'],['injeongmun'],['injeongjeon']]})[id]?.[j]||[];
            const start=performance.now();
            for(const asset of required){
              while(!g.scene.getObjectByName('khs-'+asset)){
                if(performance.now()-start>100000)return {visits,error:'mesh timeout '+asset};
                await new Promise(resolve=>requestAnimationFrame(resolve));
              }
            }
            press('.auto');
            while(ui.dataset.walking==='true'&&steps<2500){
              const {x:u,y:h,z:v}=P;
              g.tick(1,.1);steps++;
              if(id==='seokjojeon'&&Math.abs(h-P.y)>.32)
                console.log('KHS height',JSON.stringify([P.x,P.z,h,P.y,g.heightAt(P.x,P.z)]));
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
    }else await capture('entry');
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

      if(id in gardens){
        if(i===front)await capture('path');
        continue;
      }
      if(i===front-1)await capture('court');else if(i<front&&id!=='gyeonghuigung')await capture('step'+i);
      if(i===front)await capture('hall');
      if(i>front&&i===points.length-1)await capture('rear');
    }
    writeFileSync(join(out,'walks.json'),JSON.stringify({report,errors},null,2));
  }
} finally {await browser.close();}
if(errors.length)throw new Error(errors.join('\n'));
