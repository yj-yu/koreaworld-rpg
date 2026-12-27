// Screen golf: how a struck ball flies, lands and rolls, the clubs, a round of eighteen holes and its count. Pure: no page, no clock.
// interact/golf-game.js draws it; tests/golf.mjs plays it.
//   Real: the ball (45.93 g, 42.67 mm), air drag and lift on it, gravity, the hole (108 mm across), the rules kept by Korean screen golf
//   rooms: a ball out of bounds costs one stroke and is played again from the same spot, a ball within the concede distance of the hole
//   counts as holed with one more stroke, and a hole is given up at double par.
//   ESTIMATES AND SIMPLIFICATIONS: the course is made up (no real course is copied) and every hole runs straight with no slope, water
//   or wind; launch speed and angle of each club are those of an average adult amateur, chosen so that the carry matches the usual
//   club tables; drag and lift numbers are constants; how the ground takes the ball (bounce, roll) is one pair of numbers per lie; the
//   green rolls like a stimpmeter reading of about 9 feet; the concede distance is 1 m (rooms set 1 to 1.5 m).
export const G = 9.81, KD = 0.0049, KL = 0.0030, HOLE_R = 0.054, CAPTURE = 1.6, CONCEDE = 1.0, GREEN_SLOW = 0.62, OB = 38;
/** [name, launch speed m/s at full power, launch angle degrees]; the last one is the putter (rolls only) */
export const CLUBS = [['드라이버', 62, 13], ['3번 우드', 57, 14], ['5번 아이언', 50, 17], ['7번 아이언', 45, 21], ['9번 아이언', 39, 26], ['피칭 웨지', 34, 31], ['샌드 웨지', 27, 38], ['퍼터', 7, 0]];
export const PUTTER = CLUBS.length - 1;
const LIE = { tee: [0.45, 0.62, 2.2, 1], fairway: [0.4, 0.6, 2.2, 1], rough: [0.2, 0.35, 6, 0.82], sand: [0.05, 0.12, 14, 0.62], green: [0.28, 0.55, GREEN_SLOW, 1], ob: [0, 0, 99, 1] }; // bounce kept, forward speed kept, roll slowing m/s2, share of club speed from this lie

/** the round: eighteen made up holes { par, len (m, tee to pin), wide (fairway width), green (radius), sand: [x, y, r] } */
export function course() {
  const pars = [4, 4, 3, 5, 4, 3, 4, 5, 4, 4, 3, 4, 5, 4, 4, 3, 5, 4], out = [];
  for (let i = 0; i < 18; i++) { const p = pars[i], k = (i * 37 + 11) % 10 / 10, len = p === 3 ? 125 + Math.round(k * 45) : p === 4 ? 300 + Math.round(k * 75) : 445 + Math.round(k * 50), side = i % 2 ? 1 : -1; out.push({ par: p, len, wide: 34 - (i % 3) * 3, green: 11 + (i % 4), sand: [len - 6 - (i % 3) * 4, side * (14 + i % 4), 5.5] }); }
  return out;
}
/** what the ball lies on at (x along the hole from the tee, y to the right) */
export function lie(h, x, y) {
  if (Math.hypot(x - h.len, y) <= h.green) return 'green';
  if (Math.abs(y) > OB || x < -15 || x > h.len + 45) return 'ob';
  if (Math.hypot(x - h.sand[0], y - h.sand[1]) <= h.sand[2]) return 'sand';
  if (Math.abs(y) <= h.wide / 2 && x >= -4 && x <= h.len + h.green + 6) return x < 4 && Math.abs(y) < 4 ? 'tee' : 'fairway';
  return 'rough';
}
/** one stroke from (x, y): club index, power 0..1, direction (radians from the line to +x, right positive), where it started lying.
    Returns { path: [[x, y, z], ...] at 1/60 s, x, y, holed, lie, carry (m in the air) } */
export function shot(h, x, y, club, power, dir, from = lie(h, x, y)) {
  const c = CLUBS[club], putt = club === PUTTER, v0 = c[1] * Math.min(1, Math.max(0.05, power)) * (putt ? 1 : (LIE[from] || LIE.rough)[3]), el = c[2] / 57.2958, dt = 1 / 240;
  let vx = Math.cos(dir) * Math.cos(el) * v0, vy = Math.sin(dir) * Math.cos(el) * v0, vz = Math.sin(el) * v0, z = 0, air = !putt, carry = 0, holed = false, n = 0; const x0 = x, y0 = y, path = [[x, y, 0]];
  for (let t = 0; t < 60; t += dt) {
    const px = x, py = y;
    if (air) { // on landing a ball that comes down steeply keeps less of its run
      const v = Math.hypot(vx, vy, vz), vh = Math.hypot(vx, vy) || 1e-9, ax = -KD * v * vx - KL * v * vz * vx / vh, ay = -KD * v * vy - KL * v * vz * vy / vh, az = -G - KD * v * vz + KL * v * vh;
      vx += ax * dt; vy += ay * dt; vz += az * dt; x += vx * dt; y += vy * dt; z += vz * dt;
      if (z <= 0 && vz < 0) { z = 0; if (!carry) carry = Math.hypot(x - x0, y - y0); const L = LIE[lie(h, x, y)]; const steep = 1 - 0.75 * Math.min(1, -vz / (Math.hypot(vx, vy, vz) || 1)) ** 0.7; vz = -vz * L[0]; vx *= L[1] * steep; vy *= L[1] * steep; if (vz < 0.9) { vz = 0; air = false; } }
    } else {
      const on = lie(h, x, y), v = Math.hypot(vx, vy); if (on === 'ob') break;
      const nv = v - LIE[on][2] * dt; if (nv <= 0.02) break; vx *= nv / v; vy *= nv / v; x += vx * dt; y += vy * dt;
      // the hole: the ball drops when its path passes over the cup slowly enough
      const ex = x - px, ey = y - py, L2 = ex * ex + ey * ey, u = L2 ? Math.min(1, Math.max(0, ((h.len - px) * ex + (0 - py) * ey) / L2)) : 0;
      if (nv < CAPTURE && Math.hypot(px + ex * u - h.len, py + ey * u) < HOLE_R) { x = h.len; y = 0; holed = true; break; }
    }
    if (++n % 4 === 0) path.push([x, y, z]);
    if (air && lie(h, x, y) === 'ob' && z < 0.01) break;
  }
  path.push([x, y, 0]);
  return { path, x, y, holed, lie: holed ? 'hole' : lie(h, x, y), carry: carry || 0 };
}
/** how far a club sends the ball from a good lie at full power (carry and roll), for picking a club */
const reach = CLUBS.map((c, i) => { const h = { len: 9999, wide: 9999, green: 0, sand: [-99, 0, 0] }, s = shot(h, 0, 0, i, 1, 0, 'fairway'); return s.x; });
export const reachOf = i => reach[i];
/** the club an ordinary player takes for `d` metres left: the putter on the green, otherwise the shortest club that gets there */
export function pick(d, on) { if (on === 'green') return PUTTER; for (let i = PUTTER - 1; i >= 0; i--) if (reach[i] >= d) return i; return on === 'tee' ? 0 : 1; }

/** a round being played. Use: const r = round(); r.play(club, power, dir) -> what happened; r.hole, r.x, r.y, r.strokes, r.card, r.done */
export function round(holes = course()) {
  const r = { holes, i: 0, x: 0, y: 0, strokes: 0, card: [], done: false,
    get hole() { return holes[r.i]; }, get lie() { return lie(holes[r.i], r.x, r.y); }, get left() { return Math.hypot(holes[r.i].len - r.x, r.y); }, get total() { return r.card.reduce((a, b) => a + b, 0); }, get over() { return r.card.reduce((a, b, k) => a + b - holes[k].par, 0); },
    /** direction straight at the pin from where the ball lies */
    get line() { return Math.atan2(-r.y, holes[r.i].len - r.x); },
    play(club, power, dir) {
      if (r.done) return null; const h = holes[r.i], s = shot(h, r.x, r.y, club, power, dir, r.lie); r.strokes++; let what = s.lie;
      if (s.holed) what = 'hole'; else if (s.lie === 'ob') { r.strokes++; what = 'ob'; } else { r.x = s.x; r.y = s.y; if (r.left <= CONCEDE) { r.strokes++; what = 'concede'; } }
      if (what !== 'hole' && what !== 'concede' && r.strokes >= h.par * 2) { r.strokes = h.par * 2; what = 'giveup'; }
      if (r.strokes > h.par * 2) r.strokes = h.par * 2;
      const end = what === 'hole' || what === 'concede' || what === 'giveup', res = { ...s, what, strokes: r.strokes, par: h.par, end };
      if (end) { r.card.push(r.strokes); r.i++; r.x = r.y = 0; r.strokes = 0; if (r.i >= holes.length) { r.done = true; r.i = holes.length - 1; } }
      return res;
    } };
  return r;
}
/** the name of a hole's score against par, as said on the course */
export const nameOf = (strokes, par) => strokes === 1 ? '홀인원' : ({ '-3': '앨버트로스', '-2': '이글', '-1': '버디', 0: '파', 1: '보기', 2: '더블 보기', 3: '트리플 보기' })[strokes - par] || (strokes >= par * 2 ? '더블 파' : `+${strokes - par}`);
