// Bake two public CSVs without credentials. See docs/TRANSIT.md for URLs and column definitions.
// node scripts/import-seoul-rail.mjs timetable.csv ridership.csv 2025-12 [out.json]
import fs from 'node:fs';
import { encTimes, stnKey, quantiles } from '../public/journey/seoul-transit-core.js';
import { localPlan } from '../public/journey/capital-transit.js';

const [schedule, flow, ym, out = 'public/data/seoul-subway-real.json'] = process.argv.slice(2);
if (!schedule || !flow || !/^\d{4}-(0[1-9]|1[012])$/.test(ym))
  throw Error('Expected timetable.csv ridership.csv YYYY-MM [out.json]');
// Keep the original timetable coverage but use the walkable station IDs,
// including Cheolsan and Gwangmyeongsageori between Seoul stops on Line 7.
const network = localPlan(JSON.parse(fs.readFileSync('public/data/subway-stations.json', 'utf8')));
const ids = new Map(), st = {}, edges = new Set();
for (const s of network.stations) {
  for (const l of s.lines) ids.set(l + '|' + stnKey(s.name), s.id);
}
for (const [l, pairs] of Object.entries(network.links)) {
  for (const [a, b] of pairs) {
    edges.add([l, a, b].join());
    if (!network.oneWay?.[l]?.some(([x, y]) => x === a && y === b)) edges.add([l, b, a].join());
  }
}
const key = (l, s) => {
  const k = l + '|' + stnKey(s);
  return k === '4|총신대입구' ? '4|이수' : k;
};
// The two releases use single-line fields, with or without double quotes.
function* rows(file, encoding, header, count) {
  const text = new TextDecoder(encoding, { fatal: true }).decode(fs.readFileSync(file));
  const lines = text.trimEnd().split(/\r?\n/);
  if (!lines[0].replaceAll('"', '').startsWith(header)) throw Error('Unexpected CSV header: ' + lines[0]);
  for (let i = 1; i < lines.length; i++) {
    const fields = lines[i].replaceAll('"', '').split(',');
    if (fields.length !== count) throw Error('Unexpected column count at row ' + (i + 1));
    yield fields;
  }
}
const totals = new Map(), days = new Set();
for (const [, date, line, , name, kind, ...hour] of rows(flow, 'euc-kr', '연번,수송일자,호선,역번호,역명,승하차구분,06시이전', 26)) {
  if (!date.startsWith(ym + '-')) continue;
  const k = key(line.replace('호선', ''), name);
  if (!ids.has(k)) continue;
  const col = { 승차: 'on', 하차: 'off' }[kind];
  if (!col || hour.some(n => !/^\d+$/.test(n))) throw Error('Bad flow ' + k);
  const slots = totals.get(k) ?? { on: Array(24).fill(0), off: Array(24).fill(0) };
  // Source groups pre-06 and post-24 counts. Preserve totals in 05 and 00 buckets.
  hour.forEach((v, i) => { slots[col][(i + 5) % 24] += Number(v); });
  totals.set(k, slots);
  days.add(date);
}
const [year, month] = ym.split('-').map(Number);
if (days.size !== new Date(Date.UTC(year, month, 0)).getUTCDate()) throw Error('Incomplete ridership month');
const levels = [];
for (const [k, slots] of totals) {
  const avg = v => Math.round(v / days.size);
  const { on, off } = st[k] = { on: slots.on.map(avg), off: slots.off.map(avg) };
  for (let h = 5; h < 24; h++) levels.push(on[h] + off[h]);
}

// Five second ticks from service-day midnight. 00:xx after the last evening is 24:xx.
function tick(hms) {
  const [h, m, s] = hms.split(':').map(Number);
  if (!(h >= 0 && h < 27 && m >= 0 && m < 60 && s >= 0 && s < 60)) throw Error('Bad time ' + hms);
  return Math.round((((h < 3 ? h + 24 : h) * 60 + m) * 60 + s) / 5);
}
const trains = new Map(), groups = new Map();
for (const [, l, , name, tag, , express, no, at, dt, start, end] of rows(schedule, 'utf-8', 'ROWNUM,LINE,SI_ID,STATION_NM,WEEKTAG', 12)) {
  const day = { DAY: 1, SAT: 2, END: 3 }[tag];
  // Ignore rows without a service day and express services that skip local stations.
  if (!day || express !== '0' || !(dt || at)) continue;
  const k = key(l, name), id = ids.get(k);
  const train = [l, day, no, start, end].join('|');
  const trip = trains.get(train) ?? { l, day, stops: [] };
  trip.stops.push({ id, k, t: tick(dt || at), terminal: !dt });
  trains.set(train, trip);
}
function add(l, day, part) {
  if (part.length < 2) return;
  const path = part.map(p => p.id), k = [l, day, ...path].join('|');
  const g = groups.get(k) ?? [l, day, path, []];
  for (const p of part) (st[p.k] ??= {}).id = p.id;
  g[3].push(part.map(p => p.t));
  groups.set(k, g);
}
// Preserve the train number while joining stops. Split instead of inventing a link
// across a missing station, an unsupported branch, or a gap in the source.
for (const { l, day, stops } of trains.values()) {
  let part = [];
  for (const s of stops.sort((a, b) => a.t - b.t)) {
    const p = part.at(-1);
    if (p && (p.terminal || s.t <= p.t || s.t - p.t > 180 || !edges.has([l, p.id, s.id].join()))) {
      add(l, day, part);
      part = [];
    }
    if (s.id) part.push(s);
  }
  add(l, day, part);
}
const runs = [];
for (const [l, day, path, trips] of groups.values()) {
  // A pattern must stay in time order at every stop for a binary search at any station.
  const buckets = [];
  for (const trip of trips.sort((a, b) => a[0] - b[0])) {
    const q = buckets.find(b => b.at(-1).every((t, i) => t <= trip[i]));
    if (q) q.push(trip);
    else buckets.push([trip]);
  }
  for (const b of buckets) runs.push([l, day, path, b.map(encTimes)]);
}
if (runs.length < 27 || !totals.size) throw Error('Empty rail data');
const data = {
  src: '서울교통공사, 서울 열린데이터광장 OA-22522 (2025-09-30), OA-12921 (2025-12-31). 이용허락범위 제한 없음',
  ym: ym.replace('-', ''), q: quantiles(levels), st, runs,
};
fs.writeFileSync(out, JSON.stringify(data) + '\n');
console.log('Seoul rail:', totals.size, 'flow profiles,', runs.length, 'patterns,', runs.reduce((n, r) => n + r[3].length, 0), 'local train runs');
