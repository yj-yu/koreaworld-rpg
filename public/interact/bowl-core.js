// Ten-pin bowling on one lane, seen from above: how the ball runs and hooks, how pins are hit and hit each other, and how a game is scored.
// Pure: no page, no THREE, no clock. interact/bowl-game.js draws it; tests/bowl.mjs plays it.
//   Real sizes (United States Bowling Congress equipment specifications, the ones Korean alleys are built to): 60 ft (18.288 m) from the
//   foul line to the middle of the head pin, a lane 41.5 in (1.054 m) wide with a gutter of 9.25 in on both sides, pins 12 in (0.3048 m)
//   apart in a triangle of four rows, a pin 4.766 in at its widest and about 1.5 kg, a ball of 8.5 in and here 14 lb (6.35 kg).
//   ESTIMATES AND SIMPLIFICATIONS: the lane is flat and the pins are discs that stand or lie (no tumbling in the air, no bounce off the
//   side boards or the back cushion); the oil ends at 12 m and the friction numbers are picked so that a full hook moves the ball about
//   40 cm; a pin goes down when it is struck faster than FELL. The carry of a real pin deck is richer than this.
export const LANE = 18.288, WIDE = 1.0541, GUTTER = 0.235, PITCH = 0.3048, ROW = PITCH * Math.sqrt(3) / 2, DECK = LANE + 3 * ROW + 0.45;
export const BALL = { r: 0.108, m: 6.35 }, PIN = { r: 0.0605, m: 1.5, lie: 0.085 };
export const OIL = 12, MU = { oil: 0.04, dry: 0.2 }, G = 9.81, FELL = 0.45;
export const SPEED = { min: 5.5, max: 9 };          // m/s at the release: about 12 to 20 miles an hour

/** the ten pins as they are set: number 1 at the front, 7 to 10 in the back row */
export function rack() {
  const pins = []; let n = 0;
  for (let row = 0; row < 4; row++) for (let i = 0; i <= row; i++) pins.push({ n: ++n, x: (i - row / 2) * PITCH, y: LANE + row * ROW, vx: 0, vy: 0, up: true, in: true });
  return pins;
}

/** a throw: x metres from the middle at the foul line, aim in radians (positive to the right), speed in m/s, hook from -1 (to the left) to 1 */
export function throwBall(x, aim, speed, hook = 0) {
  const v = Math.min(SPEED.max, Math.max(SPEED.min, speed)), lim = WIDE / 2 - BALL.r;
  return { x: Math.min(lim, Math.max(-lim, x)), y: 0, vx: Math.sin(aim) * v, vy: Math.cos(aim) * v, hook: Math.min(1, Math.max(-1, hook)), gutter: false, gone: false };
}

function hit(a, ma, ra, b, mb, rb, e) {
  const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), R = ra + rb; if (d >= R || d === 0) return 0;
  const nx = dx / d, ny = dy / d, rel = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny, push = R - d, wa = mb / (ma + mb), wb = ma / (ma + mb);
  a.x -= nx * push * wa; a.y -= ny * push * wa; b.x += nx * push * wb; b.y += ny * push * wb;
  if (rel <= 0) return 0;
  const j = (1 + e) * rel / (1 / ma + 1 / mb); a.vx -= j / ma * nx; a.vy -= j / ma * ny; b.vx += j / mb * nx; b.vy += j / mb * ny; return rel;
}

/** one step of dt seconds; returns true while something still moves. `said` collects 'pin' and 'gutter' once each for the sound */
export function step(ball, pins, dt, said) {
  let moving = false;
  if (!ball.gone) {
    const mu = ball.y < OIL ? MU.oil : MU.dry, v = Math.hypot(ball.vx, ball.vy);
    if (!ball.gutter) {
      // the side spin grips the lane: weakly on the oil, strongly on the dry boards, and it is used up as it does
      ball.vx += ball.hook * mu * G * 0.26 * dt; if (ball.y >= OIL) ball.hook *= Math.exp(-dt / 0.55);
      if (Math.abs(ball.x) > WIDE / 2) { ball.gutter = true; ball.vx = 0; ball.x = Math.sign(ball.x) * (WIDE / 2 + GUTTER / 2); said?.add('gutter'); }
    }
    if (v > 0) { const k = Math.max(0, 1 - mu * G * 0.3 * dt / v); ball.vx *= k; ball.vy *= k; }
    ball.x += ball.vx * dt; ball.y += ball.vy * dt;
    if (ball.y > DECK || Math.hypot(ball.vx, ball.vy) < 0.05) ball.gone = true; else moving = true;
  }
  for (const p of pins) {
    if (!p.in) continue;
    if (!ball.gone && !ball.gutter) { const rel = hit(ball, BALL.m, BALL.r, p, PIN.m, p.up ? PIN.r : PIN.lie, 0.7); if (rel > 0) { said?.add('pin'); if (p.up && rel > FELL) p.up = false; } }
    const v = Math.hypot(p.vx, p.vy);
    if (v > 0) {
      const k = Math.max(0, 1 - (p.up ? 6 : 2.6) * dt / v); p.vx *= k; p.vy *= k; p.x += p.vx * dt; p.y += p.vy * dt;
      if (v * k > 0.03) moving = true; else p.vx = p.vy = 0;
      if (p.y > DECK || Math.abs(p.x) > WIDE / 2 + GUTTER * 0.5 || p.y < LANE - 1.2) { p.in = false; p.up = false; }      // into the pit or a gutter
    }
  }
  for (let i = 0; i < pins.length; i++) for (let j = i + 1; j < pins.length; j++) {
    const a = pins[i], b = pins[j]; if (!a.in || !b.in || (!a.vx && !a.vy && !b.vx && !b.vy)) continue;
    const rel = hit(a, PIN.m, a.up ? PIN.r : PIN.lie, b, PIN.m, b.up ? PIN.r : PIN.lie, 0.6);
    if (rel > 0) { said?.add('pin'); if (rel > FELL) { a.up = false; b.up = false; } }
  }
  return moving;
}

/** the whole roll at once: how many of the standing pins went down */
export function roll(ball, pins, dt = 1 / 240, limit = 12) {
  const before = pins.filter(p => p.up).length; for (let t = 0; t < limit && step(ball, pins, dt); t += dt);
  return before - pins.filter(p => p.up).length;
}
/** the sweep after a roll: fallen pins are taken away, the standing ones are set back on their spots */
export function sweep(pins) { const set = rack(); return pins.filter(p => p.up).map(p => ({ ...set[p.n - 1], n: p.n })); }

// ---- the score sheet
/** rolls: pins of every ball in order. Returns the ten frames: { balls: [..], total: running score or null while a bonus is still owed } */
export function score(rolls) {
  const frames = []; let i = 0, sum = 0, open = false;
  for (let f = 0; f < 10 && i < rolls.length; f++) {
    const a = rolls[i], b = rolls[i + 1], c = rolls[i + 2], last = f === 9; let balls, pts = null;
    if (a === 10) { balls = last ? [a, b, c].filter(v => v != null) : [a]; if (b != null && c != null) pts = 10 + b + c; i += last ? 3 : 1; }
    else if (b == null) { balls = [a]; i += 1; }
    else if (a + b === 10) { balls = last ? [a, b, c].filter(v => v != null) : [a, b]; if (c != null) pts = 10 + c; i += last ? 3 : 2; }
    else { balls = [a, b]; pts = a + b; i += 2; }
    if (pts == null) open = true; if (!open) sum += pts; frames.push({ balls, total: open ? null : sum });
  }
  return frames;
}
/** is the game over, and if not: which frame, which ball of it, and are the pins set anew for it */
export function turn(rolls) {
  let i = 0;
  for (let f = 0; f < 9; f++) { if (i >= rolls.length) return { frame: f, ball: 0, fresh: true }; if (rolls[i] === 10) { i++; continue; } if (i + 1 >= rolls.length) return { frame: f, ball: 1, fresh: false }; i += 2; }
  const [a, b, c] = rolls.slice(i);
  if (a == null) return { frame: 9, ball: 0, fresh: true };
  if (b == null) return { frame: 9, ball: 1, fresh: a === 10 };
  if (c == null && (a === 10 || a + b === 10)) return { frame: 9, ball: 2, fresh: b === 10 || a + b === 10 && a !== 10 };
  return { over: true, total: score(rolls)[9].total };
}
/** how a frame is written on the sheet: X, /, - and digits */
export function marks(frame, last) {
  const [a, b, c] = frame.balls, d = v => (v === 0 ? '-' : String(v)), out = [];
  if (a === 10) { out.push('X'); if (last) { if (b != null) out.push(b === 10 ? 'X' : d(b)); if (c != null) out.push(c === 10 ? 'X' : b !== 10 && b + c === 10 ? '/' : d(c)); } return out; }
  out.push(d(a)); if (b != null) out.push(a + b === 10 ? '/' : d(b)); if (last && c != null) out.push(c === 10 ? 'X' : d(c)); return out;
}
