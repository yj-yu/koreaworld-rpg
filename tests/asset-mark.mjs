import assert from 'node:assert/strict';
import fs from 'node:fs';
import { unpack, mark, detect } from '../scripts/asset-mark.mjs';

const dir='public/models/heroes';
let checked=0, stamped=0;
for (const file of fs.readdirSync(dir).filter(f=>f.endsWith('.glb'))) {
  const raw=fs.readFileSync(dir+'/'+file);
  const original=unpack(raw), copy=Buffer.from(raw), m=unpack(copy);
  checked++;
  assert.ok(!detect(original),file);
  if (!mark(m)) {
    assert.ok(copy.equals(raw));
    assert.ok(m.doc.extensionsRequired?.includes('EXT_meshopt_compression'),file);
    continue;
  }
  stamped++;
  assert.ok(detect(m),file);
  const first=Buffer.from(copy);
  mark(m);
  assert.ok(first.equals(copy),'idempotent '+file);
  // Undo only verified cyclic rotations, then compare every byte including all attributes.
  for (const mesh of m.doc.meshes) for (const p of mesh.primitives) {
    if (p.indices==null || (p.mode ?? 4)!==4) continue;
    const a=m.doc.accessors[p.indices], v=m.doc.bufferViews[a.bufferView];
    const size=({5121:1,5123:2,5125:4})[a.componentType];
    const start=(v.byteOffset??0)+(a.byteOffset??0);
    const end=start+a.count*size;
    if (original.bin.subarray(start,end).equals(m.bin.subarray(start,end))) continue;
    for(let i=start;i<end;i+=3*size) {
      const read=(b,j)=>b.readUIntLE(i+j*size,size);
      let k=0;
      while(k<3 && read(original.bin,k)!==read(m.bin,0)) k++;
      assert.ok(k<3 && read(original.bin,(k+1)%3)===read(m.bin,1) &&
        read(original.bin,(k+2)%3)===read(m.bin,2),file);
    }
    original.bin.copy(m.bin,start,start,end);
  }
  assert.ok(raw.equals(copy),'only index rotations allowed: '+file);
}
assert.ok(stamped>0 && checked>=stamped);
console.log('Mesh marks verified',stamped,'of',checked,'original detections 0');
