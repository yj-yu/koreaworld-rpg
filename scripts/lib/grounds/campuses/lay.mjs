// Lays things on one campus: finds a free place, takes its ground, keeps the list. Everything is asked twice, of the squares of the campus and of the national tiles.
import { boxOf } from '../../../../public/grounds/campuses/format.js';
import { hash } from '../../../../public/nature/kit.js';
import { landAt } from '../../../bake-salt-pans.mjs';
import { centroid } from '../shapes.mjs';
import { edgesOf } from './gate.mjs';
import { BUILT, FREE, KEEP, OUT, ROAD, SPORT, TAKEN } from './raster.mjs';

const WOODS = 1;       // land cover: the game has trees there
const TREE = { room: .8, apart: 7, most: 7, longest: 40 }; // metres of free ground round a trunk, between two trees; trees and metres of one row
const TRIES = 260;     // places looked at for one thing

export const facing = (nx, nz) => Math.atan2(nx, nz);

export function createLay(campus, seen, { open, openRect }) {
  const { raster } = seen;
  const [mx, mz] = centroid(campus.points);
  const things = [];
  const seed = k => hash(Math.round(mx), Math.round(mz), 300 + k);
  const edges = edgesOf(campus.points);
  const woods = (x, z) => landAt(x, z)?.cover === WOODS;

  /** A thing where it is, if its ground is free: { ...thing } or null. gap: metres round it. over: it hangs over ground that others may take */
  function put(kind, x, z, yaw, more = {}, { gap = .4, pass, sure = false, over = false } = {}) {
    const thing = { kind, x, z, yaw, look: Math.floor(hash(Math.round(x * 4), Math.round(z * 4), 7) * 16), ...more };
    const [w, d] = boxOf(thing);
    if (!sure) {
      if (!raster.rect(x, z, yaw, w, d, gap, pass)) return null;
      if (!openRect(x, z, yaw, w, d)) return null;
    }
    things.push(thing);
    if (over) return thing;
    const [s, c] = [Math.sin(yaw), Math.cos(yaw)];
    const half = Math.max(w, d) / 2 - Math.min(w, d) / 2;
    const [ux, uz] = w >= d ? [c, -s] : [s, c];
    raster.segment([x - ux * half, z - uz * half], [x + ux * half, z + uz * half], Math.min(w, d) / 2 + gap + .3, TAKEN);
    return thing;
  }

  /** The first of several places: [[x, z, yaw] ...] */
  function first(kind, list, more, how) {
    for (const [x, z, yaw] of list) {
      const t = put(kind, x, z, yaw, more, how);
      if (t) return t;
    }
    return null;
  }

  /**
   * The best free place anywhere on the campus. cost(x, z): less is better, null: not here. turns: yaws to try, or (x, z) => yaws
   * near: [x, z, r] limits it to a circle
   */
  function seek(kind, more, cost, turns, { near, step = 4, ...how } = {}) {
    const [x0, z0, x1, z1] = near ? [near[0] - near[2], near[1] - near[2], near[0] + near[2], near[1] + near[2]] : raster.box;
    const pitch = Math.max(step, Math.sqrt((x1 - x0) * (z1 - z0) / 6000));
    const list = [];
    for (let x = x0 + pitch / 2; x < x1; x += pitch) {
      for (let z = z0 + pitch / 2; z < z1; z += pitch) {
        if (raster.at(x, z) !== FREE) continue;
        const c = cost(x, z);
        if (c !== null) list.push([c, x, z]);
      }
    }
    list.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
    for (const [, x, z] of list.slice(0, TRIES)) {
      for (const yaw of typeof turns === 'function' ? turns(x, z) : turns) {
        const t = put(kind, x, z, yaw, more, how);
        if (t) return t;
      }
    }
    return null;
  }

  const treeAt = (x, z, pass) => raster.rect(x, z, 0, TREE.room * 2, TREE.room * 2, 0, pass)
    && [0, 1, 2, 3, 4, 5, 6, 7].every(k => raster.at(x + 2.2 * Math.cos(k * Math.PI / 4), z + 2.2 * Math.sin(k * Math.PI / 4)) !== BUILT)
    && !woods(x, z) && open(x, z, TREE.room);

  /** Trees along a line from a to b, in rows without a gap. Answers how many */
  function trees(a, b, tree, { apart = TREE.apart, most = Infinity, pass } = {}) {
    const long = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.floor(long / apart) + 1;
    const [ux, uz] = [(b[0] - a[0]) / (long || 1), (b[1] - a[1]) / (long || 1)];
    const from = (long - (n - 1) * apart) / 2;
    let [run, count] = [[], 0];
    const close = () => {
      if (run.length) {
        const [p, q] = [run[0], run.at(-1)];
        const [x, z] = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
        put('row', x, z, Math.atan2(-uz, ux), { long: (run.length - 1) * apart, count: run.length, tree }, { sure: true, gap: .2 });
        count += run.length;
      }
      run = [];
    };
    for (let i = 0; i < n && count + run.length < most; i++) {
      const p = [a[0] + ux * (from + i * apart), a[1] + uz * (from + i * apart)];
      if (treeAt(...p, pass)) run.push(p);
      else close();
      if (run.length === TREE.most || run.length * apart > TREE.longest) close();
    }
    close();
    return count;
  }

  /** Trees round the campus, metres inside its outline */
  function hedge(tree, { inset = 2.4, apart = 8, most = 26 } = {}) {
    let left = most;
    const long = edges.reduce((s, e) => s + e.long, 0);
    const wide = Math.max(apart, long / (most * 1.6));
    for (const e of [...edges].sort((p, q) => q.long - p.long)) {
      if (e.long < 6 || left <= 0) continue;
      const at = t => [e.a[0] + e.ux * t + e.nx * inset, e.a[1] + e.uz * t + e.nz * inset];
      left -= trees(at(2.5), at(e.long - 2.5), tree, { apart: wide, most: left });
    }
    return most - left;
  }

  /** Metres to the nearest outline */
  const toEdge = (x, z) => edges.reduce((m, e) => {
    const t = Math.max(0, Math.min(e.long, (x - e.a[0]) * e.ux + (z - e.a[1]) * e.uz));
    return Math.min(m, Math.hypot(e.a[0] + e.ux * t - x, e.a[1] + e.uz * t - z));
  }, Infinity);
  /** The yaw that looks away from the nearest outline, and those across it */
  function inwards(x, z) {
    let best = null;
    for (const e of edges) {
      const t = Math.max(0, Math.min(e.long, (x - e.a[0]) * e.ux + (z - e.a[1]) * e.uz));
      const d = Math.hypot(e.a[0] + e.ux * t - x, e.a[1] + e.uz * t - z);
      if (!best || d < best.d) best = { d, yaw: facing(e.nx, e.nz) };
    }
    return [best.yaw];
  }

  return { campus, seen, raster, things, seed, edges, middle: [mx, mz], put, first, seek, trees, hedge, toEdge, inwards, woods };
}

export { BUILT, FREE, KEEP, OUT, ROAD, SPORT, TAKEN };
