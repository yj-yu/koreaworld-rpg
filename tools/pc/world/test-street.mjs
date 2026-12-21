// Leave the neighbourhood of a playable walker, evict it, then change
// clients. Resolving the nearest new cast instead loses the old wallet.
import assert from 'node:assert/strict';
import { mkdtempSync,rmSync,readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { restoreCensus } from '../../../public/npc/census-return.js';
import { decodeTile,tileKey } from '../../../public/npc/population-clock.js';
import { createRegionalCitizens } from '../../../public/npc/regional-citizen.js';
import { hashString,npkTrait,setNpcTemplates } from '../../../public/npc/core.js';
import { attachRoutine, dayKey, dayPlan, offDay, planForDay } from '../../../public/npc/work-day.js';
import { placeStationGuide } from '../../../public/npc/outing.js';
import { citizenAvatar } from '../../../public/npc/citizen-avatar.js';
import { swap,seedOf,monthOf,dailyHousing } from '../../../public/god/body.js';
import { ACTIVE,RESUME,QUEST,safeID } from '../life-state.mjs';
import { SCULPT,facialEdits } from './appearance.mjs';
import { openSlot } from './slots.mjs';
import { openTrip } from './trip.mjs';
import { residentBody } from './nation.mjs';

const now=Date.parse('2026-12-15T03:30:00Z'), sunday=Date.parse('2026-12-20T03:30:00Z');
const json=name=>JSON.parse(readFileSync(new URL('../../../public/data/'+name+'.json',import.meta.url)));
const {citizens}=json('npc/seoul-citizens'), rt=json('npc/routines'), T=json('npc/templates'), a=json('korea-atlas');
setNpcTemplates(T);
const regions=a.regions.map(([sido,sigungu,lat,lon])=>({sido,sigungu,lat,lon}));
const places=a.places.map(([name,sub,kind,lat,lon])=>({name,sub,kind,lat,lon}));
for(const n of citizens) { placeStationGuide(n); attachRoutine(n,rt); }
const cast=createRegionalCitizens({hash:hashString,trait:npkTrait,T,MAX:1});
const examples=[], ids=new Set();
const houses=new Map();
for(const region of regions) {
  for(const n of citizens) {
    const key='kr:'+region.sido+':'+region.sigungu+':'+n.uuid;
    assert.ok(safeID(key),key);
    ids.add(key);
  }
  const exchangeHere=['부산진구 서면','제주시 조천,함덕'].includes(region.sigungu);
  if (!exchangeHere && houses.has(region.sido)) continue;
  const {pool}=cast.poolAt(region,citizens,regions,places);
  // Choose a resident whose dwelling actually changed where one exists.
  // Loading the Seoul template directly would otherwise look plausible.
  if (!houses.has(region.sido)) houses.set(region.sido,
    pool.find((n,i)=>n.housing_type && n.housing_type!==citizens[i].housing_type)??pool[0]);
  if (!exchangeHere) continue;
  for (const n of pool)
    for (const row of [...n.planW,...n.planR]) if (row[2]==='hike')
      assert.ok(row[3]==='leisure' && n.anchors[row[3]]);
  const n=pool.findLast(n=>n.age>=20 && rt.hikes?.[n.base])||pool.at(-1);
  examples.push(n);
}
assert.equal(examples.length,2);
assert.equal(ids.size,regions.length*citizens.length);
assert.equal(houses.size,new Set(regions.map(r=>r.sido)).size);
houses.set('서울',citizens.find(n=>n.housing_type && n.anchors?.home));
assert.equal(houses.size,17);
for (const n of houses.values()) {
  const body=residentBody(n.uuid,now);
  assert.ok(n.housing_type);
  assert.equal(body.person.housing_type,n.housing_type);
  assert.deepEqual(body.person.anchors.home,n.anchors.home);
  for(const date of [now,Date.parse('2026-08-07T03:30:00Z')]) {
    const source=monthOf(n,date);
    assert.deepEqual(monthOf(body.person,date),source);
    assert.equal(dailyHousing(body.person,1e6,date),Math.round(source.C*source.housingShare/3000)*100);
  }
}
console.log('[PASS] Regional dwelling type and home across',houses.size,'provinces');
const old=examples[0];
assert.equal(cast.find(old.uuid),null);
assert.deepEqual(cast.restore(old.uuid,citizens,regions,places),old);
assert.ok(!cast.restore(old.uuid+'0',citizens,regions,places));
let changed=0;
for (const t of [now,sunday]) {
  const date=dayKey(t);
  const live=createRegionalCitizens({hash:hashString,trait:npkTrait,T});
  live.updatePlans(n=>{ if (n.planW) n.plan=planForDay(n,t===sunday,date,false,t); });
  for (const n of examples) {
    const body=residentBody(n.uuid,t);
    assert.equal(body.person.uuid,n.uuid);
    assert.equal(body.person.displayName,n.displayName);
    assert.deepEqual(body.person.anchors,n.anchors);
    assert.deepEqual(body.person.planW,n.planW);
    assert.deepEqual(body.person.planR,n.planR);
    const expected=t===sunday ? dayPlan(n.planR,n,date) : offDay(n,date)||n.planW;
    if (t===sunday && expected!==n.planR) changed++;
    assert.deepEqual(body.person.plan,expected);
    assert.deepEqual(live.restore(n.uuid,citizens,regions,places).plan,expected);
    assert.deepEqual(body.profile,citizenAvatar(n));
  }
}
assert.ok(changed,'a Sunday when the regional walker stays home instead of hiking');
assert.ok(safeID('sim:r-12,405:128'));
for(const bad of ['kr:x:y:1','kr:서울:./x:1','sim:r0,1:bad','sim:r1,-1:22/www',
  'other:부산','toString','__proto__',old.uuid+'\n',old.uuid.replace('서면','../here')])
  assert.equal(safeID(bad),false);
assert.throws(()=>residentBody(old.uuid.replace('부산진구','미지의'),now),/missing/);

async function exchange(n,continuation={}) {
  const folder=mkdtempSync(join(tmpdir(),'KO-OP-street-'));
  try {
    const edits={[n.uuid]:{chin:0.2},me:{jaw:-.3}};
    const rows={[SCULPT]:JSON.stringify(edits)};
    const storage={getItem:k=>rows[k]??null,setItem:(k,v)=>{rows[k]=String(v);},removeItem:k=>{delete rows[k];}};
    swap(storage,n.uuid,()=>seedOf(n,{},now),now);
    rows[ACTIVE]=n.uuid;
    rows[QUEST]=JSON.stringify({won:520000,xp:133});
    // Resume in Seoul even though this citizen lives elsewhere.
    rows[RESUME]=JSON.stringify({u:n.uuid,nm:n.displayName,h:12.5,t:now,
      lat:37.5665,lon:126.978,...continuation});
    const slot=await openSlot('street',folder);
    await slot.save(rows);
    const path=join(folder,'trip.json');
    slot.exportTo(path);
    const next=await openSlot('other',folder);
    await next.importFrom(path);
    const trip=openTrip(next,()=>now);
    assert.equal(trip.start.body.person.uuid,n.uuid);
    assert.equal(trip.start.body.person.displayName,n.displayName);
    assert.deepEqual(trip.start.body.person.anchors,n.anchors);
    assert.equal(trip.balance().won,520000);
    assert.deepEqual(facialEdits(next.rows),edits);
  } finally { rmSync(folder,{recursive:true,force:true}); }
}
for(const n of examples) await exchange(n);
const load=k=>new Uint8Array(gunzipSync(readFileSync(
  new URL('../../../public/population-v1/'+k+'.bin',import.meta.url)))).buffer;
for (const cell of ['0_0','-2_1']) {
  const t=decodeTile(load(cell));
  const index=t.id.findIndex((id,i)=>(t.sexage[i]&127)>=21 && t.work[i] && tileKey(t.x[i]/500,t.z[i]/500)===cell);
  assert.ok(index>=0);
  const u='census:'+t.id[index],fix={u,cell,h:12.5};
  for(const date of [now,sunday]) {
    const n=await restoreCensus(u,fix,date,undefined,load);
    const body=residentBody(u,date,undefined,fix);
    assert.deepEqual(body.person,n);
    assert.deepEqual(body.profile,citizenAvatar(n));
    if(date===now) await exchange(n,{cell});
  }
  assert.throws(()=>residentBody(u,now,undefined,{...fix,cell:'../bad'}),/home cell/);
  assert.throws(()=>residentBody(u,now,undefined,{...fix,cell:cell==='0_0'?'-2_1':'0_0'}),/citizen missing/);
}
console.log('[PASS] Two census homes, weekday, weekend, transfer and wrong home refusal');
console.log('[PASS] Regional identity, cache eviction, local hikes, two distant resumes, wardrobe and wallet',regions.length,ids.size);
