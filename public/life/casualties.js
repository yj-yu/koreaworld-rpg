// 사람의 체력과 쓰러진 사람 목록 (번들 밖 모듈, 시민, 경찰관, 끌려 나온 운전자, 플레이어가 함께 쓴다)
// 몸을 그리고 움직이는 일은 저마다의 코드(npc/npc.js, traffic-ext/police-foot.js, carjack/carjack.js)가 그대로 맡고,
//   여기에는 체력과 "누가 어디에 쓰러져 있고 누가 돌보는가"만 있다. 구급대원은 이 목록만 보면 된다.
//
//   down()                    아무도 맡지 않은 쓰러진 사람들. 한 사람: { id, who, key, x, y, z, yaw, state, t, by }
//                             who: 'player' | 'citizen' | 'walker'(이름 없는 행인) | 'officer' | 'driver'(운전자, 자전거와 오토바이를 탄 사람). x, z는 누운 몸의 허리, y는 바닥, 머리는 yaw의
//                             반대쪽(-sin yaw, -cos yaw) 0.7 m쯤. 매번 지금 자리를 읽는다
//   claim(id, by)             구급차가 맡는다 (state 'claimed'). 이미 남이 맡았으면 false
//   release(id, by)           못 가게 됐다: 다시 'down'으로
//   near(id, by)              구급차가 섰고 대원이 걸어온다 (기다리는 시간을 다시 센다)
//   treat(id, by)             곁에서 치료를 시작 (state 'treating'). 다시 부르면 옮길 시간을 다시 센다
//   place(id, by, pose|null)  들것에 실은 동안 허리가 놓일 자리 { x, y(들것 윗면), z, yaw }. null이면 그 자리 땅에 내려놓는다
//   finish(id, by, opts)      치료 끝: 일어난다 (state 'recovered'). { away: true }면 병원으로 실려 간다 (state 'gone', 몸이 사라진다)
//   blast(x, y, z)            차가 터졌다고 알린다: 가까운 사람들이 다친다
//   on(fn)                    fn(event, entry): 'down' | 'claimed' | 'released' | 'treating' | 'recovered' | 'gone' | 'unrescued'. 끄는 함수를 돌려준다
//
// 체력이 바닥난 사람은 혼자 일어나지 않는다. 맡은 쪽이 LIMIT 초 안에 못 오면 놓아주어 다음 사람들이 맡는다(구급차, 헬기, 걸어오는 구조대: traffic-ext/ambulance.js).
// 플레이어에게 그래도 아무도 못 오면 'unrescued'를 알린다: 정신을 잃은 사이 병원으로 옮겨져 깨어난다(life/blackout.js). 그래서 아무도 갇히지 않는다.
// 다른 사람은 플레이어가 멀리 있을 때 병원으로 실려 간 것으로 친다.
const { max, min, sin, cos } = Math;
export const HIPS = .9; // 발에서 허리까지(m)
// 통째로 눕힌 몸: 발이 놓일 자리와 허리가 놓일 자리를 서로 바꾼다
export const hipsOf = p => ({ x: p.x - sin(p.yaw) * HIPS, y: p.y, z: p.z - cos(p.yaw) * HIPS, yaw: p.yaw });
export const feetOf = p => ({ x: p.x + sin(p.yaw) * HIPS, y: p.y, z: p.z + cos(p.yaw) * HIPS, yaw: p.yaw });

// 치인 속도(m/s)와 다치는 정도: 체력 100이 시속 32 km(9 m/s)에서 바닥나고 속도의 제곱으로 준다(운동 에너지). 시속 30 km 안팎부터
//   중상이 늘고 50 km를 넘으면 대부분 크게 다친다는 보행자 사고 자료의 모양만 따른 추정이다. 아이와 65세부터는 1.3배(추정).
export const FLOOR = 9, BUMP = 2.2;
// 거리의 사람들(시민, 경찰관, 운전자, 자전거 탄 사람)은 STREET(시속 22 km)부터 스스로 일어나지 못한다. 크게 다치지 않아도 차에 치여 나가떨어진
//   사람은 그 자리에 누워 구급차를 기다린다(추정). 플레이어만 놀이를 위해 FLOOR를 쓴다.
export const STREET = 6;
// 탈것 사고에서 한 번에 잃은 속도(m/s)로 체력 100이 바닥나는 세기. 오토바이에서 튕겨 나온 사람은 RIDER(시속 43 km), 차 안의 사람은 안전띠와 에어백이
//   있어 CABIN(시속 65 km). 그보다 약하면 속도의 제곱만큼만 체력이 깎이고, 남은 체력이 있으면 쓰러지지 않는다. 터진 차 안에서는 BLAST만큼 다친다(모두 추정).
export const RIDER = 12, CABIN = 18, BLAST = 130;
export const harmOf = (speed, age = 40, floor = FLOOR) => (speed > BUMP ? 100 * (speed / floor) ** 2 * (age >= 65 || age < 13 ? 1.3 : 1) : 0);
// 치료 뒤 체력, 치료 없이 권능으로 빠져나온 체력, 다치지 않고 REST초가 지나면 1초에 HEAL씩 낫는다 (놀이를 위해 빠르게 둔 값)
export const TREATED = 80, ALONE = 30, REST = 10, HEAL = 1.5;
// 맡은 구급차가 없을 때, 맡았지만 오지 못할 때, 치료가 끝나지 않을 때 기다리는 최대 시간(초)
// 경찰관에게 맞아 쓰러진 플레이어는 구급차 대신 경찰관이 바로 연행한다. 그래도 경찰이 이만큼(초) 오지 못하면 구급차를 부른다
export const ARREST = 45;
export const LIMIT = { player: { down: 300, claimed: 240, treating: 150 /* 들것에 실려 구급차에 탈 때까지 */ }, other: { down: 600, claimed: 240, treating: 90 } };

const SEEN = 80; // 이보다 가까이서 플레이어가 보고 있을 수 있으면(m) 쓰러진 사람을 치우지 않는다

export function createCasualties() {
  const list = [], health = new Map(), hear = new Set(), last = new Map(); // last: 마지막 체력을 앗아 간 쪽
  const blasts = [];
  let now = 0, next = 1, blastN = 0;
  const tell = (event, e) => { for (const fn of [...hear]) try { fn(event, e); } catch (err) { console.warn('[casualties]', err); } };
  const find = id => list.find(e => e.id === id);
  const mine = (id, by) => { const e = find(id); return e && e.by === by && e.by != null ? e : null; };
  const set = (e, state) => { e.state = state; e.at = now; };

  // ---- 체력 (0 ~ 100). key: 시민 uuid, 'player', 경찰관 번호 ----
  function hp(key) {
    const h = health.get(key); if (!h) return 100;
    const v = h.v <= 0 ? 0 : min(100, h.v + max(0, now - h.t - REST) * HEAL);
    if (v >= 100) health.delete(key);
    return v;
  }
  function setHp(key, v) { if (v >= 100) health.delete(key); else health.set(key, { v: max(0, v), t: now }); return max(0, min(100, v)); }
  // 다친다. 남은 체력을 돌려주고, 0이면 부른 쪽이 쓰러뜨린다. from: 누가 때렸나('police' 일반 경찰관, 그 밖에는 비운다). 쓰러뜨린 한 대의 것이 entry.felled가 된다
  function hurt(key, amount, from = '') { const was = hp(key); if (!(amount > 0)) return was; const left = setHp(key, was - amount); if (was > 0 && left <= 0) last.set(key, from); return left; }

  // ---- 쓰러진 사람 ----
  // why: 'ill' 저절로 쓰러졌다, 'blow' 시민에게 맞았다, 비우면 그 밖(대개 차에 치였다)
  // pos: { x, y, z, yaw }를 돌려주는 함수나 그런 객체. feet: 그 자리가 허리가 아니라 발이다(통째로 눕힌 몸). onUp(entry): 일어날 때, onAway(entry): 실려 갈 때
  // Boarding removes the entry before hospital travel finishes. Invalidate
  // the old trip only on a committed body switch or a new collapse.
  let patient;
  function changedBody() {
    const e = list.find(q => q.rescue === patient.signal);
    patient.abort();
    if (e) end(e, 'gone', 100); // also release the old knock-down seat
    else setHp('player', 100); // Boarding already removed the patient from the list.
  }
  function collapse({ who, key, name = '', why = '', pos, feet = false, onUp, onAway }) {
    const old = list.find(e => e.key === key); if (old) return old;
    const own = typeof pos === 'function' ? pos : () => pos, onFeet = typeof feet === 'function' ? feet : () => feet;
    const at = () => { const p = own(); return onFeet() ? hipsOf(p) : p; };
    const e = {
      id: 'c' + next++, who, key, name, why, state: 'down', by: null, t: now, at: now, bed: null, felled: last.get(key) || '', onUp, onAway, kdT: 1 /* 교통 차에게는 넘어진 사람 */,
      get x() { return (e.bed || at()).x; }, get y() { return (e.bed || at()).y; }, get z() { return (e.bed || at()).z; }, get yaw() { return (e.bed || at()).yaw || 0; },
    };
    if (who === 'player') {
      patient?.abort();
      patient = new AbortController();
      e.rescue = patient.signal;
      globalThis.addEventListener?.('koop:body', changedBody, { once: true, signal: e.rescue });
    }
    last.delete(key); setHp(key, 0); list.push(e); tell('down', e);
    return e;
  }
  function end(e, state, left) {
    const i = list.indexOf(e); if (i < 0) return false;
    list.splice(i, 1); set(e, state); setHp(e.key, left); e.bed = null;
    (state === 'gone' ? e.onAway : e.onUp)?.(e);
    tell(state, e);
    return true;
  }

  return {
    list, ALONE, blasts,
    // 차가 터졌다(app-ext/fleet-damage.js, traffic-ext/vehicle-wear.js). 저마다의 몸이 n이 큰 것만 골라 blastHarm으로 다친다
    blast(x, y, z) { blasts.push({ n: ++blastN, x, y, z }); if (blasts.length > 4) blasts.shift(); },
    // 터진 자리에서 8 m까지, 가까울수록 크게 (추정)
    blastHarm(b, p) { const d = Math.hypot(p.x - b.x, (p.y ?? b.y) - b.y, p.z - b.z); return d < 8 ? BLAST * (1 - d / 8) ** 2 : 0; },
    hp, hurt, setHp, collapse, get now() { return now; },
    of: key => list.find(e => e.key === key) || null,
    /** 경찰관이 때려눕힌 사람: 구급차를 부르지 않고 연행하러 올 경찰관을 기다린다 */
    forPolice: e => !!e && e.felled === 'police' && e.by == null && now - e.t < ARREST,
    down: () => list.filter(e => e.state === 'down'),
    claim(id, by) { const e = find(id); if (!e || by == null || e.state !== 'down') return !!e && e.by === by && by != null; e.by = by; e.near = false; set(e, 'claimed'); tell('claimed', e); return true; },
    release(id, by) { const e = mine(id, by); if (!e) return false; e.by = null; e.bed = null; set(e, 'down'); tell('released', e); return true; },
    // 구급차가 섰다: 이제 걸어서 온다. 기다리는 시간을 다시 센다
    near(id, by) { const e = mine(id, by); if (!e) return false; if (e.state === 'claimed') { e.at = now; e.near = true; } return true; },
    treat(id, by) { const e = mine(id, by); if (!e) return false; if (e.state !== 'treating') { set(e, 'treating'); tell('treating', e); } else e.at = now; return true; },
    place(id, by, pose) { const e = mine(id, by); if (!e) return false; e.bed = pose || null; return true; },
    finish(id, by, { away = false } = {}) { const e = mine(id, by); return !!e && end(e, away ? 'gone' : 'recovered', away ? 100 : TREATED); },
    // 몸이 없어졌다(순간이동, 멀어짐, 사람이 바뀜): 맡은 구급차에게도 'gone'으로 알린다
    drop(key) { const e = list.find(q => q.key === key); if (!e) return false; list.splice(list.indexOf(e), 1); set(e, 'gone'); setHp(key, 100); tell('gone', e); return true; },
    on(fn) { hear.add(fn); return () => hear.delete(fn); },
    // 게임 시간으로 흐른다 (carjack.js가 매 프레임 부른다)
    step(dt) {
      now += dt;
      for (const e of [...list]) if (now - e.at > (LIMIT[e.who] || LIMIT.other)[e.state]) {
        if (e.state === 'claimed' || e.state === 'treating' && e.who === 'player') { e.by = null; e.bed = null; set(e, 'down'); tell('released', e); }
        else if (e.state === 'treating') end(e, 'recovered', TREATED);
        else if (e.who === 'player') { e.at = now; tell('unrescued', e); }
        else { const P = globalThis.__game?.st?.pos; if (!P || Math.hypot(P.x - e.x, P.z - e.z) > SEEN) end(e, 'gone', 100); }
      }
      if (health.size > 400) for (const k of [...health.keys()]) if (!list.some(e => e.key === k)) hp(k);
    },
  };
}

// 모듈을 부르는 주소가 달라도 목록은 하나
export const casualties = globalThis.__koopCasualties ||= createCasualties();
