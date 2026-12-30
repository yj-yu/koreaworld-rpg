// Build one indexed mesh in the local frame with flat face normals,
// linear vertex colours and no atlas. u,v is the forward direction.
export const at = ({ x, z, u, v }, s, w) => [x + s * u - w * v, z + s * v + w * u];

// Faces in block coordinates. Omitting buried faces never changes the collision prism.
export const hidden = { left: 1, right: 2, start: 4, end: 8, bottom: 16, top: 32 };

export function model(THREE, x, z) {
  const positions = [], normals = [], colors = [], indices = [], solids = [];
  const palette = new Map();
  function linear(color) {
    let rgb = palette.get(color);
    if (!rgb) {
      const tint = new THREE.Color(color);
      palette.set(color, rgb = [tint.r, tint.g, tint.b].map(v => Math.round(v * 255)));
    }
    return rgb;
  }
  function face(a, b, c, d, color, previous) {
    const i = positions.length / 3;
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const r = 127 / Math.hypot(nx, ny, nz);
    const rgb = linear(color);
    const X = Math.round(nx * r), Y = Math.round(ny * r), Z = Math.round(nz * r);
    // Adjacent panels of one continuous strip already have the same end
    // positions and colour. Share their two vertices only at equal normals.
    const k = previous * 3;
    const reuse = previous !== undefined && normals[k] === X && normals[k + 1] === Y && normals[k + 2] === Z;
    // A triangle uses c for d as well. Store just the three indexed vertices.
    for (const p of reuse ? [b, c] : c === d ? [a, b, c] : [a, b, c, d]) {
      positions.push(p[0] - x, p[1], p[2] - z);
      normals.push(X, Y, Z);
      colors.push(rgb[0], rgb[1], rgb[2]);
    }
    if (reuse) {
      indices.push(previous, i, i + 1, previous, i + 1, previous + 1);
      return i;
    }
    indices.push(i, i + 1, i + 2);
    if (c !== d) indices.push(i, i + 2, i + 3);
    return i + 1;
  }
  // Continuous surfaces can share all corners, including their colour and normal.
  function vertex(p, tint, light=1, nx=0, ny=1, nz=0) {
    const i = positions.length / 3;
    const [r, g, b] = linear(tint), k = 127 / Math.hypot(nx, ny, nz);
    positions.push(p[0] - x, p[1], p[2] - z);
    normals.push(Math.round(k*nx), Math.round(k*ny), Math.round(k*nz));
    colors.push(Math.round(r*light), Math.round(g*light), Math.round(b*light));
    return i;
  }
  function triangle(a, b, c) {
    indices.push(a, b, c);
  }
  function finish() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(positions), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(normals), 3, true));
    g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(colors), 3, true));
    g.setIndex(new THREE.BufferAttribute(new Uint16Array(indices), 1));
    g.computeBoundingSphere();
    const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({
      color: 0xffffff, vertexColors: true, roughness: .76, side: THREE.DoubleSide
    }));
    mesh.position.set(x, 0, z);
    return { mesh, solids };
  }
  function solid(pts, bottom, top) {
    const X = pts.map(p => p[0]), Z = pts.map(p => p[1]);
    const part = { x0: Math.min(...X), x1: Math.max(...X), z0: Math.min(...Z), z1: Math.max(...Z), bottom, top, pts };
    solids.push(part);
    return part;
  }
  // Two lateral intervals allow both straight piers and their flaring branches.
  function block(f, s, t, l, r, low, high, color, collide = false, L = l, R = r, open = false, omit = 0) {
    const p = (a, b, y) => [f.x + a * f.u - b * f.v, y, f.z + a * f.v + b * f.u];
    const a = p(s, l, low), b = p(t, l, low), c = p(t, r, low), d = p(s, r, low);
    const A = p(s, L, high), B = p(t, L, high), C = p(t, R, high), D = p(s, R, high);
    if (!(omit & hidden.left)) face(a, A, B, b, color);
    if (!(omit & hidden.right)) face(d, c, C, D, color);
    if (!(omit & hidden.start)) face(a, d, D, A, color);
    if (!(omit & hidden.end)) face(b, B, C, c, color);
    if (!open && !(omit & hidden.bottom)) face(a, b, c, d, color);
    if (!open && !(omit & hidden.top)) face(A, D, C, B, color);
    if (collide) solid([at(f, s, l), at(f, t, l), at(f, t, r), at(f, s, r)], low, high);
  }
  return { face, block, solid, vertex, triangle, finish, count: () => positions.length / 3, get corners() { return indices.length; } };
}

// Hand-drawn Hangul, in a 10 by 10 square. A stroke has the same
// position, colour and lifetime as the rest of the structure.
export function lettering(text, strokes, point, face, ink) {
  for (let i=0;i<text.length;i++) for (const line of strokes[text[i]]) {
    const off=(i-(text.length-1)/2)*12.85-5;
    for(let j=2;j<line.length;j+=2) {
      const a=off+line[j-2],b=line[j-1]-5,c=off+line[j],d=line[j+1]-5;
      const h=.57/Math.hypot(c-a,d-b),x=(c-a)*h,z=(d-b)*h;
      face(point(a-z-x*.58,b+x-z*.58),point(c-z+x*.58,d+x+z*.58),
        point(c+z+x*.58,d-x+z*.58),point(a+z-x*.58,b-x-z*.58),ink);
    }
  }
}
