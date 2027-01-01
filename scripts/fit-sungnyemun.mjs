// Turn Sungnyemun to its real bearing, set it on its real spot and build the city wall beside it.
// The gate stood square to the map, about 41 degrees off. Its straight wall arms are cut from the model: scripts/lib/sungnyemun-walls.mjs builds the real ones.
//   node scripts/fit-sungnyemun.mjs --write | --check
import { readFileSync, writeFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { prune } from '@gltf-transform/functions';
import { decodeTerrainTile, encodeTerrainTile } from '../src/chunk-format.js';
import { heightAt } from './bake-props.mjs';
import { hideParcels, installSlab } from './lib/slab-site.mjs';
import { GATE, LEVEL, RY, sungnyemunWalls } from './lib/sungnyemun-walls.mjs';

const write=process.argv.includes('--write'), late=[];
const save=(file,next)=>{if(Buffer.from(next).equals(readFileSync(file)))return;late.push(file);if(write)writeFileSync(file,next);};

// ---- the model: keep what stands within the gate's own base, then turn the node ----
{
  const file='public/models/heroes/sungnyemun.glb', io=new NodeIO().registerExtensions(ALL_EXTENSIONS), doc=await io.read(file), [node]=doc.getRoot().listNodes(), HALF=15.75;
  const c=Math.cos(RY),s=Math.sin(RY), first=[-25.2999992,-2.5,-7.65215731], turned=[first[0]*c+first[2]*s,first[1],first[2]*c-first[0]*s];
  if(Math.abs(node.getTranslation()[0]-turned[0])>1e-3){
    const k=node.getScale()[0], e=[];
    for(const p of node.getMesh().listPrimitives()){
      const pos=p.getAttribute('POSITION'), ix=p.getIndices(), keep=[], x=i=>pos.getElement(i,e)[0]*k+first[0];
      for(let i=0;i<ix.getCount();i+=3){const t=[0,1,2].map(j=>ix.getScalar(i+j));if(t.every(j=>Math.abs(x(j))<HALF))keep.push(...t);}
      ix.setArray(Uint16Array.from(keep));
    }
    node.setTranslation(turned).setRotation([0,Math.sin(RY/2),0,Math.cos(RY/2)]);
    await doc.transform(prune({keepAttributes:true,keepLeaves:true}));
    save(file,await io.writeBinary(doc));
  }
}
const edit=(name,change)=>{const file='public/data/'+name,text=readFileSync(file,'utf8'),data=JSON.parse(text);change(data);const next=JSON.stringify(data,(k,v)=>Object.is(v,-0)?'~-0~':v).replaceAll('"~-0~"','-0'); // the files hold -0, which stringify would drop
  save(file,next+(text.endsWith('\n')?'\n':''));};
edit('landmarks-meta.json',d=>{const g=d.specs.HANYANG_GATE_SPECS.sungnyemun;g.ry=RY;g.wings=[];});
edit('world-static.json',d=>{
  const g=d.heroLandmarks.find(m=>m.id==='sungnyemun');
  g.lat=+(37.5665-GATE[1]/110950).toFixed(7);g.lon=+(126.978+GATE[0]/88237.38).toFixed(7);
  d.landmarkDemY.sungnyemun=LEVEL;
});

// ---- the forecourt without the false humps of the elevation grid, [x, z, on record, level] ----
const levels=JSON.parse(readFileSync('scripts/lib/sungnyemun-levels.json','utf8'));
const x=-240,z=757;
const site={id:'sungnyemun-walls',name:'숭례문 성벽',english:'City Wall at Sungnyemun',gu:'중구',x,z,h:0,r:58,near:900,tile:'-1_1',pins:[],levels,ground:+(LEVEL-heightAt(x,z)).toFixed(2)};
site.h=9; // run twice after the ground changed: the second run stands on the new heights
// A block of 10 m on the plaza that no photograph shows.
hideParcels('-1_1',[{index:301,key:'68ff00ff334532c8a624f4745360549da42b4e2963776e2fece9b771ae27aaea'}]);
const {asset,coll}=await sungnyemunWalls(site);
console.log(site.name,{tris:asset.tris,low:asset.low,bytes:asset.buffer.length,coll:coll.length});
installSlab(site,asset,coll,[[14.2,-5,3,2.6,11,34,0,0xc6c2b8]],[0]);
// Lawn over the whole plaza: the yard, the tiles and the shrubs are laid on top (public/sites/namdaemun-alleys-plaza.js).
{
  const file='public/chunks/height_-1_0.bin', t=decodeTerrainTile(readFileSync(file)), cover=t.cover.slice(), ring=JSON.parse(readFileSync('public/data/seoul-small-parks.json','utf8')).p.find(p=>p[0]==='숭례문광장')[2];
  const inside=(X,Z)=>{let o=false;for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2)if((ring[i+1]>Z)!==(ring[j+1]>Z)&&X<(ring[j]-ring[i])*(Z-ring[i+1])/(ring[j+1]-ring[i+1])+ring[i])o=!o;return o;};
  for(let j=0;j<t.n;j++)for(let i=0;i<t.n;i++)if(inside(t.x0+i*t.cell,t.z0+j*t.cell))cover[j*t.n+i]=32;
  // three nodes before the chamber of commerce were read as a pond on a 13 m hill: a paved garden
  for(const [X,Z] of [[-330,700],[-340,710],[-330,710]])cover[(Z-t.z0)/t.cell*t.n+(X-t.x0)/t.cell]=0;
  save(file,Buffer.from(encodeTerrainTile({...t,cover})));
}
if(late.length)console.log(write?'written':'stale',late);
if(late.length&&!write)process.exitCode=1;
