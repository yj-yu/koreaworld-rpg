// 쓰러진 채 체포된 플레이어 (번들 밖 모듈, custody.js가 쓴다). 쫓기던 사람이 다쳐 쓰러지면:
// 1) 곁에 온 경찰관이 그 자리에서 체포한다. 수배가 끝나 다른 경찰은 돌아가고, 한 팀(순찰차 한 대와 거기서 내린 둘)만 남아 자리를 지킨다.
// 2) 무전으로 부른 구급차가 온다(ambulance.js가 평소처럼 처치하고 싣는다). 한 사람은 순찰차를 구급차 앞으로 몰고 나오고, 한 사람은 구급차에 함께 탄다.
// 3) 순찰차가 앞장서고 구급차가 뒤따라, 둘 다 사이렌을 켜고 가장 가까운 경찰서로 간다. 4) 도착하면 유치장(custody.js cell).
// 구급차가 싣지 못해 그 자리에서 치료받고 일어나면 걸어서 가는 연행(custody.js story)으로 이어진다. 응급헬기가 실어 갔으면 내린 뒤 유치장이다.
// 단순화: 크게 다친 사람은 실제로는 병원에 먼저 가고 경찰이 병실을 지킨다. 놀이에서는 구급차 안의 치료로 끝난 것으로 친다.
//
// The ambulance knows only `job.held`, set by attach() below:
//   held.base            the police station to drive to, instead of a hospital
//   held.boarded(job)    the player is in, the ride card is up.   held.ready() -> the escort is in place, drive off now
//   held.wait()          the escort is still turning into the yard.   held.room() -> metres it takes up at the door
//   held.arrived(why)    'there' | 'skip' | 'stuck' | 'lost': the ride is over, the player is ours again
import { casualties as CA, TREATED } from '../life/casualties.js';
import { pathSteps } from './emergency-crew.js';

const { sin, cos, atan2, hypot, min, max } = Math;
const POST = 2.2, BACK = 3.1;          // 지키는 자리: 누운 사람에게서(m), 구급대원이 일할 때는 물러선다
const WAIT_LEAD = 25;                  // 문을 닫은 구급차가 순찰차를 기다리는 한도(초)
const WALK = 60;                       // 사고로 밀린 차들에 막히면 구급대원이 이만큼(m)은 걸어서 온다
const HUNG = 5;                        // 앞차가 이만큼(초) 서 있으면 서로 길을 막은 것으로 본다
const NEAR = 14, FAR = 48;             // 앞차와 이보다 가까우면 구급차가, 멀면 순찰차가 늦춘다(m, 앞차가 지나간 자국을 따라)

/** 앞장선 차와 뒤따르는 차의 속도 한도(m/s, null은 한도 없음). gap: 앞차가 앞선 길이(m), 음수면 아직 뒤에 있다 */
export function pace(gap, leadV, backV, t = 0) {
  if (gap < 3) return t < 15 ? { lead: null, back: 0 } : { lead: null, back: null };          // 아직 앞에 나오지 못했다: 잠깐 기다린다
  const back = gap < NEAR ? max(2, leadV - 1.5) : gap < NEAR + 12 ? leadV + 1 + (gap - NEAR) * .5 : null;
  const lead = gap > FAR * 2 ? 0 : gap > FAR ? max(2.5, backV - (gap - FAR) * .2) : null;
  return { lead, back };
}
/** 뒤차의 갈 길: 앞차가 실제로 간 길이 먼저, 없으면 자기 길 */
export const inTracks = (trail, way) => ({ get: e => { const n = trail.get(e); return n && !n.dead ? n : way?.get(e); }, tracks: true });
/** 앞차가 지나간 자국. gap(m): 뒤차(motion m)가 자국을 따라 앞차까지 남긴 거리(m). 자국에서 벗어났으면 null */
export function createTrail() {
  const L = []; let i = 0;
  return {
    add(x, z) { const q = L.at(-1), d = q ? hypot(x - q[0], z - q[1]) : 0; if (!q || d > 1.5) L.push([x, z, q ? q[2] + d : 0]); },
    gap(m) {
      if (!L.length) return null; let best = i, bd = Infinity;
      for (let k = i; k < L.length && L[k][2] - L[i][2] < 60; k++) { const d = hypot(L[k][0] - m[4], L[k][1] - m[6]); if (d < bd) { bd = d; best = k; } }
      if (best) { i = best; return bd > 30 ? null : L.at(-1)[2] - L[i][2]; }
      return bd > 70 ? null : L.at(-1)[2] + (L[0][0] - m[4]) * m[7] + (L[0][1] - m[6]) * m[8]; // 아직 앞차가 떠난 자리까지 가지 못했다
    },
  };
}

export function createDowned({ c, crew, dispatch, toast, H }) {
  const { st, agents } = c, P = st.pos, { wait, until, walk, getIn, getOut, walkIn, hold, wayIn, still, toLane, officers, say, lock, openPatrol } = H;
  const lying = () => CA.of('player');
  const body = e => { const hx = -sin(e.yaw), hz = -cos(e.yaw); return { hx, hz, cx: e.x + hx * .38, cz: e.z + hz * .38 }; };

  // ---- 자리 지키기 ----
  /** 누운 사람 둘레에서 벽과 차가 없고 구급차 쪽이 아닌 자리. side: 두 사람이 서로 다른 쪽에 선다 */
  function post(e, m, r, side, van) {
    const q = body(e), shut = crew.env.test(e.y, .35, crew.env.cars(q.cx, q.cz, 9)); let best = null, bs = Infinity;
    for (let i = 0; i < 16; i++) {
      const a = i / 16 * Math.PI * 2, dx = sin(a), dz = cos(a), x = q.cx + dx * r, z = q.cz + dz * r, head = dx * q.hx + dz * q.hz; if (shut(x, z)) continue;
      let v = hypot(x - m.x, z - m.z) * .3 - head * side * 2; if (van) v += ((van[0] - q.cx) * dx + (van[1] - q.cz) * dz) / (hypot(van[0] - q.cx, van[1] - q.cz) || 1) * 2.5;
      if (v < bs) { bs = v; best = [x, z]; }
    }
    return best;
  }
  function* guard(j, m, i) {
    const side = i ? -1 : 1; let at = null, key = ''; yield* until(j, () => m.ready, 6);
    { const e = lying(); if (!i && e && !j.amb?.b) { // 먼저 한 사람이 무릎을 꿇고 살핀다
      const q = body(e), s = (m.x - q.cx) * q.hz - (m.z - q.cz) * q.hx < 0 ? -1 : 1;
      if (yield* walk(j, m, [q.cx + q.hz * .6 * s, q.cz - q.hx * .6 * s], { speed: 2, near: .15, face: [q.cx, q.cz] }, 6)) for (let t = 0; t < 4 && lying() && !j.amb?.b; t += j.dt) { m.act('tend', { arg: { p: m.local(q.cx, e.y + .17, q.cz) } }); yield; }
      m.act(null);
    } }
    while (!j.leave) {
      const e = lying(); if (!e) { yield; continue; }
      const van = j.amb?.run.state === 'there' ? j.amb.run.place(0, 0) : null, k = (van ? 'van' : '') + Math.round(e.x) + ',' + Math.round(e.z);
      if (k !== key && !e.bed) { key = k; at = post(e, m, van ? BACK : POST, side, van) || at; }
      if (at && !m.down) m.go(at[0], at[1], { speed: van ? 1.6 : 1.3, near: .3, face: i ? atan2(at[0] - e.x, at[1] - e.z) : [e.x, e.z] }); // 한 사람은 누운 사람을, 한 사람은 바깥을 본다
      yield;
    }
    m.stop();
  }
  /** 함께 온 차가 없으면 한 대 부른다 */
  function* fetchCar(j) {
    for (let t = 0, next = 0; !j.ag && !j.leave && t < 110; t += j.dt) {
      if (!j.call && t >= next) { const e = lying() || P; next = t + 3; j.call = dispatch.call({ kind: 'police', x: e.x, z: e.z, y: e.y, along: 12, min: 5, reach: 120, onStop: r => { j.ag = r.ag; }, onEnd: () => { j.call = null; } }); }
      yield;
    }
    if (j.ag && j.call) { const r = j.call; j.call = null; r.release({ home: false }); H.take(j); }
  }

  // ---- 순찰차를 구급차 앞으로 ----
  /** 구급차 앞길의 빈 자리 [길, s, 거기까지 지나는 길들 Map]. 가까운 것부터 */
  function ahead(amb) {
    const a = amb.run.ag, out = [], o = [0, 0, 0, 0], next = e => { let best = null, bd = .3; c.eachNear(a.motion[4], a.motion[6], f => { if (f.dead || f.cf || f.u !== e.v || f.v === e.u) return; const d = e.dx1 * f.dx0 + e.dz1 * f.dz0; if (d > bd) { bd = d; best = f; } }, 1); return best; };
    let e = a.edge, s = a.motion[0]; if (!e || e.dead) return out; const from = e;
    for (let d = 11; d <= 44; d += 3) {
      let q = s + d, f = from; const by = new Map(); for (let n = 0; f && q > f.L - 3 && n < 4; n++) { q -= f.L; const g = next(f); by.set(f, g); f = g; } if (!f || q < 3) continue;
      o[0] = q; c.sample(f, o, o); if (!agents.some(k => k !== a && k.active && hypot(k.motion[4] - o[0], k.motion[6] - o[1]) < 6)) out.push([f, q, by]);
    }
    return out;
  }
  function* moveUp(j, amb) {
    const { ag, car } = j, from = car.at(0, 0);
    let ok = false; for (const [e, s, by] of ahead(amb)) if (c.spawnAgent(ag, P.x, P.z, 1, null, 0, [e, s]) !== false && ag.active) { still(ag); j.by = by; ok = true; break; }
    if (!ok && !toLane(ag)) return false;
    still(ag); j.spawn = ag.spawnN; if (!ag.veil) c.veil(ag, true);
    // 서 있던 자리에서 구급차와 사람을 돌아 그 앞으로 몬다
    const m = ag.motion, to = [m[4], m[6]], y = m[5], cars = crew.env.cars((from[0] + to[0]) / 2, (from[1] + to[1]) / 2, 40).filter(q => hypot(q[0] - to[0], q[1] - to[1]) > .5), wall = crew.env.test(y, 1.05, cars), e = lying();
    const shut = (x, z) => hypot(x - from[0], z - from[1]) > 2.5 && (wall(x, z) || e && hypot(x - e.x, z - e.z) < 2 || hypot(x - to[0], z - to[1]) > 2 && inBox(amb.run.ag, x, z, 1.2));
    const it = pathSteps(from, to, shut, { margin: 24, limit: 16000, slice: 400 }); let r; while (!(r = it.next()).done) yield;
    if (r.value?.length) car.roll(r.value); else car.free();
    yield* until(j, () => !car.rolling, 14); return true;
  }
  const inBox = (a, x, z, r) => { const m = a.motion, dx = x - m[4], dz = z - m[6], f = dx * m[7] + dz * m[8], s = dx * m[8] - dz * m[7]; return Math.abs(f) < a.len / 2 + r && Math.abs(s) < a.wid / 2 + r; };
  function* driver(j) {
    const { a } = j; j.car = 'wait'; j.lead = 'no';
    if (!j.ag?.active || j.ag.spawnN !== j.spawn) { j.car = null; return; }
    j.lead = 'soon'; openPatrol({ ag: j.ag }).then(k => { if (j.end) k?.dispose(); else j.car = k; }, () => { j.car = null; });
    yield* until(j, () => j.car !== 'wait', 12); if (!j.car || j.car === 'wait') { j.car = null; j.lead = 'no'; return; }
    yield* getIn(j, a, 0, true); j.lead = (yield* moveUp(j, j.amb)) ? 'set' : 'no';
  }
  function* rider(j) { // 구급차 오른쪽 옆문으로 함께 탄다
    const { b, amb } = j, { run } = amb; yield* walk(j, b, run.place(-1.5, -.5), { speed: 1.6, near: .5, face: run.ag.motion[9] }, 14);
    if (j.crew.includes(b)) { const n = crew.give(b); j.crew.splice(j.crew.indexOf(b), 1); j.inside.push(n); if (n.o) n.o.visible = false; j.with = n; } j.aboard = true;
  }

  // ---- 구급차에게 ----
  function attach(j) {
    const amb = dispatch.rescue?.jobs.find(q => q.e.who === 'player' && !q.end) || null; if (amb === j.amb) return;
    if (j.amb) j.amb.held = null; j.amb = amb; if (!amb) return; amb.run.walk = WALK;
    dispatch.rescue.hold(amb, {
      base: j.base, title: '구급차에 실려 연행되고 있습니다',
      boarded() { j.boarded = true; j.t0 = 0; }, arrived(why, van = null) { j.arrived = why; j.van = van; }, wait: () => !!j.run && (j.turning || j.run.state === 'drive' && j.run.left < 60),
      room: () => j.parked && j.run ? (j.run.ag.len + amb.run.ag.len) / 2 + 3 : 0,
      ready() { if (amb.kit) return j.off = true; if (j.lead === 'set' && j.aboard || j.lead === 'no' && j.aboard || j.t0 > WAIT_LEAD) { if (!j.gone) { j.gone = j.off = true; convoy(j); } return true; } return false; },
    });
  }
  function convoy(j) {
    const { ag, base } = j; if (j.lead !== 'set' || !ag.active || ag.spawnN !== j.spawn) return;
    ag.motion[2] = .01; j.tracks = new Map(j.by); j.marks = createTrail(); j.on = ag.edge; j.t1 = 0; j.convoy = true;
    j.run = dispatch.adopt(ag, { x: base.x, z: base.z, base, along: -9, reach: 140, siren: true, onStop: r => { j.turning = true; j.also.push(yard(j, r)); }, onEnd: () => { j.run = null; j.turning = false; } });
    toast?.('🚓 순찰차가 앞장서고 구급차가 뒤따릅니다');
  }
  /** 경찰서 문이 길에서 멀면 앞장선 차가 먼저 마당으로 들어간다 */
  function* yard(j, run) {
    const line = yield* wayIn(run.ag); let on = !!line && run.enter(line, () => { on = false; j.parked = true; }); for (let t = 0; t < 40 && on && j.run === run; t += j.dt) yield; j.turning = false;
  }
  function follow(j) {
    const { run, amb } = j, back = amb.run, B = back?.ag; if (!B || back.state === 'end') return;
    if (!run || run.state !== 'drive' || !run.ag.active) { back.cap = null; B.leader = null; return; }
    const A = run.ag; j.t1 += j.dt; j.hung = A.motion[1] < .4 ? (j.hung || 0) + j.dt : A.motion[1] > 3 ? 0 : j.hung; const freed = j.hung > HUNG && back.state === 'drive'; B.leader = freed ? null : A; // 앞차가 갇혔으면 구급차가 비켜 지나간다
    if (A.edge !== j.on) { if (j.on && A.edge) j.tracks.set(j.on, A.edge); j.on = A.edge; }
    j.marks.add(A.motion[4], A.motion[6]); if (back.state !== 'drive') { run.cap = 4; return; }
    if (B.way && !B.way.tracks) { B.way = inTracks(j.tracks, B.way); B.nf = B.n2e = null; }
    if (run.plan && !run.plan.stage && !run.job && !back.job && run.plan.e !== j.goal) { j.goal = run.plan.e; back.join?.(run); }
    const gap = j.marks.gap(B.motion); if (gap > 3) j.met = true;
    // 서로 다른 길로 들어섰거나 길을 찾는 중이면 저마다 간다
    const v = freed || gap == null || run.job || back.job ? { lead: null, back: null } : pace(gap, A.motion[1], B.motion[1], j.met ? 99 : j.t1); run.cap = v.lead; back.cap = v.back;
  }

  // ---- 도착: 구급차 옆문으로 내려 수갑을 차고, 함께 탄 경찰관이 팔을 잡고 들어간다. 앞차의 경찰관은 앞서 가 문을 연다 ----
  function* getDown(j) {
    const { van } = j, y = van.ag.motion[5], yaw = van.ag.motion[9]; j.cuffed = true; j.cuffs = 'cuffed'; j.boarding = null; st.yaw = yaw; hold(j); say(j, '경찰서에 도착했습니다', j.base.name);
    const [x, z] = van.place(-2.5, -1.7), n = j.with; let a = null;
    if (n?.o) { j.inside.splice(j.inside.indexOf(n), 1); n.o.visible = true; j.b = crew.adopt(n, { id: 'police', x, y, z, yaw }); } else j.b = crew.add({ id: 'police-ride-' + j.id, dress: H.wear, x, z, y, yaw });
    j.crew.push(j.b); j.also.push((function* () { yield* wait(j, 7); if (van.state !== 'end') van.release({ siren: false }); })());
    if (j.car?.alight && j.run && hypot(j.car.at(0, 0)[0] - P.x, j.car.at(0, 0)[1] - P.z) < 45) { j.also.push((function* () { a = (yield* getOut(j, 0)) || null; })()); yield* until(j, () => a, 6); }
    yield* until(j, () => j.b.ready, 6); yield* walkIn(j, () => a);
  }

  /** 몸을 놓아준다: 건너뛰거나 헬기로 옮긴 뒤 유치장으로 가기 전에 */
  function lift(j) {
    j.leave = true; const e = lying();
    if (e) { if (e.by == null) CA.claim(e.id, j.id); CA.finish(e.id, e.by, { away: true }); }
    CA.setHp('player', TREATED); if (j.amb) { const a = j.amb; j.amb = null; a.held = null; if (a.trip && !a.trip.over) a.trip.end('lost'); }
  }

  function* tale(j) {
    const e = lying(); lock('custody'); officers(j); toast?.('👮 쓰러진 채 체포되었습니다. 경찰 한 팀이 남아 자리를 지킵니다');
    j.also.push(guard(j, j.b, 0), guard(j, j.a, 1)); if (!j.ag) j.also.push(fetchCar(j));
    j.also.push((function* () { yield* wait(j, 6); toast?.(H.RIGHTS); })()); // 못 듣더라도 권리는 알린다
    let sent = false, line = null;
    while (lying() === e) {
      attach(j); const { amb } = j, now = !amb ? '경찰이 무전으로 구급차를 부르고 있습니다' : amb.loaded ? '구급대원이 구급차로 옮기고 있습니다' : amb.run.state === 'there' ? '구급대원이 응급처치를 하고 있습니다' : '경찰관이 곁을 지키며 구급차를 기다립니다';
      if (now !== line) say(j, '체포되었습니다', line = now);
      if (amb?.loaded && !amb.kit && !sent) { sent = j.leave = true; j.also.push(driver(j), rider(j)); }
      yield;
    }
    if (!j.boarded) {
      if (e.state !== 'recovered') return 'lost';
      // 그 자리에서 치료받고 일어났다: 걸어서 간다
      j.leave = true; j.down = false; if (j.amb) { j.amb.held = null; j.amb = null; } if (j.car?.dispose) j.car.dispose(); j.car = null; yield* wait(j, .1); j.also.length = 0;
      yield* until(j, () => !st.seat, 6); return 'walk';
    }
    j.leave = true;
    while (!j.arrived) { j.t0 += j.dt; if (j.convoy) follow(j); yield; }
    j.amb = null; if (j.arrived === 'lost') return 'lost';
    CA.setHp('player', TREATED); j.down = false; if (j.van) yield* getDown(j); return 'cell';
  }
  return { tale, lift, lying };
}
