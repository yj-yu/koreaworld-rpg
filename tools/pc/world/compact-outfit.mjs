// Optional plate for a nearby outfit. Same colours, triangles, rigid head
// and head transforms as KWO1. Store each dynamic point only once with its
// four original byte weights and the joint matrices produced by pose().
// No quantisation of positions, directions or matrices.
export function compactBody(body,joints) {
  if (!(joints instanceof Float32Array) || !new Uint8Array(Uint32Array.of(1).buffer)[0]) return;
  let count=0,total=0;
  for (const l of body) {
    if (!(l.position instanceof Float32Array) || !(l.normal instanceof Float32Array) ||
        !(l.weights instanceof Uint8Array) || !(l.joints instanceof Uint8Array) ||
        l.own.length*3!==l.position.length || l.position.length!==l.normal.length) return;
    total+=l.own.length;
    for (const i of l.own) {
      let sum=0;
      for (let k=4*i;k<4*i+4;k++) {
        const w=l.weights[k];
        if (w) count=Math.max(count,l.joints[k]+1);
        sum+=w;
      }
      if (sum!==255) return;
    }
  }
  const bytes=4+total*32+48*count*48;
  if (!count || count>256 || !(joints.length>=count*12) || bytes>=48*total*24) return;
  const matrices=Buffer.from(joints.buffer,joints.byteOffset,count*48);
  return {
    bytes,
    rest(out,at) {
      out.writeUInt32LE(count,at);at+=4;
      for (const l of body) for (let i=0;i<l.own.length;i++) {
        for (let k=0;k<3;k++) {
          const p=l.position[i*3+k],n=l.normal[i*3+k];
          if (!(Math.abs(p)<=5 && Math.abs(n)<=2)) throw Error('Unsupported rest point');
          out.writeFloatLE(p,at+4*k);out.writeFloatLE(n,at+12+4*k);
        }
        for (let k=0;k<4;k++) {
          const v=4*l.own[i]+k,w=l.weights[v];
          out[at+24+k]=w?l.joints[v]:0;
          out[at+28+k]=w;
        }
        at+=32;
      }
      return at;
    },
    row(out,at) {
      for (let i=0;i<count*12;i++) if (!(Math.abs(joints[i])<=8)) throw Error('Unsupported joint');
      out.set(matrices,at);
      return at+matrices.length;
    }
  };
}
