// 심야버스와 새벽버스는 기본인 촘촘한 배차에서도 실제 운행 시간에만 다닌다 (public/traffic-ext/bus-service.js dark, leaves)
// Night and dawn buses keep their real hours in the default dense mode as well: none at noon or at 8 pm
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { countOf, joinTiles } from '../public/traffic-ext/bus-net.js';
import { createBusService, dark } from '../public/traffic-ext/bus-service.js';

const PUB = path.resolve(import.meta.dirname, '../public');
// 1. 구운 자료: 이름이나 종류가 심야, 새벽인 노선은 모두 낮에 떠나는 차가 없다
let night = 0;
for (const region of fs.readdirSync(path.join(PUB, 'bus')).filter(f => f !== 'coach')) {
  const dir = path.join(PUB, 'bus', region), seen = new Set();
  for (const f of fs.readdirSync(dir).filter(f => f.startsWith('t_'))) for (const r of joinTiles([JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'))]).values()) {
    if (seen.has(r.id) || !(r.kind === 'night' || /심야|새벽|^N\d/.test(r.no))) continue;
    seen.add(r.id);
    if (![r.wd, r.sat, r.sun].some(d => countOf(d))) continue;
    night++;
    assert.ok(dark(r), `${r.id} ${r.no}: departs by day (${JSON.stringify([r.wd, r.sat, r.sun])})`);
  }
}
assert.ok(night > 60, `night and dawn routes found (${night})`);
assert.ok(dark({ wd: [300, 1380, 2] }), 'one bus at 05:00 and one at 23:00');
assert.ok(!dark({ wd: [330, 1290, 90] }) && !dark({ wd: [1440, 1440, 0] }), 'day lines and lines that never run');
console.log(`[PASS] 1. ${night} night and dawn routes, none departs by day`);

// 2. 진부터미널 둘레의 실제 정류장에 네 노선: 낮 버스, 심야버스(23:30 ~ 27:10), 새벽버스(03:30 한 번), 05:00과 23:00에 떠나는 예약버스
// The four lines share the real stops of one Pyeongchang route on a small ring of roads
const HOURS = { day: [270, 1350, 100], night: [1410, 1630, 24], dawn: [210, 210, 1], two: [300, 1380, 2] };
const get = async url => {
  if (url === 'bus/gangwon/index.json') return ['17_-1', '17_-2'];
  if (!url.startsWith('bus/gangwon/t_')) return null;
  const t = JSON.parse(fs.readFileSync(path.join(PUB, url), 'utf8')), row = t.r.find(r => r[0] === 'pyeongchang:42601014');
  t.r = row ? Object.entries(HOURS).map(([id, wd]) => { const r = [...row]; r[0] = id; r[1] = id + ' 1'; r[7] = wd; r[8] = r[9] = 0; return r; }) : [];
  return t;
};
const points = [[139413.9, -7758.4], [139513.9, -7758.4], [140781.3, -8505], [140881.3, -8505]], nodes = points.map(([x, z], i) => [x, 0, z, [i]]);
const edges = points.map(([x, z], id) => {
  const v = (id + 1) % points.length, [x1, z1] = points[v], L = Math.hypot(x1 - x, z1 - z), dx = (x1 - x) / L, dz = (z1 - z) / L;
  return { id, u: id, v, L, c: 1, w: 8, pts: [x, z, x1, z1], cumLen: [0, L], mx: (x + x1) / 2, mz: (z + z1) / 2, dx0: dx, dx1: dx, dz0: dz, dz1: dz };
});
const edgeBuckets = new Map(edges.map(e => [Math.floor(e.mx / 250) * 100003 + Math.floor(e.mz / 250), [e.id]])), x = 140000, z = -8100, stop = edges[0];
const service = createBusService({ origin: { lat: 37.5665, lon: 126.978, kx: 88237, kz: 110950 }, get });
for (let i = 0; i < 2; i++) { service.load(x, z); await new Promise(r => setImmediate(r)); }
service.plan({ edges, nodes, edgeBuckets }, 0, edges.length, x, z, 2000);
assert.equal(service.passes.length, 4);
const at = (h, fleet = []) => {
  service.tick({ x, z, hour: h, dt: 1, fleet, days: [1, 2, 3], want: stop, spare: () => true });
  const soon = service.due(stop, [], 60).filter(d => d.min < 8), ids = L => [...new Set(L)].sort().join();
  return [ids(soon.map(d => d.pass.id)), ids(service.waiting.map(c => service.passes[c.k].id)), soon.length];
};
for (const h of [6, 9, 12.6, 15, 20, 21.5]) assert.deepEqual(at(h).slice(0, 2), ['day', 'day'], `${h}: only the day line, on the board and on the road`);
assert.ok(at(12.6)[2] >= 7, 'the day line still comes about once a minute, night lines at rest take no share of the stop');
for (const h of [0, 1.5, 2.9]) { const [due, road, n] = at(h); assert.deepEqual([due, road], ['day,night', 'day,night'], `${h}: the night line runs`); assert.ok(n >= 6); }
const only = (h, id) => at(h)[0].includes(id);
assert.ok(only(3.45, 'dawn') && !only(3.7, 'dawn') && !only(2.5, 'dawn'), 'the dawn bus leaves at 03:30 only');
assert.ok(only(4.95, 'two') && only(22.95, 'two') && !only(14, 'two'), 'two departures, nothing between them');
assert.ok(!only(23.2, 'night') && only(23.45, 'night'), 'the first night bus leaves at 23:30');
at(12); service.skip(0); assert.ok(!service.due(stop, [], 60).some(d => d.pass.id !== 'day'), 'the board at noon does not offer to skip ahead to a night bus');
// 시각을 한밤에서 낮으로 건너뛰면 길에 남은 심야버스를 안 보일 때 거둔다. 타고 있는 버스는 그대로 간다
at(1);
const run = () => { const c = service.waiting.find(c => service.passes[c.k].id === 'night'), a = { spawnN: 0, active: true, motion: [0, 0, 0], kind: 'bus' }, p = service.start(a, true); a.spawnN = 1; a.edge = p.e; a.motion[0] = p.s; return service.passes[a.krt].id === 'night' ? a : c && run(); };
const bus = run(); assert.ok(bus, 'a night bus is out at 01:00');
at(1.001, [bus]); assert.ok(!bus.respawn, 'it keeps running at night');
at(12, [bus]); assert.equal(bus.respawn, 1, 'and is taken off the road by day');
// 실제 시간표를 켠 때의 출발은 그대로다
service.tick({ x, z, hour: 12, dt: 1, fleet: [], days: [1, 2, 3], real: true });
assert.ok(service.due(stop).every(d => d.pass.id === 'day'));
console.log('[PASS] 2. night and dawn lines run only in their hours, day lines about once a minute');
process.exit(0);
