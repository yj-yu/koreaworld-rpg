// The axes are column, height above the floor and row. Furniture is built
// in its own frame and rotated as one object along a two-cell footprint.
export function shapes(polygons, origin = [0, 0, 0], tag = -1, angle = 0, scale = 1) {
  const c = Math.cos(angle), s = Math.sin(angle);
  const point = (x, y, z) => [
    origin[0] + scale * (c * x - s * z),
    origin[1] + scale * y,
    origin[2] + scale * (s * x + c * z),
  ];
  function group(x, y, z, rotation = 0, size = 1) {
    return shapes(polygons, point(x, y, z), tag, angle + rotation, scale * size);
  }
  function face(vertices, color, light, glow = false) {
    polygons.push({ points: vertices.map(p => point(...p)), color, light, tag, glow });
  }
  function box(x, y, z, w, h, d, color, glow) {
    const l = x - w / 2, r = x + w / 2, back = z - d / 2, front = z + d / 2, top = y + h;
    const low = [[l,y,back],[r,y,back],[r,y,front],[l,y,front]];
    const high = low.map(([u,,v]) => [u,top,v]);
    face(high, color, 1.08, glow);
    face(low, color, .58, glow);
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4;
      face([low[i], low[j], high[j], high[i]], color, [.8,.72,.94,.86][i], glow);
    }
  }
  // Frustum with its axis along a local coordinate. The origin is the
  // centre of the bottom cap (the negative end for horizontal pieces).
  function round(x, y, z, r, h, color, end = r, axis = 'y', glow = false) {
    const n = 12;
    const ring = (radius, t) => Array.from({ length: n }, (_, i) => {
      const a = i * Math.PI * 2 / n;
      const u = Math.cos(a) * radius, v = Math.sin(a) * radius;
      if (axis === 'z') return [x + u, y + v, z + t];
      if (axis === 'x') return [x + t, y + u, z + v];
      return [x + u, y + t, z + v];
    });
    const low = ring(r, 0), high = ring(end, h);
    face(low, color, .68, glow);
    face(high, color, axis === 'y' ? 1.07 : .96, glow);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const light = .84 + .17 * Math.sin((i + .5) * Math.PI * 2 / n);
      face([low[i], low[j], high[j], high[i]], color, light, glow);
    }
  }
  return { group, box, round, face };
}

export const wood = '#aa653c', oak = '#e3ab68', brass = '#e3aa46', cream = '#ffe7b9';
export const dark = '#36404a', steel = '#94acb0', blue = '#5484a8', glass = '#9cd6da';
export const leaf = '#4c9664', red = '#ce5243', ink = '#24323e', teal = '#22867c';

export function bench(m, w, h, color = wood, depth = .64) {
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    m.box(x * (w / 2 - .08), 0, z * (depth / 2 - .08), .08, h - .1, .08, color);
  }
  m.box(0, h - .1, 0, w, .1, depth, color);
  m.box(0, h - .09, depth / 2, w, .04, .018, oak);
}

export function cabinet(m, width, rows, cols, color = wood) {
  const h = rows * .23 + .12;
  m.box(0, 0, 0, width, h, .56, color);
  m.box(0, h, 0, width + .06, .06, .6, oak);
  const span = (width - .06) / cols;
  for (let i = 0; i < rows; i++) for (let j = 0; j < cols; j++) {
    const x = (j - (cols - 1) / 2) * span;
    m.box(x, .07 + i * .23, .3, span - .025, .21, .055, i % 2 ? oak : '#cf915b');
    m.box(x, .19 + i * .23, .345, .12, .04, .04, brass);
  }
}

export function frame(m, width, color, picture, height = .64) {
  m.box(0, 0, 0, width, height, .08, color);
  m.box(0, .06, .046, width - .12, height - .12, .025, picture);
}

export function book(m, color, width = .46, depth = .52) {
  for (const y of [0, .09]) m.box(0, y, 0, width, .02, depth, color);
  m.box(0, .02, 0, width - .04, .07, depth - .04, cream);
  m.box(-width / 2, 0, 0, .035, .1, depth, color);
  m.box(0, .11, -.08, width * .55, .01, .09, cream);
}

export function jar(m, color, lid, radius = .17) {
  m.round(0, 0, 0, radius, .3, color);
  m.round(0, .3, 0, radius, .045, color, radius * .8);
  m.round(0, .345, 0, radius * .84, .055, lid);
  m.box(0, .1, radius, radius, .11, .01, cream);
}

export function plant(m, pot = '#c87048', size = 1) {
  const p = m.group(0, 0, 0, 0, size);
  p.round(0, 0, 0, .17, .32, pot, .24);
  p.round(0, .3, 0, .26, .06, pot);
  p.round(0, .36, 0, .22, .015, '#553622');
  for (let i = 0; i < 5; i++) {
    const stem = p.group(0, .36, 0, i * 2.4);
    const y = .32 + i * .055;
    stem.face([[0,0,0],[.19,y * .6,.09],[.29,y,0],[.11,y * .5,-.09]], i % 2 ? leaf : '#8bb66a', 1);
    stem.box(.03, 0, 0, .025, y * .6, .025, leaf);
  }
}
