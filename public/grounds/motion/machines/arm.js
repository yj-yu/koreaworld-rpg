// The arm of a car park: up as somebody comes, down when they have gone. The one machine that goes by the player and not by the clock.
//   ESTIMATED: from how far it opens, and 1.5 s to do so, as electric ones do.
import { NOTE } from '../../standing/format.js';
import { RAISED, beam, hingeOf } from '../../standing/posts.js';
import { ease, sample } from '../clock.js';
import { frameOf, planOf } from '../plan.js';
import { about, aroundZ } from '../poses.js';

export const COMING = 16; // metres
const SECONDS = 1.5;

export const arm = {
  reach: 70, fine: 24, idle: 'down', cost: { corners: 90, parts: 1, texels: 40 },
  mode: (site, _, [x, z]) => (site.notes & NOTE.open ? null : Math.hypot(site.x - x, site.z - z) < COMING ? 'up' : 'down'),
  plan(site, mode, place) {
    const hinge = hingeOf(site);
    const path = sample(SECONDS, 8, t => {
      const k = ease(t / SECONDS);
      return about(hinge, aroundZ(-RAISED * (mode === 'up' ? k : 1 - k)));
    });
    const draw = place.draw ||= (far, near) => beam(far, near, site);
    return planOf({ ...frameOf(place), cycle: SECONDS, once: true, reach: site.wide + 2, tracks: [{ path }], parts: [{ draw }] });
  },
};
