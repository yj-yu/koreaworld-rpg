// The way of a luge or bobsleigh track over the ground of the game: its height at each point, level from side to side, and which way it runs.
import { framesOf } from '../sweep.js';

/**
 * Frames of a line that lies on the ground, for sweep(). half: half its width, up: metres of its surface over the highest ground under it.
 * Its first and last point belong to the neighbours. Each has besides: ground, the lowest under it, and at, its point
 */
export function onGround(site, env, half, up) {
  const { points: P } = site;
  const n = P.length;
  const face = P.map((_, i) => {
    const [a, b] = [P[Math.max(0, i - 1)], P[Math.min(n - 1, i + 1)]];
    return Math.atan2(b.x - a.x, -(b.z - a.z)); // right of the way it runs
  });
  const levels = P.map((p, i) => {
    const [c, s] = [Math.cos(face[i]) * half, Math.sin(face[i]) * half];
    return [env.H(p.x, p.z), env.H(p.x + c, p.z + s), env.H(p.x - c, p.z - s)];
  });
  const frames = framesOf(P.map((p, i) => ({ p: [p.x - site.x, Math.max(...levels[i]) + up + (p.lift || 0), p.z - site.z], face: face[i] })));
  return frames.map((f, i) => ({ ...f, right: [Math.cos(face[i + 1]), 0, Math.sin(face[i + 1])], up: [0, 1, 0], ground: Math.min(...levels[i + 1]), at: P[i + 1] }));
}

/** How far the track turns at a frame, signed: positive to the right */
export function turnAt(frames, i) {
  const [a, b] = [frames[Math.max(0, i - 1)], frames[Math.min(frames.length - 1, i + 1)]];
  return b.along[0] * a.right[0] + b.along[2] * a.right[2];
}
