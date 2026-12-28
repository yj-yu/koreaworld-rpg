// 공항 청사 둘레에서 게임이 이미 가진 버스를 읽는다: 시내, 농어촌버스(data/bus/routes)와 고속, 시외, 공항버스(data/bus/coach).
// 청사 앞 정류장으로 보는 거리: 청사 가운데(public/airports/sites.js)에서 reach(청사 너비) m 안. 너비의 절반에 길 건너편까지 150 m를 더하고, 작은 청사도 250 m는 본다.
// What the game already runs at each airport terminal: the stops within reach of the terminal centre and the routes calling there.
import fs from 'node:fs';
import path from 'node:path';
import { DIR } from '../bus/lib.mjs';
import { PASS } from '../lib/bus-place.mjs';
import { sites } from '../../public/airports/sites.js';
import { AIRPORTS } from './source.mjs';

export const reach = frontage => Math.max(250, frontage / 2 + 150);
export const metres = (a, b) => Math.hypot((a.lat - b.lat) * 110950, (a.lon - b.lon) * 88240);
/** 지방 공항 [{ code, ko, lat, lon, reach }] */
export const terminals = () => AIRPORTS.map(code => { const [, ko, , , lat, lon, frontage] = sites.find(s => s[0] === code); return { code, ko, lat, lon, reach: reach(frontage) }; });

const json = f => JSON.parse(fs.readFileSync(f, 'utf8'));
/** 시군 노선 파일 가운데 공항 둘레에 정류장이 있는 것만: Map(공항 → [{ id(타일의 노선 id), no, same(그 시군에서 번호가 같은 노선 수), kind, est, from, wd, sat, sun, names, calls, last }])
 *  names: 차례대로의 정류장 이름, calls: 청사 앞 정류장에 서는 차례들(타일의 차례: 서지 않고 지나는 점은 세지 않는다), last: 마지막 차례 */
export function localRoutes(T = terminals(), root = path.join(DIR, 'routes')) {
  const out = new Map(T.map(t => [t.code, []]));
  for (const region of fs.readdirSync(root).sort()) for (const f of fs.readdirSync(path.join(root, region)).filter(f => f.endsWith('.json')).sort()) {
    const j = json(path.join(root, region, f));
    for (const t of T) {
      const near = new Set(); j.stops.forEach((s, i) => { if (metres(t, { lat: s[2], lon: s[3] }) <= t.reach) near.add(i); });
      if (!near.size) continue;
      const same = new Map(); for (const r of j.routes) same.set(String(r.no ?? ''), (same.get(String(r.no ?? '')) || 0) + 1);
      for (const r of j.routes) {
        if (!r.stops.some(i => near.has(i))) continue;
        const kept = r.stops.filter(i => !PASS.test(j.stops[i][1]));
        if (kept.length < 2) continue; // bake-bus.mjs가 싣지 않는 노선
        out.get(t.code).push({
          id: f.slice(0, -5) + ':' + r.id, no: String(r.no ?? ''), same: same.get(String(r.no ?? '')), kind: r.kind, est: r.est || [], from: j.stops[kept[0]][1], wd: r.wd, sat: r.sat, sun: r.sun,
          names: kept.map(i => j.stops[i][1]), calls: kept.flatMap((i, n) => (near.has(i) ? [n] : [])), last: kept.length - 1,
        });
      }
    }
  }
  return out;
}

/** 고속, 시외, 공항버스: Map(공항 → [{ kind, id, est, wd, one, stops: [{ full, short }], at: 공항 정류장의 차례 }]) */
export function coachRoutes(T = terminals()) {
  const out = new Map(T.map(t => [t.code, []]));
  for (const kind of ['highway', 'intercity', 'airport']) {
    const j = json(path.join(DIR, 'coach', kind + '.json'));
    for (const t of T) {
      const near = new Set(); j.stops.forEach((s, i) => { if (metres(t, { lat: s[2], lon: s[3] }) <= t.reach) near.add(i); });
      for (const r of j.routes) {
        const at = r.stops.findIndex(i => near.has(i)); if (at < 0) continue;
        out.get(t.code).push({ kind, id: r.id, est: r.est || [], wd: r.wd, one: !!r.one, at, stops: r.stops.map(i => ({ full: j.stops[i][0].replace(/^T:/, ''), short: j.stops[i][1] })) });
      }
    }
  }
  return out;
}
