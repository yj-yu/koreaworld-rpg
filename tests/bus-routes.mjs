// 버스 노선 원본(data/bus/routes)과 구운 타일(public/bus) 검사. 지역 id를 주면 그 지역만 본다. 적는 법: data/bus/README.md
// Checks the bus route sources and baked tiles, one region or all.
// Run: node tests/bus-routes.mjs [region ...]
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { korea, xz } from '../scripts/lib/korea-cells.mjs';
import { REGIONS, regionOf } from '../public/traffic-ext/bases.js';
import { EST, KINDS, TILE, dayOf, departures, joinTiles } from '../public/traffic-ext/bus-net.js';
import { bakeRegion } from '../scripts/bake-bus.mjs';

const SRC = 'data/bus/routes', OUT = 'public/bus', NAMES = ['seoul', ...REGIONS.map(r => r.id)], ids = process.argv.slice(2);
for (const id of [...ids, ...fs.readdirSync(SRC)]) assert.ok(NAMES.includes(id), `지역 이름: ${NAMES.join(', ')} (받은 값 ${id})`);
const read = f => JSON.parse(fs.readFileSync(f, 'utf8')), T = /^([01]\d|2[0-9]):[0-5]\d$/, min = t => +t.slice(0, 2) * 60 + +t.slice(3), wrong = [], total = [];

assert.deepEqual(departures([360, 1320, 3]), [360, 840, 1320]); assert.deepEqual(departures([360, 360, 1]), [360]); assert.deepEqual(departures([360, 400, 0]), []); assert.deepEqual(departures(0), []);
assert.deepEqual(departures([1, 2, 3, 4]), [1, 2, 3, 4]); assert.equal(dayOf({ wd: 'w', sat: 0, sun: 0 }, 0), 'w'); assert.equal(dayOf({ wd: 'w', sat: 's', sun: 0 }, 0), 's');

// 이보다 먼 두 정류장이 이어지면 순서나 자리가 틀렸을 것이다(m). 고속도로를 타는 노선은 멀다
const GAP = { city: 12e3, village: 6e3, rural: 20e3, night: 12e3, loop: 12e3, express: 45e3, metro: 60e3, airport: 90e3 };
for (const region of NAMES) {
  if (ids.length && !ids.includes(region)) continue;
  const dir = path.join(SRC, region); if (!fs.existsSync(dir)) { if (ids.length) wrong.push(`${dir}: 아직 없다`); continue; }
  let nr = 0, ns = 0, est = 0;
  for (const f of fs.readdirSync(dir).sort()) {
    const file = path.join(dir, f), j = read(file), say = (r, w) => wrong.push(`${file} ${r?.no ?? ''} ${r?.id ?? ''}: ${w}`);
    assert.ok(/^[a-z0-9-]+\.json$/.test(f), `${file}: 파일 이름은 영어 소문자`);
    if (typeof j.city !== 'string') say(null, 'city가 없다');
    const [sido = '', town = ''] = (j.city || '').split(' ');
    if ((regionOf(sido, town)?.id ?? 'seoul') !== region) say(null, `${j.city}는 ${regionOf(sido, town)?.id ?? 'seoul'} 지역이다`);
    if (!j.sources?.length || !j.sources.every(s => s.name && s.license && s.for)) say(null, 'sources에 name, license, for가 있어야 한다');
    const S = j.stops.map((s, i) => {
      const [id, name, la, lo] = s;
      if (!id || typeof name !== 'string' || !name) say(null, `정류장 ${i} 번호나 이름`);
      if (!(la > 33 && la < 38.7 && lo > 124 && lo < 132) || !korea(lo, la - .12)) say(null, `정류장 ${name} 자리 ${la}, ${lo}`);
      return xz(lo, la);
    });
    const seen = new Set(), used = new Set();
    for (const r of j.routes) {
      nr++; if (r.est?.length) est++;
      if (!r.id || seen.has(r.id)) say(r, 'id가 없거나 겹친다'); seen.add(r.id);
      if (!r.no || !r.from || !r.to) say(r, 'no, from, to');
      if (!KINDS.includes(r.kind)) say(r, `kind는 ${KINDS.join(', ')}`);
      if (r.est && !r.est.every(k => k in EST)) say(r, `est는 ${Object.keys(EST).join(', ')}`);
      if (!(r.stops?.length >= 2) || !r.stops.every(i => S[i])) { say(r, '정류장이 둘보다 적거나 번호가 틀렸다'); continue; }
      if (r.turn && !(r.turn > 0 && r.turn < r.stops.length)) say(r, 'turn');
      r.stops.forEach((i, k) => {
        used.add(i); if (!k) return;
        const a = r.stops[k - 1], d = Math.hypot(S[a][0] - S[i][0], S[a][1] - S[i][1]);
        if (a === i) say(r, `같은 정류장이 잇달아 나온다: ${j.stops[i][1]}`);
        if (d > GAP[r.kind]) say(r, `${j.stops[a][1]} 다음 ${j.stops[i][1]}까지 ${(d / 1000).toFixed(0)} km`);
      });
      if (!r.wd && !r.sat && !r.sun) say(r, '운행 시간(wd, sat, sun)이 없다');
      for (const k of ['wd', 'sat', 'sun']) { const d = r[k]; if (!d) continue;
        const list = typeof d[2] !== 'number';
        if (!d.slice(0, list ? d.length : 2).every(t => T.test(t))) { say(r, `${k} 시각은 "06:05", 자정 뒤 막차는 "24:20"`); continue; }
        if (list ? d.some((t, i) => i && min(t) < min(d[i - 1])) : d.length !== 3 || !Number.isInteger(d[2]) || d[2] < 0 || d[2] > 600 || min(d[1]) < min(d[0])) say(r, `${k} ${JSON.stringify(d)}`);
      }
    }
    const spare = j.stops.length - used.size; if (spare) say(null, `어느 노선도 쓰지 않는 정류장 ${spare}`);
    ns += j.stops.length;
  }
  // 구운 파일이 원본과 같고, 타일을 이으면 노선이 원래 차례로 돌아온다
  const want = bakeRegion(region), have = path.join(OUT, region);
  const stale = [...want].filter(([f, s]) => !fs.existsSync(path.join(have, f)) || fs.readFileSync(path.join(have, f), 'utf8') !== s).length + (fs.existsSync(have) ? fs.readdirSync(have).filter(f => !want.has(f)).length : 0);
  if (stale) wrong.push(`${have}: 원본과 다른 파일 ${stale}. node scripts/bake-bus.mjs ${region}`);
  const J = joinTiles([...want].filter(([f]) => f.startsWith('t_')).map(([, s]) => JSON.parse(s)));
  if (J.size !== nr) wrong.push(`${region}: 노선 ${nr}, 구운 노선 ${J.size}`);
  for (const r of J.values()) if (r.stops.some((s, i) => s.i !== i || i && s.d < r.stops[i - 1].d - 20)) { wrong.push(`${region} ${r.id}: 이은 차례가 다르다`); break; }
  for (const [f, s] of want) if (s.length > 400e3) wrong.push(`${f}: ${(s.length / 1e3).toFixed(0)} KB, 400 KB보다 크다(${TILE / 1000} km 타일)`);
  total.push(`${region} 노선 ${nr}(추정이 섞인 것 ${est}), 정류장 ${ns}`);
}
if (wrong.length) { console.error(wrong.slice(0, 60).join('\n')); console.error(`FAIL ${wrong.length}`); process.exit(1); }
console.log('bus routes ok: ' + total.join('; '));
