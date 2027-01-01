// The standard view reads a prefix of the detailed triangle list. An
// automatic mesh reorder can keep a valid GLB but swap its two layers.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';

const doc=new Document(), buffer=doc.createBuffer(), io=new NodeIO();
const pos=[], idx=[];
for(let z=0;z<32;z++)for(let x=0;x<32;x++){
  const i=z*32+x;
  pos.push(x,0,z);
  if(x && z)idx.push(i-33,i-1,i, i-33,i,i-32);
}
const attribute=(type,array)=>doc.createAccessor().setBuffer(buffer).setType(type).setArray(array);
const primitive=doc.createPrimitive()
  .setAttribute('POSITION',attribute('VEC3',new Float32Array(pos)))
  .setIndices(attribute('SCALAR',new Uint16Array(idx)));
const shell=doc.createNode('facade').setMesh(doc.createMesh('facade').addPrimitive(primitive));
doc.createScene().addChild(shell);
const dir=mkdtempSync(join(tmpdir(),'hero-compression-'));
try{
  const ordinary=join(dir,'ordinary.glb'), fitted=join(dir,'fitted.glb');
  writeFileSync(ordinary,await io.writeBinary(doc));
  shell.setExtras({standardCount:31*16*6});
  const source=Buffer.from(await io.writeBinary(doc));
  writeFileSync(fitted,source);
  execFileSync(process.execPath,['scripts/compress-heroes.mjs',ordinary,fitted]);
  assert.ok(readFileSync(ordinary).includes('EXT_meshopt_compression'),'still pack ordinary models');
  assert.ok(source.equals(readFileSync(fitted)),'preserve authored index ranges byte for byte');
}finally{
  rmSync(dir,{recursive:true,force:true});
}
console.log('[PASS] Automatic compression keeps authored standard and detail index ranges');
