// 역마다 다음에 떠나는 열차. 시각은 시각표 그대로, 늦는 분은 delay.js의 추정이다. 그 역이 종착인 열차는 뺀다.
import { runsOn } from './calendar.js';
import { delayOf } from './delay.js';
import { TYPES } from './stock.js';
export const hhmm = m => { const v = Math.round(m) % 1440; return String(Math.floor(v / 60)).padStart(2, '0') + ':' + String(v % 60).padStart(2, '0'); };

/** [{ train, dep 분, time 'HH:MM', type, no, to 종착역, late 늦는 분 }], 떠나는 순서. 늦은 열차는 실제로 떠날 때까지 남는다 */
export function departuresAt(tiles, index, station, { min, wd, day, n = 5 }) {
  const seen = new Set(), out = [];
  for (const t of tiles) for (const p of t.passes) for (const s of p.stops) {
    if (s.st !== station) continue;
    const R = index.trains[p.train], dep = s.arr + s.wait, key = p.train + '|' + s.arr;
    if (seen.has(key) || R[7] === station || !runsOn(R[2], wd)) continue; seen.add(key);
    const late = delayOf(R, day); if (dep + late < min) continue;
    out.push({ train: p.train, dep, time: hhmm(dep), type: TYPES[R[0]], no: R[1], to: index.stations[R[7]][0], late });
  }
  return out.sort((a, b) => a.dep - b.dep || a.train - b.train).slice(0, n);
}
