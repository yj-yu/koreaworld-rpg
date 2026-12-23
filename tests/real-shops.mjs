// Houses and industrial buildings that hold a real shop open onto the street (scripts/bake-real-shops.mjs).
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const read = f => JSON.parse(readFileSync(new URL('../' + f, import.meta.url), 'utf8')), table = read('data/real-shops.json');
// The table follows the current chunks and shop lists, and the worker gets the same one.
console.log(execFileSync(process.execPath, ['scripts/bake-real-shops.mjs', '--check'], { cwd: new URL('..', import.meta.url), encoding: 'utf8' }).trim());
assert.deepEqual(read('public/data/worker-tables.json')[21], table);
const { chunks } = read('public/chunks/manifest.json');
for (const [key, rows] of Object.entries(table)) {
  assert.ok(rows.every(v => v > 0) && rows.reduce((a, v) => a + v, 0) <= chunks[key].b, key);
}
// Building index of each entry: the running sum of the steps, less one.
const holds = (key, index) => { let i = -1; return table[key].some(v => (i += v) === index); };
// The old factory in Seongsu whose shops stand on the street face, half a metre outside the outline.
assert.ok(holds('13,5', 251));
// An academy near Gangnam station (registered as a school) and a mixed tower with ten shops.
assert.ok(holds('9,15', 126) && holds('9,15', 202));

// The worker itself: listed houses in the Mangwon alleys open. Without the list the same tile falls back to the guess, which misses most of them.
const { nearBuilder } = await import('../scripts/lib/near-builder.mjs'), { WORKER_TABLES } = await import('../src/worker-tables.js'), { decodeChunk } = await import('../src/chunk-decode.js');
const KEY = '-13,2', grid = { x0: -25000, z0: -25000, nx: 2, nz: 2, cell: 50000 };
const tile = () => { const b = readFileSync(new URL('../public/chunks/' + chunks[KEY].file, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
const { buildings } = decodeChunk(tile());
const onWall = (x, z, p) => {
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    const dx = p[i] - p[j], dz = p[i + 1] - p[j + 1], t = Math.max(0, Math.min(1, ((x - p[j]) * dx + (z - p[j + 1]) * dz) / (dx * dx + dz * dz || 1)));
    if (Math.hypot(x - p[j] - t * dx, z - p[j + 1] - t * dz) < .15) return true;
  }
  return false;
};
const listed = buildings.flatMap((b, i) => b.k === 2 && holds(KEY, i) ? [i] : []);
const tables = [...WORKER_TABLES], build = await nearBuilder(grid, null, { tables });
const share = async list => {
  tables[21] = list;
  const P = (await build(KEY, tile())).shop.pos, mid = [];
  // Each front is one quad: the middle of its lower edge lies on the wall.
  for (let v = 0; v < P.length; v += 12) mid.push([(P[v] + P[v + 3]) / 2, (P[v + 2] + P[v + 5]) / 2]);
  return listed.filter(i => mid.some(([x, z]) => onWall(x, z, buildings[i].pts))).length / listed.length;
};
const known = await share(table), guessed = await share({});
console.log(`houses with a real shop that open, ${KEY}: ${(known * 100).toFixed(0)}% with the list, ${(guessed * 100).toFixed(0)}% guessed`);
assert.ok(listed.length > 40 && known > .7 && guessed < .5);
// Fences, school gates and flat porches stay away from opened shops: the worker marks the building, src/civic-props.js skips it.
tables[21] = table;
{
  const key = '9,15', raw = readFileSync(new URL('../public/chunks/' + chunks[key].file, import.meta.url)), ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  const list = decodeChunk(ab.slice(0)).buildings, { coll } = await build(key, ab), { placeCivic } = await import('../src/civic-props.js');
  for (const i of [126, 202]) {
    const b = coll.find(c => c.k === list[i].k && c.pts?.[0] === list[i].pts[0] && c.pts[1] === list[i].pts[1]);
    assert.ok(b?.open, `${key}#${i} is marked open`);
    const H = () => 0;
    const placed = placeCivic({ coll: [b], H });
    assert.equal(placed.length, 0);
  }
}
console.log('[PASS] real shops');
