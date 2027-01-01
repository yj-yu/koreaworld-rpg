// Bind only the upper street elevations. The common building owns the roof,
// shop fronts, mapped names and ground collision. See station_superior.md.
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { decodeChunk, decodeTerrainTile } from '../src/chunk-format.js';
import { sampleTri } from '../src/streamer.js';

const root = new URL('../public/',import.meta.url);
const read = file => readFileSync(new URL(file,root));
const bin = key => Uint8Array.from(read('chunks/'+key+'.bin')).buffer;
const { buildings } = decodeChunk(bin('c_14_12'));
const lot = buildings[58];
const outline = [7397.4,6468,7410.7,6463.9,7416.6,6465.4,7428.3,6494.8,7411.7,6501.3,
                 7408.7,6493.6,7408.4,6493.7,7405.3,6485.8,7404.5,6486.1];
assert.ok(lot.k===3 && Math.abs(lot.h-71.1)<.01 && !lot.hEst);
assert.deepEqual(Array.from(lot.pts,x=>+x.toFixed(1)),outline,'review the three street elevations');
const mean = i => outline.filter((v,j)=>j%2===i).reduce((s,n)=>s+n,0)/(outline.length/2);
const x = mean(0), z = mean(1);
const {origin} = JSON.parse(read('chunks/manifest.json'));
const tile = decodeTerrainTile(bin('height_7_6'));
const level = sampleTri(tile.heights,tile.n,tile.n,tile.x0,tile.z0,tile.cell,x,z,tile.cover);
assert.ok(Math.abs(level-28.918)<.01,'review lower sign clearance');
const id='samseong-superior', name='슈페리어타워';
const lm={id,name,gu:'강남구',inline:true,lat:+(origin.lat-z/origin.kz).toFixed(11),
  lon:+(origin.lon+x/origin.kx).toFixed(11),h:71.1,r:28,near:680,pre:215,ev:575,
  far:false,approxDims:true,approxFacade:true,glb:'models/heroes/'+id+'.glb',coll:[]};
const changes = new Map();
function edit(path,fn) {
  const src=read(path).toString(), data=JSON.parse(src);
  const stringify=()=>JSON.stringify(data,(_,v)=>Object.is(v,-0)?'__NEG_ZERO__':v,
    src.startsWith('{\n')?2:undefined).replaceAll('"__NEG_ZERO__"','-0')+(src.endsWith('\n')?'\n':'');
  assert.equal(stringify()===src,true,'refusing to reformat '+path);
  fn(data);
  const next=stringify();
  if(next!==src) changes.set(path,next);
}
edit('data/landmarks-meta.json',data=>{
  const prior=data.meta.filter(q=>q.name===name || q.glb===lm.glb || q.id===id);
  assert.ok(prior.length===0 || prior.length===1 && prior[0].id===id && prior[0].glb===lm.glb);
  if(prior.length) Object.assign(prior[0],lm);
  else data.meta.push(lm);
});
edit('data/world-static.json',data=>{
  assert.ok(!data.heroLandmarks.some(q=>q.id===id),'preserve c_14_12 building 58');
  data.landmarkDemY[id]=+level.toFixed(5);
});
const dict='i18n/en.json', src=read(dict).toString(), en='Superior Tower';
if (JSON.parse(src)[name]) assert.equal(JSON.parse(src)[name],en);
else {
  const text=src.replace(/\n}(\n?)$/,',\n  '+JSON.stringify(name)+': '+JSON.stringify(en)+'\n}$1');
  assert.equal(JSON.parse(text)[name],en);
  changes.set(dict,text);
}
if (process.argv.includes('--check')) assert.deepEqual([...changes.keys()],[],'refit Superior Tower');
else for(const [path,text] of changes) writeFileSync(new URL(path,root),text);
console.log('Superior Tower, existing 71.1 m roof, files changed',changes.size);
