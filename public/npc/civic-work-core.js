// Real public workplaces for citizens outside Seoul (pure: no DOM, no three; tests/civic-work.mjs).
// regional-citizen.js puts every workplace at a hashed point round the town centre ('{0} 시내 근무지'), whatever the job. For the two
// kinds of work below, the public service points (public/lib/civic-kr.js, Overture Maps) say where such a place really stands, and
// the citizen works there instead. The point is real. Everything else is ESTIMATED: the source has neither names nor staff, so
// "which facility" is the nearest one, and the radius is a guess at how far such a citizen would go.
//   office  public administration (the Seoul pack's 공공행정 사무원, the directory's 공공행정 managers, professionals and clerks):
//           the nearest city, county or district office or community service centre within 3 km of the hashed workplace. The job
//           title does not say which agency, so central offices, courts and the like all land on local government. 공공행정 서비스
//           (police, fire, prison officers) is left out: their stations are in data/bases, not here.
//   senior  어르신 일자리 (공익활동, lib/kr-occupation.js): the nearest school, library or public health office within 1.5 km of home,
//           the same reach work-day.js gives a neighbourhood errand. Public facility service is one of the four kinds of 공익활동 in
//           the ministry's yearly guide (노인일자리 및 사회활동 지원사업 운영안내: school meals, school zone crossings, libraries, public
//           medical institutions). The other three (visiting old people living alone, and so on) have no place of their own, so
//           every participant is put in this one.
// A citizen without such a point in reach keeps the hashed workplace.
import { SENIOR_JOB } from '../lib/kr-occupation.js';

const OFFICE_J = /^공공행정 (?:관리자|전문가|사무)$|^공공행정 사무원$/;
export const RULES = [
  { id: 'office', test: n => OFFICE_J.test(n.occupation || ''), kinds: ['gu_office', 'dong_office'], from: 'work', max: 3000 },
  { id: 'senior', test: n => n.occupation === SENIOR_JOB, kinds: ['school', 'library', 'health_center'], from: 'home', max: 1500 },
];
// {0} = the district, as in regional-citizen.js. The source cannot tell 시청, 군청 and 구청 apart, nor 보건소 from 보건지소, so the words stay general.
export const LABEL = {
  gu_office: '{0} 청사 근무지', dong_office: '{0} 행정복지센터 근무지',
  school: '{0} 학교 공익활동', library: '{0} 도서관 공익활동', health_center: '{0} 보건기관 공익활동',
};

export const ruleOf = n => (n?.anchors?.work && !n.anchors.work.civic && RULES.find(r => r.test(n))) || null;

// What to ask the tiles for each citizen of a pool that has such a job: [{ n, kinds, x, z, max }]. xz(lat, lon) -> [x, z] in world metres.
export function plan(pool, xz) {
  const out = [];
  for (const n of pool || []) {
    const r = ruleOf(n), a = r && n.anchors[r.from];
    if (!a || !Number.isFinite(a.lat) || !Number.isFinite(a.lon)) continue;
    const [x, z] = xz(a.lat, a.lon);
    out.push({ n, kinds: r.kinds, x, z, max: r.max });
  }
  return out;
}

// Move the workplace onto the point found (in place: walkers already hold the anchor). ll(x, z) -> { lat, lon }. True when moved.
export function settle(n, hit, ll) {
  const w = n?.anchors?.work;
  if (!w || !hit || !LABEL[hit.kind]) return false;
  const { lat, lon } = ll(hit.x, hit.z);
  Object.assign(w, { lat: +lat.toFixed(6), lon: +lon.toFixed(6), label: LABEL[hit.kind].replace('{0}', n.districtShort || ''), est: true, civic: hit.kind });
  return true;
}
