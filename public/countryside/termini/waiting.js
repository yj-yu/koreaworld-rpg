// When buses stand at the ends of the village lines and in the depots that have no timetable in the game. ESTIMATED: the shares; no source says how many wait when.
const [FIRST, LAST] = [5.5, 22];
const HALT = { day: .35, night: .3 };   // a bus between two runs, or one that sleeps where its first run begins
const DEPOT = { day: .25, night: .9 };

/** Whether the bus of a spot is there. draw(a, b): a number from 0 to 1 that is the same for the same two whole numbers */
export function stands(dir, x, z, hour, draw) {
  const h = ((hour % 24) + 24) % 24;
  const day = h >= FIRST && h < LAST;
  const share = (dir === 'turn-veh' ? HALT : DEPOT)[day ? 'day' : 'night'];
  // by day another one comes every hour, at night they stay
  return draw(Math.round(x * 2) + (day ? 1 + Math.floor(h) : 0) * 7919, Math.round(z * 2)) < share;
}
