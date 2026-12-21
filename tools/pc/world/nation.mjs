// Live-only citizen reconstruction needs additional street and census inputs.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { censusKeys,readResident } from '../../../public/npc/census-return.js';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { createRegionalCitizens } from '../../../public/npc/regional-citizen.js';
import { materialize } from '../../../public/npc/named-citizen.js';
import { citizenAvatar } from '../../../public/npc/citizen-avatar.js';
import * as look from '../../../public/npc/core.js';
import { planForDay,dayKey } from '../../../public/npc/work-day.js';
import { isRestDay,isSuneung } from '../../../public/lib/kr-holidays.js';
import { people,directory,seoulResident,nation } from './roster.mjs';
export { regions,residents,lifeAt,nation,residentDay } from './roster.mjs';

const json = name => JSON.parse(readFileSync(new URL('../../../public/data/' + name + '.json', import.meta.url)));
let heights,atlas;
function streetResident(id,rest,exam,local,utcMs) {
  if (!atlas) {
    const raw=json('korea-atlas');
    atlas={
      regions:raw.regions.map(([sido,sigungu,lat,lon])=>({sido,sigungu,lat,lon})),
      places:raw.places.map(([name,sub,kind,lat,lon])=>({name,sub,kind,lat,lon})),
    };
  }
  const T=json('npc/templates');
  look.setNpcTemplates(T);
  const date=dayKey(utcMs);
  const cast=createRegionalCitizens({hash:look.hashString,trait:look.npkTrait,T});
  cast.updatePlans(c=>{if (c.planW) c.plan=planForDay(c,rest,date,exam,utcMs);});
  const citizens=people.citizens.map(seoulResident);
  for (const entry of local??[]) {
    const pattern=citizens.find(n=>n.uuid===entry.pattern);
    if (pattern?.planW?.length && pattern.planR?.length && pattern.age>=20 && pattern.anchors?.home)
      citizens.push(materialize(entry,pattern,rest));
  }
  const person=cast.restore(id,citizens,atlas.regions,atlas.places);
  if (!person?.plan?.length || !person.anchors?.home) throw Error('Street citizen missing. Keep the original slot.');
  return person;
}
// The character stays in the game process. Only a mesh key and a scale
// factor enter the frame. Resolve again on open so roster updates apply.
function fromCensus(id,fix,utcMs,rest) {
  const keys=censusKeys(id,fix);
  if (!keys) throw Error('Missing census home cell. Keep the original slot.');
  const data=keys.map(k=>{
    const source=new URL('../../../public/population-v1/'+k+'.bin',import.meta.url);
    return new Uint8Array(gunzipSync(readFileSync(source))).buffer;
  });
  const person=readResident(id,fix,utcMs,rest,data);
  if (!person) throw Error('Census citizen missing. Keep the original slot.');
  return person;
}
export function residentBody(id,utcMs,local,fix) {
  const rest=isRestDay(utcMs);
  const street=id?.startsWith('kr:');
  const base=!street && seoulResident(people.citizens.find(n=>n.uuid===(local?.pattern??id)));
  if (local && !street && (!base?.planW?.length || !base.planR?.length || base.age<20 || !base.anchors?.home || id!==local.id))
    throw Error('Unknown local citizen pattern');
  const person=id?.startsWith('census:') ? fromCensus(id,fix,utcMs,rest)
    : street ? streetResident(id,rest,!rest && isSuneung(utcMs),local,utcMs)
    : local ? materialize(local,base,rest) : base || directory.resolve(id,rest);
  if (!person) return;
  if (!street && person.planW)
    person.plan=planForDay(person,rest,dayKey(utcMs),!rest && isSuneung(utcMs),utcMs);
  if (!heights) {
    look.setNpcTemplates(json('npc/templates'));
    const source=new URL('../../../public/models/citizens/manifest.json',import.meta.url);
    heights=Object.fromEntries(JSON.parse(readFileSync(source)).archetypes.map(a=>[a.id,a.heightM]));
  }
  return {person,look,heights,profile:citizenAvatar(person)};
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  console.log(JSON.stringify(nation(JSON.parse(readFileSync(0)))));
