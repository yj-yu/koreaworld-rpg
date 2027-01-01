// A made up street grid and the sign tools of the game, enough to run the street sign renderers in node.
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import * as THREE from 'three';

const GRID = 40, LEN = 400;
const near = (v, r) => { const out = []; for (let k = Math.ceil((v - r) / GRID); k * GRID <= v + r; k++) out.push(k * GRID); return out; };

// streets every 40 m both ways, 6 m wide, class 3
export const grid = {
  committedCount: 0,
  *roadWaysAround(x, z, r) {
    const way = (id, pts) => ({ id, c: 3, w: 6, pts }), steps = v => near(v, LEN / 2);
    for (const gx of near(x, r)) yield way('x' + gx, steps(z).map(q => [gx, q]));
    for (const gz of near(z, r)) yield way('z' + gz, steps(x).map(q => [q, gz]));
  },
  roadSegsAround(x, z, r) {
    return [...near(x, r).map(gx => ({ c: 3, w: 6, ax: gx, az: z - LEN, bx: gx, bz: z + LEN })), ...near(z, r).map(gz => ({ c: 3, w: 6, ax: x - LEN, az: gz, bx: x + LEN, bz: gz }))];
  },
};
export const ground = (x, z) => Math.round(x * .01 + z * .02);

// the shared tools of app-ext/guide-signs.js: one flat quad per line of text, colour and light per vertex
export const deps = {
  THREE,
  atlas: { solidUv: () => [.5, .5] },
  line(atlas, uv, P, U, I, s, x, z, nx, nz, half, y, h) {
    const o = P.length / 3, w = Math.min(half, s.length * h * .3);
    for (const [a, b] of [[-w, 0], [w, 0], [w, h], [-w, h]]) { P.push(x + nz * a, y + b, z - nx * a); U.push(s.codePointAt(0) % 97 / 97, b / h); }
    I.push(o, o + 1, o + 2, o, o + 2, o + 3);
  },
  legendMesh(atlas, P, U, I, name, col = [1, 1, 1], em = .7) {
    const g = new THREE.BufferGeometry(), n = P.length / 3;
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, () => col).flat(), 3));
    g.setAttribute('aSgEm', new THREE.Float32BufferAttribute(new Array(n).fill(em), 1)); g.setIndex(I);
    return Object.assign(new THREE.Mesh(g, new THREE.MeshBasicMaterial()), { name });
  },
};

export const digest = mesh => {
  const h = createHash('sha256'), g = mesh.geometry;
  for (const k of ['position', 'color', 'aSgEm', 'uv']) if (g.attributes[k]) h.update(k).update(Array.from(g.attributes[k].array, v => v.toFixed(3)).join());
  return h.update(Array.from(g.index.array).join()).digest('hex').slice(0, 16);
};

/** runs a renderer over one table of public/data at a place: { mesh name: [vertices, digest] } */
export async function drawn(create, table, [px, pz]) {
  const scene = new THREE.Scene(), keep = { fetch: globalThis.fetch, document: globalThis.document, __game: globalThis.__game };
  globalThis.document = { baseURI: 'http://game/' };
  globalThis.fetch = async u => { const f = new URL(u).pathname; if (f !== '/data/' + table) throw Error('unexpected request ' + f); return { ok: true, json: async () => JSON.parse(fs.readFileSync(new URL('../../public' + f, import.meta.url), 'utf8')) }; };
  globalThis.__game = { streamer: grid, st: { pos: null }, surfaceAt: (x, z, y) => y - 2 };
  const api = create(deps, scene, ground);
  try {
    await new Promise(r => setTimeout(r, 30));
    api.update(px, pz);
    return Object.fromEntries(scene.children.map(m => [m.name, [m.geometry.attributes.position.count, digest(m)]]));
  } finally { api.dispose(); Object.assign(globalThis, keep); }
}
