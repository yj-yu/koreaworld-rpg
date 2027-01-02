// Mount the real detail optics, check self-occlusion and exercise the
// production component pool. A clean checkout can use the two base GLBs.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync,mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {Ray,Vector3} from 'three';
import {readModel} from '../tools/pc/gltf.mjs';
import {encodeMesh} from '../tools/pc/ue-mesh.mjs';
import {lightsFor} from '../tools/pc/world/landmark-light.mjs';

const {values:{atlas,sanitize}}=parseArgs({options:{atlas:{type:'string'},sanitize:{type:'boolean'}}});
const source=path=>fileURLToPath(new URL(path,import.meta.url));
const world=atlas && JSON.parse(readFileSync(join(atlas,'World.json')));
const marker='models/seoul-stream-path-light-illustrative-aperture-hood',villa='models/villa-stair-entry';
const digest=b=>createHash('sha256').update(b).digest('hex');
const temp=mkdtempSync(join(tmpdir(),'koop-entry-')),bin=join(temp,'test');
function readPart(bytes) {
  const nv=bytes.readUInt32LE(4),ni=bytes.readUInt32LE(8);
  assert.equal(bytes.toString('ascii',0,4),'KWM1');
  assert.equal(bytes.readUInt32LE(12),14);
  assert.equal(bytes.length,16+56*nv+4*ni);
  const points=Array.from({length:nv},(_,i)=>{
    const k=16+56*i;
    return new Vector3(bytes.readFloatLE(k),bytes.readFloatLE(k+4),bytes.readFloatLE(k+8));
  });
  const low=points[0].clone(),high=low.clone();
  for(const p of points) {low.min(p);high.max(p);}
  const faces=[];
  for(let j=0;j<ni;j+=3)
    faces.push([0,1,2].map(i=>points[bytes.readUInt32LE(16+56*nv+4*(i+j))]));
  return {bounds:[...low.toArray(),...high.toArray()],faces};
}
const rad=Math.PI/180;
function checkCone(values,parts,isPath) {
  // UE yaw is the instance yaw plus 180 degrees. An axis and two offset
  // rays must reach the paving or a tread without crossing the housing.
  const [north,east,height,tilt,inner,outer,radius,power]=values;
  assert(values.length===8 && tilt>outer && inner<outer && radius>height && power>0);
  for(const scale of isPath?[1]:[1,.504]) {
    const lens=new Vector3(north*scale,east,height);
    const sample=new Vector3();
    for(const side of [-.5,0,.5]) {
      const direction=new Vector3(-Math.sin(tilt*rad),Math.tan(inner*rad*side),-Math.cos(tilt*rad)).normalize();
      const ray=new Ray(lens,direction);
      let distance=height/-direction.z;
      for(const {faces} of parts) for(const face of faces) {
        const [a,b,c]=scale===1?face:face.map(p=>new Vector3(p.x*scale,p.y,p.z));
        if(ray.intersectTriangle(a,b,c,false,sample)) distance=Math.min(distance,sample.distanceTo(lens));
      }
      const hit=ray.at(distance,sample);
      assert(distance<radius && hit.z<(isPath?2:35),'Light trapped inside the housing');
      assert(hit.x<lens.x && (isPath || Math.abs(hit.y)<177));
    }
  }
}
async function check(id,tier) {
  const base=tier==='base',isPath=id===marker;
  const path=join(base?'public':'out/pc/'+tier,id+'.glb');
  if(!base && !world && !existsSync(path))return false;
  const bytes=readFileSync(path),root=(await readModel(bytes,id)).getRoot();
  const chosen=world?.groups.find(g=>g.id===id)?.variants.find(v=>v.tier===tier);
  if(world)assert.equal(chosen?.sourceHash,digest(bytes),id+' '+tier);
  const nodes=root.listNodes().filter(n=>n.getMesh()),lights=lightsFor(nodes),parts=[],checks=[];
  for(const node of nodes) for(const p of node.getMesh().listPrimitives()) {
    const material=p.getMaterial(),label=material.getName();
    const sourceLamp=lights.get(material);
    const rgb=sourceLamp?sourceLamp.lampTint.map(v=>v*sourceLamp.lampPower):[0,0,0];
    let data;
    if(chosen) {
      const part=chosen.parts[parts.length];
      data=readFileSync(join(atlas,'Meshes',part.name+'.kwm'));
      assert.equal(digest(data),part.hash);
      assert(rgb.every((v,i)=>Math.abs(v-part.emission[i])<.00001));
    } else data=encodeMesh(node,p,true);
    const item=readPart(data);
    parts.push(item);
    checks.push({expected:label===(isPath?'Warm diffuser':'Canopy LED'),
      row:[isPath?1:2,...item.bounds,...rgb].join(' ')});
  }
  if(base)assert.equal(lights.size,0);
  if(chosen)assert.equal(parts.length,chosen.parts.length);
  const lines=execFileSync(bin,{input:checks.map(c=>c.row).join('\n')+'\n',encoding:'utf8'}).trim().split('\n');
  assert.equal(lines.length,checks.length);
  assert.equal(checks.filter(c=>c.expected).length,base?0:1);
  for(const [i,line] of lines.entries()) {
    assert.equal(line!=='none',checks[i].expected,id+' '+tier+' part '+i);
    if(line!=='none')checkCone(line.split(' ').map(Number),parts,isPath);
  }
  return true;
}
try {
  const flags=sanitize?['-O1','-fsanitize=address,undefined','-fno-omit-frame-pointer','-fno-sanitize-recover=all']:['-O2'];
  execFileSync(process.env.CXX||'c++',['-std=c++17','-Wall','-Wextra','-Werror',...flags,
    '-I'+source('../apps/unreal/Source/KOOPWorld/Public'),source('pc-entry-light.cpp'),'-o',bin],{stdio:'inherit'});
  await check(marker,'base');
  await check(villa,'base');
  const measured=[];
  for(const [id,tier] of [[marker,'detail'],[villa,'detail'],[villa,'ultra']])
    if(await check(id,tier)) measured.push([id,tier]);
  console.log('[PASS] Base fixtures, road priority, site shadows, day, night, slot reuse and outward cones');
  console.log('Optional entry optics checked',measured.length,'of 3',atlas?'in Unreal meshes':'in local GLBs');
} finally {rmSync(temp,{recursive:true,force:true});}
