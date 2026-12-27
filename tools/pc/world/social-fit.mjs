// KWH1 supplements a single guest wardrobe. The detailed mesh is already
// posed, so keep only the original bind points influenced by an arm and
// the expression deltas of the moving head. No second body or per-pose meshes.
import { fittedJoints } from './social-motion.mjs';
import { morphLayers,hasMotion } from './expressive-outfit.mjs';

export function socialFit(person,{out,expression}) {
  const b=out.readUInt32LE(12),active=expression?.readUInt32LE(20)??0;
  const map=person.motion.bones.map(b=>fittedJoints.indexOf(b.name));
  const bytes=Buffer.alloc(36+36*b+56*active);
  bytes.write('KWH1');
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
