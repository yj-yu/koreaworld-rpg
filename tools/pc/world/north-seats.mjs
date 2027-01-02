// Northern park furniture. The source owns placement, collision, proximity
// and the interaction forwarder. Keep one static draw per model and tile.
import {registerHooks} from 'node:module';
import {inflateRawSync} from 'node:zlib';
import * as T from 'three';
import {seatCells} from '../../../public/app-ext/north-world.js';
import {existsSync,readFileSync} from './build-inputs.mjs';
import {benchAsset,stoneAsset} from './park-seats.mjs';

export const northSeatAssets=['fixtures/kp-park-bench','fixtures/kp-park-bin'];
export const northSeatFiles=['public/app-ext/north-seats.js','public/north/park-seats.bin',
  'public/app-ext/north-world.js'];
const groups=['KP granite benches','KP litter baskets'];
const source=new URL('../../../public/app-ext/north-seats.js',import.meta.url);
const table=new URL('../../../public/north/park-seats.bin',import.meta.url);
const local=new URL('?koop-park-furniture',source).href;
const cell=(x,z)=>x*65536+z;
let packed,factory;

// Use the same cheap 500 m index as north-world before opening the table.
export function hasNorthSeats(tx,tz) {
  if(!Number.isSafeInteger(tx) || !Number.isSafeInteger(tz))return false;
  for(let i=0;i<2;i++)for(let j=0;j<2;j++)
    if(seatCells.has(cell(tx*2+i,tz*2+j)))return true;
  return false;
}
function nearby(x,z) {
  const base=cell(Math.floor(x/500),Math.floor(z/500));
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)
    if(seatCells.has(base+cell(i,j)))return true;
  return false;
}
function rows() {
  if(packed)return packed;
  if(!existsSync(table) || !existsSync(source))return [];
  const data=JSON.parse(inflateRawSync(readFileSync(table),{maxOutputLength:1024*1024}));
  const keys=new Set();
  for(const row of data) {
    const [x,z,,,kind]=row,key=x+','+z;
    if(![5,7].includes(row.length) || !row.every(Number.isSafeInteger) ||
       !(kind===0 || kind===1) || keys.has(key) ||
       !seatCells.has(cell(Math.floor(x/50000),Math.floor(z/50000))))
      throw Error('Invalid northern park furniture or stale cell index');
    keys.add(key);
  }
  packed=data;
  return packed;
}

// Retain the original generator in the Node worker. Its only DOM dependency
// is the canvas texture. The separate art cook runs that painter unchanged.
// A private module URL keeps the web implementation untouched.
async function original() {
  const hook=registerHooks({load(url,context,next){
    const result=next(url,context);
    if(url!==local)return result;
    const code=Buffer.from(result.source).toString('utf8'),needle='map:paint(T)';
    if(code.split(needle).length!==2)throw Error('Review the northern park painter');
    return {...result,source:code.replace(needle,'map:new T.Texture()')};
  }});
  try{return (await import(local)).createScenery;}
  finally{hook.deregister();}
}
const prepare=()=>factory??=original();

// Exact solid meshes before instancing. Leave the flat painted contact
// shadows to the native depth and lighting passes.
export async function northSeatModels() {
  const data=rows();
  if(!data.length)return [];
  const create=await prepare(),scene=new T.Scene();
  const samples=groups.map((_,i)=>data.find(r=>r[4]===i));
  const source=create({T,scene,rows:samples});
  try {
    return samples.map(([x,z],kind)=>{
      source.rebuild(x/100,z/100);
      const mesh=scene.getObjectByName(groups[kind]);
      if(!mesh?.count)throw Error('Missing northern park model');
      return {id:northSeatAssets[kind],geometry:mesh.geometry.clone(),sample:samples[kind].slice()};
    });
  }finally{source.dispose();}
}

function duplicate(a,b) {
  const [n,e,z]=b.location;
  return Math.abs(z-a.location[2])<50 && Math.hypot(n-a.location[0],e-a.location[1])<55;
}

export async function northSeats(tx,tz,existing=[]) {
  if(!hasNorthSeats(tx,tz))return [];
  const owned=rows().filter(([x,z])=>Math.floor(x/100000)===tx && Math.floor(z/100000)===tz);
  if(!owned.length)return [];
  const create=await prepare(),scene=new T.Scene(),output=new Map();
  const source=create({T,scene,rows:owned});
  try {
    const m=new T.Matrix4(),tint=new T.Color();
    for(const row of owned) {
      if(output.has(row))continue;
      source.rebuild(row[0]/100,row[1]/100);
      for(const mesh of scene.children) {
        const kind=groups.indexOf(mesh.name);
        if(kind<0)continue;
        for(let i=0;i<mesh.count;i++) {
          mesh.getMatrixAt(i,m);
          const a=m.elements,x=(mesh.position.x+a[12])*100,z=(mesh.position.z+a[14])*100;
          const item=owned.find(r=>r[0]===Math.round(x) && r[1]===Math.round(z));
          if(!item || item[4]!==kind || Math.abs(a[13]*100-item[2])>.01 ||
             Math.abs(a[0]-Math.cos(item[3]*Math.PI/18000))>1e-6 ||
             Math.abs(a[8]+Math.sin(item[3]*Math.PI/18000))>1e-6)
            throw Error('Unexpected northern park transform');
          mesh.getColorAt(i,tint);
          // Use packed centimetres after checking the relative Float32
          // transform. Returning to a park must not move a footing.
          output.set(item,{asset:northSeatAssets[kind],
            location:[tz*100000-item[1],item[0]-tx*100000,item[2]],
            yaw:item[3]/100,scale:[1,1,1],fixtureTint:tint.toArray().map(v=>v*255)});
        }
      }
    }
    if(output.size!==owned.length)throw Error('Missing northern park furniture');
    const seats=existing.filter(p=>northSeatAssets.includes(p.asset) ||
      p.asset===benchAsset || p.asset===stoneAsset);
    return owned.map(row=>output.get(row)).filter(p=>!seats.some(other=>duplicate(p,other)));
  }finally{source.dispose();}
}

// For the isolated PC physics worker only. In a linked game north-world
// already binds the same scene to its existing interaction manager.
export function northSeatContacts(collider,interact) {
  let active,serial=0,closed=false;
  function release() {
    active?.dispose();
    active=undefined;
  }
  function move(x,z) {
    if(closed)return;
    const ticket=++serial;
    if(!nearby(x,z))return release();
    if(active)return active.rebuild(x,z);
    const data=rows();
    if(!data.length)return;
    return prepare().then(create=>{
      if(closed || serial!==ticket)return;
      active=create({T,scene:new T.Scene(),collider,rows:data});
      active.rebuild(x,z);
      if(interact)active.bind(interact);
    });
  }
  return {move,close(){closed=true;release();}};
}
