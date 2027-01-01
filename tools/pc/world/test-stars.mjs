import assert from 'node:assert/strict';
import { readFileSync,writeFileSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from '../../../src/three-ns.js';
import { createStarSky,EXT_K } from '../../../public/lib/star-sky.js';
import { nightMoon } from '../../../src/sun-pos.js';
import { frameWriter,capabilities } from './layers.mjs';
import { worldFrame } from './frame.mjs';
import { installStars } from './stars.mjs';

export async function checkStars(dir,session,game,cast) {
  const data=JSON.parse(readFileSync(new URL('../../../public/data/stars-bsc5.json',import.meta.url)));
  const sky=createStarSky(THREE,data),scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera();
  scene.add(sky.points);
  const view=frameWriter(dir,session),legacy=frameWriter(dir,session);
  const observe=(lat,lon,h,day=9)=>{
    const moon=nightMoon(lat,lon,Date.UTC(2026,11,day,3),h);
    sky.set({at:moon.at,lat,lon,moon,sunAlt:moon.sunAlt,k:1});
    sky.frame(camera);
    return worldFrame({...game,scene,env:{tod:'night',sun:{h,lat,lon,moon}}});
  };
  try {
    await Promise.all([view.prepare(cast),legacy.prepare(cast)]);
    const ack=Buffer.alloc(12);
    ack.write('KXA1');ack.writeUInt32LE(session,4);ack.writeUInt32LE(capabilities.atmosphere,8);
    writeFileSync(join(dir,'Features.kxl'),ack);
    ack.write('KXB1');ack.writeUInt32LE(2048,8);
    writeFileSync(join(dir,'Features2.kxl'),ack);
    assert.equal(observe(37,128,22).sky.stars,undefined);
    installStars();
    const city=observe(37.5665,126.978,22),first=city.sky.stars;
    const plain=view.write(city,7);
    assert.ok(view.stars && !plain.includes('AST1'));
    ack.writeUInt32LE(session+1,4);
    writeFileSync(join(dir,'Features2.kxl'),ack);
    assert.deepEqual(legacy.write(city,7),plain);
    assert.equal(legacy.stars,undefined);
    let reads=0;
    const read=id=>{reads++;return globalThis.__koopStarTable(id);};
    const ready=view.stars.request(first,read);
    assert.equal(view.stars.request(first,read),undefined);
    await ready;
    assert.equal(first.count,data.s.length/4);
    const table=readFileSync(join(dir,'Stars.bsc'));
    assert.equal(table.length,16+28*first.count);
    assert.equal(table.readUInt32LE(4),session);
    assert.equal(globalThis.__koopStarTable(first.revision+1),undefined);
    const lit=view.write(city,7);
    assert.equal(lit.length,plain.length+212);
    assert.equal(lit.indexOf('AST1'),plain.length);
    assert.equal(lit.readUInt32LE(plain.length+12),first.count);
    for (const bad of [{count:0},{revision:0},{frame:first.frame.slice(1)},
      ...[0,1,2,3,5,11,14,18].map(i=>({frame:first.frame.with(i,NaN)}))]) {
      assert.equal(view.stars.block({...first,...bad}),undefined);
    }
    const records=[];
    // Independent matrix-vector projection of the actual geometry.
    const locations=[[37.5665,126.978],[33.45,126.57],[37,130.5],[38,128.1],[42.6,129.8]];
    for (const [lat,lon] of locations) for (const day of [9,24]) for (const h of [19,22,2]) {
      const frame=observe(lat,lon,h,day);
      view.stars.request(frame.sky.stars,read);
      const rows=view.stars.block(frame.sky.stars);
      assert.ok(rows?.length===204);
      const g=sky.points.geometry.attributes,p=new THREE.Vector3(),hits=[];
      const n=sky.points.material.uniforms.uN.value;
      const clock=sky.points.material.uniforms.uT.value;
      for (let i=0;i<g.position.count;i++) {
        p.fromBufferAttribute(g.position,i).transformDirection(sky.points.matrixWorld);
        const m=g.aV.getX(i),d=n-m-EXT_K*(1/Math.max(.035,p.y)-1);
        if (p.y<.035 || d<=-.2) continue;
        hits.push(i,-p.z,p.x,p.y,1.4+.5*Math.min(7,Math.max(0,d)),
          Math.min(1,(d+.2)/1.2),Math.min(.45,.06/p.y));
      }
      assert.equal(clock,frame.sky.stars.frame[3]);
      const head=Buffer.alloc(4);
      head.writeUInt32LE(hits.length/7);
      records.push(rows,head,Buffer.from(Float32Array.from(hits).buffer));
    }
    assert.equal(reads,1);
    assert.deepEqual(readFileSync(join(dir,'Stars.bsc')),table);
    writeFileSync(join(dir,'Night.kxl'),lit);
    writeFileSync(join(dir,'StarSamples.bin'),Buffer.concat(records));
    sky.setK(0);
    assert.equal(globalThis.__koopStars(scene),undefined);
    sky.set(null);
    assert.equal(globalThis.__koopStars(scene),undefined);
    assert.ok(!view.write(worldFrame(game),7).includes('AST1'));
  } finally {
    delete globalThis.__koopStars;
    delete globalThis.__koopStarTable;
    sky.dispose();
    await Promise.all([view.close(),legacy.close()]);
  }
}
