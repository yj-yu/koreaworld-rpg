// Optional KWE1 companion for the fitted head. The source frame and KWO1
// remain readable without it. Only the deforming prefix is updated at
// runtime. Hair, earrings and rigid accessories retain the original upload.
import { channels,expression } from './expression.mjs';
import { Matrix3,Vector3 } from 'three';

export const hasMotion=part=>!!part.mesh.geometry.morphAttributes.position?.length;
const frames=18*60;
// Morph deltas are vectors, never points. The same remap is used when
// baking world-space GLB targets and head-local Unreal attachments.
export function* morphLayers({mesh,vertices},matrix,tracks=channels) {
  const g=mesh.geometry;
  if (!g.morphTargetsRelative || mesh.isSkinnedMesh || !mesh.morphTargetDictionary) return;
  const vector=new Matrix3().setFromMatrix4(matrix),normal=new Matrix3().getNormalMatrix(matrix);
  const v=new Vector3(),base=new Vector3();
  for (const [name,id] of Object.entries(mesh.morphTargetDictionary)) {
    const channel=tracks.indexOf(name);
    if (channel<0) continue;
    const p=new Float32Array(3*vertices.length),n=new Float32Array(p.length);
    const dp=g.morphAttributes.position[id],dn=g.morphAttributes.normal[id];
    for(let i=0;i<vertices.length;i++) {
      const j=vertices[i];
      v.fromBufferAttribute(dp,j).applyMatrix3(vector).toArray(p,3*i);
      base.fromBufferAttribute(g.attributes.normal,j);
      v.fromBufferAttribute(dn,j).add(base).applyNormalMatrix(normal);
      v.sub(base.applyNormalMatrix(normal)).toArray(n,3*i);
    }
    yield {channel,name,p,n};
  }
}
export function encodeExpression(rigid,inverse,session,serial,total,indices) {
  const header=64,record=28;
  const motion=channels.map(()=>[]);
  let active=0,used=0;
  for (const part of rigid) {
    if (!hasMotion(part)) break;
    const matrix=inverse.clone().multiply(part.mesh.matrixWorld);
    for (const {channel,p,n} of morphLayers(part,matrix)) {
      const out=motion[channel];
      for(let i=0;i<p.length;i+=3) {
        // Ignore only changes below a micron and sub-pixel normal noise.
        if (Math.max(Math.abs(p[i]),Math.abs(p[i+1]),Math.abs(p[i+2]))<1e-6 &&
            Math.max(Math.abs(n[i]),Math.abs(n[i+1]),Math.abs(n[i+2]))<1e-4) continue;
        out.push(active+i/3,-p[i+2]*100,p[i]*100,p[i+1]*100,-n[i+2],n[i],n[i+1]);
      }
    }
    active+=part.vertices.length;
    used+=part.index.length;
  }
  if (!active) return;
  const offsets=[0];
  for(const data of motion) offsets.push(offsets.at(-1)+data.length/7);
  const count=offsets.at(-1);
  if (active>128000 || !count || count>active*channels.length || channels.length!==5)
    throw Error('Unknown portrait movement layout');
  const output=Buffer.alloc(header+record*count+frames*channels.length*4);
  output.write('KWE1');
  let at=4;
  const word=v=>{output.writeUInt32LE(v,at);at+=4;};
  const real=v=>{
    if(!Number.isFinite(v) || Math.abs(v)>4) throw Error('Invalid facial displacement');
    output.writeFloatLE(v,at);at+=4;
  };
  for (const v of [session,serial,total,indices,active,used,count,channels.length,frames,...offsets]) word(v);
  if(at!==header) throw Error('Unexpected expression header');
  for (const data of motion) for(let i=0;i<data.length;i+=7) {
    word(data[i]);
    for(let j=1;j<7;j++) real(data[i+j]);
  }
  // Bake the same curves as the offline fitting room at the game tick rate.
  for(let i=0;i<frames;i++) for(const v of expression(i/60)) real(v);
  if(at!==output.length) throw Error('Unexpected expression bytes');
  return output;
}
