// One landmark part made ready for the shadow batch (lm-shadow.js): its points in the batch's own space and its triangles, cut into cells
// when the part is wide. Works in slices of SLICE_MS and yields between them.
export const SLICE_MS = 3;
const WIDE = 150, CELL = 120, STEP = 4096;

// Points and indices of a part that cast: all, or the standard part when fine parts follow it (nearStrips in landmark-ground.js)
export const points = o => o.userData.standardVerts || o.geometry.attributes.position.count;
export const indices = o => !o.geometry.index ? points(o) : o.userData.standardVerts ? o.userData.standardCount : o.geometry.index.count;
// A village changes its index as the player walks (levels in landmark-ground.js): the shadow takes the whole standard part, which stays as it is.
export const corners = o => o.userData.levels && o.userData.all || o.geometry.index.array;

// How to read three numbers a point straight from their array: where they start, how far apart, and what a whole number is divided by.
// Asking the attribute for each number took five times as long. null: a form only the attribute itself can read.
const WHOLE = new Map([[Int8Array, 127], [Uint8Array, 255], [Int16Array, 32767], [Uint16Array, 65535]]);
export function straight(p) {
  const woven = p.isInterleavedBufferAttribute, row = woven ? p.data.array : p.array, by = p.normalized ? WHOLE.get(row.constructor) : row instanceof Float32Array ? 1 : 0;
  return !by || p.isFloat16BufferAttribute || p.itemSize < 3 ? null : { row, by, step: woven ? p.data.stride : p.itemSize, from: woven ? p.offset : 0 };
}

// Middle and half size
const halves = ({ min: a, max: b }) => [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, (b.x - a.x) / 2, (b.y - a.y) / 2, (b.z - a.z) / 2];

export function createBake(THREE) {
  const v = new THREE.Vector3();

  function includeTriangle(box, pos, idx, i) {
    const { min, max } = box;
    for (let j = i; j < i + 3; j++) {
      const k = 3 * idx[j], x = pos[k], y = pos[k + 1], z = pos[k + 2];
      min.x = Math.min(min.x, x); min.y = Math.min(min.y, y); min.z = Math.min(min.z, z);
      max.x = Math.max(max.x, x); max.y = Math.max(max.y, y); max.z = Math.max(max.z, z);
    }
  }

  // Cells of a wide part: its triangles put in order by cell. Each has a ball around its points.
  function* cells(pos, idx, scratch, clock) {
    // Stable counting sort. Remember one cell number per triangle, rather
    // than growing a JS array of three vertex indices in every cell.
    const by = new Map(), groups = [], n = idx.length, owner = new Uint32Array(n / 3);
    let lastX, lastZ, c;
    for (let i = 0, t = 0; i < n; i += 3) {
      const at = 3 * idx[i], x = Math.floor(pos[at] / CELL), z = Math.floor(pos[at + 2] / CELL);
      if (x !== lastX || z !== lastZ) {
        const k = x + ',' + z;
        c = by.get(k);
        if (!c) {
          c = { id: groups.length, size: 0, box: new THREE.Box3() };
          by.set(k, c); groups.push(c);
        }
        lastX = x; lastZ = z;
      }
      owner[t++] = c.id; c.size += 3;
      includeTriangle(c.box, pos, idx, i);
      if (!(t & STEP - 1) && clock.late()) { yield; clock.start(); }
    }
    const out = [];
    let from = 0;
    for (const group of groups) {
      group.next = from;
      out.push({ from, to: from += group.size, box: halves(group.box), ball: group.box.getBoundingSphere(new THREE.Sphere()) });
    }
    for (let i = 0, t = 0; i < n; i += 3) {
      const group = groups[owner[t++]], j = group.next;
      scratch[j] = idx[i]; scratch[j + 1] = idx[i + 1]; scratch[j + 2] = idx[i + 2];
      group.next += 3;
      if (!(t & STEP - 1) && clock.late()) { yield; clock.start(); }
    }
    idx.set(scratch.subarray(0, n));
    return out;
  }

  // Fills pos (three numbers a point) and idx (counted from the part's own first point), both exactly as long as the part.
  // Returns its pieces: { from, to } in idx, the box and the ball around them. `turn` takes the part into the batch's space.
  function* bake(o, turn, pos, idx, clock) {
    const g = o.geometry, p = g.attributes.position, n = points(o), e = turn.elements;
    const direct = straight(p), { row, by: whole, step, from } = direct || {};
    let ax = Infinity, ay = Infinity, az = Infinity, bx = -Infinity, by = -Infinity, bz = -Infinity;
    for (let a = 0; a < n; a += STEP) {
      for (let i = a, b = Math.min(n, a + STEP); i < b; i++) {
        let x, y, z;
        if (direct) {
          const k = from + i * step;
          x = row[k]; y = row[k + 1]; z = row[k + 2];
          if (whole > 1) { x = Math.max(x / whole, -1); y = Math.max(y / whole, -1); z = Math.max(z / whole, -1); }
        } else { v.fromBufferAttribute(p, i); x = v.x; y = v.y; z = v.z; }
        const w = 1 / (e[3] * x + e[7] * y + e[11] * z + e[15]), k = 3 * i;
        const X = (e[0] * x + e[4] * y + e[8] * z + e[12]) * w, Y = (e[1] * x + e[5] * y + e[9] * z + e[13]) * w, Z = (e[2] * x + e[6] * y + e[10] * z + e[14]) * w;
        pos[k] = X; pos[k + 1] = Y; pos[k + 2] = Z;
        ax = Math.min(ax, X); ay = Math.min(ay, Y); az = Math.min(az, Z);
        bx = Math.max(bx, X); by = Math.max(by, Y); bz = Math.max(bz, Z);
      }
      if (clock.late()) { yield; clock.start(); }
    }
    const count = idx.length;
    if (g.index) {
      const all = corners(o);
      for (let a = 0; a < count; a += 4 * STEP) {
        idx.set(all.subarray ? all.subarray(a, Math.min(count, a + 4 * STEP)) : all.slice(a, a + 4 * STEP), a);
        if (clock.late()) { yield; clock.start(); }
      }
    } else for (let i = 0; i < count; i++) idx[i] = i;
    if (!g.boundingSphere) g.computeBoundingSphere();
    const ball = g.boundingSphere.clone().applyMatrix4(turn);
    if (ball.radius > WIDE) return { wide: true, pieces: yield* cells(pos, idx, new Uint32Array(count), clock) };
    return { wide: false, pieces: [{ from: 0, to: count, box: halves({ min: { x: ax, y: ay, z: az }, max: { x: bx, y: by, z: bz } }), ball }] };
  }
  return bake;
}

// The time a slice has used. One clock goes through a whole build.
export function createClock(ms = SLICE_MS, now = () => performance.now()) {
  let t = now();
  return { start() { t = now(); }, late: () => now() - t > ms };
}
