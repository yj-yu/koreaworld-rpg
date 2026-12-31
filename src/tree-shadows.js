import { InstancedBufferAttribute, InstancedMesh, Matrix4, StreamDrawUsage } from 'three';
import { planes, inSphere, inBox } from './shell-pool.js';

// Tell GL these rows are streamed. The packer and falling trees flag
// edits. DynamicDrawUsage in Three's WebGPU path also resends still trees.
const instanceBuffer = size => new InstancedBufferAttribute(new Float32Array(size), 16).setUsage(StreamDrawUsage);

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
// Count each parent before assigning rows. A dense square keeps only the
// bounds of its children. The count table holds no references to the patch.
const density = new Uint32Array((500 / FINE) ** 2);
function stands(a, pine, size = 125) {
  const cells = [], n = 500 / size, near = size === FINE;
  if (near) {
    density.fill(0);
    for (let i = 0; i < a.length; i += 16) {
      const x = Math.floor(a[i + 12] / size), z = Math.floor(a[i + 14] / size);
      density[(x & n - 1) + n * (z & n - 1)]++;
    }
  }
  for (let i = 0; i < a.length; i += 16) {
    const x = a[i + 12], y = a[i + 13], z = a[i + 14], h = a[i + 5];
    const parent = (Math.floor(x / size) & n - 1) + n * (Math.floor(z / size) & n - 1);
    const dense = near && density[parent] >= CROWD;
    // Keep parent, then child, then row order, including west of zero.
    const child = dense ? (Math.floor(x * 2 / size) & 1) + 2 * (Math.floor(z * 2 / size) & 1) : 0;
    const k = near ? 4 * parent + child : parent;
    const cell = cells[k] ||= { bounds: [x, y, z, x, y, z], rows: [], extra: dense ? [] : null };
    const b = cell.bounds;
    // Crown radius plus a tip displacement of at most .0784h in wind.
    const r = (pine ? .4 : .48) * h;
    b[0] = Math.min(b[0], x - r); b[3] = Math.max(b[3], x + r);
    b[1] = Math.min(b[1], y - .15 * h); b[4] = Math.max(b[4], y + h + 2);
    b[2] = Math.min(b[2], z - r); b[5] = Math.max(b[5], z + r);
    // One quarter of a wood remains beyond THIN.
    (dense && (i >> 4 & 3) ? cell.extra : cell.rows).push({ i, slot: -1 });
  }
  const groups = [];
  for (const c of cells) if (c) {
    if (!c.extra) {
      if (!near) c.dense = c.rows.length > 5 * CROWD;
      groups.push(c);
    } else {
      const { bounds, rows, extra } = c;
      if (rows.length) groups.push({ bounds, rows, dense: true });
      if (extra.length) groups.push({ bounds, rows: extra, dense: true, thin: true });
    }
  }
  return groups;
}

// A staged tile shows its trees in the pass that reveals it. Partition them
// while its buffers upload; the packers build whatever is still missing.
function groupsOf(h) {
  const s = h.lod || h;
  if (s.cells) return s.cells;
  // A new railway can remove rows while the camera is stationary.
  if (h.lod) s.at = null;
  const cells = s.cells = h.lod ? stands(h.a, s.pine, FINE) : stands(h.a, h.p.im.treeSlot === 'farC');
  // When turning away from a forest, one test can reject the whole
  // patch. Use the final crown bounds, including wall and bank edits.
  if (cells.length >= 6) {
    const b = s.standBounds = cells[0].bounds.slice();
    for (let i = 1; i < cells.length; i++) {
      const a = cells[i].bounds;
      for (let j = 0; j < 3; j++) {
        b[j] = Math.min(b[j], a[j]);
        b[j + 3] = Math.max(b[j + 3], a[j + 3]);
      }
    }
  } else s.standBounds = null;
  return cells;
}
export function prepareStands(h) {
  if (h.lod || h.p.im.treeSlot?.startsWith('far')) groupsOf(h);
}

// Distance includes the vertical axis so a wood seen from the air is
// not drawn leaf by leaf. Lone trees can ask for a shorter reach.
function treeDistance(b, eye) {
  return Math.max(b[0] - eye[0], 0, eye[0] - b[3]) ** 2
    + Math.max(b[1] - eye[1], 0, eye[1] - b[4]) ** 2
    + Math.max(b[2] - eye[2], 0, eye[2] - b[5]) ** 2;
}

// All three pools use the same focus. Test the whole patch first. If
// none of it can be close, only the thinning distance still matters.
function lodStands(h, eye, cells = groupsOf(h)) {
  const s = h.lod;
  if (s && s.at !== eye) {
    s.at = eye;
    const open = s.reach ?? OPEN, low = eye[3] < 1;
    const sparse = (low ? Math.min(OPEN_LOW, open) : open) ** 2;
    const dense = (low ? FULL_LOW : Math.min(eye[4] ? PHONE : FULL, open)) ** 2;
    const limit = (THIN * eye[3]) ** 2;
    const b = s.standBounds;
    const far = b && treeDistance(b, eye) >= Math.max(sparse, dense);
    // The common bounds are conservative. Remember whether this patch
    // actually contributed any full trees, including small groups.
    let allFar = true, changed = false;
    for (const c of cells) {
      const d = far && !c.thin ? Infinity : treeDistance(c.bounds, eye);
      const full = d < (c.dense ? dense : sparse);
      if (full !== c.full) { c.full = full; changed = true; }
      if (full) allFar = false;
      if (c.thin) c.off = d > limit;
    }
    s.far = allFar;
    s.detailChanged = changed;
  }
  return cells;
}

// A tile swap can move hundreds of trees in several distant parts of
// the buffer. Keep a span per block so we skip clean stands in between.
// Scratch space is shared for one synchronous pack. All offsets are floats.
const MAX_RANGES = 128, JOIN = 160 * 16; // bridge at most 10 KiB between blocks
const lo = new Uint32Array(MAX_RANGES), hi = new Uint32Array(MAX_RANGES);
function markTrees(first, end, shift) {
  const i = first >>> shift;
  lo[i] = hi[i] ? Math.min(lo[i], first) : first;
  hi[i] = Math.max(hi[i], end);
}
function collectTrees(ranges, end, shift) {
  for (const r of ranges) markTrees(r.start, r.start + r.count, shift);
  let n = 0;
  for (let i = 0; i < MAX_RANGES; i++) {
    if (!hi[i]) continue;
    const start = lo[i], stop = Math.min(end, hi[i]);
    hi[i] = 0;
    if (start >= stop) continue;
    const last = n && ranges[n - 1];
    if (last && start <= last.start + last.count + JOIN) last.count = Math.max(last.count, stop - last.start);
    else {
      const r = ranges[n++] ||= { start, count: 0 };
      r.start = start;
      r.count = stop - start;
    }
  }
  ranges.length = n;
}

// Keep a dense prefix. Evicting a tree costs at most one move from the end.
// Do not clear upload ranges between the simulation and the actual draw.
function packStands(p, frustum, eye, same) {
  const active = p.active ||= new Set(), order = p.order ||= [];
  const frame = p.frame = (p.frame || 0) + 1;
  const arrivals = p.arrivals ||= [];
  let count = 0, added = 0;
  for (const h of p.hs) {
    if (h.vis) p.scan = true;
    if (h.vis?.visible === false) { h.on = false; continue; }
    // A reveal can add stands between the tick and the draw. Revisit the
    // proxy above, but reuse unchanged patches from the immediately preceding
    // pass. A hidden patch doesn't advance and must be tested on its return.
    // Keep just the scan and matrices until the next pack. Retiring
    // stands must not keep the visibility proxy or its scene alive.
    const view = h.standView ||= { checked: -1, scan: -1, drawn: 0, source: h.a };
    const again = same && view.checked === frame - 1 && (!h.lod || h.lod.at === eye);
    view.checked = frame;
    if (again) {
      count += view.drawn;
      continue;
    }
    view.scan = frame;
    view.source = h.a;
    const before = count;
    const cells = groupsOf(h), bounds = (h.lod || h).standBounds;
    const visible = !bounds || inBox(frustum, bounds, 0, 3, 0);
    // Reverse the two corners to test the least favourable point of
    // the patch against each plane. Only split patches need more tests.
    const inside = visible && bounds && inBox(frustum, bounds, 3, 0, 0);
    // The two densities of a stand have the same bounds. Project
    // them once even when the edge of the screen cuts the patch.
    let lastBox, hit;
    if (visible) for (const c of lodStands(h, eye, cells)) {
      if (c.full || c.off) continue;
      if (!inside) {
        if (c.bounds !== lastBox) {
          lastBox = c.bounds;
          hit = inBox(frustum, lastBox, 0, 3, 0);
        }
        if (!hit) continue;
      }
      c.frame = frame;
      if (!c.patch) {
        arrivals.push(c);
        added += c.rows.length;
      }
      if (c.patch !== view) c.patch = view;
      count += c.rows.length;
    }
    view.drawn = count - before;
    h.on = count > before;
  }
  p.d = 0;
  p.im.count = count;
  p.im.visible = count > 0;
  const removed = order.length > count - added;
  if (!added && !removed) return;
  let m = p.im.instanceMatrix;
  if (count > m.count) {
    // A dense hillside can have more than one third of the original
    // capacity in a single species. Retire its old GPU buffer first.
    p.im.dispose();
    const next = instanceBuffer(Math.max(count, 24576) * 16);
    next.array.set(m.array);
    p.im.instanceMatrix = m = next;
  }
  let writes = false;
  // Power of two blocks, at least 128 matrices apiece.
  const shift = Math.max(11, Math.ceil(Math.log2(m.array.length / MAX_RANGES)));
  // A patch we reused this frame keeps the result of its last scan. A
  // stand expires when its patch is gone or a later scan skipped it.
  // Vacant positions form a temporary linked list inside the order
  // array. Each link is replaced by a tree before the next draw.
  let hole = -1;
  if (removed) {
    for (const c of active) if (c.patch.checked !== frame || c.frame !== c.patch.scan) {
      active.delete(c);
      c.patch = null;
      for (const row of c.rows) {
        const i = row.slot;
        row.slot = -1;
        if (i < count) {
          order[i] = hole;
          hole = i;
          writes = true;
          markTrees(i * 16, i * 16 + 16, shift);
        }
      }
    }
    // Only a survivor beyond the new end needs moving. Fill the
    // other holes with arrivals and leave the rest of the prefix alone.
    while (order.length > count) {
      const row = order.pop();
      if (row.slot < 0) continue;
      const i = hole;
      hole = order[i];
      order[i] = row;
      row.slot = i;
      m.array.copyWithin(i * 16, order.length * 16, order.length * 16 + 16);
    }
  }
  const start = order.length;
  for (const c of arrivals) {
    active.add(c);
    for (const row of c.rows) {
      row.slot = hole < 0 ? order.length : hole;
      if (hole >= 0) hole = order[hole];
      order[row.slot] = row;
      copyTree(m.array, row.slot * 16, c.patch.source, row.i, c.dense ? WIDE : 1);
    }
  }
  arrivals.length = 0;
  if (!count) m.clearUpdateRanges();
  else if (writes || count > start) {
    if (!writes && !m.updateRanges.length) m.addUpdateRange(start * 16, (count - start) * 16);
    else {
      if (count > start) markTrees(start * 16, count * 16, shift);
      collectTrees(m.updateRanges, count * 16, shift);
    }
    m.needsUpdate = true;
  }
}

// A tree can shade visible ground even if the whole stand is behind us.
// Keep its normal LOD and proxy checks, and only copy stems inside the
// existing shadow circle. Visible trees have first use of the buffer.
const SHADE = 96, CASTER = 2;
const close = (a, i, x, z) => (a[i + 12] - x) ** 2 + (a[i + 14] - z) ** 2 <= SHADE ** 2;

// Both the simulation and the renderer publish trees. A staged upload
// between them can introduce new patches even when the camera didn't move.
export function treePacker(pools, reach = () => 1, phone = () => false) {
  let eye;
  const world = new Matrix4(), projection = new Matrix4(), inverse = new Matrix4();
  // Orbiting changes the frustum. The shadow disk and the level of detail
  // stay centred on the player, even when a turn moves the camera by 12 m.
  return (cam, shadows, focus = cam.position) => {
    const same = projection.equals(cam.projectionMatrix) && inverse.equals(cam.matrixWorldInverse);
    if (!same) { projection.copy(cam.projectionMatrix); inverse.copy(cam.matrixWorldInverse); }
    let frustum;
    const { x, y, z } = focus, k = reach(), touch = !!phone(), moved = !eye || k !== eye[3] || touch !== eye[4] || Math.hypot(x - eye[0], y - eye[1], z - eye[2]) > 12;
    if (moved) eye = [x, y, z, k, touch];
    for (const p of pools.values()) {
      if (p.im.treeSlot?.startsWith('far')) {
        if (!same || moved || p.d || p.scan || !p.active) {
          p.scan = false;
          packStands(p, frustum ||= planes(cam, world), eye, same && !p.d && p.eye === eye);
          p.eye = eye;
        }
        continue;
      }
      let ch = p.d || p.shadows !== shadows || (shadows && (Math.abs(x - p.x) > 16 || Math.abs(z - p.z) > 16)), o = 0;
      if (same && !moved && !ch && !p.scan) continue;
      p.scan = false;
      frustum ||= planes(cam, world);
      for (const h of p.hs) {
        if (h.vis) p.scan = true; // proxy visibility can change independently
        const b = h.b, v = h.vis?.visible === false ? false : inSphere(frustum, b[0], b[1], b[2], b[3]) ? 1
          : shadows && h.lod && Math.hypot(b[0] - x, b[2] - z) <= b[3] + SHADE ? CASTER : false;
        // Movement can change which stands use the near model. Both
        // buffers share this decision, even if the distant pool ran first.
        // Keep any pending ranges until the draw. A shadow centre or a
        // falling tree can change the matrices independently.
        if (!ch && moved && v && v === h.on && h.lod && !shadows && !p.im.treeFalls?.size) {
          lodStands(h, eye);
          if (!h.lod.detailChanged) continue;
        }
        if (v !== h.on || v && h.lod && moved) {
          h.on = v;
          // A newly visible tile can consist entirely of distant trees.
          // Do not upload other trees for an empty trunk or crown range.
          // A different shadow centre still requires the usual recheck.
          if (!ch && !moved && h.lod && !p.im.treeFalls?.size && (!shadows || x === p.x && z === p.z)) {
            if (v) lodStands(h, eye);
            if (h.lod.at === eye && h.lod.far) continue;
          }
          ch = true;
        }
      }
      if (!ch) continue;
      const M = p.im.instanceMatrix, A = M.array, slot = p.im.treeSlot,
        narrow = slot?.startsWith('pine') ? PINE : slot?.endsWith('T') ? SLIM : 1;
      // Give the visible stands the first pass over the available space.
      for (let pass = 1; pass <= (shadows ? CASTER : 1); pass++) for (const h of p.hs) {
        if (h.on !== pass) continue;
        if (h.lod) {
          const cells = lodStands(h, eye);
          if (h.lod.far) continue;
          for (const c of cells) if (c.full && (pass === CASTER || o + c.rows.length * 16 <= A.length))
            for (const { i } of c.rows) if (pass !== CASTER || o < A.length && close(h.a, i, x, z))
              copyTree(A, o, h.a, i, c.dense ? narrow : 1), o += 16;
        } else if (o + h.a.length <= A.length) A.set(h.a, o), o += h.a.length;
      }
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
    if (!close(array, i, x, z)) continue;
    if (i !== next) for (let j = 0; j < 16; j++) {
      const tmp = array[next + j];
      array[next + j] = array[i + j];
      array[i + j] = tmp;
    }
    next += 16;
  }
  return next >> 4;
}
