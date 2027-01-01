// One offline call to the same constructor used by src/main.js. Keep
// its mutable bridge registry and station cache inside the bake worker.
import { readFileSync } from 'node:fs';
import { parentPort,workerData } from 'node:worker_threads';
import { Scene } from 'three';
import { riverShows } from './han-shows.mjs';
import { setHanRiverData,setHanWaterShader } from '../../../src/hanriver.js';
import { HAN_BRIDGE_PROFILES } from '../../../src/han-geo.js';
import { buildHanRiverSystem } from '../../../src/han-river-build.js';
import { RiverGrid } from './han-grid.mjs';

const json=path=>JSON.parse(readFileSync(new URL('../../../public/'+path,import.meta.url)));
export function source() {
  const {origin}=json('chunks/manifest.json');
  const data=json('data/han-river.json');
  const {hanWater}=json('data/streamer-shaders.json');
  if (!hanWater?.beam || !data?.bridges?.length) throw Error('Missing shared Han artwork');
  setHanRiverData(data);
  setHanWaterShader(hanWater);
  const system=buildHanRiverSystem(new Scene(),origin);
  if (system.bridgeCount!==HAN_BRIDGE_PROFILES.length) throw Error('Unmatched bridge profiles');
  return system;
}

// The web builder keeps at most two nearby bridges. Some sections move
// every 100 m and expose two stations either side of the current one.
// Walk overlapping intervals in the original coordinate system, both
// approaches included. Use the union of the returned quads. Preserve
// coincident faces with different paint, normals or joints.
export function nearby(system,profiles,grid) {
  const mesh=system.group.getObjectByName('han-bridge-near'),seen=new Map();
  if (!mesh) throw Error('No near bridge layer');
  let previous,visits=0,quads=0;
  function visit(x,z) {
    system.nearAt(x,z);
    const g=mesh.geometry;
    if (!mesh.visible || g===previous) return;
    previous=g;
    visits++;
    const {position,normal,color,uv}=g.attributes;
    const ix=g.index?.array;
    if (!position || !normal || !color || !uv || !ix || ix.length%6 || ix.length/6!==position.count/4)
      throw Error('Unknown bridge fittings');
    const channels=[position,normal,color,uv].map(a=>{
      const b=a.array;
      return [Buffer.from(b.buffer,b.byteOffset,b.byteLength),a.itemSize*b.BYTES_PER_ELEMENT];
    });
    const here=new Map(),use=new Uint8Array(ix.length/6);
    let count=0;
    for (let k=0;k<ix.length;k+=6) {
      const i=ix[k];
      if (i%4 || ix[k+1]!==i+1 || ix[k+2]!==i+2 || ix[k+3]!==i || ix[k+4]!==i+2 || ix[k+5]!==i+3)
        throw Error('Bridge fittings no longer use indexed quads');
      let key='';
      for (const [data,width] of channels) key+=data.toString('latin1',width*i,width*(i+4));
      const n=(here.get(key)??0)+1;
      here.set(key,n);
      if (n>(seen.get(key)??0)) {
        seen.set(key,n);
        use[k/6]=1;
        count++;
      }
    }
    if (count) grid.collect(mesh.name,g,k=>use[Math.floor(k/6)]);
    quads+=count;
  }
  for (const b of profiles) {
    const {sA,sB}=b.decks[0];
    if (!Number.isFinite(sA+sB) || sA>=sB || sB-sA>10000) throw Error('Invalid bridge approach');
    const at=s=>visit(b.x1+s*b.ux,b.z1+s*b.uz);
    at(0);
    for (let s=sA;s<sB;s+=350) at(s);
    at(sB);
  }
  return {visits,quads};
}

export function riverScene(tiles) {
  const system=source(),grid=new RiverGrid(tiles,system.waterY);
  try {
    const named=k=>system.group.getObjectByName(k);
    const water=named('han-water'),deck=named('han-bridge-decks');
    const frames=system.group.children.filter(m=>m.isMesh && !m.name);
    if (!water || !deck || frames.length!==1) throw Error('Unknown bridge layers');
    const steel=frames[0];
    grid.collect(water.name,water.geometry);
    grid.collect(deck.name,deck.geometry);
    grid.collect('han-bridge-steel',steel.geometry);
    const {quads}=(!tiles || grid.cells.size) ? nearby(system,HAN_BRIDGE_PROFILES,grid) : {quads:0};
    // The browser sets both its water palette and the steel emission in
    // update. There is no clock or independent light table in the bake.
    const palette=[];
    const jets=named('banpo-rainbow-fountain').material.uniforms;
    for (const phase of ['day','sunset','night']) {
      system.update(0,null,phase);
      palette.push({light:water.material.uniforms.uF.value.toArray().slice(1),
        jet:[jets.uA.value,jets.uN.value],
        water:water.material.uniforms.uC.value.map(c=>c.toArray()),
        emission:steel.material.emissive.toArray().map(v=>v*steel.material.emissiveIntensity)});
    }
    const finish=m=>[m.material.roughness,m.material.metalness];
    return {bridges:system.bridgeCount,level:system.waterY,quads,palette,shows:riverShows(system,tiles),
      deck:finish(deck),steel:finish(steel),cells:grid.close()};
  } finally {system.dispose();}
}

if (parentPort && workerData?.bakeHan) {
  const river=riverScene(workerData.tiles);
  const transfer=[];
  for (const {meshes} of river.cells) for (const part of meshes)
    for (const a of Object.values(part)) if (ArrayBuffer.isView(a)) transfer.push(a.buffer);
  parentPort.postMessage(river,transfer);
}
