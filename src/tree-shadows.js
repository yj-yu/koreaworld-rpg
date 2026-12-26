import { DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, Matrix4 } from 'three';
import { planes, inSphere } from './shell-pool.js';

const instanceBuffer = size => new InstancedBufferAttribute(new Float32Array(size), 16).setUsage(DynamicDrawUsage);

// The visible prefix is always written by the packer before drawing.
// Initialising 24,576 identity matrices on the first distant tile is wasted work.
export function treeInstances(geometry, material, capacity) {
  const im = new InstancedMesh(geometry, material, 0);
  im.instanceMatrix = instanceBuffer(capacity * 16);
  im.frustumCulled = false;
  im.receiveShadow = true;
  return im;
}

// A closed forest holds about 280 stems per hectare. Beyond FULL metres of
// the camera its trees are drawn with the mid-distance mesh, and beyond THIN
// only a quarter of them, as in the tiles further out. Scattered park and
// lawn trees keep their full model up to OPEN. CROWD tells the two apart.
// The distant crown is thin twigs in winter, so the change hardly shows.
// PHONE is the forest distance of a phone with the High setting: a wood of 300 trees in full would take a third of its triangles.
const FULL = 62, FULL_LOW = 24, PHONE = 24, OPEN = 130, OPEN_LOW = 50, THIN = 750, CROWD = 8, FINE = 500 / 16;
// Forest trees compete for light: a stem two thirds as thick as an open
// grown one of the same height. The crossed cards of the distant mesh cover
// less ground than the round crown they stand for, so widen them to match.
const SLIM = .66, WIDE = 1.3;
// Pine needles sit in pads on the bough ends, so crown and stem narrow together.
const PINE = .78;
function copyTree(A, o, a, i, w) {
  for (let j = 0; j < 16; j++) A[o + j] = a[i + j] * (j < 3 || j > 7 && j < 11 ? w : 1);
}

// Mid trees have no collision or shadow partner to keep in slot order.
// Partition the immutable matrices of each 500 m tile once, into 125 m squares.
// Near tiles use finer squares, shared by the full and the distant pools. Whether a wood stands there is read
// off squares of 31 m; a wood is then sorted in quarters of those, or a tree 60 m away would still be whole
// because its square begins 24 m away.
function squares(a, rows, pine, size) {
  const cells = [], n = 500 / size, count = rows ? rows.length : a.length >> 4;
  // During a tile swap walk the matrices directly. On subdivision each
  // row goes into exactly one child, so keep its original upload slot.
  for (let j = 0; j < count; j++) {
    const i = rows ? rows[j].i : j * 16;
    const x = a[i + 12], y = a[i + 13], z = a[i + 14], h = a[i + 5];
    const k = (Math.floor(x / size) & n - 1) + n * (Math.floor(z / size) & n - 1);
    const cell = cells[k] ||= { bounds: [x, y, z, x, y, z], rows: [] };
    const b = cell.bounds;
    // Crown radius plus a tip displacement of at most .0784h in wind.
    const r = (pine ? .4 : .48) * h;
    b[0] = Math.min(b[0], x - r); b[3] = Math.max(b[3], x + r);
    b[1] = Math.min(b[1], y - .15 * h); b[4] = Math.max(b[4], y + h + 2);
    b[2] = Math.min(b[2], z - r); b[5] = Math.max(b[5], z + r);
    cell.rows.push(rows ? rows[j] : { i, slot: -1 });
  }
  return cells.filter(Boolean);
}
function stands(a, pine, size = 125) {
  const cells = squares(a, null, pine, size);
  if (size === 125) {
    for (const c of cells) c.dense = c.rows.length > 5 * CROWD;
    return cells;
  }
  return cells.flatMap(c => {
    c.full = false;
    return c.rows.length < CROWD ? [c] : squares(a, c.rows, pine, size / 2);
  }).flatMap(c => {
    if (c.full === false) return [c];
    c.full = false;
    c.dense = true;
    const rest = { ...c, rows: c.rows.filter(r => r.i >> 4 & 3), thin: true };
    c.rows = c.rows.filter(r => !(r.i >> 4 & 3));
    return [c, rest].filter(c => c.rows.length);
  });
}

// A staged tile shows its trees in the pass that reveals it. Partition them
// while its buffers upload; the packers build whatever is still missing.
export function prepareStands(h) {
  if (h.lod) h.lod.cells ||= stands(h.a, h.lod.pine, FINE);
  else if (h.p.im.treeSlot?.startsWith('far')) h.cells ||= stands(h.a, h.p.im.treeSlot === 'farC');
}

// Distance from the camera to the box around a stand, height included, so
// that a wood seen from the air is not drawn leaf by leaf.
// open: some lone trees ask for less, such as those of apartment yards.
function sortStand(c, eye, scale, open = OPEN) {
  const b = c.bounds;
  let d = 0;
  for (let i = 0; i < 3; i++) d += Math.max(b[i] - eye[i], 0, eye[i] - b[i + 3]) ** 2;
  c.full = d < (scale < 1 ? c.dense ? FULL_LOW : Math.min(OPEN_LOW, open) : c.dense ? Math.min(eye[4] ? PHONE : FULL, open) : open) ** 2;
  c.off = c.thin && d > (THIN * scale) ** 2;
}

// One set of stands per near tile and species. Every pool asks with the same
// eye, so a tree is in the full pools or in the distant one, never in both.
function lodStands(h, eye) {
  const s = h.lod, cells = s.cells ||= stands(h.a, s.pine, FINE);
  if (s.at !== eye) {
    s.at = eye;
    for (const c of cells) sortStand(c, eye, eye[3], s.reach);
  }
  return cells;
}

function visible(frustum, b) {
  for (const p of frustum) {
    const { x, y, z } = p.normal;
    if (x * b[x > 0 ? 3 : 0] + y * b[y > 0 ? 4 : 1] + z * b[z > 0 ? 5 : 2] + p.constant < 0) return false;
  }
  return true;
}

// Keep a dense prefix. Evicting a tree costs at most one move from the end.
// Do not clear upload ranges between the simulation and the actual draw.
function packStands(p, frustum, eye, same) {
  const active = p.active ||= new Set(), order = p.order ||= [];
  const frame = p.frame = (p.frame || 0) + 1;
  let count = 0, arrived = false;
  for (const h of p.hs) {
    if (h.vis) p.scan = true;
    if (h.vis?.visible === false) { h.on = false; continue; }
    // A reveal can add stands between the tick and the draw. Revisit the
    // proxy above, but reuse unchanged patches from the immediately preceding
    // pass. A hidden patch doesn't advance and must be tested on its return.
    const again = same && h.checked === frame - 1 && (!h.lod || h.lod.at === eye);
    h.checked = frame;
    if (again) {
      if (h.on) for (const c of h.lod?.cells || h.cells) if (c.frame === frame - 1) {
        c.frame = frame;
        count += c.rows.length;
      }
      continue;
    }
    h.on = false;
    for (const c of h.lod ? lodStands(h, eye) : h.cells ||= stands(h.a, p.im.treeSlot === 'farC')) {
      if (c.full || c.off) continue;
      if (!visible(frustum, c.bounds)) continue;
      h.on = true;
      c.frame = frame;
      if (!c.source) { c.source = h.a; active.add(c); arrived = true; }
      count += c.rows.length;
    }
  }
  p.d = 0;
  p.im.count = count;
  p.im.visible = count > 0;
  if (!arrived && order.length === count) return;
  let m = p.im.instanceMatrix;
  if (count > m.count) {
    // A dense hillside can have more than one third of the original
    // capacity in a single species. Retire its old GPU buffer first.
    p.im.dispose();
    const next = instanceBuffer(Math.max(count, 24576) * 16);
    next.array.set(m.array);
    p.im.instanceMatrix = m = next;
  }
  let changed = false;
  for (const c of active) if (c.frame !== frame) {
    active.delete(c);
    c.source = null;
    for (const row of c.rows) {
      const last = order.pop(), i = row.slot;
      row.slot = -1;
      if (i === order.length) continue;
      order[i] = last; last.slot = i;
      m.array.copyWithin(i * 16, order.length * 16, order.length * 16 + 16);
      if (i < count) { m.addUpdateRange(i * 16, 16); changed = true; }
    }
  }
  const start = order.length;
  if (arrived) for (const c of active) if (c.rows[0].slot === -1) {
    for (const row of c.rows) {
      row.slot = order.length;
      order.push(row);
      copyTree(m.array, row.slot * 16, c.source, row.i, c.dense ? WIDE : 1);
    }
  }
  if (count > start) { m.addUpdateRange(start * 16, (count - start) * 16); changed = true; }
  if (!count) m.clearUpdateRanges();
  else if (changed) {
    // Limit pending ranges even if many simulation ticks precede a draw.
    if (m.updateRanges.length > 128) {
      m.clearUpdateRanges();
      m.addUpdateRange(0, count * 16);
    }
    m.needsUpdate = true;
  }
}

// Both the simulation and the renderer publish trees. A staged upload
// between them can introduce new patches even when the camera didn't move.
export function treePacker(pools, reach = () => 1, phone = () => false) {
  let eye;
  const world = new Matrix4(), projection = new Matrix4(), inverse = new Matrix4();
  return (cam, shadowsOn) => {
    const same = projection.equals(cam.projectionMatrix) && inverse.equals(cam.matrixWorldInverse);
    if (!same) { projection.copy(cam.projectionMatrix); inverse.copy(cam.matrixWorldInverse); }
    let frustum;
    const at = cam.position, k = reach(), touch = !!phone(), moved = !eye || k !== eye[3] || touch !== eye[4] || Math.hypot(at.x - eye[0], at.y - eye[1], at.z - eye[2]) > 12;
    if (moved) eye = [at.x, at.y, at.z, k, touch];
    for (const p of pools.values()) {
      if (p.im.treeSlot?.startsWith('far')) {
        if (!same || moved || p.d || p.scan || !p.active) {
          p.scan = false;
          packStands(p, frustum ||= planes(cam, world), eye, same && !p.d && p.eye === eye);
          p.eye = eye;
        }
        continue;
      }
      const { x, z } = cam.position, shadows = shadowsOn;
      let ch = p.d || p.shadows !== shadows || (shadows && (Math.abs(x - p.x) > 16 || Math.abs(z - p.z) > 16)), o = 0;
      if (same && !moved && !ch && !p.scan) continue;
      p.scan = false;
      frustum ||= planes(cam, world);
      for (const h of p.hs) {
        if (h.vis) p.scan = true; // proxy visibility can change independently
        const b = h.b, v = h.vis?.visible !== false && inSphere(frustum, b[0], b[1], b[2], b[3]);
        if (v !== h.on) h.on = v, ch = 1;
        if (v && h.lod && moved) ch = 1;
      }
      if (!ch) continue;
      const M = p.im.instanceMatrix, A = M.array, slot = p.im.treeSlot,
        narrow = slot?.startsWith('pine') ? PINE : slot?.endsWith('T') ? SLIM : 1;
      for (const h of p.hs) if (h.on && h.lod) {
        for (const c of lodStands(h, eye)) if (c.full && o + c.rows.length * 16 <= A.length)
          for (const { i } of c.rows) copyTree(A, o, h.a, i, c.dense ? narrow : 1), o += 16;
      } else if (h.on && o + h.a.length <= A.length) A.set(h.a, o), o += h.a.length;
      p.shadows = shadows; p.x = x; p.z = z;
      p.near = shadows ? packTreeShadows(A, o, x, z) : 0;
      p.im.castShadow = p.near > 0;
      // The render camera can change the packed slots after the simulation tick.
      if (p.im.treeFalls?.size) for (let i = 0; i < o; i += 16) {
        const pose = p.im.treeFalls.get(A[i+12] + ',' + A[i+14]);
        if (pose) pose.current.toArray(A,i);
      }
      p.d = 0; p.im.count = o >> 4; M.clearUpdateRanges();
      // A zero-length range would upload the entire backing array.
      if (o) { M.addUpdateRange(0, o); M.needsUpdate = true; }
    }
  };
}

// Keep one instance buffer for collision, color and shadow passes. Only the
// prefix within the shadow footprint needs to reach the depth renderer.
export function packTreeShadows(array, end, x, z) {
  let next = 0;
  for (let i = 0; i < end; i += 16) {
    const dx = array[i + 12] - x, dz = array[i + 14] - z;
    if (dx * dx + dz * dz > 96 * 96) continue;
    if (i !== next) for (let j = 0; j < 16; j++) {
      const tmp = array[next + j];
      array[next + j] = array[i + j];
      array[i + j] = tmp;
    }
    next += 16;
  }
  return next >> 4;
}
