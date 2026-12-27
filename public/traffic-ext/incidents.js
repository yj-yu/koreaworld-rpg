// 저절로 일어나는 사건 (번들 밖 모듈, dispatch.js가 부른다): 플레이어가 아무것도 하지 않아도 둘레에서 가끔
//   앞을 못 본 차가 서 있는 차를 들이받고(접촉사고), 두 사람이 다투다 주먹질을 하고, 가방을 날치기당하고, 누가 갑자기 쓰러진다.
// 여기서는 언제 무엇이 일어날지 정하고, 112 신고와 출동한 경찰관 두 사람의 일을 맡는다. 사람의 몸짓은 npc/incident-scenes.js, 들이받는 차는 impacts.js late(),
//   운전자끼리의 뒤처리는 after-crash.js, 쓰러진 사람을 돌보고 싣는 일은 ambulance.js, 말리는 사람은 npc/street-reacts.js가 한다.
//
// 빈도: 실제로는 한 사람 둘레에서 이런 일을 보는 것이 몇 달에 한 번이다. 놀이에서는 EVERY마다 한 번으로 당겼다(추정). 종류의 비율만 통계의 모양을 따른다:
//   2024년 서울 교통사고 33,465건 가운데 차 대 차가 24,736건, 119 구급 이송은 전국 1년 180만 명, 노상 폭행은 1년 35,879건이고 밤 9시부터 자정에 가장 많다. 날치기는 드물다(수치는 찾지 못했다).
//   앞의 셋을 그대로 쓰면 싸움이 거의 안 보이므로 눌러 폈다(추정).
import { createCrew } from './emergency-crew.js';
import { officerWear } from '../npc/citizen-double.js';
import { witness } from '../life/witness.js';

const { min, max, abs, hypot, log, sin, cos, PI } = Math;
export const EVERY = 600, FIRST = 100, TRY = 1.5, GIVE = 15;   // 평균 간격(초), 시작하고 처음 이만큼은 조용하다, 다시 찾는 간격, 한 종류를 찾아보는 시간
export const DRAG = 11;                                       // 멈추는 힘 5.5 m/s²의 두 배 (impacts.js move)
/** 시각마다의 비율 (추정) */
export function weights(h, wet = false) {
  const day = (a, b) => h >= a && h < b, night = h >= 19 || h < 4;
  return {
    fender: (day(7, 10) || day(17, 20) ? 6 : day(10, 17) || day(20, 23) ? 5 : 2) * (wet ? 1.3 : 1),
    faint: day(7, 21) ? 2.5 : 1,
    brawl: wet ? 0 : h >= 21 || h < 1 ? 4.5 : night ? 2.5 : .8,
    snatch: wet ? 0 : .3,
  };
}
export const gap = (u, w) => -log(max(1e-6, 1 - u)) * EVERY * 9 / max(4, w.fender + w.faint + w.brawl + w.snatch); // 사건이 적은 새벽에는 더 뜸하다

export const LINES = {
  apart: '경찰입니다. 두 분 떨어지세요!', ask: '무슨 일인지 한 분씩 말씀해 보세요.', hurt: '다치신 데는 없으세요?', home: '오늘은 두 분 다 귀가하세요.', arrest: '폭행 현행범으로 체포합니다. 같이 가시죠.',
  bag: '경찰입니다. 가방을 뺏기셨어요?', where: '어느 쪽으로 갔습니까?', find: 'CCTV 확인하고 연락드리겠습니다.', stay: '구급차가 오고 있습니다. 잠시만요.',
};

// 앞차를 못 보고 달리다 늦게 밟는 시간: 간격 g(m), 속도 v, 부딪힐 때 남을 속도 u -> 초. 못 맞추면 null
export function lateFor(g, v, u) { const brake = (v * v - u * u) / DRAG, t = (g - brake) / v; return u < v - .5 && t > .7 && t < 3.2 ? t : null; }

export function createService(c) {
  const { st, agents, dispatch, G } = c, crew = createCrew(c, { blows: () => 'officer' }), roll = c.random || Math.random, jobs = [];
  const stats = { by: {}, police: 0, tried: 0 };
  let due = null, kind = null, since = 0, look = 0, clock = 0, ready = null, serial = 0;
  const hour = () => { const g = G(), h = g?.hour ?? g?.clockH?.(); return Number.isFinite(h) ? (h % 24 + 24) % 24 : 14; };
  const wet = () => /rain|snow|storm/.test(G()?.weather?.mode || '');
  const say = (m, line, s = 3) => { m.say = line; m.sayT = s; };
  const pick = w => { let r = roll() * Object.values(w).reduce((a, b) => a + b, 0); for (const k in w) if ((r -= w[k]) < 0) return k; return 'fender'; };

  // 플레이어가 다른 일에 붙들려 있으면 기다린다
  function calm() {
    const g = G(), t = g?.traffic;
    return !!(g && st && (st.mode === 'walk' || st.mode === 'drive') && !st.metro && !st.home?.active && !g.interact?.inside && !g.npc?.inNorth && !(t?.wanted?.level > 0) && !t?.riding && !globalThis.__koopDuty?.role && !globalThis.__koopCasualties?.of('player') && !jobs.length);
  }
  const install = () => ready ||= import('../npc/incident-scenes.js').then(m => { const S = G()?.npc?.scenes; if (!S?.install) { ready = null; return; } S.install(m.incidentScenes); ready.ok = S; }).catch(e => { console.warn('[incidents]', e); });

  // ---- 접촉사고: 같은 차로에서 신호나 줄에 선 차와, 그 뒤로 다가오는 차 ----
  const plain = a => a.active && a.edge && a.kind !== 'moto' && !(a.wid < 1.4) && !a.isBus && !a.police && !a.pursuit && !a.emg && !a.em && !a.sr && !a.fr && !a.towed && !a.skid && !a.hl && !a.parked && !a.vacant && !a.yard && !a.home && !(a.len > 6.5) && a.condition !== 0 && a !== c.rider?.();
  function fender() {
    const p = st.mode === 'drive' && st.car?.pos || st.pos, near = [], lo = st.mode === 'drive' ? 14 : 8;
    for (const a of agents) if (plain(a) && abs(a.motion[4] - p.x) < 135 && abs(a.motion[6] - p.z) < 135) near.push(a);
    for (const b of near) {
      const m = b.motion, d = hypot(m[4] - p.x, m[6] - p.z); if (m[1] > 1 || d < lo || d > 75 || abs(m[5] - p.y) > 6) continue;
      let best = null, bd = 60;
      for (const a of near) { if (a.edge !== b.edge || a === b || abs(a.lo - b.lo) > .5) continue; const s = m[0] - a.motion[0]; if (s > 0 && s < bd) { bd = s; best = a; } } // 바로 뒤차
      const a = best, q = a?.motion; if (!a || q[1] < 6.5 || q[2] > 0 || a.edge.ring || a.edge.bridge) continue;
      const dx = m[4] - q[4], dz = m[6] - q[6], ahead = dx * q[7] + dz * q[8], side = abs(dx * q[8] - dz * q[7]); if (side > .45 || q[7] * m[7] + q[8] * m[8] < .999) continue;
      const u = roll() < .82 ? 2.4 + 2.4 * roll() : 5 + 2 * roll(), t = lateFor(ahead - (a.len + b.len) / 2, q[1], u); if (t == null) continue;
      if (crossed(q, ahead)) continue;
      if (!globalThis.__koopImpacts?.late(a, t)) return false;
      jobs.push({ kind: 'fender', a, b, u, x: m[4], z: m[6], y: m[5], t: 0, brake: t, dt: 0, tale: squeal() }); return true;
    }
    return false;
  }
  /** 두 차 사이로 사람이 건너고 있으면 안 된다: 접촉사고이지 보행자 사고가 아니다 */
  function crossed(q, ahead) {
    const N = G()?.npc, on = w => { if (!w || w.ab) return false; const dx = w.x - q[4], dz = w.z - q[6], f = dx * q[7] + dz * q[8]; return f > 0 && f < ahead + 3 && abs(dx * q[8] - dz * q[7]) < 3; };
    return on(st.pos) || [N?.active, N?.crowd].some(L => L?.some(on));
  }
  function* squeal() {
    const j = jobs.at(-1); yield* wait(j, j.brake); const m = j.a.motion; globalThis.__koopSfx?.cue?.('skid', .35, m[4], m[6]); yield* wait(j, 40);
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
  const live = j => j.S.live.includes(j.s);
  const up = j => j.cops.filter(m => m.ready && !m.down);
  // 두 경찰관이 차로 돌아가 타고 떠난다
  function* home(j) {
    const r = j.run; if (!r) return;
    for (const m of j.cops) { m.act(null); m.hold = null; }
    yield* until(j, () => up(j).map((m, i) => m.go(...r.place(i ? -1.5 : 1.5, .3), { speed: 1.5, near: .45 })).every(Boolean), 30);
    globalThis.__koopSfx?.cue?.('door_close', .35, r.ag.motion[4], r.ag.motion[6]); leave(j);
  }
  const front = (m, a, d = 1.05) => { const u = Math.atan2(m.x - a.x, m.z - a.z); return [a.x + sin(u) * d, a.z + cos(u) * d]; };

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
      const mate = j.cops.find(q => q !== m), to = r.place(-1.6, -.7); F.led = who; F.lead = { x: who.x, z: who.z };
      // 앞서 길을 찾는 것은 경찰관이고, 잡힌 사람은 한 걸음 뒤를 따른다
      m.go(...to, { speed: 1.2, near: .3 }); mate?.go(...r.place(1.6, .3), { speed: 1.5, near: .4 });
      yield* until(j, () => { const d = hypot(who.x - m.x, who.z - m.z) || 1, k = max(0, d - .62) / d; F.lead.x = who.x + (m.x - who.x) * k; F.lead.z = who.z + (m.z - who.z) * k; if (d > 2.4) m.v = min(m.v, .4); m.act('lead_by_arm', { side: 'L', arg: { p: m.local(who.x, who.y + 1.15, who.z) } }); return m.at && d < 1.3 || !live(j); }, 60);
      m.act(null); globalThis.__koopSfx?.cue?.('door_close', .4, m.x, m.z); F.law = 'end'; yield* wait(j, 1);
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
  const TALES = { brawl, snatch, faint };

  function start(k, far = true) {
    if (k === 'fender') return fender() && (stats.by.fender = (stats.by.fender || 0) + 1, true);
    install(); const S = ready?.ok; if (!S || S !== G()?.npc?.scenes) { if (S) ready = null; return false; }
    if (S.fast) return false; const s = S.start(k, true, far); if (!s?.F) return false;
    const n = ++serial, j = { kind: k, S, s, F: s.F, n, id: 'incident-' + n, cops: [], dt: 0, t: 0 }; j.tale = tell(j, TALES[k]); jobs.push(j); stats.by[k] = (stats.by[k] || 0) + 1; return true;
  }
  function* tell(j, tale) { yield* tale(j); if (j.run?.state === 'there' && j.cops.length) yield* home(j); }
  function end(j) { const i = jobs.indexOf(j); if (i < 0) return; jobs.splice(i, 1); if (j.id) witness.drop(j.id); if (j.run) leave(j); else j.over = true; if (j.F?.law) j.F.law = 'end'; }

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
      const w = weights(hour(), wet()); if (!kind || clock - since > GIVE) { const was = kind; kind = pick(was ? { ...w, [was]: 0 } : w); since = clock; } // 맞는 자리가 없으면 다른 일
      stats.tried++; if (start(kind, clock - since > GIVE / 2)) { kind = null; due = clock + gap(roll(), w); }
    },
    dispose() { for (const j of [...jobs]) end(j); crew.dispose(); if (globalThis.__koopIncidents === api) globalThis.__koopIncidents = null; },
  };
  return globalThis.__koopIncidents = api;
}
