// Simulate a shared edge, a missing neighbour, a local-only edit, a
// stale texture and an optional PC replacement. No game build or engine.
import assert from 'node:assert/strict';
import { join,dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { mkdtempSync,rmSync,writeFileSync,mkdirSync,readFileSync,statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { regionCache } from '../tools/pc/world/region-cache.mjs';
import { meshCache,writeChanged } from '../tools/pc/mesh-cache.mjs';
import { prepareEditor } from '../tools/pc/develop.mjs';

const sha=x=>createHash('sha256').update(x).digest('hex');
const root=mkdtempSync(join(tmpdir(),'KO OP edited source '));
const out=join(root,'out','pc-ue');
const put=(name,body='game')=>{
  mkdirSync(dirname(name),{recursive:true});
  writeFileSync(name,body);
};
try {
  const a='public/korea/left.bin',b='public/korea/right.bin',both='public/korea/bridge.bin';
  put(join(root,both)); put(join(root,a));
  const first=regionCache(out,root);
  for (const [key,inputs] of [['a',[a,both]],['b',[b,both]]]) {
    for (const ext of ['.kwr','.json']) put(join(out,key+ext),key);
    first.store(key,inputs,{layout:sha(key),geometry:sha(key)});
  }
  first.finish();
  function inspect(left,right) {
    const old=regionCache(out,root);
    assert.equal(old.current('a',join(out,'a')),left);
    assert.equal(old.current('b',join(out,'b')),right);
  }
  inspect(true,true);
  put(join(root,'public/npc/life-pay.js'),'changed');
  inspect(true,true);
  put(join(root,a),'local');inspect(false,true);
  put(join(root,a));put(join(root,b),'new');inspect(true,false);
  put(join(root,both),'shared');inspect(false,false);
  put(join(root,both));put(join(out,'a.kwr'),'bad');inspect(false,false);
  const world=join(out,'Unreal','World.json');
  const geo=join(out,'Unreal','Meshes','SM_test.kwm'),tex=join(out,'Unreal','Textures','T_test.kwt');
  const entry={sha256:sha('model')};
  const parts=[{name:'SM_test',hash:sha('mesh'),maps:{colour:{name:'T_test',hash:sha('tex')}}}];
  put(world,JSON.stringify({groups:[{id:'gate',category:'prop',variants:[{tier:'base',sourceHash:entry.sha256,parts}]}]}));
  put(geo,'mesh');put(tex,'tex');
  meshCache(out).finish();
  const m=meshCache(out);
  assert.deepEqual(m.get('gate','base',entry).parts,parts);
  assert.equal(m.get('gate','base',{sha256:sha('edited model')}),undefined);
  assert.equal(m.get('gate','ultra',entry),undefined);
  assert.equal(m.get('gate','base',{...entry,credit:'updated'}).credit,'updated');
  assert.equal(meshCache(out,{force:true}).get('gate','base',entry),undefined);
  const time=statSync(geo).mtimeMs;
  assert.equal(writeChanged(geo,Buffer.from('mesh')),false);
  assert.equal(statSync(geo).mtimeMs,time);
  assert.ok(writeChanged(tex,'bad'));
  assert.equal(meshCache(out).get('gate','base',entry),undefined);
  put(tex,'tex');put(geo,'bad');
  assert.equal(meshCache(out).get('gate','base',entry),undefined);
  put(geo,'mesh');put(world,readFileSync(world,'utf8')+' ');
  assert.equal(meshCache(out).get('gate','base',entry),undefined);
  console.log('[PASS] Regional dependencies, new neighbour, seam, unchanged mesh, texture and override');
  // Unchanged canvas data can reuse its conversion across runs. A
  // changed drawing or torn file always takes the full conversion path.
  for (const name of ['liveries','districtPaint']) {
    const inputHash=sha('canvas'),hash=sha('surface');
    const record={hash,name:'T_1_'+hash.slice(0,24)};
    const file=join(out,'Unreal','Textures',record.name+'.kwt');
    put(file,'surface');
    const body={groups:[],[name]:[{maps:{albedo:{...record,uv:0,inputHash}}}]};
    put(world,JSON.stringify(body));
    meshCache(out).finish();
    assert.deepEqual(meshCache(out).paint(inputHash),record);
    assert.equal(meshCache(out,{force:true}).paint(inputHash),undefined);
    assert.equal(meshCache(out).paint(sha('another drawing')),undefined);
    put(file,'torn');
    assert.equal(meshCache(out).paint(inputHash),undefined);
    put(file,'surface');
    put(world,JSON.stringify(body)+' ');
    assert.equal(meshCache(out).paint(inputHash),undefined);
    body[name][0].maps.albedo.name='../wrong-file';
    put(world,JSON.stringify(body));
    meshCache(out).finish();
    assert.equal(meshCache(out).paint(inputHash),undefined);
  }
  // Exercise the real development planner with a substitute for engine
  // subprocesses. A successful plan is not evidence of an editor build.
  const steps=[],app=join(root,'apps/unreal'),content=join(app,'Content/KOOP');
  const setup={folder:root,log(){},invoke(action){
    if (action==='editor') return {root,exe:join(root,'Engine/Binaries/Linux/UnrealEditor'),version:[5,6,1]};
    steps.push(action);
    if (action==='build') put(join(app,'Binaries/Linux/UnrealEditor-KOOPWorld.so'));
    if (action==='bake') {
      for (const name of ['Skips.kws','World.json'])
        put(join(content,'Runtime',name),readFileSync(join(out,'Unreal',name)));
      put(join(content,'Generated/V4/Model.uasset'));
    }
  },refresh({requested}) {
    assert.deepEqual(requested,['unreal']);
    steps.push('models');
    put(world,readFileSync(join(root,'public/models/home.glb')));
    put(join(out,'Unreal/Skips.kws'));
  }};
  function check(...expected) {
    steps.length=0;
    prepareEditor(setup);
    assert.deepEqual(steps,expected);
  }
  put(join(root,'public/models/home.glb'));
  put(join(root,'tools/pc/world/region.mjs'),'baked tile');
  put(join(root,'tools/pc/world/locks.mjs'),'base hair');
  check('models','build','bake');
  put(join(root,'public/npc/life-pay.js'),'new rate');
  put(join(root,'public/phone/phone.js'),'new phone');
  put(join(root,'public/chunks/height_0_0.bin'),'live tile');
  put(join(root,'tools/pc/world/locks.mjs'),'fit hair live');
  put(join(root,'tools/pc/studio/view.mjs'),'lighting');
  check();
  put(join(root,'public/models/home.glb'),'new facade');
  check('models','bake');
  put(join(app,'Source/Camera.cpp'),'new shading');
  check('build','bake');
  put(join(content,'Runtime/World.json'),'other pack');
  check('bake');
  check();
  put(join(root,'out/pc/ultra/models/home.glb'),'ultra');
  assert.throws(()=>prepareEditor({...setup,refresh(){throw Error('Stale replacement');}}),/Stale replacement/);
  check('models');
  // An author may save new art, or another terminal replace a scene,
  // after the input check but before the engine finishes baking.
  const receipt=join(root,'out/pc-sync/editor.json');
  for (const [file,edit] of [[join(root,'public/models/home.glb'),'evening facade'],[world,'external scene']]) {
    const saved=readFileSync(receipt);
    put(join(content,'Runtime/World.json'),'stale');
    const interrupted={...setup,invoke(action,...args) {
      const result=setup.invoke(action,...args);
      if (action==='bake') {
        put(join(content,'Generated/V4/Model.uasset'),'partial bake');
        put(file,edit);
      }
      return result;
    }};
    assert.throws(()=>prepareEditor(interrupted),/changed during/);
    assert.deepEqual(readFileSync(receipt),saved);
    check('models','bake');
    check();
  }
  console.log('[PASS] Development plan keeps play live, updates changed models and recompiles only on engine changes');
} finally {
  rmSync(root,{recursive:true,force:true});
}
