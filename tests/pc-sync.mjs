// No engine, game download, player saves or network. The production
// orchestration runs against small independent inputs and a mock builder.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { tmpdir } from 'node:os';
import { dirname,join } from 'node:path';
import { synchronize,liveArt } from '../tools/pc/sync.mjs';

const folder=mkdtempSync(join(tmpdir(),'KOOP refresh '));
const path=name=>join(folder,name);
const text=file=>readFileSync(path(file),'utf8');
function put(file,body='0') {
  mkdirSync(dirname(path(file)),{recursive:true});
  writeFileSync(path(file),body);
}
const rule='public/npc/life-pay.js';
const mixed='out/pc-ue/simulation/'+rule;
const mesh='out/pc-ue/Unreal/Meshes/example.kwm';
const options={folder,log:()=>{},run(_,target) {
  if (target==='web') {
    put('out/pc-world/World.zip',text(rule));
    put('out/pc-world/Contents.json');
  } else if (target==='unreal') {
    put(mixed,text(rule));
    put('out/pc-ue/data/scene.json');
    put(mesh);
  } else put('out/pc-native/simulation/'+rule,text(rule));
}};
const results=(opts={})=>synchronize({...options,...opts}).map(item=>item.status);
const before=Object.fromEntries(Object.entries(process.env).filter(([name])=>/^(VITE_|SPLIT_R2_ASSETS$)/.test(name)));
try {
  for (const name of Object.keys(before)) delete process.env[name];
  for (const f of [rule,'world.json','package.json','package-lock.json','src/main.js','data/world.bin',
    'scripts/lib/defaults.mjs','index.html','vite.config.js','tools/pc/world/archive.py']) put(f);
  put('tools/pc/runtime-files.json',JSON.stringify([rule]));
  const traffic='public/data/traffic-meta.json', last='.cache/shaders/traffic-meta.json';
  const source='data/shaders/traffic-meta/index.json';
  put(source,'{"wanted":{}}');
  put('data/shaders/streamer-shaders/index.json','{"wall":{"glsl":"wall.glsl"}}');
  put('data/shaders/streamer-shaders/wall.glsl','vec3 paint;\n');
  assert.deepEqual(results({check:true}),['stale','stale']);
  assert.ok(!existsSync(path('out')));
  assert.ok(!existsSync(path(traffic)) && !existsSync(path(last)));
  assert.deepEqual(results(),['refreshed','refreshed']);
  assert.equal(text('public/data/streamer-shaders.json'),'{"wall":"vec3 paint;"}');
  // After a merge, the native-only path has no Vite build to refresh
  // the dispatch table. The export and its receipt must agree first try.
  const oldTraffic=text(traffic);
  put(source,'{"wanted":{"riot":3}}');
  const pending=synchronize({...options,requested:['unreal'],check:true});
  assert.equal(pending[0].status,'stale');
  assert.ok(pending[0].reasons.includes(traffic));
  assert.equal(text(traffic),oldTraffic);
  assert.equal(text(last),oldTraffic);
  assert.deepEqual(results({requested:['unreal'],run(...args){
    assert.equal(JSON.parse(text(traffic)).wanted.riot,3);
    options.run(...args);
  }}),['refreshed']);
  assert.deepEqual(results({check:true}),['stale','current']);
  assert.deepEqual(results(),['refreshed','current']);
  if (process.platform!=='win32') {
    const safe=text(traffic);
    rmSync(path(traffic));
    symlinkSync(path('world.json'),path(traffic));
    assert.throws(()=>results(),/Unexpected linked input/);
    assert.equal(text('world.json'),'0');
    rmSync(path(traffic));
    put(traffic,safe);
  }
  assert.deepEqual(results({run(){assert.fail('Unchanged layers must be skipped');}}),['current','current']);
  put('tools/pc/studio/editor.mjs','preview');
  put('tools/pc/world/portrait.mjs','dynamic portrait');
  put('tools/pc/world/check-tour.mjs','manual game route');
  put('tools/pc/world/metro-trip.mjs','ride replay');
  put('tools/pc/world/test-closure.mjs','eye geometry checks');
  for(const t of ['faces','test-faces'])
    put('tools/pc/world/'+t+'.mjs','live facial data');
  put('tools/pc/world/palette.mjs','live pigment and finish');
  for(const name of ['scenery','landscape-worker','landscape','test-scenery'])
    put('tools/pc/world/'+name+'.mjs','live scenery');
  assert.deepEqual(results({check:true}),['current','current']);
  put('tools/pc/world/tile-geometry.mjs','common coordinate conversion');
  assert.deepEqual(results({check:true}),['current','stale']);
  assert.deepEqual(results(),['current','refreshed']);
  assert.deepEqual(results({check:true}),['current','current']);
  put('tools/pc/world/new-asset-layer.mjs','not classified');
  assert.deepEqual(results({check:true}),['current','stale']);
  assert.deepEqual(results(),['current','refreshed']);
  put('index.html','only browser');
  assert.deepEqual(results(),['refreshed','current']);
  put('out/pc/actors/ultra/fleet/car.glb','only art');
  assert.deepEqual(results(),['current','refreshed']);
  put(rule,'second');
  // The actual production updater handles a rule change without an
  // installed engine, rebuilding the town or changing its mesh file.
  assert.deepEqual(results({requested:['unreal'],run:undefined}),['refreshed']);
  assert.equal(text(mesh),'0');
  assert.deepEqual(results(),['refreshed','current']);
  assert.equal(text(mixed),'second');
  assert.equal(text('out/pc-world/World.zip'),'second');
  put(mesh,'corrupted');
  assert.deepEqual(results({check:true}),['current','stale']);
  assert.deepEqual(results(),['current','refreshed']);
  put(mixed,'edited separately');
  assert.throws(()=>results({run(){}}),/rule differs/);
  assert.deepEqual(results(),['current','refreshed']);
  put(rule,'third');
  const old=text('out/pc-sync/unreal.json');
  assert.throws(()=>results({requested:['unreal'],run(...a){options.run(...a);put('src/main.js','changed while building');}}),/Inputs changed/);
  assert.equal(text('out/pc-sync/unreal.json'),old);
  assert.throws(()=>results({run(){throw Error('build failed');}}),/build failed/);
  assert.deepEqual(results({check:true}),['stale','stale']);
  assert.deepEqual(results({requested:['unreal','godot','web']}),['refreshed','refreshed','refreshed']);
  assert.deepEqual(results({requested:['godot']}),['current']);
  const fee='public/lib/tenure.js',packed='out/pc-ue/simulation/'+fee;
  put(fee,'export const ratio=.25;');
  assert.deepEqual(results(),['refreshed','refreshed']);
  // The new import is the only edit. A rule-only copy of the parent
  // would leave out its unmodified dependency and fail after launch.
  put(rule,"export {ratio} from '../lib/tenure.js';");
  assert.throws(()=>results(),/rule differs/);
  assert.deepEqual(results({run(...a){options.run(...a);put(packed,text(fee));}}),['current','refreshed']);
  put(fee,'export const ratio=.45;');
  const patch=synchronize({...options,requested:['unreal'],run:undefined});
  assert.deepEqual(patch[0].reasons,['session/'+fee]);
  assert.equal(text(packed),text(fee));
  assert.equal(text(mesh),'0');
  put(rule,'export const ratio=.5;');
  assert.deepEqual(results({check:true}),['stale','stale']);
  assert.deepEqual(results(),['refreshed','refreshed']);
  process.env.VITE_TEST='local';
  assert.deepEqual(results({check:true}),['stale','current']);
  assert.throws(()=>results({requested:['invalid']}));
  const prior=liveArt(folder);
  put('public/app-ext/north-transit.js','new route panel');
  const repainted=liveArt(folder);
  assert.notEqual(repainted,prior);
  for (const file of ['traffic-ext/bus-forms.js','data/traffic-meta.json','data/fleet-meta.json','data/streamer-shaders.json']) {
    const before=liveArt(folder);
    put('public/'+file,'new vehicle source');
    assert.notEqual(liveArt(folder),before,file);
  }
  const beforeTrolley=liveArt(folder);
  put('public/north/hamhung-trolley-cars.bin','new vehicle');
  assert.notEqual(liveArt(folder),beforeTrolley);
  const local=liveArt(folder);
  put('public/props-ext/trains.js','new engine');
  assert.notEqual(liveArt(folder),local);
  const glazing=liveArt(folder);
  put('src/landmarks/glow.js','export const warmGlow=0xffd28a;');
  assert.notEqual(liveArt(folder),glazing);
  const lights=liveArt(folder);
  put('src/landmarks/glow.js','export const warmGlow=0xffde87;');
  assert.notEqual(liveArt(folder),lights);
  // A provider can re-export a helper outside app-ext. Only code in its
  // import graph is a cook input. Check replacement, removal and escape.
  const atlas='public/north/atlas.bin',provider='public/app-ext/north-frontier.js';
  const data=deflateRawSync(JSON.stringify({sites:[{key:'sample',pack:'winter',finish:'frontier'}]}));
  put(atlas,data);
  put('public/app-ext/pyongyang.js','export const stone=1;');
  put(provider,"export {paint} from '../dmz/wind.js';");
  put('public/dmz/wind.js',"export {paint} from './ink.mjs';");
  const ink='public/dmz/ink.mjs';
  put(ink,'export const paint=1;');
  const live=liveArt(folder);
  put('public/dmz/unused.js','export const paint=2;');
  assert.equal(liveArt(folder),live);
  put(ink,'export const paint=2;');
  assert.notEqual(liveArt(folder),live);
  rmSync(path(ink));
  assert.throws(()=>liveArt(folder),/ENOENT/);
  put(ink,"import outside from '../../world.json';");
  assert.throws(()=>liveArt(folder),/Unexpected district source/);
  put(ink,"export const paint=file=>import(file);");
  assert.throws(()=>liveArt(folder),/Unresolved district source/);
  if (process.platform!=='win32') {
    for (const file of [ink,atlas,'public/north/station-art.webp']) {
      rmSync(path(file),{force:true});
      symlinkSync(path('world.json'),path(file));
      assert.throws(()=>liveArt(folder),/Linked district/);
      rmSync(path(file));
      put(file,file===atlas?data:'export const paint=1;');
    }
  }
  console.log('[PASS] Local web and PC refresh, changed art, changed pay, stale outputs and interrupted builds');
} finally {
  delete process.env.VITE_TEST;
  Object.assign(process.env,before);
  rmSync(folder,{recursive:true,force:true});
}
