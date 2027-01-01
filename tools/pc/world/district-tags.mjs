import { createHash } from 'node:crypto';

// UV0 stays exactly as authored. UV1 has two independent 12-bit limbs
// consumed on the CPU, then only a sign used by the district material.
// There are no path strings or platform-specific handles in the mesh.
// A site collision fails the cook. Never sample an ambiguous paint.
export function districtCode(key) {
  if (typeof key!=='string' || !/^[a-z0-9_-]{1,80}$/i.test(key)) throw Error('Invalid district key');
  return createHash('sha256').update('district/'+key).digest().readUIntBE(0,3);
}
export function districtTags({key,shine},count) {
  const split=shine??count;
  if (!Number.isSafeInteger(count) || count<=0 || count%3 || !Number.isSafeInteger(split) ||
      split<0 || split>count || split%3) throw Error('Invalid district finish range');
  const id=districtCode(key),a=-(1+(id>>>12)),b=1+(id&4095);
  const tag=new Float32Array(2*count);
  for (let i=0;i<count;i++) {
    tag[2*i]=a;
    tag[2*i+1]=i<split?b:-b;
  }
  return tag;
}
