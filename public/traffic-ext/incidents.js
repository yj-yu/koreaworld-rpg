// 저절로 일어나는 사건 (번들 밖 모듈, dispatch.js가 부른다): 플레이어가 아무것도 하지 않아도 둘레에서 가끔
//   앞을 못 본 차가 서 있는 차를 들이받고(접촉사고, 때로는 뺑소니), 두 사람이 다투다 주먹질을 하고, 가방을 날치기당하고, 누가 갑자기 쓰러지거나 넘어져 못 일어나고,
//   취객이 길에서 잠들고, 아이나 어르신이 길을 잃고, 누가 가게 물건을 들고 달아나고, 오토바이가 미끄러지고, 달리던 차 엔진에 불이 난다.
// 여기서는 언제 무엇이 일어날지 정하고, 112 신고와 출동한 경찰관 두 사람의 일을 맡는다. 사람의 몸짓은 npc/incident-scenes.js와 incident-people.js, 들이받는 차는 impacts.js late(),
//   운전자끼리의 뒤처리는 after-crash.js, 쓰러진 사람을 돌보고 싣는 일은 ambulance.js, 말리는 사람은 npc/street-reacts.js가 한다.
//
// 빈도: 실제로는 한 사람 둘레에서 이런 일을 보는 것이 몇 달에 한 번이다. 놀이에서는 EVERY마다 한 번으로 당겼다(추정). 종류의 비율만 통계의 모양을 따른다:
//   2024년 서울 교통사고 33,465건 가운데 차 대 차가 24,736건, 119 구급 이송은 전국 1년 180만 명, 노상 폭행은 1년 35,879건이고 밤 9시부터 자정에 가장 많다. 날치기는 드물다(수치는 찾지 못했다).
//   앞의 셋을 그대로 쓰면 싸움이 거의 안 보이므로 눌러 폈다(추정).
//   2024년 112 주취자 신고 418,778건, 실종 신고 49,624건(아동 25,692건, 치매 15,502건), 오토바이 사고 15,290건, 차에 난 불은 휘발유차와 경유차를 더해 1년 2천 건쯤이라 가장 드물다.
//   물건 훔치기, 뺑소니, 넘어짐의 비율은 맞는 수치를 찾지 못해 어림했다(추정).
import { createCrew } from './emergency-crew.js';
import { officerWear } from '../npc/citizen-double.js';
import { witness } from '../life/witness.js';
import { harmOf, RIDER } from '../life/casualties.js';
import { seats } from './road-effects.js';

const { min, max, abs, hypot, log, sin, cos, PI } = Math;
export const EVERY = 600, FIRST = 100, TRY = 1.5, GIVE = 30;   // 평균 간격(초), 시작하고 처음 이만큼은 조용하다, 다시 찾는 간격, 한 종류를 찾아보는 시간
export const DRAG = 11;                                       // 멈추는 힘 5.5 m/s²의 두 배 (impacts.js move)
/** 시각마다의 비율 (추정). wet 비나 눈, snow 눈 */
export function weights(h, wet = false, snow = false) {
  const day = (a, b) => h >= a && h < b, night = h >= 19 || h < 4, late = h >= 21 || h < 3;
  return {
    fender: (day(7, 10) || day(17, 20) ? 6 : day(10, 17) || day(20, 23) ? 5 : 2) * (wet ? 1.3 : 1),
    faint: day(7, 21) ? 2.5 : 1,
    brawl: wet ? 0 : h >= 21 || h < 1 ? 4.5 : night ? 2.5 : .8,
    snatch: wet ? 0 : .3,
    drunk: wet ? 0 : late ? 4 : night ? 1.5 : .15,
    child: wet || !day(10, 20) ? 0 : 1.6,
    elder: day(6, 21) ? 1 : .4,
    slip: (day(6, 21) ? 1.2 : .4) * (snow ? 5 : wet ? 2 : 1),
    theft: day(9, 24) ? .7 : .3,
    hitrun: night ? 1.3 : .8,
    scooter: (day(11, 14) || day(17, 22) ? 2 : day(7, 24) ? 1.2 : .5) * (snow ? 2.5 : wet ? 2 : 1),
    carfire: .15,
  };
}
export const USUAL = 17, sum = w => Object.values(w).reduce((a, b) => a + b, 0);   // 낮의 합에 가깝다
export const gap = (u, w) => -log(max(1e-6, 1 - u)) * EVERY * USUAL / max(8, sum(w)); // 사건이 적은 새벽에는 더 뜸하다
/** 요즘 본 일은 덜 나온다: 바로 앞의 것은 나오지 않고, 그 앞 셋은 4분의 1 */
export const varied = (w, recent) => { const o = { ...w }; recent.forEach((k, i) => { if (k in o) o[k] *= i ? .25 : 0; }); return o; };

export const LINES = {
  apart: '경찰입니다. 두 분 떨어지세요!', ask: '무슨 일인지 한 분씩 말씀해 보세요.', hurt: '다치신 데는 없으세요?', home: '오늘은 두 분 다 귀가하세요.', arrest: '폭행 현행범으로 체포합니다. 같이 가시죠.',
  sleep: '선생님, 여기서 주무시면 안 돼요.', wake: '일어나 보세요. 괜찮으세요?', where2: '댁이 어디세요? 모셔다 드릴게요.', walk: '조심히 들어가세요.',
  elder: '어르신, 경찰입니다. 놀라셨죠?', name: '성함이 어떻게 되세요?', homeTo: '댁까지 모셔다 드릴게요. 타세요.', shop: '경찰입니다. 무슨 일이세요?', cctv: 'CCTV 좀 볼 수 있을까요?',
  kid: '안녕? 많이 놀랐지?', kid2: '엄마 아빠 이름 말해 줄래?', kid3: '우리가 찾아 줄게. 같이 가자.',
  hit: '경찰입니다. 다치신 데는 없으세요?', plate: '차 번호는 보셨어요?', trace: '접수했습니다. 바로 찾아보겠습니다.', seen: ['네, 뒤에서 받고 그냥 갔어요.', '블랙박스에 다 찍혔어요.'],
  bag: '경찰입니다. 가방을 뺏기셨어요?', where: '어느 쪽으로 갔습니까?', find: 'CCTV 확인하고 연락드리겠습니다.', stay: '구급차가 오고 있습니다. 잠시만요.',
};

// 앞차를 못 보고 달리다 늦게 밟는 시간: 간격 g(m), 속도 v, 부딪힐 때 남을 속도 u -> 초. 못 맞추면 null
export function lateFor(g, v, u) { const brake = (v * v - u * u) / DRAG, t = (g - brake) / v; return u < v - .5 && t > .7 && t < 3.2 ? t : null; }

export function createService(c) {
  const { st, agents, dispatch, G } = c, crew = createCrew(c, { blows: () => 'officer' }), roll = c.random || Math.random, jobs = [], recent = [];
  const stats = { by: {}, police: 0, tried: 0 };
  let due = null, kind = null, since = 0, look = 0, clock = 0, ready = null, serial = 0;
  const hour = () => { const g = G(), h = g?.hour ?? g?.clockH?.(); return Number.isFinite(h) ? (h % 24 + 24) % 24 : 14; };
  const mode = () => G()?.weather?.mode || '', wet = () => /rain|snow|storm/.test(mode()), now_ = () => varied(weights(hour(), wet(), /snow/.test(mode())), recent);
  const say = (m, line, s = 3) => { m.say = line; m.sayT = s; };
  const pick = w => { let r = roll() * sum(w); for (const k in w) if ((r -= w[k]) < 0) return k; return 'fender'; };

  // 플레이어가 다른 일에 붙들려 있으면 기다린다
  function calm() {
    const g = G(), t = g?.traffic;
    return !!(g && st && (st.mode === 'walk' || st.mode === 'drive') && !st.metro && !st.home?.active && !g.interact?.inside && !g.npc?.inNorth && !(t?.wanted?.level > 0) && !t?.riding && !globalThis.__koopDuty?.role && !globalThis.__koopCasualties?.of('player') && !jobs.length);
  }
  const install = () => ready ||= import('../npc/incident-scenes.js').then(m => { const S = G()?.npc?.scenes; if (!S?.install) { ready = null; return; } S.install(m.incidentScenes); ready.ok = S; }).catch(e => { console.warn('[incidents]', e); });

  // ---- 접촉사고: 같은 차로에서 신호나 줄에 선 차와, 그 뒤로 다가오는 차 ----
  const plain = a => a.active && a.edge && a.kind !== 'moto' && !(a.wid < 1.4) && !a.isBus && !a.police && !a.pursuit && !a.emg && !a.em && !a.sr && !a.fr && !a.towed && !a.skid && !a.hl && !a.parked && !a.vacant && !a.yard && !a.home && !(a.len > 6.5) && a.condition !== 0 && a !== c.rider?.();
  function fender(flee = false) {
    const p = st.mode === 'drive' && st.car?.pos || st.pos, near = [], lo = st.mode === 'drive' ? 14 : 8;
    for (const a of agents) if (plain(a) && abs(a.motion[4] - p.x) < 135 && abs(a.motion[6] - p.z) < 135) near.push(a);
    for (const b of near) {
      const m = b.motion, d = hypot(m[4] - p.x, m[6] - p.z); if (m[1] > 1 || d < lo || d > (flee ? 34 : 75) || abs(m[5] - p.y) > 6) continue;
      let best = null, bd = 60;
      for (const a of near) { if (a.edge !== b.edge || a === b || abs(a.lo - b.lo) > .5) continue; const s = m[0] - a.motion[0]; if (s > 0 && s < bd) { bd = s; best = a; } } // 바로 뒤차
      const a = best, q = a?.motion; if (!a || q[1] < 6.5 || q[2] > 0 || flee && !(a.edge.c && (c.laneCount?.(a.edge) ?? 2) > 1) || a.edge.ring || a.edge.bridge) continue;
      const dx = m[4] - q[4], dz = m[6] - q[6], ahead = dx * q[7] + dz * q[8], side = abs(dx * q[8] - dz * q[7]); if (side > .45 || q[7] * m[7] + q[8] * m[8] < .999) continue;
      const u = flee || roll() < .82 ? 2.4 + 2.4 * roll() : 5 + 2 * roll(), t = lateFor(ahead - (a.len + b.len) / 2, q[1], u); if (t == null) continue;
      if (crossed(q, ahead)) continue;
      if (!globalThis.__koopImpacts?.late(a, t, flee)) return false;
      const j = { kind: flee ? 'hitrun' : 'fender', a, b, u, x: m[4], z: m[6], y: m[5], t: 0, brake: t, dt: 0, cops: [] }; if (flee) { j.id = 'incident-' + ++serial; j.F = { x: m[4], z: m[6], y: m[5], law: '' }; } j.tale = flee ? tell(j, hitrun(j)) : squeal(j); jobs.push(j); return true;
    }
    return false;
  }
  /** 두 차 사이로 사람이 건너고 있으면 안 된다: 접촉사고이지 보행자 사고가 아니다 */
  function crossed(q, ahead) {
    const N = G()?.npc, on = w => { if (!w || w.ab) return false; const dx = w.x - q[4], dz = w.z - q[6], f = dx * q[7] + dz * q[8]; return f > 0 && f < ahead + 3 && abs(dx * q[8] - dz * q[7]) < 3; };
    return on(st.pos) || [N?.active, N?.crowd].some(L => L?.some(on));
  }
  function* squeal(j) {
    yield* wait(j, j.brake); const m = j.a.motion; globalThis.__koopSfx?.cue?.('skid', .35, m[4], m[6]); yield* wait(j, 40);
  }
  const after = () => globalThis.__koopAfterCrash, impacts = () => globalThis.__koopImpacts;
  // 들이받고 달아난다. 받힌 운전자는 112에 신고하고 경찰을 기다린다 (after-crash.js settle)
  function* hitrun(j) {
    const { F, b } = j, of = () => after()?.cases.get(b); let k = null; j.alive = () => !!k?.b && of() === k && !k.b.home && !k.b.down;
    yield* wait(j, j.brake); const m = j.a.motion; globalThis.__koopSfx?.cue?.('skid', .35, m[4], m[6]);
    try {
      if (!(yield* until(j, () => of()?.called, 75))) return; k = of(); if (!live(j)) return;
      F.x = k.b.x; F.z = k.b.z; send(j); if (!(yield* until(j, () => up(j).length > 1 || !live(j), 120)) || !live(j)) return;
      const [p, q] = up(j); k.cop = p; F.law = 'come';
      yield* until(j, () => { const u = Math.atan2(p.x - k.b.x, p.z - k.b.z) + .8; q.go(k.b.x + sin(u) * 1.8, k.b.z + cos(u) * 1.8, { speed: 2.2, near: .5, face: [k.b.x, k.b.z] }); return p.go(...front(p, k.b), { speed: 2.4, near: .5, face: [k.b.x, k.b.z] }) || !live(j); }, 40);
      q.act('text', { arg: { one: false } });
      for (const [i, line] of [LINES.hit, LINES.plate, LINES.trace].entries()) {
        if (!live(j)) return; p.act('talk_hand'); say(p, line, 2.8); yield* wait(j, 2.6); p.act(null); if (!live(j)) return;
        const w = k.b.q[0]; if (w) { w.act = i > 1 ? 'nod' : 'talk_hand'; if (i < 2) after().talk(k.b, LINES.seen[i]); yield* wait(j, 2.6); w.act = null; }
      }
      q.act(null); F.law = 'end';
    } finally { if (k) k.free = true; }
  }
  // ---- 오토바이가 미끄러진다: 뒤와 앞이 비어 있을 때만. 탄 사람은 털고 일어나거나, 세게 부딪혔으면 구급차를 기다린다
  function road(want) { // 플레이어 가까이, 곧은 길을 혼자 달리는 것
    const p = st.pos; let best = null;
    for (const a of agents) {
      const m = a.motion; if (!a.active || !a.edge || !want(a) || a.skid || a.hl || a.parked || a.towed || a.unseated || a.em || a.yard || a.edge.ring || a.edge.bridge || a.edge.tun || a.condition === 0 || a === c.rider?.() || m[2] > 0 || after()?.cases.has(a)) continue;
      const d = hypot(m[4] - p.x, m[6] - p.z), to = (p.x - m[4]) * m[7] + (p.z - m[6]) * m[8]; if (d < 7 || d > 42 || abs(m[5] - p.y) > 5 || to < -4 || a.edge.L - m[0] < 26 + m[1] * m[1] / 4) continue; // 다가오는 쪽이라야 멈춘 자리가 보인다
      if (!best || d < best.d) best = { a, d };
    }
    return best?.a;
  }
  const lonely = (a, back, ahead) => !agents.some(o => { if (o === a || !o.active) return false; const m = a.motion, dx = o.motion[4] - m[4], dz = o.motion[6] - m[6], f = dx * m[7] + dz * m[8]; return f > -back && f < ahead && abs(dx * m[8] - dz * m[7]) < 2; }) && !crossed(a.motion, ahead);
  function scooter() {
    const a = road(q => q.wid < 1.4 && q.motion[1] > 5 && q.im?.people?.(q.slot)); if (!a || !impacts()?.slip) return false; const k = after()?.rider(a); if (!k) return false;
    const j = { kind: 'scooter', a, k, t: 0, dt: 0, cops: [] }; j.tale = fall(j); jobs.push(j); return true;
  }
  function* fall(j) {
    const { a, k } = j, m = a.motion, of = () => after()?.cases.get(a) === k; if (!(yield* until(j, () => !of() || k.b?.n.d && m[1] > 5 && !(m[2] > 0) && lonely(a, 14, m[1] * m[1] / 11 + 5), 11)) || !of()) return;
    const v = m[1], side = roll() < .5 ? 1 : -1, hard = roll() < .2; // 다섯에 하나는 연석이나 바닥에 세게 부딪힌다(추정)
    if (!impacts().slip(a, side)) return; after().spill(k, v, side, harmOf(hard ? v * 1.3 : v * .45, 30, RIDER)); j.fell = true; stats.fell = (stats.fell || 0) + 1;
    globalThis.__koopSfx?.cue?.('skid', .3, m[4], m[6]); globalThis.__koopStreetEvents?.post('crash', m[4], m[6], { y: m[5], power: .5, who: a }); yield* until(j, () => !of(), 60);
  }
  // ---- 달리던 차의 엔진에서 연기가 나고 불이 붙는다. 신고와 소방차, 견인은 차에 난 불이면 늘 하던 대로 (fires.js, wrecks.js)
  function carfire() {
    const a = road(q => plain(q) && q.motion[1] > 4 && q.motion[1] < 14 && seats(q).length === 1); if (!a || !impacts()?.ignite || !after()?.smoke(a)) return false;
    impacts().ignite(a, 32); const j = { kind: 'carfire', a, k: after().cases.get(a), t: 0, dt: 0, cops: [] }; j.tale = burn(j); jobs.push(j); return true;
  }
  function* burn(j) {
    const { a, k } = j, of = () => after()?.cases.get(a) === k; yield* until(j, () => !of() || k.ph === 'stand' && k.b?.seat < .5, 25); yield* wait(j, 1.5);
    if (a.active && a.spawnN === k.n && a.condition) { impacts().ignite(a, 14); j.lit = true; yield* until(j, () => !a.active || !a.condition, 230); }
  }

  // ---- 이야기 도구 ----
  function* wait(j, s) { for (let t = 0; t < s && !j.over; t += j.dt) yield; }
  function* until(j, f, s = 1e9) { for (let t = 0; t < s && !j.over; t += j.dt) { if (f()) return true; yield; } return false; }

  // ---- 순찰차 한 대와 경찰관 두 사람 ----
  function send(j) {
    const F = j.F; if (j.run || j.over) return; j.asks = (j.asks || 0) + 1;
    const run = dispatch.call({ kind: 'police', x: F.x, z: F.z, y: F.y, along: 7, min: 5, reach: 120, early: true, onStop: r => land(j, r), onEnd: r => { if (j.run === r) { j.run = null; away(j); } } });
    if (run) { j.run = run; F.coming = true; stats.police++; } else if (j.asks < 4) j.again = clock + 5; else F.coming = false;
  }
  function land(j, r) {
    if (j.cops.length) return; if (j.over || !live(j)) return void leave(j);
    const m = r.ag.motion; for (const s of [1, -1]) { const [x, z] = r.place(s * 1.5, .3); const q = crew.add({ id: `police-foot-${r.ag.slot}${s > 0 ? 'l' : 'r'}`, dress: officerWear, x, z, y: m[5], yaw: m[9] }); q.mortal = 'officer'; j.cops.push(q); }
    globalThis.__koopSfx?.cue?.('door_open', .35, m[4], m[6]);
  }
  function away(j) { for (const m of j.cops) m.remove(); j.cops.length = 0; if (j.F) { j.F.coming = false; if (j.F.law) j.F.law = 'end'; } j.over = true; }
  function leave(j) { const r = j.run; j.run = null; away(j); r?.release({ siren: false }); }
  const live = j => j.alive ? j.alive() : j.S.live.includes(j.s);
  const up = j => j.cops.filter(m => m.ready && !m.down);
  // 두 경찰관이 차로 돌아가 타고 떠난다
  function* home(j) {
    const r = j.run; if (!r) return;
    for (const m of j.cops) { m.act(null); m.hold = null; }
    yield* until(j, () => up(j).map((m, i) => m.go(...r.place(i ? -1.5 : 1.5, .3), { speed: 1.5, near: .45 })).every(Boolean), 30);
    globalThis.__koopSfx?.cue?.('door_close', .35, r.ag.motion[4], r.ag.motion[6]); leave(j);
  }
  const front = (m, a, d = 1.05) => { const u = Math.atan2(m.x - a.x, m.z - a.z); return [a.x + sin(u) * d, a.z + cos(u) * d]; };

  // 한 사람을 순찰차까지 데려간다. 앞서 길을 찾는 것은 경찰관이고, 그 사람은 한 걸음 뒤를 따른다
  function* lead(j, m, who) {
    const { F } = j, r = j.run, mate = j.cops.find(q => q !== m); F.led = who; F.lead = { x: who.x, z: who.z };
    m.go(...r.place(-1.6, -.7), { speed: 1.2, near: .3 }); mate?.go(...r.place(1.6, .3), { speed: 1.5, near: .4 });
    yield* until(j, () => { const d = hypot(who.x - m.x, who.z - m.z) || 1, k = max(0, d - .62) / d; F.lead.x = who.x + (m.x - who.x) * k; F.lead.z = who.z + (m.z - who.z) * k; if (d > 2.4) m.v = min(m.v, .4); m.act('lead_by_arm', { side: 'L', arg: { p: m.local(who.x, who.y + 1.15, who.z) } }); return m.at && d < 1.3 || !live(j); }, 60);
    m.act(null); F.rides = live(j); globalThis.__koopSfx?.cue?.('door_close', .4, m.x, m.z);
  }
  // 순찰차가 오고, 한 사람은 앞에 다른 사람은 곁에 선다. 못 오거나 사람이 떠났으면 null
  function* meet(j, a) {
    if (!(yield* until(j, () => up(j).length > 1 || !live(j), 150)) || !live(j)) return null;
    const { F } = j, [m, n] = up(j); F.cop = [m, n]; F.law = 'come';
    yield* until(j, () => { const u = Math.atan2(m.x - a.x, m.z - a.z) + .8; n.go(a.x + sin(u) * 1.7, a.z + cos(u) * 1.7, { speed: 2.2, near: .4, face: [a.x, a.z] }); return m.go(...front(m, a), { speed: 2.2, near: .4, face: [a.x, a.z] }) || !live(j); }, 40);
    return live(j) && !m.down && !n.down ? [m, n] : null;
  }
  // 묻고 답한다: [경찰관의 말, 대답, 몸짓]
  function* ask(j, m, a, list) { for (const [q, l, move] of list) { if (!live(j) || m.down) return false; m.act('talk_hand'); say(m, q, 2.8); yield* wait(j, 2.6); m.act(null); j.F.say = [a, l, move]; yield* wait(j, 2.8); } return live(j); }

  function* drunk(j) {
    const { F } = j, L = F.lines; if (!(yield* until(j, () => F.down || !live(j), 40)) || !live(j)) return; F.coming = true;
    witness.call({ id: j.id, kind: 'drunk', to: 112, at: () => F, see: 40, alone: 15, done(called) { if (j.over) return; if (called) send(j); else F.coming = false; } });
    const two = yield* meet(j, F.a); if (!two) return; const [m, n] = two;
    m.act('by_fallen', { hold: true }); say(m, LINES.sleep); yield* wait(j, 3); F.say = [F.a, L.shaken]; yield* wait(j, 2); say(m, LINES.wake); yield* wait(j, 2.4); m.act(null); F.wake = true;
    if (!(yield* until(j, () => F.up || !live(j), 8)) || !live(j)) return; F.say = [F.a, L.woke, 'neck']; yield* wait(j, 2.6);
    if (!(yield* ask(j, m, F.a, [[LINES.where2, L.sorry, 'bow']]))) return;
    if (j.n % 3 && j.run?.state === 'there') yield* lead(j, m, F.a); else { say(m, LINES.walk); yield* wait(j, 1.5); } F.law = 'end'; yield* wait(j, 1);
  }
  function* elder(j, words = null) {
    const { F } = j, L = F.lines; if (!(yield* until(j, () => F.called || !live(j), 60)) || !live(j)) return; send(j); const two = yield* meet(j, F.a); if (!two) return;
    if (!(yield* ask(j, two[0], F.a, words || [[LINES.elder, L.elder[1], 'look'], [LINES.name, L.name, 'talk_hand'], [LINES.homeTo, L.ride, 'bow']]))) return;
    if (j.run?.state === 'there') yield* lead(j, two[0], F.a); F.law = 'end'; yield* wait(j, 1);
  }
  function* theft(j) {
    const { F } = j, L = F.lines; if (!(yield* until(j, () => F.called || !live(j), 60)) || !live(j)) return; send(j); const two = yield* meet(j, F.a); if (!two) return;
    two[1].act('text', { arg: { one: false } }); yield* ask(j, two[0], F.a, [[LINES.shop, L.took, 'talk_both'], [LINES.where, L.shopWay, 'point'], [LINES.cctv, L.shopThanks, 'nod']]); two[1].act(null); F.law = 'end';
  }
  function* child(j) { // 부모가 돌아오면 경찰은 필요 없다
    const { F } = j; if (F.g) return void (yield* until(j, () => !live(j), 120)); yield* elder(j, [[LINES.kid, F.lines.mom, 'tears'], [LINES.kid2, F.lines.ok, 'nod'], [LINES.kid3, F.lines.ok, 'nod']]);
  }

  function* brawl(j) {
    const { F } = j;
    // 주먹이 오가야 신고한다. 말다툼만으로는 아무도 부르지 않는다
    if (!(yield* until(j, () => F.blows > 0 || !live(j), 60)) || !live(j)) return;
    F.coming = true; // 누가 신고하는 것을 보면 두 사람도 기다린다
    witness.call({ id: j.id, kind: 'brawl', to: 112, at: () => F, see: 45, alone: roll() < .5 ? 25 : undefined, done(called) { if (j.over) return; if (called) send(j); else F.coming = false; } });
    if (!(yield* until(j, () => up(j).length > 1 || !live(j), 150)) || !live(j)) return;
    yield* until(j, () => { up(j).forEach((m, i) => { const a = i ? F.b : F.a; if (hypot(m.x - a.x, m.z - a.z) > 1.3) m.go(...front(m, a), { speed: 3.4, near: .4, face: [a.x, a.z] }); }); return !live(j) || up(j).some(m => hypot(m.x - F.x, m.z - F.z) < 6); }, 40);
    if (!live(j)) return;
    F.cop = j.cops; F.law = 'come'; if (up(j)[0]) say(up(j)[0], F.hurt ? LINES.stay : LINES.apart);
    const two = [F.a, F.b].filter(a => j.s.cast.includes(a)), of = a => j.cops[a === F.a ? 0 : 1];
    yield* until(j, () => two.map(a => { const m = of(a); if (!m || m.down) return true; m.go(...front(m, a), { speed: 2.4, near: .4, face: [a.x, a.z] }); m.face([a.x, a.z]); return m.at; }).every(Boolean), 14); yield* wait(j, 1);
    // 갈라놓고 한 사람씩 듣는다
    for (let i = 0; i < 2 * two.length && live(j); i++) {
      const a = two[i % two.length], m = of(a); if (!m || m.down) continue;
      m.act('talk_hand'); say(m, i < two.length ? LINES.ask : LINES.hurt, 2.6); yield* wait(j, 2.4); m.act(null);
      F.say = [a, F.lines.told[i % 2], 'talk_both']; yield* wait(j, 3);
    }
    if (!live(j)) return;
    const hurt = F.hurt || two.some(a => (globalThis.__koopCasualties?.hp(a.npc?.uuid) ?? 100) < 30), who = hurt && (F.hurt ? two[0] : F.by), m = who && of(who), r = j.run;
    if (m && !m.down && r?.state === 'there' && two.includes(who)) {
      say(m, LINES.arrest, 3.4); m.act('restrain', { arg: { p: m.local(who.x, who.y + 1.15, who.z) } }); yield* wait(j, 2.4); m.act(null);
      yield* lead(j, m, who); F.law = 'end'; yield* wait(j, 1);
    } else {
      const m0 = up(j)[0]; if (m0) { m0.act('talk_hand'); say(m0, LINES.home); } yield* wait(j, 2.4); m0?.act(null); F.say = [two[0], F.lines.sorry[j.n % 2], 'bow']; yield* wait(j, 2); F.law = 'end';
    }
  }
  function* snatch(j) {
    const { F } = j; if (!(yield* until(j, () => F.called || !live(j), 60)) || !live(j)) return;
    send(j); if (!(yield* until(j, () => up(j).length > 1 || !live(j), 150)) || !live(j)) return;
    F.cop = j.cops; F.law = 'come'; const [m, n] = up(j), a = F.a;
    yield* until(j, () => { const u = Math.atan2(m.x - a.x, m.z - a.z) + .8; n.go(a.x + sin(u) * 1.7, a.z + cos(u) * 1.7, { speed: 2.4, near: .4, face: [a.x, a.z] }); return m.go(...front(m, a), { speed: 2.4, near: .4, face: [a.x, a.z] }); }, 40);
    n.act('text', { arg: { one: false } });
    for (const [q, l] of [[LINES.bag, null], [LINES.where, F.lines.which], [LINES.find, F.lines.thanks]]) { if (!live(j)) return; m.act('talk_hand'); say(m, q, 2.8); yield* wait(j, 2.6); m.act(null); F.say = [a, l, l === F.lines.which ? 'point' : 'nod']; yield* wait(j, 2.8); }
    n.act(null); F.law = 'end';
  }
  function* faint(j) { yield* until(j, () => !live(j), 20); }
  const TALES = { brawl, snatch, faint, slip: faint, drunk, child, elder, theft }, CARS = { fender, hitrun: () => fender(true), scooter, carfire };

  function start(k, far = true) {
    const count = () => { stats.by[k] = (stats.by[k] || 0) + 1; recent.unshift(k); recent.length = min(4, recent.length); return true; };
    if (CARS[k]) return CARS[k]() && count();
    install(); const S = ready?.ok; if (!S || S !== G()?.npc?.scenes) { if (S) ready = null; return false; }
    if (S.fast) return false; const s = S.start(k, true, far); if (!s?.F) return false;
    const n = ++serial, j = { kind: k, S, s, F: s.F, n, id: 'incident-' + n, cops: [], dt: 0, t: 0 }; j.tale = tell(j, TALES[k](j)); jobs.push(j); return count();
  }
  function* tell(j, tale) { yield* tale; if (j.run?.state === 'there' && j.cops.length) yield* home(j); }
  function end(j) { const i = jobs.indexOf(j); if (i < 0) return; jobs.splice(i, 1); if (j.id) witness.drop(j.id); if (j.run) leave(j); else j.over = true; if (j.F?.law) j.F.law = 'end'; j.tale.return?.(); }

  const api = {
    crew, stats, jobs, get due() { return due; }, get kind() { return kind; },
    /** 지금 바로 (시험과 사진용). 둘레에 맞는 사람이나 차가 없으면 false */
    start,
    frame(dt, now, addOb) {
      if (!dt) return; clock += dt;
      due ??= clock + FIRST + gap(roll(), weights(hour()));
      for (const j of [...jobs]) { j.dt = dt; j.t += dt; if (j.again && clock > j.again) { j.again = 0; send(j); } try { if (j.tale.next().done || j.over || j.t > 260) end(j); } catch (e) { console.warn('[incidents]', e); end(j); } }
      if (crew.list.length) crew.frame(dt, addOb);
      if (clock < due || (look -= dt) > 0) return; look = TRY;
      if (!calm()) return;
      const w = now_(); if (!kind || clock - since > GIVE) { const was = kind; kind = pick(was ? { ...w, [was]: 0 } : w); since = clock; } // 맞는 자리가 없으면 다른 일
      stats.tried++; if (start(kind, clock - since > GIVE / 2)) { kind = null; due = clock + gap(roll(), weights(hour(), wet())); }
    },
    dispose() { for (const j of [...jobs]) end(j); crew.dispose(); if (globalThis.__koopIncidents === api) globalThis.__koopIncidents = null; },
  };
  return globalThis.__koopIncidents = api;
}
