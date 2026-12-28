// Walk up to the closed front doors and around the bulteok shelter. Check
// player feet, a nearby citizen and the packed GLB at both draw distances.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { approach } from './lib/landmark-walk.mjs';
import { checkCameras } from './lib/door-camera.mjs';
import { id, museumAccess, pads, demY } from '../scripts/lib/haenyeo-museum.mjs';

const bytes = readFileSync('public/models/heroes/'+id+'.glb');
const doc = JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString());
const nodes = doc.nodes.filter(n => n.mesh != null);
assert.equal(nodes.length,1);
const node = nodes[0], pieces = doc.meshes[node.mesh].primitives;
assert.equal(pieces.length,1);
const primitive = pieces[0], n = doc.accessors[primitive.indices].count;
assert.ok(node.extras.everyDevice && node.extras.detailWithin === 225);
assert.ok(node.extras.standardCount > 0 && node.extras.standardCount < n && node.extras.standardCount <= 9390 && n <= 30921);
assert.ok(bytes.length < 555000 && doc.materials[primitive.material].emissiveTexture);

const { site,e,lm,coll,world,ray,heightAt,floor,load,walk,probe,citizen } =
  await approach(id,-10150,448560,10,6);
for (const [key,value] of Object.entries(museumAccess()))
  assert.deepEqual(site[key],value,'Missing site field '+key);
const standing=JSON.parse(readFileSync('public/data/world-static.json')).landmarkDemY;
assert.equal(standing[id],demY,'Idle height before streamed terrain');
const atlas=JSON.parse(readFileSync('public/data/korea-atlas.json')).cfg.pads;
assert.deepEqual(atlas.filter(([a,b,k])=>a===-11 && b===448 && k===6392),pads);
// Small windows, 10 m spacing in decimetres. Rebase the central and
// shoulder nodes exactly once before the terrain arrives at the entrance.
const detailed=[70,62,64,68,72,76,78,81,86,93,54,59,63,68,73,79,83,87,91,98,51,58,63,69,76,83,89,93,97,103,50,57,64,70,77,85,92,98,103,107,51,58,65,80,88,93,99,104,107,110,52,59,74,85,93,98,100,104,111,116];
const fallback=[27,27,27,28,28,28,29,29,29,29,28,28,28,29,29,30,30,30,30,30,29,29,30,30,30,31,31,31,31,31,30,31,31,31,32,32,32,32,33,33,31,32,32,33,33,34,34,34,34,34,33,33,34,34,35,35,35,35,36,36];
function grades(values) {
  const out=values.slice();
  for (const [tx,tz,k,points,dem] of pads) {
    if (dem && values===fallback) continue;
    const grid=i=>{
      const x=tx*1000-20+i%105*10, z=tz*1000-20+Math.floor(i/105)*10;
      assert.ok(x>=-10150 && x<=-10060 && z>=448560 && z<=448610);
      return (x+10150)/10+(z-448560);
    };
    const ref=out[grid(k)];
    for (const [i,h] of points) out[grid(k+i)]=ref+h;
  }
  return out;
}
const doors=[[.66,21.99,0,1,.235],[3.34,21.99,0,1,.235]];
const posts=[[-2.1,25.06,0,1,.075],[6.1,25.06,0,1,.075]];
for (const values of [detailed,fallback,detailed]) {
  const stats=load(grades(values),values===detailed ? 8.3 : 3.1);
  function route(p,q,y) {
    walk(p,[...q,y]);
    walk(q,p,true);
  }
  for (const x of [.66,2,3.34]) route([x,42],[x,22.52],.235);
  route([-6.14,42],[-6.14,24.05],.235);
  route([-6.14,24.05],[3.34,24.05],.235);
  route([-29,32],[30,32]);
  // The projecting west wall meets the hillside beside the passage.
  // Shoot below its former sill and at the exposed end near the lintel.
  route([-28.5,5],[-28.5,15],null);
  const aboveGround=(u,v,h)=>heightAt(...world(u,v))-e.y-site.yOff+h;
  for (const v of [6.25,9,12.38]) {
    citizen(-28.5,v);
    const [x,z]=world(-29.89,v);
    assert.ok(coll.push({x,z},.3,heightAt(x,z)+.5),'Missing west wall collision');
    for (const low of [false,true]) {
      const d=ray(-28.5,aboveGround(-29.97,v,.08),v,-1,0,0,low);
      assert.ok(Math.abs(d-1.47)<.01,'Floating west wall '+[v,low,d]);
    }
  }
  for (const low of [false,true]) {
    const d=ray(-30.11,aboveGround(-30.11,6.2,1.5),5,0,0,1,low);
    assert.ok(Math.abs(d-1.2)<.01,'Open west wall end '+[low,d]);
  }
  route([-9.9,28.4],[-15.5,28.4],.075);
  for (const x of [-6.14,.66,3.34]) {
    for (let i=0;i<38;i++) {
      const z=22.94+i*.48;
      citizen(x,z);
      for (const low of [false,true]) probe(x,z,low);
    }
  }
  for (const [u,v] of [[-18.2,28.4],[-15.5,25.7],[-7.12,27],[-5.16,26.7],[-2.1,25.06],[6.1,25.06],[-4.1,27],[11,26]]) {
    const [x,z]=world(u,v);
    assert.ok(coll.push({x,z},.3,e.y+.56),'Missing obstacle '+[u,v]);
  }
  for (const [u,v] of [[-15.5,28.4],[-16.7,29],[-12.6,28.4],[2,30.5]]) {
    citizen(u,v);
    const p=world(u,v);
    assert.ok(Math.abs(floor(...p)-e.y-.075)<.003 && floor(...p)>=heightAt(...p));
  }
  for (const [x,z,u,v,h] of doors) {
    const [a,b]=world(x-u*.07,z-v*.07);
    assert.ok(coll.push({x:a,z:b},.35,e.y+h+.5),'Crossed closed glass');
    for(const low of [false,true]) {
      const d=ray(x+u*1.5,h-site.yOff+1.44,z+v*1.5,-u,0,-v,low);
      assert.ok(Math.abs(d-1.5)<.17,'Missing glazed stop '+[x,z,low,d]);
    }
  }
  // Both stone faces are present at distance. A walker can pass through
  // the open side and straight across the shallow hearth.
  for (const low of [false,true]) {
    // The ceiling must reach the recessed glass above both doors and the
    // outside fascia, including the seam between the near panels.
    for (const u of [.66,3.34]) {
      const d=ray(u,1.835-site.yOff,24.5,0,.786598,-.617466,low);
      assert.ok(Math.abs(d-3.7249)<.01,'Open ceiling above entrance '+[u,low,d]);
    }
    const rim=ray(.237,1.6-site.yOff,26.18,0,1,0,low);
    assert.ok(Math.abs(rim-3.165)<.01,'Open canopy edge '+[low,rim]);
    const h=.61-site.yOff;
    const back=ray(-15.5,h,28.4,-1,0,0,low);
    assert.ok(back>2.13 && back<2.55,'Missing shelter '+[low,back]);
    assert.ok(ray(-15.5,h,28.4,1,0,0,low)>4,'Closed east end');
    for (const [x,z] of [[-9.9,28.4],[-12.8,28.4],[-16.6,28.4],[2,30.5]]) probe(x,z,low);
  }
  assert.ok(stats.gap<.015 && stats.clear>2.25,JSON.stringify(stats));
  console.log(id,e.y.toFixed(3),stats);
}
lm.dispose();
await checkCameras({[id]:{doors,posts,distance:2.3,open:{roof:[.95,1.12]}}});
