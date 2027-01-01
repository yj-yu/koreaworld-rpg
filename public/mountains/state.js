// What the weather and the calendar make of one summit now: how much snow and rime, which month the plants show, who may set out. Reads the game, changes nothing.
import { topTemp, rime, snowOn, step3 } from './season.js';
import { gameNow } from '../lib/game-day.js';
import { fieldHour } from '../lib/game-moment.js';
const G = () => globalThis.__game;
export const today = () => { const d = new Date(gameNow() + 9 * 36e5); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), week: d.getUTCDay(), no: Math.floor(d / 864e5) }; };
export const hour = () => fieldHour(G()) ?? 12;
/** Wind of the game: { ms, to: [x, z] } to: unit vector of the way the air moves */
export function wind() { const L = G()?.weather?.liveData, a = (L?.windDirDeg ?? 285) * Math.PI / 180; return { ms: L?.windSpeedMs ?? 3.6, to: [-Math.sin(a), Math.cos(a)] }; }
/** Temperature at height y: the game's own value belongs to the height of the player */
export function tempAt(y) { const g = G(), t = g?.weather?.liveData?.tempC; return topTemp(Number.isFinite(t) ? t : 10, g?.st?.pos?.y ?? 0, y); }
const last = new Map();
/** { snow, rime } in steps 0..2 for the summit id at height y; steady near a border */
export function whiteness(id, y) {
  const W = G()?.weather, mode = W?.mode || 'clear', temp = tempAt(y), was = last.get(id) || { snow: 0, rime: 0 }, w = wind();
  const now = { snow: step3(snowOn({ temp, lying: Math.max(W?.snowCover || 0, W?.snow || 0), month: today().m }), was.snow), rime: step3(rime({ temp, wind: w.ms, moist: mode === 'haze' || mode === 'snow' || mode === 'clouds', clear: mode === 'clear', hour: hour() }), was.rime) };
  last.set(id, now); return now;
}
