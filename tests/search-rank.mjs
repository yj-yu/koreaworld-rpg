// 30차 검색 순위: 흔한 낱말(hospital, 약국, 편의점 ...)은 뜻으로, 가까운 곳 먼저. 북한 항목은 북한 지명을 넣을 때만 위로.
// 근처 가게(폰 배달, 버스 앱과 같은 상가 자료)도 찾힌다. node tests/search-rank.mjs
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { registerHooks } from 'node:module';

registerHooks({ load(url, ctx, next) { return url.endsWith('.css') ? { format: 'module', source: '', shortCircuit: true } : next(url, ctx); } });
const { rankSearchMatch, createSearchManager, matchKorean } = await import('../src/search/index.js');
const N = await import('../public/app-ext/search-near.js');
const pub = p => new URL('../public/' + p, import.meta.url);
const manifest = JSON.parse(readFileSync(pub('chunks/manifest.json'), 'utf8'));
const { lat, lon, kx, kz } = manifest.origin;
const xz = (a, o) => [(o - lon) * kx, -(a - lat) * kz];

// 1) 낱말 뜻과 휴전선 판정
{
  for (const [q, id] of [['hospital', 'hospital'], ['Hospital', 'hospital'], ['병원', 'hospital'], ['pharmacy', 'pharmacy'], ['약국', 'pharmacy'], ['convenience store', 'convenience'],
    ['편의점', 'convenience'], ['cafe', 'cafe'], ['카페', 'cafe'], ['bank', 'bank'], ['은행', 'bank'], ['school', 'school'], ['학교', 'school'], ['park', 'park'], ['공원', 'park'],
    ['station', 'station'], ['역', 'station'], ['Starbucks', 'starbucks'], ['pharmacy near me', 'pharmacy'], ['근처 약국', 'pharmacy'], ['nearest hospital', 'hospital']])
    assert.equal(N.queryCategory(q)?.id, id, q);
  for (const q of ['Pyongyang', 'Seoul National University Hospital', '보라매병원', '서울역', 'Gangnam']) assert.equal(N.queryCategory(q), null, q);
  for (const [a, o, north, name] of [[39.02, 125.75, true, 'Pyongyang'], [37.97, 126.55, true, 'Kaesong'], [38.65, 128.15, true, 'Kumgangsan'], [37.5665, 126.978, false, 'Seoul'],
    [37.86, 126.78, false, 'Munsan'], [38.15, 127.31, false, 'Cheorwon'], [38.38, 128.47, false, 'Goseong'], [37.96, 124.68, false, 'Baengnyeong'], [35.1, 129.0, false, 'Busan']])
    assert.equal(N.isNorthKorea(a, o), north, name);
  assert.ok(N.namesNorth('Pyongyang hospital') && N.namesNorth('평양') && !N.namesNorth('hospital'));
  // 역 이름 속 '병원'은 병원이 아니고, 동물병원은 hospital이 아니다
  const H = N.queryCategory('hospital');
  assert.equal(N.categoryMatch(H, ['보라매병원역', '', 's', 0, 0]), false);
  assert.equal(N.categoryMatch(H, ['행복동물병원', '', 'b', 0, 0]), false);
  assert.equal(N.categoryMatch(H, ['서울특별시 보라매병원', '', 'h', 0, 0]), true);
  // 이름 일치 단계는 그대로 (rankSearchMatch), 북한 행은 글자 포함만 맞으면 뒤로
  const pyong = Object.assign(['평양산원', '평양', 'l', 0, 0], {});
  const base = rankSearchMatch(pyong, 'hospital', 200, 'Pyongyang Maternity Hospital');
  assert.ok(base >= 2e6 && base < 3e6);
  assert.ok(N.nearScore(pyong, base, 200, { cat: H, north: true, northQuery: false }) > 5e6);
  assert.ok(N.nearScore(pyong, rankSearchMatch(pyong, 'Pyongyang', 200, 'Pyongyang Maternity Hospital'), 200, { cat: null, north: true, northQuery: true }) < 2e6);
  console.log('[PASS] category words, DMZ line, station and vet exclusions, north penalty');
}

// 2) 검색 본체: 실제 상가, 병원 자료로 봉천동과 둔촌동에서
{
  const byId = new Map();
  const el = (tag, id = '') => { const e = { tagName: tag.toUpperCase(), id, className: '', dataset: {}, textContent: '', value: '', href: '', style: {}, children: [], append() {}, setAttribute(k, v) { this[k] = v; }, _h: '', get innerHTML() { return this._h; }, set innerHTML(v) { this._h = v; }, focus() {}, select() {}, closest() { return null; } }; if (id) byId.set(id, e); return e; };
  const rt = el('div', 'sw-srch'); rt.dataset = { k: 'sw_rank_recent', oob: 'oob', nom: 'https://example.invalid/?q=', f: '' };
  for (const id of ['sw-inp', 'sw-list', 'sw-cur', 'sw-nv', 'sw-kk', 'where']) el('div', id);
  const t0 = el('button', 'sw-t0'); t0.dataset.t = 'a';
  const store = {}; globalThis.localStorage = { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); } };
  let fetched = 0;
  globalThis.fetch = async u => {
    const p = String(u).replace(/^.*?(?=data\/|chunks\/)/, '');
    if (!/^(data|chunks)\//.test(p) || !existsSync(pub(p))) return { json: async () => [] };
    fetched++;
    return { json: async () => JSON.parse(readFileSync(pub(p), 'utf8')) };
  };
  globalThis.document = { body: el('body'), documentElement: { lang: 'en' }, createElement: el, getElementById: id => byId.get(id) || null, exitPointerLock() {}, execCommand() { return true; } };
  const P = (n, s, c, a, o, en) => { const [x, z] = xz(a, o); return { n, s, c, x, z, en }; };
  const st = { pos: { x: 0, z: 0 } };
  const map = { pool: [
    P('평양산원', '평양', 'l', 39.0304, 125.7546, 'Pyongyang Maternity Hospital'),
    P('류경안과종합병원', '평양', 'l', 39.0372, 125.7336, 'Ryugyong General Ophthalmic Hospital'),
    P('평양종합병원', '평양', 'l', 39.0188, 125.7609, 'Pyongyang General Hospital'),
    P('평양', '', 'a', 39.0193, 125.7543, 'Pyongyang'),
    P('서울아산병원', '송파구', 'l', 37.5267, 127.1083, 'Asan Medical Center'),
    P('보라매병원역', '신림선', 's', 37.4923, 126.9249),
    P('국립경찰병원역', '3호선', 's', 37.4958, 127.1246),
  ], ext: () => ['', ''], mk: matchKorean };
  const streamer = {};
  const mgr = createSearchManager({ manifest, st, streamer, teleport: async () => {}, onToast() {}, bridges: [], map });
  const dist = r => Math.hypot(r[3] - st.pos.x, r[4] - st.pos.z) / 1e3;
  const places = { 'Bongcheon-dong': xz(37.4823, 126.9415), 'Dunchon-dong': xz(37.5276, 127.1366) };
  const table = [];
  for (const [place, [x, z]] of Object.entries(places)) {
    st.pos.x = x; st.pos.z = z;
    for (const q of ['hospital', '병원', 'pharmacy', '약국', 'convenience store', '편의점', 'cafe', '카페', 'Starbucks', 'bank', 'park']) {
      const rows = await mgr.suggest(q), d = rows.map(dist);
      table.push(`${place.padEnd(15)} ${q.padEnd(18)} n=${String(rows.length).padStart(2)} first=${d[0]?.toFixed(2)}km top5max=${Math.max(...d.slice(0, 5)).toFixed(2)}km ${rows[0]?.[0]}`);
      assert.ok(rows.length > 1, `${place} ${q}: more than one result`);
      assert.ok(d[0] < 10, `${place} ${q}: first within 10 km (${d[0]})`);
      assert.ok(d.slice(0, 5).every(v => v < 50), `${place} ${q}: first five within 50 km`);
      assert.ok(!rows.slice(0, 5).some(r => r[1] === '평양'), `${place} ${q}: no Pyongyang rows on top`);
    }
    // 북한 지명을 넣으면 북한 항목이 먼저
    assert.equal((await mgr.suggest('Pyongyang'))[0][0], '평양');
    assert.equal((await mgr.suggest('Pyongyang hospital'))[0][1], '평양');
    assert.equal((await mgr.suggest('평양'))[0][0], '평양');
  }
  st.pos.x = places['Bongcheon-dong'][0]; st.pos.z = places['Bongcheon-dong'][1];
  // 병원은 보라매병원역이 아니라 병원이 먼저, 서울대학교병원은 이름으로 찾힌다
  const h = await mgr.suggest('병원');
  assert.notEqual(h[0][2], 's');
  assert.ok((await mgr.suggest('서울대학교병원')).some(r => r[0] === '서울대학교병원'));
  assert.ok(fetched >= 2, 'nearby data loaded only once a query is typed');
  // Cold search, then a second platform across the road. No traffic or
  // building generation is needed to find either of them.
  const [x, z] = xz(35.1578, 129.0592);
  st.pos.x = x; st.pos.z = z;
  streamer.korea = { searchShops: (a, b) =>
    a === Math.floor(x / 500) && b === Math.floor(z / 500) ? [[x, z, 0, 2, '서면약국']] : [] };
  const prev = globalThis.fetch;
  globalThis.fetch = async url => {
    if (String(url).endsWith('korea-bus-stops.json')) return { json: () => ({ k: [x, z].map(v => Math.floor(v / 16000)) }) };
    if (String(url).includes('korea/bs_')) return { json: () => [
      [x * 10, z * 10, 0, 1, '서면', '00921', '52;60'],
      [x * 10 + 200, z * 10, 0, -1, '서면', '00922', '81'],
    ] };
    return prev(url);
  };
  assert.equal((await mgr.suggest('nearest pharmacy'))[0][0], '서면약국');
  const bus = await mgr.suggest('버스 정류장');
  assert.equal(bus.filter(r => r.stop).length, 2);
  assert.equal((await mgr.suggest('bus stop 00922'))[0][3], x + 20);
  assert.ok((await mgr.suggest('정류장 52'))[0][1].includes('00921'));
  assert.equal((await mgr.suggest('서면')).some(r => r.stop), false);
  globalThis.fetch = prev;
  console.log(table.join('\n'));
  console.log('[PASS] nearby-first ranking at Bongcheon-dong and Dunchon-dong, north only when named');
}
console.log('search-rank: all passed');
