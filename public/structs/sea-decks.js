// Vertical alignment of the long sea crossings: Incheon, Yeongjong, Namhae, Machang and the west half of Geoga. The regional road rule keeps every deck 7.9 m over the
// ground, so ships could not pass and each chunk joint sagged to the water. Here the height is a function of the place,
// so pieces cut at chunk edges, both carriageways, traffic, barriers and the airport railway meet by themselves.
// Known: Incheon Bridge clears 74 m over an 800 m span (80 + 260 + 800 + 260 + 80 m), then 1.8 km of 150 m spans and
// 50 m spans. Yeongjong Bridge has a 125 + 300 + 125 m suspension part, roads on two levels, rails on the lower one.
// Estimated: deck levels (clearance + high tide + girder), the 3% grade, the crest curve and the gap between levels.
// Bridges with v run from land to land and take their level from it: [metres from midspan, height] with rounded corners.
// Known: Namhae spans 128 + 404 + 128 m. Machang spans 170 + 400 + 170 m and clears 64 m over 350 m. The three pylons of
// Geoga stand 230 m apart with side spans of 108 m and clear 36 m. Their land ends follow the ground of the game.
const { hypot, abs, max, min, floor } = Math;
const GRADE = .03, BASE = 8.05, BLEND = 6;

export const SEA_DECKS = [
  { id: 'incheon', top: 80, crest: 740, mid: [-36305.1, 16943.4], reach: 5600, half: 35,
    axis: [[-39899, 12525], [-38100, 15431], [-38000, 15582], [-37900, 15718], [-37800, 15841], [-37699, 15954],
      [-37599, 16057], [-37499, 16152], [-37400, 16236], [-37200, 16388], [-37100, 16455], [-35601, 17376],
      [-35401, 17493], [-35201, 17593], [-35001, 17679], [-34901, 17717], [-34701, 17783], [-34500, 17839],
      [-34299, 17881], [-34100, 17911], [-33800, 17937], [-33600, 17941], [-33399, 17936], [-33299, 17930],
      [-33098, 17906], [-32899, 17871], [-31601, 17585]] },
  { id: 'yeongjong', top: 46, low: 38.5, crest: 275, mid: [-34868.3, 2367.8], reach: 1600, half: 40,
    axis: [[-36351.4, 2968.1], [-33385.2, 1767.5]] },
  // hang: the part the pylon model holds. piers: pier lines, clear of the shore roads. r: half length of a vertical curve
  { id: 'namhae', mid: [78886.6, 290930], reach: 520, half: 5, r: 12, hang: [-330, 330], piers: [-405, -368],
    v: [[-508.9, 27.3], [-480, 32.2], [-400, 31], [0, 31.5], [180, 32], [407.9, 42.9]],
    axis: [[78796.1, 290520], [78867.5, 290535.5], [78881.7, 290538], [78904.1, 290538.8], [78910.6, 290541.9], [78915.9, 290549.4],
      [78918.2, 290558.9], [78920.2, 290575.6], [78918.5, 290607.3], [78860.7, 291189.8], [78852.7, 291287.1], [78854.3, 291295.7],
      [78856.4, 291300], [78868.6, 291314.8], [78882.6, 291323.4]] },
  { id: 'machang', mid: [142627.5, 266660], reach: 1400, half: 9, r: 150, hang: [-370, 370],
    piers: [-1230, -1160, -1060, -1000, -770, -640, -500, 435, 540, 610, 680, 750, 820],
    v: [[-1379.2, 39.4], [-1000, 40.5], [-330, 68], [200, 68.6], [928.2, 78.3]],
    axis: [[141349.4, 267007.3], [141437.3, 267015.5], [141564.7, 267031.8], [141700.9, 267046.5], [141756.2, 267047.3], [141874, 267039.4],
      [141932.8, 267030.4], [142004.4, 267013.6], [142036.7, 267003.7], [142103.2, 266977.8], [142174.8, 266947.1], [142246.5, 266900.9],
      [142404.5, 266803.2], [142708.4, 266607.9], [142777.8, 266567.8], [142844.6, 266519.8], [142905.7, 266481.9], [143055.5, 266384.4],
      [143114.3, 266351.4], [143135.9, 266340.8], [143194.1, 266317.1], [143256.3, 266299.1], [143300.5, 266289.4], [143367.4, 266281],
      [143454.5, 266278.1]] },
  { id: 'geoga', mid: [154447, 282809.3], reach: 860, half: 9, r: 150, hang: [-338, 338],
    piers: [-698, -608, -518, -428, 428, 518, 608, 698, 788],
    v: [[-767.6, 41.2], [250, 40.3], [844.7, 24]],
    axis: [[153679.7, 282831.7], [154601.7, 282804.8], [154840.8, 282795.3], [154896.1, 282796.1], [155012.7, 282800.4], [155103.4, 282808.1],
      [155212.3, 282821.2], [155289.3, 282833.3]] },
];

function project(x, z, axis) {
  let best = 1e9, at = 0, side = 0, run = 0;
  for (let i = 1; i < axis.length; i++) {
    const [ax, az] = axis[i - 1], dx = axis[i][0] - ax, dz = axis[i][1] - az, L = hypot(dx, dz);
    const t = max(0, min(L, ((x - ax) * dx + (z - az) * dz) / L)), px = ax + dx / L * t, pz = az + dz / L * t;
    const d = hypot(x - px, z - pz);
    if (d < best) { best = d; at = run + t; side = ((z - az) * dx - (x - ax) * dz) / L; }
    run += L;
  }
  return [at, side, best];
}
for (const b of SEA_DECKS) {
  b.s0 = project(...b.mid, b.axis)[0];
  b.box = [0, 1].flatMap(k => [min(...b.axis.map(p => p[k])) - b.half, max(...b.axis.map(p => p[k])) + b.half]);
}

// { b, d: metres along the road from midspan, side: metres right of the axis } or null
export function seaSite(x, z) {
  for (const b of SEA_DECKS) {
    if (x < b.box[0] || x > b.box[1] || z < b.box[2] || z > b.box[3]) continue;
    const [s, side, off] = project(x, z, b.axis), d = s - b.s0;
    if (off <= b.half && abs(d) <= b.reach) return { b, d, side };
  }
  return null;
}
// A parabola over the crest, a steady grade beyond it, eased into the low viaduct.
export function deckLevel({ b, d }, low, base = BASE) {
  if (b.v) {
    const { v, r } = b;
    let y = v[0][1], last = 0;
    for (let i = 1; i < v.length; i++) {
      const [d0, y0] = v[i - 1], g = (v[i][1] - y0) / (v[i][0] - d0), t = d - d0;
      y += (g - last) * (i < 2 || t > r ? t : t < -r ? 0 : (t + r) ** 2 / (4 * r));
      last = g;
    }
    return y;
  }
  const a = abs(d), y = (low && b.low || b.top) - GRADE * (a < b.crest ? a * a / (2 * b.crest) : a - b.crest / 2);
  return max(y, base) + max(0, 1 - abs(y - base) / BLEND) ** 2 * BLEND / 4;
}
// The narrow roads of Yeongjong Bridge run on its lower level.
export const lowerRoad = (b, w) => !!b.low && w < 9;

// Sites of a road piece. On a bridge with v both ends must lie on the axis, so roads that pass below keep their level.
function sites(P) {
  const at = P.map(p => seaSite(p[0], p[1])), b = at[0]?.b, on = b?.v && at.at(-1)?.b === b;
  return at.map(s => s && (on || !s.b.v) ? s : null);
}
// A road that passes below such a bridge. The survey of decks can take the bridge above for it, so it keeps its own height.
export const underSeaDeck = P => sites(P).every(at => !at) && P.some(p => seaSite(p[0], p[1]));
// c: road class. The two crossings of Incheon carry expressways only.
export function raiseSeaDeck(P, Y, w, c = 0) {
  sites(P).forEach((at, i) => {
    if (at?.b.v) Y[i] = deckLevel(at);
    else if (at && c < 2) Y[i] = max(Y[i], deckLevel(at, lowerRoad(at.b, w)));
  });
}
export function seaRailLevel(x, z) {
  const at = seaSite(x, z);
  return at?.b.low ? deckLevel(at, true, 6.9) : -Infinity;
}

// Pier lines stand at fixed stations, so both carriageways share them. The pylon models own the cable supported spans.
function spanAt(b, d) {
  const a = abs(d);
  if (b.low) return a < 290 ? 0 : 125;
  return a < 740 ? 0 : a < 1640 ? 150 : 50;
}
export const PANEL = 15, GIRDER = 3.6;
const held = ({ b, d }) => b.v ? d > b.hang[0] && d < b.hang[1] : abs(d) <= 670;
// Returns false when P is not on a sea deck: the caller then sets its usual piers.
export function seaPiers(P, Y, w, draw) {
  const at = sites(P);
  if (!at.some(Boolean)) return false;
  for (let i = 1; i < P.length; i++) {
    const A = at[i - 1], B = at[i];
    if (!A || !B || A.b !== B.b) continue;
    const b = A.b, low = lowerRoad(b, w), lo = min(A.d, B.d), hi = max(A.d, B.d);
    const point = d => {
      const t = (d - A.d) / (B.d - A.d || 1), p = P[i - 1], q = P[i];
      return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, Y[i - 1] + (Y[i] - Y[i - 1]) * t, A.side + (B.side - A.side) * t];
    };
    const L = hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]) || 1, flip = B.d < A.d ? -1 : 1;
    const ux = (P[i][0] - P[i - 1][0]) / L * flip, uz = (P[i][1] - P[i - 1][1]) / L * flip;
    // the upper level of the double deck rests on the trusses below it
    const upper = b.low && !low && deckLevel(A) - deckLevel(A, true) > 5;
    for (const k of b.piers || []) if (k > lo && k <= hi) draw.pier(point(k), ux, uz, GIRDER + .9);
    const gap = upper || b.v ? 0 : spanAt(b, (lo + hi) / 2);
    if (gap) for (let k = floor(lo / gap) + 1; k * gap <= hi; k++) draw.pier(point(k * gap), ux, uz, b.low ? 2.45 : GIRDER + .9);
    if (low) for (let k = floor(lo / PANEL) + 1; k * PANEL <= hi; k++) {
      const s = { b, d: k * PANEL }, n = { b, d: (k + 1) * PANEL };
      const top = deckLevel(s), base = deckLevel(s, true);
      if (top - base > 5) draw.truss(point(k * PANEL), ux, uz, top - base, deckLevel(n) - top, deckLevel(n, true) - base, k & 1, abs(s.d + PANEL / 2) > b.crest);
    }
  }
  // concrete box girder under each carriageway outside the cable supported part, a row about every 12 m
  let run = [];
  const flush = () => { if (run.length > 1) draw.girder(run.map(i => P[i]), run.map(i => Y[i])); run = []; };
  for (let i = 0, last = null; i < P.length; i++) {
    const s = at[i], open = s && !s.b.low && !held(s), end = i + 1 === P.length || !at[i + 1] || held(at[i + 1]);
    if (!open) flush();
    else if (!run.length || end || hypot(P[i][0] - last[0], P[i][1] - last[1]) > 11) { run.push(i); last = P[i]; }
  }
  flush();
  return true;
}
