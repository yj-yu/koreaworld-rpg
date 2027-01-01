// 선로를 통째로 삼킨 역 건물 찾기: 지도에는 승강장 전체를 덮은 지붕의 윤곽이 "건물"로 적혀 있어, 게임에서는 선로 위에 창문 난 큰 토막으로 선다.
//   선로와 나란하고 길며, 고가 선로를 덮거나 거의 네모인 것만 고른다. 선로를 가로지르는 선상역사(모양이 제각각이고 짧다)는 그대로 둔다.
import { area, boxOf, centre, inside } from '../small-stations/pick-building.mjs';
export const REACH = 110, LONG = 75, RATIO = 2.2, ALONG = .9, TALLEST = 30;
const { abs, hypot } = Math;
export function shedOver(P, h, rails) {
  const I = rails.filter(r => inside((r[0] + r[2]) / 2, (r[1] + r[3]) / 2, P)); if (I.length < 4 || h > TALLEST) return null;
  const o = boxOf(P); let along = 0, up = 0; for (const r of I) { along += abs((r[2] - r[0]) * o.ux + (r[3] - r[1]) * o.uz) / (hypot(r[2] - r[0], r[3] - r[1]) || 1); up += r[4] === 1; } along /= I.length; up /= I.length;
  if (along < ALONG || o.hl * 2 < LONG) return null; if (up > .5) return { box: o, up: 1 }; return o.fill > .9 && o.hl / o.hw > RATIO ? { box: o, up: 0 } : null;
}
export const shedsNear = (x, z, buildings, rails) => buildings.map((b, i) => ({ b, i, c: centre(b.P), A: abs(area(b.P)) })).filter(q => hypot(q.c[0] - x, q.c[1] - z) < REACH && q.A > 900).map(q => ({ ...q, shed: shedOver(q.b.P, q.b.h, rails) })).filter(q => q.shed).sort((a, b) => b.A - a.A);
