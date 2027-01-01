// One read model for the live PC session and the offline rule bundle.
// Synthetic templates and distributions adapted for KO-OP from NVIDIA
// Nemotron-Personas-Korea, CC BY 4.0. No player records or inference.
// https://huggingface.co/datasets/nvidia/Nemotron-Personas-Korea
// https://creativecommons.org/licenses/by/4.0/
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import { createDirectory } from '../../../public/npc/national-citizens.js';
import * as look from '../../../public/npc/core.js';
import { attachRoutine,planForDay,dayKey } from '../../../public/npc/work-day.js';
import { placeStationGuide } from '../../../public/npc/outing.js';
import { workPay, hourly } from '../../../public/npc/life-pay.js';
import { isRestDay, isSuneung, kstDate } from '../../../public/lib/kr-holidays.js';
import { seoulHour } from '../../../src/session-time.js';
import { CORE_VERSION, guView } from '../../../public/economy/econ-core.js';
import { dailyNeeds,sleepPeriod } from '../../../public/npc/daily-life.js';
import { checkHeader,worldId,version } from '../site.mjs';
import { nationalEconomy } from '../bridge.mjs';

const json = name => JSON.parse(readFileSync(new URL('../../../public/data/' + name + '.json', import.meta.url)));
const [areas, tables, people, routines, pool] = ['citizen-areas','ko-personas-tables','seoul-citizens','routines','spawn-pool']
  .map(name => json('npc/' + name));
const directory = createDirectory(areas, tables, people, routines, pool);
export { people, directory };
export function seoulResident(raw) {
  if (!raw) return;
  const n=structuredClone(raw);
  placeStationGuide(n);
  return attachRoutine(n,routines);
}
export const regions = directory.regions.map(({ key, sido, district }) => ({ key, sido, district }));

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

function condition(n,hour,block) {
  return {activity:block?.[2]??null,sleeping:!!block && sleepPeriod(n,block,hour),needs:dailyNeeds(n,hour)};
}

export function lifeAt(n, hour, utcMs) {
  const block=look.planAt(n,hour);
  const point = block && n.anchors[block[3]];
  return { id:n.uuid,job:n.occupation,...condition(n,hour,block),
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
    let sleeping=0;
    for (const n of list) {
      const block=look.planAt(n,hour);
      if (block && sleepPeriod(n,block,hour)) sleeping++;
      const type = block?.[2] || 'unscheduled';
      activities[type] = (activities[type] || 0) + 1;
    }
    return { ...r, count: list.length, activities, sleeping, example: lifeAt(list[0],hour,utcMs) };
  });
  const economy = national.gus.flatMap((sido,i) => province == null || province === sido
    ? [{ sido, ...guView(national, st, i) }] : []);
  return { schema: version, world: worldId, utcMs, kst: { date: kstDate(utcMs).key, hour, rest: isRestDay(utcMs) },
    estimated: true, population: 'synthetic-cast', count: areas.reduce((n,a) => n+a.count, 0), areas,
    economyVersion: CORE_VERSION, week, national: totals, economy };
}

// Query a template in its original area, never a file or a user slot.
// Use the actual plan for this KST date, including day-off substitutions,
// school and night work. Only publish the derived view, not a biography.
export function residentDay(input) {
  checkHeader(input);
  const {utcMs,area,id}=input;
  const list=residents(area,utcMs);
  const n=id===undefined?list[0]:list.find(p=>p.uuid===id);
  if (!n) throw Error('Unknown citizen for this area');
  const samples=Array.from({length:48},(_,i)=>{
    const hour=i/2;
    return {hour,...condition(n,hour,look.planAt(n,hour))};
  });
  const hour=seoulHour(utcMs);
  return {schema:version,world:worldId,utcMs,area,estimated:true,population:'synthetic-cast',
    kst:{date:kstDate(utcMs).key,hour,rest:isRestDay(utcMs)},now:lifeAt(n,hour,utcMs),samples};
}

if (process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const input=JSON.parse(readFileSync(0));
  if (process.argv.length===2) console.log(JSON.stringify(nation(input)));
  else if (process.argv.length===3 && process.argv[2]==='--day') console.log(JSON.stringify(residentDay(input)));
  else throw Error('Expected a national snapshot or --day');
}
