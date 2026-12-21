// 행사 가까운 도시철도 출입구: news.js 소식의 행사 인파(crowd)만큼 드나드는 사람이 늘어남(도시 전체 배율 e.city는 빼고, METRO_EV 캡).
// Run: node tests/metro-events.mjs
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const W = fileURLToPath(new URL('..', import.meta.url));
const { createMetroFlow, metroEvent, METRO_EV } = await import('../public/npc/regional-crowd.js');

// 1) metroEvent: 소식 없으면 1, 배율 그대로, 캡, 1 아래(도시 배율이 줄여도)는 1
{
  const m = { mx: 10, mz: 20 }, seen = [];
  const N = v => ({ crowd: (x, z, ev) => { seen.push([x, z, ev]); return v; } });
  assert.equal(metroEvent(m, undefined), 1); assert.equal(metroEvent(m, {}), 1);
  assert.equal(metroEvent(m, N(2.6)), 2.6); assert.equal(metroEvent(m, N(9)), METRO_EV); assert.equal(metroEvent(m, N(.6)), 1); assert.equal(metroEvent(m, N(NaN)), 1);
  assert.deepEqual(seen[0], [10, 20, 1], 'asks for event crowds only at the mouth');
}
// 2) 흐름: 행사 배율 2.5면 2분 동안 올라오고 내려가는 사람이 늘어남
function run(v) {
  const prev = globalThis.__game; globalThis.__game = v ? { news: { crowd: () => v } } : {};
  const crowd = []; for (let i = 0; i < 200; i++) crowd.push({ x: -300 - i, z: 40, y: 0, yaw: 0, pts: [0, 0, 1, 0], vi: 0, d: 1, wt: 0, ab: 0, st: 0 });
  const mx = [{ x: 0, z: 5, yaw: 0, mx: 2.6, mz: 0, y: 0 }], ctx = { unseen: () => true, px: 0, pz: 0, h: 20, wkEnd: true };
  const F = createMetroFlow(); for (let t = 0; t < 300; t += .5) { F.frame(.5, t, mx, crowd, ctx); for (const a of crowd) if (a.st?.h) a.ab = 1; }
  globalThis.__game = prev; return F.stats.up;
}
const base = run(0), ev = run(2.5);
assert.ok(ev > base * 2, `event night: ${ev} up vs ${base}`);
// 3) news.js crowd(x, z, ev)가 e.city를 빼는지
const src = fs.readFileSync(W + 'public/news/news.js', 'utf8');
assert.match(src, /const crowd = \(x, z, ev\) =>/); assert.match(src, /if \(e\.city && !ev && /);
console.log(`metro events OK: up ${base} -> ${ev} in 5 min at an event`);
// 4) 버스 정류장 줄: 행사 배율이면 더 길게(WAIT_MAX까지)
{ const { waitTarget, WAIT_MAX, evCrowd } = await import('../public/npc/regional-crowd.js');
  let a = 0, b = 0; for (let hk = 0; hk < 200; hk++) { a += waitTarget(21, hk * 7919, true); b += waitTarget(21, hk * 7919, true, 2.5); assert.ok(waitTarget(21, hk * 7919, true, 9) <= WAIT_MAX); }
  assert.ok(b > a * 1.5, `shelter lines at an event ${b} vs ${a}`); assert.equal(evCrowd(0, 0, { crowd: () => 2 }), 2);
  assert.match(fs.readFileSync(W + 'public/npc/regional-crowd.js', 'utf8'), /waitTarget\(h, q\.hk, !!ctx\.we, evCrowd\(q\.x, q\.z\)[,)]/); console.log('shelter lines OK', a, b); }
// 5) 택시: 행사 가까이 택시 몫과 승강장 손님(taxi-demand.js), 걷는 사람 무게 w는 그대로
{ const { createTaxiDemand, eventW, EVENT_TAXI, EVENT_RANK } = await import('../public/traffic-ext/taxi-demand.js');
  const TD = createTaxiDemand((la, lo) => [lo * 1e3, -la * 1e3]);
  const prev = globalThis.__game; globalThis.__game = {};
  const a = TD.at(0, 0, 15); globalThis.__game = { news: { crowd: () => 2.5 } }; const b = TD.at(0, 0, 15); globalThis.__game = prev;
  assert.equal(a.taxi, 0); assert.equal(b.taxi, EVENT_TAXI); assert.equal(b.rank, EVENT_RANK); assert.equal(b.w, a.w); assert.equal(b.why, 'event');
  assert.equal(eventW(0, 0, { crowd: () => 1.75 }), .5); assert.equal(eventW(0, 0, { crowd: () => .7 }), 0); console.log('event taxis OK'); }
// 6) 가게 안 손님: 행사 가까이 치킨, 호프 붐빔(crowd.event, eventMul), city-interact가 들어간 자리 소식 배율로 곱함
{ const { eventMul } = await import('../public/lib/shop-hours.js'), J = JSON.parse(fs.readFileSync(W + 'public/data/city-interact.json', 'utf8'));
  assert.equal(eventMul('chicken', J.crowd, 2.6), 1.6); assert.equal(eventMul('chicken', J.crowd, 1.4), 1.2); assert.equal(eventMul('bank', J.crowd, 3), 1); assert.equal(eventMul('pub', J.crowd, undefined), 1); assert.equal(eventMul('pub', J.crowd, .8), 1);
  assert.match(fs.readFileSync(W + 'public/interact/city-interact.js', 'utf8'), /\* eventMul\(J\.crowd\?\.event\?\.\[c\.sk\] \? c\.sk : kind, J\.crowd, \(window\.__game \|\| g\)\.news\?\.crowd\?\.\(ent\.x, ent\.z, 1\)\)/);
  for (const k of Object.keys(J.crowd.event)) if (k !== 'note') assert.ok(J.rooms[k] || Object.values(J.rooms).includes(k), 'enterable kind ' + k); console.log('event shops OK'); }
// 7) 경제 앱 가게 붐빔(economy.js busy): 행사 가까이 음식, 소매가 더 붐빔(그 가게 자리의 소식 배율)
{ const src = fs.readFileSync(W + 'public/economy/economy.js', 'utf8');
  const EB = Function(src.match(/export const EVENT_BUSY = [^\n]+/)[0].replace('export ', '') + '\n' + src.match(/export const eventBusy = [^\n]+/)[0].replace('export ', '') + '\nreturn eventBusy;')();
  assert.equal(EB('FOOD', 2.6), 1.8); assert.equal(EB('HEALTH', 2.6), 1); assert.equal(EB('FOOD', undefined), 1); assert.equal(EB('FOOD', .8), 1);
  assert.match(src, /busy\(id, g, c\.x, c\.z\)/); assert.match(src, /eventBusy\(id, G\.news\?\.crowd\?\.\(px, pz, 1\)\)/); console.log('event busy OK'); }
