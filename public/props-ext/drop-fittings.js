// Where the overhead wires of an alley pole reach a house (인입선 지지점): a galvanised angle bracket with a porcelain insulator at the end of
//   the wall, the cable drooping from it back to the wall, a conduit down the wall end to a small meter box, a coil of spare telephone cable and a
//   grey telephone distribution box further in, joined by cables clipped to the wall.
//   Where: the ends of the wires in public/app-ext/service-drops.js (p.ends), so every fitting has a wire and every wire has a fitting.
//   Clear of windows, signs, doors: a part is left out where it would touch a window of the wall (read from facade-relief.js), a house gate, or anything
//   that the other users of the box pool have there (gas pipes, meters, downpipes, outdoor units, ducts). Shop fronts and modelled facades get
//   the bracket alone. A conduit that finds no room for the meter box turns into the wall.
//   Shares, sizes and colours are estimates (추정): no public data lists them.
//   Drawing: the shared street box pool (no draw call of its own), at most MAX boxes (12 triangles each), nearest first. Nothing here is solid.
import { boxPool } from './box-pool.js';
import { hash } from './alley-life.js';
import { FACE, LINTEL, openWidth, SILL, wallClass } from './facade-relief.js';
import { schemeOf } from '../structs/house-types.js';
const MAX = 160, R = 60, NEAR = 24, KEY = 'drop-fittings';
const STEEL = [.36, .37, .37], CHINA = [.62, .6, .55], CABLE = [.022, .022, .025], GREY = [.4, .41, .4], CREAM = [.5, .49, .44], DARK = [.05, .055, .06], PIPE = [.3, .31, .3];

/** Windows of a wall as [along0, along1, y0, y1] from the point e.x, e.y, e.z of it. F, o: the face (facade-relief.js) */
export function windowRects(F, o, e, r = 1.6) {
  const x0 = F[o], z0 = F[o + 1], dx = F[o + 2] - x0, dz = F[o + 3] - z0, y0 = F[o + 4], y1 = F[o + 5], L = Math.hypot(dx, dz), u0 = F[o + 6], du = F[o + 7] - u0, v0 = F[o + 8], v1 = F[o + 9];
  const [c, ...tone] = wallClass(F[o + 17], F[o + 18], F[o + 19], 0, F[o + 20], x0, z0, y0 - F[o + 10]), scheme = c === 3 ? schemeOf(tone) : -1, H = (y1 - y0) / (v1 - v0), out = [];
  const dir = (dx * e.ux + dz * e.uz) / L, off = (x0 - e.x) * e.ux + (z0 - e.z) * e.uz;
  for (let bay = Math.floor(Math.min(u0, u0 + du)); bay <= Math.max(u0, u0 + du); bay++) {
    const gap = openWidth(c, bay, scheme), a = off + dir * (bay + gap - u0) / du * L, b = off + dir * (bay + 1 - gap - u0) / du * L;
    if (Math.max(a, b) < -r || Math.min(a, b) > r) continue;
    for (let row = Math.floor(v0); row < v1; row++) out.push([Math.min(a, b), Math.max(a, b), y0 + (row + SILL[c] - v0) * H - .06 - e.y, y0 + (row + LINTEL[c] - v0) * H - e.y]);
  }
  return out;
}

/**
 * Boxes [along, y, out, sx, sy, sz, colour, near only] at one wire end. e.y is the height of the bracket.
 * ground: height of the ground below it, minus e.y. blocked: rectangles nothing may touch. plain: the bracket alone.
 */
export function dropBoxes(e, ground, blocked, plain, seed) {
  const B = [], put = (t, y, o, sx, sy, sz, c, near = 0) => B.push([t, y, o, sx, sy, sz, c, near]), rnd = k => hash(seed, 160 + k);
  const free = (t, y, w, h) => t - w / 2 > -.115 && t + w / 2 < e.L - .2 && !blocked.some(q => t + w / 2 > q[0] && t - w / 2 < q[1] && y + h / 2 > q[2] && y - h / 2 < q[3]);
  put(0, 0, .16, .04, .04, .32, STEEL);                        // arm
  put(0, -.02, .006, .07, .24, .012, STEEL, 1);                // wall plate
  put(0, .06, .3, .055, .08, .055, CHINA);                     // insulator
  put(0, -.12, .285, .02, .26, .02, CABLE, 1);                 // the cable hangs down from it
  put(0, -.24, .15, .02, .02, .28, CABLE);                     // and comes back to the wall in a drip loop
  put(0, -.24, .02, .06, .07, .04, DARK, 1);                   // sleeve
  if (plain) return B;
  // conduit down the wall end; the meter box hangs at 1.8 m
  const foot = ground + 1.62, low = foot + .36;
  if (low < -1.2 && free(0, (low - .3) / 2, .05, -.3 - low)) {
    put(0, (low - .28) / 2, .03, .034, -.28 - low, .034, PIPE);
    const w = .2, t = Math.max(0, w / 2 - .1);
    for (let y = -.9; y > low + .2; y -= 1.5) put(0, y, .022, .075, .025, .04, STEEL, 1);
    if (free(t, foot + .18, w, .36)) {
      put(t, foot + .18, .065, w, .36, .13, CREAM);
      put(t, foot + .22, .131, .11, .1, .006, DARK, 1);
    } else put(0, low + .02, .03, .055, .07, .06, STEEL);
  }
  // telephone side: cables along the slab to a box, with a coil on the way
  const y = -.02, box = .92 + .3 * rnd(0);
  if (!free(box, y, .28, .4) || !free((box + .06) / 2, -.2, box - .16, .06)) return B;
  put(box / 2, -.2, .02, box, .022, .022, CABLE);
  put(box / 2 + .04, -.232, .015, box - .06, .014, .014, CABLE, 1);
  put(box, y, .06, .25, .34, .11, GREY);
  put(box, y + .176, .07, .27, .014, .14, STEEL, 1);          // rain lid
  put(box + .085, y, .117, .016, .05, .006, DARK, 1);         // lock
  if (rnd(1) < .75 && free(.45, y, .4, .4)) put(.45, y - .02, .05, .4, .37 + .06 * rnd(2), .0273, CABLE);
  return B;
}

export function createDropFittings({ THREE }, scene, relief) {
  const G = () => globalThis.__game, PM = new Float32Array(MAX * 16), PC = new Float32Array(MAX * 3), M = new THREE.Matrix4(), T = new THREE.Matrix4();
  const stats = scene.userData.dropFittings = { ends: [], boxes: 0, ms: 0 };
  let pool = null, key = '', dead = false;
  // the wall face with its middle at the middle of the wall of this end, null when there is none near it
  function face(e, F) {
    const x = e.x + e.ux * (e.L / 2 - .12), z = e.z + e.uz * (e.L / 2 - .12);
    let best = -1;
    for (let o = 0; o < F.length; o += FACE) if (Math.abs((F[o] + F[o + 2]) / 2 - x) < .2 && Math.abs((F[o + 1] + F[o + 3]) / 2 - z) < .2 && (best < 0 || F[o + 4] < F[best + 4])) best = o;
    return best;
  }
  const timer = setInterval(() => {
    const g = G(), P = g?.st?.pos, poles = g?.streetPoles?.items;
    if (dead || !P || !poles || !g.heightAt || !scene.userData.boxPool) return;
    const near = [];
    for (const p of poles) if (p.ends && Math.abs(p.x - P.x) < R && Math.abs(p.z - P.z) < R) for (const e of p.ends) {
      const d = Math.hypot(e.x - P.x, e.z - P.z);
      if (d < R) near.push([d, e]);
    }
    near.sort((a, b) => a[0] - b[0]);
    const others = scene.userData.boxPool.count - stats.boxes;
    const next = [Math.round(P.x / 6), Math.round(P.z / 6), near.length, others, relief.faces(Math.floor(P.x / 500) + ',' + Math.floor(P.z / 500))?.length].join();
    if (next === key) return;
    key = next;
    const t0 = performance.now(), ends = near.slice(0, 20).map(q => q[1]).filter((e, i, a) => !a.slice(0, i).some(q => Math.hypot(q.x - e.x, q.z - e.z) < 1.5 && Math.abs(q.y - e.y) < 1));
    pool ||= boxPool(THREE, scene);
    const hung = pool.onWalls(KEY, ends, 1.6);
    let n = 0, fresh = 0;
    stats.ends = [];
    ends.forEach((e, i) => {
      const F = relief.faces(Math.floor((e.b.x0 + e.b.x1) / 1000) + ',' + Math.floor((e.b.z0 + e.b.z1) / 1000));
      if (!F) return;
      // reading a wall takes a search through its tile: a few at a time
      if (e.F !== F && fresh++ && performance.now() - t0 > 3) { key = ''; return; }
      if (e.F !== F) { e.F = F; e.o = face(e, F); e.windows = e.o < 0 ? [] : windowRects(F, e.o, e); }
      const lift = e.o < 0 ? 0 : F[e.o + 10], plain = e.o < 0 ? e.b.k !== 2 : lift > .8, d = Math.hypot(e.x - P.x, e.z - P.z);
      const B = dropBoxes(e, g.heightAt(e.x + e.nx * .3, e.z + e.nz * .3) - e.y, [...e.windows, ...hung[i]], plain, Math.round(e.x * 4) * 7919 + Math.round(e.z * 4)).filter(b => !b[7] || d < NEAR);
      if (n + B.length > MAX) return;
      stats.ends.push({ e, plain, n: B.length });
      // local x is up x out; the wall can run either way
      const side = e.ux * e.nz - e.uz * e.nx > 0 ? 1 : -1;
      T.makeRotationY(Math.atan2(e.nx, e.nz)).setPosition(e.x, e.y, e.z);
      for (const [x, y, z, sx, sy, sz, c] of B) { M.makeScale(sx, sy, sz).setPosition(x * side, y, z).premultiply(T).toArray(PM, n * 16); PC.set(c, n * 3); n++; }
    });
    stats.boxes = n;
    pool.set(KEY, PM, PC, n);
    stats.ms = Math.max(stats.ms, performance.now() - t0);
  }, 700);
  return {
    dispose() {
      dead = true; clearInterval(timer);
      if (pool) { pool.clear(KEY); pool.release(); pool = null; }
      delete scene.userData.dropFittings;
    },
  };
}
