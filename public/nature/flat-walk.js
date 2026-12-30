// On foot over the tidal flats: whoever walks out at low water stands on the mud instead of swimming, sinks in, goes slowly, wades through creeks, and swims once the
// water is deeper than WADE. flat-ground.js knows the height, src/walking.js asks st.mire() every frame, public/swim asks G.shoal().
//   A warning comes when the water turns and when it is close, as on the boards at every flat of the west coast (people are cut off every year).
//   ESTIMATED: softness, speed and how deep one sinks. A real flat has places that hold a leg fast. This one lets go.
import { WADE, footing, groundOf } from './flat-ground.js';

const SEA = 3;
const REMIND = 24e4; // ms between two warnings
const CLOSE = .45; // metres of ground above the water at which it is time to go

/** What to tell a walker: 'turned' once the water comes in, 'close' when it is near, or '' */
export function warning({ rising, dry, shore }, told, now) {
  if (!rising || shore < 60) return '';
  if (dry < CLOSE) return now - (told.close ?? -1e9) > REMIND ? 'close' : '';
  return now - (told.turned ?? -1e9) > REMIND * 5 ? 'turned' : '';
}
/** Korean time of a moment, 17:59 */
export function clock(ms) {
  const minutes = Math.round(ms / 6e4 + 540) % 1440;
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
}

export function createFlatWalk(sea, prints, pits) {
  const game = () => globalThis.__game;
  const st = game().st;
  const told = {};
  const stats = { on: false, sink: 0, depth: 0, dry: 0 };
  let sink = 0;

  /** Footing at a point, or null where there is no flat or the water is too deep to stand */
  // Burrow placement already has these two samples. Walkers and digging
  // still use the ordinary two-argument query.
  function at(x, z, flat = sea.flat(x, z), surface) {
    if (!flat || flat[3] < .02 || game().coverAt?.(x, z) !== SEA) return null;
    const ground = surface ?? groundOf(flat, x, z);
    if (ground.firm < .5) return null;
    const { share, range } = sea.stats.tide;
    const foot = footing(ground, share, range);
    return foot.depth < WADE ? { ...foot, mud: ground.mud, up: ground.up, creek: ground.creek } : null;
  }
  const shoal = (x, z) => !!at(x, z);

  /** Asked by walking.js: { sink, slow } or null. y: height of the walker, so that a pier or a deck over the flat stays a floor */
  function mire(x, y, z, dt) {
    const foot = y < (game().heightAt?.(x, z) ?? 0) + .3 ? at(x, z) : null;
    const goal = foot ? foot.sink + foot.depth : 0;
    sink += (goal - sink) * Math.min(1, dt * 5);
    st.mud = foot || sink > .004 ? sink : 0; // the legs reach down to there (public/people/player.js)
    stats.on = !!foot;
    stats.sink = sink;
    stats.depth = foot?.depth || 0;
    stats.dry = foot?.dry || 0;
    prints.walk(x, y, z, foot);
    if (!foot && sink < .004) return null;
    return { sink, slow: foot?.slow ?? 1 };
  }

  function warn(now = performance.now()) {
    if (!stats.on || st.mode !== 'walk') return;
    const tide = sea.next?.();
    if (!tide) return;
    const what = warning({ rising: tide.high, dry: stats.dry, shore: sea.at(st.pos.x, st.pos.z, stats.on) ?? 0 }, told, now);
    if (!what) return;
    told[what] = now;
    if (what === 'close') game().toast?.('🌊 물이 발밑까지 들어왔습니다. 지금 뭍으로 나가세요');
    else game().toast?.(`🌊 밀물입니다. 물이 ${clock(tide.ms)}까지 들어옵니다 (추정)`);
  }

  st.mire = mire;
  game().shoal = shoal;
  const mudflat = { at, pit: (x, z) => pits?.add(x, z) }; // for who digs there (public/journey/clam-dig.js)
  game().mudflat = mudflat;
  return {
    stats,
    at,
    tick() {
      warn();
      const wet = (x, z) => !(at(x, z)?.dry > 0);
      prints.tick(wet);
      pits?.tick(wet);
    },
    dispose() {
      prints.dispose();
      pits?.dispose();
      if (st.mire === mire) st.mire = null;
      st.mud = 0;
      if (game()?.shoal === shoal) game().shoal = null;
      if (game()?.mudflat === mudflat) game().mudflat = null;
    },
  };
}
