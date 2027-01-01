// 긴급차를 빼앗긴 대원들 (번들 밖 모듈, dispatch.js가 받는다). 운전자만 끌려 나오고 함께 탄 대원이 차와 같이 사라지면 이상하다.
//   옆자리와 뒷자리 대원은 오른쪽 문으로 내려 길가로 물러나 무전을 하고, 경찰은 차를 뒤쫓다 멈춘다.
//   이미 내려 일하던 대원은 그 자리에 남고, 끌려 나온 운전자도 조금 뒤 이들 곁에 선다. 안 보일 때 치운다.
// Used by carjack/carjack.js through globalThis.__koopStranded:
//   inside(ag)      how many of the crew sit in it now, null: not such a vehicle
//   board(j)        the theft j begins: gets ready those who will climb out (j.ph: pull, enter, close)
//   steal(j)        the vehicle changes hands: those at work outside stay where they are
//   join(n, j)      the driver, already on foot, comes along with the body they have. false: no such crew
import { createCrew } from './emergency-crew.js';
import { citizenWear, POLICE_TOP, SWAT_TOP } from '../npc/citizen-double.js';
import { wearOf } from '../carjack/driver-wear.js';

const { sin, cos, atan2, hypot } = Math;
/** 타고 있는 사람 수(운전자까지). 구급차와 소방차는 현장에서 내리는 수와 같게 두었다(실제 구급차는 보통 3명, 단순화) */
const ABOARD = { police: 2, ambulance: 2, firetruck: 4, swat: 4 };
/** 내리는 문의 앞뒤 자리(차 길이의 몫) */
const DOOR = { police: [.04], ambulance: [.14], firetruck: [.36, .25, .25], swat: [.06, -.12, -.3] };
const GIVE_UP = 8, CHASE = 8, STAY = 150, MOST = 3; // 빼앗기를 그만둔 것으로 치는 시간, 뒤쫓는 시간, 남아 있는 시간(초), 함께 두는 무리 수
const copOf = kind => kind === 'police' || kind === 'swat';

export function createService(c) {
  const crew = createCrew(c, { blows: m => m.mortal === 'officer' ? 'officer' : 'citizen' }), groups = []; let serial = 0;
  const outside = ag => ag.ofc?.length || ag.em?.out?.().length || 0;
  const inside = ag => (Object.hasOwn(ABOARD, ag.kind) ? Math.max(0, ABOARD[ag.kind] - outside(ag)) : null);
  const of = j => groups.find(q => q.j === j);
  function group(j) {
    let q = of(j); if (q) return q;
    while (groups.length >= MOST) drop(groups[0]);
    q = { j, kind: j.ag.kind, cop: copOf(j.ag.kind), x: j.cx, y: j.cy, z: j.cz, t: 0, gone: 0, list: [] }; groups.push(q); return q;
  }
  function drop(q) { for (const p of q.list) p.m.remove(); groups.splice(groups.indexOf(q), 1); }
  function member(q, m, state) { m.mortal = q.cop ? 'officer' : 'driver'; const p = { m, state, i: q.list.length, t: 0 }; q.list.push(p); return p; }

  // 문 앞의 빈자리: 오른쪽, 막혔으면 왼쪽 뒤, 차 뒤
  function doorway(q, k) {
    const { j } = q, a = 2 * j.hl * DOOR[q.kind][k % DOOR[q.kind].length], w = j.hw + .5, at = (u, v) => [j.cx + j.fx * u + j.fz * v, j.cz + j.fz * u - j.fx * v], free = crew.env.test(j.cy, .28, []);
    return [at(a, -w), at(a - .9, -w), at(-j.hl * .7, w), at(-j.hl - .6, 0)].find(p => !free(...p)) || at(a, -w);
  }
  function board(j) {
    const n = inside(j.ag); if (!(n > 1)) return;
    const q = group(j), dress = copOf(q.kind) ? (look, id) => citizenWear(id, q.kind === 'swat' ? SWAT_TOP : POLICE_TOP)(look) : wearOf(j.ag);
    for (let k = 0; k < n - 1; k++) {
      const [x, z] = doorway(q, k), m = crew.add({ id: `stranded-${q.kind}-${j.ag.slot}-${k}-${++serial % 97}`, dress, x, z, y: j.cy, yaw: atan2(-j.fz, j.fx) });
      m.o.visible = false; member(q, m, 'in').wait = .25 + k * .6;
    }
  }
  function steal(j) {
    const run = j.ag.em, L = run?.out?.() || []; if (!L.length || !Object.hasOwn(ABOARD, j.ag.kind)) return;
    const q = group(j);
    for (const old of [...L]) if (old.ready && old.n?.d && !old.down && !old.ca && !old.away) member(q, crew.adopt(run.give(old)), 'back');
  }
  function join(n, j) {
    if (!Object.hasOwn(ABOARD, j.ag.kind) || !n.d) return false;
    member(group(j), crew.adopt(n), 'back'); return true;
  }

  // 모이는 자리: 차가 있던 곳의 오른쪽 길가. 보도가 가까우면 보도 위
  function spot(q) {
    if (q.at) return q.at;
    const { j } = q, C = globalThis.__game?.streamer?.collider, shut = crew.env.test(q.y, .4, []); let best = null;
    for (let v = 3; v <= 13; v += 1) for (const u of [0, -3, 3]) {
      const x = q.x + j.fx * u - j.fz * (j.hw + v), z = q.z + j.fz * u + j.fx * (j.hw + v); if (shut(x, z)) continue;
      const s = v + Math.abs(u) * .3 + (C?.kindAt?.(x, z) === 2 ? 0 : 12); if (!best || s < best[2]) best = [x, z, s];
    }
    return q.at = best || [q.x - j.fz * (j.hw + 3), q.z + j.fx * (j.hw + 3)];
  }
  const thief = () => { const st = c.st, p = st?.mode === 'drive' && st.car?.pos ? st.car.pos : st?.pos; return p || { x: 0, z: 0 }; };

  function step(q, dt) {
    q.t += dt; const { j } = q, me = thief(), pulled = /pull|enter|close/.test(j.ph), far = hypot(me.x - q.x, me.z - q.z);
    if (!q.out && !pulled) { if (q.t > GIVE_UP) drop(q); return; }
    if (!q.out) { q.out = true; q.t = 0; }
    for (const p of [...q.list]) {
      const { m } = p; if (m.away || m.gone) { m.remove(); q.list.splice(q.list.indexOf(p), 1); continue; }
      if (!m.ready || m.down) continue;
      p.t += dt;
      if (p.state === 'in') {
        if (p.t < p.wait) continue;
        m.o.visible = true; p.state = q.cop ? 'chase' : 'back'; p.t = 0; globalThis.__koopSfx?.cue?.('door_open', .4, m.x, m.z);
      }
      if (p.state === 'chase') { // 경찰은 달아나는 차를 뒤쫓다 멈춘다
        if (p.t > CHASE || hypot(me.x - m.x, me.z - m.z) > 45) { p.state = 'back'; continue; }
        const a = atan2(m.x - me.x, m.z - me.z) + (p.i - 1) * .5; m.go(me.x + sin(a) * 2.6, me.z + cos(a) * 2.6, { speed: 5.2, near: .6, face: [me.x, me.z] });
        continue;
      }
      if (p.state === 'back') {
        const [x, z] = spot(q), a = p.i * 2.4, r = p.i ? .75 + .25 * p.i : 0;
        if (m.go(x + sin(a) * r, z + cos(a) * r, { speed: 3.6, near: .5, face: [me.x, me.z] })) p.state = 'stand';
        continue;
      }
      m.face([me.x, me.z]); m.act(q.list[0] === p && q.t < 40 ? 'call' : null); // 한 사람은 무전으로 알리고, 나머지는 달아나는 쪽을 본다
    }
    if (!q.list.length || far > 220 || (far > 60 || q.t > STAY) && q.list.every(p => c.unseen?.(p.m.x, p.m.z, me.x, me.z) ?? true)) drop(q);
  }

  const api = {
    crew, groups, inside, board, steal, join,
    frame(dt, now, addOb) { if (!groups.length || !dt) return; for (const q of [...groups]) step(q, dt); crew.frame(dt, addOb && ((x, y, z, r, k, m) => { if (m.o.visible) addOb(x, y, z, r, k, m); })); },
    dispose() { while (groups.length) drop(groups[0]); crew.dispose(); if (globalThis.__koopStranded === api) delete globalThis.__koopStranded; },
  };
  return globalThis.__koopStranded = api;
}
