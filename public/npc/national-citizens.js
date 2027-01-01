// Synthetic adults only. Age, household and weekday/rest schedules are templates
// from the existing Nemotron citizen pack. Work and interests use the regional
// KO-Personas distributions. Arrival points are public stops, not real homes.
import { sampleKoPersona } from './ko-personas.js';
import { regionalize, localDay as local } from './regional-citizen.js';
import { hashString } from './core.js';
import { isRestDay } from '../lib/kr-holidays.js';
import { varyDay, restWorks, planForDay } from './work-day.js';
import { shortCommute, commuteK, modeCommute } from './commute-time.js';

export function createDirectory({ areas, origin }, tables, { citizens }, routines, pool) {
  const exits = new Map(pool.c);
  // 어르신 일자리로 구운 사람은 직업 칸을 바꿔 읽는다 (routines.json jobs, work-day.js attachRoutine 과 같은 규칙)
  if (routines.jobs) citizens = citizens.map(c => (routines.jobs[c.uuid] ? { ...c, occupation: routines.jobs[c.uuid] } : c));
  const adults = citizens.filter(c => c.age >= 19 && !c.syntheticChildCompanion &&
    routines.plans[c.uuid]?.length && routines.plansRest[c.uuid]?.length);
  const seoul = adults.filter(c => exits.has(c.uuid));
  const regions = [{ sido: '서울', district: '', key: 'seoul' },
    ...areas.map(([sido, district, stops]) => ({
      sido, district, stops, key: hashString(sido + '/' + district).toString(36)
    }))];
  const xy = ([a,b]) => ({ lat: origin.lat - b / (10 * origin.kz), lon: origin.lon + a / (10 * origin.kx) });
  // One area at a time. Stable keys survive atlas reordering and save reloads.
  function list(area, rest = isRestDay()) {
    if (!area.stops) return seoul;
    const names = new Set();
    return adults.map(base => {
      const uuid = 'national:' + area.key + ':' + base.uuid, seed = hashString(uuid);
      // 서울 일과의 산행 행은 서울의 산(장소 표시 'hike')을 가리킨다. 지역 시민은 산 자료가 없어 이 지역의 여가 자리로 돌린다 (단순화).
      const ck = commuteK(area.sido), planR0 = shortCommute(local(routines.plansRest[base.uuid]), ck); /* 시도 평균 통근 시간 비로 출퇴근길을 줄임 (commute-time.js) */
      const traits = sampleKoPersona(tables, { sido: area.sido, sex: base.sex, age: base.age,
        seed, employed: routines.plans[base.uuid].some(row => row[2] === 'work_focus') });
      const point = i => xy(area.stops[(seed + i) % area.stops.length]);
      const n = regionalize(base, { sido: area.sido, sigungu: area.district, ...point(0) },
        [], {}, hashString, [], names, traits.occupation);
      const { home, work, leisure, shelter } = n.anchors;
      for (const [i, anchor] of [home, work, leisure, shelter].entries()) Object.assign(anchor, point(i));
      // 이 지역의 집과 정류장을 배치한 뒤 일과를 맞춘다. 일하지 않는 사람은 직장에서 점심을 먹지 않는다.
      const planR = modeCommute(planR0, n.commute); /* 출퇴근 수단은 regionalize가 정한 것 */
      const planW = modeCommute(shortCommute(varyDay(local(routines.plans[base.uuid]), { uuid, age: base.age, occupation: n.occupation, anchors: n.anchors }), ck), n.commute);
      // Keep the local cast ID for this area only. Saves keep their original key.
      return Object.assign(n, { streetId: n.uuid, uuid, planW, planR, plan: rest && !restWorks(n) ? planR : planW,
        hobbies_and_interests: traits.hobbies.join(', '),
        persona: [n.region, n.occupation, ...traits.hobbies].join(', ') });
    });
  }
  function resolve(id, rest) {
    const area = regions.find(r => r.stops && id?.startsWith('national:' + r.key + ':'));
    return area && list(area, rest).find(n => n.uuid === id);
  }
  function spawn(n) {
    const u = n.uuid, nm = n.displayName;
    if (u.startsWith('national:')) {
      // 고르는 사이 날짜가 바뀌어도 지금 일과의 첫 활동에서 시작한다.
      const { lat, lon } = n.anchors.home, plan = planForDay(n, isRestDay());
      return { u, nm, lat, lon, hd: 0, stn: n.region, h: plan.find(b => b[2] !== 'home_rest')?.[0] ?? 9, bi: 0, d: 0 };
    }
    const [a,b,i,d] = exits.get(u)[0], [lat,lon,hd,stn] = pool.exits[i];
    return { u, nm, lat, lon, hd, stn, h: (a+b)/2, d, bi: 0 };
  }
  return { regions, list, resolve, spawn };
}

let loading;
export function directory() {
  return loading ||= Promise.all([
    'npc/citizen-areas.json', 'npc/ko-personas-tables.json', 'npc/seoul-citizens.json',
    'npc/routines.json', 'npc/spawn-pool.json'
  ].map(async f => {
    const r = await fetch(new URL('../data/' + f, import.meta.url));
    if (!r.ok) throw Error('Citizen data ' + r.status);
    return r.json();
  })).then(args => createDirectory(...args)).catch(e => { loading = null; throw e; });
}

export function matches(n, query, translate = s => s) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const decade = q.match(/^(\d)0\s*(?:대|s)$/);
  if (decade) return Math.floor(n.age / 10) === +decade[1];
  if (/^\d{2}$/.test(q)) return n.age === +q;
  return [n.displayName, n.occupation, n.region || n.district, n.hobbies_and_interests]
    .some(v => v && (v.toLowerCase().includes(q) || translate(v).toLowerCase().includes(q)));
}
