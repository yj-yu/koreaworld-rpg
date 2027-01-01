// Dimensionless pendulum model for a miniature mobile. One button press
// advances exactly one beat. No wall clock, timers or frame integration.
export const rail = [1, 10];
export const rope = [2, 6];
export const radius = .42;
export const tolerance = .24;
export const speedLimit = .28;
export const maxBeats = 96;
const gravity = 15;
const friction = .84;
const samples = 32;
const dt = 1 / samples;

export const commands = ['left', 'right', 'up', 'down', 'wait', 'minus', 'plus'];
const axes = {
  left: [-1, 0, 0], right: [1, 0, 0], up: [0, -1, 0], down: [0, 1, 0],
  wait: [0, 0, 0], minus: [0, 0, -1], plus: [0, 0, 1]
};

export const wind = (scene, beat) => scene.gust[beat % scene.gust.length];
export const offset = (scene, s) => scene.bias + s.trim;
export const speed = s => Math.abs(s.omega * s.length);

export function initial(scene) {
  const [x, length] = scene.from;
  return { x, length, angle: 0, omega: 0, trim: 0, beat: 0 };
}

export function position(s) {
  return [s.x + s.length * Math.sin(s.angle), s.length * Math.cos(s.angle)];
}

export function requirements(scene, s) {
  const [x, y] = position(s);
  return {
    aligned: s.x === scene.to[0] && Math.abs(x - scene.to[0]) <= tolerance,
    height: s.length === scene.to[1] && Math.abs(y - scene.to[1]) <= tolerance,
    balanced: offset(scene, s) === 0,
    steady: speed(s) <= speedLimit
  };
}

export function complete(scene, s) {
  return Object.values(requirements(scene, s)).every(Boolean);
}

export function outcome(scene, s) {
  if (!complete(scene, s)) return null;
  const overtime = Math.max(0, s.beat - scene.target);
  return { score: Math.max(40, 100 - 2 * overtime), moves: s.beat };
}

// Collision with rounded cargo uses the nearest point on each stack.
export function collision(scene, x, y) {
  if (x < radius || x > 11 - radius || y < radius) return 'edge';
  for (const [centre, top, width] of scene.stacks) {
    const dx = Math.max(0, Math.abs(x - centre) - width / 2);
    const dy = Math.max(0, top - y);
    if (dx * dx + dy * dy < radius * radius) return 'stack';
  }
  return null;
}

// Cubic easing starts and stops the trolley at rest. Its second
// derivative drives the pendulum. The angular rate changes as the
// line reels in or out. Midpoint evaluation keeps the two halves of
// the applied acceleration symmetric within a beat.
function integrate(scene, s, dx, dl, trim, frames) {
  const gust = wind(scene, s.beat);
  let { angle, omega } = s;
  for (let i = 1; i <= samples; i++) {
    const mid = (i - .5) * dt;
    const life = mid * mid * (3 - 2 * mid);
    const length = s.length + dl * life;
    const reelRate = dl * 6 * mid * (1 - mid);
    const acceleration = dx * 6 * (1 - 2 * mid);
    // The miniature's off-centre weight pulls sideways while out of trim.
    const force = gust + .55 * (scene.bias + trim) - acceleration;
    const torque = force * Math.cos(angle) - gravity * Math.sin(angle);
    omega += dt * (torque / length - (friction + 2 * reelRate / length) * omega);
    angle += dt * omega;

    const t = i * dt;
    const phase = t * t * (3 - 2 * t);
    const x = s.x + dx * phase, len = s.length + dl * phase;
    const px = x + len * Math.sin(angle), py = len * Math.cos(angle);
    if (frames && (i % 2 === 0)) frames.push([px, py]);
    const blocked = collision(scene, px, py);
    if (blocked) return { blocked, impact: [px, py] };
  }
  return {
    next: {
      x: s.x + dx, length: s.length + dl, angle, omega,
      trim, beat: s.beat + 1
    }
  };
}

export function advance(scene, s, cmd, frames) {
  if (!commands.includes(cmd)) return { blocked: 'invalid' };
  if (s.beat >= maxBeats) return { blocked: 'limit' };
  if (complete(scene, s)) return { blocked: 'done' };
  const [dx, dl, adjustment] = axes[cmd];
  const trim = s.trim + adjustment;
  if (s.x + dx < rail[0] || s.x + dx > rail[1]) return { blocked: 'rail' };
  if (s.length + dl < rope[0] || s.length + dl > rope[1]) return { blocked: 'rope' };
  if (Math.abs(trim) > 2) return { blocked: 'weight' };
  return integrate(scene, s, dx, dl, trim, frames);
}

export function trace(scene, s, cmd) {
  const frames = [position(s)];
  const move = advance(scene, s, cmd, frames);
  if (move.impact) frames.push(move.impact);
  return { ...move, frames };
}
