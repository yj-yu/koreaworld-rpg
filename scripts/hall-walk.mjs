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
  p.on('response',r=>{if(r.url().includes('models/khs/'))console.log('asset',r.status(),r.url())});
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


 for(const [key,n] of Object.entries({changgyeonggung:'myeongjeongjeon',deoksugung:'junghwajeon',gyeonghoeru:'gyeonghoeru',seokjojeon:'seokjojeon'})){
 if(process.argv.length>4&&!process.argv.includes(n))continue;
 console.log('start',n);
 await p.evaluate(async ([pos,n])=>{
 const g=__game;await g.teleport(...pos);await g.ensureLandmarks();await g.settleScene(2200);
 },[routes[key].at(-1),n]);
 await p.waitForFunction(n=>__game.scene.getObjectByName('khs-'+n),n,{timeout:125000});
 const walk=async(x,z,block=false)=>{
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
 return {x,z,d,gap,travel,local:q.toArray(),eye:s.hallEye,view:document.querySelector('#royal-hall')?.dataset.view};
 },[x,z,n]);
 console.log(n,JSON.stringify(step));(report[n]??=[]).push(step);
 if(block?step.d<.25:step.d>.19)errors.push(n+' '+x+' '+z);
 };
 const photo=async(label,yaw,pitch)=>{
 await p.evaluate(([n,yaw,pitch])=>{
 const g=__game,m=g.scene.getObjectByName('khs-'+n),e=m.matrixWorld.elements;
 g.st.camYaw=Math.atan2(e[8],e[10])+yaw;g.st.camPitch=pitch;
 for(let i=0;i<4;i++)[...document.querySelectorAll('#ui-coach button')].find(el=>el.textContent.trim()==='건너뛰기')?.click();
 if(g.cleanShot)g.renderer.domElement.style.cssText+=';position:fixed;inset:0;z-index:2147483646;pointer-events:none';
        g.renderer.setPixelRatio(1);g.tick(4,.05);
 },[n,yaw,pitch]);
 const f=await p.evaluate(()=>__game.worldFrames);await p.waitForFunction(f=>__game.worldFrames>f,f);
 if(await p.getByText('오픈소스 참여',{exact:true}).first().isVisible())errors.push('shortcut conflict');
 await p.screenshot({path:join(out,n+'-'+label+'.jpg'),quality:95});
 await p.evaluate(()=>__game.renderer.setPixelRatio(.28));
 };
 if(n==='gyeonghoeru'){
 await walk(17.8,15.3);await walk(14.55,15.3);await photo('stairs',0,-.29);
 await walk(14.55,6.3);await photo('top',0,-.07);await walk(14.55,0);await photo('palace',-1.57,.06);
 await p.keyboard.press('o');
 await walk(14.55,-11);await walk(0,-11);await photo('north',0,.31);
 await walk(-14.55,-11);await walk(-14.55,0);await photo('lake',1.57,.25);
 await walk(-14.55,-11);await walk(14.55,-11);
 await walk(14.55,6.3);await walk(14.55,15.3);await walk(17.8,15.3);await walk(19,5);
 }else{
 const z=({myeongjeongjeon:5,junghwajeon:8,seokjojeon:10.24})[n];
 await walk(0,z+3.4);await photo('door',0,-.1);
 await walk(0,z-1,true);await walk(0,z+2.6);
 await p.keyboard.press('o');await p.evaluate(()=>__game.tick(20,.05));await photo('open',0,-.1);
 await walk(0,z-1.75);await photo('inside',0,-.17);
 await p.keyboard.press('o');await photo('ceiling',0,-1.35);
 await walk(0,n==='seokjojeon'?6.85:1.4);await photo('detail',0,n==='seokjojeon'?-.23:-.12);
 if(n==='seokjojeon')await photo('exit',Math.PI,-.07);
 if(n==='junghwajeon'||n==='myeongjeongjeon'){
   const z0=n==='junghwajeon'?4:2;
   await walk(0,z0);await walk(n==='junghwajeon'?2.38:2.12,z0,true);await walk(0,z0);
 }
 await walk(0,n==='seokjojeon'?2:-3,true);
 await walk(0,z+6);
 }
 writeFileSync(join(out,'walks.json'),JSON.stringify({report,errors},null,2));
 }
}finally{await browser.close()}
if(errors.length)throw Error(errors.join(','));
