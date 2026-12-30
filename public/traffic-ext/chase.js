// 차로 달아나는 플레이어를 어떻게 세우는가 (번들 밖 모듈, pursuit.js가 부른다). 차를 실제로 모는 일은 pursuit.js drive가 맡고, 여기서는 할 일과 설 자리만 정한다.
//
// 순찰차
//   ''      아직 아무도 따라붙지 않았다. 멀리서 오는 동안에는 멈추라고 하지 않는다
//   'call'  한 대가 바로 뒤에 붙으면 확성기로 멈추라고 한다. RULE.gap초마다 RULE.calls번. 그동안은 앞지르거나 밀지 않고 뒤에 늘어선다
//   'box'   마지막 고지 뒤에도 서지 않았다. 뒤에서 살살 밀고(PIT) 여럿이 앞, 뒤, 옆을 나눠 맡아 가둔다. 달아난 시간만큼 ★이 오른다(wanted.flee)
//   고지가 끝나기 전에 서면(★ wanted.talk 까지) 순찰차가 뒤에 서고 halt가 생긴다: 경찰관이 내려 이야기하고 벌금을 받는다(traffic-stop.js)
// 경찰특공대 장갑차
//   고지 없이 들이받아 차를 부순다. charge 달려든다 -> 맞았거나 빗나가면 fall(앞서 달리는 차 뒤로 물러남), back(뒤로 물러남), away(지나쳐 간 뒤 돌아섬) -> 다시 charge
//   달려드는 동안 순찰차는 비켜 준다
// 시간, 거리, 속도는 모두 게임을 위한 추정이다.
import { sayAt } from '../npc/speech-bubble.js';
const { min, max, abs, hypot, sqrt } = Math;

export const RULE = {
  calls: 3, gap: 5,                 // 멈추라는 고지 횟수와 간격(초)
  behind: 26, beside: 7, tail: .6,  // 뒤에 붙은 것으로 치는 거리(m), 옆으로 어긋난 거리(m), 그렇게 달린 시간(초)
  hear: 55,                         // 이 안에 순찰차가 있어야 고지 시간이 간다(m)
  still: 1.2, park: 10,             // 선 것으로 치는 속력(m/s), 뒤에 설 자리가 없으면 이만큼 기다렸다가 가까운 차가 맡는다(초)
  bolt: 3, left: 16,                // 이야기 도중 달아난 것으로 치는 속력(m/s)과 거리(m)
  pinned: 4,                        // 두 대 넘게 붙어 이보다 느리면 갇힌 것이다(m/s)
  near: 80,                         // 이 안의 순찰차끼리 자리를 나눈다(m)
  nudge: [2.2, 1.3], push: 2.5,     // 뒤에서 미는 시간과 떨어지는 시간(초), 밀 때 더 내는 속력(m/s)
};
export const RAM = { top: 38, run: 26, room: 90, over: 9, back: 6 }; // 최고 속력(m/s), 다시 달려들 거리(m), 순찰차가 비켜 주는 거리(m), 물러나는 시간의 끝(초), 물러나는 속력(m/s)

// 플레이어 차를 기준으로 한 자리 [앞, 왼쪽(-) 오른쪽(+)]. 순찰차가 많을수록 뒤 자리까지 채운다
export const SLOTS = [['rear', -4.6, 0], ['front', 6, 0], ['left', .3, -2.1], ['right', .3, 2.1], ['rear2', -10, 0], ['front2', 12.5, 0], ['rearL', -8.5, -3], ['rearR', -8.5, 3], ['rear3', -16, 0]];

export function createChase({ cops, T, lifeText = k => k, onToast, panel = () => {}, WS = {} }) {
  let phase = '', n = 0, callT = 0, tail = 0, still = 0, fled = 0, own = false, halt = null, calm = false, assignT = 0, closed = false;
  let px = 0, pz = 0, fx = 0, fz = 1, vp = 0, vx = 0, vz = 0, lvl = 0, car = null, on = false;
  const slots = new Map(), rams = new Map();
  const talk = () => WS.talk ?? 2;
  const show = o => { if (o) { own = true; panel(o); } else if (own) { own = false; panel(null); } };
  const along = m => (m[4] - px) * fx + (m[6] - pz) * fz, side = m => (m[4] - px) * -fz + (m[6] - pz) * fx, dist = m => hypot(m[4] - px, m[6] - pz);
  const ready = a => a.kind === 'police' && a.active && a.pursuit && !a.rb && !a.skid && !a.ofc;
  // 확성기로 하는 말은 가장 가까운 순찰차 위에. 뒤에 있어 보이지 않으면 위쪽 한 줄로
  function say(k) {
    let by = null; for (const a of cops) if (ready(a) && (!by || dist(a.motion) < dist(by.motion))) by = a;
    sayAt(lifeText('stopCall' + k), () => by?.active ? { x: by.motion[4], y: by.motion[5] + 2.2, z: by.motion[6] } : null, onToast, 'must', by);
    globalThis.__koopSfx?.cue?.('horn', .3, px, pz, { late: true });
  }
  function reset() { show(null); phase = ''; n = callT = tail = still = fled = 0; calm = closed = on = false; halt = null; slots.clear(); rams.clear(); }
  function refuse(k = 'stopRefused') { phase = 'box'; calm = false; fled = 0; show(null); onToast?.(lifeText(k)); }

  /** 둘러쌀 때: 고지를 다 어겼거나, 벌금으로 끝날 단계가 아닌 사람이 섰다 */
  const round = () => phase === 'box' || lvl > talk() && vp < 2.5;
  /** 가까운 순찰차끼리 자리를 나눈다. 지금 맡은 자리를 조금 더 좋아해 자리를 자주 바꾸지 않는다 */
  function assign() {
    const free = cops.filter(a => ready(a) && a.fr && dist(a.motion) < RULE.near), was = new Map(slots); slots.clear();
    if (!round() || calm) { free.sort((a, b) => dist(a.motion) - dist(b.motion)).forEach((a, i) => slots.set(a, i)); return; }
    for (const [name, f, r] of SLOTS.slice(0, free.length)) {
      let best = 0, bc = Infinity;
      free.forEach((a, i) => { const c = hypot(along(a.motion) - f, side(a.motion) - r) - (was.get(a) === name ? 7 : 0); if (c < bc) { bc = c; best = i; } });
      slots.set(free.splice(best, 1)[0], name);
    }
    const at = q => [...slots].some(([a, s]) => s === q && abs(along(a.motion) - SLOTS.find(k => k[0] === q)[1]) < 4 && abs(side(a.motion)) < 3);
    closed = at('rear');
  }
  const charging = () => { for (const [a, q] of rams) if (a.active && a.pursuit && q.s === 'charge' && dist(a.motion) < RAM.room) return true; return false; };

  /** 매 프레임. o: { lvl, car 모는 차(없으면 null), road 도로 위의 차를 모는 중, x, z, fx, fz 차 머리 쪽, vx, vz, sees 경찰이 보고 있다, wanted } */
  function step(dt, o) {
    lvl = o.lvl; car = o.car;
    if (!lvl) { if (phase || own || halt || tail || rams.size) reset(); return; }
    px = o.x; pz = o.z; vx = o.vx; vz = o.vz; vp = hypot(vx, vz); on = !!car && o.road && !car.wrecked;
    if (vp > 6) { fx = vx / vp; fz = vz / vp; } else { fx = o.fx; fz = o.fz; }
    if ((assignT -= dt) <= 0) { assignT = .6; assign(); }
    if (phase === 'box' && o.sees && vp > RULE.bolt) { // 멈추라는데도 달아난 시간만큼 ★이 오른다
      const need = WS.flee?.[lvl] || 0; fled += dt;
      if (need && fled >= need) { fled = 0; o.wanted?.add?.(1, lifeText('rFlee')); }
    }
    if (halt) { stopped(o); return; }
    if (!on) { calm = false; tail = still = 0; show(null); return; }
    still = vp < RULE.still ? still + dt : 0;
    if (phase === 'box') { calm = false; show(null); return; }
    let lead = null, best = Infinity, near = Infinity;
    for (const a of cops) {
      if (!ready(a)) continue;
      const m = a.motion, d = dist(m), f = along(m); near = min(near, d);
      const back = f < 0 && d < RULE.behind && abs(side(m)) < RULE.beside && m[7] * fx + m[8] * fz > .5;
      if (back && d < best) { best = d; lead = a; }
    }
    calm = lvl <= talk() && still > .5;
    if (!phase) {
      tail = lead ? tail + dt : max(0, tail - dt);
      if (tail > RULE.tail) { phase = 'call'; n = 1; callT = 0; say(1); }
    } else if (vp >= RULE.still && near < RULE.hear) {
      callT += dt;
      if (callT >= RULE.gap) { if (n < RULE.calls) { n++; callT = 0; say(n); } else { refuse(); return; } }
    }
    if (calm) {
      const by = lead && lead.motion[1] < .4 && best > 5.5 && best < 18 ? lead : still > RULE.park ? cops.find(a => ready(a) && a.motion[1] < .4 && dist(a.motion) < 20) : null;
      if (by) { halt = { ag: by, spawn: by.spawnN, lvl, x: px, z: pz, over: false }; show(null); return; }
    }
    if (!phase) show(null);
    else if (calm) show({ up: true, title: '차를 세웠습니다', line: '경찰차가 뒤에 섭니다. 그대로 기다리세요' });
    else show({ up: true, title: `경찰이 멈추라고 합니다 (${n}/${RULE.calls})`, line: lvl <= talk() ? '지금 세우면 벌금만 내고 끝납니다' : '차를 세우면 체포됩니다', k: 1 - callT / RULE.gap });
  }
  // 세운 뒤 경찰관과 이야기하는 동안. 끝내는 것은 traffic-stop.js가 finish로 알린다
  function stopped(o) {
    calm = lvl <= talk(); still = 0;
    if (halt.over) { halt = null; calm = false; return; }
    if (!calm || hypot(px - halt.x, pz - halt.z) > RULE.left || on && vp > RULE.bolt && hypot(px - halt.x, pz - halt.z) > 4) {
      halt.over = true; halt.why = 'fled'; halt = null; refuse('stopFled'); o.wanted?.add?.(1, lifeText('rFlee'));
    }
  }

  // 마주 오는 순찰차는 정면으로 부딪치지 않는다. 멀면 천천히 돌아서 앞에서 기다리고, 가까우면 길을 비켜 선다
  const meet = (f0, r0, sd) => f0 > 12 + vp * 3.5 ? { f: f0, r: r0, push: 0, touch: false, stop: false, cap: 8 } : { f: f0, r: sd * max(4.5, abs(r0)), push: 0, touch: false, stop: true, cap: abs(r0) > 3.2 ? 0 : 7 };

  /** 순찰차가 갈 자리: { f 앞(m), r 오른쪽(m), push 더 내는 속력, touch 닿아도 된다, stop 서는 자리, cap 최고 속력 } */
  function slot(ag, m) {
    const s = slots.get(ag), f0 = along(m), r0 = side(m), sd = r0 < 0 ? -1 : 1;
    if (halt || calm) {
      // 이미 뒤에 붙어 온 차는 제 순서의 자리를 지나쳤어도 그 자리에 선다. 예전에는 두 번째 자리로 가려고 길에서 돌아 나갔다
      const f = -(10 + (+s || 0) * 7.5), here = f0 > -5 || f0 > f && abs(r0) < 3 && m[7] * fx + m[8] * fz > .8;
      return here ? { f: f0, r: r0, push: 0, touch: false, stop: true, cap: 0 } : { f, r: 0, push: 0, touch: false, stop: true, cap: Infinity };
    }
    if (vp > 6 && f0 > 0 && m[7] * fx + m[8] * fz < -.2) return meet(f0, r0, sd); // 맞은편에서 오는 차
    if (!round()) { const i = +s || 0; return { f: -(9 + vp * .55 + i * 9), r: f0 > -6 ? sd * 4.4 : i % 2 ? 3 : 0, push: 0, touch: false, stop: vp < 2.5, cap: Infinity }; }
    const q = SLOTS.find(k => k[0] === s), slow = vp < 2.5;
    if (!q) return { f: -20 - vp * .4, r: sd * 2, push: 0, touch: false, stop: slow, cap: Infinity };
    let [, f, r] = q, push = 0, cap = Infinity, touch = !/\d|L|R/.test(s);
    if (charging()) return { f: f > 2 ? 18 + vp * .5 : -17 - (f < -9 ? 7 : 0), r: r * 2.5 + (r ? 0 : sd * 3), push: 0, touch: false, stop: slow, cap: Infinity };
    if (slow) return { f: s === 'rear' ? -5.2 : s === 'front' ? 5.4 : f, r, push: 0, touch, stop: true, cap };
    if (s === 'rear') {
      if (f0 > -2) { r = sd * 3.2; touch = false; }
      else if (T() % (RULE.nudge[0] + RULE.nudge[1]) < RULE.nudge[0]) { f = -4.1; r = sd * .85; push = abs(f0) < 12 ? RULE.push : 0; } else f = -7.5;
    } else if (f > 2) { // 앞을 막을 차는 옆으로 앞지른 뒤에 앞으로 들어가고, 뒤가 닫히면 천천히 세운다
      f += vp * .12; if (f0 < (abs(r0) < 1.6 ? 3.6 : 5.6)) { r = sd * 3.1; touch = false; push = 3; } else if (abs(r0) < 1.8 && f0 < 14 + vp * .3) cap = vp * (closed ? .72 : .92);
    } else if (abs(r) > 1 && f > -2) { if (f0 < -3) { r = Math.sign(r) * 3.2; touch = false; } else if (closed) { r *= .88; push = .5; } }
    return { f, r, push, touch, stop: false, cap };
  }

  /** 장갑차가 할 일: { x, z 갈 자리, v 속력, touch, back 뒤로 물러나는 속력 } */
  function ram(ag, m, dt, blocked) {
    let q = rams.get(ag); if (!q || q.spawn !== ag.spawnN) rams.set(ag, q = { spawn: ag.spawnN, s: '', t: 0, near: Infinity, hits: ag.bump || 0, stuck: 0 });
    const d = dist(m), dx = px - m[4], dz = pz - m[6], ahead = dx * m[7] + dz * m[8], v = m[1], to = s => { q.s = s; q.t = 0; q.near = Infinity; q.stuck = 0; };
    q.t += dt;
    const again = () => to(vp > 7 && ahead > 0 && (vx * m[7] + vz * m[8]) > vp * .5 ? 'fall' : ahead > 0 ? 'back' : 'away');
    if (!q.s) to(d < RAM.run * .7 && v < 6 ? 'back' : 'charge');
    if (q.s === 'charge') {
      q.near = min(q.near, d); q.stuck = v < 1.2 && q.t > 1 ? q.stuck + dt : 0;
      if ((ag.bump || 0) !== q.hits) { q.hits = ag.bump || 0; again(); }
      else if (q.near < 20 && d > q.near + 3 && ahead < d * .3) again();            // 빗나갔다
      else if (q.stuck > 1.2) to('back');
    } else if (q.s === 'fall' ? d > 15 || q.t > 1.6 : d > RAM.run || q.t > (q.s === 'away' && vp > 7 ? 2.5 : RAM.over) || q.t > .5 && q.shut) { q.hits = ag.bump || 0; to('charge'); }
    q.shut = false;
    if (q.s === 'back') { q.shut = blocked(m[4] - m[7] * (ag.len / 2 + .8), m[6] - m[8] * (ag.len / 2 + .8)); return { back: q.shut ? 0 : min(RAM.back, 1 + q.t * 3), x: px, z: pz, v: 0, touch: false }; }
    if (q.s === 'away') { q.shut = ag.frA === 9; return { x: m[4] + m[7] * 20, z: m[6] + m[8] * 20, v: vp > 7 ? 8 : 15, touch: false }; }
    if (q.s === 'fall') return { x: px, z: pz, v: max(0, vp * .7), touch: false };
    // 갈 곳을 앞질러 겨눈다. 머리가 많이 어긋났으면 돌 수 있을 만큼 줄인다
    const t = min(1.6, d / max(14, v)), x = px + vx * t, z = pz + vz * t, ex = x - m[4], ez = z - m[6], e = hypot(ex, ez) || 1, face = (ex * m[7] + ez * m[8]) / e;
    return { x, z, v: face > .9 ? RAM.top : face > .6 ? max(12, sqrt(d) * 2.4) : 7, touch: true };
  }

  return {
    step, slot, ram, reset, assign,
    get fx() { return fx; }, get fz() { return fz; }, // 자리를 재는 앞쪽: 달릴 때는 가는 쪽, 느리면 차 머리
    get phase() { return phase; }, get calls() { return n; }, get calm() { return calm; }, get halt() { return halt; }, get on() { return on; },
    /** 들이받아도 되는 때: impacts.js가 순찰차의 밀기를 살살 치는 것으로 다룬다 */
    get box() { return phase === 'box' && !calm; },
    /** 앞뒤로 갇혀 있다: 엔진을 밟고 버텨도 선 것으로 친다 */
    get pinned() { return phase === 'box' && on && !calm && vp < RULE.pinned && [...slots.keys()].filter(a => a.active && dist(a.motion) < 6.8).length > 1; },
    slotOf: a => slots.get(a), ramOf: a => rams.get(a)?.s || '',
    /** 이야기가 끝났다. paid: 벌금을 냈다(수배는 traffic-stop.js가 푼다). 아니면 거부한 것이다 */
    finish(h, paid) { if (h !== halt || !halt) return; halt.over = true; halt = null; calm = false; if (!paid) { refuse(); } },
    dispose: reset,
  };
}
