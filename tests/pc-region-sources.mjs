// The same loader hooks used by compile-region see the worker's shop data
// and frontage modules even outside Seoul. One rejected path loses the bake.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { regionCache } from '../tools/pc/world/region-cache.mjs';

const repo=fileURLToPath(new URL('../',import.meta.url)), inputs=new Set();
const hook=registerHooks({
  load(url,context,next) {
    if (url.startsWith('file:')) inputs.add(relative(repo,fileURLToPath(url)).split(sep).join('/'));
    return next(url,context);
  }
});
try { await import('../src/worker-tables.js'); }
finally { hook.deregister(); }
assert.ok(inputs.has('data/real-shops.json') && inputs.has('data/annexes.json'));
assert.ok([...inputs].some(p=>p.endsWith('-fronts.mjs')));

const root=mkdtempSync(join(tmpdir(),'pc region tables '));
try {
  const out=join(root,'out','pc-ue'), tile='154_186', region=join(out,tile);
  const digest=content=>createHash('sha256').update(content).digest('hex');
  const hashes={layout:digest('layout'),geometry:digest('mesh')};
  const put=(file,value)=>{
    mkdirSync(dirname(file),{recursive:true});
    writeFileSync(file,value);
  };
  put(region+'.json','layout');
  put(region+'.kwr','mesh');
  for (const name of inputs) put(join(root,name),'original');
  const stage=regionCache(out,root);
  stage.store(tile,[...inputs],hashes);
  const unsupported=['data/other.json','scripts/jongno/other.mjs','scripts/other/west-fronts.mjs',
    '../data/real-shops.json','scripts/jongno/../jongno/avenue-fronts.mjs'];
  for (const name of unsupported) stage.store(name,[...inputs,name],hashes);
  stage.finish();
  const hit=()=>regionCache(out,root).current(tile,region);
  assert.ok(hit(),'a complete worker table recipe should be reusable');
  for (const name of inputs) {
    put(join(root,name),'changed');
    assert.equal(hit(),false,name);
    put(join(root,name),'original');
  }
  const next=regionCache(out,root);
  assert.ok(next.current(tile,region));
  for (const name of unsupported) assert.equal(next.current(name,region),false,name);
  console.log('PC region reuse checked',inputs.size,'worker table inputs and',unsupported.length,'unsupported paths');
} finally {
  rmSync(root,{recursive:true,force:true});
}
