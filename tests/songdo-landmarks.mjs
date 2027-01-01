// What makes the two Songdo landmarks work in play. bespoke-landmarks.mjs checks their files.
import assert from 'node:assert/strict';
import { bespokeSites } from '../scripts/lib/bespoke-sites.mjs';

const site = id => bespokeSites().find(s => s.hero.id === id);
const tower = site('posco-tower-songdo'), bowl = site('songdo-tri-bowl');
assert.equal(tower.hero.h, 305);
assert.ok(tower.meta.far && Math.max(...tower.farShapes.map(s => s[2] + (s[0] === 'b' ? s[5] : s[8]))) > 300, 'seen across the bay at full height');
const feet = bowl.meta.coll.filter(c => !((Array.isArray(c) ? c[6] : c.low) > 2));
const span = c => Array.isArray(c) ? Math.max(c[1] - c[0], c[3] - c[2]) : Math.max(...c.pts.map(p => p[0])) - Math.min(...c.pts.map(p => p[0]));
assert.ok(feet.length >= 3 && feet.every(c => span(c) < 28), 'people walk under the bowls between their feet');
console.log('[PASS] Songdo tower on the skyline, open ground under the Tri-Bowl');
