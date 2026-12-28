// 여정 수집 지도(J 창 🗺️ 수집 지도 탭): korea-atlas regions 에서 구운 시도 칸 지도(public/journey/map-data.js)를
// 시도마다 모은 것(도시 도장, 명소, 사진 명소, 맛보기)으로 칠하고, 시도를 고르면 그곳 목록.
// 굽기 --check, 지도 모양(시군구 중심 칸, 바다, 서울), 칠하기 단계, 경로 넓이, 게임에서 세기와 목록, quests.js 탭, 영어 한 문장
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { execFileSync } from 'node:child_process';

const ROOT = process.cwd();
const rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const { MAP_DATA } = await import('../public/journey/map-data.js');
const { level, mapPaths, mapSvg, collect, provOf, LEVEL_FILL, SEL_STROKE, CATS } = await import('../public/journey/progress-map-core.js');

// 1. 굽기 결과가 데이터와 같음
assert.match(execFileSync(process.execPath, ['scripts/bake-progress-map.mjs', '--check'], { cwd: ROOT, encoding: 'utf8' }), /map-data\.js OK \(17 provinces\)/);

// 2. 지도 모양
const atlas = JSON.parse(rd('public/data/korea-atlas.json'));
const { lon0, lat0, dlon, dlat, nx, ny } = MAP_DATA.grid;
const cellOf = (la, lo) => { const i = Math.floor((lo - lon0) / dlon), j = Math.floor((lat0 - la) / dlat); return i < 0 || j < 0 || i >= nx || j >= ny ? null : MAP_DATA.rows[j][i]; };
const provAt = (la, lo) => { const c = cellOf(la, lo); return c == null || c === '.' ? null : MAP_DATA.provs[c.charCodeAt(0) - 97]; };
assert.equal(MAP_DATA.rows.length, ny); assert.ok(MAP_DATA.rows.every(r => r.length === nx && /^[.a-q]+$/.test(r)));
assert.deepEqual(MAP_DATA.provs.slice().sort(), ['서울', ...new Set(atlas.regions.map(r => r[0]))].sort());
let own = 0;
for (const [sd, , la, lo] of atlas.regions) if (provAt(la, lo) === sd) own++;
assert.ok(own / atlas.regions.length >= 0.9, `region centres in their own province: ${own}/${atlas.regions.length}`);
assert.equal(provAt(37.5665, 126.978), '서울');
assert.equal(provAt(33.38, 126.55), '제주');
assert.equal(provAt(37.49, 130.86), '경북', 'Ulleungdo');
assert.equal(provAt(35.18, 129.07), '부산');
assert.equal(provAt(36.0, 125.0), null, 'Yellow Sea'); assert.equal(provAt(37.0, 130.3), null, 'East Sea'); assert.equal(provAt(34.0, 127.6), null, 'south of the coast');
assert.ok(MAP_DATA.label.every(([i, j, n], k) => n > 0 && MAP_DATA.rows[j][i] === String.fromCharCode(97 + k)), 'labels sit on their own province');

// 3. 단계와 경로
assert.deepEqual([level(0, 0), level(0, 5), level(1, 9), level(4, 9), level(7, 9), level(8, 9), level(9, 9)], [-1, 0, 1, 2, 3, 3, 4]);
const P = mapPaths(MAP_DATA);
const area = d => [...d.matchAll(/h(\d+)v1/g)].reduce((s, m) => s + +m[1], 0);
MAP_DATA.provs.forEach((p, k) => assert.equal(area(P.fill[k]), MAP_DATA.label[k][2], 'path area = cells ' + p));
assert.ok(P.border.length > 1000 && P.coast.length > 1000);
assert.equal(provOf('강원 강릉시'), '강원'); assert.equal(provOf('부산'), '부산');
const c0 = collect(['강원', '부산'], { cities: [{ id: '강원 강릉시', name: '강릉', spots: [{ id: '강원 강릉시/경포대', name: '경포대' }] }], saved: { cities: { '강원 강릉시': 1 }, spots: {} },
  scenic: [{ id: '강원 강릉시/경포대', city: '강원 강릉시', name: '경포대' }], albumHas: id => id === 's:강원 강릉시/경포대', taste: [{ id: '부산/x', city: '부산', dish: '밀면' }], tasteSaved: {} });
assert.deepEqual([c0['강원'].got, c0['강원'].n, c0['부산'].got, c0['부산'].n], [2, 3, 0, 1]);
assert.deepEqual(c0['강원'].spots, [{ name: '경포대', got: false }]);

// 4. 게임
globalThis.document = { createElement: () => ({ classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, setAttribute() {}, getAttribute: () => null, style: {}, dataset: {}, innerHTML: '', addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], appendChild() {} }), getElementById: () => null, head: { appendChild() {} }, body: { appendChild() {}, classList: { toggle() {}, contains: () => false } }, documentElement: { style: { setProperty() {} } } };
const mem = new Map(); globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
globalThis.setInterval = () => ({ unref() {} }); globalThis.setTimeout = () => 0;
const O = JSON.parse(rd('public/chunks/manifest.json')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const G = { st: { mode: 'walk', pos: { x: 0, z: 0 } }, env: {}, map: { dest: null } };
Object.defineProperty(G, 'traffic', { get: () => ({ riding: null }) });
const { createCityDiscovery } = await import('../public/journey/city-discovery.js');
const cd = createCityDiscovery({ toast() {}, toXZ, G });
const core = cd.core, K = p => MAP_DATA.provs.indexOf(p);
const fillOf = (svg, k) => svg.match(new RegExp(`data-prov="${k}" d="[^"]*" fill="([^"]+)"`))[1];
let v = cd.mapView();
const total = core.cities.length + core.cities.reduce((s, c) => s + c.spots.length, 0) + cd.scenic.length + cd.tasting.spots.length;
assert.equal(v.title, `🗺️ 수집 지도 (0/${total})`);
assert.equal(v.provs.reduce((s, p) => s + p.n, 0), total, 'every stamp, spot, photo sight and tasting belongs to a province');
assert.ok(v.provs.every(p => (p.name === '서울' ? p.n === 0 && p.level === -1 : p.n > 0 && p.level === 0)), 'start: all provinces empty, Seoul has nothing here');
assert.equal(v.detail, null); assert.ok(!v.desc.includes(SEL_STROKE));
assert.equal(fillOf(v.desc, K('강원')), LEVEL_FILL[0]);
assert.ok(/role="img" aria-label="수집 지도: 0개 시도에서 모음 \(0\/\d+\)"/.test(v.desc));
// 강원: 강릉 도장과 명소 하나, 사진 명소 하나 / 부산: 맛보기 하나
const gn = core.cities.find(c => c.id === '강원 강릉시'), gw = v.stats['강원'];
core.saved.cities[gn.id] = 1; core.saved.spots[gn.spots[0].id] = 1;
const sc = cd.scenic.find(s => provOf(s.city) === '강원'); cd.album.add('s:' + sc.id, sc.name, '🖼️', 1);
const ts = cd.tasting.spots.find(s => s.city === '부산'); cd.tasting.taste(ts, 1);
v = cd.mapView(K('강원'));
const s2 = v.stats['강원'];
assert.equal(s2.got, 3); assert.equal(s2.n, gw.n);
assert.equal(v.stats['부산'].got, 1);
assert.equal(v.title, `🗺️ 수집 지도 (4/${total})`);
assert.equal(fillOf(v.desc, K('강원')), LEVEL_FILL[level(3, gw.n)]);
assert.equal(fillOf(v.desc, K('경기')), LEVEL_FILL[0]);
assert.ok(v.desc.includes(`stroke="${SEL_STROKE}"`), 'selected province outlined');
assert.equal(v.detail.title, `🗺️ 강원 수집 (3/${gw.n})`);
assert.ok(v.detail.desc.includes('✅ <span>강릉</span>') && v.detail.desc.includes(`✅ <span>${gn.spots[0].name}</span>`) && v.detail.desc.includes(`✅ <span>${sc.name}</span>`));
assert.ok(v.detail.desc.includes(`🏅 <span>도시 도장</span> 1/${gw.stamps.length}`));
assert.ok(cd.mapView(K('부산')).detail.desc.includes(`😋 <span>맛보기</span> 1/`) && cd.mapView(K('부산')).detail.desc.includes(`✅ <span>${ts.dish}</span>`));
assert.match(cd.mapView(K('서울')).detail.desc, /퀘스트 도감/);
assert.equal(v.provs.find(p => p.name === '강원').label, `🗺️ 강원 3/${gw.n}`);
// 모든 시도를 다 모으면 🏆 와 가장 밝은 색
for (const c of core.cities) if (provOf(c.id) === '제주') { core.saved.cities[c.id] = 1; for (const s of c.spots) core.saved.spots[s.id] = 1; }
for (const s of cd.scenic) if (provOf(s.city) === '제주') cd.album.add('s:' + s.id, s.name, '🖼️', 1);
assert.ok(!cd.mapView(K('제주')).detail.got, 'Jeju now has regional tastings to complete');
for (const s of cd.tasting.spots) if (provOf(s.city) === '제주') cd.tasting.taste(s, 1);
v = cd.mapView(K('제주'));
assert.ok(v.detail.got && v.detail.title.startsWith('🏆 제주 수집') && fillOf(v.desc, K('제주')) === LEVEL_FILL[4]);

// Compare the visible tab to the full snapshot for every selection.
for (let k = -1; k < MAP_DATA.provs.length; k++) {
  const full = cd.mapView(k);
  const tab = cd.mapView(k, { stats: false });
  assert.deepEqual(tab, { ...full, stats: undefined });
  assert.equal(full.stats['강원'].spots.length, gw.spots.length);
}
const preview = collect(['강원', '부산'], {
  cities: [{ id: '강원 강릉시', name: '강릉', spots: [{ id: 'sea', name: '경포대' }] }],
  saved: { spots: { sea: 1 } },
}, '부산');
assert.deepEqual(preview['강원'], { n: 2, got: 1 });
assert.deepEqual(preview['부산'].spots, []);

// 5. quests.js 탭
const q = rd('public/quests/quests.js');
assert.ok(q.includes("const MTAB = 'map'") && q.includes("textContent: '🗺️ 수집 지도'") && q.includes('tabBtns.push(mapTab)'));
assert.ok(q.includes('cd.mapView(mapSel, { stats: false })') && q.includes(".jmap [data-prov]") && q.includes('mapSel = mapSel === k ? -1 : k'), 'map and buttons pick a province, same pick closes it');
assert.ok(q.indexOf("tab === MTAB") > q.indexOf("tab === GTAB"));
assert.ok(!/<img|url\(|https?:/.test(rd('public/journey/progress-map-core.js')), 'no external images');
assert.ok(CATS.map(c => c.key).join() === 'stamps,spots,photos,tastes');

// 6. 영어: 시도마다 고른 화면의 모든 조각이 en.json 한 문장 틀(이름은 이름만, 한글 없이)
const dict = JSON.parse(rd('public/i18n/en.json'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict, console, setTimeout, clearTimeout, Promise });
vm.runInContext(rd('public/i18n/i18n.js'), ctx);
await win.__i18n.enable();
const HAN = /[가-힣]/, esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const tpl = Object.keys(dict).filter(k => HAN.test(k) || /\{\d+\}/.test(k)).map(k => ({ k, ko: new RegExp('^' + k.split(/\{\d+\}/).map(esc).join('(.+?)') + '$'), en: new RegExp('^' + dict[k].split(/\{\d+\}/).map(esc).join('(.+?)') + '$') }));
const names = new Set([...MAP_DATA.provs, ...core.cities.flatMap(c => [c.name, ...c.spots.map(s => s.name)]), ...cd.scenic.map(s => s.name), ...cd.tasting.spots.map(s => s.dish)]);
const bad = new Set(); let pieces = 0;
for (let k = -1; k < MAP_DATA.provs.length; k++) {
  const w = cd.mapView(k), aria = [...w.desc.matchAll(/aria-label="([^"]+)"/g)].map(m => m[1]);
  const all = [w.title, ...w.provs.map(p => p.label), ...aria, ...[w.desc, w.detail?.title || '', w.detail?.desc || ''].flatMap(h => h.split(/<[^>]+>/))];
  for (const p of all.map(s => s.trim()).filter(s => HAN.test(s))) {
    pieces++;
    const out = win.__i18n.tr(p);
    if (names.has(p) || names.has(p.replace(/^[✅⬜]\s*/, ''))) { if (HAN.test(out)) bad.add(`name ${p} -> ${out}`); continue; }
    const hit = dict[p] != null ? { en: new RegExp('^' + esc(dict[p]) + '$') } : tpl.filter(h => h.ko.test(p)).sort((a, b) => b.k.length - a.k.length)[0];
    if (!hit) bad.add('no entry: ' + p); else if (HAN.test(out) || !hit.en.test(out)) bad.add(`${p} -> ${out}`);
  }
}
assert.deepEqual([...bad].slice(0, 10), [], 'whole English sentences, names romanized');
assert.equal(win.__i18n.tr('🗺️ 경기 3/40'), '🗺️ Gyeonggi 3/40');
assert.ok(!/[\u00b7\u2013\u2014]/.test(rd('public/journey/progress-map-core.js') + rd('scripts/bake-progress-map.mjs')));

console.log(`[PASS] collection map: ${MAP_DATA.provs.length} provinces on a ${nx}x${ny} grid baked from korea-atlas regions (bake --check, ${own}/${atlas.regions.length} region centres in their own province, Seoul, Jeju, Ulleungdo, seas), path area = cells, ${total} items (stamps, spots, photo sights, tastings) all counted to a province, shading levels and selected outline, province lists with ticks, quests.js tab and picking, English for ${pieces} pieces`);
