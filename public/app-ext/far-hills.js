// The hills between the detailed ground (about 3 km around the player) and the 2 km overview of the country. That overview
// has one height every 2 km, so beyond the loaded tiles almost every mountain outside Seoul was gone. Here the elevation tiles the
// map already reads (zoom 10, one height each 125 m) give the real skyline out to 17 km.
// One mesh and one draw. Each 2 km square takes only the triangles its relief asks for, the squares are sorted by their
// bearing from the middle, and only the stretch of them that the camera can see is drawn.
import { aside } from '../lib/aside.js';

export const Q = 2000, R = 8, SIDE = 2 * R + 1, FINE = 16, STEP = Q / FINE, N = SIDE * FINE + 1;
const ZOOM = 10, DROP = 400, SEA = -4.4, GROUND = 1, AWAY = 1600;
const { floor, max, min, abs } = Math;
const lonX = lon => (lon + 180) / 360 * 2 ** ZOOM;
const latY = lat => (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * 2 ** ZOOM;

// Heights every 125 m from the elevation tiles { 'x_y': Int16Array of 256 x 256 in tenths of a metre }.
export function lattice(x0, z0, origin, tiles) {
  const out = new Float32Array(N * N), at = (x, y) => {
    const t = tiles[`${floor(x / 256)}_${floor(y / 256)}`];
    return t ? t[(y % 256) * 256 + x % 256] * .1 : 0;
  };
  for (let j = 0; j < N; j++) {
    const v = latY(origin.lat - (z0 + j * STEP) / origin.kz) * 256 - .5, y = floor(v), b = v - y;
    for (let i = 0; i < N; i++) {
      const u = lonX(origin.lon + (x0 + i * STEP) / origin.kx) * 256 - .5, x = floor(u), a = u - x;
      out[j * N + i] = (at(x, y) * (1 - a) + at(x + 1, y) * a) * (1 - b) + (at(x, y + 1) * (1 - a) + at(x + 1, y + 1) * a) * b;
    }
  }
  return calm(out, N);
}

// The elevation tiles hold a few false peaks: 1,323 m among cells at sea level drew a horn over Haegeumgang, 116 m high in truth. A
// point more than RISE above the middle one of the 16 round it at 250 m takes the height of that one. No hill of Korea is that steep on all sides.
const RISE = 300;
export function calm(h, n) {
  const at = [], ring = [];
  for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (max(abs(i), abs(j)) === 2) ring.push(j * n + i);
  for (let j = 2; j < n - 2; j++) for (let i = 2; i < n - 2; i++) {
    const k = j * n + i, y = h[k];
    if (y < RISE || y - min(h[k - 2], h[k + 2], h[k - 2 * n], h[k + 2 * n]) < RISE) continue;
    const m = ring.map(d => h[k + d]).sort((a, b) => a - b)[8];
    if (y - m > RISE) at.push(k, m);
  }
  for (let q = 0; q < at.length; q += 2) h[at[q]] = max(0, at[q + 1]);
  return h;
}

// The parts of a side of one square, by how far it is from the middle and how uneven its ground is. Under loaded tiles
// (rings 0 to 3) no part is longer than half a tile, so that the ground can go down below every one of them.
export function parts(ring, relief) {
  if (ring <= 1) return 8;
  if (ring === 2) return relief > 60 ? 16 : 8;
  if (ring === 3) return relief > 60 ? 8 : 4;
  return ring < 6 && relief > 120 ? 8 : relief > 25 ? 4 : relief > 4 ? 2 : 1;
}

// low, cover: the corners of the overview, (SIDE + 1) squared. gap: squares that stay with the overview. Returns plain arrays.
export function build({ x0, z0, origin, tiles, low, cover, gap, colours }) {
  const h = lattice(x0, z0, origin, tiles), W = SIDE + 1;
  const outside = (i, j) => i < 0 || j < 0 || i >= SIDE || j >= SIDE || gap[j * SIDE + i];
  const cut = new Uint8Array(SIDE * SIDE);
  for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) if (!outside(i, j)) {
    let a = Infinity, b = -Infinity;
    for (let q = 0; q <= FINE; q += 2) for (let p = 0; p <= FINE; p += 2) {
      const y = h[(j * FINE + q) * N + i * FINE + p];
      a = min(a, y); b = max(b, y);
    }
    cut[j * SIDE + i] = parts(max(abs(i - R), abs(j - R)), max(0, b) - max(0, a));
  }
  const corner = (i, j) => (cover[j * W + i] === 3 ? -1.2 : low[j * W + i]) - 3.2;
  const top = y => y < .5 ? SEA : max(1, y) - GROUND;
  // The height at a lattice point. Where squares of the overview begin, its own straight edge, so that no slit opens.
  const height = (p, q) => {
    const i = floor(p / FINE), j = floor(q / FINE), u = p % FINE, v = q % FINE;
    if (u && v) return top(h[q * N + p]);
    if (!u && !v) {
      if (outside(i, j) || outside(i - 1, j) || outside(i, j - 1) || outside(i - 1, j - 1)) return corner(i, j);
    } else if (u ? outside(i, j) || outside(i, j - 1) : outside(i, j) || outside(i - 1, j)) {
      const t = (u || v) / FINE;
      return corner(i, j) * (1 - t) + (u ? corner(i + 1, j) : corner(i, j + 1)) * t;
    }
    return top(h[q * N + p]);
  };
  // On the side of a square with fewer parts the points of the finer one lie on its straight lines.
  const seam = (p, q, dx, dz, n) => {
    const s = FINE / n, t = dx ? p % s : q % s;
    if (!t) return height(p, q);
    return height(p - dx * t, q - dz * t) * (1 - t / s) + height(p + dx * (s - t), q + dz * (s - t)) * t / s;
  };
  const quads = [];
  let points = 0, corners = 0;
  for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) {
    const n = cut[j * SIDE + i];
    if (!n) continue;
    const ring = max(abs(i - R), abs(j - R));
    quads.push({ i, j, n, from: points, a: ring > 1 ? Math.atan2(j - R, i - R) : -4 });
    points += (n + 1) ** 2; corners += n * n * 6;
  }
  quads.sort((a, b) => a.a - b.a);
  const pos = new Float32Array(points * 3), normal = new Int8Array(points * 4), colour = new Uint8Array(points * 4);
  const index = new (points > 65535 ? Uint32Array : Uint16Array)(corners * 2), table = new Float32Array(quads.length * 8);
  const raw = (p, q) => max(0, h[min(N - 1, max(0, q)) * N + min(N - 1, max(0, p))]);
  let o = 0;
  quads.forEach(({ i, j, n, from }, k) => {
    const s = FINE / n, e = [[-1, 0], [1, 0], [0, -1], [0, 1]].map(([x, z]) => outside(i + x, j + z) ? n : min(n, cut[(j + z) * SIDE + i + x]));
    let a = Infinity, b = -Infinity;
    for (let v = 0; v <= n; v++) for (let u = 0; u <= n; u++) {
      const p = i * FINE + u * s, q = j * FINE + v * s, m = from + v * (n + 1) + u;
      const y = u === 0 && v % n ? seam(p, q, 0, 1, e[0]) : u === n && v % n ? seam(p, q, 0, 1, e[1])
        : v === 0 && u % n ? seam(p, q, 1, 0, e[2]) : v === n && u % n ? seam(p, q, 1, 0, e[3]) : height(p, q);
      pos[m * 3] = x0 + p * STEP; pos[m * 3 + 1] = y; pos[m * 3 + 2] = z0 + q * STEP;
      a = min(a, y); b = max(b, y);
      const sx = (raw(p + 1, q) - raw(p - 1, q)) / (2 * STEP), sz = (raw(p, q + 1) - raw(p, q - 1)) / (2 * STEP), l = 127 / Math.hypot(sx, 1, sz);
      normal[m * 4] = -sx * l; normal[m * 4 + 1] = l; normal[m * 4 + 2] = -sz * l;
      paint(colour, m * 4, p / FINE, q / FINE, y, Math.hypot(sx, sz));
    }
    table.set([x0 + i * Q, z0 + j * Q, a, b, o, n, from, 0], k * 8);
    for (let v = 0; v < n; v++) for (let u = 0; u < n; u++, o += 6) {
      const m = from + v * (n + 1) + u, w = m + n + 1;
      index[o] = m; index[o + 1] = w; index[o + 2] = index[o + 3] = m + 1; index[o + 4] = w; index[o + 5] = w + 1;
    }
  });
  index.copyWithin(corners, 0, corners);
  return { pos, normal, colour, index, table, corners };

  // The colours of the overview blended between its corners. Slopes are wooded, and bare rock shows on the steepest high ground.
  function paint(out, m, i, j, y, slope) {
    let r = 0, g = 0, b = 0, all = 0;
    const p = min(SIDE - 1, floor(i)), q = min(SIDE - 1, floor(j)), u = i - p, v = j - q, sea = y <= SEA + .1;
    for (let c = 0; c < 4; c++) {
      const a = c & 1, d = c >> 1, kind = cover[(q + d) * W + p + a], w = (a ? u : 1 - u) * (d ? v : 1 - v);
      if (sea || kind === 3 && slope > .02) continue;
      const t = colours[kind] || colours[0];
      r += t[0] * w; g += t[1] * w; b += t[2] * w; all += w;
    }
    if (all < .001) { [r, g, b] = colours[sea ? 3 : 1]; all = 1; }
    const wood = sea ? 0 : max(0, min(1, (slope - .1) * 7)), rock = sea ? 0 : max(0, min(.8, (slope - .75) * 1.6 + (y - 1300) / 500));
    [r, g, b].forEach((c, k) => { out[m + k] = 255 * ((c / all * (1 - wood) + colours[1][k] * wood) * (1 - rock) + .5 * rock); });
    out[m + 3] = 255;
  }
}

// host: { origin, horizon(), season, segment(h, offset, count, hide), installer(material), skip(x, z), elevation(x, y) }
export function createFarHills({ THREE, scene, host }) {
  const own = new Set();
  let active, task, wanted, retry = 0;
  const open = new Map();
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .96, metalness: .02, envMapIntensity: .22 });
  host.installer(material);

  const under = (h, q, hide) => {
    if (h.sv.has(q * 6) === hide) return;
    host.segment(h, q * 6, 6, hide);
    h.iA.needsUpdate = true;
  };
  function swap(next) {
    const h = active?.horizon;
    if (active) {
      scene.remove(active.mesh);
      active.mesh.geometry.dispose();
      for (const q of own) if (next?.horizon !== h || !next.squares.has(q)) under(h, q, h.qC[q] >= 4);
      own.clear();
    }
    active = next;
    open.clear();
    if (!next) return;
    for (const q of next.squares.keys()) { own.add(q); under(next.horizon, q, true); }
    for (const key of next.horizon.mT) { const x = Math.round(key / 65536); sink(x, key - x * 65536); }
    scene.add(next.mesh);
  }

  // Ground of ours under a loaded tile goes down, all but the points on the outer edge of the loaded area.
  function sink(tx, tz) {
    const { horizon: h, table, squares, y, position } = active, loaded = (x, z) => h.mT.has(floor(x / 1000) * 65536 + floor(z / 1000));
    const i = floor((tx * 1000 - h.x0) / Q), j = floor((tz * 1000 - h.z0) / Q);
    for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
      const k = squares.get((j + b) * h.qW + i + a);
      if (k === undefined) continue;
      const x0 = table[k * 8], z0 = table[k * 8 + 1], n = table[k * 8 + 5], from = table[k * 8 + 6], s = Q / n;
      if (tx * 1000 > x0 + Q || tx * 1000 + 1000 < x0 || tz * 1000 > z0 + Q || tz * 1000 + 1000 < z0) continue;
      let count = 0, first = Infinity, last = -1;
      for (let v = 0; v <= n; v++) for (let u = 0; u <= n; u++) {
        const x = x0 + u * s, z = z0 + v * s, m = from + v * (n + 1) + u;
        const down = loaded(x - 1, z - 1) && loaded(x + 1, z - 1) && loaded(x - 1, z + 1) && loaded(x + 1, z + 1);
        count += down;
        const slot = m * 3 + 1, next = Math.fround(y[m] - (down ? DROP : 0));
        if (position.array[slot] === next) continue;
        position.array[slot] = next;
        if (last < 0) first = m;
        last = m;
      }
      table[k * 8 + 7] = +(count === (n + 1) ** 2);
      // Half under loaded tiles, only the other half can bring this square into the picture.
      const part = new THREE.Box3();
      for (let c = 0; c < 4; c++) {
        const x = x0 + (c & 1) * 1000, z = z0 + (c >> 1) * 1000;
        if (!loaded(x + 1, z + 1)) part.expandByPoint(low.set(x, table[k * 8 + 2], z)).expandByPoint(low.set(x + 1000, table[k * 8 + 3], z + 1000));
      }
      open.set(k, part);
      // Keep the visibility bounds above even when only the tile coverage changed.
      if (last >= 0) {
        position.addUpdateRange(first * 3, (last - first + 1) * 3);
        position.needsUpdate = true;
      }
    }
  }

  // The squares in the picture are neighbours on the circle of bearings. The index list holds the circle twice, so one stretch reaches
  // across its end. The widest empty stretch between two visible squares is what is left out.
  const frustum = new THREE.Frustum(), low = new THREE.Vector3(), view = new THREE.Matrix4(), box = new THREE.Box3();
  function stretch(camera) {
    const { table, corners, geometry } = active, n = table.length / 8;
    frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth);
    let first = -1, last = -1, start = 0, end = 0, widest = -1;
    for (let k = 0; k < n; k++) {
      const p = k * 8;
      if (table[p + 7]) continue;
      box.min.set(table[p], table[p + 2], table[p + 1]);
      box.max.set(table[p] + Q, table[p + 3], table[p + 1] + Q);
      if (!frustum.intersectsBox(open.get(k) || box)) continue;
      if (first < 0) first = k;
      else if (k - last > widest) { widest = k - last; start = k; end = last; }
      last = k;
    }
    if (first < 0) return geometry.setDrawRange(0, 0);
    if (first + n - last >= widest) { start = first; end = last; }
    const to = k => k + 1 < n ? table[(k + 1) * 8 + 4] : corners;
    const from = table[start * 8 + 4];
    geometry.setDrawRange(from, to(end) + (end < start ? corners : 0) - from);
  }

  async function load(h, a, b) {
    const x0 = h.x0 + (a - R) * Q, z0 = h.z0 + (b - R) * Q, W = SIDE + 1, { heights, cover, nx, nz } = h.source;
    const low = new Float32Array(W * W), kinds = new Uint8Array(W * W).fill(3), gap = new Uint8Array(SIDE * SIDE);
    for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
      const x = a - R + i, z = b - R + j;
      if (x >= 0 && z >= 0 && x < nx && z < nz) { low[j * W + i] = heights[z * nx + x]; kinds[j * W + i] = cover[z * nx + x]; }
    }
    for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) {
      const x = a - R + i, z = b - R + j;
      gap[j * SIDE + i] = x < 0 || z < 0 || x >= h.qW || z >= h.qH || h.sq[z * h.qW + x] || host.skip(x0 + i * Q, z0 + j * Q) ? 1 : 0;
    }
    if (gap[R * SIDE + R]) return null;
    const { origin } = host, tiles = {}, reads = [], span = SIDE * Q;
    const lon = x => lonX(origin.lon + x / origin.kx) * 256 - .5, lat = z => latY(origin.lat - z / origin.kz) * 256 - .5;
    for (let y = floor(lat(z0) / 256); y <= floor((lat(z0 + span) + 1) / 256); y++)
      for (let x = floor(lon(x0) / 256); x <= floor((lon(x0 + span) + 1) / 256); x++)
        reads.push(host.elevation(ZOOM, x, y).then(t => { if (!t) throw Error('No elevation yet'); tiles[`${x}_${y}`] = t; }));
    await Promise.all(reads);
    const p = await aside(import.meta.url, 'build', [{ x0, z0, origin: { lat: origin.lat, lon: origin.lon, kx: origin.kx, kz: origin.kz }, tiles, low, cover: kinds, gap, colours: host.colours }]);
    const geometry = new THREE.BufferGeometry(), position = new THREE.BufferAttribute(p.pos, 3);
    geometry.setAttribute('position', position);
    geometry.setAttribute('normal', new THREE.BufferAttribute(p.normal, 4, true));
    geometry.setAttribute('color', new THREE.BufferAttribute(p.colour, 4, true));
    geometry.setIndex(new THREE.BufferAttribute(p.index, 1));
    const mesh = new THREE.Mesh(geometry, material);
    mesh.name = 'far-hills'; mesh.renderOrder = 2; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false;
    mesh.onBeforeRender = (r, s, camera) => { if (active?.mesh === mesh) stretch(camera); };
    const y = new Float32Array(p.pos.length / 3), squares = new Map();
    for (let k = 0; k < y.length; k++) y[k] = p.pos[k * 3 + 1];
    for (let k = 0; k < p.table.length / 8; k++)
      squares.set((p.table[k * 8 + 1] - h.z0) / Q * h.qW + (p.table[k * 8] - h.x0) / Q, k);
    return { ...p, geometry, position, mesh, y, squares, horizon: h, a, b };
  }

  return {
    get active() { return active; },
    update(x, z) {
      const h = host.horizon();
      if (!h || Date.now() < retry) return task;
      const mid = p => h[p] + ((p === 'x0' ? active.a : active.b) + .5) * Q;
      if (active?.horizon === h && abs(x - mid('x0')) < AWAY && abs(z - mid('z0')) < AWAY) return task;
      const a = floor((x - h.x0) / Q), b = floor((z - h.z0) / Q), key = `${a},${b}`;
      if (wanted?.key === key && wanted.h === h) return task;
      const mine = wanted = { key, h };
      return task = load(h, a, b).then(next => { if (wanted === mine) swap(next); else next?.geometry.dispose(); }, e => {
        if (wanted !== mine) return;
        wanted = null; retry = Date.now() + 2e4;
        if (e.message !== 'No elevation yet') console.warn('far hills', e);
      });
    },
    // A tile of detailed ground came or went. True when this square of the overview is ours, so that it stays hidden.
    mask(tx, tz, q) {
      if (!active || active.horizon !== host.horizon()) return false;
      sink(tx, tz);
      return own.has(q);
    },
    light(hex) { material.emissive.setHex(hex); },
    dispose() { wanted = null; swap(null); material.dispose(); },
  };
}
