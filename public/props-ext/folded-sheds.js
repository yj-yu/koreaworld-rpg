// Sloping steel sheets for low workshops. Cut each fold to the actual streamed roof,
// including party walls, chamfers and notches. No rectangular proxy over a back lane.
// Each valley-to-valley strip supplies one of ChunkCollider's standard gable ridges.
import { rgb, rnd } from './storefront-kit.js';

const trim = rgb(0x454a4b), zinc = rgb(0x8c9697), glazing = rgb(0x8da6a8);
const tint = (c, f) => c.map(v => Math.min(1, v * f));
const limits = (p, axis) => [Math.min(...p.map(a => a[axis])), Math.max(...p.map(a => a[axis]))];
const cut = (p, x, sign) => {
  const out = [];
  let a = p.at(-1);
  for (const b of p) {
    if ((a[0] - x) * (b[0] - x) < 0) out.push([x, a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0])]);
    if ((b[0] - x) * sign >= 0) out.push(b);
    a = b;
  }
  return out;
};

// Work in metres about a common origin so the GPU resolves folded edges of a few cm.
// The four points of a trapezoid can meet at a single endpoint on a clipped corner.
function batch(ox, oz) {
  const pos = [], col = [], idx = [], roofs = [];
  function face(points, colour, outward) {
    const [a, b, c, d] = points, base = pos.length / 3;
    for (const [x, y, z] of points) { pos.push(x - ox, y, z - oz); col.push(...colour); }
    const tri = (i, j, k, p, q, r) => {
      const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2];
      const dot = (uy * vz - uz * vy) * outward[0] + (uz * vx - ux * vz) * outward[1] + (ux * vy - uy * vx) * outward[2];
      if (Math.abs(dot) > 1e-7) idx.push(base + i, base + (dot > 0 ? j : k), base + (dot > 0 ? k : j));
    };
    tri(0, 1, 2, a, b, c); tri(0, 2, 3, a, c, d);
  }
  return { pos, col, idx, face, roofs, ox, oz };
}

function fit(list, { at: [x, z], face, bays }) {
  const angle = face * Math.PI / 180, nx = Math.sin(angle), nz = -Math.cos(angle);
  // Match the live wall midpoint, direction and bay count. Parcel indices can change
  // after a tile rebake. Skip a changed storefront or an already pitched host.
  for (const b of list) {
    if (b.k !== 3 || !b.tops || b.ridge || b.fittedRoof || x < b.x0 - .1 || x > b.x1 + .1 || z < b.z0 - .1 || z > b.z1 + .1) continue;
    const p = b.pts;
    for (let i = 0; i < p.length; i += 2) {
      const j = (i + 2) % p.length, dx = p[j] - p[i], dz = p[j + 1] - p[i + 1], len = Math.hypot(dx, dz);
      if (Math.hypot(x - p[i] - dx / 2, z - p[i + 1] - dz / 2) > .1 ||
          Math.abs(dx * nx + dz * nz) > len * .025 || Math.round(len / 4.5) !== bays.length ||
          Math.abs(b.top - b.tops[i / 2] - .6) > .02 || !Number.isFinite(b.tops[i / 2])) continue;
      const flip = (dx * nz - dz * nx < 0 ? -1 : 1) / len;
      return [b, dx * flip, dz * flip];
    }
  }
}

// u along the shop wall, v into the shop. Use signed area to find exterior edges
// even in the re-entrant corners of an L-shaped shed.
function shed(B, list, site) {
  const anchor = fit(list, site);
  if (!anchor) return;
  const [host, ax, az] = anchor, [x, z] = site.at, [folds, rise, colour] = site.roof;
  const P = [], A = host.pts, top = host.top, eave = top + .155, sheet = rgb(colour);
  for (let i = 0; i < A.length; i += 2) {
    const dx = A[i] - x, dz = A[i + 1] - z;
    P.push([dx * ax + dz * az, dx * az - dz * ax]);
  }
  const point = (u, v, y) => [x + ax * u + az * v, y, z + az * u - ax * v];
  const [left, right] = limits(P, 0), [front, back] = limits(P, 1);
  const run = (right - left) / (2 * folds), base = left + run;
  const edges = P.map((b, i) => [P[(i + P.length - 1) % P.length], b]);
  const side = Math.sign(edges.reduce((s, [a, b]) => s + a[0] * b[1] - a[1] * b[0], 0));
  const high = (u, mid) => eave + rise * (1 - Math.abs(u - mid) / run);
  const up = [0, 1, 0];
  for (let i = 0; i < folds; i++) {
    const mid = base + 2 * run * i, strip = cut(cut(P, mid - run, 1), mid + run, -1);
    const ring = strip.map(([u, v]) => point(u, v, 0));
    const [x0, x1] = limits(ring, 0), [z0, z1] = limits(ring, 2);
    const [a, , b] = point(mid, front, 0), [c, , d] = point(mid, back, 0);
    B.roofs.push({ x0, z0, x1, z1, pts: ring.flatMap(([px, , pz]) => [px, pz]),
      low: top, top: eave + rise, walkableRoof: true, ridge: [a, b, c, d, rise, run, 0] });
  }

  // Scan the polygon across the full depth of every sheet. Each cut in the ridge
  // or in a boundary is a panel edge. A strip of wired glass replaces a steel
  // sheet, so there is never a second opaque plane underneath the glass.
  const grooves = Math.max(4, Math.round((back - front) / 1.18));
  const rows = Array.from({ length: grooves + 1 }, (_, k) => front + k * (back - front) / grooves);
  const breaks = [...rows, ...P.map(p => p[1])].sort((a, b) => a - b);
  const peaks = Array.from({ length: 2 * folds + 1 }, (_, k) => left + k * run);
  for (let j = 1; j < breaks.length; j++) {
    const f = breaks[j - 1], t = breaks[j], v = (f + t) / 2;
    if (t - f < 1e-6) continue;
    const k = Math.floor(grooves * (v - front) / (back - front));
    const lines = edges.filter(([a, b]) => (a[1] > v) !== (b[1] > v)).map(([a, b]) =>
      s => a[0] + (b[0] - a[0]) * (s - a[1]) / (b[1] - a[1])).sort((a, b) => a(v) - b(v));
    for (let l = 0; l < lines.length; l += 2) {
      const r = lines[l], s = lines[l + 1];
      const band = [[r(f), f], [s(f), f], [s(t), t], [r(t), t]];
      for (let m = 0; m < 2 * folds; m++) {
        const mid = peaks[m | 1], u0 = peaks[m], u1 = peaks[m + 1];
        const pane = k > 1 && k < grooves - 1 && (k + (m >> 1) * 2) % 6 === 3;
        const tintK = .82 + .29 * rnd(k + site.face, m + .7);
        const panel = (lo, hi, y, paint, zone = band) => {
          const poly = cut(cut(zone, lo, 1), hi, -1);
          if (poly.length < 3) return;
          const a = poly.map(([u, v]) => point(u, v, high(u, mid) + y));
          for (let i = 1; i < a.length - 1; i += 2) B.face([a[0], a[i], a[i + 1], a[i + 2] || a[i + 1]], paint, up);
        };
        panel(u0, u1, 0, tint(pane ? glazing : sheet, tintK));
        // Folded zinc ridge, gutter seam, and raised standing seams down the slope.
        const peak = m & 1;
        panel(peak ? u0 : u1 - .105, peak ? u0 + .105 : u1, .024, zinc);
        if (f === rows[k] && k) {
          const q = Math.min(t, f + .047);
          panel(u0, u1, .017, pane ? trim : tint(sheet, .58), [[r(f), f], [s(f), f], [s(q), q], [r(q), q]]);
        }
        if (pane) for (const part of [.33, .67]) {
          const u = u0 + part * run;
          panel(u - .026, u + .026, .012, trim);
        }
      }
    }
  }

  // Close the whole skirt from the original cap, including the two ends of each
  // gable and any recessed bay. Each outward face follows the edge of its host.
  for (const [[u0, v0], [u1, v1]] of edges) {
    const du = u1 - u0, dv = v1 - v0, len = Math.hypot(du, dv);
    if (len < .001) continue;
    const ou = side * dv / len, ov = -side * du / len, outward = [ou * ax + ov * az, 0, ou * az - ov * ax];
    const at = (t, y, offset = 0) => point(u0 + du * t + ou * offset, v0 + dv * t + ov * offset, y);
    const ts = [0, 1];
    if (du) for (const u of peaks) {
      const s = (u - u0) / du;
      if (s > 1e-6 && s < 1 - 1e-6) ts.push(s);
    }
    ts.sort((a, b) => a - b);
    for (let k = 1; k < ts.length; k++) {
      const a = ts[k - 1], b = ts[k], mean = u0 + du * (a + b) / 2;
      const mid = base + 2 * run * Math.min(folds - 1, Math.floor((mean - left) / (2 * run)));
      const y0 = high(u0 + du * a, mid), y1 = high(u0 + du * b, mid);
      const strip = (lo, hi, l0, l1, h0, h1, offset, c) => B.face([at(lo, l0, offset), at(hi, l1, offset), at(hi, h1, offset), at(lo, h0, offset)], c, outward);
      strip(a, b, top, top, y0, y1, 0, tint(sheet, .78));
      strip(a, b, y0 - .09, y1 - .09, y0, y1, .018, trim);
      strip(a, b, top, top, top + .08, top + .08, .009, trim);
      const n = Math.floor(len * (b - a) / .65);
      for (let j = 0; j < n; j++) {
        const p = (j + .05) / n, q = (j + .95) / n;
        if (y0 + (y1 - y0) * (y0 > y1 ? q : p) < top + .66) continue;
        const l = a + (b - a) * p, r = a + (b - a) * q;
        strip(l, r, top + .15, top + .15, top + .54, top + .54, .012, trim);
        strip(l + .04 / len, r - .04 / len, top + .19, top + .19, top + .5, top + .5, .022, tint(glazing, .34 + .4 * rnd(j + x, z)));
      }
    }
  }
}

export function* sheds(list, sites) {
  const B = batch(...sites[0].at);
  for (const site of sites) if (site.roof) { shed(B, list, site); yield; }
  return B;
}

// One GPU batch and one set of matching landings. A chunk can retire while a
// generator is suspended, even if the camera stays within the district.
export function createSheds(THREE, scene, key, sites) {
  let previous, owner, job, mesh, roofs;
  function dispose() {
    if (mesh) {
      owner.removeExtra(roofs);
      mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose();
    }
    previous = owner = mesh = roofs = job = null;
  }
  function tick(coll, budget) {
    const list = coll?.byChunk?.get(key);
    if (list !== previous || owner !== coll) {
      dispose();
      owner = coll; previous = list;
      if (list && coll.addExtra && coll.removeExtra) job = sheds(list, sites);
    }
    if (!job) return;
    const start = performance.now();
    do {
      const result = job.next();
      if (!result.done) continue;
      job = null;
      const B = result.value;
      if (!B.idx.length) return;
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(B.pos, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(B.col, 3));
      geo.setIndex(B.idx); geo.computeVertexNormals(); geo.computeBoundingSphere();
      mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .63, metalness: .22 }));
      mesh.position.set(B.ox, 0, B.oz); mesh.receiveShadow = true; mesh.name = 'folded-sheds';
      roofs = B.roofs; owner.addExtra(roofs); scene.add(mesh);
      break;
    } while (performance.now() - start < budget);
    return !!job;
  }
  return { tick, dispose, tileKey: key };
}
