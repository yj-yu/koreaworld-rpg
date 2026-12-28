// 수집 지도 이름 글자(shots-1212-n: 인천,경기 이름이 'IncheonGyeonggi' 로 붙고 광역시 이름이 없음):
// 17 시도 모두 이름, 글자 상자(영어로 바뀐 뒤 폭 기준)끼리 겹치지 않음, 지도 안, 큰 시도는 자기 칸 위, 작은 시도는 점과 (떨어지면) 지시선,
// 상자 폭이 실제 영어 굵은 글자 폭(Helvetica-Bold 글자 폭표)보다 넓음, 영어 이름은 번역기 결과와 같음
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = process.cwd();
const rd = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const { MAP_DATA } = await import('../public/journey/map-data.js');
const { placeLabels, mapSvg, mapPaths, labelSize, PROV_EN, MIN_LABEL, LABEL_GAP, LABEL_SMALL, LABEL_BIG } = await import('../public/journey/progress-map-core.js');
const { nx, ny } = MAP_DATA.grid;
const v = (x, y) => { const i = Math.floor(x), j = Math.floor(y); return i < 0 || j < 0 || i >= nx || j >= ny || MAP_DATA.rows[j][i] === '.' ? -1 : MAP_DATA.rows[j].charCodeAt(i) - 97; };
// Equal-depth cells on opposite islands tie on distance to the centre.
// Resolve in row-major order even if the flood reached the other cell first.
{
  const islands = { grid: { nx: 7, ny: 3 }, rows: Array(3).fill('aaa.aaa'), provs: ['A'] };
  const [label] = placeLabels(islands);
  assert.deepEqual([label.ax, label.ay], [1.5, 1.5]);
  const pair = { grid: { nx: 2, ny: 1 }, rows: ['ab'], provs: ['A', 'B'] };
  const paths = mapPaths(pair);
  assert.equal(paths.border, 'M1 0v1');
  assert.equal(paths.coast, 'M0 0v1M0 0h1M1 0h1M2 0v1M0 1h1M1 1h1');
  assert.deepEqual(paths.edge, ['M0 0v1M0 0h1M1 0v1M0 1h1', 'M1 0v1M1 0h1M2 0v1M1 1h1']);
}

const L = placeLabels(MAP_DATA);
assert.equal(L.length, 17); assert.ok(L.every(Boolean));
assert.deepEqual(L.map(l => l.name), MAP_DATA.provs);
assert.ok(L.every(l => !l.forced), 'every label found a free spot: ' + L.filter(l => l.forced).map(l => l.name));
for (const m of ['부산', '대구', '울산', '광주', '대전', '인천', '서울', '세종']) assert.ok(L.find(l => l.name === m), 'labelled ' + m);
// 겹침 없음(간격 포함), 지도 안
const ov = (a, b, g) => a.x0 < b.x1 + g && b.x0 < a.x1 + g && a.y0 < b.y1 + g && b.y0 < a.y1 + g;
for (let a = 0; a < L.length; a++) for (let b = a + 1; b < L.length; b++) assert.ok(!ov(L[a].box, L[b].box, LABEL_GAP - 1e-9), `${L[a].name} / ${L[b].name} overlap`);
assert.ok(L.every(l => l.box.x0 >= 0 && l.box.y0 >= 0 && l.box.x1 <= nx && l.box.y1 <= ny));
const ic = L.find(l => l.name === '인천').box, gg = L.find(l => l.name === '경기').box;
assert.ok(ic.x1 + LABEL_GAP <= gg.x0 || gg.x1 + LABEL_GAP <= ic.x0 || ic.y1 + LABEL_GAP <= gg.y0 || gg.y1 + LABEL_GAP <= ic.y0, 'Incheon and Gyeonggi apart (shots-1212-n)');
// 큰 시도: 글자 가운데가 자기 칸, 기준점도 자기 칸 / 작은 시도: 점(기준점, 자기 칸), 다른 글자가 점을 가리지 않음, 멀면 지시선
for (const l of L) {
  assert.equal(v(l.ax, l.ay), l.k, 'anchor on own province ' + l.name);
  assert.equal(l.small, MAP_DATA.label[l.k][2] < MIN_LABEL);
  assert.equal(l.fs, l.small ? LABEL_SMALL : LABEL_BIG);
  if (!l.small) assert.equal(v(l.x, l.y), l.k, 'big label centred on own province ' + l.name);
  else {
    const dot = { x0: l.ax - 0.6, x1: l.ax + 0.6, y0: l.ay - 0.6, y1: l.ay + 0.6 };
    for (const o of L) assert.ok(!ov(o.box, dot, 0), `${o.name} covers the ${l.name} dot`);
    assert.equal(l.leader, Math.hypot(l.x - l.ax, l.y - l.ay) > 2.2);
    assert.ok(Math.hypot(l.x - l.ax, l.y - l.ay) <= 8, 'small label near its dot ' + l.name);
  }
}
// 경기 기준점은 서울 고리 안쪽 깊은 곳(옛 자리는 서울 바로 옆 35,18)
const g = L.find(l => l.name === '경기'), s = L.find(l => l.name === '서울');
assert.ok(Math.hypot(g.ax - s.ax, g.ay - s.ay) > 5, 'Gyeonggi anchor away from Seoul');
// 상자 폭: Helvetica-Bold 글자 폭(1/1000 em)으로 잰 영어 이름 + 여백 0.2 가 상자 안
const HB = { G: 778, y: 556, e: 556, o: 611, n: 611, g: 611, i: 278, b: 611, u: 611, k: 556, I: 722, c: 556, h: 611, a: 556, w: 778, S: 667, D: 722, j: 278, C: 722, J: 556, U: 722, B: 722, s: 556, l: 278, m: 889, d: 611, r: 389, t: 333, N: 722 };
for (const l of L) {
  const en = PROV_EN[l.name], wEn = [...en].reduce((t, ch) => t + (HB[ch] ?? 722), 0) / 1000 * l.fs, wKo = [...l.name].length * l.fs;
  assert.ok(Math.max(wEn, wKo) + 0.2 <= l.w, `${en} ${wEn.toFixed(2)} fits ${l.w.toFixed(2)}`);
  assert.deepEqual(labelSize(l.name, l.fs), { w: l.w, h: l.h });
}
// SVG: 글자 17개, 점과 지시선은 작은 시도 수만큼, 기존 칠하기 그대로
const svg = mapSvg(MAP_DATA, {}, -1, mapPaths(MAP_DATA));
const texts = [...svg.matchAll(/<text [^>]*>([^<]+)<\/text>/g)].map(m => m[1]);
assert.deepEqual(texts.slice().sort(), MAP_DATA.provs.slice().sort());
assert.equal((svg.match(/<circle /g) || []).length, L.filter(l => l.small).length);
assert.equal((svg.match(/stroke-width="0.25" pointer-events="none"\/>/g) || []).length - L.filter(l => l.small).length, L.filter(l => l.leader).length, 'one leader per far small label');
assert.equal((svg.match(/data-prov="/g) || []).length, 17);
for (const l of L) {
  const m = svg.match(new RegExp(`<text x="([\\d.]+)" y="([\\d.]+)" text-anchor="middle" font-size="${l.fs}"[^>]*>${l.name}</text>`));
  assert.ok(m && Math.abs(+m[1] - l.x) < 0.01, 'text at its placed x ' + l.name);
}
assert.ok(placeLabels(MAP_DATA) === L, 'placement computed once');
// 영어 이름: 번역기가 실제로 내는 이름과 같음(폭 어림의 근거)
const dict = JSON.parse(rd('public/i18n/en.json'));
const win = { __i18nStrict: false, __i18nDict: Promise.resolve({ ok: true, json: async () => dict }) };
const ctx = vm.createContext({ window: win, document: { documentElement: { lang: 'en', nodeType: 0 }, baseURI: 'http://x/' }, MutationObserver: class { observe() {} disconnect() {} takeRecords() { return []; } }, URL, fetch: () => win.__i18nDict, console, setTimeout, clearTimeout, Promise });
vm.runInContext(rd('public/i18n/i18n.js'), ctx);
await win.__i18n.enable();
for (const p of MAP_DATA.provs) assert.equal(win.__i18n.tr(p), PROV_EN[p], 'English name ' + p);
assert.ok(!/[\u00b7\u2013\u2014]/.test(rd('public/journey/progress-map-core.js')));

console.log(`[PASS] map labels: all 17 provinces labelled (${L.filter(l => l.small).length} small with dot, ${L.filter(l => l.leader).length} with leader), no label boxes overlap (English widths, Helvetica-Bold checked), inside the map, big labels on their province, no label covers a dot, Incheon and Gyeonggi apart, Gyeonggi anchor inside its ring, English names = translator`);
