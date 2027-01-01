// The material of all that moves on the grounds. A corner knows the number of its part; the place of the part is worked out here from the time and the table (table.js) with
// the sums of plan.js. The text of MOVE uses plain numbers and calls only, so that the test can turn it into JavaScript and compare the two.
import { PER_PART, WIDE } from './table.js';

export const MOVE = `
float gmPx; float gmPy; float gmPz; float gmNx; float gmNy; float gmNz;
float gmMod(float a, float n) { return a - n * floor(a / n); }
float gmPick(float i, float n, float loop) { return loop > .5 ? gmMod(i + n, n) : clamp(i, 0., n - 1.); }
float gmBow(float o, float v, float w, float e, float t) {
  return v + .5 * t * (w - o + t * (2. * o - 5. * v + 4. * w - e + t * (3. * (v - w) + e - o)));
}
void gmMove(float row, float now) {
  vec4 spot = gmKey(row * ${PER_PART}.); vec4 time = gmKey(row * ${PER_PART}. + 1.); vec4 find = gmKey(row * ${PER_PART}. + 2.); vec4 way = gmKey(row * ${PER_PART}. + 3.);
  float once = step(1.5, way.y); float loop = way.y - 2. * once; float n = find.w;
  float f = fract(now / time.x + time.y); float from = now - f * time.x;
  if (once > .5) { f = clamp((now - time.z) / time.x, 0., 1.); }
  else if (from < time.z || from > time.w) { f = 0.; }
  float u = f * (loop > .5 ? n : n - 1.);
  if (find.x >= 0.) {
    float k = min(find.y - 1., floor(f * find.y)); float t = f * find.y - k; vec4 c = gmKey(find.x + k);
    u = c.x + t * (c.y + t * (c.z + t * c.w));
  }
  u += way.x; if (loop > .5) { u = gmMod(u, n); } else { u = clamp(u, 0., n - 1.); }
  float i = min(floor(u), loop > .5 ? n - 1. : max(0., n - 2.)); float t = u - i;
  float j0 = find.z + 2. * gmPick(i - 1., n, loop); float j1 = find.z + 2. * gmPick(i, n, loop); float j2 = find.z + 2. * gmPick(i + 1., n, loop); float j3 = find.z + 2. * gmPick(i + 2., n, loop);
  vec4 a = gmKey(j0); vec4 b = gmKey(j1); vec4 c = gmKey(j2); vec4 d = gmKey(j3); vec4 q = gmKey(j1 + 1.); vec4 r = gmKey(j2 + 1.);
  float side = q.x * r.x + q.y * r.y + q.z * r.z + q.w * r.w < 0. ? -1. : 1.;
  float qx = q.x + (side * r.x - q.x) * t; float qy = q.y + (side * r.y - q.y) * t; float qz = q.z + (side * r.z - q.z) * t; float qw = q.w + (side * r.w - q.w) * t;
  float l = 1. / sqrt(qx * qx + qy * qy + qz * qz + qw * qw); qx *= l; qy *= l; qz *= l; qw *= l;
  gmPy *= b.w + (c.w - b.w) * t;
  float e = 2. * (qy * gmPz - qz * gmPy); float g = 2. * (qz * gmPx - qx * gmPz); float h = 2. * (qx * gmPy - qy * gmPx);
  float x = gmPx + qw * e + qy * h - qz * g + gmBow(a.x, b.x, c.x, d.x, t);
  float y = gmPy + qw * g + qz * e - qx * h + gmBow(a.y, b.y, c.y, d.y, t);
  float z = gmPz + qw * h + qx * g - qy * e + gmBow(a.z, b.z, c.z, d.z, t);
  e = 2. * (qy * gmNz - qz * gmNy); g = 2. * (qz * gmNx - qx * gmNz); h = 2. * (qx * gmNy - qy * gmNx);
  float nx = gmNx + qw * e + qy * h - qz * g; float ny = gmNy + qw * g + qz * e - qx * h; float nz = gmNz + qw * h + qx * g - qy * e;
  float s = sin(spot.w); float o = cos(spot.w);
  gmPx = spot.x + o * x + s * z; gmPy = spot.y + y; gmPz = spot.z + o * z - s * x;
  gmNx = o * nx + s * nz; gmNy = ny; gmNz = o * nz - s * nx;
  if (b.w < 0. || c.w < 0.) { gmPx = 0.; gmPy = -9999.; gmPz = 0.; }
}
`;

const HEAD = `
uniform highp sampler2D uGmTable; uniform float uGmNow;
attribute vec2 aGmPart; // number of the part, glow
varying float vGmGlow;
vec4 gmKey(float i) { int k = int(i + .5); return texelFetch(uGmTable, ivec2(k % ${WIDE}, k / ${WIDE}), 0); }
${MOVE}
`;

export function motionUniforms(table) {
  return { uGmTable: { value: table }, uGmNow: { value: 0 }, uGmGlow: { value: 0 } };
}

export function motionMaterial(THREE, uniforms) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + HEAD)
      .replace('#include <beginnormal_vertex>', 'gmPx = position.x; gmPy = position.y; gmPz = position.z; gmNx = normal.x; gmNy = normal.y; gmNz = normal.z;\ngmMove(aGmPart.x, uGmNow);\nvGmGlow = aGmPart.y;\nvec3 objectNormal = vec3(gmNx, gmNy, gmNz);')
      .replace('#include <begin_vertex>', 'vec3 transformed = vec3(gmPx, gmPy, gmPz);');
    s.fragmentShader = 'uniform float uGmGlow; varying float vGmGlow;\n' + s.fragmentShader
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * (vGmGlow * uGmGlow * 2.2);');
  };
  m.customProgramCacheKey = () => 'grounds-motion-1';
  return m;
}

