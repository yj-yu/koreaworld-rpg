// What one sees from a cabin: the famous summits round it with their real heights and the landmarks of the map near the line, by name, direction
// and distance. One turns to them with the E key. Pure.
import { bearing } from '../sites/namsan-cable-rules.js';

const FAR = 26000, NEAR = 3500, MOST = 4; // metres: a mountain on a clear day, a building one can make out
/** peaks: { x, z, mountain, ele }, marks: { x, z, name }. From (x, z) at `up` metres over the ground -> [{ name, x, z, high, dir, km }], best first */
export function sights(peaks, marks, x, z, up, clear = 1) {
  const out = [], add = (o, high, reach, name) => { const dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz); if (d < 120 || d > reach) return; out.push({ name, x: o.x, z: o.z, high, worth: (high ? high * 6 : 900) / (d + 400), ...bearing(dx, dz) }); };
  for (const p of peaks) add(p, p.ele, FAR * clear, p.mountain);
  if (up > 12) for (const m of marks) if (m.name) add(m, 0, NEAR * clear, m.name);
  out.sort((a, b) => b.worth - a.worth);
  return out.filter((o, i) => out.findIndex(q => q.name === o.name) === i).slice(0, MOST);
}
/** how far one sees: rain, snow and dust hide the distance */
export const clearness = mode => ({ rain: .35, snow: .25, fog: .1, dust: .3 }[mode] ?? 1);
