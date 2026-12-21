// National simulation read model for any renderer. It samples the game's
// existing synthetic casts and employment rules, not actual people.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { censusKeys,readResident } from '../../../public/npc/census-return.js';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { createDirectory } from '../../../public/npc/national-citizens.js';
import { createRegionalCitizens } from '../../../public/npc/regional-citizen.js';
import { materialize } from '../../../public/npc/named-citizen.js';
import { citizenAvatar } from '../../../public/npc/citizen-avatar.js';
import * as look from '../../../public/npc/core.js';
import { attachRoutine,planForDay,dayKey } from '../../../public/npc/work-day.js';
import { placeStationGuide } from '../../../public/npc/outing.js';
import { workPay, hourly } from '../../../public/npc/life-pay.js';
import { isRestDay, isSuneung, kstDate } from '../../../public/lib/kr-holidays.js';
import { seoulHour } from '../../../src/session-time.js';
import { CORE_VERSION, guView } from '../../../public/economy/econ-core.js';
import { nationalEconomy } from '../bridge.mjs';

const json = name => JSON.parse(readFileSync(new URL('../../../public/data/' + name + '.json', import.meta.url)));
const [areas, tables, people, routines, pool] = ['citizen-areas','ko-personas-tables','seoul-citizens','routines','spawn-pool']
  .map(name => json('npc/' + name));
const directory = createDirectory(areas, tables, people, routines, pool);
function seoulResident(raw) {
  if (!raw) return;
  const n=structuredClone(raw);
  placeStationGuide(n);
  return attachRoutine(n,routines);
}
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
export const regions = directory.regions.map(({ key, sido, district }) => ({ key, sido, district }));
const world = 'seoulworld-rpg';

export function residents(key, utcMs) {
  const row = directory.regions.find(r => r.key === key);
  if (!row || !Number.isSafeInteger(utcMs) || !Number.isFinite(+new Date(utcMs))) throw Error('invalid area or time');
  const rest = isRestDay(utcMs), exam = !rest && isSuneung(utcMs), date = dayKey(utcMs);
  return directory.list(row, rest).map(raw => {
    // Seoul's directory points at the original templates. Attach the two
    // schedules the same way as npc.js without mutating the shared roster.
    const n = row.stops ? raw : seoulResident(raw);
    n.plan = planForDay(n,rest,date,exam,utcMs);
    return n;
  });
}

export function lifeAt(n, hour, utcMs) {
  const block = look.planAt(n, hour);
  const point = block && n.anchors[block[3]];
  return { id: n.uuid, job: n.occupation, activity: block?.[2] ?? null,
    planTarget: point && Number.isFinite(point.lat) && Number.isFinite(point.lon) ? [point.lat,point.lon] : null,
    hourlyWon: hourly(n,utcMs), firstHourEstimate: block?.[2] === 'work_focus' ? workPay(n,1,[[hour,hour+1]],undefined,0,utcMs).won : null };
}

export function nation(input) {
  const { base: national, st, week, economy: totals } = nationalEconomy(input);
  const { utcMs, province } = input;
  if (province != null && !national.gus.includes(province)) throw Error('invalid province');
  const hour = seoulHour(utcMs);
  const areas = regions.filter(r => province == null || province === r.sido).map(r => {
    const list = residents(r.key, utcMs);
    const activities = {};
    for (const n of list) {
      const type = look.planAt(n, hour)?.[2] || 'unscheduled';
      activities[type] = (activities[type] || 0) + 1;
    }
    return { ...r, count: list.length, activities, example: lifeAt(list[0],hour,utcMs) };
  });
  const economy = national.gus.flatMap((sido,i) => province == null || province === sido
    ? [{ sido, ...guView(national, st, i) }] : []);
  return { schema: 1, world, utcMs, kst: { date: kstDate(utcMs).key, hour, rest: isRestDay(utcMs) },
    estimated: true, population: 'synthetic-cast', count: areas.reduce((n,a) => n+a.count, 0), areas,
    economyVersion: CORE_VERSION, week, national: totals, economy };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  console.log(JSON.stringify(nation(JSON.parse(readFileSync(0)))));
