// Manual test with the real browser, ticket readers, transfer, timetable,
// service doors and destination stamp. No scene meshes in source control.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
import { Vector3, Quaternion } from 'three';
import { localOnly, playGame } from './session.mjs';
import { QUEST } from '../life-state.mjs';
import { taxiTrip } from './work-trip.mjs';
import { metroTrip } from './metro-trip.mjs';
import { installScenes } from './scene-source.mjs';
import { sceneFiles } from './scenes.mjs';
import { worldFrame } from './frame.mjs';
import { encodeFrame } from './protocol.mjs';
import { installBody } from './link.mjs';
import { enableCloseups, closeups } from './nearby.mjs';
import { faceBlock } from './faces.mjs';
import { withLayers, nearBlock, gaitBlock } from './layers.mjs';

const stages=['entry','paid','passage','closed','open','aboard','moving','arrival','alight','exit'];

// Get reference points from Three, before coordinate conversion, using
// the world matrix of each rendered instance. Include offset geometry.
async function measureScene() {
  const g=window.__game,t=g.st.metro,T=g.THREE;
  t.draw();
  const view=t.cross?.view||t.view;
  const points=[],prints=[];
  const transform=new T.Matrix4();
  view.scene.updateMatrixWorld();
  view.scene.traverseVisible(mesh=>{
    if (!mesh.isMesh || !mesh.material?.visible || mesh.material.opacity<=.01) return;
    const p=mesh.geometry.attributes.position;
    if (!p || !p.count) return;
    if (mesh.name==='metro-hall-prints') {
      const map=mesh.material.map,c=map?.image,uv=mesh.geometry.attributes.uv;
      if (!map?.isCanvasTexture || c?.tagName!=='CANVAS' || c.isConnected!==false ||
          c.width!==1024 || c.height!==560) throw Error('Unexpected fare hall sheet');
      const rgba=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
      const slot=points.length,coords=Array.from({length:p.count},(_,i)=>
        [uv.getX(i),Math.fround(map.flipY?1-uv.getY(i):uv.getY(i))]);
      const indices=Array.from(mesh.geometry.index.array);
      prints.push(crypto.subtle.digest('SHA-256',rgba).then(hash=>
        ({slot,coords,indices,digest:Array.from(new Uint8Array(hash))})));
    }
    const instances=mesh.isInstancedMesh?mesh.count:1;
    for (let i=0;i<instances;i++) {
      if (mesh.isInstancedMesh) {
        mesh.getMatrixAt(i,transform);
        transform.premultiply(mesh.matrixWorld);
      } else transform.copy(mesh.matrixWorld);
      // One source track may need multiple uploads. Check each boundary
      // against the original, unsplit geometry in station coordinates.
      const span=mesh.name==='metro-track'?30720:p.count;
      for (let first=0;first<p.count;first+=span) {
        const count=Math.min(p.count-first,span);
        const at=[0,Math.floor(count/2),count-1].map(j=>
          new T.Vector3().fromBufferAttribute(p,first+j).applyMatrix4(transform).toArray());
        points.push([count,at]);
      }
    }
  });
  return {points,prints:await Promise.all(prints),inside:!!t.ride,doors:t.ride?.doors,kmh:t.ride?.speed,street:!!t.streetView,
    guests:window.__koopScenes.guests.length};
}

function verifyPositions(folder,block,reference,tile,assets,prints) {
  const count=block.readUInt32LE(4);
  assert.equal(count,reference.length);
  let worst=0;
  const v=new Vector3(),q=new Quaternion();
  for (let i=0;i<count;i++) {
    const offset=16+i*64,id=block.readUInt32LE(offset+4);
    if (!assets.has(id)) assets.set(id,readFileSync(join(folder,'Scene_'+id+'.ksb')));
    const mesh=assets.get(id);
    const f=index=>block.readFloatLE(offset+index*4);
    const n=mesh.readUInt32LE(4);
    assert.equal(n,reference[i][0]);
    q.set(f(7),f(8),f(9),f(10)).normalize();
    let k=0;
    for (const j of [0,Math.floor(n/2),n-1]) {
      const [x,y,z]=reference[i][1][k++];
      const p=16+j*56;
      v.set(mesh.readFloatLE(p)*f(11),mesh.readFloatLE(p+4)*f(12),mesh.readFloatLE(p+8)*f(13));
      v.applyQuaternion(q);
      const mm=10*Math.hypot(v.x+f(4)+(z-tile[1]*1000)*100,
        v.y+f(5)-(x-tile[0]*1000)*100,v.z+f(6)-y*100);
      assert.ok(Number.isFinite(mm) && mm<1,'Instance drift in mm: '+mm);
      worst=Math.max(mm,worst);
    }
  }
  // Position samples alone cannot detect a missing fare notice, a flipped
  // sheet or two machines addressing each other's printed labels.
  for (const {slot,coords,indices,digest} of prints) {
    const offset=16+slot*64,mesh=assets.get(block.readUInt32LE(offset+4));
    assert.equal(block.readUInt32LE(offset+12),3);
    const pixels=readFileSync(join(folder,'Scene_'+block.readUInt32LE(offset+8)+'.ksb'));
    assert.equal(pixels.toString('ascii',0,4),'KSG1');
    assert.deepEqual([4,8,12].map(i=>pixels.readUInt32LE(i)),[1024,560,4]);
    assert.deepEqual(createHash('sha256').update(pixels.subarray(16)).digest(),Buffer.from(digest));
    assert.equal(mesh.readUInt32LE(4),coords.length);
    assert.equal(mesh.readUInt32LE(8),indices.length);
    for (const [i,uv] of coords.entries()) {
      const at=16+i*56+24;
      assert.deepEqual([mesh.readFloatLE(at),mesh.readFloatLE(at+4)],uv);
    }
    for (const [i,index] of indices.entries()) assert.equal(mesh.readUInt32LE(16+56*coords.length+4*i),index);
  }
  return {points:count*3,worst};
}

export async function ride(exe,folder) {
  const {url,close}=await playGame();
  let browser;
  try {
    browser=await chromium.launch({executablePath:process.env.CHROME_PATH || undefined,
      args:['--use-gl=angle','--use-angle=swiftshader-webgl','--enable-unsafe-swiftshader']});
    const page=await browser.newPage({viewport:{width:960,height:600},locale:'ko-KR',
      timezoneId:'Asia/Seoul',reducedMotion:'reduce'});
    const errors=[],external=[];
    page.on('pageerror',err=>errors.push(err.message));
    await localOnly(page,url,external);
    page.setDefaultTimeout(240000);
    await page.addInitScript(()=>{localStorage.setItem('seoulworld.ui.v1',JSON.stringify({guide:1}));});
    // Stay on the documented offline clock for the synchronous service
    // replay. Delayed captures must not inject a new HTTP clock sample.
    await page.route('**/data/subway-meta.json',r=>r.request().method()==='HEAD'
      ? r.fulfill({status:200,headers:{date:'invalid'},body:''}) : r.fallback());
    await page.goto(url+'?lang=ko',{waitUntil:'domcontentloaded'});
    await page.waitForFunction(()=>window.__game && document.querySelector('#start').style.display==='block');
    await page.evaluate(()=>{
      window.__game.env.setQuality('low');
      window.__game.renderer.setPixelRatio(.25);
    });
    await page.click('#start');
    await page.waitForFunction(()=>window.__game.worldFrames>1 &&
      getComputedStyle(document.querySelector('#loading')).display==='none');
    if (await page.locator('#uc-skip').isVisible()) await page.click('#uc-skip');
    await page.evaluate(async()=>{
      window.__loopHook=()=>{};
      const g=window.__game;
      await Promise.all([g.ensureInteract(),g.ensureQuests(),g.ensureSubway(),g.ensureNpc()]);
      if (g.st.mode!=='walk') g.setMode('walk');
      await g.safeTeleport(0,0,'서울 시청',37.5665,126.978);
      g.tick(10,1/60);
    });
    const income=await page.evaluate(taxiTrip,{quest:QUEST});
    assert.equal(income.completed,1);
    await page.evaluate(installBody);
    assert.equal(await page.evaluate(enableCloseups),true);
    assert.equal(await page.evaluate(installScenes),true);
    const fitted=closeups(folder,775,'ultra');
    const files=sceneFiles(folder,page),assets=new Map();
    let visits=0,points=0,worst=0,crowd=0,portraits=0,shut;
    await page.exposeFunction('__koopStage',async label=>{
      assert.equal(label,stages[visits]);
      if (!visits) await page.evaluate(worldFrame);
      const ref=await page.evaluate(measureScene);
      const now=await page.evaluate(worldFrame);
      const sample=now.secondary;
      assert.ok(sample?.rows?.length>1,label);
      files.frame(sample);
      await files.pending;
      const block=files.frame({...sample,pending:false});
      assert.equal(block.readUInt32LE(4),sample.rows.length,label);
      if (label==='entry') assert.equal(ref.prints.length,1,'Missing fare hall notices');
      const match=verifyPositions(folder,block,ref.points,now.tile,assets,ref.prints);
      points+=match.points;
      worst=Math.max(worst,match.worst);
      if (ref.street) assert.ok(sample.flags&1);
      if (!(sample.flags&1)) {
        assert.ok(now.actors.every(a=>a[1]==='citizen'));
        assert.ok(!now.rides && !now.activity);
        crowd=Math.max(crowd,now.actors.length);
      }
      const aboard=label==='aboard'||label==='moving'||label==='arrival';
      assert.equal(ref.inside,aboard);
      if (label==='moving') assert.ok(ref.kmh>0 && !ref.doors);
      if (label==='arrival' || label==='aboard') assert.equal(ref.doors,1);
      if (label==='closed') shut=block;
      if (label==='open') {
        // A change of destination text alone cannot count as door motion.
        const closed=new Map();
        for (let at=16;at<shut.length;at+=64)
          closed.set(shut.readUInt32LE(at),shut.subarray(at+16,at+28));
        let shifts=0;
        for (let at=16;at<block.length;at+=64) {
          const old=closed.get(block.readUInt32LE(at));
          if (old && !old.equals(block.subarray(at+16,at+28))) shifts++;
        }
        assert.ok(shifts>=2,'No visible door movement');
      }
      const layers={SCN1:block};
      if (now.gait?.length) {
        layers.GAI1=gaitBlock(now);
        layers.FAC1=faceBlock(now);
      }
      if (!(sample.flags&1) && now.candidates?.length && !portraits) {
        const choices=now.candidates;
        const read=token=>page.evaluate(t=>window.__game.residentBody.street.read(t),token);
        // Allow the regular 200 ms camera dwell, then wait for one worker.
        await fitted.advance(now,0,read);
        now.candidates=choices;
        await fitted.advance(now,250,read);
        await fitted.idle();
        now.candidates=choices;
        await fitted.advance(now,300,read,false);
        if (now.near?.length) {
          portraits+=now.near.length;
          layers.NAR1=nearBlock(now);
        }
      }
      const wire=withLayers(encodeFrame(now,775,++visits),layers);
      writeFileSync(join(folder,label+'.kwf'),wire);
      console.log('Station',label,sample.rows.length,'draws',ref.guests,'guests');
    });
    try {
      const trip=await page.evaluate(metroTrip,{quest:QUEST,inspect:true});
      assert.equal(visits,stages.length);
      assert.ok(portraits>0 && crowd>0 && trip.fare>0 && trip.error<60);
      const after=await page.evaluate(worldFrame);
      assert.ok(!after.secondary);
      assert.deepEqual(errors,[]);
      assert.deepEqual(external,[]);
      execFileSync(exe,[folder,...stages],{stdio:'inherit'});
      console.log('Metro source',trip,{points,worstMillimetres:worst,crowd,portraits,bytes:files.bytes,...files.transfer});
    } finally {
      await Promise.all([files.close(),fitted.close()]);
      assert.ok(!readdirSync(folder).some(f=>f.endsWith('.ksb')));
    }
  } finally {
    try { await browser?.close(); } finally { await close(); }
  }
}
