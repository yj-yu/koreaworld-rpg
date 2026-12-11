// 여정 안내(J 창 '📖 여정 안내' 탭, public/journey/guide-core.js): 지역 놀이마다 설명과 키,
// 숫자가 각 놀이의 데이터,상수와 같음(데이터를 바꾸면 글도 바뀜), 키가 본 게임 키 배치와 같음, 엽서,퀴즈 처리기가 같은 KEYS 를 씀, 번역
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const O = JSON.parse(rd('public/chunks/manifest.json')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const { KEYS, keyIs, quizPick, quizKeyLabel, buildGuide, sectionHtml } = await import('../public/journey/guide-core.js');

// 1. 키: 본 게임 배치와 같음
const kMap = JSON.parse(rd('public/data/streamer-shaders.json')).ui?.kMap || (rd('public/data/streamer-shaders.json').match(/"kMap":(\[[^\]]*\])/) && JSON.parse(rd('public/data/streamer-shaders.json').match(/"kMap":(\[[^\]]*\])/)[1]));
const main = rd('src/main.js'), kHsrc = main.slice(main.indexOf('const kH = [') + 12);
const kH = []; { let d = 0, cur = ''; for (const ch of kHsrc) { if (d === 0 && ch === ']') { kH.push(cur); break; } if ('([{'.includes(ch)) d++; if (')]}'.includes(ch)) d--; if (d === 0 && ch === ',') { kH.push(cur); cur = ''; } else cur += ch; } }
const handler = code => kH[kMap.indexOf(code)] || '';
assert.ok(kMap.length > 15 && kH.length >= kMap.length - 2, `kMap ${kMap.length}, kH ${kH.length}`);
assert.match(handler(KEYS.journal.code), /quests\.toggle\(\)/, 'J opens the journey window');
assert.match(handler(KEYS.bus.code), /traffic\.toggleBusRide\(\)/, 'B boards the bus');
assert.match(handler(KEYS.map.code), /map\.toggleBig\(/, 'M opens the big map');
assert.ok(main.includes(`e.code === '${KEYS.search.code}'`) && main.includes(`e.key === '${KEYS.search.label}'`) && /Slash'\)[^\n]*openSearch\(\)/.test(main), '/ opens search');
assert.ok(rd('public/ui/menu.js').includes(`e.code === '${KEYS.photo.code}'`), 'F2 photo mode');
// 처리기가 같은 KEYS 를 씀
const cdSrc = rd('public/journey/city-discovery.js');
// 엽서 처리기는 tests/postcard.mjs 가 'KeyP' 글자로 찾으므로 글자 그대로 두고, 그 조건이 KEYS.postcard 와 같은지 확인
assert.ok(cdSrc.includes("if (e.code !== 'KeyP' || !e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;") && KEYS.postcard.code === 'KeyP' && KEYS.postcard.shift === true && KEYS.postcard.label === 'Shift+P', 'postcard handler matches KEYS');
assert.ok(cdSrc.includes('e.code === GUIDE_KEYS.quizSkip.code ? -1 : quizPick(e.code, QUIZ_N)') && !cdSrc.includes('Digit[1-3]'), 'quiz handler uses KEYS and N_OPT');
assert.ok(keyIs(KEYS.postcard, { code: 'KeyP', shiftKey: true }) && !keyIs(KEYS.postcard, { code: 'KeyP' }) && !keyIs(KEYS.postcard, { code: 'KeyP', shiftKey: true, ctrlKey: true }));
assert.ok(keyIs(KEYS.quizSkip, { code: 'Escape' }) && !keyIs(KEYS.quizSkip, { code: 'Escape', shiftKey: true }));
assert.deepEqual([quizPick('Digit1', 3), quizPick('Digit3', 3), quizPick('Digit4', 3), quizPick('KeyA', 3), quizPick('Numpad1', 3)], [0, 2, null, null, null]);
assert.equal(quizKeyLabel(3), '1~3');

// 2. 게임에서: 놀이마다 카드, 숫자는 데이터에서
globalThis.document = { createElement: () => ({ classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, setAttribute() {}, getAttribute: () => null, style: {}, dataset: {}, innerHTML: '', addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] }), getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setTimeout = () => 0; globalThis.clearTimeout = () => {}; globalThis.setInterval = () => ({ unref() {} });
const G = { st: { mode: 'walk', pos: { x: 0, z: 0 } }, env: {}, map: { dest: null } };
Object.defineProperty(G, 'traffic', { get: () => ({ riding: null }) });
const { createCityDiscovery, REWARD } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast() {}, toXZ, G });
const g = cd.guide(), f = cd.guideFacts(), ids = g.map(s => s.id);
for (const id of ['stamps', 'markets', 'radio', 'quiz', 'tours', 'week', 'save']) assert.ok(ids.includes(id), 'section ' + id);
assert.ok(g.length >= 14 && g.every(s => s.title && s.lines.length && s.desc.startsWith('<span>')), 'every section has a title and lines');
assert.equal(new Set(ids).size, ids.length);
// 숫자 = 데이터
const J = async m => import(`../public/journey/${m}.js`);
const [{ CITY_DATA }, { MARKET_DATA }, { FEST_DATA }, { LEGEND_DATA }, { RAIL_DATA }, { METRO_DATA }, { NIGHT_MARKETS }, { SOUVENIRS }, { SUN_SPOTS }, { POOL, WEEK_REWARD }, rc, { N_OPT }, tp, tc, { VIEW_DATA }] = await Promise.all(['city-data', 'market-data', 'festival-data', 'legend-data', 'rail-data', 'metro-data', 'night-market', 'souvenir', 'sun-core', 'challenge-core', 'radio-core', 'quiz-core', 'transit-pass', 'tour-core', 'view-data'].map(J));
const exp = {
  cities: CITY_DATA.cities.length, spots: CITY_DATA.cities.reduce((t, c) => t + c.spots.length, 0), markets: MARKET_DATA.markets.length, marketHours: MARKET_DATA.hours, fests: FEST_DATA.fests.length,
  legends: LEGEND_DATA.pins.length, railLines: RAIL_DATA.lines.length, railStations: RAIL_DATA.stations.length, metroLines: METRO_DATA.lines.length, night: NIGHT_MARKETS.length, souvenirs: SOUVENIRS.length,
  sun: SUN_SPOTS.length, weekPool: POOL.length, weekPick: 3, radioCities: rc.METROS.length, radioDelay: rc.DELAY / 1000, radioCool: rc.COOLDOWN / 6e4, quizOpts: N_OPT, passCities: tp.PASS_CITIES.length, passGoal: tp.GOAL,
  tourStops: [tc.MIN_STOPS, tc.MAX_STOPS], tourR: tc.REACH_M,
};
for (const [k, v] of Object.entries(exp)) assert.deepEqual(f[k], v, 'fact ' + k);
assert.ok(f.views >= VIEW_DATA.views.length && f.tours > 0 && f.tours <= CITY_DATA.cities.length && f.metroStations >= METRO_DATA.lines.length && f.photo > 0 && f.food > 0);
assert.equal(f.reward, REWARD); assert.equal(f.weekReward, WEEK_REWARD);
const text = id => g.find(s => s.id === id).desc;
assert.ok(text('stamps').includes(`도시 ${exp.cities}곳`) && text('stamps').includes(`명소 ${exp.spots}곳`) && text('stamps').includes(`+${REWARD.arrive[0]} XP`));
assert.ok(text('markets').includes(`오일장 ${exp.markets}곳`) && text('markets').includes(`${exp.marketHours[0]}시~${exp.marketHours[1]}시`) && text('markets').includes(`야시장 ${exp.night}곳`) && text('markets').includes(`축제 ${exp.fests}개`));
assert.ok(text('radio').includes(`광역시 ${exp.radioCities}곳`) && text('radio').includes(`${exp.radioDelay}초 뒤`) && text('radio').includes(`${exp.radioCool}분에 한 번`));
assert.ok(text('quiz').includes(`보기 ${N_OPT}개짜리`) && text('quiz').includes(`<kbd>1~${N_OPT}</kbd>`) && text('quiz').includes('<kbd>Esc</kbd>'));
assert.ok(text('tours').includes(`시티 투어: 도시 ${f.tours}곳`) && text('tours').includes(`정류장 ${tc.MIN_STOPS}~${tc.MAX_STOPS}개짜리`) && text('tours').includes('<kbd>M</kbd>'));
assert.ok(text('week').includes(`과제 ${POOL.length}가지 중 3개`) && text('week').includes(`+${WEEK_REWARD.all[0]} XP`));
assert.ok(text('save').includes('서버로 보내지 않아요'));
assert.ok(text('photo').includes('<kbd>F2</kbd>') && text('photo').includes('<kbd>Shift+P</kbd>') && text('pass').includes('<kbd>B</kbd>') && text('stamps').includes('<kbd>/</kbd>') && text('stamps').includes('<kbd>J</kbd>'));
// 같은 함수가 다른 숫자를 받으면 글도 바뀜(직접 적은 숫자 없음)
const g2 = buildGuide({ ...f, markets: 977, radioDelay: 9.25, quizOpts: 4, weekPool: 31 });
const t2 = id => sectionHtml(g2.find(s => s.id === id));
assert.ok(t2('markets').includes('오일장 977곳') && t2('radio').includes('9.25초') && t2('quiz').includes('<kbd>1~4</kbd>') && t2('week').includes('31가지'));
const gsrc = rd('public/journey/guide-core.js');
for (const n of [exp.cities, exp.spots, exp.markets, exp.legends, exp.railStations]) assert.ok(!new RegExp(`[^0-9.]${n}(곳|개)`).test(gsrc), 'no hard-coded count ' + n);
// 줄 모양: 한 문장씩 <span>, 키는 <kbd> 뒤 <span>
for (const s of g) assert.ok(s.desc.split('<br>').every(l => /^<span>[^<]+<\/span>$/.test(l) || /^(<kbd>[^<]+<\/kbd> <span>[^<]+<\/span> ?)+$/.test(l)), 'line shape ' + s.id);

// 3. J 창 탭
const q = rd('public/quests/quests.js');
assert.ok(q.includes("const GTAB = 'guide', guideTab = cityTab && mkEl('button', { type: 'button', textContent: '📖 여정 안내' }, cityTab.parentNode);") && q.includes('for (const g of cd.guide?.() || []) addCard(0, g.title, g.desc, []);'));
assert.ok(/#quest-modal \.qcard kbd \{[^}]*background: #ffd36b; color: #0b0f16; font: 800 12px/.test(rd('public/quests/quests.css')));

// 4. 영어: 모든 문장(숫자 칸은 {n})
const dict = JSON.parse(rd('public/i18n/en.json'));
const body = gsrc.slice(gsrc.indexOf('export function buildGuide'), gsrc.indexOf('const esc = ')).split('\n').filter(l => !l.trim().startsWith('//')).join('\n');
const lit = [...body.matchAll(/`([^`]*[가-힣][^`]*)`|'([^'\n]*[가-힣][^'\n]*)'/g)].map(m => (m[1] ?? m[2])).filter(s => !s.startsWith('여정 안내'));
let i = 0; const tpl = s => { i = 0; return s.replace(/\$\{[^}]*\}/g, () => `{${i++}}`); };
const miss = lit.map(tpl).filter(k => !dict[k] || /[가-힣]/.test(dict[k]));
assert.deepEqual(miss, [], 'English for every guide sentence');
assert.ok(dict['📖 여정 안내']);

console.log(`[PASS] journey guide: ${g.length} sections (${ids.join(', ')}) built from live data (${exp.cities} cities, ${exp.spots} spots, ${exp.markets} markets, ${exp.radioCities} radio cities, ${N_OPT}-option quiz, ${f.tours} tours, ${POOL.length}-task weekly pool), keys J B M / F2 Shift+P 1~${N_OPT} Esc match the game's key map and the handlers, English for every sentence`);
