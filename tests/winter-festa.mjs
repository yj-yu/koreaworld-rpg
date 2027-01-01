// Gwanghwamun winter light festival market (public/props-ext/winter-festa.js): shown only in the festival window of the city news,
// booths stand on the square's free paving (east of the water channel, inside the lamp rows, clear of the statue and haechi holes),
// do not overlap, leave a walkable aisle, and stay a small draw budget.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import { layout, inWindow, kstMD, ROWS, HUT, TREE, Z0, Z1 } from '../public/props-ext/winter-festa.js';

const ev = JSON.parse(fs.readFileSync(new URL('../public/data/news/events.json', import.meta.url), 'utf8'));
const f = (ev.fest || []).find(x => x.id === 'winter-light');
assert.ok(f && Array.isArray(f.d), 'events.json has the winter-light festival window');
assert.equal(inWindow('1217', f.d), true); assert.equal(inWindow('1212', f.d), false); assert.equal(inWindow('0105', f.d), false);
assert.equal(inWindow('0102', ['1220', '0105']), true, 'a window across the new year');
assert.equal(kstMD(Date.UTC(2026, 11, 12, 15, 30)), '1213', 'KST date (UTC+9)');

const flat = () => 38;
const L = layout(flat);
assert.ok(L.huts.length >= 40 && L.huts.length <= 70, 'booth count ' + L.huts.length);
// paving band: water channel at x -117.6, lamp rows at x -114.6 and -90.5 (data/gwanghwamun/layout.json)
for (const h of L.huts) {
  assert.ok(h.x - HUT.d / 2 > -114.2 && h.x + HUT.d / 2 < -90.9, 'booth inside the lamp rows at x ' + h.x);
  assert.ok(h.z - HUT.w / 2 >= Z0 - 0.01 && h.z + HUT.w / 2 <= Z1 + 0.01);
}
// no two booths overlap
for (let i = 0; i < L.huts.length; i++) for (let j = i + 1; j < L.huts.length; j++) {
  const a = L.huts[i], b = L.huts[j];
  assert.ok(Math.abs(a.x - b.x) >= HUT.d || Math.abs(a.z - b.z) >= HUT.w, 'booths overlap');
}
// the aisle between the two rows is at least 6 m wide
assert.ok((ROWS[1].x - HUT.d / 2) - (ROWS[0].x + HUT.d / 2) >= 6, 'aisle width');
// clear of the plaza holes (beds, lawn, statue bases, haechi yard) from data/gwanghwamun/overture-square.json, 1 m margin
const S = JSON.parse(fs.readFileSync(new URL('../data/gwanghwamun/overture-square.json', import.meta.url), 'utf8'));
const kx = 111320 * Math.cos(37.5665 * Math.PI / 180), X = lo => (lo - 126.978) * kx, Zc = la => (37.5665 - la) * 110950;
const holes = S.land_use.filter(e => e.name === '광화문광장').flatMap(e => e.g.holes).map(h => { const xs = h.map(p => X(p[1])), zs = h.map(p => Zc(p[0])); return [Math.min(...xs) - 1, Math.max(...xs) + 1, Math.min(...zs) - 1, Math.max(...zs) + 1]; });
assert.ok(holes.length >= 10, 'plaza holes read');
const boxes = [...L.huts.map(h => [h.x - HUT.d / 2, h.x + HUT.d / 2, h.z - HUT.w / 2, h.z + HUT.w / 2]), [TREE.x - TREE.r, TREE.x + TREE.r, TREE.z - TREE.r, TREE.z + TREE.r]];
for (const [a0, a1, b0, b1] of boxes) for (const [x0, x1, z0, z1] of holes) assert.ok(a1 < x0 || a0 > x1 || b1 < z0 || b0 > z1, `market piece ${a0.toFixed(1)},${b0.toFixed(1)} in a plaza hole ${x0.toFixed(1)},${z0.toFixed(1)}`);
// clear of the landmark's own colliders (thin walls, haechi) and trees
const meta = JSON.parse(fs.readFileSync(new URL('../public/data/landmarks-meta.json', import.meta.url), 'utf8'));
const sq = (Array.isArray(meta) ? meta : Object.values(meta)).flat().find(x => x && x.id === 'gwanghwamun-square');
for (const [x0, x1, z0, z1] of sq.coll) for (const [a0, a1, b0, b1] of boxes) assert.ok(a1 < x0 - 110 || a0 > x1 - 110 || b1 < z0 - 740 || b0 > z1 - 740, 'market piece on a square collider');
for (const [tx, tz] of sq.treePts) for (const [a0, a1, b0, b1] of boxes) assert.ok(a1 < tx - 110 - 1 || a0 > tx - 110 + 1 || b1 < tz - 740 - 1 || b0 > tz - 740 + 1, 'market piece on a square tree');
// colliders: one per booth plus the tree
assert.equal(L.colls.length, L.huts.length + 1);
// a booth whose corners differ by more than 0.35 m is skipped (no booth on steps)
const stepped = layout((x, z) => (z > -815 ? 39 : 38));
assert.ok(stepped.huts.length < L.huts.length && stepped.huts.every(h => Math.abs(h.z + 815) > HUT.w / 2 - 0.01));
// instance counts stay small (2 instanced meshes)
assert.ok(L.boxes.length < 1600 && L.bulbs.length < 1400, `instances ${L.boxes.length} / ${L.bulbs.length}`);
// out of the main bundle, loaded by sign-extras.js
assert.match(fs.readFileSync(new URL('../public/props-ext/sign-extras.js', import.meta.url), 'utf8'), /import\('\.\/winter-festa\.js'\)/);
console.log(`winter-festa ok: ${L.huts.length} booths, ${L.boxes.length} boxes, ${L.bulbs.length} bulbs`);
// neighbouring booths in a row never sell the same thing
{
  const H = layout(() => 38).huts;
  for (let i = 1; i < H.length; i++) if (H[i].x === H[i - 1].x && Math.abs(H[i].z - H[i - 1].z) < 3.5) assert.notEqual(H[i].kind, H[i - 1].kind, 'same goods next door at z ' + H[i].z);
  console.log('winter-festa neighbours ok');
}
// sellers stand behind most counters while open, none at night after closing
{
  const { sellersOf } = await import('../public/props-ext/winter-festa.js');
  const H = layout(() => 38).huts, day = sellersOf(H, 15), late = sellersOf(H, 23);
  assert.ok(day.length > H.length * 0.7 && day.length <= H.length, 'sellers ' + day.length);
  assert.equal(late.length, 0);
  for (const s of day) { const t = H.find(h => Math.abs(h.z - s.z) < 0.7 && h.x === Math.round((s.x + h.face * 0.3) * 1) / 1 || Math.abs(h.x - s.x) < 0.5 && Math.abs(h.z - s.z) < 0.7); assert.ok(t, 'seller inside a booth'); }
  console.log('winter-festa sellers ok', day.length);
}
