// The playgrounds of the map outside Seoul, 어린이 놀이터: the surface in its real outline, play equipment, benches, fence and sign. A site module, see public/nature/index.js.
//   MEASURED: position and outline (OpenStreetMap leisure=playground through Overture, ODbL). ESTIMATED: everything else, see scripts/bake-grounds-playgrounds.mjs.
//   surface.js ground    fence.js fence    equipment.js sizes and free space    shapes.js, nature/play-parks.js the pieces    real.js for the layers that guess
//   Every deck, piece, run of fence and part of a surface is a site of its own, so that the nearest ones are drawn first.
import { hash } from '../../nature/kit.js';
import { GYM, GYMS, SETS, TIMB, frame as stand, monkey, notice, rider, sandpit, seat, seesaw, structure, swings } from '../../nature/play-parks.js';
import { frame } from '../../countryside/hill/frame.js';
import { LIFT } from '../drape.js';
import { PIECES } from './equipment.js';
import { buildFence, runsOf, spansOf } from './fence.js';
import { store } from './real.js';
import { bars, dome, logs, pergola, roundabout } from './shapes.js';
import { buildSurface, partsOf } from './surface.js';

export const id = 'playgrounds';
export const R = 130;
export const FINE = 28;

const PATCHED = { tower: 2.4, castle: 3, fort: 3.4, swings: 2.2, seesaw: 1.7, roundabout: 2.2, dome: 2.4, ladder: 1.9 }; // radius of the second colour under a piece

/** All sites of a playground. Made once, so they stay the same objects */
export function sitesOf(play) {
  const colours = SETS[Math.floor(hash(play.seed, 1, 13) * SETS.length)];
  const [s, c] = [Math.sin(play.yaw), Math.cos(play.yaw)];
  const world = (u, v) => ({ x: play.x + c * u + s * v, z: play.z - s * u + c * v });
  const key = `${Math.round(play.x)},${Math.round(play.z)}`;
  const out = [];
  const add = (k, site) => out.push({ yaw: play.yaw, play, colours, seed: play.seed + 7 * out.length, ...site, k: `${key},${k}` });
  const patches = play.pieces.filter(p => PATCHED[p.name]).map(p => ({ u: p.u, v: p.v, r: PATCHED[p.name] }));
  const parts = partsOf(play.local);
  for (let part = 0; part < parts; part++) add('s' + part, { kind: 'surface', x: play.x, z: play.z, r: play.r, part, parts, patches });
  if (play.fence) {
    runsOf(spansOf(play.local, play.entrance)).forEach((spans, i) => {
      const all = spans.flat();
      const [u, v] = [0, 1].map(k => (Math.min(...all.map(p => p[k])) + Math.max(...all.map(p => p[k]))) / 2);
      const r = Math.max(...all.map(p => Math.hypot(p[0] - u, p[1] - v)));
      add('f' + i, { kind: 'fence', ...world(u, v), r: r + .5, spans: spans.map(e => e.map(p => [p[0] - u, p[1] - v])) });
    });
  }
  play.pieces.forEach((p, i) => {
    const { box, towers = [null] } = PIECES[p.name];
    const r = Math.max(...[0, 1].flatMap(a => [2, 3].map(b => Math.hypot(box[a], box[b]))));
    towers.forEach((layout, k) => add(`${i}.${k}`, { kind: p.name, piece: i, ...world(p.u, p.v), yaw: play.yaw + p.q * Math.PI / 2, r, layout, seed: play.seed + i }));
  });
  return out;
}

/** Which seats of a pair of swings are drawn with the children on them (countryside/people/crews/visitors/playgrounds.js): 1 the left, 2 the right one.
 *  mine: the seat that the player is on (public/uses/play/swing.js) */
const taken = site => (site.play.riding?.[site.piece] || 0) | (site.play.mine?.[site.piece] || 0);

export function sites(_, x, z, r) {
  const out = [];
  for (const play of store.near(x, z, r)) {
    for (const s of play.sites ||= sitesOf(play)) {
      if (Math.hypot(s.x - x, s.z - z) >= r + s.r) continue;
      if (s.kind === 'swings') s.version = taken(s);
      out.push(s);
    }
  }
  return out;
}

const BUILD = {
  swings: (W, s) => swings(W, 0, 0, 0, s.colours, s.seed, false, taken(s)),
  seesaw: (W, s) => seesaw(W, 0, 0, 0, s.colours, s.seed),
  rider: (W, s) => rider(W, 0, 0, 0, s.colours, hash(s.seed, 2, 13)),
  ladder: (W, s) => monkey(W, 0, 0, 0, s.colours),
  sandpit: (W, s) => sandpit(W, 0, 0, 0, s.colours, s.seed),
  seat: (W, s) => seat(stand(W, 0, 0, 0), 0, 0, 0, TIMB[s.play.seed % TIMB.length]),
  notice: (W, s, out) => notice(stand(W, 0, 0, 0), out, s.colours),
  machine: (W, s) => GYMS[s.seed % GYMS.length](stand(W, 0, 0, 0), GYM[s.play.seed % GYM.length]),
  dome: (W, s) => dome(stand(W, 0, 0, 0), s.colours),
  roundabout: (W, s) => roundabout(stand(W, 0, 0, 0), s.colours),
  bars: (W, s) => bars(stand(W, 0, 0, 0), s.colours),
  logs: (W, s) => logs(stand(W, 0, 0, 0), s.seed),
  pergola: (W, s) => pergola(stand(W, 0, 0, 0), TIMB[s.play.seed % TIMB.length]),
};

export function* build(site, env, out) {
  const f = frame(site, env);
  if (site.kind === 'surface') {
    yield* buildSurface(site, f, out);
    return;
  }
  if (site.kind === 'fence') {
    yield* buildFence(site, f, out);
    return;
  }
  // something of the game stands here that the bake did not know
  if (!site.layout) {
    const absent = !f.free(0, 0, .1);
    site.play.pieces[site.piece].absent = absent;
    if (absent) return;
  }
  const W = {
    f: out.far, n: out.near, x: site.x, z: site.z, yaw: site.yaw,
    ground: (x, z) => env.H(x, z) + LIFT,
    solid: (x, z, r, top) => out.solid(x, z, r, top),
  };
  if (site.layout) yield* structure(W, 0, 0, 0, site.layout, site.colours, site.seed);
  else BUILD[site.kind](W, site, out);
}
