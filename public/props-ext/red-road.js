// Hongdae Red Road (홍대 레드로드, 어울마당로): red block paving on the walking street, the white ground lettering, section signposts, a
//   round busking stage with stepped curved stone seats, planters, bollards, gig poster columns and clothes racks.
//   Facts: opened 13 May 2023, about 2 km from Gyeongui Line Forest Park through Hongdae to the Dangin power station, sections R1 to R7
//   along 어울마당로 (sijung.co.kr idxno=296275, seouland.com 20846). R1 and R2 are the busking and walking street, R3 fashion, R4 events,
//   R5 and R6 exhibitions, R7 a walking path. R2 has a small round stage with stepped curved stone seats (citygramseoul.kr).
//   Street line: the 어울마당로 segments of data/gwanghwamun/overture-hongdae.json (Overture Maps, OpenStreetMap contributors, ODbL), joined
//   here as one line of 1.17 km from 37.55646 to 37.54796. The last 100 m toward the forest park and the southern end are not built.
//   Side alleys: the same city plan paints them by trade, food orange, dance red, beauty green, fashion purple, coffee brown (sijung.co.kr
//   296275). Here a worn painted patch with the word and two thin bands at each alley mouth. Which alley has which trade is an estimate:
//   the trade that its first 60 m has most of compared with the whole neighbourhood (streamer.shopsAt).
//   Estimates: section borders, paved width (as far as LIM metres each side, 1 m off the walls), colours, wear, joints, lettering, every
//   furniture spot, size and colour, the poster designs and all their words. The stage stands where the game's busking show already is
//   (public/data/npc/places.json bk), so its seats keep the audience arc and a way through the street clear.
//   Paving: laid on the highest drawn surface (terrain, pavement ribbon, alley asphalt) from collider heights. It stops at driveable streets
//   of class 0 to 4 with their pavements. The guide strip (점자블록) of the drawn pavement is repeated in place by the shader.
//   Drawing: one mesh for paving and furniture (+1 draw call within SHOW metres). Shadows come from slim stand-ins in the shared street
//   box pool (none of its own). Furniture is solid (collider extra); clothes racks stand out from 11:00 to 22:00 only.
//   Planter shrubs: low clipped evergreens such as boxwood and spindle, duller from December (plantSeason of park-planting.js). Which kind
//   stands where, sizes and colours are estimates. Leaves are cards cut out by two cells of the atlas, no texture or draw call more.
//   Out of the main bundle (public/props-ext, loaded by area-streets.js). No work beyond SHOW metres.
import { hash, isBldg, pip } from './alley-life.js';
import { boxPool } from './box-pool.js';
import { plantSeason } from './park-planting.js';
import { kindOf, STYLES } from './myeongdong-signs.js';

// [lat, lon] north to south
export const LINE = [[37.5564557,126.9261837],[37.5564038,126.9261155],[37.5563495,126.9260145],[37.5562989,126.9258399],[37.5562793,126.925655],[37.5562548,126.9253795],[37.556251,126.9252803],[37.5562513,126.9251578],[37.5562304,126.9250275],[37.5562117,126.9248447],[37.5561694,126.9247263],[37.5561107,126.9246072],[37.556039,126.9244904],[37.5559666,126.9244062],[37.555836,126.9242859],[37.5554275,126.9235972],[37.555237,126.9233833],[37.5551687,126.9233066],[37.555091,126.9232194],[37.5549117,126.9230555],[37.5548166,126.9229847],[37.5545069,126.9227517],[37.5543799,126.9224761],[37.5542944,126.922569],[37.5542481,126.9225173],[37.5541526,126.9224617],[37.5540548,126.9223969],[37.5539137,126.9222932],[37.5537349,126.9221734],[37.5537151,126.9221601],[37.553562,126.9220615],[37.5534084,126.9219911],[37.5532744,126.9219317],[37.5529548,126.9218227],[37.5524034,126.9216439],[37.5521762,126.9215836],[37.5519687,126.9215188],[37.5519092,126.9214867],[37.5515124,126.9213957],[37.550833,126.9212544],[37.5507681,126.9212429],[37.550702,126.9212318],[37.5502354,126.921142],[37.5502018,126.9211305],[37.5501574,126.9211114],[37.5493137,126.9207892],[37.5492852,126.9207715],[37.5492547,126.9207602],[37.5486604,126.9204712],[37.548401,126.9203105],[37.5483654,126.9202924],[37.5483237,126.9202779],[37.547961,126.9200955]];
// first latitude of each section, going south
export const SECTIONS = [['R1', 90, '걷고싶은거리'], ['R2', 37.5543, '버스킹존'], ['R3', 37.5534, '패션거리'], ['R4', 37.5524, '이벤트존'], ['R5', 37.55148, '전시마당'], ['R6', 37.55077, '전시마당'], ['R7', 37.54929, '산책로']];
export const STAGE = { lat: 37.55395, lon: 126.92233, yaw: 0, r: 2.2, seats: [5.1, 5.6, 6.1] };
const X = lon => (lon - 126.978) * 88237.38, Z = lat => (37.5665 - lat) * 110950;
const SHOW = 700, STEP = .8, PIECE = 40, LIFT = .008;
export const LIM = lat => lat < 37.5521 && lat > 37.5508 ? 9.5 : 5;

// the line as rows every step metres: [x, z, ux, uz, s, lat], bends rounded so the paving has no folds
export function rows(step = STEP) {
  const P = LINE.map(([a, o]) => [X(o), Z(a)]), out = [];
  let s0 = 0, next = 0;
  for (let i = 1; i < P.length; i++) {
    const [ax, az] = P[i - 1], dx = P[i][0] - ax, dz = P[i][1] - az, L = Math.hypot(dx, dz);
    for (; next < s0 + L; next += step) { const t = (next - s0) / L; out.push([ax + dx * t, az + dz * t, 0, 0, next, 0]); }
    s0 += L;
  }
  const n = out.length, k = 5, S = out.map((_, i) => { let x = 0, z = 0, c = 0; const m = Math.min(k, i, n - 1 - i); for (let j = i - m; j <= i + m; j++) { x += out[j][0]; z += out[j][1]; c++; } return [x / c, z / c]; });
  for (let i = 0; i < n; i++) {
    const a = S[Math.max(0, i - 2)], b = S[Math.min(n - 1, i + 2)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    out[i][0] = S[i][0]; out[i][1] = S[i][1]; out[i][2] = (b[0] - a[0]) / L; out[i][3] = (b[1] - a[1]) / L; out[i][5] = 37.5665 - S[i][1] / 110950;
  }
  return out;
}
// section index of a row. South of R1 the line runs steadily south, R1 itself is everything before the first big crossing.
export const sectionAt = (row, cut) => { if (row[4] < cut) return 0; let k = 1; for (let i = 2; i < SECTIONS.length; i++) if (row[5] < SECTIONS[i][1]) k = i; return k; };
export const cutS = R => R.find(r => r[1] >= Z(SECTIONS[1][1]))[4];
// smooth side clearance: the least of the neighbours, then an average no wider than that window (never past the least)
export function smooth(E, k = 5) {
  const n = E.length, m = E.map((_, i) => { let v = 1e9; for (let j = Math.max(0, i - k); j <= Math.min(n - 1, i + k); j++) v = Math.min(v, E[j]); return v; });
  return m.map((_, i) => { let v = 0, c = 0; for (let j = Math.max(0, i - k); j <= Math.min(n - 1, i + k); j++) { v += m[j]; c++; } return v / c; });
}
const segD = (x, z, a) => { const dx = a[2] - a[0], dz = a[3] - a[1], L = dx * dx + dz * dz || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / L)); return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z); };

// signed distance to a driveway with its pavements, [ax, az, bx, bz, half width, flat ends]: bit 1 and 2 cut the start and the end of a
//   side lane square, so a lane that stops at the walking street does not bite a round hole out of the paving
export function driveD(x, z, w) {
  const d = segD(x, z, w) - w[4]; if (!w[5]) return d;
  const dx = w[2] - w[0], dz = w[3] - w[1], L = Math.hypot(dx, dz) || 1, t = ((x - w[0]) * dx + (z - w[1]) * dz) / L, over = w[5] & 1 && t < 0 ? -t : w[5] & 2 && t > L ? t - L : -1;
  return over < 0 ? d : Math.max(over, Math.abs((x - w[0]) * dz - (z - w[1]) * dx) / L - w[4]);
}

// ---- side alleys: [word, colour, sign kinds of its shops]
export const THEMES = [['음식', 0xd9661c, ['food', 'pub']], ['댄스', 0xb3201f, ['club', 'song']], ['뷰티', 0x2f8052, ['beauty', 'hair', 'care']], ['패션', 0x6b3f96, ['wear', 'optic']], ['커피', 0x6a4227, ['cafe']]];
export const themeOf = (name, cat) => { const k = kindOf(name, cat, STYLES.hongdae); return THEMES.findIndex(t => t[2].includes(k)); };
// theme with the largest share against the neighbourhood's share, counts of both per theme. Food needs two shops, the rarer trades one.
export function pickTheme(own, all) {
  const n = own.reduce((a, b) => a + b, 0), m = all.reduce((a, b) => a + b, 0) || 1; let best = -1, top = 0;
  own.forEach((c, i) => { const v = c < (i ? 1 : 2) ? 0 : c / (n + 3) / ((all[i] + 2) / (m + 10)); if (v > top) { top = v; best = i; } });
  return best;
}
// where a lane [[x, z], ...] leaves the street rows a..b: [{ i, side, path }], path in 1 m steps from the street's middle outward, up to 60 m
export function mouths(R, a, b, pts) {
  const P = []; for (let i = 1; i < pts.length; i++) { const [x, z] = pts[i - 1], dx = pts[i][0] - x, dz = pts[i][1] - z, L = Math.hypot(dx, dz), n = Math.max(1, Math.round(L)); for (let k = i > 1 ? 1 : 0; k <= n; k++) P.push([x + dx * k / n, z + dz * k / n]); }
  const at = p => { let d = 1e9, r = -1; for (let i = a; i <= b; i++) { const q = (R[i][0] - p[0]) ** 2 + (R[i][1] - p[1]) ** 2; if (q < d) { d = q; r = i; } } return [Math.sqrt(d), r]; };
  let k0 = -1, near = 7, row = 0; P.forEach((p, k) => { const [d, r] = at(p); if (d < near) { near = d; k0 = k; row = r; } });
  if (k0 < 0 || row === a && a > 0 || row === b) return [];
  const out = [], [x, z, ux, uz] = R[row], lat = p => (p[0] - x) * -uz + (p[1] - z) * ux;
  for (const dir of [1, -1]) {
    const path = []; for (let k = k0; k >= 0 && k < P.length && path.length < 60; k += dir) path.push(P[k]);
    const far = path[14], back = path.at(-9); if (!far) continue;
    const e = path.at(-1); for (let k = 1; path.length < 60; k++) path.push([e[0] + (e[0] - back[0]) / 8 * k, e[1] + (e[1] - back[1]) / 8 * k]); // the map data cuts a lane into several pieces

    const l = lat(far), along = Math.abs((far[0] - x) * ux + (far[1] - z) * uz);
    if (Math.abs(l) > 9 && Math.abs(l) > along * .7) out.push({ i: row, side: Math.sign(l), path });
  }
  return out;
}

// ---- atlas 1024 x 1024: ground stencils, signpost boards, posters ----
const GROUND = [[0, 0, 512, 512], [512, 0, 256, 256], [768, 0, 256, 256], [512, 256, 256, 256], [768, 256, 256, 256], [0, 512, 256, 256], [256, 512, 256, 256], [512, 512, 256, 256]];
const BOARD = i => [i * 80 + 2, 772, 76, 248], POSTER = i => [i < 6 ? 768 + (i % 2) * 128 : 576 + (i - 6) * 96, i < 6 ? 512 + (i >> 1) * 170 : 780, i < 6 ? 126 : 94, i < 6 ? 168 : 126];
const LEAVES = [[580, 914, 90, 106], [676, 914, 90, 106]]; // two sprigs of small oval leaves (grey, the shrub gives the colour; black is clear)
export const POSTERS = [['인디 밴드', '라이브', '토요일 저녁 7시'], ['거리 공연', '버스킹', '누구나 참여'], ['어쿠스틱', '나잇', '지하 1층 소극장'], ['댄스 배틀', '예선', '참가자 모집'], ['그림책', '전시', '입장 무료'], ['주말', '벼룩시장', '낮 12시부터'], ['재즈', '트리오', '밤 9시'], ['단편', '영화제', '골목 상영']];
const PAL = [['#f2c230', '#1c1c1c', '#c5311f'], ['#1f2a44', '#f6efe0', '#e8562a'], ['#e9dfc8', '#3a2b20', '#6e8f6a'], ['#111111', '#ff4f79', '#30d5c8'], ['#f7f4ee', '#22406b', '#e7a43a'], ['#d9482b', '#fff4d6', '#26324f'], ['#0f3d3e', '#f3e9d2', '#d08c60'], ['#ece9f4', '#40326b', '#e05a6d']];
const word = (g, s, px, col, x, y, w) => { g.fillStyle = col; g.font = `900 ${px}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y, w); };
export function drawPoster(g, i, x, y, w, h) {
  const [a, b, c] = POSTERS[i], [bg, fg, ac] = PAL[i];
  g.save(); g.translate(x, y); g.scale(w / 126, h / 168); g.beginPath(); g.rect(0, 0, 126, 168); g.clip(); g.fillStyle = bg; g.fillRect(0, 0, 126, 168); g.fillStyle = ac;
  if (i % 4 === 0) { g.beginPath(); g.arc(63, 104, 34, 0, 7); g.fill(); g.fillStyle = bg; g.beginPath(); g.arc(63, 104, 12, 0, 7); g.fill(); }
  else if (i % 4 === 1) for (let k = 0; k < 9; k++) g.fillRect(8 + k * 13, 140 - (20 + 46 * hash(i, k)), 8, 20 + 46 * hash(i, k));
  else if (i % 4 === 2) { g.beginPath(); g.ellipse(52, 112, 22, 27, .5, 0, 7); g.fill(); g.save(); g.translate(66, 92); g.rotate(.62); g.fillRect(-4, -44, 8, 50); g.restore(); }
  else for (let k = 0; k < 5; k++) { g.save(); g.translate(63, 104); g.rotate(k * .7); g.fillRect(-46, -5, 92, 10); g.restore(); }
  word(g, a, 21, fg, 63, 22, 116); word(g, b, 32, fg, 63, 52, 118); word(g, c, 13, fg, 63, 155, 116); g.restore();
}
// drawn in small steps (a generator), so no frame waits for the whole sheet
export function* drawAtlas(cv) {
  cv.width = cv.height = 1024; const g = cv.getContext('2d'); if (!g) return false;
  const F = 'sans-serif', T = (...a) => word(g, ...a);
  g.fillStyle = '#000'; g.fillRect(0, 0, 1024, 1024);
  // stencils: letters stretched along the street as road lettering is
  const big = (s, x, y, w, h, col = '#fff') => { g.save(); g.font = `900 100px ${F}`; const m = g.measureText(s).width || 100; g.translate(x + w / 2, y + h / 2); g.scale(w / m, h / 74); T(s, 100, col, 0, 4); g.restore(); };
  big('RED', 24, 24, 464, 214); big('ROAD', 24, 274, 464, 214);
  yield;
  for (let i = 0; i < 7; i++) { const [x, y, w, h] = GROUND[i + 1]; big('R' + (i + 1), x + 18, y + 18, w - 36, h - 36, '#f00'); }
  // alley words share the cells of R1 to R5: numbers in the red channel, words in the green one
  g.globalCompositeOperation = 'lighter'; THEMES.forEach(([s], i) => { const [x, y, w, h] = GROUND[i + 1]; big(s, x + 14, y + 40, w - 28, h - 80, '#0f0'); }); g.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 7; i++) {
    yield;
    const [x, y, w, h] = BOARD(i); g.fillStyle = '#a8231c'; g.fillRect(x - 2, y - 2, w + 4, h + 4);
    T(SECTIONS[i][0], 46, '#fff', x + w / 2, y + 34, w - 10); g.fillStyle = '#fff'; g.fillRect(x + 10, y + 62, w - 20, 3);
    [...SECTIONS[i][2]].forEach((c, k, a) => T(c, 24, '#fff', x + w / 2, y + 84 + k * (a.length > 5 ? 25 : 28), 40));
    T('RED ROAD', 13, '#ffd9d2', x + w / 2, y + h - 12, w - 8);
  }
  LEAVES.forEach(([x, y, w, h], n) => {
    for (let k = 0; k < 96; k++) {
      const a = k * 2.39996 + n, q = Math.sqrt((k + .5) / 96) * (.52 + .48 * Math.abs(Math.sin(a * 2.5 + n))) * (.82 + .18 * hash(k, n + 71)) /* five uneven twigs, no round pad */, v = 95 + 60 * k / 96 + 100 * hash(k, n + 72) | 0; // the last ones lie on top
      g.save(); g.translate(x + w / 2 + Math.cos(a) * q * (w / 2 - 6), y + h / 2 + Math.sin(a) * q * (h / 2 - 6)); g.rotate(hash(k, n + 73) * 6.283); g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(0, 0, 6.2, 3.3, 0, 0, 7); g.fill();
      g.fillStyle = `rgb(${v * .72 | 0},${v * .72 | 0},${v * .72 | 0})`; g.fillRect(-6, -.5, 12, 1); g.restore();
    }
  });
  for (let i = 0; i < POSTERS.length; i++) { yield; drawPoster(g, i, ...POSTER(i)); }
  return true;
}

// ---- mesh parts: arrays of position, normal, colour, uv and aG = (kind, left edge, right edge, distance to the nearest driveway), aL = (letter start, cell, half width, facing)
//   kind 0 paving, 1 plain colour, 2 atlas face, 3 plain colour hidden when the shops are shut, 4 painted alley ground, 5 leaves
export const newPart = () => ({ P: [], N: [], C: [], U: [], G: [], L: [], I: [] });
export const vert = (o, x, y, z, nx, ny, nz, c, u, v, g, l) => { o.P.push(x, y, z); o.N.push(nx, ny, nz); o.C.push(c[0], c[1], c[2]); o.U.push(u, v); o.G.push(...g); o.L.push(...l); return o.P.length / 3 - 1; };
const NOL = [0, -1, 1, 1];
export const lin = h => [h >> 16 & 255, h >> 8 & 255, h & 255].map(v => (v / 255) ** 2.2);
// a tool that adds shapes in a local frame (x right, z forward after yaw) standing at (px, py, pz)
export function shaper(o, px, py, pz, yaw) {
  const c = Math.cos(yaw), s = Math.sin(yaw), W = (x, z) => [px + c * x + s * z, pz - s * x + c * z];
  const quad = (p, n, col, kind = 1, uv) => { const b = p.map(([x, y, z], i) => { const [wx, wz] = W(x, z); return vert(o, wx, py + y, wz, c * n[0] + s * n[2], n[1], -s * n[0] + c * n[2], col, uv ? uv[i][0] : 0, uv ? uv[i][1] : 0, [kind, y, 0, 9], NOL); }); o.I.push(b[0], b[1], b[2], b[0], b[2], b[3]); };
  const box = (x, y, z, w, h, d, col, kind = 1) => { // y is the bottom
    const a = w / 2, e = d / 2, t = y + h;
    quad([[x - a, y, z + e], [x + a, y, z + e], [x + a, t, z + e], [x - a, t, z + e]], [0, 0, 1], col, kind); quad([[x + a, y, z - e], [x - a, y, z - e], [x - a, t, z - e], [x + a, t, z - e]], [0, 0, -1], col, kind);
    quad([[x + a, y, z + e], [x + a, y, z - e], [x + a, t, z - e], [x + a, t, z + e]], [1, 0, 0], col, kind); quad([[x - a, y, z - e], [x - a, y, z + e], [x - a, t, z + e], [x - a, t, z - e]], [-1, 0, 0], col, kind);
    quad([[x - a, t, z + e], [x + a, t, z + e], [x + a, t, z - e], [x - a, t, z - e]], [0, 1, 0], col, kind);
  };
  const face = ([ax, ay, aw, ah], x, y, z, w, h, dir = 1) => { const a = w / 2 * dir, uv = [[ax, ay + ah], [ax + aw, ay + ah], [ax + aw, ay], [ax, ay]].map(([u, v]) => [u / 1024, 1 - v / 1024]); quad([[x - a, y, z], [x + a, y, z], [x + a, y + h, z], [x - a, y + h, z]], [0, 0, dir], [1, 1, 1], 2, uv); };
  // upright cylinder or cone, seg sides, optional top cap and a list of atlas cells wrapped round it
  const cyl = (x, y, z, r0, r1, h, seg, col, cap = true, cells) => {
    for (let i = 0; i < seg; i++) {
      const a = i / seg * 6.28318, b = (i + 1) / seg * 6.28318, ps = [[a, 0, r0], [b, 0, r0], [b, h, r1], [a, h, r1]], ix = [];
      const cell = cells && cells[Math.floor(i / seg * cells.length)], k = cells ? i / seg * cells.length % 1 : 0, dk = cells ? cells.length / seg : 0;
      ps.forEach(([q, dy, r], j) => { const nx = Math.sin(q), nz = Math.cos(q), [wx, wz] = W(x + nx * r, z + nz * r), f = j === 1 || j === 2 ? k + dk : k;
        ix.push(vert(o, wx, py + y + dy, wz, c * nx + s * nz, 0, -s * nx + c * nz, cell ? [1, 1, 1] : col, cell ? (cell[0] + cell[2] * f) / 1024 : 0, cell ? 1 - (cell[1] + (dy ? 0 : cell[3])) / 1024 : 0, [cell ? 2 : 1, y + dy, 0, 9], NOL)); });
      o.I.push(ix[0], ix[1], ix[2], ix[0], ix[2], ix[3]);
      if (cap) { const t = [[0, 0], [Math.sin(a) * r1, Math.cos(a) * r1], [Math.sin(b) * r1, Math.cos(b) * r1]].map(([lx, lz]) => { const [wx, wz] = W(x + lx, z + lz); return vert(o, wx, py + y + h, wz, 0, 1, 0, col, 0, 0, [1, y + h, 0, 9], NOL); }); o.I.push(...t); }
    }
  };
  // an evergreen shrub: a dark core nobody sees through and 26 cards of small leaves lying on it, tipped out at random so the outline is broken (76 triangles)
  const bush = (x, y, z, rx, ry, rz, col, seed) => {
    const nu = 6, g = [], L = (px, ny, pz, nx, my, nz, k, u, v, kind) => { const [wx, wz] = W(x + px, z + pz), q = Math.hypot(nx, my, nz) || 1; return vert(o, wx, py + y + ny, wz, (c * nx + s * nz) / q, my / q, (-s * nx + c * nz) / q, col.map(e => e * k), u, v, [kind, y + ny, 0, 9], NOL); };
    for (let j = 0; j < 3; j++) for (let i = 0; i <= nu; i++) { const t = [.35, 1.15, 2.2][j], a = (i % nu + j * .5) / nu * 6.28318, k = .8 + .14 * hash(seed + j * 31, i % nu), nx = Math.sin(t) * Math.sin(a), nz = Math.sin(t) * Math.cos(a); g.push(L(nx * rx * k, Math.cos(t) * ry * .86, nz * rz * k, nx, Math.cos(t), nz, .3 - .08 * j, 0, 0, 1)); }
    for (let j = 0; j < 2; j++) for (let i = 0; i < nu; i++) { const a = g[j * (nu + 1) + i], b = g[(j + 1) * (nu + 1) + i], d = g[j * (nu + 1) + i + 1], e = g[(j + 1) * (nu + 1) + i + 1]; o.I.push(a, b, e, a, e, d); }
    for (let i = 0; i < 26; i++) {
      const h = q => hash(seed * 3 + i, q) - .5, ny = 1 - (i + .5) / 26 * 1.5, w = Math.sqrt(1 - ny * ny), a = i * 2.39996 + seed, N = [Math.sin(a) * w, ny, Math.cos(a) * w];
      let M = N.map((v, k) => v + h(51 + k) * 1.1), q = Math.hypot(...M); M = M.map(v => v / q);
      let A = [Math.cos(a + 1), h(55), -Math.sin(a + 1)]; q = A[0] * M[0] + A[1] * M[1] + A[2] * M[2]; A = A.map((v, k) => v - M[k] * q); q = Math.hypot(...A); A = A.map(v => v / q);
      const B = [M[1] * A[2] - M[2] * A[1], M[2] * A[0] - M[0] * A[2], M[0] * A[1] - M[1] * A[0]], r = .115 + .04 * h(56), k = (.62 + .38 * ny) * (1 + .3 * h(57)), cell = LEAVES[i & 1], out = .95 + .12 * h(58);
      const b = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => { const [ex, ey, ez] = [0, 1, 2].map(m => N[m] * [rx, ry, rz][m] * out + (A[m] * u + B[m] * v) * r); return L(ex, ey, ez, N[0] + M[0] * .25, N[1] + M[1] * .25 + .2, N[2] + M[2] * .25, k, (cell[0] + (u + 1) / 2 * cell[2]) / 1024, 1 - (cell[1] + (v + 1) / 2 * cell[3]) / 1024, 5); });
      o.I.push(b[0], b[1], b[2], b[0], b[2], b[3]);
    }
  };
  return { W, quad, box, face, cyl, bush };
}
// solid outline for the collider extra list from local corners
export const solid = (pts, top) => { let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const [x, z] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } return { pts: new Float32Array(pts.flat()), x0, z0, x1, z1, top, redRoad: 1 }; };
// curved seat segments round the stage: [from, to] bearings about the show's facing, open where the street runs through
export const SEATS = [[2, 20], [20, 38], [38, 56], [56, 74], [-88, -74], [-74, -60]];

const STONE = lin(0xb9b4aa), STONE2 = lin(0x9c978e), DARK = lin(0x33343a), RED = lin(0xa8231c), STEEL = lin(0x8d9094), POT = lin(0x77716a), LEAF = [[.075, .125, .034], [.062, .084, .028]] /* boxwood in summer, dull in winter (estimate) */, SOIL = lin(0x3a2c22), WOOD = lin(0x8b6a48);
const CLOTH = [0x22262e, 0xe9e4d8, 0x7d8ea6, 0xb9a88c, 0x3d5a45, 0x8f3b3f, 0xd8c9a0, 0x55565c].map(lin);

const HEAD_V = 'attribute vec4 aG;attribute vec4 aL;uniform float uOpen;varying vec4 vG;varying vec4 vL;varying vec2 vR;varying vec3 vRW;\n';
const HEAD_F = `varying vec4 vG;varying vec4 vL;varying vec2 vR;varying vec3 vRW;uniform sampler2D uAtlas;uniform vec3 uFill,uStage;uniform float uGlow;
float rH(vec2 p){p=mod(p,997.);vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float rN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(rH(i),rH(i+vec2(1.,0.)),f.x),mix(rH(i+vec2(0.,1.)),rH(i+1.),f.x),f.y);}
float rAA(float w,float d,float f){return 1.-smoothstep(w-f,w+f,abs(d));}
vec3 redRoad(){
  if(vG.w<0.||distance(vRW.xz,uStage.xy)<uStage.z)discard;
  float s=vR.x,d=vR.y,fw=max(length(fwidth(vR)),.0005),near=1.-smoothstep(.015,.06,fw),mid=1.-smoothstep(.05,.3,fw);
  float eL=d+vG.y,eR=vG.z-d,edge=min(eL,eR);
  float big=rN(vR*.13),pat=rN(vR*vec2(.42,.7)+7.),fine=rN(vR*3.1),grit=rN(vR*46.);
  // 200 x 100 mm blocks, running bond across the street
  float row=floor(s*10.),jx=fract(s*10.),bx=d*5.+.5*mod(row,2.),jy=fract(bx);
  float tone=rH(vec2(row,floor(bx)+400.)),gap=min(min(jx,1.-jx)*.1,min(jy,1.-jy)*.2);
  float joint=(1.-smoothstep(.0022,.0045+fw*.6,gap))*near;
  // brick red coat over greyer blocks: walked bare along the middle and in patches, darker and dirty by the walls
  vec3 coat=mix(vec3(.262,.066,.049),vec3(.188,.050,.040),big);
  coat=mix(coat,vec3(.290,.098,.074),smoothstep(.45,.95,pat)*.7);
  coat*=1.+(tone-.5)*mix(.12,.40,near);
  float walk=exp(-pow((d+.5*sin(s*.07))/2.3,2.));
  float worn=smoothstep(.56,.98,.40*fine+.30*pat+.18*walk+.42*(tone-.5)+.24*grit);
  vec3 bare=vec3(.235,.150,.122)*(.82+.36*tone);
  vec3 c=mix(coat,bare,worn*.7);
  c*=1.+.17*(grit-.5)*near;
  c*=1.-.34*joint;
  // guide strip of the drawn pavement: yellow tiles with bars, a grey course each side
  float td=d-vL.z,ta=clamp(fw*.6,.004,.12);
  if(abs(vL.z)>.1){
    c=mix(c,vec3(.17,.165,.16)*(.85+.3*fine),rAA(.27,td,ta));
    float bar=rAA(.014,(fract((td+.15)/.075)-.5)*.075,ta)*near;
    float cut=(1.-smoothstep(.002,.007+fw,min(fract(s/.3),1.-fract(s/.3))*.3))*near;
    c=mix(c,vec3(.53,.355,.035)*(.78+.3*rH(vec2(floor(s/.3),4.))+.16*bar)*(1.-.45*cut)*(.8+.3*fine),rAA(.15,td,ta));
  }
  // white paint: edge lines and stencils, chipped on the block faces and thin where people walk
  float paint=max(rAA(.06,eL-.42,ta),rAA(.06,eR-.42,ta))*step(1.6,vG.y+vG.z-.8);
  if(vL.y>-.5){
    vec2 sz=vL.y<.5?vec2(6.,4.3):vec2(4.2,3.);
    vec2 q=vec2((d+.35*sign(vL.z))*vL.w,(s-vL.x)*vL.w)/vec2(sz.y,sz.x)+.5;
    vec2 gx=dFdx(q),gy=dFdy(q);
    if(all(greaterThan(q,vec2(0.)))&&all(lessThan(q,vec2(1.)))){
      vec4 r=vL.y<.5?vec4(0.,0.,512.,512.):vL.y<1.5?vec4(512.,0.,256.,256.):vL.y<2.5?vec4(768.,0.,256.,256.):vL.y<3.5?vec4(512.,256.,256.,256.):vL.y<4.5?vec4(768.,256.,256.,256.):vL.y<5.5?vec4(0.,512.,256.,256.):vL.y<6.5?vec4(256.,512.,256.,256.):vec4(512.,512.,256.,256.);
      vec2 uv=vec2(r.x+q.x*r.z,1024.-(r.y+(1.-q.y)*r.w))/1024.,k=vec2(r.z,r.w)/1024.;
      paint=max(paint,smoothstep(.3,.62,textureGrad(uAtlas,uv,gx*k,gy*k).r));
    }
  }
  float chip=smoothstep(.36,.60,.40*fine+.28*pat+.24*grit+.24*tone+.02);
  paint*=mix(.72,chip,mix(.45,1.,mid))*(1.-.5*joint);
  c=mix(c,vec3(.60,.57,.53)*(.86+.2*fine),paint*.82);
  // soot and dust by the walls and gutters, old stains, gum
  float dirt=1.-smoothstep(.0,.95,edge+.55*(fine-.5));
  c=mix(c,vec3(.105,.088,.078),dirt*.55);
  float stain=smoothstep(.70,.86,rN(vR*vec2(.9,1.1)+41.))*.26;c*=1.-stain;
  if(fw<.02){vec2 g=vR*1.6,gi=floor(g);float r=length(fract(g)-.2-.6*vec2(rH(gi+5.),rH(gi+13.)))/1.6;c*=1.-.4*step(.6,rH(gi+29.))*(1.-smoothstep(.012,.02+fw,r));}
  return c*(.90+.20*big);
}
// painted patch at an alley mouth over asphalt: a field with the word, then two thin bands. vR = along, across, vG.y = half width
vec3 alley(vec3 col){
  float s=vR.x,d=vR.y,fw=max(length(fwidth(vR)),.0005),mid=1.-smoothstep(.05,.3,fw),aa=clamp(fw*.6,.004,.12);
  float big=rN(vRW.xz*.5),fine=rN(vRW.xz*3.1),grit=rN(vRW.xz*38.),e=.05*(fine-.5);
  float m=max(rAA(1.9,s-2.1,aa),max(rAA(.28,s-4.72,aa),rAA(.13,s-5.5,aa)))*rAA(vG.y-.06+e,d,aa);
  if(m<.5||vG.w<0.)discard;
  vec3 base=vec3(.105,.103,.10)*(.8+.4*grit);
  float walk=exp(-pow(d/1.1,2.)),wear=smoothstep(.45,.70,.34*fine+.26*big+.30*grit+.16*walk);
  vec3 c=mix(col,vec3(dot(col,vec3(.35,.45,.2))),.18)*(.40+.16*big+.12*fine);
  vec2 q=vec2(d,s-2.1)/vec2(min(2.6,vG.y*1.7),2.6)+.5;
  if(all(greaterThan(q,vec2(0.)))&&all(lessThan(q,vec2(1.)))){
    float k=vL.y;vec4 r=k<1.5?vec4(512.,0.,256.,256.):k<2.5?vec4(768.,0.,256.,256.):k<3.5?vec4(512.,256.,256.,256.):k<4.5?vec4(768.,256.,256.,256.):vec4(0.,512.,256.,256.);
    c=mix(c,vec3(.62,.60,.56)*(.88+.2*fine),smoothstep(.3,.62,textureGrad(uAtlas,vec2(r.x+q.x*r.z,1024.-(r.y+(1.-q.y)*r.w))/1024.,dFdx(vR.yx)*.1,dFdy(vR.yx)*.1).g)*.9);
  }
  c=mix(c,base,mix(.34,wear,mix(.5,1.,mid))*.9);
  return c*(1.-.35*(1.-smoothstep(0.,.5,vG.y-abs(d)+.3*(fine-.5))));
}
`;

export function createRedRoad({ THREE }, scene) {
  const G = () => globalThis.__game;
  const pool = boxPool(THREE, scene), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S3 = new THREE.Vector3();
  let R = null, cut = 0, stageRow = 0, pieces = null, dead = 0, job = null, mesh = null, tex = null, colls = [], rackColls = [], listed = [], lamp = null, dirty = false, open = null, shown = false, furn = null, maxMs = 0;
  const uFill = { value: new THREE.Color(0) }, uGlow = { value: 0 }, uOpen = { value: 1 }, uAtlas = { value: null }, uStage = { value: new THREE.Vector3(X(STAGE.lon), Z(STAGE.lat), STAGE.r - .06) };
  const sx = X(STAGE.lon), sz = Z(STAGE.lat);

  // shops of a chunk as [x, z, theme] with the counts per theme, null until they are here
  const shops = new Map();
  function shopsOf(tx, tz) {
    const k = tx + ',' + tz, sr = G().streamer;
    if (!shops.has(k)) {
      shops.set(k, null);
      const put = l => { const rows = [], count = THEMES.map(() => 0); for (const s of l || []) { const t = themeOf(s[4], s[3]); if (t >= 0) { rows.push([s[0], s[1], t]); count[t]++; } } shops.set(k, { rows, count }); };
      Promise.resolve(sr.shopsAt?.(tx, tz)).then(put, () => put());
    }
    return shops.get(k);
  }
  // what the piece at rows a..b needs to know about the streets and houses round it, once their chunks are in
  function around(a, b) {
    const g = G(), st = g.streamer, coll = st.collider;
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
    for (let i = a; i <= b; i++) { x0 = Math.min(x0, R[i][0]); x1 = Math.max(x1, R[i][0]); z0 = Math.min(z0, R[i][1]); z1 = Math.max(z1, R[i][1]); }
    x0 -= 16; z0 -= 16; x1 += 16; z1 += 16;
    const B = [], W = [], lanes = [];
    for (let tx = Math.floor(x0 / 500); tx <= Math.floor(x1 / 500); tx++) for (let tz = Math.floor(z0 / 500); tz <= Math.floor(z1 / 500); tz++) {
      if (!st.isChunkLoaded?.(tx, tz) || !coll.hasRoad?.(tx, tz)) return null;
      for (const o of coll.byChunk?.get(tx + ',' + tz) || []) if (isBldg(o) && o.x1 > x0 && o.x0 < x1 && o.z1 > z0 && o.z0 < z1) B.push(o);
    }
    for (let tx = Math.floor(x0 / 500) - 1; tx <= Math.floor(x1 / 500) + 1; tx++) for (let tz = Math.floor(z0 / 500) - 1; tz <= Math.floor(z1 / 500) + 1; tz++) for (const w of st.roadsOfChunk(tx, tz, true) || []) {
      if (w.c > 4 && w.c < 7 && w.pts?.some(p => p[0] > x0 && p[0] < x1 && p[1] > z0 && p[1] < z1)) lanes.push(w);
      if (w.c > 4 || !w.pts) continue;
      for (let k = 1; k < w.pts.length; k++) { const p = w.pts[k - 1], q = w.pts[k]; if (Math.max(p[0], q[0]) > x0 && Math.min(p[0], q[0]) < x1 && Math.max(p[1], q[1]) > z0 && Math.min(p[1], q[1]) < z1) W.push([p[0], p[1], q[0], q[1], w.w / 2 + [4, 4, 3, 3, 1.8][w.c], w.c === 4 ? (k === 1 ? 1 : 0) + (k === w.pts.length - 1 ? 2 : 0) : 0]); }
    }
    const S = []; for (let tx = Math.floor(x0 / 500); tx <= Math.floor(x1 / 500); tx++) for (let tz = Math.floor(z0 / 500); tz <= Math.floor(z1 / 500); tz++) { const l = shopsOf(tx, tz); if (!l) return null; S.push(l); }
    if (coll.warmAt) for (const i of [a, (a + b) >> 1, b]) if (coll.warmAt(R[i][0], R[i][1], 1) === false) return null;
    const inB = (x, z) => B.some(o => x >= o.x0 && x <= o.x1 && z >= o.z0 && z <= o.z1 && pip(x, z, o.pts));
    const drive = (x, z) => { let m = 9; for (const w of W) m = Math.min(m, driveD(x, z, w)); return m; };
    return { coll, inB, drive, H: g.heightAt, S, lanes };
  }
  function* buildPiece(p) {
    const a0 = Math.max(0, p.a - 12), b0 = Math.min(R.length - 1, p.b + 12), A = around(a0, b0);
    if (!A) return false;
    const { coll, inB, drive, H } = A, EL = [], ER = [];
    for (let i = a0; i <= b0; i++) {
      const [x, z, ux, uz, , lat] = R[i], lim = LIM(lat);
      for (const [E, sd] of [[EL, -1], [ER, 1]]) { let e = 0; for (let d = 1; d <= lim + 1; d += .3) { if (inB(x - uz * d * sd, z + ux * d * sd)) break; e = d; } E.push(Math.max(0, Math.min(lim, e - 1))); }
      if (!(i & 3)) yield;
    }
    const L = smooth(EL), Rr = smooth(ER), at = i => [L[i - a0], Rr[i - a0]];
    let wide = 0; for (let i = p.a; i <= p.b; i++) wide = Math.max(wide, at(i)[0] + at(i)[1]);
    const nc = Math.max(4, Math.ceil(wide / .7)), nr = p.b - p.a + 1, off = new Float32Array((nr + 2) * (nc + 1)), hy = new Float32Array(off.length), px = new Float32Array(off.length), pz = new Float32Array(off.length);
    for (let r = 0; r < nr + 2; r++) {
      const i = Math.max(0, Math.min(R.length - 1, p.a + r - 1)), [x, z, ux, uz] = R[i], [l, q] = at(Math.max(a0, Math.min(b0, i)));
      for (let k = 0; k <= nc; k++) { const d = -l + (l + q) * k / nc, j = r * (nc + 1) + k, wx = x - uz * d, wz = z + ux * d; px[j] = wx; pz[j] = wz; hy[j] = H(wx, wz); const t = coll.roadAt(wx, wz, hy[j] + .6); off[j] = t > hy[j] - .2 ? Math.max(0, t - hy[j]) : 0; }
      yield;
    }
    // the letters of this piece sit where the whole block is clear of driveways and off the stage
    const mid = (p.a + p.b) >> 1, sec = sectionAt(R[mid], cut); let let0 = null;
    const long = p.k % 2 ? 6.2 : 4.2;
    for (const o of [0, 5, -5, 10, -10, 15, -15]) { const i = mid + o; if (i < p.a + 1 || i > p.b - 1) continue; const h = long / 2 / STEP; if ([i - h, i, i + h].every(q => { const r = R[Math.max(0, Math.min(R.length - 1, Math.round(q)))]; return drive(r[0], r[1]) > 2.6 && Math.hypot(r[0] - sx, r[1] - sz) > 7.5; }) && Math.min(...at(i)) > 2 && R[Math.round(i - h)] && i - h >= p.a && i + h <= p.b) { let0 = R[i][4]; break; } }
    const o = newPart(), red = [1, 1, 1], tac = p.tac, l4 = [let0 ?? 0, let0 === null ? -1 : p.k % 2 ? 0 : sec + 1, tac, hash(p.k, 5) < .5 ? 1 : -1], id = new Int32Array(nr * (nc + 1)), dr = new Float32Array(id.length);
    for (let r = 0; r < nr; r++) {
      const i = p.a + r, [, , ux, uz, s] = R[i], [l, q] = at(i);
      for (let k = 0; k <= nc; k++) {
        const j = (r + 1) * (nc + 1) + k; let m = off[j];
        for (const dr2 of [-1, 0, 1]) for (const dk of [-1, 0, 1]) if (k + dk >= 0 && k + dk <= nc) m = Math.max(m, off[j + dr2 * (nc + 1) + dk]);
        const d = -l + (l + q) * k / nc, w = r * (nc + 1) + k; dr[w] = drive(px[j], pz[j]);
        id[w] = vert(o, px[j], hy[j] + m + LIFT, pz[j], 0, 1, 0, red, s, d, [0, l, q, dr[w]], l4);
      }
      if (r % 3 === 0) yield;
    }
    for (let r = 0; r + 1 < nr; r++) for (let k = 0; k < nc; k++) {
      const a = r * (nc + 1) + k, b = a + 1, c = a + nc + 1, d = c + 1;
      if (Math.max(dr[a], dr[b], dr[c], dr[d]) < 0 || at(p.a + r)[0] + at(p.a + r)[1] < 1.2) continue;
      // d grows to the right of the walking direction (s): counter-clockwise from above
      o.I.push(id[a], id[b], id[d], id[a], id[d], id[c]);
    }
    yield;
    yield* furnish(p, A, at, sec);
    yield* paintAlleys(p, A, at);
    yield;
    for (const q of [o, p.f]) for (const k of 'PNCUGLI') { q[k] = k === 'I' ? new Uint32Array(q[k]) : new Float32Array(q[k]); yield; }
    p.o = o;
    return true;
  }
  // painted patches where lanes leave this piece, added to its furniture part
  function* paintAlleys(p, A, at) {
    p.alleys = [];
    const { inB, drive, H, coll } = A, o = p.f, done = [],  all = THEMES.map((_, i) => A.S.reduce((n, l) => n + l.count[i], 0));
    for (const w of A.lanes) {
      yield;
      for (const { i, side, path } of mouths(R, p.a, p.b, w.pts)) {
        if (R[i][5] < 37.5507 || done.some(q => q[1] === side && Math.abs(q[0] - i) < 9)) continue;
        const own = THEMES.map(() => 0);
        for (const l of A.S) for (const q of l.rows) if (path.some(([x, z], k) => k > 6 && (q[0] - x) ** 2 + (q[1] - z) ** 2 < 200)) own[q[2]]++;
        yield;
        const t = pickTheme(own, all); if (t < 0) continue;
        const edge = at(i)[side < 0 ? 0 : 1], [rx, rz, ux, uz] = R[i], off = q => Math.abs((q[0] - rx) * -uz + (q[1] - rz) * ux);
        const k0 = path.findIndex(q => off(q) > edge + .5), end = path[Math.min(path.length - 1, k0 + 6)]; if (k0 < 0 || k0 + 5 >= path.length) continue;
        const [x0, z0] = path[k0], L = Math.hypot(end[0] - x0, end[1] - z0) || 1, vx = (end[0] - x0) / L, vz = (end[1] - z0) / L, pos = (s, d) => [x0 + vx * s - vz * d, z0 + vz * s + vx * d];
        // as wide as the lane, clear of walls and driveways over the whole length
        let half = Math.min(2.4, w.w / 2 - .15); for (; half > .8; half -= .15) if ([0, 1.5, 3, 4.5, 5.8].every(s => [-half - .25, half + .25].every(d => { const [x, z] = pos(s, d); return !inB(x, z) && drive(x, z) > .2; }))) break;
        if (half <= .8) continue;
        const nx = 8, ns = 12, top = (x, z) => { const h = H(x, z), r = coll.roadAt(x, z, h + .6); return Math.max(h, r > h - .2 ? r : h); }, hs = [];
        for (let a = -1; a <= ns + 1; a++) { for (let b = -1; b <= nx + 1; b++) hs.push(top(...pos(a * .5, (b / nx * 2 - 1) * half))); yield; }
        const hAt = (a, b) => { let m = -1e9; for (const da of [0, 1, 2]) for (const db of [0, 1, 2]) m = Math.max(m, hs[(a + da) * (nx + 3) + b + db]); return m; }, col = lin(THEMES[t][1]), id = [];
        for (let a = 0; a <= ns; a++) for (let b = 0; b <= nx; b++) { const d = (b / nx * 2 - 1) * half, [x, z] = pos(a * .5, d); id.push(vert(o, x, hAt(a, b) + LIFT, z, 0, 1, 0, col, a * .5, d, [4, half, 0, 9], [0, t + 1, half, 1])); }
        for (let a = 0; a < ns; a++) for (let b = 0; b < nx; b++) { const q = a * (nx + 1) + b; o.I.push(id[q], id[q + 1], id[q + nx + 2], id[q], id[q + nx + 2], id[q + nx + 1]); }
        done.push([i, side]); p.alleys.push([x0, z0, t, half]);
      }
    }
  }
  // furniture of one piece: { o: mesh part, B: shadow boxes, C: solids, K: rack solids }
  function* furnish(p, A, at, sec) {
    const o = newPart(), B = [], C = [], K = [], { coll, inB, drive, H } = A, g = G(), used = [];
    const avoid = []; for (const t of g.streamer.boulevardTrees || []) avoid.push([t.x, t.z, 1.6]); for (const l of g.streetlights?.lamps || []) avoid.push([l.x, l.z, 1.4]);
    const pos = (i, d) => { const [x, z, ux, uz] = R[i]; return [x - uz * d, z + ux * d, Math.atan2(ux, uz)]; };
    const top = (x, z) => { const h = H(x, z), t = coll.roadAt(x, z, h + .6); return Math.max(h, t > h - .2 ? t : h) + LIFT; };
    const free = (x, z, r, min = .7) => drive(x, z) > min && !inB(x, z) && !coll.hits?.({ x, z }, r) && Math.hypot(x - sx, z - sz) > 10 && !avoid.some(([a, b, q]) => (a - x) ** 2 + (b - z) ** 2 < (q + r) ** 2) && !used.some(([a, b, q]) => (a - x) ** 2 + (b - z) ** 2 < (q + r) ** 2);
    const shade = (x, y, z, yaw, w, h, d, col) => B.push([x, y + h / 2, z, yaw, w, h, d, col]);
    const block = (T, x, z, w, d, y, list = C) => list.push(solid([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([u, v]) => T.W(x + u * w / 2, z + v * d / 2)), y));
    const first = p.a === 0 || sectionAt(R[p.a - 1], cut) !== sec || p.k % 3 === 0, stageNear = i => Math.hypot(R[i][0] - sx, R[i][1] - sz) < 11;
    // signpost: slim red post with a two sided board that faces along the street
    if (first) for (let i = p.a + 3, n = 0; i < p.b - 2 && !n; i += 3) for (const sd of [-1, 1]) {
      const e = at(i)[sd < 0 ? 0 : 1], d = sd * (e - .75), [x, z, yaw] = pos(i, d);
      if (n || e < 2.6 || Math.abs(d - p.tac) < .6 || !free(x, z, .55)) continue;
      const y = top(x, z), T = shaper(o, x, y, z, yaw);
      T.box(0, 0, 0, .34, .05, .34, DARK); T.box(-.32, .05, 0, .1, 3.1, .1, RED); T.box(.02, 1.18, 0, .56, 1.84, .07, RED);
      for (const q of [-1, 1]) T.face(BOARD(sec), .02, 1.2, q * .037, .54, 1.78, q);
      const [bx, bz] = T.W(.02, 0), [cx, cz] = T.W(-.32, 0); shade(bx, y + 1.2, bz, yaw, .5, 1.78, .05, RED); shade(cx, y, cz, yaw, .07, 3, .07, RED); block(T, -.1, 0, .6, .2, y + 3.1); used.push([x, z, .8]); n = 1;
    }
    yield;
    // bollards across the street where the paving meets a driveway
    for (let i = p.a; i < p.b; i++) {
      const m0 = drive(R[i][0], R[i][1]), m1 = drive(R[i + 1][0], R[i + 1][1]);
      if ((m0 - .45) * (m1 - .45) > 0) continue;
      const [l, q] = at(i);
      for (let d = -Math.ceil(l) + .5; d < q - .3; d += 1.5) {
        if (d < -l + .4) continue;
        // slide along the street until this spot is .45 m in from the driveway's pavement
        let best = null; for (let j = Math.max(0, i - 10); j <= Math.min(R.length - 1, i + 10); j++) { const [x, z] = pos(j, d), e = Math.abs(drive(x, z) - .45); if (!best || e < best[0]) best = [e, x, z]; }
        const [e, x, z] = best; if (e > .4 || Math.abs(d - p.tac) < .3 || !free(x, z, .2, .1)) continue;
        const y = top(x, z), T = shaper(o, x, y, z, 0);
        T.cyl(0, 0, 0, .1, .1, .04, 10, DARK); T.cyl(0, .04, 0, .06, .06, .8, 10, STEEL); T.cyl(0, .62, 0, .063, .063, .1, 10, RED, false); T.cyl(0, .84, 0, .06, .035, .03, 10, STEEL);
        shade(x, y, z, 0, .08, .8, .08, STEEL); block(T, 0, 0, .13, .13, y + .87); used.push([x, z, .15]);
      }
      yield;
    }
    // edge furniture every 9 to 13 m: planters mostly, poster columns and boards, benches, racks in the fashion street
    for (let i = p.a + 4 + Math.floor(hash(p.k, 3) * 5), n = 0; i < p.b - 3; i += 11 + Math.floor(hash(i, 4) * 6), n++) {
      yield;
      if (stageNear(i)) continue;
      const sd = (n + p.k) % 2 ? 1 : -1, e = at(i)[sd < 0 ? 0 : 1], h = hash(i, 9), [x, z, yaw] = pos(i, sd * (e - .55));
      if (e < 2.3) continue;
      const y = top(x, z), T = shaper(o, x, y, z, yaw); // local z runs along the street
      const rack = sec === 2 || sec === 1 && h > .8, poster = sec === 1 || sec >= 3 && sec <= 5;
      const zone = Math.abs(sd * (e - .55) - p.tac) < .75; if (zone) continue;
      if (rack && h > .35) { // two clothes rails
        if (!free(x, z, .9)) continue;
        T.box(0, 0, -.72, .5, .03, .04, DARK, 3); T.box(0, 0, .72, .5, .03, .04, DARK, 3); for (const q of [-.72, .72]) T.box(0, .03, q, .035, 1.5, .035, DARK, 3); T.box(0, 1.51, 0, .035, .035, 1.5, DARK, 3);
        for (let c = 0; c < 13; c++) { const v = CLOTH[Math.floor(hash(i + c, 12) * CLOTH.length)], len = .58 + .32 * hash(i + c, 13), zc = -.6 + c * .1; T.box(0, 1.44 - len, zc, .4 + .06 * hash(i, c), len, .055, v, 3); T.box(0, 1.44, zc, .14, .06, .03, v.map(q => q * .8), 3); T.box(.24, 1.44 - len * .62, zc, .09, len * .56, .045, v.map(q => q * .85), 3); T.box(-.24, 1.44 - len * .62, zc, .09, len * .56, .045, v.map(q => q * .85), 3); }
        block(T, 0, 0, .5, 1.5, y + 1.5, K); used.push([x, z, 1]);
      } else if (poster && h > .55) { // poster column
        if (!free(x, z, .6)) continue;
        const cs = [0, 1, 2, 3].map(q => POSTER((i + q * 3) % 8)), cs2 = [0, 1, 2, 3].map(q => POSTER((i + 5 + q * 3) % 8));
        T.cyl(0, 0, 0, .5, .5, .16, 20, STONE2); T.cyl(0, .16, 0, .44, .44, 2.2, 20, DARK, false); T.cyl(0, .24, 0, .446, .446, .98, 20, DARK, false, cs); T.cyl(0, 1.26, 0, .446, .446, .98, 20, DARK, false, cs2); T.cyl(0, 2.36, 0, .54, .54, .09, 20, RED); T.cyl(0, 2.45, 0, .5, .12, .14, 20, RED, true);
        shade(x, y, z, .4, .6, 2.36, .6, DARK); block(T, 0, 0, .86, .86, y + 2.5); used.push([x, z, .9]);
      } else if (poster && h > .3) { // free standing board with three posters a side, along the street
        if (!free(x, z, .9)) continue;
        for (const q of [-1.02, 1.02]) T.box(0, 0, q, .07, 1.98, .07, DARK); T.box(0, .5, 0, .05, 1.4, 2.0, WOOD); T.box(0, 1.9, 0, .16, .05, 2.2, DARK);
        const side = shaper(o, x, y, z, yaw + Math.PI / 2); for (const q of [-1, 1]) for (let c = 0; c < 3; c++) side.face(POSTER((i + c * 3 + (q > 0 ? 1 : 0)) % 8), (c - 1) * .65, .72 + .04 * hash(i, c), q * .028, .6, .84, q);
        shade(x, y + .5, z, yaw, .03, 1.4, 1.98, DARK); block(T, 0, 0, .14, 2.12, y + 1.95); used.push([x, z, 1.2]);
      } else { // planter box with evergreen shrubs
        if (!free(x, z, .8)) continue;
        const col = (p.k + n) % 3 ? POT : lin(0x7c3a31);
        T.box(0, .04, 0, .6, .5, 1.7, col); T.box(0, 0, 0, .5, .05, 1.6, DARK); T.box(0, .54, .82, .64, .05, .08, col); T.box(0, .54, -.82, .64, .05, .08, col); T.box(.29, .54, 0, .07, .05, 1.7, col); T.box(-.29, .54, 0, .07, .05, 1.7, col); T.box(0, .5, 0, .52, .05, 1.6, SOIL);
        const leaf = LEAF[+(plantSeason().k === 'bare')];
        for (let c = 0; c < 4; c++) T.bush((hash(i, c + 20) - .5) * .06, .7, -.6 + c * .4, .29, .2 + .14 * hash(i, c + 30), .27, leaf.map(v => v * (.85 + .3 * hash(i, c + 40))), i * 7 + c);
        shade(x, y, z, yaw, .54, .7, 1.6, col); block(T, 0, 0, .64, 1.74, y + .6); used.push([x, z, 1.1]);
      }
    }
    // the stage and its seats, in the piece that holds the show's spot
    if (stageRow >= p.a && stageRow < p.b) {
      const y = top(sx, sz), T = shaper(o, sx, y, sz, STAGE.yaw), r = STAGE.r;
      // stone disc of three rings with a dark rim, laid along the slope of the street (performers stand on street level)
      for (const [r0, r1, h, col] of [[0, .75, .022, STONE], [.75, 1.5, .02, STONE2], [1.5, r - .12, .022, STONE], [r - .12, r, .035, DARK]]) for (let k = 0; k < 36; k++) {
        const a = k / 36 * 6.28318, b = (k + .94) / 36 * 6.28318, f = (q, t) => { const x = Math.sin(t) * q, z = Math.cos(t) * q; return [x, top(sx + x, sz + z) - y + h + .01, z]; }, v = .86 + .25 * hash(k, r1 * 8);
        T.quad([f(r1, a), f(r1, b), f(r0, b), f(r0, a)], [0, 1, 0], col.map(c => c * v));
        if (r1 === r) T.quad([...[a, b].map(t => { const v = f(r, t); return [v[0], v[1] - .08, v[2]]; }), f(r, b), f(r, a)], [Math.sin(a), 0, Math.cos(a)], DARK);
      }
      const [s0, s1, s2] = STAGE.seats, D = Math.PI / 180;
      for (const [a, b] of SEATS) {
        const pts = [], ok = [a, (a + b) / 2, b].every(t => [s0, s2 + .1].every(q => { const x = sx + Math.sin(t * D) * q, z = sz + Math.cos(t * D) * q; pts.push([x, z]); return drive(x, z) > .3 && !inB(x, z) && !coll.hits?.({ x, z }, .25); }));
        if (!ok) continue;
        const base = Math.min(...pts.map(([x, z]) => top(x, z))) - y;
        for (const [q0, q1, h] of [[s0, s1, .4], [s1, s2, .8]]) for (let k = 0; k < 3; k++) {
          const t0 = (a + (b - a) * k / 3) * D, t1 = (a + (b - a) * (k + 1) / 3) * D, f = (q, t, v) => [Math.sin(t) * q, v, Math.cos(t) * q], tm = (t0 + t1) / 2, n = [Math.sin(tm), 0, Math.cos(tm)], col = STONE.map(c => c * (.9 + .16 * hash(k + a, 6)));
          T.quad([f(q1, t0, h), f(q1, t1, h), f(q0, t1, h), f(q0, t0, h)], [0, 1, 0], col);
          T.quad([f(q1 - .07, t0 + .01, h + .025), f(q1 - .07, t1 - .01, h + .025), f(q0 + .05, t1 - .01, h + .025), f(q0 + .05, t0 + .01, h + .025)], [0, 1, 0], WOOD.map(c => c * (.85 + .3 * hash(k + b, h * 10))));
          T.quad([f(q0, t1, base), f(q0, t0, base), f(q0, t0, h), f(q0, t1, h)], n.map(v => -v), col.map(c => c * .86));
          T.quad([f(q1, t0, base), f(q1, t1, base), f(q1, t1, h), f(q1, t0, h)], n, col.map(c => c * .8));
          if (!k) T.quad([f(q1, t0, base), f(q0, t0, base), f(q0, t0, h), f(q1, t0, h)].reverse(), [-Math.cos(t0), 0, Math.sin(t0)], col.map(c => c * .8));
          if (k === 2) T.quad([f(q0, t1, base), f(q1, t1, base), f(q1, t1, h), f(q0, t1, h)].reverse(), [Math.cos(t1), 0, -Math.sin(t1)], col.map(c => c * .8));
        }
        const tm = (a + b) / 2 * D, w = 2 * s0 * Math.sin((b - a) / 2 * D) * .94; for (const [q, h] of [[s0 + .27, .38], [s1 + .27, .78]]) shade(sx + Math.sin(tm) * q, y + base, sz + Math.cos(tm) * q, tm, w, h - base, .4, STONE);
        C.push(solid([[s0, a], [s0, b], [s2, b], [s2, a]].map(([q, t]) => [sx + Math.sin(t * D) * q, sz + Math.cos(t * D) * q]), y + .8));
      }
    }
    p.f = o; p.B = B; p.C = C; p.K = K;
  }

  function material() {
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9, metalness: 0, envMapIntensity: .25, polygonOffset: true, polygonOffsetFactor: -2.2, polygonOffsetUnits: -6 });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, { uFill, uGlow, uOpen, uAtlas, uStage });
      s.vertexShader = HEAD_V + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvG=aG;vL=aL;vR=uv;vRW=position;if(aG.x>2.5&&uOpen<.5)transformed=vec3(0.);').replace('#include <common>', '#include <common>\n#ifndef USE_UV\n#endif');
      s.fragmentShader = HEAD_F + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
float rKind=floor(vG.x+.5);
if(rKind<.5)diffuseColor.rgb=redRoad();
else if(rKind>4.5){
  // leaves: far off the smallest pictures run together, so less of a leaf is enough to keep the card
  float l=texture2D(uAtlas,vR).g;if(l<mix(.09,.03,smoothstep(.002,.012,fwidth(vR.x))))discard;
  diffuseColor.rgb*=.35+2.1*l;
}else if(rKind>3.5)diffuseColor.rgb=alley(diffuseColor.rgb);
else if(rKind>1.5&&rKind<2.5)diffuseColor.rgb=texture2D(uAtlas,vR).rgb*(.86+.1*rN(vRW.xy*3.));
else diffuseColor.rgb*=(.88+.2*rN(vRW.xz*9.+vRW.y*13.))*(.72+.28*smoothstep(0.,.25,vG.y));`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if(rKind<.5||rKind>3.5&&rKind<4.5){
  // the same night floor light as the road around it, shop light falling in from both sides
  float side=rKind>3.5?.5:exp(-(vR.y+vG.y)*.45)+exp(-(vG.z-vR.y)*.45);
  vec3 dim=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.4,.4,.2))),.42);
  totalEmissiveRadiance+=uFill*min(dim/.17,vec3(1.3))+uGlow*dim*(vec3(.15,.125,.10)+vec3(.55,.42,.27)*side*(.45+.8*rN(vR*vec2(.16,.1)+3.)));
}else totalEmissiveRadiance+=diffuseColor.rgb*uGlow*(rKind>1.5&&rKind<2.5?.42:.16);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nif(rKind<.5||rKind>3.5&&rKind<4.5)roughnessFactor=.82+.12*rN(vR*2.);');
    };
    m.customProgramCacheKey = () => 'red-road-v2';
    return m;
  }
  function* merge() {
    const parts = []; for (const p of pieces) if (p.done) parts.push(p.o, p.f);
    let nv = 0, ni = 0; for (const p of parts) { nv += p.P.length / 3; ni += p.I.length; }
    if (!nv) return false;
    const A = { position: [3, 'P'], normal: [3, 'N'], color: [3, 'C'], uv: [2, 'U'], aG: [4, 'G'], aL: [4, 'L'] }, geo = new THREE.BufferGeometry(), I = new Uint32Array(ni);
    for (const k in A) { const [w, f] = A[k], a = new Float32Array(nv * w); let o = 0; for (const p of parts) { a.set(p[f], o); o += p[f].length; } geo.setAttribute(k, new THREE.BufferAttribute(a, w)); yield; }
    let v = 0, o = 0; for (const p of parts) { for (let i = 0; i < p.I.length; i++) I[o++] = p.I[i] + v; v += p.P.length / 3; if (!(o & 7)) yield; }
    geo.setIndex(new THREE.BufferAttribute(I, 1)); yield;
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of parts) for (let i = 0; i < p.P.length; i += 24) { x0 = Math.min(x0, p.P[i]); x1 = Math.max(x1, p.P[i]); y0 = Math.min(y0, p.P[i + 1]); y1 = Math.max(y1, p.P[i + 1]); z0 = Math.min(z0, p.P[i + 2]); z1 = Math.max(z1, p.P[i + 2]); }
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), Math.hypot(x1 - x0, y1 - y0 + 8, z1 - z0) / 2 + 4); yield;
    if (!mesh) {
      const cv = document.createElement('canvas'); if (yield* drawAtlas(cv)) { tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8; uAtlas.value = tex; }
      yield;
      mesh = new THREE.Mesh(geo, material()); mesh.name = 'red-road'; mesh.receiveShadow = true;
    } else { mesh.geometry.dispose(); mesh.geometry = geo; }
    yield;
    scene.userData.redRoad = { maxMs, tris: ni / 3, verts: nv, alleys: pieces.flatMap(p => p.done ? p.alleys : []), pieces: pieces.filter(p => p.done).length, of: pieces.length };
    const boxes = pieces.flatMap(p => p.done ? p.B : []), M = new Float32Array(boxes.length * 16), C = new Float32Array(boxes.length * 3);
    boxes.forEach(([x, y, z, yaw, w, h, d, c], i) => { M4.compose(V.set(x, y, z), Q.setFromAxisAngle(UP, yaw), S3.set(w, h, d)); M4.toArray(M, i * 16); C.set(c, i * 3); });
    furn = [M, C, boxes.length]; colls = pieces.flatMap(p => p.done ? p.C : []); rackColls = pieces.flatMap(p => p.done ? p.K : []);
    if (shown) { shown = false; show(true); }
    return true;
  }
  const unlist = () => { const ex = G()?.streamer?.collider?.extra; if (ex) for (const c of listed) { const i = ex.indexOf(c); if (i >= 0) ex.splice(i, 1); } listed = []; };
  function show(on) {
    if (on === shown || on && !(mesh && furn)) return;
    shown = on; unlist();
    if (on) { scene.add(mesh); if (furn[2]) pool.set('red-road', ...furn); listed = open ? [...colls, ...rackColls] : colls.slice(); G().streamer.collider.extra.push(...listed); glow(); }
    else { mesh.removeFromParent(); pool.clear('red-road'); glow(); }
  }
  // The spots of the busking stage light the ground round it a little (rows of street-glow.js).
  function glow() {
    const l = G()?.streetlights; if (!l) return;
    if (shown) (l.areaFronts ||= new Map()).set('red-road', [0, 1, 2].map(k => [sx, sz, G().heightAt(sx, sz) + 2.9, '', 0, Math.sin(k * 2.094) * 1.3, Math.cos(k * 2.094) * 1.3, 1, .6])); else l.areaFronts?.delete('red-road');
  }
  function pump() {
    const t0 = performance.now();
    while (job && !dead && performance.now() - t0 < 4) { const r = job.it.next(); if (r.done) { if (job.p) { if (r.value) { job.p.done = 1; dirty = true; } else job.p.wait = performance.now() + 1500; } job = null; } }
    maxMs = Math.max(maxMs, performance.now() - t0);
    if (job && !dead) setTimeout(pump, 12); else if (!dead) next();
  }
  function next() {
    if (job || dead || !pieces) return;
    const P = G()?.st?.pos; if (!P) return;
    const now = performance.now(); let best = null, bd = SHOW * SHOW;
    for (const p of pieces) { if (p.done || p.wait > now) continue; const d = (p.x - P.x) ** 2 + (p.z - P.z) ** 2; if (d < bd) { bd = d; best = p; } }
    if (dirty && (!best || !furn)) { dirty = false; job = { p: null, it: merge() }; } else if (best) job = { p: best, it: buildPiece(best) };
    if (job) setTimeout(pump, 0);
  }
  // Nobody has been near for 45 s: give the numbers back (about 10 MB). The next visit builds them again, the poster picture and the shader stay.
  let away = 0;
  function release() {
    job = null; dirty = false; R = pieces = furn = null; colls = []; rackColls = []; shops.clear();
    if (mesh) { mesh.geometry.dispose(); mesh.geometry = new THREE.BufferGeometry(); }
  }
  const mid = { x: X(126.9222), z: Z(37.5527) };
  const tick = setInterval(() => {
    if (dead) return;
    const g = G(), P = g?.st?.pos, sr = g?.streamer;
    if (!P || !sr?.collider?.roadAt || !sr.roadsOfChunk || !g.heightAt) return;
    if (Math.hypot(P.x - mid.x, P.z - mid.z) > SHOW + 560) { show(false); if (R && ++away > 45) release(); return; }
    away = 0;
    if (!R) {
      R = rows(); cut = cutS(R); R.forEach((r, i) => { if (Math.hypot(r[0] - sx, r[1] - sz) < Math.hypot(R[stageRow][0] - sx, R[stageRow][1] - sz)) stageRow = i; }); pieces = []; const n = Math.round(PIECE / STEP);
      // pieces end at the first crossing, so the guide strip can change sides there
      const ci = R.findIndex(r => r[4] >= cut); let k = 0;
      for (const [a, b] of [[0, ci], [ci, R.length - 1]]) for (let i = a; i < b; i += n) { let e = Math.min(b, i + n); if (b - e < 12) e = b; const m = R[(i + e) >> 1]; pieces.push({ a: i, b: e, k: k++, x: m[0], z: m[1], wait: 0, tac: a ? 2.4 : -3.25 }); if (e === b) break; }
    }
    const near = pieces.some(p => (p.x - P.x) ** 2 + (p.z - P.z) ** 2 < SHOW * SHOW);
    const h = +g.hour >= 0 ? +g.hour % 24 : g.clockH?.() ?? 12, o = h >= 11 && h < 22;
    if (o !== open) { open = o; uOpen.value = +o; if (shown) { shown = false; show(true); } }
    if (near) next();
    show(near);
    if (sr.mats?.road?.emissive) uFill.value.copy(sr.mats.road.emissive);
    lamp ||= scene.getObjectByName?.('streetlight-pools') || null; uGlow.value = lamp?.material?.uniforms?.uGlow?.value || 0;
  }, 1000);
  return {
    get mesh() { return mesh; },
    dispose() { dead = 1; clearInterval(tick); shown = false; glow(); unlist(); mesh?.removeFromParent(); mesh?.geometry.dispose(); mesh?.material.dispose(); tex?.dispose(); pool.clear('red-road'); pool.release(); },
  };
}
