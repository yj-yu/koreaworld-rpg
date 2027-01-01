// Charging bays for electric cars: painted bays, a post at the head of each, wheel stops, a sign. The cars drive in from +z.
// MEASURED: place, how many bays where the map has it. ESTIMATED: the rest; bays of 2.5 by 5 m (주차장법 시행규칙, article 3), posts 1.8 m high.
import { tint } from '../../nature/kit.js';
import { groundStations } from '../../lib/ev-charge.js';
import { field } from '../../countryside/town/forms.js';
import { strip } from '../barriers/lay.js';
import { line, rectangle } from '../drape.js';
import { CONCRETE, DARK, GREEN, INK, STEEL, WHITE, pick } from '../standing/colours.js';

const BAY = 2.6;
const PAINT = [.33, .47, .43];
const TARMAC = [.33, .33, .34];

// Listen only while a charging site is streamed. The far part contains
// both the parking paint and the posts. A site may have finished building
// but have no room in the shared mesh on a low-memory phone.
export function registerChargers(site, env, out) {
  if (!env.shown || env.signal?.aborted || !out.coll.length) return;
  let stations = env.chargingSites;
  if (!stations) {
    stations = env.chargingSites = new Map();
    let current;
    function leave() {
      env.shown.delete(show);
      env.signal?.removeEventListener('abort', leave);
      if (groundStations.get(current) === stations) groundStations.delete(current);
      stations.clear();
      env.chargingSites = null;
    }
    function show(built, drawn) {
      for (const s of stations.values()) {
        const model = built.get(s.id);
        if (model?.coll !== s.coll) stations.delete(s.id);
        else s.visible = !!model.far.n && drawn.get(s.id) === model.far;
      }
      if (!stations.size) return leave();
      if (!current) {
        current = built;
        groundStations.set(current, stations);
      }
    }
    env.shown.add(show);
    env.signal?.addEventListener('abort', leave, { once: true });
  }
  const id = 'points:' + site.k;
  stations.set(id, { id, coll: out.coll, pads: out.evPads, visible: false });
}

/** Handset on its hook and the cable that hangs down to it */
function cable(S, x, z) {
  S.box(x, 1.02, z + .03, .06, .18, .1, INK, { bottom: true });
  const P = Array.from({ length: 6 }, (_, i) => [x + .02 * i, 1.02 - .8 * Math.sin(i / 5 * Math.PI) - .1 * i / 5, z + .05 + .02 * i]);
  for (let i = 1; i < P.length; i++) strip(S, P[i - 1], P[i], .014, [1, 0, 0], DARK);
}

export function* charger(site, f, out) {
  const { wide, deep, high, look } = site;
  const bays = Math.max(1, Math.round(wide / BAY));
  const length = deep - 1;
  const v = .5;
  const step = rectangle(out.far, f, { v, long: wide, wide: length }, TARMAC);
  yield;
  out.evPads = [];
  for (let i = 0; i < bays; i++) {
    const u = (i + .5) * BAY - wide / 2;
    rectangle(out.far, f, { u, v: v + .3, long: BAY - .5, wide: length - 1.4, lift: .09 }, PAINT, step);
    const [x, z] = f.world(u, v + .3);
    out.evPads.push({ x, z, y: f.ground(u, v + .3) });
  }
  yield;
  for (let i = 0; i <= bays; i++) line(out.far, f, [[i * BAY - wide / 2, v - length / 2], [i * BAY - wide / 2, v + length / 2]], .11, WHITE, { step });
  yield;
  const body = pick([[.8, .81, .8], [.7, .74, .76], [.32, .36, .38]], look);
  const band = pick([[.2, .5, .52], GREEN, [.25, .42, .6]], look >> 2);
  const back = -deep / 2 + .35;
  for (let i = 0; i < bays; i++) {
    const u = (i + .5) * BAY - wide / 2;
    for (const S of [out.far, out.near]) f.put(S, u, back);
    out.far.box(0, -.3, 0, .6, .42, .4, CONCRETE);
    out.far.box(0, .12, 0, .42, high - .12, .26, body, { top: DARK });
    field(out.far, 0, high - .22, .134, .42, .1, band);
    out.near.mark(0, .7);
    field(out.near, -.03, 1.28, .136, .24, .18, [.45, .68, .72]);
    out.near.mark();
    field(out.near, 0, .7, .136, .3, .3, tint(body, .85));
    cable(out.near, .14, .134);
    f.solid(out, u, back, .28, high);
    f.put(out.near, u, back + 1.05);
    out.near.box(0, .04, 0, 1.6, .12, .16, [.72, .62, .24]);
    yield;
  }
  const u = wide / 2 - .12;
  for (const S of [out.far, out.near]) f.put(S, u, back);
  out.far.bar([0, -.3, 0], [0, 2.5, 0], .03, .03, 4, STEEL);
  out.far.box(0, 2, .03, .5, .5, .03, band, { bottom: true });
  const [x, z] = f.world(u, back + .05);
  out.text('전기차 충전', x, z, Math.sin(site.yaw), Math.cos(site.yaw), .22, f.ground(u, back) + 2.08, .09, WHITE);
  // a flash
  out.near.quad([-.06, 2.26, .052], [.02, 2.26, .052], [.09, 2.42, .052], [.0, 2.42, .052], WHITE).tri([-.02, 2.18, .052], [.08, 2.31, .052], [-.03, 2.27, .052], WHITE);
}
