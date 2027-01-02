// 나의 생활: 플레이어의 욕구, 기분, 인생 목표, 능력, 행복 포인트 특성, 집 꾸미기, 집들이, 일기 (Vite 번들 밖 모듈)
//   욕구 다섯 가지(배고픔, 에너지, 재미, 친구, 청결)는 시민에게 깃든 동안 게임 시각으로, 아니면 실제 시간으로 천천히 줄고, 가게 이용(E), 시민 대화, 집 가구 사용으로 찬다.
//   기분 = 욕구 평균과 가장 낮은 욕구, 그리고 최근 있었던 일(기분 효과)의 합. 기분이 좋을수록 행복 포인트와 능력 경험치가 잘 쌓인다.
//   집: 폰 🏠 집 앱에서 계약한 집(phone 저장소 home)을 아이소메트릭 방으로 꾸민다. 가구를 사서 놓고 돌리고 옮기고, 집에 있을 때 눌러 쓴다.
//   다른 모듈과의 약속: window 'koop:act' 이벤트 { fx, icon, k, u } (city-interact effect, npc-ui 대화가 보낸다)
//   창(집 꾸미기, 목표, 능력, 일기)은 처음 열 때 life-ui.js 로 받는다. 시작 때는 욕구 시계와 기분 알약만 돈다.
//   API: window.__game.life = { open(tab), close, toggle, state, act(fx, detail), mood() }
// 문구, 수치, 가구 목록: public/data/life.json (놀이용 설계값)
import { loadRoom } from '../ui/room-transition.js';
import { giftOf } from '../god/levels.js';
import { gameDay, setGameDay, savedKey } from '../lib/game-day.js';
const D = globalThis.document, U = p => new URL(p, D.baseURI).href;
const { max, min, round, floor, hypot, sqrt } = Math;
const cl = (v, a = 0, b = 100) => max(a, min(b, v));
const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
const KEY = 'seoulworld-rpg.life.v1', PKEY = 'seoulworld-rpg.phone.v1', UKEY = 'seoulworld.ui.v1';
const ldJ = (k, fb) => { try { return JSON.parse(localStorage.getItem(k)) ?? fb; } catch { return fb; } };
const kstDay = () => gameDay(); // 31차: 일기 날짜도 게임 날짜 (lib/game-day.js)
const kstClock = () => { const h = window.__game?.clockH?.(), m = Math.floor(h * 60) % 1440; return h >= 0 ? String(m / 60 | 0).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0') : new Date(Date.now() + 9 * 36e5).toISOString().slice(11, 16); }; // 일기 시각 = 게임 시계
const PILL_CSS = ".life-meters{display:contents}#life-pill { position: fixed; left: 12px; bottom: 132px; z-index: 31; display: flex; align-items: flex-end; gap: 3px; padding: 5px 9px 6px 6px; border: 0; border-radius: 99px; background: #111827cc; box-shadow: 0 4px 14px #0004; cursor: pointer; backdrop-filter: blur(6px); } #life-pill:hover { background: #1f2937ee; } #life-pill .lp-m { font-size: 20px; line-height: 22px; margin-right: 3px; } #life-pill .lp-n { align-self: center; margin-left: 2px; font-size: 11px; font-weight: 800; color: #fca5a5; } #life-pill i { width: 5px; height: 20px; border-radius: 3px; background: linear-gradient(to top, var(--c) var(--v), #ffffff26 var(--v)); } body.photo-mode #life-pill { display: none; } body.mb-touch #life-pill { left: 8px; bottom: auto; top: calc(env(safe-area-inset-top, 0px) + 104px); padding: 4px 7px 5px 5px; } body.mb-touch:has(#toast[style*='opacity: 1']) #life-pill { visibility: hidden; }";
export const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16), c = s => cl(round(((n >> s) & 255) * f), 0, 255); return `rgb(${c(16)},${c(8)},${c(0)})`; };

// 같은 예정 식사는 직접 귀가하든 시간을 넘기든 한 끼다. 허기만 한 끼로 채우고
// 에너지, 요리 경험, 사회성에는 기존 집밥 규칙을 쓴다.
export function activityNeeds(acts, fx, {w, fullMeal}) {
  const need = acts[fx][0];
  if (!(w > 0 && w < 1)) return need;
  const scaled = Object.fromEntries(Object.entries(need).map(([k, v]) => [k, v * w]));
  if (fx === 'eat' && fullMeal) scaled.hun = acts.offmeal[0].hun;
  return scaled;
}

// A real activity can echo a miracle. Keep one memory per body. A new answer replaces
// the invitation, but the familiar routine lasts until the person tries the new one.
// A second visit on the same day, including an online clock rewind, adds nothing.
export function rememberActivity(s, action, day, clock, weather) {
  const r = s.miracle, last = s.afterWish;
  if (!action || !Array.isArray(r) || r.length !== 4 || r[0] > day ||
      (last != null && (!Array.isArray(last) || last.length !== 8 || last[4] > day))) return;
  const from = action === r[3] ? r : action === last?.[3] ? last : null;
  if (!from || typeof from[0] !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(from[0]) ||
      typeof from[1] !== 'string' || !/^[a-z]{1,16}$/.test(from[1]) || ![0,1].includes(from[2])) return;
  const again = last?.[3] === action;
  const sky = weather === 'rain' || weather === 'snow' ? weather : '';
  if (again && last[4] === day) {
    // A new invitation can arrive after this morning's practice. Link it only
    // after the second action, without another day of progress or a mood reward.
    if (from !== r || last[0] === r[0]) return;
    s.afterWish = [...r, day, clock, sky, last[7]];
    return 0;
  }
  const count = again && Number.isInteger(last[7]) ? cl(last[7] + 1, 1, 3) : 1;
  s.afterWish = [from[0], from[1], from[2], action, day, clock, sky, count];
  return count;
}

/** 부분 저장(예: 몸 전환 시 시드, 구버전 저장)에서 누락된 중첩 필드를 기본값으로 안전하게 채운다 */
export function hydrateLifeState(def, raw, needKeys) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const out = Object.assign({}, def, src);
  out.n = Object.assign({}, def.n, src.n && typeof src.n === 'object' ? src.n : {});
  for (const k of needKeys) if (!Number.isFinite(out.n[k])) out.n[k] = def.n[k] ?? 80;
  out.ml = src.ml && typeof src.ml === 'object' ? { ...src.ml } : {};
  out.sk = src.sk && typeof src.sk === 'object' ? { ...src.sk } : {};
  out.perk = Array.isArray(src.perk) ? [...src.perk] : [];
  out.cnt = { eatK: Array.isArray(src.cnt?.eatK) ? [...src.cnt.eatK] : [], talkU: Array.isArray(src.cnt?.talkU) ? [...src.cnt.talkU] : [] };
  out.room = { w: src.room?.w ?? def.room.w, f: src.room?.f ?? def.room.f, it: Array.isArray(src.room?.it) ? src.room.it : def.room.it };
  out.owned = { w: Array.isArray(src.owned?.w) ? [...src.owned.w] : [...def.owned.w], f: Array.isArray(src.owned?.f) ? [...src.owned.f] : [...def.owned.f] };
  out.log = Array.isArray(src.log) ? src.log : [];
  return out;
}

// 구버전 주문은 게임 날짜를 생활 기록에만 뒀다. 그 날짜를 지우거나 넘기기 전에
// 기존 주문 날짜를 지킨다. 생활 날짜도 없으면 day가 가리키는 실제 서울 날짜다.
export function saveLifeDay(sv, gd) {
  const r = sv.autoOrders;
  if ((sv.gd || null) !== gd && r?.gd == null && Number.isInteger(r?.day) && Array.isArray(r.slots)) {
    const original = sv.gd || new Date(r.day * 864e5).toJSON()?.slice(0, 10);
    if (original) r.gd = original;
  }
  if (gd) sv.gd = gd; else delete sv.gd;
}

export async function createLife({ G = window.__game, toast = t => G?.toast?.(t) } = {}) {
  if (G.life) return G.life;
  const J = await fetch(new URL('data/life.json', D.baseURI)).then(r => r.json()), T = J.t, st = G.st;
  const NEED = J.needs.map(n => n[0]);
  const DEF = () => ({ n: Object.fromEntries(NEED.map(k => [k, 80])), ml: {}, sk: {}, asp: null, ast: 0, hp: 0, perk: [], cnt: { eatK: [], talkU: [] },
    room: { w: 0, f: 0, it: [['bed', 0, 5, 0], ['lamp', 0, 4, 0], ['plant', 7, 0, 0]] }, log: [], day: kstDay(), owned: { w: [0], f: [0] } });
  const sv = hydrateLifeState(DEF(), ldJ(KEY, {}), NEED);
  // 31차 비평: 게임 날짜는 몸마다 이 저장 칸의 gd에 있다 (없으면 실제 날짜, 예전 저장도 그대로 읽힌다)
  const dayIn = () => setGameDay(sv.gd);
  dayIn();
  const save = () => { try { saveLifeDay(sv, savedKey()); localStorage.setItem(KEY, JSON.stringify(sv)); return true; } catch { return false; } };
  addEventListener('koop:gameday', () => { const g = savedKey(); if ((sv.gd || null) !== g) save(); });
  // 몸이 바뀌면(시민에게 깃들기, 돌아오기: public/god/body.js) 이 생활은 그 몸의 것으로 통째로 바뀐다. 신의 레벨과 권능은 따로 남는다.
  addEventListener('koop:body-save', event => { if (save() === false) event.preventDefault(); });
  addEventListener('koop:body', () => { for (const k of Object.keys(sv)) delete sv[k]; Object.assign(sv, hydrateLifeState(DEF(), ldJ(KEY, {}), NEED)); dayIn(); save(); pill(); refresh(); });
  const has = p => sv.perk.includes(p);
  const Q = () => G.ensureQuests?.().catch(() => null);
  const addWon = async (w, room) => {
    const q = await Q();
    if (room && (sv.room !== room || !q?.addWon)) return false;
    return q?.addWon ? q.addWon(w) : true;
  };
  const home = () => ldJ(PKEY, {})?.home || null;
  const hasFamily = () => !!ldJ(PKEY, {})?.fam?.length;
  const contacts = () => ldJ(PKEY, {})?.ct || [];
  const homeD = () => { const h = home(); return h && st?.pos ? hypot(h.x - st.pos.x, h.z - st.pos.z) : Infinity; };
  const atHome = () => homeD() <= J.homeR;
  let weather = null; G.ensureWeather?.().then(w => { weather = w; }, () => {});

  // 일기: 오늘 있었던 일 (KST 날짜가 바뀌면 새로 시작)
  const log = t => { if (sv.day !== kstDay()) { sv.day = kstDay(); sv.log = []; } sv.log.push([kstClock(), t]); if (sv.log.length > 40) sv.log.shift(); };

  // 기분 효과
  const addMl = id => { const m = J.moodlets[id]; if (!m) return; const dur = m[3] * (id === 'rested' && has('nap') ? 2 : 1); sv.ml[id] = Date.now() + dur * 1e3; };
  const mls = () => { const now = Date.now(); return Object.entries(sv.ml).filter(([k, t]) => { if (t <= now || !J.moodlets[k]) { delete sv.ml[k]; return false; } return true; }); };
  const moodScore = () => {
    const v = NEED.map(k => sv.n[k]), avg = v.reduce((a, b) => a + b, 0) / v.length;
    // 19차 비평: 재미, 친구가 0인데 '그저 그래요', 대화 세 번에 111점. 100이 끝이고, 15 아래 욕구가 하나라도 있으면 '지쳤어요'(39) 아래
    const s = round(cl(0.6 * avg + 0.4 * min(...v) + mls().reduce((a, [k]) => a + J.moodlets[k][2], 0) + (has('sunny') ? 10 : 0), -50, 100));
    return min(...v) < 15 ? min(s, 39) : s;
  };
  const moodOf = s => J.moods.find(m => s >= m[0]);

  // 능력: 레벨 = floor(sqrt(xp / 20)) + 1, 최대 10
  const lvl = k => min(10, floor(sqrt((sv.sk[k] || 0) / 20)) + 1);
  const skillSum = () => J.skills.reduce((a, [k]) => a + lvl(k), 0);
  const gainSk = (k, xp) => {
    if (!k || !xp) return; const before = lvl(k), mul = (has('learner') ? 1.5 : 1) * (0.5 + cl(moodScore(), 0, 100) / 100);
    sv.sk[k] = (sv.sk[k] || 0) + xp * mul; const after = lvl(k);
    if (after > before) { const s = J.skills.find(x => x[0] === k); toast(fill(T.skillUp, { i: s[1], n: s[2], l: after })); log(fill(T.skillUp, { i: s[1], n: s[2], l: after })); addMl('levelup'); }
  };
  const addNeeds = o => { for (const k in o) { let d = o[k]; if (k === 'soc' && d > 0 && has('party')) d *= 1.5; sv.n[k] = cl(sv.n[k] + d); } };

  // 인생 목표 진행 값
  let guN = 0;
  const metric = id => id === 'eatK' ? sv.cnt.eatK.length : id === 'talkU' ? sv.cnt.talkU.length : id === 'decor' ? (sv.dec || 0) : id === 'gu' ? guN : id === 'skillSum' ? skillSum() : 0;
  const refreshGu = () => Q()?.then(q => { const s = q?.stats?.(); guN = (s?.visitedDistricts || 0) + Object.keys(ldJ(UKEY, {})?.rg || {}).length; }, () => {});
  const checkGoal = async () => {
    const a = J.asp.find(x => x[0] === sv.asp); if (!a || sv.ast >= a[5].length) return;
    if (metric(a[4]) < a[5][sv.ast]) return;
    sv.ast++; const w = J.aspWon * sv.ast, h = J.aspHp * sv.ast; sv.hp += h; await addWon(w);
    const t = fill(T.goalDone, { n: a[2], k: sv.ast, w: w.toLocaleString(), h }); toast(t); log(t); addMl('goal');
    if (sv.ast >= a[5].length) { const t2 = fill(T.goalAll, { n: a[2] }); setTimeout(() => toast(t2), 2500); log(t2); }
    save(); refresh();
  };

  // Called by completed activities only. No polling, catalog request or extra save.
  function remember(key) {
    if (key === 'mic') key = 'song';
    if (key === 'run') key = 'fit';
    if (key === 'sleep') key = 'nap';
    if (key === 'bath') key = 'shower';
    if (!key || !sv.miracle || (sv.miracle[3] !== key && sv.afterWish?.[3] !== key)) return;
    const npc = typeof G.npc === 'function' ? G.npc() : G.npc;
    if (!npc?.life?.n?.uuid) return;
    const count = rememberActivity(sv, key, kstDay(), kstClock(), G.weather?.mode);
    if (count == null) return;
    if (!count) return true;
    if (count > 1) addMl('cozy');
    log(count === 1 ? '기적이 생각난 순간' : count === 2 ? '또 한 번 해 봤다' : '이제는 익숙한 내 일상');
    return true;
  }
  // Karaoke already applies the normal activity at the start. Only a full song
  // can leave a new memory, without applying the needs or skill gain again.
  function sang() {
    if (remember('song')) { save(); pill(); refresh(); }
  }

  // 활동 하나: 가게 효과, 대화, 집 가구가 모두 여기로 온다
  function act(fx, d = {}) {
    // 빙의(시민으로 살아보기): 그 시민의 마음 상태(public/npc/psyche.js)로 욕구를 다시 맞춘다
    // 처음 깃든 몸이거나 오래 떠나 있던 몸일 때만 보낸다 (돌아온 몸은 떠날 때 그대로)
    if (fx === 'possess') { if (d.need) for (const k of NEED) if (d.need[k] != null) sv.n[k] = cl(d.need[k]); if (d.t) log(d.t); save(); pill(); refresh(); return; }
    const a = J.acts[fx]; if (!a) return;
    const [, ml, sk, xp] = a;
    addNeeds(activityNeeds(J.acts, fx, d));
    if (ml && !(d.w < 1)) addMl(ml);
    gainSk(sk, xp);
    if (fx === 'eat' && d.k && !sv.cnt.eatK.includes(d.k)) sv.cnt.eatK.push(d.k);
    // 이 몸이 원래 알던 사람(친구, 동료, 이웃: 연락처의 r)은 '처음 이야기'가 아니다
    if (fx === 'talk' && d.u) {
      // The same replica number can identify different residents in
      // different communities. Only qualify the local achievement key.
      const world = /^nsim:\d+:\d+$/.test(d.u) && G.nationsim?.communityId?.();
      const person = world ? d.u + '@' + world : d.u;
      if (!sv.cnt.talkU.includes(person)) {
        sv.cnt.talkU.push(person);
        if (!String(d.u).includes(':fam:') && !contacts().some(c => c.u === d.u && c.r)) {
          addMl('newfriend');
          if (d.n) log(`🤝 ${d.n} 님과 처음 이야기했어요`);
        }
      }
    }
    else if (ml && J.moodlets[ml] && !(d.w < 1) && !d.work) log(`${J.moodlets[ml][0]} ${J.moodlets[ml][1]}`); // 33차 비평: 야간 근무 중 쉬는 시간(w .5)에 '즐거운 수다'가 기록됐다. 기분을 얻지 않은 활동은 적지 않는다
    if (sv.miracle && !d.slot && !d.work && !d.routine && !d.received) {
      if (fx === 'talk' && d.spoken && d.u && d.u !== G.npc?.life?.n?.uuid) remember(fx);
      if (fx === 'flash' || fx === 'fit' || fx === 'read') remember(fx);
    }
    save(); pill(); checkGoal(); refresh();
  }
  addEventListener('koop:act', e => act(e.detail?.fx, e.detail || {}));

  // 실제 시간 흐름: 1초마다 욕구 감소와 주변 상황
  const lastWarn = {}, P0 = { x: 0, z: 0 }; let nagT = -1e9, lowMore = 0, lastSh = NaN, lastOn = null, hpT = 0, lastMood = null, moodT = 0, gT = 0, saveT = 0;
  const ease = () => 1 - giftOf('body') / 100; // 신의 선물 '든든한 몸'
  const RATE = { hun: has => (has('belly') ? 0.7 : 1) * ease(), ene: has => (has('iron') ? 0.6 : 1) * ease(), hyg: has => has('clean') ? 0.6 : 1 };
  // 21차 비평: 빨리 감기(npc-ui skipBand)가 한 칸(15분)마다 불러 욕구가 일과 사이사이 줄고 찬다 (한꺼번에 6시간을 빼면 식사로 채운 몫이 100에서 잘렸다)
  const needStep = (moving = false) => {
      const N = G.npc, sh = N?.simH, lk = N?.life?.k || '', inSlot = N?.life?.done?.has?.(lk), sy = N?.life?.sleeping && N.life.stay, slp = inSlot && (N.life.atBed || /sleep/.test(lk)) || !!sy, rest = inSlot && /home_rest/.test(lk), eq = !inSlot && sy ? sy.q : 1; // 29차: 집 밖 찜질방(q 1)이나 밖에서 지새운 밤(q .5)도 잠 (npc-ui awayDo)
      // 27차 비평: 함께하기를 켜고 끌 때 시계 출처가 바뀌어 끄는 순간 5시간 몫이 한 번에 빠졌다 (배고픔 0). 출처가 바뀐 걸음은 0시간
      const on = G?.online?.hour != null; if (on !== lastOn) { lastSh = NaN; lastOn = on; }
      let gh = 0; if (Number.isFinite(sh)) { if (Number.isFinite(lastSh)) gh = (sh - lastSh + 24) % 24; lastSh = sh; if (gh > 12) gh = 0; } else lastSh = NaN;
      for (const [k, , , sec, , hr] of J.needs) {
        const f = (RATE[k]?.(has) ?? 1) * (moving && (k === 'ene' || k === 'hyg') ? 1.3 : 1);
        if (!Number.isFinite(sh) || !hr) { sv.n[k] = cl(sv.n[k] - 100 / sec * f); continue; }
        // 19차 비평: 저녁 내내 집에서 쉬는데 재미가 0에 머물렀다. 집에서 쉬는 칸에는 TV, 가족과 지내며 재미가 조금 차고 친구 욕구는 절반만 준다 (단순화)
        sv.n[k] = cl(sv.n[k] + (k === 'ene' && slp ? 100 / 7 * eq : k === 'ene' && rest ? 4 : k === 'fun' && rest ? 3 : -100 / hr * f * (slp ? (k === 'hun' ? .15 : k === 'ene' ? 0 : k === 'hyg' ? .3 : .1) : rest && k === 'soc' ? .5 : 1)) * gh);
      }
  };
  setInterval(() => {
    if (D.hidden || !st?.pos) return;
    const p = st.pos, mv = hypot(p.x - P0.x, p.z - P0.z); P0.x = p.x; P0.z = p.z;
    const moving = st.mode === 'walk' && mv > 0.5 && mv < 40, here = atHome();
    // 깃든 동안은 그 시민의 일과 시계(게임 시각)로 줄고 찬다: 배고픔 100 -> 0 약 6시간, 에너지 깨어 있는 약 16시간 (life.json needs 6번째 값, 단순화).
    //   잠(sleep) 칸에 집에 닿아 있으면 에너지가 약 7시간에 다 차고, 집에서 쉬기(home_rest)는 에너지가 줄지 않고 조금 찬다. 신(깃들지 않음)은 예전처럼 실제 초.
    //   22차 비평: 자는 동안 배고픔은 깨어 있을 때의 0.15배, 재미와 친구는 1/10만 준다 (밤을 넘기면 굶어 깨던 것, 단순화)
    needStep(moving);
    if (st.mode === 'fly') { sv.n.fun = cl(sv.n.fun + 0.15); if (!sv.ml.sky) addMl('sky'); }
    else if (st.mode === 'drive') { sv.n.fun = cl(sv.n.fun + 0.05); if (!sv.ml.drive) addMl('drive'); }
    if (typeof st.seat === 'function') sv.n.ene = cl(sv.n.ene + 0.3);
    if (here) { sv.n.ene = cl(sv.n.ene + 0.05); if ((sv.dec || 0) >= 40) addMl('cozy'); }
    if (weather?.mode === 'rain' && st.mode === 'walk' && !here && !G.interact?.open && !st.rainHands && !G.npc?.underSharedUmbrella) addMl('rain');
    // 18차 비평: 빨리 감기(배속 + 일정 따라가기)에서는 욕구가 60배로 줄어 3분마다 배고픔, 졸림 알림이 쌓였다. 그동안은 알리지 않는다 (일정이 먹고 쉰다)
    // 23차 비평: 1분 만에 욕구 알림 3~5장이 몰려왔다. 가장 급한 욕구 하나만, 욕구,기분 알림은 90초에 한 장. 나머지는 기분 알약의 '+N'으로 남긴다
    const now = performance.now(), low = J.needs.filter(([k]) => sv.n[k] < 20).sort((a, b) => sv.n[a[0]] - sv.n[b[0]]);
    lowMore = Math.max(0, low.length - 1);
    const quiet = globalThis.__ffQuiet || globalThis.__needQuietTo > now || nagT > now - 9e4;
    if (!quiet && low.length) { const [k, i, , , tip0, , tipT] = low[0], tip = tipT && D.body?.classList.contains('mb-touch') ? tipT : tip0; if (!(lastWarn[k] > now - 18e4)) { lastWarn[k] = nagT = now; toast(fill(T.lowWarn, { i, t: tip }), 'info'); } }
    const s = moodScore(), m = moodOf(s);
    if ((hpT += 1) >= 60) { hpT = 0; sv.hp += s >= 80 ? 3 : s >= 60 ? 2 : s >= 40 ? 1 : 0; }
    // 기분 알림은 기분이 나빠질 때만 (지쳤어요 이하, 나머지는 알약에만)
    if (lastMood && m[0] < lastMood[0] && m[0] < 40 && performance.now() - moodT > 6e4 && !globalThis.__ffQuiet && !(globalThis.__needQuietTo > performance.now()) && !(nagT > now - 9e4)) { moodT = nagT = performance.now(); toast(`${m[1]} ${fill(T.moodUp, { m: m[2] })}`, 'tip'); }
    lastMood = m;
    if ((gT -= 1) <= 0) { gT = 20; refreshGu(); checkGoal(); }
    if ((saveT -= 1) <= 0) { saveT = 10; save(); }
    pill(); if (ui?.isOpen && ui.tab === 'me' && hpT % 5 === 0) ui.render();
  }, 1000);

  // 화면 왼쪽의 작은 기분 알약: 누르면 창이 열린다 (스타일은 여기 작게, 창 스타일 life.css 는 처음 열 때)
  D.head.appendChild(Object.assign(D.createElement('style'), { textContent: PILL_CSS }));
  const pillEl = D.createElement('button'); pillEl.type = 'button'; pillEl.id = 'life-pill'; pillEl.title = `${T.pill} (Shift+J)`;
  pillEl.onclick = () => toggle(); D.body.appendChild(pillEl);
  const meters = D.createElement('span');
  meters.className = 'life-meters';
  pillEl.appendChild(meters);
  let pillH = '';
  function pill() {
    const m = moodOf(moodScore());
    const h = `<span class=lp-m>${m[1]}</span>` + J.needs.map(([k, i]) => `<i title="${i}" style="--v:${sv.n[k].toFixed(0)}%;--c:${sv.n[k] < 20 ? '#ef4444' : sv.n[k] < 45 ? '#f59e0b' : '#22c55e'}"></i>`).join('')
      + (lowMore ? `<b class=lp-n title="${T.lowMore || ''}">+${lowMore}</b>` : ''); // 알림으로 알리지 않은 다른 낮은 욕구 수
    if (h !== pillH) meters.innerHTML = pillH = h; // 바뀔 때만 DOM을 건드린다
  }
  pill();

  // 창: 처음 열 때 life-ui.js 를 받는다
  let ui = null, uiP = null;
  const ctx = { G, J, T, st, sv, save, toast, has, addWon, home, contacts, homeD, atHome, log, addMl, mls, moodScore, moodOf, lvl, gainSk, addNeeds, metric, checkGoal, refreshGu, pill, remember };
  const loadUi = () => (uiP ||= import(U('life/life-ui.js')).then(m => m.mountUi(ctx)).then(u => (ui = u), e => { uiP = null; throw e; }));
  const refresh = () => { if (ui?.isOpen) ui.render(); };
  const show = t => loadUi().then(u => u.show(t), () => {});
  const close = () => ui?.close();
  const toggle = t => (ui?.isOpen && (!t || t === ui.tab) ? close() : show(t));

  // 입력: Shift+J, Esc, 방에서 R 회전
  addEventListener('keydown', e => {
    if (D.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(D.activeElement.tagName)) return;
    if (e.code === 'KeyJ' && e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) toggle(); }
    else if (ui?.isOpen) ui.key(e);
  }, true);
  G.ensureUi?.().then(u => { u.addBusy?.(() => !!ui?.isOpen); u.addHelp?.(T.helpT, T.help); }, () => {});
  // 폰 앱
  const app = { id: 'life', e: '🙂', l: '생활', c: '#db2777', render: ui => {
    const s = moodScore(), m = moodOf(s), a = J.asp.find(x => x[0] === sv.asp), op = t => () => { ui.close?.(); show(t); };
    return ui.card(`${m[1]} ${m[2]}`, '') + ui.card('', J.needs.map(([k, i, l]) =>
      `<label class=need><span>${i} ${l}</span><meter min="0" max="100" value="${sv.n[k]}"></meter><b>${sv.n[k].toFixed(0)}</b></label>`).join(''))
      + (a ? ui.card(`${a[1]} ${a[2]}`, ui.m(fill(T.stage, { k: min(sv.ast + 1, a[5].length), c: metric(a[4]), g: a[5][min(sv.ast, a[5].length - 1)] }))) : '')
      + ui.btn('🙂 나의 생활 열기', op('me'), 'g') + ui.btn('🏡 우리 집 꾸미기', op('home'), 'k') + ui.btn('🌟 인생 목표', op('goal'), 'k') + ui.note(`💖 ${round(sv.hp)}. 컴퓨터에서는 Shift+J 로도 엽니다.`);
  } };
  (G.phoneApps ||= []).push(app);
  if (D.querySelector('.ph-hb')) G.phone?.().then(p => p.addApp?.(app), () => {});

  // 가구와 기적: [동사, 욕구 변화, 기분 효과, 능력, 경험치]. 저장 실패 시 효과를 중복 지급하지 않고 저장만 다시 시도할 수 있다.
  function apply(u, t, activity) {
    const [verb, need, ml, sk, xp] = u;
    addNeeds(need); if (ml) addMl(ml); gainSk(sk, xp); log(t || verb);
    if (activity) remember(activity);
    const saved = save();
    pill(); checkGoal(); refresh();
    // A home action has already applied its needs and skills. Replaying it
    // as a shop transaction would apply those effects a second time.
    if (saved && activity && G.home?.room && !G.home.room.visit) G.wishHome?.(activity);
    return saved;
  }
  // 우리 집 3D 실내: 계약한 집 건물 가까이(30m)에서 E로 들어간다. 모듈은 처음 들어갈 때 받는다
  let homeP = null, retryHome = '';
  G.enterHome = async () => {
    const h = home(); if (!h) { toast(T.homeNone); return false; }
    if (G.home?.active) { if (!G.home.room?.visit) return true; G.home.exit(true); }
    return goHome(h, '우리 집');
  };
  // Another player of the same channel is at home (public/online): f { id, name, x, z } as online/place.js has it
  G.visitHome = f => { if (G.home?.active) G.home.exit(true); return goHome(f, '놀러 온 집', f); };
  async function goHome(h, title, visit) {
    G.interact?.exitRoom?.(); // leave the shop (the phone works in there) or the bench first
    try {
      const owner = sv.room;
      return await loadRoom('home', title, async visible => {
        const live = () => sv.room === owner && (!visible || visible());
        // Phone entry can bypass the door prompt. Do not enter a room without furniture controls.
        if (!G.interact && G.ensureInteract) {
          await G.ensureInteract();
          if (!live()) return false;
        }
        if (hypot(h.x - st.pos.x, h.z - st.pos.z) > 30) {
          await G.teleport?.(h.x, h.z);
          await new Promise(r => setTimeout(r, 1500));
        }
        if (!live()) return false;
        const p = homeP ||= import(U('home/home.js') + retryHome).then(m => {
          if (homeP !== p) throw Error('late'); // called off, and another try has begun
          return m.createHome(G);
        });
        const room = await p;
        if (!live()) return false;
        return room.enter({ loading: true, live, visit });
      });
    } catch (error) {
      homeP = null;
      retryHome = '?retry=' + Date.now();
      toast('집에 들어갈 수 없어요. 다시 시도해 주세요.');
      console.warn('[home]', error);
      return false;
    }
  }
  // Preload once. The successful city instance looks up these doors, even
  // when the first attempt failed and was retried after life started.
  G.ensureInteract?.().catch(() => {});
  // The same button can outlive its scan. A display name is not an address.
  function nearHomes(x, z, out) {
    if (G.home?.active || st.mode !== 'walk') return;
    for (const f of G.online?._live?.()?.atHome?.() || []) {
      const d = hypot(f.x - x, f.z - z);
      if (d < 25) out.push({ kind: 'home', homeId: f.id, d, r: 25, low: 1, icon: '🏠',
        label: fill(globalThis.__i18n?.tr?.('{n}님 집에 놀러 가기') ?? '{n}님 집에 놀러 가기', { n: f.name }),
        run() {
          const host = G.online?._live?.()?.atHome?.()?.find(p => p.id === f.id && p.name === f.name);
          if (host && hypot(host.x - st.pos.x, host.z - st.pos.z) < 25) return G.visitHome(host);
        } });
    }
    const h = home();
    if (!h) return;
    const d = hypot(h.x - x, h.z - z);
    if (d < 30) out.push({ kind: 'home', homeId: 'own|' + h.x + '|' + h.z, d, r: 30, low: 1, icon: '🏠', label: T.homeIn,
      run() {
        const current = home();
        if (current?.x === h.x && current.z === h.z && hypot(h.x - st.pos.x, h.z - st.pos.z) < 30) return G.enterHome();
      } });
  }
  return (G.life = { nearHomes, needStep, hush: (k, ms = 6e5) => { lastWarn[k] = performance.now() + ms; }, /* 29차: 시간 넘기기 요약에 이미 알린 욕구 */ open: show, close, toggle, act, apply, sang, enterHome: () => G.enterHome(), state: sv, save, home, hasFamily, mood: () => ({ score: moodScore(), label: (t => window.__i18n?.on ? window.__i18n.tr(t) : t)(moodOf(moodScore())[2]) }), get isOpen() { return !!ui?.isOpen; } });
}
