// Nationwide part of the social problem lab: population decline risk and hospital access for all 228 si/gun/gu.
// Inputs: public/data/gov/korea-gov.json (units: population, area, coordinates, facility counts from open map data),
// data/social/korea-sigungu-age-2026-11.json (resident registration by age, Ministry of the Interior, 2026-11),
// public/data/korea-demography.json (agent based province projection, research/seoulsim/korea.mjs).
// Output: public/data/social/korea-social.json, read lazily by the 전국 tab of public/social/social.js.
// Usage: node research/seoulsim/social-korea.mjs   (part of npm run sim:social)
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './engine.mjs';
import { ASSUME, FACTS } from '../../public/social/social-model.js';

const read = p => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const r1 = v => Math.round(v * 10) / 10, r2 = v => Math.round(v * 100) / 100;
const gov = read('public/data/gov/korea-gov.json'), age = read('data/social/korea-sigungu-age-2026-11.json'), dem = read('public/data/korea-demography.json');
const PROV = { 11: '서울', 12: '전남광주', 26: '부산', 27: '대구', 28: '인천', 30: '대전', 31: '울산', 36: '세종', 41: '경기', 51: '강원', 43: '충북', 44: '충남', 52: '전북', 47: '경북', 48: '경남', 50: '제주' };
const units = gov.units.map(u => {
  const r = age.rows.find(x => PROV[x[0].slice(0, 2)] === u.short && x[1] === u.name);
  if (!r) throw new Error('no age row for ' + u.sido + ' ' + u.name);
  const [, , total, a04, a014, a2039, f2039, o65, o75] = r;
  return { name: u.name, sido: u.sido, short: u.short, lat: u.lat, lon: u.lon, area: u.area, pop: total, a04, a014, a2039, f2039, o65, o75, hosp: u.fac.hospital || 0, hc: u.fac.health_center || 0, fire: u.fac.fire || 0 };
});
// extinction risk index (Korea Employment Information Service): women 20 to 39 over residents 65+
const cls = v => v < 0.2 ? 4 : v < 0.5 ? 3 : v < 1 ? 2 : v < 1.5 ? 1 : 0;
for (const u of units) { u.idx = r2(u.f2039 / Math.max(1, u.o65)); u.cls = cls(u.idx); u.s65 = r2(u.o65 / u.pop); }
// province projection from the national agent model, applied to every unit of the province (estimate)
const pi = n => dem.provinces.indexOf(n), yr = dem.scenarios.baseline.years, y45 = yr.indexOf(2045), P = dem.scenarios.baseline.prov;
const ratio = short => { const ids = short === '전남광주' ? [pi('광주'), pi('전남')] : [pi(short)]; let a = 0, b = 0; for (const i of ids) { a += P[i].pop[0]; b += P[i].pop[y45]; } return b / a; };
for (const u of units) { u.r45 = r2(ratio(u.short)); u.pop45 = Math.round(u.pop * u.r45); }
// hospital access proxy: half the radius of the unit's own area if it has a hospital, else distance to the nearest unit with one
const km = (a, b) => { const dy = (a.lat - b.lat) * 110.95, dx = (a.lon - b.lon) * 111.32 * Math.cos(a.lat * Math.PI / 180); return Math.hypot(dx, dy); };
const inner = u => 0.5 * Math.sqrt(u.area / Math.PI);
const accMin = (u, hasHosp) => { if (hasHosp(u)) return inner(u) * ASSUME.detour / ASSUME.hospitalKmh * 60; let d = Infinity; for (const v of units) if (hasHosp(v)) d = Math.min(d, km(u, v)); return (d + inner(u)) * ASSUME.detour / ASSUME.hospitalKmh * 60; };
const ISLAND = new Set(['울릉군', '옹진군']); // reached by ferry: road speed proxy does not apply, left out of the ranking
const base = u => u.hosp > 0;
for (const u of units) u.hMin = ISLAND.has(u.name) ? -1 : r1(accMin(u, base));
const w65 = (hasHosp) => units.reduce((s, u) => s + (ISLAND.has(u.name) ? 0 : u.o65 * accMin(u, hasHosp)), 0);
const O65 = units.reduce((s, u) => s + (ISLAND.has(u.name) ? 0 : u.o65), 0), W0 = w65(base), chosen = new Set(), sites = [];
for (let k = 0; k < ASSUME.maxNewSites; k++) {
  let best = null, bv = Infinity;
  for (const u of units) { if (u.hosp > 0 || chosen.has(u) || ISLAND.has(u.name)) continue; const f = v => v.hosp > 0 || chosen.has(v) || v === u; const v = w65(f); if (v < bv) { bv = v; best = u; } }
  if (!best) break;
  const prev = sites.length ? sites[sites.length - 1].w : W0; chosen.add(best);
  sites.push({ name: best.name, sido: best.sido, ll: [best.lat, best.lon], w: bv, saveMin: r1((prev - bv) / Math.max(1, best.o65)), o65: best.o65 });
}
const tot = k => units.reduce((s, u) => s + u[k], 0);
const byCls = [0, 1, 2, 3, 4].map(c => ({ n: units.filter(u => u.cls === c).length, pop: units.filter(u => u.cls === c).reduce((s, u) => s + u.pop, 0) }));
const out = {
  v: 1, note: '전국 228개 시군구의 인구 감소 위험과 병원 접근성. 연령별 인구는 주민등록 통계(2026년 11월), 병원 수는 공개 지도 데이터(Overture)라 실제보다 적을 수 있고, 2045년 인구는 시도 단위 시뮬레이션 비율을 시군구에 똑같이 적용한 추정입니다.',
  base: { units: units.length, pop: tot('pop'), o65: tot('o65'), a04: tot('a04'), risk: byCls[3].n + byCls[4].n, high: byCls[4].n, byCls, noHosp: units.filter(u => !u.hosp).length, meanMin65: r1(W0 / O65), island: [...ISLAND] },
  units: units.map(u => [u.name, u.short, u.lat, u.lon, u.pop, u.a04, u.o65, u.idx, u.cls, u.r45, u.hosp, u.hMin]),
  cols: ['name', 'sido', 'lat', 'lon', 'pop', 'age0_4', 'age65p', 'riskIndex', 'riskClass', 'popRatio2045', 'hospitals', 'hospitalMin'],
  sites: sites.map(s => ({ name: s.name, sido: s.sido, ll: s.ll, saveMin: s.saveMin, o65: s.o65, cum: r1((W0 - s.w) / O65) })),
  sources: [age.source, '시군구 인구 면적 좌표와 병원 소방 시설 수: public/data/gov/korea-gov.json (Overture Maps, 위키백과 목록)', FACTS.dorm.src, '2045년 비율: research/seoulsim/korea.mjs 기준 시나리오 (시도 단위)'],
};
fs.writeFileSync(path.join(ROOT, 'public/data/social/korea-social.json'), JSON.stringify(out));
console.log('[social-korea] units', units.length, 'risk (<0.5)', out.base.risk, 'high (<0.2)', out.base.high, 'no hospital', out.base.noHosp, 'mean 65+ hospital min', out.base.meanMin65, 'first sites', sites.slice(0, 3).map(s => s.sido + ' ' + s.name + ' ' + s.saveMin).join(', '));

// Report
const num = v => Math.round(v).toLocaleString('en-US');
const CLS = ['low (1.5+)', 'normal (1 to 1.5)', 'watch (0.5 to 1)', 'at risk (0.2 to 0.5)', 'high risk (below 0.2)'];
const worst = [...units].sort((a, b) => a.idx - b.idx).slice(0, 10);
fs.writeFileSync(path.join(ROOT, 'docs/research/SOCIAL-KOREA.md'), `# Social problem lab, nationwide

Generated by \`npm run sim:social\` (research/seoulsim/social-korea.mjs). Shown in the 전국 tab of the 사회문제 실험실 (Shift+U).

## Population decline risk

Index: women aged 20 to 39 divided by residents aged 65 and over (${FACTS.dorm.src}), computed for all ${units.length}
si/gun/gu from resident registration by age at the end of November 2026 (jumin.mois.go.kr).

| Class | Units | Residents |
|---|---:|---:|
${byCls.map((c, i) => `| ${CLS[i]} | ${c.n} | ${num(c.pop)} |`).join('\n')}

Lowest index: ${worst.map(u => `${u.sido} ${u.name} ${u.idx}`).join(', ')}.

The 2045 column applies the province ratio of the agent based national projection (research/seoulsim/korea.mjs, baseline)
to every unit of that province, so it does not separate a growing city from a shrinking county in the same province.

## Hospital access for older residents

Proxy: units with at least one hospital in open map data reach it within half their own radius; others travel to the
centre of the nearest unit with one (straight line x ${ASSUME.detour} at ${ASSUME.hospitalKmh} km/h). Islands reached by
ferry (${[...ISLAND].join(', ')}) are left out. Units without a mapped hospital: ${out.base.noHosp}. Mean for residents 65+: ${out.base.meanMin65} min.

| New regional hospital | Minutes saved per resident 65+ there |
|---|---:|
${out.sites.map(s => `| ${s.sido} ${s.name} | ${s.saveMin} |`).join('\n')}

Limits: hospital counts come from open map data (clinics and long term care hospitals mixed in, some missing); the
official medical institution list needs an API key. Travel uses straight lines, not roads or ferries.
`);
