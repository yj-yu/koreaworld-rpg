// 주요 관광지에서 할 수 있는 일과 그 자리에만 있는 구조물 (번들 밖 모듈, interact/city-interact.js 가 한 번 부른다).
// Tourist sites: what a visitor can do there and the structures only that place has. Each site is one file that
//   exports create(kit) and returns { near(x, z, out), step(dt, metres), dispose() }, all optional. A site is loaded when
//   the player comes within its range and given back beyond 1.3 times that, so far sites cost nothing.
//   [id, lat, lon, range in metres, module]. The range ends where streets and buildings hide the place, so that neighbours do not add up.
import { createKit } from './kit.js';

export const SITES = [
  ['namsan-cable', 37.5545, 126.9853, 600, () => import('./namsan-cable.js')],
  ['namsan-summit', 37.55145, 126.98822, 320, () => import('./namsan-summit.js')],
  ['namsan-tower', 37.55117, 126.98822, 7000, () => import('./namsan-tower.js')],
  ['myeongdong-stalls', 37.5631, 126.9853, 420, () => import('./myeongdong-stalls.js')],
  ['myeongdong-alley', 37.5628, 126.9847, 330, () => import('./myeongdong-alley.js')],
  ['shinsegae-square', 37.5612, 126.9808, 290, () => import('./shinsegae-square.js')],
  ['myeongdong-cathedral', 37.56327, 126.98731, 130, () => import('./shinsegae-square-cathedral.js')],
  ['namdaemun-market', 37.5592, 126.9776, 420, () => import('./namdaemun-market.js')],
  ['namdaemun-alleys', 37.5594, 126.9765, 330, () => import('./namdaemun-alleys.js')],
  ['jamsil-stadium', 37.5159, 127.0728, 220, () => import('./jamsil.js')],
  ['ddp-visit', 37.5669, 127.0095, 400, () => import('./ddp-visit.js')],
  ['dongdaemun-malls', 37.568, 127.0076, 400, () => import('./dongdaemun-malls.js')],
  ['dongdaemun-night', 37.5665, 127.01021, 480, () => import('./dongdaemun-night.js')],
  // the street stalls stand in many places: instead of one place, how far the nearest open one is (props-ext/stall-field.js)
  ['street-food', 0, 0, 40, () => import('./street-food.js'), (g, x, z) => g.scene.userData.streetStalls?.nearest(x, z) ?? Infinity],
  ['heunginjimun-park', 37.57227, 127.00928, 420, () => import('./dongdaemun-night-park.js')],
  ['lib-national-sejong', 36.498839, 127.26835, 75, () => import('./library-doors.js')],
  ['lib-chuncheon-municipal', 37.86193, 127.755003, 70, () => import('./library-doors.js')],
];

export function createSites(g, api, list = SITES) {
  const kit = createKit(g, api), all = list.map(([id, lat, lon, range, load, away]) => ({ id, away, at: g.toXZ(lat, lon), range, load, on: null, busy: false, fails: 0 }));
  let wait = 0;
  const drop = s => { try { s.on?.dispose?.(); } catch (e) { console.warn('[site]', s.id, e); } s.on = null; };
  const far = s => s.away ? s.away(g, g.st.pos.x, g.st.pos.z) : Math.hypot(g.st.pos.x - s.at[0], g.st.pos.z - s.at[1]);
  async function start(s) {
    s.busy = true;
    try {
      const m = await s.load(), on = await m.create(kit.scope(s.id));
      if (far(s) > s.range * 1.3) on?.dispose?.(); else s.on = on || {};
    } catch (e) { s.fails++; console.warn('[site]', s.id, e); } finally { s.busy = false; }
  }
  api.register({ near(x, z, out) { for (const s of all) try { s.on?.near?.(x, z, out); } catch (e) { console.warn('[site]', s.id, e); } } });
  return {
    get list() { return all; }, kit,
    step(dt) {
      kit.step(dt);
      if ((wait -= dt) <= 0) {
        wait = .5;
        for (const s of all) {
          const d = far(s);
          if (!s.on && !s.busy && s.fails < 3 && d < s.range) start(s);
          else if (s.on && d > s.range * 1.3 && !s.on.keep?.()) drop(s);
        }
      }
      for (const s of all) if (s.on?.step) try { s.on.step(dt, far(s)); } catch (e) { if (!s.bad) { s.bad = 1; console.warn('[site]', s.id, e); } }
    },
  };
}
