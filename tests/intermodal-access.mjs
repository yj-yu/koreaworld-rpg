import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { nearby } from '../public/phone/intermodal/access.js';

const root = new URL('../public/', import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, root)));
const directory = read('data/intermodal/directory.json');
const manifest = 'data/korea-bus-stops.json';
const tile = key => 'korea/bs_' + key + '.json';
const originalFetch = globalThis.fetch;
const ok = value => ({ ok: true, json: async () => value });
let requests = [];
function use(loader) {
  requests = [];
  globalThis.fetch = async (url, { signal }) => {
    const path = url.href.slice(root.href.length);
    requests.push(path);
    return loader(path, signal);
  };
}

try {
  // Independently rank the published signs for two different Dongdaegu
  // points, a small coastal station, and coach bays at negative coordinates.
  const cases = [
    ['동대구', 145720, ['9_11']], ['동대구', 145601, ['9_11']],
    ['여수EXPO', 68005, ['4_19']], ['고양', -16481, ['-1_-1', '-2_-1']],
    ['영주', 143563, ['8_5', '9_5']]
  ];
  for (const [name, x, tiles] of cases) {
    const [, , z] = directory.stops.find(s => s[0] === name && s[1] === x);
    use(path => ok(read(path)));
    const result = await nearby({ x, z });
    const all = tiles.flatMap(k => read(tile(k))).map(([sx, sz, , , name, ref, routes]) => {
      const d = Math.hypot(sx / 10 - x, sz / 10 - z);
      return { x: sx / 10, z: sz / 10, name, ref, routes, d };
    }).filter(row => row.d <= 650).sort((a, b) => a.d - b.d);
    const expected = all.slice(0, 12).map(({ d, ...rest }) => ({ ...rest, meters: Math.round(d) }));
    assert.ok(expected.length);
    assert.deepEqual(result, { stops: expected, partial: false });
    assert.deepEqual(requests.sort(), [manifest, ...tiles.map(tile)].sort());
    if (name === '고양') assert.ok(result.stops.some(s => s.routes.includes(';')));
    if (name === '동대구') assert.ok(result.stops.every(s => s.routes === ''), 'do not infer serving routes');
  }

  // The sign was placed east of its survey tile. Its opposite number has
  // the same name and coordinates. A duplicate row is not another sign.
  const location = { x: 651, z: 3000 };
  const west = [10, 30000, -1000, 0, 'Market', '0006', '04;06'];
  const east = [10, 30000, 1000, 0, 'Market', '0007', '05'];
  const index = { k: [-1, 0, 0, 0, 0, 0, 12, 15] };
  const lookup = path => path === manifest ? ok(index) :
    path === tile('-1_0') ? ok([west, west]) : ok([east, [9, 30000, 1000, 0, 'Outside']]);
  use(lookup);
  const paired = await nearby(location);
  assert.deepEqual(requests, [manifest, tile('-1_0'), tile('0_0')]);
  assert.deepEqual(paired.stops.map(s => [s.ref, s.meters, s.routes]),
    [['0006', 650, '04;06'], ['0007', 650, '05']]);
  assert.equal(paired.partial, false);

  // A timeout or damaged optional region must not erase a valid sign
  // from the adjacent region. A later visit retries the missing file.
  for (const missing of [
    () => ({ ok: false }), () => { throw Error('offline'); },
    () => ({ ok: true, json: async () => { throw SyntaxError(); } }),
    () => ok({}), () => ok([null, ['100', 30000, 0, 1000, 'not a coordinate']])
  ]) {
    use(path => path === tile('0_0') ? missing() : lookup(path));
    const available = await nearby(location);
    assert.equal(available.partial, true);
    assert.deepEqual(available.stops, paired.stops.slice(0, 1));
  }
  use(lookup);
  assert.deepEqual(await nearby(location), paired);
  use(() => ok({ k: [100, 100] }));
  assert.deepEqual(await nearby(location), { stops: [], partial: false, extended: true });
  assert.deepEqual(requests, [manifest]);
  use(() => ({ ok: false }));
  assert.deepEqual(await nearby(location), { stops: [], partial: true });
  assert.deepEqual(requests, [manifest]);

  // Sparse terminals can use signs from the same tile without another
  // request. Normal visits never pay for a second ring of cells.
  const [, x, z] = directory.stops.find(s => s[0] === '운문사');
  use(path => ok(read(path)));
  const rural = await nearby({ x, z });
  assert.equal(rural.extended, true);
  assert.equal(rural.stops[0].name, '신원리');
  assert.equal(rural.stops[0].meters, 1186);
  assert.equal(new Set(requests).size, requests.length);

  const sparse = { x: 1000, z: 3000 };
  const edge = [-5000, 30000, 1000, 0, 'Edge'];
  const outer = path => path === manifest ? ok(index) : path === tile('-1_0')
    ? ok([edge, [-5001, 30000, 1000, 0, 'Beyond']]) : ok([[18000, 30000, 1000, 0, 'First']]);
  use(outer);
  const farther = await nearby(sparse);
  assert.deepEqual(requests, [manifest, tile('0_0'), tile('-1_0')]);
  assert.deepEqual(farther.stops.map(s => s.meters), [800, 1500]);
  use(path => path === tile('-1_0') ? { ok: false } : outer(path));
  const incomplete = await nearby(sparse);
  assert.equal(incomplete.partial, true);
  assert.deepEqual(incomplete.stops, farther.stops.slice(0, 1));
  use(path => path === tile('0_0') ? ok([[16500, 30000, 1000, 0, 'Close']]) : outer(path));
  assert.equal((await nearby(sparse)).stops.length, 1);
  assert.deepEqual(requests, [manifest, tile('0_0')]);
  // Twelve closer signs suffice at Daegok even if the next tile is offline.
  const [, dx, dz] = directory.stops.find(s => s[0] === '대곡');
  use(path => path === tile('-2_-1') ? { ok: false } : ok(read(path)));
  const daegok = await nearby({ x: dx, z: dz });
  assert.deepEqual(requests, [manifest, tile('-1_-1')]);
  assert.equal(daegok.partial, false);
  assert.equal(daegok.extended, true);
  assert.equal(daegok.stops.length, 12);

  // The west tile can reach x=64. Its sign wins a 936 m tie by x, but
  // cannot displace a 935.9 m sign even though both display as 936 m.
  const eleven = Array.from({ length: 11 }, (_, i) => [18000 + i, 30000, 1, 0, 'Local']);
  for (const sx of [19359, 19360, 19361]) {
    const rows = [...eleven, [sx, 30000, 1, 0, 'Last']];
    use(path => path === manifest ? ok(index) : path === tile('0_0') ? ok(rows)
      : ok([[640, 30000, 1, 0, 'West']]));
    const ranked = await nearby(sparse);
    assert.equal(requests.includes(tile('-1_0')), sx >= 19360);
    assert.equal(ranked.stops.at(-1).name, sx >= 19360 ? 'West' : 'Last');
    assert.equal(ranked.stops.length, 12);
    assert.equal(ranked.partial, false);
    use(path => path === manifest ? ok(index) : path === tile('0_0') ? ok(rows) : { ok: false });
    assert.equal((await nearby(sparse)).partial, sx >= 19360);
  }

  // Retain diagonal cells too when both axes use the full placement margin.
  const diagonal = eleven.map(([sx]) => [sx, 8000, 1, 0, 'Local']);
  diagonal.push([15360, 15360, 1, 0, 'Last']);
  use(path => path === manifest ? ok({ k: [0, 0, -1, -1] }) : path === tile('0_0')
    ? ok(diagonal) : ok([[640, 640, 1, 0, 'Corner']]));
  const corner = await nearby({ x: 800, z: 800 });
  assert.equal(corner.stops.at(-1).name, 'Corner');

  const abortOuter = new AbortController();
  use(path => {
    if (path === tile('-1_0')) abortOuter.abort();
    return outer(path);
  });
  await assert.rejects(nearby(sparse, abortOuter.signal), { name: 'AbortError' });

  const controller = new AbortController();
  use((path, signal) => {
    assert.equal(signal, controller.signal);
    if (path === manifest) return ok(index);
    return { ok: true, async json() { controller.abort(); return [west]; } };
  });
  await assert.rejects(nearby(location, controller.signal), { name: 'AbortError' });
  requests = [];
  await assert.rejects(nearby(location, controller.signal), { name: 'AbortError' });
  assert.deepEqual(requests, []);
  assert.deepEqual(await nearby({ x: NaN, z: 0 }), { stops: [], partial: true });
  assert.deepEqual(requests, []);
  console.log('[PASS] rail and coach access: real signs, adjacent cells, cancellation and offline recovery');
} finally {
  globalThis.fetch = originalFetch;
}
