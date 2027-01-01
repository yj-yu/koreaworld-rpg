// 응급실 (번들 밖 모듈): 구급차에 실려 온 플레이어가 치료받고 병원비를 내고 걸어 나온다. 응급의료기관 앞에서는 걸어서도 들어간다.
// 부르는 곳: traffic-ext/ambulance.js. 방의 모양은 er-build.js, 걷기와 카메라와 사람들은 stay-room.js가 맡는다.
//   arrive({ base, at, by })   base { name, x, z, grade }. at: 내린 자리 [x, z], 없으면 병원 앞으로 옮긴다. by: 'ambulance' | 'heli' | 'walk'.   covered(): 화면이 가려진 때 한 번
//   admit(entry, base)         구급차가 데려간 시민. 그 병원 응급실 침대에 한동안 누워 있다
// 병원비: 등급과 증상에 따라 lib/er-copay.js. 실려 왔거나 체력이 SERIOUS 아래면 무거운 증상, 걸어 들어와 가볍게 다친 곳을 보이면 가벼운 증상(추정).
//   119 구급차는 실제처럼 돈을 받지 않는다. 지갑이 모자라면 응급의료비 대지급 제도처럼 나라가 먼저 내고 다음에 갚는다.
// 내지 않고 그냥 나갈 수도 있다: 범죄라 수배 ★ 하나가 붙고, 안 낸 돈은 밀린 병원비로 남는다. 돈이 모자란 사람은 해당하지 않는다(위처럼 창구에서 처리하고 나간다).
// 치료 시간과 회복은 놀이를 위해 몇십 초로 줄였다(실제 응급실에는 보통 몇 시간 머문다).
import { buildEr, BEDS, BED_Y, DOOR, DESK, TRIAGE, HUB, SEATS } from './er-build.js';
import { openStay, stayId } from './stay-room.js';
import { friends } from '../online/place.js';
import { doorway } from './building-door.js';
import { citizenAvatar } from '../npc/citizen-avatar.js';
import { visitor } from '../lib/visitor.js';
import { logSpend } from '../lib/spend-log.js';
import { GRADES, erWon, gradeNo } from '../lib/er-copay.js';
import { ER_DEBT as DEBT, billingBody, selectedBody, onLivelihood } from '../god/body.js';

const { PI, hypot, min, max, atan2, round, sin, cos } = Math;
const G = () => globalThis.__game;
const STAYS = 15 * 60e3; // 데려온 시민이 침대에 머무는 시간(ms, 추정)
const LOOK = 11, CURE = 13, EDGE = 2.6;                     // 진찰, 처치, 침대에 걸터앉은 시간(초)
export const SERIOUS = 40;                                  // 이 체력 아래로 걸어 들어오면 무거운 증상(추정)
/** 거점 자료의 등급(1~4)이나 이름을 등급 이름으로 */
export const rankOf = grade => GRADES[gradeNo(grade) - 1];
/** 걸어 들어온 사람은 체력으로, 실려 온 사람은 늘 무거운 증상으로 본 병원비 */
export const feeOf = (base, { sick = false, hp = 100, who = null } = {}) => erWon(base?.grade, { mild: !sick && hp >= SERIOUS, age: +who?.age, aid: !!who && onLivelihood(who), name: base?.name });
/** 지갑 b원에서 f원과 밀린 돈 d원을 낸다: { pay 지금 내는 돈, owe 나라가 먼저 내고 남는 빚 } */
export const settle = (b, f, d = 0) => { const pay = max(0, min(f + d, Math.floor(b) || 0)); return { pay, owe: f + d - pay }; };
const debt = () => {
  try { return max(0, +localStorage.getItem(DEBT) || 0); } catch { return 0; }
};
// A receipt changes two records. Save the balance before spending cash,
// and restore the original bytes if the wallet turns down the debit.
function receipt(fee, wallet, cash = 0) {
  const raw = localStorage.getItem(DEBT), prior = raw == null ? 0 : JSON.parse(raw);
  if (!Number.isSafeInteger(prior) || prior < 0 || !Number.isSafeInteger(prior + fee)) return;
  const result = settle(cash, fee, prior), { pay, owe } = result;
  const changed = prior !== owe;
  if (changed) localStorage.setItem(DEBT, String(owe));
  if (pay > 0) {
    let ok = false;
    try { ok = wallet.addWon(-pay, { requireSave:true }) !== false; }
    finally {
      if (changed && !ok) {
        if (raw == null) localStorage.removeItem(DEBT);
        else localStorage.setItem(DEBT, raw);
      }
    }
    if (!ok) return;
  }
  return result;
}
// An unavailable store must not trap a patient in the room. Keep only
// unposted fees in this tab, shared by the walk-in and rescue entrances.
const waitingBills = new Map();
// An unreadable body index is not the default player. Never debit a
// wallet after another tab has changed the owner of the live records.
function owner() {
  try { return billingBody(globalThis.localStorage); } catch { return null; }
}
function visitorId() {
  try { return selectedBody(globalThis.localStorage) ?? owner(); } catch { return null; }
}
const pending = id => waitingBills.get(id) || 0;
function settleBill(patient, fee, wallet, cash) {
  try {
    const id = owner();
    if (!id || patient !== id) return;
    const result = receipt(fee + pending(id), wallet, cash);
    if (!result || !waitingBills.size) return result;
    waitingBills.delete(id);
    if (!waitingBills.size) {
      globalThis.removeEventListener?.('koop:body-save', retryBill);
      globalThis.removeEventListener?.('pagehide', retryBill);
    }
    return result;
  } catch { /* retain the same charge and offer another attempt */ }
}
function retryBill(event) {
  const patient = owner();
  // A fee with no proven owner must never follow a different body.
  if ((!patient || pending(patient) && !settleBill(patient, 0)) && event.type === 'koop:body-save') event.preventDefault();
}
function holdBill(patient, fee) {
  if (!fee) return;
  if (!waitingBills.size) {
    globalThis.addEventListener?.('koop:body-save', retryBill);
    globalThis.addEventListener?.('pagehide', retryBill);
  }
  waitingBills.set(patient, (waitingBills.get(patient) || 0) + fee);
}
const UNPAID = '병원비를 내지 않고 나감';
const PAY = [DESK.x, DESK.z - .75];
const me = () => { const n = G()?.npc; return (typeof n === 'function' ? n() : n)?.life?.n || null; };
const won = n => n.toLocaleString('ko-KR') + '원';

// ---- 옷차림(추정): 의사는 수술복 위에 흰 가운, 간호사는 수술복, 원무과는 셔츠에 이름표 ----
const worker = (look, id, over, gear, dye) => {
  const f = look.hashOf(id) & 256, p = look.archAvatar({ uuid: id, age: 27 + look.hashOf(id) % 26 }, f ? 'kr-office-f' : 'kr-office-m'); delete p.trim; delete p.outer;
  Object.assign(p, { top: f ? 'f-adventurer-top' : 'm-adventurer-top', legs: f ? 'f-suit-legs' : 'm-suit-legs', feet: f ? 'f-casual-feet' : 'm-casualhoodie-feet' }, f ? { hair: 'f-lowpony' } : { hair: 'm-crop' }); p.acc = {};
  Object.assign(p.colors, over); return { profile: p, opts: { id, age: 27 + look.hashOf(id) % 26, gear, dye } };
};
export const WEAR = {
  doctor: (look, id) => worker(look, id, { top: '#3d6f78', bottom: '#2f565e', shoes: '#e9ebe8' }, { wear: ['scrubs *', 'lab-coat #f3f4f0'], chest: ['name'], dye: { top: { a: '#3d6f78' }, legs: { a: '#2f565e' }, feet: { a: '#e9ebe8' } } }),
  nurse: (look, id) => worker(look, id, { top: '#4f86a6', bottom: '#3f6f8c', shoes: '#f1f1ee' }, { wear: ['scrubs *'], chest: ['name'], dye: { top: { a: '#4f86a6' }, legs: { a: '#3f6f8c' }, feet: { a: '#f1f1ee' } } }),
  desk: (look, id) => worker(look, id, { top: '#e9e6df', bottom: '#2b2d32', shoes: '#1c1d20' }, { chest: ['name'], sleeve: '#e9e6df', dye: { top: { a: '#e9e6df' }, legs: { a: '#2b2d32' }, feet: { a: '#1c1d20' } } }),
};
const indoorsOf = p => { const q = { ...p, acc: { ...p.acc } }; delete q.outer; delete q.acc.back; delete q.acc.hat; if (q.trim === 'puffer') delete q.trim; return q; };
const plain = (look, id, age) => { const f = look.hashOf(id) & 256, p = look.archAvatar({ uuid: id, age }, 'kr-' + (age >= 65 ? 'senior' : age >= 34 ? 'office' : 'youth') + (f ? '-f' : '-m')); delete p.outer; if (p.trim === 'puffer') delete p.trim; return { profile: p, opts: { id, age } }; };
const lying = b => ({ x: b.x - b.head * .04, z: b.z, y: BED_Y - .05, yaw: -b.head * PI / 2 }); // 머리는 yaw의 반대쪽

export function createEr({ dispatch = null, toast = null } = {}) {
  const ward = []; let S = null, busy = false, asked = false, spots = [], spotT = 0;
  const CA = () => globalThis.__koopCasualties;
  const heal = v => { if (CA()) CA().setHp('player', max(CA().hp('player'), v)); };
  const here = base => { const t = Date.now(); for (let i = ward.length; i--;) if (t - ward[i].at > STAYS) ward.splice(i, 1); return ward.filter(w => w.base === base.name); };
  function admit(e, base) {
    if (!base || e?.who === 'player') return; const n = G()?.npc, N = typeof n === 'function' ? n() : n, npc = e.who === 'citizen' ? (N?.pool?.(e.x, e.z) || N?.citizens || []).find(c => c?.uuid === e.key) : null;
    ward.push({ id: String(e.key), npc, name: e.who === 'citizen' ? e.name : '', base: base.name, at: Date.now() }); if (ward.length > 12) ward.shift();
  }

  // 병원 문 앞. 건물을 못 찾으면 길가: 지도에 찍힌 자리는 건물 한가운데일 때가 많다
  const gate = base => { const d = doorway(base); return d ? [d.x, d.z] : kerb(...front(base)); };
  function front(base) {
    const g = G(), r = g.streamer?.nearestRoad?.(base.x, base.z, 120); if (!r) return [base.x, base.z];
    const dx = base.x - r.x, dz = base.z - r.z, d = hypot(dx, dz) || 1, k = min(d, 5); return [r.x + dx / d * k, r.z + dz / d * k];
  }

  // 차도 위라면 가장 가까운 보도로: 사방 .5 m가 보도인 자리
  function kerb(x, z) {
    const g = G(), C = g.streamer?.collider, on = (a, b) => C.sidewalkAt(a, b) > -1e8; if (!C?.sidewalkAt) return [x, z];
    for (let d = 0; d <= 20; d += .8) for (let i = 0, n = d ? 16 : 1; i < n; i++) {
      const a = x + sin(i / n * 2 * PI) * d, b = z + cos(i / n * 2 * PI) * d;
      if (!on(a, b) || !on(a + .5, b) || !on(a - .5, b) || !on(a, b + .5) || !on(a, b - .5)) continue;
      return [a, b];
    }
    return [x, z];
  }

  // Walk-ins have no ambulance record. Reuse one listener for the whole
  // stay in this body, including the time a wallet response can take.
  let patient;
  function directVisit() {
    if (!patient || patient.aborted) {
      const controller = new AbortController();
      globalThis.addEventListener?.('koop:body', () => controller.abort(), { once: true });
      patient = controller.signal;
    }
    return patient;
  }

  async function arrive({ base, at = null, by = 'ambulance', covered = null, signal = directVisit() }) {
    const g = G(), st = g?.st;
    if (signal?.aborted || !free() || st?.mode !== 'walk' || !base) return false;
    const request = busy = signal || {};
    try {
      let [x, z] = at || front(base);
      if (hypot(x - st.pos.x, z - st.pos.z) > 40 && await g.teleport(x, z, false, { signal }) === false) return false;
      if (signal?.aborted || G() !== g || g.st !== st || st.mode !== 'walk') return false;
      [x, z] = kerb(x, z);
      { st.pos.x = x; st.pos.z = z; st.pos.y = g.surfaceAt?.(st.pos.x, st.pos.z, st.pos.y + 1) ?? st.pos.y; }
      return await room(base, by, covered, signal);
    } catch (e) {
      if (!signal?.aborted) console.warn('[er]', e);
      return false;
    } finally { if (busy === request) busy = false; }
  }

  async function room(base, by, covered, signal) {
    const g = G(), patients = here(base).slice(-3), taken = [4, 6, 2]; // 내 침대는 언제나 비어 있다
    const others = friends({ id: stayId('er', base.name, base), at: base }), mine = [1, 5, 3, 7, 0].find(i => !others.some(f => hypot(f.x - BEDS[i].x, f.z - BEDS[i].z) < 1.3)) ?? 1; // 친구가 누운 침대는 비켜 간다
    const seedOf = s => { let h = 7; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; return h; }, seed = seedOf(base.name);
    while (patients.length < 2) patients.push({ id: `er-${seed}-${patients.length}`, name: '' });
    const R = buildEr(g.THREE, { full: taken.slice(0, patients.length), mine, name: base.name, rank: rankOf(base.grade) });
    const bed = BEDS[mine], sick = by !== 'walk', lie = lying(bed);
    // A second tab can replace the live balance while the first still
    // shows this patient's receipt. Read storage on changes, not per frame.
    const patient = visitorId();
    let balance = (patient && patient === owner() ? debt() : 0) + pending(patient);
    function refreshBill(event) {
      if (event.key === DEBT && patient && owner() === patient) balance = debt() + pending(patient);
    }
    let J = null;
    const s = await openStay({ kind: 'er', signal, name: base.name, site: base, room: R, hemi: 3.1, sun: .9, start: sick ? { x: lie.x, z: lie.z, yaw: lie.yaw } : { x: DOOR[0], z: DOOR[1] - .3, yaw: PI }, lights: [], covered, onGone: () => done(), ready: setup });
    return !!s;
    function record(...args) {
      const result = settleBill(patient, ...args);
      if (result) { balance = result.owe; return result; }
      J.failed = true;
      toast?.('저장하지 못했습니다. 저장 공간과 다른 탭의 변경을 확인하세요.');
    }
    // Flush a completed treatment before switchTo parks this patient's
    // balance. A cancelled switch must not post the fee a second time.
    function saveBill(event) {
      if (!J?.cured || J.paid || !J.due || signal?.aborted) return;
      if (record(J.due)) J.due = 0;
      else event.preventDefault();
    }
    function postOrHold() {
      if (J.due && !settleBill(patient, J.due)) {
        holdBill(patient, J.due);
        toast?.('미납액을 이 탭에만 보관해요. 저장 공간을 확인해 주세요.');
      }
    }
    async function setup(s) {
    S = s;
    // 나가면 병원 건물의 문 앞이다: 구급차가 내려 준 길가가 아니라
    function exit() { const d = doorway(base, true); s.close(d && hypot(d.x - g.st.pos.x, d.z - g.st.pos.z) < 400 ? d : undefined); }
    function skipBill(later) {
      if (J.paid || s.over) return;
      if (later) postOrHold();
      else if (J.busy || !record(J.due)) return;
      J.paid = true; exit();
      if (!later) g.traffic?.wanted?.add?.(1, globalThis.__i18n?.tr?.(UNPAID) ?? UNPAID);
    }
    // who comes in for the player: the guards an emergency centre has day and night, then the police (npc/room-help.js)
    s.indoor = () => s.over || J && J.phase !== 'free' ? null : { kind: 'shop', where: { type: 'hospital' }, nurse: WEAR.nurse, o: s.group.position, W: s.W, D: s.D, solid: s.solid, door: s.door, scene: s.scene, call: s.from, out: () => exit() };

    if (sick) { const v = g.st; v.camYaw = atan2(-bed.head, .55); v.camPitch = .42; } // 발치에서 침대를 내려다본다
    // ---- 사람들 ----
    const put = (id, dress, x, z, yaw) => { const [wx, wz] = s.at(x, z); return s.crew.add({ id, dress, x: wx, z: wz, y: s.y, yaw }); };
    const fix = (m, x, y, z, yaw) => { const [wx, wz] = s.at(x, z); m.hold = { x: wx, z: wz, y: s.y + y, yaw, v: 0 }; };
    const go = (m, x, z, o = {}) => { const [wx, wz] = s.at(x, z), f = o.face; return m.go(wx, wz, { ...o, face: Array.isArray(f) ? s.at(...f) : f }); };
    const low = b => b.x - b.head * .42;
    const doctor = put(`er-doc-${seed}`, WEAR.doctor, sick ? low(bed) : HUB.x - 1.8, sick ? bed.z + .84 : HUB.z + .4, sick ? PI : -PI / 2), nurse = put(`er-nur-${seed}`, WEAR.nurse, sick ? low(bed) + .15 : HUB.x + 1.75, sick ? bed.z - .84 : HUB.z - .6, sick ? 0 : PI / 2);
    const nurse2 = put(`er-nub-${seed}`, WEAR.nurse, low(BEDS[4]), BEDS[4].z - .84, 0), clerk = put(`er-clk-${seed}`, WEAR.desk, DESK.x + .62, DESK.z + .68, PI), triage = put(`er-tri-${seed}`, WEAR.nurse, TRIAGE.x - .1, TRIAGE.z + .75, PI);
    const inBed = patients.map((p, i) => {
      const b = BEDS[taken[i]], q = lying(b), age = +p.npc?.age || 24 + seedOf(p.id) % 58;
      const m = put(p.id, look => p.npc ? { profile: indoorsOf(citizenAvatar(p.npc)), opts: { id: p.id, age } } : plain(look, p.id, age), q.x, q.z, q.yaw); fix(m, q.x, q.y, q.z, q.yaw); return { m, b, p };
    });
    const waiting = [0, 4].map((k, i) => { const [x, z, yaw] = SEATS[k], id = `er-wait-${seed}-${i}`, m = put(id, look => plain(look, id, 26 + seedOf(id) % 50), x, z, yaw); fix(m, x, 0, z, yaw); m.n.pose.sit = true; m.n.pose.st = { seatHeight: .46 }; return m; });

    // ---- 순서: 'look' 진찰, 'cure' 처치, 'edge' 걸터앉기, 'free' 걸어 다니기 ----
    J = { phase: sick ? 'look' : 'free', t: 0, due: sick ? feeOf(base, { sick, who: me() }) : 0, paid: !sick, hp0: CA()?.hp('player') ?? 100, cured: false, busy: false }; s.job = J;
    globalThis.addEventListener?.('koop:body-save', saveBill);
    globalThis.addEventListener?.('storage', refreshBill);
    // A police escort calls the room's exit directly, without onGone.
    s.onClose = () => {
      globalThis.removeEventListener?.('koop:body-save', saveBill);
      globalThis.removeEventListener?.('storage', refreshBill);
      // An ordinary swap already cleared due. Rejoining after another tab
      // skipped body-save, even if the patient is back by the next frame.
      if (J.cured && !J.paid) postOrHold();
    };
    const next = phase => { J.phase = phase; J.t = 0; };
    const cured = () => { if (J.cured) return; J.cured = true; heal(100); toast?.('🏥 치료가 끝났어요. 수납 창구에서 병원비를 내고 나가세요'); };
    function begin() { J.hp0 = CA()?.hp('player') ?? 100; J.due = feeOf(base, { hp: J.hp0, who: me() }); J.failed = J.paid = J.cured = false; next('look'); }
    async function pay(out, previous = false) {
      // A second tap may beat the frame that replaces the receipt.
      if (J.busy || J.paid !== previous || previous && !balance) return;
      J.busy = true; J.started = J.t;
      try {
        let q;
        try { q = await g.ensureQuests?.(); } catch { /* keep the payment offer available */ }
        if (!s.check()) return;
        const has = q?.stats?.().won ?? q?.state?.won;
        if (!q?.addWon || !Number.isFinite(has)) {
          J.failed = true;
          return toast?.('지갑을 열지 못했어요. 잠시 후 다시 결제해 주세요.');
        }
        const result = record(previous ? 0 : J.due, q, has);
        if (!result) return;
        const { pay: n, owe } = result;
        J.paid = true;
        if (n > 0) { logSpend('🏥', base.name, n); globalThis.__koopSfx?.cue?.('card_pay', .4); }
        toast?.(owe > 0 ? `🏥 지갑이 모자라 나라가 먼저 냈어요(응급의료비 대지급). 남은 ${won(owe)}은 다음에 갚아요` : by === 'heli' ? `🏥 병원비 ${won(n)}을 냈어요. 응급헬기는 무료예요` : `🏥 병원비 ${won(n)}을 냈어요. 구급차는 무료예요`);
      } finally { J.busy = false; }
      if (out && J.paid) exit();
    }
    const staff = (m, on) => { m.act('prep', on ? { arg: { height: .74 } } : undefined); };

    s.pose = () => {
      if (J.phase === 'look' || J.phase === 'cure') return { ...lie, doing: { do: 'on_stretcher', still: true, lie: true, off: true } };
      if (J.phase === 'edge') return { x: bed.x - bed.head * .30, z: bed.z + .33, y: 0, yaw: 0, doing: { sit: BED_Y - .06, still: true, off: true } };
      return null;
    };
    s.tick = dt => {
      J.t += dt;
      // 플레이어 곁의 의사와 간호사
      const near = J.phase !== 'free';
      if (near) {
        const a = go(doctor, J.phase === 'edge' ? bed.x - bed.head * 1.35 : low(bed), J.phase === 'edge' ? bed.z + 1.02 : bed.z + .84, { speed: 1.5, near: .12, face: [lie.x, lie.z] }), b = go(nurse, low(bed) + .15, bed.z - .84, { speed: 1.5, near: .12, face: [lie.x, lie.z] });
        if (J.phase === 'edge') { doctor.act('talk_hand'); nurse.act(null); } else { if (a) J.t % 9 < 6.2 ? staff(doctor, 1) : doctor.act('think'); if (b) staff(nurse, 1); }
      } else {
        if (go(doctor, HUB.x - 1.72, HUB.z + .4, { speed: 1.3, near: .15, face: PI / 2 })) doctor.act('counter', { arg: { height: 1.06 } }); else doctor.act(null);
        if (go(nurse, HUB.x + 1.72, HUB.z - .6, { speed: 1.3, near: .15, face: -PI / 2 })) nurse.act('counter', { arg: { height: 1.06 } }); else nurse.act(null);
      }
      { const [mx, mz] = s.at(bed.x, bed.z), [ox, oz] = s.at(BEDS[4].x, BEDS[4].z); globalThis.__koopSfx?.hold?.('monitor', near ? .16 : .06, mx, mz, { ref: 3, far: 26 }); globalThis.__koopSfx?.hold?.('monitor', .07, ox, oz, { ref: 3, far: 26 }); } // 병상의 심전도 감시기
      staff(nurse2, 1); triage.act('type', { arg: { height: .74 } }); s.near(...PAY, 1.6) ? clerk.act('talk_hand') : clerk.act('type', { arg: { height: 1.0 } });
      for (const q of inBed) q.m.act('on_stretcher'); waiting[0].act('phone'); waiting[1].act('hands_lap');
      s.focus(J.phase === 'free' ? 1.6 : J.phase === 'edge' ? 1.2 : .35); s.dist = near ? 3.4 : 3.2;

      const skip = () => { cured(); next('edge'); };
      if (J.phase === 'look') { heal(J.hp0 + (70 - J.hp0) * min(1, J.t / LOOK)); s.offer({ title: '응급실에서 치료받고 있어요', line: '의사가 상태를 살피고 있어요', button: '건너뛰기', run: skip }); if (J.t > LOOK) next('cure'); }
      else if (J.phase === 'cure') { heal(70 + 30 * min(1, J.t / CURE)); s.offer({ title: '응급실에서 치료받고 있어요', line: '상처를 치료하고 수액을 맞고 있어요', button: '건너뛰기', run: skip }); if (J.t > CURE) skip(); }
      else if (J.phase === 'edge') { s.offer({ title: '이제 걸어도 괜찮아요', line: '천천히 일어나세요' }); if (J.t > EDGE) { next('free'); s.pose = () => { s.pose = null; return { x: bed.x - bed.head * .30, z: bed.z + .86, y: 0, yaw: 0 }; }; } }
      else free();
    };
    function free() {
      const hp = CA()?.hp('player') ?? 100;
      if (s.near(DOOR[0], DOOR[1], 1.5)) {
        if (J.paid) return s.offer({ title: base.name, button: '밖으로 나가기', run: exit });
        const later = J.failed || (J.busy && J.t - J.started >= 6);
        return s.offer({
          title: later ? '결제 대기' : '아직 병원비를 내지 않았어요',
          line: `본인 부담 ${won(J.due + balance)}`, button: '내고 나가기', run: () => pay(true),
          alt: { button: later ? '나중에 내기' : '그냥 나가기 ★', run: () => skipBill(later) }
        });
      }
      if (s.near(...PAY, 1.2)) {
        if (!J.paid) return s.offer({ title: '접수 수납', line: `본인 부담 ${won(J.due + balance)}`, button: '병원비 내기', run: () => pay(false) });
        if (hp < 95) return s.offer({ title: '접수 수납', line: `다친 곳을 치료받을 수 있어요. 본인 부담 ${won(feeOf(base, { hp, who: me() }))}`, button: '진료받기', run: again });
        if (balance > 0) return s.offer({ title: '접수 수납', line: `밀린 병원비 ${won(balance)}`, button: '갚기', run: () => pay(false, true) });
      }
      const q = inBed.find(q => q.p.name && s.near(q.b.x - q.b.head * 1.3, q.b.z, 1.5)); if (q) return s.offer({ title: `${q.p.name} 님이 치료받고 있어요`, line: '119 구급차로 왔어요' });
      s.offer(J.paid ? null : { title: '병원비를 내고 나가세요', line: '접수 수납 창구는 들어오는 문 옆에 있어요' });
    }
    const posed = s.pose; function again() { s.pose = posed; begin(); }
    if (!sick) s.pose = null;
    // 사람들이 옷을 입고 나타난 뒤에 화면을 연다
    for (let t = performance.now(); !s.over && performance.now() - t < 3000 && !s.crew.list.every(m => m.ready);) await new Promise(ok => setTimeout(ok, 50));
    }
    function done() {
      if (!J || signal?.aborted) return void (S = null);
      if (!J.cured && sick) heal(80);
      S = null;
    }
  }
  // stay-room이 스스로 닫힌 뒤(S.over)에도 다시 들어갈 수 있게
  const free = () => { if (S?.over) S = null; return !S && (!busy || busy.aborted); };

  // ---- 걸어서 들어가기: 응급의료기관 앞 ----
  function near(x, z, out) {
    if (!free()) return; const now = performance.now();
    if (now > spotT) { spotT = now + 4000; const L = dispatch?.bases?.('hospital') || []; spots = L.filter(b => hypot(b.x - x, b.z - z) < 200).map(b => { const [px, pz] = gate(b); return { b, x: px, z: pz }; }); }
    for (const q of spots) {
      const d = hypot(q.x - x, q.z - z);
      if (d >= 9) continue;
      const present = visitor({ G }), signal = directVisit();
      out.push({ kind: 'er', x: q.x, z: q.z, d, r: 9, low: 1, icon: '🏥', name: q.b.name, label: '응급실 들어가기', run: () => {
        if (!present() || signal.aborted) return;
        const { pos: p, seat, stay, bike } = G().st;
        if (!seat && !stay && !bike && hypot(p.x - q.x, p.z - q.z) < 9)
          void arrive({ base: q.b, at: [p.x, p.z], by: 'walk', signal });
      } });
    }
  }
  return { arrive, admit, near, ward, get stay() { return S; }, frame() { if (S) { if (!S.over) S.check(); else S = null; } if (!asked) { const I = G()?.interact; if (I?.register) { asked = true; I.register({ near }); } } } };
}
