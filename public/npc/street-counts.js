// Streets where somebody counted the people walking by. The crowd model works from who lives, works and visits a 500 m square and spreads
// them over its pavements, which leaves the best known streets far too empty: Gangnam-daero got a third of what passes there.
// Counted by the city of Seoul from 7 to 21 h at one point of the pavement: 2014 (as reported by Asia Economy, 4 Nov 2015) and 2009
// (E-Today, 15 Jul 2010). Newer counts of single pavements were not found, so today's numbers may differ. How far along the street a
// count holds is an estimate, and so are the rows marked guess.
// [lat, lon, lat, lon of the stretch, metres to either side, people a day, guess]
export const COUNTS = [
  [37.56362, 126.98225, 37.56362, 126.98345, 16, 99635],    // Myeongdong-gil by the cinema (2014)
  [37.56362, 126.98345, 37.56385, 126.98560, 16, 60969],    // Myeongdong-gil by UNESCO House (2014)
  [37.56362, 126.98420, 37.56090, 126.98610, 16, 47929],    // Myeongdong 8-gil by M Plaza (2009)
  [37.56560, 126.98190, 37.56390, 126.98200, 40, 49172],    // Namdaemun-ro by the department store (2009)
  [37.49850, 127.02750, 37.50380, 127.02440, 40, 71842],    // Gangnam-daero (2014; 113,606 at its north end in 2009)
  [37.57010, 126.98330, 37.57035, 126.98760, 32, 50197],    // Jongno 2-ga (2014)
  [37.57150, 126.98680, 37.57430, 126.98480, 14, 38941],    // Insadong-gil (2009)
  [37.51610, 126.90560, 37.51680, 126.90900, 40, 37059],    // Yeongdeungpo Station (2009)
  [37.51330, 126.94100, 37.51370, 126.94400, 32, 48106],    // Noryangjin (2014)
  [37.55680, 126.92370, 37.55330, 126.92180, 22, 40000, 1], // Hongdae, from the station to the car-free street: no count found, taken as Insadong's
];
const PACE = 1.2, HOURS = 14, SIDE = .75, MOST = 1.7; // m/s; hours of a count; what the pavement across a carriageway has of the counted one; a busy hour against the mean (estimated)

// People per metre of this chain in a mean hour, 0 where nobody counted. Only pavements of streets and pedestrian streets that run along the stretch.
export function countedPerM(c, toX, toZ) {
  if (c.plaza || c.yd || c.trail || !(c.ped || c.c <= 3)) return 0;
  const p = c.p, dx = p.at(-2) - p[0], dz = p.at(-1) - p[1], L = Math.sqrt(dx * dx + dz * dz) || 1; let best = 0;
  for (const [la0, lo0, la1, lo1, m, day] of COUNTS) {
    const ax = toX(lo0), az = toZ(la0), bx = toX(lo1) - ax, bz = toZ(la1) - az, l2 = bx * bx + bz * bz, t = ((c.x - ax) * bx + (c.z - az) * bz) / l2;
    if (t < 0 || t > 1 || Math.abs((c.x - ax) * bz - (c.z - az) * bx) / Math.sqrt(l2) > m || Math.abs(dx * bx + dz * bz) / L / Math.sqrt(l2) < .85) continue;
    best = Math.max(best, day / HOURS / 3600 / PACE * (c.ped ? .5 : SIDE)); // a pedestrian street has two chains, the count took both
  }
  return best;
}
// out: people outdoors now, mean: from 7 to 21 h on a weekday
export const countShape = (out, mean) => mean > 0 ? Math.min(MOST, out / mean) : 0;
