// Exercise the Unreal instance input with actual PC rigs and the original
// static fallback. All generated meshes live in a disposable folder.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync,rmSync,writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { crc32 } from 'node:zlib';
import { encodeMesh } from '../tools/pc/ue-mesh.mjs';
import { crowdTables } from '../tools/pc/world/layers.mjs';
import { faceTable } from '../tools/pc/world/faces.mjs';
import { citizens } from '../tools/pc/world/models.mjs';

const dir=mkdtempSync(join(tmpdir(),'koop-passers-'));
try {
  const save=(name,data)=>writeFileSync(join(dir,name),data);
  const {table,faces,walks}=await crowdTables(52);
  save('Citizens.kgc',table);
  save('Faces.kgf',faceTable(52,faces));
  save('Walks.kgw',walks);
  const bindings=Buffer.alloc(faces.length*4);
  let total=0,at=16,frames=0;
  await citizens((name,hash,info,node,prim)=>{
    const body=Math.floor(frames/48);
    assert.equal(info.crowdRig,body);
    if (frames%48===0) {
      const next=at+40+table.readUInt32LE(at+32)+48*20*12*2;
      assert.equal('crowd/'+table.toString('ascii',at,table.indexOf(0,at))+'_0',name);
      bindings.writeUInt32LE(crc32(table.subarray(at+40,next))||1,body*4);
      at=next;
    }
    assert.equal(info.crowdBind,bindings.readUInt32LE(body*4));
    frames++;
    if (!name.endsWith('_0')) return;
    const actual=encodeMesh(node,prim);
    save(name.substring(6)+'.kwm',actual);
    const legacy=encodeMesh(node,prim.clone().setAttribute('TEXCOORD_0',null).setAttribute('TEXCOORD_1',null));
    const count=actual.readUInt32LE(4);
    for (let i=0;i<count;i++) {
      const at=16+i*56;
      assert.equal(actual.readFloatLE(at+24),-1-i%32);
      assert.equal(actual.readFloatLE(at+28),Math.floor(i/32));
      assert.equal(Math.floor(actual.readFloatLE(at+32)/16),total);
      actual.fill(0,at+24,at+40);
    }
    assert.deepEqual(actual,legacy);
    total++;
  });
  assert.equal(total,faces.length);
  assert.equal(frames,total*48);
  assert.equal(at,table.length);
  save('Bindings.bin',bindings);
  const exe=join(dir,'passers');
  const flags=process.argv.includes('--sanitize')?['-fsanitize=address,undefined','-fno-omit-frame-pointer']:[];
  execFileSync(process.env.CXX||'c++',['-std=c++17','-O2','-Wall','-Wextra','-Werror',...flags,
    fileURLToPath(new URL('./pc-passers.cpp',import.meta.url)),'-o',exe],{stdio:'inherit'});
  execFileSync(exe,[],{cwd:dir,stdio:'inherit'});
} finally {
  rmSync(dir,{recursive:true,force:true});
}
