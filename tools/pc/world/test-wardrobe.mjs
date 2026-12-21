// Local fixtures only. Read profiles from the game and exercise the same
// offline exchange used when moving between a PC and a fresh web client.
import assert from 'node:assert/strict';
import { SCULPT,verifyEdits,facialEdits } from './appearance.mjs';
import { portraitSession } from './portrait-slot.mjs';
import { portraitFile,readPortrait } from './portrait-file.mjs';
import { mkdtempSync,rmSync,readFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { collection,appearanceFields } from '../../../public/avatar/collection.js';
import { seedOf,swap } from '../../../public/god/body.js';
import { materialize,RECORDS } from '../../../public/npc/named-citizen.js';
import { ACTIVE,RESUME,QUEST } from '../life-state.mjs';
import { openSlot } from './slots.mjs';
import { openTrip } from './trip.mjs';
import { AVATAR,SKIN,LOOKS,checkLook,checkWardrobe } from './wardrobe.mjs';
import { residentBody,residents } from './nation.mjs';

const json=p=>JSON.parse(readFileSync(new URL('../../../public/'+p,import.meta.url)));
const {parts,presets}=json('avatar-assets/manifest.json');
const now=Date.parse('2026-12-15T03:30Z');
for (const part of parts) checkLook({body:part.body,[part.slot]:part.id});
for (const {id,body} of presets) checkLook({body,preset:id});
const outfits=collection.map(({label,...p})=>checkLook(p));
const face=Object.fromEntries(appearanceFields.map(([k,n,off=0])=>[k,n-1-off]));
const profile={version:2,...outfits[1],...face,irisColor:'#593e26',heightM:1.68};
checkLook(profile);
for (const [k,n,off=0] of appearanceFields) for (const invalid of [n-off,-off-1,0.5])
  assert.throws(()=>checkLook({...profile,[k]:invalid}),/appearance/);
for (const p of [{top:'../avatars/01.glb'},{head:'https://example.invalid'},
  {acc:{glasses:['unknown','#aabbcc']}},{colors:{skin:'url(x)'}},{heightM:5},
  {hair:'../../foo'},{key:'secret'},{body:'q'}])
  assert.throws(()=>checkLook({...profile,...p}),/appearance/);
const {citizens}=json('data/npc/seoul-citizens.json');
const base=residents('seoul',now).find(n=>n.age>=20 && n.planW?.length && n.planR?.length && n.anchors?.home);
const row={id:'local:'+'12'.repeat(16),name:'하늘',pattern:base.uuid,profile};
const n=materialize(row,base,false);
const saved=[null,outfits[2],null,{...profile,irisColor:'#63452c'}];
const wardrobe={[AVATAR]:profile,[SKIN]:'avatar',[RECORDS]:[row],[LOOKS]:saved};
assert.throws(()=>checkWardrobe({...wardrobe,[LOOKS]:[...saved,profile]}),/appearance/);
assert.throws(()=>checkWardrobe({...wardrobe,[LOOKS]:[null,{hair:'../outside'}]}),/appearance/);
checkWardrobe(wardrobe);
assert.throws(()=>checkWardrobe({...wardrobe,[RECORDS]:[row,row]}),/appearance/);
assert.throws(()=>checkWardrobe({...wardrobe,[RECORDS]:[{...row,name:'<bad>'}]}),/appearance/);
assert.throws(()=>checkWardrobe({...wardrobe,account:'private'}),/appearance/);
const root=mkdtempSync(join(tmpdir(),'KO-OP-wardrobe-'));
try {
  const rows={};
  const edits={me:{jaw:-.3},[n.uuid]:{eye:.4,chin:-.5,arch:.7}};
  rows[SCULPT]=JSON.stringify(edits);
  assert.throws(()=>verifyEdits({me:{gap:1.1}}),/adjustment/);
  assert.throws(()=>verifyEdits({me:{eye:NaN}}),/adjustment/);
  assert.throws(()=>verifyEdits({me:{height:0}}),/adjustment/);
  assert.throws(()=>verifyEdits({constructor:{}}),/owner/);
  const storage={getItem:k=>rows[k]??null,setItem:(k,v)=>{rows[k]=String(v);},removeItem:k=>{delete rows[k];}};
  swap(storage,n.uuid,()=>seedOf(n,{},now),now);
  rows[ACTIVE]=n.uuid;
  rows[RESUME]=JSON.stringify({u:n.uuid,nm:n.displayName,pl:n.district,t:now,h:12.5,
    lat:n.anchors.home.lat,lon:n.anchors.home.lon});
  rows[QUEST]=JSON.stringify({won:430000,xp:900});
  for (const [k,v] of Object.entries(wardrobe)) rows[k]=JSON.stringify(v);
  const slot=await openSlot('web',root);
  await slot.save(rows);
  const path=join(root,'local.json');
  slot.exportTo(path);
  const pc=await openSlot('pc',root);
  await pc.importFrom(path);
  const trip=openTrip(pc,()=>now);
  assert.deepEqual(trip.start.body.person,n);
  assert.deepEqual(trip.start.body.profile,profile);
  assert.deepEqual(trip.balance(),{won:430000,xp:900});
  assert.deepEqual(pc.rows,slot.rows);
  assert.deepEqual(JSON.parse(pc.rows[LOOKS]),saved);
  assert.deepEqual(facialEdits(pc.rows),edits);
  const first=portraitSession(pc),stale=portraitSession(pc);
  assert.deepEqual(first.base,profile);
  const shared=portraitFile(first.sculpt);
  assert.ok(!shared.includes(n.uuid));
  assert.deepEqual(readPortrait(shared),edits[n.uuid]);
  assert.throws(()=>readPortrait(shared+' '.repeat(4096)),/portrait/);
  assert.throws(()=>readPortrait(JSON.stringify({...JSON.parse(shared),account:1})),/portrait/);
  await assert.rejects(first.apply({jaw:-2}),/adjustment/);
  const change={jaw:.17,lip:.3,malar:-.81};
  assert.ok(await first.apply(change));
  assert.equal(await first.apply(change),false);
  await assert.rejects(stale.apply({}),/Slot changed/);
  const reopened=await openSlot('pc',root);
  assert.deepEqual(portraitSession(reopened).sculpt,change);
  assert.deepEqual(JSON.parse(reopened.rows[LOOKS]),saved);
  assert.deepEqual(facialEdits(reopened.rows).me,edits.me);
  assert.deepEqual({...reopened.rows,[SCULPT]:null},{...slot.rows,[SCULPT]:null});
  assert.ok(await first.apply({}));
  assert.deepEqual(facialEdits(pc.rows),{me:edits.me});
  await first.apply(readPortrait(shared));
  assert.deepEqual(pc.rows,slot.rows);
  const before=pc.revision;
  await assert.rejects(pc.save({...pc.rows,[AVATAR]:'{"body":"m","heightM":9}'}),/appearance/);
  assert.equal(before,pc.revision);
  assert.throws(()=>residentBody(n.uuid,now,{...row,pattern:'invalid'}),/pattern/);
} finally { rmSync(root,{force:true,recursive:true}); }

for (const n of citizens) checkLook(residentBody(n.uuid,now).profile);
console.log('[PASS] Named citizen, schedule, appearance, wallet and transfer', {
  parts:parts.length,presets:presets.length,looks:outfits.length,fields:appearanceFields.length,citizens:citizens.length});
