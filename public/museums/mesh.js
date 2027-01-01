// The one mesh of the halls and its material. Lamp light is worked out once for every corner (fit.js); here come grain, the shine of metal and glaze under a row of
// spotlights, and the finer glass. Two materials, no texture and no shadow map.
const { hypot, max, min } = Math;
export const KIND = { plain: 0, wood: 1, stone: 2, clay: 3, cloth: 4, gold: 5, gilt: 6, bronze: 7, iron: 8, jade: 9, glow: 10, tile: 11 };
const lin = v => (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);

/** Collects triangles; the light of a corner is that of the lamps of its hall */
export function createSink() {
  const P = [], N = [], C = [], H = [];
  let kind = 0, hall = 0, glow = 0;
  return {
    get triangles() { return P.length / 9; },
    as(k) { kind = KIND[k] ?? 0; },
    in(i, bright = 0) { hall = i; glow = bright; },
    tri(a, b, c, col, n) {
      P.push(...a, ...b, ...c);
      for (let i = 0; i < 3; i++) { const q = Array.isArray(col[0]) ? col[i] : col; N.push(n[i][0], n[i][1], n[i][2]); C.push(q[0], q[1], q[2]); H.push(hall, kind, glow); }
    },
    /** lamps: { hall, x, y, z, power, colour, aim: [x, y, z], edge }; base: light everywhere in a hall. -> arrays, in small steps */
    * done(lamps, base) {
      const n = P.length / 3, o = { p: new Float32Array(P), n: new Int8Array(n * 4), c: new Uint8Array(n * 4), l: new Uint8Array(n * 4) }, by = [], q = [0, 0, 0];
      for (const l of lamps) (by[l.hall] ||= []).push(l);
      for (let i = 0; i < n; i++) {
        if (i % 6000 === 5999) yield;
        const j = i * 3, h = H[j], [x, y, z] = [P[j], P[j + 1], P[j + 2]], [nx, ny, nz] = [N[j], N[j + 1], N[j + 2]], b = base[h], up = .75 + .25 * ny;
        q[0] = b[0] * up + H[j + 2]; q[1] = b[1] * up + H[j + 2]; q[2] = b[2] * up + H[j + 2];
        for (const l of by[h] || []) {
          const dx = l.x - x, dy = l.y - y, dz = l.z - z, d = hypot(dx, dy, dz) || .01, face = (dx * nx + dy * ny + dz * nz) / d;
          const cone = l.aim ? max(0, min(1, (-(dx * l.aim[0] + dy * l.aim[1] + dz * l.aim[2]) / d - l.edge) / (1 - l.edge) * 2.2)) : 1;
          if (!cone) continue;
          const k = l.power * cone * (face > 0 ? .12 + .88 * face : .12 * (1 + face)) / (.35 + d * d);
          for (let e = 0; e < 3; e++) q[e] += l.colour[e] * k;
        }
        for (let e = 0; e < 3; e++) { o.n[i * 4 + e] = N[j + e] * 127; o.c[i * 4 + e] = 255 * lin(min(1, max(0, C[j + e]))); o.l[i * 4 + e] = 255 * Math.sqrt(min(1, q[e] / 4)); }
        o.c[i * 4 + 3] = 255; o.l[i * 4 + 3] = H[j + 1] * 16;
      }
      return o;
    },
  };
}

const VERT = `
attribute vec4 aLight;
varying vec3 vPos, vN, vCol, vLit;
varying float vKind;
void main() {
  vPos = position; vN = normal; vCol = color.rgb;
  vLit = aLight.rgb * aLight.rgb * 4.;
  vKind = floor(aLight.a * 255. / 16. + .5);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
}`;
const FRAG = finish => `
uniform vec3 uEye;
varying vec3 vPos, vN, vCol, vLit;
varying float vKind;
float cell(vec3 p) { p = fract(p * .1031); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
float grain(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(cell(i), cell(i + vec3(1, 0, 0)), f.x), mix(cell(i + vec3(0, 1, 0)), cell(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(cell(i + vec3(0, 0, 1)), cell(i + vec3(1, 0, 1)), f.x), mix(cell(i + vec3(0, 1, 1)), cell(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
// what polished things mirror in a dark hall: a dim floor, a paler ceiling, two rows of small lamps
float room(vec3 r, float rough) {
  float up = r.y * .5 + .5, a = atan(r.z, r.x) * 1.2732, lamps = smoothstep(.55 + rough * .4, 0., abs(fract(a) - .5) * 1.6) * smoothstep(.45 - rough * .3, .62, r.y) * smoothstep(1.02, .7, r.y);
  return .16 + .5 * up * up + lamps * mix(3.2, .9, rough) + smoothstep(.9, 1., r.y) * 1.4;
}
void main() {
  vec3 to = uEye - vPos, v = normalize(to), n = normalize(vN);
  if (dot(n, v) < 0.) n = -n;
  float far = length(to), near = 1. - smoothstep(2., 7., far), power = (vLit.r + vLit.g + vLit.b) / 3., edge = pow(1. - max(0., dot(n, v)), 4.);
  vec3 col = vCol * vLit, r = reflect(-v, n);
  if (vKind < .5) col *= .97 + .06 * grain(vPos * 40.) * near;
  else if (vKind < 1.5) { // planks or a beam
    float line = abs(n.y) > .7 ? smoothstep(.49, .497, abs(fract(vPos.x * 6.) - .5)) * .4 : 0., g = grain(vec3(vPos.x * 60., vPos.y * 60., vPos.z * 3.));
    col *= (.8 + .3 * g + .16 * cell(vec3(floor(vPos.x * 6.), 1., floor(vPos.z * .5 + floor(vPos.x * 6.) * .37)))) * (1. - line);
    col += vLit * (.018 + .12 * edge) * room(r, .7);
  } else if (vKind < 2.5) col *= .74 + .26 * grain(vPos * 90.) + .26 * grain(vPos * 14.);
  else if (vKind < 3.5) { col *= .84 + .2 * grain(vPos * 70.) + .12 * grain(vPos * 9.); col += vLit * .02 * room(r, .8); }
  else if (vKind < 4.5) col *= .9 + .16 * cell(floor(vPos * 900.)) * near;
  else if (vKind < 9.5) {
    float rough = vKind < 5.5 ? .12 : vKind < 6.5 ? .3 : vKind < 7.5 ? .55 : vKind < 8.5 ? .85 : .2, metal = vKind < 6.5 ? 1. : vKind < 7.5 ? .6 : vKind < 8.5 ? .35 : 0.;
    float wear = grain(vPos * 160.) * .5 + grain(vPos * 38.) * .5;
    if (metal > 0.) { vec3 b = normalize(n + (vec3(grain(vPos * 210.), grain(vPos * 210. + 7.), grain(vPos * 210. + 13.)) - .5) * rough * .5 + (vec3(grain(vPos * 46.), grain(vPos * 46. + 5.), grain(vPos * 46. + 11.)) - .5) * .5); r = reflect(-v, b); }
    vec3 tint = mix(vec3(.05), vCol, metal);
    col = col * mix(1., .34, metal) * (.8 + .4 * wear) + tint * (1. + edge * 1.5) * room(r, rough) * (.12 + power) * mix(.9, .75 + .4 * wear, rough) * mix(vec3(1.), vLit / max(power, .001), .6);
  } else if (vKind < 10.5) col = vCol * 1.6;
  else { // polished stone slabs
    vec2 q = vPos.xz / 1.2, j = abs(fract(q) - .5);
    col *= (.9 + .12 * cell(vec3(floor(q), 3.)) + .1 * grain(vPos * 160.) * near) * (1. - .3 * smoothstep(.494, .498, max(j.x, j.y)));
    col += vLit * (.02 + .2 * edge) * room(r, .35);
  }
  ${finish}
  gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
const PANE = `
uniform vec3 uEye;
varying vec3 vPos, vN, vCol, vLit;
varying float vKind;
void main() {
  vec3 v = normalize(uEye - vPos), n = normalize(vN), r = reflect(-v, n);
  float edge = pow(1. - abs(dot(n, v)), 3.), lamp = smoothstep(.6, .75, r.y) * smoothstep(.95, .8, r.y) * smoothstep(.36, .0, abs(fract(atan(r.z, r.x) * 1.6) - .5) * 1.6);
  gl_FragColor = vec4(vec3(.8, .92, .9) * (.25 + lamp), .035 + .3 * edge + .16 * lamp);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function hallMaterials(THREE, finish = '') {
  const uniforms = { uEye: { value: new THREE.Vector3() } }, S = THREE.ShaderMaterial, solid = new S({ vertexShader: VERT, fragmentShader: FRAG(finish), vertexColors: true, side: THREE.DoubleSide, uniforms });
  const glass = new S({ vertexShader: VERT, fragmentShader: PANE, vertexColors: true, side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms });
  solid.name = 'museum'; glass.name = 'museum-glass';
  return { solid, glass, eye: uniforms.uEye.value, dispose() { solid.dispose(); glass.dispose(); } };
}
/** o: what done() returned */
export function hallMesh(THREE, o, material, name) {
  const geo = new THREE.BufferGeometry(), A = THREE.BufferAttribute;
  geo.setAttribute('position', new A(o.p, 3)); geo.setAttribute('normal', new A(o.n, 4, true)); geo.setAttribute('color', new A(o.c, 4, true)); geo.setAttribute('aLight', new A(o.l, 4, true));
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = name;
  return mesh;
}
