// A model of public/models/heroes seen straight from above: height and colour of the faces on a square grid. The field, the stands and the boards of a
// ground are read from it (scripts/bake-grounds.mjs), so the players stand on the grass that the model really has.
import fs from 'node:fs';
import { Color, Matrix4, Texture, Vector3 } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).register(() => ({ name: 'SkipImageDecode', loadTexture: async () => new Texture() }));

/** Triangles of a model in its own frame: { pos: nine numbers each, col: linear red, green, blue of the face } */
export async function triangles(file) {
  const bytes = fs.readFileSync(file);
  const { scene } = await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
  scene.updateMatrixWorld(true);
  const pos = [];
  const col = [];
  const v = new Vector3();
  scene.traverse(mesh => {
    if (!mesh.isMesh) return;
    const { geometry: g, material } = mesh;
    const p = g.attributes.position;
    const c = g.attributes.color;
    const base = [material].flat()[0].color ?? new Color(1, 1, 1);
    const n = g.index ? g.index.count : p.count;
    const m = new Matrix4().copy(mesh.matrixWorld);
    for (let i = 0; i < n; i += 3) {
      const rgb = [0, 0, 0];
      for (let k = 0; k < 3; k++) {
        const j = g.index ? g.index.getX(i + k) : i + k;
        v.fromBufferAttribute(p, j).applyMatrix4(m);
        pos.push(v.x, v.y, v.z);
        rgb[0] += (c ? c.getX(j) : 1) * base.r / 3;
        rgb[1] += (c ? c.getY(j) : 1) * base.g / 3;
        rgb[2] += (c ? c.getZ(j) : 1) * base.b / 3;
      }
      col.push(...rgb);
    }
  });
  return { pos, col };
}

/** Calls each(cell number, height, face) for every face over the middle of a cell of an n x n grid; cell (i, j) has its middle at x = (i + .5) * cell - half */
function drop({ pos }, half, cell, each) {
  const n = Math.round(2 * half / cell);
  const at = w => (w + half) / cell - .5;
  for (let t = 0; t < pos.length / 9; t++) {
    const [ax, ay, az, bx, by, bz, cx, cy, cz] = pos.slice(t * 9, t * 9 + 9);
    const den = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
    if (Math.abs(den) < 1e-9) continue;
    const i1 = Math.min(n - 1, Math.floor(at(Math.max(ax, bx, cx))));
    const j1 = Math.min(n - 1, Math.floor(at(Math.max(az, bz, cz))));
    for (let j = Math.max(0, Math.ceil(at(Math.min(az, bz, cz)))); j <= j1; j++) {
      for (let i = Math.max(0, Math.ceil(at(Math.min(ax, bx, cx)))); i <= i1; i++) {
        const x = (i + .5) * cell - half;
        const z = (j + .5) * cell - half;
        const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / den;
        const w = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / den;
        if (u >= 0 && w >= 0 && u + w <= 1) each(j * n + i, u * ay + w * by + (1 - u - w) * cy, t);
      }
    }
  }
  return n;
}

/** Height of the highest face over every cell: { n, cell, half, h } */
export function topView(model, half, cell) {
  const h = new Float32Array(Math.round(2 * half / cell) ** 2).fill(-1e9);
  const n = drop(model, half, cell, (k, y) => { if (y > h[k]) h[k] = y; });
  return { n, cell, half, h };
}

/** Heights of all faces over every cell, from the top down: { n, cell, half, up } */
export function layers(model, half, cell) {
  const up = Array.from({ length: Math.round(2 * half / cell) ** 2 }, () => []);
  const n = drop(model, half, cell, (k, y) => up[k].push(y));
  for (const list of up) list.sort((a, b) => b - a);
  return { n, cell, half, up };
}
