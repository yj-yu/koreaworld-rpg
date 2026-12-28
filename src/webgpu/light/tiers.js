// One pipeline for every device. A tier only changes numbers, never the look it aims for.
//   pixelRatio  cap on canvas pixels per CSS pixel
//   deskRatio   the same cap for a computer on Low, where a weak integrated chip spends a fifth of the frame on full-size passes
//   scale       part of the canvas resolution the world is drawn at, rebuilt over frames by the temporal pass
//   minScale    how far adaptive resolution may go down
//   cascades    half width in metres of each sun shadow box, nearest first
//   shadowMap   texels along one side of a box
//   shadowEvery frames between updates of each box. Far boxes change slowly
//   ao          horizon samples, 0 is off. aoScale is relative to the world resolution
//   contact     steps towards the sun for the shade right at a sole or tyre, 0 is off. Drawn with ao
//   reflections wet roads and glass: ray steps, and the size of their picture relative to the world resolution
//   bloom       resolution of the glow around lamps, 0 is off
//   detail      near detail of the street shaders (uTrace): 2 rooms behind glass, seams, rain streaks and worn edges, 1 grain, 0 off
//   sharpen     least strength of the last sharpening step, more when the world is drawn smaller
//   lamps       most street lamps and signs, and most car lights, that light one place at night, 0 is off
export const TIERS = {
  top: { pixelRatio: 1.5, scale: 1, minScale: .67, cascades: [18, 80, 330, 1100], shadowMap: 2048, shadowEvery: [1, 1, 3, 8], ao: 16, aoScale: .5, contact: 12, reflections: { steps: 26, scale: .5 }, bloom: .5, detail: 2, sharpen: .35, lamps: 16 },
  high: { pixelRatio: 1.5, scale: .85, minScale: .6, cascades: [22, 110, 520], shadowMap: 2048, shadowEvery: [1, 2, 6], ao: 12, aoScale: .5, contact: 10, reflections: { steps: 20, scale: .4 }, bloom: .5, detail: 2, sharpen: .45, lamps: 12 },
  medium: { pixelRatio: 1.25, scale: .75, minScale: .55, cascades: [30, 240], shadowMap: 1536, shadowEvery: [1, 3], ao: 9, aoScale: .5, contact: 8, reflections: { steps: 18, scale: .4 }, bloom: .35, detail: 1, sharpen: .5, lamps: 10 },
  // High on a phone: its screen has three pixels per point, and with the numbers of medium it looked like Low.
  hand: { pixelRatio: 2, scale: .7, minScale: .45, cascades: [30, 240], shadowMap: 1536, shadowEvery: [1, 3], ao: 9, aoScale: .5, contact: 8, reflections: { steps: 18, scale: .4 }, bloom: .35, detail: 1, sharpen: .45, lamps: 10 },
  phone: { pixelRatio: 1.5, deskRatio: 1, scale: .6, minScale: .45, cascades: [28, 180], shadowMap: 1024, shadowEvery: [1, 4], ao: 6, aoScale: .5, contact: 6, reflections: { steps: 16, scale: .35 }, bloom: .25, detail: 0, sharpen: .55, lamps: 8 },
};
export const MAX_CASCADES = 4;

const query = new URLSearchParams(globalThis.location?.search || '');
// A tier named in the address also pins the resolution, so test pictures can be compared.
export const pinnedTier = Object.hasOwn(TIERS, query.get('tier') || '') ? query.get('tier') : null;

// Mirror images wait behind ?mirror=1. In rain they took 0.45 ms on high and 1.35 on top (M5 Pro, 1620 x 1446),
// before their picture shrank to the sizes above. Contact shadows take less than 0.1 ms and are always on.
if (query.get('mirror') !== '1') for (const t of Object.values(TIERS)) t.reflections = 0;

// The game saves one of these quality names.
const DESK = { cinematic: 'top', ultra: 'top', high: 'high', med: 'medium', low: 'phone' };
const HAND = { cinematic: 'hand', ultra: 'hand', high: 'hand', med: 'medium', low: 'phone' };
export function isHandheld() {
  if (query.get('touch') === '1') return true;
  if (query.get('touch') === '0') return false;
  return !!globalThis.matchMedia?.('(pointer: coarse)').matches;
}
export function pickTier({ quality = 'high', handheld = false, webgpu = true } = {}) {
  if (pinnedTier) return pinnedTier;
  const name = (handheld ? HAND : DESK)[quality] || 'high';
  // Machines without WebGPU are usually older.
  return !webgpu && name === 'top' ? 'high' : name;
}

// Lowers the world resolution when frames stay slow and raises it again when there is room.
// The temporal pass keeps its history through a change, so a step is not visible as a jump.
// goal is the time of one frame. A phone gives a second one: when the first is out of reach even at the lowest
// resolution, an even slower rhythm with a sharper picture is better than a blurred one that still misses.
export function createPacer(goal, fallback = goal) {
  // Tests run on a software renderer, where every frame is slow and the picture would always end up at its coarsest.
  if (globalThis.navigator?.webdriver) return { step: (ms, scale) => scale };
  const N = 30, gaps = new Float64Array(N), ticks = new Float64Array(N);
  let count = 0, good = 0, patience = 4, raised = false, aim = goal, targetMs = goal, tries = 0, easy = 0, wait = 16;
  let seen = 0, refresh = 1000 / 60, even = 0, steady = 0;
  // The frame limit alternates short and long refresh counts on e.g. 90 Hz screens.
  const reach = cap => Math.max(goal, refresh, cap ? 1000 / cap : 0);
  return {
    get target() { return targetMs; },
    // The time of a frame this screen allows. The target is longer while that is out of reach.
    get goal() { return aim; },
    get refresh() { return refresh; },
    // Every animation frame, drawn or not: the time since the last one. Whole refreshes, more than one when frames are heavy.
    tick(ms) {
      if (!(ms > 0) || ms > 250) return;
      ticks[seen] = ms;
      if (++seen < N) return;
      seen = 0; ticks.sort();
      // Short steps that come often. A few odd ones after a hitch say nothing about the screen.
      let sum = 0, n = 0;
      const low = ticks[N >> 2];
      for (const t of ticks) if (Math.abs(t - low) < 1.5) { sum += t; n++; }
      // A chip that is too slow mixes one and two refreshes. All the same, but for the two longest, is the screen.
      even = ticks[N - 3] - ticks[0] < 3 ? sum / n : 0;
      // A chip near 33 ms looks like a screen at 30 for a while, so that takes several windows without one exception.
      steady = ticks[N - 1] - ticks[0] < 3 ? steady + 1 : 0;
      refresh = even && even < 21.5 ? even : Math.min(refresh, sum / n);
    },
    // Returns the new scale. ms is the time since the last frame, work the part of it that scripts took,
    // cap the most frames a second the player allows, 0 for no limit.
    step(ms, scale, tier, work = 0, cap = 0) {
      // A pause this long is loading or a hidden tab, not the GPU.
      if (!(ms > 0) || ms > 250) return scale;
      gaps[count] = ms;
      if (++count < N) return scale;
      count = 0; gaps.sort();
      // One or two hitches are streaming or the system. Fewer pixels do not cure them.
      let mean = 0;
      for (let i = 0; i < N - 2; i++) mean += gaps[i] / (N - 2);
      const now = reach(cap);
      if (Math.abs(now - aim) > 1) { targetMs = now; tries = easy = good = 0; } else if (targetMs === aim) targetMs = now;
      aim = now;
      if (targetMs > aim) {
        // Try the faster rhythm again when the full picture leaves half of the time unused, less often after each miss.
        if (mean < aim * 1.12) targetMs = aim;
        else if (scale >= tier.scale && work < aim * .6 && ++easy >= wait) { targetMs = aim; easy = 0; wait = Math.min(256, wait * 2); return scale; }
      }
      if (mean > targetMs * 1.12) {
        const busy = work > mean * .75;
        // The slower rhythm: that of a phone, or a screen that shows 24 or 30 pictures whatever the size.
        const screen = steady >= 5 && even > aim * 1.12 && even < 42 ? even : 0, slower = fallback > aim ? fallback : screen;
        if (targetMs === aim && slower && (busy || scale <= tier.minScale) && ++tries >= 3) {
          targetMs = slower; tries = easy = good = 0;
          if (screen) wait = 256;
          return scale;
        }
        // Fewer pixels do not help when the scripts take the time.
        if (busy) return scale;
        // A raise that made frames slow again earns a longer wait before the next try.
        if (raised) patience = Math.min(64, patience * 4);
        raised = false; good = 0;
        return Math.max(tier.minScale, scale - .08);
      }
      tries = 0;
      if (mean < targetMs * 1.02 && scale < tier.scale && ++good >= patience) {
        good = 0; raised = true;
        return Math.min(tier.scale, scale + .05);
      }
      return scale;
    },
  };
}
