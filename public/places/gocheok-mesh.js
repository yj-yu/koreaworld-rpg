// One indexed batch per surface finish. Bake the diffuse light under the
// overhangs into the vertices, independent of the outside weather.
export function batch(T) {
  const xyz = [],
    rgb = [],
    uv = [],
    index = [],
    colors = new Map();
  function quad(a, b, c, d, color, cell, shade = 1) {
    let k = colors.get(color);
    if (!k) {
      k = new T.Color(color);
      colors.set(color, k);
    }
    const i = xyz.length / 3;
    xyz.push(...a, ...b, ...c, ...d);
    for (let j = 0; j < 4; j++) {
      const light = typeof shade === 'number' ? shade : shade[j];
      rgb.push(k.r * light, k.g * light, k.b * light);
    }
    if (cell) {
      const [u, v, U, V] = cell;
      uv.push(u, v, U, v, U, V, u, V);
    } else uv.push(0, 0, 0, 0, 0, 0, 0, 0);
    index.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  function wall(a, b, h, color, cell, shade) {
    quad(a, b, [b[0], b[1] + h, b[2]], [a[0], a[1] + h, a[2]], color, cell, shade);
  }
  function beam(a, b, r, color, sides = 4) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2];
    const l = Math.hypot(dx, dy, dz),
      h = Math.hypot(dx, dz);
    if (l < 1e-6) return;
    const u = h ? dz / h : 1,
      v = h ? -dx / h : 0;
    let aa, bb;
    for (let j = 0; j <= sides; j++) {
      const t = ((j + 0.5) * 2 * Math.PI) / sides,
        c = r * Math.cos(t),
        s = r * Math.sin(t);
      const x = u * c + (v * dy * s) / l,
        y = (h * s) / l,
        z = v * c - (u * dy * s) / l;
      const A = [a[0] + x, a[1] + y, a[2] + z],
        B = [b[0] + x, b[1] + y, b[2] + z];
      if (j) quad(aa, bb, B, A, color, null, 0.65 + 0.35 * Math.sin((j * 2 * Math.PI) / sides));
      aa = A;
      bb = B;
    }
  }
  function box(x, y, z, w, h, d, color, yaw = 0) {
    const c = Math.cos(yaw),
      s = Math.sin(yaw);
    const at = (i, j, k) => [x + (i * w * c + k * d * s) / 2, y + h * j, z + (k * d * c - i * w * s) / 2];
    const a = at(-1, 0, 1),
      b = at(1, 0, 1),
      l = at(-1, 0, -1),
      r = at(1, 0, -1);
    wall(a, b, h, color, null, 0.8);
    wall(r, l, h, color, null, 0.63);
    wall(l, a, h, color, null, 0.5);
    wall(b, r, h, color, null, 0.55);
    quad(a, b, r, l, color, null, 0.32);
    quad(at(-1, 1, 1), at(1, 1, 1), at(1, 1, -1), at(-1, 1, -1), color);
  }
  function geometry(mapped = false) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3));
    if (mapped) g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(index);
    g.computeBoundingSphere();
    return g;
  }
  function mesh(name, map = null) {
    const mat = new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true, toneMapped: false, map });
    const m = new T.Mesh(geometry(!!map), mat);
    m.name = name;
    return m;
  }
  return { quad, wall, beam, box, mesh, geometry };
}
