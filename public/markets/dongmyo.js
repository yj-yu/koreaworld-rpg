// 동묘 벼룩시장 and 서울풍물시장: the flea market under the wall of the shrine, the tents before the Folk Flea Market and its hall.
// One is built at a time, the nearer one (they lie 600 m apart). See dongmyo-street.js, dongmyo-folk.js, dongmyo-hall.js.
import { merchants } from './merchants.js';
import { holdFloor } from './floor.js';
import { nightOf } from '../visit/market-table.js';
import { street, S } from './dongmyo-street.js';
import { load as loadFronts } from './dongmyo-fronts.js';
import { load, release } from './dongmyo-goods.js';
import { folkOpen, foodOpen, streetState, dayOf } from './dongmyo-core.js';
import { folk, F, GATE } from './dongmyo-folk.js';
import { shopping } from './dongmyo-play.js';
const { hypot, max } = Math, G = () => globalThis.__game;
const REACH = 190;
const DOOR = F.P(GATE.s, GATE.d);
export function create(K) {
  const night = { value: 0 }, men = merchants(K, { most: G().mobile?.lowSpecActive ? 10 : 14, calls: ['골라 골라, 무조건 천 원!', '구경하고 가세요, 싸요 싸!', '이거 진짜 옛날 물건이에요!'] }), play = shopping(K, men, trading);
  // The interaction scanner can keep a price on screen while the market
  // closes, the goods are reloaded or the player changes floors.
  function trading(at) {
    const day = dayOf(K.kst()), h = K.hour();
    if (at.ref) return !!hall && folkOpen(h, day);
    if (hall || !live || !K.onFoot() || live.state === 'shut') return false;
    return (live.S ? streetState(h, day) === live.state : folkOpen(h, day)) && live.near().includes(at);
  }
  const SITES = [{ at: S.P(48, 5), make: () => street(K, { night }) }, { at: F.P(70, 0), make: () => folk(K, { night }) }]; let live = null, on = null, wait = 0, probe = [], free = null;
  // pavements come with the tiles of the map: when the ground under the stalls has changed since they were put up, they are put up again
  const moved = () => probe.some(([x, z, y]) => Math.abs(K.ground(x, z) - y) > .04);
  const drop = () => { if (!live) return; play.putBack(); live.dispose(); free?.(); free = null; K.drop(live.mesh); men.clear(); live = on = null; };
  let job = null, next = null; // the site being built, a few milliseconds of it in each frame
  const build = () => { const t = performance.now(); let r; do r = job.next(); while (!r.done && performance.now() - t < 3); if (!r.done) return; const s = next; job = next = null; drop(); live = r.value; on = s; free = holdFloor(K.scene, live.on); wait = 0; probe = live.rows(true).filter((q, i) => i % 4 === 0).map(q => [q.x, q.z, q.y]); };
  let hall = null, inside = false;
  function atDoor() {
    const { x, z } = G().st.pos, h = K.hour(), day = dayOf(K.kst());
    return !K.signal.aborted && live?.F && K.onFoot() && hypot(x - DOOR[0], z - DOOR[1]) <= 4 &&
      (folkOpen(h, day) || foodOpen(h, day));
  }
  async function enter() { if (inside || !atDoor()) return; inside = true; try { const m = await import('./dongmyo-hall.js'); if (!atDoor()) return void (inside = false); hall = await m.enter(K, play, () => { inside = false; hall = null; wait = 0; }); if (hall) { job = next = null; drop(); } } catch (e) { inside = false; console.warn('[dongmyo] hall', e); } }
  function door(x, z, out) {
    const d = hypot(x - DOOR[0], z - DOOR[1]); if (d > 4 || inside) return; const h = K.hour(), day = dayOf(K.kst()), open = folkOpen(h, day) || foodOpen(h, day);
    out.push({ kind: 'visit', d, x: DOOR[0], z: DOOR[1], r: 4, icon: '🏮', label: K.L(open ? '서울풍물시장 들어가기' : '서울풍물시장 영업시간 보기'), run: open ? enter : () => K.say(day.wd === 2 ? '화요일은 쉬는 날이에요. 다른 날 10시부터 19시까지 열어요.' : '10시부터 19시까지 열고, 식당가는 21시까지 해요. 화요일은 쉬어요.') });
  }
  function look() {
    if (hall) return;
    const P = G().st.pos; let best = null, d = 1e9; for (const s of SITES) { const e = hypot(P.x - s.at[0], P.z - s.at[1]) - (s === on ? 25 : 0); if (e < d) { d = e; best = s; } }
    if (d > REACH) { job = next = null; return drop(); } if (best !== on || moved()) { if (next !== best) { next = best; Promise.all([load(), loadFronts()]).then(() => { if (next === best && !job && !K.signal.aborted) job = best.make(); }, e => { if (next === best) next = null; wait = 20; console.warn('[dongmyo] goods', e); }); } }
    if (!live) return;
    night.value = nightOf(); if (live.step(K.hour(), K.kst())) {
      if (live.state === 'shut') play.putBack();
      men.set(live.state === 'shut' ? [] : live.rows());
    }
  }
  return {
    get on() { return !!live && !next; },
    get busy() { return play.busy || inside && !hall; },
    near(x, z, out) {
      if (hall || !live || !K.onFoot()) return;
      if (live.S && live.state === 'shut') {
        for (const q of live.spots.open) {
          const d = hypot(x - q.x, z - q.z);
          if (d <= q.r) out.push({ kind: 'visit', d, x: q.x, z: q.z, r: q.r, icon: '🕒',
            label: K.L('동묘 벼룩시장 영업시간 보기'),
            run: () => K.say('평일엔 낮 12시부터, 주말과 공휴일엔 오전 10시부터 장이 서요. 오후 6시에 닫아요.') });
        }
        return;
      }
      for (const q of live.near()) play.offer(q, x, z, out);
      if (live.F) door(x, z, out);
    },
    step(dt) { if (job) build(); if ((wait -= dt) <= 0) { wait = .5; look(); } if (live) { men.step(dt, live.state !== 'shut'); live.tick?.(dt); } play.step(dt); },
    get site() { return live; }, get play() { return play; }, get hall() { return hall; }, enter, men,
    dispose() { hall?.exit?.(true, true); job = next = null; drop(); play.dispose(); release(); },
  };
}
