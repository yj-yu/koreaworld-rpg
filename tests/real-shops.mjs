// Houses and industrial buildings that hold a real shop open onto the street (scripts/bake-real-shops.mjs).
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { retainedLobbies } from '../scripts/lib/shop-lobbies.mjs';

const read = f => JSON.parse(readFileSync(new URL('../' + f, import.meta.url), 'utf8')), table = read('data/real-shops.json');
// The table follows the current chunks and shop lists, and the worker gets the same one.
console.log(execFileSync(process.execPath, ['scripts/bake-real-shops.mjs', '--check'], { cwd: new URL('..', import.meta.url), encoding: 'utf8' }).trim());
assert.deepEqual(read('public/data/worker-tables.json')[21], table);
const { chunks } = read('public/chunks/manifest.json');
for (const [key, rows] of Object.entries(table)) {
  assert.ok(rows.every((v, i) => v > 0 || v < 0 && i > 0) && rows.reduce((a, v) => a + Math.max(0, v), 0) <= chunks[key].b, key);
}
// Building index of each entry: the running sum of the steps, less one.
const holds = (key, index) => { let i = -1; return table[key].some(v => v > 0 && (i += v) === index); };
// Gwangtonggwan at index 237 keeps the worker shops. Its 31 m display
// radius overlaps the next shop building across the rear access lane.
assert.ok(holds('0,-1', 249), 'Retain the shop building south of Gwangtonggwan');
// The Jamsil offices retain their street-facing shops below the GLBs.
// Both need the class 7 footpath search even after a full rebuild.
assert.ok(holds('21,11', 6) && holds('21,11', 24), 'SDS West and Tower 730 footpath shops');
// A tower near the tile edge keeps its own shop. Its streaming circle
// also reaches the next street, where it must not suppress other shops.
{
  const pts = Float32Array.of(483, 5, 503, 5, 503, 13, 493, 13, 493, 23, 483, 23);
  const lot = { pts, h: 86.1 }, read = () => [lot];
  const part = { height: 86.1, corners: 6, fitted: true, glassLobby: true, deck: 6.5 };
  const model = { inline: true, roofLift: { floors: 22 }, r: 40 };
  const fitted = override => retainedLobbies({ '0,0': { 0: { ...part, ...override } } }, read);
  const plots = fitted({});
  assert.ok(plots.has('0,0', 0) && !plots.has('1,0', 0));
  assert.ok(plots.covers(model, 501, 10), 'model anchor just across the tile edge');
  assert.ok(!plots.covers(model, 501, 18), 'concave corner, inside the box but outside the lot');
  assert.ok(!plots.covers({ ...model, roofLift: null }, 501, 10));
  assert.ok(!plots.covers({ ...model, inline: false }, 501, 10));
  for (const stale of [{ height: 84 }, { corners: 4 }, { deck: 86.1 }, { glassLobby: false }, { deck: null }]) {
    const other = fitted(stale);
    assert.ok(!other.has('0,0', 0) && !other.covers(model, 501, 10));
  }
  assert.equal(lot.h, 86.1, 'do not substitute the deck in the cached survey');
}
// A small house near Gwanghwamun and two storefronts in Cheongjin-dong.
assert.ok(holds('-1,-1', 1) && holds('0,-2', 191) && holds('0,-2', 192), 'shops on the neighbouring lots');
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
// Shop buildings on an open yard: the named wall opens although no road runs past it.
{
  const key = '1,-1', raw = readFileSync(new URL('../public/chunks/' + chunks[key].file, import.meta.url)), ab = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
  const lots = decodeChunk(ab.slice(0)).buildings, yards = [];
  let i = -1; for (const v of table[key]) v > 0 ? i += v : yards.push([i, ~v]);
  const { pos } = (await build(key, ab)).shop, mids = [];
  for (let v = 0; v < pos.length; v += 12) mids.push([(pos[v] + pos[v + 3]) / 2, (pos[v + 2] + pos[v + 5]) / 2]);
  const open = yards.filter(([b, w]) => { const p = lots[b].pts, j = (w + 1) * 2 % p.length, x = (p[w * 2] + p[j]) / 2, z = (p[w * 2 + 1] + p[j + 1]) / 2; return mids.some(m => Math.hypot(m[0] - x, m[1] - z) < .3); });
  console.log(`${open.length} of ${yards.length} shop buildings on yards open, ${key}`);
  assert.ok(yards.length > 3 && open.length >= yards.length * .8);
}
// Outdoor units keep above the boards of the shop fronts that the worker reports, also where the ground climbs along the wall.
{
  const { placeUnits } = await import('../src/wall-units.js'), units = (tops, k = 2) => {
    const all = [];
    for (let i = 0; i < 40; i++) {
      const x = i * 50, b = { pts: [x, 0, x + 24, 0, x + 24, 14, x, 14], x0: x, z0: 0, x1: x + 24, z1: 14, top: 14, k, fl: 4, tops };
      all.push(...placeUnits({ coll: [b], rd: () => null, bAt: () => [b], H: () => 0, ter: () => true }).filter(u => !(u.s < 0) && Math.abs(Math.cos(u.yaw)) > .9));
    }
    return all;
  };
  const low = l => l.filter(u => u.y < 5.15).length, walls = { 0: 5, 2: 5 };
  assert.ok(low(units()) > 5 && units(walls).length > 5 && !low(units(walls)), 'no unit over a board');
  assert.equal(units(undefined, 3).length, 0, 'no unit in front of office glass');
}
// Itaewon-ro belongs to the next tile there: the shops on it (building 640) open all the same.
{
  const raw = key => { const b = readFileSync(new URL('../public/chunks/' + chunks[key].file, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
  const p = decodeChunk(raw('2,7')).buildings[640].pts, north = Math.min(...p.filter((_, i) => i & 1));
  const opens = async nbBufs => {
    const { pos, norm } = (await build('2,7', raw('2,7'), undefined, { nbBufs })).shop;
    let n = 0;
    for (let v = 0; v < pos.length; v += 12) if (norm[v + 2] < -.9 && onWall((pos[v] + pos[v + 3]) / 2, (pos[v + 2] + pos[v + 5]) / 2, p) && pos[v + 2] < north + 4) n++;
    return n;
  };
  assert.deepEqual([await opens([]), await opens([raw('3,7')])], [0, 1]);
}
// Houses over parking (Haebangchon, a slope): the storeys above the opening never start inside a window.
{
  const read = f => { const b = readFileSync(new URL('../public/chunks/' + f, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
  const { wall: { pos, uv, idx }, shop, coll } = await build('1,5', read(chunks['1,5'].file), read('height_0_2.bin')), starts = [], above = [];
  const houses = coll.filter(c => c.pil), fronts = new Set(); // walls with a shop have no opening
  const place = (p, a, b) => [0, 2].map(i => Math.round((p[a * 3 + i] + p[b * 3 + i]) * 5)).join();
  for (let v = 0; v < shop.pos.length / 3; v += 4) fronts.add(place(shop.pos, v, v + 1));
  for (let t = 0; t < idx.length; t += 3) for (let r = 0; r < 3; r++) {
    // The two lower corners of the storeys, by the window rows in their texture coordinates.
    const [a, b, c] = [0, 1, 2].map(i => idx[t + (i + r) % 3]), low = uv[a * 2 + 1], x = (pos[a * 3] + pos[b * 3]) / 2, z = (pos[a * 3 + 2] + pos[b * 3 + 2]) / 2;
    if (uv[b * 2 + 1] !== low || uv[c * 2 + 1] < low + .5 || Math.abs(uv[a * 2] - uv[b * 2]) < 1) continue;
    if (fronts.has(place(pos, a, b))) above.push(low % 1);
    else if (houses.some(({ pts: p }) => onWall(x, z, p))) starts.push(low % 1);
  }
  const cut = starts.filter(v => v > .2 && v < .9).length;
  console.log(`${houses.length} houses over parking, ${starts.length} walls, ${cut} start inside a window`);
  assert.ok(houses.length > 10 && starts.length > 40 && !cut);
  // The row above a shop front starts at a storey line, wherever the front ends.
  assert.ok(above.length > 20 && above.every(v => v < .01 || v > .99), 'whole windows above shop fronts: ' + above.length);
}
console.log('[PASS] real shops');
