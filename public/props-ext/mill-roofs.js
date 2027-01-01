// Three adjoining sheds at 78 Seongsui-ro. Each uses its own live polygon:
// the north hall grows wider midway down the lot and the two shop ridges
// are nearly parallel. Separate the sheets at every corner, at the ridge,
// and where a cheek extends beyond a gable's run. The same planes drive
// ChunkCollider. None of the backs overhangs the Yeonbang approach.
import { rgb, S, writer } from './storefront-kit.js';
import { material } from './storefronts.js';

const ox = 6900, oz = 2750, key = '13,5';
const oxide = rgb(0x754535), steel = rgb(0x414344), down = rgb(0xcbccbf);
const zinc = rgb(0x848780), dark = rgb(0x303435), brass = rgb(0x946f45);
const colors = {
  mill: [0x865540, 0x62564b, 0x373f44],
  store: [0x936346, 0x767877, 0x88837a],
  hall: [0xb16b4d, 0x828b90, 0xaaa69e],
};
for (const k of Object.keys(colors)) colors[k] = colors[k].map(rgb);

// Find the short end by its own position and normal, independent of the
// order of buildings in the chunk. Require a shop wall and a flat host.
function match(list, site) {
  const [x, z] = site.at, yaw = site.face * Math.PI / 180;
  for (const b of list) {
    if (b.k !== 3 || b.ridge || b.fittedRoof || !b.tops || b.top > site.eave - .055 || b.top < site.eave - 2.5 ||
        x < b.x0 - .16 || x > b.x1 + .16 || z < b.z0 - .16 || z > b.z1 + .16) continue;
    const pts = b.pts;
    for (let i = 0; i < pts.length; i += 2) {
      const j = (i + 2) % pts.length, dx = pts[j] - pts[i], dz = pts[j + 1] - pts[i + 1], width = Math.hypot(dx, dz);
      if (Math.abs(width - site.span) > .085 || Math.hypot(pts[i] + dx * .5 - x, pts[i + 1] + dz * .5 - z) > .16) continue;
      const hand = -(dz * Math.sin(yaw) + dx * Math.cos(yaw)) / width;
      if (Math.abs(hand) < .997) continue;
      const k = hand > 0 ? i : j, a = pts[k], c = pts[k + 1], rx = dx / width * Math.sign(hand), rz = dz / width * Math.sign(hand);
      const ring = [];
      for (let p = 0; p < pts.length; p += 2) {
        const u = pts[p] - a, v = pts[p + 1] - c;
        ring.push([u * rx + v * rz, v * rx - u * rz]);
      }
      if (ring.some(([u, v]) => v > .02 || v < -48 || u < -1.7 || u > width + 1.7) || Math.min(...ring.map(p => p[1])) > -44) continue;
      if (hand < 0) ring.reverse();
      return { b, ring, a, c, width, rx, rz };
    }
  }
}

const put = (W, x, z, rx, rz, seed) => W.put({ x: x - ox, z: z - oz, rx, rz, nx: -rz, nz: rx, ky: 1, y: 0 }, seed);
const unit = (x, y, z) => { const L = Math.hypot(x, y, z); return [x / L, y / L, z / L]; };

// Scanline strips have exactly one collapsed triangle at a pointed end.
function plane(W, points, normal, color, surface) {
  const [a, b, c, d] = points;
  const same = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]) < 1e-6;
  W.quad(points, normal, color, surface, points.map(([u, , v]) => [u, v]));
  if (same(a, d)) W.I.length -= 3;
  else if (same(b, c)) W.I.splice(W.I.length - 6, 3);
}

// A broad folded cap or a steel tie between two points of the front wall.
function bar(W, x0, y0, x1, y1, thickness, depth, color) {
  const v = unit(y0 - y1, x1 - x0, 0);
  const a = [x0, y0, depth], b = [x1, y1, depth], c = [x1, y1 - thickness, depth], d = [x0, y0 - thickness, depth];
  const back = ([x, y]) => [x, y, 0], face = (p, n) => W.quad(p, n, color, S.steel, p.map(([x, y]) => [x, y]));
  face([d, c, b, a], [0, 0, 1]);
  face([a, b, back(b), back(a)], v);
  face([back(d), back(c), c, d], v.map(k => -k));
  face([back(d), d, a, back(a)], [-1, 0, 0]);
  face([c, back(c), back(b), b], [1, 0, 0]);
}

// Divided industrial glazing with narrow rolled steel bars and a drip sill.
function light(W, m, y, w, h, cells, rows) {
  const a = m - w / 2, b = m + w / 2;
  W.box(a, b, y, y + h, 0, .041, dark, S.steel);
  for (let r = 0; r < rows; r++) for (let i = 0; i < cells; i++) {
    const l = a + w * i / cells, v = y + h * r / rows;
    const glass = [0x687879, 0x556564, 0x879291, 0x616d6e][(i + r * 3) & 3];
    W.box(l + .02, l + w / cells - .02, v + .017, v + h / rows - .017, .041, .048, rgb(glass), S.glass, 'btlr');
  }
  for (let i = 0; i <= cells; i++) {
    const u = a + i * w / cells;
    W.box(u - .017, u + .017, y, y + h, .041, .094, steel, S.steel, 'bt');
  }
  for (let i = 0; i <= rows; i++) {
    const v = y + h * i / rows;
    W.box(a - .021, b + .021, v - .019, v + .019, .04, .098, steel, S.steel);
  }
  W.box(a - .091, b + .091, y - .068, y - .015, 0, .15, zinc, S.stone);
}

function* range(W, roofs, fit, site) {
  const { b, a, c, ring, width, rx, rz } = fit, { eave, rise, kind } = site;
  const [brick, roof, edge] = colors[kind], mid = width * .5;
  put(W, a, c, rx, rz, Math.round(width * 10));
  const peak = eave + rise, y = x => peak - rise * Math.min(1, Math.abs(x - mid) / mid);
  const cut = [0, mid, width], links = ring.map((p, i) => [p, ring[(i + 1) % ring.length]]);
  const bx = a + rx * mid, bz = c + rz * mid;
  roofs.push({ x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, pts: b.pts, low: b.top, top: peak,
    ridge: [bx, bz, bx + rz * 46, bz - rx * 46, rise, mid, 0], walkableRoof: true });

  // Use the live wall height and vertices to share the seam exactly,
  // including the two extra returns on the irregular north footprint.
  let rear;
  for (const [[u, v], [p, q]] of links) {
    const dx = p - u, dz = q - v, length = Math.hypot(dx, dz);
    if (v < -44 && q < -44 && length > width * .8) rear = [u, v, dx, dz, length];
    const cuts = [0, 1];
    if (Math.abs(dx) > 1e-6) for (const x of cut) {
      const s = (x - u) / dx;
      if (s > .00001 && s < .99999) cuts.push(s);
    }
    cuts.sort((a, b) => a - b);
    for (let i = 1; i < cuts.length; i++) {
      const l = cuts[i - 1], r = cuts[i], low = b.top;
      const x = u + l * dx, z = v + l * dz, X = u + r * dx, Z = v + r * dz;
      W.quad([[x, low, z], [X, low, Z], [X, y(X), Z], [x, y(x), z]], [-dz / length, 0, dx / length], brick, S.brick,
        [[l * length, low], [r * length, low], [r * length, y(X)], [l * length, y(x)]]);
    }
  }
  const sweep = [...cut, ...ring.map(p => p[0])].sort((a, b) => a - b);
  for (let i = 1; i < sweep.length; i++) {
    const l = sweep[i - 1], r = sweep[i], x = (l + r) / 2;
    if (r - l < .00001) continue;
    const hits = [];
    for (const [[u, v], [p, q]] of links) if ((u < x) !== (p < x)) hits.push(t => v + (t - u) * (q - v) / (p - u));
    hits.sort((a, b) => b(x) - a(x));
    for (let k = 0; k < hits.length; k += 2) {
      const f = hits[k], g = hits[k + 1];
      plane(W, [[l, y(l), f(l)], [r, y(r), f(r)], [r, y(r), g(r)], [l, y(l), g(l)]],
        unit(y(l) - y(r), r - l, 0), roof, S.corrugated);
    }
  }
  yield;
  // Roof lights and the eaves flashings follow the pitch. Glass is inset
  // between standing seams. All trims remain within 24 mm of the landing.
  const strip = (l, r, front, back, dy, color, surface = S.steel) => {
    const at = (x, d) => [x, y(x) + dy, d];
    plane(W, [at(l, front), at(r, front), at(r, back), at(l, back)], unit(y(l) - y(r), r - l, 0), color, surface);
  };
  for (const side of [-1, 1]) {
    const u = mid + side * .48, v = mid + side * 1.48, l = Math.min(u, v), r = Math.max(u, v);
    for (let i = 0; i < 5; i++) {
      const d = -3.14 - i * 8.36, len = kind === 'mill' ? 4.95 : kind === 'hall' ? 2.76 : 3.86;
      strip(l, r, d, d - len, .008, steel);
      for (let j = 0; j < 5; j++)
        strip(l + .044, r - .044, d - j * len / 5 - .035, d - (j + 1) * len / 5 + .035, .017, rgb(0x50616b), S.glass);
    }
    for (let i = 0; i < 14; i++) {
      const d = -1.4 - 3.16 * i;
      strip(side < 0 ? .36 : mid, side < 0 ? mid : width - .36, d, d - .035, .022, zinc);
    }
    strip(Math.min(mid, mid + side * .095), Math.max(mid, mid + side * .095), 0, -45.18, .023, edge);
  }
  yield;
  bar(W, 0, eave + .011, mid, peak + .011, .218, .19, edge);
  bar(W, mid, peak + .011, width, eave + .011, .218, .19, edge);
  if (kind === 'mill') {
    light(W, mid, eave - .37, 1.69, .67, 4, 2);
    // A shallow brick soldier course over the fanlight.
    for (let i = -7; i <= 7; i++) W.box(mid + i * .12 - .055, mid + i * .12 + .055, eave + .353, eave + .569, 0, .031, oxide, S.stucco, 'bt');
    const foot = b.top - 3.433;
    W.cyl(.146, .142, foot, eave, .081, .081, 10, down, S.paint);
    for (const h of [.22, 1.24, 2.55, 4.29]) W.box(.045, .252, foot + h, foot + h + .049, 0, .231, h < .3 ? zinc : dark, S.steel);
    W.cyl(.146, .142, eave - .27, eave - .095, .079, .128, 10, zinc, S.steel);
    W.box(.068, .232, eave - .11, eave + .078, 0, .241, steel, S.steel);
    W.cyl(width - .245, .07, b.top, eave + .031, .026, .026, 6, oxide, S.steel);
  } else if (kind === 'store') {
    // Surviving tie rods and truss triangles in the older of the two gables.
    for (let i = 0; i < 6; i++) {
      const u = width * i / 6, v = width * (i + 1) / 6;
      const high = i < 3 ? v : u;
      bar(W, u, i < 3 ? eave - .15 : y(u) - .19, v, i < 3 ? y(v) - .19 : eave - .15, .041, .066, oxide);
      if (i !== 3) W.box(high - .018, high + .018, eave - .193, y(high) - .167, 0, .072, steel, S.steel);
    }
    W.box(.08, width - .08, eave - .194, eave - .155, 0, .09, oxide, S.steel);
  } else {
    W.box(.13, width - .13, eave - .122, eave - .064, 0, .059, zinc, S.steel);
    for (let i = 1; i <= 5; i++) {
      const x = i * width / 6;
      W.box(x - .052, x + .052, eave - .029, eave + .068, 0, .08, brass, S.steel);
    }
  }
  if (!rear) return;
  const [u, v, dx, dz, length] = rear;
  put(W, a + u * rx - v * rz, c + u * rz + v * rx, (dx * rx - dz * rz) / length, (dx * rz + dz * rx) / length, 73);
  // The rear clerestory is an estimate from the interior view. No steps,
  // props, added openings or signs occupy the lane towards Seongsu Yeonbang.
  light(W, length * .5, Math.max(eave - .212, b.top + .12), length * .43, .59, 7, 2);
}

function meshOf(THREE, W, night) {
  const geo = new THREE.BufferGeometry(), n = W.P.length / 3;
  const F = new Uint8Array(n * 4), N = new Int8Array(n * 4), C = new Uint16Array(n * 4);
  for (let i = 0; i < n; i++) {
    for (let k = 0; k < 3; k++) {
      N[i * 4 + k] = Math.round(W.N[i * 3 + k] * 127);
      C[i * 4 + k] = Math.round(Math.max(0, Math.min(1, W.C[i * 3 + k])) * 65535);
    }
    C[i * 4 + 3] = 65535;
    F[i * 4] = W.F[i * 3]; F[i * 4 + 1] = W.F[i * 3 + 1]; F[i * 4 + 2] = Math.round(W.F[i * 3 + 2] * 255);
  }
  geo.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(W.P), 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(N, 4, true));
  geo.setAttribute('color', new THREE.BufferAttribute(C, 4, true));
  geo.setAttribute('aUv', new THREE.BufferAttribute(Int16Array.from(W.U, v => Math.round(v * 100)), 2));
  geo.setAttribute('aSf', new THREE.BufferAttribute(F, 4, true));
  geo.setIndex(W.I); geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, material(THREE, night));
  mesh.name = 'seongsu-mill'; mesh.position.set(ox, 0, oz); mesh.receiveShadow = true;
  return mesh;
}

export function* model(list, sites) {
  const W = writer(), roofs = [];
  for (const site of sites) {
    const fit = match(list, site);
    if (fit) yield* range(W, roofs, fit, site);
    yield;
  }
  return { W, roofs };
}

// The mesh and its landings arrive and leave together. A tile may be
// replaced while the generator is suspended.
export function millRoofs(THREE, scene, sites) {
  let owner, source, job, mesh, colliders;
  const night = { value: 0 };
  function dispose() {
    if (mesh) {
      owner.removeExtra(colliders);
      mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose();
    }
    owner = source = job = mesh = colliders = null;
  }
  function tick(coll, budget) {
    night.value = globalThis.__game?.streamer?.relief?.night?.value || 0;
    const list = coll?.byChunk?.get(key);
    if (source !== list || owner !== coll) {
      dispose(); owner = coll; source = list;
      if (list && coll.addExtra && coll.removeExtra) job = model(list, sites);
    }
    if (!job) return;
    const start = performance.now();
    do {
      const r = job.next();
      if (!r.done) continue;
      job = null;
      if (!r.value.W.triangles) return;
      mesh = meshOf(THREE, r.value.W, night); colliders = r.value.roofs;
      owner.addExtra(colliders); scene.add(mesh);
      break;
    } while (performance.now() - start < budget);
    return !!job;
  }
  return { tick, dispose, tileKey: key };
}
