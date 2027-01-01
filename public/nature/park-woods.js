// Trees on the hills and in the parks of Seoul that are closed wood from above but stood as open lawn. Which spots carry a tree comes from
//   public/data/nature/park-woods.bin (scripts/nature/park-woods.mjs); kind and height follow from the spot and are ESTIMATES.
//   They stand in the shared pools of the streets and parks (streamer.addTrees): full trees within NEAR metres, light distant ones beyond.
//   About a third of the trees are seen from SEEN metres, the rest fill the wood up within FILL.
import { hash } from './kit.js';
import { mark, stand } from './lake-woods.js';
export const N = 32, TILE = 250;
const { abs, floor, hypot, max } = Math, GAP = TILE / N, NEAR = 14, SEEN = 760, FILL = 180, SHARE = .36;
/** Spot k (0 to 1023) of tile i, j: [x, z] */
export function spot(i, j, k) { const a = i * N + k % N, b = j * N + floor(k / N); return [(a + .5 + (hash(a, b) - .5) * .7) * GAP, (b + .5 + (hash(b, a + 9) - .5) * .7) * GAP]; }
/** 'i,j' -> the bits of its spots */
export function readWoods(buf) { const v = new DataView(buf), out = new Map(); for (let t = 0, o = 6; t < v.getUint16(4, true); t++, o += 4 + N * N / 8) out.set(v.getInt16(o, true) + ',' + v.getInt16(o + 2, true), new Uint8Array(buf, o + 4, N * N / 8)); return out; }
/** Trees of a tile: { pine: [[x, z, height]], zelk: [...] }. fill: those that are only seen close by, or the others */
export function treesOf(i, j, bits, fill) {
  const out = { pine: [], zelk: [] };
  for (let k = 0; k < N * N; k++) if (bits[k >> 3] >> (k & 7) & 1) {
    const [x, z] = spot(i, j, k), r = hash(k + 3, i * 7 + j); if (hash(k, i + j * 5) < SHARE === fill) continue;
    r < .2 ? out.pine.push([x, z, 9 + 4 * hash(k, j + 2)]) : out.zelk.push([mark(x, r > .92), z, 8.5 + 4.5 * hash(k, i + 2)]);
  }
  return out;
}
export function createParkWoods(env, scene) {
  let D = null, state = 0, dead = 0; const up = new Map(), before = scene.userData.lakeTree;
  const drop = k => { for (const f of up.get(k).free) f(); up.delete(k); }, off = (i, j, x, z) => hypot(max(0, abs((i + .5) * TILE - x) - TILE / 2), max(0, abs((j + .5) * TILE - z) - TILE / 2));
  // Distance to the nearest of these trees, so that street-trees.js draws its costly branches closer in there
  scene.userData.lakeTree = (x, z) => {
    let q = before?.(x, z) ?? Infinity;
    for (const u of up.values()) if (off(u.i, u.j, x, z) < 60) for (const [a, b] of u.at) q = Math.min(q, hypot(a - x, b - z));
    return q;
  };
  return {
    up,
    /** called twice a second with the player's place; plants up to three tiles a call, the nearest first */
    tick(x, z) {
      if (abs(x) > 21000 || abs(z) > 19000) { for (const k of [...up.keys()]) drop(k); return; }
      if (!state) { state = 1; env.unzip('nature/park-woods.bin').then(b => { if (!dead) D = readWoods(b); }, () => { state = 0; }); }
      if (!D) return;
      const st = globalThis.__game?.streamer, low = env.low, want = [];
      for (const [k, u] of up) if (u.d = off(u.i, u.j, x, z), u.d > (u.fill ? FILL : SEEN) + 90 || low && u.fill) drop(k);
      for (let i = floor((x - SEEN) / TILE); i * TILE < x + SEEN; i++) for (let j = floor((z - SEEN) / TILE); j * TILE < z + SEEN; j++) {
        const bits = D.get(i + ',' + j), d = bits && off(i, j, x, z); if (!bits) continue;
        for (const fill of low ? [false] : [false, true]) { const k = i + ',' + j + ',' + fill; if (!up.has(k) && d < (fill ? FILL : low ? SEEN / 2 : SEEN)) want.push([d + (fill ? 40 : 0), k, i, j, bits, fill]); }
      }
      if (!st?.addTrees) return;
      for (const [, k, i, j, bits, fill] of want.sort((a, b) => a[0] - b[0]).slice(0, 3)) {
        const T = treesOf(i, j, bits, fill), u = { i, j, fill, free: [], at: [...T.pine, ...T.zelk] };
        for (const kind of ['pine', 'zelk']) if (T[kind].length) { const s = stand(T[kind].map(([a, b, h]) => [a, env.H(a, b), b, h])); u.free.push(st.addTrees(kind, s.m, s.ball, NEAR)); }
        up.set(k, u);
      }
    },
    dispose() { dead = 1; for (const k of [...up.keys()]) drop(k); scene.userData.lakeTree = before; },
  };
}
