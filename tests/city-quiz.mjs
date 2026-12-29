// 도시 퀴즈: 사실 근거(도는 city-data full, 인구 순위는 korea-demography 2022, 시장은 food-data, 노선은 rail-data 정차역), 보기 3개 중 정답 하나,
// 틀린 보기가 정답일 수 없음, 굽기 확인, 화면(배너 뒤 열림, 키 1/2/3 와 Esc, 20 s 넘김, 도시마다 한 번, 그만 보기와 다시 켜기, 보상), 영어 화면
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { loadAreas } from '../scripts/regional-services/areas.mjs';
import { townHalls } from '../scripts/journey/heritage.mjs';
import { nationalStops } from '../scripts/bus/lib.mjs';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import vm from 'node:vm';

const root = new URL('../', import.meta.url);
execFileSync(process.execPath, [fileURLToPath(new URL('scripts/bake-quiz.mjs', root)), '--check'], { stdio: 'pipe' });
const O = JSON.parse(readFileSync(new URL('public/chunks/manifest.json', root), 'utf8')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const { CITY_DATA } = await import('../public/journey/city-data.js');
const { RAIL_DATA } = await import('../public/journey/rail-data.js');
const { FOOD_DATA } = await import('../public/journey/food-data.js');
const { QUIZ_DATA } = await import('../public/journey/quiz-data.js');
const { createQuizCore, createQuizLog, N_OPT } = await import('../public/journey/quiz-core.js');
const DM = JSON.parse(readFileSync(new URL('public/data/korea-demography.json', root), 'utf8'));
const districts = JSON.parse(readFileSync(new URL('data/gov/korea-sigungu-2025.json', root))).rows;
const units = JSON.parse(readFileSync(new URL('public/data/gov/korea-gov.json', root))).units;
const ATLAS = JSON.parse(readFileSync(new URL('public/data/korea-atlas.json', root), 'utf8'));

// 1. 인구 데이터 = korea-demography official 2022
const yi = DM.official.years.indexOf(2022);
for (const [n, p] of QUIZ_DATA.metroPop) assert.equal(p, DM.official.pop[DM.provinces.indexOf(n)][yi], n);
assert.deepEqual(QUIZ_DATA.metroPop.map(x => x[0]), ['부산', '인천', '대구', '대전', '광주', '울산']);

// 2. 문제: 모든 도시, 모든 종류를 많이 만들어 사실과 대조
let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const qz = createQuizCore({ cities: CITY_DATA.cities, rail: RAIL_DATA, food: FOOD_DATA, quiz: QUIZ_DATA, toXZ });
const { ROUTES } = await import('../public/journey/tour-data.js');
const stopsByCity = new Map(ROUTES.map(row => [row[0], row.filter((_, i) => i && i % 4 === 0)]));
const counts = {}, noQuiz = [];
const sidoFull = new Map(CITY_DATA.cities.filter(c => c.id.includes(' ')).map(c => [c.id, c.full.split(' ')[0]]));
for (const c of CITY_DATA.cities) {
  const ks = qz.kinds(c);
  if (!ks.length) { noQuiz.push(c.id); continue; }
  for (let t = 0; t < 40; t++) {
    const q = qz.make(c, rnd);
    counts[q.kind] = (counts[q.kind] || 0) + 1;
    assert.equal(q.opts.length, N_OPT); assert.equal(new Set(q.opts).size, N_OPT, 'distinct options');
    assert.ok(q.ans >= 0 && q.ans < N_OPT);
    const a = q.opts[q.ans], wrong = q.opts.filter((_, i) => i !== q.ans);
    if (q.kind === 'tour') {
      const local = stopsByCity.get(c.id);
      assert.ok(local.includes(a));
      for (const other of wrong) assert.ok(!local.includes(other), other);
    } else if (q.kind === 'prov') {
      assert.equal(a, sidoFull.get(c.id));
      // 원본 korea-atlas regions 의 시도와 같음(도시 id 앞부분)
      const inAtlas = ATLAS.regions.some(r => r[0] === c.id.split(' ')[0] && c.id.endsWith(' ' + r[1].split(/[\s,]/)[0]));
      if (!inAtlas) {
        assert.ok(districts.some(([county, province, type]) =>
          ['시', '군'].includes(type) && c.full === province.replace('전남광주통합특별시', '전라남도') + ' ' + county),
          'district register ' + c.id);
        const unit = units.find(u => u.short.slice(0, 2) + ' ' + u.name === c.id);
        assert.ok(unit, 'municipality ' + c.id);
        if (c.regions[0][2] === 2) {
          assert.ok(ATLAS.places.some(([, id]) => id === c.id), 'named landmark in ' + c.id);
          const names = [unit.name + '청', c.name + '터미널', c.name + '시외버스터미널'];
          assert.ok(nationalStops().some(s => names.includes(s.name) &&
            Math.hypot((s.lat - c.lat) * O.kz, (s.lon - c.lon) * O.kx) < 155), 'named stop in ' + c.id);
        } else {
          const point = townHalls.get(c.id)?.slice(1) ?? [unit.lat, unit.lon];
          assert.deepEqual([c.lat, c.lon], point, 'arrival point ' + c.id);
        }
      }
      for (const w of wrong) assert.notEqual(w, a);
    } else if (q.kind === 'pop') {
      assert.equal(a, `${QUIZ_DATA.metroPop.findIndex(m => m[0] === c.id) + 1}위`);
    } else if (q.kind === 'food') {
      const mine = FOOD_DATA.cities.find(f => f.id === c.id).spots.map(s => s[0]);
      assert.ok(mine.includes(a)); for (const w of wrong) assert.ok(!mine.includes(w), 'wrong option is not in this city: ' + w);
    } else {
      const sn = q.q.match(/^이 도시 (.+?)에 서는/)[1], si = RAIL_DATA.stations.findIndex(s => s[0] === sn || s[0] + '역' === sn);
      assert.ok(si >= 0 && RAIL_DATA.stations[si][0].includes(c.name), 'station named after the city ' + sn);
      assert.ok(RAIL_DATA.lines.find(L => L[1] === a)[2].includes(si), 'answer line stops there');
      const mine = RAIL_DATA.stations.map((s, i) => [s, i]).filter(([s]) => s[0].includes(c.name)).map(([, i]) => i);
      for (const w of wrong) assert.ok(!RAIL_DATA.lines.find(L => L[1] === w)[2].some(i => mine.includes(i)), 'wrong line does not stop in the city: ' + w);
    }
  }
}
assert.deepEqual(noQuiz, []);
for (const k of ['prov', 'pop', 'food', 'rail', 'tour']) assert.ok(counts[k] > 0, k);
// 위치만으로는 틀리는 역(광명 > 안양, 진영 > 창원)은 쓰지 않음
assert.deepEqual(qz.railOf('경기 안양시'), []); assert.ok(!qz.railOf('경남 창원시').some(i => RAIL_DATA.stations[i][0] === '진영'));
// Check every eligible station, including those missed by random question draws.
// The SGIS snapshot uses one province label for Jeonnam and Gwangju.
{
  const geo = loadAreas(), owners = new Map();
  for (const city of CITY_DATA.cities) {
    for (const i of qz.railOf(city)) {
      const [name, lat, lon] = RAIL_DATA.stations[i];
      assert.ok(!owners.has(i), name + ' also assigned to ' + owners.get(i));
      owners.set(i, city.id);
      const district = geo.names[geo.at(...toXZ(lat, lon))];
      if (!district) {
        // The SGIS snapshot gives no unique district for Seohwaseong.
        assert.equal(name, '서화성');
        continue;
      }
      const expected = city.id.replace(/^전남 /, '전남광주 ');
      if (city.id.includes(' ')) assert.ok(district === expected || district.startsWith(expected + ' '), name + ': ' + district);
      else assert.ok(district.includes(city.name), name + ': ' + district);
    }
  }
  const stationCity = name => owners.get(RAIL_DATA.stations.findIndex(s => s[0] === name));
  assert.equal(stationCity('천안아산'), '충남 아산시');
  assert.equal(stationCity('천안'), '충남 천안시');
  for (const [id, station] of [['충남 천안시', '천안역'], ['충남 아산시', '천안아산역']]) {
    const draws = [0.999, 0];
    const question = qz.make(id, () => draws.shift() ?? 0);
    assert.equal(question.q, '이 도시 ' + station + '에 서는 열차 노선은?');
  }
}
const L = {}, lg = createQuizLog(L);
assert.ok(lg.due('부산')); lg.mark('부산', 1); assert.ok(!lg.due('부산')); lg.mark('대구', -1);
assert.deepEqual(lg.stats(), { asked: 1, right: 1 }); lg.off(); assert.ok(!lg.due('인천'));

// 3. 화면
const els = [], timers = [];
const mkEl = () => {
  const cls = new Set(), e = { classList: { add: c => cls.add(c), remove: c => cls.delete(c), toggle() {}, contains: c => cls.has(c) }, setAttribute() {}, style: {}, innerHTML: '', dataset: {} };
  els.push(e); return e;
};
const keyL = new Set();
globalThis.addEventListener = (t, f) => t === 'keydown' && keyL.add(f);
globalThis.removeEventListener = (t, f) => keyL.delete(f);
globalThis.document = { createElement: mkEl, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = (fn, ms) => (timers.push([fn, ms]), timers.length); globalThis.clearTimeout = id => { if (timers[id - 1]) timers[id - 1][0] = () => {}; };
globalThis.setInterval = () => ({ unref() {} });
const run = ms => { for (const t of timers.splice(0)) if (t[1] === ms) t[0](); else timers.push(t); };
const toasts = [], rewards = [];
const { createCityDiscovery, STORE_KEY, REWARD } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast: m => toasts.push(m), toXZ, G: {}, reward: (x, w) => rewards.push([x, w]) });
const box = els.find(e => e.id === 'city-quiz');
const key = (code, shiftKey = false) => { let stopped = false; for (const f of [...keyL]) f({ code, shiftKey, preventDefault() {}, stopImmediatePropagation() { stopped = true; } }); return stopped; };
const at = id => { const c = cd.core.cities.find(x => x.id === id); cd.tick(0, 0); cd.tick(c.regions[0].x, c.regions[0].z); return c; };
at('부산');
assert.equal(cd.quiz, null, 'not before the banner clears');
run(5600);
assert.ok(cd.quiz && box.classList.contains('on') && box.innerHTML.includes('<div class="qz-k"><span>부산</span> 퀴즈</div>'));
assert.equal(key('KeyW'), false, 'other keys pass through');
assert.equal(key('Digit2',true),false,'Shift+2 belongs to the ride card');
const q = cd.quiz; assert.equal(key('Digit' + (q.ans + 1)), true);
const qr = () => rewards.filter(r => r[0] === REWARD.quiz[0] && r[1] === REWARD.quiz[1]).length;
assert.equal(qr(), 1);
assert.ok(box.innerHTML.includes(`✅ 정답! 보너스 +${REWARD.quiz[0]} XP`) && box.innerHTML.includes('근거: '));
run(3200); assert.ok(!box.classList.contains('on') && keyL.size === 0, 'closed, key listener removed');
assert.equal(JSON.parse(mem.get(STORE_KEY)).quiz['부산'], 1);
at('부산'); run(5600); assert.equal(cd.quiz, null, 'once per city');
// 틀린 답: 보상 없음, 정답 보여 줌
at('대구'); run(5600); const q2 = cd.quiz; key('Digit' + (((q2.ans + 1) % 3) + 1));
assert.equal(qr(), 1); assert.ok(box.innerHTML.includes('❌ 아쉬워요. 정답: <span>' + q2.opts[q2.ans] + '</span>'));
run(3200);
// Esc 넘김, 20 s 넘김
at('인천'); run(5600); assert.equal(key('Escape'), true); assert.equal(cd.quiz, null); assert.equal(cd.qlog.saved['인천'], -1);
at('광주'); run(5600); run(15000); assert.equal(cd.qlog.saved['광주'], -1); assert.equal(cd.quiz, null);
// 배너 뒤 이미 다른 도시로 갔으면 열지 않음
const ul = cd.core.cities.find(x => x.id === '울산'); cd.tick(0, 0); cd.tick(ul.regions[0].x, ul.regions[0].z); cd.tick(0, 0); run(5600); assert.equal(cd.quiz, null, 'left the city');
// 그만 보기, 다시 켜기
at('강원 강릉시'); run(5600);
box.onclick({ target: { closest: () => ({ dataset: { off: '1' } }) } });
assert.equal(cd.quiz, null); assert.ok(JSON.parse(mem.get(STORE_KEY)).quizOff); assert.ok(toasts.at(-1).startsWith('🧠 도시 퀴즈를 껐어요'));
at('전북 전주시'); run(5600); assert.equal(cd.quiz, null, 'off');
const card = cd.quizCard(); assert.equal(card.title, '🧠 도시 퀴즈 (맞힘 1/2)'); assert.ok(card.desc.startsWith('꺼 둠. ') && card.btns.length === 2);
card.btns[0][1](); assert.ok(!JSON.parse(mem.get(STORE_KEY)).quizOff); assert.deepEqual(cd.quizCard().btns.map(([label])=>label),['우리 고장 퀴즈 연습']);
assert.equal(card.btns[1][0],cd.quizCard().btns[0][0]);
assert.equal(typeof card.btns[1][1],'function');
// 마우스: 보기 누르기
at('경남 진주시'); run(5600); const q3 = cd.quiz; box.onclick({ target: { closest: () => ({ dataset: { i: String(q3.ans) } }) } }); assert.equal(qr(), 2);
assert.ok(readFileSync(new URL('public/quests/quests.js', root), 'utf8').includes('if (cd.quizCard) { const v = cd.quizCard(); addCard(v.got, v.title, v.desc, v.btns); }'));

// Sejong previously had no question. A repeated key and a return visit
// must not yield a second reward, even though there are multiple tour stops.
run(3200);
at('세종'); run(5600);
assert.equal(cd.quiz?.kind, 'tour');
const sejong = cd.core.cities.find(c => c.id === '세종');
assert.equal(cd.openQuiz(sejong), null, 'do not replace a pending question');
const correct = 'Digit' + (cd.quiz.ans + 1);
key(correct); key(correct);
assert.equal(qr(), 3);
run(3200);
at('세종'); run(5600);
assert.equal(cd.quiz, null);
assert.equal(JSON.parse(mem.get(STORE_KEY)).quiz['세종'], 1);
assert.equal(cd.openQuiz(sejong), null, 'manual invocation respects the same city reward record');
assert.equal(qr(), 3);

// 4. 영어 화면: 모든 도시의 문제, 보기, 근거, 카드
const dict = JSON.parse(readFileSync(new URL('public/i18n/en.json', root), 'utf8'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict });
vm.runInContext(readFileSync(new URL('public/i18n/i18n.js', root), 'utf8'), ctx);
await win.__i18n.enable();
// Validate every possible correct answer against the full bilingual
// catalogue, independently of the runtime shared-name exclusion list.
{
  const normalize = text => text.normalize('NFKC').toLowerCase().replace(/[^가-힣a-z0-9]/g, '');
  const aliases = name => [normalize(name), normalize(win.__i18n.tr(name))];
  const owners = new Map();
  for (const [id, stops] of stopsByCity) for (const name of stops) {
    for (const alias of aliases(name)) {
      if (!owners.has(alias)) owners.set(alias, new Set());
      owners.get(alias).add(id);
    }
  }
  let total = 0;
  for (const city of CITY_DATA.cities) {
    const stops = stopsByCity.get(city.id);
    const eligible = stops.filter(name => aliases(name).every(alias => owners.get(alias).size === 1));
    assert.ok(eligible.length >= 3, city.id);
    const kinds = qz.kinds(city);
    const answers = new Set();
    for (let i = 0; i < eligible.length; i++) {
      const draws = [(kinds.indexOf('tour') + 0.5) / kinds.length, (i + 0.5) / eligible.length];
      const q = qz.make(city, () => draws.shift() ?? rnd());
      assert.equal(q.kind, 'tour');
      answers.add(q.opts[q.ans]);
      const origins = new Set();
      for (const name of q.opts) {
        assert.doesNotMatch(win.__i18n.tr(name), /[가-힣]/);
        for (const alias of aliases(name)) {
          const ids = owners.get(alias);
          assert.equal(ids.size, 1, name);
          origins.add([...ids][0]);
        }
      }
      assert.equal(origins.size, N_OPT);
    }
    assert.deepEqual(answers, new Set(eligible), city.id);
    total += answers.size;
  }
  console.log('Bilingual tour answers:', total);
}
const left = new Set();
const chk = s => { for (const p of String(s).split(/<[^>]+>/)) if (/[가-힣]/.test(p) && /[가-힣]/.test(win.__i18n.tr(p))) left.add(p.trim()); };
for (const c of CITY_DATA.cities) for (let t = 0; t < 12; t++) { const q = qz.make(c, rnd); if (!q) break; chk(`<span>${c.name}</span> 퀴즈`); chk(q.q); q.opts.forEach(chk); chk('근거: ' + q.src); chk('❌ 아쉬워요. 정답:'); }
chk(card.title); chk(cd.quizCard().desc); chk('꺼 둠. ' + cd.quizCard().desc); chk('1, 2, 3 키로 답, Esc 넘기기'); chk('퀴즈 그만 보기'); toasts.forEach(chk); chk('🧠 퀴즈 다시 켜기');
assert.deepEqual([...left], [], 'Korean left: ' + [...left].slice(0, 10).join(' | '));
assert.equal(win.__i18n.tr('어느 도에 있을까요?'), 'Which province is it in?');
for (const k of ['prov', 'pop', 'food', 'rail', 'tour']) { const c = CITY_DATA.cities.find(x => qz.kinds(x).includes(k)); let q; do q = qz.make(c, rnd); while (q.kind !== k); assert.ok(!/[가-힣]/.test(win.__i18n.tr('근거: ' + q.src)) && win.__i18n.tr('근거: ' + q.src).startsWith('Source: ') && !/Tonggye|Jido|Jeongnyu|Cheoldo|Haengjeong/.test(win.__i18n.tr('근거: ' + q.src)), 'source reads in English, not romanized: ' + q.src); }
console.log(`[PASS] city quiz: ${Object.keys(counts).length} question kinds (province, 2022 metro population rank, food markets, train lines, tour stops) checked against repo data for ${CITY_DATA.cities.length - noQuiz.length} cities, once per city, keys and skip, off and on, English`);
