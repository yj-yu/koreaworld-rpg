import { strict as assert } from 'node:assert';
import { mkdtempSync,writeFileSync,rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { rigTable } from './layers.mjs';
import { faceTable } from './faces.mjs';
import { citizenRigs } from './models.mjs';
import { crowdMotionMesh } from './crowd-motion.mjs';
import { getArchetypeCadence } from '../../../public/npc/core.js';

const faces=[],kgc=await rigTable(1,faces),plain=Buffer.from(kgc),ref=[];
let at=16;
for await (const {person,body,prim} of citizenRigs()) {
  const moves=person.motion.slice().sort((a,b)=>a.vertex-b.vertex);
  const digits=new Map(person.gripMotion().map(({vertex,delta})=>[vertex,delta]));
  assert.ok(digits.size>=100);
  assert.equal(prim.getAttribute('COLOR_0').getType(),'VEC3');
  assert.equal(crowdMotionMesh(prim,{}),prim);
  const mesh=at+40,n=kgc.readUInt32LE(mesh+4);
  ref.push(getArchetypeCadence(body.id).strideLen*100,moves.length);
  let i=0;
  for (let j=0;j<n;j++) {
    const offset=mesh+16+56*j+52,alpha=kgc.readFloatLE(offset);
    if (digits.has(j)) {
      assert.ok(alpha>=.25 && alpha<.5);
      assert.ok([9,13].includes(person.pair[j]>>8));
      assert.equal(person.share[j],1);
      assert.equal(person.classes[j],0);
      assert.equal(person.finish[j],1);
      const q=alpha*0x1000000;
      const unpack=[((q>>15&127)-64)*.5,((q>>7&255)-128)*.5,((q&127)-64)*.75];
      assert.ok(Math.hypot(...unpack.map((v,k)=>v-digits.get(j)[k]))<.52);
      plain.writeFloatLE(1,offset);
      digits.delete(j);
      continue;
    }
    if (moves[i]?.vertex!==j) { assert.equal(alpha,1);continue; }
    const m=moves[i++];
    assert.equal(person.shade[j],1);
    assert.equal(person.classes[j],0);
    assert.equal(kgc.readFloatLE(offset-16),1);
    assert(alpha>=.5 && alpha<.75);
    plain.writeFloatLE(1,offset);
    ref.push(j,m.kind,...m.blink,...m.joy,m.gaze);
  }
  assert.equal(i,moves.length);
  assert.equal(digits.size,0);
  at=mesh+kgc.readUInt32LE(at+32)+48*20*24;
}
assert.equal(at,kgc.length);
const dir=mkdtempSync(join(tmpdir(),'koop-crowd-motion-'));
try {
  writeFileSync(join(dir,'rig.kgc'),kgc);
  writeFileSync(join(dir,'plain.kgc'),plain);
  writeFileSync(join(dir,'face.kgf'),faceTable(1,faces));
  writeFileSync(join(dir,'moves.bin'),Float32Array.from(ref));
  const cpp=fileURLToPath(new URL('../../../apps/unreal/BuildTools/crowd-motion.cpp',import.meta.url));
  const flags=process.argv.includes('--sanitize')
    ? ['-O1','-fsanitize=address,undefined','-fno-omit-frame-pointer','-fno-sanitize-recover=all'] : ['-O3'];
  const bin=join(dir,'probe');
  execFileSync(process.env.CXX||'c++',['-std=c++17','-Wall','-Wextra','-Wshadow','-Werror',...flags,cpp,'-o',bin],{stdio:'inherit'});
  execFileSync(bin,[],{cwd:dir,stdio:'inherit'});
} finally {
  rmSync(dir,{recursive:true,force:true});
}
