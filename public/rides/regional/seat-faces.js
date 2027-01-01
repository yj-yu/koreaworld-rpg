import { spin, add } from '../everland/turns.js';
import { chair, bars } from './magic-seat.js';

// Assemble the original centimetre faces at each seat. A second bone raises all restraints together.
export function chairs({ face, part }, seats, name, fabric, harness) {
  const paint = (faces, tint) => {
    for (const { p, q } of seats) faces.forEach((f, i) =>
      face(tint(i), ...f.map(v => add(p, spin(q, v.map(c => c / 100))))));
  };
  paint(chair, fabric);
  part(name + '-bars');
  paint(bars, harness);
}
