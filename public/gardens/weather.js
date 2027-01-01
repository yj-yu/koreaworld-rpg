// The weather a garden and its animals feel: that of the game, or the usual one of the month where it is not known.
import { gameDay } from '../lib/game-day.js';

const USUAL = [-2, 0, 6, 12, 18, 22, 25, 26, 21, 14, 7, 0]; // degrees by month in the middle of the country, as in public/retreats/theme.js
const WET = ['rain', 'snow', 'storm'];

export function celsiusNow(game, month) {
  const t = game?.weather?.liveData?.tempC;
  return Number.isFinite(t) ? t : USUAL[month - 1];
}
export const airNow = game => ({ celsius: celsiusNow(game, Number(gameDay().slice(5, 7))), wet: WET.includes(game?.weather?.mode) });
