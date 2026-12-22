// Grows street trees from compact skeletons (public/models/street-trees.bin).
// A skeleton holds chains of branch points (position, radius, shade) and the sprays of twigs that stand on them. One skeleton
// gives every detail level, so a tree keeps its outline when it changes level: only the sides, the smallest branches and the
// number of sprays differ.
// The file layout and the growing method are adapted from bikenyc (https://bikenyc.netlify.app), published by its author for reuse,
// and rewritten for this game. Runs in the browser and in node (scripts/pack-street-trees.mjs, tests/street-trees.mjs).

const UNIT = 1200;           // stored positions, 1/1200 m
const RADIUS = 1e5;          // stored radii, 1/100000 m
const TILE = .9;             // metres of bark per texture repeat
const CHAIN_POINT = 10;      // bytes: 3 x i16 position, u16 radius, u16 shade
const SPRAY = 22;            // bytes: 3 x i16 position, axis, side, normal (i8 x 3), size, shade, cells, drop order

// cut: thinnest branch drawn (m), least: smallest drawn radius, slack: how far a dropped point may lie from the branch (m),
// nth: one spray in n, grown: spray size to make up for the missing ones, folded: sprays bent along the middle.
export const LEVELS = {
  close: { cut: .0042, least: .005, slack: .02, sides: r => r > .1 ? 14 : r > .045 ? 8 : r > .024 ? 5 : r > .014 ? 4 : 3, nth: 1, grown: 1, folded: true, roots: [-.2, 0, .06, .15, .3, .55] },
  street: { cut: .0066, least: .0085, slack: .035, sides: r => r > .1 ? 9 : r > .045 ? 5 : 3, nth: 1, grown: 1, folded: false, roots: [-.2, 0, .06, .15, .3, .55] },
  // the same tree from 24 m on, where a pixel covers 2.6 cm or more: every spray, half the triangles of wood
  avenue: { cut: .012, least: .013, slack: .05, sides: r => r > .1 ? 9 : r > .045 ? 5 : 3, nth: 1, grown: 1, folded: false, roots: [-.2, 0, .06, .15, .3, .55] },
  block: { cut: .021, least: .024, slack: .12, sides: r => r > .1 ? 5 : 3, nth: 3, grown: 1.5, folded: false, roots: [-.2, .02, .3] },
};

export function readTrees(bytes) {
  const n = new DataView(bytes.buffer, bytes.byteOffset).getUint32(0, true);
  return {
    heads: JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + n))),
    body: new DataView(bytes.buffer, bytes.byteOffset + 4 + n, bytes.byteLength - 4 - n),
  };
}

// 0 to 1, the same for the same pair on every machine
function chance(a, b) {
  let n = Math.imul(a + 1013904242, 1540483477) ^ Math.imul(b + 1, 461845907);
  n = Math.imul(n ^ n >>> 15, 739982445);
  return ((n ^ n >>> 12) >>> 0) / 4294967296;
}

// Keeps the ends and every point further than slack from the straight line between its kept neighbours.
function thin(p, count, slack, keep) {
  keep.fill(0, 0, count);
  keep[0] = keep[count - 1] = 1;
  const spans = [[0, count - 1]];
  while (spans.length) {
    const [from, to] = spans.pop(), a = from * 5, b = to * 5;
    const dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2], len = dx * dx + dy * dy + dz * dz || 1e-9;
    let worst = slack, at = -1;
    for (let i = from + 1; i < to; i++) {
      const o = i * 5;
      const t = Math.min(1, Math.max(0, ((p[o] - p[a]) * dx + (p[o + 1] - p[a + 1]) * dy + (p[o + 2] - p[a + 2]) * dz) / len));
      const off = Math.hypot(p[o] - p[a] - t * dx, p[o + 1] - p[a + 1] - t * dy, p[o + 2] - p[a + 2] - t * dz)
        + Math.abs(p[o + 3] - p[a + 3] - t * (p[b + 3] - p[a + 3])) * 2;
      if (off > worst) { worst = off; at = i; }
    }
    if (at > 0) { keep[at] = 1; spans.push([from, at], [at, to]); }
  }
}

// { wood, sprays }: each has position (metres), normal (i8 x 4), uv, shade (u8) and index. Wood repeats its uv along the bark;
// sprays keep 0 to 1 across the card (v = 0 at the stem) with leaf, bare (atlas cells), order (u8, when the card drops its leaves) and
// inner (1 on the shaded twigs inside the crown).
export function growTree({ body }, head, level) {
  const wood = growWood(body, head, level), sprays = growSprays(body, head, level);
  return { wood, sprays };
}

function growWood(body, head, L) {
  const position = [], normal = [], uv = [], shade = [], index = [];
  const p = new Float64Array(2000), keep = new Uint8Array(400);
  let at = head.woodAt;
  for (let c = 0; c < head.chains; c++) {
    const count = body.getUint16(head.lengthsAt + c * 2, true);
    for (let i = 0; i < count; i++, at += CHAIN_POINT) {
      for (let k = 0; k < 3; k++) p[i * 5 + k] = body.getInt16(at + k * 2, true) / UNIT;
      p[i * 5 + 3] = body.getUint16(at + 6, true) / RADIUS;
      p[i * 5 + 4] = body.getUint16(at + 8, true) / 255;
    }
    let n = count;
    while (n > 1 && p[(n - 1) * 5 + 3] < L.cut) n--;
    if (n < 2) continue;
    const trunk = c === 0, girth = p[8], sides = L.sides(trunk ? 1 : girth);
    const around = Math.max(1, Math.round(2 * Math.PI * girth / TILE));
    thin(p, n, L.slack * (girth > .03 ? 1 : 3), keep);

    // side vector carried along the branch, so the bark does not twist
    let sx = 1, sy = 0, sz = 0, v = chance(c, 3) * 7, px = 0, py = 0, pz = 0, first = true, ring = -1;
    const cut = (x, y, z, r, light, dx, dy, dz) => {
      if (!first) v += Math.hypot(x - px, y - py, z - pz) / TILE;
      px = x; py = y; pz = z; first = false;
      let along = sx * dx + sy * dy + sz * dz;
      if (Math.abs(along) > .95) { sx = 0; sy = 1; sz = 0; along = dy; }
      sx -= dx * along; sy -= dy * along; sz -= dz * along;
      const m = Math.hypot(sx, sy, sz); sx /= m; sy /= m; sz /= m;
      const bx = dy * sz - dz * sy, by = dz * sx - dx * sz, bz = dx * sy - dy * sx;
      // root flare at the foot of the trunk, slight ripples on thick wood
      const flare = trunk ? Math.exp(-Math.max(0, y + .02) / .16) : 0, base = position.length / 3, radius = Math.max(r, L.least);
      for (let i = 0; i <= sides; i++) {
        const a = i / sides * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
        const nx = sx * ca + bx * sa, ny = sy * ca + by * sa, nz = sz * ca + bz * sa;
        const ripple = r > .045 ? .035 * Math.sin(a * 2 + y * 1.7 + c) + .03 * Math.sin(a * 3 - y * 2.9 + head.wide) + .025 * Math.sin(y * 4.3 + c) : 0;
        const q = radius * (1 + flare * (.38 + .26 * Math.sin(a * 3 + head.high) + .14 * Math.sin(a * 5 + 1.3)) + ripple);
        position.push(x + nx * q, y + ny * q, z + nz * q);
        normal.push(nx * 127, (ny + flare * .35) * 127, nz * 127, 0);
        uv.push(i / sides * around, v);
        shade.push((.25 + .75 * light) * (1 - .45 * flare) * 255);
      }
      if (ring >= 0) for (let i = 0; i < sides; i++) {
        const lo = ring + i, hi = base + i;
        index.push(lo, hi + 1, hi, lo, lo + 1, hi + 1);
      }
      ring = base;
    };

    if (trunk) {
      let e = 0;
      while (e < n - 1 && p[e * 5 + 1] < 1.1) e++;
      const x = p[0], z = p[2], o = e * 5;
      for (const y of L.roots) {
        const t = (y + .25) / (p[o + 1] + .25);
        cut(x + (p[o] - x) * t, y, z + (p[o + 2] - z) * t, p[o + 3] * (1.1 - .1 * t), p[o + 4] * (.8 + .2 * t), 0, 1, 0);
      }
      for (let i = 0; i < e; i++) keep[i] = 0;
      keep[e] = 1;
      // the bole is close to the eye: keep its bends
      if (L.nth === 1) for (let i = e; i < n && p[i * 5 + 3] > .05; i += p[i * 5 + 3] > .1 ? 1 : 2) keep[i] = 1;
    }
    let last = 0;
    for (let i = 0; i < n; i++) {
      if (!keep[i]) continue;
      let next = i + 1;
      while (next < n && !keep[next]) next++;
      const a = (i ? last : 0) * 5, b = (next < n ? next : i) * 5, o = i * 5;
      const len = Math.hypot(p[b] - p[a], p[b + 1] - p[a + 1], p[b + 2] - p[a + 2]) || 1;
      cut(p[o], p[o + 1], p[o + 2], n < count && i === n - 1 ? L.least * .7 : p[o + 3], p[o + 4],
        (p[b] - p[a]) / len, (p[b + 1] - p[a + 1]) / len, (p[b + 2] - p[a + 2]) / len);
      last = i;
    }
  }
  return pack(position, normal, uv, shade, index);
}

function growSprays(body, head, L) {
  const grown = 1 + (L.grown - 1) * Math.min(1, head.high / 13); // a wider card shows more on a small tree
  const position = [], normal = [], uv = [], shade = [], index = [], leaf = [], bare = [], order = [], inner = [];
  for (let s = 0; s < head.sprays; s++) {
    if (s % L.nth) continue;
    const at = head.spraysAt + s * SPRAY, dir = i => body.getInt8(at + i) / 127, byte = i => body.getUint8(at + i);
    const x = body.getInt16(at, true) / UNIT, y = body.getInt16(at + 2, true) / UNIT, z = body.getInt16(at + 4, true) / UNIT;
    const ax = dir(6), ay = dir(7), az = dir(8), fx = dir(9), fy = dir(10), fz = dir(11); // along the stem, out of the card
    const wx = ay * fz - az * fy, wy = az * fx - ax * fz, wz = ax * fy - ay * fx;           // across the card
    const size = byte(15) / 150 * grown, sky = byte(20) / 255, turn = Math.floor(chance(s, 11) * 255);
    const flip = chance(s, 9) < .5, columns = L.folded ? 2 : 1, base = position.length / 3;
    const fold = L.folded ? (chance(s, 13) - .5) * .7 : 0, bend = L.folded ? (chance(s, 17) - .5) * .3 : 0;
    for (let row = 0; row < 2; row++) for (let i = 0; i <= columns; i++) {
      const u = i / columns, w = (u - .5) * size, out = (Math.abs(u - .5) * fold + row * bend) * size, up = row * size;
      position.push(x + wx * w + fx * out + ax * up, y + wy * w + fy * out + ay * up, z + wz * w + fz * out + az * up);
      normal.push(body.getInt8(at + 12), body.getInt8(at + 13), body.getInt8(at + 14), 0);
      uv.push(flip ? 1 - u : u, row);
      shade.push((row ? sky : sky * .55) * 255);
      leaf.push(byte(16)); bare.push(byte(17)); order.push(turn); inner.push(sky < .9 ? 1 : 0);
    }
    for (let i = 0; i < columns; i++) {
      const lo = base + i, hi = base + columns + 1 + i;
      index.push(lo, lo + 1, hi + 1, lo, hi + 1, hi);
    }
  }
  return { ...pack(position, normal, uv, shade, index), leaf: Uint8Array.from(leaf), bare: Uint8Array.from(bare), order: Uint8Array.from(order), inner: Uint8Array.from(inner) };
}

const pack = (position, normal, uv, shade, index) => ({
  position: new Float32Array(position),
  normal: Int8Array.from(normal, n => Math.round(Math.max(-127, Math.min(127, n)))),
  uv: new Float32Array(uv),
  shade: Uint8Array.from(shade, n => Math.round(Math.max(0, Math.min(255, n)))),
  index: position.length / 3 > 65535 ? new Uint32Array(index) : new Uint16Array(index),
});
