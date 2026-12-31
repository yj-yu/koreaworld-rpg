// The dogs people walk: five breeds with fur, stepping on their own four feet beside the owner. Shapes come from
// scripts/people/dogs.mjs. A dog goes where it likes within the length of the leash, sniffs and sits when the owner stops.
// Which breed how often is an estimate after the usual share of small dogs in Korean homes.
import { uploadTransforms } from '../npc/instance-uploads.js';
import { dataTexture, rowUploads } from './batch.js';

const { sin, cos, PI, min, max, abs, hypot, sqrt, atan2, acos, floor, round } = Math, TURN = 2 * PI, clamp = (x, a, b) => min(b, max(a, x)), mix = (a, b, k) => a + (b - a) * k, smooth = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }, wrap = a => atan2(sin(a), cos(a));
// share: of 100 dogs. fur: strands a metre and how much they curl. coats: main colour, second colour
export const KINDS = {
  maltese: { share: 30, fur: [430, .0], coats: [['#d9cfbd', '#e4dccd']] },
  poodle: { share: 25, fur: [330, 1], coats: [['#9a5f36', '#a9693c'], ['#cfa57a', '#d8b189'], ['#3b2a21', '#443127'], ['#d8cebd', '#e1d8c9'], ['#7f7d7b', '#8b8987']] },
  pomeranian: { share: 17, fur: [480, .0], coats: [['#bf7a43', '#e9cba0'], ['#dcd3c3', '#e5ddcf'], ['#2b2320', '#a8703e']] },
  jindo: { share: 18, fur: [620, .0], coats: [['#c08f56', '#ead9bd'], ['#d6cab5', '#e4dbcb'], ['#2c2622', '#b98c5a']] },
  corgi: { share: 10, fur: [620, .0], coats: [['#b06a35', '#e4dccd'], ['#2c2522', '#e2dacb']] },
};
const COLLARS = ['#a3262a', '#1f3f7a', '#1c1c1e', '#c76b1e', '#2f6b4a', '#b24a7a'], SHELLS = [[5, 18], [12, 11], [28, 5]], ROOM = 24, MOST = ROOM * 6;
export function dogOf(seed) { let n = (seed >>> 3) % 100, kind = 'maltese'; for (const k in KINDS) { if (n < KINDS[k].share) { kind = k; break; } n -= KINDS[k].share; } const c = KINDS[kind].coats, q = Math.imul(seed ^ 0x5bd1e995, 0x2c1b3c6d) >>> 0; return { kind, coat: c[(q >>> 5) % c.length], collar: COLLARS[(q >>> 11) % COLLARS.length], size: .93 + (q >>> 17 & 15) / 100, own: (q >>> 21 & 255) / 255 }; }

export function openDogs(buffer) {
  const view = new DataView(buffer); if (view.getUint32(0) !== 0x4b444f47) throw new Error('dogs: not a dog file'); const len = view.getUint32(4, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 8, len))), at = 8 + len;
  for (const b of Object.values(head.breeds)) { const [p, q, t, u, i] = b.at; Object.assign(b, { position: new Int16Array(buffer, at + p, b.n * 4), normal: new Int8Array(buffer, at + q, b.n * 4), tie: new Uint8Array(buffer, at + t, b.n * 4), coat: new Uint8Array(buffer, at + u, b.n * 4), index: new Uint16Array(buffer, at + i, b.ni) }); }
  return head;
}

// ---- moving. Bones are 3x4 matrices over the modelled pose, in metres, dog at the origin and facing +z
const N = 20, HIPS = 0, CHEST = 1, NECK = 2, HEAD = 3, TAIL = 4, FAN = 5, LEGS = [['FL', 6, CHEST], ['FR', 9, CHEST], ['HL', 12, HIPS], ['HR', 15, HIPS]], EAR = 18;
export function createGait(breed) {
  const J = breed.J, out = new Float32Array(N * 12), names = ['hips', 'chest', 'neck', 'head', 'tail1', 'tail2'], H = breed.H, own = Float32Array.from([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]), tmp = new Float32Array(12);
  const times = (o, A, a, B, b) => { for (let r = 0; r < 3; r++) { const x = A[a + r * 4], y = A[a + r * 4 + 1], z = A[a + r * 4 + 2]; for (let c = 0; c < 4; c++) tmp[r * 4 + c] = x * B[b + c] + y * B[b + 4 + c] + z * B[b + 8 + c] + (c === 3 ? A[a + r * 4 + 3] : 0); } out.set(tmp, o); };
  // turned about its own joint: x nose down, y to the left, z rolls
  const L = new Float32Array(12), joint = (i, p, parent, x = 0, y = 0, z = 0, dx = 0, dy = 0, dz = 0) => {
    const a = cos(x), b = sin(x), c = cos(y), d = sin(y), e = cos(z), f = sin(z), m = [c * e, -c * f, d, a * f + b * e * d, a * e - b * f * d, -b * c, b * f - a * e * d, b * e + a * f * d, a * c];
    for (let r = 0; r < 3; r++) { for (let k = 0; k < 3; k++) L[r * 4 + k] = m[r * 3 + k]; L[r * 4 + 3] = p[r] + [dx, dy, dz][r] - (m[r * 3] * p[0] + m[r * 3 + 1] * p[1] + m[r * 3 + 2] * p[2]); } times(i * 12, parent < 0 ? own : out, max(0, parent) * 12, L, 0);
  };
  const point = (i, p) => [0, 1, 2].map(r => { const o = i * 12 + r * 4; return out[o] * p[0] + out[o + 1] * p[1] + out[o + 2] * p[2] + out[o + 3]; });
  // a leg bone hanging in the plane of the walk: its joint goes to `to`, turned by a about x
  const hang = (i, p, to, a) => { const c = cos(a), s = sin(a), o = i * 12; out.set([1, 0, 0, to[0] - p[0], 0, c, -s, to[1] - (p[1] * c - p[2] * s), 0, s, c, to[2] - (p[1] * s + p[2] * c)], o); };
  const legs = LEGS.map(([n, i, on], k) => { const u = J['u' + n], l = J['l' + n], p = J['p' + n], g = [p[0], 0, (k < 2 ? breed.L / 2 : -breed.L / 2 - H * .085) + H * .01]; return { i, on, u, l, p, g, front: k < 2, a: hypot(l[1] - u[1], l[2] - u[2]), b: hypot(p[1] - l[1], p[2] - l[2]), ra: atan2(l[2] - u[2], l[1] - u[1]), rb: atan2(p[2] - l[2], p[1] - l[1]), at: [k === 0 ? .25 : k === 1 ? .75 : k === 2 ? 0 : .5, k === 0 ? .5 : k === 1 ? 1 : k === 2 ? 0 : .5] }; });
  const high = J.hips[1];
  return {
    out, point,
    // metres one whole round of steps takes at this speed
    stride: v => clamp(2.1 * high * (max(v, .05) ** 2 / (9.81 * high)) ** .3, high * .55, high * 5),
    trot: v => smooth((v * v / (9.81 * high) - .3) / .35),
    // phase: of the steps. go: 0 standing, 1 walking. sit, sniff 0 to 1. look: [left, up]. wag -1 to 1. turn: bend to the left
    pose({ phase = 0, v = 0, go = 0, sit = 0, sniff = 0, look = [0, 0], wag = 0, turn = 0, breath = 0 }) {
      const trot = this.trot(v), D = mix(.66, .5, trot), S = this.stride(v) * D * go, w = phase * TURN, bob = H * (.018 * trot + .006) * go * cos(w * 2 + 1.1), drop = J.hips[1] * .60 * sit, reach = J.chest[2] - J.hips[2], pitch = -Math.asin(clamp(drop / (reach + H * .16), 0, .85)), nod = go * (1 - trot) * .06 * sin(w * 2);
      // the trunk turns about the front legs when the dog sits down
      const c = J.chest, a = cos(pitch), b = sin(pitch), py = J.hips[1] - c[1], pz = J.hips[2] - c[2]; joint(HIPS, J.hips, -1, pitch, -turn * .25, go * .05 * sin(w) * (1 - trot * .5), 0, py * a - pz * b - py + bob - sit * H * .04, py * b + pz * a - pz + sit * H * .05);
      joint(CHEST, J.chest, HIPS, breath * .012, turn * .5, -go * .05 * sin(w)); joint(NECK, J.neck, CHEST, sniff * 1.25 - pitch * .55 + nod - look[1] * .4, turn * .5 + look[0] * .4); joint(HEAD, J.head, NECK, sniff * -.25 - pitch * .40 - nod * .6 - look[1] * .6, turn * .4 + look[0] * .6, look[0] * .12);
      joint(TAIL, J.tail1, HIPS, -sit * .5 * -1 * .4, wag * .35, wag * .12); joint(FAN, J.tail2, TAIL, 0, wag * .45, wag * .25); const flop = go * .10 * sin(w * 2 + 2); joint(EAR, J.earL, HEAD, flop * .5, 0, flop); joint(EAR + 1, J.earR, HEAD, flop * .5, 0, -flop);
      for (const l of legs) {
        const f = (phase + mix(l.at[0], l.at[1], trot)) % 1, A = point(l.on, l.u); let z = 0, y = 0, fold = 0;
        if (f < D) { z = S * (.5 - f / D); fold = go * .45 * smooth((f / D - .7) / .3); } else { const s = (f - D) / (1 - D); z = S * (smooth(s) - .5); y = H * mix(.10, .15, trot) * sin(PI * s) * go * (l.front ? 1 : .8); fold = go * (l.front ? 1.15 : .75) * sin(PI * min(1, s * 1.15 + .12)) + go * .3 * (1 - s) ** 2; }
        const g = [l.g[0] + (A[0] - l.u[0]) * .3, y, l.g[2] + z]; if (sit) { if (l.front) { g[2] += sit * H * .03; } else { g[2] += sit * H * .30; g[0] *= 1 + .25 * sit; fold = mix(fold, -1.02, sit); y += sit * H * .02; g[1] = y; } }
        // where the last bone begins, then the two above it
        const vy = l.p[1] - 0, vz = l.p[2] - l.g[2], c1 = cos(fold), s1 = sin(fold), W = [g[0], g[1] + vy * c1 - vz * s1, g[2] + vy * s1 + vz * c1], miss = clamp(hypot(W[1] - A[1], W[2] - A[2]) - (l.a + l.b) * .995, 0, H * .13), ay = atan2(W[2] - A[2], W[1] - A[1]); A[1] += cos(ay) * miss; A[2] += sin(ay) * miss;          // the shoulder blade glides along with a long step
        const dy = W[1] - A[1], dz = W[2] - A[2], d = clamp(hypot(dy, dz), abs(l.a - l.b) + .002, (l.a + l.b) * .999), to = atan2(dz, dy), k = acos(clamp((l.a * l.a + d * d - l.b * l.b) / (2 * l.a * d), -1, 1)) * (l.front ? 1 : -1), a1 = to + k, K = [mix(A[0], g[0], .5), A[1] + cos(a1) * l.a, A[2] + sin(a1) * l.a], a2 = atan2(W[2] - K[2], W[1] - K[1]);
        hang(l.i, l.u, A, a1 - l.ra); hang(l.i + 1, l.l, K, a2 - l.rb); const E = [W[0], K[1] + cos(a2) * l.b, K[2] + sin(a2) * l.b]; hang(l.i + 2, l.p, E, fold);
      }
      return out;
    },
  };
}

// ---- going along. One dog and its owner
export function createWalker(gait, seed) {
  const s = { x: 0, z: 0, yaw: 0, v: 0, phase: seed * 7 % 1, go: 0, sit: 0, sniff: 0, wag: 0, turn: 0, still: 0, t: seed * 40, there: false, ox: 0, oz: 0, ov: 0, look: [0, 0] };
  return Object.assign(s, {
    step(dt, a, reach) {
      const sy = sin(a.yaw), cy = cos(a.yaw), size = a._size || 1; s.t += dt;
      // it pulls ahead, falls back and drifts sideways a little, always on the side of the hand with the leash
      const side = (.56 + .12 * sin(s.t * .31 + seed * 9)) * size, ahead = (.42 + .30 * sin(s.t * .23 + seed * 5) + .1 * sin(s.t * .71)) * size + reach, tx = a.x + cy * side + sy * ahead, tz = a.z - sy * side + cy * ahead;
      if (!s.there || hypot(tx - s.x, tz - s.z) > 2.6) { s.x = tx; s.z = tz; s.yaw = a.yaw; s.v = a.gaitMode > 0 ? a.gaitSpeed || 1 : 0; s.go = s.v > .1 ? 1 : 0; s.there = true; s.ox = a.x; s.oz = a.z; }
      if (dt > 0) {
        const ov = min(4, hypot(a.x - s.ox, a.z - s.oz) / dt); s.ov += (ov - s.ov) * min(1, dt * 6); s.ox = a.x; s.oz = a.z; const walking = a.gaitMode > 0 && s.ov > .15; s.still = walking ? 0 : s.still + dt;
        const dx = tx - s.x, dz = tz - s.z, far = hypot(dx, dz), want = walking ? a.yaw + clamp(wrap(atan2(dx, dz) - a.yaw), -.6, .6) * min(1, far * 2.2) : s.still < 1.2 && far > .3 ? atan2(dx, dz) : s.yaw, along = dx * sin(s.yaw) + dz * cos(s.yaw), goal = walking ? clamp(s.ov + along * 1.6, .15, s.ov * 1.6 + .5) : s.still < 1.2 && far > .3 ? min(.8, far) : 0;
        s.v += clamp(goal - s.v, -4 * dt, 3 * dt); const bend = clamp(wrap(want - s.yaw), -.9, .9), rate = clamp(bend * 3.2, -2.6, 2.6) * min(1, s.v * 2); s.yaw = wrap(s.yaw + rate * dt); s.turn += (clamp(rate * .28, -.5, .5) - s.turn) * min(1, dt * 7);
        s.x += sin(s.yaw) * s.v * dt; s.z += cos(s.yaw) * s.v * dt; if (walking) { const k = min(1, dt * .9); s.x += (tx - s.x) * k; s.z += (tz - s.z) * k; }
        s.go += clamp((s.v > .08 ? 1 : 0) - s.go, -4 * dt, 5 * dt); s.phase = (s.phase + s.v * dt / gait.stride(s.v)) % 1; const rest = s.still > 4 + seed * 5, nose = !rest && (s.still > 1.4 && sin(s.t * .8 + seed * 20) > -.2 || walking && s.ov < 1.3 && sin(s.t * .37 + seed * 30) > .93);
        s.sit += clamp((rest ? 1 : 0) - s.sit, -1.8 * dt, 1.3 * dt); s.sniff += clamp((nose ? 1 : 0) - s.sniff, -2.5 * dt, 1.8 * dt);
        const up = rest && sin(s.t * .5 + seed * 11) > .1; s.look[0] += ((rest ? clamp(wrap(atan2(a.x - s.x, a.z - s.z) - s.yaw), -.9, .9) * (up ? 1 : .15) : .22 * sin(s.t * .9)) - s.look[0]) * min(1, dt * 3); s.look[1] += ((up ? .35 : 0) - s.look[1]) * min(1, dt * 3); s.wag = sin(s.t * (up || walking ? 13 : 5)) * (up ? 1 : walking ? .55 : .2);
      }
      return s;
    },
    pose: () => gait.pose({ phase: s.phase, v: s.v, go: smooth(s.go), sit: smooth(s.sit), sniff: smooth(s.sniff), look: s.look, wag: s.wag, turn: s.turn, breath: sin(s.t * 9) }),
  });
}

// ---- drawing. Fur is the same skin drawn again and again, each time a little further out and with fewer hairs left
const HEADER = `
attribute vec4 tie; attribute vec4 coat; uniform highp sampler2D uJoints; uniform vec3 uFur; varying vec4 vFur; varying vec3 vRest; varying vec4 vKind;
mat4 dogJoint(float b, float row) { ivec2 o = ivec2(int(b + .5) * 3, int(row + .5)); return transpose(mat4(texelFetch(uJoints, o, 0), texelFetch(uJoints, o + ivec2(1, 0), 0), texelFetch(uJoints, o + ivec2(2, 0), 0), vec4(0., 0., 0., 1.))); }`;
const JOINT = 'float dogRow = instanceColor.r, dogH = instanceColor.g; mat4 dogM = dogJoint(tie.x, dogRow) * (tie.z / 255.) + dogJoint(tie.y, dogRow) * (1. - tie.z / 255.);';
// h: 0 on the skin, 1 at the tips. Hair hangs and lies towards the tail.
const MOVE = `float dogLen = coat.x / 255. * .08; vec3 dogLie = normalize(objectNormal + vec3(0., -.35, -.45) * dogH); transformed = (dogM * vec4(position * uFur.z, 1.)).xyz + dogLie * dogLen * dogH; if (dogH > 0. && dogLen < .0004) transformed = vec3(0.);`;
export const FUR = `
float dogHash(vec3 p) { p = fract(p * vec3(.1031, .1030, .0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
float dogSoft(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(dogHash(i), dogHash(i + vec3(1., 0., 0.)), f.x), mix(dogHash(i + vec3(0., 1., 0.)), dogHash(i + vec3(1., 1., 0.)), f.x), f.y), mix(mix(dogHash(i + vec3(0., 0., 1.)), dogHash(i + vec3(1., 0., 1.)), f.x), mix(dogHash(i + vec3(0., 1., 1.)), dogHash(i + vec3(1.)), f.x), f.y), f.z); }`;
const COLOUR = `
  float dogK = vKind.x; vec3 dogTint = diffuseColor.rgb;
  if (dogK > 2.5) dogTint = uCollar[int(vFur.w + .5)]; else if (dogK > 1.5) dogTint = vec3(.012, .007, .004); else if (dogK > .5) dogTint = vec3(.010, .009, .009);
  else {
    int row = int(vFur.w + .5); float h = vFur.x; vec3 p = vRest; float curl = uFur.y; p += curl * .0035 * sin(vec3(p.y, p.z, p.x) * 420. + h * 4.5);
    float clump = dogSoft(p * mix(95., 150., curl)), lock = mix(.62, 1., clump) * mix(1., .72 + .5 * dogSoft(p * 30.), .6), seen = smoothstep(.9, .35, length(fwidth(vRest)) * uFur.x);
    vec3 q = p * uFur.x, c = floor(q); float r1 = dogHash(c), r2 = dogHash(c + 17.3), r3 = dogHash(c + 41.7); float d = length(fract(q) - vec3(.3) - .4 * vec3(r1, r2, r3));
    if (h > 0.) { if (h > lock) discard; float keep = h / lock; if (seen > .02 ? d * mix(.6, 1., seen) > .78 * (1. - keep * .82) : r2 * .9 < keep - .25) discard; }
    dogTint = mix(uCoat[row * 2], uCoat[row * 2 + 1], vKind.y) * mix(1., .80 + .40 * r1, seen * .8) * (.84 + .28 * clump) * mix(.42, 1.06, smoothstep(0., .85, h)); if (vKind.z < .5) dogTint *= 1. / .8;
  }
  diffuseColor.rgb = dogTint;`;

export function createDogs({ THREE, group, camera, url, renderer }) {
  const rows = new Float32Array(N * 12 * ROOM), joints = dataTexture(THREE, rows, N * 3, ROOM), coats = Array.from({ length: ROOM * 2 }, () => new THREE.Color()), collars = Array.from({ length: ROOM }, () => new THREE.Color()), kinds = {}, all = new Map(), free = Array.from({ length: ROOM }, (_, i) => ROOM - 1 - i), m = new THREE.Matrix4(), turn = new THREE.Quaternion(), lean = new THREE.Quaternion(), right = new THREE.Vector3(1, 0, 0), up = new THREE.Vector3(0, 1, 0), at = new THREE.Vector3(), size = new THREE.Vector3(), eye = new THREE.Vector3(), tone = new THREE.Color(); let file = null, asked = false, gone = false, drawn = 0;
  // A dog keeps its joint row until it leaves. Fur shells, unlike poses,
  // are packed from the start of each breed's draw every frame.
  const poses = renderer?.isWebGLRenderer && rowUploads(joints);
  const load = () => { if (asked) return; asked = true; fetch(url).then(r => { if (!r.ok) throw new Error(`${url} ${r.status}`); return r.arrayBuffer(); }).then(b => { file = openDogs(b); }).catch(e => console.warn('[people] dogs', e)); };
  function kindOf(name) {
    if (kinds[name]) return kinds[name]; const b = file.breeds[name], k = KINDS[name], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(b.position, 4, true)); g.setAttribute('normal', new THREE.BufferAttribute(b.normal, 4, true)); g.setAttribute('tie', new THREE.BufferAttribute(b.tie, 4)); g.setAttribute('coat', new THREE.BufferAttribute(b.coat, 4)); g.setIndex(new THREE.BufferAttribute(b.index, 1));
    const uniforms = { uJoints: { value: joints }, uFur: { value: new THREE.Vector3(k.fur[0], k.fur[1], b.size) }, uCoat: { value: coats }, uCollar: { value: collars } }, mat = new THREE.MeshStandardMaterial({ roughness: .78, metalness: 0 }); mat.name = 'dog'; mat.customProgramCacheKey = () => 'people-dog';
    const vertex = (sh, lit) => { Object.assign(sh.uniforms, uniforms); sh.vertexShader = HEADER + '\n' + sh.vertexShader.replace('#include <color_vertex>', '').replace('#include <begin_vertex>', `${lit ? '' : JOINT}\nvec3 transformed = vec3(0.); ${lit ? '' : 'vec3 objectNormal = mat3(dogM) * normal; dogH = .55;'}\n${MOVE}\nvFur = vec4(dogH, dogLen, 0., dogRow); vRest = position * uFur.z; vKind = vec4(tie.w, coat.y / 255., instanceColor.b, 0.);`); if (lit) sh.vertexShader = sh.vertexShader.replace('#include <beginnormal_vertex>', `${JOINT}\nvec3 objectNormal = mat3(dogM) * normal;`); };
    mat.onBeforeCompile = sh => { vertex(sh, true); sh.fragmentShader = `uniform vec3 uFur; uniform vec3 uCoat[${ROOM * 2}]; uniform vec3 uCollar[${ROOM}]; varying vec4 vFur; varying vec3 vRest; varying vec4 vKind;\n${FUR}\n` + sh.fragmentShader.replace('#include <color_fragment>', COLOUR).replace('#include <roughnessmap_fragment>', 'float roughnessFactor = vKind.x > .5 ? (vKind.x > 2.5 ? .6 : vKind.x > 1.5 ? .06 : .32) : roughness;'); };
    // its shadow: the outline halfway up the coat, once
    const dark = new THREE.MeshBasicMaterial(); dark.name = 'dog-shadow'; dark.customProgramCacheKey = () => 'people-dog-shadow'; dark.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace(/#if defined \( USE_ENVMAP \) \|\| defined \( USE_SKINNING \)[\s\S]*?#endif/, ''); vertex(sh, false); sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nif (instanceColor.g > .001) gl_Position = vec4(2., 2., 2., 1.);'); sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', ''); };
    const mesh = new THREE.InstancedMesh(g, mat, MOST); mesh.setColorAt(0, tone); mesh.instanceColor.setUsage(THREE.DynamicDrawUsage); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.name = 'dog-' + name; mesh.customDepthMaterial = dark; mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.count = 0; mesh.visible = false; for (const o of group.children) mesh.layers.mask |= o.layers.mask; group.add(mesh);
    return kinds[name] = { mesh, dark, breed: b };
  }
  // The dog stands on its own ground: down on the road while its owner is still on the kerb, and along the slope of a hill.
  function floor(d, s, a, half, ground, dt) {
    const own = a._gy ?? a.y; if (!ground) { d.tilt = 0; return d.y = own; }
    if (d.y == null || hypot(s.x - d.x, s.z - d.z) > .06) {
      const sx = sin(s.yaw) * half, sz = cos(s.yaw) * half, near = y => abs(y - own) < .6 ? y : own, f = near(ground(s.x + sx, s.z + sz, own)), b = near(ground(s.x - sx, s.z - sz, own));
      d.x = s.x; d.z = s.z; d.low = (f + b) / 2; d.slope = -atan2(f - b, half * 2); if (d.y == null) { d.y = d.low; d.tilt = d.slope; }
    }
    const k = min(1, dt * 12); d.y += (d.low - d.y) * k; d.tilt += (d.slope - d.tilt) * k; return d.y;
  }
  return {
    get ready() { return !!file; }, get count() { return drawn; }, get meshes() { return Object.values(kinds).map(k => k.mesh).filter(x => x.visible); },
    begin() { for (const k in kinds) kinds[k].mesh.count = 0; for (const d of all.values()) d.seen = false; drawn = 0; camera.getWorldPosition(eye); },
    // The dog of citizen `a`; true when it is drawn here. Afterwards a._dog is where the leash ends.
    walk(id, a, seed, dt, ground) {
      if (!file) { load(); return false; } let d = all.get(id);
      if (!d) { if (!free.length) return false; const look = dogOf(seed), kind = kindOf(look.kind), row = free.pop(), gait = createGait(kind.breed); d = { look, kind, row, gait, on: createWalker(gait, look.own) }; coats[row * 2].set(look.coat[0]); coats[row * 2 + 1].set(look.coat[1]); collars[row].set(look.collar); all.set(id, d); }
      d.seen = true; const s = d.on.step(min(dt, .1), a, d.kind.breed.L * .3), k = d.look.size, y = floor(d, s, a, d.kind.breed.L * k * .5, ground, min(dt, .1)), far = hypot(s.x - eye.x, y - eye.y, s.z - eye.z), mesh = d.kind.mesh; rows.set(d.on.pose(), d.row * N * 12);
      if (poses) poses.mark(d.row); else joints.needsUpdate = true;
      const c = d.gait.point(NECK, d.kind.breed.J.collar), sy = sin(s.yaw), cy = cos(s.yaw); a._dog = a._dog || {}; a._dog.collar = d.look.collar; a._dog.x = s.x + (cy * c[0] + sy * c[2]) * k; a._dog.z = s.z + (cy * c[2] - sy * c[0]) * k; a._dog.y = y + c[1] * k;
      m.compose(at.set(s.x, y, s.z).sub(group.position), turn.setFromAxisAngle(up, s.yaw).multiply(lean.setFromAxisAngle(right, d.tilt)), size.setScalar(k)); const n = min(SHELLS.find(q => far < q[0])?.[1] || 1, MOST - mesh.count);
      for (let i = 0; i < n; i++) { const q = mesh.count++; mesh.setMatrixAt(q, m); mesh.setColorAt(q, tone.setRGB(d.row, n > 1 ? i / (n - 1) : 0, n > 1 ? 1 : 0)); } drawn++; return true;
    },
    end() { for (const [id, d] of all) if (!d.seen) { all.delete(id); free.push(d.row); } for (const k in kinds) { const q = kinds[k].mesh; q.visible = q.count > 0; if (q.count) uploadTransforms(q, q.count); } },
    dispose() { if (gone) return; gone = true; for (const { mesh, dark } of Object.values(kinds)) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); dark.dispose(); mesh.dispose(); } joints.dispose(); all.clear(); },
  };
}
