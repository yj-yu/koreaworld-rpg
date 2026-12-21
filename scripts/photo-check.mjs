// Fixed photographic viewpoints in the live game scene. Use heritage-walk for traversal.
import {chromium} from 'playwright';
import {routes} from '../src/palace-sites.js';
import {mkdirSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';

const out = process.argv[3] || 'build/palace-walks';
mkdirSync(out,{recursive:true});


const errors=[];
const browser=await chromium.launch({channel:'chromium',args:['--enable-gpu','--use-angle=d3d11','--ignore-gpu-blocklist','--force_high_performance_gpu']});
try {
  const p=await browser.newPage({viewport:{width:1000,height:620}});
  p.setDefaultTimeout(180000);
  p.on('response',r=>{if(r.url().includes('models/khs/'))console.log('asset',r.status(),r.url())});
  p.on('console',m=>{if(/KHS .*Error/.test(m.text()))errors.push(m.text());if(/KHS|Error|WebGL: INVALID/.test(m.text()))console.log(m.text().slice(0,170))});
  p.on('pageerror',e=>{console.log('pageerror',e.message);errors.push(e.message)});
  p.on('console',m=>{if(m.text().includes('Shader Error'))errors.push(m.text());});
  const site=process.argv[2] || 'http://127.0.0.1:5173/';
  await p.route('https://**/*',r=>new URL(r.request().url()).origin===new URL(site).origin?r.continue():r.abort());
  await p.goto(new URL('?lat=37.57576&lon=126.976818&lang=ko&season=summer&label=palace',site).href,{waitUntil:'domcontentloaded'});
  await p.waitForFunction(()=>window.__game&&document.querySelector('#start')?.style.display==='block');
  await p.evaluate(()=>__game.renderer.setPixelRatio(.24));
  if(process.env.CLEAN)await p.evaluate(()=>__game.cleanShot=true);
  await p.locator('#start').click();await p.evaluate(()=>__game.st.fpsCap=20);
  await p.waitForFunction(()=>__game.worldFrames>=3&&getComputedStyle(document.getElementById('loading')).display==='none');
  await p.evaluate(()=>[...document.querySelectorAll('button')].find(e=>e.textContent.trim()==='건너뛰기'&&e.offsetWidth)?.click());

const names='gyeonghoeru myeongjeongjeon junghwamun junghwajeon okcheongyo honghwamun changdeok-bridge donhwamun injeongmun gwanghwamun heungnyemun deoksu-bridge fence daehanmun seokjojeon'.split(' ');
for(const [id,k,shots] of [
 ['gyeongbokgung',0,[[9,-12,49,4,9],[10,0,39,3,6]]],
 ['gyeonghoeru',0,[[0,-43,39,6,7]]],
 ['changdeokgung',0,[[7,0,36,5,8,.25]]],
 ['changdeokgung',4,[[6,1,13,4,0,.1],[8,-9,22,2,4,.112]]],
 ['changgyeonggung',0,[[5,0,25,2.4,7],[4,0,14,3,0]]],
 ['changgyeonggung',5,[[1,0,42,4,5]]],
 ['deoksugung',0,[[13,-5,28,6,5],[12,-6,4,2,1.7],[11,0,12,2,.3,1.38]]],
 ['deoksugung',4,[[2,0,21,2,4],[3,1,50,4,6]]],
 ['seokjojeon',5,[[14,-1,86,18,1]]]
]){
 if(process.argv.length>4&&!process.argv.includes(id))continue;
 const q=routes[id][k];
 await p.evaluate(async q=>{const g=__game;await g.teleport(...q);await g.ensureLandmarks();await g.settleScene(1100)},q);
 for(const [i,x,z,h,y,angle] of shots){
 const name='khs-'+names[i];
 await p.waitForFunction(n=>__game.scene.getObjectByName(n),name,{timeout:65000});
 await p.evaluate(async ()=>{const g=__game;g.tick(3,.05);await g.settleScene(1400)});
 await p.waitForFunction(async name=>{
   const g=__game,manager=await g.ensureLandmarks();
   manager.update(g.st.pos,null);
   let ok=false;g.scene.traverseVisible(o=>{if(o.name===name)ok=true});return ok;
 },name,{timeout:65000});
 const [pic,info]=await p.evaluate(async ([name,i,x,z,h,y,angle])=>{
 const manager=await __game.ensureLandmarks();const g=__game,T=g.THREE,c=g.camera.clone(),m=g.scene.getObjectByName(name),base=i===12?m.parent.parent.children[7]:m.parent;
 const v=new T.Vector3();base.getWorldPosition(v);
 if(i===10)m.traverse(o=>{if(o.material?.name==='M_HNM_Signboard'&&Math.abs(o.position.z*o.parent.scale.z)>12)throw Error('plaque transform')});
 const a=angle??(new T.Euler().setFromQuaternion(base.getWorldQuaternion(new T.Quaternion()),'YXZ').y+(i===10?Math.PI:0));
 c.position.set(x,h,z).applyAxisAngle(new T.Vector3(0,1,0),a).add(v);
 c.lookAt(v.clone().add(new T.Vector3(0,y,0)));c.fov=i===10?38:46;c.updateProjectionMatrix();
 c.updateMatrixWorld();manager.update(g.st.pos,null);g.renderer.setPixelRatio(1);g.renderer.render(g.scene,c);
 let visible=false;g.scene.traverseVisible(o=>{if(o===m)visible=true});
 if(!visible)throw Error('KHS hidden '+name);
 if(i!==12&&!base.getObjectByName('grounds-'+name.slice(4)))throw Error('missing grounds '+name);

 const url=g.renderer.domElement.toDataURL('image/jpeg',.96);
 g.renderer.setPixelRatio(.24);
 return [url,[name,v.toArray().map(u=>u.toFixed(1)),a.toFixed(2),g.heightAt(v.x,v.z).toFixed(1)]];
 },[name,i,x,z,h,y,angle]);
 console.log('shot',info);writeFileSync(join(out,i+'.jpg'),Buffer.from(pic.split(',')[1],'base64'));
 }
}
}finally{await browser.close()}
if(errors.length)throw Error(errors.join(','));
