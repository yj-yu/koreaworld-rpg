// 28차 비평: 시간 넘기기가 몸이 집에서 멀리(성남 일터 앞 9.5 km, 부산역 327 km) 있어도 집밥, 아침 씻기, 가족과 이야기, '집에서 쉬기'를 쌓고
//   배고픔을 100으로 채웠다. public/npc/skip-away.js의 판정으로 가짜 시계(15분 칸)를 돌려 본다:
//   집 80 m 밖이면 집 칸은 0개, 배고픔은 사 먹은 끼니가 없으면 줄기만 하고, 요약에 한 줄('밖에서 밤을 보냈어요')이 붙는다.
//   같은 넘기기를 집에서 하면 지금처럼 집밥과 집에서 쉬기를 쌓는다. npc-ui.js가 이 판정을 실제로 쓰는지도 글로 확인한다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { isAway, homeBound, skipCredits, awayNote, HOME_R, awayActs, awayPlanned, awayTask, homeTrip, durText, lowNeed, LOW_TIP, EAT_OUT, STAY, goHome, homeNote, FARE } from '../public/npc/skip-away.js';
import { homeMealSlot, sleepPeriod } from '../public/npc/daily-life.js';
import { varyDay } from '../public/npc/work-day.js';
const J = f => JSON.parse(fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'));
const roster = J('public/data/npc/seoul-citizens.json'), routines = J('public/data/npc/routines.json'), life = J('public/data/life.json');

// 자리: 위도 1도 약 111 km, 경도 1도 약 88.4 km (서울 둘레)
const toX = lon => (lon - 127) * 88400, toZ = lat => (37.5 - lat) * 111000;
const home = { lat: 37.5, lon: 127 };
assert.equal(isAway(home, toX(127), toZ(37.5), toX, toZ), false, 'standing at home');
assert.equal(isAway(home, toX(127) + HOME_R - 5, toZ(37.5), toX, toZ), false, 'inside the home radius');
assert.equal(isAway(home, toX(127) + 9500, toZ(37.5), toX, toZ), true, '9.5 km from home');
assert.equal(isAway(null, 0, 0, toX, toZ), false, 'unknown home stays as before');
assert.equal(awayNote({ away: 0 }), null);
assert.match(awayNote({ away: 3, night: 1 })[0], /밖에서 밤/);
assert.doesNotMatch(awayNote({ away: 2 })[0], /밤/);
assert.match(awayNote({ away: 0, night: 1, stay: STAY })[0], /^🌙 .*찜질방/, '29차: 생활권 밖 경로(집 칸 0개)도 밤을 넘기면 밤 줄');
assert.match(awayNote({ away: 2, night: 1, rough: 1 })[0], /^🌙 .*지새웠/);

// 가짜 시계: npc-ui.js lifeStep처럼 15분마다 칸을 보고, 넘기는 동안 화면 밖에서 마친 칸의 효과를 준다 (욕구 줄기는 life.json needs 시간 값)
const HR = Object.fromEntries(life.needs.map(r => [r[0], r[5]])), MEAL = life.acts.offmeal[0];
function skip(n, h0, hours, away) {
  const need = { hun: 50, ene: 60, fun: 50, soc: 50, hyg: 50 }, done = new Set(), out = { home: 0, homeMeals: 0, bought: 0, away: 0, night: 0, rise: 0 };
  let awayK = '';
  for (let i = 0; i < hours * 4; i++) {
    const h = (h0 + i * .25) % 24, b = n.plan.find(r => r[0] <= h && h < r[1]); if (!b) continue;
    const k = b[0] + b[2], slp = sleepPeriod(n, b, h), before = need.hun;
    for (const x in need) need[x] = Math.max(0, need[x] - 100 / HR[x] * .25 * (slp && done.has(k) ? (x === 'hun' ? .15 : x === 'ene' ? 0 : .1) : 1));
    if (!done.has(k)) {
      if (skipCredits(b, away, homeMealSlot)) {
        done.add(k);
        if (homeBound(b, homeMealSlot)) out.home++;
        if (homeMealSlot(b)) { out.homeMeals++; need.hun = Math.min(100, need.hun + MEAL.hun); }
        else if (b[2] === 'lunch_local' || b[2] === 'cafe_break') { out.bought++; if (b[2] === 'lunch_local') need.hun = Math.min(100, need.hun + MEAL.hun); } // 밖에서 산 끼니 (offDone)
      } else if (awayK !== k) { awayK = k; out.away++; if (slp) out.night = 1; }
    }
    if (slp && done.has(k)) need.ene = Math.min(100, need.ene + 100 / 7 * .25);
    if (need.hun > before && !(b[2] === 'lunch_local' || homeMealSlot(b))) out.rise++;
  }
  return { ...out, need };
}

const people = roster.citizens.filter(c => routines.plans[c.uuid]).slice(0, 300).map(c => ({ ...c, plan: varyDay(routines.plans[c.uuid], c) }));
let homeCases = 0, awayNights = 0;
for (const n of people) {
  if (!n.plan.some(homeMealSlot)) continue;
  // 18:18 > 다음 날 07:16 (비평 그대로), 밤 칸을 넘긴다
  const away = skip(n, 18.3, 13, true), atHome = skip(n, 18.3, 13, false);
  assert.equal(away.home, 0, n.uuid + ': home slots credited while away');
  assert.equal(away.homeMeals, 0, n.uuid + ': home meals while away');
  assert.equal(away.rise, 0, n.uuid + ': hunger rose without a bought meal');
  if (!away.bought) assert.ok(away.need.hun <= 50, n.uuid + ': hunger only falls when nothing was bought');
  assert.ok(away.away > 0, n.uuid + ': the summary must say the home routines were missed');
  const note = awayNote(away);
  assert.ok(note, n.uuid + ': one summary line');
  if (away.night) { awayNights++; assert.match(note[0], /밤/); }
  // 같은 넘기기를 집에서: 집 칸이 쌓인다
  assert.ok(atHome.home > 0, n.uuid + ': staying home still credits home slots');
  assert.equal(atHome.away, 0);
  if (n.plan.some(r => homeMealSlot(r) && (r[0] >= 18.3 || r[1] <= 7.3))) { homeCases++; assert.ok(atHome.homeMeals > 0, n.uuid + ': a home meal inside the skipped hours'); }
}
assert.ok(homeCases >= 20, 'home meal cases ' + homeCases);
assert.ok(awayNights >= 20, 'nights away ' + awayNights);

// npc-ui.js가 이 판정을 쓰는 자리 (집밥 칸, 화면 밖 마침, 아침 일과, 끼니때 집밥, 침대 잠, 요약 한 줄)
const src = fs.readFileSync(new URL('../public/npc/npc-ui.js', import.meta.url), 'utf8');
assert.match(src, /import \{ isAway, skipCredits, awayNote, awayActs, awayPlanned, awayTask, lowNeed, LOW_TIP, goHome, homeNote, homeBound, durText \} from '\.\/skip-away\.js'/);
assert.match(src, /homeFood \? arrived \|\| skipping && skipOk :/);
assert.match(src, /else if \(skipping && skipOk && !waiting/);
assert.match(src, /life === l0 && !out && he >= 5 && he < 10\.5 && !plannedMeal/);
assert.match(src, /life === l0 && !out && he >= 5 && he < 10\.5 && \(h0 >= 17/);
assert.match(src, /else if \(outH\) awayDo\(h, ph, woke, t => awayPlanned\(n\.plan, t, homeMealSlot\)\); else \{/, '29차: 집 밖 끼니와 잠은 awayDo');
assert.match(src, /if \(skipping\) \{ const \[ph, woke\] = skipTick\(b, h\); awayDo\(h, ph, woke, null\); return; \}/, '29차: 생활권 밖 경로도 awayDo');
assert.match(src, /awayTask\(\{ hun: /, '29차: 생활권 밖 HUD 할 일');
assert.match(src, /lowNeed\(g\.life\?\.state\?\.n\)/, '29차: 욕구 20 아래 알림 한 번');
assert.match(fs.readFileSync(new URL('../public/life/life.js', import.meta.url), 'utf8'), /sy = N\?\.life\?\.sleeping && N\.life\.stay/, '29차: 찜질방 잠도 에너지를 채운다');
assert.match(src, /life\.atBed = life\.sleeping && \(d <= 45 \|\| skipping && !outH\)/);
assert.match(src, /an = awayNote\(m\)/);
// 29차 비평: 생활권 밖(부산역 329 km)과 일터 앞(9 km)에서 16:00 > 다음 날 10:00을 넘긴다. 몸은 그 자리에 있다.
//   npc-ui.js awayDo처럼 칸마다 awayActs를 따르고, 욕구는 public/life/life.js needStep 규칙으로 줄고 찬다 (offmeal, wash 효과는 life.json)
const FX = life.acts;
function skipAway(n, h0, hours, won0, far) {
  const need = { hun: 45, ene: 52, fun: 35, soc: 33, hyg: 53 }, add = fx => { for (const [x, v] of Object.entries(FX[fx][0])) if (x in need) need[x] = Math.min(100, need[x] + v); };
  const L = { ph: (h0 - .75 + 24) % 24, ate: null, stay: null, wasSlp: false, won: won0, eat: 0, spent: 0, nights: 0, rough: 0, skipped: 0 }, done = new Set();
  for (let i = 1; i <= hours * 4; i++) {
    const h = (h0 + i * .25) % 24, b = n.plan.find(r => r[0] <= h && h < r[1]); if (!b) continue;
    const k = b[0] + b[2], sleeping = sleepPeriod(n, b, h);
    // 9 km: 밖에서 하는 칸(점심 외식)은 offDone으로 마친다. 생활권 밖(far)은 일정 칸 없이 멈춤
    if (!far && !done.has(k) && skipCredits(b, true, homeMealSlot)) { done.add(k); if (b[2] === 'lunch_local') { L.ate = h; L.eat++; L.won -= 9000; L.spent += 9000; add('offmeal'); } }
    const woke = L.wasSlp && !sleeping; const ph = L.ph; L.ph = h; L.wasSlp = sleeping;
    for (const a of awayActs({ ph, h, sleeping, woke, ate: L.ate, won: L.won, stay: L.stay, planned: far ? null : t => awayPlanned(n.plan, t, homeMealSlot) })) {
      if ('stay' in a) { L.stay = { at: h, q: a.stay ? 1 : .5 }; L.nights++; if (a.stay) { L.won -= a.stay; L.spent += a.stay; add('wash'); } else L.rough++; }
      else if (a.price) { L.won -= a.price; L.spent += a.price; L.ate = a.eat; L.eat++; add('offmeal'); } else L.skipped++;
    }
    const slp = sleeping && L.stay;
    for (const x in need) need[x] = Math.max(0, Math.min(100, need[x] + (x === 'ene' && slp ? 100 / 7 * L.stay.q : -100 / HR[x] * (slp ? (x === 'hun' ? .15 : x === 'ene' ? 0 : x === 'hyg' ? .3 : .1) : 1)) * .25));
  }
  return { need, ...L, zeros: Object.values(need).filter(v => v <= 0).length };
}
let farN = 0, nearN = 0, broke = 0;
for (const n of people.slice(0, 200)) {
  for (const far of [true, false]) {
    const r = skipAway(n, 16, 18, 2878900, far);
    assert.ok(r.zeros <= 2, n.uuid + (far ? ' far' : ' 9km') + ': at most 2 needs at 0, got ' + JSON.stringify(r.need));
    assert.ok(r.eat >= 1, n.uuid + ': meals bought nearby ' + r.eat);
    assert.equal(r.nights, 1, n.uuid + ': one night stay');
    assert.ok(r.need.ene >= (n.plan[0][2] === 'work_focus' ? 15 : 50), n.uuid + ': slept at the jjimjilbang ' + r.need.ene);
    assert.equal(r.spent, 2878900 - r.won, 'spent matches the wallet');
    const note = awayNote({ away: far ? 4 : 2, night: 1, stay: STAY });
    assert.match(note[0], /^🌙/);
    far ? farN++ : nearN++;
  }
  // 돈이 없으면: 끼니를 거르고 밖에서 지새운다. 배고픔만 0으로 가고 에너지는 절반만 찬다
  const z = skipAway(n, 16, 18, 0, true);
  assert.equal(z.eat, 0); assert.equal(z.rough, 1); assert.ok(z.skipped >= 1);
  assert.ok(z.need.hun <= 45, n.uuid + ' broke: hunger only falls');
  assert.ok(z.need.ene > 0, n.uuid + ' broke: dozed outside');
  broke++;
}
assert.ok(farN >= 100 && nearN >= 100, 'cases ' + farN + ' ' + nearN);
// 한 번 고른 밤 자리는 그 밤 동안 다시 내지 않는다
assert.deepEqual(awayActs({ h: 23, sleeping: true, won: 1e5, stay: { at: 22 } }), []);
assert.deepEqual(awayActs({ h: 23, sleeping: true, won: 1e5, stay: null }), [{ stay: STAY }]);
assert.deepEqual(awayActs({ h: 23, sleeping: true, won: 100, stay: null }), [{ stay: 0 }]);
assert.deepEqual(awayActs({ ph: 18.25, h: 18.75, won: 1e5, ate: 12.5 }), [{ eat: 18.5, price: EAT_OUT }]);
assert.deepEqual(awayActs({ ph: 18.25, h: 18.75, won: 1e5, ate: 17 }), [], 'ate within 3 hours');
// HUD 할 일: 배고프면 근처 식당과 거리, 아니면 집으로 (KTX, 시외버스, 지하철)
assert.equal(awayTask({ hun: 30, h: 15, km: 329, eat: { label: '돼지국밥', d: 120 } }).kind, 'eat');
const kt = awayTask({ hun: 80, h: 15, km: 329, eat: { label: '돼지국밥', d: 120 }, en: true });
assert.equal(kt.kind, 'ktx'); assert.equal(kt.args[0], '2 h 40 min'); assert.equal(kt.d, 329000);
assert.equal(homeTrip(60)[0], 'bus'); assert.equal(homeTrip(9)[0], 'metro'); assert.equal(durText(45), '45분');
assert.equal(lowNeed({ hun: 60, ene: 30, fun: 12, soc: 18, hyg: 40 }), 'fun'); assert.equal(lowNeed({ hun: 60, ene: 30, fun: 22 }), null);
const en = J('public/i18n/en.json');
for (const k of [awayNote({ away: 1 })[0], awayNote({ away: 1, night: 1 })[0], awayNote({ night: 1, stay: 1 })[0], awayNote({ night: 1, rough: 1 })[0], '집 밖에서 보낸 시간', '근처에서 사 먹은 끼니 {0}번', '근처에서 식사', ...['ktx', 'bus', 'metro'].map(m => awayTask({ hun: 90, h: 15, km: m === 'ktx' ? 300 : m === 'bus' ? 60 : 9 }).tpl), ...Object.values(LOW_TIP)]) assert.ok(en[k], 'en.json ' + k);
// 31차 비평: 집 1.1 km 앞(74세)에서 밤마다 찜질방 15,000원. 집에 갈 수 있으면 집으로 (숙박비 0원), 찜질방은 생활권 밖에서만
const g11 = goHome(1.1, 13, 74), g9 = goHome(9, 13, 40), g329 = goHome(329, 13, 40);
assert.deepEqual(g11, { mode: 'walk', min: 15, fare: 0 }, '1.1 km: walk home');
assert.equal(g9.mode, 'metro'); assert.equal(g9.fare, FARE); assert.ok(g9.min <= 60, '9 km by subway and bus ' + g9.min);
assert.equal(goHome(9, 13, 70).fare, 0, 'free senior subway fare');
assert.equal(g329, null, '329 km: stays near (jjimjilbang)');
assert.equal(goHome(60, 13, 40), null, 'outside the 40 km life zone');
assert.equal(goHome(9, .25, 40), null, '9 km cannot be reached within a 15 minute skip');
assert.ok(goHome(2.5, .25, 40), 'inside 3 km the citizen always heads home');
assert.equal(goHome(.05, 13, 40), null, 'already home');
for (const t of [{ ...g11, dur: '15분' }, { ...g9, dur: '40분' }, { ...g9, fare: 0, dur: '40분' }]) { const h = homeNote(t); assert.match(h[0], /^🏠 /); assert.doesNotMatch(h[0], /찜질방/); assert.ok(en[h[0]], 'en.json ' + h[0]); }
// 가짜 시계: 1.1 km에서 18:18 > 07:16을 넘기면 집 칸(잠)은 집에서, 찜질방 0번. 329 km면 찜질방 한 번
function night(km) {
  const n = people.find(p => p.plan.some(r => r[2] === 'home_rest' && r[0] >= 18)), t = goHome(km, 13, 74);
  let at = null, home = false, stays = 0, homeSlots = 0;
  for (let i = 0; i < 52; i++) {
    const h = (18.3 + i * .25) % 24, b = n.plan.find(r => r[0] <= h && h < r[1]); if (!b) continue;
    if (t && !home) { if (at == null && homeBound(b, homeMealSlot)) at = h; if (at != null && ((h - at + 24) % 24) * 60 >= t.min) home = true; }
    const away = !home, slp = sleepPeriod(n, b, h);
    if (away && !(t && at != null)) stays += awayActs({ ph: h - .25, h, sleeping: slp, won: 1e6, stay: stays ? { at: h - 1 } : null }).filter(a => a.stay).length;
    if (!away && homeBound(b, homeMealSlot)) homeSlots++;
  }
  return { stays, homeSlots };
}
const n11 = night(1.1), n329 = night(329);
assert.equal(n11.stays, 0, '1.1 km: no jjimjilbang'); assert.ok(n11.homeSlots > 10, '1.1 km: slept at home ' + n11.homeSlots);
assert.equal(n329.stays, 1, '329 km: one jjimjilbang night'); assert.equal(n329.homeSlots, 0);
assert.match(src, /goHome\(km, n \/ 4, life\.n\.age\)/, 'skipBand decides the way home');
assert.match(src, /outH = skipping && isAway\(n\.anchors\?\.home, px, pz, toX, toZ\) && !homeBy\(b, h\)/, 'home slots after arriving are at home');
console.log('skip-away ok:', people.length, 'citizens,', homeCases, 'home meal cases,', awayNights, 'nights away,', farN + nearN, 'away skips (jjimjilbang model, 329 km and 9 km),', broke, 'broke nights');
