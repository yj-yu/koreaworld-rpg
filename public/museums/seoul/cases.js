import { sculpture } from './sculpture.js';
import { furnishings } from './furnishings.js';
import { ceramics } from './ceramics.js';
import { mount, finishRoom } from './mounts.js';
import { antiquities } from './antiquities.js';
import { rise } from './plan.js';
import { dice } from '../forms.js';
const wood = [.38,.257,.176], black = [.125,.125,.129];
// Flat works use only the atlas. All other exhibits require a physical model.
const models = { ...ceramics, ...antiquities, ...furnishings, ...sculpture };
const flat = new Set(['fan', 'amitabha', 'space']);
export function* exhibits(P, S, F, G) {
  S.in(2);
  for (const bay of P.rooms) {
    finishRoom(F, bay);
    yield;
  }
  for (const c of P.cases) {
    const pose = { ...c, ry: -c.side * Math.PI / 2 };
    F.on(pose, () => G.on(pose, () => {
      mount(F, G, c);
      F.on({ y: c.base }, () => {
        if (!flat.has(c.model)) models[c.model](F);
      });
    }));
    yield;
  }
  // The two figures stand free of glass against a dark earthen wall.
  // Thousands of fine hanging rods read as points of light from below.
  S.in(3);
  F.as('wood').box(24.3, rise, -38, 6.72, .46, 2.5, [.68, .466, .268]);
  F.as('plain').box(24.3, rise + .41, -38, 6.77, .05, 2.52, [.82, .62, .397]);
  for (const dir of [-1, 1]) {
    // Sloping earthen walls narrow toward the ceiling and catch the warm wash.
    const x = 23.5 + dir * 5.28, u = x - dir * .74;
    F.quad([x,rise,-32],[x,rise,-43.8],[u,rise+5.32,-43.8],[u,rise+5.32,-32],wood);
  }
  F.box(23.5, rise + 5.28, -33, 10.8, .17, 22, black);
  for (let j = 0; j < 27; j++) for (let k = 0; k < 44; k++) {
    const x = 18.35 + j * .396, z = -22.35 - k * .49;
    const h = rise + 4.85 + Math.sin(x * .8 + z * .52) * .16;
    F.as('plain').quad([x,h,z],[x+.014,h,z],[x+.014,rise+5.3,z],[x,rise+5.3,z],wood);
    if (dice(k,j) > .36) F.as('glow').quad([x,h,z],[x+.032,h,z],[x+.032,h,z+.032],[x,h,z+.032], [.79,.64,.51]);
  }
}
