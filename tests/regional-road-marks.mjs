// The packs of surveyed arrows and lines outside Seoul, how a chunk reads them, and what a missing pack does.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { CELLS, HEAD, LINES, SIDE, encodePack, isKerb, lineCode, openPack, readCell } from '../public/traffic-ext/road-marks/format.js';
import { markSource } from '../public/traffic-ext/road-marks/source.js';
import { arrowParts, arrowShapes } from '../public/traffic-ext/lane-arrows.js';

assert.deepEqual(LINES[lineCode(505, 111)], [515, 111], 'a yellow edge line counts as a kerb line');
assert.equal(lineCode(505, 211), undefined, 'the white one is what the road draws already');
assert.equal(lineCode(503, 212), undefined);

// Every pack is whole and named by its content. Seoul keeps its own data.
const dir = new URL('../public/data/road-marks/', import.meta.url), { index, source } = JSON.parse(readFileSync(new URL('index.json', dir)));
const { chunks } = JSON.parse(readFileSync(new URL('../public/chunks/manifest.json', import.meta.url)));
assert.match(source, /KOGL Type 1/);
assert.deepEqual(readdirSync(dir).filter(f => f !== 'index.json').sort(), Object.keys(index).map(id => id + '.bin').sort());
let arrows = 0, laid = 0, kerbs = 0, bytes = 0;
const kinds = new Set();
for (const [id, rev] of Object.entries(index)) {
  const b = readFileSync(new URL(id + '.bin', dir)), [p, q] = id.split('_').map(v => v * SIDE);
  assert.equal(createHash('sha256').update(b).digest('hex').slice(0, 10), rev, id);
  bytes += b.length;
  const pack = openPack(new Uint8Array(b).buffer);
  for (let k = 0; k < CELLS; k++) {
    if (pack.starts[k] === pack.starts[k + 1]) continue;
    const i = p + k % SIDE, j = q + (k / SIDE | 0);
    assert.equal(chunks[i + ',' + j], undefined, 'Seoul chunk ' + [i, j]);
    const inside = (x, z) => assert.ok(x >= 500 * i && x <= 500 * i + 500 && z >= 500 * j && z <= 500 * j + 500, id + ' ' + [x, z]);
    readCell(pack, i, j, (x, z, turn, kind) => { inside(x, z); kinds.add(kind); arrows++; }, (code, P) => {
      P.forEach(p => inside(...p));
      isKerb(code) ? kerbs++ : laid++;
    });
  }
}
assert.ok(arrows > 200000 && laid > 50000 && kerbs > 50000, [arrows, laid, kerbs].join());
for (const kind of kinds) {
  assert.ok(arrowParts(kind).length, 'a shape for kind ' + kind);
  for (const [x, y] of arrowShapes(kind).flat()) assert.ok(Math.abs(x) < 1.7 && y >= 0 && y <= 5, kind + ' reaches ' + [x, y]);
}
const tip = kind => arrowShapes(kind).at(-1).at(-1)[0];
assert.ok(tip(12) < -1 && tip(13) > 1, 'one points into the left lane, one into the right');

// Damaged downloads are refused as a whole.
const cells = Array.from({ length: CELLS }, () => ({}));
cells[0] = { arrows: [[-24000, 0, 1024, 1]], lines: [[0, 20000, 0, 25000, 0], [16, 0, 0, 0, 5000]] };
cells[1] = { arrows: [[-23000, 0, 0, 0], [0, 0, 0, 0]], lines: [] };
const good = encodePack(cells);
assert.throws(() => openPack(good.slice(0, -2).buffer), /RMK1/);
assert.throws(() => openPack(good.slice(0, 9).buffer), /RMK1/);
const wrong = good.slice(); wrong[HEAD + 8] = 200;
assert.throws(() => openPack(wrong.buffer), /line/);
assert.throws(() => encodePack([{ lines: [[0, 1, 2]] }]), /line/);

// A chunk takes its own cell and 40 m of its neighbours. Seoul asks for nothing.
let asked = [], broken = false;
const get = async name => { asked.push(name); if (broken) throw Error('offline'); return good.buffer; };
const retry = [], missing = (defer, load) => defer?.(load);
const marks = markSource({ get, missing, catalogue: () => async () => ({ '0_0': 'abc' }) });
assert.equal(await marks({ tx: 0, tz: 0 }), undefined);
assert.deepEqual(asked, []);
const got = await marks({ tx: 0, tz: 0, kr: 1 });
assert.deepEqual(asked, ['../road-marks/0_0.bin?v=abc']);
assert.deepEqual(got.arrows.map(a => a.map(v => +v.toFixed(3))), [[10, 250, 0, 1, 1, 1], [520, 250, 1, 0, 0, 1]], 'headings run from east to south');
assert.deepEqual(got.solids.map(r => r.map(Math.round)), [[450, 250, 467, 250, 506, 211], [467, 250, 483, 250, 506, 211], [483, 250, 500, 250, 506, 211]]);
assert.deepEqual(got.kerbs, [[250, 250, 250, 300, 112]]);
await marks({ tx: 1, tz: 0, kr: 1 });
assert.equal(asked.length, 1, 'neighbours share the download');
assert.equal(await marks({ tx: 40, tz: 0, kr: 1 }), undefined, 'a place without a survey');
broken = true;
const late = markSource({ get, missing, catalogue: () => async () => ({ '0_0': 'abc' }) });
assert.equal(await late({ tx: 0, tz: 0, kr: 1 }, f => retry.push(f)), undefined, 'a lost pack leaves the roads as they were');
broken = false;
assert.ok(await retry[0](), 'and can be asked for again');
console.log(`[PASS] regional road marks: ${arrows} arrows, ${laid} lines and ${kerbs} kerb lines in ${Object.keys(index).length} packs, ${(bytes / 1048576).toFixed(1)} MB`);
