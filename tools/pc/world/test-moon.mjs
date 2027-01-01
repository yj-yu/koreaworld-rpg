// Sample the original cloud fade, real sun/moon clock and telescope.
import assert from 'node:assert/strict';
import { readFileSync,writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout } from 'node:timers/promises';
import { Scene,PerspectiveCamera } from '../../../src/three-ns.js';
import { createMoonDisc,MOON_D,MOON_DEG } from '../../../src/moon-disc.js';
import { nightMoon } from '../../../src/sun-pos.js';
import { frameWriter,capabilities } from './layers.mjs';
import { worldFrame } from './frame.mjs';
import { installMoon,orientation } from './moon.mjs';

export async function checkMoon(dir,session,game,cast) {
  const lat=37.57,lon=126.98,scene=new Scene(),camera=new PerspectiveCamera();
  const body=createMoonDisc(camera);
  scene.add(body.mesh);
  const observe=(day,k=1)=>{
    const moon=nightMoon(lat,lon,Date.UTC(2026,11,day,3),22);
    body.set(moon,k);
    return worldFrame({...game,scene,env:{tod:'night',sun:{h:22,lat,lon,moon}}});
  };
  const view=frameWriter(dir,session),stale=frameWriter(dir,session);
  try {
    await Promise.all([view.prepare(cast),stale.prepare(cast)]);
    const ack=Buffer.alloc(12);
    ack.write('KXA1');ack.writeUInt32LE(session,4);ack.writeUInt32LE(capabilities.atmosphere,8);
    writeFileSync(join(dir,'Features.kxl'),ack);
    ack.write('KXB1');ack.writeUInt32LE(1024,8);ack.writeUInt32LE(session+1,4);
    writeFileSync(join(dir,'Features2.kxl'),ack);
    assert.equal(observe(24).sky.lunar,undefined);
    installMoon();
    const full=observe(24),row=full.sky.lunar;
    assert.ok(row[6]>.98 && row[3]===1);
    const base=stale.write(full,84);
    assert.ok(!stale.moon && !base.includes('LUN1'));
    ack.writeUInt32LE(session,4);
    writeFileSync(join(dir,'Features2.kxl'),ack);
    const plain=view.write(full,84);
    assert.ok(view.moon && plain.length===base.length+44);
    const at=plain.indexOf('LUN1')+8;
    assert.equal(at,plain.length-36);
    assert.equal(plain.readUInt32LE(at),0);
    assert.equal(plain.readFloatLE(at+4),MOON_D);
    assert.ok(Math.abs(plain.readFloatLE(at+8)-MOON_D*Math.tan(MOON_DEG*Math.PI/360))<.0001);
    writeFileSync(join(dir,'PlainMoon.kxl'),plain);
    for (const bad of [null,[],[...row,0],row.map(()=>0),row.map(()=>NaN),[row[0],91,...row.slice(2)]]) {
      assert.equal(orientation(bad),undefined);
      assert.deepEqual(view.write({...full,sky:{...full.sky,lunar:bad}},84),base);
    }
    async function painted(frame) {
      const end=Date.now()+10000;
      do {
        const packet=view.write(frame,84);
        if (packet.indexOf('LUN1')+8===at && packet.readUInt32LE(at)) return packet;
        await setTimeout(10);
      } while (Date.now()<end);
      assert.fail('No painted moon');
    }
    const detail=await painted(full);
    const plate=readFileSync(join(dir,'Moon.kml'));
    assert.equal(plate.length,221200);
    assert.equal(detail.readUInt32LE(at),plate.readUInt32LE(8));
    assert.deepEqual(detail.subarray(at+4),plain.subarray(at+4));
    assert.deepEqual(view.write(full,84),detail);
    writeFileSync(join(dir,'Full.kxl'),detail);
    writeFileSync(join(dir,'Full.kml'),plate);
    const cloud=view.write(observe(24,.25),84);
    assert.equal(cloud.readFloatLE(at+12),.25);
    assert.equal(cloud.readUInt32LE(at),detail.readUInt32LE(at));
    const half=observe(16);
    assert.ok(Math.abs(half.sky.lunar[6])<.5);
    assert.equal(view.write(half,84).readUInt32LE(at),0);
    const changed=await painted(half);
    assert.notEqual(changed.readUInt32LE(at),detail.readUInt32LE(at));
    assert.notDeepEqual(readFileSync(join(dir,'Moon.kml')).subarray(16),plate.subarray(16));
    assert.ok(!view.write(observe(9),84).includes('LUN1'));
    assert.ok(!view.write(worldFrame(game),84).includes('LUN1'));
  } finally {
    delete globalThis.__koopMoon;
    body.dispose();
    await Promise.all([view.close(),stale.close()]);
  }
}
