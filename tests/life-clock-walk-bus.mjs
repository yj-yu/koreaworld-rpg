// 9차 비평: 시계 하나(90초에 1시간)가 걷기, 버스, 알바에 그대로 걸리던 것 (단순화, public/npc/daily-life.js)
//   걸어서 1 km는 10~15분, 버스 N km는 N/16 시간 + 기다림 3분, 서 있으면 그대로 90초에 1시간.
// 함께: 영어 화면에서 장소 이름(data-pl)과 '근무지', '생활권' 같은 낱말이 한글이나 로마자(Geunmuji)로 남지 않음
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const L = await import('../public/npc/daily-life.js');
const run = (how, speed, metres, dt = .1, stopEvery = 0) => {
  const S = { simClockH: 10 }; let x = 0, t = 0;
  L.lifeHour(S, dt, () => 10, 0, 0, how);
  while (x < metres) { t += dt; if (!stopEvery || t % stopEvery < stopEvery * .7) x += speed * dt; L.lifeHour(S, dt, () => 10, x, 0, how); }
  return (S.simClockH - 10) * 60;
};
const walk = run('walk', 1.4, 1000, 1 / 30), jog = run('walk', 6, 1000);
assert.ok(walk >= 10 && walk <= 15, 'walk 1 km min ' + walk);
assert.ok(jog >= 10 && jog <= 15, 'run 1 km min ' + jog);
const bus = run('bus', 9, 4000, .1, 30), want = 4 / 16 * 60 + L.BUS_WAIT_MIN;
assert.ok(Math.abs(bus - want) / want < .25, 'bus 4 km min ' + bus);
{ const S = { simClockH: 10 }; for (let i = 0; i < 900; i++) L.lifeHour(S, .1, () => 10, 0, 0, 'walk'); assert.ok(Math.abs((S.simClockH - 10) - 1) < .01, 'standing keeps 90 s per hour'); }
{ const S = { simClockH: 10 }; L.lifeHour(S, .1, () => 10, 0, 0, 'walk'); L.lifeHour(S, .1, () => 10, 500, 0, 'walk'); assert.ok((S.simClockH - 10) * 60 < .2, 'a teleport is not walked'); }
assert.equal(L.walkLate(1000, .5), false); assert.equal(L.walkLate(5000, .5), true);

// 알바: 하루 한 번, 영업 시간에만, 근무 시간만큼 시계
const eco = fs.readFileSync('public/economy/economy.js', 'utf8');
assert.match(eco, /advClock\?\.\(Math\.max\(0, Math\.round\(JR\.span\(job\.hours\) \* 60 - done\)\)\)/); // 12차: 쉬는 시간 30분까지
assert.match(eco, /if \(workedToday\(\)\) return toast/);
assert.match(eco, /if \(!shopOpen\(o\)\) return toast/);

// 영어 장소 이름
const dict = JSON.parse(fs.readFileSync('public/i18n/en.json', 'utf8'));
const win = { __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict, console, setTimeout: () => 0, clearTimeout() {}, Promise });
vm.runInContext(fs.readFileSync('public/i18n/i18n.js', 'utf8'), ctx);
await win.__i18n.enable();
for (const [k, v] of [['종로구 혜화동 근무지', 'Jongno-gu Hyehwa-dong workplace'], ['노원구 생활권', 'Nowon-gu area'], ['성수동 크리에이티브 지구', 'Seongsu-dong creative district'], ['상계동동양메이저아파트', 'Sanggye-dong Dongyang Major Apartment']])
  assert.equal(win.__i18n.place(k), v);
for (const s of ['해링턴 플레이스 노원 센트럴', '교보생명보험(주) 상계동사옥', '장안현대홈타운 제122동', '여의도 업무지구']) assert.doesNotMatch(win.__i18n.place(s), /[가-힣]|Geunmuji|Saenghwalgwon|Eommuji/, s);
for (const d of JSON.parse(fs.readFileSync('public/data/npc/templates.json', 'utf8')).ui.rd.dirs) assert.match(win.__i18n.tr(d), /^\S [NSEW]{1,2}$/, d);
console.log(`[PASS] life clock: walk 1 km ${walk.toFixed(1)} min, run ${jog.toFixed(1)} min, bus 4 km ${bus.toFixed(1)} min (want ${want}); part time job once a day; English place names without Hangul`);
