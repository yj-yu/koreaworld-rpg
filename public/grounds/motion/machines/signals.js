// The signals of a training course: at each junction the two roads have green in turn, with the arrow to the left in the same phase, amber, and a moment of red for all.
// The cars of lesson.js know the same programme and stop at red. ESTIMATED: the seconds; a course has short phases.
import { lamp } from '../../training/beside.js';
import { store } from '../../training/real.js';
import { teaching } from '../hours.js';
import { frameOf, planOf } from '../plan.js';
import { gone, pose } from '../poses.js';

const { PI, hypot, round } = Math;
export const PHASE = { green: 22, amber: 3, red: 2 };
export const PROGRAMME = 2 * (PHASE.green + PHASE.amber + PHASE.red); // seconds
export const [RED, AMBER, ARROW, GREEN] = [0, 1, 2, 3];

/** What the signals over a road show. road: 0 the one along u of the junction, 1 the one across it */
export function shows(road, t) {
  const s = ((t - road * PROGRAMME / 2) % PROGRAMME + PROGRAMME) % PROGRAMME;
  if (s < PHASE.green) return [ARROW, GREEN];
  return s < PHASE.green + PHASE.amber ? [AMBER] : [RED];
}

/** Seconds from t until one may go at a junction and has `need` seconds left to get over it */
export function untilGreen(road, t, need = 5) {
  const s = ((t - road * PROGRAMME / 2) % PROGRAMME + PROGRAMME) % PROGRAMME;
  return s < PHASE.green - need ? 0 : PROGRAMME - s;
}

/** Over which road of its junction a signal hangs. It stands a quarter turn on from the way that leads out of the junction (scripts/lib/grounds/training/course.mjs) */
export function roadOf(site) {
  const cores = store.near(site.x, site.z, 20).filter(s => s.kind === 'core');
  if (!cores.length) return 0;
  const core = cores.reduce((a, s) => (hypot(s.x - site.x, s.z - site.z) < hypot(a.x - site.x, a.z - site.z) ? s : a));
  const k = round((core.yaw + PI / 2 - site.yaw) / (PI / 2));
  return ((k % 2) + 2) % 2;
}

const lit = [RED, AMBER, ARROW, GREEN].map(i => S => lamp(S, i, true));

export const signal = {
  reach: 130, fine: 1, idle: 'run', cost: { corners: 72, parts: 4, texels: 440 },
  mode: (_, clock) => (teaching(clock) ? 'run' : null),
  plan(site, mode, place) {
    const road = roadOf(site);
    const at = pose();
    // one pose a second. A lamp is seen from one key to the next only if it burns at both, so its last key is the first one after it
    const burns = (i, s) => shows(road, s).includes(i) || shows(road, s - .5).includes(i);
    return planOf({
      ...frameOf(place), cycle: PROGRAMME, reach: 5,
      tracks: lit.map((_, i) => ({ path: Array.from({ length: PROGRAMME + 1 }, (_, s) => (burns(i, s) ? at : gone(at))) })),
      parts: lit.map((draw, track) => ({ draw, track })),
    });
  },
};
