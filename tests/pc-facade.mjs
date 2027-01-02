// The Unreal wall material draws the windows of the browser from numbers: the class and finish in the vertex colour and one
// table of openings. Check that both still say what the browser says. Nothing here opens Unreal.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { FRAME,SILL,LINTEL,cladding,finish,wallClass } from '../public/props-ext/facade-relief.js';
import { facadeColours,facadeCode,readFacade,CURTAIN,TILE,STONE,METAL,PLAIN } from '../tools/pc/world/facade-finish.mjs';
import { openMap,locate,manifest } from '../tools/pc/world/terrain.mjs';
import { localWorker } from '../tools/pc/world/local-worker.mjs';
import { windowCoordinates } from '../tools/pc/world/windows.mjs';
import { python } from '../scripts/lib/python.mjs';

const text=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
const material=text('apps/unreal/Source/KOOPWorldEditor/KoopMaterials.h');
const relief=text('public/props-ext/facade-relief.js');
const wall=text('data/shaders/streamer-shaders/wall.0.1.glsl');

// Openings and recesses.
const depth=[...relief.match(/const PART = \[([\s\S]*?)\];/)[1].matchAll(/\[(\.\d+)/g)].map(m=>+m[1]);
const holes=[...material.match(/float4 holes\[9\]=\{([\s\S]*?)\};/)[1].matchAll(/float4\(([\d.,]+)\)/g)].map(m=>m[1].split(',').map(Number));
assert.equal(holes.length,9);
for(let k=0;k<7;k++) assert.deepEqual(holes[k],[FRAME[k],SILL[k],LINTEL[k],depth[k]],'openings of wall class '+k);

// The class survives the engine's 8-bit vertex colour.
for(let kind=0;kind<=CURTAIN;kind++) for(let skin=0;skin<4;skin++)
  assert.deepEqual(readFacade(Math.round(facadeCode(kind,skin)*255)/255),{kind,skin});
assert.equal(readFacade(1),null);

// The finish (tile, stone or metal) of every hue is the one of the wall shader.
const table=name=>{
  const body=wall.match(new RegExp('vec4 '+name+'\\(vec3 c\\)\\{([\\s\\S]*?)return'))[1];
  const first=+body.match(/vec4 k=vec4\([^)]*,([\d.]+)\)/)[1];
  return [[-9,first],...[...body.matchAll(/k=mix\(k,vec4\([^)]*,([\d.]+)\),S\((-?[\d.]+),(-?[\d.]+)/g)].map(m=>[(+m[2]+ +m[3])/2,+m[1]])];
};
const skins={0:TILE,.5:STONE,1:METAL},seen=new Set();
const one=(r,g,b)=>facadeColours({pos:[0,20,0],norm:[1,0,0],col:[r,g,b],detail:[5]},[1,1],'wall');
for(const [name,own] of [['claddingOf',cladding],['finishOf',finish]]) {
  const steps=table(name);
  for(let h=-.3;h<.124;h+=.0037) {
    const g=.4,r=g*(1+1.5*h),b=g*(1-1.5*h),v=name==='finishOf'?(r-b)/(r+g+b):(b-r)*10/(r+g+b)-.55;
    if (steps.some(s=>Math.abs(s[0]-v)<.012)) continue;
    const [kind]=wallClass(r,g,b,5,0,0,0,15);
    if (![0,1,2,5].includes(kind) || (kind===0)!==(name==='claddingOf')) continue;
    const out=one(r,g,b),code=readFacade(out[3]);
    assert.equal(code.kind,kind);
    assert.equal(code.skin,skins[steps.findLast(s=>v>=s[0])[1]],name+' at '+v.toFixed(3));
    own(r,g,b).forEach((c,k)=>assert.ok(Math.abs(c-out[k])<1e-6));
    seen.add(code.skin);
  }
}
assert.equal(seen.size,3);

// A real tile: every wall with windows has a class, and nothing else changes shape or count.
const map=await openMap(),send=await localWorker(manifest),kinds=new Set();
const [tx,tz]=locate(37.4979,127.0276).tile;
const chunk=await send({type:'build',id:1,key:'facade',lod:'near',...await map.cell(tx*2,tz*2,'near')},'built');
for(const group of ['wall','glass','det']) {
  const part=chunk[group],tags=windowCoordinates(group,part.uv)?.tag,colours=facadeColours(part,tags,group);
  assert.equal(colours.length,part.pos.length/3*4);
  for(let i=0;i<colours.length/4;i++) {
    assert.ok([0,1,2,3].every(k=>colours[i*4+k]>=0 && colours[i*4+k]<=1));
    const code=readFacade(colours[i*4+3]);
    if (tags?.[i*2+1]===1) assert.ok(code,'a window wall without a class');
    if (group==='det') assert.equal(code,null);
    if (code) kinds.add(code.kind);
    if (code?.skin<PLAIN && group==='wall') assert.ok([0,1,2,5].includes(code.kind));
  }
}
for(const kind of [0,1,2,3,4,5,CURTAIN]) assert.ok(kinds.has(kind),'Gangnam has wall class '+kind);
// On Busan slopes a regional repaint threshold can pass through a wall.
// A varying class would interpolate through unrelated window layouts.
for (const x of [367,368]) {
  const {wall}=await send({type:'build',id:x,key:'slope'+x,lod:'near',...await map.cell(x,535,'near')},'built');
  const {tag}=windowCoordinates('wall',wall.uv),rgba=facadeColours(wall,tag,'wall');
  let checked=0;
  for (let i=0;i<wall.idx.length;i+=3) {
    const a=wall.idx[i],b=wall.idx[i+1],c=wall.idx[i+2];
    if (tag[a*2+1]!==1) continue;
    const alpha=rgba[a*4+3];
    assert.ok(alpha===rgba[b*4+3] && alpha===rgba[c*4+3],'one window class per wall triangle');
    checked++;
  }
  assert.ok(checked>0);
}
map.restore?.();

// Compile the expressions with whichever compiler is installed, or at least read them all.
const shaders=spawnSync(python,['apps/unreal/BuildTools/shaders.py'],{cwd:new URL('..',import.meta.url),encoding:'utf8'});
assert.equal(shaders.status,0,shaders.stderr);
console.log('PASS PC facades: openings, finishes and classes match the browser.',shaders.stdout.trim());
process.exit();
