import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = file => JSON.parse(readFileSync(new URL('../' + file + '.json', import.meta.url)));
test('Gangwon repeated terminals use the same call on the phone and every road tile', () => {
  const expected = new Map();
  for (const [city, names] of [
    ['hongcheon', ['80', '80-1', '81', '82']],
    ['yeongwol', ['영월~조전리', '영월~주문리']],
  ]) {
    const source = read('data/bus/routes/gangwon/' + city);
    const phone = read('public/data/regional-transit/kr-gangwon-' + city);
    for (const no of names) {
      const r = source.routes.find(route => route.no === no);
      const item = phone.routes.find(x => x.id === city + '-' + r.id);
      assert.equal(r.turn * 2 + 1, r.stops.length, no);
      assert.equal(item.turn, r.turn, no);
      expected.set(city + ':' + r.id, { turn: r.turn, calls: r.stops.map(i => source.stops[i][1]), seen: [] });
    }
  }
  for (const cell of read('public/bus/gangwon/index')) {
    const tile = read('public/bus/gangwon/t_' + cell);
    for (const row of tile.r) {
      const route = expected.get(row[0]);
      if (!route) continue;
      assert.equal(row[5], route.turn, row[0] + ' in ' + cell);
      for (const [offset, , ...indices] of row[10]) {
        indices.forEach((id, i) => { route.seen[offset + i] = tile.s[id][4]; });
      }
    }
  }
  for (const [id, route] of expected) assert.deepEqual(route.seen, route.calls, id);
});
