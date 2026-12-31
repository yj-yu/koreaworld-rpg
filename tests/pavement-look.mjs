// Seoul pavements by day (data/shaders/streamer-shaders/road.1.1.glsl, the walk branch):
// 1. Trodden block paving is grey, not cream. With the pavement vertex colour (SIDE in src/worker-tables.js) the albedo of concrete
//    block lands in the .20 to .30 range of aged concrete, close to neutral, and granite slab stays paler than block.
// 2. Looking along the pavement the block pattern does not stop a few metres ahead (pavers() in road.0.1.glsl and terrain.0.glsl):
//    the joints that run with the street stay drawn to 15 to 20 m, single blocks keep their own tone until a pixel is about as wide
//    as a block, and beyond that the paving still changes tone in zones where pallets of blocks differ (no rectangles).
// The look itself is checked by before and after shots, not here.
// Run: node tests/pavement-look.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { SIDE } from '../src/worker-tables.js';

const J = JSON.parse(readFileSync(new URL('../public/data/streamer-shaders.json', import.meta.url), 'utf8'));
const walk = Object.fromEntries(J.road).color_fragment;
const fail = [];
const check = (ok, text) => { console.log(`[${ok ? 'PASS' : 'FAIL'}] ${text}`); if (!ok) fail.push(text); };
const nums = s => s.split(',').map(Number);

// 1. tone
const tint = walk.match(/vec3 wCol=paving\*\(kind<1\.5\?vec3\(([\d.,]+)\):vec3\(([\d.,]+)\)\)\*\(\.91\+\.18\*mac\)\*block;/);
assert.ok(tint, 'pavement tint by kind of paving');
assert.match(walk, /vec3 paving=tracked\?vec3\([\d.,]+\):vColor\.rgb;/, 'paving without a cycle track keeps its vertex colour');
const lum = c => .2126 * c[0] + .7152 * c[1] + .0722 * c[2], spread = c => (Math.max(...c) - Math.min(...c)) / lum(c);
const block = nums(tint[1]).map((t, i) => t * SIDE[i]), stone = nums(tint[2]).map((t, i) => t * SIDE[i]);
check(lum(block) >= .2 && lum(block) <= .3, `concrete block albedo ${lum(block).toFixed(3)} is that of aged concrete (.20 to .30), was ${lum(SIDE).toFixed(3)}`);
check(lum(stone) > lum(block) * 1.08 && lum(stone) < lum(SIDE), `granite slab ${lum(stone).toFixed(3)} is paler than block and darker than before`);
check(spread(block) < .12 && spread(block) < spread(SIDE) * .6 && block[0] >= block[2], `block is near neutral, still slightly warm: spread ${spread(block).toFixed(3)}, was ${spread(SIDE).toFixed(3)}`);
// The kerb stone is pale granite: lighter than the block behind it, as in the photograph.
const kerb = nums(walk.match(/vec3 kerb=vec3\(([\d.,]+)\)/)[1]);
check(lum(kerb) * .93 * .92 > lum(block), `kerb stone ${(lum(kerb) * .93 * .92).toFixed(3)} (mean of its own variation) is paler than block ${lum(block).toFixed(3)}`);

// 2. pattern at a distance
{
  const common = Object.fromEntries(J.road).common;
  const cut = t => { const a = t.indexOf('vec2 pavers('); return a < 0 ? '' : t.slice(a, t.indexOf('\n}', a) + 2); };
  const P = cut(common), G = J.terrain.flat().filter(t => typeof t === 'string').map(cut).find(Boolean);
  check(P && P === G, 'road pavement and shop forecourt paving share one pavers()');
  const S = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const w = +P.match(/size=kind<1\.5\?vec2\(\.3\):vec2\(\.3,\.6\);[\s\S]*?joint=max\(ageLine\(d\.x,([\d.]+),g\.x\),ageLine\(d\.y,\1,g\.y\)\)/)[1], share = +P.match(/g=([\d.]+)\*f;/)[1];
  const bevel = P.match(/vec2 visible=1\.-smoothstep\(vec2\(([.\d]+)\),vec2\(([.\d]+)\),f\);/);
  assert.ok(bevel && P.includes('if(uTrace>.5') && P.includes('profile=vec4(0.)'));
  const visible = px => 1-S(+bevel[1], +bevel[2], px);
  check(visible(.003) === 1 && visible(.01) > .5 && visible(.025) === 0,
    'bevels stay visible at walking distance and fade before a pixel spans several joints');
  check(walk.includes('walkHeight-=bevel') && J.terrain[3].includes('vec3(lotSlope.x,0.,lotSlope.y)'),
    'both sidewalk relief and forecourt normals follow the block edges');
  // A walker's eye at 1.6 m, 60 degree view on 720 lines: a pixel is 1.45 mrad, so 26 mm across the street at 18 m.
  const px = d => Math.hypot(d, 1.6) * (60 * Math.PI / 180 / 720), line = d => Math.min(1, w / (share * px(d))), was = d => Math.min(1, .006 / px(d));
  check(w >= .008 && w <= .014 && share >= .6 && share <= 1, `joint with its chamfers is ${w * 1000} mm wide, filtered over ${share} of a pixel`);
  check(line(18) >= .4 && line(18) > 1.8 * was(18), `at 18 m a joint along the street still covers ${(line(18) * 100).toFixed(0)} % of its pixel (was ${(was(18) * 100).toFixed(0)} %)`);
  check(line(3) === 1, 'near joints are drawn in full');
  const fade = P.match(/vec2 n=f\/size;\s*return vec2\(mix\(tone,\.99,S\(([\d.]+),([\d.]+),max\(n\.x,n\.y\)\)\)\*lot,joint\);/);
  assert.ok(fade, 'tone of single blocks fades by pixels per block, each kind by its own size');
  const gone = f => S(+fade[1], +fade[2], f / .3);
  check(gone(.1) < .01 && gone(.21) < .25 && gone(.6) === 1, `a 300 mm block keeps its tone while a pixel is under a third of it, ${(100 - gone(.21) * 100).toFixed(0)} % at 21 cm (was none), none at two blocks a pixel`);
  const lot = P.match(/lot=([\d.]+)\+([\d.]+)\*trN\(mod\(c,512\.\)\*size\*vec2\(([\d.]+),([\d.]+)\)\+kind\*17\.\);/);
  assert.ok(lot, 'tone zones of pallets, on whole blocks');
  check(Math.abs(+lot[1] + +lot[2] / 2 - 1) < .005 && +lot[2] >= .08 && +lot[2] <= .16, `pallet zones change the tone by ${(+lot[2] * 100).toFixed(0)} % around 1`);
  check(1 / +lot[4] >= 6 && 1 / +lot[4] <= 20 && +lot[4] < +lot[3], `zones are about ${(1 / +lot[4]).toFixed(0)} m long along the street and ${(1 / +lot[3]).toFixed(0)} m across`);
  check(!/step\([^)]*\)\s*\*\s*step\([^)]*\)[^;]*lot|lot[^;]*step\(/.test(P), 'zones have no straight cut edges');
}

// 3. Nothing else moves: no rectangular repair patches (tests/street-surfaces.mjs forbids them), no extra texture read.
check(walk.split('vec3 wCol=').length === 2, 'one tint on the one pavement colour line');
check(!/relaid|stRepair/.test(JSON.stringify(J.road)), 'no rectangular repairs');

if (fail.length) { console.log(`[FAIL] pavement look: ${fail.length} failed`); process.exit(1); }
console.log('[PASS] pavement look: grey block, paler granite kerb and slab, pattern kept at a distance');
