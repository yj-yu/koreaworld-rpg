// 내 캐릭터의 살림 (번들 밖): 가진 차, 사는 집, 다달이 나갈 돈, 서울살이 단계를 몸마다 저장하고 차고, 폰의 내 집, 메뉴, 장소 카드에 잇는다.
//   셈은 own-rules.js. 저장은 localStorage STORE 한 칸이고 몸을 바꾸면 public/god/body.js가 함께 바꾼다.
//   새 타이머 없음: 메뉴의 2초 점검(ui/menu.js)이 tick을 부른다. 시민으로 사는 날의 돈은 npc-ui.js dayEnd가 charge를 부른다.
import * as R from './own-rules.js';
import { HOME, YEAR_KM } from './upkeep.js';
export const STORE = 'seoulworld-rpg.own.v1';
const D = globalThis.document, G = () => globalThis.__game, L = s => globalThis.__i18n?.tr?.(s) ?? s;
const fill = (s, v) => L(s).replace(/\{(\w)\}/g, (_, k) => v[k] ?? '');
export const won = v => L('{0}원').replace('{0}', Math.round(v).toLocaleString());
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const PHONE = 'seoulworld-rpg.phone.v1', QUEST = 'seoulworld.quests.v1', BODY = 'seoulworld-rpg.body.v1';
const current = () => read(BODY)?.cur || 'me'; // public/god/body.js current 과 같다. 첫 화면에 그 파일을 끌고 오지 않으려고 한 줄로 읽는다
const mine = id => id === 'me' || /^local:/.test(id);
let own = null, id = 'me', jobs = null, last = null, free = false, warned = 0;

const save = () => { try { if (own) localStorage.setItem(STORE, JSON.stringify(own)); return true; } catch { return false; } };
const jobSum = j => Object.values(j || {}).reduce((a, n) => a + (+n || 0), 0);
/** 지금 몸의 살림을 읽는다. 내 캐릭터인데 없으면 만든다 (fresh: 방금 만든 몸) */
function load(isNew) {
  id = current(); const v = read(STORE); own = R.valid(v) ? v : null; jobs = last = null; free = false;
  if (own || !mine(id)) return;
  const q = read(QUEST) || {};
  own = isNew ? R.fresh() : R.veteran({ home: read(PHONE)?.home, jobs: jobSum(q.jobsDone) });
  save();
}
{ // 처음 불릴 때: 예전 기록이 하나도 없으면 새로 시작한 사람이다. 이번에 연 뒤 만든 몸도 새 몸이다
  const b = read(BODY), q = read(QUEST), me = current(), born = b?.by?.[me]?.at;
  load(b ? born > performance.timeOrigin : !(q?.xp > 0) && !read(PHONE)?.home);
}
const fleet = () => G()?.fleet;
globalThis.addEventListener?.('koop:body', e => {
  load(!!e.detail?.fresh); const f = fleet();
  if (f && G().st.mode !== 'drive' && !globalThis.__koopDuty?.role && car() && f.currentId !== car()) f.selectVehicle(car(), true);
  draw();
});

/** 부르면 오는 내 차. 다 팔았으면 null, 살림을 따로 두지 않는 시민은 예전처럼 세단 */
export const car = () => own ? own.cur : 'sedan_c';
/** 차고에 넣어 둘 차인가: 근무 차, 놀이로 고른 차, 경주 차는 그대로 둔다 */
export const away = cur => !free && !globalThis.__koopDuty?.role && !G()?.st?.car?.raceMode && cur !== car();
export const play = on => { free = on; };
const wallet = async () => { const q = await G()?.ensureQuests?.(); if (!q) throw Error('wallet'); return q; };
const cash = () => G()?.quests?.state?.won ?? read(QUEST)?.won ?? 0;
const edit = () => own ||= R.citizen();
// 집이 있는 곳의 관리비와 이달의 난방, 냉방비. 지역 표(lib/kr-life-economy.js)는 첫 화면 뒤에 받고, 아직 없으면 계절 몫 없이 셈한다.
//   시민의 몸은 공과금을 그 사람의 생활비로 이미 내므로 관리비만 낸다
let ECO = null, asked = false;
const month = () => new Date(Date.now() + 9 * 36e5).getUTCMonth() + 1;
function here(type = own?.home?.type, reg) {
  if (!ECO) return { life: id !== 'me' };
  if (!reg) {
    const h = read(PHONE)?.home, g = G(), O = g?.manifest?.origin;
    // Use the saved address even when travelling. The dong index can arrive
    // after the first bill estimate, so never cache the coordinate fallback.
    if (Number.isFinite(h?.x) && Number.isFinite(h?.z)) reg = ECO.regionForArea?.(g?.areaAt?.(h.x, h.z))?.id;
    reg ||= h && O ? ECO.detectRegion({ lat: O.lat - h.z / O.kz, lon: O.lon + h.x / O.kx }).id : 'seoul';
  }
  return { seoul: reg === 'seoul' || reg === 'gangnam', extra: ECO.seasonalUtility(month(), reg, (HOME[type] || HOME.studio).hh).extraWon, life: id !== 'me' };
}
/** 상금 레이스의 기록부(racing/prize-rules.js book)를 두는 자리. 살림을 따로 두지 않는 몸은 이번에 연 동안만 */
let guest = null;
export const cup = { day: () => own?.day ?? Math.floor(performance.now() / 1000 / R.DAY_S), get: () => own ? own.n.cup : guest, put: b => { if (own) own.n.cup = b; else guest = b; save(); } };
const spend = (what, w) => { if (w > 0) import('../lib/spend-log.js').then(m => m.logSpend('💳', what, w)).catch(() => {}); };

const WHY = { poor: '지갑의 돈이 모자라요', due: '밀린 생활비를 먼저 내야 해요', work: '할부는 일을 10번 마친 뒤에 받을 수 있어요', has: '이미 가진 차예요' };
/** 차고 화면(ui/transport.js)이 쓰는 것 */
export const market = {
  sold: R.canBuy, has: v => own ? R.has(own, v) : v === 'sedan_c', offer: R.carOffer, cash, won, fill, months: R.LOAN.months,
  list: () => own ? own.cars.map(c => c.id) : ['sedan_c'],
  worth: v => { const c = own?.cars.find(q => q.id === v); return c ? { ...R.sellOffer(c, own.day), age: Math.floor(R.ageOf(c, own.day)), loan: c.loan } : null; },
  /** 한 해에 드는 돈: 보험료, 자동차세, 정비비(평균만큼 달릴 때) */
  yearly: (v, used) => { const c = own?.cars.find(q => q.id === v), y = R.yearly(v, c ? R.ageOf(c, own.day) : used ? R.USED_AGE : 0), fix = Math.round((y.fix + y.km * YEAR_KM) / 1000) * 1000; return { ins: y.ins, tax: y.tax, fix, all: y.ins + y.tax + fix }; },
  why: (v, used, loan) => L(WHY[R.blockCar(own || R.citizen(), v, used, loan, cash())] || ''),
  use(v) { free = false; if (own) { own.cur = v; save(); } },
  async buy(v, used, loan, name) {
    const q = await wallet(), o = edit(); if (R.blockCar(o, v, used, loan, q.state.won)) return false;
    const f = R.carOffer(v, used), pay = loan ? f.down : f.total; if (!q.addWon(-pay)) return false;
    R.buyCar(o, v, used, loan); free = false; save(); spend(name, pay); tell('{a} 계약을 마쳤어요. {b} 냈어요', { a: name, b: won(pay) }); draw(); step(); return true;
  },
  async sell(v, name) {
    const q = await wallet(), c = own?.cars.find(x => x.id === v); if (!c) return false;
    const net = R.sellOffer(c, own.day).net; if (!q.addWon(net)) { tell('남은 할부 {a}을 먼저 갚아야 팔 수 있어요', { a: won(-net) }); return false; }
    R.sellCar(own, v); save(); tell('{a} 팔고 {b} 받았어요', { a: name, b: won(net) }); draw(); return true;
  },
};
const tell = (s, v) => G()?.toast?.(fill(s, Object.fromEntries(Object.entries(v).map(([k, x]) => [k, L(x)]))), true);

// ===== 집 =====
export const TYPE = { studio: '원룸', villa: '투룸', apt59: '아파트 59㎡', apt84: '아파트 84㎡' };
/** 폰의 내 집(phone/phone.js)이 쓰는 것 */
export const homes = {
  get own() { return own?.home ? own : null; }, types: R.HOMES, won, fill, TYPE,
  offer: (type, rentIdx) => R.moveOffer(own || { home: null, n: { job: 0 } }, R.homeOffer(type, rentIdx)),
  day: () => own ? R.daily(own, here()) : { rent: 0, home: 0, car: 0, keep: 0 },
  /** 한 달 관리비와 공과금. reg: 지역 id (이사할 집), 없으면 지금 집 */
  cost: (type, reg) => R.homeCost(type, here(type, reg)),
  why: m => L(WHY[R.blockHome(own || { due: 0 }, m, cash())] || ''),
  /** 이사: 돈이 오가고 폰의 집이 바뀐다 */
  async move(m, place) {
    const q = await wallet(), o = edit(); if (R.blockHome(o, m, q.state.won) || !q.addWon(-m.pay)) return false;
    R.moveIn(o, m); save(); setHome({ ...place, type: m.type }); spend(L('보증금과 중개보수'), m.pay); draw(); step(); return true;
  },
};
/** 폰이 아직 없으면 저장 칸에, 있으면 폰이 받아 적는다 */
function setHome(h) {
  try { const p = read(PHONE) || {}; p.home = h; localStorage.setItem(PHONE, JSON.stringify(p)); } catch { return false; }
  dispatchEvent(new CustomEvent('koop:own-home', { detail: h })); return true;
}
// 처음 원룸의 자리: 내 이름으로 만든 시민은 그 동네 집 자리, 나의 캐릭터는 서 있는 곳에서 가까운 낮은 주택 (지도 k 2 주택, 1 아파트)
function firstHome() {
  const g = G(), P = g.st.pos, h0 = read(PHONE)?.home, dong = (x, z) => { const a = g.areaAt?.(x, z); return a?.dong || a?.gu || ''; };
  let at = id === 'me' ? null : h0;
  if (!at) {
    if (!(g.worldFrames > 60) || g.st.mode !== 'walk') return;
    let best = Infinity;
    for (const list of g.streamer?.collider?.byChunk?.values?.() || []) for (const b of list) {
      if (b.k !== 1 && b.k !== 2) continue; const x = (b.x0 + b.x1) / 2, z = (b.z0 + b.z1) / 2, d = Math.hypot(x - P.x, z - P.z) + (b.k === 1 ? 400 : 0) + (b.top - g.heightAt(x, z) > 25 ? 300 : 0);
      if (d > 60 && d < best) { best = d; at = { x, z }; }
    }
    if (!at) { const p = (g.manifest.namedBuildings || []).reduce((a, b) => { const d = Math.hypot(b[0] - P.x, b[1] - P.z); return d < a[0] ? [d, b] : a; }, [Infinity])[1]; if (p) at = { x: p[0], z: p[1] }; }
  }
  if (!at) return;
  const d = dong(at.x, at.z);
  if (setHome({ name: (d ? d + ' ' : '') + '원룸', x: at.x, z: at.z, own: 1, type: 'studio' })) { own.set = 1; save(); }
}

// ===== 하루의 돈 =====
/** 내 월세를 따로 내는 몸인가 (시민으로 살 때의 주거비 어림 대신) */
export const rents = () => !!own?.home;
/** 하루치를 셈해 지갑에서 뺄 돈을 돌려준다. 부른 쪽이 뺀다 */
export function charge(w) {
  if (!own) return 0; const paid = R.passDay(own, w, here()); save();
  if (own.due > 0 && warned !== own.day && own.day % 5 === 1) { warned = own.day; tell('밀린 생활비가 {a} 있어요. 일을 하면 다음 날 저절로 내요', { a: won(own.due) }); }
  return paid;
}
async function pass() { const q = await wallet(), v = charge(q.state.won); if (v > 0 && q.addWon(-v)) { spend(L('집과 차에 든 돈 (하루 몫)'), v); G()?.toast?.(fill('집과 차에 든 돈 하루 몫 {a} 냈어요 (모형 추정)', { a: won(v) }), 'tip'); } }

// ===== 서울살이 =====
export const count = (k, n = 1) => { if (own && !own.cit) { own.n[k] = (own.n[k] || 0) + n; save(); step(); } };
function step() {
  if (!own || own.cit) return; const done = R.advance(own); if (!done.length) return draw();
  save();
  // 예전 기록으로 여러 단계를 한꺼번에 넘으면 경험치는 마지막 하나만, 알림도 한 번
  const s = R.STEPS[done.at(-1)], n = R.progress(own), xp = R.STEP_XP;
  G()?.ensureQuests?.().then(q => q.addXp(xp), () => {});
  G()?.toast?.(fill('서울살이 {a}단계 끝: {b} (+{c} XP)', { a: done.at(-1) + 1, b: L(s[1]), c: xp }) + (n ? ' ' + fill('다음은 {a}', { a: L(n.what) }) : ''), true);
  draw();
}
let secs = 0;
/** 메뉴의 2초 점검 */
export function tick() {
  const g = G(), st = g?.st; if (!st?.pos || !own || D.hidden || !(g.worldFrames > 0)) return;
  const j = g.quests?.state?.jobsDone, sum = j ? jobSum(j) : null;
  if (sum != null) { if (jobs != null && sum > jobs) count('job', sum - jobs); jobs = sum; }
  if (own.home && !own.set) firstHome();
  if (!asked) { asked = true; import('../lib/kr-life-economy.js').then(m => { ECO = m; }, () => { asked = false; }); }
  if (id === 'me' && (own.s += 2) >= R.DAY_S) { own.s = 0; pass().catch(() => {}); } // 시민의 시계가 없는 몸은 플레이한 시간으로 하루를 센다
  const P = st.pos, d = last ? Math.hypot(P.x - last[0], P.z - last[1]) : 0, ride = st.mode === 'drive' && !st.car.raceMode && !free && d > 1 && d < 120 ? g.fleet?.currentId : null; last = [P.x, P.z];
  if (ride && !globalThis.__koopDuty?.role) R.drove(own, ride, d / 1000);
  if (!own.cit && own.step < R.STEPS.length) {
    if (ride === 'scooter_125' && !st.car.ai) own.n.km = +(own.n.km + d / 1000).toFixed(3);
    if (st.home?.active) own.n.in = 1;
    const a = own.n.gu.length < 60 && g.areaAt?.(P.x, P.z), k = a && a.gu && a.sido + ' ' + a.gu;
    if (k && !own.n.gu.includes(k)) own.n.gu.push(k);
  }
  if ((secs += 2) % 20 === 0) save();
  step();
}
// 지금 할 하나: 장소 카드의 마지막 줄. 누르면 메뉴의 서울살이 칸이 열린다
const CSS = `#own-goal{cursor:pointer}
html body.explore #hud #own-goal{display:flex;gap:6px;align-items:baseline;width:fit-content;max-width:100%;margin-top:6px;color:#fff;font-size:13px;font-weight:650;line-height:1.4;white-space:normal;text-shadow:var(--hud-edge)}
html body.explore #hud #own-goal b{color:#ffda76;font-weight:750;flex:none}
html body.explore #hud #own-goal i{font-style:normal;color:#e2e8f0;font-variant-numeric:tabular-nums;white-space:nowrap}
html body.explore.mb-touch #hud #own-goal{font-size:12px}
html body.explore #hud #own-goal[hidden],body.job-on #hud:not(.xp) #own-goal,body:has(#speed[style*="block"]).mb-touch #own-goal{display:none!important}
.own-steps{list-style:none;margin:8px 0 0;padding:0;display:grid;gap:5px;font-size:13px;color:#a9b8ca}
.own-steps li{display:flex;gap:8px}.own-steps li>span{flex:none;width:1.6em;text-align:right;font-variant-numeric:tabular-nums}
.own-steps li.on{color:#fff;font-weight:700}.own-steps li.ok{color:#7f90a5;text-decoration:line-through}
.own-now{display:grid;gap:3px;color:#fff;font-size:14px}.own-now small{color:#cbd5e1;font-size:12px}.own-now i{height:5px;border-radius:3px;background:#ffffff1f;overflow:hidden;margin-top:4px}.own-now u{display:block;height:100%;background:#ffdc8e}`;
const text = n => n.goal > 1 ? `${n.i === 1 ? n.at.toFixed(1) : n.at}/${n.goal}` : '';
let shown = '';
function draw() {
  const hud = D.getElementById('hud'); if (!hud || !G()?.st) return;
  if (!D.getElementById('own-css')) D.head.append(Object.assign(D.createElement('style'), { id: 'own-css', textContent: CSS }));
  let el = D.getElementById('own-goal');
  if (!el) {
    el = Object.assign(D.createElement('div'), { id: 'own-goal', className: 'sub', hidden: true }); hud.append(el);
    el.append(D.createElement('b'), D.createElement('span'), D.createElement('i'));
    el.onclick = e => { e.stopPropagation(); G().ui?.open?.('quick'); const d = D.getElementById('own-box')?.closest('details'); if (d) d.open = true; };
  }
  const n = own && !own.cit ? R.progress(own) : null, key = n ? n.i + text(n) + D.documentElement.lang : '';
  if (key !== shown || el.hidden !== !n) { shown = key; el.hidden = !n; if (n) { const [b, s, i] = el.children; b.textContent = L('다음 목표'); s.textContent = L(n.what); i.textContent = text(n); } }
}
/** 메뉴의 서울살이 칸 */
export function box(el) {
  if (!own || own.cit) { el.replaceChildren(); el.closest('details').hidden = true; return; }
  el.closest('details').hidden = false;
  const n = R.progress(own), d = R.daily(own, here()), mk = (t, c, x) => Object.assign(D.createElement(t), { className: c || '', textContent: x || '' });
  const now = mk('div', 'own-now');
  if (n) { const i = mk('i'), u = mk('u'); u.style.width = n.at / n.goal * 100 + '%'; i.append(u); now.append(mk('b', '', `${n.i + 1}/${n.of} ${L(n.what)}`), i); }
  else now.append(mk('b', '', L('열 단계를 모두 마쳤어요')));
  now.append(mk('small', '', fill('하루(플레이 36분)에 나가는 돈 {t}: 월세 {a}, 관리비와 공과금 {b}, 할부 {c}, 차 보험과 세금, 정비 {d}', { t: won(d.rent + d.home + d.car + d.keep), a: won(d.rent), b: won(d.home), c: won(d.car), d: won(d.keep) }) + (own.home?.free > 0 ? '. ' + fill('첫 달 월세는 냈어요 ({a}일 남음)', { a: own.home.free }) : '') + (own.due > 0 ? '. ' + fill('밀린 돈 {a}', { a: won(own.due) }) : '')));
  const list = mk('ol', 'own-steps');
  R.STEPS.forEach((s, i) => { const li = mk('li', i < own.step ? 'ok' : i === own.step ? 'on' : ''); li.append(mk('span', '', i + 1), mk('p', '', i <= own.step ? L(s[1]) : L(s[0]))); li.lastChild.style.margin = 0; list.append(li); });
  el.replaceChildren(now, list);
}
globalThis.__koopOwn = { tick, count, charge, rents, box, homes, market, cup, car, get state() { return own; } };
