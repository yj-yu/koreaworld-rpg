// All baked pitches and tracks: nothing on a building, road or rail of the game, sizes that fit their kind, none on another
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { TILE, decodeTile } from '../public/grounds/format.js';
import { cornerOf } from '../public/grounds/pitches/diamond.js';
import { decodePitch } from '../public/grounds/pitches/format.js';
import { COURTS, LANE, lapOf } from '../public/grounds/pitches/sizes.js';
import { shareOn, shelf } from '../scripts/lib/grounds/pitches/overlap.mjs';
import { gridOver, isFree } from '../scripts/lib/grounds/clear.mjs';
import { placer } from '../scripts/lib/grounds/shapes.mjs';

const DIR = new URL('../public/data/grounds/', import.meta.url);
const { groups } = JSON.parse(readFileSync(new URL('index.json', DIR)));
const files = readdirSync(DIR).filter(f => f.startsWith('pitches_'));
assert.equal(groups.pitches.length / 2, files.length);
const all = files.flatMap(f => {
  const [, gx, gz] = f.slice(0, -4).split('_').map(Number);
  return decodeTile(readFileSync(new URL(f, DIR))).map(row => decodePitch(row, gx * TILE + row[0] / 10, gz * TILE + row[1] / 10));
});
assert(all.length > 17000, `${all.length} pitches`);

function* placesOf(p) {
  if (p.kind === 'baseball') {
    const [, v] = cornerOf(p);
    for (let d = 0; d <= p.radius; d += 10) for (let i = 0; i <= 8; i++) yield [d * Math.cos(-Math.PI * (3 - i / 4) / 4), v + d * Math.sin(-Math.PI * (3 - i / 4) / 4)];
  } else if (p.kind === 'track') {
    const outer = p.radius + p.lanes * LANE;
    for (let i = 0; i < 24; i++) {
      const [c, s] = [Math.cos(i * Math.PI / 12), Math.sin(i * Math.PI / 12)];
      yield [Math.sign(c) * p.straight / 2 + outer * c, outer * s];
    }
    for (let i = -2; i <= 2; i++) for (const e of [-1, 1]) yield [i / 4 * p.straight, e * outer];
  } else yield* gridOver(p, 9);
}

const most = {};
const near = shelf();
for (const p of all) {
  const name = `${p.kind} at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`;
  assert(Math.hypot(p.x, p.z) > 11000, name);
  assert(p.long >= 5.9 && p.long < 225 && p.wide >= 4 / 3, `${name}: ${p.long} x ${p.wide}`);
  assert(p.surface && p.surface !== 'none', name);
  const at = placer(p);
  for (const [u, v] of placesOf(p)) assert(isFree(...at(u, v), 0), `${name}: something stands at ${u.toFixed(0)}, ${v.toFixed(0)}`);
  if (COURTS[p.kind]) {
    const c = COURTS[p.kind];
    assert(p.courtLong <= c.long + .06 && p.courtWide <= c.wide + .06, name);
    if (p.kind !== 'basketball') assert(p.courtLong >= c.long * c.least - .06, name);
  }
  if (p.kind === 'track' && p.lap) assert(Math.abs(lapOf(p.straight, p.radius) - p.lap) < 1, `${name}: ${lapOf(p.straight, p.radius)} m`);
  if (p.lineLong) assert(p.lineLong <= p.long && p.lineWide <= p.wide, name);
  most[p.kind] = (most[p.kind] || 0) + 1;
  near.put(p);
}
for (const p of all) {
  for (const q of near.near(p)) {
    if (q.kind === 'track' || p.kind === 'track' || p.raised !== q.raised) continue;
    assert(shareOn(p, q) < .3, `${p.kind} on ${q.kind} at ${p.x.toFixed(0)}, ${p.z.toFixed(0)}`);
  }
}
console.log(`[OK] ${all.length} pitches lie on free ground`, JSON.stringify(most));
