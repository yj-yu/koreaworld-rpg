import { prepare } from '../prepare.js';
// Small, locally built pieces in the same centimetre and lamp format as the two larger parks.
// Each piece has its own pivot. All pieces of one park share a single skinned mesh.
const { sin, cos, PI, hypot, round } = Math;
const linear = c => round(255 * (c <= 10 ? c / 3294.6 : ((c / 255 + .055) / 1.055) ** 2.4));
export const BULB = 0xffefad;

export function pieces() {
  const pos = [], normal = [], color = [], index = [], parts = [], palette = new Map();
  const part = name => {
    const first = pos.length / 4;
    if (parts.length) parts.at(-1).verts[1] = first;
    parts.push({ name, verts: [first, 0] });
  };
  function face(tint, a, b, c, d) {
    const i = pos.length / 4;
    const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], u = c[0] - a[0], v = c[1] - a[1], w = c[2] - a[2];
    const X = y * w - z * v, Y = z * u - x * w, Z = x * v - y * u, s = 127 / hypot(X, Y, Z);
    let rgb = palette.get(tint);
    if (!rgb) palette.set(tint, rgb = [linear(tint >> 16), linear(tint >> 8 & 255), linear(tint & 255), tint === BULB ? 0 : 255]);
    for (const p of d ? [a, b, c, d] : [a, b, c]) {
      pos.push(round(p[0] * 100), round(p[1] * 100), round(p[2] * 100), 0);
      normal.push(round(s * X), round(s * Y), round(s * Z), 0);
      color.push(...rgb);
    }
    index.push(i, i + 1, i + 2);
    if (d) index.push(i, i + 2, i + 3);
  }
  function pack() {
    const n = pos.length / 4;
    if (n > 65535 || parts.length > 255) throw Error('Ride mesh exceeds its index range');
    parts.at(-1).verts[1] = n;
    const data = { head: { n, parts }, pos: new Int16Array(pos), normal: new Int8Array(normal), color: new Uint8Array(color), index: new Uint16Array(index) };
    return prepare(data);
  }
  return { part, face, ...solids(face), pack };
}

// Fixed scenery and moving parts use the same winding and local axes.
export function solids(face) {
  function box(tint, x, y, z, width, height, depth, yaw = 0) {
    const C = cos(yaw), S = sin(yaw);
    const p = (i, j, k) => [x + (C * i * width + S * k * depth) / 2, y + j * height / 2, z + (C * k * depth - S * i * width) / 2];
    for (const h of [-1, 1]) {
      face(tint, p(-h,-1,h), p(h,-1,h), p(h,1,h), p(-h,1,h));
      face(tint, p(h,-1,h), p(h,-1,-h), p(h,1,-h), p(h,1,h));
      face(tint, p(-1,h,h), p(1,h,h), p(1,h,-h), p(-1,h,-h));
    }
  }
  function rod(tint, a, b, r, n = 6, end = r, cap = false) {
    const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], L = hypot(x, y, z), h = hypot(x, z);
    const u = h ? [z / h, 0, -x / h] : [1, 0, 0];
    const v = [y * u[2] / L, h / L, -y * u[0] / L];
    const ring = i => {
      const t = i * 2 * PI / n, d = u.map((p, j) => p * cos(t) + v[j] * sin(t));
      return [a.map((p, j) => p + d[j] * r), b.map((p, j) => p + d[j] * end)];
    };
    // Triangulate the closing polygon from a rim vertex. A stepped shaft
    // only needs its exposed end closed, and the bottom of the lift is buried.
    const [start, finish] = ring(0);
    let p = start, q = finish;
    for (let i = 1; i <= n; i++) {
      const [k, l] = ring(i);
      face(tint, p, k, l, q);
      if (cap && i > 1 && i < n) {
        if (cap !== 'end') face(tint, start, k, p);
        face(tint, finish, q, l);
      }
      p = k; q = l;
    }
  }
  return { box, rod };
}
