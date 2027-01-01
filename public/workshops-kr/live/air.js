// What rises at the crafts: smoke and flames of the kilns, steam of bark, rice and the still, the fire of the forge. The quads and their mesh are those of the retreats.
// ESTIMATED: how dense the smoke is; it is thickest while the kiln is stoked at the start.
import { FIRE, GLOW } from '../../industry/air.js';
import { puffs } from '../../retreats/live/air.js';
import { steam } from '../../retreats/vapour.js';
import { STILL } from '../ferment/still.js';
import { HEARTH } from '../fire/forge.js';
import { SPEC, middleOf } from '../fire/kiln.js';
import { FIREHOLE, LID } from '../paper/bark.js';

const BOILING = 98;
const COOKED = 70; // degrees of rice that has just left the steamer

function flames(list, x, y, z, size, n) {
  for (let i = 0; i < n; i++) list.push([FIRE, x, y, z, size, 1, i / n, .55 + .1 * (i % 3)]);
  list.push([GLOW, x, y + size, z, size * 7, .9, .3, 1]);
}

function kiln(p, state, list, kind) {
  const [phase, chamber, heat] = state.split(' ');
  if (phase !== 'fire') return;
  const { half, high, long } = SPEC[kind];
  const { spot } = p;
  const at = (u, y, v) => { const [x, z] = spot.point(u, v); return [x, spot.y + spot.floor(v) + y, z]; };
  const thick = +heat < 6 ? .75 : .5;
  puffs(list, ...at(0, 1.7, -long / 2 - .25), .34, thick, 12, 11);
  const c = +chamber;
  if (!c) {
    flames(list, ...at(0, .3, long / 2 + .12), .22, 7);
    puffs(list, ...at(0, .9, long / 2 + .2), .16, .3, 4, 5);
    return;
  }
  // flames lick out of the side holes that are being stoked, smoke seeps from the crown above them
  const v = middleOf(kind, c);
  for (const [u, s] of kind === 'kiln' ? [[half + .1, .15]] : [[half, .09], [-half, .09]]) flames(list, ...at(u, high * .4, v), s, 5);
  puffs(list, ...at(0, high, v), .15, .3, 4, 5);
}

/** Emitters of one piece in world metres, as rising() of public/retreats/live/air.js */
export function rising(p, state, air, H, list) {
  if (!p.spot) return;
  const at = (u, y, v) => { const [x, z] = p.spot.point(u, v); return [x, p.spot.y + y, z]; };
  const cloud = celsius => steam(celsius, air.celsius, air);
  switch (p.role) {
    case 'kiln': return kiln(p, state, list, 'kiln');
    case 'tunnel': return kiln(p, state, list, 'onggi');
    case 'steamer':
      if (state !== 'steam') return;
      for (const u of [-1.1, 0, 1.1]) puffs(list, ...at(u, LID, 0), .2, .9 * cloud(BOILING), 5, 4);
      flames(list, ...at(0, FIREHOLE.y, .84), .09, 4);
      return;
    case 'still':
      if (!state) return;
      flames(list, ...at(STILL.u, .24, STILL.v + .6), .08, 4);
      puffs(list, ...at(STILL.u, STILL.water, STILL.v), .1, .35 * cloud(BOILING / 2), 3, 1.6);
      return;
    case 'brew':
      if (state === 'rice' || state === 'brew') for (const u of [-.2, .45, 1.1]) puffs(list, ...at(u, .2, .85), .12, .7 * cloud(COOKED), 4, 1.8);
      return;
    case 'forge':
      if (!state) return;
      flames(list, ...at(HEARTH.u, HEARTH.top + .06, HEARTH.v), .13, 6);
      puffs(list, ...at(HEARTH.u, 4.05, HEARTH.v), .16, .22, 4, 5);
  }
}
