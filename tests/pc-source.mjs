import assert from 'node:assert/strict';
import { mkdtempSync,mkdirSync,readdirSync,rmSync,symlinkSync,writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { assets,assetPath,assetChanges,siteChanges } from '../tools/pc/asset-index.mjs';
import { parkFiles,parks } from '../tools/pc/world/park-sites.mjs';
import { addPhase,gamePath,recordLoader } from '../tools/pc/source-trace.mjs';
import { heroImages } from '../tools/pc/hero-images.mjs';
import { impact } from '../tools/pc/impact.mjs';
import { discover,reviewed,sampleStorageNames,storageChanges,storageIndex } from '../tools/pc/storage-index.mjs';
import { slotKeys } from '../tools/pc/world/progress.mjs';
import { sourceOptions } from '../tools/pc/world/source.mjs';
import { resolveConfig } from 'vite';
import { approachHeight } from '../src/landmarks/ground-reference.js';

// A shared picture the PC importer does not know stops the whole national pack.
const shared=readdirSync(new URL('../public/models/heroes/tex/',import.meta.url)).map(f=>'tex/'+f);
assert.deepEqual(shared.filter(f=>!heroImages.includes(f)),[],'Add new shared pictures to tools/pc/hero-images.mjs');

const bridge={x:10,z:30,groundOffset:[2,-5,11]};
assert.equal(approachHeight(bridge,(x,z)=>x+z),26);
assert.equal(approachHeight(bridge,()=>null),null);
assert.equal(approachHeight(bridge,()=>assert.fail(),(x,z)=>x!==12 || z!==25),null);
assert.equal(approachHeight({...bridge,groundOffset:[2,-5]},(x,z)=>x+z),37);
assert.equal(approachHeight({x:10,z:30},(x,z)=>x+z),40);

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
  // Development downloads are not part of the game inventory.
  for (const folder of ['data/raw','public/data/hdmap-raw','data/ko-personas-51m','data/ko-personas-10pct'])
    mkdirSync(fixture(folder),{recursive:true});
  for (const file of ['data/raw/road.bin','public/data/hdmap-raw/lanes.json','data/KO-OP-NGII-test.zip',
    'data/ko-personas-51m/local.parquet','data/ko-personas-10pct/local.parquet'])
    writeFileSync(fixture(file),'not part of the game');
  assert.equal(assetPath(origin,origin+'/data/hdmap-raw/lanes.json'),undefined);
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
  const stop='public/busb/b_0_0.json';
  mkdirSync(fixture('public/busb'),{recursive:true});
  writeFileSync(fixture(stop),'{}');
  const signage=scan();
  const visit='test:pc-stops -- --sanitize --art --visit';
  assert.ok(impact({...old,assets:baseline},{...old,assets:signage}).commands.includes(visit));
  assert.ok(impact({...old,assets:signage},{...old,assets:baseline}).commands.includes(visit));
  assert.ok(impact(old,{...old,rows:[...old.rows,row('src/props/bus-stops.js')]}).commands.includes(visit));
  rmSync(fixture(stop));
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
  // One GLB can light two different places. A change to the ground
  // should revisit just the affected site. A GLB edit must reach both.
  const write=(file,value)=>writeFileSync(fixture('public/'+file),JSON.stringify(value));
  mkdirSync(fixture('public/chunks'));
  write('chunks/manifest.json',{origin:{lat:36,lon:127,kx:90000,kz:110000}});
  const meta=[{id:'north',glb:'models/arch.glb'},{id:'south',glb:'models/arch.glb'}];
  const place={heroLandmarks:meta.map(({id},i)=>({id,lat:36+i/20,lon:127})),landmarkDemY:{north:27,south:14}};
  write('data/landmarks-meta.json',{meta});
  write('data/world-static.json',place);
  write('models/arch.glb',1);
  const a=scan(),legacy={...a,sites:undefined};
  assert.deepEqual(siteChanges(a,scan()),{placementsCompared:true,rows:[]});
  place.landmarkDemY.south++;
  write('data/world-static.json',place);
  const b=scan(),edit=impact({...old,assets:a},{...old,assets:b});
  assert.ok(edit.commands.includes('pc:art:check -- --visit'));
  assert.ok(edit.commands.indexOf('pc:art:check -- --visit')<edit.commands.indexOf('pc:source:check -- --trace'));
  assert.deepEqual(edit.sites.rows.map(r=>[r.id,r.change]),[['south','placement']]);
  write('data/landmarks-meta.json',{meta,skyline:{gain:{north:1.1}}});
  const c=scan();
  assert.deepEqual(siteChanges(b,c).rows.map(r=>r.id),['north']);
  write('models/arch.glb',2);
  const d=scan();
  assert.deepEqual(siteChanges(c,d).rows.map(r=>[r.id,r.change]),[['north','model'],['south','model']]);
  assert.deepEqual(siteChanges(legacy,d),{...siteChanges(c,d),placementsCompared:false});
  write('data/landmarks-meta.json',{meta:meta.slice(0,1),skyline:{gain:{north:1.1}}});
  const e=scan();
  assert.equal(siteChanges(d,e).rows[0].change,'removed');
  assert.equal(siteChanges(e,d).rows[0].change,'added');
  for (const values of [[a.sites[0],a.sites[0]],...[{asset:'models/../x'},{id:'../x'},{tile:[0,null]},
    {sha256:'123'}].map(change=>[{...a.sites[0],...change}])]) {
    assert.throws(()=>siteChanges({...a,sites:values},d),/Invalid landmark/);
  }
  // Same GLB bytes. Replacing either shared texture affects only the two users of the model.
  mkdirSync(fixture('public/models/heroes/tex'),{recursive:true});
  const name='models/heroes/wall.glb',stone='models/heroes/tex/hanyang-wall-stone.jpg';
  const atlas='models/heroes/tex/bukchon-atlas.jpg';
  const images=[{uri:'tex/hanyang-wall-stone.jpg'},{uri:'tex/bukchon-atlas.jpg'}];
  const body=Buffer.from(JSON.stringify({pad:' '.repeat(512*1024),images}));
  const head=Buffer.alloc(20);
  head.write('glTF');head.writeUInt32LE(2,4);head.writeUInt32LE(20+body.length,8);
  head.writeUInt32LE(body.length,12);head.write('JSON',16);
  writeFileSync(fixture('public/'+name),Buffer.concat([head,body]));
  write('data/landmarks-meta.json',{meta:[...meta.map(m=>({...m,glb:name})),
    {inline:true,id:'other',lat:36,lon:127,glb:'models/arch.glb'}]});
  place.landmarkDemY.other=7;
  write('data/world-static.json',place);
  write(stone,1);
  write(atlas,1);
  const original=scan();
  write(stone,2);
  const revised=scan();
  write(atlas,2);
  const repainted=scan();
  for (const [before,after] of [[original,revised],[{...original,sites:undefined},revised],[revised,repainted]])
    assert.deepEqual(siteChanges(before,after).rows.map(r=>[r.id,r.change]),[['north','model'],['south','model']]);
  assert.throws(()=>siteChanges({...original,sites:[{...original.sites[0],images:['../x']}]},revised),/Invalid landmark/);
  // A local entrance changed elevation, but the fixed wall next to it did not.
  const terrain={template:'chunks/height_{tx}_{tz}.bin',tileSize:1000,tiles:['0,0','1,0']};
  write('chunks/manifest.json',{origin:{lat:36,lon:127,kx:90000,kz:110000},terrain});
  place.landmarkDemY['hanyang-wall-1']=8;
  write('data/world-static.json',place);
  write('data/landmarks-meta.json',{meta:[...meta,
    {id:'hanyang-wall-1',inline:true,glb:name,lat:36,lon:127},
    {id:'other',inline:true,glb:name,lat:36,lon:127.012}]});
  write('chunks/height_0_0.bin',1);
  const slope=scan();
  write('chunks/height_0_0.bin',2);
  const shifted=scan();
  assert.deepEqual(siteChanges(slope,shifted).rows.map(r=>[r.id,r.change]),[['north','ground']]);
  assert.deepEqual(siteChanges({...slope,sites:undefined},shifted).rows.map(r=>r.id),['north']);
  terrain.tiles.shift();
  write('chunks/manifest.json',{origin:{lat:36,lon:127,kx:90000,kz:110000},terrain});
  assert.deepEqual(siteChanges(shifted,scan()).rows.map(r=>[r.id,r.change]),[['north','ground']]);
  // Builders have no public GLB. Track source edits per site and keep
  // bridges at their fixed datum when the terrain below them changes.
  mkdirSync(fixture('public/landmarks'));
  const built=['arch','bridge'].map(id=>({id,inline:true,lat:36,lon:127.012,seaLevel:id==='bridge'}));
  write('data/landmarks-meta.json',{meta:built});
  write('data/world-static.json',{heroLandmarks:[],landmarkDemY:{arch:8,bridge:18}});
  for (const {id} of built) write('landmarks/'+id+'.js',1);
  const originalBuild=scan();
  assert.deepEqual(originalBuild.sites.map(s=>s.asset),['models/procedural/arch','models/procedural/bridge']);
  write('landmarks/arch.js',2);
  const changedBuild=scan();
  assert.deepEqual(siteChanges(originalBuild,changedBuild).rows.map(r=>[r.id,r.change]),[['arch','model']]);
  write('chunks/height_1_0.bin',2);
  assert.deepEqual(siteChanges(changedBuild,scan()).rows.map(r=>[r.id,r.change]),[['arch','ground']]);
  const beforeShapes=scan();
  write('landmarks/shapes.js',1);
  assert.deepEqual(siteChanges(beforeShapes,scan()).rows.map(r=>r.id),['arch','bridge']);
  // The field is centred just across a tile seam. The neighbouring
  // height file and its own painter matter, another city's layout does not.
  const park=parks.find(p=>p.id==='jamsil-baseball');
  const remote=parks.find(p=>p.id!==park.id);
  const parkOrigin={lat:park.lat,lon:park.lon-.0111,kx:90000,kz:110000};
  write('chunks/manifest.json',{origin:parkOrigin,terrain});
  write('data/world-static.json',{heroLandmarks:[],landmarkDemY:{[park.id]:8,[remote.id]:26}});
  write('data/landmarks-meta.json',{meta:[]});
  mkdirSync(fixture('src/landmarks/parks'),{recursive:true});
  const file=fixture(parkFiles.get(park.id));
  writeFileSync(file,'version A');
  const bowl=scan();
  writeFileSync(file,'version B');
  const moved=scan();
  assert.deepEqual(siteChanges(bowl,moved).rows.map(r=>[r.id,r.change]),[[park.id,'model']]);
  write('chunks/height_1_0.bin',3);
  assert.deepEqual(siteChanges(moved,scan()).rows.map(r=>[r.id,r.change]),[[park.id,'ground']]);
  const signs=scan();
  writeFileSync(fixture('src/landmarks/ballpark-paint.js'),'shared paint');
  assert.deepEqual(siteChanges(signs,scan()).rows.map(r=>r.id),[park.id,remote.id].sort());
  // The outdoor builder embeds sampled ground even though its baked
  // placement uses an absolute Y. Both sides of the 500 m seam count.
  const {SITES}=await import('../public/places/sites.js');
  const yard=SITES.find(s=>s.id==='hyochang-park');
  const yardOrigin={lat:yard.lat+.001,lon:yard.lon+.0001,kx:90000,kz:110000};
  mkdirSync(fixture('public/places'),{recursive:true});
  write('places/hyochang-park.js',1);
  write('chunks/manifest.json',{origin:yardOrigin,terrain,chunks:{'0,0':{file:'c_0_0.bin'}}});
  const court=scan();
  write('chunks/height_99_99.bin',2);
  assert.deepEqual(siteChanges(court,scan()).rows,[]);
  for (const file of ['height_-1_0.bin','height_0_0.bin','c_0_0.bin']) {
    const start=scan();
    write('chunks/'+file,19);
    assert.deepEqual(siteChanges(start,scan()).rows.map(r=>[r.id,r.change]),[[yard.id,'ground']]);
  }
  const bricks=scan();
  write('places/yard-tools.js',3);
  assert.deepEqual(siteChanges(bricks,scan()).rows.map(r=>[r.id,r.change]),[[yard.id,'model']]);
  // Audit the names without expanding the handoff. The DB, tab bookmarks
  // and actor-specific prefixes are source names, never stored values.
  const stays={
    device:['koop.desktop.1.6.13.until','koop.run.last','koop.sw.off','koop.sw.try'],
    interface:['koopMessages'],
    connection:['seoulworld-rpg.community','seoulworld-rpg.community.allow'],
    private:['seoulworld-rpg.street-pairs.v1'],
    session:['koop:rail-itinerary:1','seoulworld-rpg:day-trip:1',
      'koreaworld.field-detectives.tab.v1','koreaworld.night-shifts.tab.v1','seoulworld-rpg.rural-preview.v1'],
    localplay:[
      'seoulworld-rpg.kiln.v1.practice.','seoulworld-rpg.kiln.v1.prints.','seoulworld-rpg.kiln.v1.survey.',
      'seoulworld-rpg.district-fair.v1','seoulworld-rpg.reuse.v1',
      'koop.thirty-seconds.v1','kw.railExpedition.v1.current',
      'seoulworld-rpg.rural-tickets.v1',
      'koop.sites','koreaworld.intermodal.visits.v1','seoulworld-rpg.ci.bowl',
      'koop.neighbor-stories.v1','koreaworld.county-life.v1',
      'seoulworld.journey.expeditions.v1','seoulworld-rpg.exhibitions.v1.',
      'seoulworld-rpg.haebangchon.v1','seoulworld-rpg.places.v1','seoulworld-rpg.seongsu-shoes.v1',
      'seoulworld-rpg.yeouido.ticket.v1','seoulworld.trail-plans.v1'],
    localactor:['seoulworld-rpg.islands.v1','seoulworld-rpg.rural.v1','seoulworld-rpg.journey.active.v1.',
      'seoulworld-rpg.journey.plan.v1.','seoulworld-rpg.journey.regional.v1.','seoulworld-rpg.journey.trails.v1.',
      'seoulworld-rpg.postcard.v1.']
  };
  write('data/streamer-shaders.json',{ui:{npc:{id:['npc']}}});
  for (const name of ['avatar-meta','quests-catalog','npc/templates']) write('data/'+name+'.json',{});
  const hospital='seoulworld-rpg.er-debt.v1',pass='seoulworld-rpg:neungdong-rides-pass';
  const unreviewed='seoulworld-rpg.journey.plan.v2.', newRail='kw.railExpedition.v1.unreviewed';
  writeFileSync(fixture('src/main.js'),[...Object.values(stays).flat(),hospital,pass,unreviewed,newRail]
    .map(key=>'store.getItem('+JSON.stringify(key)+');').join('\n'));
  const audit=storageIndex(testFolder,['src/main.js']);
  const byKey=new Map(audit.rows.map(r=>[r.key,r.owner]));
  for (const [owner,keys] of Object.entries(stays)) for (const key of keys) {
    assert.equal(byKey.get(key),owner,key);
    assert.ok(reviewed.includes(key) && !slotKeys.includes(key),key);
  }
  assert.equal(byKey.get(hospital),'citizen');
  assert.ok(slotKeys.includes(hospital));
  // The park pass now follows the player across devices.
  assert.equal(byKey.get(pass),'player');
  assert.ok(slotKeys.includes(pass));
  assert.equal(byKey.get(unreviewed),'review');
  assert.equal(byKey.get(newRail),'review','only the reviewed rail selector is named');
  assert.equal(audit.total.review,2);
  assert.equal(audit.total.device,8);
  for (const group of ['localplay','localactor','session']) assert.equal(audit.total[group],stays[group].length);
  // A region suffix selects a museum, never a player slot. Exercise the
  // expression used by the game as well as the plain notebook name.
  const notebook='seoulworld.journey.expeditions.v1',museum='seoulworld-rpg.exhibitions.v1.';
  writeFileSync(fixture('src/main.js'),`store.getItem('${notebook}');store.getItem('${museum}'+region);`);
  const field=storageIndex(testFolder,['src/main.js']);
  for (const name of [notebook,museum]) {
    assert.equal(field.rows.find(row=>row.key===name)?.owner,'localplay');
    assert.ok(reviewed.includes(name) && !slotKeys.includes(name));
  }
  if (process.platform!=='win32') {
    symlinkSync(fixture('index.html'),fixture(hero));
    assert.throws(scan,/linked/);
  }
  // Classifying a key for a disposable trace must never enable save transfer.
  const deviceOnly={
    device:['koop.run.last','koop.sw.off','koop.sw.try'],
    interface:['koopMessages'],
    localplay:['koop.sites','seoulworld-rpg.ci.bowl',
      'seoulworld-rpg.haebangchon.v1','seoulworld-rpg.places.v1','seoulworld-rpg.seongsu-shoes.v1']
  };
  write('data/streamer-shaders.json',{ui:{npc:{id:['seoulsim.nim.key']}}});
  for (const name of ['npc/templates','avatar-meta','quests-catalog']) write('data/'+name+'.json',{});
  const names=Object.values(deviceOnly).flat();
  writeFileSync(fixture('src/main.js'),[...names,'koop.future'].map(k=>'localStorage.getItem('+JSON.stringify(k)+');').join('\n'));
  const inventory=storageIndex(testFolder,['src/main.js']);
  for (const [owner,keys] of Object.entries(deviceOnly)) for (const key of keys) {
    assert.ok(reviewed.includes(key) && !slotKeys.includes(key),key);
    assert.equal(inventory.rows.find(r=>r.key===key)?.owner,owner,key);
  }
  assert.equal(inventory.total.device,deviceOnly.device.length+deviceOnly.interface.length);
  assert.equal(inventory.total.localplay,deviceOnly.localplay.length);
  assert.equal(inventory.rows.find(r=>r.key==='seoulworld-rpg.er-debt.v1')?.owner,'citizen');
  assert.ok(slotKeys.includes('seoulworld-rpg.er-debt.v1'));
  assert.deepEqual(inventory.rows.filter(r=>r.owner==='review').map(r=>r.key),['koop.future']);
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
for (const file of ['public/metro/metro-walk.js','src/subway.js']) {
  const branch={...old,rows:[...old.rows,row(file)]};
  for (const result of [impact(branch,old),impact(old,branch)])
    assert.ok(result.commands.includes('test:pc-scenes -- --sanitize --ride'));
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
for (const key of ['nationsim','seoulworld-rpg.community.allow','seoulworld-rpg.street-pairs.v1','univ.passport.v1','seoulworld-rpg.ai-oracle.sec.v1','seoulworld-rpg.online.v1'])
  assert.ok(reviewed.includes(key) && !slotKeys.includes(key));
const mock={length:2,key:i=>i?'private-test-key':slotKeys[0],getItem(){assert.fail('Storage contents read');}};
const preserve=Object.getOwnPropertyDescriptors(globalThis);
try {
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:mock});
  Object.defineProperty(globalThis,'location',{configurable:true,value:new URL(origin)});
  const sample=sampleStorageNames({origin,keys:reviewed});
  assert.deepEqual(sample,{ids:[reviewed.indexOf(slotKeys[0])],unknown:1});
  // A change to the desktop notice or the world format still needs review.
  for (const key of ['koop.neighbor-stories.v1','koreaworld.county-life.v1','koop.desktop.1.6.13.until']) {
    mock.key=i=>i?key+'.other':key;
    assert.deepEqual(sampleStorageNames({origin,keys:reviewed}),{ids:[reviewed.indexOf(key)],unknown:1});
  }
  // Only the static stem was reviewed. A runtime actor ID must stay opaque.
  mock.key=i=>i?'seoulworld-rpg.journey.plan.v1.private-actor':'koop.sites';
  assert.deepEqual(sampleStorageNames({origin,keys:reviewed}),{ids:[reviewed.indexOf('koop.sites')],unknown:1});
  // Only the static prefix of a regional ledger belongs in the index.
  mock.key=i=>i?'seoulworld-rpg.exhibitions.v1.test-region':'seoulworld.journey.expeditions.v1';
  assert.deepEqual(sampleStorageNames({origin,keys:reviewed}),{ids:[reviewed.indexOf('seoulworld.journey.expeditions.v1')],unknown:1});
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

// Exercise the actual merge with vite.config.js. The inline settings alone
// do not tell us whether Vite will watch the checkout and generated models.
const {server}=await resolveConfig(sourceOptions(),'serve');
assert.equal(server.watch,null,'PC play must not watch the development tree');
assert.equal(server.hmr,false);
assert.equal(server.open,false);
assert.equal(server.host,'127.0.0.1');
console.log('[PASS] Private PC source without file watching or hot reload');
