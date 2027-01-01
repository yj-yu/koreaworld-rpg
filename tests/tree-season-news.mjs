// lib/tree-season.js가 src/season.js(나무 색)와 같은 값인지, 소식이 그 시도 벚꽃 만개, 단풍 절정을 알리는지
import assert from 'node:assert/strict';
import fs from 'node:fs';
const S = await import('../src/season.js'), L = await import('../public/lib/tree-season.js');
for (const lat of [33.5, 35.18, 37.5665, 38.2]) for (let d = 0; d < 366; d++) {
  const t = Date.UTC(2027, 0, 1 + d, 3);
  assert.equal(L.bloomAt(t, lat), S.cherryBloom(t, lat), 'bloom ' + lat + ' ' + d);
  const ts = S.treeSeason(t, lat); assert.equal(L.foliageAt(t, lat), ts.k === 'autumn' ? ts.a : 0, 'foliage ' + lat + ' ' + d);
  const p = L.treePeak(t, lat); if (p === 'bloom') assert.equal(S.cherryBloom(t, lat), 1); if (p === 'foliage') assert.equal(ts.a, 1);
}
// 경도를 주면 관측소 남은 차(BLOOM_ST): 두 파일 같은 값, 강릉이 서울보다 먼저(평년 4/4 대 4/8), 대구가 대전보다 먼저, 춘천이 서울보다 늦게
{ const first = (la, lo) => { for (let d = 60; d < 130; d++) if (L.bloomAt(Date.UTC(2027, 0, d, 3), la, lo) > 0) return d; };
  for (const [la, lo] of [[37.75, 128.89], [35.88, 128.62], [37.9, 127.74]]) for (let d = 60; d < 130; d++) { const t = Date.UTC(2027, 0, d, 3); assert.equal(L.bloomAt(t, la, lo), S.cherryBloom(t, la, NaN, lo)); }
  assert.ok(first(37.75, 128.89) < first(37.57, 126.97) && first(35.88, 128.62) < first(36.37, 127.37) && first(37.9, 127.74) > first(37.57, 126.97), [first(37.75, 128.89), first(37.57, 126.97), first(35.88, 128.62), first(36.37, 127.37), first(37.9, 127.74)]);
  assert.deepEqual(L.BLOOM_ST, S.BLOOM_ST); assert.match(fs.readFileSync('src/streamer.js', 'utf8'), /cherryBloom\(Date\.now\(\), la, gy, SEOUL_ORIGIN\.lon \+/); }
const { dayEvents } = await import('../public/news/news.js');
const J = JSON.parse(fs.readFileSync('public/data/news/events.json', 'utf8')), PU = JSON.parse(fs.readFileSync('public/data/news/pulse.json', 'utf8')), KR = JSON.parse(fs.readFileSync('public/data/news/korea.json', 'utf8'));
const kv = s => dayEvents(Date.parse(s + ':00+09:00'), J, PU, [], undefined, KR);
const b = kv('2027-04-02T09:00').filter(e => e.k === 'bloom'); assert.ok(b.some(e => e.sd === '부산') && !b.some(e => e.sd === '서울'), 'Busan blooms before Seoul: ' + b.map(e => e.sd));
assert.ok(kv('2027-04-13T09:00').some(e => e.k === 'bloom' && e.sd === '서울'), 'Seoul in full bloom mid April');
assert.ok(kv('2027-11-06T09:00').some(e => e.k === 'bloom' && e.sd === '서울' && /단풍/.test(e.n)), 'Seoul foliage peak');
assert.equal(kv('2027-07-01T09:00').filter(e => e.k === 'bloom').length, 0);
console.log('tree-season-news ok');
