// 체포된 플레이어를 경찰서로 (번들 밖 모듈, dispatch.js가 부른다)
// 1) 붙잡은 경찰관이 수갑을 채우고 권리를 한 문장씩 알린다(life/rights.js). 바닥에 제압된 사람(subdue.js)은 이미 뒤로 수갑을 찼으므로 권리를 알리고 일으켜 세운다. 2) 팔을 잡고 순찰차로 데려가 뒷자리에 태우고 곁에 앉는다. 다른 한 사람이 운전한다.
// 3) 가장 가까운 실제 경찰서(서울 data/seoul-bases.json, 다른 지역 data/bases)까지 길로 달린다. 4) 경찰서 앞에서 두 경찰관이 내리고, 뒷문을 열어 내리게 하고, 팔을 잡고 문까지 걸어 들어간다. 5) 유치장(life/custody-room.js)에서 기다렸다가 감시대에서 벌금을 내고 소지품을 받은 뒤 경찰서 문으로 걸어 나온다. 건너뛰어도 경찰서 안이다.
// 기다리는 시간은 HOLD초(★마다)이다. 붙잡혀서 차에 탈 때까지는 건너뛸 수 없고, 차가 출발한 뒤로는 어디서든 건너뛸 수 있다. 실제 체포, 조사, 유치는 몇 시간에서 48시간이다: 게임적 단순화.
// FAR 안에 경찰서 자료가 없으면(경찰서 없는 섬도) arrest()가 false를 돌려주고, 부르는 쪽(carjack.js)이 예전처럼 그 자리에서 벌금만 받는다.
// 차를 못 구하거나 길이 막히면 화면을 덮고 바로 경찰서로 간다. 날아가거나 순간이동하면 끝난다. 어떤 끝이든 벌금은 한 번만 낸다.
// 경찰관에게 맞아 쓰러진 사람은 구급차를 기다리지 않는다: 누운 채 엎어 놓고 뒤로 수갑을 채운 뒤 일으켜 순찰차로 데려간다(entry.felled, casualties.js).
// 그 밖에 다쳐 쓰러진 사람(차, 폭발, 경찰특공대)은 그 자리에서 체포되어 구급차에 실려 간다: 순찰차가 앞장선다(custody-ambulance.js).
//
//   traffic.dispatch.custody.arrest(stars, { officer, fine, settle, ready }) -> boolean
//     officer   { o, d, ag } the officer who made the stop, body and all, or null (then the ones on foot are taken over from the chase)
//     fine      won, shown at the desk.   settle()   takes the money, called exactly once at the end
//     ready()   the player stands on their feet (out of the car)
//   custody.busy   an arrest is going on.   custody.job.down   the player lies hurt or rides in the ambulance
//   custody.coming   police are on their way to a fallen player.   custody.tended   the player lies hurt, or is being taken to hospital or treated
import { createCrew, createWalker, pathSteps } from './emergency-crew.js';
import { openPatrol, SIT } from './patrol-cabin.js';
import { carry, card, lock } from '../life/carried.js';
import { officerWear, releaseCitizen } from '../npc/citizen-double.js';
import { doorway } from '../life/building-door.js';
import { friends } from '../online/place.js';
import { casualties as CA, HIPS, ALONE } from '../life/casualties.js';
import { createDowned } from './custody-ambulance.js';
import { wayIn } from './drive-in.js';
import { sayAt } from '../npc/speech-bubble.js';
import { RIGHTS, spoken } from '../life/rights.js';
import { walletHolder } from '../god/body-selection.js';

const { sin, cos, atan2, hypot, min, max, abs, ceil, PI } = Math;
const ease = k => k * k * (3 - 2 * k);
export const HOLD = [15, 20, 30, 45, 60, 90];            // 유치장에서 기다리는 초, ★마다 (놀이가 끊기지 않게 줄인 값)
const FAR = 60000, MOVE = 600, NEAR_CAR = 40, WAIT_CAR = 60, COMING = 110;         // 경찰서까지, 이보다 멀면 유치장을 열기 전에 그 앞으로 옮긴다, 걸어갈 순찰차까지(m), 부른 순찰차를 기다리는 시간, 오고 있을 때(초)
const WALK = 1.35, WALK_IN = 45;                          // 걷는 빠르기(m/s), 경찰서로 걸어 들어가는 시간의 한도(초): 문이 더 멀면 그쯤에서 화면을 덮는다
const turn = (a, b) => atan2(sin(b - a), cos(b - a));

/** 경찰서 앞에 설 자리: 가장 가까운 차도 가장자리에서 건물 쪽. { x, z, yaw } (길을 바라본다) */
export function doorstep(base, near, sample) {
  let best = null; const o = [0, 0, 0, 0];
  for (const e of near) for (let s = 2; s < e.L; s += 4) { o[0] = s; sample(e, o, o); const d = hypot(o[0] - base.x, o[1] - base.z); if (!best || d < best.d) best = { d, x: o[0], z: o[1], w: e.w || 6 }; }
  if (!best || best.d > 260) return { x: base.x, z: base.z, yaw: 0 };
  const dx = base.x - best.x, dz = base.z - best.z, L = best.d || 1, off = min(L, best.w / 2 + 2.2);
  return { x: best.x + dx / L * off, z: best.z + dz / L * off, yaw: atan2(-dx, -dz) };
}

export function createService(c) {
  const { THREE, scene, st, dispatch, toast, agents } = c, crew = createCrew(c), g = () => globalThis.__game, person = () => g()?.getPerson?.();
  const UP = new THREE.Vector3(0, 1, 0), SIDE = new THREE.Vector3(1, 0, 0), turnQ = new THREE.Quaternion();
  let job = null, serial = 0;

  // ---- 잡혀 있는 플레이어의 몸: 수갑을 차고 서 있거나 걷는다 ----
  function hold(j) {
    const P = st.pos, w = j.me = Object.assign(createWalker(crew.env, { r: .28, turnRate: 6 }), { x: P.x, y: P.y, z: P.z, yaw: st.yaw });
    let doing = null;
    const seat = dt => {
      if (j.end || j.seat !== seat) return false;
      if (hypot(P.x - w.x, P.z - w.z) > 25) { over(j, 'lost'); return false; }        // 순간이동
      const V = g().velVec, x = w.x, z = w.z; let p = null;
      if (j.boarding) { p = j.boarding(dt); if (p) { w.x = p.x; w.z = p.z; w.y = p.y; w.yaw = p.yaw; } } else w.step(dt);
      const v = p ? 0 : w.v; V?.set(dt && v > .05 ? (w.x - x) / dt : 0, 0, dt && v > .05 ? (w.z - z) / dt : 0);
      doing = j.floor && j.lie > 0 ? j.floor.doing(j) : p?.seated ? { sit: SIT, do: j.cuffs, still: true, off: true } : j.lie > 0 ? { do: 'pinned', still: true, lie: true, arg: { k: j.lie, c: 1 } } : j.cuffed ? { do: j.cuffs, over: true } : null;
      P.set(w.x, w.y, w.z); st.yaw = w.yaw; st.vy = 0; st.onGround = true; st.walkPhase += dt * v * 1.7;
      if (j.trail && performance.now() - (st.lastMouse || 0) > 2500) st.camYaw += turn(st.camYaw, w.yaw + PI) * min(1, dt * .9); // 걸어 들어가는 등 뒤에서 본다
      const b = person(); if (b) { b.position.copy(P); b.rotation.set(0, st.yaw, 0, 'YXZ'); if (j.floor && j.lie > 0) j.floor.lay(j, b); b.visible = true; }
      return true;
    };
    Object.defineProperty(seat, 'doing', { get: () => doing });
    j.seat = st.seat = seat; st.stay = j; lock('custody');
  }
  const letGo = j => { if (st.seat === j.seat) st.seat = null; if (st.stay === j) st.stay = null; j.seat = null; };
  const say = (j, title, line = '') => { if (j.skip) return; j.line = line; card.show({ title, line: j.words || line, onPress: j.off ? () => { j.skip = true; card.hide(); } : null }); }; // 태운 차가 출발하기 전에는 건너뛸 수 없다

  /** 권리 고지: 한 문장씩 경찰관 곁의 말풍선으로 말한다. 경찰관이 화면에 없으면 안내의 둘째 줄에. 걷고 타는 일은 그대로 이어진다. 차가 떠나기 전에 다 말한다(story가 also를 기다린다) */
  function* recite(j) {
    if (j.told) return; j.told = true;
    for (const s of RIGHTS(j.why)) {
      j.words = ''; sayAt(s, () => { const o = j.b?.o; return o?.parent && o.visible ? { x: o.position.x, y: o.position.y + 2, z: o.position.z } : null; }, () => { j.words = s; }, 'must', j);
      if (!j.off) card.text(null, j.words || j.line || ''); yield* wait(j, spoken(s));
    }
    j.words = ''; if (!j.off) card.text(null, j.line || '');
  }

  // ---- 순찰차 고르기 ----
  const free = a => a.kind === 'police' && a.active && a.edge && !a.em && !a.skid && a.condition !== 0 && a !== c.rider?.();
  function nearCar(x, y, z) {
    let best = null, bd = NEAR_CAR;
    for (const a of agents) if (free(a)) { const m = a.motion, d = hypot(m[4] - x, m[6] - z) - (a.ofc ? 25 : 0); if (d < bd && abs(m[5] - y) < 5) { bd = d; best = a; } }
    return best;
  }
  const still = ag => { ag.motion[1] = 0; ag.motion[2] = 1e6; ag.pull = 0; };
  /** 차로를 벗어나 세운 차는 가장 가까운 빈 차로로 옮긴 셈 친다. 그려진 차는 서 있던 자리에서 굴러 들어간다(patrol-cabin free) */
  function toLane(ag) {
    const m = ag.motion, o = [m[0], 0, 0, 0]; c.sample(ag.edge, o, o);
    if (!ag.fr && hypot(o[0] - m[4], o[1] - m[6]) < (ag.edge.w || 6) / 2 + 2 && o[2] * m[7] + o[3] * m[8] > .9) return true;
    const L = []; let seen = new Set();
    c.eachNear(m[4], m[6], e => {
      if (e.dead || e.cf || e.ys || seen.has(e)) return; seen.add(e);
      for (let s = 4; s < e.L - 4; s += 4) { o[0] = s; c.sample(e, o, o); const d = hypot(o[0] - m[4], o[1] - m[6]); if (d < 45) L.push([d + (1 - (o[2] * m[7] + o[3] * m[8])) * 6, e, s, o[0], o[1]]); }
    }, 1);
    L.sort((a, b) => a[0] - b[0]);
    for (const [, e, s, x, z] of L.slice(0, 24)) {
      if (agents.some(a => a !== ag && a.active && hypot(a.motion[4] - x, a.motion[6] - z) < 6)) continue;
      if (c.spawnAgent(ag, st.pos.x, st.pos.z, 1, null, 0, [e, s]) !== false && ag.active) { still(ag); return true; }
    }
    return false;
  }

  // ---- 두 경찰관 ----
  function officers(j) {
    const PU = c.pursuit?.(), foot = (PU?.officers || []).filter(o => o.n?.d && !o.down).sort((a, b) => (a.car.kind === 'swat') - (b.car.kind === 'swat') || dist(a) - dist(b)), first = j.o.officer;
    let ag = first?.ag || (foot[0] && dist(foot[0]) < 60 ? foot[0].car : null); if (ag && (!free(ag) || hypot(ag.motion[4] - st.pos.x, ag.motion[6] - st.pos.z) > NEAR_CAR * 1.3)) ag = null;
    if (first?.d) j.crew.push(crew.adopt(first, { id: 'patrol' }));
    for (const o of ag && PU?.take ? PU.take(ag).slice(0, 2 - j.crew.length) : []) j.crew.push(crew.adopt(o.n, { id: 'police', x: o.x, y: o.y, z: o.z, yaw: o.yaw }));
    j.ag = ag || nearCar(st.pos.x, st.pos.y, st.pos.z); if (j.ag) take(j);
    while (j.crew.length < 2) { // 차에 남아 있던 동료가 내린다. 차가 없으면 곁에 선 경찰관
      const m = j.ag?.motion, s = j.crew.length ? 1 : -1, x = m ? m[4] + m[8] * 1.5 * s : st.pos.x - sin(st.yaw) * 1.6 + s, z = m ? m[6] - m[7] * 1.5 * s : st.pos.z - cos(st.yaw) * 1.6;
      j.crew.push(crew.add({ id: 'police-foot-' + (j.ag?.slot ?? 0) + (s > 0 ? 'l' : 'r'), dress: officerWear, x, z, y: m ? m[5] : st.pos.y, yaw: m ? m[9] : st.yaw }));
    }
    j.crew.sort((a, b) => dist(a) - dist(b)); [j.b, j.a] = j.crew;                     // b가 데려가고 a가 운전한다
  }
  const dist = o => hypot(o.x - st.pos.x, o.z - st.pos.z);
  function take(j) { const { ag } = j; ag.pursuit = false; ag.ofc = null; still(ag); j.spawn = ag.spawnN; }

  /** 운전하러 가는 경찰관이 잡힌 사람과 동료를 뚫고 지나가지 않게 옆으로 비켜 준다 */
  function apart(j) {
    const { a, b, me } = j; if (!me || !a || !j.crew.includes(a)) return;
    for (const o of [me, j.crew.includes(b) ? b : null]) {
      if (!o) continue; let dx = a.x - o.x, dz = a.z - o.z, d = hypot(dx, dz); if (d >= .62) continue;
      if (d < .05) { dx = -cos(a.yaw); dz = sin(a.yaw); d = 1; }
      const x = o.x + dx / d * .62, z = o.z + dz / d * .62; if (!crew.env.test(a.y, .25, [])(x, z)) { a.x = x; a.z = z; }
    }
  }

  // ---- 이야기: yield마다 한 프레임 ----
  const wait = function* (j, sec) { for (let t = 0; t < sec; t += j.dt) yield; };
  const until = function* (j, f, sec) { for (let t = 0; t < sec; t += j.dt) { if (f()) return true; yield; } return false; };
  const walk = (j, m, [x, z], o, sec = 30) => until(j, () => !m.down && m.go(x, z, o), sec);
  const door = function* (j, i, to) { const from = j.car.door(i), [x, z] = j.car.at(...j.car.handle(i)); globalThis.__koopSfx?.cue?.(to ? 'door_open' : 'door_close', .5, x, z, { delay: to ? 0 : .5 }); for (let t = 0; t < .7; t += j.dt) { j.car.swing(i, from + (to - from) * t / .7); yield; } j.car.swing(i, to); };
  // 막힌 골목으로 끌고 가지 않게 길을 먼저 다 찾아 본다. 닿지 못하면 null
  function* route(j, from, [x, z], slack = 1.4) {
    const wall = crew.env.test(from.y, .3, crew.env.cars((from.x + x) / 2, (from.z + z) / 2, 30 + hypot(x - from.x, z - from.z) / 2)), shut = (a, b) => hypot(a - from.x, b - from.z) > .7 && wall(a, b);
    const it = pathSteps([from.x, from.z], [x, z], shut, { margin: 30, limit: 26000, slice: 400 }); let r; while (!(r = it.next()).done) yield;
    const e = r.value?.at(-1); return e && hypot(e[0] - x, e[1] - z) < slack ? r.value : null;
  }
  const follow = (m, path, o) => { const [x, z] = path.at(-1); m.go(x, z, o); m.path = path.map(p => [...p]); m.job = null; };
  // 문을 열고 타고 닫는다
  function* getIn(j, m, i, drives) {
    const { car } = j; yield* walk(j, m, car.at(...car.handle(i)), { speed: 1.7, near: .25, face: car.yaw + (i % 2 ? PI / 2 : -PI / 2) });
    m.act('open_door', { side: i % 2 ? 'R' : 'L' }); yield* wait(j, .35); yield* door(j, i, 1); m.act(null);
    yield* walk(j, m, car.at(...car.stand(i)), { speed: 1.2, near: .22, face: car.yaw }, 6);
    const n = crew.give(m); j.crew.splice(j.crew.indexOf(m), 1); j.inside.push(n); const r = car.board(n, i, { drives }); yield* until(j, () => r.k >= 1, 4); yield* door(j, i, 0);
  }
  const arm = (j, m) => { const { me } = j; m.act('lead_by_arm', { side: 'R', arg: { p: m.local(me.x + cos(me.yaw) * .21, me.y + 1.20, me.z - sin(me.yaw) * .21) } }); };

  // ---- 맞고 등을 대고 쓰러진 사람을 넘겨받는다 ----
  // 돌려 눕힐 때까지는 쓰러진 자세 그대로 몸통째 굴리고(roll 0 ~ 1), 일으킬 때(j.lie 1 ~ 0)는 몸을 세우면서 무릎을 거친다. 자세가 튀지 않게 몸의 기울기는 밖에서 준다
  function pickUp(j) {
    const e = CA.of('player'); if (!e || e.by != null || !CA.claim(e.id, j.id)) return false;
    const { x, y, z } = e, yaw = e.yaw + PI, fx = x - sin(yaw) * HIPS, fz = z - cos(yaw) * HIPS, clear = !crew.env.test(y, .25, crew.env.cars(x, z, 6))(x, z), up = () => ease(min(1, max(0, (j.lie - .4) / .6)));
    CA.finish(e.id, j.id, { away: true }); CA.setHp('player', ALONE); // 크게 다친 채로 연행된다
    st.pos.set(clear ? x : fx, y, clear ? z : fz); st.yaw = yaw; j.lie = 1; j.cuffs = 'cuffed_back';
    j.floor = { roll: 0, c: 0,
      doing: q => q.floor.roll < 1 ? { do: 'sprawl', still: true, lie: true, arg: { hurt: true } } : { do: 'pinned', still: true, lie: true, arg: { k: q.lie > .4 ? .5 * (1 - up()) : q.lie / .8, c: q.floor.c } },
      lay(q, b) {
        const k = up(), s = sin(k * PI / 2), r = (1 - ease(q.floor.roll)) * PI;
        b.position.set(st.pos.x + (fx - st.pos.x) * s, st.pos.y + (.12 + .04 * ease(q.floor.roll)) * s + .10 * sin(r), st.pos.z + (fz - st.pos.z) * s); b.quaternion.setFromAxisAngle(UP, yaw).multiply(turnQ.setFromAxisAngle(SIDE, k * PI / 2)).multiply(turnQ.setFromAxisAngle(UP, r));
      } };
    hold(j); j.seat(0); return true;
  }
  /** 곁에 무릎을 꿇고 엎어 놓은 뒤 뒤로 수갑을 채운다 */
  function* cuffDown(j, me, b) {
    const s = (b.x - me.x) * cos(me.yaw) - (b.z - me.z) * sin(me.yaw) < 0 ? -1 : 1, hands = dy => b.act('tend', { arg: { p: b.local(me.x, me.y + dy, me.z) } });
    yield* until(j, () => b.ready, 6); yield* walk(j, b, [me.x + cos(me.yaw) * s * .62, me.z - sin(me.yaw) * s * .62], { speed: 2, near: .15, face: [me.x, me.z] }, 6);
    for (let t = 0; t < .8; t += j.dt) { hands(.2); yield; }
    for (; j.floor.roll < 1; yield) { j.floor.roll = min(1, j.floor.roll + j.dt / 1.3); hands(.22); }
    globalThis.__koopSfx?.cue?.('cuffs', .6, me.x, me.z, { late: true, delay: .5 }); for (; j.floor.c < 1; yield) { j.floor.c = min(1, j.floor.c + j.dt / 1.1); hands(.24); }
    j.cuffed = true; say(j, '체포되었습니다', '경찰관이 일으켜 세웁니다');
  }

  // 엎드린 채 권리를 듣고, 팔을 잡혀 무릎을 거쳐 일어선다
  function* raise(j, me, b) {
    const s = (b.x - me.x) * cos(me.yaw) - (b.z - me.z) * sin(me.yaw) < 0 ? -1 : 1, by = [me.x + cos(me.yaw) * s * .58, me.z - sin(me.yaw) * s * .58];
    yield* until(j, () => b.ready, 6); yield* walk(j, b, by, { speed: 2, near: .15, face: [me.x, me.z] }, 4); j.also.push(recite(j));
    for (let t = 0; t < 1.6; t += j.dt) { b.act('tend', { arg: { p: b.local(me.x, me.y + .24, me.z) } }); yield; }
    for (; j.lie > 0; yield) { j.lie = max(0, j.lie - j.dt / 1.9); b.act('restrain', { arg: { p: b.local(me.x, me.y + .55 + .57 * (1 - j.lie), me.z) } }); }
    yield* wait(j, .5); b.act(null);
  }

  // 팔을 잡고 데려간다. follow()로 길을 먼저 준 뒤에 부른다
  function* lead(j, [x1, z1], near, sec) {
    const { me, b } = j;
    return yield* until(j, () => {
      const done = me.go(x1, z1, { speed: WALK, near }), s = sin(me.yaw), k = cos(me.yaw), x = me.x + k * .50 - s * .16, z = me.z - s * .50 - k * .16, d = hypot(x - b.x, z - b.z), q = min(1, j.dt * 6);
      if (b.down) { me.stop(); return false; }
      b.hold = { x: b.x + (x - b.x) * q, z: b.z + (z - b.z) * q, yaw: d > .5 ? atan2(x - b.x, z - b.z) : me.yaw, v: max(me.v, d > .3 ? 1.2 : 0) }; d < .4 ? arm(j, b) : b.act(null);
      return done;
    }, sec);
  }
  // 앉아 있던 경찰관이 문을 열고 내린다
  function* getOut(j, i) {
    const { car } = j; yield* door(j, i, 1); const r = car.alight(i, crew.env.height); if (!r) return null;
    yield* until(j, () => !r.k, 4); const { n } = r; j.inside.splice(j.inside.indexOf(n), 1); const m = crew.adopt(n, { id: 'patrol' }); j.crew.push(m); yield* door(j, i, 0); return m;
  }
  // 경찰서 앞: 두 경찰관이 먼저 내리고, 한 사람이 뒷문을 열어 내리게 한 뒤 팔을 잡고 문까지 걸어 들어간다. 어디서 막히든 그다음은 유치장이다
  function* arriving(j) {
    const { car, base, ag } = j, y = ag.motion[5], [sx, sz] = car.at(...car.stand(3)), from = { x: sx, y: crew.env.height(sx, sz, y), z: sz, yaw: car.yaw }; let k = 1;
    j.boarding = () => car.sit(3, k, from); hold(j); const { me } = j; say(j, '경찰서에 도착했습니다', base.name);
    let a = null; j.also.push((function* () { a = yield* getOut(j, 0); if (a) yield* walk(j, a, car.at(-1.9, 2.2), { speed: 1.8, near: .4, face: [sx, sz] }, 15); })());
    const b = j.b = yield* getOut(j, 2); if (!b) return;
    yield* walk(j, b, car.at(1.3, -3.1), { speed: 1.8, near: .5 }, 8); yield* walk(j, b, car.at(-1.2, -3.1), { speed: 1.8, near: .5 }, 8); yield* walk(j, b, car.at(...car.handle(3)), { speed: 1.5, near: .2, face: car.yaw + PI / 2 }, 8);
    b.act('open_door', { side: 'R' }); yield* wait(j, .3); yield* door(j, 3, 1); b.act(null); b.face([sx, sz]);
    yield* until(j, () => !(k = max(0, k - j.dt / 1.3)), 4); Object.assign(me, from); j.boarding = null;
    j.also.push((function* () { yield* wait(j, 2.2); yield* door(j, 3, 0); })()); yield* walkIn(j, () => a);
  }
  /** 서 있는 플레이어를 j.b가 팔을 잡고 경찰서 문까지 데려간다. hold(j)가 되어 있어야 한다. ahead(): 앞서 가서 문을 열 경찰관(없으면 null) */
  function* walkIn(j, ahead = () => j.a) {
    const { me, base } = j, gate = outside(base), path = yield* route(j, me, [gate.x, gate.z], Infinity); // 문 앞까지 길이 이어지지 않으면 갈 수 있는 데까지
    yield* wait(j, .4); if (!path?.length) return;
    const go = path.at(-1); say(j, '경찰서로 들어가는 중', base.name); follow(me, path, { speed: WALK, near: .3 }); st.camDist = 5.5; j.trail = true;
    j.also.push((function* () { yield* until(j, ahead, 10); const a = ahead(); if (!a) return; j.a = a; follow(a, path, { speed: WALK + .25, near: .8 }); yield* until(j, () => a.at, WALK_IN); a.act('open_door', { side: 'R' }); })()); // 앞서 가서 문을 연다
    yield* lead(j, go, .9, WALK_IN); me.stop(); j.held = true; // cell()이 화면을 가릴 때까지 그대로 잡혀 있다
  }

  function requestPatrol(j) {
    const { ag } = j, spawn = ag.spawnN, ticket = j.patrol = {};
    j.car = 'wait';
    const waiting = () => j.patrol === ticket && j.car === 'wait' && !j.end && !j.room;
    const needed = () => waiting() && ag.active && ag.spawnN === spawn;
    openPatrol({ THREE, scene, g: g(), ag, veil: c.veil, needed }).then(car => {
      if (needed()) j.car = car;
      else { car?.dispose(); if (waiting()) j.car = null; }
    }, () => { if (waiting()) j.car = null; });
  }
  function* story(j) {
    if (!(yield* until(j, j.o.ready, 8)) || st.mode !== 'walk' || st.metro || st.stay) { over(j, 'lost'); return; }
    const beaten = j.beaten && pickUp(j); if (j.beaten && !beaten) { j.beaten = false; if (j.down = !!D.lying()) return yield* fallen(j); over(j, 'lost'); return; } // 그 사이 구급대가 먼저 맡았다
    const down = !!c.pursuit?.()?.subdue?.hand().down || beaten; if (down) { j.lie = 1; j.cuffed = !beaten; j.cuffs = 'cuffed_back'; }
    if (!beaten) hold(j); if (!j.crew.length) officers(j); const { me, a, b } = j; say(j, '체포되었습니다', beaten ? '경찰관이 뒤로 수갑을 채웁니다' : down ? '경찰관이 일으켜 세웁니다' : '손을 앞으로 내미세요');
    // 수갑과 권리 고지
    if (beaten) yield* cuffDown(j, me, b);
    if (down) yield* raise(j, me, b); else {
    const side = atan2(b.x - me.x, b.z - me.z), front = [me.x + sin(side) * .70, me.z + cos(side) * .70]; me.face(side);
    yield* until(j, () => b.ready, 6); yield* walk(j, b, front, { speed: 2.2, near: .12, face: [me.x, me.z] }, 5);
    const grip = () => b.act('restrain', { arg: { p: b.local(me.x, me.y + 1.12, me.z) } });
    for (let t = 0; t < 1.6; t += j.dt) { grip(); if (t > .8 && !j.cuffed) { j.cuffed = true; globalThis.__koopSfx?.cue?.('cuffs', .6, me.x, me.z, { late: true }); } yield; }
    j.cuffed = true; j.also.push(recite(j)); yield* wait(j, 1.5); b.act(null);
    }
    // 곁에 순찰차가 없으면 부른다
    if (!j.ag) {
      say(j, '순찰차를 기다리는 중'); let run = null;
      for (let t = 0, next = 0; t < (run ? COMING : WAIT_CAR) && !j.ag; t += j.dt) {
        if (!run && t >= next) { next = t + 3; run = j.call = dispatch.call({ kind: 'police', x: me.x, z: me.z, y: me.y, along: 5, min: 3, reach: 120, onStop: r => { j.ag = r.ag; }, onEnd: () => { run = j.call = null; } }); }
        if (nearCar(me.x, me.y, me.z) && !run) j.ag = nearCar(me.x, me.y, me.z);
        yield;
      }
      if (!j.ag) return jump(j);
      if (j.call) { const r = j.call; j.call = null; r.release({ home: false }); } take(j);
    }
    requestPatrol(j);
    yield* until(j, () => j.car !== 'wait', 15); if (!j.car || j.car === 'wait') { j.car = null; return jump(j); }
    const { car } = j, seat = car.at(...car.stand(3)); say(j, '순찰차로 이동 중');
    const path = yield* route(j, me, seat); if (!path) return jump(j);
    j.also.push((function* () { yield* until(j, () => a.ready, 5); yield* wait(j, .8); if (dist(a) < 6 && path.length) { const o = { speed: 1.7, near: 2.2 }; follow(a, path, o); yield* until(j, () => a.at, 60); } yield* getIn(j, a, 0, true); })()); // 운전할 사람은 앞서 간다
    follow(me, path, { speed: WALK, near: .2 });
    const led = yield* lead(j, seat, .2, 110);
    b.hold = null; b.act(null); if (!led || me.lost) return jump(j);
    me.face(car.yaw); yield* walk(j, b, car.at(...car.handle(3)), { speed: 1.5, near: .2, face: car.yaw + PI / 2 }, 8);
    b.act('open_door', { side: 'R' }); yield* wait(j, .3); yield* door(j, 3, 1); b.act(null); b.face([me.x, me.z]);
    const from = { x: me.x, y: me.y, z: me.z, yaw: me.yaw }; let k = 0; j.boarding = dt => car.sit(3, k = min(1, k + dt / 1.3), from);
    yield* until(j, () => k >= 1, 4); yield* door(j, 3, 0);
    // 차 뒤를 돌아 왼쪽 뒷자리로
    yield* walk(j, b, car.at(-1.2, -3.1), { speed: 1.8, near: .5 }, 8); yield* walk(j, b, car.at(1.3, -3.1), { speed: 1.8, near: .5 }, 8); yield* getIn(j, b, 2, false);
    yield* until(j, () => !j.also.length, 25); yield* wait(j, .5);
    // 출발
    const { ag, base } = j; if (!ag.active || ag.spawnN !== j.spawn || !toLane(ag)) return jump(j);
    const seated = { sit: SIT, do: j.cuffs, still: true, off: true }; letGo(j); card.hide(); let there = false, why = null;
    j.spawn = ag.spawnN; if (!ag.veil) c.veil(ag, true);
    j.off = true; j.ride = carry({ id: 'custody', ag, title: j.title, to: base, dist: 8.5, focus: 1, locked: true, pose: (a2, dt) => { car.step(dt); const p = car.sit(3, 1, from); return { ...p, doing: seated }; }, onEnd: w => { why = w; } });
    if (!j.ride) { over(j, 'lost'); return; }
    ag.motion[2] = .01; j.run = dispatch.adopt(ag, { x: base.x, z: base.z, base, along: 0, reach: 140, siren: true, onStop: () => { there = true; }, onEnd: (r, w) => { j.run = null; if (!there) j.stuck = w; } });
    car.free(); if (!j.run) j.stuck = 'road';
    while (j.ride.step(j.dt) && !there && !j.stuck) { if (j.run) j.ride.left(j.run.left); yield; }
    if (there && !j.ride.over) { // 문이 길에서 멀면 경내로 들어간다
      j.ride.left(false);
      const it = wayIn(c, ag, outside(base)); let r, in0 = false; while (j.ride.step(j.dt) && !(r = it.next()).done) yield;
      if (r?.value && j.run?.enter(r.value, () => { in0 = true; })) for (let t = 0; t < 70 && !in0 && j.run && j.ride.step(j.dt); t += j.dt) yield;
    }
    const got = there && !j.ride.over && !!j.run; j.ride.end(there ? 'there' : 'skip'); if (why === 'lost') { over(j, 'lost'); return; }
    j.ride = null; if (got) yield* arriving(j);
    jump(j);
  }
  // End the street generator here. Otherwise its locals keep the patrol car and officers throughout the stay.
  function jump(j) { j.tale = cell(j); }

  // ---- 유치장 ----
  // 걸어 나와 서는 자리: 경찰서 건물의 문 앞. 건물을 못 찾으면 길가: 서울 길이 없으면 지방 길, 길 그래프가 아직 없으면 지도의 가장 가까운 길
  function outside(base) {
    const at = doorway(base, true); if (at) return at;
    const near = []; c.eachNear(base.x, base.z, e => { if (!e.dead && !e.cf) near.push(e); }, 1);
    const own = near.filter(e => !e.kr); if (near.length) return doorstep(base, own.length ? own : near, c.sample);
    const q = g()?.streamer?.nearestRoad?.(base.x, base.z, 260); if (!q) return doorstep(base, near, c.sample);
    const dx = base.x - q.x, dz = base.z - q.z, L = hypot(dx, dz) || 1, off = min(L, 5); return { x: q.x + dx / L * off, z: q.z + dz / L * off, yaw: atan2(-dx, -dz) };
  }
  function* cell(j) {
    const free0 = () => { letGo(j); j.trail = false; card.hide(); };
    if (!j.held) free0();
    if (j.ride) { j.ride.end('skip'); j.ride = null; }
    const { base } = j, { tpFrom, seat } = st;
    j.entry = new AbortController();
    const { signal } = j.entry;
    let S = null, done = false; j.front = null;
    j.room = (async () => {
      const [R, { openStay, stayId }] = await Promise.all([import('../life/custody-room.js'), import('../life/stay-room.js')]); if (j.end) return;
      if (tpFrom !== st.tpFrom || st.seat !== seat || st.mode !== 'walk' || st.metro) return;
      if (hypot(base.x - st.pos.x, base.z - st.pos.z) > MOVE) {
        const far = st.camDist;
        const moved = await g()?.teleport?.(base.x, base.z, false, { signal });
        if (j.end || moved === false) return;
        st.camDist = far; // 처음 온 도시의 소개 카메라가 멀리 빼 둔다
      }
      if (g()?.st !== st || st.seat !== seat || st.mode !== 'walk' || st.metro) return;
      j.front = outside(base);
      const room = R.custodyRoom(THREE), [x0, z, yaw] = R.SPOT.cell, mates = friends({ id: stayId('custody', base.name, base), at: base }), x = [x0, x0 + .8, x0 - .8].find(a => !mates.some(f => hypot(f.x - a, f.z - z) < .6)) ?? x0; // 먼저 온 친구 옆에 선다
      S = await openStay({
        kind: 'custody', name: base.name, room, start: { x, z, yaw }, lights: R.LIGHTS, at: base, signal,
        covered() { free0(); clear(j); }, onGone: () => over(j, 'lost'),
        async ready(s) {
          if (j.end) { s.close(); return; }
          j.S = s; // The service can end before the next frame, even while uniforms are loading.
          const at = (k, id) => { const [px, pz, py] = R.SPOT[k], [wx, wz] = s.at(px, pz); return s.crew.add({ id: id + base.name, dress: officerWear, x: wx, z: wz, y: s.y, yaw: py }); };
          j.desk = at('officer', 'police-desk-'); j.guard = at('escort', 'police-cell-');
          for (let t = 0; t < 60 && !j.end && !s.over && !(j.desk.ready && j.guard.ready); t++) await new Promise(r => setTimeout(r, 50));
        },
      });
      j.SPOT = R.SPOT;
    })().catch(e => { if (!j.end && e?.message !== 'called off') console.warn('[custody]', e); }).finally(() => { done = true; });
    while (!done) yield;
    if (j.held) { j.held = false; if (!S) free0(); }
    if (!S || S.over) { over(j, 'lost'); return; }
    globalThis.__koopSfx?.cue?.('cell_shut', .55, undefined, undefined, { late: true }); const go = j.SPOT, sec = HOLD[min(HOLD.length - 1, j.lv)]; let left = sec, skip = false, out = false; j.skip = false;
    const free = () => { if (!out) { out = true; leave(j); } };
    while (left > 0 && !S.over && !skip) { left -= j.dt; S.offer({ title: '유치장에서 기다리는 중', line: `${max(1, ceil(left))}초 뒤에 풀려납니다`, button: '건너뛰기', run: () => { skip = true; } }); yield; }
    if (S.over) return;
    // 문을 열어 준다
    const G2 = j.guard, w = k => S.at(go[k][0], go[k][1]); S.offer({ title: '이제 나갈 수 있습니다', line: '경찰관이 문을 엽니다' });
    yield* walk(j, G2, w('opener'), { speed: 1.4, near: .15, face: go.opener[2] }, 12); G2.act('open_door', { side: 'R' }); yield* wait(j, .5); globalThis.__koopSfx?.cue?.('cell_open', .5, G2.x, G2.z, { late: true }); for (let t = 0; t < 1; t += j.dt) { S.room.swing(t); yield; } S.room.swing(1); G2.act(null);
    j.also.push((function* () { yield* walk(j, G2, w('escort'), { speed: 1.3, near: .2, face: go.escort[2] }, 12); })());
    while (!S.over && !out) { // 감시대에서 내고, 문으로 걸어 나간다
      const desk = S.near(go.desk[0], go.desk[1], 1.5), exit = S.near(go.exit[0], go.exit[1], 1.3), fine = `벌금 ${j.o.fine.toLocaleString()}원`; j.desk.face(desk ? [st.pos.x, st.pos.z] : w('desk'));
      if (exit) S.offer({ title: j.base.name, line: j.paid ? '' : fine, button: j.paid ? '밖으로 나가기' : '벌금 내고 나가기', run: () => { pay(j); free(); } });
      else if (j.paid) S.offer({ title: '이제 나갈 수 있습니다', line: '나가는 문으로 걸어가세요' });
      else S.offer({ title: desk ? '소지품을 돌려받으세요' : '감시대에서 소지품을 받으세요', line: fine, button: desk ? '벌금 내기' : '', run: desk ? () => pay(j) : null });
      yield;
    }
  }
  /** 벌금은 어떤 끝이든 한 번만 */
  function pay(j) {
    if (j.paid) return;
    j.paid = true;
    if (!j.holder || j.holder !== walletHolder()) return;
    try { j.o.settle?.(); } catch (e) { console.warn('[custody]', e); }
  }
  async function leave(j) {
    const { S } = j;
    const active = () => !j.end && S?.check();
    const outsideNow = () => {
      if (!active()) return;
      const front = j.front = outside(j.base);
      S.close(front); over(j, 'done');
      return g()?.streamer?.ensureInitial?.(front.x, front.z);
    };
    try {
      const { loadRoom } = await import('../ui/room-transition.js');
      if (!active()) return;
      await loadRoom('custody', j.base.name, async live => {
        for (let t = 0; t < 25 && active() && !doorway(j.base, true); t++) await new Promise(ok => setTimeout(ok, 100));
        if (!live || live()) await outsideNow();
      });
    } catch (e) {
      if (e?.message !== 'called off') console.warn('[custody]', e);
    }
    // A different visit may already have the loading panel. The fine is paid and the door must still work.
    if (active()) { S.close(j.front); over(j, 'done'); }
  }

  // Settle while the old wallet is live. An aborted switch leaves the
  // arrest in place, with that payment already recorded.
  function beforeChange(event) {
    if (job && !event.defaultPrevented) pay(job);
  }
  function changed() {
    if (!job) return;
    // Even a forced change without body-save cannot bill the new citizen.
    job.paid = true;
    over(job, 'changed');
  }

  // ---- 끝 ----
  function clear(j) {
    j.run?.release?.({ siren: false }); j.run = null; if (j.van?.state !== 'end') j.van?.release({ siren: false }); j.van = null; j.call?.cancel(); j.call = null;
    j.patrol = j.a = j.b = j.me = j.with = j.boarding = j.floor = null;
    if (j.car && j.car !== 'wait') j.car.dispose(); j.car = null; for (const m of [...j.crew]) m.remove(); for (const n of j.inside) releaseCitizen(n); j.crew.length = j.inside.length = j.also.length = 0;
    if (j.ag?.active && j.ag.motion[2] > 1e5 && !j.ag.em) j.ag.motion[2] = .5; j.ag = null;
  }
  function over(j, why) {
    if (j.end) return; j.end = why; if (job === j) job = null; if (j.amb) { j.amb.held = null; j.amb = null; }
    globalThis.removeEventListener?.('koop:body-save', beforeChange);
    globalThis.removeEventListener?.('koop:body', changed);
    // Invalidate the seat before closing, so the new body keeps its position.
    if (why === 'changed') j.entry?.abort();
    if (j.S?.check()) j.S.close(j.front);
    j.entry?.abort();
    if (j.ride && !j.ride.over) j.ride.end('lost');
    j.S = j.desk = j.guard = j.ride = j.tale = null;
    if (j.seat) card.hide(); letGo(j); lock('custody', false); clear(j);
    pay(j);
  }

  // ---- 쓰러진 채 체포: 구급차에 실려 순찰차를 따라간다 ----
  const D = createDowned({ c, crew, dispatch, toast, H: { recite, wear: officerWear, wait, until, walk, getIn, still, toLane, officers, take, say, lock, getOut, walkIn, hold, wayIn: ag => wayIn(c, ag, outside(job.base)), requestPatrol } });
  function* fallen(j) {
    const next = yield* D.tale(j); if (next === 'lost') { over(j, 'lost'); return; }
    if (next === 'walk') yield* story(j); else jump(j);
  }
  const chased = () => { const w = g()?.traffic?.wanted; return !job && (w?.held || w?.level > 0 && agents.some(a => a.pursuit && a.active && hypot(a.motion[4] - st.pos.x, a.motion[6] - st.pos.z) < 500)); };

  const api = {
    crew, get pursuit() { return c.pursuit?.() || null; }, get busy() { return !!job; }, get job() { return job; },
    get coming() { return !!chased(); }, get tended() { const R = dispatch.rescue; return !!D.lying() || !!R?.er?.stay || !!R?.jobs.some(q => q.trip && !q.trip.over); },
    arrest(lv, o) {
      if (job || st.metro || !['walk', 'drive'].includes(st.mode)) return false;
      const base = dispatch.nearest?.('police', st.pos.x, st.pos.z, FAR); if (!base) return false;
      job = { id: 'custody' + ++serial, lv, o: { ready: () => st.mode === 'walk', fine: 0, ...o }, base, title: `${base.name}로 이동 중`, crew: [], inside: [], also: [], dt: 0, end: null, car: null, skip: false, cuffs: 'cuffed', lie: 0 };
      job.holder = walletHolder();
      globalThis.addEventListener?.('koop:body-save', beforeChange);
      globalThis.addEventListener?.('koop:body', changed);
      job.why = g()?.traffic?.wanted?.reason || ''; { const e = D.lying(); job.beaten = !!e && e.felled === 'police' && e.by == null; job.down = !!e && !job.beaten; } job.tale = job.down ? fallen(job) : story(job); return true;
    },
    frame(dt, now, addOb) {
      const j = job;
      if (j && dt) {
        j.dt = dt;
        if (j.seat && (st.mode !== 'walk' || st.seat !== j.seat)) over(j, 'lost');
        else {
          if (j.skip && !j.room && !j.jumped) { j.jumped = true; if (j.down) D.lift(j); j.tale = cell(j); j.also.length = 0; }
          if (j.ag && !j.run && !j.ride && !j.convoy) { if (j.ag.active && j.ag.spawnN === j.spawn) still(j.ag); }
          if (j.S) j.S.check();
          for (const s of [...j.also]) if (s.next().done) j.also.splice(j.also.indexOf(s), 1);
          if (!j.end) try { j.tale.next(); } catch (e) { console.warn('[custody]', e); over(j, 'lost'); }
          if (!j.end && j.car?.step && !j.ride) j.car.step(dt);
          if (j.down && D.lying()) addOb?.(D.lying().x, st.pos.y, D.lying().z, 1.2, 1, j); if (j.car?.rolling) { const [x, z] = j.car.at(0, 1); addOb?.(x, st.pos.y, z, 1.6, 1, j.ag); }
          if (j.me && j.seat) addOb?.(j.me.x, j.me.y, j.me.z, .6, 1, j);
        }
      }
      crew.frame(dt, addOb); if (dt && job?.seat) apart(job);
    },
    dispose() { if (job) over(job, 'lost'); crew.dispose(); },
  };
  dispatch.custody = api;
  return api;
}
