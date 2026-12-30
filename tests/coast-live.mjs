// Exercise the real worker's messages, a stale arrival, DEM refinement,
// a new collider, a metro journey and a second visit to the west coast.
import assert from 'node:assert/strict';
import { Worker as Thread, parentPort, workerData } from 'node:worker_threads';
import { readFileSync } from 'node:fs';
import { setTimeout as wait } from 'node:timers/promises';
import * as THREE from '../src/three-ns.js';
import { ChunkCollider } from '../src/streamer.js';
import { createCoast } from '../public/coast/index.js';

if (parentPort) {
  globalThis.self = globalThis;
  globalThis.fetch = async url => {
    const expected = new URL('../public/models/heroes/busan-oryukdo-lighthouse.glb', import.meta.url);
    assert.equal(String(url),expected.href);
    return new Response(readFileSync(expected));
  };
  globalThis.postMessage = (out, move) => parentPort.postMessage(out, move);
  await import(workerData);
  parentPort.on('message', data => self.onmessage({data}));
} else {
  let built = 0, sent = 0, hold = true, tidied = 0, kit, job;
  const pending = [];
  globalThis.Worker = class {
    constructor(url) {
      assert.match(String(url), /aside-worker\.js$/);
      job = new Thread(new URL(import.meta.url), { workerData: String(url) });
      job.on('message', data => {
        assert.equal(data.error, undefined);
        const wake = () => { built++; this.onmessage({data}); };
        if (hold) pending.push(wake); else wake();
      });
    }
    postMessage(m, move) { sent++; job.postMessage(m, move); }
    terminate() { job.terminate(); }
  };
  const scene = new THREE.Scene(), watched = new Set();
  scene.addEventListener('childadded', ({child: m}) => {
    watched.add(m);
    for (const obj of [m.geometry,m.material]) obj.addEventListener('dispose', () => tidied++);
    assert.equal(m.castShadow, m.name === 'coast-jangsa', m.name);
    assert.ok(m.receiveShadow && !m.userData.farShadow);
    assert.ok(m.name.startsWith('coast-') && m.material.vertexColors && !m.material.map);
    const g=m.geometry, {position,normal,color}=g.attributes;
    assert.ok(!g.attributes.uv && g.index.count/3 < 13000);
    assert.ok(position.array.every(Number.isFinite) && Number.isFinite(g.boundingSphere.radius));
    assert.ok(normal.array instanceof Int8Array && color.array instanceof Uint8Array);
    assert.ok(normal.normalized && color.normalized && normal.count===position.count && color.count===position.count);
  });
  const origin=JSON.parse(readFileSync(new URL('../public/chunks/manifest.json',import.meta.url))).origin;
  const pos=new THREE.Vector3();
  let level=2.6, ready=false;
  const g=globalThis.__game={ st:{pos,mode:'walk',onGround:true}, scene, heightAt:()=>level,
    streamer:{collider:new ChunkCollider(),groundReady:()=>ready},manifest:{origin} };
  const groves = new Set();
  g.streamer.addTrees = (kind,mats) => {
    assert.equal(kind,'zelk');
    assert.ok(mats instanceof Float32Array && mats.length===48);
    groves.add(mats);
    return () => assert.ok(groves.delete(mats));
  };
  const sceneryKit=new URL('../src/props/scenery-kit.js',import.meta.url);
  const tick=()=>scene.userData.nearby.step(.8,pos);
  const go=(a,b)=>{pos.set((b-origin.lon)*origin.kx,level,(origin.lat-a)*origin.kz);tick();};
  const until=async fn=>{
    for(let i=0; i<2000&&!fn(); i++) {tick(); await wait(6);}
    assert.ok(fn(),'coast did not settle');
  };
  const names=()=>scene.children.flatMap(m=>m.userData.sections?.map(k=>k==='silo'?k:'line'+k) ?? [m.name.slice(6)]).sort();
  let peak=0, bytes=0;
  async function expect(...ids) {
    const want=ids.sort().join();
    await until(()=>built===sent && names().join()===want);
    assert.equal(groves.size, Number(ids.includes('nodeul-hall')));
    assert.equal(!!scene.userData.prunedTree,groves.size>0);
    const meshes=scene.children;
    assert.ok(meshes.length<=2, 'the island shares one draw');
    assert.equal(tidied+meshes.length*2,watched.size*2);
    let count=0, size=0;
    for (const m of groves) size+=m.byteLength;
    for (const {geometry:g} of meshes) {
      count+=g.index.count/3;
      for (const a of [...Object.values(g.attributes),g.index]) size+=a.array.byteLength;
    }
    peak=Math.max(peak,count); bytes=Math.max(bytes,size);
    assert.ok(count<=20000 && size<=850000, want+' exceeds the local rendering budget');
  }
  // Take both routes to the overlap. A place already on screen can stay
  // 125 m longer, but must retire before the other end appears.
  function along([a,b],[c,d],metres) {
    const f=metres/Math.hypot((c-a)*origin.kz,(d-b)*origin.kx);
    go(a+(c-a)*f,b+(d-b)*f);
  }
  const red=[37.34563,126.68747], museum=[37.33553,126.69096];
  const stage=[37.471793,126.595781], east=[37.4769392,126.6114356];
  const island=['line1','line2','line3'];
  const empty=(c=g.streamer.collider)=>{
    assert.equal(c.extra.length,0);
    assert.equal(c.solids?.list.length || 0,0);
  };
  function gone() {
    empty();
    assert.equal(groves.size,0);
    assert.equal(scene.userData.prunedTree,undefined);
    assert.equal(scene.children.length,0);
    assert.equal(tidied,watched.size*2);
  }
  try {
    kit=createCoast({THREE,sceneryKit},scene);
    for (let i=0;i<120;i++) tick();
    assert.equal(job,undefined);
    const lighthouse=()=>go(...red);
    lighthouse();
    await wait(15);
    assert.equal(sent,0);
    ready=true;
    await until(()=>pending.length===1);
    go(37.5665,126.978);
    hold=false;
    pending.pop()();
    await wait(2);
    gone();
    assert.equal(watched.size,0,'a departed visit must never install geometry');
    lighthouse();
    await until(()=>scene.children.length===1);
    const first=scene.children[0], old=g.streamer.collider;
    assert.equal(first.name,'coast-oido');
    const fires=sent;
    for(let i=0;i<90;i++) tick();
    // Hysteresis keeps one copy through a reversal at the visibility edge.
    pos.x+=625; tick(); pos.x-=40; tick(); lighthouse();
    assert.equal(scene.children[0],first);
    assert.equal(sent,fires);
    level=4.5;
    await until(()=>scene.children[0]!==first);
    assert.ok(Math.abs(scene.children[0].position.y-first.position.y-1.9)<.001);
    assert.equal(tidied,2);
    g.streamer.collider=new ChunkCollider();
    await until(()=>g.streamer.collider.solids?.list.length===1);
    empty(old);
    go(37.3405024,126.6880488);
    await expect('oido','oasis');
    assert.equal(g.streamer.collider.solids.list.length,2);
    const owner=g.streamer.collider, remove=owner.removeExtra;
    let scans=0;
    owner.removeExtra=function(walls){ scans++; remove.call(this,walls); };
    g.st.metro={}; tick(); gone();
    assert.equal(scans,1,'one removal pass for all shore walls on this collider');
    go(...museum); gone();
    g.st.metro=null; tick();
    await expect('museum');
    along(museum,red,639); await expect('museum','oasis');
    along(museum,red,659); await expect('oido','oasis');
    lighthouse(); await expect('oido','oasis');
    along(red,museum,629); await expect('oido','oasis');
    along(red,museum,649); await expect('museum','oasis');
    go(37.312811,126.609269);
    await expect('sihwa');
    // The two seats and the hedge behind them share one ground-level
    // outline. Identify it separately from the original 40 tower walls.
    const row=owner.extra.filter(w=>w.x0<pos.x-7.82&&w.x1>pos.x-7.82
      &&w.z0<pos.z+31.13&&w.z1>pos.z+31.13);
    assert.equal(row.length,1,'one bench row by the tactile path');
    const {pts,top,low}=row[0];
    const sides=[0,2].map(i=>Math.hypot(pts[i]-pts[i+2],pts[i+1]-pts[i+3])).sort((a,b)=>a-b);
    assert.ok(Math.abs(sides[0]-1.96)<.01&&Math.abs(sides[1]-3.9)<.01,'bench and hedge footprint');
    assert.ok(low<level&&Math.abs(top-level-.89)<.01,'seats on the surveyed ground');
    assert.equal(owner.extra.length-row.length,40);
    const yaw=Math.atan2(34,76.6), c=Math.cos(yaw), s=Math.sin(yaw);
    const benchPush=depth=>{
      const u=-20.35+.6*1.04+.8*depth, v=24.85-.8*1.04+.6*depth;
      const x=pos.x+c*u+s*v, z=pos.z-s*u+c*v, p=new THREE.Vector3(x,level,z);
      owner.push(p,.35,level+.5);
      return Math.hypot(p.x-x,p.z-z);
    };
    assert.ok(benchPush(-.48)>.1);
    assert.equal(benchPush(-.78),0);
    // The upper glass wall follows the three roof sections over the plaza.
    assert.equal(owner.solids.list.length,1);
    assert.equal(owner.solids.list[0].parts.length,43);
    g.st.metro={}; tick(); gone();
    assert.equal(benchPush(-.48),0);
    g.st.metro=null;
    // A sculpture can have only walls. A terrace has an extra floor owner.
    // A higher-resolution terrain tile must not shift the attached
    // facade relative to its doors. Colliders must leave with the host.
    {
      const home = [37.518141,126.958036];
      const block = { nearLoaded: false, nearGroup: {visible:false}, y:8.69291 };
      const before = sent;
      g.landmarks = { get: id => id === 'nodeul-island' ? block : null };
      go(...home);
      for (let i=0;i<4;i++) tick();
      await expect();
      assert.equal(sent,before);
      block.nearLoaded = true;
      block.nearGroup.visible = true;
      hold=true;
      await until(()=>pending.length>0);
      block.nearGroup.visible = false;
      hold=false;
      pending.shift()();
      await expect();
      gone();
      block.nearGroup.visible = true;
      await expect('nodeul-hall');
      const model = scene.children[0], n = owner.extra.length;
      assert.ok(n >= 7 && model.position.y === block.y);
      g.streamer.terrainHeightAt = () => block.y + 2;
      tick();
      assert.ok(scene.children.includes(model));
      block.y+=.27;
      tick();
      await until(()=>scene.children[0]?.position.y === block.y);
      assert.equal(groves.size,1);
      const [trees] = groves;
      assert.ok(scene.userData.prunedTree('zelk',trees[12],trees[14]));
      for (let i=13;i<trees.length;i+=16) assert.ok(Math.abs(trees[i]-block.y-.28)<.001);
      assert.equal(owner.extra.length,n);
      block.nearLoaded=false;
      tick(); gone();
      delete g.streamer.terrainHeightAt;
      delete g.landmarks;
      go(37.5665,126.978);
    }
    {
      // Both ends of Nodeul can be in range at once. The roof approach
      // must not wait on the west facade or leave its surfaces on the bus.
      const west = [37.518141,126.958036], east = [37.516730642992336,126.96060794325489];
      g.landmarks={get: id => id==='nodeul-island' && { nearLoaded:true, nearGroup:{visible:true}, y:8.69291 }};
      go(...east);
      await expect('nodeul-east');
      const foot = scene.children[0];
      along(west,east,145);
      await expect('nodeul-hall','nodeul-east');
      assert.ok(scene.children.includes(foot));
      g.st.metro={}; tick(); gone();
      g.st.metro=null;
      await expect('nodeul-hall','nodeul-east');
      go(37.5665,126.978);
      gone();
      delete g.landmarks;
    }
    for (const [id, a, b, range, deck, walls] of [
      ['naksansa-gwaneum', 38.12649, 128.62847, 420, 0],
      ['gohado', 34.777924275, 126.3592348, 480, 1],
      ['jangsa', 36.27960972, 129.37784777, 480, 1],
      ['gagwonsa', 36.835157, 127.19688, 340, 0],
      ['yangnim', 35.14023478, 126.91686832, 320, 5, 13],
      ['sapgyo-deck', 36.89256539, 126.82319996, 385, 14, 55],
      ['udo-light', 33.49295, 126.966, 420, 1],
    ]) {
      const center=[a,b];
      along(center,red,range+1); await expect();
      along(center,red,range-1); await expect(id);
      const model=scene.children[0];
      if (walls===undefined) assert.ok(owner.extra.length);
      else assert.equal(owner.extra.length,walls);
      assert.equal(owner.solids.list.length,deck ? 1 : 0);
      if (deck>1) assert.equal(owner.solids.list[0].parts.length,deck);
      along(center,red,range+124); await expect(id);
      assert.equal(scene.children[0],model);
      along(center,red,range+126); await expect(); gone();
      go(a,b); await expect(id);
      assert.notEqual(scene.children[0],model);
      g.st.metro={}; tick(); gone();
      g.st.metro=null;
    }
    for (const [id,lat,lon,r] of [
      ['jangtae',36.217786,127.337302,520],
      ['darang',34.72738328,127.895978292,635],
    ]) {
      const hill=[lat,lon];
      along(hill,red,r+1); await expect();
      along(hill,red,r-1); await expect(id);
      assert.equal(owner.solids.list.length,1);
      const first=scene.children[0];
      along(hill,red,r+124); await expect(id);
      assert.equal(scene.children[0],first);
      along(hill,red,r+126); await expect(); gone();
      go(...hill); await expect(id);
      assert.notEqual(scene.children[0],first);
      if (id==='darang') {
        assert.equal(owner.solids.list[0].parts.length,165);
        const [x,z]=[pos.x,pos.z];
        const before=sent;
        g.streamer.terrainHeightAt=(u,v)=>level+(u<x&&v<z?5:0);
        tick(); gone();
        for(let n=0;n<15;n++) tick();
        assert.equal(sent,before,'hold all four terraces for a matching surface');
        g.streamer.terrainHeightAt=()=>level+5;
        tick(); await expect(id);
        assert.equal(owner.solids.list.length,1);
        assert.equal(scene.children[0].position.y,level+5);
        delete g.streamer.terrainHeightAt;
      }
      g.st.metro={}; tick(); gone();
      g.st.metro=null;
    }
    const inlet=[37.39644615,126.7390031];
    go(...inlet);
    const arrival=()=>[0,0,performance.now(),'search',pos.x,pos.z];
    pos.y=0; g.st.tpFrom=arrival();
    await expect('sorae');
    const onDeck=()=>owner.solids.top(pos.x,pos.z,Infinity);
    assert.ok(pos.y>6 && pos.y===onDeck(),'a late deck matches a direct arrival');
    // A change in DEM must neither repeat the arrival nor catch a swimmer.
    pos.y=0; level+=.1; tick(); await expect('sorae');
    assert.equal(pos.y,0);
    pos.y=0; g.st.tpFrom=arrival(); pos.x+=.1; level+=.1; tick(); await expect('sorae');
    assert.equal(pos.y,0);
    g.st.onGround=false; g.st.vy=3; g.st.tpFrom=arrival(); level+=.1; tick(); await expect('sorae');
    assert.equal(pos.y,0);
    g.st.vy=-1; g.st.tpFrom=arrival(); level-=.3; tick(); await expect('sorae');
    assert.equal(pos.y,onDeck());
    assert.ok(g.st.onGround); assert.equal(g.st.vy,0);
    g.st.tpFrom=null;
    go(...inlet); await expect('sorae');
    assert.equal(owner.solids.list[0].parts.length,7);
    const bridge=scene.children[0];
    pos.x+=664; tick(); assert.equal(scene.children[0],bridge);
    pos.x+=2; tick(); gone();
    go(...inlet); await expect('sorae');
    g.st.metro={}; tick(); gone();
    g.st.metro=null;
    const library=[35.84909482,127.12333331];
    along(library,red,521); await expect();
    along(library,red,519); await expect('yeonhwajeong');
    const firstCourt=scene.children[0];
    assert.equal(owner.solids.list.length,1);
    along(library,red,644); await expect('yeonhwajeong');
    assert.equal(scene.children[0],firstCourt);
    along(library,red,646); await expect(); gone();
    go(...library); await expect('yeonhwajeong');
    assert.notEqual(scene.children[0],firstCourt);
    g.st.metro={}; tick(); gone();
    g.st.metro=null;
    // Three mills share one packet. The wetland and the old railway
    // retire before each other, including the margin on the way back.
    const marsh=[37.409625,126.74714];
    along(marsh,inlet,371); await expect();
    along(marsh,inlet,369); await expect('windmills');
    assert.equal(owner.solids.list[0].parts.length,3);
    assert.equal(owner.extra.length,12);
    const tower=scene.children[0];
    along(marsh,inlet,494); await expect('windmills');
    assert.equal(scene.children[0],tower);
    along(marsh,inlet,496); await expect();
    go(...inlet); await expect('sorae');
    go(...marsh); await expect('windmills');
    assert.notEqual(scene.children[0],tower);
    g.st.metro={}; tick(); gone();
    g.st.metro=null;
    const pier=[37.3938862015903,126.733752629943];
    // Enter from a tile showing sea. Catch just the quay when it arrives.
    go(...pier);
    pos.y=0;
    g.streamer.terrainHeightAt=()=>level+4;
    g.heightAt=()=>0;
    await expect('shrimp');
    assert.equal(pos.y,scene.children[0].position.y);
    assert.equal(owner.solids.list[0].parts.length,50);
    {
      const a=Math.atan2(326.7,287.8), c=Math.cos(a), s=Math.sin(a);
      const x=pos.x-3.395*c-2.62*s, z=pos.z+3.395*s-2.62*c;
      assert.ok(Math.abs(owner.solids.top(x,z,pos.y+3)-pos.y-2.85)<.001);
      assert.ok(Math.abs(owner.solids.top(x,z,Infinity)-pos.y-5.7)<.001);
    }
    delete g.streamer.terrainHeightAt;
    g.heightAt=()=>level;
    along(pier,inlet,210); await expect('sorae','shrimp');
    go(...inlet); await expect('sorae');
    along(inlet,pier,235); await expect('sorae','shrimp');
    go(...pier); await expect('sorae','shrimp');
    g.st.metro={}; tick(); gone();
    g.st.metro=null;
    const skin={position:pos.clone(), visible:false};
    const building={nearLoaded:true, nearGroup:skin};
    let queried=0;
    g.ensureLandmarks=async()=>({get: name=>{
      assert.equal(name,'songdo-tri-bowl');
      queried++; return building;
    }});
    go(37.39429,126.63484); skin.position.copy(pos); skin.position.y=2;
    pos.x-=9.4; pos.z+=30; pos.y=-1; level=.4;
    await until(()=>queried>0); gone();
    const requests=sent;
    skin.visible=true; tick();
    assert.equal(pos.y,2.42);
    assert.equal(owner.solids.list[0].parts.length,2);
    assert.equal(owner.extra.length,0);
    skin.position.y=3; tick(); assert.equal(pos.y,3.42);
    skin.visible=false; tick(); gone();
    g.st.onGround=false; pos.y=1.8;
    skin.visible=true; tick();
    assert.equal(pos.y,1.8);
    g.st.onGround=true;
    g.st.metro={}; tick(); gone();
    assert.equal(sent,requests,'the old landmark needs no other mesh');
    g.st.metro=null;
    go(...stage); await expect('wolmi',...island);
    assert.equal(g.streamer.collider.solids.list.length,1);
    along(stage,east,589); await expect('wolmi',...island);
    const seuldo=[35.478158253,129.431013447];
    along(seuldo,red,431); await expect();
    along(seuldo,red,429); await expect('seuldo');
    const octagon=scene.children[0];
    assert.equal(owner.solids.list.length,1);
    along(seuldo,red,554); await expect('seuldo');
    assert.equal(scene.children[0],octagon);
    along(seuldo,red,556); await expect(); gone();
    const islandLight=[35.091417,129.126833];
    const kr=g.streamer.korea={};
    {
      const target=[189639.395355,274528.45885];
      const prepare=scene.userData.prepareCoast;
      assert.equal(prepare(pos.x,pos.z,()=>true),undefined);
      ready=false;
      assert.equal(prepare(...target,()=>true),undefined);
      ready=true; hold=true;
      let chosen=true;
      const cancelled=prepare(...target,()=>chosen);
      await until(()=>pending.length===1);
      const before=pos.clone(), requests=sent;
      assert.equal(prepare(...target,()=>chosen),cancelled);
      tick(); gone();
      chosen=false;
      pending.shift()(); await cancelled;
      assert.equal(sent,requests,'two choices share one island build');
      gone(); tick(); gone();
      assert.equal(kr.rockAt,undefined);
      const visit=prepare(...target,()=>true);
      await until(()=>pending.length===1);
      tick(); gone();
      await visit;
      const shore=scene.children[0];
      assert.equal(scene.children.length,1);
      assert.ok(Math.abs(kr.rockAt(...target)-68)<.001,'the island stands before the lantern arrives');
      const survey=kr.rockAt(...target);
      assert.ok(pos.equals(before));
      assert.equal(kr.rockAt.samples.length,1);
      pos.set(target[0],survey,target[1]);
      tick();
      assert.equal(sent,requests+1,'the local shore reuses the island request');
      hold=false; pending.shift()();
      await until(()=>scene.children[0]!==shore);
      assert.equal(shore.parent,null);
      assert.equal(kr.rockAt.samples.length,1);
      assert.equal(kr.rockAt(...target),survey,'same ridge before and after the light arrives');
      assert.equal(pos.y,survey);
      go(35.1577,129.0592); gone();
      assert.equal(kr.rockAt,undefined);
      pos.copy(before);
      await prepare(...target,()=>true);
      assert.ok(pos.equals(before),'do not move the visitor while preparing the island');
      assert.ok(Math.abs(kr.rockAt(...target)-68)<.001,'the first walking frame starts on the rock');
      pos.set(target[0],kr.rockAt(...target),target[1]);
      tick(); await expect('oryukdo');
      assert.equal(sent,requests+2,'the street tick keeps the prepared island');
      assert.equal(prepare(...target,()=>true),undefined);
      go(35.1577,129.0592); gone();
      assert.equal(kr.rockAt,undefined);
    }
    along(islandLight,red,881); await expect();
    pos.set(189639.395355,149.4,274528.45885);
    g.st.tpFrom=arrival(); tick(); await expect('oryukdo');
    assert.ok(Math.abs(pos.y-68)<.001,'a direct arrival waits for the rock');
    g.st.tpFrom=null;
    const firstLight=scene.children[0];
    assert.ok(Math.abs(kr.rockAt(189639.395355,274528.45885)-68)<.001);
    assert.ok(firstLight.geometry.getAttribute('aRoughness'));
    assert.equal(owner.solids.list.length,1);
    along(islandLight,red,1004); await expect('oryukdo');
    assert.equal(scene.children[0],firstLight);
    along(islandLight,red,1006); await expect(); gone();
    assert.equal(kr.rockAt,undefined);
    go(...islandLight); await expect('oryukdo');
    assert.notEqual(scene.children[0],firstLight);
    assert.ok(kr.rockAt);
    g.st.metro={}; tick(); gone();
    assert.equal(kr.rockAt,undefined);
    g.st.metro=null;
    const harbour=['line0','silo'];
    along(stage,east,616); await expect(...harbour,...island);
    assert.equal(owner.solids.list.length,1);
    assert.equal(owner.solids.list[0].parts.length,20);
    assert.equal(owner.extra.length,757+17);
    go(...east); await expect(...harbour,'line1','line3');
    along(east,stage,1004); await expect(...harbour,...island);
    along(east,stage,1031); await expect('wolmi',...island);
    go(37.4766217,126.6018494); await expect(...harbour,...island);
    go(37.4722243,126.5989266); await expect('wolmi',...island);
    go(37.471897,126.6047035); await expect(...harbour,...island);
    // The port remains in sight from the lookout even outside its own
    // radius. Dropping the eastern stretch must leave the port intact.
    g.ensureLandmarks=async()=>({get: () => null});
    go(37.4696027,126.6053179); await expect(...harbour,...island);
    g.st.metro={}; tick(); gone();
    g.st.metro=null; tick(); await expect('silo',...island);
    assert.equal(owner.solids.list[0].parts.length,20);
    const port=[37.4764053,126.6079051];
    go(...port); await expect(...harbour,...island);
    assert.equal(owner.solids.list[0].parts.length,20);
    along(port,stage,698); await expect('silo',...island);
    along(port,stage,702); await expect(...island);
    assert.equal(owner.solids.list.length,0);
    along(port,stage,580); await expect(...island);
    along(port,stage,562); await expect(...harbour,...island);
    const before=scans;
    go(35.1577,129.0592); gone();
    assert.equal(scans,before+1,'one pass removes all four stretches and the port');
    lighthouse();
    await until(()=>scene.children.length===1);
    kit.dispose(); kit.dispose();
    gone();
    assert.ok(!scene.userData.nearby);
    assert.ok(!scene.userData.prepareCoast);
    console.log('Coast worker passed', { built, visits:watched.size, tidied, peak, bytes });
  } finally {
    kit?.dispose();
    await job?.terminate();
    delete globalThis.__game;
    delete globalThis.Worker;
  }
}
