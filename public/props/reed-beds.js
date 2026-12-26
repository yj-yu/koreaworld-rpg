// Reed beds of Suncheon Bay: standing reeds with stems, blades and plumes in the colour of the day of the year.
// Outlines: the marsh and the overgrown flat of public/props/wetlands-data.js (OSM ODbL). CLUMPS, round patches farther out on the mud,
//   are placed by eye and estimated, as are height, density and colours.
// Two meshes, only near the beds:
//   reed-top: the top of the reeds seen from farther off (CELL m grid cut to the outlines, WIDE m on the level flat, FINE m along a walk) and the wall of stems at
//     the outer edge. A walk runs through it as a slit. Near the camera it thins out
//   reed-cards: within CARD_R m upright cards of one painted picture, turned at random, that sway
// Left out: water, streets, walks, buildings. No collider: one can wade in.
// Out-of-bundle module: public/props/wetlands.js creates it near the beds and disposes it farther out
import { WETLANDS } from './wetlands-data.js';
import { clipBox, ears, grounds, NOISE } from './field-kit.js';
export const CELL = 10, WIDE = 14, FINE = 5, CARD_R = 40, CARD_MAX = 6400, STEP = 0.98, SLIT = 1.7;
// [x, z, radius] in world metres
export const CLUMPS = [[46686, 298889, 26], [46859, 298964, 20], [46541, 298831, 23], [46960, 299057, 29], [47263, 299051, 23], [46411, 298762, 26], [46772, 298802, 17], [47177, 299091, 17], [46304, 298785, 20]];

const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const smooth = (x, z) => { const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (hash(i, j) * (1 - a) + hash(i + 1, j) * a) * (1 - b) + (hash(i, j + 1) * (1 - a) + hash(i + 1, j + 1) * a) * b; };
const ramp = (a, b, v) => Math.max(0, Math.min(1, (v - a) / (b - a))), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
/** { green, plume, fresh: 0 to 1, h } on day d of the year: shoots in late April, green to September, plumes from mid September, straw through the winter */
export function reedSeason(d) {
  const green = ramp(112, 150, d) * (1 - ramp(268, 318, d)), plume = d < 130 ? 0.75 * (1 - ramp(60, 130, d)) : ramp(252, 285, d) * (1 - 0.25 * ramp(320, 360, d));
  return { green, plume, fresh: ramp(250, 270, d) * (1 - ramp(290, 335, d)), h: d < 130 ? 0.9 : Math.max(0.72, 0.72 + 0.28 * ramp(130, 190, d)) };
}
// Day of the year in Korea
const today = () => { const d = new Date(Date.now() + 324e5); return Math.floor((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5); };
/** Colours (sRGB, 0 to 255) of blades and plumes */
export const reedColours = s => ({ blade: mix([170, 146, 102], [86, 98, 60], s.green), plume: mix([184, 166, 136], [134, 112, 88], s.fresh) });
// Height of the reeds over the ground
export const tallOf = (x, z) => 1.65 + 0.45 * smooth(x / 19, z / 19) + 0.35 * smooth(x / 6 + 40, z / 6);

// 4 m of standing reeds, 2.4 m high, that repeats sideways. Painted in slices
// Drawn in units of 1024 x 512, kept at PIC times that
const PIC = 0.75, PIC_W = 1024, PIC_H = 512;
function* paint(cv, s) {
  const W = PIC_W, H = PIC_H, g = cv.getContext('2d'), { blade, plume } = reedColours(s); let k = 0; g.scale(PIC, PIC);
  const r = () => hash(++k, 53), rgb = (c, l, a = 1) => `rgba(${c.map(v => Math.min(255, v * l) | 0).join()},${a})`;
  const each = f => { for (const o of [-W, 0, W]) { g.save(); g.translate(o, 0); f(); g.restore(); } };
  // A veil under the threshold of the shader, so small copies of the picture do not darken at the edges
  g.fillStyle = rgb(blade, 0.8, 0.12); g.fillRect(0, 0, W, H);
  // Stems with blades that leave them one after the other and bend over, the back ones darker
  const N = 210;
  for (let i = 0; i < N; i++) {
    const x = r() * W, t = i / N, h = H * (0.62 + 0.3 * r()), lean = (r() - 0.45) * 46, l = (0.42 + 0.58 * t) * (0.82 + 0.36 * r()), at = u => [x + lean * u * u, H - h * u];
    const heads = r() < s.plume * 0.62, tilt = r() < 0.75 ? 1 : -1, blades = Array.from({ length: 7 }, (_, j) => [0.16 + 0.115 * j + 0.05 * r(), r() < 0.5 ? -1 : 1, 0.7 + 0.6 * r(), r()]), hairs = Array.from({ length: 46 }, () => [r(), r()]);
    each(() => {
      g.strokeStyle = rgb(mix(blade, [190, 170, 118], 0.45), l * 0.9); g.lineWidth = 2.4; g.beginPath(); g.moveTo(x, H); g.quadraticCurveTo(...at(0.5), ...at(heads ? 1 : 0.82)); g.stroke();
      for (const [u, side, size, q] of blades) {
        const [bx, by] = at(u), len = 78 * size * (1.1 - 0.35 * u), ex = bx + side * len * 0.72, ey = by - len * (0.55 - 0.75 * q), mx = bx + side * len * 0.34, my = by - len * 0.62, w = 3.4 * size;
        g.fillStyle = rgb(blade, l * (0.75 + 0.5 * q)); g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(mx, my - w, ex, ey); g.quadraticCurveTo(mx, my + w, bx, by + 2); g.fill();
      }
      if (!heads) { // young blades end the stem
        const [tx, ty] = at(0.8); g.fillStyle = rgb(blade, l);
        for (const e of [-1, 0, 1]) { g.beginPath(); g.moveTo(tx - 2, ty); g.quadraticCurveTo(tx + e * 9, ty - 40, tx + e * 24 + lean * 0.3, ty - 74 + 16 * Math.abs(e)); g.quadraticCurveTo(tx + e * 9 + 5, ty - 36, tx + 2, ty); g.fill(); }
        return;
      }
      const [px, py] = at(1); g.lineWidth = 1.1;
      hairs.forEach(([a, b], j) => { const v = j / hairs.length, sx = px + tilt * 9 * (1 - v) ** 2 - lean * 0.12 * v, sy = py + 6 * (1 - v) + 50 * v, len = (5 + 15 * a) * (0.45 + 1.7 * v * (1.2 - v)), side = b < 0.32 ? -0.6 * tilt : tilt; g.strokeStyle = rgb(plume, l * (0.75 + 0.55 * a)); g.beginPath(); g.moveTo(sx, sy); g.quadraticCurveTo(sx + side * len * 0.45, sy - 6, sx + side * len, sy + len * (0.5 * b - 0.05)); g.stroke(); });
    });
    if (i % 12 === 11) yield;
  }
}

// Reeds move in gusts that cross the field. p: metres from the site centre
const GUST = 'float gust(vec2 p, float t) { return sin(dot(p, vec2(.11, .07)) - t * 1.1 + 2.2 * sin(dot(p, vec2(-.021, .034)))) * .6 + sin(dot(p, vec2(.31, -.19)) - t * 1.9) * .4; }\n';
// aAt: walls metres along and share of the height, tops signed distance from the nearest walk; z 0 top, 1 wall
const topShader = U => sh => {
  Object.assign(sh.uniforms, U);
  sh.vertexShader = 'attribute vec3 aAt;\nvarying vec3 vAt;\nvarying vec3 vGo;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vAt = aAt; vGo = vec3(position.xz, length((modelViewMatrix * vec4(position, 1.)).xyz));`).replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0., 1., 0.);');
  sh.fragmentShader = 'varying vec3 vAt;\nvarying vec3 vGo;\nuniform float uT;\nuniform vec3 uBlade, uPlume;\nuniform float uHead;\n' + NOISE + GUST + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  { vec2 p = vGo.xy; float far = vGo.z, gone = 1. - smoothstep(${(CARD_R - 16).toFixed(1)}, ${(CARD_R - 5).toFixed(1)}, far), fine = 1. - smoothstep(60., 220., far);
    if (vAt.z > .5) {
      vec2 q = vec2(vAt.x * 9., vAt.y * 3.); if (th(floor(vec2(vAt.x * 34., vAt.y * 60.))) < gone || (vAt.y > .8 && tn(vec2(vAt.x * 11., 3.)) < (vAt.y - .8) * 4.)) discard;
      float stem = tn(vec2(vAt.x * 14., vAt.y * 1.3)) * .6 + tn(vec2(vAt.x * 31., vAt.y * 4.)) * .4;
      diffuseColor.rgb = mix(uBlade, uPlume, uHead * smoothstep(.72, .95, vAt.y + .2 * (stem - .5))) * (.28 + .5 * vAt.y) * (.55 + .9 * mix(.5, stem, fine)); }
    else {
      if (abs(vAt.x) < ${SLIT.toFixed(2)} || th(floor(p * 24.)) < gone) discard;
      // Tufts, the dark between them, broad patches that grew thicker, and the light side of bent plumes in a gust
      float broad = tn(p * .013 + 5.) * .4 + tn(p * .04) * .35 + tn(p * .13 + 9.) * .25, mid = tn(p * .33 + 2.), tuft = tn(p * .8) * .5 + tn(p * 2.1 + 4.) * .5, tip = tn(p * vec2(5.2, 7.4) + 11.) * .6 + tn(p * 13.) * .4;
      float relief = mix(.5, tuft * .55 + tip * .45, .35 + .65 * fine), bend = gust(p, uT);
      vec3 col = mix(uBlade, uPlume, uHead * smoothstep(.3, .62, tip * fine + .5 * (1. - fine) + .25 * (broad - .5)));
      col *= (.42 + .95 * relief) * (.42 + .75 * broad + .3 * mid) * (1. + .07 * bend);
      diffuseColor.rgb = col; } }`);
};
const cardShader = U => sh => {
  Object.assign(sh.uniforms, U);
  sh.vertexShader = 'varying float vUp;\nuniform float uT;\n' + GUST + sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
  vMapUv.x = position.x * length(instanceMatrix[0].xyz) / 4. + fract(instanceMatrix[3].x * .371 + instanceMatrix[3].z * .137);`).replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0., 1., 0.);')
    .replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = normalMatrix * vec3(0., 1., 0.);')
    .replace('#include <project_vertex>', `vUp = position.y;
  vec4 rAt = modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.), rPos = modelMatrix * instanceMatrix * vec4(transformed, 1.);
  rPos.xyz = mix(rPos.xyz, rAt.xyz, smoothstep(${(CARD_R - 7).toFixed(1)}, ${CARD_R.toFixed(1)}, distance(rAt.xz, cameraPosition.xz)));
  float rBend = gust(instanceMatrix[3].xz, uT) * position.y * position.y; rPos.xz += vec2(.16, .1) * (rBend + .4 * position.y * position.y);
  vec4 mvPosition = viewMatrix * rPos; gl_Position = projectionMatrix * mvPosition;`);
  sh.fragmentShader = 'varying float vUp;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.rgb *= .3 + .8 * vUp;')
    .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);')
    .replace('#include <alphatest_fragment>', 'vec2 rPix = fwidth(vMapUv * vec2(' + `${PIC_W * PIC}., ${PIC_H * PIC}.` + ')); diffuseColor.a *= 1. + .28 * max(0., .5 * log2(max(dot(rPix, rPix), 1.)));\n#include <alphatest_fragment>');
};

export function make(L) {
  const { THREE, pip } = L;
  const { min: Mmin, max: Mmax, hypot: Mhypot, floor: Mfloor, ceil: Mceil, round: Mround, abs: Mabs } = Math;
  const box = P => { const b = [Infinity, Infinity, -Infinity, -Infinity]; for (let i = 0; i < P.length; i += 2) { b[0] = Mmin(b[0], P[i]); b[1] = Mmin(b[1], P[i + 1]); b[2] = Mmax(b[2], P[i]); b[3] = Mmax(b[3], P[i + 1]); } return b; };
  const row = WETLANDS.find(w => w[0] === 'suncheonman'), all = row[1].map(box), C = [Mround((Mmin(...all.map(b => b[0])) + Mmax(...all.map(b => b[2]))) / 2), Mround((Mmin(...all.map(b => b[1])) + Mmax(...all.map(b => b[3]))) / 2)];
  const loc = P => P.map((v, i) => v - C[i % 2]);
  // Ragged rounds, never one inside another bed
  const clump = ([x, z, r], k) => Array.from({ length: 16 }, (_, i) => { const a = i / 16 * 2 * Math.PI, q = r * (0.82 + 0.32 * hash(i, k)); return [x + Math.cos(a) * q, z + Math.sin(a) * q]; }).flat();
  // The outer edge on the mud wanders a little between the mapped corners
  const ragged = P => { const out = []; for (let i = 0; i < P.length; i += 2) { const x = P[i], z = P[i + 1], dx = P[(i + 2) % P.length] - x, dz = P[(i + 3) % P.length] - z, l = Mhypot(dx, dz), n = Mceil(l / 14); for (let k = 0; k < n; k++) { const e = k ? 5 * (hash(i, k) - 0.5) : 0; out.push(x + dx * k / n - dz / l * e, z + dz * k / n + dx / l * e); } } return out; };
  // [ring, box, on the flat]
  const beds = [...row[1].map(P => [P, 0]), ...row[2].map(P => [ragged(P), 1]), ...CLUMPS.map((c, k) => [clump(c, k), 1])].map(([P, f]) => { const Q = loc(P); return [Q, box(Q), f]; });
  const water = row[3].map(P => { const Q = loc(P); return [Q, box(Q)]; }), site = { id: row[0], centre: C, beds };
  // Walks and dike roads by 40 m squares: [ax, az, bx, bz]
  const B = 40, ways = new Map();
  for (const W of [...row[4], ...row[6]].map(loc)) for (let i = 0; i + 3 < W.length; i += 2) {
    const s = W.slice(i, i + 4); if (Mhypot(s[2] - s[0], s[3] - s[1]) < 0.05) continue;
    for (let u = Mfloor((Mmin(s[0], s[2]) - 12) / B); u <= Mfloor((Mmax(s[0], s[2]) + 12) / B); u++) for (let v = Mfloor((Mmin(s[1], s[3]) - 12) / B); v <= Mfloor((Mmax(s[1], s[3]) + 12) / B); v++) { const k = u + ',' + v; if (!ways.has(k)) ways.set(k, []); ways.get(k).push(s); }
  }
  // Metres from the nearest walk, positive on its left; 99 where none is near
  const walkAt = (x, z) => {
    let m = 99;
    for (const [a, b, c, d] of ways.get(Mfloor(x / B) + ',' + Mfloor(z / B)) || []) { const u = c - a, v = d - b, t = Mmax(0, Mmin(1, ((x - a) * u + (z - b) * v) / (u * u + v * v))), e = Mhypot(x - a - t * u, z - b - t * v); if (e < Mabs(m)) m = (u * (z - b) - v * (x - a)) < 0 ? -e : e; }
    return m;
  };
  const inWater = (x, z) => water.some(([P, b]) => x > b[0] && x < b[2] && z > b[1] && z < b[3] && pip(x, z, P));
  // The mapped rivers run over the flat at high water, reeds stand in it
  const stands = (x, z, flat) => !!flat || !inWater(x, z);
  // Triangles [[x, y, z, a, b, kind] * 3] of the tops and walls. free(x, z): no street, no building
  function* topSteps(H, free, tall = 1) {
    const out = [], tri = (A, B2, D) => { const s = (B2[2] - A[2]) * (D[0] - A[0]) - (B2[0] - A[0]) * (D[2] - A[2]); if (Mabs(s) > 0.04) out.push(s > 0 ? [A, B2, D] : [A, D, B2]); };
    const wall = (ax, az, bx, bz, along) => { const l = Mhypot(bx - ax, bz - az), n = Mceil(l / 10); for (let k = 0; k < n; k++) {
      const [a, b, c, d] = [k / n, (k + 1) / n].flatMap(t => { const x = ax + (bx - ax) * t, z = az + (bz - az) * t, g = H(x, z); return [[x, g - 0.3, z, along + l * t, 0, 1], [x, g + tallOf(x, z) * tall, z, along + l * t, 1, 1]]; });
      if (Mabs(walkAt((a[0] + c[0]) / 2, (a[2] + c[2]) / 2)) > 4) out.push([a, c, b], [b, c, d]); } };
    for (const [P, [x0, z0, x1, z1], flat] of beds) {
      const open = (a, b, s) => ![[0.5, 0.5], [0.15, 0.15], [0.85, 0.85]].some(([u, v]) => { const x = a + s * u, z = b + s * v; return stands(x, z, flat); }) || !free(a + s / 2, b + s / 2), cell = (a, b, s) => {
        const Q = clipBox(P, a, b, a + s, b + s), pts = [];
        for (let k = 0; k < Q.length; k += 2) if (!pts.length || Mhypot(Q[k] - pts.at(-1)[0], Q[k + 1] - pts.at(-1)[1]) > 0.02) pts.push([Q[k], Q[k + 1]]);
        if (pts.length < 3 || open(a, b, s)) return;
        const V = pts.map(([x, z]) => [x, H(x, z) + tallOf(x, z) * tall, z, walkAt(x, z), 0, 0]);
        for (const [i, j, k] of ears(pts)) tri(V[i], V[j], V[k]);
        // A wall where the next cell stands open
        for (const [u, v, ex, ez, fx, fz] of [[-1, 0, 0, 0, 0, 1], [1, 0, 1, 0, 1, 1], [0, -1, 0, 0, 1, 0], [0, 1, 0, 1, 1, 1]]) { const m = [a + s * (0.5 + u * 0.5), b + s * (0.5 + v * 0.5)]; if (pip(m[0], m[1], P) && open(a + u * s, b + v * s, s)) wall(a + ex * s, b + ez * s, a + fx * s, b + fz * s, a + b); }
      };
      const S = flat ? WIDE : CELL;
      for (let b = Mfloor(z0 / S) * S; b < z1; b += S) for (let a = Mfloor(x0 / S) * S; a < x1; a += S) {
        yield;
        if (!flat && Mabs(walkAt(a + S / 2, b + S / 2)) < S) for (let k = 0; k < 4; k++) cell(a + (k & 1) * FINE, b + (k >> 1) * FINE, FINE); else cell(a, b, S);
      }
      let along = 0;
      for (let i = 0, j = P.length - 2; i < P.length; j = i, i += 2) { const mx = (P[i] + P[j]) / 2, mz = (P[i + 1] + P[j + 1]) / 2; if (stands(mx, mz, flat) && free(mx, mz)) wall(P[j], P[j + 1], P[i], P[i + 1], along); along += Mhypot(P[i] - P[j], P[i + 1] - P[j + 1]); yield; }
    }
    return out;
  }
  // Cards [x, z, yaw, width, height] of one TILE m tile
  const TILE = 16;
  function cardsOf(i, j, free, tall = 1) {
    const out = [], x0 = i * TILE, z0 = j * TILE, near = beds.filter(([, b]) => b[0] < x0 + TILE && b[2] > x0 && b[1] < z0 + TILE && b[3] > z0);
    if (!near.length) return out;
    for (let v = Mceil(z0 / STEP); v * STEP < z0 + TILE; v++) for (let u = Mceil(x0 / STEP); u * STEP < x0 + TILE; u++) {
      const s = hash(u, v), t = hash(v + 91, u - 17), x = (u + (s - 0.5) * 0.95) * STEP, z = (v + (t - 0.5) * 0.95) * STEP;
      if (Mabs(walkAt(x, z)) < SLIT + 0.35 || !near.some(([P, , flat]) => pip(x, z, P) && stands(x, z, flat)) || !free(x, z)) continue;
      out.push([x, z, 6.283 * hash(u + 7, v + 3), 1.35 + 0.6 * t, tallOf(x, z) * tall * (1.06 + 0.22 * s)]);
    }
    return out;
  }

  function create(o, day = new URLSearchParams(globalThis.location?.search || '').get('season')) {
    const { scene, streamer } = o, [cx, cz] = C, H = (x, z) => Mmax(-0.2, o.heightAt(x + cx, z + cz));
    const s = reedSeason({ spring: 110, blossom: 100, summer: 210, autumn: 295, bare: 355, winter: 355 }[day] ?? today()), { blade, plume } = reedColours(s), lin = c => ({ value: new THREE.Vector3(...c.map(v => (v / 255) ** 2.2)) });
    const uT = { value: 0 }, topMat = new THREE.MeshLambertMaterial({ side: 2 }), cardMat = new THREE.MeshLambertMaterial({ side: 2, alphaTest: 0.42 });
    topMat.onBeforeCompile = topShader({ uT, uBlade: lin(blade), uPlume: lin(plume), uHead: { value: s.plume } }); topMat.customProgramCacheKey = () => 'reed-top';
    cardMat.onBeforeCompile = cardShader({ uT }); cardMat.customProgramCacheKey = () => 'reed-cards';
    const cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0]), 3)); cg.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]), 3)); cg.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2)); cg.setIndex([0, 1, 2, 0, 2, 3]);
    const top = new THREE.InstancedMesh(new THREE.BufferGeometry(), topMat, 1), cards = new THREE.InstancedMesh(cg, cardMat, CARD_MAX);
    top.name = 'reed-top'; cards.name = 'reed-cards'; cards.count = 0; top.setMatrixAt(0, new THREE.Matrix4());
    for (const m of [top, cards]) { m.position.set(cx, 0, cz); m.updateMatrixWorld(); m.visible = false; m.receiveShadow = true; scene.add(m); }
    const cells = new Set(); for (const [P] of beds) for (let i = 0; i < P.length; i += 2) cells.add(Mfloor((P[i] + cx) / 500) + ',' + Mfloor((P[i + 1] + cz) / 500));
    const chunks = [...cells], land = grounds(o, L, chunks, 1), free = (x, z) => land.free(x + cx, z + cz);
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), tiles = new Map();
    // What the beds stand on. Tiles far off may be missing: those beds follow when they arrive
    const state = () => { let t = land.state(), n = 0; for (const [P] of beds) for (let i = 0; i < P.length; i += 8) if (streamer.hasTerrainAt(P[i] + cx, P[i + 1] + cz)) { n++; t += Mround(H(P[i], P[i + 1]) * 5) + ','; } else t += '-,'; return n ? t : null; };
    function* pack(T) {
      // Corners that agree are kept once. All are lit from above, walls too, or one side of each bed would be black
      const n = T.length, at = new Map(), pos = [], att = [], idx = new Uint32Array(n * 3); let k = 0;
      for (const t of T) { if (k % 300 === 0) yield; for (const v of t) { const q = `${Mround(v[0] * 50)},${Mround(v[2] * 50)},${Mround(v[1] * 50)},${v[5]},${v[5] ? Mround(v[3] * 20) : v[3] > 0}`; let i = at.get(q); if (i === undefined) { at.set(q, i = pos.length / 3); pos.push(v[0], v[1], v[2]); att.push(v[3], v[4], v[5]); } idx[k++] = i; } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('aAt', new THREE.BufferAttribute(new Float32Array(att), 3)); g.setIndex(new THREE.BufferAttribute(idx, 1));
      top.geometry.dispose(); top.geometry = g; top.visible = n > 0; if (n) top.computeBoundingSphere();
    }
    // New tiles of cards are laid out in slices, then all cards near (x, z) are written at once
    function* cardSteps(x, z) {
      const a = Mfloor((x - CARD_R) / TILE), b = Mfloor((x + CARD_R) / TILE), c = Mfloor((z - CARD_R) / TILE), d = Mfloor((z + CARD_R) / TILE), near = [];
      for (const k of tiles.keys()) { const [i, j] = k.split(','); if (i < a - 1 || i > b + 1 || j < c - 1 || j > d + 1) tiles.delete(k); }
      for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) { const k = i + ',' + j; let t = tiles.get(k); if (!t) { tiles.set(k, t = cardsOf(i, j, free, s.h).map(q => [...q, H(q[0], q[1])])); yield; } near.push(t); }
      let n = 0;
      for (const t of near) for (const [px, pz, yaw, w, h, y] of t) { if (n >= CARD_MAX || (px - x) ** 2 + (pz - z) ** 2 > (CARD_R + 4) ** 2) continue; cards.setMatrixAt(n++, M4.compose(V.set(px, y - 0.12, pz), Q.setFromAxisAngle(UP, yaw), S.set(w, h, 1))); }
      cards.count = n; cards.visible = n > 0 && !!cardMat.map; cards.instanceMatrix.needsUpdate = true; if (n) cards.computeBoundingSphere();
    }
    let was = null, next = null, check = Infinity, job = null, laying = null, hx = Infinity, hz = Infinity, cv = globalThis.document?.createElement('canvas'), pic = null;
    if (cv) { cv.width = PIC_W * PIC; cv.height = PIC_H * PIC; pic = paint(cv, s); }
    const slice = g => { const end = performance.now() + 2; let r; do r = g.next(); while (!r.done && performance.now() < end); return r; };
    return {
      id: site.id, top, cards, get busy() { return was === null || !!job || !!pic || !!laying; },
      update(dt, p) {
        if (!p) return;
        uT.value = (uT.value + dt) % 3600; check += dt;
        if (pic) { if (slice(pic).done) { pic = null; const t = new THREE.CanvasTexture(cv); t.colorSpace = 'srgb'; t.wrapS = 1000; t.anisotropy = 4; cardMat.map = t; cardMat.needsUpdate = true; hx = Infinity; } return; }
        if (job) { const r = slice(job); if (r.done) { job = laying = null; was = next; tiles.clear(); hx = Infinity; } return; }
        if (check > 1.5) {
          check = 0; next = state();
          if (next !== was) { if (next === null) { was = null; top.visible = cards.visible = false; } else { land.refresh(); job = (function* () { yield* pack(yield* topSteps(H, free, s.h)); })(); return; } }
        }
        if (laying) { if (slice(laying).done) laying = null; }
        else if (was && Mhypot(p.x - hx, p.z - hz) > 4) { hx = p.x; hz = p.z; laying = cardSteps(hx - cx, hz - cz); }
      },
      dispose() { job = pic = laying = null; cardMat.map?.dispose(); for (const m of [top, cards]) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); m.dispose(); } tiles.clear(); },
    };
  }
  return { site, topSteps, cardsOf, walkAt, inWater, TILE, create };
}
