// Every wind turbine of South Korea for public/nature/wind-farms.js -> public/data/nature/wind-farms.json
// In: data/energy/turbines-registered.csv (Korea Energy Agency, name, unit, month of completion, coordinates) and data/energy/turbines-satellite.csv
//   (Global Renewables Watch 2024 Q2, MIT). scripts/fetch-renewables.py wrote both and names the sources.
// A registered unit takes the satellite place when the register gives only three or four decimals (about 100 m); machines that only the satellite saw are kept too.
// ESTIMATED: size of a machine. The register has no model, so a farm gets the size class of its published capacity (below) or of its year.
// Usage: node scripts/bake-wind-farms.mjs [--check]
import fs from 'node:fs';
const OUT = 'public/data/nature/wind-farms.json', KX = 111320 * Math.cos(37.5665 * Math.PI / 180), KZ = 110950;
const { hypot, round, min } = Math, rows = f => fs.readFileSync(`data/energy/${f}.csv`, 'utf8').trim().split('\n').slice(1).map(l => l.split(','));
const xz = (lat, lon) => [(lon - 126.978) * KX, (37.5665 - lat) * KZ];

/** [megawatts, hub height, rotor radius] in metres: common machines of each class */
export const CLASS = [[.75, 50, 25], [1.5, 62, 37], [2, 80, 42], [2.3, 80, 50], [3, 80, 46], [3.3, 94, 57], [4.3, 100, 68], [5.5, 100, 70]];
// Megawatts per machine where they are published: operators (jejuenergy.or.kr, data.go.kr 15119454) and the farm lists of the Korea Energy Agency (knrec.energy.or.kr)
const MW = { 행원: .75, 행원마을: 2, 한경: 1.5, 한경1: 1.5, 한경2: 3, 강원: 2, 태기산: 2, 영양: 1.5, 삼달: 3, 성산1: 2, 성산2: 2, 신창: .75, 월정: 1.5, 김녕: .75, 가시리: 1.5, SK가시리: 3, 동복북촌: 2, 제주김녕: 3, 제주상명: 3, '탐라(해상)': 3, '대명 영암': 2, 영광백수: 2, 호남: 2, GS영양: 3.3, '울진 현종산': 3.3, '영광(육상)': 2.3, '영광(해상)': 2.3, 영흥2: 3, '서남해(실증단지)': 3, 새만금: 2, 가파도: .75, 월령: .75, 가사도: .75, 전북: .75, 양양: 1.5, 누에섬: .75 };
const byYear = y => y < 2008 ? 1.5 : y < 2015 ? 2 : y < 2018 ? 2.3 : y < 2021 ? 3.3 : 4.3;
export const classOf = mw => { let b = 0; CLASS.forEach(([v], i) => { if (Math.abs(v - mw) < Math.abs(CLASS[b][0] - mw)) b = i; }); return b; };
// Stopped after the accidents of early 2026 and being taken down (kbmaeil.com 2026-03-24): not in the game
const GONE = new Set(['영덕']);
// Registered as offshore, but the place is on a mountain or on the shore; and the farms that do stand in the water
const SEA = new Set(['월정1(해상)', '월정2(해상)', '탐라(해상)', '영광(해상)', '서남해(실증단지)', '군산(해상)(실증용)', '군산2', '누에섬']);
// Three machines on the Seonjaryeong ridge are part of a landmark model (scripts/gen-pyeongchang-seonjaryeong-wind.mjs)
const [SX, SZ] = xz(37.7225, 128.7455), MODEL = [[20, 226.5], [-60.5, 424], [-307, 317]].map(([x, z]) => [SX + x, SZ + z]);

export function merge(reg, sat) {
  const S = sat.map(([a, o, y]) => ({ p: xz(+a, +o), y: +y, used: false })), out = [];
  const R = reg.filter(r => !GONE.has(r[0])).map(([farm, unit, since, , a, o]) => ({ farm, unit: +unit, y: +since.slice(0, 4), p: xz(+a, +o), fine: min(...[a, o].map(v => (v.split('.')[1] || '').length)) >= 5 }));
  const near = []; R.forEach((r, i) => S.forEach((s, j) => { const d = hypot(r.p[0] - s.p[0], r.p[1] - s.p[1]); if (d < 250) near.push([d, i, j]); }));
  near.sort((a, b) => a[0] - b[0]); for (const [, i, j] of near) if (R[i].sat === undefined && !S[j].used) { R[i].sat = j; S[j].used = true; }
  for (const r of R) out.push({ p: r.sat !== undefined && !r.fine ? S[r.sat].p : r.p, c: classOf(MW[r.farm] ?? byYear(r.y)), sea: +SEA.has(r.farm), seen: +(r.sat !== undefined), farm: r.farm });
  // what only the satellite saw: new farms, not a second look at a known machine
  const gone = reg.filter(r => GONE.has(r[0])).map(r => xz(+r[4], +r[5]));
  for (const s of S) if (!s.used && !out.some(o => hypot(o.p[0] - s.p[0], o.p[1] - s.p[1]) < 120) && !gone.some(g => hypot(g[0] - s.p[0], g[1] - s.p[1]) < 250)) out.push({ p: s.p, c: classOf(byYear(s.y > 2017 ? s.y : 2016)), sea: 0, seen: 1, farm: '' });
  return out.filter((o, i) => !MODEL.some(m => hypot(o.p[0] - m[0], o.p[1] - m[1]) < 90) && !out.slice(0, i).some(q => hypot(o.p[0] - q.p[0], o.p[1] - q.p[1]) < 25)).sort((a, b) => a.p[1] - b.p[1] || a.p[0] - b.p[0]);
}

if (import.meta.url === 'file://' + process.argv[1]) {
  const L = merge(rows('turbines-registered'), rows('turbines-satellite'));
  const doc = { source: 'Korea Energy Agency, places of wind turbines (data.go.kr 15085304); Global Renewables Watch v1.0 (MIT)', note: 'x, z metres; size class; 1 stands in the sea. scripts/bake-wind-farms.mjs. Sizes estimated from capacity or year.', size: CLASS, at: L.flatMap(o => [round(o.p[0]), round(o.p[1]), o.c, o.sea]) };
  const text = JSON.stringify(doc) + '\n';
  if (process.argv.includes('--check')) { if (fs.readFileSync(OUT, 'utf8') !== text) { console.error('[STALE] node scripts/bake-wind-farms.mjs'); process.exit(1); } console.log('[OK] wind farms up to date'); }
  else fs.writeFileSync(OUT, text);
  const n = f => L.filter(f).length; console.log(`${L.length} turbines, ${n(o => o.p[1] > 43e4)} on Jeju, ${n(o => o.sea)} in the sea, ${n(o => o.seen)} seen by satellite, ${n(o => !o.farm)} only there; ${text.length} bytes`);
}
