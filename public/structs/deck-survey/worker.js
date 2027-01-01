// Worker side: sets the heights of a drawn deck to its survey. ground(x, z) is the drawn terrain, known only where a tile
// is at hand; an anchor outside it is left out, never guessed.
import { findDeck, levelDeck } from './index.js';
const { hypot } = Math;

export function deckLeveller(hand, ground, known) {
  const anchors = hand.anchors.filter(a => known(a[0], a[1])).map(a => [...a, ground(a[0], a[1])]);
  // mouths: tunnel ends. A deck that was cut there stands on the ground of the mouth.
  return (P, Y, lift, mouths = []) => {
    const d = findDeck(hand.decks, P); if (!d) return false;
    const land = [P[0], P.at(-1)].map((p, e) => d.land[e] || mouths.some(m => hypot(p[0] - m[0], p[1] - m[1]) < 2));
    const y = levelDeck(P, d.survey, anchors, P.map(p => ground(p[0], p[1])), lift, land);
    if (!y) return false;
    for (let i = 0; i < y.length; i++) Y[i] = y[i];
    return true;
  };
}
