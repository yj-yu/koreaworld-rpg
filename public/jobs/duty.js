// 근무(번들 밖 모듈): 직업 하나를 맡아 출근하고, 근무 중에만 신고를 받고, 일을 마칠 때마다 보수를 받고, 퇴근한다.
// 근무표는 roles.js, 직업마다의 일은 police.js 같은 모듈 하나씩이 맡는다. 화면은 일감 칸(quests.js duty)과 아래쪽 카드(life/carried.js)를 함께 쓴다.
// 신고의 잦기는 놀이를 위한 추정이다. 실제 공무원은 건마다 돈을 받지 않는다: 실제 월급을 일한 시간만큼 나눠 건마다 준다(pay.js).
//
//   clockIn(role)          출근. 어디서든 부른다: 일감 창(J)과 휴대폰의 일자리가 quests.startJob으로 부른다
//   globalThis.__koopDuty  { role, call, stop() } | null
// A role module: export function create(c, D) -> {
//   start?()               just clocked in.   stop()   clocking out: take everything away
//   step?(dt)              every frame, wherever the player is (also indoors, in a train or a plane)
//   frame?(dt, now, addOb) every frame of the street traffic, as a service of traffic-ext/dispatch.js
//   offer?(call) -> { title, line, x, z } | null    roles with calls: what the call of roles.js callAt() is about. null: nothing possible there
//   begin?(call)           the player took it.   away?(call)   nobody took it (another crew goes)
//   rest?() -> mission     what the panel shows between calls, for roles without calls
// }
// D.show({ title, name, line, x, z, acts: [[id, label, fn]], idle })   the panel, the pillar and the map. Without x the pillar is hidden
// D.done({ base, xp, tip, text, route })   finished: pays through quests.finishJob.   D.lost(text)   it came to nothing
import { worth, SEC } from './pay.js';
import { ROLES, callAt, packDuty, readDuty } from './roles.js';
import { card } from '../life/carried.js';

const { floor, hypot, max } = Math;
const G = () => globalThis.__game;
const RING = 22, REST = 14, JUMP = 60; // 신고를 받을지 고르는 시간(초), 일을 마치고 쉬는 시간(초), 순간이동으로 보는 거리(m)
const pad = n => String(floor(n)).padStart(2, '0');

export function createDuty(c) {
  const { st } = c; let now = null, off = null;
  const me = () => st.mode === 'drive' ? st.car.pos : st.pos;
  const say = (t, kind = 'must') => c.toast?.(t, kind); // 근무의 말은 지금 할 일이라 화면 메시지를 줄여도 보인다(ui/messages.js)

  // 옷: 빌린 옷(st.costume, people/player.js)으로 근무복을 입는다
  const dress = (id, wear) => { if (wear) { st.costume = { id: 'duty-' + id, dress: wear }; } else if (st.costume?.id?.startsWith('duty-')) st.costume = null; };

  // 근무 차: 부른 차와 같은 길로 곁의 길가에 세우고 탄다. 퇴근하면 전에 타던 차로 돌아간다
  function takeCar(id, livery) {
    const F = G()?.fleet; if (!id || !F) return; now.oldCar = F.remember?.() || { id: F.currentId };
    if (F.currentId !== id || livery) F.selectVehicle(id, true, livery);
    st.car.hp = 100; st.car.wrecked = false;
    if (st.mode === 'walk') G().toggleCar(true);
  }
  function giveCar() {
    const F = G()?.fleet, R = ROLES[now.role]; if (!R.car || !F) return;
    F.siren?.(false); const old = now.oldCar;
    if (F.currentId !== R.car || !old || st.mode === 'drive' && (st.car.agl ?? 0) > 2) return; // 하늘에서 퇴근하면 내릴 때까지 그 헬기를 그대로 몬다
    if (st.mode === 'drive') st.car.speed = 0; F.recall ? F.recall(old) : F.selectVehicle(old.id, true);
  }

  const D = {
    c, me, say, keys: (desk, touch) => globalThis.document?.body?.classList?.contains('mb-touch') ? touch : desk, // 터치 화면에는 키 이름을 적지 않는다
    get role() { return now?.role; }, get call() { return now?.call || null; }, get mission() { return now?.m; }, get count() { return now?.count || 0; }, get unit() { return now?.unit || ''; },
    here() { if (now) { now.jump = false; now.px = null; } }, // 여기까지 온 순간이동은 셈에 넣지 않는다
    tally(n, won) { if (now) { now.count += n; now.earned += won; } }, // 다른 곳에서 이미 셈한 일(119 출동)
    show(o) {
      if (!now) return; const m = now.m;
      Object.assign(m, { title: `${ROLES[now.role].icon} ${ROLES[now.role].name} 근무`, line: '', acts: [], ...o });
      m.idle = o.x == null; if (m.idle) { m.x = m.z = NaN; m.targetName = m.name = o.name || m.title; } else m.targetName = o.name || m.title;
      m.acts.push(['off', '퇴근', () => stop('퇴근했습니다')]);
      G()?.quests?.duty(m);
    },
    move(x, z) { if (now && !now.m.idle) { now.m.x = x; now.m.z = z; } },
    line(t) { if (now) now.m.line = t; },
    done({ base, xp = 200, tip = 0, text = '', route = 0 }) {
      if (!now) return null; const n = now, r = G()?.quests?.finishJob?.(n.role, { base, xp, tip, route, jumped: !!n.jump });
      n.count++; n.earned += r?.won ?? 0; n.solved = n.call?.id || ''; n.brag = 0; if (text) say(`${text} +${(r?.won ?? base).toLocaleString()}원`);
      globalThis.dispatchEvent?.(new CustomEvent('koop:log', { detail: { k: 'help' } })); free(); return r;
    },
    lost(text) { if (!now) return; if (text) say(text); free(); },
  };
  function free() { const n = now; n.call = n.ring = n.with = null; n.jump = false; n.wait = REST; card.hide(); idle(); }
  const clock = () => { const s = max(0, (Date.now() - now.at) / 1000); return `${pad(s / 60)}:${pad(s % 60)}`; };
  function idle() {
    const R = ROLES[now.role], own = now.job.rest?.(); if (own) return D.show(own);
    D.show({ name: now.unit || R.name, line: now.count ? `처리 ${now.count}건, 신고를 기다리는 중` : '신고를 기다리는 중' });
  }

  // ---- 신고 ----
  function ring(k) {
    const o = now.job.offer(k); if (!o) { now.slot = k.slot; return; }
    now.slot = k.slot; now.ring = { ...k, ...o, left: RING }; globalThis.__koopSfx?.cue?.('phone_ring', .4);
    const d = () => { const p = me(), m = hypot(o.x - p.x, o.z - p.z); return m < 1000 ? `${Math.round(m / 10) * 10}m` : `${(m / 1000).toFixed(1)}km`; };
    card.show({ title: o.title, line: `${o.line}, ${d()}`, button: '출동', onPress: take, alt: { button: '넘기기', run: pass } });
    D.show({ name: o.title, line: o.line, x: o.x, z: o.z, acts: [['pass', '넘기기', pass]] });
  }
  function take() { const k = now?.ring; if (!k) return; card.hide(); now.call = k; now.ring = null; now.jump = false; now.job.begin(k); }
  function pass() { const k = now?.ring; if (!k) return; now.job.away?.(k); D.lost('다른 근무자가 맡았습니다'); }

  // 함께하기: 같은 방의 같은 근무자
  function mates() { return (G()?.online?.duties?.() || []).map(p => ({ name: p.name, duty: readDuty(p.text) })).filter(p => p.duty?.role === now.role); }

  function step(dt) {
    if (!now || !dt) return; const n = now;
    const p = me(); if (n.px != null && hypot(p.x - n.px, p.z - n.pz) > JUMP) n.jump = true; n.px = p.x; n.pz = p.z;
    if (st.stay?.id?.startsWith?.('custody')) return stop('체포되어 근무가 끝났습니다');
    try { n.job.step?.(dt); } catch (e) { console.warn('[duty]', e); D.lost(''); }
    if (now !== n) return;
    n.m.clock = clock();
    if (!n.call && !n.ring) {
      if (n.m.idle) n.m.sum = `${n.m.clock}`;
      n.wait -= dt;
      if (ROLES[n.role].calls && n.wait <= 0 && !st.metro && !st.airRide && !G()?.traffic?.wanted?.level && (st.mode === 'walk' || st.mode === 'drive')) { const k = callAt(n.role, p.x, p.z, Date.now()); n.wait = 1; if (k.due && k.slot !== n.slot) ring(k); else n.wait = 2; }
    } else if (n.ring) { if ((n.ring.left -= dt) <= 0) pass(); }
    if (n.solved && (n.brag = (n.brag || 0) + dt) > 20) { n.solved = ''; n.brag = 0; }
    // 같은 신고를 친구가 먼저 해결했다: 함께 출동한 몫을 받는다
    if (n.call && (n.look = (n.look || 0) + dt) > 1) {
      n.look = 0; const L = mates().filter(m => m.duty.id === n.call.id), solved = L.find(m => m.duty.state === 2), was = n.with || []; n.with = L.filter(m => m.duty.state === 1).map(m => m.name);
      const came = n.with.find(x => !was.includes(x)); if (came) say(`${came}님이 함께 출동합니다`, 'info');
      if (solved && !n.job.holding?.()) { n.job.quit?.(); D.done({ base: worth(n.role, SEC.mate()), xp: 120, text: `${solved.name}님이 함께 해결했습니다` }); }
    }
  }

  async function start(role) {
    const R = ROLES[role]; if (!R) return false;
    if (now?.role === role) { stop('퇴근했습니다'); return false; }
    if (st.metro && role !== 'metro' && role !== 'ktx' || st.airRide || st.stay || st.airCabin || !['walk', 'drive'].includes(st.mode) || c.coll?.airport?.inside && role !== 'pilot') { say('밖에 나와서 출근할 수 있어요'); return false; } // 옮기지 못하면 하던 근무를 그대로 이어 간다
    if (now) stop('');
    const [M, q] = await Promise.all([R.module(), G().ensureQuests(), R.car ? G().ensureFleet?.() : null, role === 'sanitation' ? G().ensureInteract?.() : null]); if (now) return false;
    if (role === 'sanitation') {
      try { await G().fleet?.prepareSanitation?.(); }
      catch { say('수거차를 불러오지 못했어요. 다시 출근해 주세요'); return false; }
      if (now) return false;
    }
    const p = me(), base = R.post?.map(k => c.dispatch.nearest?.(k, p.x, p.z, 60000)).filter(Boolean).sort((a, b) => a.d - b.d)[0];
    now = { role, at: Date.now(), count: 0, earned: 0, wait: 8, slot: -1, call: null, ring: null, unit: base?.name || '', base, m: { kind: 'duty', duty: true, idle: true, x: NaN, z: NaN, step, on: a => { const f = now?.m.acts.find(x => x[0] === a)?.[2]; if (f) { f(); return true; } return a === 'off'; } } };
    now.job = M.create(c, D, role); off = c.dispatch.add({ frame(dt, t, addOb) { const q = G()?.quests; if (now && q && q.dutyNow !== now.m) return stop('', false); /* 다른 일감을 새로 받았다 */ now?.job.frame?.(dt, t, addOb); } }); st.duty = now;
    dress(role, now.job.wear); if (R.car && !now.job.ownCar) takeCar(R.car, R.livery);
    now.job.start?.(); idle(); if (!now.m.setup) say(`${R.icon} ${now.unit ? now.unit + ' ' : ''}${R.name} 근무를 시작합니다`); return !!q;
  }
  function stop(text, clear = true) {
    if (!now) return; const n = now; card.hide();
    try { n.job.stop?.(); } catch (e) { console.warn('[duty]', e); }
    giveCar(); off?.(); off = null; dress('', null); now = null; st.duty = null; if (clear) G()?.quests?.duty(null);
    if (text) say(n.count ? `${text}. ${n.count}건, ${n.earned.toLocaleString()}원` : text);
  }
  // 친구에게 알리는 내 근무: 0 대기, 1 출동 중, 2 방금 해결
  const token = () => !now ? '' : !now.call && now.solved ? packDuty(now.role, 2, now.solved) : packDuty(now.role, now.call ? 1 : 0, now.call?.id || '');
  return { start, stop, step, get token() { return token(); }, get now() { return now; }, get role() { return now?.role || null; }, get call() { return now?.call || null; }, D };
}

/** 출근 */
export async function clockIn(role) {
  const g = G(), t = await g?.ensureTraffic?.(); let d = t?.dispatch; for (let i = 0; !d && i < 80; i++) { await new Promise(r => setTimeout(r, 100)); d = g.traffic?.dispatch; }
  if (!d?.open) { g?.toast?.('잠시 뒤에 다시 출근해 주세요'); return false; }
  const duty = globalThis.__koopDuty ||= d.open(createDuty); return duty.start(role);
}
