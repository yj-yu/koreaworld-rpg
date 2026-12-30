// 역마다 다음에 떠나는 열차. 시각은 시각표 그대로, 늦는 분은 delay.js의 추정이다. 그 역이 종착인 열차는 뺀다.
import { runsOn } from './calendar.js';
import { delayOf } from './delay.js';
import { TYPES } from './stock.js';
export const hhmm = m => { const v = Math.round(m) % 1440; return String(Math.floor(v / 60)).padStart(2, '0') + ':' + String(v % 60).padStart(2, '0'); };

/** [{ train, dep 분, time 'HH:MM', type, no, to 종착역, late 늦는 분 }], 떠나는 순서. 늦은 열차는 실제로 떠날 때까지 남는다 */
export function departuresAt(tiles, index, station, { min, wd, day, n = 5 }) {
  const seen = new Set(), out = [];
  for (const t of tiles) for (const p of t.passes) for (let i = 0; i < p.calls.length; i += 3) {
    if (p.calls[i] !== station) continue;
    const R = index.trains[p.train], dep = p.calls[i + 1] + p.calls[i + 2], key = p.train + '|' + p.calls[i + 1];
    if (seen.has(key) || !runsOn(R[2], wd)) continue;
    // 홍성 순환 열차는 출발역과 종착역이 같다. 출발 뒤에도 달리는 첫 구간만 표시한다.
    if (R[7] === station && !(R[6] === station && p.t0 === dep && p.t1 > dep)) continue;
    seen.add(key);
    const late = delayOf(R, day); if (dep + late < min) continue;
    // 지연을 포함해 먼저 떠나는 n편만 남긴다. 같은 분이면 예정 시각, 열차 순서를 따른다.
    let j = out.length;
    while (j > 0) {
      const q = out[j - 1], diff = dep + late - (q.dep + q.late) || dep - q.dep || p.train - q.train;
      if (diff >= 0) break;
      j--;
    }
    if (j >= n) continue;
    out.splice(j, 0, { train: p.train, dep, late });
    if (out.length > n) out.pop();
  }
  return out.map(({ train, dep, late }) => {
    const R = index.trains[train];
    return { train, dep, time: hhmm(dep), type: TYPES[R[0]], no: R[1], to: index.stations[R[7]][0], late };
  });
}
