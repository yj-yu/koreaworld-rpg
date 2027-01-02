// node tests/pc-blocks.mjs --sanitize --pack out/pc-ue/Unreal/Visits
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtempSync,readFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
const {values:{sanitize,pack}}=parseArgs({options:{sanitize:{type:'boolean'},pack:{type:'string'}}});
const dir=mkdtempSync(join(tmpdir(),'koop-blocks-')),reader=join(dir,'reader');
const source=f=>fileURLToPath(new URL(f,import.meta.url));
try {
  execFileSync(process.env.CXX||'c++',['-std=c++17','-O2','-Wall','-Wextra','-Wshadow','-Werror',
    '-I',source('../apps/unreal/Source/KOOPWorld/Public'),
    ...sanitize?['-fsanitize=address,undefined','-fno-omit-frame-pointer','-fno-sanitize-recover=all']:[],
    source('pc-blocks.cpp'),'-o',reader]);
  const files=[];
  if(pack) {
    const {places}=JSON.parse(readFileSync(join(pack,'Index.json')));
    for(const {tile,geometry} of places) {
      assert(tile.length===2 && tile.every(Number.isInteger));
      const path=join(pack,'Regions',tile.join('_')+'.kwr');
      assert.equal(createHash('sha256').update(readFileSync(path)).digest('hex'),geometry);
      files.push(path,...tile.map(String));
    }
    assert(files.length>0);
  }
  console.log(execFileSync(reader,files,{encoding:'utf8'}).trim());
  console.log('[PASS] Procedural mesh bins preserve triangles, winding, positions, material inputs and original indices');
} finally {
  rmSync(dir,{recursive:true,force:true});
}
