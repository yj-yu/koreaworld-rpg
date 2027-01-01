// All moving boats of the Han river in one mesh, one draw call: each boat with the shape that suits its distance, so that a boat at the pier does not
// make one three kilometres away as detailed. The place and heading of a boat are uniforms; the mesh is filled again when a boat changes its shape.
import { viewRuns } from '../lib/view-runs.js';
import { boatMaterial } from '../traffic-ext/boat-geometry.js';
const { max, min, round, sin, cos } = Math;
/** 3 numbers a vertex in a byte each: normals (top 127, signed) and colours (top 255) */
export const bytes = (a, T, top) => { const n = a.length / 3, o = new T(n * 4); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) o[4 * i + k] = round(max(top === 127 ? -1 : 0, min(1, a[3 * i + k])) * top); return o; };

/** shape(i, level): key of the shape of boat i at a level of detail; make(i, level): its kit, bow at +z (boat-geometry.js) */
export function createFleetMesh({ THREE, scene, name, count, shape, make }) {
  const mat = boatMaterial(THREE), at = { value: new Float32Array(4 * max(1, count)) }, base = mat.onBeforeCompile, made = new Map(), level = new Int8Array(count).fill(-1); let stale = false, shown = false;
  const renderer = globalThis.__game?.renderer;
  const multi = renderer?.isWebGLRenderer && renderer.extensions?.has?.('WEBGL_multi_draw');
  let boats, cuts;
  mat.onBeforeCompile = s => {
    base(s); s.uniforms.uBoat = at;
    // uBoat already supplies the whole transform for these world vertices.
    if (multi) s.vertexShader = '#undef USE_BATCHING\n' + s.vertexShader;
    s.vertexShader = `uniform vec4 uBoat[${max(1, count)}];\nattribute float who;\n` + s.vertexShader
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\nvec4 bt = uBoat[int(who + .5)]; float bc = cos(bt.w), bs = sin(bt.w); objectNormal = vec3(bc * objectNormal.x + bs * objectNormal.z, objectNormal.y, bc * objectNormal.z - bs * objectNormal.x);')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = vec3(bc * transformed.x + bs * transformed.z, transformed.y, bc * transformed.z - bs * transformed.x) + bt.xyz;');
  };
  mat.customProgramCacheKey = () => 'boat-surf-fleet-' + count;
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat); mesh.name = name; mesh.frustumCulled = false; mesh.visible = false; scene.add(mesh);
  // the bow turned to +x, as the boats steer
  const parts = (i, l) => { const k = shape(i, l); if (!made.has(k)) { const G = make(i, l), t = a => { const o = new Float32Array(a.length); for (let q = 0; q < a.length; q += 3) { o[q] = a[q + 2]; o[q + 1] = a[q + 1]; o[q + 2] = -a[q]; } return o; }; made.set(k, { p: t(G.p), n: bytes(t(G.n), Int8Array, 127), c: bytes(G.c, Uint8Array, 255), s: new Float32Array(G.s), i: new Uint32Array(G.i) }); } return made.get(k); };
  // A model rotates about its origin in the shader. Bound it for every
  // yaw once, then move those bounds with the exact Float32 uniforms.
  function bounds() {
    const a = at.value;
    for (let j = 0; j < boats.length; j++) {
      const [i, o] = boats[j], k = j * 8, x = a[4 * i], y = a[4 * i + 1], z = a[4 * i + 2];
      cuts[k] = x - o.radius; cuts[k + 1] = y + o.low; cuts[k + 2] = z - o.radius;
      cuts[k + 4] = x + o.radius; cuts[k + 5] = y + o.high; cuts[k + 6] = z + o.radius;
    }
  }
  function fill() {
    const S = []; level.forEach((l, i) => { if (l >= 0) S.push([i, parts(i, l)]); }); const nv = S.reduce((k, [, o]) => k + o.p.length / 3, 0), p = new Float32Array(nv * 3), n = new Int8Array(nv * 4), c = new Uint8Array(nv * 4), s = new Float32Array(nv * 2), w = new Uint8Array(nv * 4), I = new Uint32Array(S.reduce((k, [, o]) => k + o.i.length, 0)); let v = 0, q = 0;
    for (const [i, o] of S) { const m = o.p.length / 3; p.set(o.p, v * 3); n.set(o.n, v * 4); c.set(o.c, v * 4); s.set(o.s, v * 2); w.fill(i, v * 4, (v + m) * 4); for (let k = 0; k < o.i.length; k++) I[q + k] = o.i[k] + v; v += m; q += o.i.length; }
    const g = new THREE.BufferGeometry(), put = (k, a, m, f) => g.setAttribute(k, new THREE.BufferAttribute(a, m, f)); put('position', p, 3); put('normal', n, 4, true); put('color', c, 4, true); put('surf', s, 2); put('who', w, 4); g.setIndex(new THREE.BufferAttribute(I, 1)); mesh.geometry.dispose(); mesh.geometry = g; if (nv > 0 !== shown) mesh.visible = shown = nv > 0; // ./han-far.js hides it as well
    if (!multi) return;
    boats = S;
    if (!S.length) return;
    cuts = new Float32Array(S.length * 8);
    let first = 0;
    for (let j = 0; j < S.length; j++) {
      const o = S[j][1];
      if (o.radius === undefined) {
        let low = Infinity, high = -Infinity, r2 = 0;
        for (let k = 0; k < o.p.length; k += 3) {
          low = min(low, o.p[k + 1]); high = max(high, o.p[k + 1]);
          r2 = max(r2, o.p[k] ** 2 + o.p[k + 2] ** 2);
        }
        o.low = low; o.high = high; o.radius = Math.sqrt(r2);
      }
      cuts[j * 8 + 3] = first; cuts[j * 8 + 7] = o.i.length;
      first += o.i.length;
    }
    viewRuns(THREE, mesh, cuts, true);
  }
  return {
    mesh, level,
    /** l: -1 not drawn, 0 usual, 3 the same with coarser round parts, 1 from afar, 2 in detail */
    set(i, l, x, y, z, yaw) { if (level[i] !== l) { level[i] = l; stale = true; } const a = at.value, o = 4 * i; a[o] = x; a[o + 1] = y; a[o + 2] = z; a[o + 3] = yaw; },
    update(lit) { mat.userData.lit.value = lit; if (stale) { stale = false; fill(); } if (boats) bounds(); },
    dispose() { scene.remove(mesh); mesh.geometry.dispose(); mat.dispose(); made.clear(); },
  };
}
