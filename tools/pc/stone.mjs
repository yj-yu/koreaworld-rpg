// The original web module owns power, timing, luck, rough water and records.
// A deterministic draw is part of a local replay. This is no online reward.
import { createSkips, PERIOD, WIND_MAX_S, MAX_SKIPS } from '../../public/journey/skip-core.js';

export const STREAM_LENGTH = 52, STREAM_SPACING = .25;

// Only horizontal unit directions preserve the measured distance along the stream.
export function checkShore(shore, staged = false) {
  const { origin, direction, spacing, surface, place, period, limit, maximum } = shore ?? {};
  const triple = a => Array.isArray(a) && a.length === 3 && [a[0], a[1], a[2]].every(Number.isFinite);
  if (place !== 'seoul' || !triple(origin) || !triple(direction) || direction[1] !== 0 ||
      Math.abs(Math.hypot(direction[0], direction[2]) - 1) > 1e-6 ||
      !Number.isFinite(spacing) || spacing <= 0 || !Array.isArray(surface) || surface.length < 2 ||
      !surface.every(Number.isFinite)) throw Error('invalid stream profile');
  // The native client reads sample 64 for reflections and uses the web limits
  // to size the splash buffers and time the meter.
  if (staged && (spacing !== STREAM_SPACING || surface.length !== 1 + STREAM_LENGTH / STREAM_SPACING ||
      period !== PERIOD || limit !== WIND_MAX_S || maximum !== MAX_SKIPS))
    throw Error('incompatible native stream profile');
}

export function throwStone(shore, elapsed, roll, best, throws, rough = 0) {
  if (![elapsed, roll, best, throws, rough].every(Number.isSafeInteger) ||
      elapsed < 0 || elapsed > WIND_MAX_S * 1000 || roll < 0 || roll >= 1000000 ||
      best < 0 || best > MAX_SKIPS || throws < 0 || throws >= Number.MAX_SAFE_INTEGER ||
      (rough !== 0 && rough !== 1)) throw Error('invalid local throw');
  checkShore(shore);
  const { origin, direction, spacing, surface, place } = shore;
  const saved = { skips: { best: { [place]: best }, throws } };
  const game = createSkips(saved, () => roll / 1000000);
  game.press(place, 0);
  const outcome = game.press(place, elapsed, rough);
  // Presentation only. Points are the release and the contacts with the
  // measured mesh profile. Clients interpolate each arc with constant gravity.
  const points = [[0, origin[0], origin[1] + 1.1, origin[2]]];
  let d = 9.5 + outcome.pw * 1.7, t = .48;
  let speed = d / t * .91, airtime = .35;
  for (let i = 0; i <= outcome.n; i++) {
    const p = d / spacing, index = Math.floor(p);
    const y = surface[index] + (surface[index + 1] - surface[index]) * (p - index);
    if (!Number.isFinite(y)) throw Error('throw exceeds verified stream');
    points.push([t, origin[0] + direction[0]*d, y, origin[2] + direction[2]*d]);
    d += speed * airtime;
    t += airtime;
    speed *= .91;
    airtime *= .88;
  }
  return { ...outcome, throws: game.throws, points, gravity: 9.81 };
}
