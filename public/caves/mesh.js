// The one material of a cave and the mesh of a stretch of it. Lamp light was worked out for every corner (lamps.js); here come the grain of the rock, the wet shine,
// moving water, and the lamp that the visitor carries: strong where a cave is left dark, else only what the eye makes of the darkness.
const VERT = `
attribute vec4 aLight;
varying vec3 vPos, vN, vCol, vLit, vView;
varying float vKind;
void main() {
  vPos = position; vN = normal; vCol = color.rgb;
  vLit = aLight.rgb * aLight.rgb * 4.;
  vKind = floor(aLight.a * 255. / 32. + .5);
  vec4 q = modelViewMatrix * vec4(position, 1.);
  vView = q.xyz;
  gl_Position = projectionMatrix * q;
}`;
const FRAG = `
uniform float uTime, uHead;
uniform vec3 uEye;
varying vec3 vPos, vN, vCol, vLit, vView;
varying float vKind;
float cell(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
float grain(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(mix(cell(i), cell(i + vec3(1, 0, 0)), f.x), mix(cell(i + vec3(0, 1, 0)), cell(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(cell(i + vec3(0, 0, 1)), cell(i + vec3(1, 0, 1)), f.x), mix(cell(i + vec3(0, 1, 1)), cell(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
void main() {
  vec3 col = vCol, n = normalize(vN);
  float far = length(vView), fine = 1. - smoothstep(6., 22., far), shine = 0.;
  if (vKind < 1.5) {
    float g = grain(vPos * 2.3) * .5 + (grain(vPos * vec3(9., 14., 9.)) * .3 + grain(vPos * 34.) * .2) * fine + .25 * (1. - fine);
    float bed = grain(vec3(vPos.x * .35, vPos.y * 3.4 + grain(vPos * .7) * 2.2, vPos.z * .35)), pit = grain(vPos * 4.6 + 9.);
    col *= (.45 + 1.05 * g) * (.72 + .4 * bed) * (.84 + .16 * smoothstep(.1, .5, pit));
    shine = vKind > .5 ? .35 * smoothstep(.5, .8, g) : 0.;
  } else if (vKind < 2.5) {
    col *= .8 + .4 * grain(vPos * 18.) * fine;
  } else if (vKind < 3.5) {
    float w = grain(vec3(vPos.xz * 1.6 + uTime * .35, uTime * .5)) - grain(vec3(vPos.zx * 2.1 - uTime * .3, uTime * .4 + 7.));
    col += .10 * smoothstep(.12, .5, w) + .02 * w; shine = 1.4 * smoothstep(.1, .45, abs(w));
  } else if (vKind < 4.5) {
    float w = grain(vec3(vPos.x * 7., vPos.y * 1.6 + uTime * 5., vPos.z * 7.));
    col *= .35 + .9 * w;
  }
  vec3 to = uEye - vPos;
  float d = length(to), face = max(0., dot(n, to / d)), head = uHead * (.25 + .75 * face) / (1. + d * d * .035);
  vec3 lit = vKind > 4.5 ? vLit : vLit + vec3(1., .93, .8) * head;
  col = col * lit + shine * lit * pow(face, 3.) * .22;
  col = mix(vec3(.004, .005, .007), col, exp(-far * .014) * (1. - smoothstep(70., 112., far)));
  gl_FragColor = vec4(col, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function caveMaterial(THREE) {
  const m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, vertexColors: true, side: THREE.DoubleSide, uniforms: { uTime: { value: 0 }, uHead: { value: .1 }, uEye: { value: new THREE.Vector3() } } });
  m.name = 'cave';
  return m;
}
/** o: done() of the builder */
export function caveMesh(THREE, o, material) {
  const geo = new THREE.BufferGeometry(), A = THREE.BufferAttribute;
  geo.setAttribute('position', new A(o.p, 3));
  geo.setAttribute('normal', new A(o.n, 4, true));
  geo.setAttribute('color', new A(o.c, 4, true));
  geo.setAttribute('aLight', new A(o.l, 4, true));
  geo.setIndex(new A(o.i, 1));
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = 'cave-piece';
  return mesh;
}
