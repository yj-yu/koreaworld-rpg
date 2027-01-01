// Add one near facade to the unchanged public building at Sejong-daero 198.
// The chunk still owns the walls, door listing, north canopy and flat roof.
import assert from 'node:assert/strict';
import { lstatSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { decodeChunk } from '../src/chunk-format.js';
import { decodeSurfaceTile, sampleTri } from '../src/streamer.js';

const root=fileURLToPath(new URL('../public/',import.meta.url));
const read=f=>readFileSync(root+f);
const bytes=f=>Uint8Array.from(read('chunks/'+f+'.bin')).buffer;
export const plan=JSON.parse(readFileSync(new URL('blender/korean_history_museum.json',import.meta.url)));
export const [X,Y,Z]=plan.anchor;
const [[x,z],[a,b]]=plan.west;
const span=Math.hypot(a-x,b-z);
const c=(a-x)/span, s=(b-z)/span;
export const world=(u,d)=>[x+c*u-s*d,z+s*u+c*d];
const footprint=(l,r,d,t)=>[[l,d],[r,d],[r,t],[l,t]].map(([u,v])=>{
  const [wx,wz]=world(u,v);
  return [+(wx-X).toFixed(4),+(wz-Z).toFixed(4)];
});
const terrain=decodeSurfaceTile(bytes('height_-1_-1'));
export const ground=(x,z)=>sampleTri(terrain.heights,terrain.n,terrain.n,terrain.x0,
  terrain.z0,terrain.cell,x,z,terrain.cover);

export const id='korean-history-museum';
const glb='models/heroes/'+id+'.glb';
const name='대한민국역사박물관', english='National Museum of Korean Contemporary History';
const slot='data/landmarks-meta.json';
const grade=+ground(X,Z).toFixed(4);

function record() {
  const {origin:{lat,lon,kx,kz}}=JSON.parse(read('chunks/manifest.json'));
  const {steps,piers,penthouse:[l,r,d,t,h]}=plan;
  const coll=piers.map(rect=>({pts:footprint(...rect),h:16.3}));
  coll.push({pts:footprint(l,r,d,t),low:plan.roof-.01,h},
    {pts:footprint(30.64,50.19,.03,2.92),low:4.25,h:4.77});
  const plat=[];
  for(let i=0;i<steps.count;i++){
    const back=steps.back+steps.tread*(steps.count-1-i);
    const y=+(steps.first+i*steps.rise).toFixed(3);
    plat.push({pts:footprint(steps.l,steps.r,i===steps.count-1 ? .06 : back,back+steps.tread),h:y});
  }
  return {id,name,gu:'종로구',inline:true,lat:+(lat-Z/kz).toFixed(11),lon:+(lon+X/kx).toFixed(11),
    ry:0,yOff:0,h:36.49,r:35,near:720,pre:140,ev:360,far:false,
    approxDims:true,approxFacade:true,coll,plat,emissiveNight:.91,glb};
}

export function fit(restore=false,write=false) {
  const expected=[...plan.south.slice().reverse(),
    ...plan.west.slice().reverse(),...plan.east].flat();
  const host=decodeChunk(bytes('c_-1_-2')).buildings[90];
  assert.equal(grade,Y);
  assert.equal(host.k,7);
  assert.equal(host.h,plan.roof);
  assert.deepEqual(Array.from(host.pts,n=>+n.toFixed(1)),expected,'Review the museum footprint');
  if (!restore) assert.ok(read(glb).length>0,'Run the museum bake first');
  const updates=new Map();
  function edit(path,change) {
    const src=read(path).toString();
    const data=JSON.parse(src);
    const emit=()=>JSON.stringify(data,(_,v)=>Object.is(v,-0)?'__NEG_ZERO__':v,
      src.startsWith('{\n')?2:0).replaceAll('"__NEG_ZERO__"','-0')+(src.endsWith('\n')?'\n':'');
    assert.ok(src===emit(),'Review formatting of '+path);
    change(data);
    const out=emit();
    if (src!==out) updates.set(path,out);
  }
  edit(slot,({meta})=>{
    const matches=meta.filter(m=>m.id===id||m.name===name||m.glb===glb), [prev]=matches;
    assert.ok(!matches.length || matches.length===1 && prev.id===id && prev.glb===glb);
    if (restore) { if (prev) meta.splice(meta.indexOf(prev),1); return; }
    if (prev) Object.assign(prev,record()); else meta.push(record());
  });
  edit('data/world-static.json',({heroLandmarks,landmarkDemY})=>{
    assert.ok(!heroLandmarks.some(m=>m.id===id||m.name===name));
    if (restore) delete landmarkDemY[id]; else landmarkDemY[id]=grade;
  });
  const key='i18n/en.json', src=read(key).toString();
  const pair=',\n  '+JSON.stringify(name)+': '+JSON.stringify(english);
  const text=restore ? src.replace(pair,'') :
    JSON.parse(src)[name] ? src : src.replace(/\n}(\n?)$/,pair+'\n}$1');
  assert.equal(JSON.parse(text)[name],restore?undefined:english);
  if (text!==src) updates.set(key,text);
  if(write) {
    for(const path of updates.keys()){
      const file=root+path, st=lstatSync(file);
      assert.ok(realpathSync(file)===file&&st.isFile()&&st.nlink===1,'Need private copy of '+path);
    }
    for(const [path,text] of updates) writeFileSync(root+path,text);
  } else assert.deepEqual([...updates.keys()],[],'Run node scripts/fit-korean-history-museum.mjs --write');
  return [...updates.keys()];
}

if(process.argv[1]===fileURLToPath(import.meta.url))
  console.log('Korean history museum',fit(process.argv.includes('--restore'),process.argv.includes('--write')));
