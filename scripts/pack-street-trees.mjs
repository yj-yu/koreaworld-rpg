// Packs the tree skeletons the game grows into public/models/street-trees.bin (public/props-ext/tree-grow.js reads it).
// Source: the tree file of bikenyc (https://bikenyc.netlify.app, files/green__trees-8975ded1c2.bin), published by its author for
// reuse. Only the species that stand on Korean streets are kept, under the slot names of the game's tree pools.
// The elm skeleton stands in for zelkova: the same family and the same vase shaped crown (an estimate, not a survey).
// The red pine is grown by redPine() below.
// Use: node scripts/pack-street-trees.mjs <green__trees-8975ded1c2.bin>
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { readTrees } from '../public/props-ext/tree-grow.js';

const KEEP = { gink: 'ginkgo.a', zelk: 'elm.a', plan: 'plane.a', chry: 'cherry.a' };

let raw = fs.readFileSync(process.argv[2]);
if (raw[0] === 0x1f && raw[1] === 0x8b) raw = gunzipSync(raw);
const { heads, body } = readTrees(new Uint8Array(raw));
const bytes = (from, n) => Buffer.from(body.buffer, body.byteOffset + from, n);
const parts = [], out = [];
let at = 0;
const add = part => { const from = at; parts.push(part); at += part.length; return from; };
for (const [name, source] of Object.entries(KEEP)) {
  const { high, wide, chains, points, sprays, lengthsAt, woodAt, spraysAt } = heads.find(h => h.name === source);
  const tree = { high, wide, lengths: bytes(lengthsAt, chains * 2), wood: bytes(woodAt, points * 10), sprays: bytes(spraysAt, sprays * 22) };
  keep(name, tree);
}
keep('pine', redPine());
function keep(name, tree) {
  out.push({ name, high: tree.high, wide: tree.wide, chains: tree.lengths.length / 2, sprays: tree.sprays.length / 22,
    lengthsAt: add(tree.lengths), woodAt: add(tree.wood), spraysAt: add(tree.sprays) });
}

// A red pine in a Korean street, grown here because the forest pine of the source has the wrong habit: a crooked bare trunk that
// leans one way and back, a few heavy limbs that rise and then level out, and the needles in flat, domed pads at their ends with
// air between the storeys. A few dead stubs mark the limbs it has shed. Proportions are an estimate by eye, not a survey.
function redPine() {
  let seed = 5;
  const chance = () => (seed = Math.imul(seed ^ seed >>> 15, 1 | seed) + 0x6d2b79f5 | 0, ((seed ^ seed >>> 14) >>> 0) / 4294967296), about = r => (chance() - .5) * 2 * r;
  const HIGH = 10.6, chains = [], sprays = [];
  const mix = (a, b, t) => a + (b - a) * t, unit = v => { const m = Math.hypot(...v) || 1; return v.map(c => c / m); };
  const trunkAt = t => [HIGH * (.045 * Math.sin(t * 4.4) + .02 * Math.sin(t * 9 + 1)) - HIGH * .02 * Math.sin(1) * (1 - t), t * HIGH * .93, HIGH * (.03 * Math.sin(t * 5.6 + .6) - .017 * (1 - t))];
  const trunkR = t => mix(.175, .05, t ** .85);
  const wood = (points, radius, shade) => chains.push(points.map((p, i) => [...p, radius(i / (points.length - 1)), shade(i / (points.length - 1))]));
  wood(Array.from({ length: 48 }, (_, i) => trunkAt(i / 47)), trunkR, t => t > .55 ? .8 : 1);

  // One spray. up: the dome of its pad, so that the top of a pad is lit and its underside lies in shade.
  const spray = (at, along, face, up, size, sky) => sprays.push({ at, along: unit(along), face, up: unit(up), size, sky });
  // A pad: twigs fan out nearly level from the end of a limb and carry the sprays, long ones in the middle of the fan.
  function pad(limb, from, wide, r) {
    const tip = limb[limb.length - 1], heading = Math.atan2(tip[2] - limb[from][2], tip[0] - limb[from][0]), start = limb[from];
    const mid = [mix(start[0], tip[0], .6), mix(start[1], tip[1], .6), mix(start[2], tip[2], .6)];
    const twigs = Math.round(4 + wide * 3);
    for (let k = 0; k < twigs; k++) {
      const t = k / (twigs - 1), root = limb[Math.round(mix(from, limb.length - 1, t))], side = k % 2 ? 1 : -1;
      const turn = heading + side * mix(1.35, .25, t) + about(.25), len = wide * mix(.95, .6, t) * (.8 + chance() * .35), points = [];
      for (let i = 0; i <= 4; i++) {
        const s = i / 4, a = turn - side * s * .35 + about(.08);
        points.push([root[0] + Math.cos(a) * len * s, root[1] + len * (.1 * s + .16 * s * s) + about(.015), root[2] + Math.sin(a) * len * s]);
      }
      wood(points, s => mix(Math.min(.0118, r * .34), .0045, s), () => .62);
      const steps = Math.max(2, Math.round(len / .27));
      for (let i = 1; i <= steps; i++) {
        const s = i / steps, p = points[Math.round(s * 4)], a = turn - side * s * .35 + (i === steps ? about(.3) : (i % 2 ? 1 : -1) * (.75 + chance() * .4));
        const dome = [(p[0] - mid[0]) / wide * .75, .8, (p[2] - mid[2]) / wide * .75], rim = Math.hypot(p[0] - mid[0], p[2] - mid[2]) / wide;
        // two attitudes, so that a pad has body from below, from the side and from the air
        for (let j = 0; j < 2; j++) {
          const b = a + (j ? about(.9) : 0), rise = j ? .55 + chance() * .5 : .12 + chance() * .2, along = unit([Math.cos(b), rise, Math.sin(b)]);
          const flat = [-Math.sin(b), 0, Math.cos(b)], over = unit([along[1] * flat[2] - along[2] * flat[1], along[2] * flat[0] - along[0] * flat[2], along[0] * flat[1] - along[1] * flat[0]]);
          const roll = j ? 1.1 + about(.5) : about(.6), face = unit(over.map((v, q) => v * Math.cos(roll) + flat[q] * Math.sin(roll)));
          spray([p[0], p[1] - (j ? .02 : .05), p[2]], along, face, dome, .62 + chance() * .18, j ? 1 : mix(.72, .95, Math.min(1, rim)));
        }
      }
    }
  }
  // Limbs climb the trunk at the golden angle. The lowest reach furthest, the last ones make the flat top.
  const LIMBS = 11;
  for (let i = 0; i < LIMBS; i++) {
    const t = i / (LIMBS - 1), s = mix(.52, .985, t ** .9), base = trunkAt(s), a0 = i * 2.4 + about(.3), reach = mix(3.1, 1.15, t ** 1.2) * (.85 + chance() * .3), points = [base];
    const bow = mix(.1, .42, t), kink = about(.45);
    for (let k = 1; k <= 11; k++) {
      const u = k / 11, a = a0 + kink * Math.sin(u * 5) * .6 + about(.05);
      points.push([base[0] + Math.cos(a) * reach * u, base[1] + reach * (bow * Math.sin(u * 2.1) + .05 * Math.sin(u * 8 + i)), base[2] + Math.sin(a) * reach * u]);
    }
    const r = Math.min(trunkR(s) * .62, mix(.062, .03, t));
    wood(points, u => mix(r, .009, u), () => .75);
    pad(points, reach > 2 ? 6 : 4, mix(1.15, .8, t) * (.9 + chance() * .25), r);
    if (reach > 2.2) { // a second, smaller pad half way out, on its own fork
      const from = points[4], side = i % 2 ? 1 : -1, fork = Array.from({ length: 7 }, (_, k) => { const u = k / 6, a = a0 + side * (.75 + .25 * u);
        return [from[0] + Math.cos(a) * 1.25 * u, from[1] + .3 * u + .12 * u * u, from[2] + Math.sin(a) * 1.25 * u]; });
      wood(fork, u => mix(r * .6, .008, u), () => .7);
      pad(fork, 3, .8, r * .7);
    }
  }
  for (const [s, a, len] of [[.3, 1, .35], [.38, 4.1, .55], [.45, 2.6, .8], [.48, 5.6, .5]]) { // shed limbs
    const p = trunkAt(s);
    wood([0, .5, 1].map(u => [p[0] + Math.cos(a) * len * u, p[1] + len * (.25 * u - .1 * u * u), p[2] + Math.sin(a) * len * u]), u => mix(.022, .009, u), () => .8);
  }

  // The coarse level takes one spray in three: shuffled, it thins every pad alike.
  for (let i = sprays.length - 1; i > 0; i--) { const j = Math.floor(chance() * (i + 1)); [sprays[i], sprays[j]] = [sprays[j], sprays[i]]; }
  const lengths = Buffer.alloc(chains.length * 2), points = Buffer.alloc(chains.flat().length * 10), cards = Buffer.alloc(sprays.length * 22);
  const small = v => Math.max(-127, Math.min(127, Math.round(v * 127)));
  let high = 0, wide = 0, o = 0;
  chains.forEach((c, i) => lengths.writeUInt16LE(c.length, i * 2));
  for (const [x, y, z, r, shade] of chains.flat()) {
    [x, y, z].forEach((v, k) => points.writeInt16LE(Math.round(v * 1200), o + k * 2));
    points.writeUInt16LE(Math.round(r * 1e5), o + 6); points.writeUInt16LE(Math.round(shade * 255), o + 8);
    high = Math.max(high, y); wide = Math.max(wide, Math.hypot(x, z)); o += 10;
  }
  sprays.forEach(({ at, along, face, up, size, sky }, i) => {
    const b = i * 22;
    at.forEach((v, k) => cards.writeInt16LE(Math.round(v * 1200), b + k * 2));
    [along, face, up].forEach((v, n) => v.forEach((c, k) => cards.writeInt8(small(c), b + 6 + n * 3 + k)));
    cards[b + 15] = Math.round(size * 150); cards[b + 16] = 23; cards[b + 17] = 0; cards[b + 20] = Math.round(sky * 255);
    high = Math.max(high, at[1] + Math.max(0, along[1]) * size + Math.abs(along[2] * face[0] - along[0] * face[2]) * size / 2);
  });
  return { high, wide, lengths, wood: points, sprays: cards };
}
const json = Buffer.from(JSON.stringify(out)), size = Buffer.alloc(4);
size.writeUInt32LE(json.length);
const file = Buffer.concat([size, json, ...parts]);
fs.writeFileSync(new URL('../public/models/street-trees.bin', import.meta.url), file);
console.log('street-trees.bin ' + file.length + ' bytes, ' + out.map(h => h.name).join(', '));
