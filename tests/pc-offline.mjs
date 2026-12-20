// Exercise the staged graph, not a source import which could reach files
// left out of the downloadable build. Use only generated, anonymous data.
import assert from 'node:assert/strict';
import { dirname,join } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { mkdirSync,mkdtempSync,readFileSync,rmSync,symlinkSync,unlinkSync,writeFileSync } from 'node:fs';
import { runtimeFiles } from '../tools/pc/runtime-index.mjs';
import { stageRules } from '../tools/pc/runtime.mjs';

const folder=mkdtempSync(join(tmpdir(),'KO-OP local '));
const put=(path,text)=>{
  mkdirSync(dirname(join(folder,path)),{recursive:true});
  writeFileSync(join(folder,path),text);
};
try {
  const entry='public/npc/test.js';
  put('tools/pc/runtime-files.json',JSON.stringify([entry]));
  put(entry,"// 새 게임 규칙\nimport { rate } from '../lib/pay.js'; export { rate };");
  put('public/lib/pay.js',"export { rate } from './wage.js';");
  put('public/lib/wage.js',"import '../npc/test.js'; export const rate=12; import('./bonus.mjs');");
  put('public/lib/bonus.mjs',"throw Error('never execute while reading');");
  put('public/lib/unused.js','');
  assert.deepEqual(runtimeFiles(folder),['public/lib/bonus.mjs','public/lib/pay.js','public/lib/wage.js',entry]);
  put('public/lib/pay.js','export const rate=25;');
  assert.deepEqual(runtimeFiles(folder),['public/lib/pay.js',entry]);
  for (const invalid of ["import 'external';","import('../../private.js');","import(next);",
    "import './missing.js';","import '../lib/payload.json';","import './bad' + x;"]) {
    put(entry,invalid);
    assert.throws(()=>runtimeFiles(folder),undefined,invalid);
  }
  if (process.platform!=='win32') {
    put(entry,"import './linked.js';");
    const path=join(folder,'public/npc/linked.js');
    symlinkSync(join(folder,'public/lib/pay.js'),path);
    assert.throws(()=>runtimeFiles(folder),/Linked/);
    unlinkSync(path);
  }
  stageRules(folder,{});
  const copied=path=>join(folder,'simulation',path);
  for (const file of runtimeFiles()) assert.deepEqual(readFileSync(copied(file)),readFileSync(file));
  const {stageLife,captureLife,QUEST}=await import(pathToFileURL(copied('tools/pc/life-state.mjs')));
  const file=await captureLife({[QUEST]:'{"won":13500}'});
  const rows=await stageLife(file);
  assert.deepEqual(await captureLife(rows),file);
  console.log('[PASS] Staged life rules, transitive imports, cycles, exports, invalid paths and stale dependencies');
} finally {rmSync(folder,{recursive:true,force:true});}
