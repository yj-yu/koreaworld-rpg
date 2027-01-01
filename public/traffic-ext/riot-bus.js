// 경찰 기동대 버스 (번들 밖 모듈, pursuit.js가 ★ wanted.riot 이상이 처음 될 때 받는다).
// 걷거나 차를 세운 플레이어에게 버스 한 대가 사이렌을 켜고 와서 길가에 서고, 앞문으로 대원들이 한 명씩 이어서 뛰어내려 플레이어를 둘러싼다.
//   앞줄은 투명 방패를 들고 바짝, 뒷줄은 그 사이로 선다. 붙잡는 일은 순찰차 경찰관(police-foot.js)이 한다: 이 사람들은 길을 막을 뿐 때리거나 체포하지 않는다.
//   수배가 풀리거나 체포가 끝나거나 플레이어가 멀리 가면 버스 옆에 두 줄로 서서 차례로 타고, 모두 타면 문을 닫고 돌아간다.
//   대원도 주먹에 맞고 차에 치인다(emergency-crew.js). 부르고, 달리고, 세우는 일은 다른 출동 차와 같다(dispatch.js).
// 실제 기동대 버스에는 한 제대 서른 명쯤이 탄다. 나오는 단계(★3), 인원(wanted.riotCrew), 내리는 간격은 추정이다.
//
// Riot police bus: one bus comes for a player on foot from ★ wanted.riot on. The people pour out of the front door one after another and stand
// round the player, shields in front. They only bar the way. Then they queue along the bus, climb in, and it drives home.
//   createRiotBus(ctx) -> { frame(dt, now, addOb), people, phase, run, near, dispose }     ctx: dispatch.open()'s, with lifeText, spec (wanted), hidden()
//   phase  '' none | 'come' on its way | 'out' getting out and standing round | 'back' getting in | 'off' the bus is gone, whoever is left walks away
import { clear, createCrew } from './emergency-crew.js';
import { loadPerson, releaseCitizen, riotWear } from '../npc/citizen-double.js';
import { busGate, createGate } from '../carjack/door-spot.js';
import { casualties as CA } from '../life/casualties.js';

const { min, max, hypot, atan2, sin, cos, PI, floor, ceil, abs } = Math;
export const RULE = {
  wait: 5, again: 75, retry: 6,   // 단계가 되고 부르기까지, 다음 버스까지, 자리가 없어 다시 불러 보기까지(초)
  gap: .55, step: .55,            // 앞사람과의 간격, 발판을 내려오는 시간(초)
  ring: 2.9, second: 4.1, clear: 2.2, // 앞줄과 뒷줄의 반지름, 지나갈 때 플레이어와 띄우는 거리(m)
  run: 5.2, walk: 2.2,            // m/s
  leave: 70, gone: 9,             // 이만큼(m) 떨어진 채 이만큼(초) 지나면 거둔다
};
const SIDE = -1, FACES = 10;      // 앞문은 오른쪽. 헬멧 아래 얼굴은 열 명이 돌아가며 나온다

/** n명이 설 자리: [각도, 반지름, 방패를 드나]. from: 버스 쪽 각도. 먼저 내린 사람이 먼 쪽으로 돌아가 뒤에 내리는 사람의 길을 막지 않는다 */
export function ringOf(n, from = 0) {
  const front = min(n, max(4, ceil(n / 2))), out = [];
  for (let i = 0; i < n; i++) {
    const back = i >= front, m = back ? n - front : front, j = back ? i - front : i;
    const k = (j % 2 ? 1 : -1) * ceil(j / 2) / m;             // 0, 1, -1, 2, -2 ...
    out.push([from + PI + (k + (back ? .5 / m : 0)) * 2 * PI, back ? RULE.second : RULE.ring, !back]);
  }
  return out;
}

export function createRiotBus(c) {
  const { THREE, scene, dispatch } = c, st = c.st, crew = createCrew(c, { blows: () => 'officer' }), bench = [], door = createGate(THREE), root = new THREE.Group();
  root.name = 'riot-bus-door';
  const G = () => globalThis.__game || {}, W = () => G().traffic?.wanted, sfx = (k, x, z) => globalThis.__koopSfx?.cue?.(k, .5, x, z);
  let phase = '', run = null, gate = null, open = 0, t = 0, hot = 0, rest = 0, next = 0, sent = 0, far = 0, calm = 0, near = false, told = false, busy = null, cx = NaN, cz = NaN, slots = [], total = 20, last = null, lastN = 0;
  const count = () => max(1, c.lowSpec || G().mobile?.enabled ? c.spec?.riotCrewLow ?? 8 : c.spec?.riotCrew ?? 20);
  const player = () => st?.mode === 'drive' && st.car?.pos || st?.pos;

  // ---- 버스 안에서 기다리는 사람들: 몸을 미리 받아 두어 문이 열리면 바로 이어서 내린다 ----
  function seat(n) {
    while (bench.length < n) {
      const id = 'riot-' + bench.length % FACES, o = new THREE.Group(), q = { o, keep: true, own: true, pose: { gesture: 'none', yaw: 0 } };
      o.name = 'riot-officer'; bench.push(q); loadPerson(q, look => riotWear(look, id));
    }
  }
  const empty = () => { for (const q of bench.splice(0)) releaseCitizen(q); };

  // 앞차가 지나가는 동안 새 우회로를 거듭 찾으면 차가 서 있어도 출동 쪽의 정차 시계가 멈춘다.
  // 마지막 도로에서 앞문부터 현장까지 걸을 수 있을 때만 기존 도착 판정과 길가 주차를 기다린다.
  function waitOnFoot(r) {
    const { ag } = r, m = ag.motion, e = ag.edge, p = player();
    if (phase !== 'come' || !hot || !p || r.look || r.stage || e !== r.plan.e || e.ys || e.ring || ag.cv || ag._who !== 0 || m[1] >= .1) return false;
    // aim()은 18m 이상 이동했을 때만 갱신되므로 실제 사람도 같은 층, 보행 범위 안에 있어야 한다.
    const within = q => { const d = hypot(m[4] - q.x, m[6] - q.z); return d >= r.o.min && d < r.walk && abs(m[5] - q.y) < 3; };
    if (!within(r) || !within(p)) return false;
    const from = r.place(SIDE * 1.95, busGate(ag).z), blocked = crew.env.test(m[5], .3, crew.env.cars(...from, 8));
    return !blocked(...from) && clear(from, [p.x, p.z], blocked);
  }
  function call(P) {
    const r = dispatch.call({ kind: 'policecoach', x: P.x, z: P.z, y: P.y, along: 13, min: 9, reach: 150, wide: 240, onStop: stopped, onEnd: ended });
    if (!r) { rest = RULE.retry; return; }
    run = r; r.walk = 60; r.waitOnFoot = waitOnFoot; phase = 'come'; t = sent = far = 0; told = false; seat(count());
  }
  function stopped(r) {
    gate = busGate(r.ag); phase = 'out'; total = bench.length; last = r.ag; lastN = r.ag.spawnN; t = next = sent = far = 0; cx = NaN;
    const [x, z] = r.place(SIDE * 1.3, gate.z); sfx('door_open', x, z);
    if (bench.length) c.toast?.(c.lifeText('riotFoot', { n: bench.length }));
  }
  function ended(r) {
    if (run !== r) return;
    run = null; open = 0; door.shut(); root.removeFromParent(); empty(); busy = null; rest = RULE.again;
    phase = crew.list.length ? 'off' : ''; t = 0;
  }
  // 발판: u 0 문 안 .. 1 땅
  function onStep(m, u) {
    const b = run.ag.motion, [x, z] = run.place(SIDE * (.65 + 1.3 * u), gate.z), up = gate.floor * max(0, min(1, (1.55 - (.65 + 1.3 * u)) / .75));
    m.hold = { x, z, y: b[5] + up, yaw: b[9] - SIDE * -PI / 2 + (m.boards ? PI : 0), v: 1.3 / RULE.step };
  }
  function getOut() {
    const n = bench.shift(), i = sent++, m = crew.adopt(n, { id: 'riot-foot-' + i, x: run.ag.motion[4], y: run.ag.motion[5], z: run.ag.motion[6], yaw: run.ag.motion[9] });
    Object.assign(m, { slot: i, u: 0, boards: false, wait: 0, arg: { k: 0 } }); m.avoid = (x, z) => phase === 'out' && hypot(x - cx, z - cz) < RULE.clear;
    onStep(m, 0); m.o.position.set(m.hold.x, m.hold.y, m.hold.z); busy = m;
  }
  /** 플레이어 둘레의 자리들. 벽 속이거나 벽 너머면 안쪽으로 당기고, 그래도 안 되면 버스 쪽에 겹쳐 선다 */
  function place(P) {
    cx = P.x; cz = P.z; const n = count(), [bx, bz] = run ? run.place(0, 0) : [cx + 1, cz], from = atan2(bx - cx, bz - cz), wall = crew.env.test(P.y, .3, crew.env.cars(cx, cz, 12));
    slots = ringOf(n, from).map(([a, r, shield], i) => {
      for (const [turn, k] of [[0, 1], [0, .8], [.25, 1], [-.25, 1], [0, 1.35]]) {
        const x = cx + sin(a + turn) * r * k, z = cz + cos(a + turn) * r * k;
        if (!wall(x, z) && crew.env.open([cx, cz], [x, z], P.y)) return { x, z, shield };
      }
      const a2 = from + ((i % 7) - 3) * .22, r2 = 3.2 + floor(i / 7) * .9; return { x: cx + sin(a2) * r2, z: cz + cos(a2) * r2, shield };
    });
  }
  function round(m, P, lvl, dt) {
    const s = slots[m.slot % slots.length]; if (!s) return;
    const d = hypot(s.x - m.x, s.z - m.z), at = m.go(s.x, s.z, { speed: min(RULE.run, 1.4 + d * 1.6), near: .3, face: [P.x, P.z] }), set = at && d < 1;
    // 선 차들 사이에 갇혀 길을 못 찾았으면 잠시 뒤 다시 찾는다
    if (m.at && d > 1.5) { if ((m.wait += dt) > 1.5) { m.wait = 0; m.stop(); } } else m.wait = 0;
    m.arg.k += ((set ? 1 : 0) - m.arg.k) * .12;
    if (s.shield) m.act('shield_up', { side: 'L', arg: m.arg }); else m.act(set && lvl && m.slot % 2 ? 'baton_ready' : null);
  }
  /** 방패에 막힌다: 앞줄에 붙으면 조금씩 밀려난다. 사이로는 빠져나갈 수 있다 */
  function bar(dt) {
    if (st?.mode === 'drive' || st?.mode === 'fly' || st?.seat || st?.bike || !st?.pos || CA.of('player')) return;
    for (const m of crew.list) {
      if (m.down || m.hold || !m.at || !slots[m.slot % slots.length]?.shield || abs(m.y - st.pos.y) > 1) continue;
      const dx = st.pos.x - m.x, dz = st.pos.z - m.z, d = hypot(dx, dz); if (d > .62 || d < 1e-3) continue;
      const k = min(1, dt * 8) * (.62 - d) / d, q = { x: st.pos.x + dx * k, z: st.pos.z + dz * k }; c.coll?.push?.(q, .3, st.pos.y + .5); st.pos.x = q.x; st.pos.z = q.z;
    }
  }
  function board(dt) {
    const L = crew.list.filter(m => !m.down && !m.gone);
    // 버스 옆에 두 줄로: 문에 가까운 사람부터
    const [dx, dz] = run.place(SIDE * 2, gate.z); L.sort((a, b) => (b === busy) - (a === busy) || hypot(a.x - dx, a.z - dz) - hypot(b.x - dx, b.z - dz));
    L.forEach((m, i) => {
      m.act(m.arg.k > .02 || slots[m.slot]?.shield ? 'shield_up' : null, { side: 'L', arg: m.arg }); m.arg.k *= .9;
      if (m === busy) return;
      const [x, z] = i ? run.place(SIDE * (2.1 + .75 * (i % 2)), gate.z - .85 * ((i + 1) >> 1)) : [dx, dz], d = hypot(x - m.x, z - m.z);
      m.go(x, z, { speed: d > 12 ? 3.2 : RULE.walk, near: .4, face: run.ag.motion[9] }); m.wait += dt;
      if (!busy && !i && (d < .9 || m.at && d < 4 || m.wait > 45)) { busy = m; m.boards = true; m.u = 1; m.stop(); onStep(m, 1); }
    });
  }
  function frame(dt, now, addOb) {
    if (!dt) return;
    const P = player(), w = W(), lvl = w?.level || 0, away = P && run ? hypot(P.x - run.x, P.z - run.z) : 0, kept = !!dispatch.custody?.busy || !!CA.of('player');
    t += dt; if (rest > 0) rest -= dt; near = false;
    const slow = st?.mode === 'drive' ? abs(st.car?.speed || 0) < 3 : st?.mode === 'walk' || st?.mode === undefined;
    hot = lvl >= (c.spec?.riot ?? 9) && slow ? hot + dt : 0;
    if (!phase && P && hot > RULE.wait && rest <= 0 && !kept && !c.hidden?.() && !globalThis.__koopRoomHelp?.inside) call(P);
    if (run) {
      const a = run.ag; if (!run.suited && !run.away) run.suited = c.suit ? c.suit(a, 'police') : true;
      if (phase === 'come') {
        if (!told && !run.away && run.left < 260) { told = true; c.toast?.(c.lifeText('riot')); }
        if (P && run.state === 'drive' && hypot(P.x - run.x, P.z - run.z) > 18 && t > 2) { t = 0; run.aim(P.x, P.z); }
        if (!lvl && !kept) { calm += dt; if (calm > 2) run.cancel(); } else calm = 0;
      }
    }
    if (run && (phase === 'out' || phase === 'back')) {
      calm = lvl || kept ? 0 : calm + dt; far = P && hypot(P.x - run.ag.motion[4], P.z - run.ag.motion[6]) > RULE.leave ? far + dt : 0;
      if (phase === 'out' && (calm > 2 || far > RULE.gone)) { phase = 'back'; t = 0; for (const m of crew.list) m.wait = 0; }
      else if (phase === 'back' && lvl >= (c.spec?.riot ?? 9) && !far && crew.list.length) { phase = 'out'; cx = NaN; if (busy?.boards) busy.boards = false; }
      // 문: 여는 데 .8초
      const shut = phase === 'back' && !crew.list.some(m => !m.down) && t > 1; open = max(0, min(1, open + (shut ? -dt : dt) / .8));
      const b = run.ag.motion; root.position.set(b[4], b[5], b[6]); root.rotation.set(0, b[9] + PI, 0); if (!root.parent) scene.add(root); door.set(gate, open, { root });
      if (busy) {
        busy.u += (busy.boards ? -dt : dt) / RULE.step;
        if (busy.down || busy.gone) { busy.hold = null; busy = null; }
        else if (busy.u >= 1) { busy.hold = null; busy = null; }
        else if (busy.u <= 0 && busy.boards) { busy.remove(); busy = null; }
        else onStep(busy, busy.u);
      }
      if (phase === 'out') {
        next -= dt;
        if (!busy && bench.length && open >= 1 && next <= 0 && (bench[0].d || t > 6)) { getOut(); next = RULE.gap - RULE.step; }
        if (P && !(hypot(P.x - cx, P.z - cz) < .8)) place(P);
        for (const m of crew.list) { if (m.down || m === busy) continue; round(m, P, lvl, dt); if (hypot(m.x - P.x, m.z - P.z) < 30) near = lvl > 0; }
        if (!kept) bar(dt);
      } else { board(dt); if (shut && open <= 0) { sfx('door_close', b[4], b[6]); const r = run; r.release({ siren: false }); } }
    } else if (crew.list.length) { // 버스가 없어졌다: 흩어져 걸어가고, 안 보이면 사라진다
      if (busy) { busy.hold = null; busy = null; }
      for (const m of [...crew.list]) {
        if (m.down) continue; m.hold = null; m.act(slots[m.slot]?.shield ? 'shield_up' : null, { side: 'L', arg: m.arg }); m.arg.k *= .9;
        if (!m.off || m.at) { const a = P ? atan2(m.x - P.x, m.z - P.z) + ((m.slot * .618) % 1 - .5) : 0; m.off = [m.x + sin(a) * 18, m.z + cos(a) * 18]; } m.go(...m.off, { speed: 1.6, near: 1 });
        const d = P ? hypot(m.x - P.x, m.z - P.z) : 1e9; if (d > 150 || d > 35 && c.unseen?.(m.x, m.z, P.x, P.z)) m.remove();
      }
      if (!crew.list.length) phase = '';
    } else if (phase === 'off') phase = '';
    for (const m of [...crew.list]) if (m.away) m.remove(); // 병원으로 실려 갔다
    for (const m of crew.list) if (m.n?.d?.body) m.n.d.body.least = 2; // 스무 명이 한꺼번에 보이므로 세 번째 모습까지만 쓴다(한 명에 9천 삼각형)
    crew.frame(dt, addOb);
  }
  /** 다른 플레이어에게 알릴 것(online/riot-share.js): 버스, 문, 둘러싼 자리의 가운데, 밖에 있는 대원들의 자리 번호 */
  function share() {
    const P = player(), a = run && !run.away ? run.ag : last?.active && last.spawnN === lastN ? last : null, b = a?.motion, L = crew.list.filter(m => !m.gone && m.ready);
    const bus = b && P && hypot(b[4] - P.x, b[6] - P.z) < 280 ? [b[4], b[6], b[9]] : null; if (!P || !bus && !L.length) return null;
    return { bus, door: open > .3 ? phase === 'back' ? 2 : 1 : 0, few: total <= 8, at: cx === cx ? [cx, cz] : [P.x, P.z], here: L.reduce((n, m) => n | 1 << m.slot, 0), down: L.filter(m => m.down).slice(0, 2).map(m => m.slot) };
  }
  return {
    share, frame, get people() { return crew.list; }, get phase() { return phase; }, get run() { return run; }, get near() { return near; }, get aboard() { return bench.length; },
    dispose() { const r = run; run = null; r?.cancel(); door.shut(); root.removeFromParent(); empty(); crew.dispose(); phase = ''; },
  };
}
