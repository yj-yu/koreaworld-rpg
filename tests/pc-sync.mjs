// No engine, game download, player saves or network. The production
// orchestration runs against small independent inputs and a mock builder.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { tmpdir } from 'node:os';
import { dirname,join } from 'node:path';
import { synchronize,liveArt } from '../tools/pc/sync.mjs';
import { displaySites,displayPages } from '../tools/pc/world/display-sites.mjs';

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
  assert.deepEqual(results({check:true}),['stale','stale']);
  assert.ok(!existsSync(path('out')));
  assert.deepEqual(results(),['refreshed','refreshed']);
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
  put('public/north/hamhung-trolley-cars.bin','new vehicle');
  assert.notEqual(liveArt(folder),repainted);
  const local=liveArt(folder);
  put('public/props-ext/trains.js','new engine');
  assert.notEqual(liveArt(folder),local);
  for(const path of ['public/props-ext/cafe-terraces.js','public/props-ext/street-planters.js',
    'public/lib/meshopt_simplifier.js','public/people/props.js','public/people/hands.js',
    'tools/pc/world/person-format.mjs','tools/pc/world/handsets.mjs','tools/pc/world/garment-edges.mjs',
    'tools/pc/world/crowd-grip.mjs','tools/pc/world/crowd-motion.mjs','tools/pc/world/passer-surface.mjs',
    'public/chunks/s_1_-1.json','public/korea/m_11_16.bin','public/app-ext/meadow.js',
    'public/nature/wind-farms.js','public/nature/kit.js','public/data/nature/wind-farms.json']) {
    const before=liveArt(folder);
    put(path,'new art input');
    assert.notEqual(liveArt(folder),before,path);
  }
  const stable=liveArt(folder);
  put('public/korea/r_11_16.bin','road widths');
  assert.equal(liveArt(folder),stable);
  const glazing=liveArt(folder);
  put('src/landmarks/glow.js','export const warmGlow=0xffd28a;');
  assert.notEqual(liveArt(folder),glazing);
  const lights=liveArt(folder);
  put('src/landmarks/glow.js','export const warmGlow=0xffde87;');
  assert.notEqual(liveArt(folder),lights);
  const map=JSON.parse(readFileSync(new URL('../public/chunks/manifest.json',import.meta.url)));
  put('public/chunks/manifest.json',JSON.stringify(map));
  const yard=liveArt(folder);
  put('public/chunks/height_99_99.bin','unrelated');
  assert.equal(liveArt(folder),yard);
  put('public/chunks/height_-2_2.bin','Hyochang slope');
  const steps=liveArt(folder);
  assert.notEqual(steps,yard);
  put('public/chunks/c_-4_4.bin','neighbouring roadway');
  const road=liveArt(folder);
  assert.notEqual(road,steps);
  put('public/places/hyochang-park-art.js','new plaque');
  assert.notEqual(liveArt(folder),road);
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
  // The browser owns both the anchor and its tile. Crossing a negative
  // boundary must change both the position and the tracked terrain page.
  const file='north-kaesong-gantry.js',registry='public/app-ext/north-world.js';
  const code="export function loadNorth() { const sign=streetDisplays([kaesongExit],'"+file+"',378,84); }";
  const [row]=displaySites(code,{kaesongExit:{x:-1.25,y:32,z:0}});
  assert.deepEqual(row.placement,[-1,0,0,99875,3200]);
  assert.equal(row.id,'exhibits/kaesong-gantry/0');
  const a='0123456789abcdef',b='abcdef0123456789';
  const pages=[[a,0,-1,-1,0],[b,0,-2,-1,0]];
  assert.deepEqual(displayPages([row],{pages}),['north/p_'+a+'.bin']);
  assert.throws(()=>displaySites(code,{}),/registration/);
  assert.throws(()=>displaySites(code,{kaesongExit:{x:NaN,z:0}}),/anchor/);
  assert.equal(displaySites(code.replace(file,'unreviewed.js')).length,0);
  put(ink,'export const paint=1;');
  put(registry,code);
  const [real]=displaySites(code);
  pages[0].splice(2,2,...real.placement.slice(0,2).map(t=>Math.floor(t/16)));
  put(atlas,deflateRawSync(JSON.stringify({sites:[],pages})));
  put('public/app-ext/'+file,"import './sign-ink.js';");
  const helper='public/app-ext/sign-ink.js';
  put(helper,'export const red=1;');
  const original=liveArt(folder);
  put('public/north/p_'+b+'.bin','unrelated');
  assert.equal(liveArt(folder),original);
  put('public/north/p_'+a+'.bin','local heights');
  const moved=liveArt(folder);
  assert.notEqual(moved,original);
  put(helper,'export const red=.7;');
  assert.notEqual(liveArt(folder),moved);
  put('public/app-ext/'+file,"import('../'+where);");
  assert.throws(()=>liveArt(folder),/Unresolved street display/);
  console.log('[PASS] Local web and PC refresh, changed art, changed pay, stale outputs and interrupted builds');
} finally {
  delete process.env.VITE_TEST;
  Object.assign(process.env,before);
  rmSync(folder,{recursive:true,force:true});
}
