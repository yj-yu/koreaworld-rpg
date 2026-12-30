// The crest line of a dam as a ruler: station i along it, d metres across. Seen along the line the water comes from the left and goes to the right, so d is
// positive on the valley side and negative in the lake. The first station lies at the right bank of the valley, the last at the left one.
import { frame } from '../../countryside/hill/frame.js';

/** To the right of the way at every station, a unit */
export const rights = P => P.map((_, i) => {
  const [a, b] = [P[Math.max(0, i - 1)], P[Math.min(P.length - 1, i + 1)]];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [(a[1] - b[1]) / l, (b[0] - a[0]) / l];
});

export function createLine(P) {
  const R = rights(P);
  const s = [0];
  for (let i = 1; i < P.length; i++) s.push(s[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  return {
    P, s, last: P.length - 1, long: s.at(-1),
    /** World place of a station, which may be a fraction */
    at(i, d = 0, out = []) {
      const a = Math.min(P.length - 2, Math.max(0, Math.floor(i)));
      const t = i - a;
      const p = P[a], q = P[a + 1], u = R[a], v = R[a + 1];
      for (let k = 0; k < 2; k++) {
        out[k] = p[k] + (q[k] - p[k]) * t + (u[k] + (v[k] - u[k]) * t) * d;
      }
      return out;
    },
    /** Yaw of a frame whose u runs along the crest between two stations and whose v looks into the valley */
    yaw: (i, j) => Math.atan2(P[i][1] - P[j][1], P[j][0] - P[i][0]),
    /** The station at s metres from the first */
    station(metres) {
      let i = 0;
      while (i < s.length - 2 && s[i + 1] < metres) i++;
      return i + Math.max(0, Math.min(1, (metres - s[i]) / (s[i + 1] - s[i] || 1)));
    },
  };
}

/** The frame of a part of a dam, which also knows where a place on the ruler lies: uv(i, d) */
export function partFrame(site, env) {
  const f = { ...frame(site, env), yaw: site.yaw };
  const [s, c] = [Math.sin(site.yaw), Math.cos(site.yaw)];
  f.uv = (i, d) => {
    const [x, z] = site.dam.line.at(i, d);
    const [a, b] = [x - site.x, z - site.z];
    return [c * a - s * b, s * a + c * b];
  };
  return f;
}

/** Half the width of the top: the crest of the dam, or the road of the game over it with a shoulder on each side */
export const edgeOf = dam => (dam.road ? dam.road + .7 : dam.crest / 2);
