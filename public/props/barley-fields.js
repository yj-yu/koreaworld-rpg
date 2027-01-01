// Barley fields of Hagwon farm in Gochang, in the state of the day of the year: drilled rows of short green through the winter, a green swell in April and
//   May, gold in June, then buckwheat in white flower in September. Outlines and walks: barley-fields-data.js (scripts/bake-barley-fields.mjs).
// Two meshes, only near the farm:
//   barley-top: the ground of the fields with its rows and the bare walks (10 m grid), which rises to the top of the crop beyond the cards
//   barley-cards: within CARD_R m upright cards of one painted picture that sway
// The edge of the fields and the walks are distances in a small picture (GRID m a pixel), so the grid need not be cut to them.
// ESTIMATED: which field grows what (all the same), direction of the rows (longest side), dates to the week, heights, colours. No collider.
// Out-of-bundle module: public/props/small-parks.js creates it near the farm (BARLEY_ON) and disposes it farther out (BARLEY_OFF)
import { BARLEY } from './barley-fields-data.js';
import { NOISE } from './field-kit.js';
export { BARLEY };
export const CELL = 10, GRID = 2, REACH = 8, CARD_R = 24, CARD_MAX = 5400, STEP = 0.66;
// Short crop: tufts on the rows, smaller, closer together and only this near
const SHORT = 0.2, SHORT_R = 10, SHORT_STEP = 0.24;

const { min, max, hypot, floor, ceil, round, abs, PI, atan2, cos, sin } = Math;
const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const ramp = (a, b, v) => max(0, min(1, (v - a) / (b - a))), mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
/** The crop on day d of the year: { buck: buckwheat or barley, h metres, cover, ear, gold, bloom: 0 to 1 }. Sown in late October, cut about 8 June; buckwheat from
 *  the middle of August, in flower through September, cut in the middle of October */
export function cropOn(d) {
  if (d >= 160 && d < 222) return { buck: false, h: 0.07, cover: 0.3 - 0.1 * ramp(160, 222, d), ear: 0, gold: 1, bloom: 0 }; // stubble
  if (d >= 222 && d < 292) return { buck: true, h: 0.06 + 0.54 * ramp(224, 250, d), cover: ramp(222, 240, d), ear: 0, gold: 0.5 * ramp(276, 292, d), bloom: ramp(242, 254, d) * (1 - ramp(276, 290, d)) };
  const t = d >= 292 ? d - 365 : d; // days from the new year
  return { buck: false, h: 0.02 + 0.12 * ramp(-65, -25, t) + 0.2 * ramp(48, 88, t) + 0.57 * ramp(86, 122, t), cover: 0.5 * ramp(-65, -20, t) + 0.5 * ramp(40, 88, t), ear: ramp(103, 116, t), gold: ramp(132, 152, t), bloom: 0 };
}
/** Colours (sRGB, 0 to 255): leaves, what stands at the top (ears or flowers), the red earth of Gochang */
export function coloursOf(c, d) {
  const leaf = c.buck ? [92, 122, 58] : mix([84, 108, 56], [92, 138, 48], ramp(45, 95, d < 160 ? d : 0));
  return { leaf: mix(leaf, [196, 164, 98], c.gold), top: c.buck ? mix(mix(leaf, [150, 92, 62], c.gold), [222, 220, 206], c.bloom) : mix(mix(leaf, [106, 138, 58], c.ear), [208, 174, 102], c.gold), soil: [138, 104, 78] };
}
const today = () => { const d = new Date(Date.now() + 324e5); return floor((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 864e5); };

// 2.7 m of the crop that repeats sideways, painted in slices
const PIC_W = 768, PIC_H = 256;
function* paint(cv, c, { leaf, top }) {
  const W = PIC_W, H = PIC_H, g = cv.getContext('2d'); let k = 0;
  const r = () => hash(++k, 71), rgb = (q, l, a = 1) => `rgba(${q.map(v => min(255, v * l) | 0).join()},${a})`, each = f => { for (const o of [-W, 0, W]) { g.save(); g.translate(o, 0); f(); g.restore(); } };
  g.fillStyle = rgb(leaf, c.h < SHORT ? 1 : 0.7, 0.1); g.fillRect(0, 0, W, H);
  if (c.h < SHORT) { // three tufts side by side, a card shows one
    for (let i = 0; i < 81; i++) {
      const m = 128 + 256 * floor(i / 27), a = (r() - 0.5) * 2, bx = m + a * 34, ex = m + a * 104 + (r() - 0.5) * 24, ey = H * (0.1 + 0.5 * a * a + 0.3 * r()), mx = bx + (ex - bx) * 0.3, my = ey + (H - ey) * 0.25 - 26 * abs(a), w = 7 + 4 * r();
      g.fillStyle = rgb(leaf, 0.74 + 0.5 * r()); g.beginPath(); g.moveTo(bx - w, H); g.quadraticCurveTo(mx - w * 0.6, my, ex, ey); g.quadraticCurveTo(mx + w, my + 6, bx + w, H); g.fill();
    }
    return;
  }
  const heads = max(c.ear, c.bloom), N = 230;
  for (let i = 0; i < N; i++) {
    const t = i / N, x = r() * W, tall = H * (c.buck ? 0.34 + 0.56 * r() ** 1.4 : 0.42 + 0.24 * r()), lean = (r() - 0.4) * 34, l = (0.5 + 0.5 * t) * (0.86 + 0.3 * r()), at = u => [x + lean * u * u, H - tall * u];
    const blades = Array.from({ length: 5 }, (_, j) => [0.12 + 0.16 * j, r() < 0.5 ? -1 : 1, 0.6 + 0.7 * r(), r()]), Q = Array.from({ length: 40 }, r), headed = r() < heads;
    each(() => {
      g.strokeStyle = rgb(c.buck ? mix(leaf, [150, 70, 60], 0.45) : leaf, l * 0.9); g.lineWidth = c.buck ? 2.6 : 2;
      g.beginPath(); g.moveTo(x, H); g.quadraticCurveTo(...at(0.5), ...at(1)); g.stroke();
      for (const [u, side, size, q] of blades) {
        const [bx, by] = at(u); g.fillStyle = rgb(leaf, l * (0.75 + 0.5 * q));
        if (c.buck) { g.beginPath(); g.ellipse(bx + side * 11 * size, by - 6, 12 * size, 7.5 * size, side * -0.5, 0, 2 * PI); g.fill(); continue; }
        const len = 74 * size, ex = bx + side * len * 0.5, ey = by - len * (0.75 - 0.6 * q), mx = bx + side * len * 0.18, my = by - len * 0.7, w = 2.6;
        g.beginPath(); g.moveTo(bx - w / 2, by); g.quadraticCurveTo(mx, my - w, ex, ey); g.quadraticCurveTo(mx + w, my + w, bx + w / 2, by); g.fill();
      }
      if (!headed) return;
      const [px, py] = at(1);
      // Loose sprays of small flowers, the largest at the tip
      if (c.buck) { for (let j = 0; j < 20; j++) { const e = j < 12 ? 0 : j < 16 ? -1 : 1, [sx, sy] = e ? at(0.78) : [px, py], w = e ? 12 : 24; g.fillStyle = rgb(top, (0.72 + 0.3 * Q[j]) * (0.8 + 0.2 * t)); g.beginPath(); g.arc(sx + e * 17 + (Q[j + 12] - 0.5) * w, sy + 5 - Q[39 - j] * (e ? 11 : 20), 1.5 + 2 * Q[j + 5], 0, 2 * PI); g.fill(); } return; }
      // An ear with grains in two rows and long beards
      const a = -PI / 2 + lean * 0.012 + (Q[0] - 0.5) * 0.5 + c.gold * 0.5 * Math.sign(lean || 1), dx = cos(a), dy = sin(a), L = 30 + 12 * Q[1];
      g.strokeStyle = rgb(mix(top, [214, 206, 136], 0.3), l, 0.7); g.lineWidth = 0.8;
      for (let j = 0; j < 10; j++) { const v = j / 10, s = j & 1 ? 1 : -1; g.beginPath(); g.moveTo(px + dx * L * v, py + dy * L * v); g.lineTo(px + dx * (L * v + 42) - dy * s * (4 + 9 * Q[j + 2]), py + dy * (L * v + 42) + dx * s * (4 + 9 * Q[j + 2])); g.stroke(); }
      for (let j = 0; j < 12; j++) { const v = j / 12, s = j & 1 ? 2.4 : -2.4; g.fillStyle = rgb(top, l * (0.8 + 0.4 * Q[j + 16])); g.beginPath(); g.ellipse(px + dx * L * v - dy * s, py + dy * L * v + dx * s, 4.6, 2.5, a, 0, 2 * PI); g.fill(); }
    });
    if (i % 16 === 15) yield;
  }
}

// Gusts that run over the fields. p: metres from the middle of the farm
const GUST = 'float gust(vec2 p, float t) { return sin(dot(p, vec2(.13, .08)) - t * 1.3 + 2.4 * sin(dot(p, vec2(-.023, .037)))) * .6 + sin(dot(p, vec2(.37, -.21)) - t * 2.2) * .4; }\n';
// aRow: rows across
const topShader = U => sh => {
  Object.assign(sh.uniforms, U);
  sh.vertexShader = 'attribute float aRow;\nvarying float vRow;\nvarying vec3 vGo;\nuniform float uH;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  vRow = aRow; float bFar = length((modelViewMatrix * vec4(position, 1.)).xyz); vGo = vec3(position.xz, bFar);
  transformed.y += clamp(bFar * .004, .05, .8) + .8 * uH * smoothstep(${(CARD_R - 13).toFixed(1)}, ${(CARD_R + 4).toFixed(1)}, bFar);`);
  sh.fragmentShader = 'varying float vRow;\nvarying vec3 vGo;\nuniform sampler2D uEdge;\nuniform vec4 uBox;\nuniform vec3 uLeaf, uTop, uSoil;\nuniform float uT, uH, uCover, uHead;\n' + NOISE + GUST + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  { vec2 p = vGo.xy, e = texture2D(uEdge, (p - uBox.xy) * uBox.zw).rg * ${(2 * REACH).toFixed(1)} - ${REACH.toFixed(1)};
    float rag = tn(p * 1.7) - .5, fine = 1. - smoothstep(40., 160., vGo.z), fw = fwidth(vRow), rows = 1. - smoothstep(.35, .9, fw);
    if (e.x < rag * .7) discard;
    float broad = tn(p * .011 + 3.) * .45 + tn(p * .045) * .35 + tn(p * .16 + 9.) * .2, clod = tn(p * 5.) * .4 + tn(p * 14.) * .3 + tn(p * 41.) * .3;
    vec3 earth = uSoil * (.62 + .4 * broad + .34 * mix(.5, clod, fine));
    {
      // Drilled rows that close as the crop grows, thinner on the knolls, and the wheel marks every 12 m
      float grown = clamp(uCover * (.72 + .56 * broad), 0., 1.), d = abs(fract(vRow) - .5) * 2., row = 1. - smoothstep(grown - .3 - fw, grown + .14 + fw, d + (tn(p * 9.) - .5) * .5 + (tn(p * 27.) - .5) * .7);
      float green = mix(grown, row, rows * fine); green = mix(green, 1., smoothstep(.85, 1., uCover) * .85);
      float mark = abs(fract(vRow / 48.) - .5) * 48.; green *= 1. - .45 * (1. - smoothstep(.7, 1.6 + fw, abs(mark - 3.6)));
      float tuft = tn(p * 1.3) * .5 + tn(p * 3.7 + 4.) * .5, tip = tn(p * 11.), relief = mix(.5, tuft * .5 + tip * .5, .3 + .7 * fine), tall = smoothstep(.15, .7, uH);
      float near = tall * (1. - smoothstep(${(CARD_R - 13).toFixed(1)}, ${(CARD_R + 2).toFixed(1)}, vGo.z)); // between the cards: the shade at the foot of the crop
      vec3 crop = mix(uLeaf, uTop, (1. - near) * uHead * smoothstep(.2, .6, mix(.5, tip, fine) + .3 * (broad - .3))) * (.62 + .55 * broad) * mix(1., .5 + relief, .35 + .65 * tall) * (1. + .13 * tall * gust(p, uT));
      green *= smoothstep(-.1, .15 + fw, e.y - rag * .5); crop *= mix(1. - .14 * tall, .34, near); diffuseColor.rgb = mix((1. - .45 * near * green) * earth * (1.12 - .12 * smoothstep(-.3, .3, e.y)), crop, green); } }`);
};
const cardShader = U => sh => {
  Object.assign(sh.uniforms, U);
  sh.vertexShader = 'varying vec3 vUp;\nuniform float uT, uH, uR;\n' + GUST + sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>
  float bPick = fract(instanceMatrix[3].x * .371 + instanceMatrix[3].z * .137);
  vMapUv.x = uR < 20. ? (position.x + .5 + floor(bPick * 3.)) / 3. : position.x * length(instanceMatrix[0].xyz) / 2.7 + bPick;`).replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3(0., 1., 0.);')
    .replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = normalMatrix * vec3(0., 1., 0.);')
    .replace('#include <project_vertex>', `vec4 bAt = modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.), bPos = modelMatrix * instanceMatrix * vec4(transformed, 1.);
  bPos.xyz = mix(bPos.xyz, bAt.xyz, smoothstep(uR * .75, uR, distance(bAt.xz, cameraPosition.xz)));
  float bGust = gust(instanceMatrix[3].xz, uT), bBend = (bGust + .5) * position.y * position.y * uH; bPos.xz += vec2(.2, .12) * bBend; float bTall = smoothstep(.15, .7, uH); vUp = vec3(position.y, (1. + .13 * bTall * bGust) * (.86 + .28 * fract(instanceMatrix[3].x * 3.7 + instanceMatrix[3].z * 1.9)), bTall);
  vec4 mvPosition = viewMatrix * bPos; gl_Position = projectionMatrix * mvPosition;`);
  sh.fragmentShader = 'varying vec3 vUp;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n  diffuseColor.rgb *= mix(.8 + .3 * vUp.x, .38 + .72 * vUp.x, vUp.z) * vUp.y;')
    .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n  normal = normalize(vNormal);')
    .replace('#include <alphatest_fragment>', `vec2 bPix = fwidth(vMapUv * vec2(${PIC_W}., ${PIC_H}.)); diffuseColor.a *= 1. + .3 * max(0., .5 * log2(max(dot(bPix, bPix), 1.)));\n#include <alphatest_fragment>`);
};

export function make(L) {
  const { THREE, pip } = L;
  const segD = (x, z, ax, az, bx, bz) => { const dx = bx - ax, dz = bz - az, t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return hypot(x - ax - t * dx, z - az - t * dz); };
  // Row number across the rows, which run along the longest side: 4 rows a metre
  const rowsOf = P => { let best = 0, a = 0; for (let i = 0; i < P.length; i += 2) { const dx = P[(i + 2) % P.length] - P[i], dz = P[(i + 3) % P.length] - P[i + 1], l = hypot(dx, dz); if (l > best) { best = l; a = atan2(dz, dx); } } return [a, -sin(a) * 4, cos(a) * 4]; };
  /** Distances of the site on a grid: { x0, z0, nx, nz, d: [into the nearest field, off the nearest walk] a pixel, 0 to 255 for -REACH to REACH m }. A generator */
  function* edges([, , fields, walks, hw]) {
    const all = fields.flat(), xs = all.filter((_, i) => !(i & 1)), zs = all.filter((_, i) => i & 1), x0 = min(...xs) - REACH, z0 = min(...zs) - REACH, nx = ceil((max(...xs) + REACH - x0) / GRID) + 1, nz = ceil((max(...zs) + REACH - z0) / GRID) + 1;
    const near = new Float32Array(nx * nz).fill(REACH), walk = new Float32Array(nx * nz).fill(REACH), d = new Uint8Array(nx * nz * 2), at = i => x0 + i * GRID, to = j => z0 + j * GRID;
    const line = (A, Q, closed) => { for (let k = 0; k + (closed ? 0 : 3) < Q.length; k += 2) {
      const a = Q[k], b = Q[k + 1], c = Q[(k + 2) % Q.length], e = Q[(k + 3) % Q.length];
      for (let j = max(0, floor((min(b, e) - REACH - z0) / GRID)); j <= min(nz - 1, ceil((max(b, e) + REACH - z0) / GRID)); j++) for (let i = max(0, floor((min(a, c) - REACH - x0) / GRID)); i <= min(nx - 1, ceil((max(a, c) + REACH - x0) / GRID)); i++) A[j * nx + i] = min(A[j * nx + i], segD(at(i), to(j), a, b, c, e));
    } };
    for (const P of fields) { line(near, P, true); yield; } for (const W of walks) { line(walk, W, false); yield; }
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) { const k = j * nx + i, s = fields.some(P => pip(at(i), to(j), P)) ? 1 : -1; d[k * 2] = round((s * near[k] / REACH + 1) * 127.5); d[k * 2 + 1] = round((min(REACH, walk[k] - hw) / REACH + 1) * 127.5); }
      if (j % 8 === 7) yield;
    }
    return { x0, z0, nx, nz, d };
  }
  /** [into the field, off the walk] in metres at a point */
  const edgeAt = (E, x, z) => { const u = (x - E.x0) / GRID, v = (z - E.z0) / GRID, i = floor(u), j = floor(v); if (i < 0 || j < 0 || i >= E.nx - 1 || j >= E.nz - 1) return [-REACH, REACH]; const a = u - i, b = v - j, g = (p, q, c) => E.d[((j + q) * E.nx + i + p) * 2 + c]; return [0, 1].map(c => (((g(0, 0, c) * (1 - a) + g(1, 0, c) * a) * (1 - b) + (g(0, 1, c) * (1 - a) + g(1, 1, c) * a) * b) / 127.5 - 1) * REACH); };
  /** The grid over the fields: { pos [x, z, row] a corner, idx }. A generator */
  function* layout([, [cx, cz], fields], E) {
    const pos = [], idx = [], at = new Map(), rows = fields.map(rowsOf), boxes = fields.map(P => { const b = [1e9, 1e9, -1e9, -1e9]; P.forEach((v, i) => { b[i & 1] = min(b[i & 1], v); b[2 + (i & 1)] = max(b[2 + (i & 1)], v); }); return b; });
    const push = (x, z, r) => { pos.push(x, z, r); return pos.length / 3 - 1; };
    for (let b = floor((E.z0 + cz) / CELL) * CELL - cz; b < E.z0 + E.nz * GRID; b += CELL) { yield; for (let a = floor((E.x0 + cx) / CELL) * CELL - cx; a < E.x0 + E.nx * GRID; a += CELL) {
      let most = -REACH; for (let k = 0; k < 9; k++) most = max(most, edgeAt(E, a + (k % 3) * CELL / 2, b + floor(k / 3) * CELL / 2)[0]);
      if (most < -0.6) continue;
      // The field of the cell: the one that holds its middle, or the nearest
      const mx = a + CELL / 2, mz = b + CELL / 2; let f = 0, best = Infinity;
      fields.forEach((P, k) => { const [p, q, r, s] = boxes[k]; if (mx < p - 12 || mx > r + 12 || mz < q - 12 || mz > s + 12) return; let d = Infinity; if (pip(mx, mz, P)) d = -1; else for (let i = 0; i < P.length; i += 2) d = min(d, segD(mx, mz, P[i], P[i + 1], P[(i + 2) % P.length], P[(i + 3) % P.length])); if (d < best) { best = d; f = k; } });
      const [, sx, sz] = rows[f], V = [[a, b], [a + CELL, b], [a, b + CELL], [a + CELL, b + CELL]].map(([x, z]) => { const k = f + ',' + round(x) + ',' + round(z); if (!at.has(k)) at.set(k, push(x, z, x * sx + z * sz)); return at.get(k); });
      idx.push(V[0], V[2], V[1], V[1], V[2], V[3]);
    } }
    return { pos, idx };
  }
  const TILE = 8;
  /** Cards [x, z, yaw, width, height] of a TILE m tile */
  function cardsOf(site, E, c, i, j) {
    const out = [], x0 = i * TILE, z0 = j * TILE;
    if (edgeAt(E, x0 + TILE / 2, z0 + TILE / 2)[0] < -TILE * 0.8) return out;
    const f = site[2].findIndex(P => pip(x0 + TILE / 2, z0 + TILE / 2, P)), [, sx, sz] = rowsOf(site[2][max(0, f)]), short = c.h < SHORT, S = short ? SHORT_STEP : STEP;
    for (let v = ceil(z0 / S); v * S < z0 + TILE; v++) for (let u = ceil(x0 / S); u * S < x0 + TILE; u++) {
      const s = hash(u, v), t = hash(v + 91, u - 17); let x = (u + (s - 0.5) * 0.9) * S, z = (v + (t - 0.5) * 0.9) * S;
      if (short) { const r = x * sx + z * sz, off = (floor(r) + 0.5 - r) / 16; x += sx * off; z += sz * off; } // short crop stands on its row
      const [e, w] = edgeAt(E, x, z);
      if (e < 0.35 || w < 0.4 || hash(u - 5, v + 40) > c.cover * 1.25) continue;
      out.push([x, z, 6.283 * hash(u + 7, v + 3), short ? 0.24 + 0.12 * t : 1.05 + 0.5 * t, c.h * (c.buck ? 0.8 + 0.6 * s : 1.05 + 0.3 * s) * (0.75 + 0.25 * min(1, e / 1.5))]);
    }
    return out;
  }
  const siteNear = (p, reach) => p ? BARLEY.find(([, [x, z]]) => hypot(p.x - x, p.z - z) < reach) || null : null;

  function create(o, site, day = new URLSearchParams(globalThis.location?.search || '').get('season')) {
    const { scene, streamer } = o, [cx, cz] = site[1], H = (x, z) => o.heightAt(x + cx, z + cz), d = { spring: 122, blossom: 100, summer: 150, autumn: 262, bare: 355, winter: 355 }[day] ?? today();
    const c = cropOn(d), q = coloursOf(c, d), lin = v => ({ value: new THREE.Vector3(...v.map(k => (k / 255) ** 2.2)) }), R0 = c.h < SHORT ? SHORT_R : CARD_R, uT = { value: 0 }, uH = { value: c.h }, uEdge = { value: null }, uBox = { value: [0, 0, 1, 1] };
    const topMat = new THREE.MeshLambertMaterial({ polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }), cardMat = new THREE.MeshLambertMaterial({ side: 2, alphaTest: 0.42 });
    topMat.onBeforeCompile = topShader({ uT, uH, uEdge, uBox, uLeaf: lin(q.leaf), uTop: lin(q.top), uSoil: lin(q.soil), uCover: { value: c.cover }, uHead: { value: max(c.ear, c.gold, c.bloom * 0.8) } }); topMat.customProgramCacheKey = () => 'barley-top';
    cardMat.onBeforeCompile = cardShader({ uT, uH, uR: { value: R0 } }); cardMat.customProgramCacheKey = () => 'barley-cards';
    const cg = new THREE.BufferGeometry(), F = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
    cg.setAttribute('position', F([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); cg.setAttribute('normal', F([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); cg.setAttribute('uv', F([0, 0, 1, 0, 1, 1, 0, 1], 2)); cg.setIndex([0, 1, 2, 0, 2, 3]);
    const top = new THREE.InstancedMesh(new THREE.BufferGeometry(), topMat, 1), cards = new THREE.InstancedMesh(cg, cardMat, CARD_MAX);
    top.name = 'barley-top'; cards.name = 'barley-cards'; cards.count = 0; top.setMatrixAt(0, new THREE.Matrix4());
    for (const m of [top, cards]) { m.position.set(cx, 0, cz); m.updateMatrixWorld(); m.visible = false; m.receiveShadow = true; scene.add(m); }
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), tiles = new Map(), doc = globalThis.document, canvas = (w, h) => { const cv = doc.createElement('canvas'); cv.width = w; cv.height = h; return cv; };
    let E = null, plan = null, was = null, check = Infinity, hx = Infinity, hz = Infinity, job = null, laying = false;
    // The state of the ground: corners of the farm by height, null while a piece is missing
    const state = () => { let t = ''; for (const P of site[2]) for (let i = 0; i < P.length; i += 4) { if (!streamer.hasTerrainAt(P[i] + cx, P[i + 1] + cz)) return null; t += round(H(P[i], P[i + 1]) * 5) + ','; } return t; };
    function* start() {
      E = yield* edges(site); plan = yield* layout(site, E); uBox.value = [E.x0 - GRID / 2, E.z0 - GRID / 2, 1 / (E.nx * GRID), 1 / (E.nz * GRID)]; yield;
      if (!doc) return;
      const cv = canvas(E.nx, E.nz), g = cv.getContext('2d'), I = g.createImageData(E.nx, E.nz); for (let i = 0; i < E.nx * E.nz; i++) { I.data[i * 4] = E.d[i * 2]; I.data[i * 4 + 1] = E.d[i * 2 + 1]; I.data[i * 4 + 3] = 255; } g.putImageData(I, 0, 0);
      const t = new THREE.CanvasTexture(cv); t.flipY = false; t.generateMipmaps = false; t.minFilter = 1006; uEdge.value = t; yield;
      const pic = canvas(PIC_W, PIC_H); yield* paint(pic, c, q); const m = new THREE.CanvasTexture(pic); m.colorSpace = 'srgb'; m.wrapS = 1000; m.anisotropy = 4; cardMat.map = m; cardMat.needsUpdate = true;
    }
    function* ground(next) {
      const { pos, idx } = plan, n = pos.length / 3, p = new Float32Array(n * 3), row = new Float32Array(n);
      for (let i = 0; i < n; i++) { const [x, z, r] = pos.slice(i * 3, i * 3 + 3); p.set([x, H(x, z), z], i * 3); row[i] = r; if (i % 300 === 299) yield; }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('aRow', new THREE.BufferAttribute(row, 1)); g.setIndex(idx); g.computeVertexNormals();
      top.geometry.dispose(); top.geometry = g; top.computeBoundingSphere(); top.visible = true; was = next; tiles.clear(); hx = Infinity;
    }
    // New tiles are laid out in slices, then all cards near (x, z) are written at once
    function* lay(x, z) {
      const R = R0 + 3, a = floor((x - R) / TILE), b = floor((x + R) / TILE), e = floor((z - R) / TILE), f = floor((z + R) / TILE), near = []; laying = true;
      for (const k of tiles.keys()) { const [i, j] = k.split(','); if (i < a - 1 || i > b + 1 || j < e - 1 || j > f + 1) tiles.delete(k); }
      for (let j = e; j <= f; j++) for (let i = a; i <= b; i++) { const k = i + ',' + j; let t = tiles.get(k); if (!t) { tiles.set(k, t = cardsOf(site, E, c, i, j).map(v => [...v, H(v[0], v[1])])); yield; } near.push(t); }
      let n = 0;
      for (const t of near) for (const [px, pz, yaw, w, h, y] of t) { if (n >= CARD_MAX || (px - x) ** 2 + (pz - z) ** 2 > R * R) continue; cards.setMatrixAt(n++, M4.compose(V.set(px, y + 0.02, pz), Q.setFromAxisAngle(UP, yaw), S.set(w, h, 1))); }
      cards.count = n; cards.visible = n > 0; cards.instanceMatrix.needsUpdate = true; if (n) cards.computeBoundingSphere(); laying = false;
    }
    return {
      id: site[0], top, cards, crop: c, get busy() { return was === null || (!!job && !laying); },
      update(dt, p) {
        if (!p) return;
        uT.value = (uT.value + dt) % 3600; check += dt;
        if (job) { const end = performance.now() + 2; let r; do r = job.next(); while (!r.done && performance.now() < end); if (r.done) job = null; return; }
        if (!plan) { job = start(); return; }
        if (check > 1.5) { check = 0; const next = state(); if (next !== was) { if (next === null) { was = null; top.visible = cards.visible = false; } else { job = ground(next); return; } } }
        if (was && hypot(p.x - hx, p.z - hz) > 2.5) { hx = p.x; hz = p.z; job = lay(hx - cx, hz - cz); }
      },
      dispose() { job = null; uEdge.value?.dispose(); cardMat.map?.dispose(); for (const m of [top, cards]) { scene.remove(m); m.geometry.dispose(); m.material.dispose(); m.dispose(); } tiles.clear(); },
    };
  }
  return { siteNear, edges, edgeAt, layout, cardsOf, TILE, create };
}
