// Exercise the ordinary loader. Count actual submissions to the game camera,
// not HTTP requests, shadow passes or just the presence of a THREE group.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { openSource } from './source.mjs';
import { localOnly } from './session.mjs';
import { visitYard } from './visit-yard.mjs';

async function inspectSite({id,x,z,lat,lon}) {
  const g=window.__game,{st,streamer,camera,scene,renderer,THREE}=g;
  if (await g.safeTeleport(x,z,id,lat,lon)===false) throw Error('Travel rejected '+id);
  const lm=await g.ensureLandmarks();
  await lm.ensureNear(st.pos);
  const entry=lm.get(id);
  if (!entry?.nearLoaded) throw Error('Missing near model '+id);
  const group=entry.nearGroup;
  const until=performance.now()+45000;
  for (;;) {
    streamer.update(st.pos,null,true,camera);
    lm.update(st.pos,null);
    if (entry.demSynced && group.visible) break;
    if (performance.now()>until) throw Error('Ground or near LOD did not settle '+id);
    // The normal render loop is paused for visits. A facade waits for the
    // building in its host tile to reach the GPU, as it does in photo mode.
    if (entry.hostChunk && !streamer.isChunkLoaded(...entry.hostChunk,true))
      await g.settleScene(1000);
    else await new Promise(resolve=>setTimeout(resolve,20));
  }
  const bounds=new THREE.Box3().setFromObject(group);
  if (bounds.isEmpty()) throw Error('Empty model '+id);
  const centre=bounds.getCenter(new THREE.Vector3());
  const radius=Math.max(2,bounds.getSize(new THREE.Vector3()).length()/2);
  camera.position.copy(centre).addScaledVector(new THREE.Vector3(.46,.48,1).normalize(),
    radius*1.08/Math.sin(camera.fov*Math.PI/360));
  camera.lookAt(centre);
  camera.updateMatrixWorld();
  // Preserve the source material callbacks and restore them between visits.
  const original=new Map(),draws=[],phases=['noon','sunset','night'];
  let count=0;
  group.traverseVisible(o=>{
    if (!o.isMesh) return;
    const prior=o.onBeforeRender;
    original.set(o,prior);
    o.onBeforeRender=function(...args) {
      if (args[2]===camera && args[1]===scene) count++;
      return prior.apply(this,args);
    };
  });
  try {
    for (const id of phases) {
      g.env.pinTod(id);
      if (g.env.pinnedTod!==id || lm.stats().tod!==id) throw Error('Time-of-day change did not reach the model');
      lm.update(st.pos,camera);
      count=0;
      renderer.render(scene,camera);
      const objects=entry.parkVisit?.group.children??group.children;
      const buckets=entry.glb?[]:objects.filter(o=>o.isMesh && !o.isInstancedMesh &&
          !(entry.parkVisit && o.material.map?.isDataTexture))
        .map(o=>[o.geometry.attributes.position.count,o.material.emissiveIntensity??o.material.color.r]);
      draws.push({id,count,buckets,lights:[...(entry.glbMats??[])].filter(m=>m._em).map(m=>[m._em,m.emissiveIntensity])});
    }
  } finally {
    for (const [object,callback] of original) object.onBeforeRender=callback;
  }
  const [dx=0,dz=0,up=0]=entry.groundOffset??[];
  const ground=entry.parkVisit
    ?entry.parkVisit.elevation(entry.x,entry.z,(u,v)=>streamer.terrainHeightAt(u,v))
    :streamer.hasTerrainAt(entry.x+dx,entry.z+dz)
    ?streamer.terrainHeightAt(entry.x+dx,entry.z+dz)-up:null;
  return {id,path:entry.glb,draws,ground,water:!!entry.water,
    position:group.position.toArray(),yaw:group.rotation.y,scale:group.scale.toArray()};
}

export async function visitSites(targets,buckets=new Map()) {
  // Read the same live tiles that feed the desktop scene before starting
  // the browser. The offline map temporarily installs a local fetch provider.
  const {openMap}=await import('./terrain.mjs');
  const {placements}=await import('./landmarks.mjs');
  const map=await openMap(),heights=new Map(),seen=new Set();
  try {
    for (const {row:{tile}} of targets) {
      const key=tile.join('_');
      if (seen.has(key)) continue;
      seen.add(key);
      const mesh=await map.mesh(...tile);
      for (const placement of placements(...tile,mesh))
        heights.set(placement.id,placement.location[2]/100);
    }
  } finally {map.restore();}
  const {url,close}=await openSource();
  let browser;
  try {
    browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,
      args:['--use-gl=angle','--use-angle=swiftshader-webgl','--enable-unsafe-swiftshader']});
    const page=await browser.newPage({viewport:{width:960,height:600},locale:'ko-KR',timezoneId:'Asia/Seoul'});
    const errors=[],external=[];
    await localOnly(page,url,external);
    page.setDefaultTimeout(120000);
    page.on('pageerror',e=>errors.push(e.message));
    await page.addInitScript(()=>localStorage.setItem('seoulworld.ui.v1',JSON.stringify({guide:1})));
    await page.goto(url+'?lang=ko',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__game && document.querySelector('#start').style.display==='block');
    await page.evaluate(()=>{
      window.__game.env.setQuality('low');
      window.__game.renderer.setPixelRatio(.25);
    });
    await page.click('#start');
    await page.waitForFunction(()=>window.__game.worldFrames>1 && getComputedStyle(document.querySelector('#loading')).display==='none');
    if (await page.locator('#uc-skip').isVisible()) await page.click('#uc-skip');
    await page.evaluate(()=>{window.__loopHook=()=>{};});
    for (const {row,site} of targets) {
      const {id,x,z,light}=row;
      if (site.yard) {
        assert.equal(heights.get(id),0,'Outdoor place must preserve its absolute heights');
        await visitYard(page,{site,row},buckets.get(id));
        continue;
      }
      let timer,r;
      try {
        r=await Promise.race([
          page.evaluate(inspectSite,{id,x,z,lat:site.lat,lon:site.lon}),
          new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Visit timeout '+id)),180000);})
        ]);
      } finally {clearTimeout(timer);}
      const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-5,id+' '+a+' != '+b);
      console.log({id,draws:r.draws.map(d=>d.count),lamps:r.draws[0].lights.length,
        height:r.position[1],ground:r.ground,desktop:heights.get(id)});
      assert.equal(r.id,id);
      if (site.glb) assert.equal(new URL(r.path,url).pathname,'/'+row.asset+'.glb');
      else assert.equal(r.path,undefined);
      near(r.position[0],x);
      near(r.position[2],z);
      near(r.yaw,row.ry);
      for (const value of r.scale) near(value,row.scale);
      if (!r.water) {
        near(r.position[1],(row.fixed || r.ground===null?row.y:r.ground)+row.yOff);
        // Offline triangles have float positions. At regional distances a
        // coordinate can round by centimetres. Larger errors need review.
        assert.ok(Math.abs(r.position[1]-heights.get(id))<.05,'Ground mismatch '+id);
      }
      for (const [i,draw] of r.draws.entries()) {
        assert.ok(draw.count>0,id+' was not drawn at '+draw.id);
        for (const [strength,actual] of draw.lights) near(actual,(light.power??strength)*light.ramp[i]);
        if (!site.glb) {
          const parts=buckets.get(id);
          assert.ok(parts?.length,'Missing cooked material buckets '+id);
          for (const [j,part] of parts.entries()) {
            assert.equal(draw.buckets[j]?.[0],part.vertices,id+' '+part.sourceNode);
            if (part.lampRamp) near(draw.buckets[j][1],part.lampRamp[i]);
          }
        }
      }
    }
    assert.deepEqual(errors,[]);
    assert.deepEqual(external,[]);
  } finally {
    try {await browser?.close();} finally {await close();}
  }
}
