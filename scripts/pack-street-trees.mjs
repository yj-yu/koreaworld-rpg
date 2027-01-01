// Packs the tree skeletons the game grows into public/models/street-trees.bin (public/props-ext/tree-grow.js reads it).
// Source: the tree file of bikenyc (https://bikenyc.netlify.app, files/green__trees-8975ded1c2.bin), published by its author for
// reuse. Only the species that stand on Korean streets are kept, under the slot names of the game's tree pools.
// The elm skeleton stands in for zelkova: the same family and the same vase shaped crown (an estimate, not a survey).
// The red pine is grown by redPine() below.
// The plane as it stands in winter, pruned back to its heads, is grown by cutPlane().
// Use: node scripts/pack-street-trees.mjs <green__trees-8975ded1c2.bin, or the packed public/models/street-trees.bin>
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
  const { high, wide, chains, sprays, lengthsAt, woodAt, spraysAt } = heads.find(h => h.name === source) || heads.find(h => h.name === name);
  let points = 0; for (let i = 0; i < chains; i++) points += body.getUint16(lengthsAt + i * 2, true);
  const tree = { high, wide, lengths: bytes(lengthsAt, chains * 2), wood: bytes(woodAt, points * 10), sprays: bytes(spraysAt, sprays * 22) };
  keep(name, tree);
}
keep('pine', redPine());
keep('plan-cut', cutPlane());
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

  return build(chains, sprays, chance, 23, 0);
}

// A street plane after hard pruning, as many stand in Seoul from December on: a stout trunk, a few heavy limbs that fork once or twice and
// end in swollen heads, where they were cut back year after year, and on each head a broom of straight one-year shoots, some of them cut
// short. A few smaller knuckles sit along the limbs. Proportions and the number of heads are an estimate by eye, not a survey, and every
// plane gets this form in winter; in reality the pruning differs from street to street.
function cutPlane() {
  let seed = 11;
  const chance = () => (seed = Math.imul(seed ^ seed >>> 15, 1 | seed) + 0x6d2b79f5 | 0, ((seed ^ seed >>> 14) >>> 0) / 4294967296), about = r => (chance() - .5) * 2 * r;
  const chains = [], sprays = [], mix = (a, b, t) => a + (b - a) * t, unit = v => { const m = Math.hypot(...v) || 1; return v.map(c => c / m); };
  const add = (a, d, s) => a.map((v, k) => v + d[k] * s);
  const wood = (points, radii, shade) => chains.push(points.map((p, i) => [...p, radii[i], shade]));
  // A limb wanders a little and turns upwards. Returns its points, its radii and its last heading.
  function limb(from, dir, len, r0, r1, up) {
    const n = Math.max(4, Math.round(len / .28)), points = [from], radii = [r0];
    let d = unit(dir);
    for (let i = 1; i <= n; i++) {
      d = unit([d[0] + about(.13), d[1] + up / n + about(.07), d[2] + about(.13)]);
      points.push(add(points[i - 1], d, len / n)); radii.push(mix(r0, r1, i / n));
    }
    wood(points, radii, .8);
    return { points, radii, d };
  }
  // A head: the end swells to nearly twice its girth, lumpy, and closes. Shoots stand on it in all directions but down.
  function head(at, d, r, shoots) {
    const lump = [about(.05), 0, about(.05)], ends = [0, .35, .8, 1.25, 1.7, 2.1];
    wood(ends.map((s, i) => add(add(at, d, (s - .5) * r), lump, i / 5)), [r * .95, r * 1.45, r * 1.85, r * 1.7, r * 1.1, r * .3], .72);
    const mid = add(at, d, r * .7), side = unit([d[1], -d[0], .3]), over = [d[1] * side[2] - d[2] * side[1], d[2] * side[0] - d[0] * side[2], d[0] * side[1] - d[1] * side[0]];
    for (let i = 0; i < shoots; i++) {
      const a = i * 2.4 + about(.4), out = Math.sqrt((i + .5) / shoots) * 1.15, spread = d.map((v, k) => v * Math.cos(out) + (side[k] * Math.cos(a) + over[k] * Math.sin(a)) * Math.sin(out));
      const dir = unit([spread[0], spread[1] + .55, spread[2]]), foot = add(mid, unit(spread), r * 1.2), stub = chance() < .16;
      const len = stub ? .12 + chance() * .15 : mix(1.65, .75, out / 1.15) * (.7 + chance() * .5), thick = stub ? .013 : .0072 + chance() * .004, tip = unit([dir[0] + about(.1), dir[1] + .3, dir[2] + about(.1)]);
      wood([foot, add(foot, dir, len * .5), add(add(foot, dir, len * .5), tip, len * .5)], [thick, thick * .75, stub ? thick * .7 : .0045], .7);
      if (stub) continue;
      const face = unit([dir[1] * tip[2] - dir[2] * tip[1] + about(.4), about(.3), dir[0] * tip[1] - dir[1] * tip[0] + about(.4)]);
      const lean = face[0] * dir[0] + face[1] * dir[1] + face[2] * dir[2], flat = unit(face.map((v, k) => v - dir[k] * lean));
      sprays.push({ at: foot, along: dir, face: flat, up: unit([dir[0], .7, dir[2]]), size: Math.min(1.6, len * (.75 + chance() * .3)), sky: .9 });
    }
  }
  const boleTop = 3.5, bole = t => [.10 * Math.sin(t * 3), t * boleTop, .08 * Math.sin(t * 4 + 1) - .067];
  // the leader goes on above the first limbs, so the trunk runs into it without a step
  const trunk = Array.from({ length: 16 }, (_, i) => bole(i / 15)), girth = trunk.map((_, i) => mix(.185, .15, i / 15));
  let d = unit([.12, 1, .05]);
  for (let i = 0; i < 9; i++) { d = unit([d[0] + about(.09), d[1], d[2] + about(.09)]); trunk.push(add(trunk[trunk.length - 1], d, .27)); girth.push(mix(.14, .072, i / 8)); }
  wood(trunk, girth, .95);
  head(trunk[24], d, .072, 17);
  const LIMBS = [[12, .3, 3.0, .085, .75], [14, 2.35, 3.2, .092, .85], [15, 4.3, 3.1, .09, .8], [18, 5.5, 2.0, .064, .9], [20, 1.4, 1.7, .058, 1]];
  for (const [i, a, len, r, rise] of LIMBS) {
    const main = limb(trunk[i], [Math.cos(a), rise, Math.sin(a)], len, r, r * .72, .75), n = main.points.length;
    head(main.points[n - 1], main.d, r * .72, 15);
    if (len > 2.5) { // one fork of its own, half way out
      const k = Math.round(n * .45), b = a + (i % 2 ? .95 : -.95), fork = limb(main.points[k], [Math.cos(b), .8, Math.sin(b)], len * .48, r * .62, r * .5, .6);
      head(fork.points[fork.points.length - 1], fork.d, r * .5, 11);
    }
    const k = Math.round(n * .7), s = a + (i % 2 ? -1.3 : 1.3), out = unit([Math.cos(s), .5, Math.sin(s)]); // a small knuckle on the way
    head(add(main.points[k], out, r * .8), out, r * .33, 5);
  }
  return build(chains, sprays, chance, 6, 4);
}

// Chains of [x, y, z, radius, shade] and sprays in the byte layout of tree-grow.js. leaf, bare: atlas cells of the sprays.
function build(chains, sprays, chance, leaf, bare) {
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
    cards[b + 15] = Math.round(size * 150); cards[b + 16] = leaf; cards[b + 17] = bare; cards[b + 20] = Math.round(sky * 255);
    high = Math.max(high, at[1] + Math.max(0, along[1]) * size + Math.abs(along[2] * face[0] - along[0] * face[2]) * size / 2);
  });
  return { high, wide, lengths, wood: points, sprays: cards };
}
const json = Buffer.from(JSON.stringify(out)), size = Buffer.alloc(4);
size.writeUInt32LE(json.length);
const file = Buffer.concat([size, json, ...parts]);
fs.writeFileSync(new URL('../public/models/street-trees.bin', import.meta.url), file);
console.log('street-trees.bin ' + file.length + ' bytes, ' + out.map(h => h.name).join(', '));
