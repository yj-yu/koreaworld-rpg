// Puts the buildings on the ground: the field hut, and what stands at the edge of a village.
import { hash } from '../../nature/kit.js';
import { bed, besideRoad, clear, frame } from './ground.js';
import { BARN, HUT, MILL, STORE, grainStore, hut as cabin, riceMill, tobaccoBarn } from './shapes-buildings.js';

/** Level of the floor over a rectangle, and how deep the footing has to go: { y, deep }, or null where it is too steep or taken */
function footing(env, f, w, d, most) {
  const ground = bed(env, f, w, d);
  if (ground.fall > most || !clear(env, f, w, d)) return null;
  const y = ground.hi + .06;
  return { y, deep: y - ground.lo };
}

/** Round blocks along a rectangle, close enough that nobody walks between them */
function wall(out, f, w, d, top) {
  const r = Math.min(w, d) / 2;
  const n = Math.ceil((Math.max(w, d) - 2 * r) / r);
  for (let k = 0; k <= n; k++) {
    const t = (k / n - .5) * (Math.max(w, d) - 2 * r);
    out.solid(...(w > d ? f.at(t, 0) : f.at(0, t)), r, top);
  }
}

export function* hut(site, env, out) {
  const road = besideRoad(env, site.x, site.z, 40);
  const f = frame(site.x, site.z, road ? Math.atan2(road.x - site.x, road.z - site.z) : site.yaw);
  const { w, d, h } = HUT;
  const ground = bed(env, f, w, d + 3.4);
  if (ground.fall > 1.1 || !clear(env, f, w, d + 1.7, 0, .8)) return;
  yield;
  const y = ground.hi + .28;
  const lit = hash(site.seed, 1) < .3 && env.hour > 16 && env.hour < 22.5; // farmers go home for the night
  cabin(out.far.at(site.x, y, site.z, f.yaw), out.near.at(site.x, y, site.z, f.yaw), site.seed, y - ground.lo, lit);
  wall(out, f, w, d, y + h);
}

const VILLAGE = {
  barn: { ...BARN, most: 1.2, draw: tobaccoBarn },
  mill: { ...MILL, most: 1.1, draw: riceMill, sign: '정미소', at: [1.7, 2.35, .85, .5], col: [.55, .13, .1] },
  store: { ...STORE, most: 1.1, draw: grainStore, sign: '양곡창고', at: [0, 3.62, 1.5, .55], col: [.13, .3, .2] },
};

export function* village(site, env, out) {
  const { w, d, h, most, draw, sign, at, col } = VILLAGE[site.kind];
  const f = frame(site.x, site.z, site.yaw);
  const base = footing(env, f, w, d, most);
  yield;
  if (!base) return;
  const { y, deep } = base;
  draw(out.far.at(site.x, y, site.z, f.yaw), out.near.at(site.x, y, site.z, f.yaw), site.seed, deep);
  wall(out, f, w, d, y + h);
  if (sign) {
    const [u, up, half, tall] = at;
    out.text(sign, ...f.at(u, d / 2 + .08), Math.sin(f.yaw), Math.cos(f.yaw), half, y + up, tall, col);
  }
}
