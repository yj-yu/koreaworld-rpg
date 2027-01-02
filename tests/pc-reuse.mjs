// Simulate a shared edge, a missing neighbour, a local-only edit, a
// stale texture and an optional PC replacement. No game build or engine.
import assert from 'node:assert/strict';
import { join,dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { pathToFileURL } from 'node:url';
import { Worker } from 'node:worker_threads';
import { once } from 'node:events';
import { mkdtempSync,rmSync,writeFileSync,mkdirSync,readFileSync,statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { SEOUL_ORIGIN } from '../src/districts.js';
import { maps } from '../tools/pc/world/region-reach.mjs';
import { regionCache } from '../tools/pc/world/region-cache.mjs';
import { landmarkFinishes } from '../tools/pc/world/landmark-finishes.mjs';
import { packInput,unpackInput } from '../tools/pc/editor-input.mjs';
import { meshCache,writeChanged } from '../tools/pc/mesh-cache.mjs';
import { headerEnd,heroImages } from '../tools/pc/hero-images.mjs';
import { fanInputs,hallId } from '../tools/pc/world/hall-inputs.mjs';
import { casts } from '../tools/pc/world/stand-fans.mjs';
import { prepareEditor } from '../tools/pc/develop.mjs';
import { boardInputs,boardKey,boardRecord,letteringSources } from '../tools/pc/world/board-inputs.mjs';
import { hanShaders } from '../tools/pc/world/han-inputs.mjs';

const sha=x=>createHash('sha256').update(x).digest('hex');
const root=mkdtempSync(join(tmpdir(),'KO OP edited source '));
const out=join(root,'out','pc-ue');
const put=(name,body='game')=>{
  mkdirSync(dirname(name),{recursive:true});
  writeFileSync(name,body);
};
try {
  // Exercise the real Node branch of the area painter in the same isolated
  // environment as an inspection bake. A distant wall is not an input.
  const probe=async()=>{
    const {workerData,parentPort}=await import('node:worker_threads');
    const {withDataReads,recipe}=await import(workerData.tracker);
    const {streetWalls}=await import(workerData.painter);
    const fs=process.getBuiltinModule('fs'),before=fs.readFileSync;
    await withDataReads(async()=>{
      const local=streetWalls(undefined,{bomun:[0,10,0,10],banghwa:[20,30,20,30]});
      await local.want(5,5,0);
      if (!local.rows(5,5,0).length) throw Error('Expected the original Bomun walls');
    });
    if (before!==fs.readFileSync) throw Error('Unreleased file observer');
    try { await withDataReads(async()=>{throw Error('interrupted');}); }
    catch (e) { if (e.message!=='interrupted') throw e; }
    if (before!==fs.readFileSync) throw Error('File observer survived a failed bake');
    parentPort.postMessage(recipe().filter(file=>file.startsWith('public/data/street-walls/')));
  };
  const worker=new Worker(new URL('data:text/javascript,'+encodeURIComponent('await ('+probe+')()')),{
    workerData:{capture:true,tracker:new URL('../tools/pc/world/build-inputs.mjs',import.meta.url).href,
      painter:new URL('../public/props-ext/street-areas.js',import.meta.url).href},execArgv:[]});
  const [[walls],[code]]=await Promise.all([once(worker,'message'),once(worker,'exit')]);
  assert.equal(code,0);
  assert.deepEqual(walls,['public/data/street-walls/bomun.json']);
  const a='public/korea/left.bin',b='public/korea/right.bin',both='public/korea/bridge.bin';
  put(join(root,both)); put(join(root,a));
  const first=regionCache(out,root);
  put(join(root,walls[0]),'stone');
  for (const [key,inputs] of [['a',[a,both,...walls]],['b',[b,both]]]) {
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
  put(join(root,walls[0]),'brick');inspect(false,true);
  put(join(root,walls[0]),'stone');inspect(true,true);
  put(join(root,'public/npc/life-pay.js'),'changed');
  inspect(true,true);
  put(join(root,a),'local');inspect(false,true);
  put(join(root,a));put(join(root,b),'new');inspect(true,false);
  put(join(root,both),'shared');inspect(false,false);
  put(join(root,both));put(join(out,'a.kwr'),'bad');inspect(false,false);
  // Keep the common JSON documents intact. Recheck the local projection
  // through the same disk cache as the atlas visit command.
  {
    const region=join(root,'projection'),build=join(region,'out','pc-ue');
    const origin=SEOUL_ORIGIN;
    const ll=(x,z)=>({lat:origin.lat-z/origin.kz,lon:origin.lon+x/origin.kx});
    const here={id:'local',...ll(-3800,300),kr:1,exclusionRadius:10};
    const there={id:'remote',...ll(7200,300),kr:1,exclusionRadius:10};
    const base=[
      {heroLandmarks:[here,there],landmarkDemY:{local:1,remote:2}},
      {meta:[here,there].map(({id})=>({id,glb:'models/test.glb'}))},
      {circles:[[there.lat,there.lon,2]]},
    ];
    const manifest=join(region,'public/chunks/manifest.json');
    put(manifest,JSON.stringify({origin}));
    const save=rows=>rows.forEach((o,i)=>put(join(region,maps[i]),JSON.stringify(o)));
    save(base);
    const start=regionCache(build,region);
    for (const stem of ['-4_0','7_0']) {
      for(const ext of ['.kwr','.json']) put(join(build,stem+ext),stem);
      start.store(stem,maps,{layout:sha(stem),geometry:sha(stem)});
    }
    start.finish();
    // A cold or forced worker may have read one version before an
    // author saves another. Never sign old geometry with the new inputs.
    const receipt=join(build,'..','pc-sync','regions.json'),before=readFileSync(receipt);
    for(const dir of [join(region,'cold','pc-ue'),build]){
      const cache=regionCache(dir,region),edit=structuredClone(base);
      edit[1].meta[0].emissiveNight=3;
      save(edit);
      cache.store('-4_0',maps,{layout:sha('-4_0'),geometry:sha('-4_0')});
      assert.throws(()=>cache.finish(),/Region input changed during bake/);
      assert.deepEqual(readFileSync(receipt),before);
      assert.equal(regionCache(dir,region).current('-4_0',join(build,'-4_0')),false);
      save(base);
    }
    let checks=0;
    function hit(left,right,edit=()=>{}) {
      const next=structuredClone(base);
      edit(...next);
      save(next);
      const cache=regionCache(build,region);
      for(const [stem,want] of [['-4_0',left],['7_0',right]]) {
        assert.equal(cache.current(stem,join(build,stem)),want,stem+' case '+checks);
      }
      checks++;
    }
    hit(true,true);
    hit(false,true,w=>w.landmarkDemY.local=7);
    hit(true,false,(_,m)=>m.meta[1].emissiveNight=2);
    // An entrance on an adjacent tile still changes the owner scene.
    // Moving the centre as well must invalidate both the old and new area.
    hit(false,true,(_,m)=>m.meta[0].groundOffset=[-300,780,-11.78]);
    hit(true,false,(_,m)=>m.meta[1].groundOffset=[255,-369,-9.45]);
    hit(false,false,(_,m)=>Object.assign(m.meta[0],ll(7200,300),{groundOffset:[255,-369,-9.45]}));
    hit(false,false,w=>Object.assign(w.heroLandmarks[0],ll(7200,300)));
    hit(false,false,(_,m)=>Object.assign(m.meta[1],ll(-3800,300)));
    hit(false,false,w=>w.heroLandmarks[1].exclusionRadius=10000);
    hit(false,false,w=>w.heroLandmarks[1].exclusionOutline=[[0,0],[10,0],[10,20]]);
    hit(false,false,w=>w.heroLandmarks[1].kr=0);
    hit(false,false,w=>w.districts=[{id:'new'}]);
    hit(false,false,(_,m)=>m.skyline={gain:{local:1}});
    hit(true,false,(_,m,t)=>t.circles[0][2]=33);
    hit(false,true,(_,m,t)=>{
      const {lat,lon}=ll(-998,150);
      t.circles.push([lat,lon,3]);
    });
    hit(true,true,(_,m,t)=>{
      const {lat,lon}=ll(-992,150);
      t.circles.push([lat,lon,3]);
    });
    hit(false,false,(_,m,t)=>t.circles.splice(0));
    put(manifest,JSON.stringify({origin:{...origin,lat:origin.lat+.01}}));
    hit(false,false);
    console.log('[PASS] Two inspection areas, moves, exclusions, light, height, margin, trees and global inputs',checks);
  }
  const world=join(out,'Unreal','World.json');
  const geo=join(out,'Unreal','Meshes','SM_test.kwm'),tex=join(out,'Unreal','Textures','T_test.kwt');
  const entry={sha256:sha('model')};
  const parts=[{name:'SM_test',hash:sha('mesh'),maps:{colour:{name:'T_test',hash:sha('tex')}}}];
  put(world,JSON.stringify({groups:[{id:'gate',category:'prop',variants:[{tier:'base',sourceHash:entry.sha256,parts}]}]}));
  put(geo,'mesh');put(tex,'tex');
  meshCache(out).finish();
  {
    // Raw identity survives editor storage changes, including mixed old/new inputs.
    const raw=kind=>Buffer.concat([Buffer.from(kind),Buffer.alloc(65536,17)]);
    const tiny=raw('KWM1').subarray(0,65535),unrelated=raw('KST2');
    assert.equal(packInput(tiny),tiny);
    assert.equal(packInput(unrelated),unrelated);
    const noise=Buffer.concat([Buffer.from('KWT1'),...Array.from({length:2048},(_,i)=>
      createHash('sha256').update(String(i)).digest())]);
    assert.equal(packInput(noise),noise);
    const mesh=raw('KWM1'),surface=raw('KWT1'),stored=packInput(mesh);
    assert.equal(stored.toString('ascii',0,8),'KZP1KWM1');
    assert.ok(stored.length < mesh.length/10);
    assert.deepEqual(unpackInput(stored),mesh);
    assert.equal(unpackInput(mesh),mesh);
    const change=(offset,n)=>{const b=Buffer.from(stored);b.writeUInt32LE(n,offset);return b;};
    const trailing=Buffer.concat([stored,Buffer.from('unrelated')]);
    trailing.writeUInt32LE(trailing.length-16,12);
    for (const bad of [stored.subarray(0,4),stored.subarray(0,-3),trailing,change(8,0xffffffff),
      change(8,mesh.length-1),change(8,mesh.length+1),change(4,0),change(4,surface.readUInt32LE(0))])
      assert.throws(()=>unpackInput(bad));
    const original=readFileSync(world);
    const item={name:'SM_test',hash:sha(mesh),maps:{colour:{name:'T_test',hash:sha(surface)}}};
    put(world,JSON.stringify({groups:[{id:'gate',category:'prop',variants:[
      {tier:'base',sourceHash:entry.sha256,parts:[item]}]}]}));
    put(geo,stored); put(tex,surface);
    meshCache(out).finish();
    const get=()=>meshCache(out).get('gate','base',entry);
    assert.deepEqual(get()?.parts,[item]);
    put(tex,packInput(surface));
    assert.deepEqual(get()?.parts,[item]);
    put(tex,trailing);
    assert.equal(get(),undefined);
    put(tex,surface); put(geo,change(8,0xffffffff));
    assert.equal(get(),undefined);
    put(geo,packInput(surface));
    assert.equal(get(),undefined);
    put(world,original); put(geo,'mesh'); put(tex,'tex');
    meshCache(out).finish();
    console.log('[PASS] Raw, packed, damaged and stale editor inputs with the same asset IDs');
  }
  const m=meshCache(out);
  assert.deepEqual(m.get('gate','base',entry).parts,parts);
  assert.equal(m.get('gate','base',{sha256:sha('edited model')}),undefined);
  assert.equal(m.get('gate','ultra',entry),undefined);
  assert.equal(m.get('gate','base',{...entry,credit:'updated'}).credit,'updated');
  assert.equal(meshCache(out,{force:true}).get('gate','base',entry),undefined);
  {
    // An old hall can still be a decoration after it leaves the visitor
    // list. Its unmodified GLB must stop glowing while the other hero
    // and a separate authored tier remain reusable.
    const hall='models/heroes/jongmyo',palace='models/heroes/changdeokgung';
    const site=name=>({row:{id:name.split('/').at(-1),asset:name}});
    const both=landmarkFinishes(out,[site(hall),site(palace)]);
    const onlyPalace=landmarkFinishes(out,[site(palace),{row:{id:'other',asset:hall}}]);
    assert(both.bindings.has(hall) && !onlyPalace.bindings.has(hall));
    const custom={tier:'detail',sourceHash:entry.sha256,parts};
    const priorBytes=readFileSync(world);
    put(world,JSON.stringify({groups:[hall,palace,'gate'].map(id=>({id,category:'prop',variants:[
      custom,{...custom,tier:'base',parts:[{...parts[0],lampPower:19}]}]}))}));
    const store=finishes=>meshCache(out,{finishes});
    store(both.revisions).finish();
    const test=(keys,renew)=>{
      const previous=store(keys);
      assert.equal(previous.get(hall,'base',entry)?.parts[0].lampPower,renew?undefined:19);
      assert.deepEqual(previous.get(hall,'detail',entry).parts,parts);
      assert.equal(previous.get(palace,'base',entry).parts[0].lampPower,19);
      assert.equal(previous.get('gate','base',entry).parts[0].lampPower,19);
    };
    test(both.revisions,false);
    test(new Map(both.revisions).set(hall,sha('new pigments')),true);
    test(onlyPalace.revisions,true);
    store(onlyPalace.revisions).finish();
    test(both.revisions,true);
    put(world,priorBytes);
    meshCache(out).finish();
    console.log('[PASS] Local finish edits, removal and new visits preserve other heroes and authored tiers');
  }
  const image='tex/hanyang-wall-stone.jpg',heroes=pathToFileURL(root+'/');
  const prior=readFileSync(world);
  put(join(root,image),'stone');
  const checkImage=images=>{
    put(world,JSON.stringify({groups:[{id:'gate',category:'prop',variants:[{tier:'base',sourceHash:entry.sha256,parts,images}]}]}));
    meshCache(out,{heroes}).finish();
    return meshCache(out,{heroes}).get('gate','base',entry);
  };
  assert.equal(checkImage({'../unknown':sha('stone')}),undefined);
  assert.deepEqual(checkImage({[image]:sha('stone')}).parts,parts);
  // Load independent copies so that Node cannot retain the old registry.
  // Keep the world, the GLB, the decoder and all referenced bytes fixed.
  async function revision(label,names,decoder=headerEnd.toString()) {
    const dir=join(root,label);
    for (const file of ['package-lock.json','src/landmarks/glow.js','src/landmarks/jamsil-seats.js',
      'src/landmarks/worldcup.js','src/landmarks/worldcup-layout.json','src/landmarks/grandstand.js',
      'tools/pc/world/stand-fans.mjs',...fanInputs,
      ...['mesh-cache','editor-input','unreal','ue-mesh','ue-textures','gltf','world/landmark-emission','world/landmark-panes',
        'world/landmark-art','world/tower-art','world/landmark-stands','world/landmark-sangam','world/hall-inputs']
        .map(name=>'tools/pc/'+name+'.mjs')])
      put(join(dir,file),readFileSync(new URL('../'+file,import.meta.url)));
    put(join(dir,'tools/pc/hero-images.mjs'),'export const heroImages='+JSON.stringify(names)+';\nexport '+decoder);
    const {meshCache}=await import(pathToFileURL(join(dir,'tools/pc/mesh-cache.mjs')));
    return meshCache(out,{heroes}).get('gate','base',entry);
  }
  assert.deepEqual((await revision('added',[...heroImages,'tex/new-roof.jpg'])).parts,parts);
  assert.equal(await revision('removed',heroImages.filter(id=>id!==image)),undefined);
  assert.equal(await revision('parser',heroImages,'function headerEnd() { throw Error(); }'),undefined);
  put(join(root,image),'slate');
  assert.equal(meshCache(out,{heroes}).get('gate','base',entry),undefined);
  rmSync(join(root,image));
  assert.equal(meshCache(out,{heroes}).get('gate','base',entry),undefined);
  put(world,prior);
  meshCache(out).finish();
  const time=statSync(geo).mtimeMs;
  assert.equal(writeChanged(geo,Buffer.from('mesh')),false);
  assert.equal(statSync(geo).mtimeMs,time);
  assert.ok(writeChanged(tex,'bad'));
  assert.equal(meshCache(out).get('gate','base',entry),undefined);
  put(tex,'tex');put(geo,'bad');
  assert.equal(meshCache(out).get('gate','base',entry),undefined);
  put(geo,'mesh');put(world,readFileSync(world,'utf8')+' ');
  assert.equal(meshCache(out).get('gate','base',entry),undefined);
  const rail=join(out,'Unreal','Meshes','SM_frames.kwm');
  const cap={name:'SM_frames',hash:sha('frames')},base={sourceHash:entry.sha256,parts};
  const layer={tier:'detail',baseHash:base.sourceHash,sourceHash:sha('combined'),parts:[...parts,cap]};
  put(world,JSON.stringify({groups:[{id:'tower',category:'prop',variants:[layer]}]}));
  put(rail,'frames');
  meshCache(out).finish();
  const current=[{...parts[0],roughness:.27}];
  assert.deepEqual(meshCache(out).frames('tower',{...base,parts:current}).parts,[...current,cap]);
  assert.equal(meshCache(out).frames('tower',{...base,sourceHash:sha('edited model')}),undefined);
  assert.equal(meshCache(out).frames('tower',{...base,images:{[image]:sha('stone')}}),undefined);
  assert.equal(meshCache(out,{force:true}).frames('tower',base),undefined);
  put(rail,'damaged');
  assert.equal(meshCache(out).frames('tower',base),undefined);
  // A valid shell is not enough to reuse an incomplete seat plan.
  const seatPlan=sha('plan'),chair={name:'SM_chair',hash:sha('shell'),seatPlan};
  const seats=join(out,'Unreal','Meshes',seatPlan+'.kst');
  const stand={...layer,parts:[...parts,cap,chair]};
  const bowls=['models/heroes/jamsil-stadium','models/heroes/worldcup'];
  const room={...layer,parts:[...parts,chair]};
  put(world,JSON.stringify({groups:[...bowls,hallId].map(id=>({id,category:'prop',
    variants:[id===hallId ? room : stand]}))}));
  put(rail,'frames');
  put(join(out,'Unreal','Meshes','SM_chair.kwm'),'shell');
  meshCache(out).finish();
  for (const id of [...bowls,hallId]) assert.equal(meshCache(out).frames(id,base),undefined);
  put(seats,'plan');
  for (const id of bowls) assert.deepEqual(meshCache(out).frames(id,base),stand);
  assert.equal(meshCache(out).frames(bowls[0],base,casts),undefined,'Retry after missing seated poses');
  assert.deepEqual(meshCache(out).frames(hallId,base),room);
  assert.equal(meshCache(out).frames(hallId,{...base,sourceHash:sha('new hall roof')}),undefined);
  const receiptPath=join(out,'..','pc-sync','meshes.json');
  const proof=JSON.parse(readFileSync(receiptPath));
  proof.standRules[bowls[1]]=sha('previous layout');
  put(receiptPath,JSON.stringify(proof));
  assert.deepEqual(meshCache(out).frames(bowls[0],base),stand);
  assert.equal(meshCache(out).frames(bowls[1],base),undefined);
  // Transitions between live play and a chair-only inspection. The far
  // model is shared by all casts. The base, terraces and KST do not move.
  const fans=Array.from({length:casts},()=>({...cap,sourceNode:'Jamsil supporters'}));
  const full={...stand,supporters:Buffer.alloc(20).toString('base64'),parts:[...parts,...fans,cap,chair]};
  const shells=JSON.parse(readFileSync(world));
  shells.groups[0].variants[0]=full;
  put(world,JSON.stringify(shells));
  meshCache(out).finish();
  const seating=meshCache(out);
  assert.deepEqual(seating.frames(bowls[0],base,casts),full);
  assert.equal(seating.frames(bowls[0],base),undefined,'Never load live casts in a compact inspection');
  assert.equal(seating.frames(bowls[0],base,casts-1),undefined);
  const revised=JSON.parse(readFileSync(receiptPath));
  revised.standRules[bowls[0]]=sha('previous supporter builder');
  put(receiptPath,JSON.stringify(revised));
  assert.equal(meshCache(out).frames(bowls[0],base,casts),undefined);
  assert.deepEqual(meshCache(out).frames(bowls[1],base),stand);
  shells.groups[0].variants[0]=stand;
  put(world,JSON.stringify(shells));
  meshCache(out).finish();
  put(seats,'stale');
  for (const id of [...bowls,hallId]) assert.equal(meshCache(out).frames(id,base),undefined);
  // The original exterior can remain byte-identical when the visitor,
  // plate plan, gate heights or a district replacement changes.
  const plan=Buffer.alloc(16);
  plan.write('KST2');
  plan.writeUInt32LE(23,4);
  const parkCook=sha('apron and visitor'),parkSeats=23;
  const field={...base,parkCook,parkSeats,tier:'base'};
  const detail={...room,parkCook,parkSeats,parts:[...parts,{...chair,seatPlan:sha(plan)}]};
  put(world,JSON.stringify({groups:[{id:'field',category:'prop',variants:[detail,field]},
    {id:'district',category:'prop',variants:[{...base,tier:'base',parkCut:'field'}]}]}));
  put(join(out,'Unreal','Meshes',sha(plan)+'.kst'),plan);
  meshCache(out).finish();
  const live=meshCache(out);
  assert.ok(live.get('field','base',{...entry,parkCook}));
  assert.equal(live.get('field','base',entry),undefined);
  assert.equal(live.get('field','base',{...entry,parkCook:sha('new ramp')}),undefined);
  assert.equal(live.get('district','base',entry),undefined);
  assert.ok(live.get('district','base',{...entry,parkCut:'field'}));
  assert.deepEqual(live.frames('field',field),detail);
  assert.equal(live.frames('field',{...field,parkSeats:22}),undefined);
  put(join(out,'Unreal','Meshes',sha(plan)+'.kst'),'stale');
  assert.equal(live.frames('field',field),undefined);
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
  const street=join(out,'Unreal/StreetInputs.json'),shop='public/chunks/s_7_-3.json';
  const streetInputs=['public/data/street-signs/myeongdong-rest.json',
    'public/data/street-signs/fonts/roman.woff2','public/data/street-signs/fonts/myeongdong-brush-subset.woff2'];
  const observed=[shop,...streetInputs,'tools/pc/world/local-worker.mjs','src/signs.js','src/sign-glyphs.js',
    'public/chunks/manifest.json','public/props-ext/street-areas-list.js',
    'public/props-ext/street-boards.js','public/data/sign-brands.json',
    'public/props-ext/street-signs.js','public/props-ext/street-signs-list.js'];
  const cell={tx:7,tz:-3,sha256:sha('seoul')};
  assert.throws(()=>boardKey([...observed,'public/../home'],root),/Unrecognised/);
  assert.throws(()=>boardKey([shop],root),/Unrecognised/);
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
    put(street,JSON.stringify(boardRecord('atlas',observed,[cell],root)));
    put(world,Buffer.concat(['public/models/home.glb','public/landmarks/gate.js','src/landmarks/glass-paint.js']
      .map(path=>readFileSync(join(root,path)))));
    put(join(out,'Unreal/Skips.kws'));
  }};
  function check(...expected) {
    steps.length=0;
    prepareEditor(setup);
    assert.deepEqual(steps,expected);
  }
  put(join(root,'public/models/home.glb'));
  put(join(root,'public/landmarks/gate.js'));
  put(join(root,'src/landmarks/glass-paint.js'));
  put(join(root,'tools/pc/world/region.mjs'),'baked tile');
  put(join(root,'tools/pc/world/wear.mjs'),'base hair');
  check('models','build','bake');
  assert.ok(boardInputs(root).includes(shop));
  check();
  const older=JSON.parse(readFileSync(street));
  older.inputs=older.inputs.filter(p=>!p.includes('/street-signs'));
  older.record=sha(JSON.stringify([older.scope,older.inputs,older.cells]));
  put(street,JSON.stringify(older));
  assert.deepEqual(boardInputs(root),[]);
  check('models');
  check();
  put(join(root,shop),'new shop on a surveyed street');
  check('models');
  check();
  for (const path of streetInputs) {
    put(join(root,path),'updated signs or letter shapes');
    check('models');
    check();
  }
  put(join(root,'public/chunks/s_73_-3.json'),'outside the street pass');
  check();
  put(join(root,letteringSources[1]),'changed finish in the shared shader');
  check('models','build','bake');
  check();
  for (const path of hanShaders) {
    put(join(root,path),'changed shared Han shader source '+path);
    check('models','build','bake');
    check();
  }
  const incomplete=JSON.parse(readFileSync(street));
  incomplete.cells=[];
  put(street,JSON.stringify(incomplete));
  assert.deepEqual(boardInputs(root),[]);
  check('models');
  check();
  put(join(root,'public/npc/life-pay.js'),'new rate');
  put(join(root,'public/phone/phone.js'),'new phone');
  put(join(root,'public/chunks/height_0_0.bin'),'live tile');
  put(join(root,'tools/pc/world/wear.mjs'),'fit hair live');
  put(join(root,'tools/pc/studio/view.mjs'),'lighting');
  check();
  put(join(root,'public/models/home.glb'),'new facade');
  check('models','bake');
  put(join(root,'public/landmarks/gate.js'),'changed roof');
  check('models','bake');
  put(join(root,'src/landmarks/glass-paint.js'),'new glazing');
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
