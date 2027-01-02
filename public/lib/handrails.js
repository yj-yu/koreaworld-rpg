// Where the rails lie that a hand can hold: the hand rails of footbridge stairs, the top rails of footbridge decks and of the timber
// walks on the hills. Who draws a rail says so here (or in globalThis.__koopRails, before this file is there), and whoever has a hand
// free asks for the one beside them: the player (public/interact/rail.js) and the citizens (public/people/habits.js).
// A rail is a straight piece: two ends in the world (top of the bar) and the direction from it to the people.
const { floor, abs, hypot, min, max, sin, PI } = Math;
const CELL = 4, AREA = 64, MOST = 2500, BITE = 64;          // metres, metres, pieces that are kept, pieces taken in at a time
const cells = new Map(), key = (i, j) => i * 73856093 ^ j * 19349663;
const waiting = globalThis.__koopRails ||= [], known = new Map(); let total = 0;
export const size = () => known.size, pending = () => waiting.length;

function each(r, f) {
  for (let i = floor((min(r.ax, r.bx) - .9) / CELL); i <= floor((max(r.ax, r.bx) + .9) / CELL); i++)
    for (let j = floor((min(r.az, r.bz) - .9) / CELL); j <= floor((max(r.az, r.bz) + .9) / CELL); j++) {
      const x = (i + .5) * CELL - r.ax, z = (j + .5) * CELL - r.az;
      if (abs(x * r.uz - z * r.ux) < CELL * .71 + .9) f(key(i, j));                    // a long rail passes by many squares of its box
    }
}
// nx, nz: from the rail towards the walk. The oldest make room for new ones.
export function addRail(ax, ay, az, bx, by, bz, nx, nz) {
  const long = hypot(bx - ax, bz - az); if (!(long > .05)) return;
  let id = 17; for (const v of [ax, az, bx, bz, ay]) id = Math.imul(id, 1000003) ^ Math.round(v * 20); if (known.has(id)) return;
  const ux = (bx - ax) / long, uz = (bz - az) / long, s = uz * nx - ux * nz < 0 ? -1 : 1;
  const r = { ax, ay, az, bx, by, bz, nx: uz * s, nz: -ux * s, long, ux, uz, rise: (by - ay) / long };
  total++; known.set(id, r); each(r, k => { const c = cells.get(k); if (c) c.push(r); else cells.set(k, [r]); });
  if (known.size > MOST) {
    const [i, o] = known.entries().next().value; known.delete(i);
    each(o, k => { const c = cells.get(k), n = c ? c.indexOf(o) : -1; if (n >= 0) c.splice(n, 1); if (c && !c.length) cells.delete(k); });
  }
}

// Both rails of a footbridge deck or stair, as structs/road-structs.js and footbridge-detail.js draw them beside the middle line P at heights Y.
export const STAIR = { in: .1475, up: .86 }, DECK = { in: .05, up: 1.2 };               // metres: in from the edge of the walk, up from it
function layRails({ P, Y, w, stair }) {
  const at = stair ? STAIR : DECK, N = P.length;
  const off = P.map((_, i) => { const a = P[max(0, i - 1)], b = P[min(N - 1, i + 1)], x = b[0] - a[0], z = b[1] - a[1], L = hypot(x, z) || 1; return [-z / L, x / L]; });
  for (const s of [1, -1]) for (let i = 1; i < N; i++) {
    const a = P[i - 1], b = P[i], m = off[i - 1], n = off[i], o = s * (w / 2 - at.in);
    addRail(a[0] + m[0] * o, Y[i - 1] + at.up, a[1] + m[1] * o, b[0] + n[0] * o, Y[i] + at.up, b[1] + n[1] * o, (b[1] - a[1]) * s, (a[0] - b[0]) * s);
  }
}

// The bridges of the whole city are only noted by the squares they cross. Their rails are laid when somebody with a free hand comes by.
const areas = new Map();
export function addWalk(walk) {
  let x0 = 1 / 0, x1 = -x0, z0 = x0, z1 = -x0; for (const [x, z] of walk.P) { x0 = min(x0, x); x1 = max(x1, x); z0 = min(z0, z); z1 = max(z1, z); }
  for (let i = floor((x0 - 4) / AREA); i <= floor((x1 + 4) / AREA); i++) for (let j = floor((z0 - 4) / AREA); j <= floor((z1 + 4) / AREA); j++) { const k = key(i, j), l = areas.get(k); if (l) l.push(walk); else areas.set(k, [walk]); }
}
const visit = (x, z) => {
  const k = key(floor(x / AREA), floor(z / AREA)), l = areas.get(k); if (!l) return;
  if (l.at !== undefined && total - l.at < MOST - 1000) return; l.at = total; for (const w of l) layRails(w);
};

const LOW = .55, HIGH = 1.4;                                                           // a hand finds a rail between these heights over the feet
// The rail beside a place, at most `reach` metres to the side. y: the feet. Returns { rail, t (metres along it), d (metres off) } or null. Writes into `out`.
export function nearest(x, y, z, reach = .7, out = {}) {
  if (waiting.length) for (const r of waiting.splice(-BITE)) addRail(...r);
  visit(x, z);
  const c = cells.get(key(floor(x / CELL), floor(z / CELL))); if (!c) return null; let best = reach, hit = null;
  for (const r of c) {
    const X = x - r.ax, Z = z - r.az, t = X * r.ux + Z * r.uz; if (t < -.02 || t > r.long + .02) continue;
    const d = X * r.nx + Z * r.nz; if (d < .08 || d >= best) continue;
    const h = r.ay + r.rise * t - y; if (h < LOW || h > HIGH) continue;
    best = d; hit = r; out.t = t;
  }
  if (!hit) return null; out.rail = hit; out.d = best; return out;
}

// One hand on a rail for as long as somebody goes along it. Going down the hand slides ahead of the body; going up it holds on, the
// body passes it, and it moves on to the next hold. On the level nobody holds on while they walk. Distances and times are estimates.
const AHEAD = .24, NEXT = .36, LAST = -.06, LIFT = .05, SWAP = .34;
export function createGrip() {
  const a = {}, b = {}, g = { side: 'R', x: 0, y: 0, z: 0, ux: 0, uz: 1, rise: 0, out: 0, lift: 0, d: 0, flat: false, up: false }; let on = false, hold = null, move = 0, from = 0;
  // the spot of the rail `ahead` metres along the way, or its end
  function spot(x, y, z, ahead, reach) {
    const h = a.rail, s = g.ux * h.ux + g.uz * h.uz > 0 ? 1 : -1, t = a.t + ahead * s; let r = h, at = t;
    if (t < 0 || t > h.long) { const n = nearest(x + g.ux * ahead, y + g.rise * ahead, z + g.uz * ahead, reach, b); if (n && n.rail.nx * h.nx + n.rail.nz * h.nz > .5) { r = n.rail; at = n.t; } }
    at = min(r.long, max(0, at)); g.x = r.ax + r.ux * at; g.z = r.az + r.uz * at; g.y = r.ay + r.rise * at;
  }
  return {
    get on() { return on; }, drop() { on = false; hold = null; move = 0; },
    // yaw: where they look (0 is +z). speed in m/s. free(side): that hand has nothing else to do. Returns the grip, or null.
    step(dt, x, y, z, yaw, speed, free, reach = on ? .6 : .52) {
      const h = nearest(x, y, z, reach, a), fx = sin(yaw), fz = Math.cos(yaw); if (!h) { this.drop(); return null; }
      const r = h.rail, along = fx * r.ux + fz * r.uz, s = along < 0 ? -1 : 1, flat = abs(r.rise) < .15;
      const side = -(r.nx * fz - r.nz * fx) > 0 ? 'L' : 'R'; if (abs(along) < (on ? .6 : .8) || flat || !free(side) || on && side !== g.side) { this.drop(); return null; }
      g.side = side; g.ux = r.ux * s; g.uz = r.uz * s; g.rise = r.rise * s; g.d = h.d; g.flat = flat; g.up = g.rise > 0; g.lift = 0;
      if (!on) { on = true; hold = null; move = 0; }
      if (!g.up && speed > .15) { hold = null; move = 0; spot(x, y, z, AHEAD, reach); return g; }
      let ahead = hold ? (hold.x - x) * g.ux + (hold.z - z) * g.uz : g.up ? NEXT : AHEAD;
      if (hold && !move && (ahead < LAST || ahead > .6)) { move = 1e-6; from = ahead; }
      if (move) {
        move = min(1, move + dt / SWAP); const e = move * move * (3 - 2 * move); ahead = from + (NEXT - from) * e; g.lift = LIFT * sin(PI * move);
        spot(x, y, z, ahead, reach); if (move >= 1) { move = 0; hold = { x: g.x, y: g.y, z: g.z }; } return g;
      }
      if (!hold) { spot(x, y, z, ahead, reach); hold = { x: g.x, y: g.y, z: g.z }; } else { g.x = hold.x; g.y = hold.y; g.z = hold.z; }
      return g;
    },
  };
}
