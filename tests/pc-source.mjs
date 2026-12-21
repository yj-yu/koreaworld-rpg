import assert from 'node:assert/strict';
import { mkdtempSync,mkdirSync,rmSync,symlinkSync,writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { assets,assetPath,assetChanges } from '../tools/pc/asset-index.mjs';
import { addPhase,gamePath,recordLoader } from '../tools/pc/source-trace.mjs';
import { impact } from '../tools/pc/impact.mjs';
import { discover,reviewed,sampleStorageNames,storageChanges } from '../tools/pc/storage-index.mjs';
import { slotKeys } from '../tools/pc/world/progress.mjs';

const origin='http://127.0.0.1:9321';
const url=origin+'/src/main.js?token=never-save#record';
assert.equal(gamePath(origin,url),'src/main.js');
assert.equal(gamePath(origin,origin+'/npc/npc.js?import'),'public/npc/npc.js');
assert.equal(gamePath(origin,origin+'/public/npc/a.mjs'),'public/npc/a.mjs');
for (const address of ['','data:about','file:///tmp/data.js','https://example.org/src/main.js',
  'http://127.0.0.1:8321/src/main.js','http://user:secret@127.0.0.1:9321/src/main.js',
  ...['/tools/pc/spec.mjs','/node_modules/x.js','/out/slot.js','/src/data.json',
    '/@fs/abc.mjs','/src/a.js?raw','/src/a.js?url','/npc/%2Fdata.js'].map(x=>origin+x)])
  assert.equal(gamePath(origin,address),undefined);

const log=new Map();
const fn=(startOffset,count=1)=>({functionName:'private',ranges:[{startOffset,endOffset:startOffset+10,count}]});
addPhase(log,origin,'startup',[{url,functions:[fn(0),fn(100,0)]}]);
assert.equal(log.size,0);
addPhase(log,origin,'walk',[{url,functions:[fn(20),fn(20,5),fn(100,2)]},
  {url:'http://outside/scripts/nav.js',functions:[fn(100)]}]);
addPhase(log,origin,'drive',[{url,functions:[fn(20,12)]}]);
assert.deepEqual([...log.keys()],['src/main.js']);
assert.equal(log.get('src/main.js').spans.size,2);
assert.deepEqual([...log.get('src/main.js').phases],['walk','drive']);
assert.throws(()=>addPhase(log,origin,'invalid',[]));
const traffic={type:'Script',request:{url:origin+'/traffic-ext/a.js?private=1'},
  initiator:{type:'script',stack:{callFrames:[{url:'blob:ignore'},{url},{url:origin+'/src/b.js'}]}}};
recordLoader(log,origin,{...traffic,type:'Fetch'});
recordLoader(log,origin,{...traffic,initiator:{type:'other'}});
assert.equal(log.size,1);
recordLoader(log,origin,traffic);
assert.deepEqual([...log.get('public/traffic-ext/a.js').requestedBy],['src/main.js']);
assert.equal(log.get('public/traffic-ext/a.js').spans.size,0);

const row=(file,info={})=>({file,sha256:'a'.repeat(64),imports:[],reachableFrom:[],...info});
const old={format:1,rows:[
  row('src/main.js',{imports:['src/road.js'],phases:['drive']}),
  row('src/road.js',{imports:['src/main.js','public/pay.js'],reachableFrom:['movement']}),
  row('public/pay.js',{offline:true,phases:['citizens']}),
  row('public/menu.js',{dynamic:1,phases:['places']})]};
const after={format:1,rows:[
  old.rows[0],row('src/road.js',{imports:['public/fare.js'],sha256:'b'.repeat(64)}),
  row('public/fare.js',{reachableFrom:['save']}),
  {...old.rows[3],sha256:'c'.repeat(64)}]};
const out=impact(old,after);
// Include a late data response with no JS edits. Keep requests, actor
// arguments and private URLs out of the inventory, even during profiling.
const testFolder=mkdtempSync(join(tmpdir(),'KO-OP-assets-'));
try {
  const fixture=file=>join(testFolder,file);
  for(const folder of ['src','data','public/data/npc','public/north','public/models'])
    mkdirSync(fixture(folder),{recursive:true});
  const timetable='public/data/npc/routines.json',hero='public/models/문.glb';
  for(const file of ['world.json','index.html','src/main.js',timetable,hero,'data/roads.bin'])
    writeFileSync(fixture(file),'first');
  const dataUrl=origin+'/data/npc/routines.json?name=never-save#private';
  assert.equal(assetPath(origin,origin+'/'),'index.html');
  assert.equal(assetPath(origin,dataUrl),timetable);
  assert.equal(assetPath(origin,origin+'/models/'+encodeURIComponent('문.glb')),hero);
  for (const path of ['','https://example.org/data/a.bin','file:///private/data.bin',
    'http://user:secret@127.0.0.1:9321/data/a.bin',origin+'/models/a.glb?raw',
    origin+'/models/%2fhome.bin',origin+'/.git/HEAD',origin+'/src/main.js',origin+'/models/%25%xx'])
    assert.equal(assetPath(origin,path),undefined);
  const observations=new Map();
  recordLoader(observations,origin,{...traffic,type:'Fetch',request:{url:dataUrl}});
  recordLoader(observations,origin,{...traffic,type:'Fetch',request:{url:dataUrl},
    initiator:{type:'script',url:origin+'/src/never-save.js'}});
  observations.get(timetable).phases.add('citizens');
  const delivered=new Set([timetable,'public/no-such-file.bin']);
  const scan=()=>assets(testFolder,delivered,observations,new Set([timetable]));
  const baseline=scan();
  assert.deepEqual(baseline.total,{files:5,bytes:25,observed:1,offline:1});
  assert.ok(!/never-save|no-such-file|private/.test(JSON.stringify(baseline)));
  assert.deepEqual(assetChanges(baseline,scan()),[]);
  writeFileSync(fixture(timetable),'other'); // same size, different day
  rmSync(fixture(hero));
  writeFileSync(fixture('public/north/atlas.bin'),'next');
  const updated=scan();
  const changed=impact({...old,assets:baseline},{...old,assets:updated});
  assert.equal(changed.changes.length,0);
  assert.equal(changed.assetChanges.length,3);
  const routines=changed.assetChanges.find(c=>c.file===timetable);
  assert.deepEqual(routines,{file:timetable,change:'modified',bytes:0,observed:true,offline:true,
    previous:['citizens'],requestedBy:['src/main.js']});
  assert.ok(changed.phases.includes('citizens') && changed.phases.includes('drive'));
  assert.ok(changed.adapters.includes('movement'));
  assert.equal(changed.assetChanges.find(c=>c.file===hero).change,'removed');
  for(const command of ['test:clients','test:pc-city','test:pc-minds','test:pc-districts',
    'pc:source:check -- --profile ultra --trace --atlas','pc:sync -- --check'])
    assert.ok(changed.commands.includes(command),command);
  assert.equal(impact(old,{...old,assets:baseline}).assetChanges,null);
  assert.throws(()=>assetChanges({...baseline,rows:[...baseline.rows,baseline.rows[0]]},updated));
  assert.throws(()=>assetChanges({...baseline,rows:[{...baseline.rows[0],file:'public/../../../home'}]},updated));
  assert.throws(()=>assetChanges({...baseline,rows:[{...baseline.rows[0],phases:['private?name']} ]},updated));
  if (process.platform!=='win32') {
    symlinkSync(fixture('index.html'),fixture(hero));
    assert.throws(scan,/linked/);
  }
} finally {rmSync(testFolder,{force:true,recursive:true});}
console.log('[PASS] Model removal, same-size routine changes, late requests and older source inventories');
const usage={rows:[],computed:[{file:'public/menu.js',unresolved:1}]};
const sample={...old,storage:usage};
assert.deepEqual(impact(sample,sample).computedStorage,[]);
const sameCount=impact(sample,{...after,storage:usage});
assert.deepEqual(sameCount.computedStorage,[{file:'public/menu.js',from:1,to:1}]);
assert.ok(sameCount.commands.includes('pc:coverage -- --check-storage'));
assert.deepEqual(impact(sample,old).computedStorage,[{file:'public/menu.js',from:1,to:0}]);
assert.throws(()=>impact(old,{...after,storage:{rows:[],computed:[{file:'../bad',unresolved:3}]}}));
assert.equal(out.affected,5);
assert.deepEqual(out.changes.map(v=>v.change),['added','modified','removed','modified']);
assert.deepEqual(out.phases,['citizens','drive','places']);
assert.deepEqual(out.extraPlayback,['public/fare.js','public/menu.js','src/road.js']);
assert.ok(['test:clients','test:pc-motion','pc:slot:check'].every(k=>out.commands.includes(k)));
assert.deepEqual(impact(old,old).changes,[]);
assert.deepEqual(impact(old,old).commands,[]);
for (const changed of [row('public/app-ext/north-extra.js'),row('public/places/example.js',{phases:['venues']})]) {
  const withPlace={...old,rows:[...old.rows,changed]};
  for (const diff of [impact(old,withPlace),impact(withPlace,old)]) {
    assert.ok(diff.commands.includes('pc:source:check -- --profile ultra --trace --atlas'));
    assert.ok(!diff.commands.includes('pc:source:check -- --trace'));
  }
}
const loaded=impact({...old,rows:[...old.rows,row('public/traffic-ext/a.js',
  {requestedBy:['src/road.js'],group:'mobility'})]},old);
assert.deepEqual(loaded.adapters,['movement']);
assert.ok(loaded.commands.includes('test:pc-vehicles'));
for (const phase of ['jobs','metro','purchase','phone','residents']) {
  const changed=impact({...old,rows:[...old.rows,row('public/reward.js',{phases:[phase]})]},old);
  assert.ok(changed.commands.includes('pc:slot:check -- --motion'));
}
const newShop=impact(old,{...old,rows:[...old.rows,row('public/interact/order.js')]});
assert.ok(newShop.commands.includes('pc:slot:check -- --motion'));
assert.throws(()=>impact({...old,format:8},after));
assert.throws(()=>impact({...old,rows:[row('src/../../personal.js')]},after));
assert.throws(()=>impact({...old,rows:[...old.rows,old.rows[0]]},after));
console.log('[PASS] First-party traces, call counts, cycles, removed imports and late-bound paths');

const source=discover('public/npc/future.js',[
  'const local="device.mode",STORE_KEY="koreaCityStamps";',
  'let hold=STORE_KEY+":held", life=KEY+".life";',
  'localStorage.setItem(local, "payload"); localStorage["new.fare"]=1;',
  'localStorage.getItem("new.game.setting"); // localStorage.getItem("fake")',
  'localStorage.getItem(name); sessionStorage.getItem("temporary");'
].join('\n'),'seoulsim.nim.key');
assert.deepEqual([...source.names].sort(),['device.mode','koreaCityStamps','koreaCityStamps:held',
  'new.fare','new.game.setting','seoulsim.nim.key.life']);
assert.equal(source.unresolved,1);
const scopes=discover('public/check.js',[
  'const fuel={byCar:"car.gas", key:"car.km"}, BASE="work", next=BASE+".month";',
  'const body={"save.wallet":"*", "save.cash":"*"};',
  'for(const name in body) store.getItem(name);',
  'const code="outside";',
  'function one(code){localStorage.getItem(code)}',
  'function two(){const code="inside";localStorage.getItem(code)}',
  'localStorage["getItem"](next); localStorage.setItem(fuel.byCar,"");',
  'localStorage.getItem(fuel["key"]);',
  'let change="stale";change=get();localStorage[change]=1;',
  'const moved={k:"old"};moved.k=get();localStorage.getItem(moved.k);',
  'const untrusted={k:"mixed",...value};localStorage.getItem(untrusted.k);',
  'const dynamic=getOther();localStorage.removeItem(dynamic);',
  'localStorage.setItem(code,"");'
].join('\n'));
assert.deepEqual([...scopes.names].sort(),['car.gas','car.km','inside','outside','save.cash','save.wallet','work.month']);
assert.equal(scopes.unresolved,5);
const npc=discover('public/npc/npc-ui.js',[
  'function create(X){const {KEY}=X;const k=KEY+".llm";',
  '  window.localStorage["ui.saved"]=true;',
  '  function temp(KEY){localStorage.getItem(KEY+".other")}',
  '  function another(X){const {KEY}=X;localStorage.getItem(KEY+".hidden")}',
  '  localStorage.getItem(k); }'
].join('\n'),'seoulsim.nim.key');
assert.deepEqual([...npc.names].sort(),['seoulsim.nim.key.llm','ui.saved']);
assert.equal(npc.unresolved,2);
assert.equal(new Set(slotKeys).size,slotKeys.length);
for (const key of ['nationsim','univ.passport.v1','seoulworld-rpg.ai-oracle.sec.v1','seoulworld-rpg.online.v1'])
  assert.ok(reviewed.includes(key) && !slotKeys.includes(key));
const mock={length:2,key:i=>i?'private-test-key':slotKeys[0],getItem(){assert.fail('Storage contents read');}};
const preserve=Object.getOwnPropertyDescriptors(globalThis);
try {
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:mock});
  Object.defineProperty(globalThis,'location',{configurable:true,value:new URL(origin)});
  const sample=sampleStorageNames({origin,keys:reviewed});
  assert.deepEqual(sample,{ids:[reviewed.indexOf(slotKeys[0])],unknown:1});
  assert.throws(()=>sampleStorageNames({origin:'http://localhost',keys:reviewed}),/local game page/);
} finally {
  for (const key of ['localStorage','location']) {
    if (preserve[key]) Object.defineProperty(globalThis,key,preserve[key]);
    else delete globalThis[key];
  }
}
const storage=(...keys)=>({rows:keys.map(([key,owner,found=true])=>({key,owner,sources:found?['public/item.js']:[]}))});
const prevKeys=storage(['cash','player'],['progress','player'],['old','cache']);
const nextKeys=storage(['cash','citizen'],['progress','player',false],['new','review']);
const changed=storageChanges(prevKeys,nextKeys);
assert.deepEqual(changed.map(c=>c.key),['cash','new','old','progress']);
assert.ok(changed.at(-1).sourceLost);
const changes=impact({...old,storage:prevKeys},{...old,storage:nextKeys});
assert.ok(changes.commands.includes('pc:coverage -- --check-storage'));
assert.ok(changes.commands.includes('pc:slot:check -- --motion'));
assert.deepEqual(storageChanges(undefined,nextKeys),[]);
console.log('[PASS] Storage source, ownership, missing use and key-only sampling');
