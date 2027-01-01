// "Cloud", the roof of Sinheung Market: cushions of clear film on a ring of white pipes, held by 48 thin legs in bunches of three that part under the roof.
//   Two parts: buildFrame() adds pipes and legs to the solid mesh of the lane, buildFilm() returns the film (one draw, see-through). Facts and estimates: haebangchon-plan.js.
import { ring, legs, HALF, CREST, EAVE } from './haebangchon-plan.js';
const { cos, sin, PI, min, max, abs } = Math;
const ROWS = 52, ACROSS = 4, PIPE = '#e6e8e5', R0 = .0825;

/** at(i, o): point of the roof at station i of ROWS (may be a fraction), o from -1 (inner edge) to 1 (outer edge); y(s): height of its edge */
export function shape(ground) {
  const R = ring(), L = R.length, n = 60, low = Array.from({ length: n }, (_, i) => { const p = R.at(i * L / n); return ground(p[0], p[1]); });
  const soft = low.map((_, i) => { let a = 0, w = 0; for (let k = -8; k <= 8; k++) { const q = 9 - abs(k); a += low[(i + k + n) % n] * q; w += q; } return a / w; }); // the roof does not follow every hump
  const edge = s => { const k = (((s % L) + L) % L) / L * n, i = k | 0, t = k - i; return soft[i % n] * (1 - t) + soft[(i + 1) % n] * t + EAVE; };
  return { R, L, edge, at(i, o) { const s = i * L / ROWS, [x, z, ux, uz] = R.at(s), d = o * HALF; return [x + uz * d, edge(s) + CREST * (1 - o * o) ** .75, z - ux * d]; } };
}

/** open tube through points, without lids: 2 * seg triangles a piece */
export function tubeOf(T, S, pts, r, col, seg = 5) {
  const P = [], N = [], I = [], a = new T.Vector3(), b = new T.Vector3(), u = new T.Vector3(), v = new T.Vector3();
  pts.forEach((p, i) => {
    a.set(...pts[max(0, i - 1)]); b.set(...pts[min(pts.length - 1, i + 1)]).sub(a).normalize(); u.set(abs(b.y) > .9 ? 1 : 0, abs(b.y) > .9 ? 0 : 1, 0).cross(b).normalize(); v.crossVectors(b, u);
    for (let k = 0; k <= seg; k++) { const c = cos(k / seg * 2 * PI), s = sin(k / seg * 2 * PI), n = [u.x * c + v.x * s, u.y * c + v.y * s, u.z * c + v.z * s]; N.push(...n); P.push(p[0] + n[0] * r, p[1] + n[1] * r, p[2] + n[2] * r); }
    if (i) for (let k = 0; k < seg; k++) { const q = i * (seg + 1) + k, o = q - seg - 1; I.push(o, o + 1, q, q, o + 1, q + 1); }
  });
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(P, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); G.setIndex(I); S.geo(G, col); G.dispose();
}

export function buildFrame(T, S, H, ground) {
  const line = (n, f, r) => tubeOf(T, S, Array.from({ length: n + 1 }, (_, k) => f(k / n)), r, PIPE);
  for (const o of [-1, -.5, 0, .5, 1]) line(ROWS, t => H.at(t * ROWS, o), abs(o) === 1 ? R0 : .05);
  for (let i = 0; i < ROWS; i += 2) line(6, t => H.at(i, t * 2 - 1), .06);
  for (let i = 0; i < ROWS; i += 4) for (const s of [1, -1]) line(3, t => H.at(i + t * 2, s * t * .98), .04); // braces from the ridge to the edges
  const feet = [];
  legs().forEach(([x, z, s], i) => {
    const y = ground(x, z), k0 = s / H.L * ROWS, side = i % 2 ? 1 : -1; feet.push([x, y, z]);
    [[-1.7, .5 * side], [.1, -.9 * side], [1.7, .5 * side]].forEach(([dk, o], j) => { // three together to a man's height and more, then each to its own knot
      const e = H.at(k0 + dk, o), a = j * 2.094 + i, X = x + cos(a) * .13, Z = z + sin(a) * .13, m = y + 3.6 + (i * 7 + j * 3) % 5 * .35;
      tubeOf(T, S, [[X, y - .1, Z], [X, m, Z], [X + (e[0] - X) * .09, m + .55, Z + (e[2] - Z) * .09], e], R0, PIPE, 7);
    });
    for (const h of [.02, 2.9]) S.tube(x, y + h, z, .25, .25, .05, '#b9bcb9', 9);
  });
  return feet;
}

export function buildFilm(T, H) {
  const V = [], C = [], I = [], n = 3;
  for (let i = 0; i < ROWS; i += 2) for (let j = 0; j < ACROSS; j++) {
    const b = V.length / 3, mid = H.at(i + 1, (j + .5) / ACROSS * 2 - 1), out = [0, .3, 0];
    for (let a = 0; a <= n; a++) for (let c = 0; c <= n; c++) {
      const u = a / n, w = c / n, p = H.at(i + u * 2, (j + w) / ACROSS * 2 - 1), q = (16 * u * (1 - u) * w * (1 - w)) ** .6, k = 1 - .16 * q;
      V.push(p[0], p[1] + out[1] * q, p[2]); C.push(k * .97, k, min(1, k * 1.04));
    }
    for (let a = 0; a < n; a++) for (let c = 0; c < n; c++) { const p = b + a * (n + 1) + c, q = p + n + 1; I.push(p, p + 1, q, q, p + 1, q + 1); }
  }
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(V, 3)); G.setAttribute('color', new T.Float32BufferAttribute(C, 3)); G.setIndex(I); G.computeVertexNormals(); G.computeBoundingSphere();
  const m = new T.Mesh(G, new T.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, transparent: true, opacity: .3, side: T.DoubleSide, roughness: .18, depthWrite: false, emissive: '#e8f0f6', emissiveIntensity: .12 }));
  m.material.forceSinglePass = true; m.name = 'market-haebangchon-film'; m.castShadow = false; m.receiveShadow = false; m.renderOrder = 3; return m;
}
