// 사이렌 소리를 들은 보통 차가 길을 터 준다 (번들 밖 모듈, src/traffic/index.js가 부른다).
// 깜빡이를 켜고 옆으로 붙어 천천히 가거나 서고, 급한 차가 지나가면 반대쪽 깜빡이를 켜고 제자리로 돌아온다.
// 근거: 도로교통법 제29조 제4항, 제5항 (긴급자동차가 먼저 갈 수 있게 진로를 양보한다. 교차로에서는 교차로를 피해 멈춘다)와
// 소방청의 소방차 길 터주기 요령 (편도 1차로: 오른쪽 가장자리로 붙어 천천히 가거나 멈춘다. 편도 2차로: 2차로로 비킨다.
// 편도 3차로 이상: 1차로와 3차로로, 곧 왼쪽과 오른쪽으로 갈라져 가운데를 비운다).
// 꽉 막힌 줄은 차로를 바꿀 수 없으므로 1차로 차는 왼쪽으로, 나머지는 오른쪽으로 바짝 붙어 1차로와 2차로 사이를 연다(실제 차들이 하는 것과 같다).
// 들리는 거리, 반응 시간, 붙는 거리와 빠르기는 추정이다.
//
// Ordinary cars make way for a siren.
//   of(ag, e, n, sirs, v, dt) -> null when there is nothing to yield to, else
//       { by, near, side: -1 left, 1 right, 0 (it changes lane first), want: lane, cap: speed, over: may roll over the stop line, sig }
//   cross(ag, e, sp, sirs, dt) -> the speed on the other approaches of a junction a siren is about to enter: they wait at their stop line
//   place(ag, e, lt, n) -> metres from the road's line it moves to. It stops short of whatever stands beside it
//   creep(ag, sp, dt) -> a car that stands bumper to bumper rolls a little forward while it steers aside
//   mine(st, sirs, dt): adds the player's own vehicle while its siren is on
//   sig(ag, dt) -> the indicator while it returns to its lane after the siren has passed (0: none)
const { min, max, abs, sqrt, sign } = Math;
const HEAR = 90;       // 사이렌을 듣고 비키기 시작하는 거리 (m). 빨리 오는 차는 AWARE초 앞에서부터
const AWARE = 5;       // (s)
const NEAR = 45;       // 이 안에 들어오면 속도를 줄인다 (m)
const SLIP = 25;       // 급한 차가 이보다 멀면 아직 옆 차로로 옮길 수 있다 (m)
const PITCH = 2.35;    // 한쪽으로 몰려 선 차들의 중심 간격 (m)
const MOVE = 1.35;     // 차로 가운데에서 옆으로 붙는 최대 거리 (m). 편도 1차로에서는 길 가장자리까지
const SIDE = .3;       // 옆 차와 남기는 거리 (m)
const LEVEL = 3.5;     // 높이가 이보다 다르면 다른 층의 길이다 (m)
const BACK = 2.5;      // 돌아올 때 깜빡이를 켜는 시간 (s)
const ROLL = 1.6;      // 서 있던 차가 비키면서 앞으로 구르는 최대 거리 (m)
const ENTER = 3.5;     // 이 시간 안에 들어올 급한 차가 있으면 교차로를 비워 둔다 (s)
const HOLD = 12;       // 교차로 앞에서 기다려 주는 가장 긴 시간 (s)
const hash = n => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); };

export function createMakeWay({ laneMin, laneRight, obs, light }) {
  const R = { by: null, near: 0, side: 0, want: 0, cap: 0, over: false, sig: 0 };
  let facing = 1;
  /** 급한 차 o가 ag까지 오려면 남은 거리 (m). 지나갔거나 상관없는 길, 현장에 선 차면 Infinity. facing: 같은 쪽으로 가면 1, 마주 오면 -1 */
  function reach(ag, e, o) {
    const m = ag.motion, q = o.motion, oe = o.edge, hear = max(HEAR, q[1] * AWARE); facing = 1;
    if (o === ag || !oe && !o.me || o.quiet || o.wild || o.yard && !o.yard.path || o.pursuit && !o.me && (o.motion[1] < 1 || o.rb) || abs(q[5] - m[5]) > LEVEL) return Infinity;
    const behind = -(ag.len + o.len) / 2 - .5; let d;
    if (oe && oe === e && !o.cv && !o.fr) d = m[0] - q[0];
    else if (oe && !o.fr && o.nf === oe && o.nx === e && (o.cv || oe.L - q[0] < hear)) d = max(0, oe.L - q[0]) + m[0]; // 다음에 들어설 길
    else {
      const c = m[7] * q[7] + m[8] * q[8]; if (abs(c) < .6 || c < 0 && (e.sep || e.ow || e.ys)) return Infinity; // 나뉘지 않은 길에서는 마주 오는 차도 비킨다
      const dx = m[4] - q[4], dz = m[6] - q[6]; d = dx * q[7] + dz * q[8]; if (abs(dx * q[8] - dz * q[7]) > 9 + max(0, d - 40) * .1) return Infinity;
      facing = sign(c);
    }
    return d < behind || d > hear ? Infinity : d;
  }
  const fresh = () => ({ by: null, t: 0, side: 0, back: 0, from: 0, roll: 0, to: 0, held: 0, over: false });
  function of(ag, e, n, sirs, v, dt) {
    let by = null, best = Infinity, face = 1;
    if (sirs.length && !ag.towed && !ag.hl && !e.ring) for (const o of sirs) { const d = reach(ag, e, o); if (d < best) { best = d; by = o; face = facing; } }
    let w = ag.mw;
    if (!by) { if (w?.side) { w.back = BACK; w.from = w.side; w.side = 0; } if (w) w.by = null; return null; }
    w ||= ag.mw = fresh();
    if (w.by !== by) { w.by = by; w.t = w.side ? 0 : .3 + hash(ag.slot + (ag.spawnN || 0) * 7) * 1.2; w.roll = 0; } // 알아차리는 시간은 사람마다 다르다
    if ((w.t -= dt) > 0) return null;
    const m = ag.motion, q = by.motion, one = n < 2;
    R.by = by; R.near = best; R.want = ag.lane; R.cap = Infinity; R.over = false;
    if (ag.cv || e.L < 45) { w.side = R.side = R.sig = 0; return R; } // 도는 중이거나 교차로에 낀 짧은 길: 서지 않고 빠져나간다
    // 달리고 있고 급한 차가 아직 멀면 차로를 옮긴다: 편도 2차로는 2차로로, 3차로 이상은 가운데 차로를 비운다
    const to = one || face < 0 ? ag.lane : n === 2 ? 1 : ag.lane === 1 ? 2 : ag.lane;
    if (to !== ag.lane && best > SLIP && v > 3 && !w.side) R.want = to;
    let side = one || face < 0 || ag.lane > 0 ? 1 : -1;
    if (!one && face > 0 && best < 30 && !by.cv) { const d = (m[6] - q[6]) * q[7] - (m[4] - q[4]) * q[8]; if (abs(d) > (ag.wid + by.wid) / 2 - .4) side = sign(d); else if (w.side) side = w.side; } // 이미 옆 틈으로 오고 있으면 그 틈을 넓힌다
    R.side = R.want === ag.lane ? side : 0;
    if (w.side !== R.side) { w.side = R.side; w.roll = 0; }
    if (R.side) w.back = 0;
    // 다가오는 동안 천천히 간다. 급한 차가 바로 뒤에서 막혀 서 있으면 멈추지 않고 앞으로 빠진다
    if (best < NEAR && ag.bx < 0 && !ag.cv && !(face > 0 && q[1] < 2 && best < 15)) R.cap = e.c === 0 ? 16 : one ? best < 22 && q[1] > v + 1.5 ? 1.5 : 5 : face < 0 ? Infinity : 5;
    R.over = w.over = face > 0 && best < NEAR && !!R.side && v < 5 && q[1] < 5; // 정지선은 급한 차가 막혀 있을 때만 조금 넘는다
    R.sig = R.side < 0 ? 1 : 2;
    return R;
  }
  /** 급한 차가 들어오는 신호 교차로에는 다른 쪽 길의 차가 녹색이어도 들어가지 않고 정지선에서 기다린다. 이미 들어선 차는 그대로 빠져나간다 */
  function cross(ag, e, sp, sirs, dt) {
    const E = e.el, m = ag.motion, d = e.L - m[0] - ag.len / 2 - (e.sr ?? 12); if (ag.bx === E || d < -1 || d > 60) return sp;
    for (const o of sirs) {
      const oe = o.edge, q = o.motion;
      if (o.me) { const L = light(E), dx = L[0] - q[4], dz = L[1] - q[6], a = dx * q[7] + dz * q[8]; if (abs(m[7] * q[7] + m[8] * q[8]) > .7 || abs(q[5] - m[5]) > LEVEL || a < -12 || a > 20 + q[1] * ENTER || abs(dx * q[8] - dz * q[7]) > 14) continue; }
      else if (o === ag || !oe || oe === e || o.quiet || o.wild || o.yard || o.pursuit && (q[1] < 1 || o.rb) || o.bx !== E && !(oe.el === E && oe.L - q[0] < 20 + q[1] * ENTER) || oe.el === E && oe.ea === e.ea && oe.dx1 * e.dx1 + oe.dz1 * e.dz1 > .8) continue;
      if (m[1] * m[1] > 9 * max(0, d + 1)) return sp; // 이미 세울 수 없다
      const w = ag.mw ||= fresh(); if ((w.held += dt) > HOLD) return sp; // 급한 차가 막혀 오래 못 들어오면 다시 간다
      return min(sp, sqrt(5 * max(0, d)));
    }
    if (ag.mw) ag.mw.held = 0; return sp;
  }
  /** 옆에 있는 것에 닿지 않고 옮길 수 있는 자리 */
  function room(ag, lt) {
    const m = ag.motion, d = lt - ag.lo; if (abs(d) < .01) return lt;
    const s = sign(d); let free = abs(d);
    obs(m[4], m[6], ag.len / 2 + 7, o => {
      if (o.ref === ag || o.kind === 4 || abs((o.y ?? m[5]) - m[5]) > LEVEL) return;
      const dx = o.x - m[4], dz = o.z - m[6], a = dx * m[7] + dz * m[8], l = (dz * m[7] - dx * m[8]) * s; if (l <= 0) return;
      const q = !o.kind && o.ref?.motion, c = q ? abs(q[7] * m[7] + q[8] * m[8]) : 1, n = q ? abs(q[7] * m[8] - q[8] * m[7]) : 0, L = q ? o.ref.len || 4.7 : o.kind === 3 ? 4.8 : (o.r || .5) * 2, W = q ? o.ref.wid || 1.9 : o.kind === 3 ? 2 : (o.r || .5) * 2;
      if (abs(a) < (ag.len + L * c + W * n) / 2 + .3) free = min(free, max(0, l - (ag.wid + W * c + L * n) / 2 - SIDE));
    });
    return ag.lo + s * free;
  }
  function place(ag, e, lt, n) {
    const w = ag.mw, s = ag.motion[0], wid = ag.wid; if (!w?.side || ag.lo !== ag.lo) return lt;
    if (w.side > 0) { const hi = laneRight(e, s) - wid / 2 - .3; lt = max(lt, min(hi - max(0, n - 1 - ag.lane) * PITCH, n < 2 ? hi : lt + MOVE)); }
    else { const lo = laneMin(e, wid, s) + ag.lane * PITCH; lt = min(lt, max(lo, lt - MOVE)); }
    return w.to = room(ag, lt);
  }
  /** 줄에 선 차는 옆으로 미끄러지지 않는다: 앞에 틈이 있으면 핸들을 꺾어 조금 굴러 나가며 비킨다 */
  function creep(ag, sp, dt) {
    const w = ag.mw, m = ag.motion; if (!w?.side || sp > .7 || w.roll > ROLL || !(abs(w.to - ag.lo) > .12)) return sp;
    const e = ag.edge, d = e.el >= 0 && !w.over ? e.L - m[0] - ag.len / 2 - (e.sr ?? 12) : 9; if (d > -1 && d < .4) return sp;
    let free = 9; const s = w.side;
    obs(m[4] + m[7] * 4, m[6] + m[8] * 4, ag.len / 2 + 5, o => {
      if (o.ref === ag || o.kind === 4 || abs((o.y ?? m[5]) - m[5]) > LEVEL) return;
      const dx = o.x - m[4], dz = o.z - m[6], a = dx * m[7] + dz * m[8], l = dz * m[7] - dx * m[8]; if (a <= 0) return;
      const q = !o.kind && o.ref?.motion, c = q ? abs(q[7] * m[7] + q[8] * m[8]) : 1, n = q ? abs(q[7] * m[8] - q[8] * m[7]) : 0, L = q ? o.ref.len || 4.7 : o.kind === 3 ? 4.8 : (o.r || .5) * 2 + 1, W = q ? o.ref.wid || 1.9 : o.kind === 3 ? 2 : (o.r || .5) * 2 + 1;
      if (abs(l - s * .3) < (ag.wid + W * c + L * n) / 2 + .35) free = min(free, a - (ag.len + L * c + W * n) / 2);
    });
    if (free < .8) return sp;
    w.roll += m[1] * dt; return max(sp, min(.7, free - .6));
  }
  /** 다 지나갔다: 제자리로 돌아오는 동안 그쪽 깜빡이 */
  function sig(ag, dt) { const w = ag.mw; if (!(w?.back > 0)) return 0; w.back -= dt; return w.from > 0 ? 1 : 2; }
  /** 플레이어가 사이렌을 켜고 모는 긴급차. 15초 넘게 서 있으면(현장) 없는 것으로 친다 */
  const me = { me: true, pursuit: true, active: true, edge: null, len: 5.4, wid: 2, lo: 0, motion: new Float64Array(14), still: 0 };
  function mine(st, sirs, dt) {
    const c = st?.mode === 'drive' && globalThis.__game?.fleet?.sirenOn && st.car; if (!c?.pos) { me.still = 0; return; }
    const m = me.motion; m[1] = max(0, c.speed || 0); m[4] = c.pos.x; m[5] = c.pos.y; m[6] = c.pos.z; m[7] = -Math.sin(c.yaw); m[8] = -Math.cos(c.yaw);
    me.still = m[1] < .5 ? me.still + dt : 0; if (me.still < 15) sirs.push(me);
  }
  return { of, cross, mine, place, creep, sig, reach };
}
