// Four-ball carom billiards (sagu), the game of Korean pool halls, seen from above: how balls roll, hit each other and the cushions, and
// what a shot is worth. Pure: no page, no clock. interact/pool-game.js draws it; tests/pool.mjs plays it.
//   Real sizes: the playing surface of the common Korean hall table ("jungdae") is 2.54 m by 1.27 m with no pockets; carom balls are
//   65.5 mm and about 210 g. The rule: the cue ball must touch both red balls; touching the other player's cue ball is a foul.
//   ESTIMATES AND SIMPLIFICATIONS: no spin (no follow, draw or side), so a ball leaves a cushion and another ball as a plain disc would;
//   one slowing number for cloth and air (SLOW) picked so that a hard shot crosses the long table about four times; how much a cushion
//   and a kiss give back; where the four balls lie at the start; a foul takes one point (the house rule differs from hall to hall).
export const LONG = 2.54, SHORT = 1.27, R = 0.03275, SLOW = 0.32, DRAG = 0.1, CUSHION = 0.78, RUB = 0.94, KISS = 0.95, HARD = 5.2, SOFT = 0.6;
export const WHITE = 0, YELLOW = 1, RED1 = 2, RED2 = 3;

/** the four balls at the start of a game (the layout is an estimate of the usual break) */
export function setUp() {
  const b = (x, y) => ({ x, y, vx: 0, vy: 0 });
  return [b(LONG * 0.84, SHORT / 2 - 0.16), b(LONG * 0.125, SHORT / 2), b(LONG * 0.75, SHORT / 2), b(LONG * 0.25, SHORT / 2)];
}
/** the cue ball i is struck toward angle a (radians from +x) with power 0..1 */
export function strike(balls, i, a, power) { const v = SOFT + (HARD - SOFT) * Math.min(1, Math.max(0, power)); balls[i].vx = Math.cos(a) * v; balls[i].vy = Math.sin(a) * v; return v; }

/** one step; returns true while a ball still moves. `seen` gathers what ball `cue` touched ('b1'..'b3', 'rail') and 'kiss' or 'rail' for the sound */
export function step(balls, dt, cue = 0, seen = null) {
  let moving = false;
  for (const b of balls) {
    const v = Math.hypot(b.vx, b.vy); if (!v) continue;
    const k = Math.max(0, 1 - (SLOW + DRAG * v) * dt / v); b.vx *= k; b.vy *= k; b.x += b.vx * dt; b.y += b.vy * dt;
    if (v * k < 0.012) { b.vx = b.vy = 0; } else moving = true;
    let rail = false;
    if (b.x < R) { b.x = R; if (b.vx < 0) { b.vx *= -CUSHION; b.vy *= RUB; rail = true; } } else if (b.x > LONG - R) { b.x = LONG - R; if (b.vx > 0) { b.vx *= -CUSHION; b.vy *= RUB; rail = true; } }
    if (b.y < R) { b.y = R; if (b.vy < 0) { b.vy *= -CUSHION; b.vx *= RUB; rail = true; } } else if (b.y > SHORT - R) { b.y = SHORT - R; if (b.vy > 0) { b.vy *= -CUSHION; b.vx *= RUB; rail = true; } }
    if (rail && seen) { seen.add('rail!'); if (b === balls[cue]) seen.add('rail'); }
  }
  for (let i = 0; i < balls.length; i++) for (let j = i + 1; j < balls.length; j++) {
    const a = balls[i], b = balls[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); if (d >= 2 * R || d === 0) continue;
    const nx = dx / d, ny = dy / d, push = (2 * R - d) / 2; a.x -= nx * push; a.y -= ny * push; b.x += nx * push; b.y += ny * push;
    const rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny; if (rel <= 0) continue;
    const j2 = (1 + KISS) * rel / 2; a.vx -= j2 * nx; a.vy -= j2 * ny; b.vx += j2 * nx; b.vy += j2 * ny;
    if (seen) { seen.add('kiss!'); if (i === cue) seen.add('b' + j); else if (j === cue) seen.add('b' + i); }
  }
  return moving;
}
/** the whole shot at once; returns what the cue ball touched */
export function play(balls, cue = 0, dt = 1 / 240, limit = 40) { const seen = new Set(); for (let t = 0; t < limit && step(balls, dt, cue, seen); t += dt); return seen; }

/** what a shot is worth for the player of ball `cue`: 1 for both reds, -1 for the other cue ball, 0 for a miss; `why` names it */
export function judge(seen, cue = 0) {
  const other = cue === WHITE ? YELLOW : WHITE;
  if (seen.has('b' + other)) return { pts: -1, why: 'foul' };
  const reds = (seen.has('b' + RED1) ? 1 : 0) + (seen.has('b' + RED2) ? 1 : 0);
  return reds === 2 ? { pts: 1, why: 'point' } : { pts: 0, why: reds ? 'one' : 'miss' };
}
/** the first thing a ball struck from (x, y) toward angle a meets, for the aiming line: { x, y, hit: ball index or -1 for a cushion } */
export function sight(balls, cue, a) {
  const c = balls[cue], ux = Math.cos(a), uy = Math.sin(a); let best = Infinity, hit = -1;
  for (let i = 0; i < balls.length; i++) { if (i === cue) continue; const dx = balls[i].x - c.x, dy = balls[i].y - c.y, along = dx * ux + dy * uy, off2 = dx * dx + dy * dy - along * along; if (along <= 0 || off2 >= 4 * R * R) continue; const t = along - Math.sqrt(4 * R * R - off2); if (t < best) { best = t; hit = i; } }
  const tx = ux > 0 ? (LONG - R - c.x) / ux : ux < 0 ? (R - c.x) / ux : Infinity, ty = uy > 0 ? (SHORT - R - c.y) / uy : uy < 0 ? (R - c.y) / uy : Infinity, wall = Math.min(tx, ty);
  if (wall < best) { best = wall; hit = -1; }
  return { x: c.x + ux * best, y: c.y + uy * best, hit };
}
