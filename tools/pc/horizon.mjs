// Surround the playable square with Seoul's measured relief and estimated
// skyline, using exactly the transforms and colours of the web overview.
import { Matrix4, Matrix3, Scene, Vector3 } from 'three';
import { buildHLODMesh, buildOvMesh, getTerrainOverview } from '../../src/streamer.js';
import { CHUNK_SIZE, TERRAIN_TILE_SIZE as size } from '../../src/chunk-format.js';

function builder() {
  const pos = [], col = [], norm = [], idx = [];
  return {
    idx,
    vertex(x, y, z, r, g, b, nx, ny, nz) {
      const index = pos.length / 3;
      pos.push(x, y, z);
      col.push(r, g, b);
      norm.push(nx, ny, nz);
      return index;
    },
    finish() {
      return { pos: Float32Array.from(pos), col: Float32Array.from(col),
        norm: Float32Array.from(norm), idx: Uint32Array.from(idx) };
    },
  };
}

export function horizon(anchor, tiles, hlod) {
  const x0 = anchor[0] - size, x1 = anchor[0] + 2 * size;
  const z0 = anchor[2] - size, z1 = anchor[2] + 2 * size;
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  const edge = new Map(), scene = new Scene(), ov = getTerrainOverview();
  const key = (x, z) => x + ',' + z;
  const ground = builder(), city = builder();
  let step = 0;
  // Reuse every point along the exact outer edge of the 10 m terrain.
  for (const { pos, col, norm } of tiles) {
    step = pos[3] - pos[0];
    for (let i = 0; i < pos.length; i += 3) {
      const x = pos[i], z = pos[i + 2];
      if (x !== x0 && x !== x1 && z !== z0 && z !== z1) continue;
      if (!edge.has(key(x, z))) edge.set(key(x, z), ground.vertex(x, pos[i + 1], z,
        col[i], col[i + 1], col[i + 2], norm[i], norm[i + 1], norm[i + 2]));
    }
  }
  if (!step || ov.cell % step || edge.size !== 12 * size / step)
    throw Error('expected 8 complete tiles aligned with Seoul overview');
  const { mesh, idx } = buildOvMesh(scene, ov, { name: 'relief' });
  const { position: p, normal: n, color: c } = mesh.geometry.attributes;
  const shared = new Map();
  function vertex(i) {
    const x = p.getX(i), z = p.getZ(i);
    const seam = edge.get(key(x, z));
    if (seam !== undefined) return seam;
    if (!shared.has(i)) shared.set(i, ground.vertex(x, p.getY(i), z,
      c.getX(i), c.getY(i), c.getZ(i), n.getX(i), n.getY(i), n.getZ(i)));
    return shared.get(i);
  }
  const tri = [0, 0, 0];
  for (let k = 0; k < idx.length; k += 3) {
    let side = -1, x = 0, z = 0;
    for (let j = 0; j < 3; j++) {
      const i = tri[j] = idx[k + j], b = idx[k + (j + 1) % 3];
      x += p.getX(i) / 3;
      z += p.getZ(i) / 3;
      if (edge.has(key(p.getX(i), p.getZ(i))) && edge.has(key(p.getX(b), p.getZ(b))) &&
          (p.getX(i) === p.getX(b) || p.getZ(i) === p.getZ(b))) side = j;
    }
    if ((x > x0 && x < x1 && z > z0 && z < z1) || Math.hypot(cx - x, cz - z) > 12500) continue;
    if (side === -1) {
      ground.idx.push(...tri.map(vertex));
      continue;
    }
    // Split the shared 100 m edge into a fan without T-junctions.
    const a = tri[side], b = tri[(side + 1) % 3], opposite = vertex(tri[(side + 2) % 3]);
    const dx = Math.sign(p.getX(b) - p.getX(a)), dz = Math.sign(p.getZ(b) - p.getZ(a));
    let last = vertex(a);
    for (let d = step; d <= ov.cell; d += step) {
      const next = edge.get(key(p.getX(a) + dx * d, p.getZ(a) + dz * d));
      if (next === undefined) throw Error('missing edge sample');
      ground.idx.push(last, next, opposite);
      last = next;
    }
  }
  const skyline = buildHLODMesh(scene, hlod);
  for (let x = x0; x < x1; x += CHUNK_SIZE) for (let z = z0; z < z1; z += CHUNK_SIZE)
    skyline.setChunkMasked(x / CHUNK_SIZE, z / CHUNK_SIZE, true);
  const boxes = skyline.mesh, m = new Matrix4(), nm = new Matrix3(), v = new Vector3(), t = new Vector3();
  const { position, normal } = boxes.geometry.attributes;
  let offset = 0;
  for (let i = 0; i < boxes.count; i++) {
    boxes.getMatrixAt(i, m);
    v.setFromMatrixPosition(m);
    if (!m.elements[5] || Math.hypot(v.x - cx, v.z - cz) > 6200) continue;
    nm.getNormalMatrix(m);
    const color = boxes.instanceColor;
    for (let j = 0; j < position.count; j++) {
      v.fromBufferAttribute(position, j).applyMatrix4(m);
      t.fromBufferAttribute(normal, j).applyNormalMatrix(nm);
      city.vertex(v.x, v.y, v.z, color.getX(i), color.getY(i), color.getZ(i), t.x, t.y, t.z);
    }
    for (const j of boxes.geometry.index.array) city.idx.push(offset + j);
    offset += position.count;
  }
  return { ground: ground.finish(), city: city.finish() };
}
