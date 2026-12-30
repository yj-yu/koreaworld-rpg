// The Changwon terminal is turned in the mesh. A platform polygon is relative
// to the game anchor, whereas collision rectangles carry their own yaw.
import { readFileSync, writeFileSync } from 'node:fs';

export const terminalAngle = 34;
export const terminalDeck = .35;
export const bayCentres = [-32.7, -27.4, -21.3, -13.9, -9.1, -3, 2.3, 9.2, 15.3, 21.1, 27.5, 33.6, 39.7];

const id = 'terminal-changwon';
const rad = terminalAngle * Math.PI / 180, c = Math.cos(rad), s = Math.sin(rad);
const round = n => +n.toFixed(8);
const point = (u, v) => [round(c*u-s*v), round(s*u+c*v)];
const rect = (a, b, lo, hi) => [point(a,lo), point(b,lo), point(b,hi), point(a,hi)];

// platformAt uses [h, dz, offsetZ, dx, offsetX, optional rise] and rounds
// negative rises down. Each stair tread begins immediately after its riser.
const grade = (height, v, m) => [height, round(m*c), round(-v*c), round(-m*s), round(v*s)];

export function terminalWalk(site) {
  if (site.id !== id || site.ry !== 0 || site.yOff !== .67) throw Error('Review Changwon terminal placement');
  const deck = round(site.yOff + terminalDeck);
  const level = [deck, 0, 0];
  const plat = [
    { pts: rect(-28.6, 32.6, 7.4, 12.4), slope: level },
    { pts: rect(-20, 24, 12.4, 14.56), slope: [...grade(deck, 12.4, -.17/.36), .17] },
    { pts: rect(-36, 43, -17.4, -11), slope: level },
  ];
  const coll = [];
  const block = (a, b, lo, hi, height) => coll.push([round(a), round(b), lo, hi, height, round(-rad)]);
  block(-27, 31, -11.35, 7.65, 12.5);
  for (let i = 0; i < 9; i++) {
    const rear = -34 + i*9.4, front = -18 + i*5;
    block(rear-.3, rear+.3, -18.2, -17.6, 7.27);
    block(front-.3, front+.3, 8.6, 9.2, 3.79);
  }
  for (const x of [-4.6, 8.6]) block(x-.17, x+.17, 12.12, 12.47, 4.17);

  const viewColl = coll.map((_, i) => i); // closed hall and supporting columns
  for (const x of [-24, 28]) block(x-.07, x+.07, 14, 14.14, 5.27);

  // The rear slopes leave a 5 cm lip at the deck. Keep the cross aisle
  // through v = -14.75 open between the benches and the safety rails.
  for (const [i, x] of bayCentres.entries()) {
    // The 19 cm kerb plus the first running stride would exceed the 20 cm
    // step limit. Start the player's foot transition 24 cm before its edge.
    plat.push({ pts: rect(x-.8, x+.8, -25.24, -25), slope: grade(0, -25.24, .19/.24) });
    plat.push({ pts: rect(x-.8, x+.8, -25, -17.4), slope: grade(.19, -25, .78/7.6) });
    block(x-.8, x-.69, -17.47, -17.28, 4.6);
    if (!i) continue;
    const prev = bayCentres[i-1], bench = (prev+x)/2;
    block(prev+1.05, x-1.05, -17.34, -17.21, 2.05);
    block(bench-1.12, bench+1.12, -12.9, -12.31, 1.99);
  }
  // Only the six risers and the island noses meet the ground. The two
  // decks have vertical sides. Use their real top so that stepping off a
  // ledge, walking on top and approaching over a ramp all remain possible.
  block(-28.6, 32.6, 7.4, 12.4, deck);
  block(-36, 43, -17.4, -11, deck);

  // A walking collision probes 0.5 m above the foot, radius 0.35 m. The
  // third riser reaches .51. Its outer edge keeps ground-level feet clear
  // of the high sides without closing the bottom of the flight.
  block(-20, 24, 12.4, 13.48, .51);
  // Keep the first .40 m of each island open for the 19 cm transition.
  // Past there a .51 m knee-height stop inside the island blocks the
  // sideways climb from the apron. Feet already on the ramp clear it.
  for (const x of bayCentres) block(x-.8, x+.8, -24.6, -17.4, .51);

  // Follow the closed hall and the canopy with the walking camera. The
  // lower bounds of both projecting slabs are above a pedestrian's head.
  for (const [a,b,lo,hi,bottom,top] of [
    [-19.75,23.75,7.4,9.62,3.1,12.42], [-5.1,9.1,9.26,12.99,3.5,3.92],
  ]) {
    viewColl.push(coll.length);
    coll.push([a,b,lo,hi,round(site.yOff + top),round(-rad),round(site.yOff + bottom)]);
  }
  return { ...site, coll, plat, viewColl, walkSlope: true };
}

// Keep all other entries byte-identical in the compact landmark catalogue.
export function writeTerminalWalk(file = new URL('../../../public/data/landmarks-meta.json', import.meta.url)) {
  const raw = readFileSync(file, 'utf8');
  const sites = JSON.parse(raw).meta.filter(site => site.id === id);
  if (sites.length !== 1) throw Error('Expected one Changwon terminal');
  const before = JSON.stringify(sites[0]);
  const after = JSON.stringify(terminalWalk(sites[0]));
  if (!raw.includes(before)) throw Error('Review landmark table format');
  if (before !== after) writeFileSync(file, raw.replace(before, after));
}
