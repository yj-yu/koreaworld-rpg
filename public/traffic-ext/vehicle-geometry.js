// The game passes a subset of Three.js. Support that subset and the full library.
export function iba(THREE, array, size) {
  if (THREE.InstancedBufferAttribute) return new THREE.InstancedBufferAttribute(array, size);
  const attr = new THREE.BufferAttribute(array, size);
  attr.isInstancedBufferAttribute = true;
  attr.meshPerAttribute = 1;
  return attr;
}

// Boxes start at the bottom centre. Only multipart meshes have a part buffer.
export function box(G, x, y, z, sx, sy, sz, col, part, bottom = true) {
  const X = [x - sx / 2, x + sx / 2], Y = [y, y + sy], Z = [z - sz / 2, z + sz / 2], v = (i, j, k) => [X[i], Y[j], Z[k]];
  const quad = (a, b, c, d) => { G.p.push(...a, ...b, ...c, ...a, ...c, ...d); for (let k = 0; k < 6; k++) { G.c.push(...col); G.k?.push(part); } };
  quad(v(0, 0, 1), v(1, 0, 1), v(1, 1, 1), v(0, 1, 1)); quad(v(1, 0, 0), v(0, 0, 0), v(0, 1, 0), v(1, 1, 0));
  quad(v(1, 0, 1), v(1, 0, 0), v(1, 1, 0), v(1, 1, 1)); quad(v(0, 0, 0), v(0, 0, 1), v(0, 1, 1), v(0, 1, 0));
  quad(v(0, 1, 1), v(1, 1, 1), v(1, 1, 0), v(0, 1, 0));
  if (bottom) quad(v(0, 0, 0), v(1, 0, 0), v(1, 0, 1), v(0, 0, 1));
}

// Tyres on the X axis, with the axle one radius above ground.
export function makeWheel(tire, hubColor, n = 8) {
  const { sin, cos, PI } = Math;
  return function wheel(G, x, z, r, w, part) {
    const ring = s => Array.from({ length: n }, (_, i) => [x + s * w / 2, r + r * sin(i / n * 2 * PI), z + r * cos(i / n * 2 * PI)]);
    const A = ring(-1), B = ring(1), tri = (a, b, c, col) => { G.p.push(...a, ...b, ...c); for (let k = 0; k < 3; k++) { G.c.push(...col); G.k.push(part); } };
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(A[i], A[j], B[j], tire); tri(A[i], B[j], B[i], tire); }
    const hub = s => [x + s * (w / 2 + 0.01), r, z];
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(hub(1), B[i], B[j], hubColor); tri(hub(-1), A[j], A[i], hubColor); }
  };
}
