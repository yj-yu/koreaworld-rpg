// node scripts/airport-revisit.mjs [--base <revision>]
// Compare the same parked aircraft in a touch viewport, without booting the
// world. Resource counters belong to WebGLRenderer, not the entire phone.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {chromium} from 'playwright';

const root=new URL('../',import.meta.url);
const git=(...args)=>execFileSync('git',args,{cwd:root});
const ref=process.argv.indexOf('--base');
const base=ref<0?null:git('rev-parse','--verify','--end-of-options',process.argv[ref+1]+'^{commit}').toString().trim();

async function measure(browser,revision){
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const errors=[];
  page.on('pageerror',error=>errors.push(error.message));
  await page.route('**/*',async route=>{
    const path=new URL(route.request().url()).pathname.slice(1);
    if(!path)return route.fulfill({contentType:'text/html',body:'<meta name="viewport" content="width=device-width, initial-scale=1">'});
    if(path==='public/craft/airliner.bin')
      return route.fulfill({body:gunzipSync(readFileSync(new URL(path,root)))});
    if(!/^(public\/[\w/-]+|three\.(module|core))\.js$/.test(path))return route.abort();
    const body=revision&&path.startsWith('public/airports/')?git('show',revision+':'+path):
      readFileSync(new URL(path.startsWith('three.')?'node_modules/three/build/'+path:path,root));
    return route.fulfill({contentType:'text/javascript',body});
  });
  await page.goto('http://airport.test/');
  const result=await page.evaluate(async checkSleeve=>{
    const T=await import('/three.module.js');
    const {airports}=await import('/public/airports/layout.js');
    const {buildAirport}=await import('/public/airports/render.js');
    const {parkedJets}=await import('/public/airports/stands.js');
    const {decode}=await import('/public/app-ext/craft-pack.js');
    const craft=decode(new Uint8Array(await (await fetch('/public/craft/airliner.bin')).arrayBuffer()));
    const renderer=new T.WebGLRenderer();
    renderer.setSize(innerWidth,innerHeight);
    const camera=new T.PerspectiveCamera(65,innerWidth/innerHeight,.03,1500);
    const scene=new T.Scene(),field=airports.find(a=>a.code==='RSU');
    const colliders=new Set();
    const collider={
      addExtra(list){for(const box of list)colliders.add(box);},
      removeExtra(list){for(const box of list)colliders.delete(box);}
    };
    // Prime Three's shared PBR lookup texture independently of the airport.
    const probe=new T.Mesh(new T.PlaneGeometry(),new T.MeshStandardMaterial());
    probe.position.z=-2;
    scene.add(probe);
    renderer.render(scene,camera);
    probe.removeFromParent();
    probe.geometry.dispose();
    probe.material.dispose();
    renderer.render(scene,camera);
    const idle={...renderer.info.memory},visits=[];
    for(let i=0;i<3;i++){
      const model=buildAirport(T,scene,collider,field,{now:()=>30000});
      model.fill(T,craft,parkedJets);
      const gate=model.boarding,t=model.standsAt[0].t;
      const st={mode:'walk',tpFrom:i+1,pos:new T.Vector3(),airTrip:{seat:'16C',bag:'sent'}};
      if(!gate.reserve(t,0))throw Error('Could not reserve arrival stand');
      gate.arrive(t,st,()=>{});
      gate.update(st.pos);
      camera.position.copy(st.pos);
      camera.position.y+=1.6;
      camera.rotation.set(-st.camPitch,st.camYaw,0,'YXZ');
      renderer.render(scene,camera);
      const {calls,triangles}=renderer.info.render;
      if(checkSleeve){
        const stand=model.standsAt[0],sleeve=stand.sleeve;
        const docked=sleeve.matrix.clone();
        sleeve.matrixWorldNeedsUpdate=false;
        gate.update(st.pos);
        if(sleeve.matrixWorldNeedsUpdate)throw Error('Stationary bridge recomputed');
        stand.extend(.26);
        if(!sleeve.matrixWorldNeedsUpdate||sleeve.matrix.equals(docked))
          throw Error('Bridge did not retract');
        stand.extend(1);
        if(!sleeve.matrix.equals(docked))throw Error('Bridge did not return to door');
      }
      const active={...renderer.info.memory,calls,triangles};
      if(!gate.inside||!calls||!triangles||!colliders.size)throw Error('Empty arrival scene');
      model.dispose();
      renderer.render(scene,camera);
      if(scene.children.length||collider.airport||colliders.size||gate.inside)
        throw Error('Airport still attached after departure');
      visits.push({active,released:{...renderer.info.memory}});
    }
    renderer.dispose();
    return {idle,visits};
  },!revision);
  await page.close();
  assert.deepEqual(errors,[]);
  console.log(revision||'working tree',JSON.stringify(result));
  for(const visit of result.visits){
    assert.deepEqual(visit.released,result.idle);
    assert.deepEqual(visit.active,result.visits[0].active);
  }
  return result.visits[0].active;
}

const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']});
try{
  const before=base&&await measure(browser,base);
  const after=await measure(browser,null);
  console.log({before,after});
  if(before)for(const key of Object.keys(before))
    assert.ok(after[key]<=before[key],key+' increased at the arrival stand');
  console.log('[PASS] Three Yeosu arrivals and WebGL releases per version');
}finally{
  await browser.close();
}
