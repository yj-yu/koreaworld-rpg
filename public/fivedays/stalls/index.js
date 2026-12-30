// Builds one stall, or one lorry, from its pitch: finds the ground under it and hands the shapes a frame to draw in.
import { boxes, lorry } from './lorry.js';
import { chicks } from './chicks.js';
import { clothes } from './cloth.js';
import { cover, folded } from './cover.js';
import { greens } from './greens.js';
import { KINDS } from '../kinds.js';
import { cakes, sauce, soup, sweets, tofu } from './kitchen.js';
import { herbs, seedlings } from './plants.js';
import { popper } from './popper.js';
import { fruit, garlic, grain, pepper } from './produce.js';
import { dried, fish, jeotgal } from './seafood.js';
import { baskets, hardware, pots, shoes } from './wares.js';

export const SHAPES = { baskets, cakes, chicks, clothes, dried, fish, fruit, garlic, grain, greens, hardware, herbs, jeotgal, pepper, popper, pots, sauce, seedlings, shoes, soup, sweets, tofu };
const STEEP = .8; // metres of height under one stall

/** The frame of a pitch: x along the counter, +z to the customers, foot at the highest ground under it. null where it is too steep */
export function hand(pitch, seed, env, out, [halfX, halfZ] = [1.3, .9]) {
  const [s, c] = [Math.sin(pitch.yaw), Math.cos(pitch.yaw)];
  const point = (a, b) => [pitch.x + c * a + s * b, pitch.z - s * a + c * b];
  const heights = [[0, 0], [-halfX, -halfZ], [halfX, -halfZ], [halfX, halfZ], [-halfX, halfZ]].map(([a, b]) => env.H(...point(a, b)));
  const y = Math.max(...heights);
  const drop = y - Math.min(...heights);
  if (!(drop < STEEP)) return null;
  return {
    y, seed, drop, point,
    far: out.far.at(pitch.x, y, pitch.z, pitch.yaw),
    near: out.near.at(pitch.x, y, pitch.z, pitch.yaw),
    solid(a, b, r, top) { out.solid(...point(a, b), r, y + top); },
    text(words, a, b, half, foot, size, col) { out.text(words, ...point(a, b), s, c, half, y + foot, size, col); },
  };
}

/** One step of the sculptor for every part, so that the work of a frame stays short */
export function* buildStall({ pitch, trader, state, market }, env, out) {
  const h = hand(pitch, trader.seed, env, out);
  if (!h) return;
  const { kind } = trader;
  const { cover: over } = KINDS[kind];
  if (state.phase === 'unload' || state.phase === 'pack') {
    boxes(h, kind === 'greens' ? 1 : 5);
    yield;
    folded(h, over);
    return;
  }
  cover(h, over);
  yield;
  if (state.phase === 'frame') boxes(h, kind === 'greens' ? 1 : 4);
  else SHAPES[kind](h, { month: market.now.month, day: market.now.day, region: market, goods: state.goods });
}

export function* buildLorry({ pitch, seed, full }, env, out) {
  const h = hand(pitch, seed, env, out, [.8, 2.4]);
  if (h) lorry(h, full);
}
