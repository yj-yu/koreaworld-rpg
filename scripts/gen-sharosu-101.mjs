// 101 Gwanak-ro 14-gil, two storeys over a basement. Brick house approved
// 1977-06-20. Building register, 2026-08, and the mapped parcel in c_-4_19.
// https://juso.zzxxccvv.com/a/서울/관악구/관악로14길/101
// Day, front and roof timbers, published 2026-03-26
// https://blog.naver.com/woo-ju-like/224229704156
// Night from the street, published 2026-10-19
// https://blog.naver.com/heegong-a/224446841721
// Arched light and rafters from inside, published 2026-11-15
// https://blog.naver.com/binsbins26/224478009776
// Side, the corner door and the circular relief, published 2025-10-07
// https://blog.naver.com/ulkeuni96/224034030021
// Photographs were looked at only. Pitch, concealed roof, rear closure,
// dimensions, reflected street and light levels are estimates. The worker
// still owns the original building, ground-floor trades, signs and doors.
// node scripts/gen-sharosu-101.mjs --write | --check
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { decodeChunk } from '../src/chunk-format.js';
import { heightAt } from './bake-props.mjs';
import { displayAtlas, retailMesh } from './lib/myeong-retail.mjs';
import { fixed, installRetail } from './lib/retail-install.mjs';

const id = 'sharosu-101';
const { abs, cos, sin, floor, round, min, max, hypot, PI, exp } = Math;
const mix = (a, b, t) => a + (b - a) * t;
const frac = t => t - floor(t);
const bell = t => exp(-t * t);
const rgb = (r, g, b) => [r, g, b].map(v => round(max(0, min(v, 255))));
const tint = (c, f) => rgb(...c.map(v => v * f));
const seed = (x, y) => (Math.imul(x + 95, 131711) ^ Math.imul(y + 107, 211337)) & 255;

// A single opaque atlas. The blue sky fades above the eaves reflected in the
// round pane. At night the same opening sees the lamps behind the ridge beam.
function housePaint() {
  const { cell, uv, png } = displayAtlas(256, 256);
  cell('glass', 0, 0, 144, 144, (u, v) => {
    const r = hypot(u - .5, v - .5), rim = 1 - .32 * bell((r - .49) * 25);
    const side = 1 - .34 * min(1, max(0, (u - .81 + .08 * v) * 47));
    const windows = u > .816 && frac(v * 6 - u) < .62 && frac(u * 13) < .73 ? .093 : 0;
    const cloud = bell((u - .34) * 3) * bell((v - .71 + .07 * cos(11 * u)) * 9);
    const eaves = min(1, max(0, (v + u * .21 - .993) * 52));
    const wire = .16 * bell((v - .39 - u * .055) * 140) + .18 * bell((v - .79 + u * .18) * 140);
    const light = rim * (side - windows - wire + .082 * cloud - .23 * eaves + .034 * sin(11 * v + 3 * u));
    const sky = tint([79 + 50 * v, 126 + 45 * v, 163 + 42 * v], light);
    const y = v - .166 - .145 * u, board = frac((u + y * .54) * 12);
    const halo = .76 * bell(y * 8) + .19 * bell((u - .6) * 3) * bell(y * 3);
    const top = y < -.035 ? .55 : 1, beam = board < .13 ? .55 : 1;
    const glow = top * beam * (halo + .58 * bell(y * 40));
    return [sky, tint([26 + 197 * glow, 25 + 119 * glow, 28 + 49 * glow], rim)];
  });
  cell('wall', 0, 144, 256, 112, (u, v, x, y) => {
    // 21 stretchers and 27 courses, pale mortar and a sunlit upper edge.
    const i = floor(v * 27), a = u * 21 + (i % 2) * .5, b = frac(v * 27);
    const joint = frac(a) < .065 || b < .18, edge = !joint && b < .32;
    const light = (joint ? .93 : edge ? 1.033 : .97 + seed(floor(a), i) / 4300)
      + (seed(x, y) - 128) / 7200;
    return [tint([242, 240, 234], light), tint([12, 10, 8], light)];
  });
  cell('roof', 144, 0, 112, 68, (u, v, x, y) => {
    const seam = frac(v * 8), overlap = frac(u * 3);
    const f = (seam < .08 ? .68 : seam < .19 ? 1.24 : 1) * (overlap < .035 ? .8 : 1)
      + (seed(x, y) - 128) / 3200;
    return [tint([54, 88, 110], f), [2, 3, 5]];
  });
  cell('side', 144, 68, 56, 76, (u, v) => {
    const f = .85 + .2 * v + .06 * sin(6 * u) - .18 * bell((v - .63 + u * .07) * 50);
    return [tint([108, 139, 135], f), tint([53, 37, 23], f)];
  });
  cell('arch', 200, 68, 56, 40, (u, v) => {
    const f = .68 + .27 * v + .08 * sin(u * PI);
    return [tint([127, 146, 151], f), tint([72, 49, 30], f)];
  });
  const palette = {
    plaster: [240, 239, 235], ecru: [244, 235, 213], shade: [172, 165, 150],
    lime: [227, 224, 214], ivory: [241, 237, 226], chalk: [221, 216, 206],
    reveal: [146, 137, 122], mortar: [189, 184, 171], slot: [92, 89, 82],
    slate: [47, 76, 100], blue: [59, 105, 135], glint: [117, 154, 176],
    soot: [44, 42, 37], bronze: [109, 80, 52], timber: [141, 104, 67],
    caramel: [185, 140, 88], brass: [207, 176, 125], umber: [75, 55, 42],
    frame: [169, 159, 139], beam: [83, 126, 155], amber: [101, 146, 180],
  };
  const flat = new Map();
  for (const [i, [key, c]] of Object.entries(palette).entries()) {
    const night = key === 'amber' ? [255, 189, 99] : key === 'beam' ? [72, 41, 22] : tint(c, .04);
    cell(key, 200 + i % 7 * 8, 108 + floor(i / 7) * 12, 8, 12, () => [c, night]);
    flat.set(key, uv(key, .5, .5, .5, .5));
  }
  // Coordinates run from the viewer's left and from the floor upwards.
  function sample(key, u, v) {
    const [a, , b] = uv(key);
    return [mix(a[0], b[0], u), mix(a[1], b[1], v)];
  }
  return { flat, sample, png };
}

export function sharosu101Site() {
  const raw = readFileSync('public/chunks/c_-4_19.bin');
  const b = decodeChunk(Uint8Array.from(raw).buffer).buildings[307];
  const points = Array.from(b.pts, n => round(10 * n));
  assert.deepEqual(points, [-17628, 98292, -17650, 98334, -17735, 98291,
    -17700, 98218, -17680, 98215, -17655, 98228], 'recheck 101 Gwanak-ro 14-gil');
  assert.equal(b.h, 7);
  assert.equal(b.k, 3);
  const p = Array.from({ length: 6 }, (_, i) => [b.pts[2 * i], b.pts[2 * i + 1]]);
  const mean = fn => p.reduce((sum, pt) => sum + fn(...pt), 0) / p.length;
  const x = mean(a => a), z = mean((a, b) => b), dem = heightAt(x, z);
  const top = min(0, mean((u, v) => heightAt(u, v)) - dem) + b.h;
  const origin = JSON.parse(readFileSync('public/chunks/manifest.json')).origin;
  return { p, x, z, top, dem, origin, fitHeight() {} };
}

// Screen-right, height above the building's anchor, distance out towards
// the street. The mapped roof slab stops at top. The café's gable rises
// above it, leaving the worker's one continuous ground footprint intact.
export async function makeSharosu101(site) {
  const { x, z, p, top } = site;
  const { face, finish } = retailMesh(id, x, z, {
    single: true, receiveShadow: true, roughness: .69, metallic: .04, unitsPerMetre: 1000,
  });
  const { flat, sample, png } = housePaint();
  const [a, b] = p[2], w = hypot(p[1][0] - a, p[1][1] - b);
  const tx = (p[1][0] - a) / w, tz = (p[1][1] - b) / w;
  const point = ([u, y, d]) => [a + tx * u - tz * d, y, b + tz * u + tx * d];
  function put(pts, key, st) {
    const uv = st ? st.map(([u, v]) => sample(key, u, v)) : flat.get(key);
    face(pts.map(point), uv);
  }
  const square = [[0, 0], [1, 0], [1, 1], [0, 1]];
  function front(l, r, y, Y, d, key, st) {
    put([[l, y, d], [r, y, d], [r, Y, d], [l, Y, d]], key, st);
  }
  function trim(l, r, y, Y, d, D, key, edge = key) {
    front(l, r, y, Y, D, key);
    put([[l, y, d], [l, y, D], [l, Y, D], [l, Y, d]], edge);
    put([[r, y, D], [r, y, d], [r, Y, d], [r, Y, D]], edge);
    put([[l, Y, D], [r, Y, D], [r, Y, d], [l, Y, d]], key);
    put([[l, y, d], [r, y, d], [r, y, D], [l, y, D]], edge);
  }

  // The projecting vertical shop sign sits at 3.78 m. Its box starts at
  // 12 cm from the wall. Keep the plaster behind it and ahead of the
  // automatic 8 cm projecting sills, with thicker masonry by the oculus.
  const skin = .10, low = top - 2.755, lintel = top - .42;
  const peak = w * .48, ridge = top + 1.62, grade = .325;
  const ceil = u => ridge - abs(u - peak) * grade;
  const cx = w * .626, cy = low + 1.145, R = .954, squareRadius = 1.096;
  const x0 = cx - squareRadius, x1 = cx + squareRadius;
  const y0 = cy - squareRadius, y1 = cy + squareRadius;
  const wall = (l, r, y, Y, start) => {
    const coords = [[l, y], [r, y], [r, Y], [l, Y]].map(([u, h]) => [(u - start) / peak, (h - low) / (lintel - low)]);
    front(l, r, y, Y, skin, 'wall', coords);
  };
  wall(0, peak, low, lintel, 0);
  wall(peak, x0, low, lintel, peak);
  wall(x0, x1, low, y0, peak);
  wall(x0, x1, y1, lintel, peak);
  wall(x1, w, low, lintel, w - peak);
  put([[0, low, 0], [w, low, 0], [w, low, skin], [0, low, skin]], 'shade');
  for (const u of [0, w - .15]) trim(u, u + .15, low, ceil(u + .075), 0, .152, 'lime', 'mortar');
  trim(0, w, lintel - .037, lintel + .018, skin, .144, 'ivory', 'mortar');

  // Round pane, timber reveal, bronze bead and a square repair of the old
  // brickwork. Each successive loop has its own normal around the return.
  const count = 64;
  const circle = (i, r, d, box = false) => {
    const t = i * PI * 2 / count, u = cos(t), v = sin(t);
    const q = box ? r / max(abs(u), abs(v)) : r;
    return [cx + q * u, cy + q * v, d];
  };
  const rings = [
    [R, .108], [R, .14, 'umber'], [R + .012, .153, 'brass'],
    [R + .018, .207, 'timber'], [R + .027, .225, 'caramel'],
    [R + .057, .225, 'bronze'], [R + .063, .216, 'frame'],
    [R + .075, .161, 'reveal'], [squareRadius, .161, 'mortar', true],
    [squareRadius, skin, 'shade', true],
  ];
  for (let i = 0; i < count; i++) {
    const at = (j, k) => circle(j, rings[k][0], rings[k][1], rings[k][3]);
    const fan = [[cx, cy, .108], at(i, 0), at(i + 1, 0)];
    put(fan, 'glass', fan.map(([u, h]) => [.5 + (u - cx) / (2 * R), .5 + (h - cy) / (2 * R)]));
    for (let j = 1; j < rings.length; j++)
      put([at(i, j - 1), at(i, j), at(i + 1, j), at(i + 1, j - 1)], rings[j][2]);
  }

  // The light follows the timbers behind the pane. Two long returns
  // and short cross braces are at different depths in the round opening.
  const timber = (a, b, v, h, d, key) => {
    const pt = (u, z) => [cx + R * (2 * u - 1), cy + R * (1 - 2 * (z + .145 * u)), d];
    put([pt(a, v + h), pt(b, v + h), pt(b, v), pt(a, v)], key);
  };
  timber(.143, .889, .14, .067, .12, 'beam');
  timber(.149, .882, .157, .023, .126, 'amber');
  for (let j = 0; j < 8; j++) {
    const u = .192 + .087 * j;
    timber(u, u + .013, .122, .099, .131, 'beam');
  }

  // Some painted bricks stand proud in the closed opening and the repair.
  // Stagger the courses. Near the circle, only whole uncut blocks protrude.
  function relief(l, r, y, Y, n, rows, d, roundHole) {
    const step = (r - l) / n, h = (Y - y) / rows;
    for (let j = 0; j < rows; j++) for (let i = 0; i <= n; i++) {
      const start = l + (i - .5 * (j % 2)) * step;
      const L = max(l, start) + .008, H = min(r, start + step) - .008;
      const A = y + h * j + .008, B = A + h - .016;
      if (H <= L || roundHole && hypot(max(0, L - cx, cx - H), max(0, A - cy, cy - B)) < R + .09) continue;
      const k = seed(i, j);
      trim(L, H, A, B, d, d + .013 + (k % 5) * .006, ['chalk', 'ivory', 'lime'][k % 3], 'shade');
    }
  }
  relief(x0, x1, y0, y1, 11, 16, .161, true);
  const left = 1.33, right = 2.95;
  trim(left, right, low + .77, y1, skin, .119, 'mortar', 'reveal');
  relief(left, right, low + .77, y1, 8, 11, .119, false);

  // The small green pane to the right has no central mullion.
  const l = w - 1.55, r = l + .78, sill = low + .79;
  front(l, r, sill, y1, .113, 'side', square);
  for (const u of [l - .046, r]) trim(u, u + .046, sill, y1, skin, .184, 'chalk', 'reveal');
  trim(l - .046, r + .046, y1, y1 + .04, skin, .191, 'ivory', 'slot');
  trim(l - .06, r + .06, sill - .051, sill, skin, .218, 'ivory', 'mortar');
  for (const u of [l, r - .018]) front(u, u + .018, sill, y1, .127, 'frame');

  // The leftmost vertical pane is seen edge-on from the east.
  front(.166, 1.01, low + .06, lintel - .039, .11, 'side', square);
  trim(.156, .196, low + .06, lintel - .039, skin, .177, 'ivory', 'frame');
  trim(.99, 1.03, low + .06, lintel - .039, skin, .166, 'chalk', 'frame');
  trim(.156, 1.03, low + .014, low + .06, skin, .19, 'chalk', 'shade');

  // Narrow round-headed opening beneath the ridge. The arched return is
  // deeper than the circular reveal because it clears the old roof slab.
  const rad = .207, spring = ridge - .64, start = lintel + .142;
  const L = peak - rad, H = peak + rad;
  const gable = (u, v) => put([[u, lintel, skin], [v, lintel, skin],
    [v, ceil(v), skin], [u, ceil(u), skin]], 'plaster');
  gable(0, L);
  gable(H, w);
  front(L, H, lintel, start, skin, 'plaster');
  front(L, H, start, spring, .041, 'arch', square);
  const vault = (i, d) => [peak + rad * cos(PI * i / 16), spring + rad * sin(PI * i / 16), d];
  for (let i = 0; i < 16; i++) {
    const s = vault(i, skin), e = vault(i + 1, skin);
    put([e, s, [s[0], ceil(s[0]), skin], [e[0], ceil(e[0]), skin]], 'plaster');
    put([vault(i, -.21), s, e, vault(i + 1, -.21)], 'shade');
    const fan = [[peak, spring, -.21], vault(i, -.21), vault(i + 1, -.21)];
    put(fan, 'arch', fan.map(([u, h]) => [(u - L) / (2 * rad), (h - spring) / rad]));
  }
  for (const u of [L - .031, H]) trim(u, u + .031, start, spring, .04, .123, 'chalk', 'reveal');
  trim(L, H, start - .031, start, .04, .126, 'ivory', 'shade');
  trim(L, H, spring - .035, spring + .01, -.21, .121, 'frame', 'soot');
  // Two small diamonds of open joints in the plaster.
  for (const s of [-1, 1]) for (let j = -2; j <= 2; j++) {
    const n = 3 - abs(j), y = top - .033 + j * .071;
    for (let i = 0; i < n; i++) {
      const u = peak + 1.64 * s + (i - (n - 1) / 2) * .205;
      front(u - .083, u + .083, y, y + .024, skin + .014, 'slot');
    }
  }

  // The rear boundary bends twice. Split both roof planes at the bends,
  // return each down to the mapped slab and keep the next passage clear.
  const rear = [3, 4, 5, 0].map(i => {
    const dx = p[i][0] - a, dz = p[i][1] - b;
    return [dx * tx + dz * tz, dz * tx - dx * tz];
  });
  const minU = rear[0][0] - .112, maxU = rear[3][0] + .24, verge = .475;
  const back = u => {
    const j = u < rear[1][0] ? 0 : u < rear[2][0] ? 1 : 2;
    const [i, c] = rear[j], [k, d] = rear[j + 1];
    return mix(c, d, (u - i) / (k - i));
  };
  const run = [minU, rear[0][0], rear[1][0], rear[2][0], peak, rear[3][0], maxU];
  const roofAt = (u, d, rise) => [u, ceil(u) + rise, d];
  for (let i = 1; i < run.length; i++) {
    const A = run[i - 1], B = run[i];
    const topSkin = [
      roofAt(A, verge, .24), roofAt(B, verge, .24),
      roofAt(B, back(B) - .18, .24), roofAt(A, back(A) - .18, .24),
    ];
    // UVs follow the fall of each pitch, with no stretching along the cut.
    put(topSkin, 'roof', topSkin.map(([u, , d]) => [abs(u - peak) / 5.4, (verge - d) / 10.4]));
    const soffit = (d, D, h, key) => put([
      roofAt(A, d, h), roofAt(A, D, h), roofAt(B, D, h), roofAt(B, d, h),
    ], key);
    const fascia = (d, h, h2, key) => put([
      roofAt(A, d, h), roofAt(B, d, h), roofAt(B, d, h2), roofAt(A, d, h2),
    ], key);
    soffit(verge, 0, 0, 'ecru');
    fascia(verge, 0, .177, 'ecru');
    fascia(verge + .013, .158, .221, 'blue');
    fascia(verge + .013, .221, .24, 'glint');
    soffit(verge + .013, verge, .158, 'slate');
    soffit(verge, verge + .013, .24, 'blue');
    const rearStrip = (lo, hi, t, key) => put([
      roofAt(A, back(A) - t, lo), roofAt(A, back(A) - t, hi),
      roofAt(B, back(B) - t, hi), roofAt(B, back(B) - t, lo),
    ], key);
    rearStrip(0, .24, .18, 'slate');
    put([roofAt(A, 0, 0), roofAt(A, back(A) - .18, 0),
      roofAt(B, back(B) - .18, 0), roofAt(B, 0, 0)], 'shade');
    if (i > 1 && i < run.length - 1)
      put([[A, top - .075, back(A)], roofAt(A, back(A), 0),
        roofAt(B, back(B), 0), [B, top - .075, back(B)]], 'lime');
  }

  // Cornice returns and the two long eaves. Narrow seams use the same
  // opaque material as the roof and disappear into it at oblique angles.
  for (const u of [minU, maxU]) {
    const faceOut = (pts, key) => put(u === minU ? pts : pts.reverse(), key);
    const eave = (h, Y, key) => faceOut([roofAt(u, back(u) - .18, h),
      roofAt(u, verge, h), roofAt(u, verge, Y), roofAt(u, back(u) - .18, Y)], key);
    eave(0, .18, 'chalk');
    eave(.18, .24, 'blue');
    const [v, d] = u === minU ? rear[0] : rear[3];
    const end = u === minU ? 0 : w;
    faceOut([[v, top - .18, d], [end, top - .18, 0], roofAt(end, 0, 0), roofAt(v, d, 0)], 'lime');
    for (let j = 1; j < 16; j++) {
      const t = mix(u, peak, j / 16);
      const rib = (x0, x1, y, h, key) => put([roofAt(x0, verge, y), roofAt(x1, verge, h),
        roofAt(x1, back(x1) - .18, h), roofAt(x0, back(x0) - .18, y)], key);
      rib(t - .023, t, .24, .277, 'slate');
      rib(t, t + .023, .277, .24, 'blue');
    }
  }

  // The photo from next door shows a folding dark frame, a gutter and
  // a low concrete screen. Use the bay facing the passage. The last bay
  // along that side and the hidden rooms retain their estimated finishes.
  const length = -rear[3][1], skew = (rear[3][0] - w) / length;
  function side(pts, key, uv) {
    put(pts.map(([q, h, off]) => [w + skew * q + off, h, -q]), key, uv);
  }
  const band = (l, r, y, Y, d, key, uv) => side(
    [[l, y, d], [r, y, d], [r, Y, d], [l, Y, d]], key, uv);
  const y = low + .115, end = length - .02;
  band(0, end, y, top - .051, .102, 'wall', square);
  const bay = (l, r, y, Y, key) => {
    band(l, r, y, Y, .116, key, square);
    for (const q of [l - .051, r]) band(q, q + .051, y, Y, .166, 'soot');
    for (const v of [y, Y - .055]) band(l - .051, r + .051, v, v + .055, .169, 'soot');
  };
  bay(.615, 2.085, y, top - .545, 'arch');
  bay(3.34, 4.325, y + .514, top - .632, 'side');
  side([[2, y, .17], [2.53, y, .348], [2.53, top - .6, .348],
    [2, top - .6, .17]], 'side', square);
  for (const [a, b] of [[2, .17], [2.53, .348]])
    band(a - .022, a + .022, y, top - .575, b + .012, 'soot');
  band(0, end, top - .106, top - .007, .19, 'slate');
  band(2.981, 3.046, y, top - .043, .156, 'ivory');
  // A circular cast pattern turns the corner over the entrance. The two
  // runs meet on the same outer post without extending to the ground.
  const parapet = (draw, l, r, d, n) => {
    const strip = (v, h, off, key) => draw([[l, v, off], [r, v, off],
      [r, v + h, off], [l, v + h, off]], key);
    strip(y - .054, .288, d, 'mortar');
    strip(y - .064, .043, d + .012, 'lime');
    strip(y + .211, .055, d + .012, 'ivory');
    const step = (r - l) / n;
    for (let j = 0; j < n; j++) {
      const pt = (i, f) => [l + step * (j + .5 + cos(i * PI / 6) * .48 * f),
        y + .095 + sin(i * PI / 6) * .112 * f, d + .022];
      for (let i = 0; i < 12; i++)
        draw([pt(i, .67), pt(i, 1), pt(i + 1, 1), pt(i + 1, .67)], 'ivory');
    }
  };
  parapet(put, x1 + .047, w + .305, .219, 10);
  parapet(side, -.22, 2.59, .304, 11);
  side([[-.22, y + .266, .32], [2.59, y + .266, .32],
    [2.59, y + .266, .137], [-.22, y + .266, .137]], 'ivory');
  trim(x1 + .032, w + .32, y + .262, y + .281, skin, .249, 'ivory', 'shade');
  trim(w + .14, w + .325, y - .06, y + .277, -.11, .254, 'lime', 'shade');

  // Capped ridge with alternating narrow collars. Its front has a small
  // exposed circular termination visible on both daylight photographs.
  const cym = ridge + .25, radius = .082;
  const half = (i, d, R) => [peak + cos(i * PI / 12) * R, cym + sin(i * PI / 12) * R, d];
  const barrel = (near, far, R, key) => {
    for (let i = 0; i < 12; i++) {
      put([half(i, near, R), half(i, far, R), half(i + 1, far, R), half(i + 1, near, R)], key);
    }
  };
  const last = back(peak) - .17;
  barrel(.54, last, radius, 'blue');
  for (let d = .53; d > last + .04; d -= .91) barrel(d, d - .034, radius + .009, 'glint');
  for (let i = 0; i < 24; i++) {
    put([[peak, cym, .541], half(i, .541, radius), half(i + 1, .541, radius)], 'slate');
    put([[peak, cym, last], half(i + 1, last, radius), half(i, last, radius)], 'slate');
  }
  trim(peak - .05, peak + .05, cym - .121, cym - .046, verge, .539, 'slate');

  const asset = await finish(await png());
  assert.ok(asset.tris <= 6000 && asset.bytes < 100 * 1024);
  return asset;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const site = sharosu101Site();
  installRetail(site, {
    id, name: '관악로14길 101', gu: '관악구', r: 9, h: fixed(site.top + 1.961),
    near: 205, pre: 65, ev: 115, emissiveNight: 1.14, coll: [],
  }, await makeSharosu101(site), null, '101 Gwanak-ro 14-gil');
}
