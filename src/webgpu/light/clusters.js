// Which lamps reach which piece of street. The ground around the viewer is cut into square cells, and each cell lists the
// lamps that matter there, so a surface only looks at its own few however many hundred burn around it.
//
// Cells stand in the world, not in the picture: a city is flat, so a third direction would mostly be empty, and lamps that
// stand still need no new list when the camera turns. Two layers share the buffers. Still lamps are sorted in when the
// viewer has walked a while, moving ones every frame.
export const CELL = 8, SIDE = 48, HALF = CELL * SIDE / 2; // metres, cells along a side, metres from the middle to the edge
export const STILL = 1536, MOVING = 256, ROW = 12; // most lamps in a layer, numbers per lamp
export const MOST = 16; // most lamps one cell can list in a layer. An even number, two share a word

export const LAMP = 0, PANEL = 1, BEAM = 2;
// One lamp: place, reach | colour times strength, kind | direction, and one number that depends on the kind:
//   LAMP   street lamp shining down.  height above its foot. The direction is that of its arm, level, or none
//   PANEL  glowing face: sign, shop window, screen, tail lamp.  0 only forward, 1 to all sides alike. It stands upright,
//          so the height of its direction holds its size instead: square metres over pi
//   BEAM   low beam of a car.  half the distance between its two lenses
export function createClusters(limit = MOST) {
  const lamps = new Float32Array((STILL + MOVING) * ROW), cells = new Uint16Array(2 * SIDE * SIDE * MOST);
  const worth = new Float32Array(SIDE * SIDE * MOST), used = new Uint8Array(SIDE * SIDE);
  const layers = [{ first: 0, most: STILL, count: 0, dropped: 0 }, { first: STILL, most: MOVING, count: 0, dropped: 0 }];
  let x0 = 0, z0 = 0, y0 = 0, layer = layers[0], base = 0, most = Math.min(MOST, limit);

  // Puts a lamp in the list of a cell. A full list gives up the lamp that does least there.
  function put(cell, id, value) {
    const at = cell * MOST;
    let n = used[cell], k = n;
    if (n === most) {
      if (value <= worth[at + n - 1]) { layer.dropped++; return; }
      k = n - 1; layer.dropped++;
    } else used[cell] = n + 1;
    // Strongest first, so the shader could stop early.
    while (k && worth[at + k - 1] < value) { worth[at + k] = worth[at + k - 1]; cells[base + at + k] = cells[base + at + k - 1]; k--; }
    worth[at + k] = value; cells[base + at + k] = id + 1;
  }
  return {
    lamps, cells, layers,
    get middle() { return [x0, y0, z0]; },
    set limit(n) { most = Math.min(MOST, n); },
    // Lamps are kept relative to this point. Whole metres stay exact 20 km from the origin of the world.
    center(x, y, z) { x0 = Math.round(x); y0 = Math.round(y); z0 = Math.round(z); },
    begin(which) {
      layer = layers[which]; base = which * SIDE * SIDE * MOST;
      layer.count = layer.dropped = 0; used.fill(0);
      cells.fill(0, base, base + SIDE * SIDE * MOST);
    },
    // Returns false when the lamp was not taken: too far away, or no room.
    add(kind, x, y, z, reach, r, g, b, nx = 0, ny = 0, nz = 0, extra = 0) {
      x -= x0; y -= y0; z -= z0;
      // A face lights only what lies before it, a beam only what lies ahead.
      const forward = kind === BEAM ? .5 : kind === PANEL ? .5 * (1 - extra) : 0, wide = kind === BEAM ? reach * .62 : reach * (1 - forward * .2);
      const cx = x + nx * reach * forward, cz = z + nz * reach * forward;
      const i0 = Math.max(0, Math.floor((cx - wide + HALF) / CELL)), i1 = Math.min(SIDE - 1, Math.floor((cx + wide + HALF) / CELL));
      const j0 = Math.max(0, Math.floor((cz - wide + HALF) / CELL)), j1 = Math.min(SIDE - 1, Math.floor((cz + wide + HALF) / CELL));
      if (i0 > i1 || j0 > j1 || layer.count === layer.most) return false;
      const id = layer.first + layer.count++;
      lamps.set([x, y, z, reach, r, g, b, kind, nx, ny, nz, extra], id * ROW);
      const power = Math.max(r, g, b), over = kind === LAMP ? extra * extra : 4;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
        // The nearest point of the cell to the lamp, and to the circle it lights
        const left = i * CELL - HALF, top = j * CELL - HALF;
        const px = Math.max(left, Math.min(left + CELL, cx)) - cx, pz = Math.max(top, Math.min(top + CELL, cz)) - cz;
        if (px * px + pz * pz > wide * wide) continue;
        const dx = Math.max(left, Math.min(left + CELL, x)) - x, dz = Math.max(top, Math.min(top + CELL, z)) - z;
        put(j * SIDE + i, id, power / (dx * dx + dz * dz + over));
      }
      return true;
    },
    // For tests and the console: lamps listed at a place.
    at(which, x, z) {
      const i = Math.floor((x - x0 + HALF) / CELL), j = Math.floor((z - z0 + HALF) / CELL), out = [];
      if (i < 0 || j < 0 || i >= SIDE || j >= SIDE) return out;
      const from = (which * SIDE * SIDE + j * SIDE + i) * MOST;
      for (let k = 0; k < MOST && cells[from + k]; k++) out.push(cells[from + k] - 1);
      return out;
    },
  };
}
