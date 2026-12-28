// The clock of the rice popper: turn the drum over the flame, warn everybody, open it, empty the cage, fill it again. Pure rules.
// ESTIMATED: a load takes some eight minutes in earnest. Here a round is a minute and a half, so that a passer-by sees one.
export const ROUND = 90;
const WARN = 78;  // the man whistles and calls
const BANG = 82;

/** { part: 'turn' | 'warn' | 'burst' | 'empty', t: seconds into the part } at a time in seconds. seed: no two machines go off together */
export function roundAt(time, seed) {
  const t = (time + seed % ROUND + ROUND) % ROUND;
  if (t < WARN) return { part: 'turn', t };
  if (t < BANG) return { part: 'warn', t: t - WARN };
  if (t < BANG + 2.5) return { part: 'burst', t: t - BANG };
  return { part: 'empty', t: t - BANG - 2.5 };
}
