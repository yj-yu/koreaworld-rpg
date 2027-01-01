// Storage tanks, LNG tanks, silos and gas spheres outside Seoul (nationwide tiles). Such a record in public/korea/m_*.bin carries header bit 14
// (scripts/mark-korea-tanks.py). korea-stream.js hands it on as a filled block of kind 7, src/chunk-worker.js builds that as a plain round wall
// without windows or shops, and this layer stands the real shape around it.
//   What is known: place, outline and kind (OpenStreetMap through Overture). Estimated: height, colour, stair, roof.
//   The number of corners of the outline says which kind it is: 12 tank, 9 tank with a floating roof, 13 LNG tank, 11 silo, 10 gas sphere.
// Five instanced meshes, each drawn only where it has something to show, within R m. Beyond, the plain round block stands for it.
export const R = [820, 560];
export const KIND = { 12: 'tank', 9: 'open', 13: 'lng', 11: 'silo', 10: 'sphere' };
export function make(L) {
  const { THREE, createStreetProps, ring, run, rnd } = L;
  const { max, min, hypot, round, PI, sin, cos } = Math;
  const lin = c => c.map(v => v ** 2.2);
  // white, off white, light grey, weathered grey, pale green
  const PAINT = [[0.86, 0.87, 0.86], [0.82, 0.81, 0.77], [0.70, 0.72, 0.73], [0.56, 0.56, 0.54], [0.60, 0.70, 0.64]], SHARE = [0.5, 0.72, 0.86, 0.95, 1];
  const CONCRETE = [0.68, 0.67, 0.64], SPHERE = [0.84, 0.86, 0.85], COS = cos(PI / 24);
  const isKr = (o, { tx, tz }) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];

  function* placeSteps({ coll: list, H }, want) {
    const out = [];
    let k = 0;
    for (const b of list) {
      if (!b.vat || KIND[b.pts.length >> 1] !== want) continue;
      const [cx, cz, , n, , low] = ring(b.pts, H);
      if (++k % 16 === 0) yield;
      let r = 0;
      for (let i = 0; i < n; i++) r = max(r, hypot(b.pts[i * 2] - cx, b.pts[i * 2 + 1] - cz));
      const t = rnd(round(cx), round(cz)), y = low - 0.6, v = 0.95 + 0.1 * rnd(round(cx) + 5, round(cz) - 3);
      const c = want === 'silo' || want === 'lng' ? CONCRETE : want === 'sphere' ? SPHERE : PAINT[SHARE.findIndex(q => t < q)] || PAINT[0];
      r = r / COS + 0.08;
      out.push({ x: cx, y, z: cz, yaw: t * 2 * PI, s: [r, b.top - y + 0.06, r], col: lin(c.map(e => min(1, e * v))) });
    }
    return out;
  }

  // Unit shapes: radius 1, height 0 to 1. uv.x = part (0 wall, 1 roof, 2 rail, 3 stair), uv.y = angle in turns.
  const N = 24;
  function shape() {
    const pos = [], nor = [], uv = [], idx = [];
    const turn = (prof, part, n = N) => {
      for (let p = 0; p + 1 < prof.length; p++) {
        const [r0, y0] = prof[p], [r1, y1] = prof[p + 1], l = hypot(r1 - r0, y1 - y0) || 1, o = pos.length / 3, tip = r1 < 1e-6;
        // normals are given for a shape about as high as its radius
        const nr = (y1 - y0) / l, ny = (r0 - r1) / l;
        for (let i = 0; i <= n; i++) {
          const a = i / n * 2 * PI, c = cos(a), s = sin(a);
          pos.push(r0 * c, y0, r0 * s, r1 * c, y1, r1 * s); nor.push(nr * c, ny, nr * s, nr * c, ny, nr * s); uv.push(part, i / n, part, i / n);
        }
        for (let i = 0; i < n; i++) { const q = o + i * 2; if (!tip) idx.push(q, q + 1, q + 3); idx.push(q, tip ? q + 1 : q + 3, q + 2); }
      }
    };
    // Spiral stair round a third of the wall: a slanted tread strip and its outer side.
    const stair = (n, out, from, to) => {
      const o = pos.length / 3;
      for (let i = 0; i <= n; i++) {
        const a = (from + (to - from) * i / n) * 2 * PI, y = 0.05 + 0.95 * i / n, c = cos(a), s = sin(a);
        pos.push(c, y, s, out * c, y, out * s, out * c, y + 0.09, out * s); nor.push(0, 1, 0, c, 0, s, c, 0, s); uv.push(3, i / n, 3, i / n, 3, i / n);
      }
      for (let i = 0; i < n; i++) { const q = o + i * 3; idx.push(q, q + 3, q + 4, q, q + 4, q + 1, q + 1, q + 4, q + 5, q + 1, q + 5, q + 2); }
    };
    const leg = (x, z, w, y) => {
      for (let i = 0; i < 3; i++) {
        const a = i / 3 * 2 * PI, b = (i + 1) / 3 * 2 * PI, o = pos.length / 3, m = (a + b) / 2;
        for (const [t, h] of [[a, 0], [b, 0], [b, y], [a, y]]) { pos.push(x + w * cos(t), h, z + w * sin(t)); nor.push(cos(m), 0, sin(m)); uv.push(3, 0); }
        idx.push(o, o + 2, o + 1, o, o + 3, o + 2);
      }
    };
    const done = () => {
      const g = new THREE.PlaneGeometry(1, 1);
      for (const [k, a, d] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2]]) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(a), d));
      g.setIndex(idx);
      return g;
    };
    return { turn, stair, leg, done };
  }
  function buildGeometry(kind) {
    const g = shape();
    if (kind === 'tank') { g.turn([[1, 0], [1, 1]], 0); g.turn([[1, 1], [0, 1.09]], 1); g.turn([[0.985, 1], [0.985, 1.08]], 2, 16); g.stair(9, 1.09, 0, 0.3); }
    else if (kind === 'open') { g.turn([[1, 0], [1, 1], [0.985, 1], [0.985, 0.74]], 0); g.turn([[0.985, 0.74], [0.93, 0.74], [0.92, 0.765], [0, 0.765]], 1); g.turn([[1.012, 0.93], [1.012, 0.985]], 2, 16); g.stair(9, 1.09, 0, 0.3); }
    else if (kind === 'silo') { g.turn([[1, 0], [1, 1]], 0); g.turn([[1, 1], [0.3, 1.05], [0.3, 1.1], [0, 1.1]], 1); g.turn([[0.97, 1], [0.97, 1.035]], 2, 16); g.stair(12, 1.12, 0, 0.8); }
    else if (kind === 'lng') { g.turn([[1.02, 0], [1.02, 0.03], [1, 0.03], [1, 0.97], [1.02, 0.97], [1.02, 1]], 0); g.turn([[1.02, 1], [0.86, 1.09], [0.6, 1.17], [0.3, 1.215], [0, 1.23]], 1); g.turn([[1, 1], [1, 1.03]], 2, 20); g.turn([[0.16, 1.2], [0.16, 1.29], [0, 1.29]], 3, 6); }
    else {
      const p = []; for (let i = 0; i <= 9; i++) { const a = -PI / 2 + PI * i / 9; p.push([cos(a) * (i % 9 ? 1 : 0), 0.56 + 0.44 * sin(a)]); }
      g.turn(p, 1, 18); g.turn([[1.01, 0.56], [1.01, 0.62]], 2, 18);
      for (let i = 0; i < 9; i++) g.leg(cos(i / 9 * 2 * PI) * 0.97, sin(i / 9 * 2 * PI) * 0.97, 0.045, 0.58);
    }
    return g.done();
  }

  // Plates of the shell every 2.4 m, stains that run down from the rim, handrail posts, treads. Lines thinner than a pixel fade to their mean.
  const inc = (s, name, b) => { const re = new RegExp('#include\\s*<' + name + '>'); if (!re.test(s)) throw new Error('tanks shader: missing #include <' + name + '>'); return s.replace(re, () => b); };
  const paint = kind => sh => {
    sh.vertexShader = 'varying vec4 vTk;\n' + inc(sh.vertexShader, 'begin_vertex', `#include <begin_vertex>
vTk = vec4(uv.x, uv.y, position.y, length(position.xz));
#ifdef USE_INSTANCING
vTk.y *= length(instanceMatrix[0].xyz) * 6.2832;
vTk.z *= length(instanceMatrix[1].xyz);
#endif`);
    sh.fragmentShader = 'varying vec4 vTk;\nfloat tkLine(float d, float w, float p) { float a = max(p, 1e-3); return min(1.0, w / a) * (1.0 - smoothstep(max(0.0, w - a), w + a, abs(d))); }\nfloat tkHash(float n) { return fract(sin(n) * 43758.5453); }\n' + inc(sh.fragmentShader, 'color_fragment', `#include <color_fragment>
float tkU = vTk.y, tkV = vTk.z, tkP = fwidth(tkU), tkQ = fwidth(tkV);
if (vTk.x < 0.5) {
  float row = floor(tkV / 2.4), seam = tkLine(fract(tkV / 2.4 + 0.5) - 0.5, 0.012, tkQ / 2.4);
  float up = tkLine(fract(tkU / 8.0 + 0.37 * row) - 0.5, 0.004, tkP / 8.0);
  float c = floor(tkU / 0.9), f = fract(tkU / 0.9), stain = mix(tkHash(c), tkHash(c + 1.0), f * f * (3.0 - 2.0 * f));
  diffuseColor.rgb *= (1.0 - ${kind === 'tank' || kind === 'open' ? '0.22' : '0.1'} * max(seam, up)) * (0.9 + 0.12 * mix(stain, 0.5, smoothstep(0.3, 1.6, tkP)));
  diffuseColor.rgb *= 0.78 + 0.22 * smoothstep(0.0, 1.8, tkV);
} else if (vTk.x < 1.5) {
  diffuseColor.rgb *= 0.96 + 0.03 * sin(vTk.w * 21.0);
} else if (vTk.x < 2.5) {
  float post = tkLine(fract(tkU / 1.5) - 0.5, 0.025, tkP / 1.5);
  float bar = max(tkLine(fract(tkV / 0.5) - 0.5, 0.05, tkQ / 0.5), post);
  if (bar < 0.35) discard;
  diffuseColor.rgb *= 0.8;
} else {
  diffuseColor.rgb *= 0.55;
}`);
  };

  const layer = (o, kind, maxCount) => {
    const api = createStreetProps({
      ...o, geometry: buildGeometry(kind), material: new THREE.MeshLambertMaterial({ side: THREE.DoubleSide }), maxCount, radius: R, move: 60, target: 'coll', col: true,
      compute: function* (ctx) { return isKr(o, ctx) ? yield* placeSteps(ctx, kind) : []; },
    });
    const m = api.mesh.material;
    m.onBeforeCompile = paint(kind); m.customProgramCacheKey = () => 'tanks-1' + (kind === 'tank' || kind === 'open');
    api.mesh.name = 'tanks-' + kind;
    return api;
  };
  const create = o => {
    const A = [layer(o, 'tank', 110), layer(o, 'open', 40), layer(o, 'lng', 16), layer(o, 'silo', 40), layer(o, 'sphere', 12)];
    return { layers: A, get busy() { return A.some(a => a.busy); }, update(t, p) { for (const a of A) a.update(t, p); }, dispose() { for (const a of A) a.dispose(); } };
  };
  return { placeSteps, place: (o, kind) => run(placeSteps(o, kind)), buildGeometry, create };
}
