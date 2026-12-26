// Puts the seasons of the paddies on the ground: setting out in May and June, scarecrows over ripe rice, the harvest and the sheaves after it.
import { hash } from '../../nature/kit.js';
import { clear, frame } from './ground.js';
import { combine, transplanter } from './shapes-machines.js';
import { TRAY, birdTape, bulkBag, cane, emptyTrays, hawk, mats, rick, scarecrow, stook } from './shapes-paddy.js';

/** Both sculptures moved to (u, v) of a frame, onto the ground there */
function place(env, out, f, u, v, turn = 0, lift = 0) {
  const [x, z] = f.at(u, v);
  const y = env.H(x, z) + lift;
  return { x, y, z, far: out.far.at(x, y, z, f.yaw + turn), near: out.near.at(x, y, z, f.yaw + turn) };
}

export function* planting(site, env, out) {
  const f = frame(site.x, site.z, site.yaw);
  const working = env.hour > 8 && env.hour < 18;
  if (clear(env, f, 3.4, 2.4, -3)) {
    const p = place(env, out, f, -3, 0, Math.PI / 2 + .12 * (hash(site.seed, 1) - .5), -.03);
    transplanter(p.far, p.near, site.seed, working);
    for (const u of [-.8, .5]) out.solid(...f.at(-3 + u, 0), .6, p.y + 1.1);
    yield;
  }
  // mats in blocks of four by three trays along the dike, so that a hand reaches each
  const l = 4 * TRAY[0];
  const blocks = 1 + Math.floor(hash(site.seed, 2) * 2);
  for (let k = 0; k < blocks; k++) {
    const u = .4 + k * (l + .35);
    if (!clear(env, f, l, 1, u)) continue;
    const p = place(env, out, f, u, -.1, 0, .02);
    mats(p.far, p.near, 4, 3, site.seed + k);
    yield;
  }
  const colour = [[.13, .13, .14], [.75, .34, .12], [.2, .4, .3]][site.seed % 3];
  for (let k = 0; k < 4; k++) {
    const u = 4.6 + (k % 2) * .72;
    const v = -.3 + (k >> 1) * .44;
    if (!env.free(...f.at(u, v), .4)) continue;
    emptyTrays(place(env, out, f, u, v, .12 * (hash(site.seed, k, 3) - .5)).far, 12 + Math.floor(28 * hash(site.seed, k, 4)), colour);
  }
}

export function* harvest(site, env, out) {
  const f = frame(site.x, site.z, site.yaw + .3 * (hash(site.seed, 1) - .5));
  if (clear(env, f, 2.1, 4.6)) {
    const p = place(env, out, f, 0, 0);
    combine(p.far, p.near, site.seed);
    for (const v of [-1.1, .1, 1.3]) out.solid(...f.at(0, v), .9, p.y + 1.9);
  }
  yield;
  const bags = Math.floor(hash(site.seed, 2) * 4);
  for (let k = 0; k < bags; k++) {
    const u = 2.6 + (k >> 1) * 1.25;
    const v = -.7 + (k % 2) * 1.3;
    if (!env.free(...f.at(u, v), .7)) continue;
    const p = place(env, out, f, u, v, .3 * (hash(site.seed, k, 3) - .5), -.03);
    bulkBag(p.far, p.near, k < bags - 1 || hash(site.seed, 4) < .5);
    out.solid(p.x, p.z, .5, p.y + 1);
  }
}

export function* scarecrows(site, env, out) {
  const f = frame(site.x, site.z, site.yaw);
  const count = 1 + Math.floor(hash(site.seed, 1) * 3);
  for (let k = 0; k < count; k++) {
    const u = (k - (count - 1) / 2) * 5.4 + 1.2 * (hash(site.seed, k, 2) - .5);
    const v = 2.4 * (hash(site.seed, k, 3) - .5) + 1.4;
    if (!env.free(...f.at(u, v), .4)) continue;
    const p = place(env, out, f, u, v, .9 * (hash(site.seed, k, 4) - .5));
    scarecrow(p.far, p.near, site.seed + k * 13);
    out.solid(p.x, p.z, .15, p.y + 1.7);
    yield;
  }
  const h = 1.25;
  const canes = [-7.2, -2.4, 2.4, 7.2].map(u => {
    const [x, z] = f.at(u, -.9);
    return { x, y: env.H(x, z), z, u, ok: env.free(x, z, .3) };
  });
  for (const [k, c] of canes.entries()) {
    if (!c.ok) continue;
    cane(out.near.at(c.x, c.y, c.z, f.yaw), h);
    const next = canes[k + 1];
    if (next?.ok) birdTape(out.near, [next.u - c.u, next.y - c.y, 0], h);
  }
  yield;
  if (hash(site.seed, 5) < .45 && env.free(...f.at(0, -2.6), .4)) hawk(place(env, out, f, 0, -2.6, hash(site.seed, 6) * 6).far, 4.2);
}

export function* sheaves(site, env, out) {
  const f = frame(site.x, site.z, site.yaw);
  const stacked = hash(site.seed, 1) < .4;
  if (stacked && clear(env, f, 2.6, 2.6, -3.6)) {
    const p = place(env, out, f, -3.6, 0);
    rick(p.far, p.near, site.seed);
    out.solid(p.x, p.z, 1.1, p.y + 2.3);
  }
  yield;
  for (let k = 0; k < 8; k++) {
    const u = (stacked ? -.6 : -4.6) + (k >> 1) * (stacked ? 1.7 : 2.7);
    const v = (k % 2 ? 1 : -1) * 1.15 + .5 * (hash(site.seed, k, 2) - .5);
    if (hash(site.seed, k, 3) < .2 || !env.free(...f.at(u, v), .5)) continue;
    const p = place(env, out, f, u, v, hash(site.seed, k, 4) * 6);
    // the ones beyond the first four are only drawn from near
    if (k < 4) stook(p.far, p.near, site.seed + k);
    else stook(p.near, p.near, site.seed + k);
    yield;
  }
}
