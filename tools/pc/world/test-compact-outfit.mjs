import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync,readFileSync,rmSync,writeFileSync } from 'node:fs';
import { setImmediate as nextTurn } from 'node:timers/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { collection } from '../../../public/avatar/collection.js';
import { lookFrom } from '../../../public/people/wardrobe.js';
import { fitPerson } from './person.mjs';
import { encodePerson } from './wear.mjs';
import { compactBody } from './compact-outfit.mjs';
import { dresser } from './dresser.mjs';

const root=mkdtempSync(join(tmpdir(),'koop-compact-'));
const file=name=>join(root,name);
const flags=process.argv.includes('--sanitize')
  ? ['-O1','-fsanitize=address,undefined','-fno-omit-frame-pointer','-fno-sanitize-recover=all'] : ['-O3'];
try {
  const cpp=fileURLToPath(new URL('../../../apps/unreal/BuildTools/compact-outfit.cpp',import.meta.url));
  const reader=file('reader');
  execFileSync(process.env.CXX||'c++',['-std=c++17','-Wall','-Wextra','-Wshadow','-Werror',...flags,cpp,'-o',reader]);
  for (const [i,season,walk] of [[1,'w',5],[2,'s',17],[3,'m',22]]) {
    const {label,...avatar}=collection[i];
    const look=lookFrom(avatar,{id:'walker-'+i,age:35,season});
    const model=await fitPerson(look,'mini',walk);
    try {
      const plain=encodePerson(model,31,4,'mini',true);
      const packed=encodePerson(model,31,4,'mini',true,true);
      assert.equal(plain.out.toString('ascii',0,4),'KWO1');
      assert.equal(packed.out.toString('ascii',0,4),'KWC1');
      assert.ok(packed.out.length<plain.out.length);
      assert.deepEqual(plain.expression,packed.expression);
      assert.deepEqual(plain.finish,packed.finish);
      writeFileSync(file('plain.kwo'),plain.out);
      writeFileSync(file('compact.kwo'),packed.out);
      writeFileSync(file('face.kwe'),packed.expression);
      writeFileSync(file('paint.kwp'),packed.finish);
      execFileSync(reader,[],{cwd:root,stdio:'inherit'});
      assert.equal(compactBody(model.body,null),undefined);
      if (i===1) {
        const old=encodePerson({...model,joints:null},31,4,'mini',true,true);
        assert.deepEqual(old.out,plain.out);
      }
      console.log('[PASS] Source clothing',plain.out.length,'to',packed.out.length,'bytes, unchanged face and materials');
    } finally {model.dispose();}
  }
  const worker=dresser(root,31,'mini',{strictLook:true});
  try {
    const change=i=>{
      const {label,...base}=collection[i];
      worker.set(base,{},lookFrom(base,{id:'fixture'+i,age:37,season:'w'}),{walk:5,compact:true});
    };
    change(1);
    await nextTurn();
    assert.ok(worker.busy);
    worker.set(null);
    assert.equal(worker.ready,0);
    change(2);
    await worker.idle();
    assert.equal(worker.ready,3);
    for (const [name,tag] of [['Outfit.kwo','KWC1'],['Palette.kwp','KWP1'],['Expression.kwe','KWE1']]) {
      const bytes=readFileSync(file(name));
      assert.equal(bytes.toString('ascii',0,4),tag);
      assert.equal(bytes.readUInt32LE(4),31);
      assert.equal(bytes.readUInt32LE(8),3);
    }
    change(3);
  } finally { await worker.close(); }
  assert.equal(worker.ready,0);
  assert.equal(worker.busy,false);
  assert.equal(readFileSync(file('Outfit.kwo')).readUInt32LE(8),3);
  console.log('[PASS] Departure in flight, replacement outfit, shutdown and late publication');
} finally {
  rmSync(root,{recursive:true,force:true});
}
