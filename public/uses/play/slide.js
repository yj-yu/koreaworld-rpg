// The slide of a playground: up to the deck, down the bed, off at its foot. swing-rules.js has the way down.
//   The steps are not climbed one by one: a moment later one sits at the top. ESTIMATED: that moment.
import { hash } from '../../nature/kit.js';
import { slidePath } from '../../nature/play-parks.js';
import { PIECES } from '../../grounds/playgrounds/equipment.js';
import { world } from '../school/course-map.js';
import { createSlide } from './swing-rules.js';

const LIFT = .07;
const HALF = .6;     // metres from the middle of a deck to its edge
const CLIMB = .9;    // seconds
const SIT = .14;     // height of who sits in the bed
const AWAY = [[0, 1], [1, 0], [0, -1], [-1, 0]]; // the sides of a deck: front, right, back, left

/** The slides of a playground: { foot, top (places), yaw (the way down), path, high (the ground of the piece) } */
export function slidesOf(play) {
  return play.pieces.flatMap((p, i) => (PIECES[p.name].towers || []).filter(Boolean).flatMap(layout => layout.p.filter(q => q[2] === 'slide').map(([k, side]) => {
    const [du, dv, h] = layout.d[k];
    const [mx, mz] = world(play, p.u, p.v);
    const piece = { x: mx, z: mz, yaw: play.yaw + p.q * Math.PI / 2 };
    const [a, b] = AWAY[side];
    const [x, z] = world(piece, du + a * HALF, dv + b * HALF);
    const waved = hash(play.seed + i, 5 + k * 4 + side, 41) > .6; // as structure() of nature/play-parks.js draws it
    const path = slidePath(h, waved);
    const edge = { x, z, yaw: piece.yaw + side * Math.PI / 2 };
    return { edge, piece, path: path.map(([, y, out]) => [y, out]), foot: world(edge, 0, path.at(-1)[2] + .5) };
  })));
}
const lists = new WeakMap();

export function create(K) {
  function start(slide) {
    const { edge, piece, path } = slide;
    const base = K.G().heightAt(piece.x, piece.z) + LIFT;
    const s = createSlide(path);
    const arg = { back: .1 };
    const ok = K.begin({
      icon: '🛝', stop: '내리기', seat: { sit: SIT, doing: 'uses_bar', arg },
      step(dt, o) {
        const wait = this.t < CLIMB;
        const over = !wait && s.step(dt);
        const [x, z] = world(edge, 0, s.z);
        [o.x, o.y, o.z, o.yaw] = [x, base + s.y - SIT + .05, z, edge.yaw];
        arg.back = .1 - s.tilt * .45;
        K.follow(edge.yaw, dt, 1.2);
        if (!wait && !this.off) {
          this.off = true;
          K.cue('suit_air', .25);
        }
        return !over;
      },
      end(why) {
        if (why === 'over') K.fun('🛝');
        return { x: slide.foot[0], z: slide.foot[1] };
      },
    });
    if (ok) K.look(edge.yaw, .2);
  }

  return {
    near(x, z, items, offer) {
      for (const play of items) {
        if (!lists.has(play)) lists.set(play, slidesOf(play));
        for (const s of lists.get(play)) {
          // from its foot, or from beside the deck
          for (const at of [s.foot, [s.piece.x, s.piece.z]]) offer(...at, at === s.foot ? 1.5 : 2.4, '🛝', '미끄럼틀 타기', () => start(s));
        }
      }
    },
  };
}
