// 경내로 들어가기 (번들 밖 모듈): 순찰차(custody.js)와 구급차(ambulance.js)가 큰길에서 벗어나 경찰서나 병원 건물의 문 가까이까지 간다.
// 교통 길은 큰길뿐이라 건물 문은 거기서 20~270 m 떨어져 있다. 차가 지나갈 폭으로 빈 땅을 찾아(emergency-crew.js pathSteps) 모퉁이를 둥글게 잇는다.
// 실제 진입로와 정문 자료가 아니라 충돌 자료의 빈 곳이므로 어디로 들어가는지는 추정이다.
//
//   const line = yield* wayIn(c, run.ag, gate)      [[x, z], ...] 또는 null: 이미 가깝거나 더 가까이 갈 길이 없다
//     c      createService()가 받는 것(coll, surf, ground, agents).   gate { x, z } 문 앞(life/building-door.js)
//   run.enter(line, onPark)                          dispatch.js가 그 길로 몬다. 서면 run.state는 다시 'there'
import { pathSteps } from './emergency-crew.js';

const { hypot, max, min, ceil, floor } = Math;
export const SHORT = 9;                                   // 문에서 이만큼 앞에 선다(m): 내려서 걸어 들어갈 자리
const WIDE = 1.45, CELL = 1.2, LIMIT = 42000, WORTH = 14; // 차가 지나갈 반폭, 찾는 칸(m), 찾는 칸 수의 한도, 문이 이보다 가까우면 길가에 그대로 선다

/** 모퉁이를 둥글게. free(x, z)가 막힌 점이 생기면 그 모퉁이는 더 바짝 돈다 */
export function round(line, free = () => true, cut = 7) {
  const out = [line[0]];
  for (let i = 1; i < line.length - 1; i++) {
    const a = line[i - 1], b = line[i], c = line[i + 1], la = hypot(a[0] - b[0], a[1] - b[1]), lc = hypot(c[0] - b[0], c[1] - b[1]); let arc = [b];
    for (let r = min(cut, la / 2, lc / 2); r > .8; r *= .6) {
      const p = [b[0] + (a[0] - b[0]) / la * r, b[1] + (a[1] - b[1]) / la * r], q = [b[0] + (c[0] - b[0]) / lc * r, b[1] + (c[1] - b[1]) / lc * r];
      const L = Array.from({ length: 9 }, (_, k) => { const t = k / 8, u = 1 - t; return [u * u * p[0] + 2 * u * t * b[0] + t * t * q[0], u * u * p[1] + 2 * u * t * b[1] + t * t * q[1]]; });
      if (L.every(s => free(s[0], s[1]))) { arc = L; break; }
    }
    out.push(...arc);
  }
  out.push(line.at(-1)); return out.filter((p, i) => !i || hypot(p[0] - out[i - 1][0], p[1] - out[i - 1][1]) > .05);
}
export const lengthOf = L => { let n = 0; for (let i = 1; i < L.length; i++) n += hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); return n; };
/** 끝에서 d m를 잘라 낸다 */
export function trim(line, d) {
  const L = [...line];
  while (L.length > 1) { const a = L.at(-2), b = L.at(-1), l = hypot(b[0] - a[0], b[1] - a[1]); if (l > d) { L[L.length - 1] = [b[0] - (b[0] - a[0]) / l * d, b[1] - (b[1] - a[1]) / l * d]; return L; } d -= l; L.pop(); }
  return L;
}

export function* wayIn(c, ag, gate) {
  const m = ag.motion, from = [m[4], m[6]], far = hypot(gate.x - from[0], gate.z - from[1]); if (far < WORTH) return null;
  const p = { x: 0, z: 0 }, still = c.agents.filter(a => a !== ag && a.active && a.motion[1] < .5 && a.motion[2] > 5 && hypot(a.motion[4] - from[0], a.motion[6] - from[1]) < far + 40); // 오래 서 있는 차만
  const shut = (x, z) => {
    if (hypot(x - from[0], z - from[1]) < 3.5) return false;
    for (const a of still) if (hypot(a.motion[4] - x, a.motion[6] - z) < (a.len || 4.6) / 2 + 1) return true;
    p.x = x; p.z = z; return !!c.coll?.push?.(p, WIDE, c.ground(x, z) + .6);
  };
  const nose = [from[0] + m[7] * 5, from[1] + m[8] * 5], ahead = shut(...nose) ? from : nose, it = pathSteps(ahead, [gate.x, gate.z], shut, { cell: CELL, margin: 45, limit: LIMIT, slice: 320 }); let r; while (!(r = it.next()).done) yield;
  if (!r.value?.length) return null;
  const raw = [from, ...(ahead === from ? [] : [ahead]), ...r.value], end = raw.at(-1), gap = hypot(end[0] - gate.x, end[1] - gate.z), line = trim(raw, max(0, SHORT - gap));
  if (line.length < 2 || lengthOf(line) < 6 || hypot(line.at(-1)[0] - gate.x, line.at(-1)[1] - gate.z) > far - 5) return null;
  return round(line, (x, z) => !shut(x, z));
}
