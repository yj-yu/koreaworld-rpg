// Slab bridges put together like timber frames: posts with bearing blocks, cross beams, three lines of long sleepers and the slabs
// let in between them. Also the plain concrete deck that carries the old way on. x runs along the bridge, y is the walking surface.
import { lerp, range } from '../works/parts-site.mjs';

const { max, min, round } = Math;
const pick = (k, list) => list[k.rng() * list.length | 0];
const block = (k, x, z, sx, sz, y0, y1, hex, turn = .06) => k.at(x, z, (k.rng() - .5) * turn).box(-sx / 2, sx / 2, y0, y1, -sz / 2, sz / 2, hex, { amt: .1, low: .82, skip: '' });

/** Pier: posts of stacked blocks on a floor of big slabs, a bearing block on each, and a cross beam that runs out past the deck. */
export function trestle(k, x, y, foot, { lines, w, tones, over = .5, deep = -6 }) {
  for (const z of lines) {
    const top = y - 1.02, n = max(1, round((top - foot) / .75)), s = .52 + .1 * k.rng();
    range(n, i => block(k, x, z, s + .05 * k.rng(), s + .12 * k.rng(), lerp(foot, top, i / n), lerp(foot, top, (i + 1) / n) - .015, pick(k, tones)));
    block(k, x, z, s * 1.35, s * 1.45, top, y - .78, pick(k, tones));
    k.box(x - s * .6, x + s * .6, deep, foot, z - s * .7, z + s * .7, tones[0], { skip: 'tb' });
  }
  const [a, b] = [over * (.6 + .6 * k.rng()), over * (.6 + .6 * k.rng())], m = (k.rng() - .5) * .5;
  block(k, x, (-w / 2 - a + m) / 2, .46, w / 2 + a + m, y - .78, y - .36, pick(k, tones), .03); block(k, x, (w / 2 + b + m) / 2, .5, w / 2 + b - m, y - .78, y - .36, pick(k, tones), .03);
}

/** Deck of one bay from x0 to x1: long stones on the lines, short slabs across between them ('panel') or long planks side by side ('plank'). */
export function bay(k, x0, x1, y, lines, { tones, kind = 'panel', beam = .4, t = .36, slab = .72 }) {
  const top = () => y - .02 * k.rng(), g = .014;
  for (const z of lines) { const w = beam * (.9 + .2 * k.rng()); k.box(x0 + g, x1 - g, y - t, top(), z - w / 2, z + w / 2, pick(k, tones), { amt: .1, skip: '' }); }
  for (let i = 0; i + 1 < lines.length; i++) {
    const a = lines[i] + beam / 2 + .02, c = lines[i + 1] - beam / 2 - .02, n = kind === 'panel' ? round((x1 - x0) / slab) : 2;
    range(n, j => kind === 'panel' ? k.box(lerp(x0, x1, j / n) + g, lerp(x0, x1, (j + 1) / n) - g, y - .26, top() - .01, a, c, pick(k, tones), { amt: .12, skip: 'ns' })
      : k.box(x0 + g, x1 - g, y - .28, top(), lerp(a, c, j / n) + g, lerp(a, c, (j + 1) / n) - g, pick(k, tones), { amt: .12, skip: '' }));
  }
}

/** Concrete slab with low kerbs on wall piers. */
export function concreteDeck(k, x0, x1, w, y, foot, { hex = '#aaa79d', span = 5, deep = -6, kerb = .22 }) {
  const n = max(1, round((x1 - x0) / span)), v = w / 2;
  for (let i = 0; i < n; i++) k.box(lerp(x0, x1, i / n), lerp(x0, x1, (i + 1) / n) - .015, y - .38, y, -v, v, hex, { skip: '', amt: .04 });
  for (const s of [-1, 1]) k.box(x0, x1, y - .1, y + kerb, min(s * v, s * (v - .22)), max(s * v, s * (v - .22)), hex, { amt: .03 });
  for (let i = 1; i < n; i++) { const x = lerp(x0, x1, i / n); k.box(x - .24, x + .24, deep, y - .38, -v * .86, v * .86, '#8f8c82', { amt: .04, low: .75 }); k.box(x - .5, x + .5, deep, foot + .15, -v, v, '#7f7c72'); }
  return range(n - 1, i => { const x = lerp(x0, x1, (i + 1) / n); return [x - .5, x + .5]; });
}
