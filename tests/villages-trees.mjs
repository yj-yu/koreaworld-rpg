// The protected old trees: data against its tables and the map, forms that keep to the measured numbers, dress by the lunar calendar, cost
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { LUNAR } from '../public/lib/kr-holidays.js';
import { sculpt } from '../public/nature/kit.js';
import { lunarDate, daysSince } from '../public/villages/lunar.js';
import { SPECIES, inBloom, measures } from '../public/villages/species.js';
import { formOf, matrices } from '../public/villages/tree-form.js';
import { boardLines, build, dressOf } from '../public/villages/trees.js';
import { fault } from '../scripts/bake-village-heritage.mjs';
import { xz } from '../scripts/lib/korea-cells.mjs';
import { mapWorld, wallD } from '../scripts/lib/village-world.mjs';
import { cellOf } from '../scripts/lib/korea-cells.mjs';

execFileSync(process.execPath, ['scripts/bake-village-heritage.mjs', '--check']);
const { trees } = JSON.parse(readFileSync('public/data/villages/heritage.json', 'utf8'));
assert(trees.length >= 110);
assert.equal(new Set(trees.map(t => t.no)).size, trees.length, 'every monument once');
assert.match(fault({ county: '청송군', lat: 35.1, lon: 126.9 }), /far from/, 'a tree in the wrong county is found');

// ---- the calendar against the holiday table of the Astronomy and Space Science Institute ----
const noon = (year, md) => Date.parse(`${year}-${md.slice(0, 2)}-${md.slice(2)}T12:00:00+09:00`);
for (const year in LUNAR) {
  [[1, 1], [8, 15], [4, 8]].forEach(([m, d], i) => assert.deepEqual(lunarDate(noon(year, LUNAR[year][i])), { m, d }, year));
}
const fullMoon = noon(2027, '0221');
assert.equal(daysSince([1, 15], fullMoon, 30), 0);
assert.equal(daysSince([1, 15], fullMoon - 864e5, 30), -1);
assert.equal(daysSince([1, 15], fullMoon - 5 * 864e5, 30), null);

const by = no => trees.find(t => t.no === no);
assert.equal(dressOf(by(275), fullMoon), 'ro', 'rope and table on the day of the rite');
assert.equal(dressOf(by(275), fullMoon + 10 * 864e5), 'r', 'the rope stays');
assert.equal(dressOf(by(275), noon(2027, '0701')), '');
assert.equal(dressOf(by(280), fullMoon + 864e5), 'rt', 'Haengchon-ri winds the rope of the tug of war round its tree');
assert.equal(dressOf(by(363), noon(2027, '0701')), 'r', 'Gungchon-ri has its rope all year');
assert.equal(dressOf(by(183), noon(2027, '0510')), 'b');
assert(!inBloom('fringe', 200, 35) && !inBloom('pine', 130, 35));

// ---- forms ----
const seen = new Set();
for (const tree of trees) {
  assert(SPECIES[tree.sp], tree.sp);
  seen.add(tree.sp);
  const form = formOf(tree);
  const m = measures(tree);
  if (tree.h) assert.equal(m.h, tree.h);
  if (tree.girth) assert(Math.abs(form.r * 2 * Math.PI - tree.girth) < 1e-9);
  assert(form.stems.length <= 13 && (form.stems.length > 0) === (SPECIES[tree.sp].pool !== null), tree.name);
  assert(matrices(form, 1e5, 20, 2e5).every(Number.isFinite));
  const top = Math.max(...form.stems.map(s => s.y + s.h), ...form.tufts.map(t => t.y + t.ry));
  assert(top > tree.h * .8 && top < m.h * 1.25, `${tree.name}: ${top.toFixed(1)} m drawn, ${m.h} m real`);
  // the crown reaches as far as it should, but not into the next farm
  const out = Math.max(...form.stems.map(s => Math.hypot(s.x + s.lx * s.h * .7, s.z + s.lz * s.h * .7) + s.h * s.w * .4), ...form.tufts.map(t => Math.hypot(t.x, t.z) + t.rx));
  const reach = Math.max(m.x, m.z);
  assert(out > reach * .6 && out < reach * 1.45, `${tree.name}: crown ${out.toFixed(1)} m, ${reach.toFixed(1)} m expected`);
  const lines = boardLines(tree);
  assert(lines.length >= 3 && lines[0] === tree.name && !lines.join().match(/null|undefined|NaN/));
  if (!tree.h) assert(!lines.join().includes('높이'), 'an estimated height is not on the board');
}
assert(seen.size >= 18, `${seen.size} species`);

// ---- built on the real map: nothing on a road or in a house, cost within the shared mesh ----
let most = 0;
for (const tree of trees) {
  const [x, z] = xz(tree.lon, tree.lat);
  const solids = [];
  const out = { far: sculpt(), near: sculpt(), solid: (a, b, r) => solids.push([a, b, r]), text() {} };
  const site = { tree, dress: 'ro', x, z };
  for (const step of build(site, mapWorld, out)) assert.equal(step, undefined);
  const [a, b] = site.at;
  assert(Math.hypot(a - x, b - z) <= 12.1, `${tree.name} moved too far`);
  assert(mapWorld.free(a, b, Math.min(1.6, formOf(tree).r) - .01), `${tree.name} stands on a road or in a house`);
  assert(site.board && mapWorld.free(...site.board, .79), `${tree.name}: board`);
  // every stay ends at the limb it carries (its foot is set on the ground when it is built)
  for (const p of formOf(tree).props) {
    const gap = Math.min(...formOf(tree).limbs.flatMap(l => l.slice(1).map((e, i) => {
      const s = l[i];
      const d = e.map((v, k) => v - s[k]);
      const t = Math.max(0, Math.min(1, ((p.x - s[0]) * d[0] + (p.y - s[1]) * d[1] + (p.z - s[2]) * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2)));
      return Math.hypot(p.x - s[0] - d[0] * t, p.y - s[1] - d[1] * t, p.z - s[2] - d[2] * t) - (s[3] + d[3] * t);
    })));
    assert(gap < .08, `${tree.name}: a stay ends ${gap.toFixed(2)} m short of its limb`);
  }
  // the props under wide limbs may reach over a lane, stones of the fence never do
  for (const [u, v, r] of solids.filter(s => s[2] === .3)) {
    assert((mapWorld.road(u, v, 5)?.d ?? 5) >= .29);
    assert(cellOf(Math.floor(u / 500), Math.floor(v / 500)).b.every(P => wallD(u, v, P) > .2));
  }
  most = Math.max(most, out.far.tris + out.near.tris);
}
assert(most < 7000, `${most} triangles at one tree`);
console.log(`[OK] ${trees.length} old trees of ${seen.size} species, at most ${most} triangles of wood, fence and board`);
