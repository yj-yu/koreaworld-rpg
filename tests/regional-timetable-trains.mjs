// 지방 열차가 실제 시각표대로 오는지. 실제 선로와 승강장 타일을 railways.js가 게임처럼 만들고, 게임 시계를 실제 속도로 돌려 역 도착 시각을 잰다.
//   역 도착은 시각표(지연 포함)에서 LATE분 안, 정차는 시각표에 있는 역에만, 여객 열차는 시각표의 것만. 안내판은 승강장 위에 서고 지금 떠날 열차를 보인다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
const PUB = path.join(process.cwd(), 'public') + '/', LATE = 3.5, BUSY = 6; // BUSY: 한 번에 3편까지만 그려서, 붐비는 역에서는 앞 열차가 지날 때까지 기다린다(queue.js HOLD)
const ctx = new Proxy({ said: [] }, { get: (o, k) => (k === 'fillText' ? t => o.said.push(t) : k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; return true; } });
globalThis.window = globalThis; globalThis.document = { baseURI: new URL('../public/', import.meta.url).href, createElement: () => ({ getContext: () => ctx }) };
globalThis.fetch = async url => { const s = String(url).replace(document.baseURI, '').replace(/^\.?\//, ''), f = path.join(PUB, s); if (s.includes('://') || !fs.existsSync(f)) return { ok: false, status: 404 }; const b = fs.readFileSync(f); return { ok: true, status: 200, json: async () => JSON.parse(b), arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) }; };
let raf = true; globalThis.requestAnimationFrame = cb => (raf ? setTimeout(() => cb(performance.now()), 0) : 0); globalThis.cancelAnimationFrame = id => clearTimeout(id);
const { createRailways } = await import('../public/props-ext/railways.js');
const { hhmm } = await import('../public/props-ext/timetable/departures.js');
const { boardGeometry, textRows } = await import('../public/props-ext/timetable/departure-board.js');
const { BESIDE } = await import('../public/props-ext/timetable/platform-track.js');
const { crossCut } = await import('../public/props-ext/timetable/board-sites.js');
const I = JSON.parse(fs.readFileSync(PUB + 'data/regional-trains.json')), S = I.stations, sleep = ms => new Promise(r => setTimeout(r, ms));

async function station(name, hour, secs) {
  const [, x, z] = S.find(s => s[0] === name), scene = new THREE.Scene(); let h = hour;
  globalThis.__game = { env: { tod: 'noon' }, weekday: 3, clockH: () => h % 24 }; raf = true;
  const rw = createRailways({ THREE }, scene, () => 40); let last = '', same = 0;
  for (let k = 0; k < 1000 && same < 30; k++) { rw.update(x, z); await sleep(8); const s = (rw.trains?.runs || []).map(r => r.L.toFixed(1)).join(); same = s && s === last ? same + 1 : 0; last = s; }
  const T = rw.trains, TT = T.timetable; raf = false; await sleep(20); T.reset();
  const out = { name, arr: [], order: 0, other: 0, wrong: 0, gap: -9 }, seen = new WeakSet();
  T.onArrive = () => { const t = T.trains.find(t => t.dwell > 0 && t.plan[t.pi].dwell && !seen.has(t.plan[t.pi])); if (!t) return; const o = t.plan[t.pi]; seen.add(o); out.gap = Math.max(out.gap, o.q.gap); const call = TT.calls.get(t.order.train)?.get(o.q.station); if (!call) { out.wrong++; return; } out.arr.push({ err: TT.clock.min - call.arr - t.order.late, type: t.order.type, no: t.order.no, due: hhmm(call.arr) }); };
  const met = new WeakSet();
  for (let i = 0; i < secs * 10; i++) { h += .1 / 3600; T.tick(.1); if (i % 50 === 0) await sleep(0); for (const t of T.trains) if (!met.has(t)) { met.add(t); if (t.order) out.order++; else if (t.kind !== 'freight') out.other++; } }
  out.board = scene.getObjectByName('departure-boards'); out.rows = TT.departures(TT.station(x, z).i, 4); out.min = TT.min; out.list = TT.list.length; out.scene = scene; out.rw = rw; return out;
}
for (const [name, hour, secs, least, late] of [['순천', 8, 2700, 3, LATE], ['안동', 9, 1500, 1, LATE], ['동대구', 18, 1200, 3, BUSY]]) {
  const R = await station(name, hour, secs), worst = Math.max(...R.arr.map(a => Math.abs(a.err)));
  console.log(`[info] ${name} from ${hour}:00, ${secs / 60} min: ${R.order} timetable trains, ${R.arr.length} arrivals ${R.arr.map(a => `${a.type}${a.no} ${a.due} ${a.err.toFixed(1)}`).join(', ')}; board ${JSON.stringify(textRows(R.rows))}`);
  assert.ok(R.arr.length >= least, `${name}: ${R.arr.length} arrivals`); assert.ok(worst < late, `${name}: ${worst.toFixed(1)} min off the timetable`);
  assert.equal(R.other, 0, `${name}: no invented passenger train`); assert.equal(R.wrong, 0, `${name}: stops only where the timetable says`);
  // The board prints the scheduled time but orders by departure after delay.
  // A tie keeps the earlier schedule first, then the lower train index.
  assert.equal(R.rows.length, 4, `${name}: four upcoming departures`);
  for (const [i, r] of R.rows.entries()) {
    const previous = R.rows[i - 1], due = r.dep + r.late;
    assert.ok(due >= R.min, `${name}: train ${r.no} has already left`);
    if (previous) {
      const prior = previous.dep + previous.late;
      assert.ok(due > prior || (due === prior && (r.dep > previous.dep ||
        (r.dep === previous.dep && r.train > previous.train))), `${name}: departure order ${previous.no}, ${r.no}`);
    }
  }
  if (name === '순천') {
    assert.ok(R.gap <= BESIDE, `trains stop on the track beside a platform, not one over: ${R.gap.toFixed(1)} m`);
    assert.ok(R.board?.visible, 'a board on the platform'); assert.ok(ctx.said.includes('순천역'), 'the board names the station'); assert.ok(ctx.said.includes('순천') && ctx.said.includes('Suncheon') && ctx.said.some(t => t === '◀ 구례구' || t === '구례구 ▶'), 'the name board has the stations before and after'); R.board.geometry.computeBoundingBox(); const b = R.board.geometry.boundingBox;
    assert.ok(R.board.geometry.index.count / 3 <= 3 * 36 + 9 * 36, `${R.board.geometry.index.count / 3} triangles`); assert.ok(b.min.y > 40 && b.max.y < 46, `board height ${b.min.y.toFixed(1)} to ${b.max.y.toFixed(1)}`);
  }
  R.rw.dispose(); assert.equal(R.scene.getObjectByName('departure-boards'), undefined, 'the board goes with the railway');
}
// 안내판 앞뒤 면의 글은 뒤집히지 않는다: 왼쪽 위에서 오른쪽 위로 가는 방향이 보는 쪽의 오른쪽
{
  const g = boardGeometry([{ x: 0, y: 0, z: 0, ux: 1, uz: 0, w: 8 }]), P = i => new THREE.Vector3(...g.p.slice(3 * i, 3 * i + 3));
  for (const q of [0, 4]) { const right = P(q + 1).sub(P(q)), up = P(q + 3).sub(P(q)), n = right.clone().cross(up).normalize(); assert.ok(Math.abs(n.x) > .99 && Math.sign(n.x) === Math.sign(P(q).x), 'faces outwards'); assert.deepEqual(g.uv.slice(2 * q, 2 * q + 8), [0, .5, 1, .5, 1, 1, 0, 1]); }
}
assert.deepEqual(crossCut([-500, -30, 500, -30, 500, 50, -500, 50], 0, 0, 1, 0, 9), [-3, 5]);
console.log('[PASS] regional timetable trains: real trains arrive on time at Suncheon, Andong and Dongdaegu, stop where they should, and the platform board shows the next departures');
process.exit(0);
