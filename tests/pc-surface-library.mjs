// Native-only map packing. A map must be checked before Unreal opens it,
// including changes in colour space, address mode and revision.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync,readFileSync,rmSync,writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { readInput } from '../tools/pc/editor-input.mjs';
import { surfaceLibrary,mapLibrary } from '../tools/pc/world/surface-library.mjs';

const tmp=mkdtempSync(join(tmpdir(),'KOOP surface '));
try {
  const data=await surfaceLibrary(tmp),names=Object.keys(data.surfaceLibrary);
  assert.equal(names.length,9);
  const header=readFileSync(new URL('../apps/unreal/Source/KOOPWorldEditor/KoopMaterials.h',import.meta.url),'utf8');
  const bound=new Set([...header.matchAll(/Bind\(\w+,TEXT\("(\w+)"\)\);/g)].map(m=>m[1]));
  assert.deepEqual(bound,new Set(names));
  for (const name of names) {
    const {hash,name:key}=data.surfaceLibrary[name];
    const [,mode,address]=mapLibrary[name],bytes=readInput(join(tmp,'Textures',key+'.kwt'));
    assert.equal(key,'T_1_'+hash.slice(0,24));
    assert.equal(createHash('sha256').update(bytes).digest('hex'),hash);
    assert.equal(bytes.toString('ascii',0,4),'KWT1');
    assert.equal(bytes.length,24+4*bytes.readUInt32LE(4)*bytes.readUInt32LE(8));
    assert.equal(bytes.readUInt32LE(12),mode);
    for (const i of [16,20]) assert.equal(bytes.readUInt32LE(i),address===10497?0:1);
  }
  writeFileSync(join(tmp,'library.json'),JSON.stringify(data));
  const python=process.env.PYTHON || (process.platform==='win32'?'python':'python3');
  execFileSync(python,['-B','-c',`
import json,sys
from pathlib import Path
import prepare
d=Path(sys.argv[1])
data=json.loads((d/'library.json').read_text())
assert prepare.check_library(d,{}, {}) is None
assert prepare.check_library(d,data,{}) == data['libraryKey']
def reject(item):
    try: prepare.check_library(d,item,{})
    except ValueError: return
    raise AssertionError("corrupt map accepted")
reject({**data, "libraryKey": "a"*24})
reject({**data, "surfaceLibrary": {}})
path=d/'Textures'/(data["surfaceLibrary"]["Turf"]["name"]+'.kwt')
stored = path.read_bytes()
raw = prepare.read_input(path)
if stored.startswith(b'KZP1'):
    path.write_bytes(stored[:-1])
    reject(data)
path.write_bytes(raw)
assert prepare.check_library(d,data,{}) == data['libraryKey']
with path.open('r+b') as out:
    out.seek(12)
    out.write(bytes([0]))
reject(data)
`,tmp],{cwd:fileURLToPath(new URL('../apps/unreal/BuildTools/',import.meta.url)),stdio:'inherit'});
  console.log('[PASS] Original road, turf, scan, facade and store textures, map revision and damaged input');
} finally {
  rmSync(tmp,{recursive:true,force:true});
}
