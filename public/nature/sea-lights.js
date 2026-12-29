// The great lighthouses of the islands and capes at night, each with its own rhythm: Dokdo one flash every 10 s, Dodong every 14 s, Hongdo three in a group.
//   A lens turns, so the light is a narrow beam that sweeps round; whoever stands in its way sees the flash. The beat follows the clock, the same for every player.
//   One instanced mesh for all of them, one additive draw call, 6 triangles a beam, only at night and within SEEN of a light. No light source of the renderer, no shadow, no texture.
//   Rhythm and range in sea miles: Korea Institute of Aids to Navigation (katon.or.kr/page/37), regional offices of the Ministry of Oceans (pohang, mokpo, yeosu, busan, masan.mof.go.kr).
//   The two offices disagree on Hongdo (3 in 10 s and in 20 s): the one that runs the light, Mokpo, is followed.
//   Towers are the landmark models; the old towers of Palmido and Dangsado are dark in reality too. More towers and the red and green lamps of a harbour mouth
//   come from public/lighthouses/stations.js: a lamp has no lens that turns, it shines all round and goes on for LAMP seconds in every period.
//   ESTIMATED: how clearly the beam itself shows in the air, its width, gaps of a group, height of the lamp under the top of the model.
import { PIERS, STATIONS } from '../lighthouses/stations.js';

const { hypot, PI, max, min } = Math;
export const LAMP = .7, SEEN = 21000, REACH = 2600, MOST = 24;
/** [landmark, latitude, longitude, height of the tower m, period s, flashes, range in sea miles, height of its ground m (landmarkDemY of world-static.json)] */
export const LIGHTS = [
  ['ulleung-dokdo-lighthouse', 37.239345, 131.869811, 15, 10, 1, 25, 24], ['ulleung-dodong-lighthouse', 37.48695, 130.91936, 15.9, 14, 1, 26, 95], ['ulleung-taeha-lighthouse', 37.518608, 130.7971594, 20, 25, 1, 18, 144],
  ['seogwipo-marado-lighthouse', 33.1165949, 126.269474, 32, 10, 1, 26, 32], ['jeju-sarabong-lighthouse', 33.52132, 126.5458, 28.5, 15, 1, 25, 56], ['jeju-chujado-lighthouse', 33.955266, 126.296661, 21.5, 20, 1, 26, 122],
  ['sinan-hongdo-lighthouse', 34.71144, 125.20379, 10.5, 10, 3, 24, 74], ['sinan-gageodo-lighthouse', 34.094707, 125.099205, 7.8, 15, 1, 27, 72], ['mokpo-mokpogu-lighthouse', 34.76222, 126.29737, 41, 5, 1, 20, 4],
  ['yeosu-baekyado-lighthouse', 34.609083, 127.654306, 24.7, 20, 1, 20, 37], ['yeosu-sorido-lighthouse', 34.4114444, 127.8007222, 9.2, 12, 1, 26, 69], ['yeosu-odongdo-lighthouse', 34.7442796, 127.7676447, 27, 10, 1, 25, 35],
  ['tongyeong-somaemuldo-lighthouse', 34.61983, 128.548104, 17.3, 13, 1, 26, 36], ['busan-yeongdo-lighthouse', 35.052246, 129.092068, 37, 18, 3, 24, 28], ['ulsan-ganjeolgot-lighthouse', 35.359037, 129.360391, 16, 15, 1, 26, 22],
  ['ulsan-ulgi-lighthouse', 35.492782, 129.442955, 23.81, 10, 1, 26, 33], ['pohang-homigot-lighthouse', 36.077334, 129.569173, 26.4, 12, 1, 25, 7], ['uljin-jukbyeon-lighthouse', 37.058209, 129.42945, 17.1, 20, 1, 20, 29],
  ['donghae-mukho-lighthouse', 37.554508, 129.118589, 24.2, 10, 1, 26, 66], ['gangneung-jumunjin-lighthouse', 37.897525, 128.833896, 14.35, 10, 1, 20, 27], ['taean-ongdo-lighthouse', 36.64767, 126.0088, 19.65, 15, 1, 20, 45],
  ['ongjin-socheongdo-lighthouse', 37.76006, 124.72946, 18, 40, 4, 25, 24],
];
/** The beams of one light: how far each stands behind the first, in turns, and seconds of one turn. A group of flashes is 1.8 s apart */
export function beams([, , , , period, flashes]) { return Array.from({ length: flashes }, (_, i) => ({ behind: i * 1.8 / period, turn: period })); }
/** Rows as in LIGHTS with the colour and kind of the light as ninth: 0 white beam, 1 red beam, 2 red lamp, 3 green lamp. A light of two colours has a row for each */
export const MORE = [...STATIONS, ...PIERS].flatMap(s => {
  const row = kind => [s.id, s.lat, s.lon, s.high, s.period, s.flashes, s.range || 0, s.ground, kind];
  return s.lamp ? [row(s.lamp === 'red' ? 2 : 3)] : s.red ? [row(0), [...row(1), .5]] : [row(0)];
});
/** Direction of a beam at a time in seconds: radians, clockwise from north */
export const heading = (t, turn, behind) => ((t / turn - behind) % 1 + 1) % 1 * 2 * PI;

// aSea: x along the beam 0..1, y across -1..1, z 0 beam, 1 the glare round the lamp
const VERT = `attribute vec3 aSea; attribute vec4 aLit; uniform float uSeaT; varying vec3 vSea; varying float vHit; varying float vWide; varying float vLamp;
void main() {
  vec3 lamp = (instanceMatrix * vec4(0., 0., 0., 1.)).xyz, eye = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz, to = eye - lamp; float away = length(to); to /= max(away, 1.);
  float a = fract(uSeaT / aLit.x - aLit.y) * 6.2831853; vec3 dir = vec3(sin(a), -.004, -cos(a)); vec3 p; vSea = aSea; vWide = 1.;
  vec2 flat_ = normalize(to.xz + vec2(1e-5)); float face = dot(normalize(dir.xz), flat_); vHit = exp(-pow(acos(clamp(face, -1., 1.)) / .085, 2.));
  vLamp = aLit.z; if (vLamp > 1.5) vHit = step(fract(uSeaT / aLit.x - aLit.y) * aLit.x, ${LAMP}) * .55;
  if (aSea.z < .5 && vLamp > 1.5) p = lamp;
  else if (aSea.z < .5) { float along = aSea.x * ${REACH}.; vec3 q = lamp + dir * along, side = normalize(cross(dir, eye - q)); vWide = .9 + along * .03; p = q + side * aSea.y * vWide; vSea.y *= vWide; } // the width goes along, so that the shade across stays true where the strip widens
  else { vec3 r = normalize(cross(vec3(0., 1., 0.), to)), u = cross(to, r); float s = (2.2 + away * .011) * (.6 + 2.4 * vHit); p = lamp + to * min(3., away * .3) + (r * aSea.x + u * aSea.y) * s; }
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}`;
const FRAG = `uniform float uSeaOn; uniform float uSeaMist; varying vec3 vSea; varying float vHit; varying float vWide; varying float vLamp;
void main() {
  float a; if (vSea.z < .5) { float y = vSea.y / vWide, e = 1. - y * y, l = 1. - vSea.x; a = e * e * e * l * l * l * (.17 + .30 * uSeaMist) * smoothstep(0., .012, vSea.x) * (1. + 1.5 * vHit); }
  else { float d = length(vSea.xy); a = pow(max(0., 1. - d), 2.6) * (.30 + 1.6 * vHit) + smoothstep(.16, .05, d) * (.35 + vHit); if (vLamp > 1.5) a *= step(.01, vHit); }
  vec3 hue = vLamp < .5 ? vec3(1., .95, .82) : vLamp < 2.5 ? vec3(1., .13, .07) : vec3(.1, 1., .42);
  gl_FragColor = vec4(hue * a * uSeaOn, 1.);
}`;

export function createSeaLights(env, scene) {
  const { THREE } = env, U = { uSeaT: { value: 0 }, uSeaOn: { value: 0 }, uSeaMist: { value: 0 } }; let mesh = null, rows = null, visible = [], wait = 0; const stats = { lights: 0, beams: 0 };
  function build() {
    const P = [], I = []; for (const x of [0, 1]) for (const y of [-1, 0, 1]) P.push(x, y, 0); I.push(0, 1, 3, 3, 1, 4, 1, 2, 4, 4, 2, 5); for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P.push(x, y, 1); I.push(6, 7, 8, 6, 8, 9);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aSea', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I);
    const a = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4); a.usage = THREE.DynamicDrawUsage; g.setAttribute('aLit', a);
    const m = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false, toneMapped: false });
    mesh = new THREE.InstancedMesh(g, m, MOST); mesh.name = 'sea-lights'; mesh.frustumCulled = false; mesh.castShadow = mesh.receiveShadow = false; mesh.renderOrder = 6; mesh.count = 0;
    mesh.onBeforeRender = () => { U.uSeaT.value = Date.now() / 1000 % 86400; };
  }
  return {
    stats, get mesh() { return mesh; },
    tick(px, pz, glow) {
      rows ||= [...LIGHTS, ...MORE].map(l => { const [x, z] = env.xz(l[1], l[2]); return { l, x, z }; });
      const on = max(0, min(1, ((glow || 0) - .15) / .5)), L = on > 0 ? rows.filter(r => hypot(r.x - px, r.z - pz) < SEEN) : []; stats.lights = L.length;
      if (!L.length) { mesh?.removeFromParent(); stats.beams = 0; wait = 0; return; }
      const W = globalThis.__game?.weather; U.uSeaOn.value = on; U.uSeaMist.value = { fog: 1, rain: .7, storm: .8, snow: .7 }[W?.mode] || 0;
      if (wait-- > 0 && mesh?.parent && L.length === visible.length && L.every((r, i) => r === visible[i])) return;
      visible = L;
      wait = 6;
      if (!mesh) build();
      const M = mesh.instanceMatrix.array, lit = mesh.geometry.attributes.aLit; let n = 0; mesh.position.set(Math.round(px), 0, Math.round(pz)); // near the player, so that places far from Seoul stay exact
      for (const { l, x, z } of L) for (const b of beams(l)) { if (n >= MOST) break; const o = n * 16, y = env.H(x, z); M.fill(0, o, o + 16); M[o] = M[o + 5] = M[o + 10] = M[o + 15] = 1; M[o + 12] = x - mesh.position.x; M[o + 13] = max(l[7], Number.isFinite(y) ? y : 0) + l[3] - 1.6; M[o + 14] = z - mesh.position.z; lit.array.set([b.turn, b.behind + (l[9] || 0), l[8] || 0, 0], n++ * 4); }
      mesh.count = stats.beams = n; mesh.instanceMatrix.needsUpdate = lit.needsUpdate = true; mesh.updateMatrixWorld(); if (!mesh.parent) scene.add(mesh);
    },
    dispose() { if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); mesh.dispose(); } },
  };
}
