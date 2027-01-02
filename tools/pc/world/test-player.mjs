// Exercise the native input protocol in a new isolated session per place.
// The large optional sweep needs the game data but no desktop, browser or UE.
import assert from 'node:assert/strict';
import { mkdtempSync,readFileSync,rmSync,mkdirSync,copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join,resolve } from 'node:path';
import { Worker,isMainThread,parentPort,workerData } from 'node:worker_threads';
import { places } from './visits.mjs';
import { landmarks } from './landmarks.mjs';
import { origin,previewClient } from './player.mjs';
import { walks } from './palace-walk.mjs';
import { openPhysics } from './physics.mjs';
import { driverReferences } from './models.mjs';
import { control } from './control.mjs';
import { publish,keys as codes } from './protocol.mjs';

async function visit({place,vehicle,weather,index,capture}) {
  const folder=mkdtempSync(join(tmpdir(),'KO-OP movement '));
  let play;
  try {
    const start=origin({place});
    const utcMs=Date.parse('2026-12-15T03:30:00Z')+index*3600000;
    play=await openPhysics({...start,utcMs,weather});
    const game=control(play,folder,vehicle);
    const packet=Buffer.alloc(24);
    packet.write('KWI2');
    packet.writeUInt32LE(game.session,4);
    let sequence=0,now=0;
    const save=name=>{
      if (capture) copyFileSync(join(folder,'Latest.kwf'),join(capture,place+'-'+name+'.kwf'));
    };
    async function step(count,...keys) {
      packet.writeUInt32LE(++sequence,8);
      packet.writeUInt32LE(keys.reduce((bits,k)=>bits|(1<<codes.indexOf(k)),0),12);
      publish(join(folder,'Keys.kwi'),packet);
      const view=await game.tick(now+=count*1000/60);
      assert.ok(view);
      const latest=readFileSync(join(folder,'Latest.kwf'));
      assert.equal(latest.toString('ascii',0,4),'KWF4');
      assert.equal(latest.readUInt32LE(4),game.session);
      return view;
    }
    const first=await game.tick(now);
    const before=play.st.pos.clone();
    if (start.onFoot) {
      assert.ok(Math.abs(play.st.camYaw-(start.yaw-Math.PI))<1e-6);
      if (start.faceLandmark) assert.ok(play.st.camPitch<0 && play.st.camPitch>-.3);
      let rise=0;
      const frames=({'deoksu-bridge':32,hyangwonjeong:28,donhwamun:48,'daehanmun-gate':28,
        'seokjojeon-garden':23,'seokjojeon-basin':19})[place]??18;
      for (let i=0;i<frames;++i) {
        const y=play.st.pos.y;
        await step(10,'KeyW','ShiftLeft');
        rise=Math.max(rise,Math.abs(play.st.pos.y-y));
      }
      const p=play.st.pos,dx=p.x-before.x,dz=p.z-before.z;
      const walk=dx*Math.sin(start.yaw)+dz*Math.cos(start.yaw);
      assert.ok(Math.abs(walk-frames*5/6)<.12 && Math.abs(dx*Math.cos(start.yaw)-dz*Math.sin(start.yaw))<.2);
      assert.ok(play.st.onGround && rise<.42,JSON.stringify({place,walk,rise,p,onGround:play.st.onGround}));
      assert.ok(Math.abs(p.y-play.ground.surfaceAt(p.x,p.z,p.y,1.2))<.05);
      save('walk');
      return {place,tile:first.tile,walk,rise};
    }
    if (start.faceLandmark) {
      const east=before.x-start.x,south=before.z-start.z;
      assert.ok(Math.hypot(east,south)>1);
      assert.ok(Math.abs(play.st.camYaw-Math.atan2(east,south))<1e-6);
    }
    packet.writeUInt32LE(122,16);
    const yaw=play.st.camYaw;
    await step(10,'KeyW');
    assert.notEqual(play.st.camYaw,yaw);
    const walk=play.st.pos.distanceTo(before);
    assert.ok(walk>0);
    save('walk');
    await step(1,'KeyF');
    assert.equal(play.st.mode,'drive','missing road near '+place);
    await step(1,'KeyF');
    assert.equal(play.st.mode,'drive','holding F must not close the car');
    const parked=play.st.pos.clone();
    const after=await step(16,'KeyW');
    const distance=play.st.pos.distanceTo(parked);
    assert.equal(after.player.vehicle,vehicle);
    assert.ok(after.player.rig && Math.abs(after.player.rig.spin)>0 && distance>0);
    save('drive');
    const turn=await step(10,'KeyA','Space');
    assert.equal(turn.player.rig.brake,1);
    assert.ok(Math.abs(turn.player.rig.steer)>0);
    save('brake');
    await game.tick(now+=600);
    assert.equal(play.keys.size,0);
    await step(1,'KeyF');
    assert.equal(play.st.mode,'walk');
    const takeoff=await step(1,'KeyG');
    assert.equal(takeoff.player.model,'sky_suit');
    assert.ok(takeoff.player.thrust<.1,"the jets build up");
    await step(12,'KeyG','Space');
    assert.equal(play.st.mode,'fly','holding G must not retract the suit');
    const lift=await step(18,'Space','ShiftLeft');
    assert.ok(lift.player.thrust>0 && Math.abs(lift.player.pitch)<.05);
    save('lift');
    const forward=await step(16,'KeyW','Space');
    assert.ok(forward.player.thrust>0 && forward.player.pitch>0);
    save('flight');
    await step(1,'KeyG');
    assert.equal(play.st.mode,'walk');
    assert.equal(play.frame().player.thrust,0);
    await game.release();
    if (place==='campus') {
      assert.equal(play.ground.ready(0,0),false);
      play.flyTo(0,0);
      await play.step(1);
      assert.ok(play.autoFly.on && play.st.mode==='fly');
      // The browser's flight camera: a wider lens at speed, closer to the suit and further above it.
      const seen=()=>{
        const {camera:c,player:p}=play.frame(),[x,y,z]=c.position.map((v,i)=>v-p.position[i]-(i===1?1.6:0));
        return {fov:c.verticalFov,far:Math.hypot(x,y,z)*Math.tan(c.verticalFov*Math.PI/360),rise:y/Math.hypot(x,y,z)};
      };
      const slow=seen();
      await play.step(420);
      const fast=seen();
      assert.ok(play.autoFly.on && play.st.flyVel.length()>70);
      assert.ok(fast.fov>slow.fov+1 && fast.far<slow.far*.85 && fast.rise>slow.rise+.15,JSON.stringify({slow,fast}));
      assert.deepEqual(seen(),fast,'reading a frame does not move the camera');
    }
    assert.ok(play.ground.chunks.size<=9 && play.ground.tiles.size<=4);
    assert.ok(!globalThis.document && !globalThis.window);
    return {place,vehicle,weather,tile:first.tile,walk,distance};
  } finally {
    play?.close();
    rmSync(folder,{recursive:true,force:true});
  }
}

if (!isMainThread) parentPort.postMessage(await visit(workerData));
else {
  assert.equal(previewClient({editor:'UE'}),undefined);
  for (const key of ['editor','client','graphics'])
    assert.throws(()=>previewClient({godot:true,[key]:'UE'}),/Choose --godot or Unreal/);
  assert.throws(()=>previewClient({godot:true},import.meta.dirname),/pc:sync/);
  assert.throws(()=>origin({place:'bad'}));
  assert.throws(()=>origin({place:'busan',lat:'35',lon:'129'}));
  assert.throws(()=>origin({lat:'0',lon:'0'}));
  for (const id of ['songdo-campustown-rise-a','bosingak','daehanmun','changdeokgung-donhwamun']) {
    const {x,z}=landmarks.find(row=>row.id===id);
    assert.deepEqual(origin({place:id}),{x,z,street:true,faceLandmark:true});
    assert.throws(()=>origin({place:id,lat:'35',lon:'129'}));
  }
  const cars=Object.keys(await driverReferences()).sort();
  const all=process.argv.includes('--all');
  const capture=process.argv.includes('--capture') ? resolve('out/pc-motion') : null;
  if (capture) mkdirSync(capture,{recursive:true});
  const routes=['campus',...places.map(p=>p.key)];
  // Explicit identifiers exercise one actual site. Keep --all limited to
  // the existing inspection route unless a site was requested by name.
  for (const key of process.argv.slice(2)) if (!key.startsWith('--') && !routes.includes(key)) {
    assert.ok(walks.includes(key) || landmarks.some(row=>row.id===key),'Unknown browser landmark '+key);
    routes.push(key);
  }
  const selected=all?routes:routes.filter(k=>process.argv.slice(2).includes(k));
  if (!selected.length) selected.push('campus');
  const failed=[];
  for (const place of selected) {
    const index=routes.indexOf(place);
    const workerData={place,vehicle:place==='campus'?'sedan_c':cars[(index-1)%cars.length],
      index,weather:['clear','rain','ice','snow'][index%4],capture};
    try {
      const result=await new Promise((ok,fail)=>{
        const w=new Worker(new URL(import.meta.url),{workerData});
        let result;
        w.once('message',r=>{result=r;});
        w.once('error',fail);
        w.once('exit',code=>code || !result ? fail(Error('Incomplete replay')) : ok(result));
      });
      console.log('[PASS]',JSON.stringify(result));
    } catch(e) {
      console.error('[FAIL]',place,workerData.vehicle,e);
      failed.push(place);
    }
  }
  assert.deepEqual(failed,[]);
  console.log('Local movement sessions',selected.length);
}
