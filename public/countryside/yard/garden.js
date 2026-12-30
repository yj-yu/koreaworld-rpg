// The kitchen garden of three rows and the persimmon tree of a farmyard. What grows when: seasons.js.
// Peppers and cabbages stand 45 cm apart, peppers on ridges covered with black film with one stake each. ESTIMATED: these distances and all sizes.
import { hash, mix, tint } from '../../nature/kit.js';
import { leaves } from '../../nature/farmland-plan.js';
import { crop, grown, persimmons } from './seasons.js';
import { lathe } from './parts.js';

const SOIL = [.42, .32, .23];
const FILM = [.14, .14, .15];
const ROWS = 3;
const rowCrop = (day, region, seed, row) => crop(day, region, hash(seed, row, 132));
const redPods = day => day > 205;
const autumnTint = day => Math.max(0, Math.min(1, (day - 275) / 30));

// Only the three planted rows and visible leaves can change a garden's
// colour or shape. A bare patch in January shouldn't rebuild every day.
export function gardenState(state, t, region, { day, bare }) {
  if (t.kind === 'tree') {
    const leaf = bare ? 0 : leaves(day);
    state.push(persimmons(day), leaf > .15 ? leaf : 0, leaf > .15 ? autumnTint(day) : 0);
    return;
  }
  const seed = Math.floor(t.draw * 9999);
  for (let row = 0; row < ROWS; row++) {
    const kind = rowCrop(day, region, seed, row);
    state.push(kind);
    if (!kind || kind === 'garlic' || kind === 'scallion') continue;
    state.push(grown(day, kind));
    if (kind === 'pepper') state.push(+redPods(day));
  }
}

/** Also drawn on allotments, public/grounds/plots/plants.js */
export const PLANTS = {
  pepper: { every: .45, film: true, draw(S, u, y, v, size, q, day) {
    const h = .75 * size;
    S.bar([u + .05, y - .1, v], [u + .05, y + .95, v], .011, .011, 3, [.7, .68, .6]);
    S.rock(u, y + h * .12, v, .2 * size, h * .46, .2 * size, tint([.2, .4, .17], .85 + .4 * q), { seed: 1 + Math.floor(q * 50), sides: 4, rows: 2, rough: .3, sunk: 0 });
    if (size < .9) return;
    // the first pods turn red at the end of July
    const red = redPods(day);
    for (let k = 0; k < 2; k++) S.blade(u + (k ? -.09 : .08), y + h * .5, v + (k ? -.14 : .14), -.12, .035, k + q, .01, red ? [.75, .1, .07] : [.35, .55, .2]);
  } },
  cabbage: { every: .45, draw(S, u, y, v, size, q) {
    const r = .19 * size;
    S.rock(u, y, v, r, r * 1.05, r, mix([.4, .55, .25], [.66, .76, .42], q), { seed: 1 + Math.floor(q * 50), sides: 6, rows: 1, rough: .15, sunk: .12, smooth: true });
    for (let k = 0; k < 4; k++) S.blade(u + Math.sin(k * 1.57 + q) * r * .6, y, v + Math.cos(k * 1.57 + q) * r * .6, r * 1.1, r * 1.3, k * 1.57 + q, r * .75, [.3, .46, .2]);
  } },
  radish: { every: .3, draw(S, u, y, v, size, q) {
    for (let k = 0; k < 5; k++) S.blade(u, y, v, .3 * size, .09, k * 1.26 + q * 3, .16 * size, tint([.28, .48, .18], .85 + .3 * hash(k, 3, 131)));
  } },
  lettuce: { every: .24, draw(S, u, y, v, size, q) {
    const col = q < .5 ? [.5, .68, .25] : [.45, .22, .2]; // green and red leaf by turns
    for (let k = 0; k < 4; k++) S.blade(u, y, v, .13 * size, .15 * size, k * 1.57 + q * 2, .1 * size, tint(col, .9 + .2 * (k & 1)));
  } },
  scallion: { every: .16, draw(S, u, y, v, size, q) {
    for (let k = 0; k < 2; k++) S.blade(u, y, v, .38 - .08 * k, .03, k * 2.4 + q * 5, .05, [.3, .5, .28]);
  } },
  garlic: { every: .2, draw(S, u, y, v, size, q) {
    for (let k = 0; k < 2; k++) S.blade(u, y, v, .26, .035, k * Math.PI + q, .1, [.36, .53, .3]);
  } },
};

export function patch(out, at, t, { region, day }) {
  const { far, near } = out;
  far.at(at.x, at.y, at.z, at.yaw);
  near.at(at.x, at.y, at.z, at.yaw);
  const seed = Math.floor(t.draw * 9999);
  const wide = t.d / ROWS;
  for (let j = 0; j < ROWS; j++) {
    const v = (j - (ROWS - 1) / 2) * wide;
    const kind = rowCrop(day, region, seed, j);
    const plant = PLANTS[kind];
    const [a, b] = [-t.l / 2 + .05, t.l / 2 - .05];
    const p = (u, w, up) => [u, at.ground(u, v + w) + up, v + w];
    const top = plant?.film ? FILM : SOIL;
    // the ridge: two banks, the top and both ends
    const [f, k, h] = [wide * .46, wide * .3, .13];
    far.quad(p(a, f, -.05), p(b, f, -.05), p(b, k, h), p(a, k, h), tint(top, .9));
    far.quad(p(b, -f, -.05), p(a, -f, -.05), p(a, -k, h), p(b, -k, h), tint(top, .9));
    far.quad(p(a, k, h), p(b, k, h), p(b, -k, h), p(a, -k, h), top);
    far.quad(p(a, -f, -.05), p(a, f, -.05), p(a, k, h), p(a, -k, h), SOIL);
    far.quad(p(b, f, -.05), p(b, -f, -.05), p(b, -k, h), p(b, k, h), SOIL);
    if (!plant) continue;
    const n = Math.floor((b - a - .1) / plant.every);
    const size = grown(day, kind);
    for (let i = 0; i < n; i++) {
      const q = hash(seed + j, i, 133);
      const u = a + (b - a) * (i + .5) / n;
      plant.draw(near, u, at.ground(u, v) + h - .01, v, size, q, day);
    }
  }
}

/** A persimmon tree some 4 m tall that spreads over the edge of the yard; its fruit outlasts the leaves */
export function persimmon(out, at, t, { day, bare }) {
  const { far, near } = out;
  far.at(at.x, at.y, at.z, at.yaw);
  near.at(at.x, at.y, at.z, at.yaw);
  const seed = Math.floor(t.draw * 9999);
  const bark = [.31, .27, .24];
  const fork = [.05, 1.75, -.05];
  far.bar([0, -.15, 0], fork, .13, .09, 6, bark);
  const n = 5;
  const tips = Array.from({ length: n }, (_, i) => {
    const a = (i + .6 * hash(seed, i, 134)) / n * 2 * Math.PI;
    const reach = i ? .75 + .3 * hash(seed, i, 135) : .15;
    return [Math.cos(a) * reach, 2.7 + .8 * hash(seed, i, 136) + (i ? 0 : .6), Math.sin(a) * reach];
  });
  tips.forEach(tip => far.bar(fork, tip, .055, .022, 4, bark));
  const twigs = tips.flatMap((tip, i) => [-1, 1].map(s => {
    const a = Math.atan2(tip[2], tip[0]) + s * .8;
    return [tip, [tip[0] + Math.cos(a) * .52, tip[1] + .1 + .3 * hash(seed, i * 2 + s, 137), tip[2] + Math.sin(a) * .52]];
  }));
  twigs.forEach(([a, b]) => near.bar(a, b, .018, .007, 3, bark));
  const leaf = bare ? 0 : leaves(day);
  if (leaf > .15) {
    const autumn = autumnTint(day);
    const col = mix([.24, .4, .16], [.72, .36, .12], autumn);
    tips.forEach(([x, y, z], i) => {
      const r = .32 + .3 * leaf;
      far.rock(x, y - .05, z, r, r * .8, r, tint(col, .88 + .25 * hash(seed, i, 138)), { seed: seed + i, sides: 5, rows: 2, rough: .3, sunk: .5, top: tint(col, 1.15) });
    });
  }
  const share = persimmons(day);
  if (share) {
    const all = twigs.map(([, b]) => b).sort((p, q) => q[1] - p[1]);
    // only the highest stay for the magpies
    const kept = share < 1 ? all.slice(0, 4) : all;
    for (const [x, y, z] of kept) lathe(near, x, y - .1, z, [[0, 0], [.042, .03], [.04, .06], [0, .08]], 3, [.9, .42, .08]);
  }
  out.solid(at.x, at.z, .16, at.y + 2);
}
