// The player's own go on a rented board: out through the shallows, a wait in the line-up, a wave. Rules only, no three.js.
//   One button. In the line-up it starts to paddle for the wave that comes next; when the crest lifts the board it is pressed once more to stand up. Leaning left
//   and right steers along the wave and keeps the balance.
// ESTIMATED: speeds as in actors/surfers.js, how long the moment to stand up lasts, how fast the balance goes.
import { PADDLE, lineUp, onWave } from './actors/surfers.js';
import { crestAt, nextWave, speedAt } from './waves.js';

const { abs, max, min, sin } = Math;
const OUT = 1.6;
const ALONG = 3;
const BEST = [1.3, 5]; // seconds before the crest at which paddling has to begin
const STAND = 1.5; // seconds in which to stand up
const SHALLOW = 4.5;
const STEER = 1.25;

/** s: metres along the beach, d: metres from the shore. step() returns what happened: '', 'line', 'early', 'missed', 'lift', 'up', 'fall', 'beach' */
export function createBoardRide(s, d) {
  const r = { mode: 'out', s, d, t: 0, lean: 0, bend: 0, metres: 0, best: 0, way: 1, n: 0, rides: 0 };
  let clock = 0;
  let begun = 0;
  const go = mode => {
    r.mode = mode;
    r.t = 0;
  };
  const beatOf = water => water.beatAt(r.s, r.d);

  /** Seconds until the next crest is at the board */
  r.wait = water => nextWave(beatOf(water), r.d).wait;

  r.press = water => {
    if (r.mode === 'wait' || r.mode === 'out' && r.d > lineUp(water.surge) - 4) {
      const { n, wait } = nextWave(beatOf(water), r.d);
      r.n = n;
      begun = wait;
      go('paddle');
      return 'paddle';
    }
    if (r.mode === 'lift') {
      go('up');
      r.metres = 0;
      r.bend = 0;
      return 'up';
    }
    return '';
  };
  r.home = () => {
    if (['wait', 'out', 'fall'].includes(r.mode)) go('home');
  };

  r.step = (dt, lean, water) => {
    r.t += dt;
    clock += dt;
    r.lean += (lean - r.lean) * min(1, dt * 5);
    const line = lineUp(water.surge);
    const beat = beatOf(water);
    switch (r.mode) {
      case 'out':
        r.d += OUT * dt;
        if (r.d < line) return '';
        go('wait');
        return 'line';
      case 'wait':
        r.d += max(-.4 * dt, min(.4 * dt, line - r.d));
        return '';
      case 'paddle':
        r.d -= PADDLE * speedAt(r.d) * min(1, r.t / 1.2) * dt;
        if (crestAt(beat, r.n) > r.d + 1.2) return '';
        if (begun >= BEST[0] && begun <= BEST[1]) {
          go('lift');
          return 'lift';
        }
        go('out');
        return begun < BEST[0] ? 'missed' : 'early';
      case 'lift':
        r.d = onWave(r.n, beat, r.d);
        if (r.t < STAND) return '';
        go('fall');
        return 'fall';
      case 'up': {
        const from = r.d;
        r.d = r.d + max(-7 * dt, min(dt, onWave(r.n, beat, r.d) - r.d));
        r.way = r.lean ? Math.sign(r.lean) : r.way;
        const along = ALONG * r.lean * dt;
        r.s += along;
        r.metres += Math.hypot(along, r.d - from);
        r.best = max(r.best, r.metres);
        // the wave pushes the board over, now to one side and now to the other; leaning against it holds it
        const push = .75 * sin(clock * 1.3 + r.n * 2.1) + .35 * sin(clock * 3.1 + r.n);
        r.bend += (push * min(1.4, .6 + r.t * .08) + r.lean * STEER - r.bend * .9) * dt;
        if (abs(r.bend) > 1) {
          r.rides++;
          go('fall');
          return 'fall';
        }
        if (r.d > SHALLOW) return '';
        r.rides++;
        go('beach');
        return 'beach';
      }
      case 'fall':
        if (r.t > 2.2) go('out');
        return '';
      case 'home':
        r.d -= OUT * dt;
        if (r.d > 1) return '';
        go('beach');
        return 'ashore';
      default:
        return '';
    }
  };
  return r;
}
