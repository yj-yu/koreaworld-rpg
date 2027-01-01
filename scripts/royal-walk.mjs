// Run against the local Vite server. Only the first position of each
// itinerary uses teleport. All remaining motion goes through updateWalk.
import {chromium} from 'playwright';
import {routes} from '../src/palace-sites.js';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';

const out = process.argv[3] || 'build/palace-walks';
mkdirSync(out,{recursive:true});
const automatic=process.env.PALACE_GUIDE==='auto';

const errors=[], report={};
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--force_high_performance_gpu']});
try {
  const p=await browser.newPage({viewport:{width:1000,height:620}});
  p.setDefaultTimeout(180000);
  p.on('response',r=>{if(r.url().includes('models/khs/')&&(!r.ok()||r.url().endsWith(".glb")))console.log('asset',r.status(),r.url())});
  p.on('console',m=>{if(/KHS|Error|WebGL: INVALID/.test(m.text()))console.log(m.text().slice(0,170))});
  p.on('pageerror',e=>{console.log('pageerror',e.message);errors.push(e.message)});
  p.on('console',m=>{if(m.text().includes('Shader Error'))errors.push(m.text());});
  const site=process.argv[2] || 'http://127.0.0.1:5173/';
  await p.route('https://**/*',r=>new URL(r.request().url()).origin===new URL(site).origin?r.continue():r.abort());
  await p.goto(new URL('?lat=37.57878&lon=126.99512&lang=ko&season=summer&label=palace',site).href,{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.__game&&document.querySelector('#start')?.style.display==='block');
  await p.evaluate(a=>__game.renderer.setPixelRatio(.24),automatic);
  if(process.env.CLEAN)await p.evaluate(()=>__game.cleanShot=true);
  await p.locator('#start').click();await p.evaluate(()=>__game.st.fpsCap=20);
  await p.waitForFunction(()=>__game.worldFrames>=3&&getComputedStyle(document.getElementById('loading')).display==='none');
  await p.evaluate(()=>[...document.querySelectorAll('button')].find(e=>e.textContent.trim()==='건너뛰기'&&e.offsetWidth)?.click());


 for(const [key,n] of Object.entries({changdeokgung:'injeongjeon',gyeongbokgung:'geunjeongjeon'})){
 if(process.argv.length>4&&!process.argv.includes(n))continue;
 console.log('start',n);
 await p.evaluate(async ([pos,n])=>{
 const g=__game;await g.teleport(...pos);await g.ensureLandmarks();await g.settleScene(2200);
 },[routes[key][0],n]);
 // The outer approach and hall visit form one uninterrupted walk.
 const gateNames=key==='gyeongbokgung'?['gwanghwamun','heungnyemun']:['donhwamun','changdeok-bridge','injeongmun'];
 for(let i=1;i<=(key==='gyeongbokgung'?2:5);i++){
   const asset=gateNames[key==='gyeongbokgung'?i-1:i<3?0:i<5?1:2];
   await p.waitForFunction(id=>!!__game.scene.getObjectByName('khs-'+id),asset);
   const result=await p.evaluate(([x,z])=>{
     const g=__game,P=g.st.pos,d=()=>Math.hypot(P.x-x,P.z-z);
     let travel=0,gap=0;
     g.keys.add('KeyW');g.keys.add('ShiftLeft');
     try{for(let j=0;j<900&&d()>.35;j++){
       const {x:u,y:h,z:v}=P;
       g.st.camYaw=Math.atan2(u-x,v-z);g.tick(1,.04);
       travel+=Math.hypot(P.x-u,P.z-v);gap=Math.max(gap,Math.abs(P.y-h));
     }}finally{g.keys.clear()}
     return {travel,gap,d:d(),mode:g.st.mode};
   },routes[key][i]);
   console.log('approach',key,i,result);
   (report[n]??=[]).push({...result,asset});
   if(result.mode!=='walk'||!(result.d<.4))errors.push(key+' approach '+i);
 }
 if(key==='gyeongbokgung')await p.waitForFunction(()=>!!__game.scene.getObjectByName('khs-geunjeongmun')&&!!__game.scene.getObjectByName('khs-geunjeongjeon'));

 const walk=async(x,z,block=false,model=n)=>{
 const step=await p.evaluate(([x,z,n])=>{
 const g=__game,s=g.st,P=s.pos,m=g.scene.getObjectByName('khs-'+n);
 const aim=m.localToWorld(P.clone().set(x,0,z)),distance=()=>Math.hypot(P.x-aim.x,P.z-aim.z);
 g.keys.add('KeyW');g.keys.add('ShiftLeft');let d=distance(),gap=0,stuck=0,travel=0;
 try{for(let i=0;i<360&&d>.14&&stuck<8;i++){
 const {x:u,y:h,z:v}=P;
 s.camYaw=Math.atan2(u-aim.x,v-aim.z);g.tick(1,.04);
 travel+=Math.hypot(P.x-u,P.z-v);gap=Math.max(gap,Math.abs(h-P.y));
 const next=distance();stuck=next>=d-.001?stuck+1:0;d=next;
 }}finally{g.keys.clear()}
 const q=m.worldToLocal(P.clone());
 return {model:n,x,z,d,gap,travel,local:q.toArray(),eye:s.hallEye,view:document.querySelector('#royal-hall')?.dataset.view};
 },[x,z,model]);
 console.log(n,JSON.stringify(step));(report[n]??=[]).push(step);
 if(!Number.isFinite(step.d)||step.gap>.45||(block?step.d<.25:step.d>.19))errors.push(n+' '+x+' '+z);
 };
 const photo=async(label,yaw,pitch,model=n)=>{
 await p.evaluate(([n,yaw,pitch])=>{
 const g=__game,m=g.scene.getObjectByName('khs-'+n),e=m.matrixWorld.elements;
 g.st.camYaw=Math.atan2(e[8],e[10])+yaw;g.st.camPitch=pitch;
 for(let i=0;i<4;i++)[...document.querySelectorAll('#ui-coach button')].find(el=>el.textContent.trim()==='건너뛰기')?.click();
 if(g.cleanShot)g.renderer.domElement.style.cssText+=';position:fixed;inset:0;z-index:2147483646;pointer-events:none';
        g.renderer.setPixelRatio(1);g.tick(14,.05);
 },[model,yaw,pitch]);
 const f=await p.evaluate(()=>__game.worldFrames);await p.waitForFunction(f=>__game.worldFrames>f,f);
 if(await p.getByText('오픈소스 참여',{exact:true}).first().isVisible())errors.push('shortcut conflict');
 await p.screenshot({path:join(out,n+'-'+label+'.jpg'),quality:95});
 await p.evaluate(()=>__game.renderer.setPixelRatio(.28));
 };

 const gb=key==='gyeongbokgung';
 if(gb){
   const gate='geunjeongmun';
   await walk(0,19,false,gate);
   await photo('gate',0,-.26,gate);
   await walk(0,3.4,false,gate);
   await photo('passage',0,-.04,gate);
   await walk(0,-11,false,gate);
 }
 await p.waitForFunction(n=>!!__game.scene.getObjectByName('khs-'+n),n,{timeout:125000});
 const z=gb?10.44:9.16;
 await walk(0,gb?46:38);
 await photo('approach',0,-.19);
 await walk(0,gb?25:21);
 await photo('terrace',0,-.26);
 await walk(0,z+3.4);await photo('door',0,-.1);
 await walk(0,z-1,true);await walk(0,z+2.6);
 await p.keyboard.press('o');await p.evaluate(()=>__game.tick(20,.05));await photo('open',0,-.1);
 await walk(0,z-1.75);await photo('inside',0,-.17);
 if(!await p.evaluate(n=>{const el=document.querySelector('#royal-hall');return el?.dataset.id===n&&el.dataset.view==='inside'&&el.querySelector('p').textContent.length>10},n))errors.push(n+' missing interpretation');
 await p.keyboard.press('o');await photo('ceiling',0,-1.35);
 const column=gb?[3.12,5.16]:[2.51,4.54];
 await walk(0,column[1]);await walk(...column,true);await walk(0,column[1]);
 await walk(0,1.4);await photo('detail',0,-.12);
 await walk(0,-3,true);
 await walk(0,z+2.7);
 await p.keyboard.press('o');await p.evaluate(()=>__game.tick(20,.05));
 await walk(0,z-1,true);
 await walk(0,z+6);
 await walk(0,gb?43:34);
 if(report[n].at(-1).view==='inside')errors.push(n+' exit');
 writeFileSync(join(out,'walks.json'),JSON.stringify({report,errors},null,2));
 }
}finally{await browser.close()}
if(errors.length)throw Error(errors.join(','));
