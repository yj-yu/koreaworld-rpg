// Rides that go round: carousel with horses that rise and sink, tea cups that spin on their plate, chairs that fly out as the crown turns faster and rises.
//   Runs: 150 s of a carousel at 4 turns a minute, 120 s of cups, 130 s of flying chairs at up to 9 turns a minute, and a stop between them to let people in. ESTIMATED.
import { herd, backAt, canopy, cup, plate, saucers, spun, steed } from '../../rides/park/small.js';
import { chainOf, chair, chairs, crown, crownOf } from '../../rides/park/tall.js';
import { parkOpen } from '../../rides/season.js';
import { run, sample, speedOf } from '../clock.js';
import { aroundY, on, pose, aroundZ } from '../poses.js';
import { rider, taken } from '../riders.js';
import { ridePlan, seedOf, whenCalm, whenOpen } from './rides.js';

const { PI, cos, round, sin } = Math;
const FULL = 2 * PI;
const G = 9.81;
/** On a ring at an angle that runs from +x to +z, looking outwards along +x */
const ring = (r, angle, y = 0) => pose([r * cos(angle), y, r * sin(angle)], aroundY(-angle));

const HORSES = { cycle: 195, up: 12, down: 14, stand: 45, turns: 9 };
// O-World lists 3 min 30 s and permits rain. Use the larger carousel in the baked park.
// https://oworld.kr/newkfsweb/cop/bbs/selectBoardArticle2.do?bbsId=BBSMSTR_1447&nttId=210
// ESTIMATED: 13 full turns to keep the usual pace, separate boarding time.
const DAEJEON = { ...HORSES, cycle: 210 + HORSES.stand, turns: 13 };
const sheltered = site => site.k === 'carousel369715,1412408';

export const carousel = {
  reach: 190, fine: 24, cost: { corners: 1800, parts: 18, texels: 760 }, idle: 'open',
  mode(site, clock) {
    if (sheltered(site) && parkOpen(clock) && !clock.storm && !clock.snow) return 'open';
    return whenOpen(site, clock);
  },
  plan(site, mode, place) {
    const n = 60;
    const seed = seedOf(site);
    const ride = sheltered(site) ? DAEJEON : HORSES;
    const way = run(ride);
    // Place a key exactly at the stop for boarding, even on the longer run.
    const clock = sample(ride.cycle, ride === DAEJEON ? 119 : 130, t => way(t) * ride.turns * n);
    const rows = [...new Set(herd(site.size).map(h => h.r))];
    const turning = Array.from({ length: n }, (_, i) => pose([0, 0, 0], aroundY(-i / n * FULL)));
    return ridePlan(site, place, {
      cycle: ride.cycle, reach: site.size,
      tracks: [
        { path: turning, loop: true, clock },
        ...rows.map(r => ({ loop: true, clock, path: Array.from({ length: n }, (_, i) => ring(r, i / n * FULL, backAt(i / n * FULL))) })),
      ],
      parts: [
        { draw: (far, near) => canopy(far, near, site) },
        ...herd(site.size).map(({ r, angle, i }) => ({
          track: 1 + rows.indexOf(r), ahead: angle / FULL * n,
          draw(far, near) {
            steed(far, near, site, i);
            if (taken(seed, i + round(r * 10), .5)) rider(far, near, 0, .02, 0, seed + i, { size: .82 });
          },
        })),
      ],
    });
  },
};

const CUPS = { cycle: 165, up: 10, down: 12, stand: 42, turns: 11 };

export const cups = {
  reach: 190, fine: 24, cost: { corners: 1700, parts: 12, texels: 800 }, idle: 'open',
  mode: whenOpen,
  plan(site, mode, place) {
    const n = 72;
    const seed = seedOf(site);
    const way = run(CUPS);
    const clock = sample(CUPS.cycle, 120, t => way(t) * CUPS.turns * n);
    const all = saucers(site.size);
    const spinning = k => Array.from({ length: n }, (_, i) => ({ ...ring(all[0].r, i / n * FULL), q: aroundY(spun(k, i / n * FULL)) }));
    return ridePlan(site, place, {
      cycle: CUPS.cycle, reach: site.size,
      tracks: [
        { loop: true, clock, path: Array.from({ length: n }, (_, i) => pose([0, 0, 0], aroundY(-i / n * FULL))) },
        { loop: true, clock, path: spinning(0) },
        { loop: true, clock, path: spinning(1) },
      ],
      parts: [
        { draw: (far, near) => plate(far, near, site) },
        ...all.map(({ angle, i }) => ({
          track: 1 + i % 2, ahead: angle / FULL * n,
          draw(far, near) {
            cup(far, near, site, i);
            if (taken(seed, i)) rider(far, near, 0, .55, -.55, seed + i, { back: .02 });
          },
        })),
      ],
    });
  },
};

export const FLIGHT = { cycle: 180, up: 34, down: 34, stand: 46, turns: 13, rise: 1.8 };
/** Angle of the chains from upright when the crown turns by w radians a second: tan a = w2 (r + l sin a) / g */
export function flung(w, r, l) {
  let a = 0;
  for (let i = 0; i < 30; i++) a = (a + Math.atan(w * w * (r + l * sin(a)) / G)) / 2;
  return a;
}

export const swing = {
  reach: 480, fine: 28, cost: { corners: 1750, parts: 17, texels: 1750 }, idle: 'open',
  mode: whenCalm,
  plan(site, mode, place) {
    const { size } = site;
    const seed = seedOf(site);
    const [way, speed] = [run(FLIGHT), speedOf(FLIGHT)];
    const steps = 288;
    const { top } = crownOf(size);
    const fastest = FLIGHT.turns * FULL / (FLIGHT.cycle - FLIGHT.stand - (FLIGHT.up + FLIGHT.down) / 2);
    const at = t => {
      const v = Math.max(0, speed(t));
      return { angle: way(t) * FLIGHT.turns * FULL, v: v * fastest, up: FLIGHT.rise * v };
    };
    const rows = [0, 1].map(k => chairs(size)[k].r);
    const flying = r => sample(FLIGHT.cycle, steps, t => {
      const { angle, v, up } = at(t);
      return on(ring(r, angle, top - .6 + up), pose([0, 0, 0], aroundZ(flung(v, r, chainOf(size)))));
    });
    return ridePlan(site, place, {
      cycle: FLIGHT.cycle, reach: size * 1.2,
      tracks: [{ path: sample(FLIGHT.cycle, steps, t => pose([0, at(t).up, 0], aroundY(-at(t).angle))) }, ...rows.map(r => ({ path: flying(r) }))],
      parts: [
        {
          draw(far, near) {
            crown(far, near, site);
            far.bar([0, top - .6 - FLIGHT.rise, 0], [0, top, 0], .6, .6, 8, [.58, .6, .61]); // what comes out of the mast as it rises
          },
        },
        ...chairs(size).map(({ angle, i }) => ({
          track: 1 + i % 2, turn: -angle,
          draw(far, near) {
            chair(far, near, site, i);
            if (taken(seed, i, .7)) rider(far, near, 0, .08 - chainOf(size), 0, seed + i);
          },
        })),
      ],
    });
  },
};
