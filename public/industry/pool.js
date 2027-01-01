// All solid pieces in sight as one mesh (one draw call, no shadow pass). fill() is a generator: the corners are turned and copied in small steps into a spare buffer,
//   and the mesh changes at once when all are there. A corner knows whether it is ground, how bright it is at night and which moving part it belongs to.
import { MOVERS } from './motion.js';
const { sin, cos, hypot, min, max } = Math;
export const CAP = 58500,
  LOW = 28500,
  SLOTS = 24; // corners: 19,500 and 9,500 triangles
const HEAD = `attribute vec4 aInd; uniform vec4 uIndMove[${SLOTS}]; uniform vec2 uIndPin[${SLOTS}]; varying vec2 vInd;
vec3 indTurn(vec3 p, float a) { float c = cos(a), s = sin(a); return vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x); }
`;
export function createPool(THREE) {
  const BA = THREE.BufferAttribute,
    U = {
      uIndMove: { value: new Float32Array(SLOTS * 4) },
      uIndPin: { value: new Float32Array(SLOTS * 2) },
      uIndFill: { value: new THREE.Color(0) },
      uIndGlow: { value: 0 },
    };
  const at = {
      position: new BA(new Float32Array(CAP * 3), 3),
      normal: new BA(new Int8Array(CAP * 4), 4, true),
      color: new BA(new Uint8Array(CAP * 4), 4, true),
      aInd: new BA(new Uint8Array(CAP * 4), 4, true),
    },
    geo = new THREE.BufferGeometry();
  const spare = { p: new Float32Array(CAP * 3), v: new Int8Array(CAP * 4), c: new Uint8Array(CAP * 4), k: new Uint8Array(CAP * 4) },
    NAME = { p: 'position', v: 'normal', c: 'color', k: 'aInd' };
  for (const k in at) {
    at[k].usage = THREE.DynamicDrawUsage;
    geo.setAttribute(k, at[k]);
  }
  geo.setDrawRange(0, 0);
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 1);
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
  mat.onBeforeCompile = q => {
    Object.assign(q.uniforms, U);
    q.vertexShader =
      HEAD +
      q.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          'int indS = int(aInd.z * 255. + .5); vec3 objectNormal = normal; if (indS > 0) objectNormal = indTurn(normal, uIndMove[indS - 1].w);',
        )
        .replace(
          '#include <begin_vertex>',
          'vec3 transformed = position; vInd = aInd.xy; if (indS > 0) { vec4 mv = uIndMove[indS - 1]; vec3 pin = vec3(uIndPin[indS - 1].x, 0., uIndPin[indS - 1].y); transformed = indTurn(position - pin, mv.w) + pin + mv.xyz; }',
        );
    q.fragmentShader =
      'uniform vec3 uIndFill; uniform float uIndGlow; varying vec2 vInd;\n' +
      q.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * (uIndFill * (.35 + vInd.x * 4.) + vInd.y * uIndGlow * 2.4 + uIndGlow * vec3(.11, .085, .055)); // floodlit steel: the lamps of a plant light the plant',
      );
  };
  mat.customProgramCacheKey = () => 'industry-1';
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'industry-plants';
  mesh.castShadow = mesh.receiveShadow = false;
  mesh.visible = false;
  return {
    mesh,
    U,
    get count() {
      return geo.drawRange.count;
    },
    /** parts: [{ g, x, y, z, yaw, slot }] (slot: number of its first moving part from 1, 0 none), ox, oz: origin. Yields between pieces */
    *fill(parts, ox, oz) {
      let o = 0;
      const lo = [1e9, 1e9, 1e9],
        hi = [-1e9, -1e9, -1e9];
      for (const { g, x, y, z, yaw, slot } of parts) {
        if (o + g.n > CAP) continue;
        const s = sin(yaw),
          c = cos(yaw),
          X = x - ox,
          Z = z - oz;
        for (let i = 0; i < g.n; i++) {
          const a = i * 3,
            b = (o + i) * 3,
            u = g.p[a],
            w = g.p[a + 2],
            d = i * 4,
            e = (o + i) * 4,
            m = g.v[d],
            n = g.v[d + 2];
          spare.p[b] = X + c * u + s * w;
          spare.p[b + 1] = y + g.p[a + 1];
          spare.p[b + 2] = Z - s * u + c * w;
          spare.v[e] = c * m + s * n;
          spare.v[e + 1] = g.v[d + 1];
          spare.v[e + 2] = c * n - s * m;
        }
        spare.c.set(g.c, o * 4);
        spare.k.set(g.k, o * 4);
        if (slot) for (const [a, b, m] of g.runs) for (let i = a; i < b; i++) spare.k[(o + i) * 4 + 2] = slot + m - 1;
        const r = (g.far ??= g.p.reduce((q, _, i) => (i % 3 ? q : max(q, hypot(g.p[i], g.p[i + 2]))), 0));
        lo[0] = min(lo[0], X - r);
        hi[0] = max(hi[0], X + r);
        lo[2] = min(lo[2], Z - r);
        hi[2] = max(hi[2], Z + r);
        lo[1] = min(lo[1], y - 5);
        hi[1] = max(hi[1], y + (g.up ??= g.p.reduce((q, v, i) => (i % 3 === 1 ? max(q, v) : q), 0)));
        o += g.n;
        yield;
      }
      for (const k in spare) {
        const a = at[NAME[k]];
        a.array.set(o === CAP ? spare[k] : spare[k].subarray(0, o * a.itemSize));
        a.clearUpdateRanges();
        a.addUpdateRange(0, o * a.itemSize);
        a.needsUpdate = true;
      }
      geo.setDrawRange(0, o);
      mesh.visible = o > 0;
      mesh.position.set(ox, 0, oz);
      mesh.updateMatrixWorld();
      if (o) {
        geo.boundingSphere.center.set(...lo.map((v, i) => (v + hi[i]) / 2));
        geo.boundingSphere.radius = hypot(...lo.map((v, i) => hi[i] - v)) / 2 + 60;
      }
      return o;
    },
    /** Moving part n (from 1) of a machine that stands at x, z with this heading: m = [dx, dy, dz, turn, px, pz] in its own axes */
    place(n, m, x, z, yaw, ox, oz) {
      const s = sin(yaw),
        c = cos(yaw);
      const V = U.uIndMove.value,
        P = U.uIndPin.value,
        i = (n - 1) * 4,
        k = (n - 1) * 2;
      V[i] = c * m[0] + s * m[2];
      V[i + 1] = m[1];
      V[i + 2] = c * m[2] - s * m[0];
      V[i + 3] = m[3];
      P[k] = x - ox + c * m[4] + s * m[5];
      P[k + 1] = z - oz + c * m[5] - s * m[4];
    },
    dispose() {
      mesh.removeFromParent();
      geo.dispose();
      mat.dispose();
    },
  };
}
export { MOVERS };
