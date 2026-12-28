// node tests/gangneung-arts-entrances.mjs
// Use a small window of processed game heights, in dm, before the apron cut.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { terracePads } from '../src/korea-stream.js';
import { approach } from './lib/landmark-walk.mjs';
import { checkCameras } from './lib/door-camera.mjs';
import { readParts } from './lib/packed-surfaces.mjs';

const id = 'culture-gangneung-arts';
const x0=169150, z0=-22880, nx=14, nz=15;
const detailed=[
  378,378,377,377,375,372,364,359,362,372,379,382,383,385,
  382,382,382,382,380,379,375,371,374,380,382,384,384,385,
  386,386,386,386,386,385,385,385,385,385,386,387,387,387,
  395,395,395,395,395,395,395,395,394,393,392,391,390,389,
  404,404,404,404,404,404,404,404,402,400,397,391,391,391,
  416,416,416,416,415,415,414,413,410,406,403,394,391,391,
  428,428,427,427,426,425,424,422,417,412,407,398,391,390,
  442,441,440,439,437,435,432,430,424,418,412,401,393,390,
  457,456,454,452,448,445,441,438,431,424,415,405,398,392,
  468,466,463,460,455,450,446,441,434,428,420,411,405,398,
  479,476,471,467,462,456,450,444,438,431,424,416,408,402,
  486,481,475,470,464,457,451,445,439,432,426,420,409,403,
  493,486,479,473,466,458,452,445,439,434,428,422,415,408,
  499,489,481,475,463,454,448,442,440,435,429,424,417,410,
  508,495,484,477,465,456,448,442,440,436,430,425,418,411,
];
const offline=[
  265,264,263,262,260,259,258,257,255,254,253,252,250,249,
  265,264,263,261,260,259,258,256,255,254,252,251,250,249,
  265,264,262,261,260,258,257,256,255,253,252,251,250,248,
  264,263,262,261,259,258,257,256,254,253,252,251,249,248,
  264,263,262,260,259,258,256,255,254,253,251,250,249,248,
  264,262,261,260,259,257,256,255,254,252,251,250,249,247,
  263,262,261,260,258,257,256,255,253,252,251,249,248,247,
  263,262,261,259,258,257,255,254,253,252,250,249,248,247,
  263,261,260,259,258,256,255,254,253,251,250,249,248,246,
  262,261,260,259,257,256,255,254,252,251,250,248,247,246,
  262,261,260,258,257,256,254,253,252,251,249,248,247,246,
  262,260,259,258,257,255,254,253,252,250,249,248,247,245,
  261,260,259,258,256,255,254,253,251,250,249,247,246,245,
  261,260,258,257,256,255,253,252,251,250,248,247,246,245,
  261,259,258,257,256,254,253,252,251,249,248,247,246,244,
];
const atlas=JSON.parse(readFileSync('public/data/korea-atlas.json'));
const pads=atlas.cfg.pads.filter(([x,z,i])=>x===169 && z===-23 && i===2228);
assert.equal(pads.length,1);
const parts=await readParts(id);
assert.equal(parts.length,1);
assert.ok(parts[0].indices.length<=15012*3 && parts[0].standardCount<=9012*3);
const venue=await approach(id,x0,z0,nx,nz);
const {walk,coll,lm,world,e,probe,floor,ray,heightAt}=venue;
function citizen(u,v) {
  venue.citizen(u,v);
  const p=world(u,v), actual=lm.platformAt(...p,heightAt(...p),2.55,true);
  assert.ok(Math.abs(actual-floor(...p))<.002,'unreachable tread '+[u,v]);
}

for (const samples of [detailed,offline,detailed]) {
  const dry=samples===offline;
  const tile=new Float32Array(105*105), cover=new Uint8Array(tile.length);
  const missing=new Uint8Array(tile.length).fill(+dry);
  const idx=i=>(x0-168980)/10 + i%nx + 105*((z0+23020)/10+Math.floor(i/nx));
  const [, , anchor, cuts]=pads[0], active=new Set(samples.map((_,i)=>idx(i)));
  assert.ok(active.has(anchor) && cuts.every(([k])=>active.has(anchor+k)));
  samples.forEach((v,i)=>{ tile[idx(i)]=v/10; });
  terracePads(169,-23,tile,cover,missing,pads);
  const levels=samples.map((_,i)=>Math.round(tile[idx(i)]*10));
  assert.equal(levels.filter((h,i)=>h<samples[i]).length,dry?0:cuts.length);
  assert.ok(levels.every((h,i)=>h<=samples[i] && samples[i]-h<=15));
  const stats=venue.load(levels,dry?25.83:43.63);

  // Walk and run both ways from the road to the glazed lobby, across the
  // square and through both flights to the door behind the colonnade.
  for (const run of [false,true]) {
    for (const d of [-1.57,0,1.57]) {
      const road=[-16+d,68.92,null], court=[-16+d,21.6,0], glass=[-9.97,21.6,0];
      walk(road,court,run); walk(court,glass,run);
      walk(glass,court,run); walk(court,road,run);
    }
    for (const d of [-.77,0,.77]) {
      const corner=[-16,21.6,0], base=[-41+d,21.6,0], door=[-41+d,-2.05,2.1];
      walk(corner,base,run); walk(base,door,run);
      walk(door,base,run); walk(base,corner,run);
    }
    const west=[-16,21.6,0], bend=[-12.67,30.42,0], east=[24,30.42,0];
    walk(west,bend,run); walk(bend,east,run);
    walk(east,bend,run); walk(bend,west,run);
  }

  for (const low of [false,true]) {
    for (let v=21.8;v<65;v+=.48) for (const x of [-17.57,-16,-14.43]) probe(x,v,low);
    for (let x=-41.63;x<-9.68;x+=.26) probe(x,21.6,low);
    for (const u of [-41.77,-41,-40.23]) {
      for (let j=0;j<6;j++) probe(u,17-(j+.5)*.5,low);
      for (let j=0;j<8;j++) probe(u,8.4-(j+.5)*.475,low);
      for (const v of [-2,1.2,3.7,9.85,12.7,13.81,19.54]) probe(u,v,low);
    }
    for (let x=-12.7;x<25.3;x+=.4) probe(x,30.42,low);
    // Check the actual faces on both ranges, including the deep vestibule.
    assert.ok(Math.abs(ray(-10.12,1.62,21.1,1,0,0,low)-1)<.05);
    assert.ok(Math.abs(ray(-41.35,3.7,-1.96,0,0,-1,low)-1)<.05);
  }
  // The nearby pedestrian also has to find the landing from bare terrain
  // after tiles stream in. Its search is limited to 2.55 m above grade.
  for (const u of [-41.77,-41,-40.23]) {
    for (let j=0;j<6;j++) citizen(u,17-(j+.5)*.5);
    for (let j=0;j<8;j++) citizen(u,8.4-(j+.5)*.475);
    for (const v of [-2.01,.35,3.9,9.42,13.3,18.6]) citizen(u,v);
  }
  for (const [x,z] of [[-60.81,4],[-22.2,3.1],[-16,24],[-10.04,21.6]]) citizen(x,z);
  assert.ok(stats.peak<=.151 && stats.clear>4.1 && stats.gap<.03,JSON.stringify(stats));
  for (const [u,v] of [[-41,-2.06],[-41,.44],[-41,10.2],[-10,21.6],[-16,21.6],[-16,35.2]]) {
    const at=world(u,v), y=floor(...at);
    assert.ok(!coll.push({x:at[0],z:at[1]},.35,y+.5),'blocked '+[u,v]);
    assert.ok(Math.abs(lm.platformAt(...at,y,1.2,true)-y)<.01,'missing walk surface '+[u,v]);
  }
  for (const [u,v] of [[-41,-2.85],[-9.1,21.6],[-43.11,.35],[-48.31,15.38],
                      [-33.42,13.18],[-10.3,8.6],[-2.92,29.8],[-30.6,15.5],[9,43.8]]) {
    const [x,z]=world(u,v);
    assert.ok(coll.push({x,z},.3,floor(x,z)+.5),'missing feature '+[u,v]);
  }
  console.log(dry?'offline':'detail',e.y,stats);
}
lm.dispose();
await checkCameras({[id]:{
  doors:[[-9.12,21.57,-1,0,0],[-41,-2.96,0,1,2.1]],
  posts:[[-43.11,.35,0,1,2.1],[-30.6,15.47,0,1,0],[-2.94,29.71,0,1,0]],
}});
