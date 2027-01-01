import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { automatic, cell, pageFor, LIMIT, PAGES } from '../public/app-ext/regional/access/local-hubs.js';

const pin = (x, z) => ['Place', '', 'p', x, z];
const context = () => ({ signal: new AbortController().signal });
const pagePath = i => 'public/korea/bus-hubs/' + i + '.json';

test('station links share the existing hint pages and belong to one directed trip', () => {
  const seen = new Set();
  for (let i = 0; i < PAGES; i++) {
    const data = readFileSync(pagePath(i));
    assert.ok(data.length <= LIMIT);
    const links = JSON.parse(data).stationLinks ?? [];
    assert.equal(links.length % 6, 0);
    for (let j = 0; j < links.length; j += 6) {
      const row = links.slice(j, j + 6);
      assert.ok(row.every(Number.isSafeInteger));
      assert.equal(pageFor(cell(row[0], row[1])), i);
      cell(row[2], row[3]);
      cell(row[4], row[5]);
      const key = row.slice(0, 4).join(',');
      assert.ok(!seen.has(key), key);
      seen.add(key);
    }
  }
  assert.ok(seen.size > 0);
});

for (const [place, x, z, u, v, first, second] of [
  ['Danyang Seolmadong to Maepo market', 111926, 71837, 116568, 59056, '403', '815'],
  ['Oam village to Hyeondae clinic', 28990, 201043, 40014, 196734, '113', '148'],
  ['Cheonil pharmacy to Dangdong village', 118766, 232964, 111944, 234680, '3-10', '2-37'],
  ['Hampyeong machinery depot to Haebo market', -38587, 278824, -33151, 264689, '16', '81'],
  ['Nam-myeon office to Palbong village', 69677, -5746, 64236, -11297, '150-1', '410'],
  ['Goesan lodgings to education library', 92471, 84405, 71842, 83816, '242', '401'],
  ['Dain farm equipment depot to Sangju', 121483, 123278, 104667, 128269, '940', '474'],
  ['Buan elementary school to Sintaein', -21528, 203978, -8294, 208431, '노교종점 방면', '121'],
  ['Sintaein to Buan elementary school', -8294, 208431, -21528, 203978, '121', '노교종점 방면'],
  ['Uiryeong clinic to Gunbuk', 113589, 249185, 121282, 256760, '2-91', '252'],
  ['Sangju to Daewoong pharmacy', 104667, 128269, 116499, 133542, '481', '72-2'],
  // The closest rail station is not the one requested here.
  ['Gangchon to Hongcheon art museum', 57893, -26539, 80341, -14214, '남면2-1', '71'],
  ['Daegu to Hwawon recreation forest', 142786, 187572, 137539, 199123, '651', '달성2'],
  ['Nonsan to Jeongsan library', 10112, 150859, -2354, 127989, '702', '204'],
  ['Yeosu Hwangto homestay to Yeosu Expo', 72132, 324370, 68005, 312113, '두문포 방면', '여수엑스포역 방면'],
  ['Hoengseong to the Pyeongjang-ri stone head', 91096, 9287, 91040, 14969, '21', '둔내순환-횡성'],
  ['Pyeongjang-ri to Hoengseong', 91040, 14969, 91096, 9287, '41', '21'],
  ['Buan education centre to Sintaein', -21446, 203678, -8294, 208431, '노교종점 방면', '121'],
  ['Yeongdeok to Cheongsong sports centre', 211796, 128258, 183852, 125835, '지품', '진보'],
  ['Dongbaek bookstore to Dongtan', 15265, 32651, 10368, 40530, '66-4', '7-1A'],
  ['Gangchon to Palbong', 57893, -26539, 64236, -11297, '7-1', '410'],
  ['Palbong to Gangchon', 64236, -11297, 57893, -26539, '410', '남면3'],
  ['Bito to Bukcheon', 87722, 288384, 79908, 272360, '380', '370'],
  ['Yeongdeok to Cheongsong market', 211796, 128258, 183015, 125524, '지품', '진보']
]) {
  test(place + ' resolves real services, never a route inferred from the hint', async t => {
    const a = pin(x, z), b = pin(u, v);
    let hints = false, requests = 0;
    t.mock.method(globalThis, 'fetch', async url => {
      requests++;
      const bytes = readFileSync(url);
      if (hints || !url.pathname.includes('/bus-hubs/')) return new Response(bytes);
      const page = JSON.parse(bytes);
      delete page.stationLinks;
      return Response.json(page);
    });
    assert.deepEqual((await automatic(a, b, context())).pairs, []);
    hints = true;
    requests = 0;
    const { pairs } = await automatic(a, b, context());
    assert.ok(requests <= 14 && pairs.length <= 12);
    assert.deepEqual([pairs[0].first.no, pairs[0].second.no], [first, second]);
    assert.ok(pairs.some(p => !p.gap && p.first.to[0] === p.second.from[0]));
    for (const p of pairs) {
      assert.ok(p.days.some(Boolean));
      assert.deepEqual(p.days, p.first.counts.map((n, i) => !!n && !!p.second.counts[i]));
    }
  });
}

test('a directional hint cannot spill to a nearby pin or invent return service', async t => {
  const a = pin(300, 200), b = pin(800, 500);
  let stationLinks = [300, 200, 800, 500, 500, 200];
  let reads = 0;
  t.mock.method(globalThis, 'fetch', async url => {
    reads++;
    if (url.pathname.includes('/bus-hubs/')) return Response.json({ v: 2, cells: {}, stationLinks });
    if (url.pathname.endsWith('bus-cells.json')) return new Response(readFileSync(url));
    return Response.json({ s: [], r: [] });
  });
  for (const [from, to] of [[b, a], [a, pin(801, 500)], [pin(301, 200), b]]) {
    reads = 0;
    assert.deepEqual((await automatic(from, to, context())).pairs, []);
    assert.equal(reads, 1);
  }
  reads = 0;
  assert.deepEqual((await automatic(a, b, context())).pairs, []);
  assert.ok(reads >= 2);
  stationLinks = [300, 200, 800, 500, 900000, 200];
  await assert.rejects(automatic(a, b, context()), /location/);
  stationLinks.pop();
  await assert.rejects(automatic(a, b, context()), /station hints/);
});
