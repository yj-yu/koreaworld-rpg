// Plastic greenhouses outside Seoul (nationwide tiles). A greenhouse in public/korea/m_*.bin carries header bit 13; korea-stream.js turns it into
// a 1.6 m high block of kind 7, which no other building outside Seoul has, and this layer stands rows of arched plastic tunnels on it.
//   What is known: the outline (V-World, Overture) and that it is a greenhouse (OpenStreetMap, or judged from satellite data by
//   scripts/mark-korea-greenhouses.py). Estimated: number of spans (about 7 m each), height 3.2 m, colour of the film, direction of the rows.
//   The block stands 1.6 m above the highest corner of the ground. The side walls of a row reach from its top to well below that ground, so that
//   a field on a slope has no gap under it.
//   Rows: a narrow house runs along its long side, a wide field of them across it, as they nearly all do on the satellite picture.
//   Each row is cut to the outline, so fields with slanted edges get rows of different length.
// One instanced mesh (draw +1, 26 triangles a row), only within R m. Beyond, the pale low block stands for it. No colliders: the block has them.
export const R = [420, 300];
export function make(L) {
  const { THREE, createStreetProps, ring, run, isBldg, rnd } = L;
  const { max, min, hypot, atan2, abs, round, PI } = Math;
  const SPAN = 7, NARROW = 25, TOP = 3.2, WALL = 1.6, MAX = 650;
  const lin = c => c.map(v => v ** 2.2);
  // clear film, older greyish film, green tinted film, black shade net
  const FILM = [[0.80, 0.83, 0.83], [0.68, 0.72, 0.71], [0.62, 0.71, 0.69], [0.21, 0.21, 0.23]], SHARE = [0.4, 0.66, 0.84, 1];
  const isKr = (o, { tx, tz }) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];

  function* placeSteps({ coll: list, H }) {
    const out = [];
    let k = 0;
    for (const b of list) {
      if (b.k !== 7 || !isBldg(b)) continue;
      const P = b.pts, [cx, cz, , n] = ring(P, H);
      if (++k % 8 === 0) yield;
      // axis of the longest side; the box along it
      let bl = 0, ux = 1, uz = 0;
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, dx = P[j * 2] - P[i * 2], dz = P[j * 2 + 1] - P[i * 2 + 1], l = hypot(dx, dz); if (l > bl) { bl = l; ux = dx / l; uz = dz / l; } }
      const box = (x, z) => { let a = 1e9, A = -1e9; for (let i = 0; i < n; i++) { const v = P[i * 2] * x + P[i * 2 + 1] * z; a = min(a, v); A = max(A, v); } return [a, A]; };
      let [a0, a1] = box(ux, uz), [w0, w1] = box(-uz, ux);
      const wide = a1 - a0 < w1 - w0, short = min(a1 - a0, w1 - w0);
      if (wide !== short > NARROW) { [ux, uz] = [-uz, ux]; [a0, a1] = box(ux, uz); [w0, w1] = box(-uz, ux); } // u = along the rows
      const N = max(1, round((w1 - w0) / SPAN)), s = (w1 - w0) / N, yaw = atan2(-uz, ux), y = b.top - WALL;
      const t = rnd(round(cx), round(cz)), c = FILM[SHARE.findIndex(q => t < q)] || FILM[0];
      for (let r = 0; r < N; r++) {
        const w = w0 + (r + 0.5) * s, X = [];
        for (let i = 0; i < n; i++) {
          const j = (i + 1) % n, wi = P[i * 2 + 1] * ux - P[i * 2] * uz, wj = P[j * 2 + 1] * ux - P[j * 2] * uz;
          if (wi > w === wj > w) continue;
          const f = (w - wi) / (wj - wi), ai = P[i * 2] * ux + P[i * 2 + 1] * uz, aj = P[j * 2] * ux + P[j * 2 + 1] * uz;
          X.push(ai + (aj - ai) * f);
        }
        X.sort((p, q) => p - q);
        for (let i = 0; i + 1 < X.length; i += 2) {
          const l = X[i + 1] - X[i]; if (l < 4) continue;
          const am = (X[i] + X[i + 1]) / 2, v = 0.92 + 0.16 * rnd(round(cx) + r * 7, round(cz) - r * 3);
          // a row in twelve is under a shade net or bare film of another age
          const q = rnd(round(cx) - r * 5, round(cz) + r * 11) < 0.08 ? FILM[(r & 1) + 1] : c;
          out.push({ x: am * ux - w * uz, y, z: am * uz + w * ux, yaw, s: [l / 2 + 0.15, TOP, s / 2 * 0.985], col: lin(q.map(e => min(1, e * v))) });
        }
      }
    }
    return out;
  }

  // Half cross section, unit: z across, y from the ground (0) to the ridge (1). The foot is 2.5 m under the ground.
  const ARC = [[1, -0.8], [1, 0.53], [0.86, 0.77], [0.5, 0.945], [0, 1]];
  function buildGeometry() {
    const S = [...ARC, ...ARC.slice(0, -1).reverse().map(([z, y]) => [-z, y])], m = S.length, pos = [], nor = [], uv = [], idx = [];
    // smooth normals across the film, uv = (along, 0)
    const nrm = i => { const a = S[max(0, i - 1)], b = S[min(m - 1, i + 1)], dz = (b[0] - a[0]) * 3.5, dy = (b[1] - a[1]) * 3.2, l = hypot(dz, dy); return [0, -dz / l, dy / l]; };
    for (let i = 0; i < m; i++) for (const x of [-1, 1]) { pos.push(x, S[i][1], S[i][0]); nor.push(...nrm(i)); uv.push(x, 0); }
    for (let i = 0; i + 1 < m; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    // both gable ends, uv.y = 1
    for (const x of [-1, 1]) {
      const o = pos.length / 3;
      for (const [z, y] of S) { pos.push(x, y, z); nor.push(x, 0, 0); uv.push(z, 1); }
      for (let i = 1; i + 1 < m; i++) x > 0 ? idx.push(o, o + i, o + i + 1) : idx.push(o, o + i + 1, o + i);
    }
    const g = new THREE.PlaneGeometry(1, 1);
    for (const [k, a, d] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), d));
    g.setIndex(idx);
    return g;
  }

  // Hoops under the film every 1.2 m, a seam where the side vent rolls up, a door in the gable. Lines thinner than a pixel fade to their mean.
  const inc = (s, name, b) => { const re = new RegExp('#include\\s*<' + name + '>'); if (!re.test(s)) throw new Error('greenhouses shader: missing #include <' + name + '>'); return s.replace(re, () => b); };
  const film = sh => {
    sh.vertexShader = 'varying vec3 vGh;\n' + inc(sh.vertexShader, 'begin_vertex', `#include <begin_vertex>
vGh = vec3(uv.x, position.y, uv.y);
#ifdef USE_INSTANCING
vGh.x *= length(instanceMatrix[uv.y > 0.5 ? 2 : 0].xyz);
#endif`);
    sh.fragmentShader = 'varying vec3 vGh;\nfloat ghLine(float d, float w, float p) { float a = max(p, 1e-3); return min(1.0, w / a) * (1.0 - smoothstep(max(0.0, w - a), w + a, abs(d))); }\n' + inc(sh.fragmentShader, 'color_fragment', `#include <color_fragment>
float ghP = fwidth(vGh.x), ghY = vGh.y * 3.2, ghQ = fwidth(ghY);
if (vGh.z < 0.5) {
  float hoop = ghLine(fract(vGh.x / 1.2) - 0.5, 0.03, ghP / 1.2);
  float seam = max(ghLine(ghY - 1.3, 0.04, ghQ), ghLine(ghY - 0.35, 0.03, ghQ));
  diffuseColor.rgb *= 1.0 - 0.3 * hoop - 0.35 * seam;
  diffuseColor.rgb *= 0.93 + 0.07 * sin(vGh.x * 2.1 + ghY * 3.0) * (1.0 - smoothstep(0.3, 1.5, ghP));
} else {
  float door = step(abs(vGh.x), 0.95) * step(ghY, 2.05);
  float frame = max(ghLine(abs(vGh.x) - 0.95, 0.04, ghP) * step(ghY, 2.1), ghLine(ghY - 2.05, 0.04, ghQ) * step(abs(vGh.x), 1.0));
  frame = max(frame, ghLine(abs(vGh.x) - 2.1, 0.03, ghP));
  diffuseColor.rgb *= (0.9 - 0.18 * door) * (1.0 - 0.5 * frame);
}`);
  };

  const create = o => {
    const api = createStreetProps({
      ...o, geometry: buildGeometry(), material: new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), maxCount: MAX, radius: R, move: 60, target: 'coll', col: true,
      compute: function* (ctx) { return isKr(o, ctx) ? yield* placeSteps(ctx) : []; },
    });
    const m = api.mesh.material;
    m.onBeforeCompile = film; m.customProgramCacheKey = () => 'greenhouses-1';
    api.mesh.name = 'greenhouses';
    return api;
  };
  return { placeSteps, place: o => run(placeSteps(o)), buildGeometry, create };
}
