// Real mullions and floor bars on glass towers near the camera.
//   The glass shader paints a grid of bays (about 1.6 m) and storeys on flat walls, in one of five styles picked by the tint.
//   This module reads the same walls and puts one long box along each painted mullion line, so the grid stands out from the glass.
//   The painted grid stays underneath. Beyond RANGE only it remains.
//   Estimates: how far the bars stand out is typical for each style, not a survey of the building.
//   Drawing: one instanced box mesh, one draw call.
import { FACE, reach, wallFaces } from './facade-relief.js';
import { boxList, createBoxSet, partsOff } from './box-set.js';

export const MAX = 8000;
const STEP = 8;
// Per style: [bays between uprights, width, depth], [storeys between floor bars, place in the storey, height, depth], colour.
// The colours follow the painted frames, a little lighter because the boxes also get real shading.
export const STYLES = [
  { up: [1, .07, .14], across: [1, .275, .05, .07], tint: [.15, .16, .175] }, // dark blue grid
  { up: null, across: [1, .195, .084, .05], tint: [.27, .28, .27] },          // green glass, joints flush, thin floor rails
  { up: [2, .46, .18], across: [1, .275, .05, .06], tint: [.085, .072, .06] },// bronze with broad piers
  { up: [1, .10, .20], across: [1, .275, .05, .08], tint: [.36, .38, .41] },  // silver fins
  { up: [1, .05, .07], across: [3, .02, .20, .24], tint: [.17, .185, .21] },  // ledge on every third floor
];
export function towerStyle(r, g, b) {
  const s = Math.max(r + g + b, 1e-4);
  return g / s > .35 ? 1 : b / s > .49 ? 4 : r / s >= .285 ? 3 : r / s >= .25 ? 2 : 0;
}

// Parts of [y0, y1] left free by the sign boards [y0, y1], from the bottom up. Scraps under half a metre are dropped.
export function between(y0, y1, boards) {
  const out = [];
  for (const [a, b] of [...boards].sort((p, q) => p[0] - q[0])) {
    if (a - y0 > .5) out.push([y0, a]);
    y0 = Math.max(y0, b);
  }
  if (y1 - y0 > .5) out.push([y0, y1]);
  return out;
}

// Boxes of one wall within range of the camera. o = offset of the face in F (see wallFaces).
// signs: boards near the camera as [x, z, y0, y1, half width, nx, nz]. An upright stops at a board instead of cutting through its name.
export function faceFins(F, o, px, pz, range, add, signs = []) {
  const x0 = F[o], z0 = F[o + 1], dx = F[o + 2] - x0, dz = F[o + 3] - z0, L = Math.hypot(dx, dz), rx = dx / L, rz = dz / L;
  const nx = F[o + 12], nz = F[o + 13], y0 = F[o + 4], y1 = F[o + 5], u0 = F[o + 6], du = F[o + 7] - u0, v0 = F[o + 8], v1 = F[o + 9];
  const block = Math.floor(v1 / 512), out = (px - x0) * nx + (pz - z0) * nz;
  // balcony glass has no block number, and a wall seen from behind is hidden by its own building
  if (block < 1 || out < -STEP || out > range || y1 - y0 < 3 || L < 1) return;
  const at = (px - x0) * rx + (pz - z0) * rz, half = Math.sqrt(range * range - out * out);
  const a = Math.max(0, at - half), b = Math.min(L, at + half);
  if (b - a < .3) return;
  const { up, across, tint: [r, g, c] } = STYLES[towerStyle(F[o + 17], F[o + 18], F[o + 19])];
  if (up) {
    const boards = [];
    for (const [x, z, low, high, hw, sx, sz] of signs)
      if (hw > .3 && sx * nx + sz * nz > .9 && Math.abs((x - x0) * nx + (z - z0) * nz) < 1 && low < y1 && high > y0) boards.push([(x - x0) * rx + (z - z0) * rz, hw, low - .03, high + .03]);
    const [every, w, d] = up, ua = u0 + du * a / L, ub = u0 + du * b / L;
    for (let u = Math.ceil(Math.min(ua, ub) / every) * every; u <= Math.max(ua, ub); u += every) {
      const s = (u - u0) / du * L;
      // the corner itself gets a bar no wider than the wall
      if (s < w / 2 - .001 || s > L - w / 2 + .001) continue;
      const cut = boards.filter(([t, hw]) => Math.abs(t - s) < hw + w / 2);
      for (const [p, q] of cut.length ? between(y0, y1, cut.map(b => b.slice(2))) : [[y0, y1]])
        add(x0 + rx * s, (p + q) / 2, z0 + rz * s, rx, rz, nx, nz, w, q - p, d, r, g, c);
    }
  }
  const [every, place, h, d] = across, H = (y1 - y0) / (v1 - v0), vb = block * 512 + 16;
  for (let row = Math.max(0, Math.floor(v0 - vb)); vb + row + place < v1; row++) {
    if (row % every || !row) continue;
    const y = y0 + (vb + row + place - v0) * H;
    if (y - h / 2 > y0 && y + h / 2 < y1) add(x0 + rx * (a + b) / 2, y, z0 + rz * (a + b) / 2, rx, rz, nx, nz, b - a, h, d, r, g, c);
  }
}

export function createTowerFins({ THREE }, scene) {
  const asked = new URLSearchParams(globalThis.location?.search).get('relief'), game = () => globalThis.__game;
  if (asked === '0') return { dispose() {} };
  const stats = globalThis.__towerFins = { faces: 0, boxes: 0, budget: 1.5, longest: 0, busy: false };
  const set = createBoxSet(THREE, scene, 'tower-fins', MAX, { roughness: .4, metalness: .45 });
  const read = new Map(); // tile entry -> faces of its glass walls
  let job = null, key = '', raf = 0, dead = false, wait = 0;
  // Finished with a tile's glass: the city empties it once the graphics card has it too (src/spent.js).
  const drain = e => { game()?.streamer?.relief?.wasRead?.(e.towers); e.towers = null; };

  function* faces(e) {
    const pack = e.towers;
    // Glass walls have no detail channel. wallFaces skips walls without one, so give it zeros.
    const F = yield* wallFaces({ ...pack, detail: new Float32Array(pack.pos.length / 3) }, null);
    drain(e);
    read.set(e, F);
  }
  function* build(px, pz, range, live) {
    const near = [], signs = [];
    for (const r of [...live.map(e => e.signMesh?.userData.rects), globalThis.__floorSigns?.rects])
      for (let i = 0; i < (r?.length || 0); i += 7) if (Math.hypot(r[i] - px, r[i + 1] - pz) < range + 12) signs.push(r.slice(i, i + 7));
    yield;
    for (const e of live) {
      const F = read.get(e);
      if (!F) continue;
      for (let o = 0; o < F.length; o += FACE) {
        const dx = F[o + 2] - F[o], dz = F[o + 3] - F[o + 1], t = Math.min(1, Math.max(0, ((px - F[o]) * dx + (pz - F[o + 1]) * dz) / (dx * dx + dz * dz || 1)));
        const d = Math.hypot(F[o] + dx * t - px, F[o + 1] + dz * t - pz);
        if (d < range) near.push([d, F, o]);
      }
      yield;
    }
    near.sort((a, b) => a[0] - b[0]);
    const list = boxList();
    let n = 0;
    for (const [, F, o] of near) {
      faceFins(F, o, px, pz, range, list.add, signs);
      if (list.count >= MAX) break;
      if (!(++n & 7)) yield;
    }
    return { list, faces: near.length };
  }
  function tick(budget = stats.budget) {
    const g = game(), st = g?.streamer;
    if (dead || !st?.relief || !g.camera || globalThis.__koopRush) return;
    const tiles = st.relief.tiles;
    if (partsOff(g, asked)) {
      set.hide(); key = ''; job = null;
      if (g.mobile?.lowSpecActive) for (const e of tiles.values()) if (e.towers) drain(e);
      return;
    }
    const { x, z } = g.camera.position, range = reach(g.env?.quality, asked);
    if (!job && ++wait >= 10) {
      wait = 0;
      const live = [], all = new Set();
      let todo = null;
      for (const t of tiles.values()) {
        const e = t.waiting && t.back ? t.back : t;
        all.add(t).add(e);
        if (Math.abs(x - (e.tx + .5) * 500) > 250 + range + STEP || Math.abs(z - (e.tz + .5) * 500) > 250 + range + STEP) continue;
        if (e.towers) todo ||= e;
        live.push(e);
      }
      for (const e of read.keys()) if (!all.has(e)) read.delete(e);
      if (todo) job = { it: faces(todo) };
      else {
        const k = [Math.round(x / STEP), Math.round(z / STEP), range, globalThis.__floorSigns?.rev, ...live.map(e => e.key + (read.get(e)?.length || 0) + ':' + (e.signMesh?.id || 0))].join();
        if (k !== key) { key = k; stats.longest = 0; job = { it: build(x, z, range, live), draw: true }; }
      }
    }
    stats.busy = !!job;
    if (!job) return;
    const t0 = performance.now();
    do {
      const r = job.it.next();
      if (!r.done) continue;
      if (job.draw) { set.show(r.value.list); stats.boxes = r.value.list.count; stats.faces = r.value.faces; }
      job = null; stats.busy = false; wait = 10;
      break;
    } while (performance.now() - t0 < budget);
    stats.longest = Math.max(stats.longest, performance.now() - t0);
  }
  stats.tick = tick;
  const loop = () => { if (dead) return; raf = requestAnimationFrame(loop); tick(); };
  if (typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(loop);
  return { tick, faces: read, dispose() { dead = true; cancelAnimationFrame?.(raf); set.dispose(); } };
}
