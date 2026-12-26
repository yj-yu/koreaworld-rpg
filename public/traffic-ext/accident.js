// 접촉사고: 내 차가 달리던 시민의 차를 받은 뒤의 일 (번들 밖 모듈, dispatch.js가 부른다)
// 1) 받힌 차는 비상등을 켜고 그 자리에 선다. 내가 계속 달리면 아무 창도 뜨지 않는다.
// 2) 내가 차를 세우면 상대 운전자가 문을 열고 내려 내 창가로 온다. 보험 접수나 현금 합의를 고르면 돌아가 타고 떠난다.
//    창은 상대 운전자가 내 곁에 와 있을 때만, 차마다 한 번만 뜬다. 나중에를 누르거나 고르지 않으면 연락처만 주고받고 돌아간다.
//    버스와 이륜차는 기사가 내리지 않으므로, 내가 그 곁에 있을 때만 뜬다.
// 3) 그냥 가면 상대 운전자가 확률로, 본 시민이 있으면 그 시민도(life/witness.js) 112에 신고해 수배가 오른다. 신고 전에 돌아오면 다시 처리할 수 있다.
// 4) 치고 달아나면 열에 하나는(사용자 요청 10 %) 화가 나서 전속력으로 쫓아와 들이받는다(road-rage.js).
// 부서져 달릴 수 없는 차(내구도 FIRE 아래)와 세워 둔 차는 여기서 맡지 않는다.
//
// 충돌은 impacts.js가 'koop:crash' 사건으로 알린다. detail: { ag, car, closing 다가선 속도 m/s, mine, theirs 서로 상대 쪽으로 간 속도 m/s,
//   lossMe, lossThem 잃은 내구도 % }
//
// 돈과 법 (도로교통법 54조는 사고 뒤 서서 필요한 조치를 하고 인적 사항을 알리게 한다)
//   보험: 개인용 자동차보험 평균 보험료 68만 원(2025, 보험개발원 발표 보도). 사고 한 건이면 무사고 할인 10 %가 빠지고 건수 할증 6 %가 붙어 3년 가고,
//     물적사고 할증기준 200만 원을 넘으면 등급이 내려 5 %가 더 붙는다(뱅크샐러드 예시 요율). 여기서는 3년 치를 한 번에 낸다(단순화).
//   수리비, 과실 비율, 신고 확률, 다친 사람이 있을 만한 속도는 추정이다. 과실은 서로 상대 쪽으로 다가간 속도로만 어림한다.
import { createCrew } from './emergency-crew.js';
import { createHunt } from './road-rage.js';
import { openCar, readyDoors } from './car-door.js';
import { citizenWear } from '../npc/citizen-double.js';
import { roadVehicle } from '../lib/road-vehicle.js';
import { logSpend } from '../lib/spend-log.js';

const { min, max, abs, sin, cos, hypot, round, random } = Math;
const L = s => globalThis.__i18n?.tr?.(s) ?? s;
const fill = (s, o) => L(s).replace(/\{(\w)\}/g, (m, k) => o[k] ?? m), won = n => n.toLocaleString();
export const PREMIUM = 680000, SURCHARGE = { small: .16, big: .21, line: 2000000, years: 3 };
const TOUCH = 2;                      // 이보다 살살 닿으면 사고로 치지 않는다(m/s)
const HURT = 12;                      // 이보다 세게 받으면 다친 사람이 있을 사고로 본다(m/s)
const DEAD = 15;                      // 이 아래로 부서진 차는 달릴 수 없다(vehicle-wear.js FIRE)
const NEAR = 32, LEFT = 55, STAY = 1.2; // 이 안에 서면 내려서 온다, 이만큼 멀어지면 떠난 것이다(m), 이만큼 서 있으면 선 것이다(초)
const DAWDLE = 45, ANSWER = 90;       // 서지 않고 둘레를 돌면 떠난 것으로, 끝내 만나지 못하면 그냥 보낸다(초)
const JOBS = 4;
const CLOSE = 2.4, SEAT = 4.2, IDLE = 6; // 곁에 온 것으로 치는 거리(m): 걸어온 사람, 앉아 있는 기사. 창을 거둔 뒤 다시 서 있으면 끝낸다(초)
export const RAGE = .1, BOLT = [18, 5]; // 보복하러 쫓아올 확률, 달아나는 것으로 보는 거리(m)와 속력(m/s)

/** 내 과실(%): mine, theirs는 서로 상대 쪽으로 간 속도. 나만 다가갔으면 100, 상대만이면 0 */
export function faultOf(mine, theirs) {
  const a = max(0, mine), b = max(0, theirs);
  if (a < .4) return b < .4 ? 50 : 0;
  if (b < .4) return 100;
  return min(90, max(10, round(a / (a + b) * 10) * 10));
}
/** 잃은 내구도(%)로 어림한 수리비(원, 추정) */
export const repairOf = loss => round((200000 + 60000 * max(0, loss)) / 10000) * 10000;
/** 보험으로 하면 내가 내는 돈: 3년 동안 오르는 보험료 */
export const premiumOf = repair => round(PREMIUM * (repair > SURCHARGE.line ? SURCHARGE.big : SURCHARGE.small) * SURCHARGE.years / 1000) * 1000;
export const cashOf = (repair, fault) => round(repair * fault / 100 / 10000) * 10000;
/** 그냥 갔을 때 상대가 신고할 확률: 얼굴과 번호를 본 뒤거나 세게 받혔으면 더 높다 */
export const reportChance = (closing, met) => min(.95, .5 + (met ? .3 : 0) + (closing > 8 ? .15 : 0));

const T = {
  hit: '💥 접촉사고가 났어요. 차를 세우면 상대 운전자와 처리할 수 있어요',
  kick: '접촉사고',
  mine: '“괜찮으세요? 어떻게 처리할까요?” 내 과실 {f}%, 상대 차 수리비 약 {w}원 (추정)',
  theirs: '“죄송합니다, 제가 못 봤어요.” 내 과실 {f}%, 수리비는 상대가 내요 (추정)',
  ins: '보험 접수 (보험료 +{w}원)', cash: '현금 합의 ({w}원)', poor: '현금 합의 ({w}원, 잔액 부족)', fix: '상대 보험으로 수리', let: '괜찮다고 하고 보내기', later: '나중에',
  insOk: '📄 보험으로 접수했어요. 3년 동안 오를 보험료 {w}원을 냈어요', cashOk: '🤝 현금 {w}원으로 합의했어요', short: '💸 가진 돈이 모자라 {w}원만 냈어요. 나머지는 나중에 청구돼요',
  fixOk: '🔧 상대 보험으로 내 차를 고쳤어요', letOk: '🤝 서로 괜찮다고 하고 헤어졌어요',
  laterOk: '📇 연락처만 주고받고 헤어졌어요', rage: '😡 받힌 차가 화가 나서 쫓아와요!',
  why: '뺑소니 신고', person: '사고 상대를 차로 침', owe: '⚖️ 뺑소니 피해 배상금 {w}원을 냈어요', spend: '접촉사고 처리', police: '뺑소니 피해 배상',
};
export const TEXTS = T;

export function createService(c) {
  const { THREE, scene, st, toast } = c, G = () => globalThis.__game, W = () => G()?.traffic?.wanted;
  const crew = createCrew({ ...c, said: () => L(T.person) }, { blows: () => 'driver' }), jobs = [], roll = c.random || random;
  const asked = new WeakMap(); // 창을 띄운 차: 차마다 한 번뿐이다
  const stats = { raged: 0, rams: 0, crashes: 0, settled: 0, fled: 0, reported: 0 };
  let serial = 0, told = -99, clock = 0, owed = 0, px = NaN, pz = NaN, busy = false;
  const card = c.card || (async (...a) => (await import('../god/visit.js')).sideCard(...a));

  // ---- 충돌 ----
  function crash(d) {
    const { ag, car, closing } = d;
    if (!(closing > TOUCH) || !ag || ag.parked || ag.police || ag.emg || ag.em || ag.pursuit || ag.flung /* 튕겨 나와 쓰러졌다(road-effects.js) */ || !ag.active || car?.raceMode || car?.raceLock) return null;
    if (!roadVehicle()) return null; // 배와 비행기는 빼고
    let job = jobs.find(j => j.ag === ag && j.spawn === ag.spawnN && !j.over);
    if (job && (job.hunt.on || job.hunt.out)) { const n = job.hunt.rams; job.hunt.hit(); stats.rams += job.hunt.rams - n; return job; } // 쫓아와 받은 것은 내 과실이 아니다
    if (job) { job.closing = max(job.closing, closing); job.them += d.lossThem || 0; job.me += d.lossMe || 0; job.fault = max(job.fault, faultOf(d.mine, d.theirs)); return job; }
    const m = ag.motion;
    job = { id: 'hit' + ++serial, ag, spawn: ag.spawnN, x: m[4], y: m[5], z: m[6], closing, them: d.lossThem || 0, me: d.lossMe || 0, fault: faultOf(d.mine, d.theirs),
      // 버스 기사는 승객을 두고, 이륜차 기사는 넘어진 차를 두고 오지 않는다: 자리에서 처리한다
      walks: !ag.isBus && G()?.fleet?.specs?.[ag.model]?.kind !== 'moto', asked: asked.get(ag) === ag.spawnN, hunt: createHunt(c, ag), state: 'wait', t: 0, stop: 0, dt: 0, met: false, over: false, person: null, car: null };
    jobs.push(job); stats.crashes++; readyDoors();
    while (jobs.length > JOBS) end(jobs[0]);
    if (!W()?.level && clock - told > 20) { told = clock; toast?.(L(T.hit)); }
    return job;
  }
  // taken: 운전자가 내리는 일을 여기서 맡았다. 아니면(부서져 달릴 수 없는 차, 이미 내려 있는 운전자) after-crash.js가 맡는다
  const heard = e => {
    const d = e.detail, job = crash(d); if (!job) return;
    const c = globalThis.__koopAfterCrash?.cases?.get(d.ag);
    if (c?.b?.o.visible) { job.walks = false; job.body = c.b.o; } else if (job.person || drives(job)) { if (c) globalThis.__koopAfterCrash.take(d.ag); d.taken = true; hold(job); }
  };
  globalThis.addEventListener?.('koop:crash', heard);

  // ---- 상태 ----
  const mine = job => job.ag.active && job.ag.spawnN === job.spawn && job.ag.respawn !== 3; // 치워졌거나 내가 빼앗은 차가 아니다
  const drives = job => mine(job) && (job.ag.condition ?? 100) >= DEAD && job.ag.vacant !== 'thrown'; // thrown: 운전자가 튕겨 나갔다(road-effects.js)
  const side = (job, s, a) => { const m = job.ag.motion; return [m[4] + m[7] * a + m[8] * s, m[6] + m[8] * a - m[7] * s]; };
  // after-crash.js는 이 차를 서 있는 사고 차로만 보고, 운전자는 여기서 내린다
  function release(job) { if (job.ag.hz === job) job.ag.hz = null; if (!jobs.some(j => j !== job && j.ag === job.ag)) globalThis.__koopAfterCrash?.held?.delete(job.ag); }
  function hold(job) {
    if (!drives(job)) { release(job); return; }
    if (job.hunt.on || job.hunt.out) { release(job); return; }
    const { ag } = job, m = ag.motion; ag.hz = job; ag.sig = 3; globalThis.__koopAfterCrash?.held?.add(ag); // hz: 교차로 앞 방향지시등보다 비상등이 먼저다(src/traffic)
    if (!ag.skid) { m[1] = 0; m[2] = max(m[2], 3); } // 1.5초 아래로 남으면 떠날 차로 보고 왼쪽 깜빡이를 켠다(carjack/street-traffic.js)
  }
  function shut(job) { job.card?.remove(); job.card = null; }
  function closeCar(job) { job.car?.dispose(); job.car = null; if (job.ag.vacant === job) job.ag.vacant = null; }
  function end(job) {
    if (job.over) return;
    job.over = true; release(job); shut(job); if (job.off && drives(job)) job.hunt.leave(); else if (!job.hunt.out || !drives(job)) job.hunt.dispose(); closeCar(job); job.person?.remove(); globalThis.__koopWitness?.drop?.(job.id);
    if (mine(job) && drives(job)) { job.ag.sig = 0; if (job.ag.motion[2] > .6) job.ag.motion[2] = .6; }
    const i = jobs.indexOf(job); if (i >= 0) jobs.splice(i, 1);
  }
  function go(job, state) { shut(job); job.state = state; job.t = 0; job.script = state === 'meet' ? meet(job) : state === 'rage' ? rage(job) : state === 'back' ? back(job) : null; }

  // ---- 돈 ----
  async function pay(w, icon, name) {
    const q = await G()?.ensureQuests?.().catch(() => null); if (!q?.addWon) return w; // 지갑이 아직 없으면 낸 것으로 친다(다른 가게와 같음)
    const v = max(0, min(w, q.stats?.().won ?? 0));
    if (v && q.addWon(-v) === false) return 0;
    if (v) logSpend(icon, L(name), v);
    return v;
  }
  const settle = async (job, pick) => {
    stats.settled++; job.deal = pick; const repair = repairOf(job.them);
    go(job, 'back');
    if (pick === 'fix') { const C = st.car; if (C && !C.wrecked) C.hp = 100; toast?.(L(T.fixOk)); return; }
    if (pick === 'later') { toast?.(L(T.laterOk)); return; }
    if (pick === 'let') { toast?.(L(T.letOk)); return; }
    const w = pick === 'cash' ? cashOf(repair, job.fault) : premiumOf(repair), paid = await pay(w, '🚗', T.spend);
    toast?.(paid < w ? fill(T.short, { w: won(paid) }) : fill(pick === 'cash' ? T.cashOk : T.insOk, { w: won(w) }));
  };
  async function offer(job) {
    if (busy || job.asked) return;
    busy = true;
    const repair = repairOf(job.them), guilty = job.fault >= 50, cash = cashOf(repair, job.fault), esc = s => s.replace(/[&<>]/g, x => `&#${x.charCodeAt(0)};`);
    try {
      const q = await G()?.ensureQuests?.().catch(() => null), have = q?.addWon ? q.stats?.().won ?? 0 : Infinity;
      if (job.over || job.state !== 'talk') return;
      const keys = guilty ? ['ins', 'cash'] : ['fix', 'let'];
      const list = guilty ? [{ t: fill(T.ins, { w: won(premiumOf(repair)) }) }, { t: fill(have < cash ? T.poor : T.cash, { w: won(cash) }), off: have < cash }] : [{ t: L(T.fix) }, { t: L(T.let) }];
      const el = await card(`<div class="k" translate="no">${esc(L(T.kick))}</div><p class="t" translate="no">${esc(fill(guilty ? T.mine : T.theirs, { f: job.fault, w: won(repair) }))}</p>`, list, i => { if (!job.over && job.state === 'talk') settle(job, keys[i]); }, T.later);
      if (job.over || job.state !== 'talk') return void el?.remove();
      job.card = el; job.asked = true; asked.set(job.ag, job.spawn);
      el?.addEventListener?.('click', e => { if (e.target.closest?.('[data-i="-1"]') && !job.over && job.state === 'talk') settle(job, 'later'); });
    } catch (e) { console.warn('[accident]', e); job.asked = true; } finally { busy = false; }
  }

  // ---- 상대 운전자 ----
  const pause = function* (job, s) { for (let t = 0; t < s; t += job.dt) yield; };
  const swing = function* (job, to) { const v = job.car; if (!v) return; const a = v.open; globalThis.__koopSfx?.cue?.(to ? 'door_open' : 'door_close', .35, job.x, job.z); for (let t = 0; t < .6; t += job.dt) { v.swing(a + (to - a) * t / .6); yield; } v.swing(to); };
  // 내 운전석 창가, 걷는 중이면 내 앞
  function spot() {
    const P = st.pos; if (st.mode !== 'drive') return [P.x, P.z, 1.35];
    const C = st.car, sp = G()?.fleet?.currentSpec, fx = -sin(C.yaw), fz = -cos(C.yaw), w = (+sp?.width || 1.85) / 2 + .7;
    return [C.pos.x + fz * w + fx * .3, C.pos.z - fx * w + fz * .3, .45];
  }
  // 상대 운전자가 지금 내 곁에 있나. 내리지 않는 기사는 제 자리에 앉은 채로 잰다
  function beside(job) {
    const m = job.person, [x, z] = spot();
    if (m) return m.at && !m.down && m.o.visible && hypot(m.x - x, m.z - z) < CLOSE;
    const P = st.mode === 'drive' ? st.car.pos : st.pos, b = job.body?.parent && job.body.position, s = b ? [b.x, b.z] : side(job, .4, job.ag.isBus ? job.ag.len * .38 : 0);
    return hypot(s[0] - P.x, s[1] - P.z) < (b ? 3 : SEAT);
  }
  const face = () => { const p = st.mode === 'drive' ? st.car.pos : st.pos; return [p.x, p.z]; };
  function* getOut(job) {
    const { ag } = job;
    while (ag.skid || ag.motion[1] > .1) yield;
    const [x, z] = side(job, (ag.wid || 1.85) / 2 + .55, .15);
    // 끌려 나오는 운전자(carjack.js driverId)와 같은 사람
    const id = 'driver-' + ag.model + '-' + ag.slot + '-' + ag.edge?.id;
    const m = job.person = crew.add({ id, dress: citizenWear(id), x, z, y: ag.motion[5], yaw: ag.motion[9] + Math.PI / 2 });
    m.mortal = 'driver'; m.o.visible = false;
    while (!m.ready) yield;
    if (ag.im?.rIM?.geometry?.attributes?.aSig && !ag.im.riderSlots) try { job.car = openCar(THREE, scene, ag, c.veil); } catch (e) { console.warn('[accident]', e); }
    ag.vacant = job; yield* swing(job, 1);
    m.o.visible = true; yield* pause(job, .5); yield* swing(job, 0);
  }
  function* meet(job) {
    if (job.walks && !job.person) yield* getOut(job);
    const m = job.person;
    if (m) {
      job.met = true; m.act(null);
      for (let t = 0; t < 25; t += job.dt) { const [x, z, near] = spot(); if (m.go(x, z, { speed: 1.7, near, face: face() }) && !m.down) break; yield; }
      m.stop(); m.face(face());
    }
    job.met = true; job.state = 'talk'; job.t = 0; job.script = talk(job);
  }
  function* talk(job) {
    const m = job.person; let t = 0;
    if (!m) return;
    m.n.d?.acts?.start?.(job.fault >= 50 ? 'talk_both' : 'bow', { side: 'R' });
    for (;;) {
      const [x, z, near] = spot(); if (hypot(m.x - x, m.z - z) > near + 1.6) m.go(x, z, { speed: 1.7, near, face: face() }); else if (m.at) m.face(face());
      if ((t += job.dt) > 6 && m.at && !m.down) { t = 0; m.n.d?.acts?.start?.('talk_hand', { side: 'R' }); }
      yield;
    }
  }
  function* back(job) {
    const m = job.person;
    if (m && !m.down) {
      if (job.deal === 'cash') { m.n.d?.acts?.start?.('take', { side: 'R' }); yield* pause(job, 1.6); }
      else if (job.deal === 'ins') { m.act('call'); yield* pause(job, 5); m.act(null); }
      else if (job.deal) { m.n.d?.acts?.start?.('bow', { side: 'R' }); yield* pause(job, 1.6); }
    }
    if (m && mine(job)) {
      const [x, z] = side(job, (job.ag.wid || 1.85) / 2 + .55, .15);
      for (let t = 0; t < 40; t += job.dt) { if (!mine(job) || m.go(x, z, { speed: 1.5, near: .35, face: job.ag.motion[9] }) && !m.down) break; yield; }
      while (m.down) yield;
      if (mine(job)) { yield* swing(job, 1); yield* pause(job, .2); m.remove(); job.person = null; yield* swing(job, 0); }
    }
    if (job.person) { yield* stray(job); return; }
    yield* pause(job, .8); end(job);
  }
  // 제 차가 없어진 사람: 그 자리에 서서 전화하다가, 내가 멀어지면 사라진다
  function* stray(job) { const m = job.person; job.stray = true; m.stop(); while (!m.down && job.t < 120) { m.act('call'); yield; } while (m.down) yield; end(job); }

  // ---- 보복 운전 ----
  // 달아나는 것이 보이면 한 번만 정한다. 버스와 이륜차, 내가 받힌 사고는 빼고
  const furious = job => job.walks && job.fault >= 50 && drives(job) && (job.temper ??= roll() < RAGE);
  function* rage(job) {
    const { ag, hunt: h } = job; let m = job.person;
    if (m) { // 내려 있었으면 뛰어가 탄다
      m.act(null); const [x, z] = side(job, (ag.wid || 1.85) / 2 + .55, .15);
      for (let t = 0; t < 15; t += job.dt) { if (m.down || !mine(job) || m.go(x, z, { speed: 4.6, near: .5, face: ag.motion[9] })) break; yield; }
      if (m.down || !mine(job) || !m.at) { job.temper = false; flee(job, true); return; }
      yield* swing(job, 1); m.remove(); job.person = null; yield* swing(job, 0); closeCar(job);
    }
    while (ag.skid && !ag.skid.target) yield;
    stats.raged++; job.temper = false; h.begin(); toast?.(L(T.rage)); let beep = 0;
    while (!h.done) {
      if (!mine(job)) return end(job);
      if ((ag.condition ?? 100) < DEAD || st.car?.wrecked || G()?.carjack?.down) break;
      ag.lamp = clock * 5 % 2 < 1 ? 8 : 0; if ((beep -= job.dt) < 0 && h.d < 80) { beep = 3 + roll() * 2; globalThis.__koopHonk = { x: job.x, z: job.z, t: globalThis.performance?.now?.() ?? 0 }; globalThis.__koopSfx?.cue?.('horn', .55 * (1 - h.d / 110), undefined, undefined, { own: true, dur: 1.1 }); }
      yield;
    }
    ag.lamp = 0;
    if (h.done === 'stopped' && !job.asked && drives(job)) { h.on = false; ag.motion[1] = 0; job.off = true; go(job, 'meet'); return; } // 차를 세웠으면 내려서 따진다
    if (drives(job)) h.leave(); else h.dispose();
    job.off = false; if (h.done === 'stopped') { job.state = 'back'; job.script = back(job); } else flee(job, true);
  }

  // ---- 뺑소니 ----
  function flee(job, met) {
    go(job, 'fled'); stats.fled++;
    if (job.fault === 0) { if (job.person) go(job, 'back'); else end(job); return; } // 받힌 쪽은 신고당하지 않는다
    // 가까운 순찰차가 보고 있었으면 바로 안다(추정 80 m)
    const cop = (c.agents || []).some(a => a.police && a.active && !a.pursuit && hypot(a.motion[4] - job.x, a.motion[6] - job.z) < 80);
    job.calls = cop ? 1.5 : roll() < reportChance(job.closing, met) ? 4 + roll() * 5 : null;
    if (job.seen === undefined) { job.seen = null; globalThis.__koopWitness?.call?.({ id: job.id, kind: 'hitrun', to: 112, x: job.x, y: job.y, z: job.z, see: 45, done: ok => { job.seen = !!ok; } }); }
    if (job.person && job.calls != null) job.person.act('call');
  }
  function report(job) {
    stats.reported++; job.reported = true; owed += cashOf(repairOf(job.them), job.fault);
    const w = W(), stars = job.closing > HURT ? 2 : 1;
    if (w && w.level < stars) w.add(stars - w.level, L(T.why)); // 이미 쫓기는 중이면 더 올리지 않는다
  }
  function court() { // 붙잡히면 벌금(carjack.js payBust)과 따로 상대 차 수리비를 문다
    const w = W(); if (!owed || !w) return;
    if (w.held && !w.level) { const sum = owed; owed = 0; pay(sum, '⚖️', T.police).then(v => v && setTimeout(() => toast?.(fill(T.owe, { w: won(v) })), 5200)); }
    else if (!w.level) owed = 0;
  }

  // ---- 한 프레임 ----
  function step(job, dt, P, speed) {
    job.dt = dt; job.t += dt; job.hunt.track(P, dt); hold(job);
    if (mine(job)) { const m = job.ag.motion; job.x = m[4]; job.y = m[5]; job.z = m[6]; }
    if (job.person?.away) { job.person.remove(); job.person = null; go(job, 'back'); } // 병원으로 실려 갔다. 차는 제 길을 간다(단순화)
    if (job.car && (job.ag.skid || !mine(job))) closeCar(job);
    job.car?.step();
    const still = speed < .7, d = hypot(P.x - job.x, P.z - job.z);
    job.stop = still ? job.stop + dt : 0;
    const gone = !mine(job);
    if (job.state === 'wait') {
      if (d > BOLT[0] && speed > BOLT[1] && furious(job)) return go(job, 'rage');
      if (d > LEFT || job.t > DAWDLE && !still) return flee(job, false);
      if (d < NEAR && job.stop > STAY) { if (drives(job) && !job.asked) { if (!job.ag.skid) go(job, 'meet'); } else if (job.stop > 5) end(job); } // 못 달리는 차 곁에 서 있었으면 떠난 것이 아니다
    } else if (job.state === 'meet' || job.state === 'talk') {
      if (d > BOLT[0] * 1.5 && speed > BOLT[1] && furious(job)) return go(job, 'rage');
      if (d > LEFT) return flee(job, job.met);
      if (gone) { if (!job.person) return end(job); go(job, 'back'); }
      else if (job.state === 'talk') {
        if (job.card && !job.card.isConnected) return settle(job, 'later'); // 고르지 않아 저절로 닫혔다
        if (speed > 2) { shut(job); job.idle = 0; } // 움직이면 창을 거둔다
        else if (job.asked) { if (!job.card && !busy && still && (job.idle = (job.idle || 0) + dt) > IDLE) settle(job, 'later'); }
        else if (still && beside(job) && !globalThis.document?.getElementById?.('god-vg')) offer(job);
        else if (still && job.t > ANSWER) go(job, 'back'); // 끝내 만나지 못했다
      }
    } else if (job.state === 'fled') {
      if (!job.reported && (job.calls != null && job.t > job.calls || job.seen)) report(job);
      if (!job.reported && d < NEAR && job.stop > STAY && drives(job) && !job.asked && !job.hunt.out) { globalThis.__koopWitness?.drop?.(job.id); job.seen = undefined; return go(job, 'meet'); }
      if (job.reported ? job.t > max(8, (job.calls || 0) + 3) : job.t > 12) go(job, 'back');
    } else if (job.stray && d > 70) return end(job);
    const now = job.script; if (now?.next().done && job.script === now) job.script = null; // 끝나면서 다음 할 일을 넣었으면 그대로 둔다
  }
  return {
    jobs, crew, stats, crash,
    frame(dt, now, addOb) {
      if (!dt) return;
      clock = now; court();
      const P = st.mode === 'drive' ? st.car.pos : st.pos, moved = hypot(P.x - px, P.z - pz); px = P.x; pz = P.z;
      if (!jobs.length) { if (crew.list.length) crew.frame(dt, addOb); return; }
      if (moved > 60) { for (const j of [...jobs]) end(j); return; } // 순간이동은 도망이 아니다
      const speed = min(moved / dt, st.mode === 'drive' ? hypot(st.car.speed || 0, st.car.kickX || 0, st.car.kickZ || 0) : 99);
      for (const job of [...jobs]) try { step(job, dt, P, speed); } catch (e) { console.warn('[accident]', e); end(job); }
      crew.frame(dt, addOb);
    },
    dispose() { globalThis.removeEventListener?.('koop:crash', heard); for (const j of [...jobs]) end(j); crew.dispose(); },
  };
}
