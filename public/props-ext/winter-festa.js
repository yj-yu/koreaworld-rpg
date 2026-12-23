// Gwanghwamun winter light festival and market (광화문 겨울 빛 축제): wooden market huts, string lights over the aisle and a tall light tree.
//   When: the 'winter-light' festival window in public/data/news/events.json (KST month-day on the news clock, the same rule the city
//   news uses), so the square shows what the news says. The booths stay up on rainy days, when the news drops the evening crowd. ?fest=1 forces it on (shots, tests), ?fest=0 off.
//   Where: the paved band of the square east of the water channel (data/gwanghwamun/layout.json: waterway x -117.6, lamp rows x -114.6 and
//   -90.5), z -862 to -768, south of the lawn (x -120.7 to -102.3, z -917.7 to -864.7) and north of the Sejong statue base. Booth count, size, spacing, the arches and the tree are estimates
//   (typical sizes of Korean winter market booths; the city publishes no layout), not a survey. No brand, logo or real stall name.
//   Drawing: 2 instanced meshes (+2 draw calls, only within SPOT.near m of the square): 0 unit boxes (walls, counters, roof slabs, Lambert +
//   instanceColor), 1 bulbs (unlit warm colour, shown when the shop glow of the environment says it is dark, like church-lights).
//   Huts are solid: one collider box each in the streamer collider extra list, removed when the festival ends or the player leaves.
//   Out of the main bundle (public/props-ext, loaded by sign-extras.js), it follows the player by itself.
export const SPOT = { x: -102, z: -815, near: 700 };
export const ROWS = [{ x: -110.5, face: 1 }, { x: -93.5, face: -1 }]; // face: +1 opens east, -1 opens west (towards the aisle)
export const Z0 = -862, Z1 = -768, PITCH = 3.4, HUT = { w: 3.0, d: 2.2, wall: 2.3, peak: 3.15 };
export const TREE = { x: -102, z: -758, h: 12, r: 3.8, turns: 2.5, strands: 8, n: 80 };
const lin = c => c.map(v => v ** 2.2);
const WOOD = [[0.4, 0.31, 0.23], [0.47, 0.37, 0.27], [0.35, 0.27, 0.2]].map(lin), ROOF = [[0.2, 0.21, 0.2], [0.16, 0.24, 0.2]].map(lin);
const AWN = [[0.62, 0.1, 0.1], [0.12, 0.34, 0.2], [0.85, 0.83, 0.78]].map(lin), COUNTER = lin([0.6, 0.46, 0.3]);
const POOL = lin([0.62, 0.4, 0.2]), BULB = lin([1, 0.72, 0.38]), STAR = lin([1, 0.9, 0.55]), TREEB = lin([0.95, 0.85, 0.6]);

// booth kinds (what is sold) and the header board words; generic goods only, no stall names. Sign text stays Korean, as on the real square.
export const KINDS = ['음료', '니트', '캔들', '군밤', '장식'];
export const SIGNS = ['따뜻한 음료', '뱅쇼 핫초코', '니트 소품', '목도리 장갑', '수제 캔들', '향초 공방', '군밤 군고구마', '트리 장식'];
const SIGN_OF = [[0, 1], [2, 3], [4, 5], [6], [7]];
// goods colours by kind (paper cups and urns, knit piles, candle jars, chestnut bags, ornaments); shades are estimates
const GOODS = [
  [[0.92, 0.9, 0.86], [0.55, 0.56, 0.58], [0.42, 0.18, 0.12], [0.85, 0.82, 0.76]],
  [[0.62, 0.12, 0.14], [0.86, 0.82, 0.74], [0.18, 0.3, 0.42], [0.55, 0.5, 0.42], [0.25, 0.4, 0.3]],
  [[0.9, 0.85, 0.72], [0.72, 0.5, 0.62], [0.55, 0.68, 0.72], [0.85, 0.7, 0.45]],
  [[0.6, 0.45, 0.28], [0.45, 0.3, 0.18], [0.86, 0.82, 0.72], [0.2, 0.18, 0.16]],
  [[0.78, 0.14, 0.12], [0.85, 0.7, 0.3], [0.2, 0.42, 0.3], [0.9, 0.9, 0.92], [0.3, 0.32, 0.6]],
].map(k => k.map(lin));
// surface code per box (aK): 0 plain, 1 wood planks, 2 + 16 * cell: header sign, 3 goods (no grain)
const K_PLAIN = 0, K_WOOD = 1, K_SIGN = 2, K_GOODS = 3;

// [month, day] in KST
export const kstMD = (t = Date.now()) => { const d = new Date(t + 9 * 36e5); return String(d.getUTCMonth() + 1).padStart(2, '0') + String(d.getUTCDate()).padStart(2, '0'); };
export const inWindow = (md, d) => !!d && (d[0] <= d[1] ? md >= d[0] && md <= d[1] : md >= d[0] || md <= d[1]);
const forced = () => { try { const v = new URLSearchParams(globalThis.location?.search || '').get('fest'); return v == null ? null : v !== '0'; } catch { return null; } };

const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

// Layout only (no THREE): boxes [x, y0, z, yaw, sx, sy, sz, rgb, roll, aK], bulbs [x, y, z, s, rgb, sx, sy, sz] (box of 1.4 m x scale), colliders. ground(x, z) = walking surface.
// sellers: one behind the counter of most booths while the market is open (share and hours are estimates; the city publishes neither).
//   They are street guests of npc.js (collider.outdoorVisitors): the near people draw them, so they cost no draw call of their own.
export const SELL = { share: 0.85, open: 12, close: 21.5 };
export function sellersOf(huts, h) {
  if (!(h >= SELL.open && h < SELL.close)) return [];
  const out = [];
  huts.forEach((t, i) => {
    const r = hash(Math.round(t.z * 10) + 5, Math.round(t.x * 10));
    if (r >= SELL.share) return;
    const old = hash(i, 77) < 0.35;
    out.push({ id: 'festa-seller-' + i, uid: 'festa-seller-' + i, age: old ? 58 + Math.floor(r * 70) % 15 : 24 + Math.floor(r * 300) % 30, sex: hash(i, 91) < 0.55 ? '여자' : '남자',
      x: t.x - t.face * 0.3 + (r - 0.5) * 0.2, y: t.y0, z: t.z + (hash(i, 13) - 0.5) * 1.2, yaw: t.face > 0 ? Math.PI / 2 : -Math.PI / 2, mode: 'stand', task: t.kind === 0 || t.kind === 3 ? 'serve' : 'till', p: r });
  });
  return out;
}

export function layout(ground) {
  const boxes = [], bulbs = [], colls = [], huts = [];
  let prev = -1;
  for (const row of ROWS) for (let z = Z0 + HUT.w / 2, k = 0; z <= Z1 - HUT.w / 2; z += PITCH, k++) {
    if (k === 0) prev = -1;
    const x = row.x, y = ground(x, z);
    if (!Number.isFinite(y)) continue;
    // the hut stands level: skip a spot whose four corners differ by more than 0.35 m (steps, planters, the edge of the deck)
    const hx = HUT.d / 2, hz = HUT.w / 2, ys = [ground(x - hx, z - hz), ground(x + hx, z - hz), ground(x - hx, z + hz), ground(x + hx, z + hz)];
    if (ys.some(v => !Number.isFinite(v)) || Math.max(...ys) - Math.min(...ys) > 0.35) continue;
    const y0 = Math.min(...ys), r = hash(Math.round(z * 3), Math.round(x)), wood = WOOD[Math.floor(r * 3) % 3], aw = AWN[Math.floor(r * 7) % 3];
    // what is sold: random, but never the same as the booth next door in the row
    const kr = Math.floor(hash(Math.round(z * 7), Math.round(x * 3) + 11) * (KINDS.length - 1)) % (KINDS.length - 1);
    const kind = prev < 0 ? kr : (prev + 1 + kr) % KINDS.length, so = SIGN_OF[kind];
    prev = kind;
    huts.push({ x, z, y0, face: row.face, kind });
    // back wall + two side walls + floor block, open front with a counter
    const bx = x - row.face * (HUT.d / 2 - 0.06), f = row.face;
    boxes.push([bx, y0, z, 0, 0.12, HUT.wall, HUT.w, wood, 0, K_WOOD]);
    for (const s of [-1, 1]) boxes.push([x, y0, z + s * (HUT.w / 2 - 0.06), 0, HUT.d, HUT.wall, 0.12, wood, 0, K_WOOD]);
    const cx = x + f * (HUT.d / 2 - 0.35);
    boxes.push([cx, y0, z, 0, 0.5, 1.0, HUT.w - 0.24, COUNTER, 0, K_WOOD]);
    // front header board above the opening with a painted word for what is sold (generic goods, not a stall name)
    boxes.push([x + f * (HUT.d / 2 - 0.05), y0 + HUT.wall - 0.42, z, 0, 0.1, 0.42, HUT.w - 0.1, aw, 0, K_SIGN + 16 * so[Math.floor(r * 97) % so.length]]);
    // back shelf board and goods: one row on the counter, one on the shelf (sizes by kind; estimates of what such booths display)
    const sx = bx + f * 0.22;
    boxes.push([sx, y0 + 1.42, z, 0, 0.32, 0.04, HUT.w - 0.3, COUNTER, 0, K_WOOD]);
    const gc = GOODS[kind];
    const put = (px, py, w, n, top) => {
      for (let i = 0; i < n; i++) {
        const q = hash(Math.round(z * 31) + i * 7 + (top ? 0 : 99), Math.round(px * 13));
        const zz = z - (HUT.w - 0.5) / 2 + (i + 0.5) * (HUT.w - 0.5) / n + (q - 0.5) * 0.08;
        let gw = 0.12, gh = 0.12, gd = 0.12;
        if (kind === 0) { if (top && i % 3 === 1) { gw = gd = 0.26; gh = 0.42; } else { gw = gd = 0.08; gh = 0.1 + (i % 2) * 0.1; } } // urns and cup stacks
        else if (kind === 1) { gw = 0.3; gd = 0.26; gh = 0.06 + q * 0.12; } // folded knits
        else if (kind === 2) { gw = gd = 0.07 + q * 0.05; gh = 0.08 + q * 0.1; } // candle jars
        else if (kind === 3) { if (top && i === 0) { gw = 0.5; gd = 0.36; gh = 0.36; } else if (top && i % 2) { gw = 0.34; gd = 0.26; gh = 0.05; } else { gw = 0.13; gd = 0.09; gh = 0.17 + q * 0.05; } } // roaster drum, trays, paper bags
        else { gw = gd = 0.09; gh = 0.09; } // ornament boxes
        // goods surface: 16 * kind + K_GOODS, the shader draws cups, knit ribs, jars, chestnuts, bag folds or baubles on the faces;
        //   the roaster drum and the trays get their own codes (5 and 6)
        const sub = kind === 3 && top && i === 0 ? 5 : kind === 3 && top && i % 2 ? 6 : kind;
        const col = sub === 5 ? lin([0.14, 0.13, 0.12]) : sub === 6 ? lin([0.5, 0.4, 0.3]) : gc[Math.floor(q * gc.length * 7) % gc.length];
        boxes.push([px + (q - 0.5) * 0.06, py, zz, (q - 0.5) * (sub >= 5 ? 0.1 : 0.5), gw, gh, gd, col, 0, K_GOODS + 16 * sub]);
        if (kind === 4 || kind === 2) boxes.push([px + (q - 0.5) * 0.06 - f * 0.1, py, zz + 0.12, q, gw * 0.8, gh * 0.8, gd * 0.8, gc[(Math.floor(q * 31) + 1) % gc.length], 0, K_GOODS + 16 * kind]);
      }
    };
    put(cx, y0 + 1.0, HUT.w - 0.24, kind === 1 ? 6 : 8, 1);
    put(sx, y0 + 1.44, HUT.w - 0.3, kind === 1 ? 5 : 7, 0);
    // gable roof: two slabs pitched along the hut depth (ridge runs along z), dark shingles (snow on them comes from the weather layer, not from here)
    const rise = HUT.peak - HUT.wall, half = HUT.d / 2 + 0.25, slope = Math.atan2(rise, half), len = Math.hypot(rise, half);
    for (const s of [-1, 1]) {
      boxes.push([x + s * half / 2, y0 + HUT.wall + rise / 2 - 0.06, z, 0, len, 0.1, HUT.w + 0.4, ROOF[r < 0.5 ? 0 : 1], -s * slope]);
    }
    // the booth's own lamp under the ridge (its light on walls, counter and goods is drawn by the box shader, see LAMP_GLSL)
    bulbs.push([x, y0 + HUT.wall - 0.12, z, 0.09, BULB]);
    // the light the open front throws on the paving: a flat pool in the bulb mesh (screen blend, round falloff in its shader)
    bulbs.push([x + f * (HUT.d / 2 + 1.1), y0 + 0.04, z, 1, POOL, 2.6 / 1.4, 0.001, 3.0 / 1.4]);
    // a strand of warm bulbs under the front eave
    for (let i = 0; i < 7; i++) bulbs.push([x + row.face * (HUT.d / 2 + 0.12), y0 + HUT.wall - 0.05 - 0.12 * Math.sin(Math.PI * i / 6), z - HUT.w / 2 + 0.2 + i * (HUT.w - 0.4) / 6, 0.04, BULB]);
    colls.push(box(x, z, HUT.d / 2, HUT.w / 2, y0 + HUT.peak));
  }
  // string-light arches across the aisle every second hut, between the two eave lines (sag 0.7 m)
  const xa = ROWS[0].x + HUT.d / 2 + 0.1, xb = ROWS[1].x - HUT.d / 2 - 0.1;
  for (let z = Z0 + 4, k = 0; z <= Z1 - 4; z += PITCH * 2, k++) {
    const ya = ground(xa, z), yb = ground(xb, z);
    if (!Number.isFinite(ya) || !Number.isFinite(yb)) continue;
    const top = Math.max(ya, yb) + 3.9;
    for (let i = 0; i <= 18; i++) { const t = i / 18; bulbs.push([xa + (xb - xa) * t, top - 0.7 * Math.sin(Math.PI * t), z, 0.04, i % 3 === 1 ? STAR : BULB]); }
  }
  // light tree at the south entrance of the aisle (the north end is the lawn of the square, an Overture hole of the plaza): bulbs on a cone spiral, a trunk post and a star
  const gy = ground(TREE.x, TREE.z);
  if (Number.isFinite(gy)) {
    boxes.push([TREE.x, gy, TREE.z, 0, 0.16, TREE.h, 0.16, lin([0.25, 0.25, 0.27]), 0, K_PLAIN]);
    // strands from the top to the base, half winding each way, so the cone reads as a lit net rather than one thin spiral
    for (let k = 0; k < TREE.strands; k++) for (let i = 0; i < TREE.n; i++) {
      const t = i / TREE.n, a = k / TREE.strands * Math.PI * 2 + (k % 2 ? 1 : -1) * t * TREE.turns * Math.PI * 2 / TREE.strands * 2, rr = TREE.r * (1 - t) + 0.1;
      bulbs.push([TREE.x + Math.cos(a) * rr, gy + 0.6 + t * (TREE.h - 0.8), TREE.z + Math.sin(a) * rr, 0.06, (i + k) % 6 ? TREEB : STAR]);
    }
    bulbs.push([TREE.x, gy + TREE.h + 0.35, TREE.z, 0.45, STAR]);
    colls.push(box(TREE.x, TREE.z, 0.6, 0.6, gy + TREE.h));
  }
  return { boxes, bulbs, colls, huts };
}
function box(cx, cz, hx, hz, top) {
  const pts = new Float32Array([cx - hx, cz - hz, cx + hx, cz - hz, cx + hx, cz + hz, cx - hx, cz + hz]);
  return { pts, x0: cx - hx, z0: cz - hz, x1: cx + hx, z1: cz + hz, top, festa: 1 };
}

// sign words, white on clear, one column of 8 cells of 512 x 64 (about the 7:1 board shape, 1 MB); the board colour shows through
function signAtlas(THREE) {
  const cv = document.createElement('canvas'); cv.width = 512; cv.height = 512;
  const g = cv.getContext('2d');
  g.textAlign = 'center'; g.textBaseline = 'middle';
  SIGNS.forEach((t, i) => {
    const cx = 256, cy = i * 64 + 34;
    g.font = '700 40px sans-serif'; g.fillStyle = 'rgba(0,0,0,.35)'; g.fillText(t, cx + 2, cy + 2, 440);
    g.fillStyle = '#fff6e4'; g.fillText(t, cx, cy, 440);
    g.strokeStyle = 'rgba(255,246,228,.8)'; g.lineWidth = 3; g.strokeRect(8, i * 64 + 6, 496, 52);
  });
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; return tx;
}
// one warm lamp per booth (rows at ROWS x, a booth every PITCH m from Z0): light falls on the faces turned to it, after dark only
export const LAMP_GLSL = `
  if (uFN > .01) {
    float rx = vFW.x < -102. ? ${ROWS[0].x.toFixed(2)} : ${ROWS[1].x.toFixed(2)};
    float dz = mod(vFW.z - ${(Z0 + HUT.w / 2).toFixed(2)} + ${(PITCH / 2).toFixed(2)}, ${PITCH.toFixed(2)}) - ${(PITCH / 2).toFixed(2)};
    vec3 L = vec3(rx - vFW.x, uFY + 2.15 - vFW.y, -dz);
    float d2 = dot(L, L), inRow = step(abs(vFW.x - rx), 1.3) * step(${Z0.toFixed(1)}, vFW.z) * step(vFW.z, ${Z1.toFixed(1)});
    float lam = max(dot(normalize(vFN), L * inversesqrt(d2)), 0.) * .35 + .1;
    float kk2 = mod(vK, 16.);
    totalEmissiveRadiance += diffuseColor.rgb * vec3(1., .66, .34) * uFN * inRow * (lam * 14. / (1. + d2 * .6) + (kk2 > 1.5 && kk2 < 2.5 ? .9 : 0.));
  }`;
// pictures on the goods (no extra triangles): vFO is the unit box position (x, z -0.5..0.5, y 0..1), vFW world, vFN world normal
const GOODS_GLSL = `
  float gk = floor(vK / 16.); vec3 gn = normalize(vFN); float side = 1. - step(.5, abs(gn.y));
  float ga = abs(gn.x) > .5 ? vFO.z : vFO.x, gy = vFO.y;
  if (gk < .5) {
    // paper cups and urns: a darker sleeve band, a lid rim, a lid disc on top
    diffuseColor.rgb *= side > .5 ? mix(1., .55, step(.35, gy) * step(gy, .62)) * mix(1., .7, step(.9, gy)) : mix(.75, 1.05, step(.2, length(vFO.xz)));
  } else if (gk < 1.5) {
    // knits: ribs down the sides, a fold line, a cable on top
    float rib = sin(ga * 60.) * .5 + .5;
    diffuseColor.rgb *= side > .5 ? (.8 + rib * .3) * mix(1., .7, smoothstep(.04, 0., abs(gy - .5))) : .85 + .25 * sin(vFO.x * 40. + sin(vFO.z * 30.) * 2.);
  } else if (gk < 2.5) {
    // candle jars: glass rim, a cream label band, wax and a dark wick on top
    diffuseColor.rgb = side > .5 ? mix(diffuseColor.rgb * .8, vec3(.75, .7, .6), step(.3, gy) * step(gy, .6)) * mix(1., 1.3, step(.85, gy)) : mix(diffuseColor.rgb * 1.1, vec3(.02), step(length(vFO.xz), .07));
  } else if (gk < 3.5) {
    // paper bags: vertical folds and a rolled top
    diffuseColor.rgb *= side > .5 ? (.85 + .2 * abs(sin(ga * 12.))) * mix(1., .75, step(.85, gy)) : .7;
  } else if (gk < 4.5) {
    // ornaments in a box: rows of baubles on top, a printed side
    vec2 c = fract(vFW.xz / .045) - .5; vec2 id = floor(vFW.xz / .045);
    float r = length(c), hs = fract(sin(dot(id, vec2(12.9, 78.2))) * 43758.5);
    vec3 bc = hs < .33 ? vec3(.6, .03, .03) : hs < .66 ? vec3(.7, .5, .1) : vec3(.05, .25, .12);
    diffuseColor.rgb = side > .5 ? diffuseColor.rgb * (.8 + .3 * step(.5, fract(ga * 6.))) : mix(diffuseColor.rgb * .5, bc * (1.3 - r * 1.6) + step(r, .12) * step(.05, c.x - c.y) * .5, step(r, .42));
  } else if (gk < 5.5) {
    // chestnut roaster drum: dark metal with ribs and a glowing coal slot
    diffuseColor.rgb *= .8 + .4 * step(.5, fract(ga * 8.));
    if (side > .5 && gy < .25 && gy > .12) totalEmissiveRadiance += vec3(.9, .25, .05) * .6;
  } else {
    // a tray of chestnuts: rounded dark brown nuts on the top, a pale cut on each
    vec2 c = fract(vFW.xz / .035) - .5; vec2 id = floor(vFW.xz / .035);
    float r = length(c * vec2(1., 1.3)), hs = fract(sin(dot(id, vec2(12.9, 78.2))) * 43758.5);
    vec3 nut = vec3(.16, .07, .03) * (.8 + hs * .5) * (1.25 - r * 1.4) + step(abs(c.x + c.y), .06) * step(r, .3) * vec3(.35, .28, .15);
    if (side < .5) diffuseColor.rgb = mix(diffuseColor.rgb * .6, nut, step(r, .45));
  }`;
const uFN = { value: 0 }, uFY = { value: 0 }; // night amount, floor height of the booths (the square is level within 0.35 m)
function patchBoxes(mat, atlas, uN) {
  mat.onBeforeCompile = sh => {
    sh.uniforms.uFA = { value: atlas }; sh.uniforms.uFN = uN; sh.uniforms.uFY = uFY;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aK; varying float vK; varying vec2 vFU; varying vec3 vFW; varying vec3 vFN; varying vec3 vFO;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vK = aK; vFU = uv; vFO = position; vec4 fw = modelMatrix * instanceMatrix * vec4(position, 1.); vFW = fw.xyz;
        vFN = mat3(modelMatrix * instanceMatrix) * normal;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uFA; uniform float uFN; uniform float uFY; varying float vK; varying vec2 vFU; varying vec3 vFW; varying vec3 vFN; varying vec3 vFO;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        float kk = mod(vK, 16.);
        if (kk > .5 && kk < 1.5) {
          // planks: seams every 14 cm up the wall, grain streaks along each plank, a tone per plank
          float pl = vFW.y / .14, id = floor(pl), fp = fract(pl);
          float tone = fract(sin(id * 12.9898 + floor(vFW.x * .7 + vFW.z * .7) * 4.1) * 43758.5);
          float along = vFW.x + vFW.z;
          float grain = sin(along * 9. + sin(along * 1.7 + id) * 2.5 + fp * 6.) * .5 + .5;
          diffuseColor.rgb *= (.82 + tone * .3) * (.9 + grain * .14) * mix(.55, 1., smoothstep(.0, .08, fp) * smoothstep(1., .92, fp));
        } else if (kk > 1.5 && kk < 2.5 && abs(normalize(vFN).x) > .5) {
          float cell = floor(vK / 16.);
          vec2 uv = vec2(vFU.x, 1. - (cell + 1. - vFU.y) / 8.);
          vec4 t = texture2D(uFA, uv);
          // pale boards get dark letters, dark boards light ones
          float lum = dot(diffuseColor.rgb, vec3(.3, .59, .11));
          diffuseColor.rgb = mix(diffuseColor.rgb, lum > .35 ? vec3(.025, .03, .05) : t.rgb, t.a);
        } else if (kk > 2.5 && kk < 3.5) {
          ${GOODS_GLSL}
        }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n' + LAMP_GLSL);
  };
  mat.customProgramCacheKey = () => 'winter-festa-v3';
}

export function createWinterFesta({ THREE: T0 }, scene, heightAt) {
  let D = null, built = null, dead = 0, lit = -1, timer = 0, checkAt = 0, atlas = null;

  const G = () => window.__game;
  const ground = (x, z) => { const s = G()?.surfaceAt; const v = s ? s(x, z, heightAt(x, z) + 1.5) : heightAt(x, z); return Number.isFinite(v) ? v : heightAt(x, z); };
  fetch(new URL('../data/news/events.json', import.meta.url)).then(r => r.json()).then(j => { D = (j?.fest || []).find(f => f.id === 'winter-light') || null; }, () => {});
  const on = () => { const f = forced(); return f != null ? f : inWindow(kstMD(G()?.news?.now?.() ?? Date.now()), D?.d); };
  const glow = () => G()?.streamer?.mats?.shop?.emissiveIntensity ?? 0;
  const coll = () => G()?.streamer?.collider;
  function clear() {
    if (!built) return;
    for (const m of built.meshes) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); }
    const ex = coll()?.extra; if (ex) for (const c of built.colls) { const i = ex.indexOf(c); if (i >= 0) ex.splice(i, 1); }
    const cl = coll(); if (cl && cl.outdoorVisitors === built.sellers) delete cl.outdoorVisitors;
    built = null; lit = -1;
  }
  function build() {
    const THREE = G()?.THREE || T0; // the full namespace (the bundle passes a trimmed one without Euler, MeshBasicMaterial)
    const L = layout(ground);
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
    const unit = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0);
    const ak = new Float32Array(L.boxes.length);
    L.boxes.forEach((b, i) => { ak[i] = b[9] || 0; });
    // per-instance surface code; the game's THREE namespace has no InstancedBufferAttribute, so mark a plain one as instanced
    const kA = Object.assign(new THREE.BufferAttribute(ak, 1), { isInstancedBufferAttribute: true, meshPerAttribute: 1 });
    unit.setAttribute('aK', kA);
    const bmat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    atlas = atlas || signAtlas(THREE); patchBoxes(bmat, atlas, uFN);
    if (L.huts.length) uFY.value = L.huts.reduce((a, h) => a + h.y0, 0) / L.huts.length;
    const bm = new THREE.InstancedMesh(unit, bmat, L.boxes.length);
    L.boxes.forEach(([x, y, z, yaw, sx, sy, sz, rgb, roll = 0], i) => {
      bm.setMatrixAt(i, M4.compose(V.set(x, y, z), Q.setFromEuler(E.set(0, yaw, roll)), S.set(sx, sy, sz)));
      bm.setColorAt(i, C.setRGB(...rgb));
    });
    // bulbs: unlit colour (MeshBasic, instanceColor x material colour), so they read as lamps at night; hidden by day (unlit bulbs
    //   of 7 cm are not visible from a few metres anyway)
    // screen blend (dst + src x (1 - dst), like the street lamp pools): bulbs read as lamps on the dark, flat pools add light to the paving
    //   without blowing it out; a pool is an instance with a flat y scale, its light falls off from the centre
    const lmat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: 203 }); // 203 = OneMinusSrcColorFactor (not in the game THREE namespace)
    lmat.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vPl; varying float vPf;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPl = position.xz / .7; vPf = step(length(instanceMatrix[1].xyz), .01);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vPl; varying float vPf;')
        .replace('#include <color_fragment>', '#include <color_fragment>\nif (vPf > .5) { float r2 = dot(vPl, vPl); diffuseColor.rgb *= r2 >= 1. ? 0. : pow(1. - r2, 2.) * .55; }');
    };
    lmat.customProgramCacheKey = () => 'winter-festa-lights-v1';
    const lm = new THREE.InstancedMesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), lmat, L.bulbs.length);
    L.bulbs.forEach(([x, y, z, s, rgb, sx = s, sy = s, sz = s], i) => { lm.setMatrixAt(i, M4.compose(V.set(x, y, z), Q.identity(), S.set(sx, sy, sz))); lm.setColorAt(i, C.setRGB(...rgb)); });
    bm.name = 'winter-festa'; lm.name = 'winter-festa-lights';
    bm.castShadow = bm.receiveShadow = true; lm.visible = false;
    for (const m of [bm, lm]) { m.computeBoundingSphere(); scene.add(m); }
    if (L.colls.length) coll()?.addExtra(L.colls);
    const probes = [[ROWS[0].x, (Z0 + Z1) / 2], [ROWS[1].x, Z0 + 6], [TREE.x, TREE.z]].map(([x, z]) => [x, z, ground(x, z)]);
    built = { meshes: [bm, lm], colls: L.colls, lm, huts: L.huts.length, probes, hutList: L.huts, sellers: null, sellH: -1 };
  }
  const api = {
    get built() { return built; },
    update(px, pz) {
      if (dead) return;
      const now = performance.now();
      const near = Math.hypot(px - SPOT.x, pz - SPOT.z) < SPOT.near;
      if (now >= checkAt) {
        checkAt = now + 5000;
        const want = near && (D || forced() != null) && on();
        if (want && built && built.probes.some(([x, z, y]) => Math.abs(ground(x, z) - y) > 0.3)) clear(); // the plaza deck or near terrain arrived after the build
        if (want && !built) { try { build(); } catch (e) { checkAt = now + 60000; console.warn('[winter-festa] build failed', e?.message || e); } } else if (!want && built) clear();
      }
      if (built) {
        // night: the shop glow of the environment, its darkness, or the clock (any one is enough, so the lamps follow a set sky or hour)
        const gg = G(), h = +gg?.hour >= 0 ? +gg.hour % 24 : +gg?.clockH?.(), dk = +gg?.env?.dark;
        const n = Math.max(Math.min(1, Math.max(0, (glow() - 0.2) / 0.6)), Number.isFinite(dk) ? Math.min(1, dk) : 0, Number.isFinite(h) ? (h >= 18 || h < 6.5 ? 1 : h >= 17.5 ? (h - 17.5) * 2 : 0) : 0);
        const l = n > 0.3 ? 1 : 0;
        if (l !== lit) { built.lm.visible = !!l; lit = l; }
        if (l) built.lm.material.color.setScalar(0.9 + n * 0.7);
        uFN.value = n;
        // sellers: refresh when the hour crosses opening or closing; never take over a list another module set
        const hs = Number.isFinite(h) ? h : 12, open = hs >= SELL.open && hs < SELL.close ? 1 : 0, cl = coll();
        if (cl && open !== built.sellH && (!cl.outdoorVisitors || cl.outdoorVisitors === built.sellers)) {
          built.sellH = open; built.sellers = sellersOf(built.hutList, hs); cl.outdoorVisitors = built.sellers;
        }
      }
    },
    dispose() { dead = 1; clearInterval(timer); clear(); atlas?.dispose(); atlas = null; },
  };
  timer = setInterval(() => { const p = G()?.st?.pos; if (p) api.update(p.x, p.z); }, 500);
  return api;
}
