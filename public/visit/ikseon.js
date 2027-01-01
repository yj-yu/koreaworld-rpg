// Ikseon-dong (익선동): lanes a good arm's length wide between tiled houses of the 1920s, now cafes, small restaurants and arcades,
// and the alley of charcoal grills towards Jongno 3-ga station.
//   Dressing: glass fronts in timber frames, plaster over granite blocks, hanging wooden signs, pots, bulbs from eave to eave, stone paving.
//   One mesh, 1 draw. It looks for the walls that are really there (the colliders), so it fits plain houses and hanok models alike.
//   To do: grill your own galmaegisal and turn it in time, rice cake and omija tea in a courtyard under glass bars, a claw machine.
//   Estimates: which front stands where, the words on the signs (no real shop is meant), the spots of the grill tables, the courtyard and
//   the arcade corner, prices and opening hours (ikseon-core.js). Plants are those that stay green or keep berries in December.
import { defer } from './pause.js';
import * as C from './ikseon-core.js';

const { sin, cos, atan2, hypot, min, max, PI, abs, round, floor } = Math, clamp = (v, a, b) => min(b, max(a, v)), ease = k => k * k * (3 - 2 * k);
const hash = (a, b = 0) => { let h = Math.imul(a * 97 | 0, 374761393) ^ Math.imul(b * 89 | 0, 668265263); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const HIDE = 230, AT = [1050, -768], MODEL = 'palace-hanok-bukchon-5';
// the grill alley runs from A along U; R points to its southern side
const A = [1110.6, -744.8], U = [.8133, -.5818], R = [.5818, .8133], spot = (s, o) => [A[0] + U[0] * s + R[0] * o, A[1] + U[1] * s + R[1] * o];
const TABLES = [5, 8.6, 12.2].map(s => spot(s, 3.7)), TOP = .72;
const YARD = { x0: 1075.8, x1: 1080, z0: -733, z1: -725 }, TEA = [1077.7, -729], TEATOP = .62;
const ARCADE = { x: 1046.7, z: [-795.4, -794.3, -793.1, -792.2] };

// ---- picture 1024 x 512. The upper half shines at night, the lower half does not.
const CELL = { f0: [0, 0, 256, 256], f1: [256, 0, 256, 256], f2: [512, 0, 256, 256], white: [774, 6, 8, 8], play: [768, 32, 128, 48], claw: [896, 32, 128, 48], pork: [768, 84, 128, 48], coal: [896, 84, 128, 48], toys: [768, 136, 128, 120], game: [896, 136, 128, 120],
  pave: [0, 256, 256, 256], f3: [256, 256, 256, 256], door: [512, 256, 128, 256], linen: [526, 280, 26, 60], menu: [640, 384, 96, 128], cloth: [736, 384, 128, 128], deck: [864, 384, 160, 128] };
const WORDS = ['찻집', '다과', '맥주', '만화', '사진', '꽃집']; WORDS.forEach((_, i) => { CELL['s' + i] = [640 + i % 3 * 128, 256 + (i / 3 | 0) * 64, 128, 64]; });
const uv = k => { const [x, y, w, h] = CELL[k]; return [(x + 1) / 1024, 1 - (y + h - 1) / 512, (x + w - 1) / 1024, 1 - (y + 1) / 512]; };
function paint(THREE) {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const g = cv.getContext('2d');
  const box = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); }, into = (k, f) => { const [x, y, w, h] = CELL[k]; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); f(w, h); g.restore(); };
  const word = (s, x, y, w, h, c, font = '700 60px "Nanum Myeongjo", serif') => { g.save(); g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; const m = g.measureText(s).width || 60; g.translate(x + w / 2, y + h / 2); g.scale(min(w / m, h / 58), h / 58); g.fillText(s, 0, 3); g.restore(); };
  const noise = (n, w, h, cols, s = 3) => { for (let i = 0; i < n; i++) { g.globalAlpha = .10 + .15 * hash(i, 5); box(cols[i % cols.length], hash(i, 1) * w, hash(i, 2) * h, 1 + hash(i, 3) * s, 1 + hash(i, 4) * s); } g.globalAlpha = 1; };
  const room = (x, y, w, h, a, b) => { const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, a); q.addColorStop(1, b); g.fillStyle = q; g.fillRect(x, y, w, h); };
  const lamp = (x, y, r) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,236,190,1)'); q.addColorStop(.25, 'rgba(255,205,125,.75)'); q.addColorStop(1, 'rgba(255,180,90,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); };
  // three glass doors in a dark timber frame: shelves, a table and lamps behind them
  into('f0', (w, h) => {
    box('#3b2618', 0, 0, w, h); room(12, 12, w - 24, h - 44, '#8a5a30', '#5a3820');
    for (let i = 0; i < 2; i++) { box('#3c2414', 16, 92 + i * 34, 86, 4); for (let k = 0; k < 9; k++) box(['#d8c8a8', '#7a8a6a', '#a85a3a', '#e8e0d0'][k * 7 % 4], 20 + k * 9, 92 + i * 34 - 10 - k * 5 % 9, 6, 10 + k * 5 % 9); }
    box('#2c1a10', 120, 156, 110, 6); box('#2c1a10', 134, 162, 6, 50); box('#2c1a10', 208, 162, 6, 50); box('#c9b28a', 150, 146, 14, 10); box('#c9b28a', 186, 146, 14, 10); for (const x of [52, 128, 204]) { box('#1c120c', x, 12, 1, 36); lamp(x, 56, 40); }
    for (const x of [0, 85, 170, 247]) box('#3b2618', x - (x ? 4 : 0), 0, 12, h); for (let i = 1; i < 12; i++) box('#4a3020', i * 21, 10, 3, 34); box('#4a3020', 0, 42, w, 8); box('#4a3020', 0, 192, w, 6); box('#332013', 8, 198, w - 16, 26); box('#8f8a80', 0, h - 30, w, 30); box('#6e6a62', 0, h - 30, w, 3); });
  // paper doors with the fine lattice
  into('f1', (w, h) => {
    box('#5b3d27', 0, 0, w, h); for (let d = 0; d < 4; d++) { const x = 8 + d * 61; room(x, 14, 55, h - 78, '#e9d2a2', '#d8b57c'); g.fillStyle = '#5b3d27'; for (let i = 1; i < 5; i++) g.fillRect(x + i * 11, 14, 2, h - 78); for (let i = 1; i < 14; i++) if (i < 4 || i > 9 || i === 6 || i === 7) g.fillRect(x, 14 + i * 13, 55, 2); box('#6b4a30', x, h - 64, 55, 32); box('#573a25', x + 6, h - 58, 43, 20); }
    lamp(70, 60, 60); lamp(186, 60, 60); box('#8f8a80', 0, h - 30, w, 30); box('#6e6a62', 0, h - 30, w, 3); });
  // one wide pane over a counter, the kitchen behind
  into('f2', (w, h) => {
    box('#26332e', 0, 0, w, h); room(14, 20, 150, 150, '#a56d3a', '#6b4022'); room(178, 20, 64, 196, '#8a5a30', '#4c2f1a'); box('#e8e2d2', 24, 66, 60, 34); for (let i = 0; i < 4; i++) box('#7a6a50', 29, 72 + i * 7, 48 - i * 6, 2); box('#3a2416', 14, 138, 150, 6);
    for (let i = 0; i < 6; i++) { box('#f0e6d2', 24 + i * 23, 128, 15, 4); box(['#d68a8a', '#cfa860', '#8fa86a'][i % 3], 26 + i * 23, 117, 11, 11); } for (const x of [40, 100, 150]) lamp(x, 40, 32); lamp(210, 50, 34); box('#c9a35c', 184, 120, 4, 24); box('#1c2622', 14, 174, 150, 42); g.strokeStyle = '#3c4d46'; g.lineWidth = 3; g.strokeRect(18, 178, 142, 34); g.strokeRect(14, 20, 150, 150); g.strokeRect(178, 20, 64, 196); box('#8f8a80', 0, h - 30, w, 30); });
  box('#fff', 768, 0, 24, 24);
  for (const [k, s, a, b] of [['play', '오락실', '#173a8f', '#ffe14a'], ['claw', '인형뽑기', '#d63f7d', '#fff'], ['pork', '갈매기살', '#b3221c', '#fff3c8'], ['coal', '숯불구이', '#f3e6c6', '#8a1a12']]) into(k, (w, h) => { box(a, 0, 0, w, h); word(s, 8, 7, w - 16, h - 14, b, '900 60px sans-serif'); });
  into('toys', (w, h) => { room(0, 0, w, h, '#ffd2e4', '#c86a98'); for (let i = 0; i < 12; i++) { g.fillStyle = ['#fff', '#ffe28a', '#9fd8ff'][i % 3]; g.beginPath(); g.arc(hash(i, 7) * w, hash(i, 8) * h, 4 + 5 * hash(i, 9), 0, 7); g.fill(); } });
  into('game', (w, h) => { box('#101426', 0, 0, w, h); for (let i = 0; i < 40; i++) box(['#59d0ff', '#ff6a5a', '#ffe14a', '#7af07a'][i % 4], 8 * floor(hash(i, 11) * 14) + 8, 8 * floor(hash(i, 12) * 11) + 24, 8, 8); word('SCORE 1994', 14, 6, 100, 14, '#fff', '700 50px monospace'); box('#59d0ff', 52, 108, 24, 6); });
  // ---- what does not shine
  into('pave', (w, h) => { box('#4c534c', 0, 0, w, h); for (let r = 0; r < 16; r++) for (let c = -1; c < 8; c++) { const v = 92 + 30 * hash(r * 3, c + 9) | 0, pale = hash(r, c + 40) < .10 ? 34 : 0; box(`rgb(${v + pale},${v + 9 + pale},${v + 1 + pale})`, c * 32 + (r & 1) * 16 + 1, r * 16 + 1, 30, 14); } noise(900, w, h, ['#33362f', '#a9aca0']); });
  // painted boards in blue green with two windows, and a panelled door in white that takes any colour
  into('f3', (w, h) => { box('#57b3aa', 0, 0, w, h); for (let i = 0; i < 9; i++) box('#4a9d95', i * 32, 0, 2, h); for (const x of [18, 150]) { box('#2f6f69', x - 5, 40, 98, 118); room(x, 45, 88, 108, '#f0c67c', '#c98a45'); g.fillStyle = '#2f6f69'; g.fillRect(x + 42, 45, 4, 108); g.fillRect(x, 82, 88, 3); for (let k = 0; k < 4; k++) box(['#7a4a2a', '#4f6a48', '#8a5a34', '#e8dcc6'][k], x + 6 + k * 21, 134 - k * 7 % 11, 14, 19 + k * 7 % 11); box('#3f8d86', x - 5, 166, 98, 48); box('#69c4ba', x, 171, 88, 38); } box('#2f6f69', 0, 0, w, 12); box('#8f8a80', 0, h - 30, w, 30); box('#5f5b54', 0, h - 30, w, 3); });
  into('door', (w, h) => { box('#d8d5cc', 0, 0, w, h); box('#8d8a83', 6, 8, w - 12, h - 26); for (const x of [10, 66]) { box('#efece4', x, 12, 52, h - 34); for (const [y, q] of [[20, 70], [98, 56], [162, 56]]) { box('#a9a69e', x + 7, y, 38, q); box('#e2dfd6', x + 10, y + 3, 33, q - 5); } } box('#c9a35c', 58, 128, 4, 22); box('#c9a35c', 67, 128, 4, 22); box('#8f8a80', 0, h - 18, w, 18); });
  WORDS.forEach((s, i) => into('s' + i, (w, h) => { box(['#f4f1ea', '#2f241c', '#ecdcb8', '#c9527e', '#6b4526', '#f4f1ea'][i], 0, 0, w, h); g.strokeStyle = '#1c120a'; g.lineWidth = 4; g.strokeRect(0, 0, w, h); word(s, 18, 11, w - 36, h - 22, ['#1d1a18', '#f3e4c2', '#4a2a16', '#fff', '#f6ead0', '#1f3a68'][i]); }));
  into('menu', (w, h) => { box('#5a3b24', 0, 0, w, h); box('#22302a', 6, 6, w - 12, h - 12); word('오늘의 차', 14, 12, w - 28, 20, '#f2ead2'); for (let i = 0; i < 6; i++) { box('#cfd6c8', 14, 44 + i * 12, 30 + i * 7 % 13, 3); box('#e8c86a', 66, 44 + i * 12, 16, 3); } });
  into('cloth', (w, h) => { box('#26415c', 0, 0, w, h); for (let i = 1; i < 4; i++) box('#17293c', i * 32 - 1, 24, 2, h); word('茶', 34, 26, 60, 66, '#efe6d0'); });
  into('deck', (w, h) => { for (let i = 0; i < 8; i++) { const v = 96 + 26 * hash(i, 31) | 0; box(`rgb(${v + 22},${v},${v - 24})`, 0, i * 16, w, 15); } box('#33231a', 0, 0, 1, h); noise(160, w, h, ['#3a2618', '#c09a70'], 6); });
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export function create(K) {
  const { THREE } = K, V3 = THREE.Vector3, uGlow = { value: 0 }, P = () => K.G().st.pos, solids = [], stat = { ms: 0, triangles: 0, wait: 0 };
  let mesh = null, job = null, dead = false, clock = 0, wait = 0, lamps = null, arcadeX = ARCADE.x;
  const cue = (n, g, at, o) => globalThis.__koopSfx?.cue?.(n, g, at?.[0], at?.[1], o);
  const top = (x, z) => K.ground(x, z);
  // lamps of the lanes: pictures of the upper half shine, everything else gets a little of their warm light
  function shine(m, inst) {
    const f = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { if (!inst) f.call(m, s, r); s.uniforms.uGlow = uGlow; s.fragmentShader = 'uniform float uGlow;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>' + (inst ? '' : '\nif(vMapUv.y>.5&&vMapUv.x<.75)diffuseColor.rgb*=mix(vec3(.60,.72,.86),vec3(1.),min(uGlow,1.));')).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.84,.62)*uGlow*' + (inst ? '.32;' : '(vMapUv.x<0.?.2:vMapUv.y>.5?(vMapUv.x<.75&&vMapUv.y<.56?.25:1.55):vMapUv.x<.25?.85:vMapUv.x>.625&&vMapUv.y>.25?.95:.2+1.3*step(.33,diffuseColor.r-diffuseColor.b));')); };
    m.customProgramCacheKey = () => 'visit-ikseon' + (inst ? '-i' : ''); return m;
  }

  // ---------------------------------------------------------------- the dressing, in slices
  function* dress() {
    const G = K.G(), coll = G.streamer.collider, B = K.shapes(), own = G.landmarks?.entries?.find?.(e => e.id === MODEL);
    if (own) {
      let ready = false;
      const loading = G.landmarks.ensureNear?.({ x: AT[0], z: AT[1] });
      const finish = defer(K.signal, 12000, () => { ready = true; });
      Promise.resolve(loading).then(finish, finish);
      while (!ready) yield 1;
    }
    // Walls whose real signs are recorded (data/street-signs/ikseon) get no made up words: wait for the list, at most 12 s
    const real = (x, z, nx, nz) => globalThis.__realWall?.(x, z, nx, nz);
    { let late = false; const stop = defer(K.signal, 12000, () => { late = true; }); while (!late && globalThis.__realWall && !real(1018.66, -786.2, -1, .04)) yield 1; stop?.(); }
    const Pl = (w, h) => new THREE.PlaneGeometry(w, h), pic = (k, x, y, z, w, h, o) => B.add(Pl(w, h), o?.tint ?? 0xffffff, x, y + h / 2, z, { ...o, uv: uv(k) }), S = (hex, x, y, z, w, h, d) => B.box(hex, x, y, z, w, h, d, { uv: uv('white') });
    // a free face: four corners, counterclockwise as it is seen
    const face = (p, k) => { const g = new THREE.BufferGeometry(), i = [0, 1, 2, 0, 2, 3], T = [[0, 0], [1, 0], [1, 1], [0, 1]]; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(i.flatMap(j => p[j])), 3)); g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(i.flatMap(j => T[j])), 2)); g.computeVertexNormals(); B.at(0, 0, 0).add(g, 0xffffff, 0, 0, 0, { uv: uv(k) }); };
    const wallAt = (x, z, dx, dz, far) => { const q = { x, z }; for (let d = .3; d < far; d += .2) { q.x = x + dx * d; q.z = z + dz * d; if (coll.hits(q, .02)) { for (let e = d - .18; e <= d; e += .03) { q.x = x + dx * e; q.z = z + dz * e; if (coll.hits(q, .01)) return e; } return d; } } return 0; };
    // a garden wall is too low for a shop front: how high the highest box over this point is, Infinity for a plain building
    const inside = (x, z, P) => { let c = false; for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) if ((P[i + 1] > z) !== (P[j + 1] > z) && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; };
    const tall = (x, z) => { let t = -Infinity; for (const b of coll.extra || []) if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && b.top > t && b.pts?.length && !Array.isArray(b.pts[0]) && inside(x, z, b.pts)) t = b.top; return t > -Infinity ? t - top(x, z) : Infinity; };
    const solid = (x, z, w, d, yaw, h) => { const c = cos(yaw), s = sin(yaw), y = top(x, z), pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [x + c * a * w / 2 + s * b * d / 2, z - s * a * w / 2 + c * b * d / 2]), X = pts.map(p => p[0]), Z = pts.map(p => p[1]); solids.push({ pts: new Float32Array(pts.flat()), x0: min(...X), x1: max(...X), z0: min(...Z), z1: max(...Z), top: y + h }); };
    const pot = (x, z, k, y = 0) => { // local to the frame
      const s = .85 + .8 * hash(k, 41) ** 2, kind = floor(hash(k, 42) * 4); B.add(new THREE.CylinderGeometry(.15 * s, .10 * s, .26 * s, 6, 1, true), [0x8e4f33, 0x5b5a57, 0xb8b0a2, 0x3b4144][floor(hash(k, 43) * 4)], x, y + .13 * s, z);
      if (kind < 2) B.add(new THREE.CylinderGeometry(0, .17 * s, .62 * s, 6, 1, true), kind ? 0x31482c : 0x25402f, x, y + .55 * s, z); else B.add(new THREE.SphereGeometry(.19 * s, 5, 3), kind === 2 ? 0x3c4f2b : 0x7a2b22, x, y + .40 * s, z, { ry: k }); };
    const tube = (hex, x, y, z, r0, r1, h, n) => B.add(new THREE.CylinderGeometry(r1, r0, h, n, 1, true), hex, x, y + h / 2, z), disc = (hex, x, y, z, r, n) => B.add(new THREE.CircleGeometry(r, n), hex, x, y, z, { rx: -PI / 2 });
    const lampAt = (x, y, z) => B.add(new THREE.SphereGeometry(.055, 3, 2), 0xffcf87, x, y, z, { uv: uv('white') });
    const wire = (a, b, n, sag, every) => { // cable with bulbs between two points of the world
      const L = hypot(b[0] - a[0], b[2] - a[2]), at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - sag * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; B.at(0, 0, 0);
      for (let i = 0; i < n; i++) { const p = at(i / n), q = at((i + 1) / n), l = hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]); B.add(Pl(.02, l), 0x17181a, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, { ry: atan2(q[0] - p[0], q[2] - p[2]), rx: PI / 2 + atan2(q[1] - p[1], hypot(q[0] - p[0], q[2] - p[2])) * -1 }); B.add(Pl(.02, l), 0x17181a, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2, { ry: atan2(q[0] - p[0], q[2] - p[2]) + PI, rx: PI / 2 + atan2(q[1] - p[1], hypot(q[0] - p[0], q[2] - p[2])) }); }
      for (let i = 0, m = max(1, round(L / every)); i < m; i++) { const p = at((i + .5) / m); lampAt(p[0], p[1] - .07, p[2]); } };
    let id = 0;
    for (const [name, w, ...line] of C.LANES) {
      const meat = name === 'grill', wide = meat || name === 'top', far = w / 2 + (wide ? 1.4 : 1.7);
      for (let i = 1; i < line.length; i++) {
        const [ax, az] = line[i - 1], [bx, bz] = line[i], L = hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L, nx = -uz, nz = ux;
        // paving: two rows of slabs, laid on the ground as it lies
        if (!wide) for (let s = 0; s < L - .2; s += 2.4) {
          const e = min(L, s + 2.4), h = w / 2 + .95, Q = [];
          for (const t of [s, e]) for (const o of [-h, 0, h]) { const x = ax + ux * t + nx * o, z = az + uz * t + nz * o; Q.push([x, max(top(x, z), top(x + ux * .4, z + uz * .4), top(x - ux * .4, z - uz * .4)) + .07, z]); }
          for (const k of [0, 1]) face([Q[k], Q[k + 1], Q[k + 4], Q[k + 3]], 'pave'); yield;
        }
        for (const side of [-1, 1]) {
          const dx = nx * side, dz = nz * side; let s = .4;
          while (s < L - 1.9 && B.triangles < 7600) {
            const d0 = wallAt(ax + ux * s, az + uz * s, dx, dz, far); yield; if (!d0) { s += .6; continue; }
            let e, len, d1, dm; for (const W of [2.9, 2]) { e = min(L - .1, s + W); len = e - s; d1 = wallAt(ax + ux * e, az + uz * e, dx, dz, far); dm = wallAt(ax + ux * (s + len / 2), az + uz * (s + len / 2), dx, dz, far); yield; if (d1 && dm && abs(d0 - d1) < .3 && abs(dm - (d0 + d1) / 2) < .08) break; d1 = 0; }
            if (!d1) { s += .6; continue; }
            const k = ++id, h = hash(k, wide ? 3 : 1), p = [ax + ux * s + dx * d0, az + uz * s + dz * d0], q = [ax + ux * e + dx * d1, az + uz * e + dz * d1], cx = (p[0] + q[0]) / 2, cz = (p[1] + q[1]) / 2, yaw = atan2(-dx, -dz) + (d1 - d0) / len * (side), y = min(top(cx - dx * .3, cz - dz * .3), top(p[0] - dx * .3, p[1] - dz * .3), top(q[0] - dx * .3, q[1] - dz * .3)), wd = len - .1;
            B.at(cx, y, cz, yaw);
            const signed = real(cx, cz, -dx, -dz), high = [p, [cx, cz], q].every(([a, b]) => tall(a + dx * .1, b + dz * .1) > 2.5), front = high && (meat || h < .74), kind = meat ? k % 2 * 2 : floor(hash(k, 2) * 5);
            if (front && kind < 4) pic('f' + kind, 0, 0, .06, wd, 2.3); else if (front) pic('door', wd * .12, 0, .06, 1.25, 2.25, { tint: [0x27336b, 0x7a1f22, 0xe58aa8, 0x2f5a4a][k % 4] });
            if (front) {
              if (kind < 4) { if (!signed) B.box([0x4a3121, 0x4a3121, 0x26332e, 0x2f6f69][kind], 0, 2.28, .08, wd + .1, .14, .12); lampAt(-wd * .42, 2.12, .2); lampAt(wd * .42, 2.12, .2); if (!meat && !signed && hash(k, 6) < .35) pic('cloth', wd * .18, 1.62, .12, .95, .62); } else B.box(0x9a958a, wd * .12, 0, .2, 1.4, .13, .34);
              // a flat board over the door, or a lit box that sticks out into the lane
              const word = 's' + (meat ? 2 : floor(hash(k, 4) * 6)); if (signed); else if (hash(k, 5) < .4) pic(word, -wd * .2, 2.0, .17, .9, .42); else { B.add(Pl(.11, .42), 0x2a211b, wd * .36, 2.17, .65); B.add(Pl(.11, .54), 0x2a211b, wd * .36, 1.97, .38, { rx: PI / 2 }); for (const r of [1, -1]) pic(word, wd * .36 + .058 * r, 1.98, .38, .52, .38, { ry: r * PI / 2 }); }
              if (hash(k, 7) < .22) { for (const r of [0, PI]) pic('menu', -wd * .3, .02, .36 + (r ? -.02 : .02), .46, .78, { ry: r, rx: r ? .16 : -.16 }); }
            }
            for (let n = 0, m = floor(hash(k, 8) * (front ? 2.4 : 2)); n < m; n++) pot((hash(k, 50 + n) > .5 ? 1 : -1) * (wd / 2 - .16 - n * .30), .26, k * 7 + n);
            if (!wide && side > 0 && k % 2) { const o = wallAt(cx - dx * .3, cz - dz * .3, -dx, -dz, 4.2); if (o > 1.2) wire([cx - dx * .25, y + 2.62, cz - dz * .25], [cx - dx * (o - .0) + ux * 1.6, y + 2.62, cz - dz * o + uz * 1.6], 3, .16, .55);
              if (o > 1.2 && k % 8 === 3) { const e = (a, t) => [cx - dx * a + ux * t, y + 2.7 - .22 * (a > .3 && a < o - .3), cz - dz * a + uz * t], m = o / 2, q = [e(.2, 1.6), e(m, 1.6), e(o - .1, 1.6), e(o - .1, 3), e(m, 3), e(.2, 3)]; for (const f of [[0, 1, 4, 5], [1, 2, 3, 4], [5, 4, 1, 0], [4, 3, 2, 1]]) face(f.map(i => q[i]), 'linen'); } }
            s = e + .1; yield;
          }
        }
      }
    }
    // ---- charcoal tables: an oil drum with a round steel top, the fire in the middle, side dishes, stools
    for (const [n, [x, z]] of TABLES.entries()) {
      B.at(x, top(x, z), z, atan2(R[0], R[1])); tube([0x9b2f24, 0x2f5a86, 0x3d6b45][n], 0, 0, 0, .29, .29, .69, 12); B.post(0xa9adb0, 0, .69, 0, .46, .46, .03, 16); tube(0x2b2b2d, 0, .715, 0, .17, .17, .016, 12); B.add(new THREE.CircleGeometry(.145, 12), 0xff5a1c, 0, .729, 0, { rx: -PI / 2, uv: uv('white') });
      for (let i = -3; i < 4; i++) B.box(0x55585b, i * .043, .735, 0, .008, .008, 2 * Math.sqrt(.0256 - (i * .043) ** 2));
      for (let i = 0; i < 4; i++) { const a = i * PI / 2; tube([0xc33a2c, 0x2b5fa8][n % 2], sin(a) * .80, 0, cos(a) * .80, .15, .125, .43, 7); tube(0x35373a, sin(a) * .80, .42, cos(a) * .80, .155, .155, .03, 8); disc(0x35373a, sin(a) * .80, .45, cos(a) * .80, .155, 8); }
      [[-.31, .10, 0xb23a26], [.31, .12, 0x5d7a3a], [-.27, -.20, 0xe9e2d0], [.28, -.18, 0xc98a3a]].forEach(([a, b, c]) => { tube(0xf2f0ea, a, .72, b, .045, .062, .026, 8); disc(c, a, .742, b, .057, 8); });
      B.post(0x2f7a48, .12, .72, -.32, .032, .032, .14, 7); B.post(0x2f7a48, .12, .86, -.32, .03, .012, .07, 7); B.post(0xe8eef0, .02, .72, -.35, .02, .025, .05, 6); solid(x, z, .8, .8, 0, .75); yield;
    }
    { // two lit boards over the alley and a line of bulbs along it
      const p = spot(3.1, 4.5), q = spot(14, 5.7), y = top(...p), yq = top(...q); for (const [a, b] of [[p, y], [q, yq]]) { B.at(a[0], b, a[1]); B.post(0x3a3d40, 0, 0, 0, .045, .035, 3.5, 6); } wire([p[0], y + 3.4, p[1]], [q[0], yq + 3.4, q[1]], 5, .35, .7);
      const m = spot(8.6, .4); for (const [a, w, dy] of [[p, 'pork', 2.45], [q, 'coal', 2.45]]) { B.at(a[0], y + dy, a[1], atan2(m[0] - a[0], m[1] - a[1])); B.box(0x2a2a2c, 0, 0, .06, 1.7, .66, .1); pic(w, 0, .03, .115, 1.62, .6); } yield;
    }
    // ---- courtyard of the tea house: deck, timber frame with glass bars, back wall of paper doors, low tables, a pine in the middle
    { const { x0, x1, z0, z1 } = YARD, n = 4; let y = -Infinity; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) y = max(y, top(x0 + (x1 - x0) * i / n, z0 + (z1 - z0) * j / n)); y += .03;
      for (let j = 0; j < n; j++) for (let i = 0; i < 2; i++) { const X = [0, 1].map(k => x0 + (x1 - x0) * (i + k) / 2), Z = [0, 1].map(k => z0 + (z1 - z0) * (j + k) / n); face([[X[0], y, Z[1]], [X[1], y, Z[1]], [X[1], y, Z[0]], [X[0], y, Z[0]]], 'deck'); }
      B.at(x0, y, z0); const W = x1 - x0, D = z1 - z0, T = 0x5a3c28; for (const [x, z] of [[0, 0], [0, D * .36], [0, D * .64], [0, D], [W, 0], [W, D]]) { B.box(0x9a958a, x, -.2, z, .24, .3, .24); B.box(T, x, .1, z, .15, 2.75, .15); solid(x0 + x, z0 + z, .2, .2, 0, 3); }
      for (const z of [0, D]) B.box(T, W / 2, 2.8, z, W + .3, .18, .14); for (const x of [0, W]) B.box(T, x, 2.8, D / 2, .14, .18, D + .3); for (let i = 1; i < 8; i++) B.box(0x3a3d40, W / 2, 2.98, D * i / 8, W, .05, .035); for (let i = 1; i < 3; i++) B.box(0x3a3d40, W * i / 3, 3.0, D / 2, .035, .05, D);
      for (let i = 0; i < 3; i++) { B.at(x1 - .02, y, z0 + D * (i + .5) / 3, -PI / 2); pic(i === 1 ? 'f0' : 'f1', 0, 0, 0, D / 3, 2.55); }
      B.at(x0 + W / 2, y, z0 + .02, 0); pic('f2', 0, 0, .06, W - .2, 2.55); B.box(0x4a3121, 0, 0, .62, W * .6, .95, .5); B.box(0xc9b28a, 0, .95, .62, W * .64, .05, .58); solid(x0 + W / 2, z0 + .64, W * .62, .52, 0, 1); pic('menu', W * .38, .02, .5, .5, .84, { rx: -.14 });
      B.at(x0, y, z0 + D * .5, -PI / 2); pic('cloth', 0, 2.1, .1, 1.7, .66); pic('s0', 0, 2.78, .12, 1.1, .5);
      for (const [x, z] of [[TEA[0], TEA[1]], [TEA[0] + .3, TEA[1] + 2.5]]) { B.at(x, y, z); B.box(0x6e4a2e, 0, TEATOP - .05, 0, .62, .05, .78); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) B.box(0x5a3c28, a * .26, 0, b * .33, .05, TEATOP - .05, .05); for (const a of [-1, 1]) { B.box(0x5a3c28, a * .78, 0, 0, .40, .36, .44); B.box(a > 0 ? 0x9c3b34 : 0x3f5a78, a * .78, .36, 0, .38, .06, .42); } solid(x, z, .6, .76, 0, .65); }
      B.at(x0 + .95, y, z0 + 2.3); B.post(0x77716a, 0, 0, 0, .30, .36, .34, 8); B.post(0x5b4030, 0, .3, 0, .05, .03, 1.2, 5); B.add(new THREE.SphereGeometry(.44, 6, 3), 0x2d4a32, 0, 1.55, 0, { sy: .55 }); B.add(new THREE.SphereGeometry(.30, 6, 3), 0x35543a, .22, 1.95, .1, { sy: .6 }); solid(x0 + .95, z0 + 2.3, .6, .6, 0, 1.5);
      for (let i = 0; i < 7; i++) { const s = i < 3 ? i * .42 : D - (i - 3) * .42; B.at(x0 + .1, y, z0 + .3 + s * .92); pot(0, 0, 900 + i); }
      for (const f of [.3, .7]) wire([x0, y + 2.78, z0 + D * f], [x1, y + 2.78, z0 + D * f], 4, .25, .6); yield;
    }
    // ---- arcade corner: two claw machines and two old game cabinets along the wall
    { let w = 9; for (const z of [-795.8, -795, -794.2, -793.4, -792.6, -791.9]) { w = min(w, wallAt(ARCADE.x - 3, z, 1, 0, 6) || 9); yield; } arcadeX = (w < 9 ? ARCADE.x - 3 + w : 1047.2) - .5;
      ARCADE.z.forEach((z, i) => {
        const y = top(arcadeX - .3, z); B.at(arcadeX, y, z, -PI / 2);
        if (i < 2) { const c = i ? 0x49b3d6 : 0xe05a92; B.box(c, 0, 0, 0, .9, .78, .82); B.box(0x2a2a30, -.27, .26, .415, .22, .22, .02); B.box(0xf2f0ea, 0, .78, .36, .9, .07, .22); B.post(0x1c1c20, .12, .85, .38, .012, .012, .09, 5); B.add(new THREE.SphereGeometry(.03, 4, 2), 0xd62f2f, .12, .96, .38); B.post(0xffd84a, .30, .85, .38, .035, .035, .025, 8, { uv: uv('white') });
          for (const [a, b] of [[-.43, .24], [.43, .24], [-.43, -.38], [.43, -.38]]) B.box(0xe8e8ec, a, .8, b, .04, .82, .04); pic('toys', 0, .82, -.39, .84, .8); B.box(0xf4eef2, 0, .80, -.07, .84, .02, .62); B.box(c, 0, 1.62, 0, .9, .34, .82); pic('claw', 0, 1.66, .42, .84, .27); B.box(0x8a8d90, 0, 1.585, -.07, .8, .02, .03); }
        else { const c = i === 2 ? 0x24346e : 0x7a2430; B.box(c, 0, 0, -.05, .62, .86, .66); B.box(0x1a1a1e, 0, .86, .16, .62, .06, .32); B.box(c, 0, .86, -.22, .62, .82, .32); pic('game', 0, .96, -.05, .5, .44, { rx: -.2 }); S(i === 2 ? 0xffe14a : 0x59d0ff, 0, 1.48, -.05, .6, .16, .02); B.post(0xc9ccd0, -.16, .92, .2, .008, .008, .07, 5); B.add(new THREE.SphereGeometry(.025, 4, 2), 0xd62f2f, -.16, 1.0, .2); for (let b = 0; b < 3; b++) B.post([0xffe14a, 0x59d0ff, 0xff6a5a][b], .04 + b * .07, .92, .2, .022, .022, .012, 6); B.post(0xc33a2c, 0, 0, .75, .15, .13, .45, 8); }
        solid(arcadeX, z, .84, i < 2 ? .9 : .66, 0, 1.7); });
      const z = (ARCADE.z[1] + ARCADE.z[2]) / 2, y = top(arcadeX - .3, z); B.at(arcadeX + .3, y, z, -PI / 2); B.box(0x23262a, 0, 2.12, .1, 2.5, .72, .14); pic('play', 0, 2.15, .175, 2.4, .66); for (let i = 0; i < 9; i++) lampAt(-1.2 + i * .3, 2.92, .15); yield; }
    stat.triangles = B.triangles; yield 1; const map = paint(THREE); yield 1;
    const m = B.mesh('visit-ikseon', { map, roughness: .82, shadow: false, polygonOffset: true, polygonOffsetFactor: -2.4, polygonOffsetUnits: -7 }); shine(m.material); return m;
  }
  function pump() {
    if (mesh || clock < wait) return; const G = K.G(), coll = G.streamer?.collider;
    if (!job) { if (!coll?.hits || !G.streamer.isChunkLoaded?.(2, -2) || coll.hasRoad?.(2, -2) === false || coll.warmAt?.(AT[0], AT[1], 1) === false) { wait = clock + 1; return; } job = dress(); }
    const t0 = performance.now(); let r; try { do r = job.next(); while (!r.done && !r.value && performance.now() - t0 < 3); } catch (e) { job = null; solids.length = 0; wait = clock + 20; throw e; }
    stat.ms = max(stat.ms, performance.now() - t0); if (!r.done) return; job = null; mesh = K.show(r.value); G.streamer.collider.extra?.push(...solids);
  }

  // ---------------------------------------------------------------- small things that move: one instanced mesh of boxes, one of balls
  const O = new THREE.Object3D(), col = new THREE.Color(), a3 = new V3(), b3 = new V3(), up = new V3(0, 1, 0);
  function items(geo, n) {
    const m = new THREE.InstancedMesh(geo, shine(new THREE.MeshStandardMaterial({ roughness: .6 }), true), n); m.frustumCulled = false; m.name = 'visit-ikseon-items'; m.castShadow = false; let i = 0; for (let k = 0; k < n; k++) m.setColorAt(k, col.set(0xffffff)); K.show(m);
    return { m, begin() { i = 0; }, put(hex, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0) { if (i >= n) return; O.position.set(x, y, z); O.rotation.set(rx, ry, rz, 'YXZ'); O.scale.set(w, h, d); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.setColorAt(i++, col.set(hex)); },
      stick(hex, a, b, w) { if (i >= n) return; a3.copy(b).sub(a); const l = a3.length() || .01; O.position.copy(a).add(b).multiplyScalar(.5); O.quaternion.setFromUnitVectors(up, a3.multiplyScalar(1 / l)); O.scale.set(w, l, w); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.setColorAt(i++, col.set(hex)); },
      end() { m.count = i; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } };
  }
  // smoke over the charcoal: soft points that rise, drift and thin out
  const smoke = (() => {
    let pts = null, pos = null; const N = 30, S = Array.from({ length: N }, (_, i) => ({ t: 9, i })); let due = 0;
    return { step(dt, from, much) {
      if (!pts) { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const g = cv.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); q.addColorStop(0, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, 0, 64, 64);
        const geo = new THREE.BufferGeometry(); pos = new THREE.BufferAttribute(new Float32Array(N * 3), 3); geo.setAttribute('position', pos); pts = new THREE.Points(geo, new THREE.PointsMaterial({ map: new THREE.CanvasTexture(cv), size: .55, transparent: true, opacity: .2, depthWrite: false, color: 0xcfcac4 })); pts.frustumCulled = false; pts.name = 'visit-ikseon-smoke'; K.show(pts); pts.position.set(TABLES[0][0], 0, TABLES[0][1]); }
      pts.material.color.setScalar(.8 - .5 * clamp(uGlow.value, 0, 1)); due -= dt * much; for (const s of S) { s.t += dt / 2.6; if (s.t >= 1) { if (due <= 0) { const f = from[floor(Math.random() * from.length)]; s.t = 0; s.x = f[0] + (Math.random() - .5) * .16; s.z = f[2] + (Math.random() - .5) * .16; s.y = f[1]; s.v = .45 + Math.random() * .3; due = .11; } else { pos.setXYZ(s.i, 0, -99, 0); continue; } } s.y += s.v * dt; s.x += (.10 + .1 * sin(clock + s.i)) * dt; pos.setXYZ(s.i, s.x - pts.position.x, s.y, s.z - pts.position.z); } pos.needsUpdate = true; },
      off() { if (pts) { K.drop(pts); pts = null; } } };
  })();

  // ---------------------------------------------------------------- the player's body: sits or stands at a place until a movement key is pressed
  let S = null;          // what is being played: { kind, at, doing, ... }
  const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'], down = (...k) => k.some(q => K.G().keys?.has(q));
  const bodyOf = () => K.G().getPerson?.()?.getObjectByName?.('seoul-quaternius-avatar'), out = p => { const o = bodyOf(); return o && p ? o.localToWorld(new V3(...p)) : null; };
  const mouth = () => { const { x, y, z } = P(), w = S.at.yaw; return new V3(x + sin(w) * .14, y + (S.at.sit ? 1.18 : 1.5), z + cos(w) * .14); };
  function hold(kind, at) {
    const G = K.G(), st = G.st, from = st.pos.clone(), last = st.pos.clone(), yaw0 = st.yaw; let t = 0, going = false;
    const c = dt => {
      if (S?.control !== c || st.mode !== 'walk' || hypot(st.pos.x - last.x, st.pos.z - last.z) > 2) { // also when the player was teleported away
        if (st.seat === c) st.seat = null; stop(); return false; }
      if (!going && t >= 1 && S.free !== false && down(...MOVE)) { going = true; S.doing = null; }
      t = going ? t - dt / .4 : min(1, t + dt / .65); const k = ease(clamp(t, 0, 1)); st.pos.set(from.x + (at.x - from.x) * k, from.y + (at.y - from.y) * k, from.z + (at.z - from.z) * k); st.yaw = yaw0 + atan2(sin(at.yaw - yaw0), cos(at.yaw - yaw0)) * k;
      if (going && t <= 0) { st.pos.copy(from); st.seat = null; stop(); return false; }
      G.velVec.set(0, 0, 0); st.vy = 0; st.onGround = true; const who = G.getPerson(); who?.position.copy(st.pos); who?.rotation.set(0, st.yaw, 0); last.copy(st.pos); return true;
    };
    c.focusY = at.focus; Object.defineProperty(c, 'doing', { get: () => (t > .55 ? S?.doing || S?.rest || null : null) });
    S = { kind, at, control: c, doing: null, rest: at.sit ? { do: 'table', sit: at.sit, table: at.table, still: true } : null, get ready() { return t >= 1 && !going; }, t: 0 }; st.seat = c; return S;
  }
  function stop() { const s = S; if (!s) return; S = null; s.end?.(); if (K.G().st.seat === s.control) K.G().st.seat = null; for (const k of ['box', 'ball']) if (s[k]) { s[k].m.dispose(); K.drop(s[k].m); } }
  // one movement of the hands at a time. at: k 0..1 of its time
  const act = (seconds, doing, each, then) => { S.move = { t: 0, seconds, each, then, hit: false }; S.doing = { sit: S.at.sit, table: S.at.table, still: true, side: 'R', ...doing, fresh: true }; };
  function moveStep(dt) { const m = S.move; if (!m || !S.ready) return; m.t += dt; const k = min(1, m.t / m.seconds); m.each(k, m); if (k >= 1 && S?.move === m) { S.move = null; S.doing = null; m.then?.(); } }
  /** From the plate to the lips: the piece goes with the tips of the chopsticks. bit() when it is in the mouth */
  function bite(at, bit) {
    const arg = { lift: 0, weight: 0 }; S.bite = { at, pos: new V3(...at), grip: null, eaten: false };
    act(2.5, { do: 'spoon', arg, at: { tip: { x: at[0], y: at[1], z: at[2] } } }, (k, m) => {
      const l = clamp((k - .28) / .32, 0, 1) - clamp((k - .72) / .2, 0, 1); arg.lift = l; arg.weight = clamp(k / .16, 0, 1) - clamp((k - .9) / .1, 0, 1); const b = S.bite, g = arg.grip && out(arg.grip), tip = arg.grip && out(arg.grip.map((v, i) => v + arg.axis[i] * .135));
      b.grip = g; if (tip) b.tip = tip; else { b.tip = new V3(...at).lerp(mouth(), ease(l)); b.grip = b.tip.clone().add(new V3(0, .08, 0)); } if (!m.hit && k > .64) { m.hit = true; b.eaten = true; bit(); } }, () => { S.bite = null; });
  }
  const sticks = (I, b) => { if (!b?.grip || !b.tip) return; const back = b.grip.clone().lerp(b.tip, -.55); for (const q of [-.007, .007]) I.stick(0xb9bdc0, back.clone().add(a3.set(q, 0, q).clone()), b.tip.clone().add(new V3(q * .4, 0, q * .4)), .0055); };

  // ---- 1. meat on charcoal
  const RAW = [0xc4575a, 0xc08a78, 0xa9682f, 0x15100e].map(h => new THREE.Color(h)), tint = new THREE.Color(), tone = h => { const q = h < .45 ? [0, 1, h / .45] : h < 1 ? [1, 2, (h - .45) / .55] : [2, 3, clamp((h - 1) / .5, 0, 1)]; return tint.copy(RAW[q[0]]).lerp(RAW[q[1]], q[2]).getHex(); };
  let paying = false;
  const once = f => async (here = () => true) => {
    const valid = () => !dead && !S && K.onFoot() && here();
    if (paying || !valid()) return;
    paying = true; try { await f(valid); } finally { paying = false; }
  };
  const grill = once(async valid => {
    const h = K.hour(); if (!C.open('meat', h)) return K.say('숯불은 오후 2시부터 피워요.'); if (!await K.pay(C.PRICE.meat, valid)) return valid() && K.say('돈이 모자라요. 갈매기살 1인분은 {w}원이에요.', { w: C.PRICE.meat.toLocaleString() }); if (!valid()) return;
    const [x, z] = TABLES[0], y = top(x, z), px = x + R[0] * .8, pz = z + R[1] * .8; hold('meat', { x: px, y: top(px, pz), z: pz, yaw: atan2(-R[0], -R[1]), sit: .45, table: TOP, focus: 1.15 }); if (!S) return;
    // five pieces over the fire, seen from the seat: left to right, front to back
    const place = i => { const a = [-.075, .005, .08, -.04, .055][i], b = [.045, .055, .035, -.055, -.05][i]; return [x + U[0] * a + R[0] * b, y + TOP + .028, z + U[1] * a + R[1] * b]; };
    Object.assign(S, { list: [], marks: [], place, y, box: items(new THREE.BoxGeometry(1, 1, 1), 30), hiss: 0, step: grillStep, use: grillUse }); K.say('갈매기살 1인분 나왔습니다. 집게는 직접 잡으세요!');
  });
  // hand with tongs to a piece; touch() when they close on it
  const tongs = (i, seconds, touch) => { const p = S.place(i), h = { x: p[0] + R[0] * .17, y: p[1] + .13, z: p[2] + R[1] * .17 }, arg = { k: 0, hand: 'pinch', via: 'index', palm: [-.3, -.9, 0], fingers: [-.3, -.35, .9] }; S.tong = { i, k: 0, h, p };
    act(seconds, { do: 'use_at', arg, at: { point: h } }, (k, m) => { arg.k = S.tong.k = clamp(k / .32, 0, 1) - clamp((k - .72) / .28, 0, 1); if (!m.hit && k > .4) { m.hit = true; touch(); } }, () => { S.tong = null; }); };
  function grillUse() {
    if (!S.ready || S.move) return; const L = S.list;
    if (L.length < 5) { const i = L.length; tongs(i, .8, () => { L.push(C.newPiece(i)); cue('sizzle', .5, TABLES[0], { dur: 2.4, rate: 1.05 }); }); return; }
    const [w, i] = C.next(L); if (w === 'end') return; const p = L[i];
    if (w === 'eat') return bite(S.place(i), () => { const m = C.taste(p); p.state = 'eaten'; S.marks.push(m); K.say(['', '새까맣게 탔어요. 쓴맛만 나요.', '맛있어요. 조금만 더 맞추면 완벽해요.', '겉은 바삭, 속은 촉촉! 딱 맞게 구웠어요.'][m]); cue('note', .12); if (S.marks.length === 5) S.over = 1.4; });
    if (w === 'wait') return K.say('아직 핏기가 있어요. 조금만 기다려요.');
    tongs(i, .8, () => { C.turn(p); p.flip = 1; cue('sizzle', .7, TABLES[0], { dur: 1.8, rate: 1.15 }); });
  }
  function grillStep(dt) {
    const L = S.list, B = S.box; if ((S.hiss -= dt) < 0 && L.some(p => p.state === 'grill')) { S.hiss = 2.2; cue('sizzle', .22, TABLES[0], { dur: 2.4 }); }
    B.begin(); L.forEach((p, i) => {
      C.cook(p, dt); if (p.flip) p.flip = max(0, p.flip - dt * 3.2); const q = S.place(i), eating = S.bite && !S.bite.eaten && C.next(L)[1] === i; if (p.state !== 'grill') return; const f = p.flip || 0, a = f * PI, X = eating ? S.bite.tip : null, x = X ? X.x : q[0], y = X ? X.y : q[1] + sin(a) * .06, z = X ? X.z : q[2], yaw = atan2(R[0], R[1]) + (i - 2) * .3, low = p.heat[p.side], high = p.heat[p.side ^ 1], t = .007;
      B.put(tone(high), x, y + t * cos(a), z, .058, t * 2, .040, yaw, a); B.put(tone(low), x, y - t * cos(a), z, .0575, t * 2, .0395, yaw, a); });
    if (S.tong) { const { k, h, p } = S.tong, r = [TABLES[0][0] + R[0] * .34 - U[0] * .2, S.y + TOP + .02, TABLES[0][1] + R[1] * .34 - U[1] * .2], grip = new V3(r[0] + (h.x - r[0]) * k, r[1] + (h.y - r[1]) * k, r[2] + (h.z - r[2]) * k), tip = new V3(r[0] - R[0] * .16, r[1], r[2] - R[1] * .16).lerp(new V3(p[0], p[1] + .012, p[2]), k); for (const s of [-1, 1]) B.stick(0xc9ccd0, grip.clone().addScaledVector(new V3(U[0], 0, U[1]), .012 * s), tip.clone().addScaledVector(new V3(U[0], 0, U[1]), .024 * s * (1.4 - k * .6)), .007); }
    sticks(B, S.bite); B.end();
    if (S.over && (S.over -= dt) <= 0) { S.over = 0; const n = C.stars(S.marks), k = K.kept; k.meat = max(k.meat || 0, n); K.save(); K.fun(); K.reward([0, 15, 30, 50][n]); K.say(['', '다 먹었어요. 다음에는 불 앞에서 눈을 떼지 말아요. ⭐', '잘 먹었습니다! ⭐⭐', '고기 굽는 솜씨가 단골 같다고 사장님이 놀라요! ⭐⭐⭐'][n]); S.fed = true; }
  }
  const meatLabel = () => { if (S.list.length < 5) return K.L('고기 올리기 ({n}/5)', { n: S.list.length }); const [w, i] = C.next(S.list); const v = i < 0 ? 0 : S.list[i].heat[S.list[i].side], q = v < C.BEST[0] ? 0 : v <= C.BEST[1] ? 1 : 2; if (w === 'eat') return K.L(['집어 먹기 (조금 덜 노릇함)', '집어 먹기 (딱 좋다!)', '집어 먹기 (탄다!)'][q]); return v < .3 ? K.L('지글지글 굽는 중') : K.L(['뒤집기 (아직 덜 익음)', '뒤집기 (노릇노릇!)', '뒤집기 (탄다!)'][q]); };

  // ---- 2. tea and rice cake in the courtyard
  const tea = once(async valid => {
    if (!C.open('cafe', K.hour())) return K.say('찻집은 오전 11시부터 밤 10시 반까지 열어요.'); if (!await K.pay(C.PRICE.cafe, valid)) return valid() && K.say('돈이 모자라요. 다과상은 {w}원이에요.', { w: C.PRICE.cafe.toLocaleString() }); if (!valid()) return;
    const [x, z] = TEA, y = top(x, z) + .03, px = x + .78; hold('tea', { x: px, y: top(px, z), z, yaw: -PI / 2, sit: .43, table: TEATOP, focus: 1.12 });
    Object.assign(S, { cakes: [0, 1, 2, 3].map(() => 1), sips: 3, turnOf: 0, y: y + TEATOP, box: items(new THREE.BoxGeometry(1, 1, 1), 16), ball: items(new THREE.CylinderGeometry(.5, .42, 1, 14), 5), step: teaStep, use: teaUse }); cue('shop_chime', .25, TEA); K.say('따뜻한 오미자차와 인절미가 나왔어요.');
  });
  const cakeAt = i => [TEA[0] + .13 + (i >> 1) * .055 - .03, S.y + .035, TEA[1] - .13 + (i & 1) * .055 - .03], cupAt = () => [TEA[0] + .14, S.y + .05, TEA[1] - .02 - .16 * -1];
  function teaUse() {
    if (!S.ready || S.move) return; const left = S.cakes.findIndex(Boolean);
    if (left >= 0 && (S.turnOf === 0 || !S.sips)) { S.turnOf = 1; S.cake = left; return bite(cakeAt(left), () => { S.cakes[left] = 0; if (left === 0) K.say('콩고물이 고소하고 떡이 쫄깃해요.'); done2(); }); }
    if (!S.sips) return; S.turnOf = 0; const p = cupAt(), arg = { lift: 0, near: 0 }; S.sip = arg;
    act(3, { do: 'drink', side: 'L', arg, at: { p: { x: p[0], y: p[1], z: p[2] } } }, (k, m) => { arg.near = clamp(k / .15, 0, 1) - clamp((k - .88) / .12, 0, 1); arg.lift = clamp((k - .18) / .24, 0, 1) - clamp((k - .66) / .2, 0, 1); if (!m.hit && k > .5) { m.hit = true; cue('puddle', .05); if (S.sips-- === 3) K.say('새콤달콤하고 끝이 쌉쌀해요. 손까지 따뜻해져요.'); done2(); } }, () => { S.sip = null; });
  }
  const done2 = () => { if (!S.fed && !S.sips && !S.cakes.some(Boolean)) { S.fed = true; const k = K.kept; k.tea = (k.tea || 0) + 1; K.save(); K.fun(); K.reward(20); K.say('유리 지붕 위로 하늘이 보여요. 푹 쉬었어요.'); } };
  function teaStep() {
    const B = S.box, D = S.ball, [x, z] = TEA, y = S.y; B.begin(); D.begin(); B.put(0x4a2f1e, x + .12, y + .008, z + .02, .30, .016, .46); D.put(0xd9d4c6, x + .13, y + .024, z - .13, .17, .016, .17);
    S.cakes.forEach((c, i) => { if (!c) return; const q = S.bite && !S.bite.eaten && S.cake === i && S.bite.tip ? S.bite.tip.toArray() : cakeAt(i); B.put(0xd8b36a, q[0], q[1], q[2], .042, .026, .042, i * .2); });
    const at = S.sip?.at && out(S.sip.at), c = at ? at.toArray() : cupAt(), tip = S.sip?.tilt || 0; D.put(0x8fa39a, c[0], c[1], c[2], .078, .075, .078, -PI / 2, -tip); if (tip < .1 && S.sips) D.put(0xb0283a, c[0], c[1] + .0365, c[2], .066, .003, .066); sticks(B, S.bite); B.end(); D.end();
  }

  // ---- 3. claw machine: the movement keys steer, E drops
  const TOY = [0xf2c14e, 0xe8e2da, 0x8fc1e3, 0xf09bb5, 0x9fce8a, 0xb497d6, 0xd98a5a, 0x6f7f95], rnd = () => Math.random(), clawY = 1.52, floorY = .82;
  let shelf = null, prize = null;          // the toys stay as they were left while the player is about
  const play = once(async valid => {
    if (!C.open('claw', K.hour())) return K.say('오락실은 오전 10시에 열어요.'); if (!await K.pay(C.PRICE.claw, valid)) return valid() && K.say('돈이 모자라요. 한 판에 {w}원이에요.', { w: C.PRICE.claw.toLocaleString() }); if (!valid()) return; prize = null; dropPrize();
    const z = ARCADE.z[0], px = arcadeX - 1.0, st = K.G().st; hold('claw', { x: px, y: top(px, z), z: z - .16, yaw: PI / 2, focus: 1.45 }); st.camYaw = PI / 2 + PI - .5; st.camPitch = .16; st.camDist = min(st.camDist, 3.2);
    if (!shelf || shelf.filter(t => !t.gone).length < 4) shelf = C.toys(rnd); Object.assign(S, { free: false, c: { u: -.2, v: -.2 }, left: C.TIME, phase: 'aim', k: 0, y: top(arcadeX - .3, z), z, box: items(new THREE.BoxGeometry(1, 1, 1), 14), ball: items(new THREE.SphereGeometry(.5, 10, 7), 40), step: clawStep, use: () => { if (S.ready && S.phase === 'aim') { S.phase = 'down'; S.k = 0; cue('kiosk_tap', .5, [arcadeX, z]); } } }); cue('race_go', .15, [arcadeX, z]); K.say('이동 키로 집게를 옮기고 E로 내려요.');
  });
  const toy = (D, c, x, y, z, s = 1, yaw = -PI / 2) => { const f = [sin(yaw), cos(yaw)], r = [f[1], -f[0]], b = TOY[c % 8], q = (hex, a, h, w, e, t = e) => D.put(hex, x + r[0] * a * s + f[0] * w * s, y + h * s, z + r[1] * a * s + f[1] * w * s, e * s, t * s, e * s); q(b, 0, .045, 0, .10, .09); q(b, 0, .115, 0, .085); q(b, -.032, .155, 0, .035); q(b, .032, .155, 0, .035); q(0x17171a, .018, .122, .038, .013); };
  function clawStep(dt) {
    const s = S, c = s.c, B = s.box, D = s.ball, X = arcadeX + .07;
    s.rest ||= { do: 'use_at', still: true, side: 'R', arg: { k: 1, hand: 'cup', palm: [-.2, -.95, 0] }, at: { point: { x: arcadeX - .38, y: s.y + .97, z: s.z + .12 }, other: { x: arcadeX - .40, y: s.y + .89, z: s.z - .34 } } };
    if (s.ready && s.phase === 'aim') { const x = down('KeyD', 'ArrowRight') - down('KeyA', 'ArrowLeft'), w = down('KeyW', 'ArrowUp') - down('KeyS', 'ArrowDown'); if (x || w) { C.steer(c, x, w, dt); if ((s.tick = (s.tick || 0) - dt) < 0) { s.tick = .22; cue('switch', .06); } } s.left -= dt; if (s.left <= 0 || down('Space')) s.use(); }
    else if (s.phase === 'down') { s.k += dt / 1.1; if (s.k >= 1) { s.hit = C.grab(c, shelf, rnd()); s.phase = 'shut'; s.k = 0; cue('suit_clink', .15); } }
    else if (s.phase === 'shut') { s.k += dt / .5; if (s.k >= 1) { s.phase = 'up'; s.k = 0; } }
    else if (s.phase === 'up') { s.k += dt / 1.4; if (s.hit.toy >= 0 && s.hit.lift < 1 && s.k >= s.hit.lift && !s.lost) { s.lost = true; s.fall = 1 - s.k; K.say('앗, 미끄러졌어요!'); } if (s.k >= 1) { s.phase = s.hit.toy >= 0 && !s.lost ? 'carry' : 'miss'; s.k = 0; s.from = { ...c }; } }
    else if (s.phase === 'carry') { s.k += dt / 1.3; const k = ease(min(1, s.k)); c.u = s.from.u + (-.24 - s.from.u) * k; c.v = s.from.v + (-.24 - s.from.v) * k; if (s.k >= 1) { shelf[s.hit.toy].gone = 1; s.phase = 'won'; s.k = 0; const q = K.kept; q.toys = (q.toys || 0) + 1; K.save(); K.fun(); cue('race_fanfare', .35); K.reward(25); K.say('인형을 뽑았어요! 지금까지 {n}개.', { n: q.toys }); prize = { c: shelf[s.hit.toy].c, left: 30 }; } }
    else if (s.phase === 'miss') { s.k += dt; if (s.k > .5) { if (s.hit.toy < 0) K.say('빈 집게만 올라왔어요. 인형 한가운데를 노려요.'); return finish(); } }
    else if (s.phase === 'won') { s.k += dt; if (s.k > .9) return finish(); }
    const deep = clawY - .30 - floorY, down1 = s.phase === 'down' ? ease(min(1, s.k)) : s.phase === 'shut' ? 1 : s.phase === 'up' ? 1 - ease(min(1, s.k)) : 0, y = s.y + clawY - .1 - deep * down1, x = X + c.v, z = s.z + c.u, grip = s.phase === 'aim' || s.phase === 'down' ? 1 : s.phase === 'shut' ? 1 - s.k : s.hit?.toy >= 0 && !s.lost ? .35 : 0;
    B.begin(); D.begin(); B.put(0x9a9da2, x, (y + s.y + 1.6) / 2, z, .012, s.y + 1.6 - y, .012); B.put(0xd9dce0, x, y, z, .07, .05, .07); for (let i = 0; i < 3; i++) { const a = i * 2.094, o = .03 + .035 * grip; B.put(0xd9dce0, x + cos(a) * o, y - .06, z + sin(a) * o, .012, .10, .012, 0, sin(a) * -.5 * grip, cos(a) * .5 * grip); }
    if (s.lost) s.fall = max(0, s.fall - dt * 2.2);
    shelf.forEach((t, i) => { if (t.gone) return; const mine = s.hit?.toy === i, held = mine && !s.lost && /up|carry/.test(s.phase); if (held) { t.u += (c.u - t.u) * min(1, dt * 8); t.v += (c.v - t.v) * min(1, dt * 8); } toy(D, t.c, X + t.v, held ? max(s.y + floorY, y - .19) : s.y + floorY + (mine && s.lost ? deep * s.fall : 0), s.z + t.u); }); B.end(); D.end();
  }
  function finish() { const st = K.G().st, p = st.pos; st.pos.y = top(p.x, p.z); stop(); if (prize) showPrize(); }
  // the toy goes along in both hands for a while
  let bag = null; const dropPrize = () => { if (bag) { bag.m.dispose(); K.drop(bag.m); bag = null; K.G().hands?.carry?.(null); } };
  function showPrize() { bag = items(new THREE.SphereGeometry(.5, 10, 7), 5); K.G().hands?.carry?.('carry_thing', { arg: { two: 1, wide: .06 } }); }
  function prizeStep(dt) { const st = K.G().st, o = bodyOf(); if ((prize.left -= dt) <= 0 || st.mode !== 'walk' || st.seat) { prize = null; return dropPrize(); } const p = P(), w = st.yaw, q = o ? out([0, 1.0, .33]) : new V3(p.x + sin(w) * .33, p.y + 1, p.z + cos(w) * .33); bag.begin(); toy(bag, prize.c, q.x, q.y - .04, q.z, 1.5, w); bag.end(); }

  // ---------------------------------------------------------------- people: only while the player is close, never more than three
  const CAST = [
    { k: 'meat', id: 'visit-ikseon-cook', age: 52, body: 'm', at: () => [spot(8.6, 2.6), atan2(R[0], R[1])], act: 'prep', arg: { height: .74 }, on: h => C.open('meat', h) },
    { k: 'meat', id: 'visit-ikseon-guest', age: 34, body: 'f', at: () => [[TABLES[1][0] + U[0] * .8, TABLES[1][1] + U[1] * .8], atan2(-U[0], -U[1])], act: 'eat', sit: .45, table: TOP, on: h => C.open('meat', h) },
    { k: 'tea', id: 'visit-ikseon-q1', age: 24, body: 'f', at: () => [[YARD.x0 - .75, TEA[1] + 1.4], PI], act: 'phone', on: h => C.open('cafe', h) },
    { k: 'tea', id: 'visit-ikseon-q2', age: 26, body: 'm', at: () => [[YARD.x0 - .75, TEA[1] + 2.15], PI], act: 'pocket', on: h => C.open('cafe', h) },
  ], cast = new Map(); let look = 0;
  const HOME = { meat: TABLES[1], tea: TEA };
  function clearCast() {
    for (const f of cast.values()) f.leave?.();
    cast.clear(); look = 0;
  }
  function people(dt) {
    if ((look -= dt) < 0) {
      look = 1; const p = P(), h = K.hour();
      for (const c of CAST) {
        const q = HOME[c.k], d = hypot(q[0] - p.x, q[1] - p.z), f = cast.get(c.id);
        if (!f && d < 32 && c.on(h)) {
          const e = {}, [[x, z], yaw] = c.at(); cast.set(c.id, e);
          const forget = () => { if (cast.get(c.id) === e) cast.delete(c.id); };
          K.person({ id: c.id, age: c.age, body: c.body, x, z, yaw }, e).then(A => {
            if (!A) return forget();
            if (dead || cast.get(c.id) !== e) return A.leave();
            if (c.sit) { A.pose.sit = true; A.pose.st = { seatHeight: c.sit, table: c.table }; }
            K.keepDoing(A, c.act, { arg: c.arg }); e.A = A;
          }, forget);
        } else if (f && (d > 40 || !c.on(h))) { f.leave?.(); cast.delete(c.id); }
      }
    }
    for (const f of cast.values()) f.A?.step(dt);
  }

  // ---------------------------------------------------------------- frame and E key
  const me = { meat: {}, tea: {}, claw: {}, now: {} };
  function near(x, z, list) {
    if (!mesh) return; if (S) { if (S.fed || !S.use) return; const l = S.kind === 'meat' ? meatLabel() : S.kind === 'tea' ? K.L(S.turnOf === 0 || !S.sips ? '인절미 집어 먹기' : '오미자차 마시기') : S.phase === 'aim' ? K.L('집게 내리기 ({n}초)', { n: Math.ceil(S.left) }) : ''; if (l) list.push({ kind: 'visit', s: me.now, x, z, d: 0, r: 9, low: -2, icon: S.kind === 'meat' ? '🥩' : S.kind === 'tea' ? '🍵' : '🕹️', label: l, run: () => S?.use?.() }); return; }
    if (!K.onFoot()) return; const offer = (s, px, pz, r, icon, label, run) => { const d = hypot(px - x, pz - z); if (d < r) list.push({ kind: 'visit', s, x: px, z: pz, d, r, low: -1, icon, label, run: () => run(() => hypot(px - P().x, pz - P().z) < r) }); }, w = v => v.toLocaleString();
    offer(me.meat, TABLES[0][0] + R[0] * .5, TABLES[0][1] + R[1] * .5, 2.1, '🥩', K.L('숯불에 갈매기살 굽기 ({w}원)', { w: w(C.PRICE.meat) }), grill);
    offer(me.tea, TEA[0] + .3, TEA[1], 2.0, '🍵', K.L('마당에 앉아 다과상 받기 ({w}원)', { w: w(C.PRICE.cafe) }), tea);
    offer(me.claw, arcadeX - .9, ARCADE.z[0], 1.5, '🧸', K.L('인형 뽑기 ({w}원)', { w: w(C.PRICE.claw) }), play);
  }
  function step(dt) {
    clock += dt; const p = P(), d = hypot(p.x - AT[0], p.z - AT[1]); if (!mesh) return pump(); const on = d < HIDE;
    if (mesh.visible !== on) {
      mesh.visible = on;
      if (!on) { clearCast(); smoke.off(); }
    }
    if (!on) return;
    if ((stat.wait -= dt) < 0) { stat.wait = 1; lamps ||= K.scene.getObjectByName('streetlight-pools') || null; uGlow.value = lamps?.material?.uniforms?.uGlow?.value || 0; }
    people(dt); const t = hypot(p.x - TABLES[1][0], p.z - TABLES[1][1]);
    if (t < 45 && C.open('meat', K.hour())) { smoke.at ||= TABLES.map(([x, z]) => [x, top(x, z) + TOP + .05, z]); smoke.step(dt, smoke.at, S?.kind === 'meat' && S.list.some(q => q.state === 'grill' && q.heat[q.side] > 1.2) ? 2.2 : 1); } else smoke.off();
    if (S && K.G().st.seat !== S.control) stop(); if (S) { moveStep(dt); S?.step(dt); } if (prize && bag) prizeStep(dt);
  }
  function destination() {
    if (dead || !mesh || paying) return null;
    const { x, z } = P(), out = [];
    if (S) {
      near(x, z, out);
      return out.length ? { x, z, r: 1, label: out[0].label } : null;
    }
    const h = K.hour(), k = K.kept;
    const options = [
      ['meat', k.meat, TABLES[0][0] + R[0] * .8, TABLES[0][1] + R[1] * .8, '숯불에 갈매기살 굽기 ({w}원)'],
      ['cafe', k.tea, TEA[0] + .78, TEA[1], '마당에 앉아 다과상 받기 ({w}원)'],
      ['claw', k.toys, arcadeX - 1, ARCADE.z[0] - .16, '인형 뽑기 ({w}원)'],
    ].filter(([which]) => C.open(which, h));
    if (!options.length) return { x: arcadeX - 1, z: ARCADE.z[0] - .16, r: 1, label: K.L('오락실은 오전 10시에 열어요.') };
    const [which, , px, pz, text] = options.find(([, done]) => !done) || options[0];
    return { x: px, z: pz, r: 1, label: K.L(text, { w: C.PRICE[which].toLocaleString() }) };
  }
  return { destination, near, step, stat, get session() { return S; }, get mesh() { return mesh; }, get shelf() { return shelf; }, spots: { TABLES, TEA, ARCADE, get arcadeX() { return arcadeX; } }, play: { grill, tea, claw: play },
    dispose() { dead = true; stop(); dropPrize(); const ex = K.G().streamer?.collider?.extra; if (ex) for (const c of solids) { const i = ex.indexOf(c); if (i >= 0) ex.splice(i, 1); } clearCast(); mesh = null; K.clear(); } };
}
