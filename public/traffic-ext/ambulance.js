// 119 구급대: 쓰러진 사람(life/casualties.js)에게 구급차를 보내 치료하고 병원으로 옮긴다 (번들 밖 모듈, dispatch.js가 부른다)
// 1) 목록에 새로 쓰러진 사람이 있으면 구급차를 부른다. 환자를 7 m쯤 지나 서서 뒷문이 환자를 향한다.
// 2) 구급대원 둘이 내린다. 한 사람은 가방을 들고 곧장 환자에게, 한 사람은 뒷문을 열고 들것을 꺼내 뒤따른다.
// 3) 곁에 앉아 응급처치를 하고, 들것에 옮겨 싣고, 밀고 돌아와 태우고, 문을 닫고 사이렌을 켠 채 떠난다.
// 4) 구급차는 119안전센터나 응급실 병원에서 온다(dispatch.js). 가까운 응급실을 아는 곳에서는 플레이어도 실려 간다: 들것에 누운 채 병원까지 가서(life/carried.js, 건너뛸 수 있다) 응급실(life/er-room.js)에서 치료받는다.
// 5) 플레이어에게는 큰 병원의 응급헬기(air-ambulance.js)가 더 빠르면 헬기가 온다. 내리면 여기의 순서를 그대로 쓰고(kit: 뒷문 대신 왼쪽 문), 못 내리면 줄로 끌어올린다.
//    그 밖의 곳에서는 현장에서 치료를 받고 일어난다(단순화). 들것은 빈 채로 돌아간다.
// 6) 병원에 닿으면 대원 둘이 내려 뒷문을 열고 들것을 꺼내 병원 문 앞(life/building-door.js)까지 밀고 간다. 거기서 응급실로 이어진다. 헬기는 옥상 헬기장에서 내린다.
// 실제 현장 처치는 10분 안팎이 걸린다. 여기서는 몇십 초로 줄였다.
import { createCrew, createWalker } from './emergency-crew.js';
import { witness } from '../life/witness.js';
import { doorway } from '../life/building-door.js';
import { wayIn } from './drive-in.js';
import { openVan, createStretcher, createBag, createGear, BED, FLOOR } from './ambulance-kit.js';

const { sin, cos, atan2, hypot, min, max, PI } = Math;
const WATCH = 500;                                  // 이 안에서 쓰러진 사람을 돌본다(m)
const TRIES = 8, PAUSE = 2.5, GIVE_UP = 90;         // 길을 못 찾으면 몇 번, 몇 초 간격으로 다시, 얼마 동안 포기하나
const HIGH = .84, LOW = .34, ABOARD = .30;          // 들것 높이: 밀 때, 옮겨 실을 때, 차 안
const CARE = 7, CARE_ME = 11;                       // 들것이 온 뒤의 처치(초), 플레이어의 처치(초)
const OUT = -(2.42 + .75 + BED / 2), IN = -1.16;    // 차 가운데에서 잰 들것 자리: 꺼낸 자리, 실은 자리
const WALK = 1.7, HURRY = 2.7, ROLL = 1.9;
const ROLL_IN = 32, PAD_WALK = 3.6;                   // 병원 문까지 들것을 미는 시간의 한도(초): 문이 더 멀면 그쯤에서 화면을 덮는다. 옥상 헬기장에서 미는 거리(m)
const ease = k => k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k;

/** 119 구급대원: 짙은 남색 옷에 주황 조끼와 반사 띠, 등판 119. 색과 모양은 추정이고 실제 표장은 넣지 않는다 */
export function medicWear(look, id, { shirt = '#1b2537', cloth = '#161d2b', vest = '#d2480f' } = {}) {
  const f = look.hashOf(id) & 256, p = look.archAvatar({ uuid: id, age: 27 + look.hashOf(id) % 20 }, f ? 'kr-office-f' : 'kr-office-m');
  delete p.trim;
  Object.assign(p, f ? { top: 'f-worker-top', legs: 'f-worker-legs', feet: 'f-worker-feet' } : { hair: 'm-crop', top: 'm-worker-top', legs: 'm-worker-legs', feet: 'm-worker-feet' });
  Object.assign(p.colors, { top: shirt, bottom: cloth, shoes: '#17181b' });
  return { profile: p, opts: { id, age: 30, gear: { gloves: '#3d6ea5', chest: ['name', 'radio', 'rescue', ['belt', '#141518']], sleeve: shirt,
    dye: { top: { [f ? 'White' : 'LightBrown']: shirt, Worker_Vest: vest, Worker_Yellow: '#dfe5e8' }, legs: { Brown: cloth, Brown_02: cloth, Brown2: '#11161f' } } } } };
}

/** 닥터헬기의 의사와 간호사: 빨간 비행복(추정) */
const flightWear = (look, id) => medicWear(look, id, { shirt: '#a3231d', cloth: '#8f1f1a', vest: '#b3271f' });
/** 응급헬기 조종사: 짙은 비행복(추정) */
const pilotWear = (look, id) => medicWear(look, id, { shirt: '#26352f', cloth: '#212e29', vest: '#2c3d36' });
const WOUNDED = 40; // 응급실에 닿을 때 플레이어의 체력(추정)

export function createService(c) {
  const { THREE, scene, st, dispatch, toast } = c, jobs = [], refused = new Map();
  const list = () => globalThis.__koopCasualties;
  const crew = createCrew(c), mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .72 });
  let look = 0, serial = 0;

  // 병원 이름, 실려 가기, 응급실은 필요할 때 받는다
  let ER = null, CR = null, ride = null; const er = () => ER ||= import('../life/er-room.js').then(m => m.createEr({ dispatch, toast })).catch(e => { ER = null; console.warn('[er]', e); });
  const carrying = () => CR ||= import('../life/carried.js').then(m => { ride = m.carry; }).catch(e => { CR = null; console.warn('[carried]', e); });
  // 응급헬기: 플레이어가 처음 쓰러졌을 때 받는다. 받지 못하면 구급차만 온다
  let AIR = null, air = null, airT = 0; const wings = () => AIR ||= import('./air-ambulance.js').then(m => { air = m.createAir({ ...c, crew, pilotWear }); }).catch(e => { console.warn('[air]', e); });
  const byAir = (e, now) => { if (!air) { wings(); airT ||= now; return now - airT < 4 ? 'wait' : null; } return air.propose(e, { noRoad: (refused.get(e.id)?.n || 0) >= 2 }); };
  // 이 자리에서 치료를 마치는 사람: 데려갈 병원을 모르는 곳의 플레이어
  const onSpot = job => job.e.who === 'player' && !job.ride;

  // ---- 부르기 ----
  // 곁의 시민이 보고 전화한다(life/witness.js). 아무도 없으면 조금 뒤에 안 보이는 사람이 신고한 것으로 친다(추정). 신고 목록이 멈춰도 LATE초 뒤에는 간다
  const since = new Map(), LATE = 30;
  function reported(e, now) {
    if (!since.has(e.id)) { if (since.size > 60) since.clear(); since.set(e.id, now); }
    const c = witness.call({ id: 'fallen:' + e.id, kind: 'fallen', to: 119, at: () => e, see: 45, near: 30, alone: e.who === 'player' ? 9 : 14 });
    return c.state === 'done' || now - since.get(e.id) > LATE;
  }
  function watch(now) {
    const C = list(); if (!C) return;
    const P = st.pos, D = C.down().filter(e => hypot(e.x - P.x, e.z - P.z) < WATCH && !((refused.get(e.id)?.until ?? 0) > now));
    D.sort((a, b) => (b.who === 'player') - (a.who === 'player') || a.t - b.t);
    for (const e of D) {
      if (!reported(e, now)) continue;
      const fly = e.who === 'player' ? byAir(e, now) : null; if (fly === 'wait') continue;
      if (!fly && !dispatch.free('ambulance')) return;
      const job = { id: 'amb' + ++serial, e, x: e.x, z: e.z, y: e.y, end: false, dt: 0, t: 0, people: [], scripts: [] };
      const back = { onStop: () => arrived(job), onEnd: (r, why) => over(job, why) };
      const run = fly ? air.call(e, fly, back) : dispatch.call({ kind: 'ambulance', x: e.x, z: e.z, y: e.y, along: -7, min: 3.2, reach: 170, ...back });
      if (!run) {
        const q = refused.get(e.id) || { n: 0 }; q.n += dispatch.why === 'road' ? 1 : 0; q.k = (q.k || 0) + 1; q.until = now + (q.n >= TRIES ? GIVE_UP : min(20, PAUSE * (1 + q.k / 3))); if (q.n >= TRIES) q.n = 0; refused.set(e.id, q);
        continue;
      }
      refused.delete(e.id); job.run = run; job.kit = run.kit || null; jobs.push(job);
      if (!C.claim(e.id, job.id)) { run.cancel(); continue; }
      job.base = hospital(job); job.ride = e.who === 'player' && !!job.base && !!run.goTo; if (job.ride) { er(); carrying(); }
      job.told = !!job.kit; if (job.kit) toast?.(fly.mode === 'land' ? '🚁 큰 병원에서 응급헬기가 출동했습니다. 가까운 빈터에 내립니다' : '🚁 큰 병원에서 응급헬기가 출동했습니다. 줄로 끌어올려 태웁니다');
    }
  }
  /** 환자를 데려갈 응급실: 병원에서 온 구급차면 그 병원, 119안전센터에서 왔으면 환자에게서 가장 가까운 곳. 없으면(다리 없는 섬) null */
  const hospital = job => job.run?.base?.kind === 'hospital' ? job.run.base : job.to ||= dispatch.nearest?.('hospital', job.e.x, job.e.z, 60000) || null;
  const alive = job => !job.end && list()?.of(job.e.key) === job.e && job.e.by === job.id;
  // 끝: 사람과 도구를 치운다. 실려 있던 환자는 병원으로 간 것으로 친다
  function over(job, why) {
    if (job.end) return;
    job.end = true; if (job.trip && !job.trip.over) { job.trip.end(why === 'stuck' ? 'stuck' : 'lost'); }
    const C = list(); if (C && C.of(job.e.key) === job.e && job.e.by === job.id) job.loaded ? C.finish(job.e.id, job.id, { away: !onSpot(job) && job.e.who !== 'player' }) : C.release(job.e.id, job.id);
    for (const m of job.people) m.remove();
    job.gear?.dispose(); job.van?.dispose(); job.bed?.dispose(); job.bag?.dispose();
    const i = jobs.indexOf(job); if (i >= 0) jobs.splice(i, 1);
    if (why === 'stuck' && job.e.who === 'player' && !job.done) toast?.('🚑 길이 막혀 구급차가 돌아갔습니다. 다시 부릅니다');
  }
  // 차를 연다: 뒷문, 들것, 가방
  function unpack(job) {
    const { run, kit } = job;
    job.van = kit ? kit.open() : openVan(THREE, scene, run.ag, mat, c.veil); job.bed = createStretcher(THREE, mat); job.bag = createBag(THREE, mat); job.gear = createGear(THREE, scene, mat, job.van, [job.bed.o, job.bag.o]);
    // 들것은 차 안에 접혀 있다. 좌표: b.x, b.z 가운데, b.y 바닥, b.yaw 머리 쪽, h 받침 높이, tuck 다리를 접은 정도
    job.b = Object.assign(createWalker(crew.env, { r: .42, turnRate: 2.6 }), { h: ABOARD, tuck: 1, inside: true });
    aboard(job, kit?.inn ?? IN); job.bag.o.visible = false; job.bed.o.visible = false;
  }
  function arrived(job) {
    const { run, kit } = job, m = run.ag.motion, dress = wearOf(job); list()?.near?.(job.e.id, job.id); unpack(job);
    const [[ax, az], [bx, bz]] = SEATS(job).map(q => run.place(...q)), yaw = m[9];
    if (kit?.scripts) { // 줄로 내려오는 한 사람
      job.m = crew.add({ id: job.id + '-b-' + (serial * 6131 % 991), dress, x: bx, z: bz, y: m[5], yaw }); job.people = [job.m];
      job.scripts = [kit.scripts(job, { alive, board, onBed, body, beside, walk, ready, treat: j => { list().treat(j.e.id, j.id); toast?.('🚁 구급대원이 응급처치를 하고 있습니다'); }, place: (j, p) => list().place(j.e.id, j.id, p), stow: closed })]; return;
    }
    job.a = crew.add({ id: job.id + '-a-' + (serial * 7919 % 997), dress, x: ax, z: az, y: m[5], yaw });
    job.m = crew.add({ id: job.id + '-b-' + (serial * 6131 % 991), dress, x: bx, z: bz, y: m[5], yaw });
    { const [ox, oz] = run.place(0, 0), sy = sin(yaw), cy = cos(yaw); // 들것이 나오는 자리는 돌아서 간다
      job.m.avoid = (x, z) => { const u = (x - ox) * sy + (z - oz) * cy, v = (x - ox) * cy - (z - oz) * sy; return u < -2.2 && u > -6.2 && Math.abs(v) < .7; }; }
    job.people = [job.a, job.m];
    job.scripts = [helper(job), medic(job)];
  }

  const wearOf = job => job.kit?.wear === 'doctor' ? flightWear : medicWear;

  // ---- 자리 ----
  const SEATS = job => job.kit?.seats || [[1.45, .75], [-1.45, .75]]; // 대원이 내리고 타는 자리
  const facing = job => job.run.ag.motion[9];
  // 차 축 위의 들것 자리(ahead: 차 가운데에서 앞으로 m)
  function aboard(job, ahead) {
    const { b, run, kit } = job, m = run.ag.motion, turn = kit ? ease(ahead - kit.inn + 1) : 0, /* 마지막 1 m에서 안쪽으로 돌아 눕는다 */ [x, z] = run.place(turn * (kit?.slip || 0), ahead), k = max(0, min(1, (ahead - OUT) / 1.0)); // 뒤 문턱에 걸리면서 다리가 접힌다
    b.x = x; b.z = z; b.yaw = facing(job) + turn * PI / 2; b.turned = turn > .02; b.v = 0; b.at = true; b.goal = null; b.ahead = ahead;
    const out = crew.env.height(x, z, m[5]), road = Number.isFinite(out) && Math.abs(out - m[5]) < 1 ? out : m[5];
    b.h = mix(HIGH, ABOARD, ease(k)); b.tuck = ease(k * 1.15); b.y = mix(road, m[5] + (kit?.floor ?? FLOOR), ease(k)); b.inside = k > 0;
  }
  // 환자 몸의 축: 발에서 머리 쪽 방향과 가슴 자리. e.x, e.z는 허리께다
  const body = e => { const hx = -sin(e.yaw), hz = -cos(e.yaw); return { hx, hz, x: e.x, y: e.y, z: e.z, cx: e.x + hx * .38, cz: e.z + hz * .38, head: atan2(hx, hz) }; };
  // 환자의 왼쪽이나 오른쪽 가운데 벽이 없고 차에서 가까운 쪽
  function sides(job, from) {
    const q = body(job.e), ok = crew.env.test(q.y, .3, crew.env.cars(q.x, q.z, 12)), score = s => { const x = q.cx + q.hz * .8 * s, z = q.cz - q.hx * .8 * s; return hypot(x - from.x, z - from.z) + (ok(x, z) ? 20 : 0); };
    return score(1) <= score(-1) ? 1 : -1;
  }
  const beside = (q, s, off, along = .38) => [q.x + q.hx * along + q.hz * off * s, q.z + q.hz * along - q.hx * off * s];

  // ---- 두 사람이 할 일. yield마다 한 프레임 ----
  const wait = function* (job, sec) { for (let t = 0; t < sec; t += job.dt) yield; };
  const walk = function* (job, m, x, z, o, limit = 45) { for (let t = 0; t < limit; t += job.dt) { if (m.go(x, z, o) && !m.down) return !m.lost; yield; } m.stop(); return false; };
  const ready = function* (m) { while (!m.ready || m.down) yield; };

  // 환자에게 먼저 가는 사람
  function* medic(job) {
    const { m, e } = job; yield* ready(m); yield* wait(job, .5);
    job.bag.o.visible = true; job.carry = true;
    const s = job.side = sides(job, m); let q = body(e);
    while (alive(job)) { // 환자가 밀려나면 따라간다
      q = body(e); const [x, z] = beside(q, s, .56);
      if (m.go(x, z, { speed: HURRY, near: .1, face: [q.cx, q.cz] }) && !m.down) break;
      yield;
    }
    if (alive(job)) {
      const far = hypot(m.x - q.cx, m.z - q.cz);
      if (far > 3.5) { job.away = true; if (e.who === 'player') toast?.('🚑 구급대원이 닿을 수 없는 곳입니다'); }
      else {
        list().treat(e.id, job.id); job.kneel = 0; if (e.who === 'player') toast?.('🚑 구급대원이 응급처치를 하고 있습니다');
        job.carry = false; const [bx, bz] = [m.x + q.hx * .62, m.z + q.hz * .62]; job.bag.o.position.set(bx, crew.env.height(bx, bz, m.y), bz); job.bag.o.rotation.y = m.yaw + .5;
        const me = onSpot(job);
        while (alive(job) && !(me ? job.kneel > CARE_ME : job.go)) {
          yield; if (m.down) { m.act(null); continue; }
          q = body(e); job.kneel += job.dt; m.face([q.cx, q.cz]);
          m.act('tend', { arg: { p: m.local(q.cx, q.y + .17, q.cz), press: job.kneel % 9 > 5.5 } });
        }
        m.act(null);
        if (me && alive(job)) { job.done = true; list().finish(e.id, job.id); toast?.('🚑 응급처치가 끝났습니다. 조심해서 움직이세요'); }
        else if (alive(job)) yield* lift(job);
      }
    }
    job.carry = true; job.left = true;
    // 들것 곁을 따라 돌아와 뒷문을 닫는 것을 돕고 옆문으로 탄다
    while (job.b && !job.b.inside && !job.stowed && !job.end) {
      const b = job.b, sd = job.side, tx = b.x + cos(b.yaw) * .72 * -sd, tz = b.z - sin(b.yaw) * .72 * -sd;
      if (job.bedOut) m.go(tx + sin(b.yaw) * .5, tz + cos(b.yaw) * .5, { speed: ROLL + .5, near: .5 }); else break;
      yield;
    }
    const [x, z] = job.run.place(...SEATS(job)[1]);
    yield* walk(job, m, x, z, { speed: WALK, near: .5, face: facing(job) });
    while (!job.stowed) yield;
    job.bag.o.visible = false; m.remove(); job.people.splice(job.people.indexOf(m), 1);
  }
  // 땅에서 들것으로: 두 사람이 양쪽에서 들어 옮기고 받침을 올린다
  function* lift(job) {
    const { a, m, b, e } = job, from = { x: e.x, y: e.y, z: e.z, yaw: e.yaw }, C = list(), m0 = [m.x, m.z]; job.lifting = true;
    for (let t = 0; t < 1.5 && alive(job); t += job.dt) {
      const k = ease(t / 1.5), up = sin(PI * min(1, t / 1.5)) * .10, to = onBed(job);
      C.place(e.id, job.id, { x: mix(from.x, to.x, k), y: mix(from.y, to.y, k) + up, z: mix(from.z, to.z, k), yaw: from.yaw });
      { const q = body({ ...to, yaw: from.yaw }), [x, z] = beside(q, job.side, .74, .2); m.hold = { x: mix(m0[0], x, k), z: mix(m0[1], z, k), yaw: atan2(q.cx - x, q.cz - z), v: 0 }; } // 받치고 함께 다가간다
      for (const p of [a, m]) p.act('push_bed', { arg: { p: p.local(mix(from.x, to.x, k), mix(from.y, to.y, k) + up + .12, mix(from.z, to.z, k)), wide: .26 } });
      yield;
    }
    if (alive(job)) { job.loaded = true; job.lifting = false; }
    m.hold = null; m.act(null); a.act(null);
  }
  const onBed = job => { const b = job.b; return { x: b.x, y: b.y + b.h + .035, z: b.z, yaw: b.yaw + PI }; };

  // 뒷문을 열고 들것을 다루는 사람
  function* helper(job) {
    const { a, b, e, van, run } = job, y = facing(job); yield* ready(a); yield* wait(job, .3);
    const [rx, rz] = run.place(.55, -3.15), [hx, hz] = run.place(0, 0);
    yield* walk(job, a, rx, rz, { speed: HURRY, near: .3, face: y });
    a.act('open_door', { side: 'R' }); yield* doors(job, 1);
    job.bed.o.visible = true; a.act(null);
    // 뒤에 선 차 때문에 꺼낼 자리가 없으면 들것 없이 간다
    let room = false; for (let t = 0; t < 5 && !room; t += job.dt) { room = free(job); if (!room) yield; }
    if (room && !job.away) {
      yield* slide(job, job.kit?.inn ?? IN, OUT, 1.9);
      job.bedOut = true;
      const q = body(e), s = -(job.side ?? sides(job, a));
      if (alive(job)) {
        const [tx, tz] = beside(q, s, .82, .05); yield* roll(job, tx, tz, q.head, () => alive(job) && !job.away);
        if (alive(job) && !onSpot(job) && !job.away) {
          if (hypot(b.x - q.x, b.z - q.z) < 2.4) {
            for (let t = 0; t < 1.1; t += job.dt) { b.h = mix(HIGH, LOW, ease(t / 1.1)); push(job); yield; }
            a.hold = null; const near = () => { const p = body(e); return beside(p, s, 1.42, .25); };
            { const [x, z] = near(); yield* walk(job, a, x, z, { speed: WALK, near: .3, face: [q.cx, q.cz] }, 8); }
            const t0 = job.kneel || 0; while (alive(job) && !((job.kneel || 0) > t0 + CARE)) yield;
            job.go = true; while (alive(job) && !job.loaded) yield;
            a.act(null); const [fx, fz] = foot(b); yield* walk(job, a, fx, fz, { speed: WALK, near: .25, face: b.yaw }, 8);
            for (let t = 0; t < 1.2; t += job.dt) { b.h = mix(LOW, HIGH, ease(t / 1.2)); push(job); yield; }
          } else job.go = true, job.away = true; // 곁에 들것을 둘 수 없다: 그 자리에서 처치한다
        } else if (onSpot(job)) while (alive(job) && !job.done && !job.away) { push(job); yield; }
      }
      const [ox, oz] = run.place(0, OUT); yield* roll(job, ox, oz, y, () => true);
      yield* slide(job, OUT, job.kit?.inn ?? IN, 2.1); job.bedOut = false;
    } else if (!onSpot(job)) { const t0 = job.t; while (alive(job) && !job.away && !((job.kneel || 0) > CARE + 4) && job.t < t0 + 70) yield; }
    a.hold = null; a.act(null);
    if (!job.loaded && alive(job) && !onSpot(job)) { list().finish(e.id, job.id); job.away = true; } // 태우지 못하면 현장에서 치료를 마친다
    { const [x, z] = run.place(.55, -3.15); yield* walk(job, a, x, z, { speed: WALK, near: .3, face: y }, 10); }
    a.act('open_door', { side: 'R' }); yield* doors(job, 0); a.act(null);
    job.bed.o.visible = false;
    if (job.ride && job.loaded && alive(job)) board(job); else if (job.loaded && alive(job)) { list().finish(e.id, job.id, { away: true }); er().then(q => q?.admit(e, hospital(job))); if (hypot(hx - st.pos.x, hz - st.pos.z) < 60) toast?.('🚑 환자를 태우고 병원으로 출발합니다'); }
    { const [x, z] = run.place(...SEATS(job)[0]); yield* walk(job, a, x, z, { speed: WALK, near: .5, face: y }, 15); }
    a.remove(); job.people.splice(job.people.indexOf(a), 1); job.stowed = true;
    while (job.people.length) yield;
    yield* wait(job, .6); closed(job);
  }
  // 모두 타고 문을 닫았다: 떠난다
  function closed(job) {
    const { run } = job; job.done = true; job.van.dispose(); job.van = null; for (const k of ['gear', 'bed', 'bag']) { job[k].dispose(); } if (job.trip && !job.trip.over) return leave(job);
    const to = job.loaded && hospital(job); run.release(to && to !== run.base ? { siren: true, home: to } : { siren: !!job.loaded });
  }
  // ---- 플레이어를 태우고 병원까지 ----
  // 문을 닫은 때부터 병원 앞에 설 때까지. 차 안의 몸은 보이지 않고 카메라는 차를 따라간다
  function board(job) {
    const { run, e } = job, C = list(); job.base = hospital(job); /* 보낸 곳은 길을 찾은 뒤에 정해진다 */ C.finish(e.id, job.id, { away: true }); C.setHp('player', WOUNDED);
    job.trip = ride?.({
      id: job.id, ag: run.ag, title: job.kit?.title || '구급차로 응급실에 가고 있어요', to: job.base, dist: job.kit?.dist || 9,
      pose: function () { if (job.unload) return { ...onBed(job), cam: job.kit ? facing(job) + .7 : job.b.yaw, visible: true, doing: { do: 'on_stretcher', still: true, lie: true, off: true } }; if (job.kit) return job.kit.pose(); const [x, z] = run.place(0, IN), m = run.ag.motion; return { x, y: m[5] + FLOOR + ABOARD, z, yaw: m[9], visible: false, doing: { do: 'on_stretcher', still: true, lie: true, off: true } }; },
      onEnd: why => arriveAt(job, why),
    }) || null;
    job.trip?.line(job.base.name); if (!job.trip) arriveAt(job, 'skip');
  }
  function leave(job) {
    const skip = () => { if (job.trip && !job.trip.over) job.trip.end('stuck'); };
    if (job.run.goTo(job.base, { along: 0, siren: true, onStop: () => { if (job.held || job.far || job.kit?.foot) job.trip?.end('there'); /* 다른 이야기가 이어받거나 내릴 차가 없다 */ else if (job.kit) unload(job); else job.scripts = [driveIn(job)]; }, onFail: skip }) === false) skip();
  }
  // ---- 병원 앞에서 내리기 ----
  // 문이 길에서 멀면 경내로 들어간다. 차를 연 뒤가 아니라서 step이 따로 돌린다
  function* driveIn(job) {
    const { run } = job, it = wayIn(c, run.ag, doorway(job.base, true) || job.base); let r, there = false; while (!(r = it.next()).done) yield;
    if (r.value && run.enter(r.value, () => { there = true; })) { job.trip?.left(false); for (let t = 0; t < 70 && !there; t += job.dt) yield; }
    unload(job);
  }
  function unload(job) {
    const { run, kit } = job, m = run.ag.motion, dress = wearOf(job); if (!job.trip || job.trip.over) return;
    unpack(job); job.unload = { t: 0, done: false }; job.carry = false; job.bed.o.visible = true; job.trip.title('병원에 도착했습니다'); job.trip.left(false); st.camDist = kit ? 9 : 6.5; // 옥상에서는 헬기 문 바깥에서 본다
    const [p, q] = SEATS(job).map(s => run.place(...s)), put = (k, [x, z]) => crew.add({ id: `${job.id}-${k}-in`, dress, x, z, y: m[5], yaw: m[9] });
    job.a = put('a', p); job.m = put('b', q); job.people = [job.a, job.m];
    if (kit) for (const w of [...job.people, job.b]) w.settle = () => {}; // 헬기장은 납작하다: 지붕 자료의 높이로 내려앉지 않게
    job.scripts = [wheel(job), follow(job)];
  }
  // 뒷문을 열고 들것을 꺼내 병원 문까지 민다
  function* wheel(job) {
    const { a, b, run, kit } = job, y = facing(job); yield* until(job, () => a.ready && !a.down, 6); yield* wait(job, .3);
    { const [x, z] = run.place(.55, -3.15); yield* walk(job, a, x, z, { speed: WALK, near: .3, face: y }, 12); }
    a.act('open_door', { side: 'R' }); yield* doors(job, 1); a.act(null); yield* until(job, () => free(job), 5);
    yield* slide(job, kit?.inn ?? IN, OUT, 2.1); job.bedOut = true; job.trip?.title('응급실로 들어가는 중');
    const gate = kit ? null : doorway(job.base) || job.base, way = kit ? run.place(0, OUT - PAD_WALK) : gate ? [gate.x, gate.z] : null, to = way && atan2(way[0] - b.x, way[1] - b.z);
    if (way && hypot(way[0] - b.x, way[1] - b.z) > 1) { const t0 = job.t; yield* roll(job, way[0], way[1], gate?.yaw != null ? gate.yaw + PI : to, () => job.t - t0 < ROLL_IN && !(b.at && b.goal)); } // 닿을 길이 없으면 갈 수 있는 데까지
    b.v = 0; if (a.hold) a.hold.v = 0; job.unload.done = true; hand(job); while (!job.end) yield;
  }
  // 들것 곁을 걷는 사람
  function* follow(job) {
    const { m, b, run } = job; yield* until(job, () => m.ready && !m.down, 6);
    { const [x, z] = run.place(-1.25, -3.6); yield* walk(job, m, x, z, { speed: WALK, near: .3, face: [b.x, b.z] }, 12); }
    while (!job.bedOut) { m.face([b.x, b.z]); yield; }
    while (!job.end) { const s = sin(b.yaw), k = cos(b.yaw), x = b.x + k * .74 + s * .35, z = b.z - s * .74 + k * .35; m.go(x, z, { speed: ROLL + .5, near: .3, face: job.unload.done ? [b.x, b.z] : b.yaw }); yield; }
  }
  const until = function* (job, f, sec) { for (let t = 0; t < sec; t += job.dt) { if (f()) return true; yield; } return false; };
  // 문 앞이다. 화면이 가려질 때까지 들것에 누워 있다가 응급실에서 이어진다
  function hand(job) {
    const { base, b, kit } = job; if (job.trip.over) return; if (kit) return job.trip.end('there');
    const covered = () => { job.handed = true; if (!job.trip.over) job.trip.end('there'); };
    er().then(q => q?.arrive({ base, at: [b.x, b.z], by: 'ambulance', covered })).then(ok => { if (!ok && !job.handed && !job.trip.over) job.trip.end('there'); });
  }

  // 'there' 병원 앞에 섰다, 'skip' 건너뛰었다, 'stuck' 길이 막혔다, 'lost' 플레이어가 떠났거나 차가 없어졌다
  function arriveAt(job, why) {
    const { run, base } = job, at = why === 'there' && !job.kit ? run.place(-2.1, -1) : null; // 내리는 자리: 차 오른쪽, 길가
    if (run.state !== 'end' && (job.unload || !job.van)) run.release({ siren: false }); else if (run.state !== 'end') job.loaded = false; // 아직 문을 닫는 중이면 대원들이 마저 하고 떠난다
    if (why === 'lost' || job.handed) return;
    er().then(q => q ? q.arrive({ base, at, by: job.kit?.by || 'ambulance' }) : st.mode === 'walk' && list()?.setHp('player', 80));
  }
  function* doors(job, to) { const from = job.van.open; for (let t = 0; t < 1.1; t += job.dt) { job.van.swing(mix(from, to, t / 1.1)); yield; } job.van.swing(to); }
  // 들것을 밀고 당기는 손: 발 쪽 손잡이
  const foot = b => [b.x - sin(b.yaw) * (BED / 2 + .17 + .50), b.z - cos(b.yaw) * (BED / 2 + .17 + .50)];
  function push(job, back = 1) {
    const { a, b } = job; if (a.down) { a.hold = null; return; }
    const [x, z] = foot(b), hx = b.x - sin(b.yaw) * (BED / 2 + .17), hz = b.z - cos(b.yaw) * (BED / 2 + .17);
    a.hold = { x, z, yaw: b.yaw, v: b.v * back }; a.act('push_bed', { arg: { p: a.local(hx, (b.inside ? a.y + max(.70, b.h + b.y - a.y) : b.y + b.h) + .08, hz) } });
  }
  function free(job) {
    const [x, z] = job.run.place(0, OUT), mine = job.run.ag.motion;
    const cars = crew.env.cars(x, z, 12).filter(q => hypot(q[0] - mine[4], q[1] - mine[6]) > .5), t = crew.env.test(mine[5], .35, cars), f = [sin(mine[9]), cos(mine[9])];
    return ![-.7, 0, .5].some(k => t(x + f[0] * k, z + f[1] * k));
  }
  function* slide(job, from, to, sec) {
    const { a, b } = job;
    aboard(job, from); { const [x, z] = foot(b), [sx, sz] = from < to ? [x, z] : job.run.place(...(job.kit?.pull || [0, -3.5])); yield* walk(job, a, sx, sz, { speed: WALK, near: .25, face: facing(job) }, 8); }
    const x0 = a.x, z0 = a.z;
    for (let t = 0; t < sec; t += job.dt) {
      const k = ease(t / sec), was = b.ahead; aboard(job, mix(from, to, k)); b.v = 0; const sp = (b.ahead - was) / max(1e-3, job.dt); b.v = Math.abs(sp); if (b.turned) { if (a.hold) a.hold.v = 0; } else push(job, 1); // 안에서 돌아가는 들것은 받침이 돌린다
      if (a.hold && !b.turned) { // 안쪽 깊이 있을 때는 문턱 밖에 서서 팔만 뻗는다
        const m = job.run.ag.motion, d = (a.hold.x - m[4]) * m[7] + (a.hold.z - m[6]) * m[8], over = d + 3.05;
        if (over > 0) { a.hold.x -= m[7] * over; a.hold.z -= m[8] * over; a.hold.v = 0; }
        const s = min(1, t / .4); a.hold.x = mix(x0, a.hold.x, s); a.hold.z = mix(z0, a.hold.z, s);
      }
      yield;
    }
    aboard(job, to);
  }
  // 들것을 목표까지 민다: 들것이 길을 찾아 가고 사람은 발 쪽에 붙어 걷는다. 다 와서 방향을 맞춘다
  function* roll(job, x, z, yaw, on) {
    const { b } = job; b.inside = false; b.h = HIGH; b.tuck = 0;
    for (let t = 0; t < 60 && on(); t += job.dt) {
      if (job.a.down) { b.v = 0; yield; continue; }
      b.go(x, z, { speed: ROLL, near: .22, face: yaw }); b.step(job.dt); push(job);
      if (b.at && Math.abs(atan2(sin(yaw - b.yaw), cos(yaw - b.yaw))) < .06) break;
      yield;
    }
    b.v = 0;
  }

  // ---- 한 프레임 ----
  function step(job, dt, addOb) {
    job.dt = dt; job.t += dt;
    const { run, b, bed, van, m, bag, e } = job;
    if (!job.told && !run.job && (run.plan || !run.away)) { // 어디서 오는지 정해지면 알린다
      job.told = true; const from = run.base?.name, by = witness.calls.get('fallen:' + e.id)?.by;
      if (e.who === 'player') toast?.(by ? from ? `🚑 지나가던 시민이 119에 신고해 ${from}에서 구급차가 출동했습니다. 잠시만 기다리세요` : '🚑 지나가던 시민이 119에 신고해 구급차가 출동했습니다. 잠시만 기다리세요'
        : from ? `🚑 ${from}에서 구급차가 출동했습니다. 잠시만 기다리세요` : '🚑 119 구급차가 출동했습니다. 잠시만 기다리세요');
    }
    if (job.trip) { if (!job.trip.over) { list()?.setHp('player', WOUNDED); job.trip.step(dt); if (run.left > 0 && !job.van && !job.unload) job.trip.left?.(run.left); } if (!job.van) { if (run.state === 'there' || run.state === 'enter') job.scripts[0]?.next(); return; } }
    if (run.state === 'drive') { // 환자가 일어나거나 사라졌으면 돌아간다
      if (!alive(job)) { job.end = true; jobs.splice(jobs.indexOf(job), 1); run.release(); return; }
      if (hypot(e.x - job.x, e.z - job.z) > 4) run.aim(job.x = e.x, job.z = e.z);
    }
    // 뒤따르던 차가 들것을 꺼낼 자리를 남기고 서게 한다
    if (!job.kit && (run.state === 'there' || run.left < 45)) { const [x, z] = run.place(0, -6.6); addOb?.(x, run.ag.motion[5], z, 1, 1, run); }
    if (!b) return;
    for (const s of job.scripts) if (!job.end) s.next();
    if (job.end || !job.van) return;
    bed.set(b.h, b.tuck); bed.o.position.set(b.x, b.y, b.z); bed.o.rotation.set(0, b.yaw, 0);
    if (job.bedOut && !b.inside) addOb?.(b.x, b.y, b.z, .8, 1, run);
    if (job.loaded && alive(job)) list().place(e.id, job.id, onBed(job));
    if (job.carry && !m.gone) { const s = sin(m.yaw), k = cos(m.yaw); bag.o.position.set(m.x - k * .30 + s * .04, m.y + .30, m.z + s * .30 + k * .04); bag.o.rotation.y = m.yaw + PI / 2; }
    van.step(); job.gear.step();
  }
  let room = null, roomT = 6; // 병원 자료가 있는 지역에서는 응급실에 걸어서도 들어간다
  return {
    jobs, crew, get air() { return air; }, get er() { return room; },
    frame(dt, now, addOb) {
      if (room) room.frame(); else if ((roomT -= dt) <= 0) { roomT = 5; if (ER || dispatch.bases?.('hospital')?.length) er().then(q => { room = q || null; }); }
      if ((look -= dt) <= 0) { look = 1; watch(now); mat.emissive.setRGB(1, .95, .86); mat.emissiveIntensity = .20 * (c.night?.() || 0); }
      for (const job of [...jobs]) { try { step(job, dt, addOb); } catch (err) { console.warn('[ambulance]', err); job.run.cancel(); } }
      air?.frame(dt); crew.frame(dt, addOb);
    },
    dispose() { for (const job of [...jobs]) over(job, 'cancel'); air?.dispose(); crew.dispose(); mat.dispose(); },
  };
}
