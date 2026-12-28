// Where the water comes up: the head of the well with its valve, the pipe to the pump house, and beside it a fountain to drink from, fed by the water main.
//   No plate says how warm the water is or what is in it. ESTIMATED: all forms and sizes.
import { hash, tint } from '../../nature/kit.js';
import { frame } from '../hill/frame.js';
import { LAYER, WHITE } from '../town/forms.js';

const CONCRETE = [.65, .64, .61];
const PIPE = [.42, .5, .56];
const VALVE = [.7, .16, .13];
const SHED = [[.7, .72, .7], [.62, .56, .46], [.5, .58, .6]];
const GRANITE = [.68, .67, .63];
const DARK = [.2, .22, .24];
const UNEVEN = .7;

/** Where steam leaves the head of the well, from the middle of the place: [u, height, v] */
export const VENT = [-1.35, 1.35, .3];

export function* buildWell(site, env, out) {
  const f = frame(site, env);
  const ring = [[-1.7, -1], [1.7, -1], [1.7, 1], [-1.7, 1], [0, 0]].map(p => f.ground(...p));
  const [low, y] = [Math.min(...ring), Math.max(...ring) + .06];
  if (y - low > UNEVEN || ![[-1.3, 0], [.4, -.4], [1.5, .8]].every(([u, v]) => f.free(u, v, .5))) return;
  const [far, near] = [out.far, out.near].map(S => S.at(site.x, y, site.z, site.yaw));
  far.box(-.45, low - y - .2, -.15, 3.5, y - low + .32, 2, CONCRETE);
  const [u, h, v] = VENT;
  far.bar([u, .1, v], [u, 1.02, v], .14, .14, 7, PIPE);
  for (const t of [.45, .95]) near.bar([u, t, v], [u, t + .08, v], .22, .22, 8, tint(PIPE, .8), 2);
  far.bar([u, 1.02, v], [u, h, v], .07, .07, 6, PIPE, 1);
  // the hand wheel of the valve
  near.bar([u, .72, v], [u, .72, v + .3], .03, .03, 4, DARK).bar([u, .72, v + .28], [u, .72, v + .33], .15, .15, 8, VALVE, 2);
  yield;
  // pump house, with the pipe going in
  const shed = SHED[site.seed % SHED.length];
  far.box(.35, .1, -.35, 1.5, 1.6, 1.2, shed);
  far.box(.35, 1.7, -.35, 1.75, .1, 1.45, tint(shed, .6), { bottom: true });
  far.bar([u, .62, v], [-.7, .62, v], .07, .07, 6, PIPE).bar([-.7, .62, v], [-.7, .62, -.3], .07, .07, 6, PIPE).bar([-.75, .62, -.3], [-.38, .62, -.3], .07, .07, 6, PIPE);
  near.quad([.02, .14, .25 + LAYER], [.68, .14, .25 + LAYER], [.68, 1.5, .25 + LAYER], [.02, 1.5, .25 + LAYER], tint(shed, .75));
  near.box(.58, .8, .3, .06, .14, .06, DARK);
  near.box(.35, 1.3, .3, .8, .26, .05, [.16, .3, .42], { bottom: true });
  const [x, z] = f.world(.35, .325 + LAYER);
  out.text('온천공', x, z, Math.sin(site.yaw), Math.cos(site.yaw), .34, y + 1.345, .17, WHITE);
  f.solid(out, u, v, .25, 1.4);
  f.solid(out, .35, -.35, .75, 1.8);
  yield;
  // the fountain: a block of granite with a bowl and a spout
  const [a, b] = [1.75, .75];
  const foot = f.ground(a, b) - y;
  far.box(a, foot - .15, b, .5, .95 - foot, .5, GRANITE, { taper: 1.1 });
  near.bar([a, .8, b], [a, .83, b], .2, .2, 8, tint(GRANITE, .55), 1);
  near.bar([a, .82, b - .2], [a, 1.02, b - .2], .025, .025, 4, [.75, .75, .75]).bar([a, 1.02, b - .2], [a, .98, b - .04], .025, .025, 4, [.75, .75, .75], 1);
  near.box(a, foot - .15, b + .42, .5, .32, .3, tint(GRANITE, .9));
  if (hash(site.seed, 41) < .5) near.bar([a + .16, .8, b + .1], [a + .16, .9, b + .1], .05, .06, 6, [.85, .7, .3]);
  f.solid(out, a, b, .28, .9);
}
