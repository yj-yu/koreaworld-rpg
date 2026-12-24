// 28차 비평: 시간 넘기기가 몸이 집에서 멀리(성남 일터 앞 9.5 km, 부산역 327 km) 있어도 집밥, 아침 씻기, 가족과 이야기, '집에서 쉬기'를 쌓고
//   배고픔을 100으로 채웠다. public/npc/skip-away.js의 판정으로 가짜 시계(15분 칸)를 돌려 본다:
//   집 80 m 밖이면 집 칸은 0개, 배고픔은 사 먹은 끼니가 없으면 줄기만 하고, 요약에 한 줄('밖에서 밤을 보냈어요')이 붙는다.
//   같은 넘기기를 집에서 하면 지금처럼 집밥과 집에서 쉬기를 쌓는다. npc-ui.js가 이 판정을 실제로 쓰는지도 글로 확인한다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { isAway, homeBound, skipCredits, awayNote, HOME_R } from '../public/npc/skip-away.js';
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
assert.match(src, /import \{ isAway, skipCredits, awayNote \} from '\.\/skip-away\.js'/);
assert.match(src, /homeFood \? arrived \|\| skipping && skipOk :/);
assert.match(src, /else if \(skipping && skipOk && !waiting/);
assert.match(src, /life === l0 && !out && he >= 5 && he < 10\.5 && !plannedMeal/);
assert.match(src, /life === l0 && !out && he >= 5 && he < 10\.5 && \(h0 >= 17/);
assert.match(src, /if \(outH\) \{ if \(!snack\) ffNote\(\{ away: 1 \}\); \}[^\n]*\n\s*else if \(!snack \|\| !fed\(t\)\) eat\(/);
assert.match(src, /outH \? ffNote\(\{ away: 1 \}\) : eat\(h < 10\.5 \? 8 : h\)/);
assert.match(src, /life\.atBed = life\.sleeping && \(d <= 45 \|\| skipping && !outH\)/);
assert.match(src, /an = awayNote\(m\)/);
const en = J('public/i18n/en.json');
for (const k of [awayNote({ away: 1 })[0], awayNote({ away: 1, night: 1 })[0], '집 밖에서 보낸 시간']) assert.ok(en[k], 'en.json ' + k);
console.log('skip-away ok:', people.length, 'citizens,', homeCases, 'home meal cases,', awayNights, 'nights away');
