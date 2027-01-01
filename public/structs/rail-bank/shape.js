// The sides of a bank: a slope of ballast and earth, and where that would run into the next road or yard, a retaining wall
// at its foot. Drawn into the rail mesh.
const EARTH = [.19, .165, .11], STONE = [.2, .19, .18], WALL = [.33, .325, .31], EDGE = [.42, .415, .4];
export const FOOT = 4.4, SHOULDER = 1.6; // metres from the middle of the track to the wall, and to the edge of the ballast
const SLOPE = 1.4, SINK = .3;
const { max, min } = Math;

// Section on one side: the bed is h over the ground beside it. Returns [metres out, metres under the bed] from the
// shoulder down: one point where the slope reaches the ground, or two with a wall.
export function section(h, shoulder = SHOULDER) {
  const reach = (FOOT - shoulder) / SLOPE;
  return h <= reach ? [[shoulder + max(.3, h) * SLOPE, h + SINK]] : [[FOOT, reach], [FOOT, h + SINK]];
}

// kit: { quad, conc }. O(point, sideways, up): world place. a, b: neighbouring points with .bank = [left, right] ground
// heights, .twin = [left, right] metres to the middle of a double track, .cap at an open end. sd: -1 left, 1 right.
// fine: near enough to see the coping of the wall.
export function drawSide({ quad, conc }, O, a, b, sd, top, fine = true) {
  const side = sd < 0 ? 0 : 1, ma = a.twin?.[side], mb = b.twin?.[side];
  for (const p of [a, b]) if (p.cap && p.high) drawEnd(quad, O, p, sd, top);
  if (ma && mb) { quad(O(a, SHOULDER * sd, top), O(b, SHOULDER * sd, top), O(b, mb * sd, top - .15), O(a, ma * sd, top - .15), STONE); return; }
  const h = p => max(0, p[2] + top - (p.bank ? p.bank[side] : p[2] - .6)), A = section(h(a)), B = section(h(b)), n = max(A.length, B.length);
  while (A.length < n) A.push(A[0]);
  while (B.length < n) B.push(B[0]);
  const at = (p, [o, d]) => O(p, o * sd, top - d);
  quad(O(a, SHOULDER * sd, top), O(b, SHOULDER * sd, top), at(b, B[0]), at(a, A[0]), EARTH);
  if (n < 2) return;
  const ha = A[1][1] - A[0][1], hb = B[1][1] - B[0][1];
  quad(at(a, A[0]), at(b, B[0]), at(b, B[1]), at(a, A[1]), WALL, conc(a[4], ha), conc(b[4], hb), conc(b[4], 0), conc(a[4], 0));
  if (!fine) return;
  const lip = (p, [o, d]) => O(p, (o - .3) * sd, top - d + .12), rim = (p, [o, d]) => O(p, o * sd, top - d + .12);
  if (min(ha, hb) > .4) { quad(lip(a, A[0]), lip(b, B[0]), rim(b, B[0]), rim(a, A[0]), EDGE); quad(rim(a, A[0]), rim(b, B[0]), at(b, B[0]), at(a, A[0]), EDGE); }
}

// Half of the wall across a bank where the track data stops.
function drawEnd(quad, O, p, sd, top) {
  const [first, last] = section(max(0, p[2] + top - p.bank[sd < 0 ? 0 : 1]));
  quad(O(p, 0, top), O(p, SHOULDER * sd, top), O(p, first[0] * sd, top - first[1]), O(p, 0, top - first[1]), WALL);
  if (last) quad(O(p, 0, top - first[1]), O(p, first[0] * sd, top - first[1]), O(p, last[0] * sd, top - last[1]), O(p, 0, top - last[1]), WALL);
}
