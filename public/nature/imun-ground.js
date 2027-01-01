// Ground of the new estates of Imun and Hwigyeong: public/data/nature/imun-ground.bin (scripts/imun-estates/build.py) laid on the terrain, one mesh for each estate
// near the player with the material of the shared nature mesh. Every triangle keeps to one half of a terrain square, so its corners alone lay it flat.
// Also hands the open ground, the edges of the beds and the trees to props-ext/park-planting.js (scene.userData.yardPlan).
import { hash, naturePool, tint, UNWORN, WORN } from './kit.js';
import { packed, SKIN } from './surfaces.js';
import { wearProp } from '../app-ext/prop-wear.js';
import * as shapes from './imun-shapes.js';
const { cos, floor, hypot, max, min, PI, round, sin } = Math;

// colour, look of the surface (bins of surfaces.js), metres above the terrain; the order of plan.py. The drives of the map rise to .11 in their middle
export const KINDS = [
  ['soil', null, 2, .165], ['lawn', null, 2, .165], ['pale', [.60, .59, .565], 8, .135], ['grey', [.49, .49, .485], 8, .135], ['dark', [.35, .36, .375], 7, .135], ['slab', [.585, .575, .55], 9, .135],
  ['beige', [.60, .575, .535], 8, .135], ['brown', [.47, .425, .375], 7, .135], ['green', [.38, .50, .38], 10, .135], ['sand', [.70, .58, .36], 10, .135], ['orange', [.76, .50, .33], 10, .135], ['teal', [.37, .54, .54], 10, .135],
  ['blue', [.36, .51, .64], 10, .135], ['red', [.58, .24, .19], 10, .135], ['purple', [.45, .36, .55], 10, .135], ['water', [.44, .47, .45], 6, .12], ['kerb', [.61, .605, .585], 0, .195], ['deck', [.44, .33, .23], 4, .135],
  ['pebble', [.52, .51, .49], 5, .135], ['slate', [.345, .35, .36], 9, .135], ['cream', [.70, .655, .56], 10, .135],
];
/** The file as { estates: [{ id, o, box, g, trees, edges, things, corners, tris, sides }], step } */
export function read(buf) {
  const n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); let at = 4 + n;
  const take = k => { const a = new Uint16Array(buf, at, k); at += k * 2; return a; };
  for (const e of head.estates) { e.corners = take(e.n[0] * 2); e.tris = take(e.n[1] * 3); e.sides = take(e.n[2] * 2); }
  return head;
}
/** Arrays of the mesh of one estate, a few hundred corners a step. H: height of the ground */
export function* arrays(e, step, H, look) {
  const n = e.n[0], sides = e.n[2], all = n + sides * 4, A = { position: new Float32Array(all * 3), normal: new Int8Array(all * 4), color: new Uint8Array(all * 4), aNat: new Uint8Array(all * 4), aNatUv: new Uint16Array(all * 2) };
  const index = new (all > 65535 ? Uint32Array : Uint16Array)(e.n[1] * 3 + sides * 6), [ox, oz] = e.o, base = H(ox + (e.box[2] - e.box[0]) / 2, oz + (e.box[3] - e.box[1]) / 2);
  const colour = (i, c, k) => { for (let j = 0; j < 3; j++) A.color[i * 4 + j] = round(min(1, c[j] * k) ** 2.2 * 255); A.color[i * 4 + 3] = 255; };
  const ground = (i, bin) => { A.aNat[i * 4] = bin === 2 ? 130 : 255; A.aNat[i * 4 + 1] = UNWORN * 255; A.aNat[i * 4 + 2] = SKIN.ground; A.aNatUv[i * 2] = packed(0, bin); A.aNatUv[i * 2 + 1] = packed(0, 0); };
  let i = 0;
  for (const [kind, , count] of e.g) {
    const [, tone, bin, lift] = KINDS[kind];
    for (const to = i + count; i < to; i++) {
      const u = e.corners[i * 2] * step, v = e.corners[i * 2 + 1] * step, x = ox + u, z = oz + v, y = H(x, z);
      A.position[i * 3] = u; A.position[i * 3 + 1] = y - base + lift; A.position[i * 3 + 2] = v;
      const sx = (H(x + 2, z) - H(x - 2, z)) / 4, sz = (H(x, z + 2) - H(x, z - 2)) / 4, l = hypot(sx, 1, sz);
      A.normal[i * 4] = -sx / l * 127; A.normal[i * 4 + 1] = 127 / l; A.normal[i * 4 + 2] = -sz / l * 127;
      colour(i, tone || look[KINDS[kind][0]], 1); ground(i, bin);
      if (i % 200 === 199) yield;
    }
  }
  index.set(e.tris);
  // the side of a kerb that faces the paving
  for (let s = 0, o = e.tris.length; s < sides; s++, i += 4, o += 6) {
    const a = e.sides[s * 2], b = e.sides[s * 2 + 1], P = A.position, dx = P[b * 3] - P[a * 3], dz = P[b * 3 + 2] - P[a * 3 + 2], l = hypot(dx, dz) || 1;
    [a, b, b, a].forEach((c, k) => { for (let j = 0; j < 3; j++) P[(i + k) * 3 + j] = P[c * 3 + j] - (j === 1 && k > 1 ? .1 : 0); A.normal[(i + k) * 4] = -dz / l * 127; A.normal[(i + k) * 4 + 2] = dx / l * 127; colour(i + k, KINDS[16][1], .8); ground(i + k, 0); });
    index.set([i, i + 3, i + 2, i, i + 2, i + 1], o);
    if (s % 200 === 199) yield;
  }
  return { ...A, index, base };
}
/** Ground of an estate as bits of half a metre: [what the plan covers, what is planted] as questions of x and z, for beds and trees */
export function* planted(e, step) {
  const W = floor((e.box[2] - e.o[0]) * 2) + 2, D = floor((e.box[3] - e.o[1]) * 2) + 2, maps = [0, 1].map(() => new Uint8Array(W * D + 7 >> 3)); let t = 0;
  for (const [kind, count] of e.g) {
    for (const to = t + count; t < to; t++) {
      const [a, b, c] = [0, 1, 2].map(k => e.tris[t * 3 + k] * 2), C = e.corners, k = step * 2, ax = C[a] * k, az = C[a + 1] * k, bx = C[b] * k, bz = C[b + 1] * k, cx = C[c] * k, cz = C[c + 1] * k;
      for (let j = floor(min(az, bz, cz)); j <= max(az, bz, cz); j++) for (let i = floor(min(ax, bx, cx)); i <= max(ax, bx, cx); i++) {
        const x = i + .5, z = j + .5, s = (px, pz, qx, qz) => (qx - px) * (z - pz) - (qz - pz) * (x - px);
        if (s(ax, az, bx, bz) <= 0 && s(bx, bz, cx, cz) <= 0 && s(cx, cz, ax, az) <= 0) for (let m = kind > 1 ? 0 : 1; m >= 0; m--) maps[m][j * W + i >> 3] |= 1 << (j * W + i & 7);
      }
      if (t % 100 === 99) yield;
    }
  }
  return maps.map(bits => (x, z) => { const i = floor((x - e.o[0]) * 2), j = floor((z - e.o[1]) * 2); return i >= 0 && j >= 0 && i < W && j < D && (bits[j * W + i >> 3] >> (j * W + i & 7) & 1) === 1; });
}
/** Things of an estate as sites. Long rows are cut in lengths, each is drawn for itself */
export function thingsOf(e, kit = shapes) {
  const out = [], add = (kind, x, z, turn, size, r) => out.push({ k: `${e.id}.${out.length}`, kind, x, z, yaw: turn * PI / 180, size, r, shapes: kit, estate: e.id, seed: out.length + e.id * 100 });
  for (const [kind, x, z, turn, ...size] of e.things) {
    if (kind !== 'wall' && kind !== 'stones') { add(kind, x, z, turn, size, kit.REACH[kind] || 3); continue; }
    for (let i = 0; i + 3 < size.length; i += 2) {
      const [ax, az, bx, bz] = size.slice(i, i + 4), l = hypot(bx - ax, bz - az), n = max(1, round(l / 12));
      for (let k = 0; k < n; k++) { const p = t => [ax + (bx - ax) * t, az + (bz - az) * t], [x, z] = p((k + .5) / n); add(kind, x, z, Math.atan2(az - bz, bx - ax) * 180 / PI, [l / n], l / n / 2); }
    }
  }
  return out;
}

/** file: the ground to lay, kit: the module that draws what stands on it. Another estate brings its own (daejo-estate.js) */
export async function createPlan(env, file = 'nature/imun-ground.bin', kit = shapes) {
  const head = read(await env.unzip(file)), { THREE, scene } = env, G = () => globalThis.__game, run = g => globalThis.__koopWork?.run(g) ?? Promise.resolve().then(() => { let r; do r = g.next(); while (!r.done); return r.value; });
  const S = scene || G().scene, look = shapes.season(); let dead = false; const masks = new Map(), at = new Map();
  for (const e of head.estates) run(planted(e, head.step)).then(f => { masks.set(e, f); });
  const gap = (e, x, z) => hypot(max(e.box[0] - x, 0, x - e.box[2]), max(e.box[1] - z, 0, z - e.box[3]));
  // the finer ground of all four corners and the middle must be there, or the surfaces would hang above it
  const ready = e => { const st = G().streamer, [a, b, c, d] = e.box; return [[a, b], [c, b], [a, d], [c, d], [(a + c) / 2, (b + d) / 2]].every(([x, z]) => st.groundReady ? st.groundReady(x, z) : st.hasTerrainAt(x, z)); };
  async function lay(e) {
    const slot = { pool: null }; at.set(e, slot);
    const { index, base, ...A } = await run(arrays(e, head.step, env.H, look)); if (dead || at.get(e) !== slot) return;
    const pool = slot.pool = naturePool(THREE, S, m => wearProp(m, { foot: false, amount: .6, where: WORN }), null, 'imun-ground', 3), g = pool.mesh.geometry, BA = THREE.BufferAttribute; g.dispose();
    for (const k in A) g.setAttribute(k, new BA(A[k], k === 'position' ? 3 : k === 'aNatUv' ? 2 : 4, k !== 'position'));
    g.setIndex(new BA(index, 1)); g.setDrawRange(0, index.length); g.computeBoundingSphere();
    Object.assign(pool.mesh.material, { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); pool.mesh.castShadow = false; pool.mesh.position.set(e.o[0], base, e.o[1]); pool.mesh.visible = true; pool.mesh.updateMatrixWorld(); S.add(pool.mesh);
  }
  // for park-planting.js: null while the plan is not read yet
  const inside = (k, x, z) => { for (const [e, f] of masks) if (x >= e.box[0] && x <= e.box[2] && z >= e.box[1] && z <= e.box[3] && f[k](x, z)) return true; return false; }, trees = head.estates.flatMap(e => { const L = []; for (let i = 0; i < e.trees.length; i += 4) L.push([e.trees[i] / 10, e.trees[i + 1] / 10, e.trees[i + 2], e.trees[i + 3] / 10]); return L; });
  const yard = S.userData.yardPlan = {
    get ready() { return masks.size === head.estates.length; },
    covers: (x, z) => inside(0, x, z), open: (x, z) => inside(1, x, z),
    /** trees of a square as rows of park-planting.js: x, y, z, kind, height, turn */
    trees: (x0, z0, x1, z1) => trees.filter(([x, z]) => x >= x0 && x < x1 && z >= z0 && z < z1).map(([x, z, k, h]) => [x, env.H(x, z) - .05, z, k, h, hash(round(x * 10), round(z * 10)) * 20]),
    edges: (x0, z0, x1, z1) => head.estates.flatMap(e => e.edges.filter(L => L.some((v, i) => i % 2 === 0 && v > x0 && v < x1 && L[i + 1] > z0 && L[i + 1] < z1))),
  };
  return {
    head, things: head.estates.flatMap(e => thingsOf(e, kit)), meshes: () => [...at.values()].map(s => s.pool?.mesh).filter(Boolean),
    tick(x, z) {
      const g = G(), fill = g?.streamer?.mats?.road?.emissive;
      for (const e of head.estates) { const d = gap(e, x, z); if (d < 700 && !at.has(e) && ready(e)) lay(e); else if (d > 900 && at.has(e)) { at.get(e).pool?.dispose(); at.delete(e); } }
      for (const { pool } of at.values()) if (pool) { pool.U.uNatFill.value.copy(fill || pool.U.uNatFill.value.set(0)); }
    },
    dispose() { dead = true; for (const { pool } of at.values()) pool?.dispose(); at.clear(); if (S.userData.yardPlan === yard) delete S.userData.yardPlan; },
  };
}
