// The state of every piece of a retreat for the moment, as short words: what has to be built anew when it changes.
import { hash } from '../nature/kit.js';
import { boothOpen, bathOpen, doing, feeToday, heated, shut, taken } from './calendar.js';
import { steam } from './vapour.js';

const WASH = 41; // degrees: usual temperature of a foot bath, Yuseong keeps 39 to 42

/** Whether the pitch, deck, house or caravan is taken, and what its guests are at */
function guest(piece, t, celsius) {
  const { place, seed } = piece;
  if (place.kind === 'forest' && place.national && shut(t) && t.hour >= 12) return '';
  if (!taken(t, hash(seed, 1, 421), hash(seed, 2, 421), place.months)) return '';
  return doing(t) + (heated(t, celsius) ? ' cold' : '');
}

/** air: { celsius, humidity, wind } */
export function stateOf(piece, t, air) {
  const { place } = piece;
  switch (piece.role) {
    case 'pitch': case 'deck': return guest(piece, t, air.celsius);
    case 'cabin': case 'van': return guest(piece, t, air.celsius) && (t.dark ? 'lit' : 'in') + (heated(t, air.celsius) ? ' cold' : '');
    case 'lodge': return t.dark ? 'dark' : '';
    case 'booth': return (boothOpen(place, t) ? 'open' : '') + (t.dark ? ' dark' : '');
    case 'board': return place.kind === 'forest' ? `${feeToday(place, t)}${place.national && shut(t) ? ' closed' : ''}` : place.kind === 'spring' && place.foot && bathOpen(place, t) ? 'open' : '';
    case 'kitchen': return t.dark ? 'dark' : '';
    case 'play': return t.month === 7 || t.month === 8 ? 'filled' : '';
    case 'bath': return (bathOpen(place, t) ? 'open' : '') + (t.dark ? ' dark' : '');
    default: return '';
  }
}

/** Steam over the foot bath, 0 to 1 */
export const bathSteam = (place, air) => steam(place.bath || WASH, air.celsius, air);
export const bathWater = place => place.bath || WASH;
