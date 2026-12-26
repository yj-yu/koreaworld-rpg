// Lights in the dark sky and over the water, moved by the graphics card: one draw of points for each sight.
//   morph: every light flies from one place to another as uK goes from 0 to 1 (drones);  rain: sparks that fall and drift from a burning rope
//   or cliff (a spark whose last seed is over 1 waits for uFall, 1 is nine seconds after the throw);  burst: shells that climb, open and fade (fireworks). Colours are linear, size is metres at the light itself.
const VERT = `
attribute vec3 aTo; attribute vec3 aCol; attribute vec3 aCol2; attribute vec4 aSeed;
uniform float uT, uK, uPx, uSize, uOn, uFall; varying vec3 vCol; varying float vA;
void main() {
  vec3 p = position; float a = 1.; vec3 c = aCol; float size = uSize;
#if MODE == 0
  float k = clamp(uK * 1.35 - aSeed.x * .35, 0., 1.); k = k * k * (3. - 2. * k);
  p = mix(position, aTo, k); p += sin(k * 3.14159) * vec3(aSeed.y - .5, aSeed.z - .5, aSeed.w - .5) * 9.;
  p.y += .12 * sin(uT * 1.3 + aSeed.w * 40.); c = mix(aCol, aCol2, k); a = max(c.r, max(c.g, c.b)) > .001 ? 1. : 0.;
#elif MODE == 1
  float life = aTo.x, on = step(aSeed.w, uK), f = fract(uT / life + aSeed.x), s = f * life;
  if (aSeed.w > 1.) { s = uFall * 9. - aSeed.x * 3.2; f = clamp(s / life, 0., 1.); on = step(0., s) * step(s, life) * step(0., uFall); s = max(0., s); }
  float v = aTo.y, drop = v * s + (s - (1. - exp(-1.6 * s)) / 1.6) * aTo.z;
  p.y -= drop; p.xz += vec2(sin(uT * 1.7 + aSeed.y * 30.), cos(uT * 1.3 + aSeed.z * 30.)) * .35 * s * .4 + vec2(aSeed.y - .5, aSeed.z - .5) * s * .9 + vec2(.45, .1) * s;
  a = on * (1. - f) * (.55 + .45 * sin(uT * 22. + aSeed.x * 90.)); c = mix(aCol2, aCol, 1. - f);
#else
  float s = uT - aSeed.x, up = aSeed.y;
  if (s < 0. || s > up + 3.) { gl_Position = vec4(0., 0., 2., 1.); return; }
  float r = max(0., s - up), climb = min(1., s / up); vec3 d = aTo * (1. - exp(-2.1 * r)) / 2.1;
  p.y = mix(uK, position.y, climb * (2. - climb)); p += d; p.y -= 1.5 * r * r;
  a = r > 0. ? pow(max(0., 1. - r / 3.), 1.4) * (r > 1.6 ? .5 + .5 * sin(uT * 30. + aSeed.z * 60.) : 1.) : (aSeed.w > .96 ? .7 : 0.); size *= r > 0. ? 1. : .8;
#endif
  vec4 mv = viewMatrix * modelMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(size * uPx / max(.1, -mv.z), 1.6, 40.); vCol = c; vA = a * uOn;
}`;
const FRAG = `
varying vec3 vCol; varying float vA;
void main() { float d = length(gl_PointCoord - .5) * 2.; float a = (exp(-d * d * 5.) + .35 * smoothstep(1., .0, d)) * vA; if (a < .004) discard; gl_FragColor = vec4(vCol * a, 1.);
#include <colorspace_fragment>
}`;
export const MODES = { morph: 0, rain: 1, burst: 2 };

/** n lights, mode as above. at: origin in the world */
export function createGlow(THREE, n, mode, [x, y, z], { size = .5, reach = 200, name = 'visit-glow' } = {}) {
  const g = new THREE.BufferGeometry(), A = k => new THREE.BufferAttribute(new Float32Array(n * k), k), from = A(3), to = A(3), col = A(3), col2 = A(3), seed = A(4);
  for (const [k, a] of [['position', from], ['aTo', to], ['aCol', col], ['aCol2', col2], ['aSeed', seed]]) g.setAttribute(k, a);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), reach);
  const U = { uT: { value: 0 }, uK: { value: 0 }, uPx: { value: 600 }, uSize: { value: size }, uOn: { value: 1 }, uFall: { value: -1 } };
  const mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, defines: { MODE: MODES[mode] }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  const points = new THREE.Points(g, mat); points.name = name; points.position.set(x, y, z); points.raycast = () => {}; points.renderOrder = 3; points.visible = false;
  const view = { w: 0, copy(v) { view.w = v.w; } };
  // the size of a metre in pixels depends on the picture that is being drawn
  points.onBeforeRender = (r, s, camera) => { r.getCurrentViewport(view); U.uPx.value = view.w * camera.projectionMatrix.elements[5] / 2; };
  return { points, U, n, from: from.array, to: to.array, col: col.array, col2: col2.array, seed: seed.array, touch(...names) { for (const k of names.length ? names : ['position', 'aTo', 'aCol', 'aCol2', 'aSeed']) g.attributes[k].needsUpdate = true; } };
}

const lin = v => (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
export const rgb = (hex, k = 1) => [hex >> 16 & 255, hex >> 8 & 255, hex & 255].map(v => lin(v / 255) * k);
/** Fills a burst field with shells: [[x, y, z of the opening, second of the start, seconds of the climb, speed, colour, colour], ...] shared evenly among the lights */
export function shells(F, list) {
  const per = Math.floor(F.n / list.length); F.seed.fill(1e9);
  list.forEach(([x, y, z, at, up, speed, c0, c1], j) => {
    const a = rgb(c0, 1.6), b = rgb(c1, 1.6);
    for (let i = 0; i < per; i++) {
      const o = j * per + i, u = 1 - 2 * (i + .5) / per, r = Math.sqrt(1 - u * u), f = i * 2.39996, v = speed * (i % 7 ? 1 : .55);
      F.from.set([x, y, z], o * 3); F.to.set([r * Math.cos(f) * v, u * v, r * Math.sin(f) * v], o * 3); F.col.set(i % 7 ? a : b, o * 3); F.seed.set([at, up, (i * .618) % 1, i / per], o * 4);
    }
  });
  F.touch();
}
