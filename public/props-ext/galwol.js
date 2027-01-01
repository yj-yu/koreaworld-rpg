// Gyeongbu line, Galwol-dong underpass and Hangang-daero 87-gil
// (OSM 584841566, 531773877). At Namyeong Station the four lanes of
// Hangang-daero 77-gil follow NGII B2238C648326 and B2238C648328.
// Wall extents and grades are estimates relative to game terrain.
const level = 26.4;
export const namyeong = {
  y: level + 1.6,
  sign: { ko: '남영', en: 'Namyeong', number: '134' },
  // Silver cladding around the green roof posts.
  column: Array.from({ length: 8 }, (_, i) => [.215 * Math.cos(i * Math.PI / 4), .215 * Math.sin(i * Math.PI / 4)]),
  beam: [.031, .195, .121],
  post: [.52, .55, .58],
  band: [.012, .057, .204],
};

export function bed(x, z) {
  if (z < 2130 || z > 3290 || x < -633 || x > -577) return -Infinity;
  return plane(x, z);
}

// Take out the fall across the tracks before the island platform.
// All six lines pass the entrance on a single level. The street
// beneath is a valley in the DEM, not a valley in the railway.
function plane(x, z) {
  if (z >= 2720) return z < 3005 ? level : level - (z - 3005) / 30;
  const h = z < 2373 ? 30.6 + (z - 2373) * .009 : z < 2400 ? 30.6
    : z < 2480 ? 30.6 - (z - 2400) * .02 : 29 - (z - 2480) * (29 - level) / 240;
  return h + (x + 600) * .052 * Math.min(1, (2720 - z) / 240);
}

// Apply this after subdivision, before indexing the track, sleepers,
// contact wire and trains. The surface and the shared bank use the same
// profile at both detail levels. 3 means a hidden multi-track crossing.
export function grade(samples) {
  let raised = false;
  for (const p of samples) {
    const y = bed(p[0], p[1]);
    if (!Number.isFinite(y)) continue;
    if (y <= p[2] && p[3] !== 3 && (p[1] < 2368 || p[1] > 3220)) continue;
    p[2] = y;
    p[3] = 1;
    p.retained = raised = true;
  }
  return raised;
}

// Cross sections [z at x=-600, west edge, east edge, skew, opening].
// The walls pull in between the ends of the houses. Keep the three street
// openings parallel to their own roads, including the eastward bend.
export const sections = [
  [2130, -618, -583], [2188, -622, -582.9], [2305, -622, -582.1],
  [2368, -626, -581.3],
  [2378.12, -629, -581.3, .15238, 1], [2392.64, -629, -581.3, .15238],
  [2401, -625, -581.3], [2407.1, -618, -581.85],
  [2438, -615.3, -583.2], [2465, -614.7, -583.4],
  [2468.6, -614.9, -583.45, .09545, 2], [2475.88, -615.15, -583.45, .09545],
  [2480, -615.3, -583.5], [2540, -615.3, -584.3], [2600, -615.2, -583.8],
  [2660, -615.2, -582.1], [2720, -615.4, -581.5],
  [2733.7, -618.4, -581.5, .212, 3], [2758.6, -618.4, -581.5, .212],
  [2772, -615.2, -581.5], [2884, -615.1, -580.3], [3005, -614.4, -579],
  [3050, -614.3, -580], [3100, -614.3, -581.5], [3150, -616.8, -585.2],
  [3210, -621.8, -590.2], [3250, -625.3, -593.9], [3290, -628.8, -597],
];

// The collider takes one plane per footprint. The changing cross
// slope in front of the station needs both triangles of a panel.
function solid(points, open, out) {
  const [a, b, c, d] = points;
  const dx = b[0] - a[0], dz = b[2] - a[2], ex = c[0] - a[0], ez = c[2] - a[2];
  const det = dx * ez - dz * ex;
  const u = ((b[1] - a[1]) * ez - (c[1] - a[1]) * dz) / det;
  const v = ((c[1] - a[1]) * dx - (b[1] - a[1]) * ex) / det;
  if (d && Math.abs(d[1] - a[1] - u * (d[0] - a[0]) - v * (d[2] - a[2])) > .02) {
    solid([a, b, c], open, out);
    solid([a, c, d], open, out);
    return;
  }
  const hi = points.reduce((p, q) => p[1] > q[1] ? p : q);
  const xs = points.map(p => p[0]), zs = points.map(p => p[2]);
  const pts = new Float32Array(points.flatMap(p => [p[0], p[2]]));
  const box = { pts, x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs),
    top: hi[1] + .3, walkableRoof: true, see: true };
  if (u || v) box.ridge = [hi[0], hi[2], hi[0] - v, hi[2] + u, Math.hypot(u, v) * 160, 160, 0];
  if (open) box.low = Math.min(...points.map(p => p[1])) - .65;
  out.push(box);
}

const gravel = [.099, .087, .075], block = [.415, .407, .385], lintel = [.5, .495, .475];
const fence = [.035, .1, .065], dark = [.096, .098, .102], stripe = [.93, .63, .068];
const inside = [.232, .217, .196];
const shift = (p, y) => [p[0], p[1] + y, p[2]];
const between = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

export function build({ quad, conc, px, pz, low, newSigns }) {
  // The rail layer rebuilds on 250 m cells. A player can reach
  // either end of the bank before the next rebuild. Use the distance
  // to its whole length and cover at least the diagonal of a cell.
  const near = Math.hypot(px + 600, Math.max(2130 - pz, pz - 3290, 0)) < (low ? 398 : 563);
  const boxes = [], shade = [];
  function face(a, b, from, to, col) {
    const l = Math.hypot(b[0] - a[0], b[2] - a[2]);
    const uv = col === fence ? (s, y) => [s, 6.3 + y - from] : (s, y) => conc(s, to - y);
    quad(shift(a, from), shift(b, from), shift(b, to), shift(a, to), col,
      uv(0, from), uv(l, from), uv(l, to), uv(0, to));
  }
  function portal(a, b, c, d, detail) {
    // Reuse the ceiling and recessed strips of the station shader.
    // Keep whole bays over the road. No lamp meshes or local lights.
    const u = -2.25, v = -510.5;
    const t = u + 3 * Math.round((d[2] - a[2]) / 4);
    const s = v + 6 * Math.round((b[0] - a[0]) / 6);
    quad(shift(a, -.65), shift(b, -.65), shift(c, -.65), shift(d, -.65),
      inside, [u, v], [u, s], [t, s], [t, v]);
    for (const [u, v] of [[a, b], [c, d]]) {
      face(u, v, -10, -.65, inside);
      if (!detail) continue;
      const sign = u === a ? 1 : -1;
      const start = [u[0], u[1], u[2] + sign * .024], end = [v[0], v[1], v[2] + sign * .024];
      face(start, end, -2.45, -2.25, lintel);
      face(start, end, -2.25, -2.15, dark);
    }
    if (!detail) return;
    for (const [u, v] of [[a, d], [b, c]]) {
      // The west mouth of 87-gil turns 25 cm across its width.
      // Follow both ends of the lintel or the bars sink behind it.
      const dx = v[0] - u[0], dz = v[2] - u[2], len = Math.hypot(dx, dz);
      const lift = (u === a ? -.026 : .026) / len, n = Math.round(len / .48);
      const mark = (i, y) => {
        const [x, h, z] = between(u, v, (i + .4 * (y + .55)) / (n + .128));
        return [x + dz * lift, h + y, z - dx * lift];
      };
      for (let i = 0; i < n; i++)
        quad(mark(i, -.55), mark(i, -.23), mark(i + 1, -.23), mark(i + 1, -.55), i % 2 ? dark : stripe);
    }
  }
  // Front of the small entrance under the span (OSM 619341332).
  // Match the existing footprint instead of placing a second building.
  if (Math.hypot(px + 589, pz - 2755) < (low ? 262 : 382)) {
    const at = (u, y, out) => [-588.75 + .987 * u - .16 * out, y, 2755.55 - .16 * u - .987 * out];
    const front = (u, v, y, top, depth, col) =>
      quad(at(u, y, depth), at(v, y, depth), at(v, top, depth), at(u, top, depth), col);
    front(-2.75, 2.75, 19.8, 25.4, .24, dark);
    // Four glazed leaves. Reuse the station window, including the
    // light behind it at night. Doors, returns and canopy are estimates.
    const trim = namyeong.post, w = 2.77;
    for (let i = -2; i < 2; i++) {
      const x = i * 1.14, l = x + .05, r = x + 1.09, s = i + 3;
      quad(at(l, 20.25, .264), at(r, 20.25, .264), at(r, 24.18, .264), at(l, 24.18, .264),
        trim, [s, 64.18], [s + 1, 64.18], [s + 1, 64.82], [s, 64.82]);
      front(l, r, 21.52, 21.68, .28, namyeong.band);
      front(l, r, 20.25, 20.52, .28, trim);
      const u = x + (i % 2 ? .14 : 1);
      front(u - .034, u + .034, 21.15, 22, .344, trim);
      for (const y of [21.2, 21.95])
        quad(at(u, y, .27), at(u, y, .344), at(u, y + .05, .344), at(u, y + .05, .27), trim);
    }
    for (let i = -2; i <= 2; i++) front(i * 1.14 - .045, i * 1.14 + .045, 19.8, 24.29, .29, trim);
    front(-2.32, 2.32, 23.34, 23.48, .303, trim);
    for (const u of [-w, w]) {
      const v = u * .84;
      quad(at(v, 20, .25), at(v, 20, .43), at(v, 24.23, .43), at(v, 24.23, .25), trim);
      quad(at(u, 20, .04), at(u, 20, .43), at(u, 24.23, .43), at(u, 24.23, .04), trim);
      front(u, v, 20, 24.22, .43, trim);
      quad(at(u, 24.22, .24), at(u, 24.22, 1.07), at(u, 24.46, 1.07), at(u, 24.46, .24), trim);
    }
    front(-w, w, 24.22, 24.46, 1.07, trim);
    quad(at(-w, 24.46, .24), at(w, 24.46, .24), at(w, 24.46, 1.07), at(-w, 24.46, 1.07), trim);
    quad(at(-w, 24.22, .24), at(w, 24.22, .24), at(w, 24.22, 1.07), at(-w, 24.22, 1.07), trim,
      [-.31, -513.5 - w], [-.31, -513.5 + w], [-1.19, -513.5 + w], [-1.19, -513.5 - w]);
    const [x, , z] = at(0, 0, .23);
    newSigns?.push({ ko: '남영역', en: 'Namyeong Station', number: '1', y: 24.54, spots: [[x, z, -.16, -.987, 5.38]] });
  }
  const points = sections.map(([z, l, r, skew = 0]) => [l, r].map(x => {
    const v = z - (x + 600) * skew;
    return [x, plane(x, v), v];
  }));
  for (const [l, r] of [points[0], points[points.length - 1]]) face(l, r, -3, .135, block);
  for (let i = 0; i + 1 < sections.length; i++) {
    const [a, b] = points[i], [d, c] = points[i + 1], open = sections[i][4];
    const detail = near && Math.abs(a[2] - pz) < (low ? 395 : 535);
    const top = p => shift(p, .135);
    // Fold the unused ballast band beyond the sleepers. Keep the same
    // edges on adjacent panels and reuse the rail shader at walking range.
    if (near) {
      let p = top(a), q = top(d), u = 1.47;
      const count = low ? 6 : 12;
      for (let j = 1; j <= count; j++) {
        const r = top(between(d, c, j / count)), s = top(between(a, b, j / count)), v = j % 2 ? 4.8 : 1.47;
        quad(p, q, r, s, gravel, [p[2], u], [q[2], u], [r[2], v], [s[2], v]);
        p = s; q = r; u = v;
      }
    } else quad(top(a), top(d), top(c), top(b), gravel);
    for (const [u, v] of [[a, d], [c, b]]) {
      face(u, v, open ? -.65 : -10, .19, open ? lintel : block);
      if (detail) {
        face(u, v, .19, .41, lintel);
        face(u, v, .41, 2.14, fence);
      }
    }
    if (open) portal(a, b, c, d, detail);
    if (near) {
      solid([a, b, c, d], open, boxes);
      shade.push(...a, ...d, ...c, ...a, ...c, ...b);
    }
  }
  return { boxes, shade };
}

// The normal camera draws just the existing rail batch. The sun only
// needs the silhouette, independent of the direction of the view.
export function caster(THREE, shade) {
  if (!shade.length) return;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(shade, 3));
  const m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false, depthWrite: false });
  const mesh = new THREE.Mesh(g, m);
  mesh.name = 'galwol-bank-shadow';
  mesh.castShadow = true;
  mesh.raycast = () => {};
  mesh.layers.set(29);
  mesh.layers.enable(28);
  mesh.userData.still = mesh.userData.farShadow = true;
  return mesh;
}
