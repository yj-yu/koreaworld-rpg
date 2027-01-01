// KWH1 supplements a single guest wardrobe. The detailed mesh is already
// posed, so keep only the original bind points influenced by an arm and
// the expression deltas of the moving head. No second body or per-pose meshes.
// KWH2 also keeps the remaining weights for bending and kneeling. Even
// where shoulder and torso meet, each vertex is still stored only once.
import { fittedJoints,fittedStance } from './social-motion.mjs';
import { soleWeights } from './footwear.mjs';
import { morphLayers,hasMotion } from './expressive-outfit.mjs';

// A fitted head is attached once. The adjoining ring of skin still lives
// in the moving body, so it needs the same turn, falling off at the neck.
// Store only influences, once per outfit. No extra per-frame data.
export function neckFit(person,{out}) {
  const head=person.motion.bones.findIndex(b=>b.name==='Head');
  if (head<0) return;
  const body=out.readUInt32LE(12),bytes=Buffer.alloc(24+4*body);
  bytes.write('KNK1');
  out.copy(bytes,4,4,20);
  let base=0,n=0;
  for (const {own,joints,weights} of person.body) {
    for (let i=0;i<own.length;i++) {
      let amount=0;
      for (let k=own[i]*4;k<own[i]*4+4;k++) if (joints[k]===head) amount+=weights[k];
      if (!amount) continue;
      bytes.writeUInt16LE(base+i,24+4*n);
      // Match the rigid triangle threshold used by fitPerson at the seam.
      bytes[26+4*n]=amount>=253 ? 255 : amount;
      n++;
    }
    base+=own.length;
  }
  if (base!==body) throw Error('Unmatched neck mesh');
  bytes.writeUInt32LE(n,20);
  // Short Buffer.from(view) allocations may share a non-transferable
  // Node pool. The worker needs an independently owned ArrayBuffer.
  if (n) return Buffer.from(bytes.buffer.slice(0,24+4*n));
}

export function socialFit(person,{out,expression},stance=false) {
  const b=out.readUInt32LE(12),active=expression?.readUInt32LE(20)??0;
  const names=stance?fittedJoints.concat(fittedStance):fittedJoints;
  const map=person.motion.bones.map(b=>names.indexOf(b.name));
  const sole=stance && soleWeights(names,person.motion.bones);
  const bytes=Buffer.alloc(36+36*b+56*active);
  bytes.write(stance?'KWH2':'KWH1');
  out.copy(bytes,4,4,20);
  bytes.writeUInt32LE(active,20);
  let at=36,base=0;
  function real(v) {
    if (!(Math.abs(v)<=4)) throw Error('Invalid gesture coordinate');
    bytes.writeFloatLE(v,at);at+=4;
  }
  for (const part of person.body) {
    const {position,normal,joints,weights,own}=part;
    for (let i=0;i<own.length;i++) {
      const v=own[i]*4;
      let sum=0;
      for (let k=0;k<4;k++) if (map[joints[v+k]]>=0) sum+=weights[v+k];
      if (!sum) continue;
      if (sum>256) throw Error('Invalid arm influence');
      bytes.writeUInt32LE(base+i,at);at+=4;
      for (const a of [position,normal]) for (let j=0;j<3;j++) real(a[3*i+j]);
      for (let k=0;k<4;k++) {
        const j=map[joints[v+k]];
        if (j>=0 && weights[v+k]) {
          bytes[at+k]=j;
          bytes[at+4+k]=weights[v+k];
        }
      }
      if (sole && bytes[at+4] && bytes[at+5]) {
        const total=bytes[at+4]+bytes[at+5];
        const first=sole(bytes[at]*256+bytes[at+1],position[3*i+1],bytes[at+4],total);
        bytes[at+4]=Math.min(255,Math.max(total-255,Math.round(first)));
        bytes[at+5]=total-bytes[at+4];
      }
      at+=8;
    }
    base+=own.length;
  }
  if (base!==b) throw Error('Unmatched gesture mesh');
  bytes.writeUInt32LE((at-36)/36,24);
  for (const [index,name] of ['Jaw','Frown'].entries()) {
    const first=at;
    base=0;
    if (active) for (const part of person.rigid) {
      if (!hasMotion(part)) break;
      for (const {p,n} of morphLayers(part,part.mesh.matrixWorld,[name])) {
        for (let i=0;i<p.length;i+=3) {
          if (Math.abs(p[i])+Math.abs(p[i+1])+Math.abs(p[i+2])<1e-6 &&
              Math.abs(n[i])+Math.abs(n[i+1])+Math.abs(n[i+2])<1e-4) continue;
          bytes.writeUInt32LE(base+i/3,at);at+=4;
          real(-100*p[i+2]);real(100*p[i]);real(100*p[i+1]);
          real(-n[i+2]);real(n[i]);real(n[i+1]);
        }
      }
      base+=part.vertices.length;
    }
    if (base!==active) throw Error('Unmatched gesture face');
    bytes.writeUInt32LE((at-first)/28,28+4*index);
  }
  return Buffer.from(bytes.subarray(0,at));
}
