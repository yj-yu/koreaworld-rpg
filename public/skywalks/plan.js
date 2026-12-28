// The frame of one bridge on the ground of the game: how high its ends, deck, towers and cables are. Lengths come from the table. Heights over the water or
// the gorge, slopes, sags and what is marked `est` there are estimates by the usual proportions of such bridges, because the ground of the game is smoother
// than a real gorge. t runs along the bridge from its middle, metres.
import { catenary } from './cable.js';
import { fitValley, onLine } from './fit.js';
import { layStairs } from './stairs.js';

const { PI, abs, max, min, sin } = Math;
const CLEAR = 2.4; // metres between the deck and whatever ground lies under it
const STEEP = .08; // slope of the chord from end to end that people still find comfortable

/** Suspended spans [from, to] and the places of the towers */
function spansOf({ form, len, main, side }) {
  const half = len / 2;
  if (form === 'one') return { spans: [[-half, 0], [0, half]], towers: [0] };
  if (form === 'none') return { spans: [[-half, half]], towers: [] };
  const m = (main || len * .62) / 2, out = side ? m + side : half;
  return { spans: [[-out, -m], [-m, m], [m, out]], towers: [-m, m] };
}

/** Heights of the deck between the ends y0 and y1 */
function deckLine(b, y0, y1) {
  const half = b.len / 2;
  if (b.form === 'none') return catenary(-half, y0, half, y1, b.len / 25);
  const rise = min(4.5, b.len / 90);
  return t => y0 + (y1 - y0) * (t + half) / b.len + rise * (1 - (t / half) ** 2);
}

function levels(b, line, ground, wet) {
  const half = b.len / 2, h = t => ground(...onLine(line, t)), under = [];
  for (let t = -half * .92; t <= half * .92; t += 4) under.push([t, h(t)]);
  const lake = b.lake || wet(line.x, line.z);
  // a bridge over a lake or a river is raised over the water, one over a gorge starts at the rims
  const hang = b.form === 'none' ? b.len / 25 : 0, level = lake ? h(0) + 5 + b.len / 100 + hang : -Infinity;
  let y0 = max(h(-half) + .3, level), y1 = max(h(half) + .3, level);
  const most = b.len * STEEP;
  if (y1 - y0 > most) y0 = y1 - most; else if (y0 - y1 > most) y1 = y0 - most;
  const deck = deckLine(b, y0, y1);
  let lift = 0;
  for (const [t, g] of under) lift = max(lift, g + CLEAR - deck(t));
  return [y0 + lift, y1 + lift];
}

function cablesOf(b, spans, towers, deck, ground) {
  const half = b.len / 2, out = spans.at(-1)[1], hw = b.w / 2;
  if (!towers.length) return [];
  const foot = towers.map(ground), reach = towers.length > 1 ? towers[1] * 2 : half;
  const top = towers.map((t, i) => max(b.tower ? foot[i] + b.tower : 0, deck(t) + reach / (towers.length > 1 ? 9 : 5.5) + 2.5));
  const anchor = e => (b.side ? [e * out, deck(e * out) + .4] : [e * (half + 9), max(ground(e * (half + 9)), deck(e * half) - 6)]);
  const side = (t, y, e) => {
    const [t1, y1] = anchor(e), sag = abs(t1 - t) / (towers.length > 1 ? 40 : 14);
    return e > 0 ? { t0: t, t1, y: catenary(t, y, t1, y1, sag) } : { t0: t1, t1: t, y: catenary(t1, y1, t, y, sag) };
  };
  const cables = [side(towers[0], top[0], -1), side(towers.at(-1), top.at(-1), 1)];
  if (towers.length > 1) cables.push({ t0: towers[0], t1: towers[1], y: catenary(towers[0], top[0], towers[1], top[1], (top[0] + top[1]) / 2 - deck(0) - 1.6) });
  return Object.assign(cables, { top, foot, off: hw + .25 });
}

/** Everything the shapes need. ground(x, z) heights, wet(x, z): water */
export function planBridge(b, ground, wet) {
  const line = 'yaw' in b ? { x: b.x, z: b.z, yaw: b.yaw } : fitValley(b, ground, { reach: b.reach });
  const half = b.len / 2, under = (t, s = 0) => ground(...onLine(line, t, s));
  const [y0, y1] = levels(b, line, ground, wet), deck = deckLine(b, y0, y1), { spans, towers } = spansOf(b);
  const swing = t => { for (const [a, c] of spans) if (t > a && t < c) return sin(PI * (t - a) / (c - a)); return 0; };
  const stairs = [-1, 1].map(e => layStairs(b, e, e < 0 ? y0 : y1, under));
  const piers = [];
  for (let t = spans.at(-1)[1] + 20; t < half - 6; t += 20) piers.push(-t, t); // the part of a long sea bridge that is no suspension bridge
  return { b, line, half, deck, under, spans, towers, swing, stairs, piers, cables: cablesOf(b, spans, towers, deck, under), main: max(...spans.map(([a, c]) => c - a)) };
}
