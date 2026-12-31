// A fictional district waste transfer station. Follow the directed roads from
// the collection stop instead of picking a point across a river or railway.
export const street = e => e && !e.dead && !e.ys && !e.cf && !e.tun && !e.bridge && !e.ring && e.c >= 1 && e.c <= 5;
const gap = (p, x, z) => Math.hypot(x - p.x, z - p.z);

// Place the intake beside the street, with a clear approach from the curb.
// Reject intersections, buildings and slopes before assigning the destination.
export function yard(g, road, sides = [-1, 1]) {
  const coll = g.streamer?.collider;
  if (!coll || !Number.isFinite(road.w)) return;
  for (const side of sides) {
    const dx = side * road.dz, dz = -side * road.dx, reach = road.w / 2 + 8;
    const x = road.x + dx * reach, z = road.z + dz * reach;
    const y = g.heightAt(x, z);
    function clear(fwd, across, radius) {
      const u = x + dx * fwd + dz * across, v = z + dz * fwd - dx * across;
      if (fwd >= -5 && coll.kindAt(u, v) === 1) return false;
      const h = g.heightAt(u, v);
      return Number.isFinite(h) && Math.abs(h - y) < .55 && !(coll.roofAt?.(u, v, Infinity) > h + 1.5) &&
        !coll.hits?.({ x: u, y: h, z: v }, radius);
    }
    if (!clear(0, 0, 3.2) || !clear(-7, 0, 1.8) || !clear(-reach + 1, 0, 1.8)) continue;
    if ([-4, 0, 4].every(f => [-2, 2].every(a => clear(f, a, 2.1)))) return { x, z, dx, dz, w: 6 };
  }
}

export function depotFor(g, pos) {
  const { edges, edgeBuckets, nodes } = g.traffic?.graph || {};
  let start, closest = 45;
  const gx = Math.floor(pos.x / 250), gz = Math.floor(pos.z / 250);
  for (let i = gx - 1; i <= gx + 1; ++i) for (let j = gz - 1; j <= gz + 1; ++j) {
    for (const id of edgeBuckets?.get(i * 100003 + j) || []) {
      const e = edges[id];
      if (!street(e)) continue;
      const a = e.pts;
      for (let k = 0; k + 3 < a.length; k += 2) {
        const x = a[k], z = a[k + 1], u = a[k + 2] - x, v = a[k + 3] - z;
        const t = Math.max(0, Math.min(1, ((pos.x - x) * u + (pos.z - z) * v) / (u * u + v * v)));
        const d = gap(pos, x + u * t, z + v * t);
        if (d < closest) { start = e; closest = d; }
      }
    }
  }

  const queue = start ? [start] : [], seen = new Set(queue);
  const candidates = [];
  for (let i = 0; i < queue.length; ++i) {
    const e = queue[i], a = e.pts;
    if (e.c >= 2 && e.w >= 5 && e.w <= 18) {
      for (let k = 0; k + 3 < a.length; k += 2) {
        const u = a[k + 2] - a[k], v = a[k + 3] - a[k + 1], len = Math.hypot(u, v);
        if (len < 10) continue;
        const x = a[k] + u / 2, z = a[k + 1] + v / 2, d = gap(pos, x, z);
        const score = Math.abs(d - 400) + Math.abs(e.w - 8) * 6;
        if (d < 100 || d > 650) continue;
        candidates.push({ x, z, dx: u / len, dz: v / len, w: e.w, score });
      }
    }
    for (const id of nodes?.[e.v]?.[3] || []) {
      if (queue.length >= 384) break;
      const next = edges[id];
      if (!street(next) || seen.has(next) || next.u !== e.v) continue;
      seen.add(next); queue.push(next);
    }
  }
  candidates.sort((a, b) => a.score - b.score);
  for (const road of candidates.slice(0, 64)) {
    const bay = yard(g, road);
    if (bay) return bay;
  }
  // Some small towns stream surface roads before traffic is available.
  for (let i = 0; i < 16; ++i) {
    const r = 400 - i * 19;
    const p = g.streamer?.nearestRoad?.(pos.x + r * Math.cos(i * 2.4), pos.z + r * Math.sin(i * 2.4), 80);
    if (p && gap(pos, p.x, p.z) >= 80 && p.w >= 4 && p.w <= 18) {
      const bay = yard(g, p);
      if (bay) return bay;
    }
  }
}

// A drive-through weighbridge with a slotted intake, striped guards, a
// clerestory and paired green arrows. One batch, built only on approach.
export function buildDepot(T, scene, p, height, extra) {
  const m = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshStandardMaterial({ roughness: .64 }), 128);
  m.name = 'district-waste-intake';
  const pose = new T.Object3D(), tint = new T.Color();
  const span = p.w / 2 + .45, width = span * 2;
  const steel = 0x48545b, panel = 0xdce3da, green = 0x11614e, yellow = 0xffba32;
  m.count = 0;
  function box(x, y, z, w, h, d, color, angle = 0) {
    pose.position.set(x, y, z); pose.scale.set(w, h, d); pose.rotation.z = angle; pose.updateMatrix();
    m.setMatrixAt(m.count, pose.matrix); m.setColorAt(m.count++, tint.set(color));
  }
  m.position.set(p.x, height(p.x, p.z), p.z);
  const slope = (height(p.x + p.dx * 4, p.z + p.dz * 4) - height(p.x - p.dx * 4, p.z - p.dz * 4)) / 8;
  m.rotation.set(-Math.atan(slope), Math.atan2(p.dx, p.dz), 0, 'YXZ');
  box(0, .016, 0, width - .8, .03, 10, 0x253337);
  for (let i = -14; i <= 14; ++i) box(0, .04, i * .33, width - 1, .025, .17, steel);
  box(0, 5.85, 0, width + .8, .35, 10.6, green);
  box(0, 6.13, 0, width + .9, .23, 10.8, panel);
  box(0, 6.45, 0, width * .58, .52, 7, steel);
  box(0, 6.78, 0, width * .63, .18, 7.4, green);
  for (const s of [-1, 1]) {
    box(s * (span - .55), .06, 0, .16, .035, 10, yellow);
    box(s * span, 2.53, 0, .22, 5.1, 8.5, panel);
    box(s * span, .82, 0, .28, 1.64, 8.5, green);
    box(s * span, 3.82, 0, .28, 1.02, 8.5, 0x375663);
    for (let i = -3; i <= 3; i++) box(s * span, 2.52, i * 1.08, .36, 5, .095, steel);
    box(s * span, 5.3, 0, .32, .82, 10, panel);
    box(s * (span - .6), 5.61, 0, .19, .16, 9, 0xfff5bb);
    box(0, 5.39, s * 4.93, width, .65, .34, green);
    for (const a of [-1, 1]) {
      box(a * .2, 5.4, s * 5.12, .54, .13, .06, 0xcaff60, a * .62);
      box(s * span, 2.25, a * 4.25, .45, 5.5, .53, steel);
      box(s * span, .62, a * 4.25, .68, 1.37, .79, 0x282d32);
      for (let j = 0; j < 3; ++j) box(s * span, .27 + j * .43, a * 4.25, .7, .18, .81, yellow);
      box(s * span, 3.2, a * 4.25, .5, .29, .59, 0x40ff99);
    }
  }
  scene.add(m);
  const walls = [];
  if (extra) for (const side of [-1, 1]) {
    const x = p.x + side * span * p.dz, z = p.z - side * span * p.dx;
    const pts = new Float32Array(8);
    let i = 0;
    for (const [a, b] of [[-.26, -4.6], [.26, -4.6], [.26, 4.6], [-.26, 4.6]]) {
      pts[i++] = x + a * p.dz + b * p.dx;
      pts[i++] = z - a * p.dx + b * p.dz;
    }
    const w = .26 * Math.abs(p.dz) + 4.6 * Math.abs(p.dx), d = .26 * Math.abs(p.dx) + 4.6 * Math.abs(p.dz);
    walls.push({ pts, x0: x - w, x1: x + w, z0: z - d, z1: z + d, top: m.position.y + 5.5 });
  }
  extra?.push(...walls);
  return () => {
    for (const wall of walls) {
      const i = extra.indexOf(wall);
      if (i >= 0) extra.splice(i, 1);
    }
    m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); m.dispose();
  };
}
